// server/utils/googleAuth.ts
// Verificación criptográfica estricta (RS256 + JWKS oficial de Google) de ID tokens de Google Identity Services.
// Utiliza únicamente node:crypto y jsonwebtoken (sin dependencias externas adicionales).

import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { isValidEmail, normalizeEmail } from './auth.ts'

export const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
export const ALLOWED_GOOGLE_ISSUERS = new Set([
  'https://accounts.google.com',
  'accounts.google.com'
])

export interface GoogleIdentityProfile {
  googleId: string
  email: string
  emailVerified: true
  name?: string
  givenName?: string
  picture: string | null
}

export type GooglePayloadValidationResult =
  | { ok: true; profile: GoogleIdentityProfile }
  | {
      ok: false
      code: 'invalid_token' | 'unverified_email' | 'config_error'
      message: string
    }

interface GoogleJwk {
  kty?: string
  kid?: string
  alg?: string
  use?: string
  n?: string
  e?: string
}

interface GoogleJwksCache {
  keys: Map<string, crypto.KeyObject>
  fetchedAt: number
  expiresAt: number
}

let jwksCache: GoogleJwksCache | null = null
let jwksFetchInFlight: Promise<Map<string, crypto.KeyObject>> | null = null

function parseCacheMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600
  const match = /max-age=(\d+)/i.exec(cacheControl)
  if (!match) return 3600
  const parsed = Number(match[1])
  if (!Number.isFinite(parsed) || parsed <= 0) return 3600
  return Math.max(60, Math.min(86400, parsed))
}

function buildKeyMapFromJwks(rawKeys: unknown): Map<string, crypto.KeyObject> {
  const keyMap = new Map<string, crypto.KeyObject>()
  if (!Array.isArray(rawKeys)) return keyMap

  for (const item of rawKeys) {
    if (!item || typeof item !== 'object') continue
    const jwk = item as GoogleJwk
    if (jwk.kty !== 'RSA' || !jwk.kid || !jwk.n || !jwk.e) continue
    if (jwk.use && jwk.use !== 'sig') continue
    if (jwk.alg && jwk.alg !== 'RS256') continue

    try {
      const publicKey = crypto.createPublicKey({
        key: {
          kty: 'RSA',
          n: jwk.n,
          e: jwk.e
        },
        format: 'jwk'
      })
      keyMap.set(jwk.kid, publicKey)
    } catch {
      // Omitir claves malformadas
    }
  }

  return keyMap
}

async function fetchGooglePublicKeys(forceRefresh = false): Promise<Map<string, crypto.KeyObject>> {
  const now = Date.now()
  if (!forceRefresh && jwksCache && now < jwksCache.expiresAt && jwksCache.keys.size > 0) {
    return jwksCache.keys
  }

  if (jwksFetchInFlight) {
    return jwksFetchInFlight
  }

  jwksFetchInFlight = (async () => {
    const res = await fetch(GOOGLE_JWKS_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    })

    if (!res.ok) {
      throw new Error(`No se pudieron obtener las claves JWKS de Google (HTTP ${res.status}).`)
    }

    const data = (await res.json()) as { keys?: unknown }
    const keys = buildKeyMapFromJwks(data?.keys)
    if (keys.size === 0) {
      throw new Error('Respuesta JWKS de Google sin claves RSA válidas.')
    }

    const maxAgeSec = parseCacheMaxAgeSeconds(res.headers.get('cache-control'))
    const fetchedAt = Date.now()
    jwksCache = {
      keys,
      fetchedAt,
      expiresAt: fetchedAt + maxAgeSec * 1000
    }
    return keys
  })().finally(() => {
    jwksFetchInFlight = null
  })

  return jwksFetchInFlight
}

function decodeJwtHeader(token: string): { alg?: string; kid?: string } | null {
  try {
    const [headerSegment] = token.split('.')
    if (!headerSegment) return null
    const decoded = JSON.parse(Buffer.from(headerSegment, 'base64url').toString('utf8'))
    if (!decoded || typeof decoded !== 'object') return null
    return {
      alg: typeof decoded.alg === 'string' ? decoded.alg : undefined,
      kid: typeof decoded.kid === 'string' ? decoded.kid : undefined
    }
  } catch {
    return null
  }
}

export function validateGoogleTokenPayload(
  payload: unknown,
  expectedClientId: string,
  nowMs = Date.now()
): GooglePayloadValidationResult {
  const clientId = expectedClientId.trim()
  if (!clientId) {
    return {
      ok: false,
      code: 'config_error',
      message: 'Google Client ID no configurado en el servidor.'
    }
  }

  if (!payload || typeof payload !== 'object') {
    return { ok: false, code: 'invalid_token', message: 'Token de Google inválido.' }
  }

  const claims = payload as Record<string, unknown>

  // 1. Validar audiencia exacta (aud)
  if (typeof claims.aud !== 'string' || claims.aud !== clientId) {
    return { ok: false, code: 'invalid_token', message: 'Audiencia del token de Google inválida.' }
  }

  // 2. Validar emisor oficial de Google (iss)
  if (typeof claims.iss !== 'string' || !ALLOWED_GOOGLE_ISSUERS.has(claims.iss)) {
    return { ok: false, code: 'invalid_token', message: 'Emisor del token de Google inválido.' }
  }

  // 3. Validar expiración estricta (exp)
  if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp) || claims.exp * 1000 <= nowMs) {
    return { ok: false, code: 'invalid_token', message: 'El token de Google ha expirado.' }
  }

  // 4. Validar que el correo esté verificado por Google (email_verified === true)
  if (claims.email_verified !== true) {
    return {
      ok: false,
      code: 'unverified_email',
      message: 'Tu cuenta de Google debe tener el correo electrónico verificado.'
    }
  }

  // 5. Validar identificador único (sub) y correo electrónico válido
  const sub = typeof claims.sub === 'string' ? claims.sub.trim() : ''
  const rawEmail = typeof claims.email === 'string' ? claims.email : ''
  if (!sub || !isValidEmail(rawEmail)) {
    return {
      ok: false,
      code: 'invalid_token',
      message: 'El token de Google no contiene una identidad válida.'
    }
  }

  const picture =
    typeof claims.picture === 'string' && /^https:\/\//i.test(claims.picture.trim())
      ? claims.picture.trim().slice(0, 500)
      : null

  return {
    ok: true,
    profile: {
      googleId: sub,
      email: normalizeEmail(rawEmail),
      emailVerified: true,
      name: typeof claims.name === 'string' ? claims.name.trim().slice(0, 80) : undefined,
      givenName:
        typeof claims.given_name === 'string' ? claims.given_name.trim().slice(0, 60) : undefined,
      picture
    }
  }
}

export interface VerifyGoogleTokenOptions {
  getPublicKey?: (kid: string) => Promise<crypto.KeyObject | null>
  nowMs?: number
}

async function resolveGooglePublicKey(kid: string): Promise<crypto.KeyObject | null> {
  const keys = await fetchGooglePublicKeys(false)
  const cachedKey = keys.get(kid)
  if (cachedKey) return cachedKey

  // Si Google rotó las claves recientemente, refrescar JWKS una vez (evitando tormentas de red)
  const canRefresh = !jwksCache || Date.now() - jwksCache.fetchedAt > 5_000
  if (!canRefresh) return null

  const refreshedKeys = await fetchGooglePublicKeys(true)
  return refreshedKeys.get(kid) ?? null
}

export async function verifyGoogleIdToken(
  idToken: string,
  expectedClientId: string,
  options?: VerifyGoogleTokenOptions
): Promise<GooglePayloadValidationResult> {
  const clientId = expectedClientId.trim()
  if (!clientId) {
    return {
      ok: false,
      code: 'config_error',
      message: 'Google Client ID no configurado en el servidor.'
    }
  }

  const token = idToken.trim()
  if (!token || token.length > 4096 || token.split('.').length !== 3) {
    return { ok: false, code: 'invalid_token', message: 'Formato de token de Google inválido.' }
  }

  const header = decodeJwtHeader(token)
  if (!header || header.alg !== 'RS256' || !header.kid) {
    return { ok: false, code: 'invalid_token', message: 'Encabezado de token de Google inválido.' }
  }

  try {
    const publicKey = options?.getPublicKey
      ? await options.getPublicKey(header.kid)
      : await resolveGooglePublicKey(header.kid)

    if (!publicKey) {
      return {
        ok: false,
        code: 'invalid_token',
        message: 'No se encontró la clave pública de Google para verificar el token.'
      }
    }

    const decoded = jwt.verify(token, publicKey, {
      algorithms: ['RS256'],
      audience: clientId,
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      ...(options?.nowMs !== undefined ? { clockTimestamp: Math.floor(options.nowMs / 1000) } : {})
    })

    return validateGoogleTokenPayload(decoded, clientId, options?.nowMs ?? Date.now())
  } catch (err) {
    console.error(
      '[auth/google] Error verificando ID token:',
      err instanceof Error ? err.message : 'Error desconocido'
    )
    return {
      ok: false,
      code: 'invalid_token',
      message: 'No se pudo verificar el token de Google.'
    }
  }
}
