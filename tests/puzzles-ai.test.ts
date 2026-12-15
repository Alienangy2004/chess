import test from 'node:test'
import assert from 'node:assert/strict'
import { ChessEngine } from '../shared/chess/ChessEngine.ts'
import { VERIFIED_CHESS_PUZZLES } from '../shared/chess/puzzles.ts'
import {
  AI_PROFILES,
  classifyMoveQuality,
  evalToCentipawns,
  generateMoveCoachExplanation,
  parseUciInfoLine,
  pickMoveForProfile
} from '../app/core/AIManager.ts'
import { useChessTrainer } from '../app/composables/useChessTrainer.ts'

test('Catálogo de puzzles: todos los FEN y secuencias solución son 100% legales y cumplen su objetivo', () => {
  assert.ok(VERIFIED_CHESS_PUZZLES.length >= 12)

  for (const puzzle of VERIFIED_CHESS_PUZZLES) {
    const engine = new ChessEngine()
    const loaded = engine.loadFen(puzzle.fen)
    assert.equal(loaded.ok, true, `FEN inválido en puzzle ${puzzle.id}: ${loaded.error}`)
    assert.ok(puzzle.solucion.length >= 1, `Puzzle ${puzzle.id} sin solución`)

    for (let i = 0; i < puzzle.solucion.length; i++) {
      const uci = puzzle.solucion[i]!
      const res = engine.makeUciMove(uci)
      assert.equal(res.ok, true, `Jugada ilegal ${uci} (paso ${i}) en puzzle ${puzzle.id}: ${res.error}`)
    }

    if (puzzle.categoria === 'mate_in_1') {
      assert.equal(puzzle.solucion.length, 1, `Puzzle ${puzzle.id} debe ser mate en 1 ply`)
      assert.equal(engine.getStatus().isCheckmate, true, `Puzzle ${puzzle.id} debe terminar en jaque mate`)
    } else if (puzzle.categoria === 'mate_in_2') {
      assert.equal(puzzle.solucion.length, 3, `Puzzle ${puzzle.id} debe ser mate en 2 (3 plies)`)
      assert.equal(engine.getStatus().isCheckmate, true, `Puzzle ${puzzle.id} debe terminar en jaque mate`)
    } else if (puzzle.categoria === 'mate_in_3') {
      assert.equal(puzzle.solucion.length, 5, `Puzzle ${puzzle.id} debe ser mate en 3 (5 plies)`)
      assert.equal(engine.getStatus().isCheckmate, true, `Puzzle ${puzzle.id} debe terminar en jaque mate`)
    }
  }
})

test('AIManager: parsing UCI, perfiles reales y clasificación de errores', () => {
  assert.equal(Object.keys(AI_PROFILES).length, 5)
  assert.ok(AI_PROFILES.principiante.depth < AI_PROFILES.experto.depth)
  assert.ok(AI_PROFILES.principiante.skillLevel < AI_PROFILES.experto.skillLevel)

  const lineWhite = parseUciInfoLine(
    'info depth 14 seldepth 20 multipv 1 score cp 85 wdl 420 510 70 nodes 12345 pv e2e4 e7e5 g1f3',
    'w'
  )
  assert.ok(lineWhite)
  assert.equal(lineWhite.depth, 14)
  assert.equal(lineWhite.scoreCp, 85)
  assert.equal(lineWhite.bestMove, 'e2e4')
  assert.deepEqual(lineWhite.wdl, [420, 510, 70])

  // Para turno de negras, el signo se invierte a perspectiva de Blancas
  const lineBlack = parseUciInfoLine(
    'info depth 12 multipv 1 score mate 2 pv d8h4 g2g3 h4e4',
    'b'
  )
  assert.ok(lineBlack)
  assert.equal(lineBlack.mateIn, -2)
  assert.ok(evalToCentipawns(lineBlack.scoreCp, lineBlack.mateIn) < -9000)

  assert.equal(classifyMoveQuality(0, true, false), 'best')
  assert.equal(classifyMoveQuality(10, true, true), 'brilliant')
  assert.equal(classifyMoveQuality(40, false, false), 'good')
  assert.equal(classifyMoveQuality(95, false, false), 'inaccuracy')
  assert.equal(classifyMoveQuality(190, false, false), 'mistake')
  assert.equal(classifyMoveQuality(350, false, false), 'blunder')

  const explanation = generateMoveCoachExplanation('Qh5', 'blunder', 340, 'Nf3')
  assert.ok(explanation.includes('Error grave'))
  assert.ok(explanation.includes('Nf3'))

  // Selección por estilo defensivo vs agresivo con MultiPV
  const fen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'
  const lines = [
    { multipv: 1, depth: 12, scoreCp: 25, mateIn: null, pv: ['e1g1'], bestMove: 'e1g1' },
    { multipv: 2, depth: 12, scoreCp: 20, mateIn: null, pv: ['c4f7'], bestMove: 'c4f7' }
  ]
  assert.equal(pickMoveForProfile(AI_PROFILES.defensivo, lines, fen), 'e1g1')
  assert.equal(pickMoveForProfile(AI_PROFILES.agresivo, lines, fen), 'c4f7')
})

test('useChessTrainer: flujo de resolución de puzzle multi-jugada y puntuación', () => {
  const trainer = useChessTrainer()
  const morphy = VERIFIED_CHESS_PUZZLES.find(p => p.id === 'm2_opera_morphy')!
  trainer.startPuzzle(morphy)
  const engine = new ChessEngine(morphy.fen)

  // Error intencional primero
  const wrong = trainer.evaluatePlayerMove('a2a3', engine)
  assert.equal(wrong.correct, false)
  assert.equal(wrong.completed, false)

  // Paso 1 correcto: b3b8 -> respuesta forzada d7b8
  assert.equal(engine.makeUciMove('b3b8').ok, true)
  const step1 = trainer.evaluatePlayerMove('b3b8', engine)
  assert.equal(step1.correct, true)
  assert.equal(step1.completed, false)
  assert.equal(step1.opponentReplyUci, 'd7b8')

  // Aplicar respuesta del oponente
  assert.equal(engine.makeUciMove('d7b8').ok, true)

  // Paso 2 correcto: d1d8# -> puzzle resuelto
  assert.equal(engine.makeUciMove('d1d8').ok, true)
  const step2 = trainer.evaluatePlayerMove('d1d8', engine)
  assert.equal(step2.correct, true)
  assert.equal(step2.completed, true)
  assert.ok(step2.pointsAwarded > 0)
  assert.ok(trainer.solvedIds.value.includes('m2_opera_morphy'))
})
