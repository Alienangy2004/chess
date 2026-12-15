// app/core/StatisticsManager.ts
// Gestión de estadísticas reales, historial de partidas, ELO, XP, niveles, logros y retos diarios.
// Sincroniza con MongoDB vía /api/games y /api/stats cuando el usuario está autenticado,
// y mantiene persistencia local real (calculada exclusivamente sobre partidas jugadas) en modo invitado.

import {
  ACHIEVEMENTS_CATALOG,
  calculateEloDelta,
  calculateLevelFromXp,
  DEFAULT_UNLOCKED_SCENARIOS,
  DEFAULT_UNLOCKED_SKINS,
  getDailyChallenge,
  type DailyChallenge
} from '../../shared/chess/elo.ts'
import type {
  AIProfileId,
  GameEndReason,
  GameMode,
  GameWinner,
  PieceColor,
  PieceSkinId,
  ScenarioId,
  UnlockedAchievement
} from '../../shared/chess/types.ts'
import type { AuthenticationManager } from './AuthenticationManager.ts'

export interface RecordedGameEntry {
  id: string
  jugadorBlanco: string
  jugadorNegro: string
  resultado: 'w' | 'b' | 'draw'
  motivoFin: GameEndReason
  modo: GameMode
  aiProfile?: AIProfileId | null
  ritmo: string
  duracionSegundos: number
  movimientos: string[]
  pgn: string
  fenFinal: string
  playerColor: PieceColor
  eloAfter: number
  eloDelta: number
  fecha: string
}

export interface ComputedStatsSnapshot {
  source: 'server' | 'local'
  elo: number
  xp: number
  nivel: number
  rango: string
  xpInLevel: number
  xpForNextLevel: number
  levelProgressPercent: number
  totalGames: number
  wins: number
  losses: number
  draws: number
  winRate: number
  avgDurationSeconds: number
  currentStreak: number
  bestStreak: number
  puzzlesSolved: number
  unlockedAchievements: UnlockedAchievement[]
  unlockedScenarios: ScenarioId[]
  unlockedSkins: PieceSkinId[]
  dailyChallenge: DailyChallenge
  dailyProgress: { dateKey: string; count: number; completed: boolean }
  timeline: Array<{ date: string; elo: number; result: 'win' | 'loss' | 'draw' }>
  recentGames: RecordedGameEntry[]
}

const LOCAL_STORAGE_KEY = 'hp_chess_real_stats_v1'

interface LocalStatsStore {
  elo: number
  xp: number
  currentStreak: number
  bestStreak: number
  puzzlesSolved: number
  logros: UnlockedAchievement[]
  escenarios: ScenarioId[]
  skins: PieceSkinId[]
  daily: { dateKey: string; count: number; completed: boolean }
  games: RecordedGameEntry[]
}

const AI_ELO_MAP: Record<AIProfileId, number> = {
  principiante: 950,
  defensivo: 1450,
  agresivo: 1550,
  equilibrado: 1850,
  experto: 2400
}

export class StatisticsManager {
  private auth: AuthenticationManager
  private localStore: LocalStatsStore
  private serverSnapshot: ComputedStatsSnapshot | null = null

  constructor(auth: AuthenticationManager) {
    this.auth = auth
    this.localStore = this.loadLocalStore()
  }

  private defaultLocalStore(): LocalStatsStore {
    const daily = getDailyChallenge()
    return {
      elo: 1200,
      xp: 0,
      currentStreak: 0,
      bestStreak: 0,
      puzzlesSolved: 0,
      logros: [],
      escenarios: [...DEFAULT_UNLOCKED_SCENARIOS],
      skins: [...DEFAULT_UNLOCKED_SKINS],
      daily: { dateKey: daily.dateKey, count: 0, completed: false },
      games: []
    }
  }

  private loadLocalStore(): LocalStatsStore {
    if (typeof window === 'undefined' || !window.localStorage) {
      return this.defaultLocalStore()
    }
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY)
      if (!raw) return this.defaultLocalStore()
      const parsed = JSON.parse(raw)
      return {
        ...this.defaultLocalStore(),
        ...parsed,
        games: Array.isArray(parsed.games) ? parsed.games : [],
        logros: Array.isArray(parsed.logros) ? parsed.logros : [],
        escenarios:
          Array.isArray(parsed.escenarios) && parsed.escenarios.length > 0
            ? parsed.escenarios
            : [...DEFAULT_UNLOCKED_SCENARIOS],
        skins:
          Array.isArray(parsed.skins) && parsed.skins.length > 0
            ? parsed.skins
            : [...DEFAULT_UNLOCKED_SKINS]
      }
    } catch {
      return this.defaultLocalStore()
    }
  }

  private saveLocalStore(): void {
    if (typeof window === 'undefined' || !window.localStorage) return
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(this.localStore))
    } catch {
      // Ignorar errores de cuota
    }
  }

  public async refreshFromServer(): Promise<ComputedStatsSnapshot> {
    if (typeof fetch !== 'undefined' && this.auth.isAuthenticated()) {
      try {
        const res = await fetch('/api/stats', {
          headers: this.auth.getAuthHeaders(),
          credentials: 'include'
        })
        if (res.ok) {
          const data = await res.json()
          if (data.status === 'success' && data.usuario && data.stats) {
            this.auth.updateCachedProfile(data.usuario)
            this.serverSnapshot = {
              source: 'server',
              elo: data.stats.elo,
              xp: data.usuario.xp,
              nivel: data.levelProgress.nivel,
              rango: data.levelProgress.rango,
              xpInLevel: data.levelProgress.xpInLevel,
              xpForNextLevel: data.levelProgress.xpForNextLevel,
              levelProgressPercent: data.levelProgress.progressPercent,
              totalGames: data.stats.totalGames,
              wins: data.stats.wins,
              losses: data.stats.losses,
              draws: data.stats.draws,
              winRate: data.stats.winRate,
              avgDurationSeconds: data.stats.avgDurationSeconds,
              currentStreak: data.stats.currentStreak,
              bestStreak: data.stats.bestStreak,
              puzzlesSolved: data.stats.puzzlesSolved,
              unlockedAchievements: data.usuario.logros || [],
              unlockedScenarios: data.usuario.escenariosDesbloqueados || [...DEFAULT_UNLOCKED_SCENARIOS],
              unlockedSkins: data.usuario.skinsDesbloqueados || [...DEFAULT_UNLOCKED_SKINS],
              dailyChallenge: data.dailyChallenge,
              dailyProgress: data.dailyProgress,
              timeline: data.stats.timeline || [],
              recentGames: (data.recentGames || []).map((g: any) => ({
                id: String(g._id || g.id),
                jugadorBlanco: g.jugadorBlanco,
                jugadorNegro: g.jugadorNegro,
                resultado: g.resultado,
                motivoFin: g.motivoFin || null,
                modo: g.modo || 'local',
                aiProfile: g.aiProfile || null,
                ritmo: g.ritmo || '10+0',
                duracionSegundos: g.duracionSegundos || 0,
                movimientos: g.movimientos || [],
                pgn: g.pgn || '',
                fenFinal: g.fenFinal || '',
                playerColor: 'w',
                eloAfter: g.eloAfter ?? data.stats.elo,
                eloDelta: g.eloDelta ?? 0,
                fecha: g.fecha ? new Date(g.fecha).toISOString() : new Date().toISOString()
              }))
            }
            return this.serverSnapshot
          }
        }
      } catch {
        // Fallback a estadísticas locales
      }
    }
    this.serverSnapshot = null
    return this.getSnapshot()
  }

  public getSnapshot(): ComputedStatsSnapshot {
    if (this.serverSnapshot && this.auth.isAuthenticated()) {
      return this.serverSnapshot
    }

    const daily = getDailyChallenge()
    if (this.localStore.daily.dateKey !== daily.dateKey) {
      this.localStore.daily = { dateKey: daily.dateKey, count: 0, completed: false }
    }

    let wins = 0
    let losses = 0
    let draws = 0
    let durationTotal = 0
    const timeline: Array<{ date: string; elo: number; result: 'win' | 'loss' | 'draw' }> = []

    const chronological = [...this.localStore.games].reverse()
    for (const g of chronological) {
      let res: 'win' | 'loss' | 'draw' = 'draw'
      if (g.resultado === 'draw') {
        draws++
      } else if (g.resultado === g.playerColor) {
        wins++
        res = 'win'
      } else {
        losses++
        res = 'loss'
      }
      durationTotal += g.duracionSegundos
      timeline.push({
        date: g.fecha.slice(0, 10),
        elo: g.eloAfter,
        result: res
      })
    }

    const totalGames = wins + losses + draws
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 1000) / 10 : 0
    const avgDurationSeconds = totalGames > 0 ? Math.round(durationTotal / totalGames) : 0
    const lvl = calculateLevelFromXp(this.localStore.xp)

    return {
      source: 'local',
      elo: this.localStore.elo,
      xp: this.localStore.xp,
      nivel: lvl.nivel,
      rango: lvl.rango,
      xpInLevel: lvl.xpInLevel,
      xpForNextLevel: lvl.xpForNextLevel,
      levelProgressPercent: lvl.progressPercent,
      totalGames,
      wins,
      losses,
      draws,
      winRate,
      avgDurationSeconds,
      currentStreak: this.localStore.currentStreak,
      bestStreak: this.localStore.bestStreak,
      puzzlesSolved: this.localStore.puzzlesSolved,
      unlockedAchievements: [...this.localStore.logros],
      unlockedScenarios: [...this.localStore.escenarios],
      unlockedSkins: [...this.localStore.skins],
      dailyChallenge: daily,
      dailyProgress: { ...this.localStore.daily },
      timeline: timeline.slice(-20),
      recentGames: this.localStore.games.slice(0, 25)
    }
  }

  public async recordCompletedGame(input: {
    jugadorBlanco: string
    jugadorNegro: string
    winner: Exclude<GameWinner, null>
    endReason: GameEndReason
    mode: GameMode
    aiProfile?: AIProfileId | null
    playerColor: PieceColor
    timeControlLabel: string
    durationSeconds: number
    sanMoves: string[]
    pgn: string
    fenFinal: string
    hadCastle: boolean
    hadPromotion: boolean
    opponentElo?: number
  }): Promise<{ eloDelta: number; xpGained: number; newlyUnlocked: string[] }> {
    // 1. Si hay sesión autenticada, persistir realmente en MongoDB vía /api/games
    if (typeof fetch !== 'undefined' && this.auth.isAuthenticated()) {
      try {
        const res = await fetch('/api/games', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...this.auth.getAuthHeaders()
          },
          credentials: 'include',
          body: JSON.stringify({
            jugadorBlanco: input.jugadorBlanco,
            jugadorNegro: input.jugadorNegro,
            resultado: input.winner,
            motivoFin: input.endReason,
            modo: input.mode,
            aiProfile: input.aiProfile ?? null,
            playerColor: input.playerColor,
            ritmo: input.timeControlLabel,
            duracionSegundos: input.durationSeconds,
            movimientos: input.sanMoves,
            pgn: input.pgn,
            fenFinal: input.fenFinal,
            hadCastle: input.hadCastle,
            hadPromotion: input.hadPromotion,
            opponentElo: input.opponentElo
          })
        })
        if (res.ok) {
          const data = await res.json()
          if (data.persisted) {
            await this.refreshFromServer()
            return {
              eloDelta: data.eloDelta || 0,
              xpGained: data.xpGained || 0,
              newlyUnlocked: data.newlyUnlocked || []
            }
          }
        }
      } catch {
        // Fallback a registro local si el backend está offline
      }
    }

    // 2. Registro real local (calculado desde esta partida jugada)
    const didWin = input.winner === input.playerColor
    const isDraw = input.winner === 'draw'
    let xpGained = didWin ? 85 : isDraw ? 45 : 25
    let eloDelta = 0

    if (input.mode === 'bot' || input.mode === 'online') {
      const oppElo =
        input.mode === 'bot'
          ? AI_ELO_MAP[input.aiProfile ?? 'equilibrado']
          : input.opponentElo ?? 1200
      const score: 0 | 0.5 | 1 = didWin ? 1 : isDraw ? 0.5 : 0
      eloDelta = calculateEloDelta(this.localStore.elo, oppElo, score, this.localStore.games.length)
      this.localStore.elo = Math.max(400, this.localStore.elo + eloDelta)
    }

    if (didWin) {
      this.localStore.currentStreak++
      this.localStore.bestStreak = Math.max(this.localStore.bestStreak, this.localStore.currentStreak)
    } else {
      this.localStore.currentStreak = 0
    }

    const newlyUnlocked: string[] = []
    const grant = (id: string) => {
      if (this.localStore.logros.some(l => l.id === id)) return
      const def = ACHIEVEMENTS_CATALOG.find(a => a.id === id)
      if (!def) return
      this.localStore.logros.push({ id, unlockedAt: new Date().toISOString() })
      newlyUnlocked.push(id)
      xpGained += def.xpReward
      if (def.unlocksScenario && !this.localStore.escenarios.includes(def.unlocksScenario)) {
        this.localStore.escenarios.push(def.unlocksScenario)
      }
      if (def.unlocksSkin && !this.localStore.skins.includes(def.unlocksSkin)) {
        this.localStore.skins.push(def.unlocksSkin)
      }
    }

    if (didWin) grant('first_victory')
    if (didWin && input.endReason === 'checkmate') grant('checkmate_artist')
    if (input.hadCastle) grant('castle_guardian')
    if (input.hadPromotion) grant('pawn_ascension')
    if (this.localStore.currentStreak >= 3) grant('win_streak_3')
    if (
      didWin &&
      input.mode === 'bot' &&
      (input.aiProfile === 'equilibrado' || input.aiProfile === 'experto')
    ) {
      grant('beat_expert_ai')
    }
    if (input.mode === 'online') grant('online_duelist')
    if (this.localStore.games.length + 1 >= 10) grant('veteran_10')

    const daily = getDailyChallenge()
    if (this.localStore.daily.dateKey !== daily.dateKey) {
      this.localStore.daily = { dateKey: daily.dateKey, count: 0, completed: false }
    }
    if (!this.localStore.daily.completed) {
      const inc =
        daily.type === 'play_games' ||
        (daily.type === 'win_game' && didWin) ||
        (daily.type === 'castle_or_promote' && (input.hadCastle || input.hadPromotion))
          ? 1
          : 0
      if (inc > 0) {
        this.localStore.daily.count += inc
        if (this.localStore.daily.count >= daily.target) {
          this.localStore.daily.completed = true
          xpGained += daily.xpReward
        }
      }
    }

    this.localStore.xp += xpGained
    this.localStore.games.unshift({
      id: `local_${Date.now()}`,
      jugadorBlanco: input.jugadorBlanco,
      jugadorNegro: input.jugadorNegro,
      resultado: input.winner,
      motivoFin: input.endReason,
      modo: input.mode,
      aiProfile: input.aiProfile ?? null,
      ritmo: input.timeControlLabel,
      duracionSegundos: input.durationSeconds,
      movimientos: [...input.sanMoves],
      pgn: input.pgn,
      fenFinal: input.fenFinal,
      playerColor: input.playerColor,
      eloAfter: this.localStore.elo,
      eloDelta,
      fecha: new Date().toISOString()
    })
    if (this.localStore.games.length > 50) {
      this.localStore.games.length = 50
    }
    this.saveLocalStore()

    return { eloDelta, xpGained, newlyUnlocked }
  }

  public async recordPuzzleSolved(
    puzzleId: string,
    movesUci: string[],
    hintsUsed: number,
    attempts: number
  ): Promise<{ newlyUnlocked: string[] }> {
    if (typeof fetch !== 'undefined' && this.auth.isAuthenticated()) {
      try {
        const res = await fetch('/api/puzzles/attempt', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...this.auth.getAuthHeaders()
          },
          credentials: 'include',
          body: JSON.stringify({
            puzzleId,
            movesUci,
            solved: true,
            hintsUsed,
            attempts
          })
        })
        if (res.ok) {
          const data = await res.json()
          if (data.persisted) {
            await this.refreshFromServer()
            return { newlyUnlocked: data.newlyUnlocked || [] }
          }
        }
      } catch {
        // Fallback local
      }
    }

    this.localStore.puzzlesSolved++
    this.localStore.xp += 45
    const newlyUnlocked: string[] = []

    const daily = getDailyChallenge()
    if (this.localStore.daily.dateKey !== daily.dateKey) {
      this.localStore.daily = { dateKey: daily.dateKey, count: 0, completed: false }
    }
    if (daily.type === 'solve_puzzles' && !this.localStore.daily.completed) {
      this.localStore.daily.count++
      if (this.localStore.daily.count >= daily.target) {
        this.localStore.daily.completed = true
        this.localStore.xp += daily.xpReward
      }
    }

    if (
      this.localStore.puzzlesSolved >= 5 &&
      !this.localStore.logros.some(l => l.id === 'puzzle_solver_5')
    ) {
      const def = ACHIEVEMENTS_CATALOG.find(a => a.id === 'puzzle_solver_5')
      this.localStore.logros.push({ id: 'puzzle_solver_5', unlockedAt: new Date().toISOString() })
      newlyUnlocked.push('puzzle_solver_5')
      if (def) {
        this.localStore.xp += def.xpReward
        if (def.unlocksSkin && !this.localStore.skins.includes(def.unlocksSkin)) {
          this.localStore.skins.push(def.unlocksSkin)
        }
      }
    }

    this.saveLocalStore()
    return { newlyUnlocked }
  }
}
