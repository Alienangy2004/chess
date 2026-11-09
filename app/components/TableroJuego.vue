<!-- app/components/TableroJuego.vue -->
<template>
  <div class="chess-universe" :style="backgroundStyle">
    <!-- MODAL DEL MENÚ PRINCIPAL (RESTAURADO) -->
    <div v-if="showMainMenu" class="menu-overlay">
      <div class="menu-card">
        <div class="guest-box">
          <p class="guest-title">
            {{ userName ? `Jugando como: ${userName}` : 'Estás jugando como Invitado Anónimo.' }}
          </p>
          <button class="btn-auth" @click="handleAuthPrompt">
            {{ userName ? 'Cambiar Usuario' : 'Iniciar Sesión / Registrarse' }}
          </button>
        </div>

        <hr class="menu-divider" />

        <div class="menu-field">
          <label>Modalidad de Juego:</label>
          <select v-model.number="selectedTimeControl" class="menu-select">
            <option :value="600">10 Minutos Totales (Estándar)</option>
            <option :value="300">5 Minutos Totales (Blitz)</option>
            <option :value="180">3 Minutos Totales (Bullet)</option>
            <option :value="900">15 Minutos Totales (Rápido)</option>
          </select>
        </div>

        <div class="menu-field">
          <label>Clima Exterior (Castillo):</label>
          <select v-model="selectedWeather" class="menu-select" @change="updateWeatherParticles">
            <option value="snow">Tormenta de Nieve (Hogwarts)</option>
            <option value="rain">Lluvia Nocturna</option>
            <option value="clear">Cielo Despejado Mágico</option>
          </select>
        </div>

        <div class="menu-field">
          <label>Ciclo Horario:</label>
          <select v-model="selectedTimeOfDay" class="menu-select" @change="updateLightingCycle">
            <option value="midnight">Medianoche Lúgubre</option>
            <option value="sunset">Atardecer Dorado</option>
            <option value="daylight">Mediodía Soleado</option>
          </select>
        </div>

        <div class="menu-field">
          <label>Escenario de Fondo:</label>
          <select v-model="selectedBg" class="menu-select">
            <option value="/gran_comedor.webp">Gran Comedor (Hogwarts)</option>
            <option value="/castillo.webp">Castillo Nocturno</option>
            <option value="/casa_de_hagrid.webp">Cabaña de Hagrid</option>
            <option value="stars">Espacio Estrellado</option>
          </select>
        </div>

        <div class="menu-buttons">
          <button class="mode-btn btn-bot" @click="startGameMode('bot')">
            Jugar vs Bot IA (Stockfish)
          </button>

          <button class="mode-btn btn-online" @click="startGameMode('online')">
            Buscar Partida Online (Socket.io)
          </button>

          <button class="mode-btn btn-puzzle" @click="startGameMode('puzzle')">
            Resolver Puzzles Históricos
          </button>

          <button class="mode-btn btn-local" @click="startGameMode('local')">
            Duelo Local (2 Jugadores)
          </button>
        </div>

        <div class="spectate-row">
          <input
            v-model="roomCode"
            type="text"
            placeholder="Código de sala online..."
            class="room-input"
          />
          <button class="btn-spectate" @click="spectateRoom">
            Observar Partida
          </button>
        </div>
      </div>
    </div>

    <!-- BARRA SUPERIOR DE JUEGO -->
    <header class="top-bar">
      <div class="brand">
        <span class="bolt">⚡</span>
        <h1>AJEDREZ 3D INTERACTIVO</h1>
        <span class="turn-pill" :class="currentTurnColor === 'w' ? 'white-turn' : 'black-turn'">
          Turno: {{ currentTurnColor === 'w' ? 'BLANCAS' : 'NEGRAS' }}
        </span>
        <span class="mode-tag">{{ activeModeLabel }}</span>
      </div>

      <div class="actions">
        <button class="btn btn-menu" @click="showMainMenu = true">
          🏠 Menú
        </button>

        <select v-model="selectedBg" class="bg-selector">
          <option value="/gran_comedor.webp">🏰 Gran Comedor</option>
          <option value="/castillo.webp">🌙 Castillo</option>
          <option value="/casa_de_hagrid.webp">🎃 Hagrid</option>
          <option value="stars">🌌 Estrellas</option>
        </select>

        <button class="btn" :class="{ active: isCameraActive }" @click="toggleCamera">
          ✋ {{ isCameraActive ? 'Apagar Manos (PC)' : 'Activar Manos (PC)' }}
        </button>

        <button class="btn" @click="rotatePiecesFacingOffset">
          🔄 Invertir Giro Piezas
        </button>

        <button class="btn" :class="{ active: showScoresheet }" @click="showScoresheet = !showScoresheet">
          📋 Planilla Torneo
        </button>

        <button class="btn btn-danger" @click="resetGame">
          🔄 Reiniciar
        </button>
      </div>
    </header>

    <!-- BANNER DE RELOJES Y VOZ DEL SISTEMA -->
    <div class="clock-banner">
      <span>Blanco: <strong>{{ whiteTime }}s</strong></span>
      <span class="voice-status">{{ systemAnnouncement }}</span>
      <span>Negro: <strong>{{ blackTime }}s</strong></span>
    </div>

    <!-- PLANILLA OFICIAL DE TORNEO DE AJEDREZ -->
    <aside v-if="showScoresheet && !showMainMenu" class="tournament-sheet">
      <div class="sheet-header">
        <h2>I TORNEO DE AJEDREZ 3D</h2>
        <div class="sheet-meta">
          <div><strong>Modalidad:</strong> {{ activeModeLabel }}</div>
          <div><strong>Fecha:</strong> {{ currentDate }}</div>
          <div><strong>Blanca:</strong> {{ userName || 'Invitado' }}</div>
          <div><strong>Negra:</strong> {{ gameMode === 'bot' ? 'Stockfish IA' : 'Oponente' }}</div>
        </div>
        <div class="sheet-result">
          <span>Resultado:</span>
          <label><input type="checkbox" :checked="winner === 'Blancas'" disabled /> Blancas</label>
          <label><input type="checkbox" :checked="winner === 'Negras'" disabled /> Negras</label>
          <label><input type="checkbox" :checked="winner === 'Tablas'" disabled /> Tablas</label>
        </div>
      </div>

      <div class="sheet-table-wrapper">
        <table class="sheet-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Blanca</th>
              <th>Negra</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in formattedMoveRows" :key="row.moveNumber">
              <td class="move-num">{{ row.moveNumber }}</td>
              <td class="move-cell">{{ row.white }}</td>
              <td class="move-cell">{{ row.black }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </aside>

    <!-- HUD DE CÁMARA Y ESQUELETO DE 21 PUNTOS -->
    <aside v-show="isCameraActive" class="hand-hud">
      <div class="video-wrapper">
        <video ref="webcamVideo" playsinline muted class="webcam-video"></video>
        <canvas ref="skeletonCanvas" width="320" height="240" class="skeleton-canvas"></canvas>
      </div>
      <div class="hud-info">
        <p><strong>Gesto:</strong> <span class="badge-gesture">{{ gestureLabel }}</span></p>
        <p><strong>Casilla:</strong> <span class="gold-text">{{ hoveredSquare?.toUpperCase() || '-' }}</span></p>
        <p class="help-tip">
          ☝️ <strong>Índice:</strong> Levanta la pieza<br />
          ✊ <strong>Cerrar mano:</strong> Selecciona y arrastra<br />
          🖐️ <strong>Abrir mano:</strong> Suelta la pieza
        </p>
      </div>
    </aside>

    <!-- CURSOR VIRTUAL DE LA MANO -->
    <div
      v-if="isCameraActive && handDetected"
      class="hand-cursor"
      :class="currentGesture.toLowerCase()"
      :style="{ left: `${cursorScreen.x}%`, top: `${cursorScreen.y}%` }"
    >
      <span class="cursor-icon">
        {{ currentGesture === 'FIST' ? '✊' : currentGesture === 'OPEN_HAND' ? '🖐️' : '☝️' }}
      </span>
    </div>

    <!-- LIENZO 3D THREE.JS -->
    <div ref="canvasContainer" class="canvas-holder" @pointerdown="onMouseClick"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { Chess, type Square } from 'chess.js'
import gsap from 'gsap'
import { useHandTracking, type HandGesture } from '~/composables/useHandTracking'

const canvasContainer = ref<HTMLDivElement | null>(null)
const webcamVideo = ref<HTMLVideoElement | null>(null)
const skeletonCanvas = ref<HTMLCanvasElement | null>(null)

// Estados del Menú Principal y Modos de Juego
const showMainMenu = ref(true)
const userName = ref('')
const selectedTimeControl = ref(600)
const selectedWeather = ref<'snow' | 'rain' | 'clear'>('snow')
const selectedTimeOfDay = ref<'midnight' | 'sunset' | 'daylight'>('midnight')
const selectedBg = ref('/gran_comedor.webp')
const gameMode = ref<'bot' | 'online' | 'puzzle' | 'local'>('bot')
const roomCode = ref('')

// Puzzles Históricos famosos (Mate en 2 / Tácticas clásicas)
const HISTORICAL_PUZZLES = [
  {
    name: 'Partida de la Ópera (Morphy, 1858)',
    fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16'
  },
  {
    name: 'El Inmortal de Anderssen (1851)',
    fen: 'r1bk2nr/p2p1pNp/n2B4/1p1NP2P/6P1/3P1Q2/P1P1K3/q5b1 w - - 0 22'
  },
  {
    name: 'Sacrificio de Dama de Polgar',
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'
  }
]
let currentPuzzleIndex = 0

// Estado del juego
const chess = new Chess()
const moveHistory = ref<string[]>([])
const currentTurnColor = ref<'w' | 'b'>('w')
const selectedSquare = ref<string | null>(null)
const hoveredSquare = ref<string | null>(null)
const liftedSquare = ref<string | null>(null)
const legalMoves = ref<string[]>([])
const systemAnnouncement = ref('Apunta con el índice para levantar una pieza')
const showScoresheet = ref(true)

// Offset de orientación para asegurar que las piezas se miren siempre de frente
const facingOffsetAngle = ref(Math.PI)

const whiteTime = ref(600)
const blackTime = ref(600)
let timerInterval: ReturnType<typeof setInterval> | null = null
const currentDate = new Date().toLocaleDateString('es-MX')

const activeModeLabel = computed(() => {
  switch (gameMode.value) {
    case 'bot':
      return 'vs Bot IA (Stockfish)'
    case 'online':
      return 'Online (Socket.io)'
    case 'puzzle':
      return 'Puzzle Histórico'
    case 'local':
      return 'Duelo Local (2J)'
  }
})

const winner = computed(() => {
  if (!chess.isGameOver()) return null
  if (chess.isCheckmate()) return currentTurnColor.value === 'w' ? 'Negras' : 'Blancas'
  return 'Tablas'
})

const formattedMoveRows = computed(() => {
  const rows: { moveNumber: number; white: string; black: string }[] = []
  const totalPairs = Math.max(20, Math.ceil(moveHistory.value.length / 2))
  for (let i = 0; i < totalPairs; i++) {
    rows.push({
      moveNumber: i + 1,
      white: moveHistory.value[i * 2] || '',
      black: moveHistory.value[i * 2 + 1] || ''
    })
  }
  return rows
})

const backgroundStyle = computed(() => {
  if (selectedBg.value === 'stars') {
    return {
      background: 'radial-gradient(circle at center, #0f172a 0%, #020617 100%)'
    }
  }
  return {
    backgroundImage: `linear-gradient(rgba(8, 12, 24, 0.38), rgba(8, 12, 24, 0.52)), url('${selectedBg.value}')`,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  }
})

const gestureLabel = computed(() => {
  switch (currentGesture.value) {
    case 'POINTING':
      return '☝️ Índice (Levantar pieza)'
    case 'FIST':
      return '✊ Mano cerrada (Mover pieza)'
    case 'OPEN_HAND':
      return '🖐️ Mano abierta (Soltar pieza)'
    default:
      return 'Buscando mano...'
  }
})

function announceSystemStatus(text: string, speak = true) {
  systemAnnouncement.value = text
  if (speak && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'es-MX'
    utterance.rate = 1.1
    window.speechSynthesis.speak(utterance)
  }
}

function handleAuthPrompt() {
  const input = window.prompt('Ingresa tu nombre de jugador:', userName.value || 'Mago_ITGAM')
  if (input && input.trim()) {
    userName.value = input.trim()
  }
}

function startGameMode(mode: 'bot' | 'online' | 'puzzle' | 'local') {
  gameMode.value = mode
  showMainMenu.value = false
  whiteTime.value = selectedTimeControl.value
  blackTime.value = selectedTimeControl.value
  selectedSquare.value = null
  liftedSquare.value = null
  legalMoves.value = []

  if (mode === 'puzzle') {
    const puzzle = HISTORICAL_PUZZLES[currentPuzzleIndex % HISTORICAL_PUZZLES.length]
    currentPuzzleIndex++
    if (puzzle) {
      chess.load(puzzle.fen)
      moveHistory.value = []
      currentTurnColor.value = chess.turn()
      announceSystemStatus(`Puzzle cargado: ${puzzle.name}`, true)
    }
  } else if (mode === 'online') {
    chess.reset()
    moveHistory.value = []
    currentTurnColor.value = 'w'
    announceSystemStatus('Buscando oponente online... Modo práctica activo mientras conecta', false)
  } else {
    chess.reset()
    moveHistory.value = []
    currentTurnColor.value = 'w'
    announceSystemStatus(
      mode === 'bot' ? 'Partida contra Stockfish IA iniciada' : 'Duelo Local de 2 Jugadores iniciado',
      true
    )
  }

  // Colocar la cámara detrás de las piezas blancas mirando de frente hacia las negras
  if (camera && controls) {
    gsap.to(camera.position, { x: 0, y: 7.8, z: 9.2, duration: 0.8, ease: 'power2.out' })
    controls.target.set(0, 0, 0)
  }

  renderPieces()
}

function spectateRoom() {
  if (!roomCode.value.trim()) {
    announceSystemStatus('Ingresa un código de sala válido para observar', false)
    return
  }
  gameMode.value = 'online'
  showMainMenu.value = false
  announceSystemStatus(`Observando sala: ${roomCode.value}`, false)
}

function rotatePiecesFacingOffset() {
  facingOffsetAngle.value = (facingOffsetAngle.value + Math.PI / 2) % (Math.PI * 2)
  renderPieces()
  announceSystemStatus('Orientación de las piezas ajustada 90°', false)
}

const {
  isCameraActive,
  handDetected,
  currentGesture,
  cursorScreen,
  startCamera,
  stopCamera
} = useHandTracking({
  onHoverMove: (ndcX, ndcY, gesture) => handleHandHover(ndcX, ndcY, gesture),
  onGrabStart: (ndcX, ndcY) => handleFistGrabStart(ndcX, ndcY),
  onDragMove: (ndcX, ndcY) => handleFistDragMove(ndcX, ndcY),
  onDropRelease: (ndcX, ndcY) => handleOpenHandDrop(ndcX, ndcY)
})

// Variables Three.js
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let boardGroup: THREE.Group
let raycaster: THREE.Raycaster
let dragPlane: THREE.Plane
let mainLight: THREE.DirectionalLight
let ambientLight: THREE.AmbientLight
let rimLight: THREE.DirectionalLight
let weatherParticles: THREE.Points | null = null
let stockfishWorker: Worker | null = null

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const squareMeshes = new Map<string, THREE.Mesh>()
const pieceMeshes = new Map<string, THREE.Object3D>()
const geometryCache = new Map<string, THREE.BufferGeometry>()

// Conversión estándar: Columnas A-H de izquierda (-X) a derecha (+X), Filas 1-8 de frente (+Z) a fondo (-Z)
function squareToWorld(sq: string) {
  const f = files.indexOf(sq[0] ?? 'a')
  const r = parseInt(sq[1] ?? '1', 10) - 1
  return { x: f - 3.5, z: 3.5 - r }
}

function worldToSquare(x: number, z: number): string | null {
  const f = Math.round(x + 3.5)
  const r = Math.round(3.5 - z)
  if (f >= 0 && f < 8 && r >= 0 && r < 8) {
    const fileChar = files[f]
    if (fileChar) return `${fileChar}${r + 1}`
  }
  return null
}

// Materiales Físicos Realistas (PBR con barniz Clearcoat, Marfil Imperial y Ébano/Bronce)
function createRealisticPieceMaterial(isWhite: boolean, isHighlighted = false) {
  if (isWhite) {
    return new THREE.MeshPhysicalMaterial({
      color: isHighlighted ? 0x34d399 : 0xfdfaf1, // Marfil Imperial Pulido
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      reflectivity: 0.95,
      emissive: isHighlighted ? 0x059669 : 0x222222,
      emissiveIntensity: isHighlighted ? 0.45 : 0.08
    })
  } else {
    return new THREE.MeshPhysicalMaterial({
      color: isHighlighted ? 0xf59e0b : 0x3b2314, // Ébano real y Bronce bruñido
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      reflectivity: 1.0,
      emissive: isHighlighted ? 0xd97706 : 0x1c0f08,
      emissiveIntensity: isHighlighted ? 0.5 : 0.22
    })
  }
}

async function loadPieceSTLGeometries() {
  const loader = new STLLoader()
  const stlMap: Record<string, string[]> = {
    p: ['/models/peon.stl', '/peon.stl'],
    n: ['/models/caballo.stl', '/caballo.stl'],
    b: ['/models/alfil.stl', '/alfil.stl'],
    q: ['/models/reina.stl', '/reina.stl'],
    k: ['/models/rey.stl', '/rey.stl'],
    r: ['/models/torre.stl', '/torre.stl']
  }

  for (const [type, paths] of Object.entries(stlMap)) {
    let loaded = false
    for (const path of paths) {
      try {
        const geo = await loader.loadAsync(path)
        // Pasar de Z-up (formato STL) a Y-up nativo de Three.js
        geo.rotateX(-Math.PI / 2)
        geo.computeVertexNormals()
        geo.computeBoundingBox()

        const box = geo.boundingBox!
        const size = new THREE.Vector3()
        box.getSize(size)
        const maxDim = Math.max(size.x, size.y, size.z) || 1
        const targetH = type === 'p' ? 0.78 : type === 'k' || type === 'q' ? 1.15 : 0.94
        const s = targetH / maxDim
        geo.scale(s, s, s)

        // Alinear la base de la pieza exactamente en y = 0 para que descanse sobre el pedestal
        geo.computeBoundingBox()
        const center = new THREE.Vector3()
        geo.boundingBox!.getCenter(center)
        const minY = geo.boundingBox!.min.y
        geo.translate(-center.x, -minY, -center.z)

        geometryCache.set(type, geo)
        loaded = true
        break
      } catch {
        // Probar ruta alternativa
      }
    }

    if (!loaded) {
      const fallback = new THREE.CylinderGeometry(0.24, 0.34, 0.8, 28)
      fallback.translate(0, 0.4, 0)
      geometryCache.set(type, fallback)
    }
  }
}

function createCoordinateTile(text: string): THREE.Mesh {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#3b2818'
  ctx.fillRect(8, 8, 112, 112)
  ctx.strokeStyle = '#d97706'
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, 112, 112)

  ctx.fillStyle = '#fde68a'
  ctx.font = 'bold 68px serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 64, 68)

  const tex = new THREE.CanvasTexture(canvas)
  const mat = new THREE.MeshBasicMaterial({ map: tex })
  const geo = new THREE.PlaneGeometry(0.56, 0.56)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

// Construcción del Tablero SIN Z-Fighting (alturas Y separadas limpiamente)
function buildBoardWithCoordinates() {
  boardGroup = new THREE.Group()
  scene.add(boardGroup)

  // 1. Marco base en y = -0.18 con BoxGeometry(9.6, 0.20, 9.6) y polygonOffset: true (cara superior en y = -0.08)
  const frameGeo = new THREE.BoxGeometry(9.6, 0.2, 9.6)
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e130c,
    roughness: 0.35,
    metalness: 0.2,
    clearcoat: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2
  })
  const frameMesh = new THREE.Mesh(frameGeo, frameMat)
  frameMesh.position.set(0, -0.18, 0)
  frameMesh.receiveShadow = true
  boardGroup.add(frameMesh)

  // 2. Borde dorado decorativo alrededor de las 64 casillas (en y = -0.065, sin intersectar casillas)
  const goldTrimGeo = new THREE.BoxGeometry(8.22, 0.14, 8.22)
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.75,
    roughness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
  })
  const goldTrim = new THREE.Mesh(goldTrimGeo, goldTrimMat)
  goldTrim.position.set(0, -0.065, 0)
  boardGroup.add(goldTrim)

  // 3. Las 64 casillas en y = 0.02 con BoxGeometry(1, 0.14, 1) (cara superior en y = +0.09, cara inferior en y = -0.05)
  const sqGeo = new THREE.BoxGeometry(1, 0.14, 1)

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const fileChar = files[f] ?? 'a'
      const sqName = `${fileChar}${r + 1}`
      const isLight = (r + f) % 2 !== 0
      const mat = new THREE.MeshPhysicalMaterial({
        color: isLight ? 0xf1f5f9 : 0x172554,
        roughness: 0.22,
        metalness: 0.1,
        clearcoat: 0.4
      })
      const mesh = new THREE.Mesh(sqGeo, mat)
      const pos = squareToWorld(sqName)
      mesh.position.set(pos.x, 0.02, pos.z)
      mesh.receiveShadow = true
      mesh.userData = { square: sqName, isLight }
      boardGroup.add(mesh)
      squareMeshes.set(sqName, mesh)
    }
  }

  // 4. Etiquetas de coordenadas (A-H y 1-8) en y = 0.095 sobre el borde del marco
  for (let i = 0; i < 8; i++) {
    const letter = (files[i] ?? 'a').toUpperCase()
    const fileBottom = createCoordinateTile(letter)
    fileBottom.position.set(i - 3.5, 0.095, 4.42)
    boardGroup.add(fileBottom)

    const fileTop = createCoordinateTile(letter)
    fileTop.position.set(i - 3.5, 0.095, -4.42)
    boardGroup.add(fileTop)

    const rankLeft = createCoordinateTile(`${i + 1}`)
    rankLeft.position.set(-4.42, 0.095, 3.5 - i)
    boardGroup.add(rankLeft)

    const rankRight = createCoordinateTile(`${i + 1}`)
    rankRight.position.set(4.42, 0.095, 3.5 - i)
    boardGroup.add(rankRight)
  }
}

function renderPieces() {
  if (!boardGroup) return
  pieceMeshes.forEach(p => boardGroup.remove(p))
  pieceMeshes.clear()

  const board = chess.board()
  for (let r = 0; r < 8; r++) {
    const row = board[r]
    if (!row) continue
    for (let f = 0; f < 8; f++) {
      const p = row[f]
      if (!p) continue
      const sqName = p.square
      const isWhite = p.color === 'w'
      const holder = new THREE.Group()

      // Pedestal realista de torneo con fieltro y anillo de oro viejo / dorado
      const baseGeo = new THREE.CylinderGeometry(0.36, 0.4, 0.08, 32)
      const baseMat = new THREE.MeshPhysicalMaterial({
        color: isWhite ? 0xe5dec9 : 0x29170b,
        roughness: 0.25,
        metalness: 0.3,
        clearcoat: 0.8
      })
      const baseMesh = new THREE.Mesh(baseGeo, baseMat)
      baseMesh.position.y = 0.04
      baseMesh.castShadow = true
      baseMesh.receiveShadow = true
      holder.add(baseMesh)

      const ringGeo = new THREE.TorusGeometry(0.37, 0.022, 16, 36)
      const ringMat = new THREE.MeshStandardMaterial({
        color: isWhite ? 0xd97706 : 0xfbbf24,
        metalness: 0.9,
        roughness: 0.15
      })
      const ringMesh = new THREE.Mesh(ringGeo, ringMat)
      ringMesh.rotation.x = Math.PI / 2
      ringMesh.position.y = 0.08
      holder.add(ringMesh)

      const geo = geometryCache.get(p.type) || new THREE.CylinderGeometry(0.24, 0.34, 0.8, 28)
      const mat = createRealisticPieceMaterial(isWhite, selectedSquare.value === sqName)
      const pieceMesh = new THREE.Mesh(geo, mat)
      pieceMesh.position.y = 0.08
      pieceMesh.castShadow = true
      pieceMesh.receiveShadow = true

      // Orientación cara a cara: Blancas (en +Z) miran hacia -Z (Math.PI / 2 + offset); Negras (en -Z) miran hacia +Z (-Math.PI / 2 + offset)
      pieceMesh.rotation.y = (isWhite ? Math.PI / 2 : -Math.PI / 2) + facingOffsetAngle.value

      holder.add(pieceMesh)

      const pos = squareToWorld(sqName)
      holder.position.set(pos.x, 0.09, pos.z)
      holder.userData = { square: sqName, color: p.color, pieceMesh }

      boardGroup.add(holder)
      pieceMeshes.set(sqName, holder)
    }
  }
  refreshBoardColors()
}

function refreshBoardColors() {
  squareMeshes.forEach((mesh, sq) => {
    const mat = mesh.material as THREE.MeshPhysicalMaterial
    const isLight = mesh.userData.isLight

    if (sq === selectedSquare.value) {
      mat.color.setHex(0x10b981)
      mat.emissive.setHex(0x059669)
      mat.emissiveIntensity = 0.55
    } else if (legalMoves.value.includes(sq)) {
      mat.color.setHex(0x38bdf8)
      mat.emissive.setHex(0x0284c7)
      mat.emissiveIntensity = 0.5
    } else if (sq === hoveredSquare.value) {
      mat.color.setHex(0xfbbf24)
      mat.emissive.setHex(0xd97706)
      mat.emissiveIntensity = 0.45
    } else {
      mat.color.setHex(isLight ? 0xf1f5f9 : 0x172554)
      mat.emissive.setHex(0x000000)
      mat.emissiveIntensity = 0
    }
  })
}

// Clima Exterior 3D (Nieve / Lluvia)
function updateWeatherParticles() {
  if (!scene) return
  if (weatherParticles) {
    scene.remove(weatherParticles)
    weatherParticles = null
  }
  if (selectedWeather.value === 'clear') return

  const count = 900
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count * 3; i += 3) {
    positions[i] = (Math.random() - 0.5) * 28
    positions[i + 1] = Math.random() * 18
    positions[i + 2] = (Math.random() - 0.5) * 28
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const mat = new THREE.PointsMaterial({
    color: selectedWeather.value === 'snow' ? 0xffffff : 0x93c5fd,
    size: selectedWeather.value === 'snow' ? 0.12 : 0.08,
    transparent: true,
    opacity: 0.75
  })
  weatherParticles = new THREE.Points(geo, mat)
  scene.add(weatherParticles)
}

// Ciclo Horario (Iluminación dinámica)
function updateLightingCycle() {
  if (!mainLight || !ambientLight || !rimLight) return
  if (selectedTimeOfDay.value === 'midnight') {
    ambientLight.intensity = 1.25
    mainLight.color.setHex(0xe0f2fe)
    mainLight.intensity = 2.2
    rimLight.color.setHex(0x38bdf8)
  } else if (selectedTimeOfDay.value === 'sunset') {
    ambientLight.intensity = 1.45
    mainLight.color.setHex(0xfde68a)
    mainLight.intensity = 2.6
    rimLight.color.setHex(0xf97316)
  } else {
    ambientLight.intensity = 1.85
    mainLight.color.setHex(0xffffff)
    mainLight.intensity = 2.9
    rimLight.color.setHex(0xfef08a)
  }
}

function getSquareAtNDC(ndcX: number, ndcY: number): string | null {
  if (!camera || !raycaster) return null
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera)
  const hits = raycaster.intersectObjects(Array.from(squareMeshes.values()), false)
  const firstHit = hits[0]
  if (firstHit) {
    return firstHit.object.userData.square || null
  }
  return null
}

function getWorldPointOnDragPlane(ndcX: number, ndcY: number): THREE.Vector3 | null {
  if (!camera || !raycaster) return null
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera)
  const target = new THREE.Vector3()
  const hit = raycaster.ray.intersectPlane(dragPlane, target)
  return hit ? target : null
}

// 1. DEDO ÍNDICE: Levanta la pieza (y = 0.85)
function handleHandHover(ndcX: number, ndcY: number, gesture: HandGesture) {
  if (showMainMenu.value) return
  const sq = getSquareAtNDC(ndcX, ndcY)
  hoveredSquare.value = sq

  if (liftedSquare.value && liftedSquare.value !== sq && liftedSquare.value !== selectedSquare.value) {
    const prevObj = pieceMeshes.get(liftedSquare.value)
    if (prevObj) gsap.to(prevObj.position, { y: 0.09, duration: 0.2 })
    liftedSquare.value = null
  }

  if (gesture === 'POINTING' && sq) {
    const piece = chess.get(sq as Square)
    if (piece && piece.color === chess.turn()) {
      const obj = pieceMeshes.get(sq)
      if (obj && liftedSquare.value !== sq) {
        liftedSquare.value = sq
        gsap.to(obj.position, { y: 0.85, duration: 0.22, ease: 'back.out(1.7)' })
        announceSystemStatus(`Índice sobre ${sq.toUpperCase()}: Cierra la mano para agarrar`, false)
      }
    }
  }
  refreshBoardColors()
}

// 2. CERRAR MANO (PUÑO): Selecciona la pieza para moverla
function handleFistGrabStart(ndcX: number, ndcY: number) {
  if (showMainMenu.value || chess.isGameOver()) return
  if (gameMode.value === 'bot' && chess.turn() === 'b') return

  const targetSq = liftedSquare.value || getSquareAtNDC(ndcX, ndcY)
  if (!targetSq) return

  const piece = chess.get(targetSq as Square)
  if (piece && piece.color === chess.turn()) {
    selectedSquare.value = targetSq
    const moves = chess.moves({ square: targetSq as Square, verbose: true })
    legalMoves.value = moves.map(m => m.to)

    const obj = pieceMeshes.get(targetSq)
    if (obj) {
      gsap.to(obj.position, { y: 0.95, duration: 0.18 })
    }

    announceSystemStatus('Pieza seleccionada', true)
    refreshBoardColors()
  }
}

// 3. ARRASTRAR CON MANO CERRADA
function handleFistDragMove(ndcX: number, ndcY: number) {
  if (!selectedSquare.value) return
  const draggedObj = pieceMeshes.get(selectedSquare.value)
  if (!draggedObj) return

  const worldPt = getWorldPointOnDragPlane(ndcX, ndcY)
  if (worldPt) {
    draggedObj.position.x = THREE.MathUtils.clamp(worldPt.x, -3.8, 3.8)
    draggedObj.position.z = THREE.MathUtils.clamp(worldPt.z, -3.8, 3.8)
    draggedObj.position.y = 0.95

    const underSq = worldToSquare(draggedObj.position.x, draggedObj.position.z)
    hoveredSquare.value = underSq
    refreshBoardColors()
  }
}

// 4. ABRIR MANO: Soltar pieza validando con chess.js
function handleOpenHandDrop(ndcX: number, ndcY: number) {
  if (!selectedSquare.value) return
  const fromSq = selectedSquare.value
  const draggedObj = pieceMeshes.get(fromSq)

  let dropSq = hoveredSquare.value || getSquareAtNDC(ndcX, ndcY)
  if (draggedObj && !dropSq) {
    dropSq = worldToSquare(draggedObj.position.x, draggedObj.position.z)
  }

  if (dropSq && legalMoves.value.includes(dropSq)) {
    commitMove(fromSq, dropSq)
  } else {
    if (draggedObj) {
      const orig = squareToWorld(fromSq)
      gsap.to(draggedObj.position, {
        x: orig.x,
        y: 0.09,
        z: orig.z,
        duration: 0.3,
        ease: 'power2.out'
      })
    }
    selectedSquare.value = null
    liftedSquare.value = null
    legalMoves.value = []
    announceSystemStatus('Movimiento inválido: la pieza vuelve a su casilla', false)
    refreshBoardColors()
  }
}

function commitMove(from: string, to: string, isAiMove = false) {
  const move = chess.move({ from, to, promotion: 'q' })
  if (!move) return

  moveHistory.value = [...chess.history()]
  currentTurnColor.value = chess.turn()
  selectedSquare.value = null
  liftedSquare.value = null
  legalMoves.value = []

  announceSystemStatus(`Pieza movida: ${move.san}`, !isAiMove)

  const movingObj = pieceMeshes.get(from)
  const dest = squareToWorld(to)

  if (movingObj) {
    gsap.to(movingObj.position, {
      x: dest.x,
      y: 0.09,
      z: dest.z,
      duration: 0.32,
      ease: 'power2.out',
      onComplete: () => {
        renderPieces()
        if (gameMode.value === 'bot' && !chess.isGameOver() && chess.turn() === 'b') {
          triggerStockfishMove()
        }
      }
    })
  } else {
    renderPieces()
  }
}

function onMouseClick(e: PointerEvent) {
  if (showMainMenu.value || !canvasContainer.value) return
  const rect = canvasContainer.value.getBoundingClientRect()
  const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1
  const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1
  const sq = getSquareAtNDC(ndcX, ndcY)
  if (!sq) return

  if (selectedSquare.value && legalMoves.value.includes(sq)) {
    commitMove(selectedSquare.value, sq)
    return
  }

  const piece = chess.get(sq as Square)
  if (piece && piece.color === chess.turn()) {
    selectedSquare.value = sq
    legalMoves.value = chess.moves({ square: sq as Square, verbose: true }).map(m => m.to)
    announceSystemStatus('Pieza seleccionada', true)
    refreshBoardColors()
  }
}

function initStockfish() {
  try {
    stockfishWorker = new Worker('/ia-worker.js')
    stockfishWorker.onmessage = e => {
      const msg = String(e.data || '')
      if (msg.startsWith('bestmove')) {
        const best = msg.split(' ')[1]
        if (best && best.length >= 4) {
          commitMove(best.slice(0, 2), best.slice(2, 4), true)
        }
      }
    }
    stockfishWorker.postMessage('uci')
  } catch {
    stockfishWorker = null
  }
}

function triggerStockfishMove() {
  if (stockfishWorker) {
    stockfishWorker.postMessage(`position fen ${chess.fen()}`)
    stockfishWorker.postMessage('go depth 10')
  } else {
    setTimeout(() => {
      const avail = chess.moves({ verbose: true })
      const pick = avail[Math.floor(Math.random() * avail.length)]
      if (pick) {
        commitMove(pick.from, pick.to, true)
      }
    }, 500)
  }
}

async function toggleCamera() {
  if (isCameraActive.value) {
    stopCamera()
  } else if (webcamVideo.value) {
    await startCamera(webcamVideo.value, skeletonCanvas.value)
  }
}

function resetGame() {
  startGameMode(gameMode.value)
}

function onResize() {
  if (!canvasContainer.value || !renderer || !camera) return
  camera.aspect = canvasContainer.value.clientWidth / canvasContainer.value.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(canvasContainer.value.clientWidth, canvasContainer.value.clientHeight)
}

onMounted(async () => {
  if (!canvasContainer.value) return

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(
    42,
    canvasContainer.value.clientWidth / canvasContainer.value.clientHeight,
    0.1,
    100
  )
  // Posición frontal detrás de las Blancas mirando hacia las Negras
  camera.position.set(0, 7.8, 9.2)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(canvasContainer.value.clientWidth, canvasContainer.value.clientHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  canvasContainer.value.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI / 2.15

  ambientLight = new THREE.AmbientLight(0xffffff, 1.35)
  scene.add(ambientLight)

  mainLight = new THREE.DirectionalLight(0xfffbeb, 2.4)
  mainLight.position.set(6, 15, 9)
  mainLight.castShadow = true
  mainLight.shadow.mapSize.width = 2048
  mainLight.shadow.mapSize.height = 2048
  scene.add(mainLight)

  rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4)
  rimLight.position.set(-7, 10, -8)
  scene.add(rimLight)

  raycaster = new THREE.Raycaster()
  dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.65)

  await loadPieceSTLGeometries()
  buildBoardWithCoordinates()
  renderPieces()
  updateWeatherParticles()
  updateLightingCycle()
  initStockfish()

  timerInterval = setInterval(() => {
    if (showMainMenu.value || chess.isGameOver()) return
    if (currentTurnColor.value === 'w' && whiteTime.value > 0) whiteTime.value--
    else if (currentTurnColor.value === 'b' && blackTime.value > 0) blackTime.value--
  }, 1000)

  window.addEventListener('resize', onResize)

  renderer.setAnimationLoop(() => {
    if (weatherParticles) {
      const posAttr = weatherParticles.geometry.getAttribute('position') as
        | THREE.BufferAttribute
        | undefined
      if (posAttr) {
        const posArray = posAttr.array as Float32Array
        for (let i = 1; i < posAttr.count * 3; i += 3) {
          const nextY = (posArray[i] ?? 0) - (selectedWeather.value === 'snow' ? 0.035 : 0.16)
          posArray[i] = nextY < -1 ? 16 : nextY
        }
        posAttr.needsUpdate = true
      }
    }
    controls.update()
    renderer.render(scene, camera)
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  if (timerInterval) clearInterval(timerInterval)
  if (renderer) renderer.setAnimationLoop(null)
  if (stockfishWorker) stockfishWorker.terminate()
})
</script>

<style scoped>
.chess-universe {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  font-family: system-ui, -apple-system, sans-serif;
  color: #f8fafc;
}

.canvas-holder {
  width: 100%;
  height: 100%;
}

/* ESTILOS DEL MENÚ PRINCIPAL RESTAURADO */
.menu-overlay {
  position: fixed;
  inset: 0;
  background: rgba(3, 7, 18, 0.78);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.menu-card {
  width: 440px;
  max-width: 92vw;
  max-height: 92vh;
  overflow-y: auto;
  background: #0b1120;
  border: 1px solid #d97706;
  border-radius: 14px;
  padding: 20px 24px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.85);
}

.guest-box {
  border: 1px solid #1e293b;
  border-radius: 12px;
  padding: 14px;
  text-align: center;
  background: rgba(15, 23, 42, 0.65);
}

.guest-title {
  margin: 0 0 10px 0;
  font-family: Georgia, serif;
  font-size: 0.95rem;
  color: #f8fafc;
}

.btn-auth {
  width: 100%;
  padding: 10px;
  background: #b45309;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-weight: 700;
  cursor: pointer;
}

.menu-divider {
  border: none;
  border-top: 1px solid #cbd5e1;
  margin: 16px 0;
}

.menu-field {
  margin-bottom: 12px;
}

.menu-field label {
  display: block;
  font-family: Georgia, serif;
  font-size: 0.88rem;
  color: #94a3b8;
  margin-bottom: 5px;
}

.menu-select {
  width: 100%;
  padding: 10px 12px;
  background: #172033;
  color: #f8fafc;
  border: 1px solid #334155;
  border-radius: 8px;
  font-size: 0.92rem;
}

.menu-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}

.mode-btn {
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: 8px;
  color: #ffffff;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
  transition: filter 0.15s;
}

.mode-btn:hover {
  filter: brightness(1.12);
}

.btn-bot {
  background: #d97706;
}
.btn-online {
  background: #2563eb;
}
.btn-puzzle {
  background: #059669;
}
.btn-local {
  background: #475569;
}

.spectate-row {
  display: flex;
  gap: 10px;
  margin-top: 14px;
}

.room-input {
  flex: 1;
  padding: 10px 12px;
  background: #172033;
  border: 1px solid #334155;
  border-radius: 8px;
  color: #f8fafc;
}

.btn-spectate {
  padding: 10px 16px;
  background: #7e22ce;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-weight: 700;
  cursor: pointer;
}

/* HUD Y BARRA SUPERIOR */
.top-bar {
  position: absolute;
  top: 12px;
  left: 16px;
  right: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 18px;
  background: rgba(10, 15, 29, 0.86);
  border: 1px solid rgba(251, 191, 36, 0.45);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  z-index: 20;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand h1 {
  font-size: 1rem;
  color: #fbbf24;
  margin: 0;
}

.turn-pill {
  padding: 4px 12px;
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
  background: rgba(245, 158, 11, 0.25);
  border: 1px solid #f59e0b;
  color: #fde68a;
}

.mode-tag {
  font-size: 0.78rem;
  color: #93c5fd;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bg-selector,
.btn {
  padding: 7px 11px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.4);
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
  font-size: 0.8rem;
  cursor: pointer;
}

.btn-menu {
  border-color: #d97706;
  background: rgba(217, 119, 6, 0.25);
  color: #fde68a;
  font-weight: 700;
}

.btn.active {
  border-color: #fbbf24;
  background: rgba(251, 191, 36, 0.2);
  color: #fde68a;
}

.clock-banner {
  position: absolute;
  top: 72px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 24px;
  align-items: center;
  padding: 7px 22px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 999px;
  font-size: 0.86rem;
  z-index: 20;
}

.voice-status {
  color: #34d399;
  font-weight: 700;
}

/* PLANILLA DE TORNEO */
.tournament-sheet {
  position: absolute;
  top: 122px;
  right: 18px;
  width: 290px;
  max-height: calc(100vh - 145px);
  background: #f8f5eb;
  color: #1c1917;
  border: 2px solid #78350f;
  border-radius: 10px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  z-index: 20;
  overflow: hidden;
  font-family: 'Courier New', Courier, monospace;
}

.sheet-header {
  padding: 10px 12px;
  background: #efe9d5;
  border-bottom: 2px solid #78350f;
}

.sheet-header h2 {
  margin: 0 0 6px 0;
  font-size: 0.9rem;
  text-align: center;
}

.sheet-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  font-size: 0.7rem;
}

.sheet-result {
  margin-top: 6px;
  padding-top: 4px;
  border-top: 1px dashed #a8a29e;
  display: flex;
  justify-content: space-between;
  font-size: 0.7rem;
  font-weight: 700;
}

.sheet-table-wrapper {
  overflow-y: auto;
  flex: 1;
}

.sheet-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.78rem;
}

.sheet-table th {
  background: #d6cebf;
  border: 1px solid #57534e;
  padding: 4px;
  position: sticky;
  top: 0;
}

.sheet-table td {
  border: 1px solid #78716c;
  padding: 3px 8px;
  height: 21px;
}

.move-num {
  width: 34px;
  text-align: center;
  background: #e7e0d0;
  font-weight: 700;
}

.move-cell {
  width: 42%;
  font-weight: 700;
  color: #0f172a;
}

/* HUD CÁMARA */
.hand-hud {
  position: absolute;
  bottom: 16px;
  left: 16px;
  width: 275px;
  background: rgba(10, 15, 29, 0.92);
  border: 1px solid rgba(56, 189, 248, 0.45);
  border-radius: 12px;
  padding: 10px;
  z-index: 20;
}

.video-wrapper {
  position: relative;
  width: 100%;
  height: 170px;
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

.hud-info p {
  margin: 4px 0;
  font-size: 0.78rem;
}

.badge-gesture {
  color: #38bdf8;
  font-weight: 700;
}
.gold-text {
  color: #fbbf24;
  font-weight: 700;
}
.help-tip {
  font-size: 0.71rem !important;
  color: #cbd5e1;
  line-height: 1.35;
}

.hand-cursor {
  position: fixed;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 2px solid #38bdf8;
  background: rgba(56, 189, 248, 0.25);
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 99;
}

.hand-cursor.fist {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.55);
  transform: translate(-50%, -50%) scale(0.88);
  box-shadow: 0 0 20px #f59e0b;
}

.hand-cursor.open_hand {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.45);
}
</style>
