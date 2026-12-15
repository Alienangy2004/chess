// server/api/puzzles/attempt.post.ts
// POST /api/puzzles/attempt — Valida un intento de puzzle, registra progreso y otorga XP/logros reales.

import { VERIFIED_CHESS_PUZZLES } from '../../../shared/chess/puzzles.ts'
import { ChessEngine } from '../../../shared/chess/ChessEngine.ts'
import {
  ACHIEVEMENTS_CATALOG,
  calculateLevelFromXp,
  getDailyChallenge
} from '../../../shared/chess/elo.ts'
import { PuzzleAttemptModel } from '../../utils/models.ts'
import { sanitizeUserProfile } from '../../utils/auth.ts'
import { enforceRateLimit, getOptionalAuthUser } from '../../utils/session.ts'

export default defineEventHandler(async event => {
  enforceRateLimit(event, 'puzzle_attempt', 40, 60_000)

  const body = (await readBody(event)) as Record<string, unknown> | null
  if (!body || typeof body !== 'object' || typeof body.puzzleId !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'puzzleId requerido.' })
  }

  const puzzle = VERIFIED_CHESS_PUZZLES.find(p => p.id === body.puzzleId)
  if (!puzzle) {
    throw createError({ statusCode: 404, statusMessage: 'Puzzle no encontrado.' })
  }

  // Validación real en servidor si el cliente envía la secuencia de movimientos jugados
  const playedMoves = Array.isArray(body.movesUci) ? body.movesUci.map(String) : []
  let verifiedSolved = Boolean(body.solved)
  if (playedMoves.length > 0) {
    const engine = new ChessEngine(puzzle.fen)
    let allLegal = true
    for (const uci of playedMoves) {
      if (!engine.makeUciMove(uci).ok) {
        allLegal = false
        break
      }
    }
    const matchesExact =
      playedMoves.length === puzzle.solucion.length &&
      playedMoves.every((m, idx) => m.toLowerCase() === puzzle.solucion[idx]?.toLowerCase())
    verifiedSolved = allLegal && (matchesExact || engine.getStatus().isCheckmate)
  }

  const hintsUsed = Math.max(0, Math.min(10, Number(body.hintsUsed) || 0))
  const attempts = Math.max(1, Math.min(50, Number(body.attempts) || 1))
  const pointsAwarded = verifiedSolved ? Math.max(25, Math.round(puzzle.rating / 10) - hintsUsed * 20) : 0

  const user = await getOptionalAuthUser(event)
  if (!user) {
    return {
      status: 'success',
      persisted: false,
      verifiedSolved,
      pointsAwarded
    }
  }

  await PuzzleAttemptModel.create({
    userId: user._id,
    puzzleId: puzzle.id,
    solved: verifiedSolved,
    hintsUsed,
    attempts,
    pointsAwarded
  })

  const newlyUnlocked: string[] = []

  if (verifiedSolved) {
    user.puzzlesResueltos = (user.puzzlesResueltos || 0) + 1
    if (!Array.isArray(user.puzzlesCompletadosIds)) user.puzzlesCompletadosIds = []
    if (!user.puzzlesCompletadosIds.includes(puzzle.id)) {
      user.puzzlesCompletadosIds.push(puzzle.id)
      user.xp = (user.xp || 0) + Math.max(30, Math.round(pointsAwarded * 0.7))
    } else {
      user.xp = (user.xp || 0) + 15
    }

    // Actualizar reto diario si corresponde a puzzles
    const daily = getDailyChallenge()
    if (daily.type === 'solve_puzzles') {
      if (!user.dailyChallengeProgress || user.dailyChallengeProgress.dateKey !== daily.dateKey) {
        user.dailyChallengeProgress = { dateKey: daily.dateKey, count: 0, completed: false }
      }
      if (!user.dailyChallengeProgress.completed) {
        user.dailyChallengeProgress.count += 1
        if (user.dailyChallengeProgress.count >= daily.target) {
          user.dailyChallengeProgress.completed = true
          user.xp += daily.xpReward
        }
      }
    }

    // Evaluar logro puzzle_solver_5
    const hasAchievement = (id: string) =>
      Array.isArray(user.logros) && user.logros.some((l: any) => l.id === id)
    if (user.puzzlesResueltos >= 5 && !hasAchievement('puzzle_solver_5')) {
      const def = ACHIEVEMENTS_CATALOG.find(a => a.id === 'puzzle_solver_5')
      user.logros.push({ id: 'puzzle_solver_5', unlockedAt: new Date() })
      newlyUnlocked.push('puzzle_solver_5')
      if (def) {
        user.xp += def.xpReward
        if (def.unlocksSkin && !user.skinsDesbloqueados.includes(def.unlocksSkin)) {
          user.skinsDesbloqueados.push(def.unlocksSkin)
        }
      }
    }

    user.nivel = calculateLevelFromXp(user.xp).nivel
    await user.save()
  }

  return {
    status: 'success',
    persisted: true,
    verifiedSolved,
    pointsAwarded,
    newlyUnlocked,
    usuario: sanitizeUserProfile(user)
  }
})
