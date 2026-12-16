// app/core/AudioManager.ts
// Administrador de audio: tema MP3 de intro del menú, efectos MP3 reales,
// síntesis mágica Web Audio API, música ambiental en partida y narrador por voz.

import type { ScenarioId } from '../../shared/chess/types.ts'
import { SCENARIOS, type SettingsManager } from './SettingsManager.ts'

export type SfxEvent =
  | 'move'
  | 'capture'
  | 'check'
  | 'gameover'
  | 'select'
  | 'castle'
  | 'promote'
  | 'illegal'
  | 'puzzle_success'
  | 'puzzle_fail'
  | 'achievement'
  | 'ui_click'
  | 'spell_transition'

export interface MenuIntroState {
  isPlaying: boolean
  blockedByAutoplay: boolean
}

type MenuIntroListener = (state: MenuIntroState) => void

export class AudioManager {
  private settings: SettingsManager
  private audioCtx: AudioContext | null = null
  private sfxElements = new Map<string, HTMLAudioElement>()
  private menuIntroAudio: HTMLAudioElement | null = null
  private menuIntroFadeTimer: ReturnType<typeof setInterval> | null = null
  private menuIntroWanted = false
  private menuIntroPlaying = false
  private menuIntroBlocked = false
  private pendingUnlockHandler: (() => void) | null = null
  private menuIntroListeners = new Set<MenuIntroListener>()

  private musicTimer: ReturnType<typeof setInterval> | null = null
  private musicMasterGain: GainNode | null = null
  private isMusicPlaying = false
  private currentScenario: ScenarioId = 'great_hall'
  private noteStep = 0
  private unsubscribeSettings: (() => void) | null = null

  constructor(settings: SettingsManager) {
    this.settings = settings
    this.currentScenario = settings.get('scenario')
    this.preloadAudioFiles()
    this.unsubscribeSettings = this.settings.subscribe(cfg => {
      this.currentScenario = cfg.scenario
      this.syncMusicGain()
      this.syncMenuIntroVolume()
      if (cfg.muted || cfg.musicVolume <= 0.01) {
        this.stopAmbientMusic()
        if (this.menuIntroAudio && !this.menuIntroAudio.paused) {
          this.menuIntroAudio.pause()
          this.menuIntroPlaying = false
          this.emitMenuIntroState()
        }
      } else if (this.menuIntroWanted && this.menuIntroAudio && this.menuIntroAudio.paused) {
        this.playMenuIntro()
      }
    })
  }

  private preloadAudioFiles(): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return
    const files: Record<string, string> = {
      move: '/sounds/move.mp3',
      capture: '/sounds/capture.mp3',
      check: '/sounds/check.mp3',
      gameover: '/sounds/gameover.mp3'
    }
    for (const [key, src] of Object.entries(files)) {
      try {
        const el = new Audio(src)
        el.preload = 'auto'
        this.sfxElements.set(key, el)
      } catch {
        // Entorno sin soporte Audio
      }
    }

    try {
      const intro = new Audio('/sounds/menu-intro.mp3')
      intro.loop = true
      intro.preload = 'auto'
      intro.volume = 0
      this.menuIntroAudio = intro
    } catch {
      this.menuIntroAudio = null
    }
  }

  public subscribeMenuIntro(listener: MenuIntroListener): () => void {
    this.menuIntroListeners.add(listener)
    listener({
      isPlaying: this.menuIntroPlaying,
      blockedByAutoplay: this.menuIntroBlocked
    })
    return () => {
      this.menuIntroListeners.delete(listener)
    }
  }

  private emitMenuIntroState(): void {
    const snap: MenuIntroState = {
      isPlaying: this.menuIntroPlaying,
      blockedByAutoplay: this.menuIntroBlocked
    }
    for (const fn of this.menuIntroListeners) {
      fn(snap)
    }
  }

  private getTargetMenuIntroVolume(): number {
    if (this.settings.get('muted')) return 0
    const master = this.settings.get('masterVolume')
    const music = this.settings.get('musicVolume')
    // Garantiza que la música de intro se escuche claramente mientras musicVolume > 0
    return Math.min(1, Math.max(0, master * Math.min(1, music * 1.45)))
  }

  private clearMenuIntroFade(): void {
    if (this.menuIntroFadeTimer) {
      clearInterval(this.menuIntroFadeTimer)
      this.menuIntroFadeTimer = null
    }
  }

  private detachAutoplayUnlock(): void {
    if (this.pendingUnlockHandler && typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.pendingUnlockHandler)
      window.removeEventListener('keydown', this.pendingUnlockHandler)
      this.pendingUnlockHandler = null
    }
  }

  private syncMenuIntroVolume(): void {
    if (!this.menuIntroAudio || this.menuIntroAudio.paused) return
    this.clearMenuIntroFade()
    this.menuIntroAudio.volume = this.getTargetMenuIntroVolume()
  }

  // Inicia el tema MP3 de intro mientras el jugador está en el menú principal
  public async playMenuIntro(): Promise<boolean> {
    this.menuIntroWanted = true
    // Pausar la música ambiental de partida mientras suena el tema de intro del menú
    this.stopAmbientMusic()

    if (!this.menuIntroAudio) return false
    const targetVol = this.getTargetMenuIntroVolume()
    if (targetVol <= 0.005) {
      this.menuIntroPlaying = false
      this.menuIntroBlocked = false
      this.emitMenuIntroState()
      return false
    }

    this.clearMenuIntroFade()

    try {
      if (this.menuIntroAudio.paused) {
        this.menuIntroAudio.volume = 0.01
        await this.menuIntroAudio.play()
      }
      this.detachAutoplayUnlock()
      this.menuIntroPlaying = true
      this.menuIntroBlocked = false
      this.emitMenuIntroState()

      // Fade-in suave de 900ms para entrada cinematográfica
      const steps = 18
      let step = 0
      const startVol = this.menuIntroAudio.volume
      this.menuIntroFadeTimer = setInterval(() => {
        step++
        if (!this.menuIntroAudio || !this.menuIntroWanted) {
          this.clearMenuIntroFade()
          return
        }
        const t = Math.min(1, step / steps)
        this.menuIntroAudio.volume = Math.min(
          1,
          Math.max(0, startVol + (this.getTargetMenuIntroVolume() - startVol) * t)
        )
        if (t >= 1) this.clearMenuIntroFade()
      }, 50)

      return true
    } catch {
      // El navegador bloqueó autoplay hasta la primera interacción del usuario
      this.menuIntroPlaying = false
      this.menuIntroBlocked = true
      this.emitMenuIntroState()

      if (typeof window !== 'undefined' && !this.pendingUnlockHandler) {
        this.pendingUnlockHandler = () => {
          this.detachAutoplayUnlock()
          if (this.menuIntroWanted) {
            this.playMenuIntro()
          }
        }
        window.addEventListener('pointerdown', this.pendingUnlockHandler, { once: true })
        window.addEventListener('keydown', this.pendingUnlockHandler, { once: true })
      }
      return false
    }
  }

  // Detiene y reinicia el tema de intro con fade-out suave al comenzar el juego
  public stopMenuIntro(fadeMs = 600): void {
    this.menuIntroWanted = false
    this.menuIntroBlocked = false
    this.detachAutoplayUnlock()
    this.clearMenuIntroFade()

    if (!this.menuIntroAudio) {
      this.menuIntroPlaying = false
      this.emitMenuIntroState()
      return
    }

    const audio = this.menuIntroAudio
    if (audio.paused || fadeMs <= 0) {
      audio.pause()
      audio.currentTime = 0
      audio.volume = 0
      this.menuIntroPlaying = false
      this.emitMenuIntroState()
      return
    }

    const startVol = audio.volume
    const steps = Math.max(4, Math.round(fadeMs / 40))
    let step = 0

    this.menuIntroFadeTimer = setInterval(() => {
      step++
      const ratio = Math.max(0, 1 - step / steps)
      audio.volume = Math.max(0, startVol * ratio)
      if (step >= steps) {
        this.clearMenuIntroFade()
        audio.pause()
        audio.currentTime = 0
        audio.volume = 0
        this.menuIntroPlaying = false
        this.emitMenuIntroState()
      }
    }, 40)
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    if (!this.audioCtx) {
      this.audioCtx = new Ctx()
      this.musicMasterGain = this.audioCtx.createGain()
      this.musicMasterGain.connect(this.audioCtx.destination)
      this.syncMusicGain()
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {})
    }
    return this.audioCtx
  }

  private getEffectiveSfxVolume(): number {
    if (this.settings.get('muted')) return 0
    return this.settings.get('masterVolume') * this.settings.get('sfxVolume')
  }

  private getEffectiveMusicVolume(): number {
    if (this.settings.get('muted')) return 0
    return this.settings.get('masterVolume') * this.settings.get('musicVolume') * 0.22
  }

  private syncMusicGain(): void {
    if (!this.musicMasterGain || !this.audioCtx) return
    const target = this.getEffectiveMusicVolume()
    this.musicMasterGain.gain.setTargetAtTime(target, this.audioCtx.currentTime, 0.15)
  }

  public unlockAndStartAmbient(): void {
    if (this.menuIntroWanted) return
    const ctx = this.ensureContext()
    if (!ctx) return
    if (!this.settings.get('muted') && this.settings.get('musicVolume') > 0.01) {
      this.startAmbientMusic()
    }
  }

  public startAmbientMusic(): void {
    if (this.isMusicPlaying || this.settings.get('muted') || this.menuIntroWanted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.musicMasterGain) return

    this.isMusicPlaying = true
    this.syncMusicGain()

    const playArpeggioNote = () => {
      if (!this.audioCtx || !this.musicMasterGain || this.settings.get('muted') || this.menuIntroWanted) {
        return
      }
      if (this.audioCtx.state !== 'running') return
      const scenarioCfg = SCENARIOS[this.currentScenario] ?? SCENARIOS.great_hall
      const chord = scenarioCfg.ambientChord
      const freq = chord[this.noteStep % chord.length] ?? 220
      const octaveShift = this.noteStep % 8 === 7 ? 2 : 1
      this.noteStep++

      const now = this.audioCtx.currentTime
      const osc = this.audioCtx.createOscillator()
      const gain = this.audioCtx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq * octaveShift, now)

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.32, now + 0.08)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)

      osc.connect(gain)
      gain.connect(this.musicMasterGain)
      osc.start(now)
      osc.stop(now + 2.5)
    }

    playArpeggioNote()
    this.musicTimer = setInterval(playArpeggioNote, 2400)
  }

  public stopAmbientMusic(): void {
    this.isMusicPlaying = false
    if (this.musicTimer) {
      clearInterval(this.musicTimer)
      this.musicTimer = null
    }
  }

  public toggleMute(): boolean {
    const next = !this.settings.get('muted')
    this.settings.update({ muted: next })
    if (next) {
      this.stopAmbientMusic()
      this.cancelSpeech()
    }
    return next
  }

  public playSfx(event: SfxEvent): void {
    const vol = this.getEffectiveSfxVolume()
    if (vol <= 0.001) return

    const mp3 = this.sfxElements.get(event)
    if (mp3) {
      try {
        const clone = mp3.cloneNode(true) as HTMLAudioElement
        clone.volume = Math.min(1, Math.max(0, vol))
        clone.play().catch(() => {
          this.playSynthesizedTone(event, vol)
        })
        return
      } catch {
        // Fallback sintetizado
      }
    }

    this.playSynthesizedTone(event, vol)
  }

  private playSynthesizedTone(event: SfxEvent, vol: number): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const scheduleNote = (
      freq: number,
      delay: number,
      duration: number,
      type: OscillatorType = 'sine',
      amp = 0.25
    ) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now + delay)
      gain.gain.setValueAtTime(0.0001, now + delay)
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, amp * vol), now + delay + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + duration + 0.02)
    }

    switch (event) {
      case 'spell_transition':
        // Arpegio mágico luminoso tipo celesta/varita al entrar a la partida
        scheduleNote(493.88, 0, 0.28, 'triangle', 0.24)
        scheduleNote(659.25, 0.06, 0.3, 'triangle', 0.24)
        scheduleNote(783.99, 0.12, 0.34, 'sine', 0.22)
        scheduleNote(987.77, 0.19, 0.42, 'sine', 0.24)
        scheduleNote(1318.51, 0.27, 0.55, 'sine', 0.18)
        break
      case 'select':
        scheduleNote(523.25, 0, 0.12, 'triangle', 0.22)
        scheduleNote(659.25, 0.04, 0.14, 'sine', 0.18)
        break
      case 'move':
        scheduleNote(280, 0, 0.11, 'triangle', 0.26)
        break
      case 'capture':
        scheduleNote(190, 0, 0.16, 'sawtooth', 0.24)
        scheduleNote(110, 0.05, 0.2, 'triangle', 0.28)
        break
      case 'castle':
        scheduleNote(392, 0, 0.16, 'triangle', 0.24)
        scheduleNote(523.25, 0.09, 0.18, 'triangle', 0.24)
        scheduleNote(659.25, 0.18, 0.26, 'sine', 0.26)
        break
      case 'promote':
        scheduleNote(523.25, 0, 0.16, 'triangle', 0.24)
        scheduleNote(659.25, 0.08, 0.16, 'triangle', 0.24)
        scheduleNote(783.99, 0.16, 0.2, 'triangle', 0.26)
        scheduleNote(1046.5, 0.24, 0.35, 'sine', 0.28)
        break
      case 'check':
        scheduleNote(587.33, 0, 0.14, 'sawtooth', 0.2)
        scheduleNote(440, 0.12, 0.24, 'sawtooth', 0.22)
        break
      case 'gameover':
        scheduleNote(392, 0, 0.22, 'triangle', 0.26)
        scheduleNote(493.88, 0.15, 0.22, 'triangle', 0.26)
        scheduleNote(587.33, 0.3, 0.35, 'sine', 0.28)
        break
      case 'illegal':
        scheduleNote(185, 0, 0.14, 'square', 0.14)
        scheduleNote(145, 0.1, 0.16, 'square', 0.14)
        break
      case 'puzzle_success':
      case 'achievement':
        scheduleNote(587.33, 0, 0.14, 'triangle', 0.22)
        scheduleNote(739.99, 0.09, 0.14, 'triangle', 0.22)
        scheduleNote(880, 0.18, 0.32, 'sine', 0.28)
        break
      case 'puzzle_fail':
        scheduleNote(246.94, 0, 0.16, 'triangle', 0.2)
        scheduleNote(196, 0.12, 0.22, 'triangle', 0.2)
        break
      case 'ui_click':
        scheduleNote(680, 0, 0.06, 'sine', 0.14)
        break
    }
  }

  public speak(text: string): void {
    if (this.settings.get('muted') || !this.settings.get('voiceEnabled')) return
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'es-MX'
      utterance.rate = 1.08
      utterance.volume = Math.min(1, this.settings.get('masterVolume'))
      window.speechSynthesis.speak(utterance)
    } catch {
      // Ignorar
    }
  }

  public cancelSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignorar
      }
    }
  }

  public dispose(): void {
    this.stopMenuIntro(0)
    this.stopAmbientMusic()
    this.cancelSpeech()
    if (this.unsubscribeSettings) {
      this.unsubscribeSettings()
      this.unsubscribeSettings = null
    }
    this.menuIntroListeners.clear()
    this.sfxElements.clear()
    this.menuIntroAudio = null
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {})
      this.audioCtx = null
    }
  }
}
