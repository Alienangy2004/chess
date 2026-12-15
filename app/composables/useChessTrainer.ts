// app/composables/useChessTrainer.ts
// Entrenador inteligente: puzzles validados por ChessEngine, evaluación de respuestas, pistas, puntuación y consejos IA.

import { ref, computed } from 'vue'
import { ChessEngine } from '../../shared/chess/ChessEngine.ts'
import { VERIFIED_CHESS_PUZZLES } from '../../shared/chess/puzzles.ts'
import type {
  AnalyzedMove,
  ChessPuzzle,
  PuzzleCategory,
  PuzzleDifficulty
} from '../../shared/chess/types.ts'

export interface PuzzleSessionState {
  activePuzzle: ChessPuzzle | null
  stepIndex: number
  hintsShown: number
  attempts: number
  solved: boolean
  failed: boolean
  feedback: string
  score: number
  streak: number
  solvedIds: string[]
}

const STORAGE_KEY = 'hp_chess_trainer_progress_v1'

export function useChessTrainer() {
  const puzzles = ref<ChessPuzzle[]>([...VERIFIED_CHESS_PUZZLES])
  const activePuzzle = ref<ChessPuzzle | null>(null)
  const stepIndex = ref(0)
  const hintsShown = ref(0)
  const attempts = ref(0)
  const solved = ref(false)
  const failed = ref(false)
  const feedback = ref('Selecciona un puzzle o categoría para comenzar tu entrenamiento.')
  const score = ref(0)
  const streak = ref(0)
  const solvedIds = ref<string[]>([])
  const selectedCategory = ref<PuzzleCategory | 'all'>('all')
  const selectedDifficulty = ref<PuzzleDifficulty | 'all'>('all')

  // Cargar progreso local
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}')
      if (typeof saved.score === 'number') score.value = saved.score
      if (typeof saved.streak === 'number') streak.value = saved.streak
      if (Array.isArray(saved.solvedIds)) solvedIds.value = saved.solvedIds
    } catch {
      // Ignorar storage corrupto
    }
  }

  function persistProgress() {
    if (typeof window === 'undefined' || !window.localStorage) return
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          score: score.value,
          streak: streak.value,
          solvedIds: solvedIds.value
        })
      )
    } catch {
      // Ignorar
    }
  }

  const filteredPuzzles = computed(() =>
    puzzles.value.filter(p => {
      if (selectedCategory.value !== 'all' && p.categoria !== selectedCategory.value) return false
      if (selectedDifficulty.value !== 'all' && p.dificultad !== selectedDifficulty.value) return false
      return true
    })
  )

  const currentHint = computed(() => {
    if (!activePuzzle.value || hintsShown.value === 0) return null
    const idx = Math.min(hintsShown.value - 1, activePuzzle.value.pistas.length - 1)
    return activePuzzle.value.pistas[idx] ?? null
  })

  async function syncFromApi() {
    if (typeof window === 'undefined') return
    try {
      const res = await fetch('/api/puzzles?all=true')
      if (!res.ok) return
      const data = await res.json()
      if (Array.isArray(data.puzzles) && data.puzzles.length > 0) {
        puzzles.value = data.puzzles
      }
    } catch {
      // Mantiene catálogo verificado local
    }
  }

  function startPuzzle(puzzle?: ChessPuzzle): ChessPuzzle | null {
    const list = filteredPuzzles.value.length > 0 ? filteredPuzzles.value : puzzles.value
    const chosen =
      puzzle ??
      list.find(p => !solvedIds.value.includes(p.id)) ??
      list[Math.floor(Math.random() * list.length)] ??
      null

    if (!chosen) return null
    activePuzzle.value = chosen
    stepIndex.value = 0
    hintsShown.value = 0
    attempts.value = 0
    solved.value = false
    failed.value = false
    feedback.value = `${chosen.titulo}: ${chosen.descripcion}`
    return chosen
  }

  function requestHint(): { hint: string; fromSquare: string; toSquare: string } | null {
    if (!activePuzzle.value || solved.value) return null
    hintsShown.value = Math.min(activePuzzle.value.pistas.length, hintsShown.value + 1)
    const expectedUci = activePuzzle.value.solucion[stepIndex.value] ?? ''
    const hint = currentHint.value ?? 'Analiza las jugadas forzadas: jaques, capturas y amenazas.'
    feedback.value = `💡 Pista: ${hint}`
    return {
      hint,
      fromSquare: expectedUci.slice(0, 2),
      toSquare: expectedUci.slice(2, 4)
    }
  }

  // Evalúa la jugada del usuario contra la solución validada por ChessEngine (también acepta cualquier mate en 1 equivalente)
  function evaluatePlayerMove(
    uci: string,
    currentEngine: ChessEngine
  ): {
    correct: boolean
    completed: boolean
    opponentReplyUci: string | null
    pointsAwarded: number
    message: string
  } {
    if (!activePuzzle.value) {
      return {
        correct: false,
        completed: false,
        opponentReplyUci: null,
        pointsAwarded: 0,
        message: 'No hay ningún puzzle activo.'
      }
    }

    const expected = activePuzzle.value.solucion[stepIndex.value]
    const cleanUci = uci.trim().toLowerCase()
    attempts.value++

    // Aceptar tanto la jugada exacta como cualquier alternativa que entregue jaque mate inmediato en el paso final
    const isFinalStep = stepIndex.value >= activePuzzle.value.solucion.length - 1
    const isAlternateMate = isFinalStep && currentEngine.getStatus().isCheckmate
    const isCorrect = cleanUci === expected?.toLowerCase() || isAlternateMate

    if (!isCorrect) {
      streak.value = 0
      failed.value = true
      persistProgress()
      const msg = 'No es la mejor jugada táctica. Intenta nuevamente o solicita una pista.'
      feedback.value = msg
      return {
        correct: false,
        completed: false,
        opponentReplyUci: null,
        pointsAwarded: 0,
        message: msg
      }
    }

    failed.value = false
    stepIndex.value++

    // ¿Queda respuesta automática del oponente antes del siguiente paso del jugador?
    if (stepIndex.value < activePuzzle.value.solucion.length) {
      const replyUci = activePuzzle.value.solucion[stepIndex.value] ?? null
      stepIndex.value++
      const msg = '¡Correcto! El rival responde... encuentra la continuación ganadora.'
      feedback.value = msg
      return {
        correct: true,
        completed: false,
        opponentReplyUci: replyUci,
        pointsAwarded: 0,
        message: msg
      }
    }

    // Puzzle completado con éxito
    solved.value = true
    streak.value++
    const basePoints = Math.round(activePuzzle.value.rating / 10)
    const hintPenalty = hintsShown.value * 20
    const attemptPenalty = Math.max(0, attempts.value - Math.ceil(activePuzzle.value.solucion.length / 2)) * 15
    const pointsAwarded = Math.max(25, basePoints - hintPenalty - attemptPenalty + streak.value * 10)
    score.value += pointsAwarded

    if (!solvedIds.value.includes(activePuzzle.value.id)) {
      solvedIds.value.push(activePuzzle.value.id)
    }
    persistProgress()

    const msg = `¡Puzzle resuelto! +${pointsAwarded} pts — ${activePuzzle.value.explicacion}`
    feedback.value = msg

    return {
      correct: true,
      completed: true,
      opponentReplyUci: null,
      pointsAwarded,
      message: msg
    }
  }

  // Genera lecciones personalizadas a partir de los errores reales detectados por Stockfish
  function buildCoachingRecommendations(analyzedMoves: AnalyzedMove[]): {
    keyErrors: AnalyzedMove[]
    recommendedPositions: Array<{ move: AnalyzedMove; goal: string }>
    summaryTip: string
  } {
    const keyErrors = analyzedMoves.filter(
      m => m.classification === 'blunder' || m.classification === 'mistake'
    )
    const inaccuracies = analyzedMoves.filter(m => m.classification === 'inaccuracy')

    const recommendedPositions = keyErrors.slice(0, 5).map(m => ({
      move: m,
      goal: m.bestMoveSan
        ? `Practica esta posición (${m.moveNumber}${m.color === 'w' ? '.' : '...'}): encuentra ${m.bestMoveSan} en lugar de ${m.san}.`
        : `Revisa la táctica en el movimiento ${m.moveNumber}.`
    }))

    let summaryTip = '¡Partida muy sólida! Sigue practicando finales y mates en 2-3 jugadas.'
    if (keyErrors.length >= 3) {
      summaryTip =
        'Prioridad de entrenamiento: revisa piezas colgadas y amenazas de jaque antes de mover (practica Mate en 1 y 2).'
    } else if (keyErrors.length > 0) {
      summaryTip =
        'Detectamos errores tácticos puntuales. Repite las posiciones recomendadas para consolidar el cálculo.'
    } else if (inaccuracies.length >= 3) {
      summaryTip =
        'Buen control táctico; trabaja la actividad de piezas y la estructura de peones para reducir imprecisiones.'
    }

    return { keyErrors, recommendedPositions, summaryTip }
  }

  return {
    puzzles,
    filteredPuzzles,
    activePuzzle,
    stepIndex,
    hintsShown,
    attempts,
    solved,
    failed,
    feedback,
    score,
    streak,
    solvedIds,
    selectedCategory,
    selectedDifficulty,
    currentHint,
    syncFromApi,
    startPuzzle,
    requestHint,
    evaluatePlayerMove,
    buildCoachingRecommendations
  }
}
