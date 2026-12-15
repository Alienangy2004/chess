// server/api/auth/logout.post.ts
// POST /api/auth/logout — Cierra sesión limpiando la cookie HttpOnly.

import { clearAuthSessionCookie } from '../../utils/session.ts'

export default defineEventHandler(event => {
  clearAuthSessionCookie(event)
  return { status: 'success', message: 'Sesión cerrada correctamente.' }
})
