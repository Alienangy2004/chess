// server/utils/db.ts
// Conexión segura y reutilizable a MongoDB con Mongoose.

import mongoose from 'mongoose'

let connectPromise: Promise<typeof mongoose> | null = null

export async function ensureDbConnection(explicitUri?: string): Promise<boolean> {
  const uri = explicitUri || process.env.MONGODB_URI
  if (!uri) return false

  if (mongoose.connection.readyState === 1) {
    return true
  }

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 4500,
        maxPoolSize: 10
      })
      .catch(err => {
        connectPromise = null
        throw err
      })
  }

  try {
    await connectPromise
    return mongoose.connection.readyState === 1
  } catch {
    return false
  }
}
