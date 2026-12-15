// scripts/optimize-models.mjs
// Convierte y optimiza los modelos STL pesados (incluyendo rey.stl de 74 MB / 1.48M triángulos)
// hacia archivos glTF 2.0 binarios (.glb) indexados con dos niveles de detalle (High + LOD).
// Usa agrupamiento espacial O(N) para preservar la silueta exacta con reducción >96% de peso y polígonos.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const srcDir = path.join(rootDir, 'public', 'models')
const outDir = path.join(srcDir, 'optimized')

const PIECES = ['peon', 'torre', 'caballo', 'alfil', 'reina', 'rey']

function parseBinarySTL(buffer) {
  const triCount = buffer.readUInt32LE(80)
  const expectedSize = 84 + triCount * 50
  if (buffer.length < expectedSize) {
    throw new Error(`STL binario truncado: esperados ${expectedSize} bytes, recibidos ${buffer.length}`)
  }

  const positions = new Float32Array(triCount * 9)
  let minX = Infinity, minY = Infinity, minZ = Infinity
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity

  let offset = 84
  for (let t = 0; t < triCount; t++) {
    // Saltar normal (12 bytes)
    offset += 12
    const base = t * 9
    for (let v = 0; v < 3; v++) {
      // Convertir de Z-up (STL) a Y-up (Three.js / glTF): (x, y, z) -> (x, z, -y)
      const sx = buffer.readFloatLE(offset)
      const sy = buffer.readFloatLE(offset + 4)
      const sz = buffer.readFloatLE(offset + 8)
      offset += 12

      const x = sx
      const y = sz
      const z = -sy

      positions[base + v * 3] = x
      positions[base + v * 3 + 1] = y
      positions[base + v * 3 + 2] = z

      if (x < minX) minX = x
      if (y < minY) minY = y
      if (z < minZ) minZ = z
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
      if (z > maxZ) maxZ = z
    }
    // Saltar attribute byte count (2 bytes)
    offset += 2
  }

  return {
    triCount,
    positions,
    bounds: { minX, minY, minZ, maxX, maxY, maxZ }
  }
}

// Decimación espacial O(N) por cuantización de rejilla + promediado de vértices + normales suaves
function decimateAndIndex(stlData, gridResolution) {
  const { triCount, positions, bounds } = stlData
  const sizeX = Math.max(1e-6, bounds.maxX - bounds.minX)
  const sizeY = Math.max(1e-6, bounds.maxY - bounds.minY)
  const sizeZ = Math.max(1e-6, bounds.maxZ - bounds.minZ)
  const maxDim = Math.max(sizeX, sizeY, sizeZ)
  const invScale = 1 / maxDim
  const centerX = (bounds.minX + bounds.maxX) * 0.5
  const centerZ = (bounds.minZ + bounds.maxZ) * 0.5
  const minY = bounds.minY

  const cellMap = new Map()
  const sumX = []
  const sumY = []
  const sumZ = []
  const counts = []
  const indices = []

  const strideY = gridResolution + 2
  const strideZ = strideY * strideY

  function getOrCreateCell(nx, ny, nz) {
    const gx = Math.round((nx + 0.5) * gridResolution)
    const gy = Math.round(ny * gridResolution)
    const gz = Math.round((nz + 0.5) * gridResolution)
    const key = gx + gy * strideY + gz * strideZ
    let idx = cellMap.get(key)
    if (idx === undefined) {
      idx = counts.length
      cellMap.set(key, idx)
      sumX.push(nx)
      sumY.push(ny)
      sumZ.push(nz)
      counts.push(1)
    } else {
      sumX[idx] += nx
      sumY[idx] += ny
      sumZ[idx] += nz
      counts[idx] += 1
    }
    return idx
  }

  for (let t = 0; t < triCount; t++) {
    const base = t * 9
    const i0 = getOrCreateCell(
      (positions[base] - centerX) * invScale,
      (positions[base + 1] - minY) * invScale,
      (positions[base + 2] - centerZ) * invScale
    )
    const i1 = getOrCreateCell(
      (positions[base + 3] - centerX) * invScale,
      (positions[base + 4] - minY) * invScale,
      (positions[base + 5] - centerZ) * invScale
    )
    const i2 = getOrCreateCell(
      (positions[base + 6] - centerX) * invScale,
      (positions[base + 7] - minY) * invScale,
      (positions[base + 8] - centerZ) * invScale
    )

    if (i0 !== i1 && i1 !== i2 && i2 !== i0) {
      indices.push(i0, i1, i2)
    }
  }

  const vertCount = counts.length
  const outPos = new Float32Array(vertCount * 3)
  const outNorm = new Float32Array(vertCount * 3)
  const outMin = [Infinity, Infinity, Infinity]
  const outMax = [-Infinity, -Infinity, -Infinity]

  for (let i = 0; i < vertCount; i++) {
    const inv = 1 / counts[i]
    const x = sumX[i] * inv
    const y = sumY[i] * inv
    const z = sumZ[i] * inv
    outPos[i * 3] = x
    outPos[i * 3 + 1] = y
    outPos[i * 3 + 2] = z
    if (x < outMin[0]) outMin[0] = x
    if (y < outMin[1]) outMin[1] = y
    if (z < outMin[2]) outMin[2] = z
    if (x > outMax[0]) outMax[0] = x
    if (y > outMax[1]) outMax[1] = y
    if (z > outMax[2]) outMax[2] = z
  }

  // Calcular normales ponderadas por área de triángulo
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3
    const b = indices[i + 1] * 3
    const c = indices[i + 2] * 3

    const ax = outPos[a], ay = outPos[a + 1], az = outPos[a + 2]
    const ux = outPos[b] - ax, uy = outPos[b + 1] - ay, uz = outPos[b + 2] - az
    const vx = outPos[c] - ax, vy = outPos[c + 1] - ay, vz = outPos[c + 2] - az

    const nx = uy * vz - uz * vy
    const ny = uz * vx - ux * vz
    const nz = ux * vy - uy * vx

    outNorm[a] += nx; outNorm[a + 1] += ny; outNorm[a + 2] += nz
    outNorm[b] += nx; outNorm[b + 1] += ny; outNorm[b + 2] += nz
    outNorm[c] += nx; outNorm[c + 1] += ny; outNorm[c + 2] += nz
  }

  for (let i = 0; i < vertCount; i++) {
    const k = i * 3
    const len = Math.hypot(outNorm[k], outNorm[k + 1], outNorm[k + 2]) || 1
    outNorm[k] /= len
    outNorm[k + 1] /= len
    outNorm[k + 2] /= len
  }

  const useUint16 = vertCount <= 65535
  const indexTyped = useUint16 ? new Uint16Array(indices) : new Uint32Array(indices)

  return {
    positions: outPos,
    normals: outNorm,
    indices: indexTyped,
    useUint16,
    min: outMin,
    max: outMax,
    vertexCount: vertCount,
    triangleCount: Math.floor(indices.length / 3)
  }
}

function padTo4(len) {
  return (len + 3) & ~3
}

function buildGlbBuffer(meshName, meshData) {
  const posBytes = Buffer.from(meshData.positions.buffer, meshData.positions.byteOffset, meshData.positions.byteLength)
  const normBytes = Buffer.from(meshData.normals.buffer, meshData.normals.byteOffset, meshData.normals.byteLength)
  const idxBytes = Buffer.from(meshData.indices.buffer, meshData.indices.byteOffset, meshData.indices.byteLength)

  const posOffset = 0
  const normOffset = padTo4(posOffset + posBytes.length)
  const idxOffset = padTo4(normOffset + normBytes.length)
  const binLength = padTo4(idxOffset + idxBytes.length)

  const binChunk = Buffer.alloc(binLength)
  posBytes.copy(binChunk, posOffset)
  normBytes.copy(binChunk, normOffset)
  idxBytes.copy(binChunk, idxOffset)

  const gltfJson = {
    asset: { version: '2.0', generator: 'harry-potter-3d-chess-optimizer' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: meshName }],
    meshes: [
      {
        name: meshName,
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1 },
            indices: 2,
            mode: 4
          }
        ]
      }
    ],
    buffers: [{ byteLength: binLength }],
    bufferViews: [
      { buffer: 0, byteOffset: posOffset, byteLength: posBytes.length, target: 34962 },
      { buffer: 0, byteOffset: normOffset, byteLength: normBytes.length, target: 34962 },
      { buffer: 0, byteOffset: idxOffset, byteLength: idxBytes.length, target: 34963 }
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: meshData.vertexCount,
        type: 'VEC3',
        min: meshData.min,
        max: meshData.max
      },
      {
        bufferView: 1,
        componentType: 5126,
        count: meshData.vertexCount,
        type: 'VEC3'
      },
      {
        bufferView: 2,
        componentType: meshData.useUint16 ? 5123 : 5125,
        count: meshData.indices.length,
        type: 'SCALAR'
      }
    ]
  }

  const jsonRaw = Buffer.from(JSON.stringify(gltfJson), 'utf8')
  const jsonPaddedLen = padTo4(jsonRaw.length)
  const jsonChunk = Buffer.alloc(jsonPaddedLen, 0x20) // espacios según especificación GLB
  jsonRaw.copy(jsonChunk, 0)

  const totalLength = 12 + 8 + jsonPaddedLen + 8 + binLength
  const glb = Buffer.alloc(totalLength)

  // Header GLB: magic "glTF", version 2, totalLength
  glb.writeUInt32LE(0x46546c67, 0)
  glb.writeUInt32LE(2, 4)
  glb.writeUInt32LE(totalLength, 8)

  // JSON Chunk header + payload
  let cursor = 12
  glb.writeUInt32LE(jsonPaddedLen, cursor)
  glb.writeUInt32LE(0x4e4f534a, cursor + 4) // "JSON"
  jsonChunk.copy(glb, cursor + 8)
  cursor += 8 + jsonPaddedLen

  // BIN Chunk header + payload
  glb.writeUInt32LE(binLength, cursor)
  glb.writeUInt32LE(0x004e4942, cursor + 4) // "BIN\0"
  binChunk.copy(glb, cursor + 8)

  return glb
}

fs.mkdirSync(outDir, { recursive: true })

let totalStlBytes = 0
let totalHighGlbBytes = 0
let totalLodGlbBytes = 0
let totalStlTris = 0
let totalHighTris = 0
let totalLodTris = 0

console.log('=== Optimización 3D STL -> GLB + LOD ===')
for (const piece of PIECES) {
  const stlPath = path.join(srcDir, `${piece}.stl`)
  if (!fs.existsSync(stlPath)) {
    console.warn(`⚠️ No encontrado: ${stlPath}`)
    continue
  }

  const raw = fs.readFileSync(stlPath)
  const stlData = parseBinarySTL(raw)

  // Alta calidad (~7k-14k triángulos) y LOD (~1.5k-3.5k triángulos)
  const highRes = piece === 'rey' ? 62 : 54
  const lodRes = 28

  const highMesh = decimateAndIndex(stlData, highRes)
  const lodMesh = decimateAndIndex(stlData, lodRes)

  const highGlb = buildGlbBuffer(piece, highMesh)
  const lodGlb = buildGlbBuffer(`${piece}_lod`, lodMesh)

  fs.writeFileSync(path.join(outDir, `${piece}.glb`), highGlb)
  fs.writeFileSync(path.join(outDir, `${piece}.lod.glb`), lodGlb)

  totalStlBytes += raw.length
  totalHighGlbBytes += highGlb.length
  totalLodGlbBytes += lodGlb.length
  totalStlTris += stlData.triCount
  totalHighTris += highMesh.triangleCount
  totalLodTris += lodMesh.triangleCount

  console.log(
    `✔ ${piece.padEnd(8)} | STL: ${(raw.length / 1024 / 1024).toFixed(2)} MB (${stlData.triCount} tris)` +
      ` -> High GLB: ${(highGlb.length / 1024).toFixed(1)} KB (${highMesh.triangleCount} tris)` +
      ` | LOD GLB: ${(lodGlb.length / 1024).toFixed(1)} KB (${lodMesh.triangleCount} tris)`
  )
}

const pctHigh = ((1 - totalHighGlbBytes / Math.max(1, totalStlBytes)) * 100).toFixed(2)
const pctLod = ((1 - totalLodGlbBytes / Math.max(1, totalStlBytes)) * 100).toFixed(2)
console.log('----------------------------------------')
console.log(
  `TOTAL STL: ${(totalStlBytes / 1024 / 1024).toFixed(2)} MB (${totalStlTris} tris)`
)
console.log(
  `TOTAL HIGH GLB: ${(totalHighGlbBytes / 1024 / 1024).toFixed(2)} MB (${totalHighTris} tris) — reducción ${pctHigh}%`
)
console.log(
  `TOTAL LOD  GLB: ${(totalLodGlbBytes / 1024 / 1024).toFixed(2)} MB (${totalLodTris} tris) — reducción ${pctLod}%`
)
