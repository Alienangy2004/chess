// app/core/GameManager.ts
// Coordinador central de partidas: sincroniza ChessEngine (fuente de verdad), relojes, IA, Multijugador, Audio y Estadísticas.

import { ChessEngine } from '../../shared/chess/ChessEngine.ts'
import type {
  AIProfileId,
  GameMode,
  GameStatus,
  MoveRecord,
  OnlineRoomState,
  PendingPromotion,
  PieceColor,
  PromotionPiece
} from '../../shared/chess/types.ts'
import type { AIManager } from './AIManager.ts'
import type { AudioManager } from './AudioManager.ts'
import type { AuthenticationManager } from './AuthenticationManager.ts'
import type { ErrorManager } from './ErrorManager.ts'
import type { MultiplayerManager } from './MultiplayerManager.ts'
import type { SettingsManager } from './SettingsManager.ts'
import type { StatisticsManager } from './StatisticsManager.ts'

export interface GameVisualBridge {
  syncBoardFromEngine: (animateEntrance?: boolean) => void
  animateMove: (move: MoveRecord, onComplete: () => void) => void
  updateHighlights: () => void
  focusCameraOnSquare: (sq: string) => void
  setCameraSide: (side: PieceColor) => void
}

export interface GameStateSnapshot {
  mode: GameMode
  status: GameStatus
  history: MoveRecord[]
  whiteTimeSeconds: number
  blackTimeSeconds: number
  playerColor: PieceColor
  aiProfile: AIProfileId
  aiThinking: boolean
  pendingPromotion: PendingPromotion | null
  selectedSquare: string | null
  legalTargets: string[]
  captureTargets: string[]
  hintFrom: string | null
  hintTo: string | null
  whitePlayerName: string
  blackPlayerName: string
  isSpectator: boolean
  announcement: string
}

type GameListener = (snap: GameStateSnapshot) => void

export class GameManager {
  public readonly engine: ChessEngine
  private readonly ai: AIManager
  private readonly audio: AudioManager
  private readonly auth: AuthenticationManager
  private readonly stats: StatisticsManager
  private readonly settings: SettingsManager
  private readonly errors: ErrorManager
  private readonly multiplayer: MultiplayerManager

  private visuals: GameVisualBridge | null = null
  private listeners = new Set<GameListener>()

  private mode: GameMode = 'bot'
  private aiProfile: AIProfileId = 'equilibrado'
  private playerColor: PieceColor = 'w'
  private isSpectator = false
  private timeControlSeconds = 600
  private whiteTimeMs = 600_000
  private blackTimeMs = 600_000
  private clockTimer: ReturnType<typeof setInterval> | null = null
  private clockRunning = false
  private matchStartedAt = Date.now()
  private matchPersisted = false
  private aiThinking = false

  private selectedSquare: string | null = null
  private legalTargets: string[] = []
  private captureTargets: string[] = []
  private pendingPromotion: PendingPromotion | null = null
  private hintFrom: string | null = null
  private hintTo: string | null = null
  private whitePlayerName = 'Invitado'
  private blackPlayerName = 'Stockfish IA'
  private announcement = 'Selecciona una pieza para comenzar tu duelo mágico'
  private onPuzzlePlayerMove: ((move: MoveRecord) => void) | null = null

  constructor(deps: {
    ai: AIManager
    audio: AudioManager
    auth: AuthenticationManager
    stats: StatisticsManager
    settings: SettingsManager
    errors: ErrorManager
    multiplayer: MultiplayerManager
  }) {
    this.engine = new ChessEngine()
    this.ai = deps.ai
    this.audio = deps.audio
    this.auth = deps.auth
    this.stats = deps.stats
    this.settings = deps.settings
    this.errors = deps.errors
    this.multiplayer = deps.multiplayer
  }

  public attachVisuals(bridge: GameVisualBridge): void {
    this.visuals = bridge
  }

  public setPuzzleMoveInterceptor(handler: ((move: MoveRecord) => void) | null): void {
    this.onPuzzlePlayerMove = handler
  }

  public subscribe(listener: GameListener): () => void {
    this.listeners.add(listener)
    listener(this.getSnapshot())
    return () => {
      this.listeners.delete(listener)
    }
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      mode: this.mode,
      status: this.engine.getStatus(),
      history: this.engine.getHistory(),
      whiteTimeSeconds: Math.max(0, Math.ceil(this.whiteTimeMs / 1000)),
      blackTimeSeconds: Math.max(0, Math.ceil(this.blackTimeMs / 1000)),
      playerColor: this.playerColor,
      aiProfile: this.aiProfile,
      aiThinking: this.aiThinking,
      pendingPromotion: this.pendingPromotion ? { ...this.pendingPromotion } : null,
      selectedSquare: this.selectedSquare,
      legalTargets: [...this.legalTargets],
      captureTargets: [...this.captureTargets],
      hintFrom: this.hintFrom,
      hintTo: this.hintTo,
      whitePlayerName: this.whitePlayerName,
      blackPlayerName: this.blackPlayerName,
      isSpectator: this.isSpectator,
      announcement: this.announcement
    }
  }

  private emit(): void {
    const snap = this.getSnapshot()
    for (const fn of this.listeners) {
      fn(snap)
    }
  }

  public setAnnouncement(text: string, speak = false): void {
    this.announcement = text
    if (speak) {
      this.audio.speak(text)
    }
    this.emit()
  }

  public setHintSquares(from: string | null, to: string | null): void {
    this.hintFrom = from
    this.hintTo = to
    this.visuals?.updateHighlights()
    this.emit()
  }

  public startNewMatch(options: {
    mode: GameMode
    timeControlSeconds?: number
    aiProfile?: AIProfileId
    playerColor?: PieceColor
    fen?: string
    guestName?: string
  }): void {
    this.stopClock()
    this.ai.stopSearch()
    this.aiThinking = false
    this.pendingPromotion = null
    this.clearSelection()
    this.setHintSquares(null, null)

    this.mode = options.mode
    this.timeControlSeconds = options.timeControlSeconds ?? this.timeControlSeconds
    this.whiteTimeMs = this.timeControlSeconds * 1000
    this.blackTimeMs = this.timeControlSeconds * 1000
    this.matchStartedAt = Date.now()
    this.matchPersisted = false
    this.isSpectator = false
    this.playerColor = options.playerColor ?? 'w'

    if (options.aiProfile) {
      this.aiProfile = options.aiProfile
      this.ai.setProfile(options.aiProfile)
    }

    const displayUser = this.auth.getUser()?.username || options.guestName || 'Mago Invitado'
    if (this.mode === 'bot') {
      const botLabel = `Stockfish (${this.ai.getProfile().label.split(' ')[0]})`
      this.whitePlayerName = this.playerColor === 'w' ? displayUser : botLabel
      this.blackPlayerName = this.playerColor === 'b' ? displayUser : botLabel
    } else if (this.mode === 'local') {
      this.whitePlayerName = `${displayUser} (Blancas)`
      this.blackPlayerName = 'Oponente Local (Negras)'
    } else if (this.mode === 'puzzle') {
      this.whitePlayerName = displayUser
      this.blackPlayerName = 'Desafío Táctico'
    }

    if (options.fen) {
      this.engine.loadFen(options.fen)
    } else {
      this.engine.reset()
    }

    this.visuals?.setCameraSide(this.mode === 'puzzle' ? this.engine.getTurn() : this.playerColor)
    this.visuals?.syncBoardFromEngine(true)
    this.visuals?.updateHighlights()

    if (this.mode === 'bot' || this.mode === 'local') {
      this.startLocalClock()
    }

    this.setAnnouncement(
      this.mode === 'bot'
        ? `Partida vs ${this.ai.getProfile().label} iniciada`
        : this.mode === 'puzzle'
          ? 'Modo Entrenador / Puzzle táctico cargado'
          : 'Duelo local de 2 jugadores iniciado',
      this.mode !== 'puzzle'
    )

    if (this.mode === 'bot' && this.engine.getTurn() !== this.playerColor) {
      this.requestAiMove()
    }
  }

  public syncOnlineRoomState(room: OnlineRoomState): void {
    this.stopClock()
    this.mode = 'online'
    this.isSpectator = room.yourRole === 'spectator'
    this.playerColor = room.yourRole === 'b' ? 'b' : 'w'
    this.whitePlayerName = room.white?.username || 'Esperando jugador...'
    this.blackPlayerName = room.black?.username || 'Esperando jugador...'
    this.whiteTimeMs = room.whiteTimeMs
    this.blackTimeMs = room.blackTimeMs
    this.clearSelection()
    this.pendingPromotion = null

    if (this.engine.getFen() !== room.fen) {
      if (room.pgn && room.pgn.trim()) {
        this.engine.loadPgn(room.pgn)
      } else {
        this.engine.loadFen(room.fen)
      }
      this.visuals?.syncBoardFromEngine(false)
    }

    this.visuals?.setCameraSide(this.isSpectator ? 'w' : this.playerColor)
    this.visuals?.updateHighlights()

    if (room.status === 'waiting') {
      this.setAnnouncement(`Sala ${room.code} creada. Comparte el código para invitar rival.`)
    } else if (room.status === 'playing') {
      const turnLabel = room.turn === 'w' ? 'Blancas' : 'Negras'
      this.setAnnouncement(
        this.isSpectator
          ? `Modo Espectador (Sala ${room.code}) — Turno: ${turnLabel}`
          : room.turn === this.playerColor
            ? 'Tu turno en partida online'
            : 'Esperando jugada del rival online...'
      )
    } else if (room.status === 'finished') {
      if (room.endReason === 'resigned' && room.winner && room.winner !== 'draw') {
        this.engine.resign(room.winner === 'w' ? 'b' : 'w')
      } else if (room.endReason === 'timeout' && room.winner && room.winner !== 'draw') {
        this.engine.declareTimeout(room.winner === 'w' ? 'b' : 'w')
      } else if (room.endReason === 'abandoned' && room.winner && room.winner !== 'draw') {
        this.engine.declareAbandonment(room.winner === 'w' ? 'b' : 'w')
      } else if (room.endReason === 'draw_agreement') {
        this.engine.agreeDraw()
      }
      this.handleGameOverEffects()
    }
    this.emit()
  }

  public applyOnlineAcceptedMove(payload: {
    move: MoveRecord
    fen: string
    whiteTimeMs: number
    blackTimeMs: number
  }): void {
    this.whiteTimeMs = payload.whiteTimeMs
    this.blackTimeMs = payload.blackTimeMs

    const res = this.engine.makeMove({
      from: payload.move.from,
      to: payload.move.to,
      promotion: payload.move.promotion
    })

    if (!res.ok || !res.move) {
      // Re-sincronización autoritativa desde FEN del servidor si hubo desfase
      this.engine.loadFen(payload.fen)
      this.visuals?.syncBoardFromEngine(false)
      this.visuals?.updateHighlights()
      this.emit()
      return
    }

    this.playMoveAudioAndAnimate(res.move, true)
  }

  public updateOnlineClocks(whiteTimeMs: number, blackTimeMs: number): void {
    this.whiteTimeMs = whiteTimeMs
    this.blackTimeMs = blackTimeMs
    this.emit()
  }

  public canUserInteractWithBoard(): boolean {
    if (this.engine.isGameOver() || this.isSpectator || this.pendingPromotion) return false
    if (this.mode === 'bot') {
      return !this.aiThinking && this.engine.getTurn() === this.playerColor
    }
    if (this.mode === 'online') {
      const room = this.multiplayer.getRoom()
      return Boolean(room && room.status === 'playing' && room.turn === this.playerColor)
    }
    return true
  }

  public selectSquare(square: string): { action: 'selected' | 'moved' | 'promotion' | 'cleared' | 'ignored' } {
    this.audio.unlockAndStartAmbient()
    if (!this.canUserInteractWithBoard()) return { action: 'ignored' }

    // Si ya había pieza seleccionada y se tocó una casilla destino legal -> mover
    if (this.selectedSquare && this.legalTargets.includes(square)) {
      const res = this.attemptMove(this.selectedSquare, square)
      return { action: res }
    }

    const piece = this.engine.getPiece(square)
    if (piece && piece.color === this.engine.getTurn()) {
      this.selectedSquare = square
      const moves = this.engine.getLegalMoves(square)
      const targets = new Set<string>()
      const captures = new Set<string>()
      for (const m of moves) {
        targets.add(m.to)
        if (m.captured || m.flags.includes('e')) {
          captures.add(m.to)
        }
      }
      this.legalTargets = Array.from(targets)
      this.captureTargets = Array.from(captures)
      this.audio.playSfx('select')
      this.visuals?.updateHighlights()
      this.setAnnouncement(`Pieza seleccionada en ${square.toUpperCase()}`, false)
      return { action: 'selected' }
    }

    this.clearSelection()
    return { action: 'cleared' }
  }

  public clearSelection(): void {
    this.selectedSquare = null
    this.legalTargets = []
    this.captureTargets = []
    this.visuals?.updateHighlights()
    this.emit()
  }

  public attemptMove(
    from: string,
    to: string,
    promotion?: PromotionPiece
  ): 'moved' | 'promotion' | 'ignored' {
    if (!this.canUserInteractWithBoard()) return 'ignored'

    const needsPromo = this.engine.isPromotionMove(from, to)
    if (needsPromo && !promotion) {
      if (this.settings.get('autoPromoteQueen')) {
        promotion = 'q'
      } else {
        this.pendingPromotion = { from, to, color: this.engine.getTurn() }
        this.emit()
        return 'promotion'
      }
    }

    if (this.mode === 'online') {
      if (!this.engine.isLegalMove(from, to, promotion)) {
        this.audio.playSfx('illegal')
        this.setAnnouncement('Movimiento ilegal')
        return 'ignored'
      }
      this.clearSelection()
      this.multiplayer.sendMove(from, to, promotion)
      return 'moved'
    }

    const result = this.engine.makeMove({ from, to, promotion })
    if (!result.ok || !result.move) {
      this.audio.playSfx('illegal')
      this.setAnnouncement(result.error || 'Movimiento inválido')
      return 'ignored'
    }

    this.clearSelection()
    this.setHintSquares(null, null)
    this.playMoveAudioAndAnimate(result.move, false)
    return 'moved'
  }

  public confirmPromotion(piece: PromotionPiece): void {
    if (!this.pendingPromotion) return
    const { from, to } = this.pendingPromotion
    this.pendingPromotion = null
    this.attemptMove(from, to, piece)
  }

  public cancelPromotion(): void {
    this.pendingPromotion = null
    this.clearSelection()
  }

  public applyForcedMoveUci(uci: string): boolean {
    const res = this.engine.makeUciMove(uci)
    if (!res.ok || !res.move) return false
    this.playMoveAudioAndAnimate(res.move, true)
    return true
  }

  private playMoveAudioAndAnimate(move: MoveRecord, isRemoteOrAi: boolean): void {
    if (move.isCheckmate) {
      this.audio.playSfx('gameover')
    } else if (move.isCheck) {
      this.audio.playSfx('check')
    } else if (move.isPromotion) {
      this.audio.playSfx('promote')
    } else if (move.isCastleKingside || move.isCastleQueenside) {
      this.audio.playSfx('castle')
    } else if (move.isCapture) {
      this.audio.playSfx('capture')
    } else {
      this.audio.playSfx('move')
    }

    const status = this.engine.getStatus()
    this.setAnnouncement(
      status.isGameOver
        ? status.statusText
        : status.inCheck
          ? `¡Jaque! Jugada: ${move.san}`
          : `Jugada: ${move.san}`,
      !isRemoteOrAi || status.isCheckmate || status.inCheck
    )

    this.visuals?.focusCameraOnSquare(move.to)
    this.visuals?.updateHighlights()

    const onAnimFinished = () => {
      this.visuals?.syncBoardFromEngine(false)
      this.visuals?.updateHighlights()

      if (this.mode === 'puzzle' && !isRemoteOrAi && this.onPuzzlePlayerMove) {
        this.onPuzzlePlayerMove(move)
        this.emit()
        return
      }

      if (this.engine.isGameOver()) {
        this.handleGameOverEffects()
      } else if (this.mode === 'bot' && this.engine.getTurn() !== this.playerColor) {
        this.requestAiMove()
      }
      this.emit()
    }

    if (this.visuals) {
      this.visuals.animateMove(move, onAnimFinished)
    } else {
      onAnimFinished()
    }
  }

  private async requestAiMove(): Promise<void> {
    if (this.aiThinking || this.engine.isGameOver() || this.mode !== 'bot') return
    this.aiThinking = true
    this.emit()

    const fen = this.engine.getFen()
    try {
      const bestUci = await this.ai.getBestMove(fen, this.aiProfile)
      this.aiThinking = false
      if (!bestUci || this.mode !== 'bot' || this.engine.getFen() !== fen) {
        this.emit()
        return
      }
      const res = this.engine.makeUciMove(bestUci)
      if (res.ok && res.move) {
        this.playMoveAudioAndAnimate(res.move, true)
      }
    } catch (err) {
      this.aiThinking = false
      this.errors.reportError('AIManager', 'Error calculando jugada de Stockfish.', err)
      this.emit()
    }
  }

  public undoMove(): boolean {
    if (this.mode === 'online' || this.aiThinking) return false
    const steps = this.mode === 'bot' && this.engine.getHistory().length >= 2 ? 2 : 1
    const removed = this.engine.undoMultiple(steps)
    if (removed.length === 0) return false
    this.pendingPromotion = null
    this.clearSelection()
    this.visuals?.syncBoardFromEngine(false)
    this.visuals?.updateHighlights()
    this.setAnnouncement('Movimiento deshecho')
    return true
  }

  public resign(): void {
    if (this.engine.isGameOver()) return
    if (this.mode === 'online') {
      this.multiplayer.resign()
      return
    }
    const loser = this.mode === 'bot' ? this.playerColor : this.engine.getTurn()
    this.engine.resign(loser)
    this.handleGameOverEffects()
  }

  public offerOrAgreeDraw(): void {
    if (this.engine.isGameOver()) return
    if (this.mode === 'online') {
      this.multiplayer.offerDraw()
      this.setAnnouncement('Oferta de tablas enviada al rival.')
      return
    }
    this.engine.agreeDraw()
    this.handleGameOverEffects()
  }

  private async handleGameOverEffects(): Promise<void> {
    this.stopClock()
    this.audio.playSfx('gameover')
    const status = this.engine.getStatus()
    this.setAnnouncement(status.statusText, true)

    if (this.matchPersisted || this.mode === 'puzzle' || this.isSpectator || !status.winner) {
      return
    }
    this.matchPersisted = true

    const hist = this.engine.getHistory()
    const durationSeconds = Math.max(1, Math.round((Date.now() - this.matchStartedAt) / 1000))
    const result = await this.stats.recordCompletedGame({
      jugadorBlanco: this.whitePlayerName,
      jugadorNegro: this.blackPlayerName,
      winner: status.winner,
      endReason: status.endReason,
      mode: this.mode,
      aiProfile: this.mode === 'bot' ? this.aiProfile : null,
      playerColor: this.playerColor,
      timeControlLabel: `${Math.round(this.timeControlSeconds / 60)}+0`,
      durationSeconds,
      sanMoves: this.engine.getSanHistory(),
      pgn: status.pgn,
      fenFinal: status.fen,
      hadCastle: hist.some(m => m.isCastleKingside || m.isCastleQueenside),
      hadPromotion: hist.some(m => m.isPromotion)
    })

    if (result.newlyUnlocked.length > 0) {
      this.audio.playSfx('achievement')
      this.errors.notify(
        'Logros',
        `¡Desbloqueaste ${result.newlyUnlocked.length} logro(s) nuevo(s) y +${result.xpGained} XP!`,
        'success'
      )
    }
  }

  private startLocalClock(): void {
    this.stopClock()
    this.clockRunning = true
    let lastTick = Date.now()
    this.clockTimer = setInterval(() => {
      if (!this.clockRunning || this.engine.isGameOver() || this.mode === 'online' || this.mode === 'puzzle') {
        return
      }
      const now = Date.now()
      const delta = now - lastTick
      lastTick = now

      if (this.engine.getTurn() === 'w') {
        this.whiteTimeMs = Math.max(0, this.whiteTimeMs - delta)
        if (this.whiteTimeMs === 0) {
          this.engine.declareTimeout('w')
          this.handleGameOverEffects()
        }
      } else {
        this.blackTimeMs = Math.max(0, this.blackTimeMs - delta)
        if (this.blackTimeMs === 0) {
          this.engine.declareTimeout('b')
          this.handleGameOverEffects()
        }
      }
      this.emit()
    }, 500)
  }

  public pauseClock(): void {
    this.clockRunning = false
  }

  public resumeClock(): void {
    if (this.mode === 'bot' || this.mode === 'local') {
      this.clockRunning = true
    }
  }

  public stopClock(): void {
    this.clockRunning = false
    if (this.clockTimer) {
      clearInterval(this.clockTimer)
      this.clockTimer = null
    }
  }

  public dispose(): void {
    this.stopClock()
    this.listeners.clear()
  }
}
