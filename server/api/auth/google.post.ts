// server/api/auth/google.post.ts
// POST /api/auth/google — Verifica el ID token de Google en el servidor, crea o vincula el usuario en MongoDB Atlas y emite la sesión segura.

import crypto from 'node:crypto'
import { ensureDbConnection } from '../../utils/db.ts'
import { UserModel } from '../../utils/models.ts'
import {
  buildGoogleUsernameBase,
  sanitizeUserProfile,
  signSessionToken
} from '../../utils/auth.ts'
import { verifyGoogleIdToken } from '../../utils/googleAuth.ts'
import { enforceRateLimit, setAuthSessionCookie } from '../../utils/session.ts'

async function generateUniqueUsername(baseName: string): Promise<string> {
  const cleanBase = baseName.slice(0, 24)
  if (!(await UserModel.exists({ username: cleanBase }))) {
    return cleanBase
  }

  const prefix = cleanBase.slice(0, 19)
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = `${prefix}_${crypto.randomInt(1000, 9999)}`
    if (!(await UserModel.exists({ username: candidate }))) {
      return candidate
    }
  }

  return `Mago_${crypto.randomBytes(4).toString('hex')}`
}

export default defineEventHandler(async event => {
  enforceRateLimit(event, 'auth_google', 15, 60_000)

  const config = useRuntimeConfig(event)
  const googleClientId = String(
    config.public?.googleClientId || process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID || ''
  ).trim()

  if (!googleClientId) {
    throw createError({
      statusCode: 503,
      message: 'El inicio de sesión con Google no está configurado en el servidor.'
    })
  }

  const body = await readBody(event)
  const rawCredential =
    body && typeof body === 'object'
      ? ((body as Record<string, unknown>).credential ?? (body as Record<string, unknown>).idToken)
      : null

  if (typeof rawCredential !== 'string' || rawCredential.trim().length < 20 || rawCredential.length > 4096) {
    throw createError({
      statusCode: 400,
      message: 'Token de Google inválido.'
    })
  }

  const verification = await verifyGoogleIdToken(rawCredential, googleClientId)
  if (!verification.ok) {
    const statusCode =
      verification.code === 'config_error'
        ? 503
        : verification.code === 'unverified_email'
          ? 403
          : 401
    throw createError({
      statusCode,
      message: verification.message
    })
  }

  const connected = await ensureDbConnection()
  if (!connected) {
    throw createError({
      statusCode: 503,
      message: 'Base de datos MongoDB no disponible. Configura MONGODB_URI en .env.'
    })
  }

  const profile = verification.profile

  try {
    let isNewUser = false
    let linkedAccount = false

    // 1. Buscar primero por googleId
    let user = await UserModel.findOne({ googleId: profile.googleId })

    if (user) {
      let changed = false
      if (!user.emailVerified) {
        user.emailVerified = true
        changed = true
      }
      if (!user.avatarUrl && profile.picture) {
        user.avatarUrl = profile.picture
        changed = true
      }
      if (changed) {
        await user.save()
      }
    } else {
      // 2. Si no existe por googleId, buscar por correo normalizado para vinculación automática
      user = await UserModel.findOne({ email: profile.email }).select('+password')
      if (user) {
        if (user.googleId && user.googleId !== profile.googleId) {
          throw createError({
            statusCode: 409,
            message: 'Este correo electrónico ya está vinculado a otra cuenta de Google.'
          })
        }

        user.googleId = profile.googleId
        user.emailVerified = true
        user.authProvider = typeof user.password === 'string' && user.password.length > 0 ? 'both' : 'google'
        if (!user.avatarUrl && profile.picture) {
          user.avatarUrl = profile.picture
        }
        await user.save()
        linkedAccount = true
      } else {
        // 3. Registro automático de usuario nuevo con Google
        const baseUsername = buildGoogleUsernameBase(profile.givenName || profile.name, profile.email)
        const username = await generateUniqueUsername(baseUsername)

        try {
          user = await UserModel.create({
            username,
            email: profile.email,
            googleId: profile.googleId,
            authProvider: 'google',
            emailVerified: true,
            avatarUrl: profile.picture
          })
          isNewUser = true
        } catch (createErr: any) {
          // Manejo de condición de carrera si llegaron dos peticiones simultáneas con el mismo correo/googleId
          if (createErr && createErr.code === 11000) {
            user = await UserModel.findOne({
              $or: [{ googleId: profile.googleId }, { email: profile.email }]
            }).select('+password')
            if (!user) {
              throw createError({
                statusCode: 409,
                message: 'No se pudo completar el registro con Google por duplicado concurrente.'
              })
            }
            if (!user.googleId) {
              user.googleId = profile.googleId
              user.emailVerified = true
              user.authProvider =
                typeof user.password === 'string' && user.password.length > 0 ? 'both' : 'google'
              if (!user.avatarUrl && profile.picture) {
                user.avatarUrl = profile.picture
              }
              await user.save()
              linkedAccount = true
            }
          } else {
            throw createErr
          }
        }
      }
    }

    const token = signSessionToken({ id: String(user._id), username: user.username })
    setAuthSessionCookie(event, token)

    return {
      status: 'success',
      message: isNewUser
        ? 'Cuenta mágica creada con Google.'
        : linkedAccount
          ? 'Cuenta vinculada con Google correctamente.'
          : 'Sesión iniciada con Google.',
      token,
      usuario: sanitizeUserProfile(user)
    }
  } catch (err) {
    if (err && typeof err === 'object' && 'statusCode' in err) throw err
    console.error('[auth/google] Error interno:', err instanceof Error ? err.message : 'Error desconocido')
    throw createError({
      statusCode: 500,
      message: 'No se pudo completar el inicio de sesión con Google en este momento.'
    })
  }
})
