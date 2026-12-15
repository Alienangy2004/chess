// server/api/historial.js
// GET /api/historial — Compatible hacia atrás; delega al modelo real de partidas en MongoDB.

import { ensureDbConnection } from '../utils/db.ts'
import { GameModel } from '../utils/models.ts'

export default defineEventHandler(async () => {
  const connected = await ensureDbConnection()
  if (!connected) {
    return { status: 'offline', partidas: [] }
  }

  try {
    const partidas = await GameModel.find().sort({ fecha: -1 }).limit(20).lean()
    return { status: 'success', partidas }
  } catch {
    return { status: 'error', partidas: [] }
  }
})
