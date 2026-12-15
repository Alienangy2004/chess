import test from 'node:test'
import assert from 'node:assert/strict'
import {
  hashPassword,
  hashRecoveryToken,
  sanitizeUserProfile,
  signSessionToken,
  validateLoginInput,
  validateRegistrationInput,
  verifyPassword,
  verifySessionToken
} from '../server/utils/auth.ts'
import { checkRateLimit, clearRateLimits } from '../server/utils/rateLimit.ts'
import { AuthenticationManager } from '../app/core/AuthenticationManager.ts'
import { StatisticsManager } from '../app/core/StatisticsManager.ts'
import { SettingsManager } from '../app/core/SettingsManager.ts'
import { ErrorManager } from '../app/core/ErrorManager.ts'
import { AudioManager } from '../app/core/AudioManager.ts'
import { AIManager } from '../app/core/AIManager.ts'
import { MultiplayerManager } from '../app/core/MultiplayerManager.ts'
import { GameManager } from '../app/core/GameManager.ts'

test('Auth seguridad: validación estricta, bloqueo NoSQL injection, bcrypt y JWT', async () => {
  process.env.JWT_SECRET = 'test_secret_super_seguro_de_al_menos_32_caracteres'

  // Bloquear NoSQL injection ({ $ne: null })
  const injLogin = validateLoginInput({ email: { $ne: null }, password: { $gt: '' } })
  assert.equal(injLogin.ok, false)

  const weakReg = validateRegistrationInput({
    username: 'ok_user',
    email: 'mago@hogwarts.edu',
    password: '123'
  })
  assert.equal(weakReg.ok, false)

  const goodReg = validateRegistrationInput({
    username: 'Hermione_99',
    email: 'Hermione@Hogwarts.EDU',
    password: 'ExpectoPatronum2026'
  })
  assert.equal(goodReg.ok, true)
  assert.equal(goodReg.data?.email, 'hermione@hogwarts.edu')

  // Hash bcrypt real y verificación
  const hashed = await hashPassword('ExpectoPatronum2026')
  assert.notEqual(hashed, 'ExpectoPatronum2026')
  assert.equal(await verifyPassword('ExpectoPatronum2026', hashed), true)
  assert.equal(await verifyPassword('Incorrecta123', hashed), false)

  // JWT firma + verificación + hash de token de recuperación
  const jwtToken = signSessionToken({ id: '507f1f77bcf86cd799439011', username: 'Hermione_99' })
  const decoded = verifySessionToken(jwtToken)
  assert.deepEqual(decoded, { id: '507f1f77bcf86cd799439011', username: 'Hermione_99' })
  assert.equal(verifySessionToken('token.invalido.aqui'), null)
  assert.equal(hashRecoveryToken('abc').length, 64)

  // sanitizeUserProfile jamás expone password ni resetTokenHash
  const safe = sanitizeUserProfile({
    _id: '507f1f77bcf86cd799439011',
    username: 'Hermione_99',
    email: 'hermione@hogwarts.edu',
    password: hashed,
    resetTokenHash: 'secret_hash',
    xp: 250,
    elo: 1320
  }) as unknown as Record<string, unknown>
  assert.equal('password' in safe, false)
  assert.equal('resetTokenHash' in safe, false)
  assert.equal(safe.username, 'Hermione_99')
})

test('Rate limiter bloquea abuso tras superar umbral y se restablece al limpiar', () => {
  clearRateLimits()
  for (let i = 0; i < 3; i++) {
    assert.equal(checkRateLimit('login:127.0.0.1', 3, 60_000).allowed, true)
  }
  const blocked = checkRateLimit('login:127.0.0.1', 3, 60_000)
  assert.equal(blocked.allowed, false)
  assert.ok(blocked.retryAfterSeconds >= 1)
  clearRateLimits()
})

test('StatisticsManager y GameManager: estadísticas reales, logros, desbloqueos y flujo completo', async () => {
  const auth = new AuthenticationManager()
  const stats = new StatisticsManager(auth)
  const settings = new SettingsManager()
  const errors = new ErrorManager()
  const audio = new AudioManager(settings)
  const ai = new AIManager()
  const mp = new MultiplayerManager('http://127.0.0.1:3001')

  const gm = new GameManager({ ai, audio, auth, stats, settings, errors, multiplayer: mp })
  gm.startNewMatch({ mode: 'local', timeControlSeconds: 300, guestName: 'Harry' })

  // Jugar Mate del Loco localmente -> debe finalizar partida, guardar estadísticas reales y calcular win/loss
  assert.equal(gm.attemptMove('f2', 'f3'), 'moved')
  assert.equal(gm.attemptMove('e7', 'e5'), 'moved')
  assert.equal(gm.attemptMove('g2', 'g4'), 'moved')
  assert.equal(gm.attemptMove('d8', 'h4'), 'moved')

  const snap = gm.getSnapshot()
  assert.equal(snap.status.isCheckmate, true)
  assert.equal(snap.status.winner, 'b')

  // Registrar una victoria por jaque mate contra Stockfish Experto y verificar desbloqueos reales
  const rec = await stats.recordCompletedGame({
    jugadorBlanco: 'Harry',
    jugadorNegro: 'Stockfish',
    winner: 'w',
    endReason: 'checkmate',
    mode: 'bot',
    aiProfile: 'experto',
    playerColor: 'w',
    timeControlLabel: '10+0',
    durationSeconds: 180,
    sanMoves: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'],
    pgn: '',
    fenFinal: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4',
    hadCastle: true,
    hadPromotion: true
  })

  assert.ok(rec.eloDelta > 0)
  assert.ok(rec.xpGained > 100)
  assert.ok(rec.newlyUnlocked.includes('first_victory'))
  assert.ok(rec.newlyUnlocked.includes('checkmate_artist'))
  assert.ok(rec.newlyUnlocked.includes('castle_guardian'))
  assert.ok(rec.newlyUnlocked.includes('pawn_ascension'))
  assert.ok(rec.newlyUnlocked.includes('beat_expert_ai'))

  const computed = stats.getSnapshot()
  assert.ok(computed.totalGames >= 1)
  assert.ok(computed.unlockedScenarios.includes('forbidden_forest'))
  assert.ok(computed.unlockedScenarios.includes('wizard_chess_hall'))
  assert.ok(computed.unlockedSkins.includes('hologram_arcane'))

  gm.dispose()
  audio.dispose()
  ai.dispose()
})
