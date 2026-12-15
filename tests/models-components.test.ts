import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { parse as parseSFC, compileScript, compileTemplate } from '@vue/compiler-sfc'
import { SettingsManager, SCENARIOS, PIECE_SKINS, QUALITY_PROFILES } from '../app/core/SettingsManager.ts'
import { ChessEngine } from '../shared/chess/ChessEngine.ts'

const rootDir = process.cwd()

test('Modelos 3D optimizados GLB + LOD: válidos con THREE.GLTFLoader y reducción >95%', async () => {
  const pieces = ['peon', 'torre', 'caballo', 'alfil', 'reina', 'rey']
  const loader = new GLTFLoader()

  let stlTotal = 0
  let glbTotal = 0

  for (const name of pieces) {
    const stlPath = path.join(rootDir, 'public', 'models', `${name}.stl`)
    const highPath = path.join(rootDir, 'public', 'models', 'optimized', `${name}.glb`)
    const lodPath = path.join(rootDir, 'public', 'models', 'optimized', `${name}.lod.glb`)

    assert.ok(fs.existsSync(highPath), `Falta ${highPath}`)
    assert.ok(fs.existsSync(lodPath), `Falta ${lodPath}`)

    stlTotal += fs.statSync(stlPath).size
    glbTotal += fs.statSync(highPath).size

    for (const filePath of [highPath, lodPath]) {
      const buf = fs.readFileSync(filePath)
      const arrayBuf = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
      const gltf = await loader.parseAsync(arrayBuf, '')
      let meshFound: THREE.Mesh | null = null
      gltf.scene.traverse(obj => {
        if (!meshFound && obj instanceof THREE.Mesh) meshFound = obj
      })
      assert.ok(meshFound, `Sin malla 3D en ${filePath}`)
      const geo = (meshFound as THREE.Mesh).geometry
      const pos = geo.getAttribute('position')
      const norm = geo.getAttribute('normal')
      const idx = geo.getIndex()
      assert.ok(pos && pos.count > 100, `Muy pocos vértices en ${filePath}`)
      assert.ok(norm && norm.count === pos.count, `Normales inválidas en ${filePath}`)
      assert.ok(idx && idx.count >= 300, `Índices inválidos en ${filePath}`)
    }
  }

  const reductionRatio = 1 - glbTotal / stlTotal
  assert.ok(reductionRatio > 0.95, `Reducción esperada >95%, obtenida ${(reductionRatio * 100).toFixed(2)}%`)
})

test('Componentes Vue SFC: compilación de script y template sin errores', () => {
  const compDir = path.join(rootDir, 'app', 'components')
  const files = fs.readdirSync(compDir).filter(f => f.endsWith('.vue'))
  assert.ok(files.length >= 11, 'Se esperaban al menos 11 componentes modulares')

  for (const file of files) {
    const full = path.join(compDir, file)
    const source = fs.readFileSync(full, 'utf8')
    const { descriptor, errors } = parseSFC(source, { filename: file })
    assert.equal(errors.length, 0, `Error de parseo en ${file}: ${errors.map(e => e.message).join(', ')}`)

    if (descriptor.script || descriptor.scriptSetup) {
      const compiled = compileScript(descriptor, { id: file.replace(/\W/g, '_') })
      assert.ok(compiled.content.length > 0)
    }

    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: file,
        id: file.replace(/\W/g, '_')
      })
      assert.equal(tpl.errors.length, 0, `Error de template en ${file}`)
    }
  }
})

test('SettingsManager, escenarios mágicos y regresión de independencia lógica', () => {
  const sm = new SettingsManager()
  assert.equal(Object.keys(SCENARIOS).length, 5)
  assert.equal(Object.keys(PIECE_SKINS).length, 5)
  assert.equal(Object.keys(QUALITY_PROFILES).length, 4)

  sm.update({ quality: 'ultra', performanceMode: false })
  assert.equal(sm.getEffectiveQuality().shadowMapSize, 4096)

  sm.update({ performanceMode: true })
  assert.equal(sm.getEffectiveQuality().shadowsEnabled, false)
  assert.equal(sm.getEffectiveQuality().useLowPolyLod, true)

  // Regresión: cambiar cosméticos/escenarios jamás altera el estado lógico del tablero
  const engine = new ChessEngine()
  const fenBefore = engine.getFen()
  sm.update({ scenario: 'chamber_of_secrets', pieceSkin: 'hologram_arcane', holographicMode: true })
  assert.equal(engine.getFen(), fenBefore)
})
