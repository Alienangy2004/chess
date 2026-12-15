// app/core/ARManager.ts
// Realidad Aumentada WebXR (immersive-ar + hit-test + anclaje + escala/rotación/traslación + interacción 3D)
// con detección honesta de compatibilidad y modo alternativo 3D de sobremesa.

import * as THREE from 'three'

export interface ARStateSnapshot {
  isSupported: boolean
  isActive: boolean
  isAnchored: boolean
  isTabletopFallback: boolean
  surfaceDetected: boolean
  boardScale: number
  boardRotationDeg: number
  statusMessage: string
  compatibilityDetails: string
}

export interface ARCallbacks {
  onStateChange?: (snap: ARStateSnapshot) => void
  onSelectRay?: (origin: THREE.Vector3, direction: THREE.Vector3) => void
  onSessionToggle?: (active: boolean) => void
}

export class ARManager {
  private callbacks: ARCallbacks
  private xrSession: any = null
  private hitTestSource: any = null
  private hitTestSourceRequested = false
  private reticle: THREE.Mesh | null = null
  private controller: THREE.Group | null = null
  private boardGroupRef: THREE.Group | null = null
  private sceneRef: THREE.Scene | null = null
  private rendererRef: THREE.WebGLRenderer | null = null

  private state: ARStateSnapshot = {
    isSupported: false,
    isActive: false,
    isAnchored: false,
    isTabletopFallback: false,
    surfaceDetected: false,
    boardScale: 0.045, // ~43 cm en mesa real para un tablero de 9.6 unidades
    boardRotationDeg: 0,
    statusMessage: 'Verificando soporte WebXR...',
    compatibilityDetails:
      'Compatible con Chrome en Android con ARCore o visores WebXR (Meta Quest) sobre HTTPS.'
  }

  constructor(callbacks: ARCallbacks = {}) {
    this.callbacks = callbacks
  }

  public getSnapshot(): ARStateSnapshot {
    return { ...this.state }
  }

  private emit(): void {
    this.callbacks.onStateChange?.(this.getSnapshot())
  }

  public async checkSupport(): Promise<boolean> {
    if (typeof window === 'undefined') return false

    const isSecure = window.isSecureContext
    const xr = (navigator as unknown as { xr?: { isSessionSupported?: (mode: string) => Promise<boolean> } }).xr

    if (!isSecure) {
      this.state.isSupported = false
      this.state.statusMessage = 'WebXR requiere HTTPS (modo alternativo 3D disponible).'
      this.emit()
      return false
    }

    if (xr && typeof xr.isSessionSupported === 'function') {
      try {
        const supported = await xr.isSessionSupported('immersive-ar')
        this.state.isSupported = supported
        this.state.statusMessage = supported
          ? 'WebXR Realidad Aumentada disponible en este dispositivo.'
          : 'Este navegador/dispositivo no soporta WebXR immersive-ar. Usa el modo Sobremesa 3D.'
        this.emit()
        return supported
      } catch {
        this.state.isSupported = false
        this.state.statusMessage = 'No se pudo consultar WebXR. Modo 3D alternativo disponible.'
        this.emit()
        return false
      }
    }

    this.state.isSupported = false
    this.state.statusMessage =
      'Modo Escritorio/Estándar detectado. Para AR real usa Chrome en Android con ARCore.'
    this.emit()
    return false
  }

  private ensureReticle(scene: THREE.Scene): void {
    if (this.reticle) return
    const ringGeo = new THREE.RingGeometry(0.11, 0.15, 36).rotateX(-Math.PI / 2)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    })
    this.reticle = new THREE.Mesh(ringGeo, ringMat)
    this.reticle.matrixAutoUpdate = false
    this.reticle.visible = false
    scene.add(this.reticle)
  }

  public async startOrStopSession(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    boardGroup: THREE.Group,
    overlayRoot?: HTMLElement | null
  ): Promise<boolean> {
    this.rendererRef = renderer
    this.sceneRef = scene
    this.boardGroupRef = boardGroup

    if (this.state.isActive && this.xrSession) {
      await this.exitSession()
      return false
    }

    const xr = (navigator as unknown as { xr?: any }).xr
    if (!xr || !this.state.isSupported) {
      // Modo alternativo 3D de sobremesa (sin simular AR falsa)
      this.state.isTabletopFallback = !this.state.isTabletopFallback
      this.state.statusMessage = this.state.isTabletopFallback
        ? 'Modo Sobremesa 3D alternativo activo (WebXR no disponible en este equipo).'
        : 'Vista 3D estándar restaurada.'
      this.emit()
      return false
    }

    try {
      const session = await xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay', 'anchors'],
        domOverlay: overlayRoot ? { root: overlayRoot } : undefined
      })

      this.xrSession = session
      renderer.xr.enabled = true
      await renderer.xr.setSession(session)

      this.ensureReticle(scene)
      this.state.isActive = true
      this.state.isAnchored = false
      this.state.isTabletopFallback = false
      this.state.statusMessage = 'Apunta a una mesa plana y toca la pantalla para colocar el tablero.'

      const s = this.state.boardScale
      boardGroup.scale.set(s, s, s)
      boardGroup.visible = false

      const controller = renderer.xr.getController(0)
      controller.addEventListener('select', this.handleXrSelect)
      scene.add(controller)
      this.controller = controller

      session.addEventListener('end', this.handleSessionEnded)
      this.callbacks.onSessionToggle?.(true)
      this.emit()
      return true
    } catch (err) {
      console.error('[ARManager] Error iniciando WebXR:', err)
      this.state.statusMessage = 'No se pudo iniciar la sesión WebXR en este dispositivo.'
      this.emit()
      return false
    }
  }

  private handleXrSelect = (): void => {
    if (!this.boardGroupRef) return

    // Si aún no está anclado, colocar sobre la superficie detectada por hit-test
    if (!this.state.isAnchored) {
      if (this.reticle && this.reticle.visible) {
        this.boardGroupRef.position.setFromMatrixPosition(this.reticle.matrix)
        this.boardGroupRef.visible = true
        this.state.isAnchored = true
        this.reticle.visible = false
        this.state.statusMessage = 'Tablero anclado sobre la superficie. Toca las piezas para jugar.'
        this.emit()
      }
      return
    }

    // Ya anclado: lanzar rayo desde el controlador XR para seleccionar/mover piezas
    if (this.controller && this.callbacks.onSelectRay) {
      const tempMatrix = new THREE.Matrix4().identity().extractRotation(this.controller.matrixWorld)
      const origin = new THREE.Vector3().setFromMatrixPosition(this.controller.matrixWorld)
      const direction = new THREE.Vector3(0, 0, -1).applyMatrix4(tempMatrix).normalize()
      this.callbacks.onSelectRay(origin, direction)
    }
  }

  private handleSessionEnded = (): void => {
    this.cleanupAfterSession()
  }

  public async exitSession(): Promise<void> {
    if (this.xrSession) {
      try {
        await this.xrSession.end()
      } catch {
        this.cleanupAfterSession()
      }
    } else {
      this.cleanupAfterSession()
    }
  }

  private cleanupAfterSession(): void {
    if (this.controller && this.sceneRef) {
      this.controller.removeEventListener('select', this.handleXrSelect)
      this.sceneRef.remove(this.controller)
      this.controller = null
    }
    if (this.reticle) {
      this.reticle.visible = false
    }
    if (this.boardGroupRef) {
      this.boardGroupRef.visible = true
      this.boardGroupRef.scale.set(1, 1, 1)
      this.boardGroupRef.position.set(0, 0, 0)
      this.boardGroupRef.rotation.set(0, 0, 0)
    }
    if (this.rendererRef) {
      this.rendererRef.xr.enabled = false
    }
    this.xrSession = null
    this.hitTestSource = null
    this.hitTestSourceRequested = false
    this.state.isActive = false
    this.state.isAnchored = false
    this.state.surfaceDetected = false
    this.state.statusMessage = 'Sesión AR cerrada. Tablero restaurado en escena 3D.'
    this.callbacks.onSessionToggle?.(false)
    this.emit()
  }

  public toggleAnchorLock(): void {
    if (!this.state.isActive) return
    this.state.isAnchored = !this.state.isAnchored
    this.state.statusMessage = this.state.isAnchored
      ? 'Anclaje bloqueado: puedes interactuar con las piezas.'
      : 'Reubicando tablero: apunta a una mesa y toca para anclar.'
    this.emit()
  }

  public scaleBoard(factorDelta: number): void {
    const next = Math.min(0.12, Math.max(0.02, this.state.boardScale + factorDelta))
    this.state.boardScale = Number(next.toFixed(3))
    if (this.state.isActive && this.boardGroupRef) {
      this.boardGroupRef.scale.set(next, next, next)
    }
    this.emit()
  }

  public rotateBoard(deltaDegrees: number): void {
    this.state.boardRotationDeg = (this.state.boardRotationDeg + deltaDegrees + 360) % 360
    if (this.state.isActive && this.boardGroupRef) {
      this.boardGroupRef.rotation.y = THREE.MathUtils.degToRad(this.state.boardRotationDeg)
    }
    this.emit()
  }

  public translateBoard(dx: number, dy: number, dz: number): void {
    if (!this.state.isActive || !this.boardGroupRef) return
    this.boardGroupRef.position.x += dx
    this.boardGroupRef.position.y += dy
    this.boardGroupRef.position.z += dz
  }

  public updateHitTest(renderer: THREE.WebGLRenderer, frame?: any): void {
    if (!this.state.isActive || !frame || this.state.isAnchored) return

    const referenceSpace = renderer.xr.getReferenceSpace()
    const session = renderer.xr.getSession() as any
    if (!session || !referenceSpace) return

    if (!this.hitTestSourceRequested) {
      this.hitTestSourceRequested = true
      session
        .requestReferenceSpace('viewer')
        .then((viewerSpace: any) => session.requestHitTestSource?.({ space: viewerSpace }))
        .then((source: any) => {
          this.hitTestSource = source
        })
        .catch(() => {
          this.state.statusMessage = 'No se pudo inicializar hit-test en este visor.'
          this.emit()
        })
    }

    if (this.hitTestSource && this.reticle) {
      const results = frame.getHitTestResults(this.hitTestSource)
      const hit = results?.[0]
      if (hit) {
        const pose = hit.getPose(referenceSpace)
        if (pose) {
          this.reticle.visible = true
          this.reticle.matrix.fromArray(pose.transform.matrix)
          if (!this.state.surfaceDetected) {
            this.state.surfaceDetected = true
            this.state.statusMessage = 'Superficie detectada. Toca la pantalla para colocar el tablero.'
            this.emit()
          }
          return
        }
      }
      this.reticle.visible = false
      if (this.state.surfaceDetected) {
        this.state.surfaceDetected = false
        this.emit()
      }
    }
  }

  public dispose(): void {
    this.cleanupAfterSession()
    if (this.reticle && this.sceneRef) {
      this.sceneRef.remove(this.reticle)
      this.reticle.geometry.dispose()
      ;(this.reticle.material as THREE.Material).dispose()
      this.reticle = null
    }
  }
}
