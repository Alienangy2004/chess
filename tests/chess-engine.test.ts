import test from 'node:test'
import assert from 'node:assert/strict'
import { ChessEngine } from '../shared/chess/ChessEngine.ts'
import { calculateEloDelta, calculateLevelFromXp, getDailyChallenge } from '../shared/chess/elo.ts'

test('ChessEngine: movimientos legales, turnos y rechazo de jugadas ilegales', () => {
  const engine = new ChessEngine()
  assert.equal(engine.getTurn(), 'w')
  assert.equal(engine.validateTurn('w'), true)
  assert.equal(engine.validateTurn('b'), false)

  // Jugada ilegal de negras en turno blanco
  const bad = engine.makeMove({ from: 'e7', to: 'e5' })
  assert.equal(bad.ok, false)

  // Jugada legal de blancas
  const e4 = engine.makeMove({ from: 'e2', to: 'e4' })
  assert.equal(e4.ok, true)
  assert.equal(e4.move?.san, 'e4')
  assert.equal(e4.move?.uci, 'e2e4')
  assert.equal(engine.getTurn(), 'b')
  assert.equal(engine.getSanHistory().join(' '), 'e4')
  assert.equal(engine.getFenHistory().length, 2)
})

test('ChessEngine: jaque y jaque mate (Mate del Loco)', () => {
  const engine = new ChessEngine()
  assert.equal(engine.makeMove({ from: 'f2', to: 'f3' }).ok, true)
  assert.equal(engine.makeMove({ from: 'e7', to: 'e5' }).ok, true)
  assert.equal(engine.makeMove({ from: 'g2', to: 'g4' }).ok, true)
  const mate = engine.makeMove({ from: 'd8', to: 'h4' })
  assert.equal(mate.ok, true)
  assert.equal(mate.move?.isCheck, true)
  assert.equal(mate.move?.isCheckmate, true)

  const status = engine.getStatus()
  assert.equal(status.isGameOver, true)
  assert.equal(status.isCheckmate, true)
  assert.equal(status.winner, 'b')
  assert.equal(status.endReason, 'checkmate')
  assert.equal(status.checkedKingSquare, 'e1')
})

test('ChessEngine: ahogado (Stalemate)', () => {
  const engine = new ChessEngine('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')
  const status = engine.getStatus()
  assert.equal(status.isGameOver, true)
  assert.equal(status.isStalemate, true)
  assert.equal(status.isDraw, true)
  assert.equal(status.winner, 'draw')
  assert.equal(status.endReason, 'stalemate')
})

test('ChessEngine: enroque corto (O-O) y largo (O-O-O)', () => {
  const engine = new ChessEngine('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
  const shortCastle = engine.makeMove({ from: 'e1', to: 'g1' })
  assert.equal(shortCastle.ok, true)
  assert.equal(shortCastle.move?.san, 'O-O')
  assert.equal(shortCastle.move?.isCastleKingside, true)
  assert.equal(engine.getPiece('f1')?.type, 'r')

  const longCastle = engine.makeMove({ from: 'e8', to: 'c8' })
  assert.equal(longCastle.ok, true)
  assert.equal(longCastle.move?.san, 'O-O-O')
  assert.equal(longCastle.move?.isCastleQueenside, true)
  assert.equal(engine.getPiece('d8')?.type, 'r')
})

test('ChessEngine: captura al paso (En Passant)', () => {
  const engine = new ChessEngine()
  engine.makeMove({ from: 'e2', to: 'e4' })
  engine.makeMove({ from: 'a7', to: 'a6' })
  engine.makeMove({ from: 'e4', to: 'e5' })
  engine.makeMove({ from: 'd7', to: 'd5' })

  const ep = engine.makeMove({ from: 'e5', to: 'd6' })
  assert.equal(ep.ok, true)
  assert.equal(ep.move?.isEnPassant, true)
  assert.equal(ep.move?.isCapture, true)
  assert.equal(ep.move?.captured, 'p')
  assert.equal(engine.getPiece('d5'), null)
  assert.equal(engine.getPiece('d6')?.type, 'p')
})

test('ChessEngine: promoción de peón (requiere elección y soporta Q, R, B, N)', () => {
  for (const promo of ['q', 'r', 'b', 'n'] as const) {
    const engine = new ChessEngine('7k/4P3/8/8/8/8/8/4K3 w - - 0 1')
    assert.equal(engine.isPromotionMove('e7', 'e8'), true)

    const missing = engine.makeMove({ from: 'e7', to: 'e8' })
    assert.equal(missing.ok, false)
    assert.equal(missing.requiresPromotion, true)

    const promoted = engine.makeMove({ from: 'e7', to: 'e8', promotion: promo })
    assert.equal(promoted.ok, true)
    assert.equal(promoted.move?.isPromotion, true)
    assert.equal(promoted.move?.promotion, promo)
    assert.equal(engine.getPiece('e8')?.type, promo)
  }
})

test('ChessEngine: tablas por triple repetición', () => {
  const engine = new ChessEngine()
  const cycle = [
    ['g1', 'f3'],
    ['g8', 'f6'],
    ['f3', 'g1'],
    ['f6', 'g8']
  ] as const

  for (let i = 0; i < 2; i++) {
    for (const [from, to] of cycle) {
      assert.equal(engine.makeMove({ from, to }).ok, true)
    }
  }

  const status = engine.getStatus()
  assert.equal(status.isThreefoldRepetition, true)
  assert.equal(status.isDraw, true)
  assert.equal(status.endReason, 'draw_threefold')
})

test('ChessEngine: tablas por regla de los 50 movimientos y material insuficiente', () => {
  const fifty = new ChessEngine('4k3/8/8/8/8/8/8/R3K3 w - - 100 60')
  assert.equal(fifty.getStatus().isFiftyMoveRule, true)
  assert.equal(fifty.getStatus().endReason, 'draw_fifty_move')

  const insuff = new ChessEngine('4k3/8/8/8/8/8/8/4K2N w - - 0 1')
  assert.equal(insuff.getStatus().isInsufficientMaterial, true)
  assert.equal(insuff.getStatus().endReason, 'draw_insufficient_material')
})

test('ChessEngine: deshacer, reinicio, rendición, tablas acordadas y timeout', () => {
  const engine = new ChessEngine()
  engine.makeMove({ from: 'e2', to: 'e4' })
  engine.makeMove({ from: 'e7', to: 'e5' })
  assert.equal(engine.getHistory().length, 2)

  const undone = engine.undo()
  assert.equal(undone?.san, 'e5')
  assert.equal(engine.getHistory().length, 1)
  assert.equal(engine.getTurn(), 'b')

  engine.resign('w')
  assert.equal(engine.getStatus().winner, 'b')
  assert.equal(engine.getStatus().endReason, 'resigned')

  engine.reset()
  assert.equal(engine.isGameOver(), false)
  assert.equal(engine.getHistory().length, 0)

  engine.declareTimeout('b')
  assert.equal(engine.getStatus().winner, 'w')
  assert.equal(engine.getStatus().endReason, 'timeout')

  engine.reset()
  engine.agreeDraw()
  assert.equal(engine.getStatus().winner, 'draw')
  assert.equal(engine.getStatus().endReason, 'draw_agreement')
})

test('ELO, niveles XP y reto diario', () => {
  const winDelta = calculateEloDelta(1200, 1200, 1, 5)
  const lossDelta = calculateEloDelta(1200, 1200, 0, 5)
  assert.equal(winDelta, 16)
  assert.equal(lossDelta, -16)

  const lvl1 = calculateLevelFromXp(0)
  assert.equal(lvl1.nivel, 1)
  const lvlUp = calculateLevelFromXp(500)
  assert.ok(lvlUp.nivel >= 3)

  const daily = getDailyChallenge(new Date('2026-12-15T12:00:00Z'))
  assert.equal(daily.dateKey, '2026-12-15')
  assert.ok(daily.xpReward > 0)
})
