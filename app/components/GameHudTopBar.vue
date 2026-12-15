<!-- app/components/GameHudTopBar.vue -->
<template>
  <header class="hud-bar">
    <div class="brand-cluster">
      <button class="hud-btn btn-gold" title="Menú Principal (Esc)" @click="emit('open-menu')">
        🏠 Menú
      </button>
      <span class="turn-pill" :class="turn === 'w' ? 'white-turn' : 'black-turn'">
        {{ turn === 'w' ? '♔ Blancas' : '♚ Negras' }}
      </span>
      <span v-if="inCheck && !isGameOver" class="alert-pill check">¡JAQUE!</span>
      <span v-if="isGameOver" class="alert-pill over">FIN</span>
      <span class="mode-badge">{{ modeLabel }}</span>
      <span v-if="aiThinking" class="thinking-badge">⏳ Stockfish calculando...</span>
    </div>

    <div class="controls-cluster">
      <select
        class="hud-select"
        :value="cameraPreset"
        title="Perspectiva de Cámara (Teclas 1-6)"
        @change="onCameraChange"
      >
        <option value="classic">🎥 Clásica</option>
        <option value="top">⬇️ Superior</option>
        <option value="cinematic">🎬 Cinematográfica</option>
        <option value="side">↔️ Lateral</option>
        <option value="free">🧭 Libre</option>
        <option value="follow">🎯 Seguir Pieza</option>
      </select>

      <button class="hud-btn" title="Restaurar Cámara (R)" @click="emit('reset-camera')">
        🎯
      </button>
      <button class="hud-btn" title="Voltear Tablero (F)" @click="emit('flip-board')">
        ↕️
      </button>

      <button
        class="hud-btn"
        :class="{ active: isCameraActive }"
        title="Control por Gestos MediaPipe"
        @click="emit('toggle-hands')"
      >
        ✋ {{ isCameraActive ? 'Manos ON' : 'Manos' }}
      </button>

      <button
        class="hud-btn"
        :class="{ active: isArActive || isTabletopFallback }"
        title="Realidad Aumentada WebXR / Sobremesa 3D"
        @click="emit('toggle-ar')"
      >
        🥽 {{ isArActive ? 'Salir AR' : isArSupported ? 'AR' : '3D Mesa' }}
      </button>

      <button
        class="hud-btn"
        :class="{ active: showAnalysis }"
        title="Panel de Evaluación y Análisis Stockfish 18"
        @click="emit('toggle-analysis')"
      >
        🧠 Análisis
      </button>

      <button class="hud-btn" title="Entrenador y Puzzles" @click="emit('open-trainer')">
        🧩 Puzzles
      </button>

      <button class="hud-btn" title="Lobby Multijugador Online" @click="emit('open-multiplayer')">
        🌐 Online
      </button>

      <button class="hud-btn" title="Perfil, Estadísticas y Logros" @click="emit('open-profile')">
        🏆
      </button>

      <button
        class="hud-btn"
        :class="{ active: showScoresheet }"
        title="Planilla Oficial de Movimientos"
        @click="emit('toggle-scoresheet')"
      >
        📋
      </button>

      <button class="hud-btn" title="Silenciar / Activar Audio (M)" @click="emit('toggle-mute')">
        {{ muted ? '🔇' : '🔊' }}
      </button>

      <button class="hud-btn" title="Configuración" @click="emit('open-settings')">
        ⚙️
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { CameraPreset, PieceColor } from '../../shared/chess/types'

defineProps<{
  turn: PieceColor
  inCheck: boolean
  isGameOver: boolean
  modeLabel: string
  aiThinking: boolean
  cameraPreset: CameraPreset
  isCameraActive: boolean
  isArSupported: boolean
  isArActive: boolean
  isTabletopFallback: boolean
  showAnalysis: boolean
  showScoresheet: boolean
  muted: boolean
}>()

const emit = defineEmits<{
  (e: 'open-menu'): void
  (e: 'camera-preset', preset: CameraPreset): void
  (e: 'reset-camera'): void
  (e: 'flip-board'): void
  (e: 'toggle-hands'): void
  (e: 'toggle-ar'): void
  (e: 'toggle-analysis'): void
  (e: 'open-trainer'): void
  (e: 'open-multiplayer'): void
  (e: 'open-profile'): void
  (e: 'toggle-scoresheet'): void
  (e: 'toggle-mute'): void
  (e: 'open-settings'): void
}>()

function onCameraChange(e: Event) {
  emit('camera-preset', (e.target as HTMLSelectElement).value as CameraPreset)
}
</script>

<style scoped>
.hud-bar {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(9, 14, 28, 0.88);
  border: 1px solid rgba(245, 158, 11, 0.42);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  z-index: 40;
  font-family: system-ui, -apple-system, sans-serif;
}

.brand-cluster,
.controls-cluster {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.turn-pill {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 700;
}

.white-turn {
  background: rgba(16, 185, 129, 0.2);
  border: 1px solid #10b981;
  color: #6ee7b7;
}

.black-turn {
  background: rgba(245, 158, 11, 0.2);
  border: 1px solid #f59e0b;
  color: #fde68a;
}

.alert-pill {
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 800;
}

.alert-pill.check {
  background: rgba(239, 68, 68, 0.25);
  border: 1px solid #ef4444;
  color: #fca5a5;
}

.alert-pill.over {
  background: rgba(168, 85, 247, 0.25);
  border: 1px solid #a855f7;
  color: #e9d5ff;
}

.mode-badge {
  font-size: 0.76rem;
  color: #93c5fd;
  font-weight: 600;
}

.thinking-badge {
  font-size: 0.74rem;
  color: #fbbf24;
  animation: pulse 1.2s infinite;
}

.hud-btn,
.hud-select {
  padding: 6px 9px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: rgba(15, 23, 42, 0.92);
  color: #f8fafc;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.hud-btn:hover {
  border-color: #fbbf24;
}

.hud-btn.active {
  background: rgba(245, 158, 11, 0.24);
  border-color: #fbbf24;
  color: #fde68a;
}

.btn-gold {
  background: rgba(217, 119, 6, 0.26);
  border-color: #f59e0b;
  color: #fde68a;
}

@keyframes pulse {
  50% {
    opacity: 0.45;
  }
}
</style>
