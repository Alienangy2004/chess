<!-- app/components/TrainerModal.vue -->
<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <div class="trainer-card">
      <div class="header">
        <div>
          <h2>🧩 Entrenador Inteligente y Puzzles</h2>
          <p class="sub">
            Puntuación: <strong>{{ score }} pts</strong> • Racha: <strong>{{ streak }}</strong> •
            Resueltos: <strong>{{ solvedIds.length }}/{{ puzzles.length }}</strong>
          </p>
        </div>
        <button class="close-x" @click="emit('close')">×</button>
      </div>

      <div class="filters">
        <select :value="selectedCategory" @change="onCategoryChange">
          <option value="all">Todas las categorías</option>
          <option value="mate_in_1">👑 Mate en 1</option>
          <option value="mate_in_2">⚔️ Mate en 2</option>
          <option value="mate_in_3">🔥 Mate en 3</option>
          <option value="tactic">🎯 Tácticas</option>
          <option value="endgame">🏁 Finales</option>
        </select>

        <select :value="selectedDifficulty" @change="onDifficultyChange">
          <option value="all">Todas las dificultades</option>
          <option value="principiante">Principiante</option>
          <option value="intermedio">Intermedio</option>
          <option value="avanzado">Avanzado</option>
          <option value="maestro">Maestro</option>
        </select>

        <button class="btn-next" @click="emit('start-random')">🎲 Siguiente Puzzle</button>
      </div>

      <div class="puzzle-list">
        <button
          v-for="p in filteredPuzzles"
          :key="p.id"
          class="puzzle-item"
          :class="{ solved: solvedIds.includes(p.id), active: activePuzzle?.id === p.id }"
          @click="emit('select-puzzle', p)"
        >
          <div class="p-top">
            <strong>{{ solvedIds.includes(p.id) ? '✅ ' : '♟️ ' }}{{ p.titulo }}</strong>
            <span class="rating-pill">ELO {{ p.rating }}</span>
          </div>
          <p class="p-desc">{{ p.descripcion }}</p>
          <div class="p-tags">
            <span>{{ categoryLabels[p.categoria] }}</span>
            <span>{{ p.dificultad }}</span>
            <span>{{ p.tema }}</span>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ChessPuzzle, PuzzleCategory, PuzzleDifficulty } from '../../shared/chess/types'

defineProps<{
  puzzles: ChessPuzzle[]
  filteredPuzzles: ChessPuzzle[]
  activePuzzle: ChessPuzzle | null
  solvedIds: string[]
  score: number
  streak: number
  selectedCategory: PuzzleCategory | 'all'
  selectedDifficulty: PuzzleDifficulty | 'all'
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select-puzzle', puzzle: ChessPuzzle): void
  (e: 'start-random'): void
  (e: 'update-category', val: PuzzleCategory | 'all'): void
  (e: 'update-difficulty', val: PuzzleDifficulty | 'all'): void
}>()

const categoryLabels: Record<PuzzleCategory, string> = {
  mate_in_1: 'Mate en 1',
  mate_in_2: 'Mate en 2',
  mate_in_3: 'Mate en 3',
  tactic: 'Táctica',
  endgame: 'Final'
}

function onCategoryChange(e: Event) {
  emit('update-category', (e.target as HTMLSelectElement).value as PuzzleCategory | 'all')
}

function onDifficultyChange(e: Event) {
  emit('update-difficulty', (e.target as HTMLSelectElement).value as PuzzleDifficulty | 'all')
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.84);
  backdrop-filter: blur(8px);
  z-index: 220;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.trainer-card {
  width: 100%;
  max-width: 680px;
  max-height: 88vh;
  background: #0f172a;
  border: 1px solid rgba(16, 185, 129, 0.55);
  border-radius: 18px;
  padding: 20px;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 14px;
  font-family: system-ui, -apple-system, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.header h2 {
  margin: 0;
  color: #34d399;
  font-size: 1.25rem;
}

.sub {
  margin: 4px 0 0;
  font-size: 0.82rem;
  color: #cbd5e1;
}

.close-x {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.6rem;
  cursor: pointer;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filters select {
  flex: 1;
  min-width: 150px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.84rem;
}

.btn-next {
  padding: 8px 14px;
  border-radius: 8px;
  border: none;
  background: #059669;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}

.puzzle-list {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 4px;
}

.puzzle-item {
  text-align: left;
  padding: 12px 14px;
  border-radius: 11px;
  border: 1px solid #334155;
  background: rgba(30, 41, 59, 0.72);
  color: #f8fafc;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.puzzle-item:hover {
  border-color: #34d399;
  background: rgba(16, 185, 129, 0.12);
}

.puzzle-item.solved {
  border-color: rgba(16, 185, 129, 0.5);
}

.puzzle-item.active {
  border-color: #fbbf24;
  background: rgba(217, 119, 6, 0.15);
}

.p-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.9rem;
}

.rating-pill {
  font-size: 0.72rem;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(251, 191, 36, 0.2);
  color: #fde68a;
  font-weight: 700;
}

.p-desc {
  margin: 4px 0 6px;
  font-size: 0.78rem;
  color: #cbd5e1;
}

.p-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.p-tags span {
  font-size: 0.68rem;
  padding: 2px 7px;
  border-radius: 6px;
  background: #0f172a;
  color: #94a3b8;
}
</style>
