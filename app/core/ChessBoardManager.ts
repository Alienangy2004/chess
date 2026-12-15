// app/core/ChessBoardManager.ts
// Tablero 3D sin Z-fighting, coordenadas compartidas, resaltado táctico y raycasting sin fugas GC.

import * as THREE from 'three'
import type { ScenarioId } from '../../shared/chess/types.ts'
import { SCENARIOS } from './SettingsManager.ts'

export const BOARD_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const

export interface BoardHighlightState {
  selectedSquare: string | null
  hoveredSquare: string | null
  legalTargets: string[]
  captureTargets: string[]
  lastMoveFrom: string | null
  lastMoveTo: string | null
  checkedKingSquare: string | null
  hintFrom: string | null
  hintTo: string | null
}

export function squareToWorld(sq: string): { x: number; z: number } {
  const f = BOARD_FILES.indexOf((sq[0] ?? 'a') as (typeof BOARD_FILES)[number])
  const r = parseInt(sq[1] ?? '1', 10) - 1
  return { x: f - 3.5, z: 3.5 - r }
}

export function worldToSquare(x: number, z: number): string | null {
  const f = Math.round(x + 3.5)
  const r = Math.round(3.5 - z)
  if (f >= 0 && f < 8 && r >= 0 && r < 8) {
    const fileChar = BOARD_FILES[f]
    if (fileChar) return `${fileChar}${r + 1}`
  }
  return null
}

export class ChessBoardManager {
  public readonly boardGroup: THREE.Group
  private readonly squareMeshes = new Map<string, THREE.Mesh>()
  private readonly squareMeshList: THREE.Mesh[] = []
  private readonly coordGroup: THREE.Group
  private readonly indicatorGroup: THREE.Group
  private readonly raycaster = new THREE.Raycaster()
  private readonly ndcVec = new THREE.Vector2()
  private readonly dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.75)

  private frameMesh!: THREE.Mesh
  private goldTrimMesh!: THREE.Mesh
  private lightSquareHex = 0xf1f5f9
  private darkSquareHex = 0x172554

  // Geometrías y texturas compartidas para evitar duplicación y liberar en dispose()
  private sharedSqGeo: THREE.BoxGeometry
  private sharedFrameGeo: THREE.BoxGeometry
  private sharedTrimGeo: THREE.BoxGeometry
  private sharedCoordGeo: THREE.PlaneGeometry
  private sharedQuietRingGeo: THREE.RingGeometry
  private sharedCaptureRingGeo: THREE.RingGeometry
  private sharedQuietRingMat: THREE.MeshBasicMaterial
  private sharedCaptureRingMat: THREE.MeshBasicMaterial
  private sharedCheckRingMat: THREE.MeshBasicMaterial
  private coordTextureCache = new Map<string, THREE.CanvasTexture>()
  private coordMaterialCache = new Map<string, THREE.MeshBasicMaterial>()
  private hintArrowGroup: THREE.Group | null = null

  constructor(scene: THREE.Scene, scenarioId: ScenarioId = 'great_hall') {
    this.boardGroup = new THREE.Group()
    this.boardGroup.name = 'ChessBoardGroup'
    scene.add(this.boardGroup)

    this.coordGroup = new THREE.Group()
    this.coordGroup.name = 'CoordinatesGroup'
    this.boardGroup.add(this.coordGroup)

    this.indicatorGroup = new THREE.Group()
    this.indicatorGroup.name = 'MoveIndicatorsGroup'
    this.boardGroup.add(this.indicatorGroup)

    this.sharedFrameGeo = new THREE.BoxGeometry(9.6, 0.22, 9.6)
    this.sharedTrimGeo = new THREE.BoxGeometry(8.24, 0.14, 8.24)
    this.sharedSqGeo = new THREE.BoxGeometry(1, 0.14, 1)
    this.sharedCoordGeo = new THREE.PlaneGeometry(0.54, 0.54)

    this.sharedQuietRingGeo = new THREE.RingGeometry(0.14, 0.23, 28)
    this.sharedQuietRingGeo.rotateX(-Math.PI / 2)
    this.sharedCaptureRingGeo = new THREE.RingGeometry(0.36, 0.46, 32)
    this.sharedCaptureRingGeo.rotateX(-Math.PI / 2)

    this.sharedQuietRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    })
    this.sharedCaptureRingMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    })
    this.sharedCheckRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide
    })

    this.buildBoard()
    this.applyScenarioTheme(scenarioId)
  }

  private buildBoard(): void {
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e130c,
      roughness: 0.35,
      metalness: 0.22,
      clearcoat: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2
    })
    this.frameMesh = new THREE.Mesh(this.sharedFrameGeo, frameMat)
    this.frameMesh.position.set(0, -0.19, 0)
    this.frameMesh.receiveShadow = true
    this.boardGroup.add(this.frameMesh)

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.78,
      roughness: 0.24,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1
    })
    this.goldTrimMesh = new THREE.Mesh(this.sharedTrimGeo, trimMat)
    this.goldTrimMesh.position.set(0, -0.065, 0)
    this.boardGroup.add(this.goldTrimMesh)

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const fileChar = BOARD_FILES[f] ?? 'a'
        const sqName = `${fileChar}${r + 1}`
        const isLight = (r + f) % 2 !== 0
        const mat = new THREE.MeshPhysicalMaterial({
          color: isLight ? this.lightSquareHex : this.darkSquareHex,
          roughness: 0.24,
          metalness: 0.1,
          clearcoat: 0.45
        })
        const mesh = new THREE.Mesh(this.sharedSqGeo, mat)
        const pos = squareToWorld(sqName)
        mesh.position.set(pos.x, 0.02, pos.z)
        mesh.receiveShadow = true
        mesh.userData = { square: sqName, isLight }
        this.boardGroup.add(mesh)
        this.squareMeshes.set(sqName, mesh)
        this.squareMeshList.push(mesh)
      }
    }

    // Coordenadas A-H y 1-8 compartiendo exactamente 16 texturas reutilizables
    for (let i = 0; i < 8; i++) {
      const letter = (BOARD_FILES[i] ?? 'a').toUpperCase()
      const rank = `${i + 1}`

      const fileBottom = this.createCoordinateTile(letter)
      fileBottom.position.set(i - 3.5, 0.095, 4.42)
      this.coordGroup.add(fileBottom)

      const fileTop = this.createCoordinateTile(letter)
      fileTop.position.set(i - 3.5, 0.095, -4.42)
      this.coordGroup.add(fileTop)

      const rankLeft = this.createCoordinateTile(rank)
      rankLeft.position.set(-4.42, 0.095, 3.5 - i)
      this.coordGroup.add(rankLeft)

      const rankRight = this.createCoordinateTile(rank)
      rankRight.position.set(4.42, 0.095, 3.5 - i)
      this.coordGroup.add(rankRight)
    }
  }

  private createCoordinateTile(text: string): THREE.Mesh {
    let mat = this.coordMaterialCache.get(text)
    if (!mat) {
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 128
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#3b2818'
      ctx.fillRect(8, 8, 112, 112)
      ctx.strokeStyle = '#d97706'
      ctx.lineWidth = 6
      ctx.strokeRect(8, 8, 112, 112)
      ctx.fillStyle = '#fde68a'
      ctx.font = 'bold 68px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, 64, 68)

      const tex = new THREE.CanvasTexture(canvas)
      tex.colorSpace = THREE.SRGBColorSpace
      this.coordTextureCache.set(text, tex)
      mat = new THREE.MeshBasicMaterial({ map: tex })
      this.coordMaterialCache.set(text, mat)
    }

    const mesh = new THREE.Mesh(this.sharedCoordGeo, mat)
    mesh.rotation.x = -Math.PI / 2
    return mesh
  }

  public setCoordinatesVisible(visible: boolean): void {
    this.coordGroup.visible = visible
  }

  public applyScenarioTheme(scenarioId: ScenarioId, clearcoatEnabled = true): void {
    const cfg = SCENARIOS[scenarioId] ?? SCENARIOS.great_hall
    this.lightSquareHex = cfg.boardLightSquare
    this.darkSquareHex = cfg.boardDarkSquare

    const frameMat = this.frameMesh.material as THREE.MeshPhysicalMaterial
    frameMat.color.setHex(cfg.boardFrameColor)
    frameMat.clearcoat = clearcoatEnabled ? 0.65 : 0

    const trimMat = this.goldTrimMesh.material as THREE.MeshStandardMaterial
    trimMat.color.setHex(cfg.boardTrimColor)

    this.squareMeshes.forEach(mesh => {
      const mat = mesh.material as THREE.MeshPhysicalMaterial
      const isLight = Boolean(mesh.userData.isLight)
      mat.color.setHex(isLight ? this.lightSquareHex : this.darkSquareHex)
      mat.clearcoat = clearcoatEnabled ? 0.45 : 0
    })
  }

  public updateHighlights(state: BoardHighlightState): void {
    const legalSet = new Set(state.legalTargets)
    const captureSet = new Set(state.captureTargets)

    this.squareMeshes.forEach((mesh, sq) => {
      const mat = mesh.material as THREE.MeshPhysicalMaterial
      const isLight = Boolean(mesh.userData.isLight)

      if (sq === state.checkedKingSquare) {
        mat.color.setHex(0xdc2626)
        mat.emissive.setHex(0x991b1b)
        mat.emissiveIntensity = 0.7
      } else if (sq === state.selectedSquare) {
        mat.color.setHex(0x10b981)
        mat.emissive.setHex(0x059669)
        mat.emissiveIntensity = 0.55
      } else if (captureSet.has(sq)) {
        mat.color.setHex(0xf97316)
        mat.emissive.setHex(0xc2410c)
        mat.emissiveIntensity = 0.5
      } else if (legalSet.has(sq)) {
        mat.color.setHex(0x38bdf8)
        mat.emissive.setHex(0x0284c7)
        mat.emissiveIntensity = 0.45
      } else if (sq === state.hintFrom || sq === state.hintTo) {
        mat.color.setHex(0xa855f7)
        mat.emissive.setHex(0x7e22ce)
        mat.emissiveIntensity = 0.55
      } else if (sq === state.hoveredSquare) {
        mat.color.setHex(0xfbbf24)
        mat.emissive.setHex(0xd97706)
        mat.emissiveIntensity = 0.42
      } else if (sq === state.lastMoveFrom || sq === state.lastMoveTo) {
        mat.color.setHex(isLight ? 0xfef08a : 0x713f12)
        mat.emissive.setHex(0xb45309)
        mat.emissiveIntensity = 0.22
      } else {
        mat.color.setHex(isLight ? this.lightSquareHex : this.darkSquareHex)
        mat.emissive.setHex(0x000000)
        mat.emissiveIntensity = 0
      }
    })

    // Actualizar indicadores 3D de casillas legales / jaque / flecha de pista
    this.indicatorGroup.clear()
    for (const sq of state.legalTargets) {
      const pos = squareToWorld(sq)
      const isCap = captureSet.has(sq)
      const ring = new THREE.Mesh(
        isCap ? this.sharedCaptureRingGeo : this.sharedQuietRingGeo,
        isCap ? this.sharedCaptureRingMat : this.sharedQuietRingMat
      )
      ring.position.set(pos.x, 0.098, pos.z)
      this.indicatorGroup.add(ring)
    }

    if (state.checkedKingSquare) {
      const pos = squareToWorld(state.checkedKingSquare)
      const ring = new THREE.Mesh(this.sharedCaptureRingGeo, this.sharedCheckRingMat)
      ring.position.set(pos.x, 0.1, pos.z)
      this.indicatorGroup.add(ring)
    }

    this.updateHintArrow(state.hintFrom, state.hintTo)
  }

  private updateHintArrow(from: string | null, to: string | null): void {
    if (this.hintArrowGroup) {
      this.hintArrowGroup.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          ;(obj.material as THREE.Material).dispose()
        }
      })
      this.boardGroup.remove(this.hintArrowGroup)
      this.hintArrowGroup = null
    }
    if (!from || !to) return

    const start = squareToWorld(from)
    const end = squareToWorld(to)
    const dx = end.x - start.x
    const dz = end.z - start.z
    const dist = Math.hypot(dx, dz)
    if (dist < 0.1) return

    const group = new THREE.Group()
    const mat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.85
    })

    const shaftLen = Math.max(0.2, dist - 0.35)
    const shaftGeo = new THREE.BoxGeometry(0.14, 0.03, shaftLen)
    const shaft = new THREE.Mesh(shaftGeo, mat)
    shaft.position.set(0, 0.12, -shaftLen / 2)
    group.add(shaft)

    const headGeo = new THREE.ConeGeometry(0.22, 0.36, 4)
    headGeo.rotateX(-Math.PI / 2)
    const head = new THREE.Mesh(headGeo, mat.clone())
    head.position.set(0, 0.12, -shaftLen - 0.16)
    group.add(head)

    group.position.set(start.x, 0, start.z)
    group.rotation.y = Math.atan2(-dx, -dz)
    this.boardGroup.add(group)
    this.hintArrowGroup = group
  }

  public getSquareAtNDC(ndcX: number, ndcY: number, camera: THREE.Camera): string | null {
    this.ndcVec.set(ndcX, ndcY)
    this.raycaster.setFromCamera(this.ndcVec, camera)
    const hits = this.raycaster.intersectObjects(this.squareMeshList, false)
    const first = hits[0]
    return first ? (first.object.userData.square as string) || null : null
  }

  public getSquareFromRay(origin: THREE.Vector3, direction: THREE.Vector3): string | null {
    this.raycaster.set(origin, direction)
    const hits = this.raycaster.intersectObjects(this.squareMeshList, false)
    const first = hits[0]
    return first ? (first.object.userData.square as string) || null : null
  }

  public getWorldPointOnDragPlane(ndcX: number, ndcY: number, camera: THREE.Camera): THREE.Vector3 | null {
    this.ndcVec.set(ndcX, ndcY)
    this.raycaster.setFromCamera(this.ndcVec, camera)
    const target = new THREE.Vector3()
    const hit = this.raycaster.ray.intersectPlane(this.dragPlane, target)
    return hit ? target : null
  }

  public dispose(): void {
    this.updateHintArrow(null, null)
    this.squareMeshes.forEach(mesh => {
      ;(mesh.material as THREE.Material).dispose()
    })
    this.squareMeshes.clear()
    this.squareMeshList.length = 0
    ;(this.frameMesh.material as THREE.Material).dispose()
    ;(this.goldTrimMesh.material as THREE.Material).dispose()

    this.sharedSqGeo.dispose()
    this.sharedFrameGeo.dispose()
    this.sharedTrimGeo.dispose()
    this.sharedCoordGeo.dispose()
    this.sharedQuietRingGeo.dispose()
    this.sharedCaptureRingGeo.dispose()
    this.sharedQuietRingMat.dispose()
    this.sharedCaptureRingMat.dispose()
    this.sharedCheckRingMat.dispose()

    this.coordMaterialCache.forEach(m => m.dispose())
    this.coordTextureCache.forEach(t => t.dispose())
    this.coordMaterialCache.clear()
    this.coordTextureCache.clear()

    this.boardGroup.clear()
  }
}
