// server/api/games/index.post.ts
// POST /api/games — Registra una partida finalizada real, valida movimientos y actualiza estadísticas, ELO, XP y logros.

import { ChessEngine } from '../../../shared/chess/ChessEngine.ts'
import {
  ACHIEVEMENTS_CATALOG,
  calculateEloDelta,
  calculateLevelFromXp,
  getDailyChallenge
} from '../../../shared/chess/elo.ts'
import { ensureDbConnection } from '../../utils/db.ts'
import { GameModel } from '../../utils/models.ts'
import { sanitizeUserProfile } from '../../utils/auth.ts'
import { enforceRateLimit, getOptionalAuthUser } from '../../utils/session.ts'

const AI_ELO_BY_PROFILE: Record<string, number> = {
  principiante: 950,
  defensivo: 1450,
  agresivo: 1550,
  equilibrado: 1850,
  experto: 2400
}

export default defineEventHandler(async event => {
  enforceRateLimit(event, 'save_game', 20, 60_000)

  const body = (await readBody(event)) as Record<string, unknown> | null
  if (!body || typeof body !== 'object') {
    throw createError({ statusCode: 400, statusMessage: 'Datos de partida inválidos.' })
  }

  const resultado = body.resultado
  if (resultado !== 'w' && resultado !== 'b' && resultado !== 'draw') {
    throw createError({ statusCode: 400, statusMessage: 'Resultado de partida inválido.' })
  }

  const modo = ['bot', 'online', 'local', 'puzzle'].includes(String(body.modo))
    ? String(body.modo)
    : 'local'

  const pgn = typeof body.pgn === 'string' ? body.pgn.slice(0, 20000) : ''
  const rawMoves = Array.isArray(body.movimientos)
    ? body.movimientos.slice(0, 400).map(m => String(m).slice(0, 16))
    : []

  // Verificar legalidad del PGN cuando existe (detección de manipulación básica)
  let verifiedCastle = Boolean(body.hadCastle)
  let verifiedPromotion = Boolean(body.hadPromotion)
  if (pgn.trim().length > 0) {
    const verifier = new ChessEngine()
    const loaded = verifier.loadPgn(pgn)
    if (loaded.ok) {
      const hist = verifier.getHistory()
      verifiedCastle = hist.some(m => m.isCastleKingside || m.isCastleQueenside)
      verifiedPromotion = hist.some(m => m.isPromotion)
    }
  }

  const connected = await ensureDbConnection()
  if (!connected) {
    return { status: 'offline', persisted: false }
  }

  const user = await getOptionalAuthUser(event)
  const playerColor = body.playerColor === 'b' ? 'b' : 'w'
  const duracionSegundos = Math.max(1, Math.min(86400, Math.round(Number(body.duracionSegundos) || 1)))
  const aiProfile = typeof body.aiProfile === 'string' ? body.aiProfile : null
  const motivoFin = typeof body.motivoFin === 'string' ? body.motivoFin.slice(0, 40) : null

  let eloDelta = 0
  let eloAfter: number | null = null
  const newlyUnlocked: string[] = []
  let xpGained = 0

  if (user) {
    const gamesBefore = (user.victorias || 0) + (user.derrotas || 0) + (user.empates || 0)
    const didWin = resultado === playerColor
    const isDraw = resultado === 'draw'

    if (didWin) {
      user.victorias = (user.victorias || 0) + 1
      user.rachaActual = (user.rachaActual || 0) + 1
      user.mejorRacha = Math.max(user.mejorRacha || 0, user.rachaActual)
      xpGained += 85
    } else if (isDraw) {
      user.empates = (user.empates || 0) + 1
      user.rachaActual = 0
      xpGained += 45
    } else {
      user.derrotas = (user.derrotas || 0) + 1
      user.rachaActual = 0
      xpGained += 25
    }

    // Calcular ELO consistente para partidas vs IA u Online
    if (modo === 'bot' || modo === 'online') {
      const oppElo =
        modo === 'bot'
          ? AI_ELO_BY_PROFILE[aiProfile || 'equilibrado'] ?? 1500
          : Math.max(400, Math.min(3000, Number(body.opponentElo) || 1200))
      const score: 0 | 0.5 | 1 = didWin ? 1 : isDraw ? 0.5 : 0
      eloDelta = calculateEloDelta(user.elo || 1200, oppElo, score, gamesBefore)
      user.elo = Math.max(400, (user.elo || 1200) + eloDelta)
      eloAfter = user.elo
    }

    // Evaluar logros desbloqueados
    const hasAch = (id: string) =>
      Array.isArray(user.logros) && user.logros.some((l: any) => l.id === id)
    const grantAch = (id: string) => {
      if (hasAch(id)) return
      const def = ACHIEVEMENTS_CATALOG.find(a => a.id === id)
      if (!def) return
      user.logros.push({ id, unlockedAt: new Date() })
      newlyUnlocked.push(id)
      xpGained += def.xpReward
      if (def.unlocksScenario && !user.escenariosDesbloqueados.includes(def.unlocksScenario)) {
        user.escenariosDesbloqueados.push(def.unlocksScenario)
      }
      if (def.unlocksSkin && !user.skinsDesbloqueados.includes(def.unlocksSkin)) {
        user.skinsDesbloqueados.push(def.unlocksSkin)
      }
    }

    if (didWin) grantAch('first_victory')
    if (didWin && motivoFin === 'checkmate') grantAch('checkmate_artist')
    if (verifiedCastle) grantAch('castle_guardian')
    if (verifiedPromotion) grantAch('pawn_ascension')
    if (user.rachaActual >= 3) grantAch('win_streak_3')
    if (didWin && modo === 'bot' && (aiProfile === 'equilibrado' || aiProfile === 'experto')) {
      grantAch('beat_expert_ai')
    }
    if (modo === 'online') grantAch('online_duelist')
    if (gamesBefore + 1 >= 10) grantAch('veteran_10')

    // Reto diario
    const daily = getDailyChallenge()
    if (!user.dailyChallengeProgress || user.dailyChallengeProgress.dateKey !== daily.dateKey) {
      user.dailyChallengeProgress = { dateKey: daily.dateKey, count: 0, completed: false }
    }
    if (!user.dailyChallengeProgress.completed) {
      let increment = 0
      if (daily.type === 'play_games') increment = 1
      else if (daily.type === 'win_game' && didWin) increment = 1
      else if (daily.type === 'castle_or_promote' && (verifiedCastle || verifiedPromotion)) increment = 1

      if (increment > 0) {
        user.dailyChallengeProgress.count += increment
        if (user.dailyChallengeProgress.count >= daily.target) {
          user.dailyChallengeProgress.completed = true
          xpGained += daily.xpReward
        }
      }
    }

    user.xp = (user.xp || 0) + xpGained
    user.nivel = calculateLevelFromXp(user.xp).nivel
    await user.save()
  }

  const savedGame = await GameModel.create({
    jugadorBlanco: String(body.jugadorBlanco || 'Blancas').slice(0, 40),
    jugadorNegro: String(body.jugadorNegro || 'Negras').slice(0, 40),
    whiteUserId: user && playerColor === 'w' ? user._id : null,
    blackUserId: user && playerColor === 'b' ? user._id : null,
    resultado,
    motivoFin,
    modo,
    aiProfile,
    ritmo: String(body.ritmo || '10+0').slice(0, 16),
    duracionSegundos,
    movimientos: rawMoves,
    pgn,
    fenFinal: typeof body.fenFinal === 'string' ? body.fenFinal.slice(0, 120) : '',
    eloAfter,
    eloDelta
  })

  return {
    status: 'success',
    persisted: true,
    gameId: savedGame._id,
    eloDelta,
    xpGained,
    newlyUnlocked,
    usuario: user ? sanitizeUserProfile(user) : null
  }
})
