// app/core/ChessPieceManager.ts
// Carga progresiva GLB (con LOD) / STL / procedural, materiales compartidos sin fugas y sync incremental.

import * as THREE from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { BoardPiece, PieceColor, PieceSkinId, PieceType } from '../../shared/chess/types.ts'
import { useHologramShader } from '../composables/useHologramShader.ts'
import { PIECE_SKINS } from './SettingsManager.ts'
import { squareToWorld } from './ChessBoardManager.ts'

const PIECE_MODEL_NAMES: Record<PieceType, string> = {
  p: 'peon',
  r: 'torre',
  n: 'caballo',
  b: 'alfil',
  q: 'reina',
  k: 'rey'
}

const PIECE_TARGET_HEIGHTS: Record<PieceType, number> = {
  p: 0.78,
  n: 0.94,
  b: 0.96,
  r: 0.92,
  q: 1.12,
  k: 1.2
}

interface PieceHolderUserData {
  square: string
  color: PieceColor
  type: PieceType
  pieceMesh: THREE.Mesh
  baseMesh: THREE.Mesh
  ringMesh: THREE.Mesh
}

export class ChessPieceManager {
  private readonly boardGroup: THREE.Group
  private readonly pieceHolders = new Map<string, THREE.Group>()
  private readonly highGeometries = new Map<PieceType, THREE.BufferGeometry>()
  private readonly lowGeometries = new Map<PieceType, THREE.BufferGeometry>()
  private readonly hologram = useHologramShader()

  // Geometrías compartidas de pedestal (cero recreación por jugada)
  private readonly sharedBaseGeo: THREE.CylinderGeometry
  private readonly sharedRingGeo: THREE.TorusGeometry

  // Materiales compartidos reutilizados por todas las piezas
  private whitePieceMat!: THREE.Material
  private blackPieceMat!: THREE.Material
  private whiteSelectedMat!: THREE.Material
  private blackSelectedMat!: THREE.Material
  private whiteBaseMat!: THREE.MeshPhysicalMaterial
  private blackBaseMat!: THREE.MeshPhysicalMaterial
  private whiteRingMat!: THREE.MeshStandardMaterial
  private blackRingMat!: THREE.MeshStandardMaterial

  private currentSkin: PieceSkinId = 'imperial_ivory'
  private holographicMode = false
  private useLowPolyLod = false
  private clearcoatEnabled = true
  private facingOffsetAngle = Math.PI
  private selectedSquare: string | null = null
  private loadedProgress = 0
  private onLoadProgressCallback: ((percent: number, label: string) => void) | null = null

  constructor(boardGroup: THREE.Group) {
    this.boardGroup = boardGroup
    this.sharedBaseGeo = new THREE.CylinderGeometry(0.36, 0.4, 0.08, 28)
    this.sharedRingGeo = new THREE.TorusGeometry(0.37, 0.022, 12, 32)
    this.buildProceduralFallbacks()
    this.rebuildMaterials()
  }

  public setProgressCallback(cb: (percent: number, label: string) => void): void {
    this.onLoadProgressCallback = cb
  }

  public getLoadProgress(): number {
    return this.loadedProgress
  }

  public updateHologramTime(deltaSeconds: number): void {
    this.hologram.updateHologramTime(deltaSeconds)
  }

  private buildProceduralFallbacks(): void {
    // Geometrías Lathe torneadas elegantes como fallback inmediato para carga progresiva sin bloqueo
    const profiles: Record<PieceType, [number, number][]> = {
      p: [[0.01, 0], [0.28, 0.05], [0.16, 0.25], [0.14, 0.52], [0.22, 0.68], [0.01, 0.78]],
      r: [[0.01, 0], [0.3, 0.06], [0.22, 0.25], [0.2, 0.72], [0.28, 0.8], [0.28, 0.92], [0.01, 0.92]],
      n: [[0.01, 0], [0.3, 0.06], [0.2, 0.3], [0.24, 0.62], [0.16, 0.82], [0.01, 0.94]],
      b: [[0.01, 0], [0.29, 0.06], [0.18, 0.3], [0.22, 0.66], [0.14, 0.86], [0.07, 0.96], [0.01, 0.96]],
      q: [[0.01, 0], [0.32, 0.06], [0.2, 0.32], [0.18, 0.76], [0.28, 0.98], [0.12, 1.08], [0.01, 1.12]],
      k: [[0.01, 0], [0.33, 0.06], [0.21, 0.34], [0.2, 0.84], [0.28, 1.04], [0.1, 1.16], [0.01, 1.2]]
    }

    for (const [type, pts] of Object.entries(profiles) as [PieceType, [number, number][]][]) {
      const vecs = pts.map(([r, y]) => new THREE.Vector2(r, y))
      const lathe = new THREE.LatheGeometry(vecs, 20)
      lathe.computeVertexNormals()
      this.lowGeometries.set(type, lathe)
      this.highGeometries.set(type, lathe.clone())
    }
  }

  public async loadModelsProgressive(preferLowLod = false): Promise<void> {
    this.useLowPolyLod = preferLowLod
    const gltfLoader = new GLTFLoader()
    const stlLoader = new STLLoader()
    const types: PieceType[] = ['p', 'r', 'n', 'b', 'q', 'k']
    let completed = 0

    for (const type of types) {
      const name = PIECE_MODEL_NAMES[type]
      let loadedHigh: THREE.BufferGeometry | null = null
      let loadedLow: THREE.BufferGeometry | null = null

      // 1. Intentar cargar versiones optimizadas GLB (bajo peso, carga instantánea)
      try {
        loadedLow = await this.loadGlbGeometry(gltfLoader, `/models/optimized/${name}.lod.glb`, type)
      } catch {
        // Sin LOD GLB aún
      }

      try {
        loadedHigh = await this.loadGlbGeometry(gltfLoader, `/models/optimized/${name}.glb`, type)
      } catch {
        // Sin GLB principal, usar fallback STL
      }

      // 2. Fallback al STL original del repositorio si no existe GLB optimizado
      if (!loadedHigh && !loadedLow) {
        try {
          const stlGeo = await stlLoader.loadAsync(`/models/${name}.stl`)
          loadedHigh = this.normalizeGeometry(stlGeo, type, true)
        } catch {
          // Mantener geometría procedural elegante
        }
      }

      if (loadedHigh) {
        this.replaceCachedGeometry(this.highGeometries, type, loadedHigh)
      }
      if (loadedLow) {
        this.replaceCachedGeometry(this.lowGeometries, type, loadedLow)
      } else if (loadedHigh) {
        this.replaceCachedGeometry(this.lowGeometries, type, loadedHigh.clone())
      }

      completed++
      this.loadedProgress = Math.round((completed / types.length) * 100)
      this.onLoadProgressCallback?.(this.loadedProgress, `Modelo ${name} listo`)
      this.refreshMeshGeometriesForType(type)
    }
  }

  private async loadGlbGeometry(
    loader: GLTFLoader,
    url: string,
    type: PieceType
  ): Promise<THREE.BufferGeometry> {
    const gltf = await loader.loadAsync(url)
    let found: THREE.BufferGeometry | null = null
    gltf.scene.traverse(obj => {
      if (!found && obj instanceof THREE.Mesh && obj.geometry) {
        found = obj.geometry.clone()
      }
    })
    if (!found) {
      throw new Error(`GLB sin malla válida: ${url}`)
    }
    return this.normalizeGeometry(found, type, false)
  }

  private normalizeGeometry(
    geo: THREE.BufferGeometry,
    type: PieceType,
    rotateFromZUp: boolean
  ): THREE.BufferGeometry {
    if (rotateFromZUp) {
      geo.rotateX(-Math.PI / 2)
    }
    if (!geo.attributes.normal) {
      geo.computeVertexNormals()
    }
    geo.computeBoundingBox()
    const box = geo.boundingBox!
    const size = new THREE.Vector3()
    box.getSize(size)
    const maxDim = Math.max(size.x, size.y, size.z) || 1
    const targetH = PIECE_TARGET_HEIGHTS[type]
    const scale = targetH / maxDim
    geo.scale(scale, scale, scale)

    geo.computeBoundingBox()
    const center = new THREE.Vector3()
    geo.boundingBox!.getCenter(center)
    const minY = geo.boundingBox!.min.y
    geo.translate(-center.x, -minY, -center.z)
    geo.computeBoundingSphere()
    return geo
  }

  private replaceCachedGeometry(
    map: Map<PieceType, THREE.BufferGeometry>,
    type: PieceType,
    geo: THREE.BufferGeometry
  ): void {
    const old = map.get(type)
    map.set(type, geo)
    if (old) old.dispose()
  }

  private getGeometry(type: PieceType): THREE.BufferGeometry {
    const pool = this.useLowPolyLod ? this.lowGeometries : this.highGeometries
    return pool.get(type) ?? this.highGeometries.get(type)!
  }

  private refreshMeshGeometriesForType(type: PieceType): void {
    const targetGeo = this.getGeometry(type)
    this.pieceHolders.forEach(holder => {
      const data = holder.userData as PieceHolderUserData
      if (data.type === type) {
        data.pieceMesh.geometry = targetGeo
      }
    })
  }

  public setLodMode(useLowPoly: boolean, clearcoatEnabled: boolean): void {
    const lodChanged = this.useLowPolyLod !== useLowPoly
    const coatChanged = this.clearcoatEnabled !== clearcoatEnabled
    this.useLowPolyLod = useLowPoly
    this.clearcoatEnabled = clearcoatEnabled

    if (lodChanged) {
      for (const type of ['p', 'r', 'n', 'b', 'q', 'k'] as PieceType[]) {
        this.refreshMeshGeometriesForType(type)
      }
    }
    if (coatChanged) {
      this.rebuildMaterials()
      this.rebindAllMaterials()
    }
  }

  public setSkin(skinId: PieceSkinId, holographicMode: boolean): void {
    this.currentSkin = skinId
    this.holographicMode = holographicMode || Boolean(PIECE_SKINS[skinId]?.holographic)
    this.rebuildMaterials()
    this.rebindAllMaterials()
  }

  private disposeMaterials(): void {
    const mats = [
      this.whitePieceMat,
      this.blackPieceMat,
      this.whiteSelectedMat,
      this.blackSelectedMat,
      this.whiteBaseMat,
      this.blackBaseMat,
      this.whiteRingMat,
      this.blackRingMat
    ]
    for (const m of mats) {
      if (m) m.dispose()
    }
  }

  private rebuildMaterials(): void {
    this.disposeMaterials()
    const skin = PIECE_SKINS[this.currentSkin] ?? PIECE_SKINS.imperial_ivory

    if (this.holographicMode) {
      this.whitePieceMat = this.hologram.createHologramMaterial(skin.holographic ? skin.whiteColor : 0x38bdf8, false)
      this.blackPieceMat = this.hologram.createHologramMaterial(skin.holographic ? skin.blackColor : 0xc084fc, false)
      this.whiteSelectedMat = this.hologram.createHologramMaterial(0x10b981, true)
      this.blackSelectedMat = this.hologram.createHologramMaterial(0x10b981, true)
    } else {
      const coat = this.clearcoatEnabled ? 0.9 : 0
      this.whitePieceMat = new THREE.MeshPhysicalMaterial({
        color: skin.whiteColor,
        roughness: skin.whiteRoughness,
        metalness: skin.whiteMetalness,
        clearcoat: coat,
        clearcoatRoughness: 0.1,
        emissive: skin.whiteEmissive,
        emissiveIntensity: 0.08
      })
      this.blackPieceMat = new THREE.MeshPhysicalMaterial({
        color: skin.blackColor,
        roughness: skin.blackRoughness,
        metalness: skin.blackMetalness,
        clearcoat: coat,
        clearcoatRoughness: 0.08,
        emissive: skin.blackEmissive,
        emissiveIntensity: 0.2
      })
      this.whiteSelectedMat = new THREE.MeshPhysicalMaterial({
        color: 0x34d399,
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: coat,
        emissive: 0x059669,
        emissiveIntensity: 0.5
      })
      this.blackSelectedMat = new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        roughness: 0.18,
        metalness: 0.35,
        clearcoat: coat,
        emissive: 0xd97706,
        emissiveIntensity: 0.52
      })
    }

    this.whiteBaseMat = new THREE.MeshPhysicalMaterial({
      color: 0xe5dec9,
      roughness: 0.26,
      metalness: 0.25,
      clearcoat: this.clearcoatEnabled ? 0.75 : 0
    })
    this.blackBaseMat = new THREE.MeshPhysicalMaterial({
      color: 0x26150a,
      roughness: 0.26,
      metalness: 0.3,
      clearcoat: this.clearcoatEnabled ? 0.75 : 0
    })
    this.whiteRingMat = new THREE.MeshStandardMaterial({
      color: skin.ringWhiteColor,
      metalness: 0.88,
      roughness: 0.18
    })
    this.blackRingMat = new THREE.MeshStandardMaterial({
      color: skin.ringBlackColor,
      metalness: 0.88,
      roughness: 0.16
    })
  }

  private rebindAllMaterials(): void {
    this.pieceHolders.forEach((holder, sq) => {
      const data = holder.userData as PieceHolderUserData
      const isWhite = data.color === 'w'
      const isSelected = sq === this.selectedSquare
      data.pieceMesh.material = isWhite
        ? isSelected
          ? this.whiteSelectedMat
          : this.whitePieceMat
        : isSelected
          ? this.blackSelectedMat
          : this.blackPieceMat
      data.baseMesh.material = isWhite ? this.whiteBaseMat : this.blackBaseMat
      data.ringMesh.material = isWhite ? this.whiteRingMat : this.blackRingMat
    })
  }

  private createPieceHolder(piece: BoardPiece): THREE.Group {
    const isWhite = piece.color === 'w'
    const holder = new THREE.Group()

    const baseMesh = new THREE.Mesh(this.sharedBaseGeo, isWhite ? this.whiteBaseMat : this.blackBaseMat)
    baseMesh.position.y = 0.04
    baseMesh.castShadow = true
    baseMesh.receiveShadow = true
    holder.add(baseMesh)

    const ringMesh = new THREE.Mesh(this.sharedRingGeo, isWhite ? this.whiteRingMat : this.blackRingMat)
    ringMesh.rotation.x = Math.PI / 2
    ringMesh.position.y = 0.08
    holder.add(ringMesh)

    const pieceMesh = new THREE.Mesh(
      this.getGeometry(piece.type),
      isWhite ? this.whitePieceMat : this.blackPieceMat
    )
    pieceMesh.position.y = 0.08
    pieceMesh.castShadow = true
    pieceMesh.receiveShadow = true
    pieceMesh.rotation.y = (isWhite ? Math.PI / 2 : -Math.PI / 2) + this.facingOffsetAngle
    holder.add(pieceMesh)

    const pos = squareToWorld(piece.square)
    holder.position.set(pos.x, 0.09, pos.z)
    holder.userData = {
      square: piece.square,
      color: piece.color,
      type: piece.type,
      pieceMesh,
      baseMesh,
      ringMesh
    } satisfies PieceHolderUserData

    return holder
  }

  // Sincronización incremental (diff): solo actualiza piezas que cambiaron, sin reconstruir toda la escena
  public syncBoardPieces(pieces: BoardPiece[]): void {
    const desiredBySquare = new Map<string, BoardPiece>()
    for (const p of pieces) {
      desiredBySquare.set(p.square, p)
    }

    // 1. Eliminar piezas que ya no existen o cambiaron de dueño/tipo en esa casilla
    for (const [sq, holder] of Array.from(this.pieceHolders.entries())) {
      const desired = desiredBySquare.get(sq)
      const data = holder.userData as PieceHolderUserData
      if (!desired || desired.color !== data.color || desired.type !== data.type) {
        this.boardGroup.remove(holder)
        this.pieceHolders.delete(sq)
      } else {
        // Asegurar posición exacta en suelo
        const pos = squareToWorld(sq)
        holder.position.set(pos.x, 0.09, pos.z)
        holder.scale.set(1, 1, 1)
      }
    }

    // 2. Crear únicamente las piezas faltantes
    for (const [sq, piece] of desiredBySquare.entries()) {
      if (!this.pieceHolders.has(sq)) {
        const holder = this.createPieceHolder(piece)
        this.boardGroup.add(holder)
        this.pieceHolders.set(sq, holder)
      }
    }

    this.rebindAllMaterials()
  }

  public getPieceObject(square: string): THREE.Group | undefined {
    return this.pieceHolders.get(square)
  }

  public getAllPieceObjects(): THREE.Group[] {
    return Array.from(this.pieceHolders.values())
  }

  public reassignPieceSquare(from: string, to: string): THREE.Group | undefined {
    const holder = this.pieceHolders.get(from)
    if (!holder) return undefined
    this.pieceHolders.delete(from)
    const data = holder.userData as PieceHolderUserData
    data.square = to
    this.pieceHolders.set(to, holder)
    return holder
  }

  public detachPieceAt(square: string): THREE.Group | undefined {
    const holder = this.pieceHolders.get(square)
    if (!holder) return undefined
    this.pieceHolders.delete(square)
    return holder
  }

  public promotePieceVisual(square: string, newType: PieceType): THREE.Group | undefined {
    const holder = this.pieceHolders.get(square)
    if (!holder) return undefined
    const data = holder.userData as PieceHolderUserData
    data.type = newType
    data.pieceMesh.geometry = this.getGeometry(newType)
    return holder
  }

  public setSelectedSquare(square: string | null): void {
    this.selectedSquare = square
    this.rebindAllMaterials()
  }

  public rotateFacingOffset(): number {
    this.facingOffsetAngle = (this.facingOffsetAngle + Math.PI / 2) % (Math.PI * 2)
    this.pieceHolders.forEach(holder => {
      const data = holder.userData as PieceHolderUserData
      const isWhite = data.color === 'w'
      data.pieceMesh.rotation.y = (isWhite ? Math.PI / 2 : -Math.PI / 2) + this.facingOffsetAngle
    })
    return this.facingOffsetAngle
  }

  public dispose(): void {
    this.pieceHolders.forEach(holder => this.boardGroup.remove(holder))
    this.pieceHolders.clear()
    this.sharedBaseGeo.dispose()
    this.sharedRingGeo.dispose()
    this.highGeometries.forEach(g => g.dispose())
    this.lowGeometries.forEach(g => g.dispose())
    this.highGeometries.clear()
    this.lowGeometries.clear()
    this.disposeMaterials()
  }
}
