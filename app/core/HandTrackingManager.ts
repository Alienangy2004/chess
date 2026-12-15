// app/core/HandTrackingManager.ts
// Seguimiento estable de manos (21 puntos MediaPipe), filtrado adaptativo, calibración y recuperación segura.

import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision'

export type HandGesture = 'NONE' | 'POINTING' | 'FIST' | 'OPEN_HAND' | 'CANCEL'
export type HandInteractionState = 'IDLE' | 'HOVERING' | 'GRABBED'

export interface HandTrackingConfig {
  dominantHand: 'right' | 'left'
  sensitivity: number
  minConfidence: number
  holdFrames: number
  distanceCompensation: number
}

export interface HandTrackingCallbacks {
  onHoverMove: (ndcX: number, ndcY: number, gesture: HandGesture) => void
  onGrabStart: (ndcX: number, ndcY: number) => void
  onDragMove: (ndcX: number, ndcY: number) => void
  onDropRelease: (ndcX: number, ndcY: number) => void
  onGrabCancel: (reason: string) => void
  onStateChange?: (snapshot: HandTrackingSnapshot) => void
}

export interface HandTrackingSnapshot {
  isCameraActive: boolean
  handDetected: boolean
  currentGesture: HandGesture
  interactionState: HandInteractionState
  cursorNDC: { x: number; y: number }
  cursorScreen: { x: number; y: number }
  detectedHandSide: 'Left' | 'Right' | null
  handDistanceEstimate: 'too_close' | 'optimal' | 'too_far' | 'unknown'
  trackingQuality: number // 0 - 100
  statusMessage: string
}

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17]
]

export function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// Clasificador biomecánico puro (testeable en unit tests sin webcam)
export function classifyHandLandmarks(
  lm: NormalizedLandmark[],
  currentlyGrabbing = false
): { gesture: HandGesture; palmScale: number } {
  const wrist = lm[0]
  const lm5 = lm[5]
  const lm6 = lm[6]
  const lm8 = lm[8]
  const lm9 = lm[9]
  const lm10 = lm[10]
  const lm12 = lm[12]
  const lm14 = lm[14]
  const lm16 = lm[16]
  const lm17 = lm[17]
  const lm18 = lm[18]
  const lm20 = lm[20]

  if (!wrist || !lm5 || !lm6 || !lm8 || !lm9 || !lm10 || !lm12 || !lm14 || !lm16 || !lm17 || !lm18 || !lm20) {
    return { gesture: 'NONE', palmScale: 0 }
  }

  const palmScale = (dist2D(wrist, lm9) + dist2D(lm5, lm17)) * 0.5
  const indexExtended = dist2D(lm8, wrist) > dist2D(lm6, wrist) * 1.13
  const middleExtended = dist2D(lm12, wrist) > dist2D(lm10, wrist) * 1.13
  const ringExtended = dist2D(lm16, wrist) > dist2D(lm14, wrist) * 1.13
  const pinkyExtended = dist2D(lm20, wrist) > dist2D(lm18, wrist) * 1.13

  const extendedCount = [indexExtended, middleExtended, ringExtended, pinkyExtended].filter(Boolean).length

  // Puño cerrado: los 4 dedos flexionados
  if (extendedCount === 0) {
    return { gesture: 'FIST', palmScale }
  }

  // Mano abierta: 3 o 4 dedos extendidos
  if (extendedCount >= 3) {
    return { gesture: 'OPEN_HAND', palmScale }
  }

  // Gesto V (índice + medio extendidos, anular y meñique cerrados) = Cancelar selección
  if (indexExtended && middleExtended && !ringExtended && !pinkyExtended) {
    return { gesture: 'CANCEL', palmScale }
  }

  // Dedo índice apuntando
  if (indexExtended && !middleExtended && !ringExtended) {
    return { gesture: 'POINTING', palmScale }
  }

  return { gesture: currentlyGrabbing ? 'FIST' : 'POINTING', palmScale }
}

// Filtro adaptativo tipo One-Euro simplificado: más suave al apuntar lento, más rápido en barridos amplios
export class AdaptivePointFilter {
  private x = 0.5
  private y = 0.5
  private initialized = false

  public reset(): void {
    this.initialized = false
    this.x = 0.5
    this.y = 0.5
  }

  public update(rawX: number, rawY: number): { x: number; y: number } {
    if (!this.initialized) {
      this.x = rawX
      this.y = rawY
      this.initialized = true
      return { x: this.x, y: this.y }
    }

    const speed = Math.hypot(rawX - this.x, rawY - this.y)
    // Zona muerta micro para eliminar temblor del pulso
    if (speed < 0.0025) {
      return { x: this.x, y: this.y }
    }

    const alpha = Math.min(0.62, Math.max(0.16, 0.18 + speed * 3.4))
    this.x += alpha * (rawX - this.x)
    this.y += alpha * (rawY - this.y)
    return { x: this.x, y: this.y }
  }
}

export class HandTrackingManager {
  private callbacks: HandTrackingCallbacks
  private config: HandTrackingConfig
  private handLandmarker: HandLandmarker | null = null
  private videoElement: HTMLVideoElement | null = null
  private overlayCanvas: HTMLCanvasElement | null = null
  private mediaStream: MediaStream | null = null
  private rafId: number | null = null
  private readonly filter = new AdaptivePointFilter()

  private state: HandTrackingSnapshot = {
    isCameraActive: false,
    handDetected: false,
    currentGesture: 'NONE',
    interactionState: 'IDLE',
    cursorNDC: { x: 0, y: 0 },
    cursorScreen: { x: 50, y: 50 },
    detectedHandSide: null,
    handDistanceEstimate: 'unknown',
    trackingQuality: 0,
    statusMessage: 'Cámara apagada (controles de ratón/teclado siempre activos)'
  }

  private gestureHoldCount = 0
  private pendingGesture: HandGesture = 'NONE'
  private lostTrackingFrames = 0
  private lastVideoTimestamp = -1

  constructor(callbacks: HandTrackingCallbacks, config?: Partial<HandTrackingConfig>) {
    this.callbacks = callbacks
    this.config = {
      dominantHand: config?.dominantHand ?? 'right',
      sensitivity: config?.sensitivity ?? 1.35,
      minConfidence: config?.minConfidence ?? 0.55,
      holdFrames: config?.holdFrames ?? 3,
      distanceCompensation: config?.distanceCompensation ?? 1.0
    }
  }

  public getSnapshot(): HandTrackingSnapshot {
    return {
      ...this.state,
      cursorNDC: { ...this.state.cursorNDC },
      cursorScreen: { ...this.state.cursorScreen }
    }
  }

  public updateConfig(patch: Partial<HandTrackingConfig>): void {
    this.config = {
      ...this.config,
      ...patch
    }
  }

  private emitState(): void {
    this.callbacks.onStateChange?.(this.getSnapshot())
  }

  private async initLandmarker(): Promise<void> {
    if (this.handLandmarker) return
    this.state.statusMessage = 'Cargando MediaPipe Hand Landmarker (21 puntos)...'
    this.emitState()

    const wasmUrl = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
    const vision = await FilesetResolver.forVisionTasks(wasmUrl)
    const modelUrl =
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

    try {
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: modelUrl, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: this.config.minConfidence,
        minHandPresenceConfidence: this.config.minConfidence,
        minTrackingConfidence: this.config.minConfidence
      })
    } catch {
      // Fallback CPU si GPU WebGL delegate no está disponible
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: this.config.minConfidence,
        minHandPresenceConfidence: this.config.minConfidence,
        minTrackingConfidence: this.config.minConfidence
      })
    }
  }

  public async startCamera(
    videoEl: HTMLVideoElement,
    canvasEl?: HTMLCanvasElement | null
  ): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.state.statusMessage =
        'Cámara no disponible (requiere navegador moderno en HTTPS o localhost).'
      this.emitState()
      return false
    }

    try {
      this.state.statusMessage = 'Solicitando permiso de cámara...'
      this.emitState()

      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      })

      await this.initLandmarker()
      this.videoElement = videoEl
      this.overlayCanvas = canvasEl ?? null
      this.videoElement.srcObject = this.mediaStream
      await this.videoElement.play()

      this.filter.reset()
      this.gestureHoldCount = 0
      this.lostTrackingFrames = 0
      this.lastVideoTimestamp = -1

      this.state.isCameraActive = true
      this.state.interactionState = 'IDLE'
      this.state.statusMessage =
        '☝️ Índice: Apuntar | ✊ Puño: Agarrar/Arrastrar | 🖐️ Abrir: Soltar | ✌️ V: Cancelar'
      this.emitState()

      this.processFrame()
      return true
    } catch (err) {
      this.stopCamera()
      const domName = err instanceof DOMException ? err.name : ''
      if (domName === 'NotAllowedError') {
        this.state.statusMessage = 'Permiso de cámara denegado. Puedes seguir jugando con ratón o teclado.'
      } else if (domName === 'NotFoundError') {
        this.state.statusMessage = 'No se detectó ninguna cámara web conectada.'
      } else {
        this.state.statusMessage = 'No se pudo inicializar el seguimiento de manos.'
      }
      this.emitState()
      return false
    }
  }

  public stopCamera(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    if (this.state.interactionState === 'GRABBED') {
      this.callbacks.onGrabCancel('Cámara desactivada')
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop())
      this.mediaStream = null
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null
    }
    this.clearOverlay()

    this.state.isCameraActive = false
    this.state.handDetected = false
    this.state.currentGesture = 'NONE'
    this.state.interactionState = 'IDLE'
    this.state.detectedHandSide = null
    this.state.handDistanceEstimate = 'unknown'
    this.state.trackingQuality = 0
    this.state.statusMessage = 'Cámara apagada'
    this.emitState()
  }

  private clearOverlay(): void {
    if (!this.overlayCanvas) return
    const ctx = this.overlayCanvas.getContext('2d')
    ctx?.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height)
  }

  private selectPreferredHand(
    landmarksList: NormalizedLandmark[][],
    handednessList?: Array<Array<{ categoryName?: string; score?: number }>>
  ): { lm: NormalizedLandmark[]; side: 'Left' | 'Right' | null; score: number } | null {
    if (!landmarksList || landmarksList.length === 0) return null

    // MediaPipe en vista espejo invierte etiqueta Left/Right respecto a la perspectiva del usuario
    const targetCategory = this.config.dominantHand === 'right' ? 'Left' : 'Right'
    let chosenIdx = 0

    if (handednessList && handednessList.length > 1) {
      const preferredIdx = handednessList.findIndex(
        entry => entry[0]?.categoryName === targetCategory
      )
      if (preferredIdx >= 0) chosenIdx = preferredIdx
    }

    const lm = landmarksList[chosenIdx]
    if (!lm) return null
    const handInfo = handednessList?.[chosenIdx]?.[0]
    const rawCat = handInfo?.categoryName
    const side = rawCat === 'Left' ? 'Right' : rawCat === 'Right' ? 'Left' : null
    const score = handInfo?.score ?? 0.85

    return { lm, side, score }
  }

  private processFrame = (): void => {
    if (!this.state.isCameraActive || !this.videoElement || !this.handLandmarker) return

    if (this.videoElement.readyState >= 2) {
      const nowMs = performance.now()
      if (nowMs > this.lastVideoTimestamp) {
        this.lastVideoTimestamp = nowMs
        const results = this.handLandmarker.detectForVideo(this.videoElement, nowMs)
        const selected = this.selectPreferredHand(
          results.landmarks ?? [],
          results.handedness as Array<Array<{ categoryName?: string; score?: number }>> | undefined
        )

        if (selected) {
          this.lostTrackingFrames = 0
          this.handleDetectedHand(selected.lm, selected.side, selected.score)
        } else {
          this.handleLostTracking()
        }
      }
    }

    this.rafId = requestAnimationFrame(this.processFrame)
  }

  private handleDetectedHand(
    lm: NormalizedLandmark[],
    side: 'Left' | 'Right' | null,
    confidence: number
  ): void {
    const isGrabbing = this.state.interactionState === 'GRABBED'
    const { gesture: rawGesture, palmScale } = classifyHandLandmarks(lm, isGrabbing)

    this.state.handDetected = true
    this.state.detectedHandSide = side
    this.state.trackingQuality = Math.round(Math.min(100, confidence * 100))
    this.state.handDistanceEstimate =
      palmScale > 0.34 ? 'too_close' : palmScale < 0.09 ? 'too_far' : 'optimal'

    // Punto de seguimiento estable: palma central (9) al arrastrar, punta índice (8) al apuntar
    const trackPt = (rawGesture === 'FIST' || isGrabbing ? lm[9] : lm[8]) ?? lm[0]
    if (!trackPt) return

    const mirroredX = 1 - trackPt.x
    const rawY = trackPt.y
    const sens = this.config.sensitivity * this.config.distanceCompensation
    const scaledX = Math.min(1, Math.max(0, 0.5 + (mirroredX - 0.5) * sens))
    const scaledY = Math.min(1, Math.max(0, 0.5 + (rawY - 0.5) * sens))
    const smooth = this.filter.update(scaledX, scaledY)

    this.state.cursorScreen = { x: smooth.x * 100, y: smooth.y * 100 }
    this.state.cursorNDC = { x: smooth.x * 2 - 1, y: -(smooth.y * 2 - 1) }

    // Histéresis por fotogramas para evitar cambios de gesto accidentales
    if (rawGesture === this.pendingGesture) {
      this.gestureHoldCount++
    } else {
      this.pendingGesture = rawGesture
      this.gestureHoldCount = 1
    }

    const holdThreshold = this.config.holdFrames

    if (rawGesture === 'CANCEL' && this.gestureHoldCount >= holdThreshold) {
      this.state.currentGesture = 'CANCEL'
      if (this.state.interactionState === 'GRABBED') {
        this.state.interactionState = 'IDLE'
        this.callbacks.onGrabCancel('Selección cancelada mediante gesto V')
      }
    } else if (rawGesture === 'FIST' && this.gestureHoldCount >= holdThreshold) {
      this.state.currentGesture = 'FIST'
      if (this.state.interactionState !== 'GRABBED') {
        this.state.interactionState = 'GRABBED'
        this.callbacks.onGrabStart(this.state.cursorNDC.x, this.state.cursorNDC.y)
      } else {
        this.callbacks.onDragMove(this.state.cursorNDC.x, this.state.cursorNDC.y)
      }
    } else if (rawGesture === 'OPEN_HAND' && this.gestureHoldCount >= holdThreshold) {
      this.state.currentGesture = 'OPEN_HAND'
      if (this.state.interactionState === 'GRABBED') {
        this.state.interactionState = 'IDLE'
        this.callbacks.onDropRelease(this.state.cursorNDC.x, this.state.cursorNDC.y)
      } else {
        this.state.interactionState = 'HOVERING'
        this.callbacks.onHoverMove(this.state.cursorNDC.x, this.state.cursorNDC.y, 'OPEN_HAND')
      }
    } else {
      if (this.state.interactionState === 'GRABBED') {
        this.callbacks.onDragMove(this.state.cursorNDC.x, this.state.cursorNDC.y)
      } else {
        this.state.currentGesture = 'POINTING'
        this.state.interactionState = 'HOVERING'
        this.callbacks.onHoverMove(this.state.cursorNDC.x, this.state.cursorNDC.y, 'POINTING')
      }
    }

    this.drawHandSkeleton(lm)
    this.emitState()
  }

  private handleLostTracking(): void {
    this.lostTrackingFrames++
    this.clearOverlay()

    // Recuperación segura tras ~18 frames (~300-600ms) sin mano detectada
    if (this.lostTrackingFrames === 18 && this.state.interactionState === 'GRABBED') {
      this.state.interactionState = 'IDLE'
      this.callbacks.onGrabCancel('Se perdió el seguimiento de la mano; pieza devuelta con seguridad')
    }

    if (this.lostTrackingFrames >= 4) {
      this.state.handDetected = false
      this.state.currentGesture = 'NONE'
      this.state.trackingQuality = 0
      this.state.handDistanceEstimate = 'unknown'
      this.emitState()
    }
  }

  private drawHandSkeleton(landmarks: NormalizedLandmark[]): void {
    if (!this.overlayCanvas) return
    const ctx = this.overlayCanvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height)

    const strokeMap: Record<HandGesture, string> = {
      FIST: '#f59e0b',
      OPEN_HAND: '#10b981',
      CANCEL: '#ef4444',
      POINTING: '#38bdf8',
      NONE: '#94a3b8'
    }

    ctx.strokeStyle = strokeMap[this.state.currentGesture]
    ctx.lineWidth = 2.8

    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = landmarks[startIdx]
      const b = landmarks[endIdx]
      if (!a || !b) continue
      ctx.beginPath()
      ctx.moveTo((1 - a.x) * this.overlayCanvas.width, a.y * this.overlayCanvas.height)
      ctx.lineTo((1 - b.x) * this.overlayCanvas.width, b.y * this.overlayCanvas.height)
      ctx.stroke()
    }

    for (let i = 0; i < landmarks.length; i++) {
      const pt = landmarks[i]
      if (!pt) continue
      ctx.fillStyle = i === 8 ? '#10b981' : i === 9 ? '#fbbf24' : '#ffffff'
      ctx.beginPath()
      ctx.arc(
        (1 - pt.x) * this.overlayCanvas.width,
        pt.y * this.overlayCanvas.height,
        i === 8 || i === 9 ? 5.5 : 3.5,
        0,
        Math.PI * 2
      )
      ctx.fill()
    }
  }

  public dispose(): void {
    this.stopCamera()
    if (this.handLandmarker) {
      this.handLandmarker.close()
      this.handLandmarker = null
    }
  }
}
