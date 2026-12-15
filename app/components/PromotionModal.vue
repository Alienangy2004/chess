<!-- app/components/PromotionModal.vue -->
<template>
  <div class="promo-backdrop" @click.self="emit('cancel')">
    <div class="promo-card" role="dialog" aria-modal="true" aria-label="Promoción de peón">
      <h3>✨ Promoción de Peón</h3>
      <p>Elige la pieza mágica en la que se transformará tu peón:</p>

      <div class="promo-grid">
        <button
          v-for="opt in options"
          :key="opt.piece"
          class="promo-btn"
          @click="emit('select', opt.piece)"
        >
          <span class="glyph">{{ color === 'w' ? opt.whiteGlyph : opt.blackGlyph }}</span>
          <span class="label">{{ opt.label }}</span>
        </button>
      </div>

      <button class="btn-cancel" @click="emit('cancel')">Cancelar</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PieceColor, PromotionPiece } from '../../shared/chess/types'

defineProps<{
  color: PieceColor
}>()

const emit = defineEmits<{
  (e: 'select', piece: PromotionPiece): void
  (e: 'cancel'): void
}>()

const options: Array<{
  piece: PromotionPiece
  label: string
  whiteGlyph: string
  blackGlyph: string
}> = [
  { piece: 'q', label: 'Reina', whiteGlyph: '♕', blackGlyph: '♛' },
  { piece: 'r', label: 'Torre', whiteGlyph: '♖', blackGlyph: '♜' },
  { piece: 'b', label: 'Alfil', whiteGlyph: '♗', blackGlyph: '♝' },
  { piece: 'n', label: 'Caballo', whiteGlyph: '♘', blackGlyph: '♞' }
]
</script>

<style scoped>
.promo-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.8);
  backdrop-filter: blur(8px);
  z-index: 260;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.promo-card {
  width: 100%;
  max-width: 390px;
  background: #0f172a;
  border: 2px solid #f59e0b;
  border-radius: 16px;
  padding: 22px;
  text-align: center;
  color: #f8fafc;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
  font-family: system-ui, -apple-system, sans-serif;
}

.promo-card h3 {
  margin: 0 0 6px;
  color: #fbbf24;
  font-size: 1.25rem;
}

.promo-card p {
  margin: 0 0 16px;
  font-size: 0.86rem;
  color: #cbd5e1;
}

.promo-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.promo-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 10px;
  border-radius: 12px;
  border: 1px solid rgba(251, 191, 36, 0.45);
  background: rgba(30, 41, 59, 0.9);
  color: #fef3c7;
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s, background 0.15s;
}

.promo-btn:hover {
  transform: translateY(-2px);
  border-color: #fbbf24;
  background: rgba(217, 119, 6, 0.3);
}

.glyph {
  font-size: 2.3rem;
  line-height: 1;
}

.label {
  font-size: 0.9rem;
  font-weight: 700;
}

.btn-cancel {
  margin-top: 14px;
  width: 100%;
  padding: 9px;
  border-radius: 9px;
  border: 1px solid #475569;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
}
</style>
