import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { Chess } from 'chess.js'

const rootDir = process.cwd()

test('entorno base: dependencias críticas y activos locales presentes', () => {
  const chess = new Chess()
  assert.equal(chess.turn(), 'w')
  assert.equal(chess.moves().length, 20)

  const requiredAssets = [
    'public/models/peon.stl',
    'public/models/torre.stl',
    'public/models/caballo.stl',
    'public/models/alfil.stl',
    'public/models/reina.stl',
    'public/models/rey.stl',
    'public/sounds/move.mp3',
    'public/sounds/capture.mp3',
    'public/sounds/check.mp3',
    'public/sounds/gameover.mp3',
    'public/sounds/menu-intro.mp3',
    'public/stockfish/stockfish-18-lite-single.js',
    'public/stockfish/stockfish-18-lite-single.wasm',
    '.env.example'
  ]

  for (const rel of requiredAssets) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Falta recurso requerido: ${rel}`)
  }
})
