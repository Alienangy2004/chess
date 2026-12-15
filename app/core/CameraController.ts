// app/core/CameraController.ts
// Controlador de cámaras 3D con 6 perspectivas, OrbitControls táctiles y transiciones suaves GSAP.

import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import gsap from 'gsap'
import type { CameraPreset, PieceColor } from '../../shared/chess/types.ts'

export interface CameraPresetSpec {
  id: CameraPreset
  label: string
  position: [number, number, number]
  target: [number, number, number]
}

export const CAMERA_PRESETS: Record<CameraPreset, CameraPresetSpec> = {
  classic: {
    id: 'classic',
    label: 'Clásica',
    position: [0, 7.8, 9.2],
    target: [0, 0, 0]
  },
  top: {
    id: 'top',
    label: 'Superior',
    position: [0, 13.8, 0.25],
    target: [0, 0, 0]
  },
  cinematic: {
    id: 'cinematic',
    label: 'Cinematográfica',
    position: [7.6, 5.2, 7.6],
    target: [0, 0.4, 0]
  },
  side: {
    id: 'side',
    label: 'Lateral',
    position: [11.2, 6.4, 0],
    target: [0, 0.2, 0]
  },
  free: {
    id: 'free',
    label: 'Libre',
    position: [-6.5, 8.6, 8.2],
    target: [0, 0, 0]
  },
  follow: {
    id: 'follow',
    label: 'Seguir Pieza',
    position: [0, 6.2, 7.4],
    target: [0, 0.25, 0]
  }
}

export class CameraController {
  public readonly camera: THREE.PerspectiveCamera
  public readonly controls: OrbitControls

  private currentPreset: CameraPreset = 'classic'
  private perspectiveSide: PieceColor = 'w'
  private cinematicTime = 0
  private followTarget = new THREE.Vector3(0, 0.2, 0)
  private reducedMotion = false
  private activeTweens: gsap.core.Tween[] = []

  constructor(container: HTMLElement, domElement: HTMLElement) {
    const aspect = Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1)
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 140)
    this.camera.position.set(0, 7.8, 9.2)

    this.controls = new OrbitControls(this.camera, domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.enablePan = true
    this.controls.enableZoom = true
    this.controls.enableRotate = true
    this.controls.minDistance = 4.2
    this.controls.maxDistance = 24
    this.controls.maxPolarAngle = Math.PI / 2.08
    this.controls.minPolarAngle = 0.05
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    }
    this.controls.target.set(0, 0, 0)
    this.controls.update()
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value
  }

  public getPreset(): CameraPreset {
    return this.currentPreset
  }

  public getSide(): PieceColor {
    return this.perspectiveSide
  }

  public setSide(side: PieceColor, animate = true): void {
    this.perspectiveSide = side
    this.applyPreset(this.currentPreset, animate)
  }

  public flipSide(): PieceColor {
    this.perspectiveSide = this.perspectiveSide === 'w' ? 'b' : 'w'
    this.applyPreset(this.currentPreset, true)
    return this.perspectiveSide
  }

  public applyPreset(preset: CameraPreset, animate = true): void {
    this.currentPreset = preset
    const spec = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.classic
    const flip = this.perspectiveSide === 'b' ? -1 : 1

    const [px, py, pz] = spec.position
    const [tx, ty, tz] = spec.target

    const targetPos = new THREE.Vector3(
      preset === 'side' ? px * flip : px * flip,
      py,
      pz * flip
    )
    const targetLook = new THREE.Vector3(tx, ty, tz)

    if (preset === 'free') {
      this.controls.maxPolarAngle = Math.PI / 2.02
      this.controls.maxDistance = 28
    } else {
      this.controls.maxPolarAngle = Math.PI / 2.12
      this.controls.maxDistance = 24
    }

    this.killActiveTweens()
    const duration = !animate || this.reducedMotion ? 0.01 : 0.85

    this.activeTweens.push(
      gsap.to(this.camera.position, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration,
        ease: 'power2.inOut'
      }),
      gsap.to(this.controls.target, {
        x: targetLook.x,
        y: targetLook.y,
        z: targetLook.z,
        duration,
        ease: 'power2.inOut'
      })
    )
  }

  public resetCamera(): void {
    this.applyPreset('classic', true)
  }

  public focusOnWorldPoint(point: THREE.Vector3, animate = true): void {
    this.followTarget.copy(point)
    if (this.currentPreset !== 'follow') return

    const flip = this.perspectiveSide === 'b' ? -1 : 1
    const desiredPos = new THREE.Vector3(
      THREE.MathUtils.clamp(point.x * 0.65, -4.5, 4.5),
      5.8,
      THREE.MathUtils.clamp(point.z + 6.4 * flip, -11, 11)
    )

    this.killActiveTweens()
    const duration = !animate || this.reducedMotion ? 0.01 : 0.65
    this.activeTweens.push(
      gsap.to(this.camera.position, {
        x: desiredPos.x,
        y: desiredPos.y,
        z: desiredPos.z,
        duration,
        ease: 'power2.out'
      }),
      gsap.to(this.controls.target, {
        x: point.x * 0.6,
        y: 0.35,
        z: point.z * 0.6,
        duration,
        ease: 'power2.out'
      })
    )
  }

  public zoomBy(factor: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target)
    const nextLength = THREE.MathUtils.clamp(offset.length() * factor, this.controls.minDistance, this.controls.maxDistance)
    offset.setLength(nextLength)
    this.camera.position.copy(this.controls.target).add(offset)
  }

  public orbitBy(azimuthRadians: number, polarRadians = 0): void {
    const offset = this.camera.position.clone().sub(this.controls.target)
    const spherical = new THREE.Spherical().setFromVector3(offset)
    spherical.theta += azimuthRadians
    spherical.phi = THREE.MathUtils.clamp(
      spherical.phi + polarRadians,
      this.controls.minPolarAngle,
      this.controls.maxPolarAngle
    )
    offset.setFromSpherical(spherical)
    this.camera.position.copy(this.controls.target).add(offset)
    this.camera.lookAt(this.controls.target)
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = Math.max(width, 1) / Math.max(height, 1)
    this.camera.updateProjectionMatrix()
  }

  public update(deltaSeconds: number): void {
    if (this.currentPreset === 'cinematic' && !this.reducedMotion) {
      this.cinematicTime += deltaSeconds * 0.22
      const radius = 10.6
      const flip = this.perspectiveSide === 'b' ? Math.PI : 0
      const angle = flip + Math.sin(this.cinematicTime) * 0.68
      this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, Math.sin(angle) * radius, 0.02)
      this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, Math.cos(angle) * radius, 0.02)
      this.camera.position.y = THREE.MathUtils.lerp(
        this.camera.position.y,
        5.6 + Math.sin(this.cinematicTime * 1.4) * 0.45,
        0.02
      )
    }
    this.controls.update()
  }

  private killActiveTweens(): void {
    for (const tw of this.activeTweens) {
      tw.kill()
    }
    this.activeTweens = []
  }

  public dispose(): void {
    this.killActiveTweens()
    this.controls.dispose()
  }
}
