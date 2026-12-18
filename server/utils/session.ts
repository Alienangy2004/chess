// server/utils/session.ts
// Helpers H3/Nitro para leer sesiones autenticadas (Cookie HttpOnly o Bearer), IP y Rate Limiting.

import type { H3Event } from 'h3'
import { getCookie, getHeader, setCookie, deleteCookie, createError } from 'h3'
import { SESSION_COOKIE_NAME, verifySessionToken } from './auth.ts'
import { checkRateLimit } from './rateLimit.ts'
import { ensureDbConnection } from './db.ts'
import { UserModel } from './models.ts'

export function getClientIp(event: H3Event): string {
  const fwd = getHeader(event, 'x-forwarded-for')
  if (fwd) return fwd.split(',')[0]!.trim()
  return event.node?.req?.socket?.remoteAddress || 'unknown'
}

export function enforceRateLimit(
  event: H3Event,
  bucketPrefix: string,
  maxRequests: number,
  windowMs: number
): void {
  const ip = getClientIp(event)
  const check = checkRateLimit(`${bucketPrefix}:${ip}`, maxRequests, windowMs)
  if (!check.allowed) {
    throw createError({
      statusCode: 429,
      message: `Demasiadas solicitudes. Intenta de nuevo en ${check.retryAfterSeconds}s.`
    })
  }
}

function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/'
  }
}

export function setAuthSessionCookie(event: H3Event, token: string): void {
  setCookie(event, SESSION_COOKIE_NAME, token, {
    ...getSessionCookieOptions(),
    maxAge: 60 * 60 * 24 * 7
  })
}

export function clearAuthSessionCookie(event: H3Event): void {
  deleteCookie(event, SESSION_COOKIE_NAME, getSessionCookieOptions())
}

export function extractTokenFromEvent(event: H3Event): string | null {
  const authHeader = getHeader(event, 'authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim()
    if (token) return token
  }
  const cookieToken = getCookie(event, SESSION_COOKIE_NAME)
  return cookieToken || null
}

export async function getOptionalAuthUser(event: H3Event) {
  const token = extractTokenFromEvent(event)
  if (!token) return null
  const decoded = verifySessionToken(token)
  if (!decoded) return null
  const connected = await ensureDbConnection()
  if (!connected) return null
  const user = await UserModel.findById(decoded.id)
  return user || null
}

export async function requireAuthUser(event: H3Event) {
  const token = extractTokenFromEvent(event)
  if (!token) {
    throw createError({ statusCode: 401, message: 'Autenticación requerida.' })
  }
  const decoded = verifySessionToken(token)
  if (!decoded) {
    throw createError({ statusCode: 401, message: 'Sesión inválida o expirada.' })
  }
  const connected = await ensureDbConnection()
  if (!connected) {
    throw createError({
      statusCode: 503,
      message: 'Base de datos MongoDB no disponible. Revisa MONGODB_URI.'
    })
  }
  const user = await UserModel.findById(decoded.id)
  if (!user) {
    throw createError({ statusCode: 401, message: 'Cuenta no encontrada.' })
  }
  return user
}
