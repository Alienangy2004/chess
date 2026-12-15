// app/core/SettingsManager.ts
// Gestión persistente de preferencias del usuario, calidad gráfica y escenarios mágicos.

import type {
  GraphicsQuality,
  PieceSkinId,
  ScenarioId,
  TimeOfDay,
  UserSettings,
  WeatherType
} from '../../shared/chess/types.ts'

export interface QualityProfile {
  pixelRatioMax: number
  shadowMapSize: number
  shadowsEnabled: boolean
  antialias: boolean
  particleMultiplier: number
  useLowPolyLod: boolean
  clearcoatEnabled: boolean
  ambientPropsDensity: number
}

export interface ScenarioConfig {
  id: ScenarioId
  name: string
  subtitle: string
  backgroundImage: string | null
  backgroundGradient: string
  fogColor: number
  fogDensity: number
  ambientColor: number
  ambientIntensity: number
  mainLightColor: number
  mainLightIntensity: number
  rimLightColor: number
  rimLightIntensity: number
  accentLightColor: number
  accentLightIntensity: number
  boardLightSquare: number
  boardDarkSquare: number
  boardFrameColor: number
  boardTrimColor: number
  defaultWeather: WeatherType
  defaultTimeOfDay: TimeOfDay
  ambientChord: number[] // frecuencias musicales (Hz) para música ambiental procedural
  cameraOffset: [number, number, number]
  unlockHint?: string
}

export interface PieceSkinConfig {
  id: PieceSkinId
  name: string
  description: string
  whiteColor: number
  whiteEmissive: number
  whiteMetalness: number
  whiteRoughness: number
  blackColor: number
  blackEmissive: number
  blackMetalness: number
  blackRoughness: number
  ringWhiteColor: number
  ringBlackColor: number
  holographic?: boolean
  unlockHint?: string
}

export const QUALITY_PROFILES: Record<GraphicsQuality, QualityProfile> = {
  low: {
    pixelRatioMax: 1,
    shadowMapSize: 512,
    shadowsEnabled: false,
    antialias: false,
    particleMultiplier: 0.2,
    useLowPolyLod: true,
    clearcoatEnabled: false,
    ambientPropsDensity: 0.25
  },
  medium: {
    pixelRatioMax: 1.5,
    shadowMapSize: 1024,
    shadowsEnabled: true,
    antialias: true,
    particleMultiplier: 0.55,
    useLowPolyLod: true,
    clearcoatEnabled: true,
    ambientPropsDensity: 0.6
  },
  high: {
    pixelRatioMax: 2,
    shadowMapSize: 2048,
    shadowsEnabled: true,
    antialias: true,
    particleMultiplier: 1.0,
    useLowPolyLod: false,
    clearcoatEnabled: true,
    ambientPropsDensity: 1.0
  },
  ultra: {
    pixelRatioMax: 2,
    shadowMapSize: 4096,
    shadowsEnabled: true,
    antialias: true,
    particleMultiplier: 1.4,
    useLowPolyLod: false,
    clearcoatEnabled: true,
    ambientPropsDensity: 1.3
  }
}

export const SCENARIOS: Record<ScenarioId, ScenarioConfig> = {
  great_hall: {
    id: 'great_hall',
    name: 'Gran Comedor de Hogwarts',
    subtitle: 'Velas flotantes y techos encantados dorados',
    backgroundImage: '/gran_comedor.webp',
    backgroundGradient: 'linear-gradient(rgba(12, 10, 22, 0.42), rgba(8, 12, 24, 0.58))',
    fogColor: 0x161124,
    fogDensity: 0.018,
    ambientColor: 0xffedd5,
    ambientIntensity: 1.3,
    mainLightColor: 0xfde68a,
    mainLightIntensity: 2.5,
    rimLightColor: 0xf59e0b,
    rimLightIntensity: 1.4,
    accentLightColor: 0xfb923c,
    accentLightIntensity: 1.6,
    boardLightSquare: 0xf3ead8,
    boardDarkSquare: 0x2c1d18,
    boardFrameColor: 0x24150d,
    boardTrimColor: 0xd97706,
    defaultWeather: 'embers',
    defaultTimeOfDay: 'sunset',
    ambientChord: [196.0, 233.08, 293.66, 392.0],
    cameraOffset: [0, 7.8, 9.2]
  },
  forbidden_forest: {
    id: 'forbidden_forest',
    name: 'Bosque Prohibido',
    subtitle: 'Niebla plateada, luciérnagas y luz lunar azulada',
    backgroundImage: '/casa_de_hagrid.webp',
    backgroundGradient: 'linear-gradient(rgba(4, 18, 22, 0.48), rgba(2, 10, 18, 0.68))',
    fogColor: 0x071a1f,
    fogDensity: 0.028,
    ambientColor: 0x99f6e4,
    ambientIntensity: 1.15,
    mainLightColor: 0xbae6fd,
    mainLightIntensity: 2.1,
    rimLightColor: 0x10b981,
    rimLightIntensity: 1.7,
    accentLightColor: 0x34d399,
    accentLightIntensity: 1.4,
    boardLightSquare: 0xd9ece6,
    boardDarkSquare: 0x0f2e2b,
    boardFrameColor: 0x0c1f1c,
    boardTrimColor: 0x10b981,
    defaultWeather: 'fireflies',
    defaultTimeOfDay: 'midnight',
    ambientChord: [164.81, 196.0, 246.94, 329.63],
    cameraOffset: [0, 8.1, 9.6],
    unlockHint: 'Desbloquéalo ganando tu primera partida (o actívalo en modo vista libre).'
  },
  chamber_of_secrets: {
    id: 'chamber_of_secrets',
    name: 'Cámara de los Secretos',
    subtitle: 'Piedra húmeda ancestral y destellos esmeralda',
    backgroundImage: '/castillo.webp',
    backgroundGradient: 'linear-gradient(rgba(3, 16, 14, 0.56), rgba(2, 8, 12, 0.78))',
    fogColor: 0x041512,
    fogDensity: 0.032,
    ambientColor: 0x6ee7b7,
    ambientIntensity: 1.0,
    mainLightColor: 0xa7f3d0,
    mainLightIntensity: 2.0,
    rimLightColor: 0x059669,
    rimLightIntensity: 2.0,
    accentLightColor: 0x10b981,
    accentLightIntensity: 1.9,
    boardLightSquare: 0xcbd5d1,
    boardDarkSquare: 0x0d2621,
    boardFrameColor: 0x091916,
    boardTrimColor: 0x34d399,
    defaultWeather: 'rain',
    defaultTimeOfDay: 'midnight',
    ambientChord: [146.83, 174.61, 220.0, 277.18],
    cameraOffset: [0, 7.6, 9.0],
    unlockHint: 'Se desbloquea con una racha de 3 victorias.'
  },
  wizard_chess_hall: {
    id: 'wizard_chess_hall',
    name: 'Sala de Ajedrez Mágico',
    subtitle: 'La cámara de piedra monumental de la Piedra Filosofal',
    backgroundImage: '/castillo.webp',
    backgroundGradient: 'linear-gradient(rgba(15, 12, 20, 0.52), rgba(5, 7, 16, 0.72))',
    fogColor: 0x10121f,
    fogDensity: 0.022,
    ambientColor: 0xe2e8f0,
    ambientIntensity: 1.25,
    mainLightColor: 0xfef3c7,
    mainLightIntensity: 2.55,
    rimLightColor: 0x60a5fa,
    rimLightIntensity: 1.6,
    accentLightColor: 0xf59e0b,
    accentLightIntensity: 1.5,
    boardLightSquare: 0xe7e5e4,
    boardDarkSquare: 0x1e293b,
    boardFrameColor: 0x1c1917,
    boardTrimColor: 0xf59e0b,
    defaultWeather: 'snow',
    defaultTimeOfDay: 'midnight',
    ambientChord: [130.81, 164.81, 196.0, 261.63],
    cameraOffset: [0, 8.2, 9.8],
    unlockHint: 'Se desbloquea venciendo a Stockfish en Equilibrado o Experto.'
  },
  classic_magic: {
    id: 'classic_magic',
    name: 'Entorno Mágico Clásico',
    subtitle: 'Cielo estrellado nocturno y tablero azul real con marfil',
    backgroundImage: null,
    backgroundGradient: 'radial-gradient(circle at center, #111c3a 0%, #020617 100%)',
    fogColor: 0x060b19,
    fogDensity: 0.015,
    ambientColor: 0xffffff,
    ambientIntensity: 1.35,
    mainLightColor: 0xfffbeb,
    mainLightIntensity: 2.4,
    rimLightColor: 0x38bdf8,
    rimLightIntensity: 1.5,
    accentLightColor: 0x818cf8,
    accentLightIntensity: 1.2,
    boardLightSquare: 0xf1f5f9,
    boardDarkSquare: 0x172554,
    boardFrameColor: 0x1e130c,
    boardTrimColor: 0xd97706,
    defaultWeather: 'snow',
    defaultTimeOfDay: 'midnight',
    ambientChord: [220.0, 261.63, 329.63, 440.0],
    cameraOffset: [0, 7.8, 9.2]
  }
}

export const PIECE_SKINS: Record<PieceSkinId, PieceSkinConfig> = {
  imperial_ivory: {
    id: 'imperial_ivory',
    name: 'Marfil Imperial y Ébano',
    description: 'Acabado clásico de torneo con barniz clearcoat.',
    whiteColor: 0xfdfaf1,
    whiteEmissive: 0x1e1b16,
    whiteMetalness: 0.08,
    whiteRoughness: 0.16,
    blackColor: 0x3b2314,
    blackEmissive: 0x1c0f08,
    blackMetalness: 0.35,
    blackRoughness: 0.2,
    ringWhiteColor: 0xd97706,
    ringBlackColor: 0xfbbf24
  },
  obsidian_gold: {
    id: 'obsidian_gold',
    name: 'Alabastro y Obsidiana Dorada',
    description: 'Mármol blanco brillante contra obsidiana volcánica.',
    whiteColor: 0xf8fafc,
    whiteEmissive: 0x1e293b,
    whiteMetalness: 0.2,
    whiteRoughness: 0.12,
    blackColor: 0x111827,
    blackEmissive: 0x0f172a,
    blackMetalness: 0.65,
    blackRoughness: 0.15,
    ringWhiteColor: 0xf59e0b,
    ringBlackColor: 0xfde047,
    unlockHint: 'Desbloqueable al coronar un peón.'
  },
  gryffindor_ruby: {
    id: 'gryffindor_ruby',
    name: 'Oro y Rubí de Gryffindor',
    description: 'Blancas doradas contra piezas escarlata bruñidas.',
    whiteColor: 0xfef3c7,
    whiteEmissive: 0x451a03,
    whiteMetalness: 0.45,
    whiteRoughness: 0.18,
    blackColor: 0x7f1d1d,
    blackEmissive: 0x3b0a0a,
    blackMetalness: 0.4,
    blackRoughness: 0.2,
    ringWhiteColor: 0xf59e0b,
    ringBlackColor: 0xfbbf24,
    unlockHint: 'Desbloqueable con un jaque mate oficial.'
  },
  emerald_slytherin: {
    id: 'emerald_slytherin',
    name: 'Plata y Esmeralda de Slytherin',
    description: 'Plata pulida frente a jade oscuro encantado.',
    whiteColor: 0xe2e8f0,
    whiteEmissive: 0x1e293b,
    whiteMetalness: 0.6,
    whiteRoughness: 0.16,
    blackColor: 0x064e3b,
    blackEmissive: 0x022c22,
    blackMetalness: 0.45,
    blackRoughness: 0.18,
    ringWhiteColor: 0x94a3b8,
    ringBlackColor: 0x34d399,
    unlockHint: 'Desbloqueable resolviendo 5 puzzles tácticos.'
  },
  hologram_arcane: {
    id: 'hologram_arcane',
    name: 'Holograma Arcano (GLSL)',
    description: 'Proyección energética Fresnel con líneas de escaneo.',
    whiteColor: 0x38bdf8,
    whiteEmissive: 0x0284c7,
    whiteMetalness: 0.5,
    whiteRoughness: 0.1,
    blackColor: 0xc084fc,
    blackEmissive: 0x7e22ce,
    blackMetalness: 0.5,
    blackRoughness: 0.1,
    ringWhiteColor: 0x38bdf8,
    ringBlackColor: 0xc084fc,
    holographic: true,
    unlockHint: 'Desbloqueable venciendo a Stockfish.'
  }
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  quality: 'high',
  performanceMode: false,
  scenario: 'great_hall',
  weather: 'snow',
  timeOfDay: 'midnight',
  pieceSkin: 'imperial_ivory',
  holographicMode: false,
  cameraPreset: 'classic',
  animationSpeed: 1.0,
  reducedMotion: false,
  masterVolume: 0.75,
  musicVolume: 0.35,
  sfxVolume: 0.85,
  voiceEnabled: true,
  muted: false,
  dominantHand: 'right',
  handSensitivity: 1.35,
  handMinConfidence: 0.55,
  handHoldFrames: 3,
  showCoordinates: true,
  showMoveHints: true,
  autoPromoteQueen: false
}

const STORAGE_KEY = 'hp_chess_3d_settings_v2'

type SettingsListener = (settings: UserSettings) => void

export class SettingsManager {
  private settings: UserSettings
  private listeners = new Set<SettingsListener>()

  constructor(initial?: Partial<UserSettings>) {
    this.settings = {
      ...DEFAULT_USER_SETTINGS,
      ...this.loadFromStorage(),
      ...(initial ?? {})
    }
  }

  public getAll(): UserSettings {
    return { ...this.settings }
  }

  public get<K extends keyof UserSettings>(key: K): UserSettings[K] {
    return this.settings[key]
  }

  public getEffectiveQuality(): QualityProfile {
    const q: GraphicsQuality = this.settings.performanceMode ? 'low' : this.settings.quality
    return QUALITY_PROFILES[q]
  }

  public getScenarioConfig(): ScenarioConfig {
    return SCENARIOS[this.settings.scenario] ?? SCENARIOS.great_hall
  }

  public getPieceSkinConfig(): PieceSkinConfig {
    return PIECE_SKINS[this.settings.pieceSkin] ?? PIECE_SKINS.imperial_ivory
  }

  public update(patch: Partial<UserSettings>): UserSettings {
    const next: UserSettings = {
      ...this.settings,
      ...patch
    }

    // Clamp valores numéricos para seguridad
    next.animationSpeed = Math.min(2, Math.max(0.4, Number(next.animationSpeed) || 1))
    next.masterVolume = Math.min(1, Math.max(0, Number(next.masterVolume) ?? 0.75))
    next.musicVolume = Math.min(1, Math.max(0, Number(next.musicVolume) ?? 0.35))
    next.sfxVolume = Math.min(1, Math.max(0, Number(next.sfxVolume) ?? 0.85))
    next.handSensitivity = Math.min(2.2, Math.max(0.8, Number(next.handSensitivity) || 1.35))
    next.handMinConfidence = Math.min(0.9, Math.max(0.3, Number(next.handMinConfidence) || 0.55))
    next.handHoldFrames = Math.min(8, Math.max(2, Math.round(Number(next.handHoldFrames) || 3)))

    this.settings = next
    this.saveToStorage()
    this.emit()
    return this.getAll()
  }

  public resetDefaults(): UserSettings {
    this.settings = { ...DEFAULT_USER_SETTINGS }
    this.saveToStorage()
    this.emit()
    return this.getAll()
  }

  public subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit(): void {
    const snap = this.getAll()
    for (const listener of this.listeners) {
      listener(snap)
    }
  }

  private loadFromStorage(): Partial<UserSettings> {
    if (typeof window === 'undefined' || !window.localStorage) return {}
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return {}
      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  }

  private saveToStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings))
    } catch {
      // Storage deshabilitado o lleno
    }
  }
}
