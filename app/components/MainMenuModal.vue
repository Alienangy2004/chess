<!-- app/components/MainMenuModal.vue -->
<!-- Menú principal cinematográfico estilo películas de Harry Potter con partículas mágicas, estela de varita y música intro -->
<template>
  <div class="hp-menu-overlay" @pointermove="onPointerMove">
    <!-- Fondo cinematográfico con zoom lento Ken Burns -->
    <div class="cinema-backdrop" :style="backdropStyle"></div>
    <div class="cinema-mist"></div>
    <div class="cinema-vignette"></div>

    <!-- Lienzo de chispas doradas flotantes y estela mágica de varita -->
    <canvas ref="magicCanvas" class="magic-canvas"></canvas>

    <!-- Contenedor estilo grimorio / cartel cinematográfico de Hogwarts -->
    <div class="grimoire-shell">
      <!-- Filigranas doradas en las 4 esquinas -->
      <span class="corner tl" aria-hidden="true"></span>
      <span class="corner tr" aria-hidden="true"></span>
      <span class="corner bl" aria-hidden="true"></span>
      <span class="corner br" aria-hidden="true"></span>

      <!-- Barra superior: Música de Intro + Tutorial + Volver al tablero -->
      <div class="top-enchant-bar">
        <div class="top-left-pills">
          <button
            class="intro-audio-pill"
            :class="{ playing: menuIntroPlaying, blocked: menuIntroBlocked }"
            @click="emit('toggle-intro-audio')"
          >
            <span v-if="menuIntroPlaying" class="eq-bars" aria-hidden="true">
              <i></i><i></i><i></i>
            </span>
            <span v-else>🎵</span>
            <span>
              {{
                muted
                  ? 'Audio Silenciado (Activar Intro)'
                  : menuIntroPlaying
                    ? 'Tema Mágico Sonando'
                    : 'Activar Música de Intro'
              }}
            </span>
          </button>

          <button class="intro-audio-pill" @click="emit('open-tutorial')">
            📖 <span>Ver Tutorial</span>
          </button>
        </div>

        <button v-if="canResume" class="btn-resume-magic" @click="emit('close')">
          ✦ Volver al Tablero
        </button>
      </div>

      <!-- Encabezado Cinematográfico Estilo Películas -->
      <header class="hp-hero">
        <div class="crest-halo" aria-hidden="true">
          <svg viewBox="0 0 64 64" class="crest-svg">
            <path
              d="M32 4 L54 14 V32 C54 46 44 56 32 60 C20 56 10 46 10 32 V14 Z"
              fill="rgba(180, 83, 9, 0.22)"
              stroke="#f5c556"
              stroke-width="2"
            />
            <path
              d="M35 12 L22 33 H32 L28 52 L43 29 H33 Z"
              fill="#fde68a"
              stroke="#d97706"
              stroke-width="1.2"
            />
          </svg>
        </div>
        <p class="hero-eyebrow">✦ EL GRAN SALÓN DEL TABLERO ENCANTADO ✦</p>
        <h1 class="hp-title">HARRY POTTER</h1>
        <div class="hp-subtitle-row">
          <span class="ornament-line"></span>
          <span class="hp-subtitle">AJEDREZ MÁGICO 3D</span>
          <span class="ornament-line"></span>
        </div>
        <p class="hero-tagline">
          Stockfish 18 • Visión Gestual MediaPipe • WebXR AR • Multijugador en Vivo
        </p>
      </header>

      <!-- Pergamino de Perfil del Mago -->
      <section class="wizard-banner reveal-1">
        <div class="wizard-identity">
          <p class="wizard-name">
            {{ user ? `🧙 ${user.username}` : '🕯️ Invitado del Gran Comedor' }}
          </p>
          <p class="wizard-stats">
            ELO <strong>{{ stats.elo }}</strong> • Nivel <strong>{{ stats.nivel }}</strong>
            ({{ stats.rango }}) • {{ stats.wins }}V / {{ stats.losses }}D / {{ stats.draws }}E
          </p>
        </div>
        <div class="wizard-actions">
          <button class="rune-btn gold" @click="emit('open-profile')">🏆 Perfil y Logros</button>
          <button v-if="!user" class="rune-btn" @click="emit('open-auth')">
            🗝️ Iniciar Sesión
          </button>
          <button v-else class="rune-btn" @click="emit('logout')">Cerrar Sesión</button>
        </div>
      </section>

      <!-- Sello de Reto Diario -->
      <section class="daily-scroll reveal-2">
        <div class="daily-text">
          <span class="wax-dot" aria-hidden="true">✦</span>
          <strong>{{ stats.dailyChallenge.title }}:</strong>
          <span>{{ stats.dailyChallenge.description }}</span>
        </div>
        <span class="daily-seal" :class="{ completed: stats.dailyProgress.completed }">
          {{
            stats.dailyProgress.completed
              ? 'Completado ✓'
              : `${stats.dailyProgress.count}/${stats.dailyChallenge.target} (+${stats.dailyChallenge.xpReward} XP)`
          }}
        </span>
      </section>

      <!-- Configuración del Duelo Mágico -->
      <section class="enchant-config reveal-3">
        <div class="enchant-field">
          <label>⏳ Reloj de Arena</label>
          <select v-model.number="localTimeControl">
            <option :value="180">⚡ Bullet — 3 Minutos</option>
            <option :value="300">🔥 Blitz — 5 Minutos</option>
            <option :value="600">♟️ Estándar — 10 Minutos</option>
            <option :value="900">🏰 Rápido — 15 Minutos</option>
          </select>
        </div>

        <div class="enchant-field">
          <label>🦉 Rival IA (Stockfish 18)</label>
          <select v-model="localAiProfile">
            <option v-for="prof in aiProfilesList" :key="prof.id" :value="prof.id">
              {{ prof.label }} (~{{ prof.elo }})
            </option>
          </select>
        </div>

        <div class="enchant-field">
          <label>⚔️ Bando vs IA</label>
          <select v-model="localPlayerColor">
            <option value="w">♔ Piezas Blancas</option>
            <option value="b">♚ Piezas Negras</option>
          </select>
        </div>

        <div class="enchant-field">
          <label>🏰 Escenario de Hogwarts</label>
          <select :value="settings.scenario" @change="onScenarioChange">
            <option v-for="sc in scenariosList" :key="sc.id" :value="sc.id">
              {{ sc.name }}{{ isScenarioUnlocked(sc.id) ? '' : ' 🔒' }}
            </option>
          </select>
        </div>

        <div class="enchant-field">
          <label>❄️ Clima Encantado</label>
          <select :value="settings.weather" @change="onWeatherChange">
            <option value="snow">❄️ Nieve sobre Hogwarts</option>
            <option value="rain">🌧️ Tormenta Nocturna</option>
            <option value="embers">🔥 Brasas del Gran Comedor</option>
            <option value="fireflies">✨ Luciérnagas del Bosque</option>
            <option value="clear">🌌 Noche Estrellada</option>
          </select>
        </div>

        <div class="enchant-field">
          <label>🌙 Ciclo Horario</label>
          <select :value="settings.timeOfDay" @change="onTimeOfDayChange">
            <option value="midnight">🌙 Medianoche Mágica</option>
            <option value="sunset">🌇 Atardecer Dorado</option>
            <option value="daylight">☀️ Mediodía en el Castillo</option>
          </select>
        </div>
      </section>

      <!-- 4 Portales de Juego inspirados en las Casas de Hogwarts -->
      <section class="portals-grid reveal-4">
        <button class="portal-card gryffindor" @click="startBot">
          <span class="portal-shine" aria-hidden="true"></span>
          <span class="portal-icon">🦁</span>
          <div class="portal-body">
            <strong>Duelo vs Stockfish 18 IA</strong>
            <small>{{ selectedAiDescription }}</small>
          </div>
          <span class="portal-arrow">✦</span>
        </button>

        <button class="portal-card ravenclaw" @click="emit('open-multiplayer')">
          <span class="portal-shine" aria-hidden="true"></span>
          <span class="portal-icon">🦅</span>
          <div class="portal-body">
            <strong>Multijugador Online</strong>
            <small>Salas con código, matchmaking y espectadores en vivo</small>
          </div>
          <span class="portal-arrow">✦</span>
        </button>

        <button class="portal-card slytherin" @click="emit('open-trainer')">
          <span class="portal-shine" aria-hidden="true"></span>
          <span class="portal-icon">🐍</span>
          <div class="portal-body">
            <strong>Entrenador y Puzzles</strong>
            <small>16 desafíos de Mate en 1, 2 y 3 validados por motor</small>
          </div>
          <span class="portal-arrow">✦</span>
        </button>

        <button class="portal-card hufflepuff" @click="startLocal">
          <span class="portal-shine" aria-hidden="true"></span>
          <span class="portal-icon">🦡</span>
          <div class="portal-body">
            <strong>Duelo Local (2 Magos)</strong>
            <small>Partida presencial con ratón, teclado, táctil o gestos</small>
          </div>
          <span class="portal-arrow">✦</span>
        </button>
      </section>

      <!-- Pie del Grimorio -->
      <footer class="grimoire-footer reveal-4">
        <button class="rune-btn" @click="emit('open-settings')">
          ⚙️ Gráficos, Audio, Escenarios y Gestos
        </button>
        <span class="engine-rune">⚡ Motor activo: {{ engineName }}</span>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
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
  menuIntroPlaying: boolean
  menuIntroBlocked: boolean
  muted: boolean
}>()

const emit = defineEmits<{
  (
    e: 'start-bot',
    payload: { timeControlSeconds: number; aiProfile: AIProfileId; playerColor: PieceColor }
  ): void
  (e: 'start-local', payload: { timeControlSeconds: number }): void
  (e: 'open-multiplayer'): void
  (e: 'open-trainer'): void
  (e: 'open-profile'): void
  (e: 'open-settings'): void
  (e: 'open-auth'): void
  (e: 'logout'): void
  (e: 'toggle-intro-audio'): void
  (e: 'open-tutorial'): void
  (e: 'update-settings', patch: Partial<UserSettings>): void
  (e: 'close'): void
}>()

const magicCanvas = ref<HTMLCanvasElement | null>(null)
const localTimeControl = ref(600)
const localAiProfile = ref<AIProfileId>('equilibrado')
const localPlayerColor = ref<PieceColor>('w')

const aiProfilesList = Object.values(AI_PROFILES)
const scenariosList = Object.values(SCENARIOS)

const selectedAiDescription = computed(() => AI_PROFILES[localAiProfile.value].description)

const backdropStyle = computed(() => {
  const sc = SCENARIOS[props.settings.scenario] ?? SCENARIOS.great_hall
  const img = sc.backgroundImage || '/gran_comedor.webp'
  return {
    backgroundImage: `url('${img}')`
  }
})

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

// ===== MOTOR DE PARTÍCULAS MÁGICAS DE HOGWARTS + ESTELA DE VARITA =====
interface AmbientSpark {
  x: number
  y: number
  vy: number
  vx: number
  r: number
  alpha: number
  phase: number
  gold: boolean
}

interface WandSpark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  r: number
}

let rafId: number | null = null
let ambientSparks: AmbientSpark[] = []
let wandSparks: WandSpark[] = []
let resizeCanvasFn: (() => void) | null = null
let lastTrailAt = 0

function onPointerMove(e: PointerEvent) {
  if (props.settings.reducedMotion) return
  const now = performance.now()
  if (now - lastTrailAt < 22) return
  lastTrailAt = now
  for (let i = 0; i < 2; i++) {
    wandSparks.push({
      x: e.clientX + (Math.random() - 0.5) * 10,
      y: e.clientY + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 0.7,
      vy: -0.4 - Math.random() * 0.9,
      life: 0,
      maxLife: 32 + Math.random() * 20,
      r: 1.3 + Math.random() * 2.1
    })
  }
  if (wandSparks.length > 90) {
    wandSparks.splice(0, wandSparks.length - 90)
  }
}

onMounted(() => {
  const canvas = magicCanvas.value
  if (!canvas || props.settings.reducedMotion) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const setupSize = () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  }
  resizeCanvasFn = setupSize
  setupSize()
  window.addEventListener('resize', setupSize)

  const count = props.settings.performanceMode ? 28 : 65
  ambientSparks = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.28,
    vy: -0.22 - Math.random() * 0.55,
    r: 1 + Math.random() * 2.4,
    alpha: 0.25 + Math.random() * 0.65,
    phase: Math.random() * Math.PI * 2,
    gold: Math.random() > 0.22
  }))

  let tick = 0
  const animate = () => {
    tick += 0.03
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Chispas doradas flotantes del Gran Comedor
    for (const s of ambientSparks) {
      s.x += s.vx + Math.sin(tick + s.phase) * 0.18
      s.y += s.vy
      if (s.y < -12) {
        s.y = canvas.height + 10
        s.x = Math.random() * canvas.width
      }
      if (s.x < -10) s.x = canvas.width + 10
      if (s.x > canvas.width + 10) s.x = -10

      const flicker = 0.55 + Math.sin(tick * 2.2 + s.phase) * 0.45
      const a = s.alpha * flicker
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fillStyle = s.gold ? `rgba(253, 224, 130, ${a})` : `rgba(147, 197, 253, ${a})`
      ctx.shadowColor = s.gold ? '#f59e0b' : '#38bdf8'
      ctx.shadowBlur = 10
      ctx.fill()
    }

    // Estela luminosa de varita al mover el puntero
    for (let i = wandSparks.length - 1; i >= 0; i--) {
      const p = wandSparks[i]!
      p.life++
      p.x += p.vx
      p.y += p.vy
      const ratio = 1 - p.life / p.maxLife
      if (ratio <= 0) {
        wandSparks.splice(i, 1)
        continue
      }
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r * ratio, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(254, 240, 138, ${ratio * 0.92})`
      ctx.shadowColor = '#fbbf24'
      ctx.shadowBlur = 12
      ctx.fill()
    }

    ctx.shadowBlur = 0
    rafId = requestAnimationFrame(animate)
  }

  rafId = requestAnimationFrame(animate)
})

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId)
  if (resizeCanvasFn) window.removeEventListener('resize', resizeCanvasFn)
})
</script>

<style scoped>
.hp-menu-overlay {
  position: fixed;
  inset: 0;
  z-index: 150;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  overflow-y: auto;
  background: #040712;
}

.cinema-backdrop {
  position: fixed;
  inset: -4%;
  background-size: cover;
  background-position: center;
  filter: saturate(0.85) brightness(0.42) contrast(1.12);
  animation: kenBurns 26s ease-in-out infinite alternate;
  pointer-events: none;
}

.cinema-mist {
  position: fixed;
  inset: 0;
  background:
    radial-gradient(ellipse at 22% 18%, rgba(217, 119, 6, 0.2), transparent 52%),
    radial-gradient(ellipse at 78% 82%, rgba(37, 99, 235, 0.16), transparent 55%),
    radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.08), transparent 62%);
  animation: mistPulse 9s ease-in-out infinite alternate;
  pointer-events: none;
}

.cinema-vignette {
  position: fixed;
  inset: 0;
  background: radial-gradient(circle at center, rgba(4, 7, 18, 0.18) 20%, rgba(2, 5, 14, 0.92) 100%);
  pointer-events: none;
}

.magic-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.grimoire-shell {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 820px;
  max-height: 94vh;
  overflow-y: auto;
  padding: 24px 28px 22px;
  border-radius: 18px;
  background: linear-gradient(170deg, rgba(13, 17, 32, 0.92) 0%, rgba(7, 10, 21, 0.96) 100%);
  border: 1.5px solid rgba(212, 162, 68, 0.65);
  box-shadow:
    0 0 0 1px rgba(253, 224, 130, 0.14) inset,
    0 0 42px rgba(217, 119, 6, 0.22),
    0 32px 80px rgba(0, 0, 0, 0.92);
  color: #f8f1df;
  backdrop-filter: blur(12px);
}

/* Filigranas doradas de las esquinas */
.corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border-color: #f5c556;
  border-style: solid;
  pointer-events: none;
  opacity: 0.85;
}
.corner.tl {
  top: 9px;
  left: 9px;
  border-width: 2px 0 0 2px;
  border-top-left-radius: 5px;
}
.corner.tr {
  top: 9px;
  right: 9px;
  border-width: 2px 2px 0 0;
  border-top-right-radius: 5px;
}
.corner.bl {
  bottom: 9px;
  left: 9px;
  border-width: 0 0 2px 2px;
  border-bottom-left-radius: 5px;
}
.corner.br {
  bottom: 9px;
  right: 9px;
  border-width: 0 2px 2px 0;
  border-bottom-right-radius: 5px;
}

.top-enchant-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.top-left-pills {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.intro-audio-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 13px;
  border-radius: 999px;
  border: 1px solid rgba(245, 197, 86, 0.45);
  background: rgba(20, 26, 44, 0.82);
  color: #f6dc9b;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
}

.intro-audio-pill:hover {
  border-color: #fde68a;
  box-shadow: 0 0 18px rgba(245, 197, 86, 0.35);
  transform: translateY(-1px);
}

.intro-audio-pill.playing {
  background: rgba(180, 83, 9, 0.28);
  border-color: #f5c556;
}

.intro-audio-pill.blocked {
  animation: goldenPulse 2s ease-in-out infinite;
}

.eq-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
}

.eq-bars i {
  display: block;
  width: 2.5px;
  background: #fde68a;
  border-radius: 2px;
  animation: eqBounce 0.9s ease-in-out infinite alternate;
}
.eq-bars i:nth-child(1) {
  height: 6px;
  animation-delay: 0s;
}
.eq-bars i:nth-child(2) {
  height: 12px;
  animation-delay: 0.2s;
}
.eq-bars i:nth-child(3) {
  height: 8px;
  animation-delay: 0.4s;
}

.btn-resume-magic {
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid #34d399;
  background: rgba(6, 78, 59, 0.45);
  color: #a7f3d0;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

/* Encabezado Cinematográfico */
.hp-hero {
  text-align: center;
  margin-bottom: 16px;
}

.crest-halo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  margin-bottom: 4px;
  filter: drop-shadow(0 0 14px rgba(245, 197, 86, 0.65));
  animation: floatCrest 4.2s ease-in-out infinite;
}

.crest-svg {
  width: 48px;
  height: 48px;
}

.hero-eyebrow {
  margin: 0;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.7rem;
  letter-spacing: 3px;
  color: #d6b66f;
  text-transform: uppercase;
}

.hp-title {
  margin: 4px 0 2px;
  font-family: 'Cinzel Decorative', 'MedievalSharp', Georgia, serif;
  font-size: clamp(1.9rem, 4.6vw, 2.95rem);
  font-weight: 900;
  letter-spacing: 3.5px;
  line-height: 1.08;
  background: linear-gradient(
    180deg,
    #fff7d6 0%,
    #f6c959 38%,
    #c68928 72%,
    #fde68a 100%
  );
  background-size: 200% auto;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 3px 18px rgba(245, 158, 11, 0.42));
  animation: goldShimmer 6s linear infinite;
}

.hp-subtitle-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 4px 0;
}

.ornament-line {
  width: 68px;
  height: 1px;
  background: linear-gradient(90deg, transparent, #d4a244, transparent);
}

.hp-subtitle {
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.94rem;
  font-weight: 700;
  letter-spacing: 4px;
  color: #fde68a;
}

.hero-tagline {
  margin: 4px 0 0;
  font-family: 'Crimson Text', Georgia, serif;
  font-style: italic;
  font-size: 0.92rem;
  color: #b7c2d6;
}

/* Pergamino de Cuenta */
.wizard-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 11px 15px;
  border-radius: 12px;
  background: linear-gradient(90deg, rgba(30, 24, 18, 0.72), rgba(18, 25, 44, 0.78));
  border: 1px solid rgba(212, 162, 68, 0.38);
  margin-bottom: 10px;
}

.wizard-name {
  margin: 0;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.94rem;
  font-weight: 700;
  color: #fef3c7;
}

.wizard-stats {
  margin: 2px 0 0;
  font-family: 'Crimson Text', Georgia, serif;
  font-size: 0.88rem;
  color: #cbd5e1;
}

.wizard-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.rune-btn {
  padding: 7px 13px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.42);
  background: rgba(15, 23, 42, 0.85);
  color: #efe7d5;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.rune-btn:hover {
  border-color: #f5c556;
  box-shadow: 0 0 14px rgba(245, 197, 86, 0.28);
}

.rune-btn.gold {
  background: linear-gradient(135deg, rgba(180, 83, 9, 0.45), rgba(120, 53, 15, 0.55));
  border-color: #f5c556;
  color: #fef3c7;
}

/* Sello de Reto Diario */
.daily-scroll {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 10px;
  background: rgba(120, 53, 15, 0.22);
  border: 1px solid rgba(245, 197, 86, 0.34);
  margin-bottom: 14px;
  font-family: 'Crimson Text', Georgia, serif;
  font-size: 0.92rem;
}

.daily-text {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  color: #f5e6c4;
}

.wax-dot {
  color: #fbbf24;
}

.daily-seal {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(153, 27, 27, 0.65);
  border: 1px solid rgba(248, 113, 113, 0.55);
  color: #fef3c7;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.7rem;
  font-weight: 700;
}

.daily-seal.completed {
  background: rgba(6, 95, 70, 0.65);
  border-color: #34d399;
  color: #a7f3d0;
}

/* Selectores encantados */
.enchant-config {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(215px, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.enchant-field label {
  display: block;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.71rem;
  letter-spacing: 0.5px;
  color: #d6b66f;
  margin-bottom: 4px;
}

.enchant-field select {
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid rgba(212, 162, 68, 0.38);
  background: rgba(15, 21, 38, 0.92);
  color: #f8f1df;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.83rem;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.enchant-field select:focus {
  outline: none;
  border-color: #f5c556;
  box-shadow: 0 0 12px rgba(245, 197, 86, 0.28);
}

/* 4 Portales inspirados en las Casas de Hogwarts */
.portals-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 11px;
}

.portal-card {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 13px;
  text-align: left;
  padding: 14px 16px;
  border-radius: 13px;
  border: 1px solid rgba(245, 197, 86, 0.45);
  color: #fff8e7;
  cursor: pointer;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s, border-color 0.25s;
}

.portal-card:hover {
  transform: translateY(-3px) scale(1.012);
  border-color: #fde68a;
}

.portal-shine {
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 20%, rgba(254, 243, 199, 0.22) 50%, transparent 80%);
  transform: translateX(-115%);
  transition: transform 0.65s ease;
  pointer-events: none;
}

.portal-card:hover .portal-shine {
  transform: translateX(115%);
}

.portal-icon {
  font-size: 1.8rem;
  filter: drop-shadow(0 0 10px rgba(253, 224, 130, 0.45));
}

.portal-body {
  flex: 1;
}

.portal-body strong {
  display: block;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.94rem;
  letter-spacing: 0.4px;
}

.portal-body small {
  display: block;
  margin-top: 2px;
  font-family: 'Crimson Text', Georgia, serif;
  font-size: 0.86rem;
  color: rgba(255, 248, 231, 0.88);
}

.portal-arrow {
  font-size: 1rem;
  color: #fde68a;
  opacity: 0.7;
  transition: transform 0.25s, opacity 0.25s;
}

.portal-card:hover .portal-arrow {
  transform: rotate(90deg) scale(1.25);
  opacity: 1;
}

.portal-card.gryffindor {
  background: linear-gradient(135deg, rgba(127, 29, 29, 0.92), rgba(180, 83, 9, 0.82));
  box-shadow: 0 8px 24px rgba(153, 27, 27, 0.35);
}
.portal-card.gryffindor:hover {
  box-shadow: 0 12px 32px rgba(217, 119, 6, 0.5);
}

.portal-card.ravenclaw {
  background: linear-gradient(135deg, rgba(23, 37, 84, 0.94), rgba(29, 78, 216, 0.72));
  box-shadow: 0 8px 24px rgba(30, 58, 138, 0.38);
}
.portal-card.ravenclaw:hover {
  box-shadow: 0 12px 32px rgba(59, 130, 246, 0.45);
}

.portal-card.slytherin {
  background: linear-gradient(135deg, rgba(6, 78, 59, 0.94), rgba(15, 118, 110, 0.76));
  box-shadow: 0 8px 24px rgba(6, 78, 59, 0.4);
}
.portal-card.slytherin:hover {
  box-shadow: 0 12px 32px rgba(16, 185, 129, 0.45);
}

.portal-card.hufflepuff {
  background: linear-gradient(135deg, rgba(51, 38, 18, 0.94), rgba(133, 77, 14, 0.8));
  box-shadow: 0 8px 24px rgba(113, 63, 18, 0.38);
}
.portal-card.hufflepuff:hover {
  box-shadow: 0 12px 32px rgba(245, 158, 11, 0.45);
}

.grimoire-footer {
  margin-top: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.engine-rune {
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.72rem;
  color: #b7a98c;
}

/* Entrada escalonada estilo tinta mágica del Mapa del Merodeador */
.reveal-1 {
  animation: parchmentReveal 0.55s ease-out 0.08s both;
}
.reveal-2 {
  animation: parchmentReveal 0.55s ease-out 0.16s both;
}
.reveal-3 {
  animation: parchmentReveal 0.55s ease-out 0.24s both;
}
.reveal-4 {
  animation: parchmentReveal 0.55s ease-out 0.32s both;
}

@keyframes parchmentReveal {
  from {
    opacity: 0;
    transform: translateY(12px);
    filter: blur(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
    filter: blur(0);
  }
}

@keyframes kenBurns {
  0% {
    transform: scale(1) translate(0, 0);
  }
  100% {
    transform: scale(1.09) translate(-1.5%, -1%);
  }
}

@keyframes mistPulse {
  0% {
    opacity: 0.72;
  }
  100% {
    opacity: 1;
  }
}

@keyframes goldShimmer {
  0% {
    background-position: 0% center;
  }
  100% {
    background-position: 200% center;
  }
}

@keyframes floatCrest {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

@keyframes goldenPulse {
  0%,
  100% {
    box-shadow: 0 0 8px rgba(245, 197, 86, 0.25);
  }
  50% {
    box-shadow: 0 0 22px rgba(253, 224, 130, 0.75);
  }
}

@keyframes eqBounce {
  from {
    transform: scaleY(0.35);
  }
  to {
    transform: scaleY(1);
  }
}

@media (max-width: 640px) {
  .grimoire-shell {
    padding: 18px 16px;
  }
  .ornament-line {
    width: 34px;
  }
}
</style>
