// app/core/AIManager.ts
// Motor de IA basado en Stockfish 18 (Web Worker local), 5 perfiles reales, evaluación y análisis completo.

import { ChessEngine } from '../../shared/chess/ChessEngine.ts'
import type {
  AIProfileConfig,
  AIProfileId,
  AnalyzedMove,
  EngineLine,
  GameAnalysisSummary,
  MoveClassification,
  MoveRecord,
  PieceColor,
  PositionEvaluation
} from '../../shared/chess/types.ts'

export const AI_PROFILES: Record<AIProfileId, AIProfileConfig> = {
  principiante: {
    id: 'principiante',
    label: 'Principiante (Aprendiz)',
    description: 'Ideal para aprender: profundidad reducida y pequeñas imprecisiones humanas.',
    elo: 950,
    skillLevel: 0,
    depth: 5,
    moveTimeMs: 280,
    multiPV: 4,
    styleBias: 'blunder_prone'
  },
  defensivo: {
    id: 'defensivo',
    label: 'Defensivo (Guardián)',
    description: 'Prioriza seguridad del rey, estructura sólida y control posicional.',
    elo: 1450,
    skillLevel: 9,
    depth: 10,
    moveTimeMs: 550,
    multiPV: 3,
    styleBias: 'solid'
  },
  agresivo: {
    id: 'agresivo',
    label: 'Agresivo (Duelista)',
    description: 'Busca ataques directos, jaques, capturas tácticas e iniciativa constante.',
    elo: 1550,
    skillLevel: 11,
    depth: 11,
    moveTimeMs: 620,
    multiPV: 3,
    styleBias: 'aggressive'
  },
  equilibrado: {
    id: 'equilibrado',
    label: 'Equilibrado (Prefecto)',
    description: 'Balance sólido entre táctica y estrategia con cálculo profundo.',
    elo: 1850,
    skillLevel: 15,
    depth: 13,
    moveTimeMs: 850,
    multiPV: 2,
    styleBias: 'balanced'
  },
  experto: {
    id: 'experto',
    label: 'Experto (Gran Maestro)',
    description: 'Máxima fuerza real de Stockfish 18 sin limitaciones artificiales.',
    elo: 2500,
    skillLevel: 20,
    depth: 16,
    moveTimeMs: 1300,
    multiPV: 1,
    styleBias: 'optimal'
  }
}

export function parseUciInfoLine(line: string, sideToMove: PieceColor): EngineLine | null {
  if (!line.startsWith('info ') || !line.includes(' pv ')) return null

  const depthMatch = line.match(/\bdepth\s+(\d+)/)
  const multipvMatch = line.match(/\bmultipv\s+(\d+)/)
  const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/)
  const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/)
  const wdlMatch = line.match(/\bwdl\s+(\d+)\s+(\d+)\s+(\d+)/)
  const pvMatch = line.match(/\bpv\s+(.+)$/)

  if (!pvMatch || (!cpMatch && !mateMatch)) return null

  const pvTokens = pvMatch[1]!.trim().split(/\s+/).filter(Boolean)
  if (pvTokens.length === 0) return null

  // Stockfish reporta puntajes desde el punto de vista del jugador al turno; normalizamos a Blancas
  const sign = sideToMove === 'w' ? 1 : -1
  const scoreCp = cpMatch ? Number(cpMatch[1]) * sign : null
  const mateIn = mateMatch ? Number(mateMatch[1]) * sign : null
  const wdl: [number, number, number] | undefined = wdlMatch
    ? [Number(wdlMatch[1]), Number(wdlMatch[2]), Number(wdlMatch[3])]
    : undefined

  return {
    multipv: multipvMatch ? Number(multipvMatch[1]) : 1,
    depth: depthMatch ? Number(depthMatch[1]) : 1,
    scoreCp,
    mateIn,
    pv: pvTokens,
    bestMove: pvTokens[0]!,
    wdl
  }
}

export function evalToCentipawns(scoreCp: number | null, mateIn: number | null): number {
  if (mateIn !== null) {
    return mateIn > 0 ? 10000 - Math.min(99, mateIn) * 10 : -10000 + Math.min(99, Math.abs(mateIn)) * 10
  }
  return scoreCp ?? 0
}

export function classifyMoveQuality(
  cpLoss: number,
  playedBest: boolean,
  isSacrifice = false
): MoveClassification {
  if (playedBest && isSacrifice && cpLoss <= 15) return 'brilliant'
  if (playedBest || cpLoss <= 18) return 'best'
  if (cpLoss <= 55) return 'good'
  if (cpLoss <= 125) return 'inaccuracy'
  if (cpLoss <= 260) return 'mistake'
  return 'blunder'
}

export function generateMoveCoachExplanation(
  san: string,
  classification: MoveClassification,
  cpLoss: number,
  bestMoveSan: string | null
): string {
  const bestHint = bestMoveSan && bestMoveSan !== san ? ` La mejor alternativa era ${bestMoveSan}.` : ''
  switch (classification) {
    case 'brilliant':
      return `¡Jugada brillante (${san})! Sacrificio táctico preciso que mantiene o amplía tu ventaja decisiva.`
    case 'best':
      return `Excelente elección (${san}): coincide con la línea principal del motor.`
    case 'good':
      return `Buena jugada (${san}): mantiene el equilibrio y el plan activo.${bestHint}`
    case 'inaccuracy':
      return `Imprecisión (${san}, -${(cpLoss / 100).toFixed(2)} peones): cede ligera iniciativa.${bestHint}`
    case 'mistake':
      return `Error táctico (${san}, -${(cpLoss / 100).toFixed(2)} peones): permite contrajuego importante al rival.${bestHint}`
    case 'blunder':
      return `Error grave (${san}, -${(cpLoss / 100).toFixed(2)} peones): compromete seriamente material o seguridad del rey.${bestHint}`
  }
}

export function pickMoveForProfile(
  profile: AIProfileConfig,
  lines: EngineLine[],
  fen: string
): string | null {
  if (lines.length === 0) return null
  const sorted = [...lines].sort((a, b) => a.multipv - b.multipv)
  const top = sorted[0]!
  if (profile.styleBias === 'optimal' || sorted.length === 1) {
    return top.bestMove
  }

  const engine = new ChessEngine(fen)
  const side = engine.getTurn()
  const topScore = evalToCentipawns(top.scoreCp, top.mateIn) * (side === 'w' ? 1 : -1)

  if (profile.styleBias === 'blunder_prone') {
    // Principiante: elige probabilísticamente entre las líneas MultiPV disponibles
    const weights = [0.42, 0.28, 0.18, 0.12]
    const roll = Math.random()
    let acc = 0
    for (let i = 0; i < sorted.length; i++) {
      acc += weights[i] ?? 0.1
      if (roll <= acc) return sorted[i]!.bestMove
    }
    return sorted[sorted.length - 1]!.bestMove
  }

  // Filtrar líneas cercanas a la mejor evaluación para mantener fuerza real con personalidad
  const tolerance = profile.styleBias === 'balanced' ? 28 : 55
  const candidates = sorted.filter(line => {
    const sc = evalToCentipawns(line.scoreCp, line.mateIn) * (side === 'w' ? 1 : -1)
    return topScore - sc <= tolerance
  })

  if (candidates.length <= 1) return top.bestMove

  let bestChoice = top.bestMove
  let bestStyleScore = -Infinity

  for (const cand of candidates) {
    const sim = new ChessEngine(fen)
    const res = sim.makeUciMove(cand.bestMove)
    if (!res.ok || !res.move) continue
    const m = res.move
    const sc = evalToCentipawns(cand.scoreCp, cand.mateIn) * (side === 'w' ? 1 : -1)
    let bonus = 0

    if (profile.styleBias === 'aggressive') {
      if (m.isCheckmate) bonus += 500
      if (m.isCheck) bonus += 42
      if (m.isCapture) bonus += 30
      if (m.isPromotion) bonus += 60
      if (m.piece === 'q' || m.piece === 'n' || m.piece === 'b') bonus += 12
    } else if (profile.styleBias === 'solid') {
      if (m.isCastleKingside || m.isCastleQueenside) bonus += 65
      if (!m.isCapture && (m.piece === 'p' || m.piece === 'b' || m.piece === 'n')) bonus += 20
      if (m.piece === 'k' && !m.isCastleKingside && !m.isCastleQueenside) bonus -= 35
    }

    const total = sc + bonus
    if (total > bestStyleScore) {
      bestStyleScore = total
      bestChoice = cand.bestMove
    }
  }

  return bestChoice
}

interface PendingSearch {
  fen: string
  side: PieceColor
  linesByMultiPv: Map<number, EngineLine>
  resolve: (result: { bestMove: string | null; lines: EngineLine[] }) => void
  timeoutId: ReturnType<typeof setTimeout>
}

export class AIManager {
  private worker: Worker | null = null
  private ready = false
  private initializing: Promise<boolean> | null = null
  private currentProfile: AIProfileId = 'equilibrado'
  private pendingSearch: PendingSearch | null = null
  private readyWaiters: Array<() => void> = []
  private engineName = 'Fallback Táctico Local'

  public getProfile(): AIProfileConfig {
    return AI_PROFILES[this.currentProfile]
  }

  public getProfileId(): AIProfileId {
    return this.currentProfile
  }

  public getEngineName(): string {
    return this.engineName
  }

  public isEngineReady(): boolean {
    return this.ready
  }

  public setProfile(profileId: AIProfileId): void {
    this.currentProfile = profileId
    if (this.worker && this.ready) {
      this.applyProfileUciOptions(AI_PROFILES[profileId])
    }
  }

  public async init(): Promise<boolean> {
    if (this.ready && this.worker) return true
    if (this.initializing) return this.initializing

    this.initializing = new Promise<boolean>(resolve => {
      if (typeof window === 'undefined' || typeof Worker === 'undefined') {
        resolve(false)
        return
      }

      const startWorker = (url: string, fallbackUrl?: string) => {
        try {
          const worker = new Worker(url)
          let gotUciOk = false
          const initTimeout = setTimeout(() => {
            if (!gotUciOk) {
              worker.terminate()
              if (fallbackUrl) {
                startWorker(fallbackUrl)
              } else {
                this.worker = null
                this.ready = false
                resolve(false)
              }
            }
          }, 8000)

          worker.onmessage = (event: MessageEvent) => {
            const line = String(event.data ?? '').trim()
            if (!line) return

            if (line.startsWith('id name ')) {
              this.engineName = line.replace('id name ', '').trim()
            } else if (line === 'uciok') {
              gotUciOk = true
              clearTimeout(initTimeout)
              this.worker = worker
              this.ready = true
              worker.postMessage('setoption name UCI_ShowWDL value true')
              this.applyProfileUciOptions(AI_PROFILES[this.currentProfile])
              worker.postMessage('isready')
              resolve(true)
            } else if (line === 'readyok') {
              const waiters = this.readyWaiters.splice(0)
              waiters.forEach(fn => fn())
            } else {
              this.handleEngineOutput(line)
            }
          }

          worker.onerror = () => {
            clearTimeout(initTimeout)
            worker.terminate()
            if (!gotUciOk && fallbackUrl) {
              startWorker(fallbackUrl)
            } else if (!gotUciOk) {
              this.worker = null
              this.ready = false
              resolve(false)
            }
          }

          worker.postMessage('uci')
        } catch {
          if (fallbackUrl) {
            startWorker(fallbackUrl)
          } else {
            resolve(false)
          }
        }
      }

      // 1. Cargar directamente Stockfish 18 local (lite-single WASM)
      // 2. Fallback a /ia-worker.js
      startWorker('/stockfish/stockfish-18-lite-single.js', '/ia-worker.js')
    })

    return this.initializing
  }

  private applyProfileUciOptions(profile: AIProfileConfig): void {
    if (!this.worker) return
    this.worker.postMessage(`setoption name Skill Level value ${profile.skillLevel}`)
    this.worker.postMessage(`setoption name MultiPV value ${profile.multiPV}`)
    if (profile.id === 'experto') {
      this.worker.postMessage('setoption name UCI_LimitStrength value false')
    } else {
      const clampedElo = Math.max(1320, Math.min(3190, profile.elo))
      this.worker.postMessage('setoption name UCI_LimitStrength value true')
      this.worker.postMessage(`setoption name UCI_Elo value ${clampedElo}`)
    }
  }

  private handleEngineOutput(line: string): void {
    if (!this.pendingSearch) return

    if (line.startsWith('info ')) {
      const parsed = parseUciInfoLine(line, this.pendingSearch.side)
      if (parsed) {
        this.pendingSearch.linesByMultiPv.set(parsed.multipv, parsed)
      }
    } else if (line.startsWith('bestmove ')) {
      const token = line.split(/\s+/)[1]
      const bestMove = token && token !== '(none)' ? token : null
      const pending = this.pendingSearch
      this.pendingSearch = null
      clearTimeout(pending.timeoutId)
      const lines = Array.from(pending.linesByMultiPv.values()).sort((a, b) => a.multipv - b.multipv)
      pending.resolve({ bestMove, lines })
    }
  }

  private runSearch(
    fen: string,
    depth: number,
    moveTimeMs: number,
    multiPV: number,
    fullStrength = false
  ): Promise<{ bestMove: string | null; lines: EngineLine[] }> {
    return new Promise(resolve => {
      if (!this.worker || !this.ready) {
        resolve(this.runLocalFallbackSearch(fen))
        return
      }

      if (this.pendingSearch) {
        clearTimeout(this.pendingSearch.timeoutId)
        this.worker.postMessage('stop')
        this.pendingSearch.resolve({ bestMove: null, lines: [] })
        this.pendingSearch = null
      }

      const engine = new ChessEngine(fen)
      const side = engine.getTurn()

      if (fullStrength) {
        this.worker.postMessage('setoption name UCI_LimitStrength value false')
        this.worker.postMessage('setoption name Skill Level value 20')
      } else {
        this.applyProfileUciOptions(AI_PROFILES[this.currentProfile])
      }
      this.worker.postMessage(`setoption name MultiPV value ${multiPV}`)
      this.worker.postMessage(`position fen ${fen}`)

      const timeoutId = setTimeout(() => {
        if (this.pendingSearch) {
          this.worker?.postMessage('stop')
          const pending = this.pendingSearch
          this.pendingSearch = null
          const lines = Array.from(pending.linesByMultiPv.values()).sort((a, b) => a.multipv - b.multipv)
          pending.resolve({ bestMove: lines[0]?.bestMove ?? null, lines })
        }
      }, Math.max(moveTimeMs + 2500, 5000))

      this.pendingSearch = {
        fen,
        side,
        linesByMultiPv: new Map(),
        resolve,
        timeoutId
      }

      this.worker.postMessage(`go depth ${depth} movetime ${moveTimeMs}`)
    })
  }

  public async getBestMove(fen: string, profileOverride?: AIProfileId): Promise<string | null> {
    await this.init()
    const profile = AI_PROFILES[profileOverride ?? this.currentProfile]
    if (!this.worker || !this.ready) {
      return this.runLocalFallbackSearch(fen).bestMove
    }

    const { bestMove, lines } = await this.runSearch(
      fen,
      profile.depth,
      profile.moveTimeMs,
      profile.multiPV,
      false
    )

    if (lines.length > 0) {
      return pickMoveForProfile(profile, lines, fen) ?? bestMove
    }
    return bestMove
  }

  public async evaluatePosition(
    fen: string,
    depth = 12,
    multiPV = 3
  ): Promise<PositionEvaluation> {
    await this.init()
    const { bestMove, lines } = await this.runSearch(fen, depth, 1100, multiPV, true)
    const primary = lines[0] ?? null
    const chosenBest = primary?.bestMove ?? bestMove
    const engine = new ChessEngine(fen)
    const bestMoveSan = chosenBest ? engine.uciToSan(chosenBest) : null

    return {
      fen,
      depth: primary?.depth ?? depth,
      scoreCp: primary?.scoreCp ?? 0,
      mateIn: primary?.mateIn ?? null,
      bestMove: chosenBest,
      bestMoveSan,
      lines
    }
  }

  public async analyzeGame(
    history: MoveRecord[],
    depth = 10,
    onProgress?: (percent: number) => void
  ): Promise<GameAnalysisSummary> {
    await this.init()
    const analyzedMoves: AnalyzedMove[] = []
    const counts: GameAnalysisSummary['counts'] = {
      w: { brilliant: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 },
      b: { brilliant: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 }
    }

    let whiteLossSum = 0
    let whiteMoves = 0
    let blackLossSum = 0
    let blackMoves = 0

    for (let i = 0; i < history.length; i++) {
      const rec = history[i]!
      const beforeEval = await this.evaluatePosition(rec.fenBefore, depth, 1)
      const afterEval = await this.evaluatePosition(rec.fenAfter, Math.max(8, depth - 2), 1)

      const beforeCp = evalToCentipawns(beforeEval.scoreCp, beforeEval.mateIn)
      const afterCp = evalToCentipawns(afterEval.scoreCp, afterEval.mateIn)

      // Pérdida de centipeones desde la perspectiva de quien jugó
      const sign = rec.color === 'w' ? 1 : -1
      const rawLoss = (beforeCp - afterCp) * sign
      const cpLoss = Math.max(0, Math.min(1000, Math.round(rawLoss)))
      const playedBest = Boolean(beforeEval.bestMove && beforeEval.bestMove === rec.uci)

      // Detectar sacrificio brillante: pierde material aparente pero mantiene gran ventaja con mejor jugada
      const isSacrifice = rec.isCapture && ['q', 'r', 'b', 'n'].includes(rec.piece) && rec.captured === 'p'
      const classification = classifyMoveQuality(cpLoss, playedBest, isSacrifice)
      counts[rec.color][classification]++

      if (rec.color === 'w') {
        whiteLossSum += cpLoss
        whiteMoves++
      } else {
        blackLossSum += cpLoss
        blackMoves++
      }

      analyzedMoves.push({
        ply: i + 1,
        moveNumber: rec.moveNumber,
        color: rec.color,
        san: rec.san,
        uci: rec.uci,
        fenBefore: rec.fenBefore,
        fenAfter: rec.fenAfter,
        evalBeforeCp: beforeCp,
        evalAfterCp: afterCp,
        cpLoss,
        bestMoveUci: beforeEval.bestMove,
        bestMoveSan: beforeEval.bestMoveSan,
        pv: beforeEval.lines[0]?.pv ?? [],
        classification,
        explanation: generateMoveCoachExplanation(
          rec.san,
          classification,
          cpLoss,
          beforeEval.bestMoveSan
        )
      })

      onProgress?.(Math.round(((i + 1) / Math.max(1, history.length)) * 100))
    }

    const computeAccuracy = (sumLoss: number, count: number): number => {
      if (count === 0) return 100
      const avgLoss = sumLoss / count
      return Math.max(5, Math.min(100, Math.round(103.1668 * Math.exp(-0.004354 * avgLoss) - 3.1669)))
    }

    return {
      whiteAccuracy: computeAccuracy(whiteLossSum, whiteMoves),
      blackAccuracy: computeAccuracy(blackLossSum, blackMoves),
      counts,
      moves: analyzedMoves
    }
  }

  public stopSearch(): void {
    if (this.worker && this.pendingSearch) {
      this.worker.postMessage('stop')
    }
  }

  // Fallback táctico local (minimax depth-2 con evaluación material + centro) si Web Worker no está disponible
  private runLocalFallbackSearch(fen: string): { bestMove: string | null; lines: EngineLine[] } {
    const engine = new ChessEngine(fen)
    const moves = engine.getLegalMoves()
    if (moves.length === 0) return { bestMove: null, lines: [] }

    const side = engine.getTurn()
    const pieceWeights: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 }
    const centerSquares = new Set(['d4', 'e4', 'd5', 'e5'])

    let bestUci = `${moves[0]!.from}${moves[0]!.to}${moves[0]!.promotion ?? ''}`
    let bestScore = -Infinity

    for (const m of moves) {
      const sim = new ChessEngine(fen)
      const uci = `${m.from}${m.to}${m.promotion ?? ''}`
      const res = sim.makeUciMove(uci)
      if (!res.ok || !res.move) continue

      let score = 0
      if (res.move.isCheckmate) score += 100000
      if (res.move.isCheck) score += 45
      if (res.move.captured) score += (pieceWeights[res.move.captured] ?? 100) * 1.1
      if (res.move.promotion) score += pieceWeights[res.move.promotion] ?? 800
      if (centerSquares.has(res.move.to)) score += 28
      if (res.move.isCastleKingside || res.move.isCastleQueenside) score += 60

      // Penalizar si el rival captura nuestra pieza en respuesta inmediata
      const replies = sim.getLegalMoves()
      let maxReplyCapture = 0
      for (const r of replies) {
        if (r.to === res.move.to && r.captured) {
          maxReplyCapture = Math.max(maxReplyCapture, pieceWeights[r.captured] ?? 0)
        }
      }
      score -= maxReplyCapture * 0.9

      if (score > bestScore) {
        bestScore = score
        bestUci = uci
      }
    }

    const whiteScore = side === 'w' ? Math.round(bestScore) : -Math.round(bestScore)
    return {
      bestMove: bestUci,
      lines: [
        {
          multipv: 1,
          depth: 2,
          scoreCp: whiteScore,
          mateIn: null,
          pv: [bestUci],
          bestMove: bestUci
        }
      ]
    }
  }

  public dispose(): void {
    if (this.pendingSearch) {
      clearTimeout(this.pendingSearch.timeoutId)
      this.pendingSearch = null
    }
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
    }
    this.ready = false
    this.initializing = null
  }
}
