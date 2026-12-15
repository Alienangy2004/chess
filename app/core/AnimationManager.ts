// app/core/AnimationManager.ts
// Sistema de animaciones 3D y partículas mágicas reutilizable, configurable y desacoplado de chess.js.

import * as THREE from 'three'
import gsap from 'gsap'
import type { MoveRecord } from '../../shared/chess/types.ts'
import { squareToWorld } from './ChessBoardManager.ts'
import type { ChessPieceManager } from './ChessPieceManager.ts'

interface BurstParticleSystem {
  points: THREE.Points
  velocities: Float32Array
  age: number
  lifetime: number
}

export class AnimationManager {
  private readonly boardGroup: THREE.Group
  private readonly pieceManager: ChessPieceManager
  private readonly activeBursts: BurstParticleSystem[] = []
  private speedMultiplier = 1.0
  private reducedMotion = false

  constructor(boardGroup: THREE.Group, pieceManager: ChessPieceManager) {
    this.boardGroup = boardGroup
    this.pieceManager = pieceManager
  }

  public configure(speedMultiplier: number, reducedMotion: boolean): void {
    this.speedMultiplier = Math.min(2, Math.max(0.4, speedMultiplier))
    this.reducedMotion = reducedMotion
  }

  private duration(baseSeconds: number): number {
    if (this.reducedMotion) return 0.04
    return baseSeconds / this.speedMultiplier
  }

  public animateBoardEntrance(): void {
    const pieces = this.pieceManager.getAllPieceObjects()
    if (this.reducedMotion) {
      for (const p of pieces) p.position.y = 0.09
      return
    }
    pieces.forEach((holder, idx) => {
      holder.position.y = 1.85 + (idx % 5) * 0.12
      gsap.to(holder.position, {
        y: 0.09,
        duration: this.duration(0.55),
        delay: (idx % 16) * 0.018,
        ease: 'bounce.out'
      })
    })
  }

  public animatePieceLift(square: string, height = 0.82): void {
    const obj = this.pieceManager.getPieceObject(square)
    if (!obj) return
    gsap.to(obj.position, {
      y: height,
      duration: this.duration(0.2),
      ease: 'back.out(1.7)'
    })
  }

  public animatePieceReturn(square: string): void {
    const obj = this.pieceManager.getPieceObject(square)
    if (!obj) return
    const pos = squareToWorld(square)
    gsap.to(obj.position, {
      x: pos.x,
      y: 0.09,
      z: pos.z,
      duration: this.duration(0.28),
      ease: 'power2.out'
    })
  }

  // Ejecuta animaciones 3D estrictamente según el MoveRecord legal producido por ChessEngine
  public animateMove(move: MoveRecord, onComplete?: () => void): void {
    const fromPos = squareToWorld(move.from)
    const toPos = squareToWorld(move.to)

    // 1. Determinar casilla capturada (normal o al paso)
    let capturedSquare: string | null = null
    if (move.isCapture) {
      if (move.isEnPassant) {
        const capturedRank = move.from[1]
        capturedSquare = `${move.to[0]}${capturedRank}`
      } else {
        capturedSquare = move.to
      }
    }

    const capturedObj = capturedSquare ? this.pieceManager.detachPieceAt(capturedSquare) : undefined
    const movingObj = this.pieceManager.reassignPieceSquare(move.from, move.to)

    // 2. Si es enroque, también mover la torre correspondiente
    let rookObj: THREE.Group | undefined
    let rookDest: { x: number; z: number } | null = null
    if (move.isCastleKingside || move.isCastleQueenside) {
      const rank = move.color === 'w' ? '1' : '8'
      const rookFrom = move.isCastleKingside ? `h${rank}` : `a${rank}`
      const rookTo = move.isCastleKingside ? `f${rank}` : `d${rank}`
      rookObj = this.pieceManager.reassignPieceSquare(rookFrom, rookTo)
      rookDest = squareToWorld(rookTo)
    }

    if (!movingObj) {
      if (capturedObj) this.boardGroup.remove(capturedObj)
      onComplete?.()
      return
    }

    const tl = gsap.timeline({
      onComplete: () => {
        if (move.isPromotion && move.promotion) {
          this.pieceManager.promotePieceVisual(move.to, move.promotion)
          this.spawnMagicBurst(new THREE.Vector3(toPos.x, 0.7, toPos.z), 0xfbbf24, 52, 2.2)
          gsap.fromTo(
            movingObj.scale,
            { x: 0.65, y: 1.45, z: 0.65 },
            { x: 1, y: 1, z: 1, duration: this.duration(0.35), ease: 'elastic.out(1, 0.5)' }
          )
        }

        if (move.isCheckmate) {
          this.spawnMagicBurst(new THREE.Vector3(toPos.x, 1.0, toPos.z), 0xf59e0b, 90, 3.4)
          this.spawnMagicBurst(new THREE.Vector3(0, 1.8, 0), 0xef4444, 70, 3.8)
        } else if (move.isCheck) {
          this.spawnMagicBurst(new THREE.Vector3(toPos.x, 0.85, toPos.z), 0xef4444, 42, 2.1)
        }

        onComplete?.()
      }
    })

    const moveDur = this.duration(move.piece === 'n' ? 0.44 : 0.34)
    const arcHeight = move.piece === 'n' ? 1.45 : move.isCapture ? 0.72 : 0.36

    // Desplazamiento X/Z suave
    tl.to(
      movingObj.position,
      {
        x: toPos.x,
        z: toPos.z,
        duration: moveDur,
        ease: 'power2.inOut'
      },
      0
    )

    // Arco parabólico en Y
    if (!this.reducedMotion) {
      tl.to(
        movingObj.position,
        {
          y: arcHeight,
          duration: moveDur * 0.5,
          ease: 'power2.out'
        },
        0
      ).to(
        movingObj.position,
        {
          y: 0.09,
          duration: moveDur * 0.5,
          ease: 'power2.in'
        },
        moveDur * 0.5
      )
    } else {
      movingObj.position.y = 0.09
    }

    // Estela mágica al despegar
    if (!this.reducedMotion) {
      this.spawnMagicBurst(
        new THREE.Vector3(fromPos.x, 0.35, fromPos.z),
        move.color === 'w' ? 0x38bdf8 : 0xf59e0b,
        16,
        1.2
      )
    }

    // Animación de captura mágica (destello + evaporación)
    if (capturedObj) {
      const capPos = capturedSquare ? squareToWorld(capturedSquare) : toPos
      const capTime = Math.max(0, moveDur * 0.55)
      tl.add(() => {
        this.spawnMagicBurst(new THREE.Vector3(capPos.x, 0.55, capPos.z), 0xf97316, 56, 2.6)
      }, capTime)

      tl.to(
        capturedObj.position,
        {
          y: 1.55,
          duration: this.duration(0.32),
          ease: 'power2.out'
        },
        capTime
      )
      tl.to(
        capturedObj.scale,
        {
          x: 0.01,
          y: 0.01,
          z: 0.01,
          duration: this.duration(0.32),
          ease: 'power2.in',
          onComplete: () => {
            this.boardGroup.remove(capturedObj)
          }
        },
        capTime
      )
    }

    // Animación simultánea de la torre en el enroque
    if (rookObj && rookDest) {
      tl.to(
        rookObj.position,
        {
          x: rookDest.x,
          z: rookDest.z,
          duration: moveDur * 1.05,
          ease: 'power2.inOut'
        },
        0.04
      )
      if (!this.reducedMotion) {
        tl.to(rookObj.position, { y: 0.62, duration: moveDur * 0.5, ease: 'power2.out' }, 0.04)
          .to(rookObj.position, { y: 0.09, duration: moveDur * 0.5, ease: 'power2.in' }, 0.04 + moveDur * 0.5)
      }
      this.spawnMagicBurst(new THREE.Vector3(rookDest.x, 0.45, rookDest.z), 0xfbbf24, 30, 1.8)
    }
  }

  public spawnMagicBurst(
    origin: THREE.Vector3,
    colorHex: number,
    count = 36,
    speed = 2.0
  ): void {
    if (this.reducedMotion) return

    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      const idx = i * 3
      positions[idx] = origin.x
      positions[idx + 1] = origin.y
      positions[idx + 2] = origin.z

      const theta = Math.random() * Math.PI * 2
      const phi = Math.random() * Math.PI * 0.65
      const mag = (0.45 + Math.random() * 0.85) * speed

      velocities[idx] = Math.cos(theta) * Math.sin(phi) * mag
      velocities[idx + 1] = Math.cos(phi) * mag + 0.9
      velocities[idx + 2] = Math.sin(theta) * Math.sin(phi) * mag
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size: 0.14,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })

    const points = new THREE.Points(geo, mat)
    this.boardGroup.add(points)
    this.activeBursts.push({
      points,
      velocities,
      age: 0,
      lifetime: 0.85
    })
  }

  public update(deltaSeconds: number): void {
    for (let i = this.activeBursts.length - 1; i >= 0; i--) {
      const burst = this.activeBursts[i]!
      burst.age += deltaSeconds
      const progress = burst.age / burst.lifetime

      if (progress >= 1) {
        this.boardGroup.remove(burst.points)
        burst.points.geometry.dispose()
        ;(burst.points.material as THREE.Material).dispose()
        this.activeBursts.splice(i, 1)
        continue
      }

      const posAttr = burst.points.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = posAttr.array as Float32Array
      const vel = burst.velocities

      for (let p = 0; p < posAttr.count; p++) {
        const idx = p * 3
        arr[idx] = (arr[idx] ?? 0) + (vel[idx] ?? 0) * deltaSeconds
        arr[idx + 1] = (arr[idx + 1] ?? 0) + (vel[idx + 1] ?? 0) * deltaSeconds
        arr[idx + 2] = (arr[idx + 2] ?? 0) + (vel[idx + 2] ?? 0) * deltaSeconds
        vel[idx + 1] = (vel[idx + 1] ?? 0) - 4.2 * deltaSeconds
      }
      posAttr.needsUpdate = true

      const mat = burst.points.material as THREE.PointsMaterial
      mat.opacity = Math.max(0, 1 - progress)
    }
  }

  public dispose(): void {
    for (const burst of this.activeBursts) {
      this.boardGroup.remove(burst.points)
      burst.points.geometry.dispose()
      ;(burst.points.material as THREE.Material).dispose()
    }
    this.activeBursts.length = 0
  }
}
