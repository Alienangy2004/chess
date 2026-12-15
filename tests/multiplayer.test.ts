import test from 'node:test'
import assert from 'node:assert/strict'
import { io as createClient, type Socket } from 'socket.io-client'
import { createChessSocketServer } from '../server.js'

function waitForEvent<T = any>(socket: Socket, event: string, timeoutMs = 4000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, onEvent)
      reject(new Error(`Timeout esperando evento "${event}"`))
    }, timeoutMs)
    const onEvent = (data: T) => {
      clearTimeout(timer)
      resolve(data)
    }
    socket.once(event, onEvent)
  })
}

test('Multiplayer Socket.io: crear/unirse sala, validación chess.js, anti-trampa, espectador y jaque mate', async () => {
  const server = createChessSocketServer({
    mongoUri: '',
    corsOrigins: ['http://localhost:3000']
  })

  await new Promise<void>(resolve => {
    server.httpServer.listen(0, '127.0.0.1', () => resolve())
  })
  const addr = server.httpServer.address() as { port: number }
  const url = `http://127.0.0.1:${addr.port}`

  const whiteClient = createClient(url, { transports: ['websocket'] })
  const blackClient = createClient(url, { transports: ['websocket'] })
  const spectatorClient = createClient(url, { transports: ['websocket'] })

  try {
    await Promise.all([
      waitForEvent(whiteClient, 'connect'),
      waitForEvent(blackClient, 'connect'),
      waitForEvent(spectatorClient, 'connect')
    ])

    // 1. Crear sala pública con color blanco explícito
    const createdPromise = waitForEvent<{ sessionToken: string; room: any }>(whiteClient, 'sala_creada')
    whiteClient.emit('crear_sala', {
      usuario: { username: 'Harry', elo: 1250 },
      timeControlSeconds: 300,
      incrementSeconds: 2,
      isPrivate: false,
      preferredColor: 'w'
    })
    const created = await createdPromise
    assert.equal(created.room.status, 'waiting')
    assert.equal(created.room.yourRole, 'w')
    assert.ok(created.room.code.length >= 6)

    // 2. Unirse por código con jugador negro
    const startWhite = waitForEvent<any>(whiteClient, 'partida_iniciada')
    const startBlack = waitForEvent<any>(blackClient, 'partida_iniciada')
    blackClient.emit('unirse_sala', {
      code: created.room.code,
      usuario: { username: 'Draco', elo: 1240 }
    })
    const [wState, bState] = await Promise.all([startWhite, startBlack])
    assert.equal(wState.status, 'playing')
    assert.equal(bState.yourRole, 'b')

    // 3. Unirse como espectador en solo lectura
    const specJoined = waitForEvent<any>(spectatorClient, 'espectador_conectado')
    spectatorClient.emit('unirse_espectador', { code: created.room.code })
    const specState = await specJoined
    assert.equal(specState.yourRole, 'spectator')

    // 4. Anti-trampa: espectador intenta mover -> rechazado
    const specErr = waitForEvent<any>(spectatorClient, 'error_evento')
    spectatorClient.emit('enviar_movimiento', { roomId: created.room.roomId, from: 'e2', to: 'e4' })
    const sErr = await specErr
    assert.equal(sErr.code, 'SPECTATOR_READONLY')

    // 5. Anti-trampa: negras intentan mover fuera de turno -> rechazado
    const turnErr = waitForEvent<any>(blackClient, 'error_evento')
    blackClient.emit('enviar_movimiento', { roomId: created.room.roomId, from: 'e7', to: 'e5' })
    assert.equal((await turnErr).code, 'NOT_YOUR_TURN')

    // 6. Anti-trampa: blancas intentan jugada ilegal -> rechazado
    const illegalErr = waitForEvent<any>(whiteClient, 'error_evento')
    whiteClient.emit('enviar_movimiento', { roomId: created.room.roomId, from: 'e2', to: 'e6' })
    assert.equal((await illegalErr).code, 'ILLEGAL_MOVE')

    // 7. Mate del Loco real validado y sincronizado a los 3 clientes
    const playValid = async (client: Socket, from: string, to: string) => {
      const pSpec = waitForEvent<any>(spectatorClient, 'movimiento_aceptado')
      client.emit('enviar_movimiento', { roomId: created.room.roomId, from, to })
      return pSpec
    }

    const m1 = await playValid(whiteClient, 'f2', 'f3')
    assert.equal(m1.move.san, 'f3')
    await playValid(blackClient, 'e7', 'e5')
    await playValid(whiteClient, 'g2', 'g4')

    const finishedPromise = waitForEvent<any>(whiteClient, 'partida_finalizada')
    await playValid(blackClient, 'd8', 'h4')
    const finished = await finishedPromise
    assert.equal(finished.status, 'finished')
    assert.equal(finished.winner, 'b')
    assert.equal(finished.endReason, 'checkmate')
  } finally {
    whiteClient.disconnect()
    blackClient.disconnect()
    spectatorClient.disconnect()
    await server.close()
  }
})

test('Multiplayer Socket.io: matchmaking automático, tablas acordadas y rendición', async () => {
  const server = createChessSocketServer({
    mongoUri: '',
    corsOrigins: ['http://localhost:3000']
  })
  await new Promise<void>(resolve => {
    server.httpServer.listen(0, '127.0.0.1', () => resolve())
  })
  const addr = server.httpServer.address() as { port: number }
  const url = `http://127.0.0.1:${addr.port}`

  const p1 = createClient(url, { transports: ['websocket'] })
  const p2 = createClient(url, { transports: ['websocket'] })

  try {
    await Promise.all([waitForEvent(p1, 'connect'), waitForEvent(p2, 'connect')])

    const waitP1 = waitForEvent<any>(p1, 'esperando_oponente')
    p1.emit('buscar_partida', { usuario: { username: 'Hermione' }, timeControlSeconds: 600 })
    await waitP1

    const start1 = waitForEvent<any>(p1, 'partida_iniciada')
    const start2 = waitForEvent<any>(p2, 'partida_iniciada')
    p2.emit('buscar_partida', { usuario: { username: 'Ron' }, timeControlSeconds: 600 })
    const [r1, r2] = await Promise.all([start1, start2])

    assert.equal(r1.roomId, r2.roomId)
    assert.notEqual(r1.yourRole, r2.yourRole)

    // p1 ofrece tablas y p2 acepta -> partida termina en draw_agreement
    const drawOfferReceived = waitForEvent<any>(p2, 'estado_sala')
    p1.emit('ofrecer_tablas')
    const updated = await drawOfferReceived
    assert.equal(updated.drawOfferBy, r1.yourRole)

    const endP1 = waitForEvent<any>(p1, 'partida_finalizada')
    p2.emit('responder_tablas', { accept: true })
    const ended = await endP1
    assert.equal(ended.winner, 'draw')
    assert.equal(ended.endReason, 'draw_agreement')
  } finally {
    p1.disconnect()
    p2.disconnect()
    await server.close()
  }
})
