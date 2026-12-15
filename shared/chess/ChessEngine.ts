// shared/chess/ChessEngine.ts
// Fuente única de verdad para las reglas oficiales de ajedrez (usada en frontend y backend).

import { Chess, type Move, type Square } from 'chess.js'
import type {
  BoardPiece,
  GameEndReason,
  GameStatus,
  GameWinner,
  MaterialBalance,
  MoveRecord,
  PieceColor,
  PieceType,
  PromotionPiece
} from './types.ts'

const PIECE_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0
}

export interface MoveInput {
  from: string
  to: string
  promotion?: PromotionPiece
}

export interface MoveResult {
  ok: boolean
  move?: MoveRecord
  error?: string
  requiresPromotion?: boolean
}

export class ChessEngine {
  private chess: Chess
  private records: MoveRecord[] = []
  private fenHistory: string[] = []
  private forcedWinner: GameWinner = null
  private forcedReason: GameEndReason = null
  private initialFen: string

  constructor(fen?: string) {
    this.chess = new Chess()
    if (fen) {
      this.chess.load(fen)
    }
    this.initialFen = this.chess.fen()
    this.fenHistory = [this.initialFen]
  }

  public reset(): void {
    this.chess.reset()
    this.initialFen = this.chess.fen()
    this.records = []
    this.fenHistory = [this.initialFen]
    this.forcedWinner = null
    this.forcedReason = null
  }

  public loadFen(fen: string): { ok: boolean; error?: string } {
    try {
      const test = new Chess()
      test.load(fen)
      this.chess = test
      this.initialFen = this.chess.fen()
      this.records = []
      this.fenHistory = [this.initialFen]
      this.forcedWinner = null
      this.forcedReason = null
      return { ok: true }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'FEN inválido'
      }
    }
  }

  public loadPgn(pgn: string): { ok: boolean; error?: string } {
    try {
      const temp = new Chess()
      temp.loadPgn(pgn)
      const verboseHistory = temp.history({ verbose: true })
      const replay = new Chess()
      this.records = []
      this.fenHistory = [replay.fen()]
      this.forcedWinner = null
      this.forcedReason = null

      for (const m of verboseHistory) {
        const fenBefore = replay.fen()
        const applied = replay.move({
          from: m.from,
          to: m.to,
          promotion: m.promotion as PromotionPiece | undefined
        })
        if (!applied) continue
        const fenAfter = replay.fen()
        this.records.push(this.buildMoveRecord(applied, fenBefore, fenAfter, this.records.length, replay))
        this.fenHistory.push(fenAfter)
      }

      this.chess = replay
      this.initialFen = this.fenHistory[0] ?? this.chess.fen()
      return { ok: true }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'PGN inválido'
      }
    }
  }

  public getFen(): string {
    return this.chess.fen()
  }

  public getInitialFen(): string {
    return this.initialFen
  }

  public getPgn(): string {
    return this.chess.pgn()
  }

  public getTurn(): PieceColor {
    return this.chess.turn() as PieceColor
  }

  public getPiece(square: string): BoardPiece | null {
    const p = this.chess.get(square as Square)
    if (!p) return null
    return {
      square,
      type: p.type as PieceType,
      color: p.color as PieceColor
    }
  }

  public getBoardPieces(): BoardPiece[] {
    const pieces: BoardPiece[] = []
    const board = this.chess.board()
    for (let r = 0; r < 8; r++) {
      const row = board[r]
      if (!row) continue
      for (let f = 0; f < 8; f++) {
        const cell = row[f]
        if (!cell) continue
        pieces.push({
          square: cell.square,
          type: cell.type as PieceType,
          color: cell.color as PieceColor
        })
      }
    }
    return pieces
  }

  public getKingSquare(color: PieceColor): string | null {
    const pieces = this.chess.findPiece({ type: 'k', color })
    return pieces[0] ?? null
  }

  public validateTurn(color: PieceColor): boolean {
    return !this.isGameOver() && this.chess.turn() === color
  }

  public getLegalMoves(square?: string): Move[] {
    if (this.isGameOver()) return []
    if (square) {
      return this.chess.moves({ square: square as Square, verbose: true })
    }
    return this.chess.moves({ verbose: true })
  }

  public getLegalTargetsForSquare(square: string): string[] {
    const targets = new Set<string>()
    for (const m of this.getLegalMoves(square)) {
      targets.add(m.to)
    }
    return Array.from(targets)
  }

  public isPromotionMove(from: string, to: string): boolean {
    if (this.isGameOver()) return false
    const legal = this.getLegalMoves(from)
    return legal.some(m => m.to === to && Boolean(m.promotion))
  }

  public isLegalMove(from: string, to: string, promotion?: PromotionPiece): boolean {
    if (this.isGameOver()) return false
    const legal = this.getLegalMoves(from)
    return legal.some(m => m.to === to && (!promotion || m.promotion === promotion))
  }

  public makeMove(input: MoveInput): MoveResult {
    if (this.isGameOver()) {
      return { ok: false, error: 'La partida ya ha finalizado.' }
    }

    const from = input.from.toLowerCase()
    const to = input.to.toLowerCase()
    const needsPromotion = this.isPromotionMove(from, to)

    if (needsPromotion && !input.promotion) {
      return {
        ok: false,
        requiresPromotion: true,
        error: 'Debes elegir una pieza para la promoción del peón.'
      }
    }

    const fenBefore = this.chess.fen()
    try {
      const applied = this.chess.move({
        from: from as Square,
        to: to as Square,
        promotion: needsPromotion ? input.promotion : undefined
      })

      if (!applied) {
        return { ok: false, error: `Movimiento ilegal: ${from} -> ${to}` }
      }

      const fenAfter = this.chess.fen()
      const record = this.buildMoveRecord(applied, fenBefore, fenAfter, this.records.length, this.chess)
      this.records.push(record)
      this.fenHistory.push(fenAfter)

      return { ok: true, move: record }
    } catch {
      return { ok: false, error: `Movimiento ilegal: ${from} -> ${to}` }
    }
  }

  public makeUciMove(uci: string): MoveResult {
    const clean = uci.trim().toLowerCase()
    if (clean.length < 4) {
      return { ok: false, error: `Notación UCI inválida: ${uci}` }
    }
    const from = clean.slice(0, 2)
    const to = clean.slice(2, 4)
    const promoChar = clean.length >= 5 ? (clean[4] as PromotionPiece) : undefined
    return this.makeMove({
      from,
      to,
      promotion: promoChar && ['q', 'r', 'b', 'n'].includes(promoChar) ? promoChar : undefined
    })
  }

  public uciToSan(uci: string): string | null {
    const clean = uci.trim().toLowerCase()
    if (clean.length < 4) return null
    try {
      const clone = new Chess(this.chess.fen())
      const from = clean.slice(0, 2) as Square
      const to = clean.slice(2, 4) as Square
      const promotion = clean[4] as PromotionPiece | undefined
      const move = clone.move({ from, to, promotion })
      return move ? move.san : null
    } catch {
      return null
    }
  }

  public undo(): MoveRecord | null {
    if (this.records.length === 0) return null
    const undone = this.chess.undo()
    if (!undone) return null
    this.forcedWinner = null
    this.forcedReason = null
    this.fenHistory.pop()
    return this.records.pop() ?? null
  }

  public undoMultiple(count: number): MoveRecord[] {
    const removed: MoveRecord[] = []
    for (let i = 0; i < count; i++) {
      const rec = this.undo()
      if (!rec) break
      removed.push(rec)
    }
    return removed
  }

  public resign(loser: PieceColor): void {
    if (this.isGameOver()) return
    this.forcedWinner = loser === 'w' ? 'b' : 'w'
    this.forcedReason = 'resigned'
  }

  public agreeDraw(): void {
    if (this.isGameOver()) return
    this.forcedWinner = 'draw'
    this.forcedReason = 'draw_agreement'
  }

  public declareTimeout(loser: PieceColor): void {
    if (this.isGameOver()) return
    this.forcedWinner = loser === 'w' ? 'b' : 'w'
    this.forcedReason = 'timeout'
  }

  public declareAbandonment(loser: PieceColor): void {
    if (this.isGameOver()) return
    this.forcedWinner = loser === 'w' ? 'b' : 'w'
    this.forcedReason = 'abandoned'
  }

  public isGameOver(): boolean {
    return this.forcedReason !== null || this.chess.isGameOver()
  }

  public getHistory(): MoveRecord[] {
    return [...this.records]
  }

  public getSanHistory(): string[] {
    return this.records.map(r => r.san)
  }

  public getFenHistory(): string[] {
    return [...this.fenHistory]
  }

  public getMaterialBalance(): MaterialBalance {
    let whiteScore = 0
    let blackScore = 0
    const capturedByWhite: PieceType[] = []
    const capturedByBlack: PieceType[] = []

    for (const piece of this.getBoardPieces()) {
      const val = PIECE_VALUES[piece.type]
      if (piece.color === 'w') whiteScore += val
      else blackScore += val
    }

    for (const rec of this.records) {
      if (rec.captured) {
        if (rec.color === 'w') capturedByWhite.push(rec.captured)
        else capturedByBlack.push(rec.captured)
      }
    }

    return {
      whiteScore,
      blackScore,
      advantage: whiteScore - blackScore,
      capturedByWhite,
      capturedByBlack
    }
  }

  public getStatus(): GameStatus {
    const turn = this.getTurn()
    const inCheck = this.chess.isCheck()
    const isCheckmate = this.chess.isCheckmate()
    const isStalemate = this.chess.isStalemate()
    const isThreefoldRepetition = this.chess.isThreefoldRepetition()
    const isFiftyMoveRule = this.chess.isDrawByFiftyMoves()
    const isInsufficientMaterial = this.chess.isInsufficientMaterial()

    let endReason: GameEndReason = this.forcedReason
    let winner: GameWinner = this.forcedWinner

    if (!endReason) {
      if (isCheckmate) {
        endReason = 'checkmate'
        winner = turn === 'w' ? 'b' : 'w'
      } else if (isStalemate) {
        endReason = 'stalemate'
        winner = 'draw'
      } else if (isThreefoldRepetition) {
        endReason = 'draw_threefold'
        winner = 'draw'
      } else if (isFiftyMoveRule) {
        endReason = 'draw_fifty_move'
        winner = 'draw'
      } else if (isInsufficientMaterial) {
        endReason = 'draw_insufficient_material'
        winner = 'draw'
      } else if (this.chess.isDraw()) {
        endReason = 'draw_agreement'
        winner = 'draw'
      }
    }

    const isDraw = winner === 'draw'
    const isGameOver = endReason !== null
    const fen = this.chess.fen()
    const fenParts = fen.split(' ')
    const halfMoveClock = Number(fenParts[4] ?? 0)
    const fullMoveNumber = Number(fenParts[5] ?? 1)

    return {
      turn,
      fen,
      pgn: this.chess.pgn(),
      moveCount: this.records.length,
      fullMoveNumber,
      halfMoveClock,
      inCheck,
      checkedKingSquare: inCheck ? this.getKingSquare(turn) : null,
      isCheckmate,
      isStalemate,
      isThreefoldRepetition,
      isFiftyMoveRule,
      isInsufficientMaterial,
      isDraw,
      isGameOver,
      winner,
      endReason,
      statusText: this.formatStatusText(turn, inCheck, winner, endReason),
      lastMove: this.records[this.records.length - 1] ?? null,
      material: this.getMaterialBalance()
    }
  }

  public clone(): ChessEngine {
    const copy = new ChessEngine(this.initialFen)
    for (const rec of this.records) {
      copy.makeMove({ from: rec.from, to: rec.to, promotion: rec.promotion })
    }
    if (this.forcedReason && this.forcedWinner) {
      copy.forcedReason = this.forcedReason
      copy.forcedWinner = this.forcedWinner
    }
    return copy
  }

  private buildMoveRecord(
    move: Move,
    fenBefore: string,
    fenAfter: string,
    index: number,
    state: Chess
  ): MoveRecord {
    const flags = move.flags
    const promotion = move.promotion as PromotionPiece | undefined
    return {
      index,
      moveNumber: Math.floor(index / 2) + 1,
      color: move.color as PieceColor,
      from: move.from,
      to: move.to,
      san: move.san,
      uci: `${move.from}${move.to}${promotion ?? ''}`,
      piece: move.piece as PieceType,
      captured: move.captured as PieceType | undefined,
      promotion,
      flags,
      isCapture: flags.includes('c') || flags.includes('e'),
      isCastleKingside: flags.includes('k'),
      isCastleQueenside: flags.includes('q'),
      isEnPassant: flags.includes('e'),
      isPromotion: flags.includes('p') || Boolean(promotion),
      isCheck: state.isCheck(),
      isCheckmate: state.isCheckmate(),
      fenBefore,
      fenAfter,
      timestamp: Date.now()
    }
  }

  private formatStatusText(
    turn: PieceColor,
    inCheck: boolean,
    winner: GameWinner,
    reason: GameEndReason
  ): string {
    const winnerLabel = winner === 'w' ? 'Blancas' : winner === 'b' ? 'Negras' : 'Tablas'
    switch (reason) {
      case 'checkmate':
        return `¡Jaque Mate! Ganan las ${winnerLabel}`
      case 'stalemate':
        return 'Tablas por Ahogado'
      case 'draw_threefold':
        return 'Tablas por triple repetición de posición'
      case 'draw_fifty_move':
        return 'Tablas por regla de los 50 movimientos'
      case 'draw_insufficient_material':
        return 'Tablas por material insuficiente'
      case 'draw_agreement':
        return 'Tablas acordadas'
      case 'resigned':
        return `Rendición — Ganan las ${winnerLabel}`
      case 'timeout':
        return `Tiempo agotado — Ganan las ${winnerLabel}`
      case 'abandoned':
        return `Abandono — Ganan las ${winnerLabel}`
      default:
        if (inCheck) {
          return `¡Jaque al rey de ${turn === 'w' ? 'Blancas' : 'Negras'}!`
        }
        return `Turno de ${turn === 'w' ? 'Blancas' : 'Negras'}`
    }
  }
}
