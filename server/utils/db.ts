// server/utils/db.ts
// Conexión segura y reutilizable a MongoDB Atlas con Mongoose para entornos serverless (Vercel) y local.

import mongoose from 'mongoose'

let connectPromise: Promise<typeof mongoose> | null = null
let listenersAttached = false

function sanitizeDbError(err: unknown): string {
  const raw =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === 'string'
        ? err
        : 'Error desconocido al conectar con MongoDB'

  return raw
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, 'mongodb://<redacted>')
    .replace(/\/\/[^/\s@]+:[^/\s@]+@/g, '//<redacted>@')
}

function attachConnectionListeners(): void {
  if (listenersAttached) return
  listenersAttached = true

  mongoose.connection.on('disconnected', () => {
    connectPromise = null
  })

  mongoose.connection.on('error', err => {
    connectPromise = null
    console.error('[db] Error en la conexión activa de MongoDB:', sanitizeDbError(err))
  })
}

export async function ensureDbConnection(explicitUri?: string): Promise<boolean> {
  const uri = (explicitUri ?? process.env.MONGODB_URI ?? '').trim()
  if (!uri) return false

  attachConnectionListeners()

  const state = mongoose.connection.readyState
  if (state === 1) {
    return true
  }

  // Si la conexión no está conectada (1) ni conectando (2), limpiar la promesa previa para permitir reconexión.
  if (state !== 2) {
    connectPromise = null
  }

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10
      })
      .catch(err => {
        connectPromise = null
        throw err
      })
  }

  try {
    await connectPromise
    if (mongoose.connection.readyState === 1) {
      return true
    }
    connectPromise = null
    return false
  } catch (err) {
    connectPromise = null
    console.error('[db] No se pudo conectar a MongoDB:', sanitizeDbError(err))
    return false
  }
}
