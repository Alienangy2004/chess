// server/utils/auth.ts
// Validación estricta de credenciales, hashing bcrypt, firma JWT y saneamiento de perfiles.

import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {
  calculateLevelFromXp,
  DEFAULT_UNLOCKED_SCENARIOS,
  DEFAULT_UNLOCKED_SKINS
} from '../../shared/chess/elo'
import type { PieceSkinId, ScenarioId, UserProfile } from '../../shared/chess/types'

export const SESSION_COOKIE_NAME = 'hp_chess_session'
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const USERNAME_REGEX = /^[a-zA-Z0-9_áéíóúÁÉÍÓÚñÑ-]{3,24}$/

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email)
  return normalized.length <= 120 && EMAIL_REGEX.test(normalized)
}

export function isValidUsername(username: string): boolean {
  return USERNAME_REGEX.test(username.trim())
}

function sanitizeUsernameCandidate(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_áéíóúÁÉÍÓÚñÑ-]/g, '')
    .replace(/_+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '')
    .slice(0, 19)
}

export function buildGoogleUsernameBase(name?: string, email?: string): string {
  const candidates = [
    typeof name === 'string' ? name : '',
    typeof email === 'string' ? email.split('@')[0] || '' : ''
  ]

  for (const raw of candidates) {
    const cleaned = sanitizeUsernameCandidate(raw)
    if (cleaned.length >= 3 && USERNAME_REGEX.test(cleaned)) {
      return cleaned
    }
  }

  return 'Mago'
}

export function getJwtSecret(explicitSecret?: string): string {
  const secret = (explicitSecret ?? process.env.JWT_SECRET ?? '').trim()
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET no está configurado de forma segura en el servidor.')
  }
  return secret
}

export function validateRegistrationInput(body: unknown): {
  ok: boolean
  error?: string
  data?: { username: string; email: string; password: string }
} {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Solicitud inválida.' }
  }
  const raw = body as Record<string, unknown>
  if (
    typeof raw.username !== 'string' ||
    typeof raw.email !== 'string' ||
    typeof raw.password !== 'string'
  ) {
    return { ok: false, error: 'Todos los campos deben ser cadenas de texto válidas.' }
  }

  const username = raw.username.trim()
  const email = raw.email.trim().toLowerCase()
  const password = raw.password

  if (!USERNAME_REGEX.test(username)) {
    return {
      ok: false,
      error: 'El nombre de usuario debe tener 3-24 caracteres alfanuméricos, guiones o guion bajo.'
    }
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    return { ok: false, error: 'Correo electrónico inválido.' }
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' }
  }

  return { ok: true, data: { username, email, password } }
}

export function validateLoginInput(body: unknown): {
  ok: boolean
  error?: string
  data?: { email: string; password: string }
} {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Solicitud inválida.' }
  }
  const raw = body as Record<string, unknown>
  // Prevención estricta contra inyección NoSQL ($ne, $gt, objetos en email/password)
  if (typeof raw.email !== 'string' || typeof raw.password !== 'string') {
    return { ok: false, error: 'Credenciales inválidas.' }
  }

  const email = raw.email.trim().toLowerCase()
  const password = raw.password
  if (!EMAIL_REGEX.test(email) || password.length === 0 || password.length > 128) {
    return { ok: false, error: 'Credenciales inválidas.' }
  }

  return { ok: true, data: { email, password } }
}

export async function hashPassword(plain: string): Promise<string> {
  const salt = await bcrypt.genSalt(12)
  return bcrypt.hash(plain, salt)
}

export async function verifyPassword(plain: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(plain, hashed)
}

export function signSessionToken(payload: { id: string; username: string }): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' })
}

export function verifySessionToken(token: string): { id: string; username: string } | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as { id?: string; username?: string }
    if (!decoded?.id || !decoded?.username) return null
    return { id: String(decoded.id), username: String(decoded.username) }
  } catch {
    return null
  }
}

export function hashRecoveryToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

export function sanitizeUserProfile(doc: any): UserProfile {
  const xp = Number(doc.xp) || 0
  const levelInfo = calculateLevelFromXp(xp)
  const logros = Array.isArray(doc.logros)
    ? doc.logros.map((l: any) => ({
        id: String(l.id),
        unlockedAt: l.unlockedAt ? new Date(l.unlockedAt).toISOString() : new Date().toISOString()
      }))
    : []

  return {
    id: String(doc._id),
    username: String(doc.username),
    email: typeof doc.email === 'string' ? doc.email : undefined,
    authProvider:
      doc.authProvider === 'google' || doc.authProvider === 'both' ? doc.authProvider : 'local',
    avatarUrl: typeof doc.avatarUrl === 'string' ? doc.avatarUrl : null,
    elo: Number(doc.elo) || 1200,
    xp,
    nivel: levelInfo.nivel,
    rango: levelInfo.rango,
    victorias: Number(doc.victorias) || 0,
    derrotas: Number(doc.derrotas) || 0,
    empates: Number(doc.empates) || 0,
    rachaActual: Number(doc.rachaActual) || 0,
    mejorRacha: Number(doc.mejorRacha) || 0,
    puzzlesResueltos: Number(doc.puzzlesResueltos) || 0,
    logros,
    escenariosDesbloqueados:
      Array.isArray(doc.escenariosDesbloqueados) && doc.escenariosDesbloqueados.length > 0
        ? (doc.escenariosDesbloqueados as ScenarioId[])
        : [...DEFAULT_UNLOCKED_SCENARIOS],
    skinsDesbloqueados:
      Array.isArray(doc.skinsDesbloqueados) && doc.skinsDesbloqueados.length > 0
        ? (doc.skinsDesbloqueados as PieceSkinId[])
        : [...DEFAULT_UNLOCKED_SKINS],
    preferencias: doc.preferencias && typeof doc.preferencias === 'object' ? doc.preferencias : {}
  }
}