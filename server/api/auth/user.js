// server/api/auth/user.js
// GET /api/auth/user — Devuelve el perfil autenticado limpio y el reto diario.

import { sanitizeUserProfile } from '../../utils/auth.ts'
import { requireAuthUser } from '../../utils/session.ts'
import { getDailyChallenge } from '../../../shared/chess/elo.ts'

export default defineEventHandler(async event => {
  if (event.method !== 'GET') {
    throw createError({ statusCode: 405, message: 'Método no permitido.' })
  }

  const user = await requireAuthUser(event)
  return {
    status: 'success',
    usuario: sanitizeUserProfile(user),
    dailyChallenge: getDailyChallenge()
  }
})
