<!-- app/components/SettingsModal.vue -->
<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <div class="settings-card">
      <div class="header">
        <h2>⚙️ Configuración del Juego</h2>
        <button class="close-x" @click="emit('close')">×</button>
      </div>

      <div class="sections">
        <!-- Gráficos y Rendimiento -->
        <section class="sec">
          <h3>🖥️ Gráficos y Rendimiento 3D</h3>
          <div class="grid">
            <div class="field">
              <label>Calidad Gráfica</label>
              <select :value="settings.quality" @change="patch('quality', ($event.target as HTMLSelectElement).value)">
                <option value="low">Baja (LOD ligero, sin sombras)</option>
                <option value="medium">Media (LOD + sombras 1024)</option>
                <option value="high">Alta (PBR + sombras 2048)</option>
                <option value="ultra">Ultra (PBR + sombras 4096 + partículas extra)</option>
              </select>
            </div>
            <div class="field">
              <label>Velocidad de Animaciones ({{ settings.animationSpeed.toFixed(1) }}x)</label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                :value="settings.animationSpeed"
                @input="patch('animationSpeed', Number(($event.target as HTMLInputElement).value))"
              />
            </div>
          </div>

          <div class="toggles">
            <label>
              <input
                type="checkbox"
                :checked="settings.performanceMode"
                @change="patch('performanceMode', ($event.target as HTMLInputElement).checked)"
              />
              Modo Rendimiento (equipos con recursos limitados)
            </label>
            <label>
              <input
                type="checkbox"
                :checked="settings.holographicMode"
                @change="patch('holographicMode', ($event.target as HTMLInputElement).checked)"
              />
              Shader Holográfico GLSL en piezas
            </label>
            <label>
              <input
                type="checkbox"
                :checked="settings.reducedMotion"
                @change="patch('reducedMotion', ($event.target as HTMLInputElement).checked)"
              />
              Movimiento reducido (animaciones instantáneas)
            </label>
            <label>
              <input
                type="checkbox"
                :checked="settings.showCoordinates"
                @change="patch('showCoordinates', ($event.target as HTMLInputElement).checked)"
              />
              Mostrar coordenadas A-H / 1-8 en el tablero
            </label>
            <label>
              <input
                type="checkbox"
                :checked="settings.autoPromoteQueen"
                @change="patch('autoPromoteQueen', ($event.target as HTMLInputElement).checked)"
              />
              Auto-promover peón a Reina sin preguntar
            </label>
          </div>
        </section>

        <!-- Escenario y Estilo -->
        <section class="sec">
          <h3>🏰 Escenario y Estética</h3>
          <div class="grid">
            <div class="field">
              <label>Escenario Mágico</label>
              <select :value="settings.scenario" @change="patch('scenario', ($event.target as HTMLSelectElement).value)">
                <option v-for="sc in scenariosList" :key="sc.id" :value="sc.id">{{ sc.name }}</option>
              </select>
            </div>
            <div class="field">
              <label>Estilo de Piezas</label>
              <select :value="settings.pieceSkin" @change="patch('pieceSkin', ($event.target as HTMLSelectElement).value)">
                <option v-for="sk in skinsList" :key="sk.id" :value="sk.id">{{ sk.name }}</option>
              </select>
            </div>
            <div class="field">
              <label>Clima</label>
              <select :value="settings.weather" @change="patch('weather', ($event.target as HTMLSelectElement).value)">
                <option value="snow">Nieve</option>
                <option value="rain">Lluvia</option>
                <option value="embers">Brasas</option>
                <option value="fireflies">Luciérnagas</option>
                <option value="clear">Despejado</option>
              </select>
            </div>
            <div class="field">
              <label>Ciclo Horario</label>
              <select :value="settings.timeOfDay" @change="patch('timeOfDay', ($event.target as HTMLSelectElement).value)">
                <option value="midnight">Medianoche</option>
                <option value="sunset">Atardecer</option>
                <option value="daylight">Mediodía</option>
              </select>
            </div>
          </div>
          <button class="btn-sm" @click="emit('rotate-pieces')">🔄 Rotar orientación de piezas 90°</button>
        </section>

        <!-- Audio -->
        <section class="sec">
          <h3>🔊 Mezclador de Audio</h3>
          <div class="grid">
            <div class="field">
              <label>Volumen Maestro ({{ Math.round(settings.masterVolume * 100) }}%)</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="settings.masterVolume"
                @input="patch('masterVolume', Number(($event.target as HTMLInputElement).value))"
              />
            </div>
            <div class="field">
              <label>Música Ambiental ({{ Math.round(settings.musicVolume * 100) }}%)</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="settings.musicVolume"
                @input="patch('musicVolume', Number(($event.target as HTMLInputElement).value))"
              />
            </div>
            <div class="field">
              <label>Efectos de Sonido ({{ Math.round(settings.sfxVolume * 100) }}%)</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="settings.sfxVolume"
                @input="patch('sfxVolume', Number(($event.target as HTMLInputElement).value))"
              />
            </div>
          </div>
          <div class="toggles">
            <label>
              <input
                type="checkbox"
                :checked="settings.muted"
                @change="patch('muted', ($event.target as HTMLInputElement).checked)"
              />
              Silenciar todo el audio
            </label>
            <label>
              <input
                type="checkbox"
                :checked="settings.voiceEnabled"
                @change="patch('voiceEnabled', ($event.target as HTMLInputElement).checked)"
              />
              Narrador por voz (Web Speech API)
            </label>
          </div>
        </section>

        <!-- Calibración MediaPipe -->
        <section class="sec">
          <h3>✋ Calibración de Gestos (MediaPipe)</h3>
          <div class="grid">
            <div class="field">
              <label>Mano Dominante</label>
              <select :value="settings.dominantHand" @change="patch('dominantHand', ($event.target as HTMLSelectElement).value)">
                <option value="right">Mano Derecha</option>
                <option value="left">Mano Izquierda</option>
              </select>
            </div>
            <div class="field">
              <label>Sensibilidad ({{ settings.handSensitivity.toFixed(2) }}x)</label>
              <input
                type="range"
                min="0.8"
                max="2.2"
                step="0.05"
                :value="settings.handSensitivity"
                @input="patch('handSensitivity', Number(($event.target as HTMLInputElement).value))"
              />
            </div>
            <div class="field">
              <label>Precisión Mínima ({{ Math.round(settings.handMinConfidence * 100) }}%)</label>
              <input
                type="range"
                min="0.3"
                max="0.9"
                step="0.05"
                :value="settings.handMinConfidence"
                @input="patch('handMinConfidence', Number(($event.target as HTMLInputElement).value))"
              />
            </div>
            <div class="field">
              <label>Estabilidad de Gesto ({{ settings.handHoldFrames }} frames)</label>
              <input
                type="range"
                min="2"
                max="8"
                step="1"
                :value="settings.handHoldFrames"
                @input="patch('handHoldFrames', Number(($event.target as HTMLInputElement).value))"
              />
            </div>
          </div>
        </section>

        <!-- Atajos de teclado -->
        <section class="sec">
          <h3>⌨️ Controles de Teclado y Ratón</h3>
          <p class="shortcuts">
            <code>1-6</code> Cambiar cámara • <code>R</code> Restaurar cámara • <code>F</code> Voltear tablero •
            <code>Flechas</code> Orbitar • <code>+ / -</code> Zoom • <code>Z</code> Deshacer •
            <code>H</code> Pista Stockfish • <code>M</code> Silenciar • <code>Esc</code> Menú
          </p>
        </section>
      </div>

      <div class="footer">
        <button class="btn-sm" @click="emit('reset-defaults')">Restaurar Predeterminados</button>
        <button class="btn-gold" @click="emit('close')">Guardar y Cerrar</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { PIECE_SKINS, SCENARIOS } from '../core/SettingsManager'
import type { UserSettings } from '../../shared/chess/types'

defineProps<{
  settings: UserSettings
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'update-settings', patch: Partial<UserSettings>): void
  (e: 'reset-defaults'): void
  (e: 'rotate-pieces'): void
}>()

const scenariosList = Object.values(SCENARIOS)
const skinsList = Object.values(PIECE_SKINS)

function patch<K extends keyof UserSettings>(key: K, value: unknown) {
  emit('update-settings', { [key]: value } as Partial<UserSettings>)
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.85);
  backdrop-filter: blur(8px);
  z-index: 240;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.settings-card {
  width: 100%;
  max-width: 720px;
  max-height: 90vh;
  overflow-y: auto;
  background: #0f172a;
  border: 1px solid rgba(251, 191, 36, 0.5);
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
  align-items: center;
}

.header h2 {
  margin: 0;
  color: #fbbf24;
  font-size: 1.25rem;
}

.close-x {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.6rem;
  cursor: pointer;
}

.sections {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sec {
  background: rgba(30, 41, 59, 0.65);
  border: 1px solid #334155;
  border-radius: 12px;
  padding: 12px 14px;
}

.sec h3 {
  margin: 0 0 10px;
  font-size: 0.94rem;
  color: #fde68a;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 10px;
}

.field label {
  display: block;
  font-size: 0.76rem;
  color: #94a3b8;
  margin-bottom: 4px;
}

.field select,
.field input[type='range'] {
  width: 100%;
  box-sizing: border-box;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid #475569;
  background: #0f172a;
  color: #f8fafc;
}

.toggles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 7px;
  margin-top: 10px;
  font-size: 0.8rem;
  color: #e2e8f0;
}

.toggles label {
  display: flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
}

.shortcuts {
  margin: 0;
  font-size: 0.8rem;
  color: #cbd5e1;
  line-height: 1.7;
}

.shortcuts code {
  padding: 2px 6px;
  border-radius: 5px;
  background: #0f172a;
  border: 1px solid #475569;
  color: #fbbf24;
}

.footer {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.btn-sm {
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #475569;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.8rem;
  cursor: pointer;
}

.btn-gold {
  padding: 9px 16px;
  border-radius: 9px;
  border: none;
  background: #d97706;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}
</style>
