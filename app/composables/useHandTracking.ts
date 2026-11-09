// app/composables/useHandTracking.ts
import { ref, onBeforeUnmount } from 'vue'
import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision'

export type HandGesture = 'NONE' | 'POINTING' | 'FIST' | 'OPEN_HAND'

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Pulgar
  [0, 5], [5, 6], [6, 7], [7, 8],       // Índice
  [0, 9], [9, 10], [10, 11], [11, 12],  // Medio
  [0, 13], [13, 14], [14, 15], [15, 16],// Anular
  [0, 17], [17, 18], [18, 19], [19, 20],// Meñique
  [5, 9], [9, 13], [13, 17]             // Palma
]

export function useHandTracking(callbacks: {
  onHoverMove: (ndcX: number, ndcY: number, gesture: HandGesture) => void
  onGrabStart: (ndcX: number, ndcY: number) => void
  onDragMove: (ndcX: number, ndcY: number) => void
  onDropRelease: (ndcX: number, ndcY: number) => void
}) {
  const isCameraActive = ref(false)
  const handDetected = ref(false)
  const currentGesture = ref<HandGesture>('NONE')
  const cursorNDC = ref({ x: 0, y: 0 })
  const cursorScreen = ref({ x: 50, y: 50 })
  const sensitivity = ref(1.35)
  const statusMessage = ref('Cámara apagada')

  let handLandmarker: HandLandmarker | null = null
  let videoElement: HTMLVideoElement | null = null
  let overlayCanvas: HTMLCanvasElement | null = null
  let animationFrameId: number | null = null
  let mediaStream: MediaStream | null = null

  let smoothX = 0.5
  let smoothY = 0.5
  const smoothingFactor = 0.32
  let isGrabbing = false
  let fistFrames = 0
  let openFrames = 0

  async function initHandLandmarker() {
    if (handLandmarker) return
    statusMessage.value = 'Cargando detector de mano completa (21 puntos)...'
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
    )
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numHands: 1
    })
  }

  async function startCamera(videoEl: HTMLVideoElement, canvasEl?: HTMLCanvasElement | null) {
    try {
      await initHandLandmarker()
      videoElement = videoEl
      overlayCanvas = canvasEl || null
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false
      })
      videoElement.srcObject = mediaStream
      await videoElement.play()
      isCameraActive.value = true
      statusMessage.value =
        'Índice: Levantar pieza | Cerrar mano: Agarrar y mover | Abrir mano: Soltar'
      processFrame()
    } catch (err) {
      console.error(err)
      statusMessage.value = 'Error al acceder a la cámara. Revisa los permisos.'
      isCameraActive.value = false
    }
  }

  function stopCamera() {
    if (animationFrameId) cancelAnimationFrame(animationFrameId)
    if (mediaStream) mediaStream.getTracks().forEach(t => t.stop())
    if (videoElement) videoElement.srcObject = null
    if (overlayCanvas) {
      const ctx = overlayCanvas.getContext('2d')
      ctx?.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height)
    }
    isCameraActive.value = false
    handDetected.value = false
    currentGesture.value = 'NONE'
    isGrabbing = false
    statusMessage.value = 'Cámara apagada'
  }

  function dist2D(a: NormalizedLandmark, b: NormalizedLandmark) {
    return Math.hypot(a.x - b.x, a.y - b.y)
  }

  function classifyHandGesture(lm: NormalizedLandmark[]): HandGesture {
    const wrist = lm[0]
    const lm6 = lm[6]
    const lm8 = lm[8]
    const lm10 = lm[10]
    const lm12 = lm[12]
    const lm14 = lm[14]
    const lm16 = lm[16]
    const lm18 = lm[18]
    const lm20 = lm[20]

    if (!wrist || !lm6 || !lm8 || !lm10 || !lm12 || !lm14 || !lm16 || !lm18 || !lm20) {
      return 'NONE'
    }

    // Comprobar si cada dedo está extendido comparando la punta (tip) con su articulación base (PIP/MCP)
    const indexExtended = dist2D(lm8, wrist) > dist2D(lm6, wrist) * 1.12
    const middleExtended = dist2D(lm12, wrist) > dist2D(lm10, wrist) * 1.12
    const ringExtended = dist2D(lm16, wrist) > dist2D(lm14, wrist) * 1.12
    const pinkyExtended = dist2D(lm20, wrist) > dist2D(lm18, wrist) * 1.12

    // Mano cerrada (Puño): los 4 dedos doblados hacia la palma
    if (!indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
      return 'FIST'
    }

    // Mano abierta completa: al menos 3 o 4 dedos extendidos
    const extendedCount = [indexExtended, middleExtended, ringExtended, pinkyExtended].filter(
      Boolean
    ).length
    if (extendedCount >= 3) {
      return 'OPEN_HAND'
    }

    // Dedo índice apuntando
    if (indexExtended && !middleExtended && !ringExtended) {
      return 'POINTING'
    }

    return isGrabbing ? 'FIST' : 'POINTING'
  }

  function drawHandSkeleton(landmarks: NormalizedLandmark[]) {
    if (!overlayCanvas) return
    const ctx = overlayCanvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height)
    ctx.strokeStyle = currentGesture.value === 'FIST' ? '#f59e0b' : '#38bdf8'
    ctx.lineWidth = 3

    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = landmarks[startIdx]
      const b = landmarks[endIdx]
      if (!a || !b) continue
      ctx.beginPath()
      ctx.moveTo((1 - a.x) * overlayCanvas.width, a.y * overlayCanvas.height)
      ctx.lineTo((1 - b.x) * overlayCanvas.width, b.y * overlayCanvas.height)
      ctx.stroke()
    }

    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i]
      if (!lm) continue
      ctx.fillStyle = i === 8 ? '#10b981' : '#ffffff'
      ctx.beginPath()
      ctx.arc(
        (1 - lm.x) * overlayCanvas.width,
        lm.y * overlayCanvas.height,
        i === 8 ? 6 : 4,
        0,
        Math.PI * 2
      )
      ctx.fill()
    }
  }

  function processFrame() {
    if (!isCameraActive.value || !videoElement || !handLandmarker) return

    if (videoElement.readyState >= 2) {
      const results = handLandmarker.detectForVideo(videoElement, performance.now())

      if (results.landmarks && results.landmarks.length > 0) {
        const lm = results.landmarks[0]
        if (lm) {
          handDetected.value = true
          const detected = classifyHandGesture(lm)

          // Si está en puño, usamos el centro de la mano (punto 9); si apunta, usamos la punta del índice (punto 8)
          const trackPoint = (detected === 'FIST' || isGrabbing ? lm[9] : lm[8]) ?? lm[0]
          if (trackPoint) {
            const rawX = 1 - trackPoint.x
            const rawY = trackPoint.y

            const scaledX = Math.min(1, Math.max(0, 0.5 + (rawX - 0.5) * sensitivity.value))
            const scaledY = Math.min(1, Math.max(0, 0.5 + (rawY - 0.5) * sensitivity.value))

            smoothX += smoothingFactor * (scaledX - smoothX)
            smoothY += smoothingFactor * (scaledY - smoothY)

            cursorScreen.value = { x: smoothX * 100, y: smoothY * 100 }
            cursorNDC.value = { x: smoothX * 2 - 1, y: -(smoothY * 2 - 1) }

            if (detected === 'FIST') {
              fistFrames++
              openFrames = 0
              if (fistFrames >= 3) {
                currentGesture.value = 'FIST'
                if (!isGrabbing) {
                  isGrabbing = true
                  callbacks.onGrabStart(cursorNDC.value.x, cursorNDC.value.y)
                } else {
                  callbacks.onDragMove(cursorNDC.value.x, cursorNDC.value.y)
                }
              }
            } else if (detected === 'OPEN_HAND') {
              openFrames++
              fistFrames = 0
              if (openFrames >= 3) {
                currentGesture.value = 'OPEN_HAND'
                if (isGrabbing) {
                  isGrabbing = false
                  callbacks.onDropRelease(cursorNDC.value.x, cursorNDC.value.y)
                } else {
                  callbacks.onHoverMove(cursorNDC.value.x, cursorNDC.value.y, 'OPEN_HAND')
                }
              }
            } else {
              fistFrames = 0
              openFrames = 0
              currentGesture.value = 'POINTING'
              if (isGrabbing) {
                callbacks.onDragMove(cursorNDC.value.x, cursorNDC.value.y)
              } else {
                callbacks.onHoverMove(cursorNDC.value.x, cursorNDC.value.y, 'POINTING')
              }
            }

            drawHandSkeleton(lm)
          }
        }
      } else {
        handDetected.value = false
        currentGesture.value = 'NONE'
        if (overlayCanvas) {
          const ctx = overlayCanvas.getContext('2d')
          ctx?.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height)
        }
      }
    }

    animationFrameId = requestAnimationFrame(processFrame)
  }

  onBeforeUnmount(() => stopCamera())

  return {
    isCameraActive,
    handDetected,
    currentGesture,
    cursorNDC,
    cursorScreen,
    sensitivity,
    statusMessage,
    startCamera,
    stopCamera
  }
}
