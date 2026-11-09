// app/composables/useWebXR.ts
import { ref } from 'vue'
import * as THREE from 'three'

export function useWebXR() {
  const isArSupported = ref(false)
  const isArActive = ref(false)
  const arStatusMessage = ref('Verificando soporte WebXR...')

  let xrSession: any = null
  let hitTestSource: any = null
  let hitTestSourceRequested = false
  let reticle: THREE.Mesh | null = null

  async function checkArSupport() {
    if (typeof window !== 'undefined' && 'xr' in navigator && (navigator as any).xr) {
      try {
        isArSupported.value = await (navigator as any).xr.isSessionSupported('immersive-ar')
        arStatusMessage.value = isArSupported.value
          ? 'Realidad Aumentada (WebXR) disponible'
          : 'WebXR AR no soportado en este navegador/dispositivo'
      } catch {
        isArSupported.value = false
        arStatusMessage.value = 'WebXR requiere conexión segura HTTPS'
      }
    } else {
      isArSupported.value = false
      arStatusMessage.value = 'Modo PC estándar (Para AR móvil usa Chrome en Android compatible)'
    }
  }

  function createReticle(scene: THREE.Scene) {
    const ringGeo = new THREE.RingGeometry(0.12, 0.16, 32).rotateX(-Math.PI / 2)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00ffaa, side: THREE.DoubleSide })
    reticle = new THREE.Mesh(ringGeo, ringMat)
    reticle.matrixAutoUpdate = false
    reticle.visible = false
    scene.add(reticle)
  }

  async function toggleArSession(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    boardGroup: THREE.Group
  ) {
    const xr = (navigator as any).xr
    if (!xr) return

    if (isArActive.value && xrSession) {
      await xrSession.end()
      return
    }

    try {
      const session = await xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay'],
        domOverlay: typeof document !== 'undefined' ? { root: document.body } : undefined
      })

      xrSession = session
      renderer.xr.enabled = true
      await renderer.xr.setSession(session)
      isArActive.value = true
      arStatusMessage.value = 'Apunta a una mesa y toca la pantalla para colocar el tablero'

      if (!reticle) createReticle(scene)

      // El tablero mide 40 unidades (8 casillas * 5). Escala 0.01 = ~40 cm en mesa real
      boardGroup.scale.set(0.01, 0.01, 0.01)

      const controller = renderer.xr.getController(0)
      controller.addEventListener('select', () => {
        if (reticle && reticle.visible) {
          boardGroup.position.setFromMatrixPosition(reticle.matrix)
          boardGroup.visible = true
          arStatusMessage.value = 'Tablero colocado en superficie real'
        }
      })
      scene.add(controller)

      session.addEventListener('end', () => {
        isArActive.value = false
        hitTestSourceRequested = false
        hitTestSource = null
        xrSession = null
        if (reticle) reticle.visible = false
        boardGroup.scale.set(1, 1, 1)
        boardGroup.position.set(0, 0, 0)
        arStatusMessage.value = 'Sesión AR finalizada'
      })
    } catch (error) {
      console.error('Error al iniciar WebXR:', error)
      arStatusMessage.value = 'No se pudo iniciar AR en este dispositivo'
    }
  }

  function updateArHitTest(renderer: THREE.WebGLRenderer, frame?: any) {
    if (!isArActive.value || !frame) return

    const referenceSpace = renderer.xr.getReferenceSpace()
    const session = renderer.xr.getSession() as any
    if (!session || !referenceSpace) return

    if (!hitTestSourceRequested) {
      session.requestReferenceSpace('viewer').then((viewerSpace: any) => {
        session.requestHitTestSource?.({ space: viewerSpace })?.then((source: any) => {
          hitTestSource = source
        })
      })
      hitTestSourceRequested = true
    }

    if (hitTestSource && reticle) {
      const hitTestResults = frame.getHitTestResults(hitTestSource)
      const hit = hitTestResults[0]
      if (hit) {
        const pose = hit.getPose(referenceSpace)
        if (pose) {
          reticle.visible = true
          reticle.matrix.fromArray(pose.transform.matrix)
        }
      } else {
        reticle.visible = false
      }
    }
  }

  return {
    isArSupported,
    isArActive,
    arStatusMessage,
    checkArSupport,
    toggleArSession,
    updateArHitTest
  }
}
