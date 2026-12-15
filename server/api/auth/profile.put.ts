// server/api/auth/profile.put.ts
// PUT /api/auth/profile — Actualiza preferencias del usuario autenticado.

import { sanitizeUserProfile } from '../../utils/auth.ts'
import { enforceRateLimit, requireAuthUser } from '../../utils/session.ts'

export default defineEventHandler(async event => {
  enforceRateLimit(event, 'auth_profile', 30, 60_000)
  const user = await requireAuthUser(event)
  const body = await readBody(event)

  if (!body || typeof body !== 'object') {
    throw createError({ statusCode: 400, statusMessage: 'Cuerpo de solicitud inválido.' })
  }

  const prefs = (body as Record<string, unknown>).preferencias
  if (prefs && typeof prefs === 'object' && !Array.isArray(prefs)) {
    // Lista blanca de claves de preferencias permitidas
    const allowedKeys = new Set([
      'quality',
      'performanceMode',
      'scenario',
      'weather',
      'timeOfDay',
      'pieceSkin',
      'holographicMode',
      'cameraPreset',
      'animationSpeed',
      'reducedMotion',
      'masterVolume',
      'musicVolume',
      'sfxVolume',
      'voiceEnabled',
      'muted',
      'dominantHand',
      'handSensitivity',
      'handMinConfidence',
      'handHoldFrames',
      'showCoordinates',
      'showMoveHints',
      'autoPromoteQueen'
    ])
    const sanitizedPrefs: Record<string, unknown> = { ...(user.preferencias || {}) }
    for (const [k, v] of Object.entries(prefs as Record<string, unknown>)) {
      if (allowedKeys.has(k)) {
        sanitizedPrefs[k] = v
      }
    }
    user.preferencias = sanitizedPrefs
    user.markModified('preferencias')
  }

  await user.save()
  return {
    status: 'success',
    usuario: sanitizeUserProfile(user)
  }
})
