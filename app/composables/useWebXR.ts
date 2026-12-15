// app/composables/useWebXR.ts
// Composable Vue que expone ARManager de forma reactiva.

import { ref, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { ARManager } from '../core/ARManager.ts'

export function useWebXR(options?: {
  onSelectRay?: (origin: THREE.Vector3, direction: THREE.Vector3) => void
  onSessionToggle?: (active: boolean) => void
}) {
  const isArSupported = ref(false)
  const isArActive = ref(false)
  const isArAnchored = ref(false)
  const isTabletopFallback = ref(false)
  const surfaceDetected = ref(false)
  const boardScale = ref(0.045)
  const boardRotationDeg = ref(0)
  const arStatusMessage = ref('Verificando soporte WebXR...')
  const compatibilityDetails = ref(
    'Compatible con Chrome en Android con ARCore o visores WebXR sobre HTTPS.'
  )

  const manager = new ARManager({
    onSelectRay: options?.onSelectRay,
    onSessionToggle: options?.onSessionToggle,
    onStateChange: snap => {
      isArSupported.value = snap.isSupported
      isArActive.value = snap.isActive
      isArAnchored.value = snap.isAnchored
      isTabletopFallback.value = snap.isTabletopFallback
      surfaceDetected.value = snap.surfaceDetected
      boardScale.value = snap.boardScale
      boardRotationDeg.value = snap.boardRotationDeg
      arStatusMessage.value = snap.statusMessage
      compatibilityDetails.value = snap.compatibilityDetails
    }
  })

  onBeforeUnmount(() => manager.dispose())

  return {
    isArSupported,
    isArActive,
    isArAnchored,
    isTabletopFallback,
    surfaceDetected,
    boardScale,
    boardRotationDeg,
    arStatusMessage,
    compatibilityDetails,
    checkArSupport: () => manager.checkSupport(),
    toggleArSession: (
      renderer: THREE.WebGLRenderer,
      scene: THREE.Scene,
      boardGroup: THREE.Group,
      overlayRoot?: HTMLElement | null
    ) => manager.startOrStopSession(renderer, scene, boardGroup, overlayRoot),
    exitArSession: () => manager.exitSession(),
    toggleAnchorLock: () => manager.toggleAnchorLock(),
    scaleArBoard: (delta: number) => manager.scaleBoard(delta),
    rotateArBoard: (deg: number) => manager.rotateBoard(deg),
    translateArBoard: (dx: number, dy: number, dz: number) => manager.translateBoard(dx, dy, dz),
    updateArHitTest: (renderer: THREE.WebGLRenderer, frame?: unknown) =>
      manager.updateHitTest(renderer, frame)
  }
}
