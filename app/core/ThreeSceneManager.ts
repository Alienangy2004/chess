// app/core/ThreeSceneManager.ts
// Administrador de la escena WebGL, iluminación dinámica, escenarios mágicos, clima y calidad gráfica.

import * as THREE from 'three'
import type { ScenarioId, TimeOfDay, WeatherType } from '../../shared/chess/types.ts'
import { SCENARIOS, type QualityProfile, type SettingsManager } from './SettingsManager.ts'

type FrameHook = (deltaSeconds: number, elapsedSeconds: number, xrFrame?: unknown) => void

export class ThreeSceneManager {
  public readonly scene: THREE.Scene
  public readonly renderer: THREE.WebGLRenderer
  public readonly mainLight: THREE.DirectionalLight
  public readonly ambientLight: THREE.AmbientLight
  public readonly hemiLight: THREE.HemisphereLight
  public readonly rimLight: THREE.DirectionalLight
  public readonly accentLight: THREE.PointLight

  private container: HTMLElement
  private settings: SettingsManager
  private weatherParticles: THREE.Points | null = null
  private currentWeather: WeatherType = 'snow'
  private scenarioPropsGroup: THREE.Group
  private animatedCandles: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = []
  private frameHooks = new Set<FrameHook>()
  private clock = new THREE.Clock()
  private elapsedSeconds = 0
  private cameraRef: THREE.Camera | null = null
  private resizeObserver: ResizeObserver | null = null
  private resizeHandler: (() => void) | null = null

  constructor(container: HTMLElement, settings: SettingsManager) {
    this.container = container
    this.settings = settings
    const quality = settings.getEffectiveQuality()

    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(0x0b1020, 0.018)

    this.renderer = new THREE.WebGLRenderer({
      antialias: quality.antialias,
      alpha: true,
      powerPreference: settings.get('performanceMode') ? 'low-power' : 'high-performance'
    })
    this.renderer.setSize(Math.max(container.clientWidth, 1), Math.max(container.clientHeight, 1))
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatioMax))
    this.renderer.shadowMap.enabled = quality.shadowsEnabled
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(this.renderer.domElement)

    // Luces base
    this.ambientLight = new THREE.AmbientLight(0xffffff, 1.3)
    this.scene.add(this.ambientLight)

    this.hemiLight = new THREE.HemisphereLight(0xfef3c7, 0x0f172a, 0.65)
    this.scene.add(this.hemiLight)

    this.mainLight = new THREE.DirectionalLight(0xfffbeb, 2.4)
    this.mainLight.position.set(6.5, 15, 9)
    this.mainLight.castShadow = quality.shadowsEnabled
    this.mainLight.shadow.mapSize.width = quality.shadowMapSize
    this.mainLight.shadow.mapSize.height = quality.shadowMapSize
    this.mainLight.shadow.camera.near = 2
    this.mainLight.shadow.camera.far = 36
    this.mainLight.shadow.camera.left = -8
    this.mainLight.shadow.camera.right = 8
    this.mainLight.shadow.camera.top = 8
    this.mainLight.shadow.camera.bottom = -8
    this.mainLight.shadow.bias = -0.0005
    this.scene.add(this.mainLight)

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45)
    this.rimLight.position.set(-7.5, 10, -8.5)
    this.scene.add(this.rimLight)

    this.accentLight = new THREE.PointLight(0xf59e0b, 1.4, 24)
    this.accentLight.position.set(0, 6.2, 0)
    this.scene.add(this.accentLight)

    this.scenarioPropsGroup = new THREE.Group()
    this.scenarioPropsGroup.name = 'ScenarioProps'
    this.scene.add(this.scenarioPropsGroup)

    this.applyScenario(settings.get('scenario'))
    this.applyTimeOfDay(settings.get('timeOfDay'))
    this.applyWeather(settings.get('weather'))
  }

  public setCamera(camera: THREE.Camera): void {
    this.cameraRef = camera
  }

  public addFrameHook(hook: FrameHook): () => void {
    this.frameHooks.add(hook)
    return () => {
      this.frameHooks.delete(hook)
    }
  }

  public startLoop(onResizeCallback?: (w: number, h: number) => void): void {
    const handleResize = () => {
      const w = Math.max(this.container.clientWidth, 1)
      const h = Math.max(this.container.clientHeight, 1)
      this.renderer.setSize(w, h)
      onResizeCallback?.(w, h)
    }
    this.resizeHandler = handleResize
    window.addEventListener('resize', handleResize)

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(handleResize)
      this.resizeObserver.observe(this.container)
    }

    this.clock.start()
    this.renderer.setAnimationLoop((_time: number, xrFrame?: unknown) => {
      const delta = Math.min(this.clock.getDelta(), 0.1)
      this.elapsedSeconds += delta

      this.animateWeather(delta)
      this.animateScenarioProps(this.elapsedSeconds)

      for (const hook of this.frameHooks) {
        hook(delta, this.elapsedSeconds, xrFrame)
      }

      if (this.cameraRef) {
        this.renderer.render(this.scene, this.cameraRef)
      }
    })
  }

  public applyQuality(profile: QualityProfile): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.pixelRatioMax))
    this.renderer.shadowMap.enabled = profile.shadowsEnabled
    this.mainLight.castShadow = profile.shadowsEnabled
    this.mainLight.shadow.mapSize.width = profile.shadowMapSize
    this.mainLight.shadow.mapSize.height = profile.shadowMapSize
    if (this.mainLight.shadow.map) {
      this.mainLight.shadow.map.dispose()
      this.mainLight.shadow.map = null
    }
    this.applyWeather(this.currentWeather)
    this.applyScenario(this.settings.get('scenario'))
  }

  public applyScenario(scenarioId: ScenarioId): void {
    const cfg = SCENARIOS[scenarioId] ?? SCENARIOS.great_hall
    this.scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity)
    this.ambientLight.color.setHex(cfg.ambientColor)
    this.ambientLight.intensity = cfg.ambientIntensity
    this.mainLight.color.setHex(cfg.mainLightColor)
    this.mainLight.intensity = cfg.mainLightIntensity
    this.rimLight.color.setHex(cfg.rimLightColor)
    this.rimLight.intensity = cfg.rimLightIntensity
    this.accentLight.color.setHex(cfg.accentLightColor)
    this.accentLight.intensity = cfg.accentLightIntensity

    this.rebuildScenarioProps(scenarioId)
    this.applyTimeOfDay(this.settings.get('timeOfDay'))
  }

  public applyTimeOfDay(timeOfDay: TimeOfDay): void {
    const cfg = SCENARIOS[this.settings.get('scenario')] ?? SCENARIOS.great_hall
    if (timeOfDay === 'midnight') {
      this.ambientLight.intensity = cfg.ambientIntensity * 0.9
      this.mainLight.intensity = cfg.mainLightIntensity * 0.92
      this.renderer.toneMappingExposure = 1.08
    } else if (timeOfDay === 'sunset') {
      this.ambientLight.intensity = cfg.ambientIntensity * 1.08
      this.mainLight.color.lerp(new THREE.Color(0xfdba74), 0.35)
      this.mainLight.intensity = cfg.mainLightIntensity * 1.08
      this.renderer.toneMappingExposure = 1.18
    } else {
      this.ambientLight.intensity = cfg.ambientIntensity * 1.32
      this.mainLight.color.lerp(new THREE.Color(0xffffff), 0.45)
      this.mainLight.intensity = cfg.mainLightIntensity * 1.2
      this.renderer.toneMappingExposure = 1.26
    }
  }

  public applyWeather(weather: WeatherType): void {
    this.currentWeather = weather
    if (this.weatherParticles) {
      this.scene.remove(this.weatherParticles)
      this.weatherParticles.geometry.dispose()
      ;(this.weatherParticles.material as THREE.Material).dispose()
      this.weatherParticles = null
    }
    if (weather === 'clear') return

    const quality = this.settings.getEffectiveQuality()
    const baseCount = weather === 'rain' ? 1000 : weather === 'snow' ? 850 : 420
    const count = Math.max(80, Math.round(baseCount * quality.particleMultiplier))
    const positions = new Float32Array(count * 3)

    for (let i = 0; i < count * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 28
      positions[i + 1] = Math.random() * 17
      positions[i + 2] = (Math.random() - 0.5) * 28
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const colorMap: Record<WeatherType, number> = {
      snow: 0xf8fafc,
      rain: 0x93c5fd,
      embers: 0xfb923c,
      fireflies: 0x6ee7b7,
      clear: 0xffffff
    }

    const sizeMap: Record<WeatherType, number> = {
      snow: 0.11,
      rain: 0.07,
      embers: 0.14,
      fireflies: 0.16,
      clear: 0.1
    }

    const mat = new THREE.PointsMaterial({
      color: colorMap[weather],
      size: sizeMap[weather],
      transparent: true,
      opacity: weather === 'fireflies' || weather === 'embers' ? 0.88 : 0.72,
      blending: weather === 'fireflies' || weather === 'embers' ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false
    })

    this.weatherParticles = new THREE.Points(geo, mat)
    this.scene.add(this.weatherParticles)
  }

  public setArTransparencyMode(active: boolean): void {
    this.scenarioPropsGroup.visible = !active
    if (this.weatherParticles) {
      this.weatherParticles.visible = !active
    }
    if (active) {
      this.scene.fog = null
    } else {
      const cfg = SCENARIOS[this.settings.get('scenario')] ?? SCENARIOS.great_hall
      this.scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity)
    }
  }

  private clearScenarioProps(): void {
    this.animatedCandles = []
    this.scenarioPropsGroup.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose())
        } else {
          obj.material?.dispose()
        }
      }
    })
    this.scenarioPropsGroup.clear()
  }

  private rebuildScenarioProps(scenarioId: ScenarioId): void {
    this.clearScenarioProps()
    const quality = this.settings.getEffectiveQuality()
    const density = quality.ambientPropsDensity

    if (scenarioId === 'great_hall') {
      // Velas flotantes encantadas del Gran Comedor
      const count = Math.max(6, Math.round(18 * density))
      const candleGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.65, 10)
      const candleMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.7 })
      const flameGeo = new THREE.SphereGeometry(0.075, 8, 8)
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2
        const radius = 6.2 + (i % 3) * 1.4
        const group = new THREE.Group()
        const body = new THREE.Mesh(candleGeo, candleMat)
        const flame = new THREE.Mesh(flameGeo, flameMat)
        flame.position.y = 0.38
        group.add(body, flame)

        const baseY = 3.2 + (i % 4) * 0.85
        group.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius)
        this.scenarioPropsGroup.add(group)
        this.animatedCandles.push({ mesh: group, baseY, phase: i * 0.9 })
      }
    } else if (scenarioId === 'chamber_of_secrets' || scenarioId === 'wizard_chess_hall') {
      // Columnas o braseros de piedra alrededor de la arena mágica
      const count = Math.max(4, Math.round(8 * density))
      const pillarGeo = new THREE.CylinderGeometry(0.32, 0.42, 4.2, 12)
      const pillarMat = new THREE.MeshStandardMaterial({
        color: scenarioId === 'chamber_of_secrets' ? 0x132a23 : 0x292524,
        roughness: 0.82,
        metalness: 0.15
      })
      const orbGeo = new THREE.SphereGeometry(0.22, 12, 12)
      const orbMat = new THREE.MeshBasicMaterial({
        color: scenarioId === 'chamber_of_secrets' ? 0x10b981 : 0xf59e0b
      })

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.PI / count
        const radius = 7.4
        const col = new THREE.Group()
        const pillar = new THREE.Mesh(pillarGeo, pillarMat)
        pillar.position.y = 1.6
        const orb = new THREE.Mesh(orbGeo, orbMat)
        orb.position.y = 3.95
        col.add(pillar, orb)
        col.position.set(Math.cos(angle) * radius, -0.3, Math.sin(angle) * radius)
        this.scenarioPropsGroup.add(col)
        this.animatedCandles.push({ mesh: orb, baseY: 3.95, phase: i * 1.1 })
      }
    } else if (scenarioId === 'forbidden_forest') {
      // Monolitos rúnicos luminosos en la niebla del Bosque Prohibido
      const count = Math.max(4, Math.round(10 * density))
      const rockGeo = new THREE.ConeGeometry(0.45, 2.4, 6)
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x0f2b26,
        roughness: 0.9,
        emissive: 0x064e3b,
        emissiveIntensity: 0.3
      })
      const wispGeo = new THREE.SphereGeometry(0.12, 8, 8)
      const wispMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2
        const radius = 7.2 + (i % 2) * 1.5
        const rock = new THREE.Mesh(rockGeo, rockMat)
        rock.position.set(Math.cos(angle) * radius, 0.9, Math.sin(angle) * radius)
        const wisp = new THREE.Mesh(wispGeo, wispMat)
        const baseY = 2.4 + (i % 3) * 0.6
        wisp.position.set(Math.cos(angle) * (radius - 0.8), baseY, Math.sin(angle) * (radius - 0.8))
        this.scenarioPropsGroup.add(rock, wisp)
        this.animatedCandles.push({ mesh: wisp, baseY, phase: i * 1.3 })
      }
    } else {
      // Entorno Mágico Clásico: anillo astral dorado rotando suavemente bajo el tablero
      const ringGeo = new THREE.TorusGeometry(6.3, 0.035, 12, 72)
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45
      })
      const ring = new THREE.Mesh(ringGeo, ringMat)
      ring.rotation.x = Math.PI / 2
      ring.position.y = -0.35
      this.scenarioPropsGroup.add(ring)
    }
  }

  private animateWeather(delta: number): void {
    if (!this.weatherParticles || !this.weatherParticles.visible) return
    const posAttr = this.weatherParticles.geometry.getAttribute('position') as THREE.BufferAttribute | undefined
    if (!posAttr) return
    const arr = posAttr.array as Float32Array
    const count = posAttr.count

    for (let i = 0; i < count; i++) {
      const idx = i * 3
      const x = arr[idx] ?? 0
      const y = arr[idx + 1] ?? 0
      if (this.currentWeather === 'snow') {
        const ny = y - 1.45 * delta
        arr[idx + 1] = ny < -1 ? 16 : ny
        arr[idx] = x + Math.sin(this.elapsedSeconds + i) * 0.12 * delta
      } else if (this.currentWeather === 'rain') {
        const ny = y - 9.5 * delta
        arr[idx + 1] = ny < -1 ? 16 : ny
      } else if (this.currentWeather === 'embers') {
        const ny = y + 1.15 * delta
        arr[idx + 1] = ny > 15 ? -0.5 : ny
        arr[idx] = x + Math.cos(this.elapsedSeconds * 1.3 + i) * 0.25 * delta
      } else if (this.currentWeather === 'fireflies') {
        arr[idx + 1] = y + Math.sin(this.elapsedSeconds * 1.6 + i) * 0.35 * delta
        arr[idx] = x + Math.cos(this.elapsedSeconds * 0.9 + i) * 0.3 * delta
      }
    }
    posAttr.needsUpdate = true
  }

  private animateScenarioProps(elapsed: number): void {
    if (!this.scenarioPropsGroup.visible) return
    for (const item of this.animatedCandles) {
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 1.6 + item.phase) * 0.16
    }
    this.accentLight.intensity =
      (SCENARIOS[this.settings.get('scenario')]?.accentLightIntensity ?? 1.4) +
      Math.sin(elapsed * 5.2) * 0.12
  }

  public dispose(): void {
    this.renderer.setAnimationLoop(null)
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler)
      this.resizeHandler = null
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect()
      this.resizeObserver = null
    }
    this.clearScenarioProps()
    if (this.weatherParticles) {
      this.scene.remove(this.weatherParticles)
      this.weatherParticles.geometry.dispose()
      ;(this.weatherParticles.material as THREE.Material).dispose()
      this.weatherParticles = null
    }
    this.frameHooks.clear()
    this.renderer.dispose()
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement)
    }
  }
}
