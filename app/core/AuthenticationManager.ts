// app/core/AuthenticationManager.ts
// Integración real con los endpoints de autenticación (/api/auth/*), sesiones y preferencias.

import type { UserProfile, UserSettings } from '../../shared/chess/types.ts'

const TOKEN_STORAGE_KEY = 'magical_chess_token'

export interface AuthResponse {
  ok: boolean
  message?: string
  usuario?: UserProfile
  smtpConfigured?: boolean
}

type AuthListener = (user: UserProfile | null, token: string | null) => void

export class AuthenticationManager {
  private user: UserProfile | null = null
  private token: string | null = null
  private listeners = new Set<AuthListener>()

  constructor() {
    if (typeof window !== 'undefined' && window.localStorage) {
      this.token = window.localStorage.getItem(TOKEN_STORAGE_KEY)
    }
  }

  public getUser(): UserProfile | null {
    return this.user ? { ...this.user } : null
  }

  public getToken(): string | null {
    return this.token
  }

  public isAuthenticated(): boolean {
    return this.user !== null
  }

  public subscribe(listener: AuthListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit(): void {
    const snap = this.getUser()
    for (const fn of this.listeners) {
      fn(snap, this.token)
    }
  }

  private setSession(user: UserProfile | null, token: string | null): void {
    this.user = user
    this.token = token
    if (typeof window !== 'undefined' && window.localStorage) {
      if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
      else window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
    this.emit()
  }

  public updateCachedProfile(user: UserProfile): void {
    this.user = user
    this.emit()
  }

  public getAuthHeaders(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {}
  }

  public async restoreSession(): Promise<UserProfile | null> {
    if (typeof fetch === 'undefined') return null
    try {
      const res = await fetch('/api/auth/user', {
        headers: this.getAuthHeaders(),
        credentials: 'include'
      })
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          this.setSession(null, null)
        }
        return null
      }
      const data = await res.json()
      if (data?.status === 'success' && data.usuario) {
        this.user = data.usuario as UserProfile
        this.emit()
        return this.getUser()
      }
      return null
    } catch {
      return null
    }
  }

  public async register(username: string, email: string, password: string): Promise<AuthResponse> {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, email, password })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.status !== 'success') {
        return {
          ok: false,
          message: data.message || data.statusMessage || 'No se pudo completar el registro.'
        }
      }
      this.setSession(data.usuario, data.token || null)
      return { ok: true, usuario: data.usuario, message: data.message }
    } catch {
      return { ok: false, message: 'Error de red al conectar con el servidor de registro.' }
    }
  }

  public async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.status !== 'success') {
        return {
          ok: false,
          message: data.message || data.statusMessage || 'Correo o contraseña incorrectos.'
        }
      }
      this.setSession(data.usuario, data.token || null)
      return { ok: true, usuario: data.usuario }
    } catch {
      return { ok: false, message: 'Error de red al iniciar sesión.' }
    }
  }

  public async loginWithGoogle(credential: string): Promise<AuthResponse> {
    if (typeof credential !== 'string' || credential.trim().length === 0) {
      return { ok: false, message: 'No se recibió una credencial válida de Google.' }
    }
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ credential })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.status !== 'success') {
        return {
          ok: false,
          message: data.message || data.statusMessage || 'No se pudo iniciar sesión con Google.'
        }
      }
      this.setSession(data.usuario, data.token || null)
      return { ok: true, usuario: data.usuario, message: data.message }
    } catch {
      return { ok: false, message: 'Error de red al iniciar sesión con Google.' }
    }
  }

  public async logout(): Promise<void> {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      })
    } catch {
      // Limpiar sesión local igualmente
    }
    try {
      const gsi = (window as unknown as {
        google?: { accounts?: { id?: { disableAutoSelect?: () => void } } }
      })?.google?.accounts?.id
      gsi?.disableAutoSelect?.()
    } catch {
      // Ignorar si Google Identity Services no está cargado
    }
    this.setSession(null, null)
  }

  public async requestPasswordRecovery(email: string): Promise<AuthResponse> {
    try {
      const res = await fetch('/api/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        return { ok: false, message: data.message || data.statusMessage || 'Error solicitando recuperación.' }
      }
      return {
        ok: data.status === 'success',
        smtpConfigured: data.smtpConfigured,
        message: data.message
      }
    } catch {
      return { ok: false, message: 'No se pudo conectar con el servicio de recuperación.' }
    }
  }

  public async savePreferences(preferencias: Partial<UserSettings>): Promise<boolean> {
    if (!this.isAuthenticated()) return false
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders()
        },
        credentials: 'include',
        body: JSON.stringify({ preferencias })
      })
      if (!res.ok) return false
      const data = await res.json()
      if (data?.usuario) {
        this.updateCachedProfile(data.usuario)
      }
      return true
    } catch {
      return false
    }
  }
}
