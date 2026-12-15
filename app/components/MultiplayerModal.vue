<!-- app/components/MultiplayerModal.vue -->
<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <div class="mp-card">
      <div class="header">
        <div>
          <h2>🌐 Multijugador Online (Socket.io)</h2>
          <p class="conn-line" :class="connectionStatus">
            Estado: <strong>{{ statusText }}</strong>
          </p>
        </div>
        <button class="close-x" @click="emit('close')">×</button>
      </div>

      <!-- Sala activa si ya está en una -->
      <div v-if="activeRoom" class="active-room-box">
        <div class="room-code-row">
          <div>
            <span>Código de Sala:</span>
            <strong class="code-big">{{ activeRoom.code }}</strong>
            <span class="role-badge">
              {{
                activeRoom.yourRole === 'w'
                  ? '♔ Blancas'
                  : activeRoom.yourRole === 'b'
                    ? '♚ Negras'
                    : '👁️ Espectador'
              }}
            </span>
          </div>
          <div class="code-actions">
            <button class="btn-sm" @click="copyCode(activeRoom.code)">📋 Copiar</button>
            <button class="btn-sm btn-gold" @click="emit('close')">Ir al Tablero</button>
            <button class="btn-sm btn-danger" @click="emit('leave-room')">Salir de Sala</button>
          </div>
        </div>
        <p class="room-meta">
          {{ activeRoom.white?.username || 'Esperando Blancas...' }} vs
          {{ activeRoom.black?.username || 'Esperando Negras...' }} • Espectadores:
          {{ activeRoom.spectatorCount }}
        </p>
      </div>

      <!-- Acciones principales -->
      <div class="mp-grid">
        <!-- Crear sala -->
        <section class="panel">
          <h3>✨ Crear Sala</h3>
          <div class="field">
            <label>Ritmo</label>
            <select v-model.number="timeControl">
              <option :value="180">3 min (Bullet)</option>
              <option :value="300">5 min (Blitz)</option>
              <option :value="600">10 min (Estándar)</option>
              <option :value="900">15 min (Rápido)</option>
            </select>
          </div>
          <div class="field">
            <label>Incremento por jugada</label>
            <select v-model.number="increment">
              <option :value="0">+0 segundos</option>
              <option :value="2">+2 segundos</option>
              <option :value="5">+5 segundos</option>
              <option :value="10">+10 segundos</option>
            </select>
          </div>
          <div class="field">
            <label>Color preferido</label>
            <select v-model="preferredColor">
              <option value="random">Aleatorio</option>
              <option value="w">Blancas</option>
              <option value="b">Negras</option>
            </select>
          </div>
          <label class="checkbox-row">
            <input v-model="isPrivate" type="checkbox" />
            Sala privada (solo con código de invitación)
          </label>
          <button class="btn-main blue" @click="createRoom">Crear Sala Online</button>
        </section>

        <!-- Emparejamiento y código -->
        <section class="panel">
          <h3>⚡ Emparejamiento y Código</h3>
          <button
            v-if="!isSearching"
            class="btn-main gold"
            @click="emit('matchmaking', timeControl)"
          >
            🔎 Buscar Rival Automático ({{ Math.round(timeControl / 60) }}m)
          </button>
          <button v-else class="btn-main danger" @click="emit('cancel-matchmaking')">
            ⏳ Buscando oponente... (Cancelar)
          </button>

          <hr class="sep" />

          <div class="field">
            <label>Código de Invitación / Sala</label>
            <input
              v-model="joinCode"
              type="text"
              maxlength="8"
              placeholder="Ej. HP7K2M"
              class="code-input"
            />
          </div>
          <div class="dual-btn">
            <button class="btn-main green" :disabled="!joinCode.trim()" @click="joinByCode">
              Unirse a Jugar
            </button>
            <button class="btn-main purple" :disabled="!joinCode.trim()" @click="spectateByCode">
              👁️ Observar
            </button>
          </div>
        </section>
      </div>

      <!-- Lista de salas públicas en vivo -->
      <section class="public-rooms">
        <div class="pub-header">
          <h3>🏛️ Salas Públicas Activas ({{ publicRooms.length }})</h3>
          <button class="btn-sm" @click="emit('refresh-rooms')">🔄 Actualizar</button>
        </div>

        <p v-if="publicRooms.length === 0" class="empty-msg">
          No hay salas públicas disponibles ahora mismo. Crea una o inicia emparejamiento rápido.
        </p>

        <div v-else class="rooms-list">
          <div v-for="room in publicRooms" :key="room.roomId" class="room-row">
            <div>
              <strong>{{ room.hostName }}</strong>
              <span class="room-tag">{{ room.code }}</span>
              <span class="room-tag">
                {{ Math.round(room.timeControlSeconds / 60) }}+{{ room.incrementSeconds }}
              </span>
              <span class="room-tag">{{ room.status === 'waiting' ? 'Esperando' : 'En curso' }}</span>
            </div>
            <div class="row-actions">
              <button
                v-if="room.status === 'waiting'"
                class="btn-sm btn-gold"
                @click="emit('join-room', room.code)"
              >
                Unirse
              </button>
              <button class="btn-sm" @click="emit('spectate-room', room.code)">
                👁️ ({{ room.spectatorCount }})
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type {
  ConnectionStatus,
  OnlineRoomState,
  PieceColor,
  PublicRoomSummary
} from '../../shared/chess/types'

const props = defineProps<{
  connectionStatus: ConnectionStatus
  connectionMessage: string
  activeRoom: OnlineRoomState | null
  publicRooms: PublicRoomSummary[]
  isSearching: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (
    e: 'create-room',
    payload: {
      timeControlSeconds: number
      incrementSeconds: number
      isPrivate: boolean
      preferredColor: PieceColor | 'random'
    }
  ): void
  (e: 'join-room', code: string): void
  (e: 'spectate-room', code: string): void
  (e: 'matchmaking', timeControlSeconds: number): void
  (e: 'cancel-matchmaking'): void
  (e: 'refresh-rooms'): void
  (e: 'leave-room'): void
}>()

const timeControl = ref(600)
const increment = ref(0)
const isPrivate = ref(false)
const preferredColor = ref<PieceColor | 'random'>('random')
const joinCode = ref('')

const statusText = computed(() => props.connectionMessage || props.connectionStatus)

function createRoom() {
  emit('create-room', {
    timeControlSeconds: timeControl.value,
    incrementSeconds: increment.value,
    isPrivate: isPrivate.value,
    preferredColor: preferredColor.value
  })
}

function joinByCode() {
  emit('join-room', joinCode.value.trim().toUpperCase())
}

function spectateByCode() {
  emit('spectate-room', joinCode.value.trim().toUpperCase())
}

async function copyCode(code: string) {
  try {
    await navigator.clipboard.writeText(code)
  } catch {
    // Ignorar si clipboard no está permitido
  }
}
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

.mp-card {
  width: 100%;
  max-width: 740px;
  max-height: 90vh;
  overflow-y: auto;
  background: #0f172a;
  border: 1px solid rgba(59, 130, 246, 0.55);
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
  color: #60a5fa;
  font-size: 1.25rem;
}

.conn-line {
  margin: 4px 0 0;
  font-size: 0.78rem;
  color: #94a3b8;
}

.conn-line.connected {
  color: #6ee7b7;
}

.conn-line.error {
  color: #fca5a5;
}

.close-x {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.6rem;
  cursor: pointer;
}

.active-room-box {
  background: rgba(37, 99, 235, 0.16);
  border: 1px solid rgba(96, 165, 250, 0.5);
  border-radius: 12px;
  padding: 12px;
}

.room-code-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.code-big {
  font-family: ui-monospace, monospace;
  font-size: 1.2rem;
  color: #fbbf24;
  margin: 0 8px;
}

.role-badge {
  font-size: 0.75rem;
  padding: 3px 8px;
  border-radius: 999px;
  background: #1e293b;
}

.code-actions {
  display: flex;
  gap: 6px;
}

.room-meta {
  margin: 6px 0 0;
  font-size: 0.8rem;
  color: #cbd5e1;
}

.mp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
  gap: 12px;
}

.panel {
  background: rgba(30, 41, 59, 0.6);
  border: 1px solid #334155;
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.panel h3 {
  margin: 0;
  font-size: 0.95rem;
  color: #fde68a;
}

.field label {
  display: block;
  font-size: 0.76rem;
  color: #94a3b8;
  margin-bottom: 4px;
}

.field select,
.code-input {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 10px;
  border-radius: 8px;
  border: 1px solid #475569;
  background: #0f172a;
  color: #f8fafc;
  font-size: 0.86rem;
}

.checkbox-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  color: #cbd5e1;
}

.sep {
  border: none;
  border-top: 1px solid #334155;
  margin: 2px 0;
}

.dual-btn {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.btn-main {
  padding: 10px;
  border-radius: 9px;
  border: none;
  color: #fff;
  font-weight: 700;
  font-size: 0.86rem;
  cursor: pointer;
}

.btn-main:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-main.blue {
  background: #2563eb;
}
.btn-main.gold {
  background: #d97706;
}
.btn-main.green {
  background: #059669;
}
.btn-main.purple {
  background: #7e22ce;
}
.btn-main.danger {
  background: #dc2626;
}

.public-rooms {
  background: rgba(30, 41, 59, 0.55);
  border: 1px solid #334155;
  border-radius: 12px;
  padding: 12px;
}

.pub-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.pub-header h3 {
  margin: 0;
  font-size: 0.92rem;
}

.empty-msg {
  margin: 0;
  font-size: 0.8rem;
  color: #94a3b8;
}

.rooms-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.room-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #0f172a;
}

.room-tag {
  margin-left: 6px;
  padding: 2px 6px;
  border-radius: 6px;
  background: #1e293b;
  font-size: 0.72rem;
  color: #cbd5e1;
}

.row-actions {
  display: flex;
  gap: 6px;
}

.btn-sm {
  padding: 6px 10px;
  border-radius: 7px;
  border: 1px solid #475569;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.76rem;
  cursor: pointer;
}

.btn-gold {
  background: #d97706;
  border-color: #f59e0b;
}

.btn-danger {
  background: rgba(220, 38, 38, 0.3);
  border-color: #ef4444;
}
</style>
