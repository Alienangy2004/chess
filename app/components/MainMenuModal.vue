<!-- app/components/MainMenuModal.vue -->
<template>
  <div class="menu-overlay">
    <div class="menu-shell">
      <div class="hero-header">
        <div class="title-wrap">
          <span class="hero-bolt">⚡</span>
          <div>
            <h1>HARRY POTTER 3D CHESS</h1>
            <p class="subtitle">Stockfish 18 • Gestos MediaPipe • WebXR AR • Multijugador Real</p>
          </div>
        </div>
        <button v-if="canResume" class="btn-resume" @click="emit('close')">
          ▶ Volver al Tablero
        </button>
      </div>

      <!-- Perfil / Cuenta -->
      <div class="account-strip">
        <div>
          <p class="account-name">
            {{ user ? `🧙 ${user.username}` : '👤 Jugando como Invitado' }}
          </p>
          <p class="account-meta">
            ELO {{ stats.elo }} • Nivel {{ stats.nivel }} ({{ stats.rango }}) • {{ stats.wins }}V /
            {{ stats.losses }}D / {{ stats.draws }}E
          </p>
        </div>
        <div class="account-actions">
          <button class="btn-sm btn-gold" @click="emit('open-profile')">🏆 Perfil y Logros</button>
          <button v-if="!user" class="btn-sm btn-outline" @click="emit('open-auth')">
            🔐 Iniciar Sesión
          </button>
          <button v-else class="btn-sm btn-outline" @click="emit('logout')">Salir</button>
        </div>
      </div>

      <!-- Reto diario -->
      <div class="daily-banner">
        <div>
          <strong>✨ {{ stats.dailyChallenge.title }}</strong>
          <span> — {{ stats.dailyChallenge.description }}</span>
        </div>
        <span class="daily-badge" :class="{ done: stats.dailyProgress.completed }">
          {{
            stats.dailyProgress.completed
              ? 'Completado ✓'
              : `${stats.dailyProgress.count}/${stats.dailyChallenge.target} (+${stats.dailyChallenge.xpReward} XP)`
          }}
        </span>
      </div>

      <!-- Configuración rápida de partida -->
      <div class="config-grid">
        <div class="field">
          <label>Control de Tiempo</label>
          <select v-model.number="localTimeControl">
            <option :value="180">⚡ Bullet — 3 Minutos</option>
            <option :value="300">🔥 Blitz — 5 Minutos</option>
            <option :value="600">♟️ Estándar — 10 Minutos</option>
            <option :value="900">🏰 Rápido — 15 Minutos</option>
          </select>
        </div>

        <div class="field">
          <label>Oponente IA (Stockfish 18)</label>
          <select v-model="localAiProfile">
            <option v-for="prof in aiProfilesList" :key="prof.id" :value="prof.id">
              {{ prof.label }} (ELO ~{{ prof.elo }})
            </option>
          </select>
        </div>

        <div class="field">
          <label>Tu Color vs IA</label>
          <select v-model="localPlayerColor">
            <option value="w">♔ Blancas (mueves primero)</option>
            <option value="b">♚ Negras (respondes)</option>
          </select>
        </div>

        <div class="field">
          <label>Escenario Mágico</label>
          <select :value="settings.scenario" @change="onScenarioChange">
            <option v-for="sc in scenariosList" :key="sc.id" :value="sc.id">
              {{ sc.name }}{{ isScenarioUnlocked(sc.id) ? '' : ' 🔒' }}
            </option>
          </select>
        </div>

        <div class="field">
          <label>Clima 3D</label>
          <select :value="settings.weather" @change="onWeatherChange">
            <option value="snow">❄️ Nieve en Hogwarts</option>
            <option value="rain">🌧️ Lluvia Nocturna</option>
            <option value="embers">🔥 Brasas del Gran Comedor</option>
            <option value="fireflies">✨ Luciérnagas del Bosque</option>
            <option value="clear">🌌 Cielo Despejado</option>
          </select>
        </div>

        <div class="field">
          <label>Ciclo Horario</label>
          <select :value="settings.timeOfDay" @change="onTimeOfDayChange">
            <option value="midnight">🌙 Medianoche Mágica</option>
            <option value="sunset">🌇 Atardecer Dorado</option>
            <option value="daylight">☀️ Mediodía Luminoso</option>
          </select>
        </div>
      </div>

      <!-- Botones principales de modo -->
      <div class="modes-grid">
        <button class="mode-card bot" @click="startBot">
          <span class="mode-icon">🤖</span>
          <div>
            <strong>Jugar vs Stockfish 18 IA</strong>
            <small>{{ selectedAiDescription }}</small>
          </div>
        </button>

        <button class="mode-card online" @click="emit('open-multiplayer')">
          <span class="mode-icon">🌐</span>
          <div>
            <strong>Multijugador Online Real</strong>
            <small>Salas públicas/privadas, código, matchmaking y espectadores</small>
          </div>
        </button>

        <button class="mode-card trainer" @click="emit('open-trainer')">
          <span class="mode-icon">🧩</span>
          <div>
            <strong>Entrenador Inteligente y Puzzles</strong>
            <small>Mates en 1, 2 y 3 verificados + tácticas y consejos IA</small>
          </div>
        </button>

        <button class="mode-card local" @click="startLocal">
          <span class="mode-icon">⚔️</span>
          <div>
            <strong>Duelo Local (2 Jugadores)</strong>
            <small>Mismo tablero 3D con ratón, teclado, táctil o gestos</small>
          </div>
        </button>
      </div>

      <div class="footer-actions">
        <button class="btn-sm btn-outline" @click="emit('open-settings')">
          ⚙️ Gráficos, Audio y Gestos
        </button>
        <span class="engine-badge">Motor: {{ engineName }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { AI_PROFILES } from '../core/AIManager'
import { SCENARIOS } from '../core/SettingsManager'
import type { ComputedStatsSnapshot } from '../core/StatisticsManager'
import type {
  AIProfileId,
  PieceColor,
  ScenarioId,
  TimeOfDay,
  UserProfile,
  UserSettings,
  WeatherType
} from '../../shared/chess/types'

const props = defineProps<{
  user: UserProfile | null
  stats: ComputedStatsSnapshot
  settings: UserSettings
  engineName: string
  canResume: boolean
}>()

const emit = defineEmits<{
  (e: 'start-bot', payload: { timeControlSeconds: number; aiProfile: AIProfileId; playerColor: PieceColor }): void
  (e: 'start-local', payload: { timeControlSeconds: number }): void
  (e: 'open-multiplayer'): void
  (e: 'open-trainer'): void
  (e: 'open-profile'): void
  (e: 'open-settings'): void
  (e: 'open-auth'): void
  (e: 'logout'): void
  (e: 'update-settings', patch: Partial<UserSettings>): void
  (e: 'close'): void
}>()

const localTimeControl = ref(600)
const localAiProfile = ref<AIProfileId>('equilibrado')
const localPlayerColor = ref<PieceColor>('w')

const aiProfilesList = Object.values(AI_PROFILES)
const scenariosList = Object.values(SCENARIOS)

const selectedAiDescription = computed(() => AI_PROFILES[localAiProfile.value].description)

function isScenarioUnlocked(id: ScenarioId) {
  return props.stats.unlockedScenarios.includes(id)
}

function onScenarioChange(e: Event) {
  const val = (e.target as HTMLSelectElement).value as ScenarioId
  emit('update-settings', {
    scenario: val,
    weather: SCENARIOS[val].defaultWeather,
    timeOfDay: SCENARIOS[val].defaultTimeOfDay
  })
}

function onWeatherChange(e: Event) {
  emit('update-settings', { weather: (e.target as HTMLSelectElement).value as WeatherType })
}

function onTimeOfDayChange(e: Event) {
  emit('update-settings', { timeOfDay: (e.target as HTMLSelectElement).value as TimeOfDay })
}

function startBot() {
  emit('start-bot', {
    timeControlSeconds: localTimeControl.value,
    aiProfile: localAiProfile.value,
    playerColor: localPlayerColor.value
  })
}

function startLocal() {
  emit('start-local', { timeControlSeconds: localTimeControl.value })
}
</script>

<style scoped>
.menu-overlay {
  position: fixed;
  inset: 0;
  background: radial-gradient(circle at top, rgba(15, 23, 42, 0.88), rgba(2, 6, 23, 0.94));
  backdrop-filter: blur(10px);
  z-index: 150;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  overflow-y: auto;
}

.menu-shell {
  width: 100%;
  max-width: 780px;
  max-height: 94vh;
  overflow-y: auto;
  background: linear-gradient(165deg, rgba(15, 23, 42, 0.96), rgba(7, 11, 24, 0.98));
  border: 1px solid rgba(245, 158, 11, 0.55);
  border-radius: 20px;
  padding: 24px;
  color: #f8fafc;
  box-shadow: 0 30px 70px rgba(0, 0, 0, 0.85);
  font-family: system-ui, -apple-system, sans-serif;
}

.hero-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.hero-bolt {
  font-size: 2rem;
}

.hero-header h1 {
  margin: 0;
  font-size: 1.45rem;
  color: #fbbf24;
  letter-spacing: 0.6px;
}

.subtitle {
  margin: 2px 0 0;
  font-size: 0.8rem;
  color: #94a3b8;
}

.btn-resume {
  padding: 9px 14px;
  border-radius: 10px;
  border: 1px solid #10b981;
  background: rgba(16, 185, 129, 0.18);
  color: #6ee7b7;
  font-weight: 700;
  cursor: pointer;
}

.account-strip {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  background: rgba(30, 41, 59, 0.65);
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 12px;
}

.account-name {
  margin: 0;
  font-weight: 700;
  font-size: 0.96rem;
}

.account-meta {
  margin: 3px 0 0;
  font-size: 0.78rem;
  color: #cbd5e1;
}

.account-actions {
  display: flex;
  gap: 8px;
}

.daily-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 9px 14px;
  border-radius: 10px;
  background: rgba(217, 119, 6, 0.12);
  border: 1px solid rgba(251, 191, 36, 0.35);
  font-size: 0.8rem;
  margin-bottom: 16px;
}

.daily-badge {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.22);
  color: #fde68a;
  font-weight: 700;
}

.daily-badge.done {
  background: rgba(16, 185, 129, 0.25);
  color: #6ee7b7;
}

.config-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 11px;
  margin-bottom: 18px;
}

.field label {
  display: block;
  font-size: 0.76rem;
  color: #94a3b8;
  margin-bottom: 4px;
}

.field select {
  width: 100%;
  padding: 9px 10px;
  border-radius: 9px;
  border: 1px solid #334155;
  background: #172033;
  color: #f8fafc;
  font-size: 0.85rem;
}

.modes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 11px;
}

.mode-card {
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  padding: 14px;
  border-radius: 13px;
  border: 1px solid transparent;
  color: #fff;
  cursor: pointer;
  transition: transform 0.15s, filter 0.15s;
}

.mode-card:hover {
  transform: translateY(-2px);
  filter: brightness(1.1);
}

.mode-icon {
  font-size: 1.75rem;
}

.mode-card strong {
  display: block;
  font-size: 0.96rem;
}

.mode-card small {
  display: block;
  font-size: 0.75rem;
  opacity: 0.9;
  margin-top: 2px;
}

.mode-card.bot {
  background: linear-gradient(135deg, #d97706, #92400e);
  border-color: rgba(251, 191, 36, 0.5);
}

.mode-card.online {
  background: linear-gradient(135deg, #2563eb, #1e40af);
  border-color: rgba(96, 165, 250, 0.5);
}

.mode-card.trainer {
  background: linear-gradient(135deg, #059669, #065f46);
  border-color: rgba(52, 211, 153, 0.5);
}

.mode-card.local {
  background: linear-gradient(135deg, #475569, #1e293b);
  border-color: rgba(148, 163, 184, 0.4);
}

.footer-actions {
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.engine-badge {
  font-size: 0.76rem;
  color: #94a3b8;
}

.btn-sm {
  padding: 7px 12px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}

.btn-gold {
  border: 1px solid #f59e0b;
  background: rgba(217, 119, 6, 0.25);
  color: #fde68a;
}

.btn-outline {
  border: 1px solid #475569;
  background: rgba(15, 23, 42, 0.8);
  color: #e2e8f0;
}
</style>
