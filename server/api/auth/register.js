// server/api/auth/register.js
// POST /api/auth/register — Registro seguro con validación estricta, bcrypt(12), rate limiting y cookie HttpOnly.

import { ensureDbConnection } from '../../utils/db.ts'
import { UserModel } from '../../utils/models.ts'
import {
  hashPassword,
  sanitizeUserProfile,
  signSessionToken,
  validateRegistrationInput
} from '../../utils/auth.ts'
import { enforceRateLimit, setAuthSessionCookie } from '../../utils/session.ts'

export default defineEventHandler(async event => {
  if (event.method !== 'POST') {
    throw createError({ statusCode: 405, message: 'Método no permitido.' })
  }

  enforceRateLimit(event, 'auth_register', 10, 60_000)

  const body = await readBody(event)
  const validation = validateRegistrationInput(body)
  if (!validation.ok || !validation.data) {
    throw createError({
      statusCode: 400,
      message: validation.error || 'Datos de registro inválidos.'
    })
  }

  const connected = await ensureDbConnection()
  if (!connected) {
    throw createError({
      statusCode: 503,
      message: 'Base de datos MongoDB no configurada o inaccesible. Configura MONGODB_URI en .env.'
    })
  }

  const { username, email, password } = validation.data

  try {
    const existing = await UserModel.findOne({ $or: [{ email }, { username }] }).lean()
    if (existing) {
      throw createError({
        statusCode: 409,
        message: 'El nombre de usuario o el correo electrónico ya están registrados.'
      })
    }

    const hashedPassword = await hashPassword(password)
    const created = await UserModel.create({
      username,
      email,
      password: hashedPassword,
      authProvider: 'local'
    })

    const token = signSessionToken({ id: String(created._id), username: created.username })
    setAuthSessionCookie(event, token)

    return {
      status: 'success',
      message: 'Cuenta mágica creada con éxito.',
      token,
      usuario: sanitizeUserProfile(created)
    }
  } catch (err) {
    if (err && typeof err === 'object' && 'statusCode' in err) throw err
    if (err && typeof err === 'object' && err.code === 11000) {
      throw createError({
        statusCode: 409,
        message: 'El nombre de usuario o el correo electrónico ya están registrados.'
      })
    }
    console.error('[auth/register] Error interno:', err instanceof Error ? err.message : 'Error desconocido')
    throw createError({
      statusCode: 500,
      message: 'No se pudo completar el registro en este momento.'
    })
  }
})
