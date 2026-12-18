import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import {
  buildGoogleUsernameBase,
  hashPassword,
  hashRecoveryToken,
  sanitizeUserProfile,
  signSessionToken,
  validateLoginInput,
  validateRegistrationInput,
  verifyPassword,
  verifySessionToken
} from '../server/utils/auth.ts'
import { validateGoogleTokenPayload, verifyGoogleIdToken } from '../server/utils/googleAuth.ts'
import { UserModel } from '../server/utils/models.ts'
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

  // sanitizeUserProfile jamás expone password, googleId ni resetTokenHash
  const safe = sanitizeUserProfile({
    _id: '507f1f77bcf86cd799439011',
    username: 'Hermione_99',
    email: 'hermione@hogwarts.edu',
    password: hashed,
    googleId: '109876543210987654321',
    authProvider: 'both',
    resetTokenHash: 'secret_hash',
    xp: 250,
    elo: 1320
  }) as unknown as Record<string, unknown>
  assert.equal('password' in safe, false)
  assert.equal('googleId' in safe, false)
  assert.equal('resetTokenHash' in safe, false)
  assert.equal(safe.username, 'Hermione_99')
  assert.equal(safe.authProvider, 'both')
})

test('Google Auth: validación estricta de claims (aud, iss, exp, email_verified) y esquema UserModel', async () => {
  const clientId = '1234567890-abcdef.apps.googleusercontent.com'
  const nowMs = 1_800_000_000_000
  const validExp = Math.floor(nowMs / 1000) + 3600

  const valid = validateGoogleTokenPayload(
    {
      aud: clientId,
      iss: 'https://accounts.google.com',
      exp: validExp,
      email_verified: true,
      sub: 'google-sub-12345',
      email: 'Harry.Potter@Hogwarts.EDU',
      name: 'Harry Potter',
      given_name: 'Harry',
      picture: 'https://lh3.googleusercontent.com/a/avatar'
    },
    clientId,
    nowMs
  )
  assert.equal(valid.ok, true)
  if (valid.ok) {
    assert.equal(valid.profile.email, 'harry.potter@hogwarts.edu')
    assert.equal(valid.profile.googleId, 'google-sub-12345')
    assert.equal(valid.profile.emailVerified, true)
    assert.equal(valid.profile.picture, 'https://lh3.googleusercontent.com/a/avatar')
  }

  // Emisor accounts.google.com también válido y sanitización de picture no-https
  const altIssuer = validateGoogleTokenPayload(
    {
      aud: clientId,
      iss: 'accounts.google.com',
      exp: validExp,
      email_verified: true,
      sub: 'google-sub-999',
      email: 'ron@hogwarts.edu',
      picture: 'javascript:alert(1)'
    },
    clientId,
    nowMs
  )
  assert.equal(altIssuer.ok, true)
  if (altIssuer.ok) {
    assert.equal(altIssuer.profile.picture, null)
  }

  // Rechazar aud distinto
  const badAud = validateGoogleTokenPayload(
    {
      aud: 'otro-client-id.apps.googleusercontent.com',
      iss: 'https://accounts.google.com',
      exp: validExp,
      email_verified: true,
      sub: 'sub-1',
      email: 'harry@hogwarts.edu'
    },
    clientId,
    nowMs
  )
  assert.equal(badAud.ok, false)

  // Rechazar iss inválido
  const badIss = validateGoogleTokenPayload(
    {
      aud: clientId,
      iss: 'https://attacker.example.com',
      exp: validExp,
      email_verified: true,
      sub: 'sub-1',
      email: 'harry@hogwarts.edu'
    },
    clientId,
    nowMs
  )
  assert.equal(badIss.ok, false)

  // Rechazar token expirado
  const expired = validateGoogleTokenPayload(
    {
      aud: clientId,
      iss: 'https://accounts.google.com',
      exp: Math.floor(nowMs / 1000) - 10,
      email_verified: true,
      sub: 'sub-1',
      email: 'harry@hogwarts.edu'
    },
    clientId,
    nowMs
  )
  assert.equal(expired.ok, false)

  // Rechazar email_verified !== true (false o string 'true')
  const unverified = validateGoogleTokenPayload(
    {
      aud: clientId,
      iss: 'https://accounts.google.com',
      exp: validExp,
      email_verified: false,
      sub: 'sub-1',
      email: 'harry@hogwarts.edu'
    },
    clientId,
    nowMs
  )
  assert.equal(unverified.ok, false)
  if (!unverified.ok) assert.equal(unverified.code, 'unverified_email')

  const stringVerified = validateGoogleTokenPayload(
    {
      aud: clientId,
      iss: 'https://accounts.google.com',
      exp: validExp,
      email_verified: 'true',
      sub: 'sub-1',
      email: 'harry@hogwarts.edu'
    },
    clientId,
    nowMs
  )
  assert.equal(stringVerified.ok, false)

  // Generación segura de nombre de usuario para cuentas de Google
  assert.equal(buildGoogleUsernameBase('Hermione Granger!', 'h@hogwarts.edu'), 'Hermione_Granger')
  assert.equal(buildGoogleUsernameBase('!!', 'albus.dumbledore@hogwarts.edu'), 'albusdumbledore')
  assert.equal(buildGoogleUsernameBase('', 'a@b.co'), 'Mago')

  // Esquema Mongoose: soporta cuenta local con password y cuenta Google sin password
  const localWithoutPass = new UserModel({
    username: 'LocalMago',
    email: 'local@hogwarts.edu',
    authProvider: 'local'
  })
  await assert.rejects(() => localWithoutPass.validate(), /password/)

  const localWithPass = new UserModel({
    username: 'LocalMago',
    email: 'local@hogwarts.edu',
    password: '$2a$12$hashedpasswordplaceholdervalue012345678901234567890',
    authProvider: 'local'
  })
  await assert.doesNotReject(() => localWithPass.validate())

  const googleUser = new UserModel({
    username: 'GoogleMago',
    email: 'google@hogwarts.edu',
    googleId: 'google-sub-12345',
    authProvider: 'google',
    emailVerified: true
  })
  await assert.doesNotReject(() => googleUser.validate())
})

test('Google Auth criptográfico: verificación real RS256 contra clave pública JWK', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
  const { privateKey: wrongPrivateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
  const clientId = '9876543210-chess3d.apps.googleusercontent.com'
  const kid = 'google-test-kid-1'
  const nowMs = Date.now()

  const validToken = jwt.sign(
    {
      sub: 'google-uid-42',
      email: 'Luna.Lovegood@Hogwarts.EDU',
      email_verified: true,
      name: 'Luna Lovegood',
      given_name: 'Luna',
      picture: 'https://lh3.googleusercontent.com/luna'
    },
    privateKey,
    {
      algorithm: 'RS256',
      keyid: kid,
      audience: clientId,
      issuer: 'https://accounts.google.com',
      expiresIn: '1h'
    }
  )

  const okRes = await verifyGoogleIdToken(validToken, clientId, {
    getPublicKey: async k => (k === kid ? publicKey : null),
    nowMs
  })
  assert.equal(okRes.ok, true)
  if (okRes.ok) {
    assert.equal(okRes.profile.googleId, 'google-uid-42')
    assert.equal(okRes.profile.email, 'luna.lovegood@hogwarts.edu')
    assert.equal(okRes.profile.emailVerified, true)
  }

  // Firma con clave privada incorrecta -> rechazado
  const forgedToken = jwt.sign(
    {
      sub: 'google-uid-42',
      email: 'luna@hogwarts.edu',
      email_verified: true
    },
    wrongPrivateKey,
    {
      algorithm: 'RS256',
      keyid: kid,
      audience: clientId,
      issuer: 'https://accounts.google.com',
      expiresIn: '1h'
    }
  )
  const forgedRes = await verifyGoogleIdToken(forgedToken, clientId, {
    getPublicKey: async k => (k === kid ? publicKey : null),
    nowMs
  })
  assert.equal(forgedRes.ok, false)

  // Intento de confusión de algoritmo HS256 -> rechazado antes de verificar firma
  const hs256Token = jwt.sign(
    {
      sub: 'google-uid-42',
      email: 'luna@hogwarts.edu',
      email_verified: true,
      aud: clientId,
      iss: 'https://accounts.google.com'
    },
    'secreto_falso',
    { algorithm: 'HS256', keyid: kid, expiresIn: '1h' }
  )
  const hsRes = await verifyGoogleIdToken(hs256Token, clientId, {
    getPublicKey: async () => publicKey,
    nowMs
  })
  assert.equal(hsRes.ok, false)

  // Token firmado correctamente pero con email_verified: false -> rechazado (unverified_email)
  const unverifiedToken = jwt.sign(
    {
      sub: 'google-uid-99',
      email: 'unverified@hogwarts.edu',
      email_verified: false
    },
    privateKey,
    {
      algorithm: 'RS256',
      keyid: kid,
      audience: clientId,
      issuer: 'https://accounts.google.com',
      expiresIn: '1h'
    }
  )
  const unverifiedRes = await verifyGoogleIdToken(unverifiedToken, clientId, {
    getPublicKey: async k => (k === kid ? publicKey : null),
    nowMs
  })
  assert.equal(unverifiedRes.ok, false)
  if (!unverifiedRes.ok) {
    assert.equal(unverifiedRes.code, 'unverified_email')
  }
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
