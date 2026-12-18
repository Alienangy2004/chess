// server/utils/models.ts
// Modelos estrictos de Mongoose para usuarios, partidas, intentos de puzzles y logros.

import mongoose from 'mongoose'
import { DEFAULT_UNLOCKED_SCENARIOS, DEFAULT_UNLOCKED_SKINS } from '../../shared/chess/elo.ts'

const UnlockedAchievementSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    unlockedAt: { type: Date, default: Date.now }
  },
  { _id: false }
)

const DailyProgressSchema = new mongoose.Schema(
  {
    dateKey: { type: String, default: '' },
    count: { type: Number, default: 0 },
    completed: { type: Boolean, default: false }
  },
  { _id: false }
)

const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 28
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120
    },
    password: {
      type: String,
      required(this: { isNew?: boolean; googleId?: string; authProvider?: string }) {
        return Boolean(
          this.isNew && !this.googleId && (!this.authProvider || this.authProvider === 'local')
        )
      },
      default: undefined,
      select: false
    },
    googleId: {
      type: String,
      trim: true,
      default: undefined
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local'
    },
    emailVerified: {
      type: Boolean,
      default: false
    },
    avatarUrl: {
      type: String,
      default: null,
      maxlength: 500
    },
    elo: { type: Number, default: 1200 },
    xp: { type: Number, default: 0 },
    nivel: { type: Number, default: 1 },
    victorias: { type: Number, default: 0 },
    derrotas: { type: Number, default: 0 },
    empates: { type: Number, default: 0 },
    rachaActual: { type: Number, default: 0 },
    mejorRacha: { type: Number, default: 0 },
    puzzlesResueltos: { type: Number, default: 0 },
    puzzlesCompletadosIds: { type: [String], default: [] },
    logros: { type: [UnlockedAchievementSchema], default: [] },
    escenariosDesbloqueados: {
      type: [String],
      default: () => [...DEFAULT_UNLOCKED_SCENARIOS]
    },
    skinsDesbloqueados: {
      type: [String],
      default: () => [...DEFAULT_UNLOCKED_SKINS]
    },
    dailyChallengeProgress: {
      type: DailyProgressSchema,
      default: () => ({ dateKey: '', count: 0, completed: false })
    },
    preferencias: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({})
    },
    resetTokenHash: { type: String, default: null, select: false },
    resetTokenExpiresAt: { type: Date, default: null, select: false }
  },
  { collection: 'usuarios', timestamps: true, strict: true }
)

UserSchema.index(
  { googleId: 1 },
  {
    unique: true,
    partialFilterExpression: { googleId: { $type: 'string' } }
  }
)

const MoveEntrySchema = new mongoose.Schema(
  {
    san: String,
    uci: String,
    from: String,
    to: String,
    color: String,
    piece: String,
    captured: String,
    promotion: String
  },
  { _id: false }
)

const GameSchema = new mongoose.Schema(
  {
    jugadorBlanco: { type: String, required: true, trim: true, maxlength: 40 },
    jugadorNegro: { type: String, required: true, trim: true, maxlength: 40 },
    whiteUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    blackUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resultado: { type: String, enum: ['w', 'b', 'draw'], required: true },
    motivoFin: { type: String, default: null },
    modo: { type: String, enum: ['bot', 'online', 'local', 'puzzle'], default: 'local' },
    aiProfile: { type: String, default: null },
    ritmo: { type: String, default: '10+0' },
    duracionSegundos: { type: Number, default: 0 },
    movimientos: { type: [String], default: [] },
    movimientosDetallados: { type: [MoveEntrySchema], default: [] },
    pgn: { type: String, default: '' },
    fenFinal: { type: String, default: '' },
    eloAfter: { type: Number, default: null },
    eloDelta: { type: Number, default: 0 },
    fecha: { type: Date, default: Date.now }
  },
  { collection: 'partidas', timestamps: true, strict: true }
)

GameSchema.index({ fecha: -1 })
GameSchema.index({ whiteUserId: 1, fecha: -1 })
GameSchema.index({ blackUserId: 1, fecha: -1 })

const PuzzleAttemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    puzzleId: { type: String, required: true },
    solved: { type: Boolean, required: true },
    hintsUsed: { type: Number, default: 0 },
    attempts: { type: Number, default: 1 },
    pointsAwarded: { type: Number, default: 0 }
  },
  { collection: 'puzzle_attempts', timestamps: true, strict: true }
)

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema)
export const GameModel = mongoose.models.Partida || mongoose.model('Partida', GameSchema)
export const PuzzleAttemptModel =
  mongoose.models.PuzzleAttempt || mongoose.model('PuzzleAttempt', PuzzleAttemptSchema)
