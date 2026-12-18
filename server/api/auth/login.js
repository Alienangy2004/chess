// server/api/auth/login.js
// POST /api/auth/login — Inicio de sesión protegido contra NoSQL injection, enumeración y fuerza bruta.

import { ensureDbConnection } from '../../utils/db.ts'
import { UserModel } from '../../utils/models.ts'
import {
  sanitizeUserProfile,
  signSessionToken,
  validateLoginInput,
  verifyPassword
} from '../../utils/auth.ts'
import { enforceRateLimit, setAuthSessionCookie } from '../../utils/session.ts'

export default defineEventHandler(async event => {
  if (event.method !== 'POST') {
    throw createError({ statusCode: 405, message: 'Método no permitido.' })
  }

  enforceRateLimit(event, 'auth_login', 15, 60_000)

  const body = await readBody(event)
  const validation = validateLoginInput(body)
  if (!validation.ok || !validation.data) {
    throw createError({ statusCode: 401, message: 'Correo o contraseña incorrectos.' })
  }

  const connected = await ensureDbConnection()
  if (!connected) {
    throw createError({
      statusCode: 503,
      message: 'Base de datos MongoDB no disponible. Configura MONGODB_URI en .env.'
    })
  }

  const { email, password } = validation.data

  try {
    const user = await UserModel.findOne({ email }).select('+password')
    if (!user || typeof user.password !== 'string' || user.password.length === 0) {
      throw createError({ statusCode: 401, message: 'Correo o contraseña incorrectos.' })
    }

    const valid = await verifyPassword(password, user.password)
    if (!valid) {
      throw createError({ statusCode: 401, message: 'Correo o contraseña incorrectos.' })
    }

    const token = signSessionToken({ id: String(user._id), username: user.username })
    setAuthSessionCookie(event, token)

    return {
      status: 'success',
      token,
      usuario: sanitizeUserProfile(user)
    }
  } catch (err) {
    if (err && typeof err === 'object' && 'statusCode' in err) throw err
    console.error('[auth/login] Error interno:', err instanceof Error ? err.message : 'Error desconocido')
    throw createError({
      statusCode: 500,
      message: 'No se pudo verificar la sesión en este momento.'
    })
  }
})
