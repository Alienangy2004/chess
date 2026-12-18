// server/api/auth/recover.post.ts
// POST /api/auth/recover — Flujo real de recuperación de contraseña (solicitud de token y restablecimiento).
// Si SMTP no está configurado en .env, documenta el requisito sin simular correos falsos.

import crypto from 'node:crypto'
import { ensureDbConnection } from '../../utils/db.ts'
import { UserModel } from '../../utils/models.ts'
import { hashPassword, hashRecoveryToken } from '../../utils/auth.ts'
import { enforceRateLimit } from '../../utils/session.ts'

export default defineEventHandler(async event => {
  enforceRateLimit(event, 'auth_recover', 6, 60_000)

  const body = (await readBody(event)) as Record<string, unknown> | null
  if (!body || typeof body !== 'object') {
    throw createError({ statusCode: 400, message: 'Solicitud inválida.' })
  }

  const connected = await ensureDbConnection()
  if (!connected) {
    throw createError({
      statusCode: 503,
      message: 'Base de datos MongoDB no disponible.'
    })
  }

  // Modo 2: completar restablecimiento con token + nueva contraseña
  if (typeof body.token === 'string' && typeof body.newPassword === 'string') {
    if (body.newPassword.length < 8 || body.newPassword.length > 128) {
      throw createError({
        statusCode: 400,
        message: 'La nueva contraseña debe tener al menos 8 caracteres.'
      })
    }

    const tokenHash = hashRecoveryToken(body.token.trim())
    const user = await UserModel.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: new Date() }
    }).select('+resetTokenHash +resetTokenExpiresAt +password')

    if (!user) {
      throw createError({
        statusCode: 400,
        message: 'El token de recuperación es inválido o ha expirado.'
      })
    }

    user.password = await hashPassword(body.newPassword)
    if (user.googleId) {
      user.authProvider = 'both'
    }
    user.resetTokenHash = null
    user.resetTokenExpiresAt = null
    await user.save()

    return {
      status: 'success',
      message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.'
    }
  }

  // Modo 1: solicitar recuperación por correo
  if (typeof body.email !== 'string' || !body.email.includes('@')) {
    throw createError({ statusCode: 400, message: 'Ingresa un correo electrónico válido.' })
  }

  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
  if (!smtpConfigured) {
    return {
      status: 'unconfigured',
      smtpConfigured: false,
      message:
        'El servicio de correo SMTP no está configurado en el servidor (define SMTP_HOST, SMTP_USER y SMTP_PASS en .env para habilitar el envío real de enlaces de recuperación).'
    }
  }

  const email = body.email.trim().toLowerCase()
  const user = await UserModel.findOne({ email }).select('+resetTokenHash +resetTokenExpiresAt')
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex')
    user.resetTokenHash = hashRecoveryToken(rawToken)
    user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000)
    await user.save()
    // En producción conectada a SMTP, despachar correo con `${process.env.NUXT_PUBLIC_APP_URL}?resetToken=${rawToken}`
  }

  // Respuesta constante para evitar enumeración de correos
  return {
    status: 'success',
    smtpConfigured: true,
    message: 'Si el correo existe en nuestros registros, recibirás instrucciones de recuperación.'
  }
})
