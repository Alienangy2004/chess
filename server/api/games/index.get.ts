// server/api/games/index.get.ts
// GET /api/games — Devuelve historial real de partidas (del usuario autenticado o recientes).

import { ensureDbConnection } from '../../utils/db.ts'
import { GameModel } from '../../utils/models.ts'
import { getOptionalAuthUser } from '../../utils/session.ts'

export default defineEventHandler(async event => {
  const connected = await ensureDbConnection()
  if (!connected) {
    return { status: 'offline', partidas: [] }
  }

  const query = getQuery(event)
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 25))
  const mineOnly = query.mine === 'true' || query.mine === '1'
  const user = await getOptionalAuthUser(event)

  const filter =
    mineOnly && user
      ? { $or: [{ whiteUserId: user._id }, { blackUserId: user._id }] }
      : {}

  const partidas = await GameModel.find(filter).sort({ fecha: -1 }).limit(limit).lean()
  return { status: 'success', partidas }
})
