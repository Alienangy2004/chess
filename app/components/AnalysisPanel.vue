<!-- app/components/AnalysisPanel.vue -->
<template>
  <aside class="analysis-panel">
    <div class="panel-header">
      <div>
        <h3>🧠 Stockfish 18 Análisis</h3>
        <small class="engine-id">{{ engineName }}</small>
      </div>
      <button class="close-x" @click="emit('close')">×</button>
    </div>

    <!-- Barra de evaluación -->
    <div class="eval-bar-wrap">
      <div class="eval-bar-track">
        <div class="eval-bar-white" :style="{ width: `${whiteBarPercent}%` }"></div>
      </div>
      <div class="eval-numbers">
        <span>Ventaja: <strong>{{ evalText }}</strong></span>
        <span>Prof: {{ evaluation?.depth ?? '-' }}</span>
      </div>
    </div>

    <div class="btn-row">
      <button class="act-btn gold" :disabled="evaluating" @click="emit('evaluate-now')">
        {{ evaluating ? '⏳ Evaluando...' : '🔍 Evaluar Posición' }}
      </button>
      <button class="act-btn" :disabled="!evaluation?.bestMove" @click="emit('show-best-hint')">
        💡 Mostrar Mejor
      </button>
    </div>

    <!-- Variantes Principales -->
    <div v-if="evaluation?.lines?.length" class="pv-section">
      <h4>Variantes Principales</h4>
      <div v-for="line in evaluation.lines" :key="line.multipv" class="pv-line">
        <span class="pv-score">{{ formatLineScore(line.scoreCp, line.mateIn) }}</span>
        <span class="pv-moves">{{ line.pv.slice(0, 6).join(' ') }}</span>
      </div>
    </div>

    <!-- Análisis completo post-partida -->
    <div class="review-section">
      <button
        class="act-btn full"
        :disabled="analyzingGame || historyLength === 0"
        @click="emit('analyze-game')"
      >
        {{
          analyzingGame
            ? `Analizando partida (${analysisProgress}%)...`
            : '📊 Revisión Completa de Partida'
        }}
      </button>

      <div v-if="summary" class="summary-box">
        <div class="acc-grid">
          <div class="acc-pill">
            <span>Blancas</span>
            <strong>{{ summary.whiteAccuracy }}%</strong>
          </div>
          <div class="acc-pill">
            <span>Negras</span>
            <strong>{{ summary.blackAccuracy }}%</strong>
          </div>
        </div>

        <p class="coach-tip">{{ coachTip }}</p>

        <div class="moves-review">
          <div
            v-for="m in summary.moves"
            :key="m.ply"
            class="review-item"
            :class="m.classification"
            @click="emit('inspect-fen', m.fenBefore, m.bestMoveUci)"
          >
            <div class="review-top">
              <strong>{{ m.moveNumber }}{{ m.color === 'w' ? '.' : '...' }} {{ m.san }}</strong>
              <span class="tag">{{ labelMap[m.classification] }}</span>
            </div>
            <p class="review-exp">{{ m.explanation }}</p>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type {
  GameAnalysisSummary,
  MoveClassification,
  PositionEvaluation
} from '../../shared/chess/types'

const props = defineProps<{
  engineName: string
  evaluation: PositionEvaluation | null
  evaluating: boolean
  analyzingGame: boolean
  analysisProgress: number
  summary: GameAnalysisSummary | null
  coachTip: string
  historyLength: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'evaluate-now'): void
  (e: 'show-best-hint'): void
  (e: 'analyze-game'): void
  (e: 'inspect-fen', fen: string, bestUci: string | null): void
}>()

const labelMap: Record<MoveClassification, string> = {
  brilliant: '‼️ Brillante',
  best: '⭐ Mejor',
  good: '✓ Buena',
  inaccuracy: '?! Imprecisión',
  mistake: '? Error',
  blunder: '?? Grave'
}

function formatLineScore(cp: number | null, mateIn: number | null): string {
  if (mateIn !== null) return mateIn > 0 ? `+M${mateIn}` : `-M${Math.abs(mateIn)}`
  const pawns = (cp ?? 0) / 100
  return pawns >= 0 ? `+${pawns.toFixed(2)}` : pawns.toFixed(2)
}

const evalText = computed(() => {
  if (!props.evaluation) return '0.00'
  return formatLineScore(props.evaluation.scoreCp, props.evaluation.mateIn)
})

const whiteBarPercent = computed(() => {
  if (!props.evaluation) return 50
  if (props.evaluation.mateIn !== null) return props.evaluation.mateIn > 0 ? 98 : 2
  const cp = props.evaluation.scoreCp ?? 0
  const scaled = 50 + Math.tanh(cp / 450) * 48
  return Math.round(Math.max(4, Math.min(96, scaled)))
})
</script>

<style scoped>
.analysis-panel {
  position: absolute;
  top: 112px;
  left: 12px;
  width: 295px;
  max-height: calc(100vh - 132px);
  background: rgba(11, 17, 32, 0.94);
  border: 1px solid rgba(56, 189, 248, 0.45);
  border-radius: 14px;
  padding: 12px;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 32;
  overflow-y: auto;
  backdrop-filter: blur(8px);
  font-family: system-ui, -apple-system, sans-serif;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.panel-header h3 {
  margin: 0;
  font-size: 0.92rem;
  color: #38bdf8;
}

.engine-id {
  font-size: 0.7rem;
  color: #94a3b8;
}

.close-x {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.4rem;
  cursor: pointer;
}

.eval-bar-track {
  height: 12px;
  border-radius: 999px;
  background: #1e293b;
  overflow: hidden;
  border: 1px solid #475569;
}

.eval-bar-white {
  height: 100%;
  background: linear-gradient(90deg, #e2e8f0, #f8fafc);
  transition: width 0.35s ease;
}

.eval-numbers {
  display: flex;
  justify-content: space-between;
  font-size: 0.76rem;
  margin-top: 4px;
  color: #cbd5e1;
}

.btn-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.act-btn {
  padding: 8px;
  border-radius: 8px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

.act-btn.gold {
  border-color: #f59e0b;
  background: rgba(217, 119, 6, 0.25);
  color: #fde68a;
}

.act-btn.full {
  width: 100%;
  background: linear-gradient(135deg, #0284c7, #1d4ed8);
  border-color: #38bdf8;
}

.act-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pv-section h4 {
  margin: 0 0 6px;
  font-size: 0.78rem;
  color: #94a3b8;
}

.pv-line {
  display: flex;
  gap: 8px;
  padding: 5px 7px;
  border-radius: 6px;
  background: rgba(30, 41, 59, 0.7);
  font-size: 0.73rem;
  font-family: ui-monospace, monospace;
  margin-bottom: 4px;
}

.pv-score {
  color: #fbbf24;
  font-weight: 700;
  min-width: 44px;
}

.pv-moves {
  color: #e2e8f0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.summary-box {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.acc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.acc-pill {
  background: #1e293b;
  border-radius: 8px;
  padding: 7px;
  text-align: center;
  font-size: 0.74rem;
}

.acc-pill strong {
  display: block;
  font-size: 1.05rem;
  color: #34d399;
}

.coach-tip {
  margin: 0;
  font-size: 0.74rem;
  color: #fde68a;
  background: rgba(217, 119, 6, 0.14);
  padding: 7px;
  border-radius: 8px;
}

.moves-review {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 220px;
  overflow-y: auto;
}

.review-item {
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(30, 41, 59, 0.8);
  border-left: 3px solid #64748b;
  cursor: pointer;
}

.review-item.brilliant {
  border-left-color: #22d3ee;
}

.review-item.best {
  border-left-color: #10b981;
}

.review-item.inaccuracy {
  border-left-color: #fbbf24;
}

.review-item.mistake {
  border-left-color: #f97316;
}

.review-item.blunder {
  border-left-color: #ef4444;
}

.review-top {
  display: flex;
  justify-content: space-between;
  font-size: 0.76rem;
}

.review-exp {
  margin: 3px 0 0;
  font-size: 0.7rem;
  color: #cbd5e1;
}
</style>
