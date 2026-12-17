<!-- app/components/TableroJuego.vue -->
<!-- Orquestador modular del tablero 3D que coordina los 15 managers y subcomponentes UI -->
<template>
  <div ref="rootContainer" class="chess-universe" :style="backgroundStyle">
    <!-- BARRA DE PROGRESO DE CARGA DE MODELOS 3D -->
    <div v-if="modelLoadProgress < 100" class="loading-pill">
      <span>⚡ Cargando piezas 3D ({{ modelLoadProgress }}%)...</span>
      <div class="loading-track">
        <div class="loading-fill" :style="{ width: `${modelLoadProgress}%` }"></div>
      </div>
    </div>

    <!-- TOASTS CENTRALIZADOS DE ERRORES Y NOTIFICACIONES -->
    <div class="toast-stack" aria-live="polite">
      <div v-for="t in toasts" :key="t.id" class="toast" :class="t.severity">
        <strong>{{ t.source }}:</strong> {{ t.message }}
      </div>
    </div>

    <!-- VELO MÁGICO DE TRANSICIÓN (LUMOS / APARICIÓN) AL ENTRAR AL DUELO -->
    <Transition name="lumos-veil">
      <div v-if="magicTransitionActive" class="lumos-transition-veil" aria-hidden="true">
        <div class="lumos-ring"></div>
        <div class="lumos-core"></div>
        <p class="lumos-caption">{{ magicTransitionCaption }}</p>
      </div>
    </Transition>

    <!-- TUTORIAL INTERACTIVO ANTES DEL MENÚ (SE PUEDE COMPLETAR U OMITIR) -->
    <Transition name="spell-modal">
      <TutorialModal
        v-if="showTutorial"
        @complete="handleTutorialDismiss"
        @skip="handleTutorialDismiss"
      />
    </Transition>

    <!-- MENÚ PRINCIPAL CON TRANSICIÓN MÁGICA -->
    <Transition name="hogwarts-portal">
      <MainMenuModal
        v-if="showMainMenu"
        :user="currentUser"
        :stats="statsSnapshot"
        :settings="settingsState"
        :engine-name="engineName"
        :can-resume="hasStartedAnyMatch"
        :menu-intro-playing="menuIntroPlaying"
        :menu-intro-blocked="menuIntroBlocked"
        :muted="settingsState.muted"
        @start-bot="handleStartBot"
        @start-local="handleStartLocal"
        @open-multiplayer="openMultiplayerModal"
        @open-trainer="openTrainerModal"
        @open-profile="openProfileModal"
        @open-settings="showSettingsModal = true"
        @open-auth="showAuthModal = true"
        @logout="handleLogout"
        @toggle-intro-audio="handleToggleIntroAudio"
        @open-tutorial="showTutorial = true"
        @update-settings="applySettingsPatch"
        @close="enterGameWithMagic('Regresando al Tablero Encantado...')"
      />
    </Transition>

    <!-- BARRA SUPERIOR HUD -->
    <GameHudTopBar
      v-if="!showMainMenu"
      :turn="gameState.status.turn"
      :in-check="gameState.status.inCheck"
      :is-game-over="gameState.status.isGameOver"
      :mode-label="activeModeLabel"
      :ai-thinking="gameState.aiThinking"
      :camera-preset="settingsState.cameraPreset"
      :is-camera-active="isCameraActive"
      :is-ar-supported="isArSupported"
      :is-ar-active="isArActive"
      :is-tabletop-fallback="isTabletopFallback"
      :show-analysis="showAnalysisPanel"
      :show-scoresheet="showScoresheet"
      :muted="settingsState.muted"
      @open-menu="showMainMenu = true"
      @camera-preset="setCameraPreset"
      @reset-camera="resetCamera"
      @flip-board="flipBoard"
      @toggle-hands="toggleHandCamera"
      @toggle-ar="toggleAr"
      @toggle-analysis="toggleAnalysisPanel"
      @open-trainer="openTrainerModal"
      @open-multiplayer="openMultiplayerModal"
      @open-profile="openProfileModal"
      @toggle-scoresheet="showScoresheet = !showScoresheet"
      @toggle-mute="toggleMute"
      @open-settings="showSettingsModal = true"
    />

    <!-- BANNER DE RELOJES Y ESTADO -->
    <div v-if="!showMainMenu" class="clock-banner">
      <div class="clock-side" :class="{ active: gameState.status.turn === 'w' && !gameState.status.isGameOver }">
        <span>♔ {{ gameState.whitePlayerName }}</span>
        <strong>{{ formatClock(gameState.whiteTimeSeconds) }}</strong>
      </div>
      <span class="status-text">{{ gameState.announcement }}</span>
      <div class="clock-side" :class="{ active: gameState.status.turn === 'b' && !gameState.status.isGameOver }">
        <span>♚ {{ gameState.blackPlayerName }}</span>
        <strong>{{ formatClock(gameState.blackTimeSeconds) }}</strong>
      </div>
    </div>

    <!-- BANNER DE OFERTA DE TABLAS ONLINE -->
    <div
      v-if="onlineRoom && onlineRoom.drawOfferBy && onlineRoom.drawOfferBy !== onlineRoom.yourRole && onlineRoom.yourRole !== 'spectator'"
      class="inline-banner draw-banner"
    >
      <span>🤝 Tu rival ofrece tablas. ¿Aceptar?</span>
      <div class="banner-btns">
        <button class="b-btn green" @click="respondOnlineDraw(true)">Aceptar</button>
        <button class="b-btn red" @click="respondOnlineDraw(false)">Rechazar</button>
      </div>
    </div>

    <!-- BANNER DE PUZZLE ACTIVO -->
    <div v-if="!showMainMenu && gameState.mode === 'puzzle' && trainer.activePuzzle.value" class="inline-banner puzzle-banner">
      <div>
        <strong>🧩 {{ trainer.activePuzzle.value.titulo }}</strong>
        <span class="p-fb"> — {{ trainer.feedback.value }}</span>
      </div>
      <div class="banner-btns">
        <button class="b-btn gold" @click="showPuzzleHint">💡 Pista</button>
        <button class="b-btn green" @click="loadNextPuzzle">➡️ Siguiente</button>
      </div>
    </div>

    <!-- BANNER DE FIN DE PARTIDA -->
    <div v-if="!showMainMenu && gameState.status.isGameOver && gameState.mode !== 'puzzle'" class="inline-banner gameover-banner">
      <strong>🏁 {{ gameState.status.statusText }}</strong>
      <div class="banner-btns">
        <button class="b-btn blue" @click="openFullReview">🧠 Analizar Partida</button>
        <button v-if="gameState.mode !== 'online'" class="b-btn gold" @click="restartCurrentMode">
          🔄 Revancha
        </button>
        <button class="b-btn" @click="showMainMenu = true">🏠 Menú</button>
      </div>
    </div>

    <!-- PANEL LATERAL DE ANÁLISIS STOCKFISH 18 -->
    <AnalysisPanel
      v-if="!showMainMenu && showAnalysisPanel"
      :engine-name="engineName"
      :evaluation="positionEval"
      :evaluating="evaluatingPosition"
      :analyzing-game="analyzingGame"
      :analysis-progress="analysisProgress"
      :summary="analysisSummary"
      :coach-tip="analysisCoachTip"
      :history-length="gameState.history.length"
      @close="showAnalysisPanel = false"
      @evaluate-now="evaluateCurrentPosition"
      @show-best-hint="showBestMoveHint"
      @analyze-game="runFullGameAnalysis"
      @inspect-fen="inspectAnalysisPosition"
    />

    <!-- PLANILLA OFICIAL DE TORNEO -->
    <ScoresheetPanel
      v-if="!showMainMenu && showScoresheet"
      :white-name="gameState.whitePlayerName"
      :black-name="gameState.blackPlayerName"
      :history="gameState.history"
      :material="gameState.status.material"
      :fen="gameState.status.fen"
      :pgn="gameState.status.pgn"
      :mode="gameState.mode"
      :is-game-over="gameState.status.isGameOver"
      :is-spectator="gameState.isSpectator"
      @undo="handleUndo"
      @draw="handleDrawOffer"
      @resign="handleResign"
      @reset="restartCurrentMode"
    />

    <!-- HUD DE MANOS MEDIAPIPE Y CONTROLES WEBXR AR -->
    <HandTrackingHud
      ref="handHudRef"
      :is-camera-active="isCameraActive"
      :hand-detected="handDetected"
      :current-gesture="currentGesture"
      :cursor-screen="cursorScreen"
      :hovered-square="hoveredSquare"
      :tracking-quality="trackingQuality"
      :hand-distance-estimate="handDistanceEstimate"
      :sensitivity="handSensitivity"
      :dominant-hand="dominantHand"
      :is-ar-active="isArActive"
      :is-ar-anchored="isArAnchored"
      :is-tabletop-fallback="isTabletopFallback"
      :ar-status-message="arStatusMessage"
      @update-sensitivity="v => applySettingsPatch({ handSensitivity: v })"
      @toggle-dominant="toggleDominantHand"
      @cancel-grab="cancelHandGrab('Cancelado manualmente')"
      @exit-ar="exitAr"
      @toggle-ar-anchor="toggleAnchorLock"
      @ar-scale="scaleArBoard"
      @ar-rotate="rotateArBoard"
    />

    <!-- MODALES CON TRANSICIONES MÁGICAS -->
    <Transition name="spell-modal">
      <PromotionModal
        v-if="gameState.pendingPromotion"
        :color="gameState.pendingPromotion.color"
        @select="p => gameManager.confirmPromotion(p)"
        @cancel="gameManager.cancelPromotion()"
      />
    </Transition>

    <Transition name="spell-modal">
      <AuthModal
        v-if="showAuthModal"
        :auth-manager="authManager"
        @auth-success="handleAuthSuccess"
        @close="showAuthModal = false"
      />
    </Transition>

    <Transition name="spell-modal">
      <TrainerModal
        v-if="showTrainerModal"
        :puzzles="trainer.puzzles.value"
        :filtered-puzzles="trainer.filteredPuzzles.value"
        :active-puzzle="trainer.activePuzzle.value"
        :solved-ids="trainer.solvedIds.value"
        :score="trainer.score.value"
        :streak="trainer.streak.value"
        :selected-category="trainer.selectedCategory.value"
        :selected-difficulty="trainer.selectedDifficulty.value"
        @close="showTrainerModal = false"
        @select-puzzle="startSelectedPuzzle"
        @start-random="loadNextPuzzle"
        @update-category="v => (trainer.selectedCategory.value = v)"
        @update-difficulty="v => (trainer.selectedDifficulty.value = v)"
      />
    </Transition>

    <Transition name="spell-modal">
      <MultiplayerModal
        v-if="showMultiplayerModal"
        :connection-status="mpStatus"
        :connection-message="mpMessage"
        :active-room="onlineRoom"
        :public-rooms="publicRooms"
        :is-searching="mpSearching"
        @close="showMultiplayerModal = false"
        @create-room="handleCreateOnlineRoom"
        @join-room="handleJoinOnlineRoom"
        @spectate-room="handleSpectateOnlineRoom"
        @matchmaking="handleStartMatchmaking"
        @cancel-matchmaking="multiplayerManager.cancelMatchmaking()"
        @refresh-rooms="multiplayerManager.refreshPublicRooms()"
        @leave-room="handleLeaveOnlineRoom"
      />
    </Transition>

    <Transition name="spell-modal">
      <ProfileStatsModal
        v-if="showProfileModal"
        :user="currentUser"
        :stats="statsSnapshot"
        :current-skin="settingsState.pieceSkin"
        :current-scenario="settingsState.scenario"
        @close="showProfileModal = false"
        @equip-skin="skin => applySettingsPatch({ pieceSkin: skin })"
        @equip-scenario="sc => applySettingsPatch({ scenario: sc })"
      />
    </Transition>

    <Transition name="spell-modal">
      <SettingsModal
        v-if="showSettingsModal"
        :settings="settingsState"
        @close="showSettingsModal = false"
        @update-settings="applySettingsPatch"
        @reset-defaults="resetSettingsDefaults"
        @rotate-pieces="rotatePiecesFacing"
      />
    </Transition>

    <!-- LIENZO 3D THREE.JS -->
    <div
      ref="canvasContainer"
      class="canvas-holder"
      @pointerdown="onPointerDown"
      @pointerup="onPointerUp"
      @pointermove="onPointerMove"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { ErrorManager, type AppNotification } from '../core/ErrorManager'
import { SCENARIOS, SettingsManager } from '../core/SettingsManager'
import { AudioManager } from '../core/AudioManager'
import { AuthenticationManager } from '../core/AuthenticationManager'
import { StatisticsManager, type ComputedStatsSnapshot } from '../core/StatisticsManager'
import { AIManager } from '../core/AIManager'
import { MultiplayerManager } from '../core/MultiplayerManager'
import { GameManager, type GameStateSnapshot } from '../core/GameManager'
import { ThreeSceneManager } from '../core/ThreeSceneManager'
import { CameraController } from '../core/CameraController'
import { ChessBoardManager, squareToWorld, worldToSquare } from '../core/ChessBoardManager'
import { ChessPieceManager } from '../core/ChessPieceManager'
import { AnimationManager } from '../core/AnimationManager'
import { useHandTracking, type HandGesture } from '../composables/useHandTracking'
import { useWebXR } from '../composables/useWebXR'
import { useChessTrainer } from '../composables/useChessTrainer'
import type {
  AIProfileId,
  CameraPreset,
  ChessPuzzle,
  ConnectionStatus,
  GameAnalysisSummary,
  MoveRecord,
  OnlineRoomState,
  PieceColor,
  PositionEvaluation,
  PublicRoomSummary,
  UserProfile,
  UserSettings
} from '../../shared/chess/types'

const runtimeConfig = useRuntimeConfig()
const rootContainer = ref<HTMLDivElement | null>(null)
const canvasContainer = ref<HTMLDivElement | null>(null)
const handHudRef = ref<{
  videoEl: HTMLVideoElement | null
  canvasEl: HTMLCanvasElement | null
} | null>(null)

// ===== INSTANCIACIÓN DE MANAGERS MODULARES =====
const errorManager = new ErrorManager()
const settingsManager = new SettingsManager()
const audioManager = new AudioManager(settingsManager)
const authManager = new AuthenticationManager()
const statsManager = new StatisticsManager(authManager)
const aiManager = new AIManager()
const trainer = useChessTrainer()

// Estado reactivo UI
const settingsState = ref<UserSettings>(settingsManager.getAll())
const currentUser = ref<UserProfile | null>(authManager.getUser())
const statsSnapshot = ref<ComputedStatsSnapshot>(statsManager.getSnapshot())
const toasts = ref<AppNotification[]>([])
const modelLoadProgress = ref(0)
const engineName = ref(aiManager.getEngineName())

const showMainMenu = ref(true)
const showTutorial = ref(false)
const hasStartedAnyMatch = ref(false)
const showScoresheet = ref(true)
const showAnalysisPanel = ref(false)
const showAuthModal = ref(false)
const showTrainerModal = ref(false)
const showMultiplayerModal = ref(false)
const showProfileModal = ref(false)
const showSettingsModal = ref(false)

// Música de intro del menú y transición mágica Lumos
const menuIntroPlaying = ref(false)
const menuIntroBlocked = ref(false)
const magicTransitionActive = ref(false)
const magicTransitionCaption = ref('Invocando el Tablero Mágico...')
let magicTransitionTimer: ReturnType<typeof setTimeout> | null = null

// Multijugador estado reactivo
const mpStatus = ref<ConnectionStatus>('disconnected')
const mpMessage = ref('Sin conectar al servidor Socket.io')
const onlineRoom = ref<OnlineRoomState | null>(null)
const publicRooms = ref<PublicRoomSummary[]>([])
const mpSearching = ref(false)

// Análisis IA estado reactivo
const positionEval = ref<PositionEvaluation | null>(null)
const evaluatingPosition = ref(false)
const analyzingGame = ref(false)
const analysisProgress = ref(0)
const analysisSummary = ref<GameAnalysisSummary | null>(null)
const analysisCoachTip = ref('')

// Hover y arrastre gestual
const hoveredSquare = ref<string | null>(null)
let liftedSquare: string | null = null
let handDraggingSquare: string | null = null
let pointerDownPos: { x: number; y: number } | null = null
let lastMatchTimeControl = 600
let lastBotProfile: AIProfileId = 'equilibrado'
let lastPlayerColor: PieceColor = 'w'
let puzzlePlayedUcis: string[] = []

// Managers 3D (creados en onMounted)
let sceneManager: ThreeSceneManager | null = null
let cameraController: CameraController | null = null
let boardManager: ChessBoardManager | null = null
let pieceManager: ChessPieceManager | null = null
let animationManager: AnimationManager | null = null

const multiplayerManager = new MultiplayerManager(
  String(runtimeConfig.public?.socketUrl || 'http://localhost:3001'),
  {
    onConnectionChange: (status, msg) => {
      mpStatus.value = status
      mpMessage.value = msg || status
    },
    onRoomUpdate: room => {
      onlineRoom.value = room
      if (room) {
        hasStartedAnyMatch.value = true
        gameManager.syncOnlineRoomState(room)
        if (room.status === 'playing' || room.yourRole === 'spectator') {
          showMultiplayerModal.value = false
          if (showMainMenu.value) {
            enterGameWithMagic(`Conectando a la Sala ${room.code}...`)
          }
        }
      }
    },
    onMoveAccepted: payload => {
      gameManager.applyOnlineAcceptedMove(payload)
    },
    onClockTick: payload => {
      gameManager.updateOnlineClocks(payload.whiteTimeMs, payload.blackTimeMs)
    },
    onPublicRoomsUpdate: rooms => {
      publicRooms.value = rooms
    },
    onMatchmakingStatus: searching => {
      mpSearching.value = searching
    },
    onGameFinished: room => {
      onlineRoom.value = room
      gameManager.syncOnlineRoomState(room)
      refreshStats()
    },
    onServerError: (_code, message) => {
      errorManager.notify('Multijugador', message, 'warning')
    }
  }
)

const gameManager = new GameManager({
  ai: aiManager,
  audio: audioManager,
  auth: authManager,
  stats: statsManager,
  settings: settingsManager,
  errors: errorManager,
  multiplayer: multiplayerManager
})

const gameState = ref<GameStateSnapshot>(gameManager.getSnapshot())

// ===== SEGUIMIENTO DE MANOS MEDIAPIPE =====
const {
  isCameraActive,
  handDetected,
  currentGesture,
  cursorScreen,
  sensitivity: handSensitivity,
  dominantHand,
  trackingQuality,
  handDistanceEstimate,
  updateCalibration,
  startCamera,
  stopCamera
} = useHandTracking({
  onHoverMove: (ndcX, ndcY, gesture) => handleHandHover(ndcX, ndcY, gesture),
  onGrabStart: (ndcX, ndcY) => handleHandGrabStart(ndcX, ndcY),
  onDragMove: (ndcX, ndcY) => handleHandDragMove(ndcX, ndcY),
  onDropRelease: (ndcX, ndcY) => handleHandDropRelease(ndcX, ndcY),
  onGrabCancel: reason => cancelHandGrab(reason)
})

// ===== REALIDAD AUMENTADA WEBXR =====
const {
  isArSupported,
  isArActive,
  isArAnchored,
  isTabletopFallback,
  arStatusMessage,
  checkArSupport,
  toggleArSession,
  exitArSession,
  toggleAnchorLock,
  scaleArBoard,
  rotateArBoard,
  updateArHitTest
} = useWebXR({
  onSelectRay: (origin, direction) => {
    if (!boardManager) return
    const sq = boardManager.getSquareFromRay(origin, direction)
    if (sq) gameManager.selectSquare(sq)
  },
  onSessionToggle: active => {
    sceneManager?.setArTransparencyMode(active)
  }
})

// ===== COMPUTED =====
const backgroundStyle = computed(() => {
  const sc = SCENARIOS[settingsState.value.scenario] ?? SCENARIOS.great_hall
  if (!sc.backgroundImage) {
    return { background: sc.backgroundGradient }
  }
  return {
    backgroundImage: `${sc.backgroundGradient}, url('${sc.backgroundImage}')`,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  }
})

const activeModeLabel = computed(() => {
  if (gameState.value.mode === 'bot') return `vs Stockfish (${gameState.value.aiProfile})`
  if (gameState.value.mode === 'online') {
    return onlineRoom.value
      ? `Online • Sala ${onlineRoom.value.code}${gameState.value.isSpectator ? ' (Espectador)' : ''}`
      : 'Online (Socket.io)'
  }
  if (gameState.value.mode === 'puzzle') return 'Entrenador / Puzzle'
  return 'Duelo Local (2J)'
})

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

// ===== SINCRONIZACIÓN VISUAL 3D =====
function refreshBoardHighlights() {
  if (!boardManager || !pieceManager) return
  const snap = gameManager.getSnapshot()
  pieceManager.setSelectedSquare(snap.selectedSquare)
  boardManager.updateHighlights({
    selectedSquare: snap.selectedSquare,
    hoveredSquare: hoveredSquare.value,
    legalTargets: snap.legalTargets,
    captureTargets: snap.captureTargets,
    lastMoveFrom: snap.status.lastMove?.from ?? null,
    lastMoveTo: snap.status.lastMove?.to ?? null,
    checkedKingSquare: snap.status.checkedKingSquare,
    hintFrom: snap.hintFrom,
    hintTo: snap.hintTo
  })
}

async function refreshStats() {
  statsSnapshot.value = await statsManager.refreshFromServer()
}

// ===== CONFIGURACIÓN Y PREFERENCIAS =====
function applySettingsPatch(patch: Partial<UserSettings>) {
  const next = settingsManager.update(patch)
  settingsState.value = next
  const quality = settingsManager.getEffectiveQuality()

  if (patch.quality !== undefined || patch.performanceMode !== undefined) {
    sceneManager?.applyQuality(quality)
    pieceManager?.setLodMode(quality.useLowPolyLod, quality.clearcoatEnabled)
    boardManager?.applyScenarioTheme(next.scenario, quality.clearcoatEnabled)
  }
  if (patch.scenario !== undefined) {
    sceneManager?.applyScenario(next.scenario)
    boardManager?.applyScenarioTheme(next.scenario, quality.clearcoatEnabled)
  }
  if (patch.weather !== undefined) {
    sceneManager?.applyWeather(next.weather)
  }
  if (patch.timeOfDay !== undefined) {
    sceneManager?.applyTimeOfDay(next.timeOfDay)
  }
  if (patch.pieceSkin !== undefined || patch.holographicMode !== undefined) {
    pieceManager?.setSkin(next.pieceSkin, next.holographicMode)
  }
  if (patch.showCoordinates !== undefined) {
    boardManager?.setCoordinatesVisible(next.showCoordinates)
  }
  if (patch.animationSpeed !== undefined || patch.reducedMotion !== undefined) {
    animationManager?.configure(next.animationSpeed, next.reducedMotion)
    cameraController?.setReducedMotion(next.reducedMotion)
  }
  if (
    patch.dominantHand !== undefined ||
    patch.handSensitivity !== undefined ||
    patch.handMinConfidence !== undefined ||
    patch.handHoldFrames !== undefined
  ) {
    updateCalibration({
      dominantHand: next.dominantHand,
      sensitivity: next.handSensitivity,
      minConfidence: next.handMinConfidence,
      holdFrames: next.handHoldFrames
    })
  }

  if (authManager.isAuthenticated()) {
    authManager.savePreferences(patch)
  }
}

function resetSettingsDefaults() {
  const def = settingsManager.resetDefaults()
  applySettingsPatch(def)
  errorManager.notify('Configuración', 'Valores predeterminados restaurados.', 'info')
}

function rotatePiecesFacing() {
  pieceManager?.rotateFacingOffset()
  errorManager.notify('Tablero 3D', 'Orientación de las piezas girada 90°.', 'info')
}

// ===== TRANSICIÓN MÁGICA Y CICLO DE MÚSICA DE INTRO =====
function triggerMagicTransition(caption: string) {
  if (settingsState.value.reducedMotion) return
  magicTransitionCaption.value = caption
  magicTransitionActive.value = true
  audioManager.playSfx('spell_transition')
  if (magicTransitionTimer) clearTimeout(magicTransitionTimer)
  magicTransitionTimer = setTimeout(() => {
    magicTransitionActive.value = false
  }, 780)
}

function enterGameWithMagic(caption: string) {
  audioManager.stopMenuIntro(520)
  triggerMagicTransition(caption)
  showMainMenu.value = false
}

const TUTORIAL_STORAGE_KEY = 'hp_chess_tutorial_seen_v1'

function handleTutorialDismiss(dontShowAgain: boolean) {
  showTutorial.value = false
  if (dontShowAgain && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, '1')
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }
}

function handleToggleIntroAudio() {
  if (settingsState.value.muted) {
    applySettingsPatch({ muted: false })
    audioManager.playMenuIntro()
    return
  }
  if (menuIntroPlaying.value) {
    audioManager.stopMenuIntro(250)
  } else {
    audioManager.playMenuIntro()
  }
}

watch(showMainMenu, isMenuOpen => {
  if (isMenuOpen) {
    audioManager.playMenuIntro()
  } else {
    audioManager.stopMenuIntro(520)
  }
})

// ===== MODOS DE PARTIDA =====
function handleStartBot(payload: {
  timeControlSeconds: number
  aiProfile: AIProfileId
  playerColor: PieceColor
}) {
  lastMatchTimeControl = payload.timeControlSeconds
  lastBotProfile = payload.aiProfile
  lastPlayerColor = payload.playerColor
  hasStartedAnyMatch.value = true
  enterGameWithMagic('Invocando Duelo contra Stockfish 18...')
  audioManager.unlockAndStartAmbient()
  analysisSummary.value = null
  positionEval.value = null
  gameManager.startNewMatch({
    mode: 'bot',
    timeControlSeconds: payload.timeControlSeconds,
    aiProfile: payload.aiProfile,
    playerColor: payload.playerColor
  })
}

function handleStartLocal(payload: { timeControlSeconds: number }) {
  lastMatchTimeControl = payload.timeControlSeconds
  hasStartedAnyMatch.value = true
  enterGameWithMagic('Preparando Duelo Local de Magos...')
  audioManager.unlockAndStartAmbient()
  analysisSummary.value = null
  positionEval.value = null
  gameManager.startNewMatch({
    mode: 'local',
    timeControlSeconds: payload.timeControlSeconds
  })
}

function restartCurrentMode() {
  analysisSummary.value = null
  positionEval.value = null
  if (gameState.value.mode === 'puzzle') {
    loadNextPuzzle()
  } else if (gameState.value.mode === 'bot') {
    handleStartBot({
      timeControlSeconds: lastMatchTimeControl,
      aiProfile: lastBotProfile,
      playerColor: lastPlayerColor
    })
  } else {
    handleStartLocal({ timeControlSeconds: lastMatchTimeControl })
  }
}

// ===== ENTRENADOR Y PUZZLES =====
function openTrainerModal() {
  trainer.syncFromApi()
  showTrainerModal.value = true
}

function startSelectedPuzzle(puzzle: ChessPuzzle) {
  trainer.startPuzzle(puzzle)
  puzzlePlayedUcis = []
  hasStartedAnyMatch.value = true
  showTrainerModal.value = false
  enterGameWithMagic(`Cargando Desafío: ${puzzle.titulo}`)
  audioManager.unlockAndStartAmbient()
  gameManager.startNewMatch({
    mode: 'puzzle',
    fen: puzzle.fen
  })
}

function loadNextPuzzle() {
  const next = trainer.startPuzzle()
  if (next) startSelectedPuzzle(next)
}

function showPuzzleHint() {
  const hint = trainer.requestHint()
  if (hint && hint.fromSquare && hint.toSquare) {
    gameManager.setHintSquares(hint.fromSquare, hint.toSquare)
  }
}

async function handlePuzzleMovePlayed(move: MoveRecord) {
  puzzlePlayedUcis.push(move.uci)
  const res = trainer.evaluatePlayerMove(move.uci, gameManager.engine)

  if (!res.correct) {
    audioManager.playSfx('puzzle_fail')
    puzzlePlayedUcis.pop()
    setTimeout(() => {
      gameManager.engine.undo()
      pieceManager?.syncBoardPieces(gameManager.engine.getBoardPieces())
      refreshBoardHighlights()
    }, 380)
    return
  }

  audioManager.playSfx('puzzle_success')
  if (res.opponentReplyUci) {
    puzzlePlayedUcis.push(res.opponentReplyUci)
    setTimeout(() => {
      gameManager.applyForcedMoveUci(res.opponentReplyUci!)
    }, 450)
    return
  }

  if (res.completed && trainer.activePuzzle.value) {
    const recordRes = await statsManager.recordPuzzleSolved(
      trainer.activePuzzle.value.id,
      puzzlePlayedUcis,
      trainer.hintsShown.value,
      trainer.attempts.value
    )
    await refreshStats()
    errorManager.notify('Entrenador', res.message, 'success')
    if (recordRes.newlyUnlocked.length > 0) {
      audioManager.playSfx('achievement')
      errorManager.notify('Logro', '¡Nuevo logro de Puzzles desbloqueado!', 'success')
    }
  }
}

// ===== MULTIJUGADOR ONLINE =====
function openMultiplayerModal() {
  showMultiplayerModal.value = true
  multiplayerManager.connect()
}

function handleCreateOnlineRoom(payload: {
  timeControlSeconds: number
  incrementSeconds: number
  isPrivate: boolean
  preferredColor: PieceColor | 'random'
}) {
  const u = currentUser.value
  multiplayerManager.createRoom({
    username: u?.username || 'Mago_Invitado',
    elo: statsSnapshot.value.elo,
    ...payload
  })
}

function handleJoinOnlineRoom(code: string) {
  const u = currentUser.value
  multiplayerManager.joinRoomByCode(code, u?.username || 'Mago_Invitado', statsSnapshot.value.elo)
}

function handleSpectateOnlineRoom(code: string) {
  multiplayerManager.spectateRoom(code)
}

function handleStartMatchmaking(timeControlSeconds: number) {
  const u = currentUser.value
  multiplayerManager.startMatchmaking(
    u?.username || 'Mago_Invitado',
    timeControlSeconds,
    statsSnapshot.value.elo
  )
}

function handleLeaveOnlineRoom() {
  multiplayerManager.leaveRoom()
  onlineRoom.value = null
}

function respondOnlineDraw(accept: boolean) {
  multiplayerManager.respondDraw(accept)
}

// ===== ANÁLISIS STOCKFISH 18 =====
function toggleAnalysisPanel() {
  showAnalysisPanel.value = !showAnalysisPanel.value
  if (showAnalysisPanel.value) {
    evaluateCurrentPosition()
  }
}

async function evaluateCurrentPosition() {
  evaluatingPosition.value = true
  try {
    const result = await aiManager.evaluatePosition(gameManager.engine.getFen(), 12, 3)
    positionEval.value = result
    engineName.value = aiManager.getEngineName()
  } finally {
    evaluatingPosition.value = false
  }
}

function showBestMoveHint() {
  const best = positionEval.value?.bestMove
  if (!best || best.length < 4) return
  gameManager.setHintSquares(best.slice(0, 2), best.slice(2, 4))
  errorManager.notify(
    'Stockfish 18',
    `Mejor jugada recomendada: ${positionEval.value?.bestMoveSan || best}`,
    'info'
  )
}

async function runFullGameAnalysis() {
  const hist = gameManager.engine.getHistory()
  if (hist.length === 0) return
  analyzingGame.value = true
  analysisProgress.value = 0
  try {
    const summary = await aiManager.analyzeGame(hist, 10, pct => {
      analysisProgress.value = pct
    })
    analysisSummary.value = summary
    const coach = trainer.buildCoachingRecommendations(summary.moves)
    analysisCoachTip.value = coach.summaryTip
  } finally {
    analyzingGame.value = false
  }
}

function openFullReview() {
  showAnalysisPanel.value = true
  runFullGameAnalysis()
}

function inspectAnalysisPosition(_fen: string, bestUci: string | null) {
  if (bestUci && bestUci.length >= 4) {
    gameManager.setHintSquares(bestUci.slice(0, 2), bestUci.slice(2, 4))
  }
}

// ===== PERFIL Y AUTH =====
async function openProfileModal() {
  await refreshStats()
  showProfileModal.value = true
}

async function handleAuthSuccess(user: UserProfile) {
  currentUser.value = user
  multiplayerManager.setAuthToken(authManager.getToken())
  if (user.preferencias) {
    applySettingsPatch(user.preferencias)
  }
  await refreshStats()
  errorManager.notify('Cuenta', `Bienvenido de nuevo, ${user.username}.`, 'success')
}

async function handleLogout() {
  await authManager.logout()
  currentUser.value = null
  multiplayerManager.setAuthToken(null)
  await refreshStats()
  errorManager.notify('Cuenta', 'Sesión cerrada correctamente.', 'info')
}

// ===== CÁMARA, AUDIO, AR, GESTOS Y ACCIONES =====
function setCameraPreset(preset: CameraPreset) {
  applySettingsPatch({ cameraPreset: preset })
  cameraController?.applyPreset(preset, true)
}

function resetCamera() {
  applySettingsPatch({ cameraPreset: 'classic' })
  cameraController?.resetCamera()
}

function flipBoard() {
  cameraController?.flipSide()
}

function toggleMute() {
  const muted = audioManager.toggleMute()
  settingsState.value = settingsManager.getAll()
  errorManager.notify('Audio', muted ? 'Audio silenciado.' : 'Audio activado.', 'info')
}

function handleUndo() {
  if (!gameManager.undoMove()) {
    errorManager.notify('Partida', 'No es posible deshacer en este momento.', 'warning')
  }
}

function handleDrawOffer() {
  gameManager.offerOrAgreeDraw()
}

function handleResign() {
  gameManager.resign()
}

async function toggleHandCamera() {
  if (isCameraActive.value) {
    stopCamera()
  } else if (handHudRef.value?.videoEl) {
    await startCamera(handHudRef.value.videoEl, handHudRef.value.canvasEl)
  }
}

function toggleDominantHand() {
  const next = dominantHand.value === 'right' ? 'left' : 'right'
  applySettingsPatch({ dominantHand: next })
}

async function toggleAr() {
  if (!sceneManager || !boardManager) return
  await toggleArSession(
    sceneManager.renderer,
    sceneManager.scene,
    boardManager.boardGroup,
    rootContainer.value
  )
}

async function exitAr() {
  await exitArSession()
  if (isTabletopFallback.value && sceneManager && boardManager) {
    await toggleArSession(sceneManager.renderer, sceneManager.scene, boardManager.boardGroup)
  }
}

// ===== INTERACCIÓN DE GESTOS MEDIAPIPE =====
function handleHandHover(ndcX: number, ndcY: number, gesture: HandGesture) {
  if (showMainMenu.value || !boardManager || !cameraController) return
  const sq = boardManager.getSquareAtNDC(ndcX, ndcY, cameraController.camera)
  hoveredSquare.value = sq

  if (liftedSquare && liftedSquare !== sq && liftedSquare !== gameState.value.selectedSquare) {
    animationManager?.animatePieceReturn(liftedSquare)
    liftedSquare = null
  }

  if (gesture === 'POINTING' && sq && gameManager.canUserInteractWithBoard()) {
    const p = gameManager.engine.getPiece(sq)
    if (p && p.color === gameManager.engine.getTurn() && liftedSquare !== sq) {
      liftedSquare = sq
      animationManager?.animatePieceLift(sq, 0.82)
    }
  }
  refreshBoardHighlights()
}

function handleHandGrabStart(ndcX: number, ndcY: number) {
  if (showMainMenu.value || !boardManager || !cameraController || !gameManager.canUserInteractWithBoard()) {
    return
  }
  const targetSq = liftedSquare || boardManager.getSquareAtNDC(ndcX, ndcY, cameraController.camera)
  if (!targetSq) return

  const res = gameManager.selectSquare(targetSq)
  if (res.action === 'selected') {
    handDraggingSquare = targetSq
    animationManager?.animatePieceLift(targetSq, 0.96)
  }
}

function handleHandDragMove(ndcX: number, ndcY: number) {
  if (!handDraggingSquare || !boardManager || !pieceManager || !cameraController) return
  const obj = pieceManager.getPieceObject(handDraggingSquare)
  if (!obj) return
  const pt = boardManager.getWorldPointOnDragPlane(ndcX, ndcY, cameraController.camera)
  if (!pt) return
  obj.position.x = THREE.MathUtils.clamp(pt.x, -3.85, 3.85)
  obj.position.z = THREE.MathUtils.clamp(pt.z, -3.85, 3.85)
  obj.position.y = 0.96
  hoveredSquare.value = worldToSquare(obj.position.x, obj.position.z)
  refreshBoardHighlights()
}

function handleHandDropRelease(ndcX: number, ndcY: number) {
  if (!handDraggingSquare || !boardManager || !pieceManager || !cameraController) return
  const fromSq = handDraggingSquare
  handDraggingSquare = null
  liftedSquare = null

  const obj = pieceManager.getPieceObject(fromSq)
  let dropSq = hoveredSquare.value || boardManager.getSquareAtNDC(ndcX, ndcY, cameraController.camera)
  if (!dropSq && obj) {
    dropSq = worldToSquare(obj.position.x, obj.position.z)
  }

  if (dropSq && gameState.value.legalTargets.includes(dropSq)) {
    gameManager.attemptMove(fromSq, dropSq)
  } else {
    animationManager?.animatePieceReturn(fromSq)
    gameManager.clearSelection()
    audioManager.playSfx('illegal')
  }
}

function cancelHandGrab(reason: string) {
  if (handDraggingSquare) {
    animationManager?.animatePieceReturn(handDraggingSquare)
    handDraggingSquare = null
  }
  if (liftedSquare) {
    animationManager?.animatePieceReturn(liftedSquare)
    liftedSquare = null
  }
  gameManager.clearSelection()
  if (reason) {
    gameManager.setAnnouncement(reason, false)
  }
}

// ===== INTERACCIÓN DE RATÓN, TÁCTIL Y TECLADO =====
function onPointerDown(e: PointerEvent) {
  if (showMainMenu.value) return
  pointerDownPos = { x: e.clientX, y: e.clientY }
}

function onPointerMove(e: PointerEvent) {
  if (showMainMenu.value || isCameraActive.value || !canvasContainer.value || !boardManager || !cameraController) {
    return
  }
  const rect = canvasContainer.value.getBoundingClientRect()
  const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1
  const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1
  const sq = boardManager.getSquareAtNDC(ndcX, ndcY, cameraController.camera)
  if (sq !== hoveredSquare.value) {
    hoveredSquare.value = sq
    refreshBoardHighlights()
  }
}

function onPointerUp(e: PointerEvent) {
  if (showMainMenu.value || !pointerDownPos || !canvasContainer.value || !boardManager || !cameraController) {
    return
  }
  // Evitar seleccionar casillas cuando el usuario solo estaba rotando OrbitControls
  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y)
  pointerDownPos = null
  if (moveDist > 8) return

  const rect = canvasContainer.value.getBoundingClientRect()
  const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1
  const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1
  const sq = boardManager.getSquareAtNDC(ndcX, ndcY, cameraController.camera)
  if (!sq) {
    gameManager.clearSelection()
    return
  }
  gameManager.selectSquare(sq)
}

function onKeyDown(e: KeyboardEvent) {
  if (showTutorial.value) return
  if (
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLTextAreaElement ||
    e.target instanceof HTMLSelectElement
  ) {
    return
  }
  const key = e.key.toLowerCase()
  const presets: Record<string, CameraPreset> = {
    '1': 'classic',
    '2': 'top',
    '3': 'cinematic',
    '4': 'side',
    '5': 'free',
    '6': 'follow'
  }
  if (presets[key]) {
    setCameraPreset(presets[key]!)
    return
  }
  if (key === 'r') resetCamera()
  else if (key === 'f') flipBoard()
  else if (key === 'm') toggleMute()
  else if (key === 'z') handleUndo()
  else if (key === 'h') {
    showAnalysisPanel.value = true
    evaluateCurrentPosition().then(() => showBestMoveHint())
  } else if (key === 'escape') {
    if (gameState.value.selectedSquare) gameManager.clearSelection()
    else showMainMenu.value = !showMainMenu.value
  } else if (e.key === 'ArrowLeft') cameraController?.orbitBy(-0.18)
  else if (e.key === 'ArrowRight') cameraController?.orbitBy(0.18)
  else if (e.key === 'ArrowUp') cameraController?.orbitBy(0, -0.1)
  else if (e.key === 'ArrowDown') cameraController?.orbitBy(0, 0.1)
  else if (e.key === '+' || e.key === '=') cameraController?.zoomBy(0.88)
  else if (e.key === '-') cameraController?.zoomBy(1.12)
}

// ===== CICLO DE VIDA =====
const unsubscribes: Array<() => void> = []

onMounted(async () => {
  if (!canvasContainer.value) return

  unsubscribes.push(
    errorManager.subscribe(note => {
      toasts.value.unshift(note)
      if (toasts.value.length > 4) toasts.value.pop()
      setTimeout(() => {
        toasts.value = toasts.value.filter(t => t.id !== note.id)
      }, 4500)
    }),
    gameManager.subscribe(snap => {
      gameState.value = snap
      if (snap.status.isGameOver) {
        refreshStats()
      }
      if (showAnalysisPanel.value && !evaluatingPosition.value) {
        evaluateCurrentPosition()
      }
    }),
    authManager.subscribe(user => {
      currentUser.value = user
    }),
    audioManager.subscribeMenuIntro(introState => {
      menuIntroPlaying.value = introState.isPlaying
      menuIntroBlocked.value = introState.blockedByAutoplay
    })
  )

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      showTutorial.value = window.localStorage.getItem(TUTORIAL_STORAGE_KEY) !== '1'
    } catch {
      showTutorial.value = true
    }
  }

  if (showMainMenu.value) {
    audioManager.playMenuIntro()
  }

  gameManager.setPuzzleMoveInterceptor(move => {
    handlePuzzleMovePlayed(move)
  })

  // Inicializar escena 3D modular
  sceneManager = new ThreeSceneManager(canvasContainer.value, settingsManager)
  cameraController = new CameraController(canvasContainer.value, sceneManager.renderer.domElement)
  cameraController.setReducedMotion(settingsState.value.reducedMotion)
  sceneManager.setCamera(cameraController.camera)

  boardManager = new ChessBoardManager(sceneManager.scene, settingsState.value.scenario)
  boardManager.setCoordinatesVisible(settingsState.value.showCoordinates)

  pieceManager = new ChessPieceManager(boardManager.boardGroup)
  const quality = settingsManager.getEffectiveQuality()
  pieceManager.setLodMode(quality.useLowPolyLod, quality.clearcoatEnabled)
  pieceManager.setSkin(settingsState.value.pieceSkin, settingsState.value.holographicMode)
  pieceManager.setProgressCallback(pct => {
    modelLoadProgress.value = pct
  })

  animationManager = new AnimationManager(boardManager.boardGroup, pieceManager)
  animationManager.configure(settingsState.value.animationSpeed, settingsState.value.reducedMotion)

  gameManager.attachVisuals({
    syncBoardFromEngine: animateEntrance => {
      pieceManager?.syncBoardPieces(gameManager.engine.getBoardPieces())
      if (animateEntrance) animationManager?.animateBoardEntrance()
      refreshBoardHighlights()
    },
    animateMove: (move, onComplete) => {
      if (animationManager) animationManager.animateMove(move, onComplete)
      else onComplete()
    },
    updateHighlights: () => refreshBoardHighlights(),
    focusCameraOnSquare: sq => {
      const w = squareToWorld(sq)
      cameraController?.focusOnWorldPoint(new THREE.Vector3(w.x, 0.2, w.z), true)
    },
    setCameraSide: side => {
      cameraController?.setSide(side, true)
    }
  })

  // Renderizado inmediato con geometría procedural + carga progresiva de GLB/STL optimizados
  pieceManager.syncBoardPieces(gameManager.engine.getBoardPieces())
  refreshBoardHighlights()

  sceneManager.addFrameHook((delta, _elapsed, xrFrame) => {
    pieceManager?.updateHologramTime(delta)
    animationManager?.update(delta)
    cameraController?.update(delta)
    if (sceneManager && xrFrame) {
      updateArHitTest(sceneManager.renderer, xrFrame)
    }
  })

  sceneManager.startLoop((w, h) => {
    cameraController?.resize(w, h)
  })

  window.addEventListener('keydown', onKeyDown)

  // Tareas asíncronas en paralelo (carga progresiva de modelos, Stockfish 18, WebXR, sesión usuario)
  Promise.allSettled([
    pieceManager.loadModelsProgressive(quality.useLowPolyLod).then(() => {
      modelLoadProgress.value = 100
    }),
    aiManager.init().then(() => {
      engineName.value = aiManager.getEngineName()
    }),
    checkArSupport(),
    authManager.restoreSession().then(user => {
      if (user) {
        multiplayerManager.setAuthToken(authManager.getToken())
        if (user.preferencias) applySettingsPatch(user.preferencias)
      }
      return refreshStats()
    })
  ])
})

onBeforeUnmount(() => {
  if (magicTransitionTimer) clearTimeout(magicTransitionTimer)
  window.removeEventListener('keydown', onKeyDown)
  unsubscribes.forEach(fn => fn())
  gameManager.dispose()
  multiplayerManager.disconnect()
  aiManager.dispose()
  audioManager.dispose()
  animationManager?.dispose()
  pieceManager?.dispose()
  boardManager?.dispose()
  cameraController?.dispose()
  sceneManager?.dispose()
})
</script>

<style scoped>
.chess-universe {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  color: #f8fafc;
  font-family: system-ui, -apple-system, sans-serif;
}

.canvas-holder {
  width: 100%;
  height: 100%;
  touch-action: none;
}

.loading-pill {
  position: fixed;
  bottom: 16px;
  right: 16px;
  z-index: 260;
  background: rgba(15, 23, 42, 0.94);
  border: 1px solid #f59e0b;
  border-radius: 12px;
  padding: 8px 12px;
  font-size: 0.78rem;
  min-width: 210px;
}

.loading-track {
  margin-top: 5px;
  height: 6px;
  border-radius: 999px;
  background: #1e293b;
  overflow: hidden;
}

.loading-fill {
  height: 100%;
  background: linear-gradient(90deg, #f59e0b, #10b981);
  transition: width 0.25s ease;
}

.toast-stack {
  position: fixed;
  top: 66px;
  right: 14px;
  z-index: 350;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 320px;
  pointer-events: none;
}

.toast {
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 0.78rem;
  background: rgba(15, 23, 42, 0.95);
  border-left: 4px solid #38bdf8;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
}

.toast.success {
  border-left-color: #10b981;
}

.toast.warning {
  border-left-color: #f59e0b;
}

.toast.error {
  border-left-color: #ef4444;
}

.clock-banner {
  position: absolute;
  top: 62px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 6px 16px;
  border-radius: 999px;
  background: rgba(9, 14, 28, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.32);
  z-index: 35;
  max-width: 94vw;
  font-size: 0.82rem;
}

.clock-side {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 9px;
  border-radius: 999px;
  color: #cbd5e1;
}

.clock-side.active {
  background: rgba(245, 158, 11, 0.22);
  color: #fde68a;
}

.clock-side strong {
  font-family: ui-monospace, monospace;
}

.status-text {
  color: #34d399;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 340px;
}

.inline-banner {
  position: absolute;
  top: 106px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 8px 14px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.94);
  border: 1px solid #fbbf24;
  z-index: 36;
  max-width: 92vw;
  font-size: 0.82rem;
}

.draw-banner {
  border-color: #38bdf8;
}

.puzzle-banner {
  border-color: #10b981;
}

.p-fb {
  color: #cbd5e1;
}

.banner-btns {
  display: flex;
  gap: 6px;
}

.b-btn {
  padding: 5px 10px;
  border-radius: 7px;
  border: 1px solid #475569;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

.b-btn.gold {
  background: #d97706;
  border-color: #f59e0b;
}

.b-btn.green {
  background: #059669;
  border-color: #10b981;
}

.b-btn.blue {
  background: #2563eb;
  border-color: #60a5fa;
}

.b-btn.red {
  background: #dc2626;
  border-color: #ef4444;
}

@media (max-width: 820px) {
  .clock-banner {
    top: 108px;
    gap: 8px;
    padding: 5px 10px;
    font-size: 0.74rem;
  }

  .status-text {
    display: none;
  }
}

/* ===== TRANSICIONES MÁGICAS ESTILO HARRY POTTER ===== */
.hogwarts-portal-enter-active {
  transition: opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.65s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.65s ease;
}

.hogwarts-portal-leave-active {
  transition: opacity 0.55s cubic-bezier(0.55, 0.06, 0.68, 0.19),
    transform 0.55s cubic-bezier(0.55, 0.06, 0.68, 0.19),
    filter 0.55s ease;
}

.hogwarts-portal-enter-from {
  opacity: 0;
  transform: scale(1.06);
  filter: blur(12px) brightness(1.35);
}

.hogwarts-portal-leave-to {
  opacity: 0;
  transform: scale(0.92);
  filter: blur(14px) brightness(1.65);
}

.spell-modal-enter-active,
.spell-modal-leave-active {
  transition: opacity 0.32s ease, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), filter 0.32s ease;
}

.spell-modal-enter-from,
.spell-modal-leave-to {
  opacity: 0;
  transform: scale(0.94) translateY(10px);
  filter: blur(6px);
}

/* Velo dorado Lumos Maxima al comenzar el duelo */
.lumos-transition-veil {
  position: fixed;
  inset: 0;
  z-index: 320;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: radial-gradient(
    circle at center,
    rgba(254, 243, 199, 0.34) 0%,
    rgba(217, 119, 6, 0.24) 38%,
    rgba(4, 7, 18, 0.88) 88%
  );
  backdrop-filter: blur(8px);
}

.lumos-ring {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  border: 2px solid rgba(253, 224, 130, 0.9);
  box-shadow:
    0 0 40px rgba(245, 197, 86, 0.85),
    inset 0 0 30px rgba(254, 240, 138, 0.55);
  animation: lumosExpand 0.78s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.lumos-core {
  position: absolute;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(circle, #ffffff 0%, #fde68a 45%, transparent 75%);
  box-shadow: 0 0 65px 24px rgba(253, 224, 130, 0.7);
  animation: lumosFlash 0.78s ease-out forwards;
}

.lumos-caption {
  margin-top: 22px;
  font-family: 'Cinzel Decorative', 'Cinzel', Georgia, serif;
  font-size: 1.08rem;
  letter-spacing: 2px;
  color: #fef3c7;
  text-shadow: 0 0 18px rgba(245, 158, 11, 0.9);
  animation: captionFade 0.78s ease-out forwards;
}

.lumos-veil-enter-active,
.lumos-veil-leave-active {
  transition: opacity 0.32s ease;
}

.lumos-veil-enter-from,
.lumos-veil-leave-to {
  opacity: 0;
}

@keyframes lumosExpand {
  0% {
    transform: scale(0.25) rotate(0deg);
    opacity: 0.95;
  }
  100% {
    transform: scale(3.2) rotate(90deg);
    opacity: 0;
  }
}

@keyframes lumosFlash {
  0% {
    transform: scale(0.4);
    opacity: 1;
  }
  45% {
    transform: scale(2.2);
    opacity: 0.9;
  }
  100% {
    transform: scale(3.4);
    opacity: 0;
  }
}

@keyframes captionFade {
  0% {
    opacity: 0;
    transform: translateY(8px);
  }
  30% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateY(-6px);
  }
}
</style>
