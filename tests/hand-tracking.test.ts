import test from 'node:test'
import assert from 'node:assert/strict'
import { AdaptivePointFilter, classifyHandLandmarks } from '../app/core/HandTrackingManager.ts'

function makeBaseLandmarks() {
  // 21 landmarks con muñeca en (0.5, 0.85)
  const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }))
  lm[0] = { x: 0.5, y: 0.85, z: 0, visibility: 1 } // wrist
  lm[5] = { x: 0.42, y: 0.65, z: 0, visibility: 1 }
  lm[9] = { x: 0.5, y: 0.62, z: 0, visibility: 1 }
  lm[17] = { x: 0.58, y: 0.66, z: 0, visibility: 1 }
  // Articulaciones PIP
  lm[6] = { x: 0.42, y: 0.55, z: 0, visibility: 1 }
  lm[10] = { x: 0.5, y: 0.52, z: 0, visibility: 1 }
  lm[14] = { x: 0.55, y: 0.55, z: 0, visibility: 1 }
  lm[18] = { x: 0.6, y: 0.58, z: 0, visibility: 1 }
  // Puntas inicialmente dobladas hacia la palma (FIST)
  lm[8] = { x: 0.44, y: 0.62, z: 0, visibility: 1 }
  lm[12] = { x: 0.5, y: 0.61, z: 0, visibility: 1 }
  lm[16] = { x: 0.54, y: 0.62, z: 0, visibility: 1 }
  lm[20] = { x: 0.58, y: 0.64, z: 0, visibility: 1 }
  return lm
}

test('HandTracking: clasifica correctamente FIST, POINTING, CANCEL (gesto V) y OPEN_HAND', () => {
  const fist = makeBaseLandmarks()
  assert.equal(classifyHandLandmarks(fist).gesture, 'FIST')

  const pointing = makeBaseLandmarks()
  pointing[8] = { x: 0.42, y: 0.35, z: 0, visibility: 1 }
  assert.equal(classifyHandLandmarks(pointing).gesture, 'POINTING')

  const cancelV = makeBaseLandmarks()
  cancelV[8] = { x: 0.4, y: 0.35, z: 0, visibility: 1 }
  cancelV[12] = { x: 0.5, y: 0.34, z: 0, visibility: 1 }
  assert.equal(classifyHandLandmarks(cancelV).gesture, 'CANCEL')

  const openHand = makeBaseLandmarks()
  openHand[8] = { x: 0.4, y: 0.35, z: 0, visibility: 1 }
  openHand[12] = { x: 0.5, y: 0.32, z: 0, visibility: 1 }
  openHand[16] = { x: 0.56, y: 0.36, z: 0, visibility: 1 }
  openHand[20] = { x: 0.62, y: 0.4, z: 0, visibility: 1 }
  assert.equal(classifyHandLandmarks(openHand).gesture, 'OPEN_HAND')
})

test('HandTracking: filtro adaptativo elimina micro-temblor y sigue movimientos reales', () => {
  const filter = new AdaptivePointFilter()
  const p0 = filter.update(0.5, 0.5)
  assert.deepEqual(p0, { x: 0.5, y: 0.5 })

  // Micro-temblor menor a zona muerta -> ignorado
  const jitter = filter.update(0.501, 0.501)
  assert.deepEqual(jitter, { x: 0.5, y: 0.5 })

  // Movimiento real -> avanza suavemente hacia destino
  const moved = filter.update(0.7, 0.5)
  assert.ok(moved.x > 0.5 && moved.x < 0.7)
})
