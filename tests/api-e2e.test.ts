import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'

const serverEntry = path.join(process.cwd(), '.output', 'server', 'index.mjs')

test('API Nitro E2E (servidor compilado): rutas, seguridad HTTP, NoSQL guard y activos GLB/Stockfish', async t => {
  if (!fs.existsSync(serverEntry)) {
    t.skip('Ejecuta npm run build antes de correr la prueba E2E de producción.')
    return
  }

  const port = 3199
  const baseUrl = `http://127.0.0.1:${port}`
  const proc = spawn(process.execPath, [serverEntry], {
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      MONGODB_URI: '',
      NUXT_PUBLIC_GOOGLE_CLIENT_ID: ''
    },
    stdio: ['ignore', 'pipe', 'pipe']
  })

  try {
    let ready = false
    for (let i = 0; i < 40; i++) {
      try {
        const probe = await fetch(`${baseUrl}/api/puzzles?all=true`)
        if (probe.ok) {
          ready = true
          break
        }
      } catch {
        // Esperar arranque
      }
      await new Promise(r => setTimeout(r, 200))
    }
    assert.equal(ready, true, 'El servidor Nitro compilado no arrancó a tiempo')

    // 1. Página principal y cabeceras de seguridad
    const home = await fetch(`${baseUrl}/`)
    assert.equal(home.status, 200)
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(home.headers.get('x-frame-options'), 'SAMEORIGIN')
    assert.equal(home.headers.get('cross-origin-opener-policy'), 'same-origin-allow-popups')
    assert.ok((home.headers.get('permissions-policy') || '').includes('camera=(self)'))

    // 2. Catálogo real de puzzles verificados
    const puzRes = await fetch(`${baseUrl}/api/puzzles?all=true`)
    assert.equal(puzRes.status, 200)
    const puzData = await puzRes.json()
    assert.equal(puzData.status, 'success')
    assert.equal(puzData.total, 16)

    // 3. Ruta protegida sin token -> 401
    const userRes = await fetch(`${baseUrl}/api/auth/user`)
    assert.equal(userRes.status, 401)

    // 4. Bloqueo de inyección NoSQL en login -> 401
    const nosqlRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: { $ne: null }, password: { $gt: '' } })
    })
    assert.equal(nosqlRes.status, 401)

    // 4b. Validación en registro (datos inválidos -> 400), logout limpio (-> 200) y Google sin configurar (-> 503)
    const badRegRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'a', email: 'invalido', password: '123' })
    })
    assert.equal(badRegRes.status, 400)

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' })
    assert.equal(logoutRes.status, 200)
    const logoutJson = await logoutRes.json()
    assert.equal(logoutJson.status, 'success')

    const googleUnconfRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'header.payload.signature' })
    })
    assert.equal(googleUnconfRes.status, 503)

    // 5. Endpoint stats y reto diario disponibles
    const statsRes = await fetch(`${baseUrl}/api/stats`)
    assert.equal(statsRes.status, 200)
    const statsJson = await statsRes.json()
    assert.ok(statsJson.dailyChallenge?.id)

    // 6. Activos estáticos críticos (GLB optimizado + Stockfish 18 local + música intro del menú)
    const glbRes = await fetch(`${baseUrl}/models/optimized/rey.glb`)
    assert.equal(glbRes.status, 200)
    const sfRes = await fetch(`${baseUrl}/stockfish/stockfish-18-lite-single.js`)
    assert.equal(sfRes.status, 200)
    const introRes = await fetch(`${baseUrl}/sounds/menu-intro.mp3`)
    assert.equal(introRes.status, 200)
  } finally {
    proc.kill()
  }
})
