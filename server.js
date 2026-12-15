// server.js
// Servidor autoritativo Express + Socket.io para Harry Potter 3D Chess.
// Valida TODOS los movimientos con ChessEngine (chess.js), sincroniza relojes,
// soporta salas privadas/públicas, códigos de invitación, matchmaking, espectadores,
// reconexión segura, verificación JWT opcional y protección contra abuso (rate limiting).

import crypto from 'node:crypto'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { Server } from 'socket.io'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import { ChessEngine } from './shared/chess/ChessEngine.ts'

dotenv.config()

const ALLOWED_TIME_CONTROLS = new Set([60, 180, 300, 600, 900, 1800])
const DISCONNECT_GRACE_MS = 45_000
const RATE_WINDOW_MS = 5_000
const RATE_MAX_EVENTS = 40

function sanitizeUsername(input) {
  if (typeof input !== 'string') return 'Mago_Invitado'
  const cleaned = input.replace(/[<>"'`\\]/g, '').trim().slice(0, 28)
  return cleaned.length >= 2 ? cleaned : 'Mago_Invitado'
}

function sanitizeRoomCode(input) {
  if (typeof input !== 'string') return ''
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
}

function generateRoomCode(existingCodes) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = ''
    for (let i = 0; i < 6; i++) {
      code += alphabet[crypto.randomInt(0, alphabet.length)]
    }
    if (!existingCodes.has(code)) return code
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase()
}

function parseCorsOrigins(raw) {
  const fallback = ['http://localhost:3000', 'http://127.0.0.1:3000']
  if (!raw || typeof raw !== 'string') return fallback
  const list = raw
    .split(',')
    .map(s => s.trim())
    .filter(s => s.length > 0 && s !== '*')
  return list.length > 0 ? list : fallback
}

// Esquema compatible con colección Partida de MongoDB
const PartidaSchema = new mongoose.Schema(
  {
    jugadorBlanco: { type: String, required: true },
    jugadorNegro: { type: String, required: true },
    whiteUserId: { type: String, default: null },
    blackUserId: { type: String, default: null },
    resultado: { type: String, enum: ['w', 'b', 'draw'], required: true },
    motivoFin: { type: String, default: null },
    modo: { type: String, default: 'online' },
    ritmo: { type: String, required: true },
    duracionSegundos: { type: Number, default: 0 },
    movimientos: { type: Array, default: [] },
    pgn: { type: String, default: '' },
    fenFinal: { type: String, default: '' },
    fecha: { type: Date, default: Date.now }
  },
  { collection: 'partidas' }
)

const Partida = mongoose.models.Partida || mongoose.model('Partida', PartidaSchema)

export function createChessSocketServer(options = {}) {
  const corsOrigins = options.corsOrigins ?? parseCorsOrigins(process.env.CORS_ORIGIN)
  const mongoUri = options.mongoUri !== undefined ? options.mongoUri : process.env.MONGODB_URI
  const jwtSecret = options.jwtSecret !== undefined ? options.jwtSecret : process.env.JWT_SECRET

  const app = express()
  app.disable('x-powered-by')

  const httpServer = createServer(app)
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || corsOrigins.includes(origin)) {
          callback(null, true)
        } else {
          callback(new Error('Origen CORS no autorizado'))
        }
      },
      methods: ['GET', 'POST'],
      credentials: true
    },
    maxHttpBufferSize: 1e5, // 100 KB max payload
    pingTimeout: 20_000,
    pingInterval: 10_000
  })

  if (mongoUri) {
    mongoose
      .connect(mongoUri)
      .then(() => console.log('🔮 Conectado a MongoDB para servidor Socket.io'))
      .catch(err => console.warn('⚠️ MongoDB no disponible para Socket.io (modo memoria):', err.message))
  }

  /** @type {Map<string, any>} */
  const rooms = new Map()
  /** @type {Map<string, string>} */
  const codeToRoomId = new Map()
  /** @type {Map<number, Array<{ socket: any; username: string; userId: string | null; elo: number; joinedAt: number }>>} */
  const matchmakingQueues = new Map()

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      activeRooms: rooms.size,
      timestamp: Date.now()
    })
  })

  function checkRateLimit(socket) {
    const now = Date.now()
    if (!socket.data.rateBucket) {
      socket.data.rateBucket = { count: 0, resetAt: now + RATE_WINDOW_MS }
    }
    if (now > socket.data.rateBucket.resetAt) {
      socket.data.rateBucket = { count: 1, resetAt: now + RATE_WINDOW_MS }
      return true
    }
    socket.data.rateBucket.count++
    return socket.data.rateBucket.count <= RATE_MAX_EVENTS
  }

  function buildRoomStateForRole(room, role) {
    const status = room.engine.getStatus()
    return {
      roomId: room.roomId,
      code: room.code,
      isPrivate: room.isPrivate,
      status: room.status,
      timeControlSeconds: room.timeControlSeconds,
      incrementSeconds: room.incrementSeconds,
      fen: status.fen,
      pgn: status.pgn,
      turn: status.turn,
      white: room.white
        ? {
            username: room.white.username,
            userId: room.white.userId,
            elo: room.white.elo,
            connected: room.white.connected
          }
        : null,
      black: room.black
        ? {
            username: room.black.username,
            userId: room.black.userId,
            elo: room.black.elo,
            connected: room.black.connected
          }
        : null,
      whiteTimeMs: Math.max(0, Math.round(room.whiteTimeMs)),
      blackTimeMs: Math.max(0, Math.round(room.blackTimeMs)),
      spectatorCount: room.spectators.size,
      yourRole: role,
      drawOfferBy: room.drawOfferBy,
      winner: status.winner,
      endReason: status.endReason,
      moves: room.engine.getHistory()
    }
  }

  function broadcastRoomState(room, eventName = 'estado_sala') {
    if (room.white?.socketId) {
      io.to(room.white.socketId).emit(eventName, buildRoomStateForRole(room, 'w'))
    }
    if (room.black?.socketId) {
      io.to(room.black.socketId).emit(eventName, buildRoomStateForRole(room, 'b'))
    }
    for (const specId of room.spectators) {
      io.to(specId).emit(eventName, buildRoomStateForRole(room, 'spectator'))
    }
  }

  function listPublicRooms() {
    const list = []
    for (const room of rooms.values()) {
      if (room.isPrivate || room.status === 'finished') continue
      list.push({
        roomId: room.roomId,
        code: room.code,
        hostName: room.white?.username || room.black?.username || 'Mago',
        timeControlSeconds: room.timeControlSeconds,
        incrementSeconds: room.incrementSeconds,
        isPrivate: room.isPrivate,
        status: room.status,
        spectatorCount: room.spectators.size,
        createdAt: room.createdAt
      })
    }
    return list.sort((a, b) => b.createdAt - a.createdAt).slice(0, 30)
  }

  async function persistFinishedRoom(room) {
    if (room.persisted) return
    room.persisted = true
    const status = room.engine.getStatus()
    if (!status.isGameOver || !status.winner) return

    if (mongoose.connection.readyState === 1) {
      try {
        await Partida.create({
          jugadorBlanco: room.white?.username || 'Blancas',
          jugadorNegro: room.black?.username || 'Negras',
          whiteUserId: room.white?.userId || null,
          blackUserId: room.black?.userId || null,
          resultado: status.winner,
          motivoFin: status.endReason,
          modo: 'online',
          ritmo: `${Math.round(room.timeControlSeconds / 60)}+${room.incrementSeconds}`,
          duracionSegundos: Math.max(1, Math.round((Date.now() - (room.startedAt || room.createdAt)) / 1000)),
          movimientos: room.engine.getSanHistory(),
          pgn: status.pgn,
          fenFinal: status.fen
        })
      } catch (err) {
        console.error('[Socket] Error guardando partida en MongoDB:', err.message)
      }
    }
  }

  function finishRoom(room) {
    room.status = 'finished'
    room.drawOfferBy = null
    if (room.disconnectTimers.w) clearTimeout(room.disconnectTimers.w)
    if (room.disconnectTimers.b) clearTimeout(room.disconnectTimers.b)
    broadcastRoomState(room, 'partida_finalizada')
    persistFinishedRoom(room)
  }

  function getSocketRoleInRoom(room, socketId) {
    if (room.white?.socketId === socketId) return 'w'
    if (room.black?.socketId === socketId) return 'b'
    if (room.spectators.has(socketId)) return 'spectator'
    return null
  }

  function removeFromQueues(socketId) {
    for (const [tc, queue] of matchmakingQueues.entries()) {
      const filtered = queue.filter(item => item.socket.id !== socketId)
      if (filtered.length === 0) matchmakingQueues.delete(tc)
      else matchmakingQueues.set(tc, filtered)
    }
  }

  function detachSocketFromCurrentRoom(socket, isDisconnect = false) {
    const roomId = socket.data.roomId
    if (!roomId) return
    const room = rooms.get(roomId)
    socket.data.roomId = null
    socket.leave(roomId)
    if (!room) return

    if (room.spectators.has(socket.id)) {
      room.spectators.delete(socket.id)
      broadcastRoomState(room)
      return
    }

    const role = getSocketRoleInRoom(room, socket.id)
    if (role !== 'w' && role !== 'b') return
    const seat = role === 'w' ? room.white : room.black
    if (!seat) return

    if (room.status === 'waiting') {
      // Sala aún en espera -> eliminarla si el anfitrión sale
      rooms.delete(room.roomId)
      codeToRoomId.delete(room.code)
      return
    }

    if (room.status === 'playing') {
      if (isDisconnect) {
        seat.connected = false
        broadcastRoomState(room)
        // Ventana de reconexión antes de declarar abandono
        room.disconnectTimers[role] = setTimeout(() => {
          if (room.status === 'playing' && !seat.connected) {
            room.engine.declareAbandonment(role)
            finishRoom(room)
          }
        }, DISCONNECT_GRACE_MS)
      } else {
        // Salida voluntaria en mitad de partida = abandono inmediato
        room.engine.declareAbandonment(role)
        finishRoom(room)
      }
    }
  }

  // Reloj autoritativo del servidor (tick cada 250ms)
  const clockInterval = setInterval(() => {
    const now = Date.now()
    for (const room of rooms.values()) {
      if (room.status !== 'playing') continue
      const elapsed = now - room.lastTickAt
      room.lastTickAt = now
      const turn = room.engine.getTurn()
      if (turn === 'w') {
        room.whiteTimeMs -= elapsed
        if (room.whiteTimeMs <= 0) {
          room.whiteTimeMs = 0
          room.engine.declareTimeout('w')
          finishRoom(room)
          continue
        }
      } else {
        room.blackTimeMs -= elapsed
        if (room.blackTimeMs <= 0) {
          room.blackTimeMs = 0
          room.engine.declareTimeout('b')
          finishRoom(room)
          continue
        }
      }

      if (now - room.lastClockBroadcastAt >= 1000) {
        room.lastClockBroadcastAt = now
        io.to(room.roomId).emit('reloj_actualizado', {
          roomId: room.roomId,
          whiteTimeMs: Math.round(room.whiteTimeMs),
          blackTimeMs: Math.round(room.blackTimeMs),
          turn
        })
      }
    }
  }, 250)

  // Middleware opcional de autenticación JWT en handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (token && typeof token === 'string' && jwtSecret) {
      try {
        const decoded = jwt.verify(token, jwtSecret)
        socket.data.authUser = {
          userId: String(decoded.id),
          username: sanitizeUsername(decoded.username)
        }
      } catch {
        // Token inválido: degradar a invitado sin bloquear conexión
        socket.data.authUser = null
      }
    }
    next()
  })

  io.on('connection', socket => {
    const getIdentity = payloadUser => {
      if (socket.data.authUser) {
        return {
          userId: socket.data.authUser.userId,
          username: socket.data.authUser.username,
          elo: Math.min(3200, Math.max(400, Number(payloadUser?.elo) || 1200))
        }
      }
      return {
        userId: null,
        username: sanitizeUsername(typeof payloadUser === 'string' ? payloadUser : payloadUser?.username),
        elo: Math.min(3200, Math.max(400, Number(payloadUser?.elo) || 1200))
      }
    }

    const guard = () => {
      if (!checkRateLimit(socket)) {
        socket.emit('error_evento', {
          code: 'RATE_LIMIT',
          message: 'Demasiadas solicitudes. Reduce la frecuencia.'
        })
        return false
      }
      return true
    }

    socket.on('listar_salas', () => {
      if (!guard()) return
      socket.emit('salas_publicas', listPublicRooms())
    })

    socket.on('crear_sala', (payload = {}) => {
      if (!guard()) return
      removeFromQueues(socket.id)
      detachSocketFromCurrentRoom(socket, false)

      const timeControl = ALLOWED_TIME_CONTROLS.has(Number(payload.timeControlSeconds))
        ? Number(payload.timeControlSeconds)
        : 600
      const increment = Math.min(30, Math.max(0, Math.round(Number(payload.incrementSeconds) || 0)))
      const isPrivate = Boolean(payload.isPrivate)
      const preferredColor = payload.preferredColor === 'w' || payload.preferredColor === 'b'
        ? payload.preferredColor
        : Math.random() < 0.5
          ? 'w'
          : 'b'

      const identity = getIdentity(payload.usuario)
      const roomId = `room_${crypto.randomUUID().slice(0, 12)}`
      const code = generateRoomCode(codeToRoomId)
      const sessionToken = crypto.randomBytes(16).toString('hex')

      const playerSeat = {
        socketId: socket.id,
        sessionToken,
        userId: identity.userId,
        username: identity.username,
        elo: identity.elo,
        connected: true
      }

      const room = {
        roomId,
        code,
        isPrivate,
        status: 'waiting',
        timeControlSeconds: timeControl,
        incrementSeconds: increment,
        engine: new ChessEngine(),
        white: preferredColor === 'w' ? playerSeat : null,
        black: preferredColor === 'b' ? playerSeat : null,
        whiteTimeMs: timeControl * 1000,
        blackTimeMs: timeControl * 1000,
        spectators: new Set(),
        drawOfferBy: null,
        createdAt: Date.now(),
        startedAt: null,
        lastTickAt: Date.now(),
        lastClockBroadcastAt: Date.now(),
        disconnectTimers: { w: null, b: null },
        persisted: false
      }

      rooms.set(roomId, room)
      codeToRoomId.set(code, roomId)
      socket.join(roomId)
      socket.data.roomId = roomId

      socket.emit('sala_creada', {
        sessionToken,
        room: buildRoomStateForRole(room, preferredColor)
      })
      io.emit('salas_publicas', listPublicRooms())
    })

    socket.on('unirse_sala', (payload = {}) => {
      if (!guard()) return
      const code = sanitizeRoomCode(payload.code || payload.salaId)
      const roomId = codeToRoomId.get(code) || (rooms.has(payload.roomId) ? payload.roomId : null)
      if (!roomId) {
        socket.emit('error_evento', { code: 'ROOM_NOT_FOUND', message: 'Sala no encontrada.' })
        return
      }

      const room = rooms.get(roomId)
      if (!room || room.status !== 'waiting') {
        socket.emit('error_evento', {
          code: 'ROOM_FULL',
          message: 'La sala ya está completa o finalizó. Puedes entrar como espectador.'
        })
        return
      }

      removeFromQueues(socket.id)
      detachSocketFromCurrentRoom(socket, false)

      const identity = getIdentity(payload.usuario)
      const sessionToken = crypto.randomBytes(16).toString('hex')
      const assignedRole = room.white ? 'b' : 'w'
      const seat = {
        socketId: socket.id,
        sessionToken,
        userId: identity.userId,
        username: identity.username,
        elo: identity.elo,
        connected: true
      }

      if (assignedRole === 'w') room.white = seat
      else room.black = seat

      room.status = 'playing'
      room.startedAt = Date.now()
      room.lastTickAt = Date.now()
      room.lastClockBroadcastAt = Date.now()

      socket.join(room.roomId)
      socket.data.roomId = room.roomId

      socket.emit('sesion_asignada', { roomId: room.roomId, sessionToken, role: assignedRole })
      broadcastRoomState(room, 'partida_iniciada')
      io.emit('salas_publicas', listPublicRooms())
    })

    socket.on('buscar_partida', (payload = {}) => {
      if (!guard()) return
      removeFromQueues(socket.id)
      detachSocketFromCurrentRoom(socket, false)

      const rawTime = Number(payload.timeControlSeconds ?? payload.ritmo)
      const tc = ALLOWED_TIME_CONTROLS.has(rawTime) ? rawTime : 600
      const identity = getIdentity(payload.usuario)

      const queue = matchmakingQueues.get(tc) ?? []
      // Limpiar sockets caídos de la cola
      const activeQueue = queue.filter(item => item.socket.connected && item.socket.id !== socket.id)

      if (activeQueue.length > 0) {
        const opponent = activeQueue.shift()
        if (activeQueue.length === 0) matchmakingQueues.delete(tc)
        else matchmakingQueues.set(tc, activeQueue)

        const roomId = `match_${crypto.randomUUID().slice(0, 12)}`
        const code = generateRoomCode(codeToRoomId)
        const whiteIsOpponent = Math.random() < 0.5
        const tokenA = crypto.randomBytes(16).toString('hex')
        const tokenB = crypto.randomBytes(16).toString('hex')

        const oppSeat = {
          socketId: opponent.socket.id,
          sessionToken: tokenA,
          userId: opponent.userId,
          username: opponent.username,
          elo: opponent.elo,
          connected: true
        }
        const curSeat = {
          socketId: socket.id,
          sessionToken: tokenB,
          userId: identity.userId,
          username: identity.username,
          elo: identity.elo,
          connected: true
        }

        const room = {
          roomId,
          code,
          isPrivate: false,
          status: 'playing',
          timeControlSeconds: tc,
          incrementSeconds: 0,
          engine: new ChessEngine(),
          white: whiteIsOpponent ? oppSeat : curSeat,
          black: whiteIsOpponent ? curSeat : oppSeat,
          whiteTimeMs: tc * 1000,
          blackTimeMs: tc * 1000,
          spectators: new Set(),
          drawOfferBy: null,
          createdAt: Date.now(),
          startedAt: Date.now(),
          lastTickAt: Date.now(),
          lastClockBroadcastAt: Date.now(),
          disconnectTimers: { w: null, b: null },
          persisted: false
        }

        rooms.set(roomId, room)
        codeToRoomId.set(code, roomId)

        opponent.socket.join(roomId)
        socket.join(roomId)
        opponent.socket.data.roomId = roomId
        socket.data.roomId = roomId

        opponent.socket.emit('sesion_asignada', {
          roomId,
          sessionToken: tokenA,
          role: whiteIsOpponent ? 'w' : 'b'
        })
        socket.emit('sesion_asignada', {
          roomId,
          sessionToken: tokenB,
          role: whiteIsOpponent ? 'b' : 'w'
        })

        broadcastRoomState(room, 'partida_iniciada')
        // Compatibilidad con evento original partida_encontrada
        io.to(opponent.socket.id).emit('partida_encontrada', {
          salaId: roomId,
          code,
          blancas: room.white.username,
          negras: room.black.username,
          tuColor: whiteIsOpponent ? 'w' : 'b'
        })
        io.to(socket.id).emit('partida_encontrada', {
          salaId: roomId,
          code,
          blancas: room.white.username,
          negras: room.black.username,
          tuColor: whiteIsOpponent ? 'b' : 'w'
        })
        io.emit('salas_publicas', listPublicRooms())
      } else {
        activeQueue.push({
          socket,
          username: identity.username,
          userId: identity.userId,
          elo: identity.elo,
          joinedAt: Date.now()
        })
        matchmakingQueues.set(tc, activeQueue)
        socket.emit('esperando_oponente', { timeControlSeconds: tc })
      }
    })

    socket.on('cancelar_busqueda', () => {
      if (!guard()) return
      removeFromQueues(socket.id)
      socket.emit('busqueda_cancelada')
    })

    socket.on('unirse_espectador', (payload = {}) => {
      if (!guard()) return
      const code = sanitizeRoomCode(payload.code || payload.salaId)
      const roomId = codeToRoomId.get(code) || (rooms.has(payload.salaId) ? payload.salaId : null)
      const room = roomId ? rooms.get(roomId) : null
      if (!room) {
        socket.emit('error_evento', { code: 'ROOM_NOT_FOUND', message: 'No existe una sala con ese código.' })
        return
      }
      detachSocketFromCurrentRoom(socket, false)
      room.spectators.add(socket.id)
      socket.join(room.roomId)
      socket.data.roomId = room.roomId
      socket.emit('espectador_conectado', buildRoomStateForRole(room, 'spectator'))
      broadcastRoomState(room)
    })

    socket.on('reconectar_sala', (payload = {}) => {
      if (!guard()) return
      const room = rooms.get(payload.roomId)
      if (!room || typeof payload.sessionToken !== 'string') {
        socket.emit('error_evento', { code: 'RECONNECT_FAILED', message: 'Sesión de sala expirada.' })
        return
      }
      let role = null
      if (room.white?.sessionToken === payload.sessionToken) role = 'w'
      else if (room.black?.sessionToken === payload.sessionToken) role = 'b'

      if (!role) {
        socket.emit('error_evento', { code: 'RECONNECT_DENIED', message: 'Token de sala inválido.' })
        return
      }

      const seat = role === 'w' ? room.white : room.black
      seat.socketId = socket.id
      seat.connected = true
      if (room.disconnectTimers[role]) {
        clearTimeout(room.disconnectTimers[role])
        room.disconnectTimers[role] = null
      }
      socket.join(room.roomId)
      socket.data.roomId = room.roomId
      broadcastRoomState(room)
    })

    socket.on('enviar_movimiento', (payload = {}) => {
      if (!guard()) return
      const roomId = payload.roomId || payload.salaId || socket.data.roomId
      const room = rooms.get(roomId)
      if (!room || room.status !== 'playing') {
        socket.emit('error_evento', { code: 'INVALID_ROOM', message: 'No hay una partida activa.' })
        return
      }

      const role = getSocketRoleInRoom(room, socket.id)
      if (role !== 'w' && role !== 'b') {
        socket.emit('error_evento', {
          code: 'SPECTATOR_READONLY',
          message: 'Los espectadores no pueden enviar movimientos.'
        })
        return
      }

      if (!room.engine.validateTurn(role)) {
        socket.emit('error_evento', {
          code: 'NOT_YOUR_TURN',
          message: 'No es tu turno.'
        })
        socket.emit('estado_sala', buildRoomStateForRole(room, role))
        return
      }

      const from = typeof payload.from === 'string' ? payload.from.trim().toLowerCase() : ''
      const to = typeof payload.to === 'string' ? payload.to.trim().toLowerCase() : ''
      const promotion = ['q', 'r', 'b', 'n'].includes(payload.promotion) ? payload.promotion : undefined

      if (!/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) {
        socket.emit('error_evento', { code: 'BAD_COORDS', message: 'Coordenadas inválidas.' })
        return
      }

      // Actualizar reloj del jugador que movió + aplicar incremento
      const now = Date.now()
      const elapsed = now - room.lastTickAt
      room.lastTickAt = now
      if (role === 'w') {
        room.whiteTimeMs = Math.max(0, room.whiteTimeMs - elapsed)
        if (room.whiteTimeMs <= 0) {
          room.engine.declareTimeout('w')
          finishRoom(room)
          return
        }
      } else {
        room.blackTimeMs = Math.max(0, room.blackTimeMs - elapsed)
        if (room.blackTimeMs <= 0) {
          room.engine.declareTimeout('b')
          finishRoom(room)
          return
        }
      }

      const result = room.engine.makeMove({ from, to, promotion })
      if (!result.ok || !result.move) {
        socket.emit('error_evento', {
          code: 'ILLEGAL_MOVE',
          message: result.error || 'Movimiento ilegal rechazado por el servidor.'
        })
        socket.emit('estado_sala', buildRoomStateForRole(room, role))
        return
      }

      // Añadir incremento tras jugada válida
      if (room.incrementSeconds > 0) {
        if (role === 'w') room.whiteTimeMs += room.incrementSeconds * 1000
        else room.blackTimeMs += room.incrementSeconds * 1000
      }

      // Cancelar oferta de tablas pendiente si el rival mueve
      if (room.drawOfferBy && room.drawOfferBy !== role) {
        room.drawOfferBy = null
      }

      io.to(room.roomId).emit('movimiento_aceptado', {
        roomId: room.roomId,
        move: result.move,
        fen: room.engine.getFen(),
        whiteTimeMs: Math.round(room.whiteTimeMs),
        blackTimeMs: Math.round(room.blackTimeMs)
      })

      if (room.engine.isGameOver()) {
        finishRoom(room)
      } else {
        broadcastRoomState(room)
      }
    })

    socket.on('ofrecer_tablas', () => {
      if (!guard()) return
      const room = rooms.get(socket.data.roomId)
      if (!room || room.status !== 'playing') return
      const role = getSocketRoleInRoom(room, socket.id)
      if (role !== 'w' && role !== 'b') return
      room.drawOfferBy = role
      broadcastRoomState(room)
    })

    socket.on('responder_tablas', (payload = {}) => {
      if (!guard()) return
      const room = rooms.get(socket.data.roomId)
      if (!room || room.status !== 'playing' || !room.drawOfferBy) return
      const role = getSocketRoleInRoom(room, socket.id)
      if ((role !== 'w' && role !== 'b') || role === room.drawOfferBy) return

      if (payload.accept === true) {
        room.engine.agreeDraw()
        finishRoom(room)
      } else {
        room.drawOfferBy = null
        broadcastRoomState(room)
      }
    })

    socket.on('rendirse', () => {
      if (!guard()) return
      const room = rooms.get(socket.data.roomId)
      if (!room || room.status !== 'playing') return
      const role = getSocketRoleInRoom(room, socket.id)
      if (role !== 'w' && role !== 'b') return
      room.engine.resign(role)
      finishRoom(room)
    })

    socket.on('abandonar_sala', () => {
      if (!guard()) return
      removeFromQueues(socket.id)
      detachSocketFromCurrentRoom(socket, false)
      io.emit('salas_publicas', listPublicRooms())
    })

    socket.on('disconnect', () => {
      removeFromQueues(socket.id)
      detachSocketFromCurrentRoom(socket, true)
      io.emit('salas_publicas', listPublicRooms())
    })
  })

  return {
    app,
    httpServer,
    io,
    close: async () => {
      clearInterval(clockInterval)
      for (const room of rooms.values()) {
        if (room.disconnectTimers.w) clearTimeout(room.disconnectTimers.w)
        if (room.disconnectTimers.b) clearTimeout(room.disconnectTimers.b)
      }
      await new Promise(resolve => io.close(() => resolve()))
    }
  }
}

// Ejecutar directamente cuando se invoca con `node server.js`
const isMainModule =
  process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()

if (isMainModule) {
  const PORT = Number(process.env.PORT_SOCKET) || 3001
  const { httpServer } = createChessSocketServer()
  httpServer.listen(PORT, () => {
    console.log(`🚀 Servidor autoritativo Socket.io escuchando en http://localhost:${PORT}`)
  })
}
