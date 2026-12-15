// app/core/MultiplayerManager.ts
// Cliente real Socket.io conectado al servidor autoritativo server.js.

import { io, type Socket } from 'socket.io-client'
import type {
  ConnectionStatus,
  MoveRecord,
  OnlineRoomState,
  PieceColor,
  PromotionPiece,
  PublicRoomSummary
} from '../../shared/chess/types.ts'

export interface MultiplayerCallbacks {
  onConnectionChange?: (status: ConnectionStatus, message?: string) => void
  onRoomUpdate?: (room: OnlineRoomState | null) => void
  onMoveAccepted?: (payload: {
    roomId: string
    move: MoveRecord
    fen: string
    whiteTimeMs: number
    blackTimeMs: number
  }) => void
  onClockTick?: (payload: {
    roomId: string
    whiteTimeMs: number
    blackTimeMs: number
    turn: PieceColor
  }) => void
  onPublicRoomsUpdate?: (rooms: PublicRoomSummary[]) => void
  onMatchmakingStatus?: (searching: boolean, timeControlSeconds?: number) => void
  onGameFinished?: (room: OnlineRoomState) => void
  onServerError?: (code: string, message: string) => void
}

const SESSION_STORAGE_KEY = 'hp_chess_mp_session_v1'

export class MultiplayerManager {
  private socket: Socket | null = null
  private serverUrl: string
  private callbacks: MultiplayerCallbacks
  private status: ConnectionStatus = 'disconnected'
  private currentRoom: OnlineRoomState | null = null
  private sessionToken: string | null = null
  private authToken: string | null = null
  private searching = false

  constructor(serverUrl: string, callbacks: MultiplayerCallbacks = {}) {
    this.serverUrl = serverUrl
    this.callbacks = callbacks
    this.restoreStoredSession()
  }

  public getStatus(): ConnectionStatus {
    return this.status
  }

  public getRoom(): OnlineRoomState | null {
    return this.currentRoom
  }

  public isSearching(): boolean {
    return this.searching
  }

  public setAuthToken(token: string | null): void {
    this.authToken = token
    if (this.socket?.connected) {
      this.socket.auth = token ? { token } : {}
    }
  }

  private setStatus(next: ConnectionStatus, message?: string): void {
    this.status = next
    this.callbacks.onConnectionChange?.(next, message)
  }

  private saveStoredSession(roomId: string, sessionToken: string): void {
    this.sessionToken = sessionToken
    if (typeof window === 'undefined' || !window.sessionStorage) return
    try {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ roomId, sessionToken }))
    } catch {
      // Ignorar
    }
  }

  private restoreStoredSession(): { roomId: string; sessionToken: string } | null {
    if (typeof window === 'undefined' || !window.sessionStorage) return null
    try {
      const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (parsed?.roomId && parsed?.sessionToken) {
        this.sessionToken = parsed.sessionToken
        return parsed
      }
    } catch {
      // Ignorar
    }
    return null
  }

  private clearStoredSession(): void {
    this.sessionToken = null
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
      } catch {
        // Ignorar
      }
    }
  }

  public connect(): Promise<boolean> {
    if (this.socket?.connected) return Promise.resolve(true)

    return new Promise(resolve => {
      this.setStatus('connecting', `Conectando al servidor multijugador (${this.serverUrl})...`)

      if (this.socket) {
        this.socket.removeAllListeners()
        this.socket.disconnect()
      }

      const socket = io(this.serverUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 6,
        reconnectionDelay: 1200,
        timeout: 6000,
        auth: this.authToken ? { token: this.authToken } : {}
      })

      this.socket = socket
      let settled = false

      const finish = (ok: boolean) => {
        if (!settled) {
          settled = true
          resolve(ok)
        }
      }

      socket.on('connect', () => {
        this.setStatus('connected', 'Conectado al servidor multijugador en vivo.')
        socket.emit('listar_salas')

        // Intentar reconectar a sala activa si existía sesión previa
        const saved = this.restoreStoredSession()
        if (saved && this.currentRoom?.roomId === saved.roomId) {
          socket.emit('reconectar_sala', saved)
        }
        finish(true)
      })

      socket.on('connect_error', err => {
        this.setStatus(
          'error',
          `Servidor Socket.io no disponible en ${this.serverUrl}. Ejecuta "npm run server:socket".`
        )
        this.callbacks.onServerError?.('CONNECTION_FAILED', err.message || 'Sin conexión')
        finish(false)
      })

      socket.io.on('reconnect_attempt', () => {
        this.setStatus('reconnecting', 'Reconectando con el servidor multijugador...')
      })

      socket.on('disconnect', reason => {
        if (reason === 'io client disconnect') {
          this.setStatus('disconnected', 'Desconectado del servidor multijugador.')
        } else {
          this.setStatus('reconnecting', 'Conexión perdida. Intentando reconectar...')
        }
      })

      socket.on('salas_publicas', (rooms: PublicRoomSummary[]) => {
        this.callbacks.onPublicRoomsUpdate?.(rooms)
      })

      socket.on('sala_creada', (payload: { sessionToken: string; room: OnlineRoomState }) => {
        this.searching = false
        this.currentRoom = payload.room
        this.saveStoredSession(payload.room.roomId, payload.sessionToken)
        this.callbacks.onMatchmakingStatus?.(false)
        this.callbacks.onRoomUpdate?.(payload.room)
      })

      socket.on(
        'sesion_asignada',
        (payload: { roomId: string; sessionToken: string; role: PieceColor }) => {
          this.saveStoredSession(payload.roomId, payload.sessionToken)
        }
      )

      socket.on('esperando_oponente', (payload: { timeControlSeconds: number }) => {
        this.searching = true
        this.callbacks.onMatchmakingStatus?.(true, payload.timeControlSeconds)
      })

      socket.on('busqueda_cancelada', () => {
        this.searching = false
        this.callbacks.onMatchmakingStatus?.(false)
      })

      socket.on('partida_iniciada', (room: OnlineRoomState) => {
        this.searching = false
        this.currentRoom = room
        this.callbacks.onMatchmakingStatus?.(false)
        this.callbacks.onRoomUpdate?.(room)
      })

      socket.on('estado_sala', (room: OnlineRoomState) => {
        this.currentRoom = room
        this.callbacks.onRoomUpdate?.(room)
      })

      socket.on('espectador_conectado', (room: OnlineRoomState) => {
        this.searching = false
        this.currentRoom = room
        this.clearStoredSession()
        this.callbacks.onRoomUpdate?.(room)
      })

      socket.on('movimiento_aceptado', payload => {
        this.callbacks.onMoveAccepted?.(payload)
      })

      socket.on('reloj_actualizado', payload => {
        if (this.currentRoom && this.currentRoom.roomId === payload.roomId) {
          this.currentRoom = {
            ...this.currentRoom,
            whiteTimeMs: payload.whiteTimeMs,
            blackTimeMs: payload.blackTimeMs,
            turn: payload.turn
          }
        }
        this.callbacks.onClockTick?.(payload)
      })

      socket.on('partida_finalizada', (room: OnlineRoomState) => {
        this.currentRoom = room
        this.clearStoredSession()
        this.callbacks.onRoomUpdate?.(room)
        this.callbacks.onGameFinished?.(room)
      })

      socket.on('error_evento', (err: { code: string; message: string }) => {
        this.callbacks.onServerError?.(err.code || 'SERVER_ERROR', err.message || 'Error en sala')
      })
    })
  }

  public async createRoom(options: {
    username: string
    elo?: number
    timeControlSeconds: number
    incrementSeconds?: number
    isPrivate: boolean
    preferredColor?: PieceColor | 'random'
  }): Promise<boolean> {
    const ok = await this.connect()
    if (!ok || !this.socket) return false
    this.socket.emit('crear_sala', {
      usuario: { username: options.username, elo: options.elo ?? 1200 },
      timeControlSeconds: options.timeControlSeconds,
      incrementSeconds: options.incrementSeconds ?? 0,
      isPrivate: options.isPrivate,
      preferredColor: options.preferredColor
    })
    return true
  }

  public async joinRoomByCode(code: string, username: string, elo = 1200): Promise<boolean> {
    const ok = await this.connect()
    if (!ok || !this.socket) return false
    this.socket.emit('unirse_sala', {
      code,
      usuario: { username, elo }
    })
    return true
  }

  public async startMatchmaking(
    username: string,
    timeControlSeconds: number,
    elo = 1200
  ): Promise<boolean> {
    const ok = await this.connect()
    if (!ok || !this.socket) return false
    this.socket.emit('buscar_partida', {
      usuario: { username, elo },
      timeControlSeconds
    })
    return true
  }

  public cancelMatchmaking(): void {
    this.searching = false
    this.socket?.emit('cancelar_busqueda')
    this.callbacks.onMatchmakingStatus?.(false)
  }

  public async spectateRoom(codeOrRoomId: string): Promise<boolean> {
    const ok = await this.connect()
    if (!ok || !this.socket) return false
    this.socket.emit('unirse_espectador', { code: codeOrRoomId, salaId: codeOrRoomId })
    return true
  }

  public refreshPublicRooms(): void {
    this.socket?.emit('listar_salas')
  }

  public sendMove(from: string, to: string, promotion?: PromotionPiece): boolean {
    if (!this.socket?.connected || !this.currentRoom) return false
    this.socket.emit('enviar_movimiento', {
      roomId: this.currentRoom.roomId,
      from,
      to,
      promotion
    })
    return true
  }

  public offerDraw(): void {
    this.socket?.emit('ofrecer_tablas')
  }

  public respondDraw(accept: boolean): void {
    this.socket?.emit('responder_tablas', { accept })
  }

  public resign(): void {
    this.socket?.emit('rendirse')
  }

  public leaveRoom(): void {
    this.socket?.emit('abandonar_sala')
    this.currentRoom = null
    this.searching = false
    this.clearStoredSession()
    this.callbacks.onRoomUpdate?.(null)
  }

  public disconnect(): void {
    this.leaveRoom()
    if (this.socket) {
      this.socket.removeAllListeners()
      this.socket.disconnect()
      this.socket = null
    }
    this.setStatus('disconnected', 'Desconectado')
  }
}
