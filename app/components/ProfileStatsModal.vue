<!-- app/components/ProfileStatsModal.vue -->
<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <div class="profile-card">
      <div class="header">
        <div>
          <h2>🏆 Perfil, Estadísticas y Logros</h2>
          <p class="sub">
            {{ user ? `${user.username} (${user.email || 'Cuenta verificada'})` : 'Modo Invitado (Progreso local real)' }}
            • Fuente: {{ stats.source === 'server' ? 'MongoDB' : 'Local' }}
          </p>
        </div>
        <button class="close-x" @click="emit('close')">×</button>
      </div>

      <!-- Nivel y XP -->
      <div class="level-box">
        <div class="level-top">
          <strong>Nivel {{ stats.nivel }} — {{ stats.rango }}</strong>
          <span class="elo-badge">ELO {{ stats.elo }}</span>
        </div>
        <div class="xp-bar">
          <div class="xp-fill" :style="{ width: `${stats.levelProgressPercent}%` }"></div>
        </div>
        <div class="xp-meta">
          <span>XP Total: {{ stats.xp }}</span>
          <span>{{ stats.xpInLevel }} / {{ stats.xpForNextLevel }} XP para el siguiente nivel</span>
        </div>
      </div>

      <!-- Reto diario -->
      <div class="daily-box">
        <div>
          <strong>✨ {{ stats.dailyChallenge.title }}</strong>
          <p>{{ stats.dailyChallenge.description }}</p>
        </div>
        <span class="daily-pill" :class="{ done: stats.dailyProgress.completed }">
          {{
            stats.dailyProgress.completed
              ? 'Completado ✓'
              : `${stats.dailyProgress.count}/${stats.dailyChallenge.target} (+${stats.dailyChallenge.xpReward} XP)`
          }}
        </span>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button :class="{ active: tab === 'stats' }" @click="tab = 'stats'">📊 Estadísticas</button>
        <button :class="{ active: tab === 'achievements' }" @click="tab = 'achievements'">
          🏅 Logros ({{ stats.unlockedAchievements.length }}/{{ catalog.length }})
        </button>
        <button :class="{ active: tab === 'rewards' }" @click="tab = 'rewards'">🎨 Recompensas</button>
        <button :class="{ active: tab === 'history' }" @click="tab = 'history'">
          📜 Historial ({{ stats.recentGames.length }})
        </button>
      </div>

      <!-- TAB: ESTADÍSTICAS -->
      <div v-if="tab === 'stats'" class="tab-content">
        <div class="kpi-grid">
          <div class="kpi"><span>Partidas</span><strong>{{ stats.totalGames }}</strong></div>
          <div class="kpi green"><span>Victorias</span><strong>{{ stats.wins }}</strong></div>
          <div class="kpi red"><span>Derrotas</span><strong>{{ stats.losses }}</strong></div>
          <div class="kpi"><span>Empates</span><strong>{{ stats.draws }}</strong></div>
          <div class="kpi gold"><span>% Victoria</span><strong>{{ stats.winRate }}%</strong></div>
          <div class="kpi"><span>Duración Prom.</span><strong>{{ formatDuration(stats.avgDurationSeconds) }}</strong></div>
          <div class="kpi"><span>Racha Actual</span><strong>{{ stats.currentStreak }}</strong></div>
          <div class="kpi gold"><span>Mejor Racha</span><strong>{{ stats.bestStreak }}</strong></div>
        </div>

        <div class="chart-box">
          <h4>Evolución ELO (Partidas reales)</h4>
          <p v-if="stats.timeline.length < 2" class="empty-msg">
            Completa al menos 2 partidas para visualizar tu curva real de rendimiento ELO.
          </p>
          <svg v-else viewBox="0 0 360 110" class="elo-svg">
            <polyline fill="none" stroke="#fbbf24" stroke-width="2.5" :points="svgPoints" />
            <circle
              v-for="(pt, idx) in chartCoords"
              :key="idx"
              :cx="pt.x"
              :cy="pt.y"
              r="3.5"
              :fill="pt.result === 'win' ? '#10b981' : pt.result === 'loss' ? '#ef4444' : '#94a3b8'"
            />
          </svg>
        </div>
      </div>

      <!-- TAB: LOGROS -->
      <div v-if="tab === 'achievements'" class="tab-content ach-grid">
        <div
          v-for="ach in catalog"
          :key="ach.id"
          class="ach-card"
          :class="{ unlocked: isUnlocked(ach.id) }"
        >
          <span class="ach-icon">{{ ach.icon }}</span>
          <div>
            <strong>{{ ach.title }}</strong>
            <p>{{ ach.description }}</p>
            <small>
              +{{ ach.xpReward }} XP
              {{ isUnlocked(ach.id) ? ' • Desbloqueado ✓' : ' • Bloqueado 🔒' }}
            </small>
          </div>
        </div>
      </div>

      <!-- TAB: RECOMPENSAS COSMÉTICAS -->
      <div v-if="tab === 'rewards'" class="tab-content">
        <p class="note">
          Las recompensas visuales desbloqueables embellecen el tablero sin alterar jamás las reglas oficiales del ajedrez.
        </p>
        <h4>Estilos de Piezas</h4>
        <div class="rewards-grid">
          <button
            v-for="skin in skinsList"
            :key="skin.id"
            class="reward-btn"
            :class="{
              equipped: currentSkin === skin.id,
              locked: !stats.unlockedSkins.includes(skin.id)
            }"
            :disabled="!stats.unlockedSkins.includes(skin.id)"
            @click="emit('equip-skin', skin.id)"
          >
            <strong>{{ skin.name }}</strong>
            <small>
              {{
                currentSkin === skin.id
                  ? 'Equipado ✓'
                  : stats.unlockedSkins.includes(skin.id)
                    ? 'Equipar'
                    : `🔒 ${skin.unlockHint || 'Bloqueado'}`
              }}
            </small>
          </button>
        </div>

        <h4>Escenarios Mágicos</h4>
        <div class="rewards-grid">
          <button
            v-for="sc in scenariosList"
            :key="sc.id"
            class="reward-btn"
            :class="{
              equipped: currentScenario === sc.id,
              locked: !stats.unlockedScenarios.includes(sc.id)
            }"
            :disabled="!stats.unlockedScenarios.includes(sc.id)"
            @click="emit('equip-scenario', sc.id)"
          >
            <strong>{{ sc.name }}</strong>
            <small>
              {{
                currentScenario === sc.id
                  ? 'Activo ✓'
                  : stats.unlockedScenarios.includes(sc.id)
                    ? 'Activar'
                    : `🔒 ${sc.unlockHint || 'Bloqueado'}`
              }}
            </small>
          </button>
        </div>
      </div>

      <!-- TAB: HISTORIAL -->
      <div v-if="tab === 'history'" class="tab-content">
        <p v-if="stats.recentGames.length === 0" class="empty-msg">
          Aún no hay partidas finalizadas registradas. Completa tu primer duelo para verlo aquí.
        </p>
        <div v-else class="history-list">
          <div v-for="g in stats.recentGames" :key="g.id" class="hist-row">
            <div>
              <strong>{{ g.jugadorBlanco }} vs {{ g.jugadorNegro }}</strong>
              <small>
                {{ g.modo.toUpperCase() }} • {{ g.ritmo }} • {{ g.movimientos.length }} jugadas •
                {{ formatDuration(g.duracionSegundos) }}
              </small>
            </div>
            <span class="res-badge">
              {{ g.resultado === 'w' ? '1-0' : g.resultado === 'b' ? '0-1' : '½-½' }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ACHIEVEMENTS_CATALOG } from '../../shared/chess/elo'
import { PIECE_SKINS, SCENARIOS } from '../core/SettingsManager'
import type { ComputedStatsSnapshot } from '../core/StatisticsManager'
import type { PieceSkinId, ScenarioId, UserProfile } from '../../shared/chess/types'

const props = defineProps<{
  user: UserProfile | null
  stats: ComputedStatsSnapshot
  currentSkin: PieceSkinId
  currentScenario: ScenarioId
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'equip-skin', skin: PieceSkinId): void
  (e: 'equip-scenario', scenario: ScenarioId): void
}>()

const tab = ref<'stats' | 'achievements' | 'rewards' | 'history'>('stats')
const catalog = ACHIEVEMENTS_CATALOG
const skinsList = Object.values(PIECE_SKINS)
const scenariosList = Object.values(SCENARIOS)

function isUnlocked(id: string) {
  return props.stats.unlockedAchievements.some(a => a.id === id)
}

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60)
  const rem = sec % 60
  return `${mins}m ${rem}s`
}

const chartCoords = computed(() => {
  const list = props.stats.timeline
  if (list.length < 2) return []
  const elos = list.map(p => p.elo)
  const minElo = Math.min(...elos) - 20
  const maxElo = Math.max(...elos) + 20
  const span = Math.max(1, maxElo - minElo)
  return list.map((pt, i) => ({
    x: 16 + (i / (list.length - 1)) * 328,
    y: 95 - ((pt.elo - minElo) / span) * 80,
    result: pt.result
  }))
})

const svgPoints = computed(() => chartCoords.value.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' '))
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.85);
  backdrop-filter: blur(8px);
  z-index: 230;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.profile-card {
  width: 100%;
  max-width: 740px;
  max-height: 90vh;
  overflow-y: auto;
  background: #0f172a;
  border: 1px solid rgba(251, 191, 36, 0.55);
  border-radius: 18px;
  padding: 20px;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-family: system-ui, -apple-system, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.header h2 {
  margin: 0;
  color: #fbbf24;
  font-size: 1.25rem;
}

.sub {
  margin: 4px 0 0;
  font-size: 0.78rem;
  color: #94a3b8;
}

.close-x {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.6rem;
  cursor: pointer;
}

.level-box {
  background: rgba(30, 41, 59, 0.75);
  border-radius: 12px;
  padding: 12px;
}

.level-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.elo-badge {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.25);
  color: #fde68a;
  font-weight: 800;
  font-size: 0.84rem;
}

.xp-bar {
  height: 10px;
  background: #0f172a;
  border-radius: 999px;
  overflow: hidden;
}

.xp-fill {
  height: 100%;
  background: linear-gradient(90deg, #f59e0b, #10b981);
}

.xp-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.74rem;
  color: #94a3b8;
  margin-top: 5px;
}

.daily-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(217, 119, 6, 0.14);
  border: 1px solid rgba(251, 191, 36, 0.35);
}

.daily-box p {
  margin: 3px 0 0;
  font-size: 0.78rem;
  color: #cbd5e1;
}

.daily-pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.25);
  color: #fde68a;
  font-size: 0.74rem;
  font-weight: 700;
  white-space: nowrap;
}

.daily-pill.done {
  background: rgba(16, 185, 129, 0.25);
  color: #6ee7b7;
}

.tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.tabs button {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #cbd5e1;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.tabs button.active {
  background: rgba(245, 158, 11, 0.24);
  border-color: #fbbf24;
  color: #fde68a;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
}

.kpi {
  background: #1e293b;
  border-radius: 10px;
  padding: 10px;
  text-align: center;
}

.kpi span {
  display: block;
  font-size: 0.72rem;
  color: #94a3b8;
}

.kpi strong {
  font-size: 1.2rem;
}

.kpi.green strong {
  color: #34d399;
}
.kpi.red strong {
  color: #f87171;
}
.kpi.gold strong {
  color: #fbbf24;
}

.chart-box {
  margin-top: 12px;
  background: #1e293b;
  border-radius: 10px;
  padding: 12px;
}

.chart-box h4 {
  margin: 0 0 6px;
  font-size: 0.84rem;
}

.elo-svg {
  width: 100%;
  height: 110px;
  background: #0f172a;
  border-radius: 8px;
}

.ach-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 8px;
}

.ach-card {
  display: flex;
  gap: 10px;
  padding: 10px;
  border-radius: 10px;
  background: rgba(30, 41, 59, 0.55);
  border: 1px solid #334155;
  opacity: 0.6;
}

.ach-card.unlocked {
  opacity: 1;
  border-color: #fbbf24;
  background: rgba(217, 119, 6, 0.14);
}

.ach-icon {
  font-size: 1.5rem;
}

.ach-card p {
  margin: 3px 0;
  font-size: 0.76rem;
  color: #cbd5e1;
}

.ach-card small {
  font-size: 0.7rem;
  color: #fbbf24;
}

.rewards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 8px;
  margin-bottom: 12px;
}

.reward-btn {
  text-align: left;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #f8fafc;
  cursor: pointer;
}

.reward-btn.equipped {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.16);
}

.reward-btn.locked {
  opacity: 0.55;
  cursor: not-allowed;
}

.reward-btn small {
  display: block;
  margin-top: 4px;
  font-size: 0.72rem;
  color: #cbd5e1;
}

.note,
.empty-msg {
  font-size: 0.8rem;
  color: #94a3b8;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hist-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 9px 12px;
  border-radius: 9px;
  background: #1e293b;
}

.hist-row small {
  display: block;
  font-size: 0.72rem;
  color: #94a3b8;
}

.res-badge {
  font-family: ui-monospace, monospace;
  font-weight: 800;
  color: #fbbf24;
}
</style>
