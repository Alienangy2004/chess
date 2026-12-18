// shared/chess/types.ts
// Tipos compartidos entre frontend, Nuxt Nitro API y servidor Socket.io.

export type PieceColor = 'w' | 'b'
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'

export type GameMode = 'bot' | 'online' | 'puzzle' | 'local'

export type GameEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'draw_threefold'
  | 'draw_fifty_move'
  | 'draw_insufficient_material'
  | 'draw_agreement'
  | 'resigned'
  | 'timeout'
  | 'abandoned'
  | null

export type GameWinner = PieceColor | 'draw' | null

export interface BoardPiece {
  square: string
  type: PieceType
  color: PieceColor
}

export interface MoveRecord {
  index: number
  moveNumber: number
  color: PieceColor
  from: string
  to: string
  san: string
  uci: string
  piece: PieceType
  captured?: PieceType
  promotion?: PromotionPiece
  flags: string
  isCapture: boolean
  isCastleKingside: boolean
  isCastleQueenside: boolean
  isEnPassant: boolean
  isPromotion: boolean
  isCheck: boolean
  isCheckmate: boolean
  fenBefore: string
  fenAfter: string
  timestamp: number
}

export interface MaterialBalance {
  whiteScore: number
  blackScore: number
  advantage: number // positivo favorece a blancas, negativo a negras
  capturedByWhite: PieceType[]
  capturedByBlack: PieceType[]
}

export interface GameStatus {
  turn: PieceColor
  fen: string
  pgn: string
  moveCount: number
  fullMoveNumber: number
  halfMoveClock: number
  inCheck: boolean
  checkedKingSquare: string | null
  isCheckmate: boolean
  isStalemate: boolean
  isThreefoldRepetition: boolean
  isFiftyMoveRule: boolean
  isInsufficientMaterial: boolean
  isDraw: boolean
  isGameOver: boolean
  winner: GameWinner
  endReason: GameEndReason
  statusText: string
  lastMove: MoveRecord | null
  material: MaterialBalance
}

export interface PendingPromotion {
  from: string
  to: string
  color: PieceColor
}

// --- IA y Análisis ---
export type AIProfileId = 'principiante' | 'defensivo' | 'agresivo' | 'equilibrado' | 'experto'

export interface AIProfileConfig {
  id: AIProfileId
  label: string
  description: string
  elo: number
  skillLevel: number
  depth: number
  moveTimeMs: number
  multiPV: number
  styleBias: 'blunder_prone' | 'solid' | 'aggressive' | 'balanced' | 'optimal'
}

export type MoveClassification =
  | 'brilliant'
  | 'best'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'

export interface EngineLine {
  multipv: number
  depth: number
  scoreCp: number | null // desde perspectiva de Blancas
  mateIn: number | null // desde perspectiva de Blancas
  pv: string[]
  bestMove: string
  wdl?: [number, number, number]
}

export interface PositionEvaluation {
  fen: string
  depth: number
  scoreCp: number | null
  mateIn: number | null
  bestMove: string | null
  bestMoveSan: string | null
  lines: EngineLine[]
}

export interface AnalyzedMove {
  ply: number
  moveNumber: number
  color: PieceColor
  san: string
  uci: string
  fenBefore: string
  fenAfter: string
  evalBeforeCp: number
  evalAfterCp: number
  cpLoss: number
  bestMoveUci: string | null
  bestMoveSan: string | null
  pv: string[]
  classification: MoveClassification
  explanation: string
}

export interface GameAnalysisSummary {
  whiteAccuracy: number
  blackAccuracy: number
  counts: {
    w: Record<MoveClassification, number>
    b: Record<MoveClassification, number>
  }
  moves: AnalyzedMove[]
}

// --- Escenarios, Gráficos, Cámaras y Configuración ---
export type ScenarioId =
  | 'great_hall'
  | 'forbidden_forest'
  | 'chamber_of_secrets'
  | 'wizard_chess_hall'
  | 'classic_magic'

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra'
export type WeatherType = 'snow' | 'rain' | 'embers' | 'fireflies' | 'clear'
export type TimeOfDay = 'midnight' | 'sunset' | 'daylight'
export type CameraPreset = 'classic' | 'top' | 'cinematic' | 'side' | 'free' | 'follow'
export type PieceSkinId = 'imperial_ivory' | 'obsidian_gold' | 'emerald_slytherin' | 'gryffindor_ruby' | 'hologram_arcane'

export interface UserSettings {
  quality: GraphicsQuality
  performanceMode: boolean
  scenario: ScenarioId
  weather: WeatherType
  timeOfDay: TimeOfDay
  pieceSkin: PieceSkinId
  holographicMode: boolean
  cameraPreset: CameraPreset
  animationSpeed: number // 0.5 - 2.0
  reducedMotion: boolean
  masterVolume: number // 0 - 1
  musicVolume: number // 0 - 1
  sfxVolume: number // 0 - 1
  voiceEnabled: boolean
  muted: boolean
  dominantHand: 'right' | 'left'
  handSensitivity: number // 0.8 - 2.2
  handMinConfidence: number // 0.3 - 0.9
  handHoldFrames: number // 2 - 8
  showCoordinates: boolean
  showMoveHints: boolean
  autoPromoteQueen: boolean
}

// --- Puzzles y Entrenador ---
export type PuzzleDifficulty = 'principiante' | 'intermedio' | 'avanzado' | 'maestro'
export type PuzzleCategory = 'mate_in_1' | 'mate_in_2' | 'mate_in_3' | 'tactic' | 'endgame'

export interface ChessPuzzle {
  id: string
  titulo: string
  descripcion: string
  categoria: PuzzleCategory
  dificultad: PuzzleDifficulty
  rating: number
  fen: string
  solucion: string[] // secuencia completa UCI alternando jugador y respuestas forzadas del rival
  pistas: string[]
  explicacion: string
  tema: string
}

// --- Multijugador ---
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error'

export interface OnlinePlayerInfo {
  socketId?: string
  userId?: string | null
  username: string
  elo: number
  connected: boolean
}

export interface PublicRoomSummary {
  roomId: string
  code: string
  hostName: string
  timeControlSeconds: number
  incrementSeconds: number
  isPrivate: boolean
  status: 'waiting' | 'playing' | 'finished'
  spectatorCount: number
  createdAt: number
}

export interface OnlineRoomState {
  roomId: string
  code: string
  isPrivate: boolean
  status: 'waiting' | 'playing' | 'finished'
  timeControlSeconds: number
  incrementSeconds: number
  fen: string
  pgn: string
  turn: PieceColor
  white: OnlinePlayerInfo | null
  black: OnlinePlayerInfo | null
  whiteTimeMs: number
  blackTimeMs: number
  spectatorCount: number
  yourRole: 'w' | 'b' | 'spectator'
  drawOfferBy: PieceColor | null
  winner: GameWinner
  endReason: GameEndReason
  moves: MoveRecord[]
}

// --- Usuario, Progreso y Estadísticas ---
export interface AchievementDefinition {
  id: string
  title: string
  description: string
  icon: string
  xpReward: number
  unlocksScenario?: ScenarioId
  unlocksSkin?: PieceSkinId
}

export interface UnlockedAchievement {
  id: string
  unlockedAt: string
}

export interface UserProfile {
  id: string
  username: string
  email?: string
  authProvider?: 'local' | 'google' | 'both'
  avatarUrl?: string | null
  elo: number
  xp: number
  nivel: number
  rango: string
  victorias: number
  derrotas: number
  empates: number
  rachaActual: number
  mejorRacha: number
  puzzlesResueltos: number
  logros: UnlockedAchievement[]
  escenariosDesbloqueados: ScenarioId[]
  skinsDesbloqueados: PieceSkinId[]
  preferencias?: Partial<UserSettings>
}
