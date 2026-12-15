<!-- app/components/HandTrackingHud.vue -->
<template>
  <!-- HUD DE MANOS MEDIAPIPE -->
  <aside v-show="isCameraActive" class="hand-hud">
    <div class="video-box">
      <video ref="videoEl" playsinline muted class="webcam-video"></video>
      <canvas ref="canvasEl" width="320" height="240" class="skeleton-canvas"></canvas>
      <span class="quality-pill" :class="{ ok: trackingQuality >= 65 }">
        {{ handDetected ? `Señal ${trackingQuality}%` : 'Sin mano' }}
      </span>
    </div>

    <div class="hud-meta">
      <div class="row">
        <span>Gesto:</span>
        <strong class="gesture-val">{{ gestureLabel }}</strong>
      </div>
      <div class="row">
        <span>Casilla:</span>
        <strong class="gold">{{ hoveredSquare?.toUpperCase() || '-' }}</strong>
        <span class="dist-chip">{{ distanceLabel }}</span>
      </div>
      <div class="slider-row">
        <label>Sensibilidad ({{ sensitivity.toFixed(2) }}x)</label>
        <input
          type="range"
          min="0.8"
          max="2.2"
          step="0.05"
          :value="sensitivity"
          @input="onSensInput"
        />
      </div>
      <div class="hand-actions">
        <button class="mini-btn" @click="emit('toggle-dominant')">
          Mano: {{ dominantHand === 'right' ? 'Derecha' : 'Izquierda' }}
        </button>
        <button class="mini-btn danger" @click="emit('cancel-grab')">Cancelar</button>
      </div>
      <p class="tip">
        ☝️ Apuntar • ✊ Agarrar/Mover • 🖐️ Soltar • ✌️ Cancelar
      </p>
    </div>
  </aside>

  <!-- CONTROLES WEBXR AR / SOBREMESA 3D -->
  <aside v-if="isArActive || isTabletopFallback" class="ar-hud">
    <div class="ar-title">
      <strong>{{ isArActive ? '🥽 Sesión WebXR AR Activa' : '🪄 Modo Sobremesa 3D' }}</strong>
      <button class="mini-btn danger" @click="emit('exit-ar')">Salir</button>
    </div>
    <p class="ar-status">{{ arStatusMessage }}</p>
    <div v-if="isArActive" class="ar-controls">
      <button class="mini-btn" @click="emit('toggle-ar-anchor')">
        {{ isArAnchored ? '🔓 Reubicar' : '📌 Anclar' }}
      </button>
      <button class="mini-btn" @click="emit('ar-scale', -0.008)">➖ Escala</button>
      <button class="mini-btn" @click="emit('ar-scale', 0.008)">➕ Escala</button>
      <button class="mini-btn" @click="emit('ar-rotate', -15)">↺ -15°</button>
      <button class="mini-btn" @click="emit('ar-rotate', 15)">↻ +15°</button>
    </div>
  </aside>

  <!-- CURSOR VIRTUAL DE LA MANO -->
  <div
    v-if="isCameraActive && handDetected"
    class="hand-cursor"
    :class="currentGesture.toLowerCase()"
    :style="{ left: `${cursorScreen.x}%`, top: `${cursorScreen.y}%` }"
  >
    <span>{{ cursorIcon }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { HandGesture } from '../core/HandTrackingManager'

const props = defineProps<{
  isCameraActive: boolean
  handDetected: boolean
  currentGesture: HandGesture
  cursorScreen: { x: number; y: number }
  hoveredSquare: string | null
  trackingQuality: number
  handDistanceEstimate: 'too_close' | 'optimal' | 'too_far' | 'unknown'
  sensitivity: number
  dominantHand: 'right' | 'left'
  isArActive: boolean
  isArAnchored: boolean
  isTabletopFallback: boolean
  arStatusMessage: string
}>()

const emit = defineEmits<{
  (e: 'update-sensitivity', val: number): void
  (e: 'toggle-dominant'): void
  (e: 'cancel-grab'): void
  (e: 'exit-ar'): void
  (e: 'toggle-ar-anchor'): void
  (e: 'ar-scale', delta: number): void
  (e: 'ar-rotate', deg: number): void
}>()

const videoEl = ref<HTMLVideoElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)

defineExpose({
  videoEl,
  canvasEl
})

const gestureLabel = computed(() => {
  switch (props.currentGesture) {
    case 'POINTING':
      return '☝️ Apuntando'
    case 'FIST':
      return '✊ Agarrando'
    case 'OPEN_HAND':
      return '🖐️ Soltando'
    case 'CANCEL':
      return '✌️ Cancelar'
    default:
      return 'Buscando...'
  }
})

const cursorIcon = computed(() => {
  if (props.currentGesture === 'FIST') return '✊'
  if (props.currentGesture === 'OPEN_HAND') return '🖐️'
  if (props.currentGesture === 'CANCEL') return '✌️'
  return '☝️'
})

const distanceLabel = computed(() => {
  if (props.handDistanceEstimate === 'optimal') return 'Distancia OK'
  if (props.handDistanceEstimate === 'too_close') return 'Aléjate un poco'
  if (props.handDistanceEstimate === 'too_far') return 'Acércate un poco'
  return ''
})

function onSensInput(e: Event) {
  emit('update-sensitivity', Number((e.target as HTMLInputElement).value))
}
</script>

<style scoped>
.hand-hud {
  position: absolute;
  bottom: 14px;
  left: 14px;
  width: 268px;
  background: rgba(9, 14, 28, 0.93);
  border: 1px solid rgba(56, 189, 248, 0.5);
  border-radius: 13px;
  padding: 10px;
  z-index: 35;
  color: #f8fafc;
  font-family: system-ui, -apple-system, sans-serif;
}

.video-box {
  position: relative;
  width: 100%;
  height: 158px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #38bdf8;
}

.webcam-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1);
}

.skeleton-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.quality-pill {
  position: absolute;
  top: 6px;
  left: 6px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 700;
  background: rgba(239, 68, 68, 0.8);
}

.quality-pill.ok {
  background: rgba(16, 185, 129, 0.85);
}

.hud-meta {
  margin-top: 8px;
  font-size: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}

.gesture-val {
  color: #38bdf8;
}

.gold {
  color: #fbbf24;
}

.dist-chip {
  font-size: 0.68rem;
  color: #6ee7b7;
}

.slider-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.slider-row input {
  width: 100%;
}

.hand-actions {
  display: flex;
  gap: 6px;
}

.mini-btn {
  flex: 1;
  padding: 5px 7px;
  border-radius: 7px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.72rem;
  cursor: pointer;
}

.mini-btn.danger {
  border-color: rgba(239, 68, 68, 0.55);
  color: #fca5a5;
}

.tip {
  margin: 2px 0 0;
  font-size: 0.68rem;
  color: #94a3b8;
  text-align: center;
}

.ar-hud {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  width: min(94vw, 440px);
  background: rgba(9, 14, 28, 0.94);
  border: 1px solid #10b981;
  border-radius: 14px;
  padding: 12px;
  z-index: 45;
  color: #f8fafc;
  font-family: system-ui, sans-serif;
}

.ar-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ar-status {
  margin: 6px 0 8px;
  font-size: 0.78rem;
  color: #a7f3d0;
}

.ar-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.hand-cursor {
  position: fixed;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid #38bdf8;
  background: rgba(56, 189, 248, 0.25);
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 200;
  transition: transform 0.08s ease;
}

.hand-cursor.fist {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.5);
  transform: translate(-50%, -50%) scale(0.88);
  box-shadow: 0 0 18px #f59e0b;
}

.hand-cursor.open_hand {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.4);
}

.hand-cursor.cancel {
  border-color: #ef4444;
  background: rgba(239, 68, 68, 0.45);
}
</style>
