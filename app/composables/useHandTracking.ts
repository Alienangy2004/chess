// app/composables/useHandTracking.ts
// Composable Vue reactivo que envuelve a HandTrackingManager.

import { ref, onBeforeUnmount } from 'vue'
import {
  HandTrackingManager,
  type HandGesture,
  type HandInteractionState,
  type HandTrackingConfig
} from '../core/HandTrackingManager.ts'

export type { HandGesture, HandInteractionState, HandTrackingConfig }

export function useHandTracking(callbacks: {
  onHoverMove: (ndcX: number, ndcY: number, gesture: HandGesture) => void
  onGrabStart: (ndcX: number, ndcY: number) => void
  onDragMove: (ndcX: number, ndcY: number) => void
  onDropRelease: (ndcX: number, ndcY: number) => void
  onGrabCancel?: (reason: string) => void
}) {
  const isCameraActive = ref(false)
  const handDetected = ref(false)
  const currentGesture = ref<HandGesture>('NONE')
  const interactionState = ref<HandInteractionState>('IDLE')
  const cursorNDC = ref({ x: 0, y: 0 })
  const cursorScreen = ref({ x: 50, y: 50 })
  const sensitivity = ref(1.35)
  const dominantHand = ref<'right' | 'left'>('right')
  const minConfidence = ref(0.55)
  const holdFrames = ref(3)
  const trackingQuality = ref(0)
  const handDistanceEstimate = ref<'too_close' | 'optimal' | 'too_far' | 'unknown'>('unknown')
  const statusMessage = ref('Cámara apagada')

  const manager = new HandTrackingManager({
    onHoverMove: callbacks.onHoverMove,
    onGrabStart: callbacks.onGrabStart,
    onDragMove: callbacks.onDragMove,
    onDropRelease: callbacks.onDropRelease,
    onGrabCancel: reason => callbacks.onGrabCancel?.(reason),
    onStateChange: snap => {
      isCameraActive.value = snap.isCameraActive
      handDetected.value = snap.handDetected
      currentGesture.value = snap.currentGesture
      interactionState.value = snap.interactionState
      cursorNDC.value = snap.cursorNDC
      cursorScreen.value = snap.cursorScreen
      trackingQuality.value = snap.trackingQuality
      handDistanceEstimate.value = snap.handDistanceEstimate
      statusMessage.value = snap.statusMessage
    }
  })

  function updateCalibration(patch: Partial<HandTrackingConfig>) {
    if (patch.sensitivity !== undefined) sensitivity.value = patch.sensitivity
    if (patch.dominantHand !== undefined) dominantHand.value = patch.dominantHand
    if (patch.minConfidence !== undefined) minConfidence.value = patch.minConfidence
    if (patch.holdFrames !== undefined) holdFrames.value = patch.holdFrames
    manager.updateConfig(patch)
  }

  async function startCamera(videoEl: HTMLVideoElement, canvasEl?: HTMLCanvasElement | null) {
    return manager.startCamera(videoEl, canvasEl)
  }

  function stopCamera() {
    manager.stopCamera()
  }

  onBeforeUnmount(() => manager.dispose())

  return {
    isCameraActive,
    handDetected,
    currentGesture,
    interactionState,
    cursorNDC,
    cursorScreen,
    sensitivity,
    dominantHand,
    minConfidence,
    holdFrames,
    trackingQuality,
    handDistanceEstimate,
    statusMessage,
    updateCalibration,
    startCamera,
    stopCamera
  }
}
