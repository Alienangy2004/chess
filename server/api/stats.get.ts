// server/api/stats.get.ts
// GET /api/stats — Calcula estadísticas reales agregadas a partir de las partidas almacenadas en MongoDB.

import {
  ACHIEVEMENTS_CATALOG,
  calculateLevelFromXp,
  getDailyChallenge
} from '../../shared/chess/elo.ts'
import { ensureDbConnection } from '../utils/db.ts'
import { GameModel } from '../utils/models.ts'
import { sanitizeUserProfile } from '../utils/auth.ts'
import { getOptionalAuthUser } from '../utils/session.ts'

export default defineEventHandler(async event => {
  const dailyChallenge = getDailyChallenge()
  const connected = await ensureDbConnection()
  if (!connected) {
    return {
      status: 'offline',
      dailyChallenge,
      achievementsCatalog: ACHIEVEMENTS_CATALOG,
      stats: null
    }
  }

  const user = await getOptionalAuthUser(event)
  if (!user) {
    return {
      status: 'guest',
      dailyChallenge,
      achievementsCatalog: ACHIEVEMENTS_CATALOG,
      stats: null
    }
  }

  const games = await GameModel.find({
    $or: [{ whiteUserId: user._id }, { blackUserId: user._id }]
  })
    .sort({ fecha: -1 })
    .limit(100)
    .lean()

  let wins = 0
  let losses = 0
  let draws = 0
  let totalDuration = 0
  const timeline: Array<{ date: string; elo: number; result: 'win' | 'loss' | 'draw' }> = []

  const chronological = [...games].reverse()
  for (const g of chronological) {
    const isWhite = String(g.whiteUserId) === String(user._id)
    const userSide = isWhite ? 'w' : 'b'
    let res: 'win' | 'loss' | 'draw' = 'draw'
    if (g.resultado === 'draw') {
      draws++
      res = 'draw'
    } else if (g.resultado === userSide) {
      wins++
      res = 'win'
    } else {
      losses++
      res = 'loss'
    }
    totalDuration += Number(g.duracionSegundos) || 0
    if (typeof g.eloAfter === 'number') {
      timeline.push({
        date: new Date(g.fecha).toISOString().slice(0, 10),
        elo: g.eloAfter,
        result: res
      })
    }
  }

  const totalGames = Math.max(wins + losses + draws, (user.victorias || 0) + (user.derrotas || 0) + (user.empates || 0))
  const effectiveWins = Math.max(wins, user.victorias || 0)
  const effectiveLosses = Math.max(losses, user.derrotas || 0)
  const effectiveDraws = Math.max(draws, user.empates || 0)
  const winRate = totalGames > 0 ? Math.round((effectiveWins / totalGames) * 1000) / 10 : 0
  const avgDurationSeconds = games.length > 0 ? Math.round(totalDuration / games.length) : 0
  const levelProgress = calculateLevelFromXp(user.xp || 0)

  const dailyProgress =
    user.dailyChallengeProgress && user.dailyChallengeProgress.dateKey === dailyChallenge.dateKey
      ? user.dailyChallengeProgress
      : { dateKey: dailyChallenge.dateKey, count: 0, completed: false }

  return {
    status: 'success',
    usuario: sanitizeUserProfile(user),
    levelProgress,
    dailyChallenge,
    dailyProgress,
    achievementsCatalog: ACHIEVEMENTS_CATALOG,
    stats: {
      totalGames,
      wins: effectiveWins,
      losses: effectiveLosses,
      draws: effectiveDraws,
      winRate,
      avgDurationSeconds,
      currentStreak: user.rachaActual || 0,
      bestStreak: user.mejorRacha || 0,
      elo: user.elo || 1200,
      puzzlesSolved: user.puzzlesResueltos || 0,
      timeline: timeline.slice(-20)
    },
    recentGames: games.slice(0, 20)
  }
})
