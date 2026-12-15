<!-- app/components/ScoresheetPanel.vue -->
<template>
  <aside class="scoresheet-panel">
    <div class="sheet-header">
      <div class="sheet-title-row">
        <h3>📋 Planilla Oficial</h3>
        <span class="material-chip" :class="{ pos: material.advantage > 0, neg: material.advantage < 0 }">
          {{ material.advantage > 0 ? `+${material.advantage}` : material.advantage }}
        </span>
      </div>

      <div class="players-meta">
        <div><strong>♔</strong> {{ whiteName }}</div>
        <div><strong>♚</strong> {{ blackName }}</div>
      </div>

      <div class="captured-row" v-if="material.capturedByWhite.length || material.capturedByBlack.length">
        <span class="cap-group" title="Capturadas por Blancas">
          {{ material.capturedByWhite.map(p => glyphMap[p]).join('') }}
        </span>
        <span class="cap-group" title="Capturadas por Negras">
          {{ material.capturedByBlack.map(p => glyphMap[p]).join('') }}
        </span>
      </div>
    </div>

    <div class="moves-scroll">
      <table class="moves-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Blanca</th>
            <th>Negra</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in moveRows" :key="row.moveNumber">
            <td class="num">{{ row.moveNumber }}</td>
            <td class="san">{{ row.white }}</td>
            <td class="san">{{ row.black }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="sheet-actions">
      <button
        v-if="canUndo"
        class="act-btn"
        title="Deshacer jugada (Z)"
        @click="emit('undo')"
      >
        ↩️ Deshacer
      </button>
      <button class="act-btn" title="Copiar FEN actual" @click="copyText(fen, 'FEN')">
        FEN
      </button>
      <button class="act-btn" title="Copiar PGN de la partida" @click="copyText(pgn, 'PGN')">
        PGN
      </button>
      <button
        v-if="!isGameOver && !isSpectator"
        class="act-btn"
        title="Ofrecer / Acordar tablas"
        @click="emit('draw')"
      >
        🤝 Tablas
      </button>
      <button
        v-if="!isGameOver && !isSpectator"
        class="act-btn danger"
        title="Rendirse"
        @click="emit('resign')"
      >
        🏳️ Rendirse
      </button>
      <button
        v-if="mode !== 'online'"
        class="act-btn gold"
        title="Nueva partida"
        @click="emit('reset')"
      >
        🔄 Reiniciar
      </button>
    </div>
    <p v-if="copiedNote" class="copied-note">{{ copiedNote }}</p>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GameMode, MaterialBalance, MoveRecord, PieceType } from '../../shared/chess/types'

const props = defineProps<{
  whiteName: string
  blackName: string
  history: MoveRecord[]
  material: MaterialBalance
  fen: string
  pgn: string
  mode: GameMode
  isGameOver: boolean
  isSpectator: boolean
}>()

const emit = defineEmits<{
  (e: 'undo'): void
  (e: 'draw'): void
  (e: 'resign'): void
  (e: 'reset'): void
}>()

const copiedNote = ref('')

const glyphMap: Record<PieceType, string> = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
  k: '♚'
}

const canUndo = computed(
  () => props.mode !== 'online' && props.history.length > 0 && !props.isSpectator
)

const moveRows = computed(() => {
  const rows: Array<{ moveNumber: number; white: string; black: string }> = []
  const pairs = Math.max(12, Math.ceil(props.history.length / 2))
  for (let i = 0; i < pairs; i++) {
    rows.push({
      moveNumber: i + 1,
      white: props.history[i * 2]?.san ?? '',
      black: props.history[i * 2 + 1]?.san ?? ''
    })
  }
  return rows
})

async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text || '')
    copiedNote.value = `${label} copiado al portapapeles.`
    setTimeout(() => {
      copiedNote.value = ''
    }, 2200)
  } catch {
    copiedNote.value = `No se pudo copiar ${label}.`
  }
}
</script>

<style scoped>
.scoresheet-panel {
  position: absolute;
  top: 112px;
  right: 12px;
  width: 265px;
  max-height: calc(100vh - 130px);
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(245, 158, 11, 0.45);
  border-radius: 14px;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  z-index: 30;
  overflow: hidden;
  backdrop-filter: blur(8px);
  font-family: system-ui, -apple-system, sans-serif;
}

.sheet-header {
  padding: 10px 12px;
  background: rgba(30, 41, 59, 0.78);
  border-bottom: 1px solid rgba(148, 163, 184, 0.22);
}

.sheet-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sheet-title-row h3 {
  margin: 0;
  font-size: 0.88rem;
  color: #fbbf24;
}

.material-chip {
  font-size: 0.74rem;
  padding: 2px 7px;
  border-radius: 999px;
  background: #334155;
  font-weight: 700;
}

.material-chip.pos {
  background: rgba(16, 185, 129, 0.25);
  color: #6ee7b7;
}

.material-chip.neg {
  background: rgba(245, 158, 11, 0.25);
  color: #fde68a;
}

.players-meta {
  margin-top: 6px;
  font-size: 0.75rem;
  color: #cbd5e1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.captured-row {
  margin-top: 5px;
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: #fbbf24;
}

.moves-scroll {
  flex: 1;
  overflow-y: auto;
  min-height: 150px;
}

.moves-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.78rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.moves-table th {
  position: sticky;
  top: 0;
  background: #1e293b;
  padding: 5px;
  color: #94a3b8;
  border-bottom: 1px solid #334155;
}

.moves-table td {
  padding: 4px 8px;
  border-bottom: 1px solid rgba(51, 65, 85, 0.45);
}

.moves-table .num {
  width: 30px;
  text-align: center;
  color: #94a3b8;
}

.moves-table .san {
  color: #f8fafc;
  font-weight: 600;
}

.sheet-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 5px;
  padding: 8px;
  background: rgba(10, 15, 29, 0.85);
  border-top: 1px solid rgba(148, 163, 184, 0.2);
}

.act-btn {
  padding: 6px 4px;
  border-radius: 7px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #e2e8f0;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}

.act-btn:hover {
  border-color: #fbbf24;
}

.act-btn.danger {
  border-color: rgba(239, 68, 68, 0.5);
  color: #fca5a5;
}

.act-btn.gold {
  border-color: rgba(245, 158, 11, 0.6);
  color: #fde68a;
}

.copied-note {
  margin: 0;
  padding: 4px 8px;
  font-size: 0.7rem;
  text-align: center;
  color: #6ee7b7;
  background: rgba(16, 185, 129, 0.14);
}

@media (max-width: 820px) {
  .scoresheet-panel {
    width: 220px;
    top: 122px;
  }
}
</style>
