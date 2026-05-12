<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import * as THREE from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Chess } from 'chess.js'

// --- VARIABLES ---
const contenedor3D = ref(null)
let escena, camara, renderizador, controles, animacionId
let raycaster, raton
let arregloCasillas = []
let piezasEnTablero = [] 
let piezaSeleccionada = null

// --- MOTOR DE AJEDREZ ---
const game = new Chess() 
const turnoActual = ref('w') 
const estadoJuego = ref('JUGANDO')
const mensajeAlerta = ref('')
const peonPromocion = ref(null)

// Mapeo según tus archivos en la carpeta public
const modelos = {
  p: '/peon.stl',
  r: '/torre.stl',
  n: '/caballo.stl',
  b: '/alfil.stl',
  q: '/reina.stl',
  k: '/rey.stl'
}

const escalas = {
  p: 4.5, r: 7.5, n: 8.0, b: 8.5, q: 10.0, k: 11.0
}

onMounted(() => {
  initThree()
  generarTablero()
  animar()
  window.addEventListener('resize', manejarResize)
})

function initThree() {
  escena = new THREE.Scene()
  escena.background = new THREE.Color(0xf0f4f8)
  
  camara = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000)
  camara.position.set(0, 60, 80)

  renderizador = new THREE.WebGLRenderer({ antialias: true })
  renderizador.setSize(window.innerWidth, window.innerHeight)
  renderizador.shadowMap.enabled = true
  contenedor3D.value.appendChild(renderizador.domElement)

  escena.add(new THREE.AmbientLight(0xffffff, 1.0))
  const luz = new THREE.DirectionalLight(0xffffff, 0.8)
  luz.position.set(20, 50, 30)
  luz.castShadow = true
  escena.add(luz)

  controles = new OrbitControls(camara, renderizador.domElement)
  controles.enableDamping = true

  raycaster = new THREE.Raycaster()
  raton = new THREE.Vector2()
  renderizador.domElement.addEventListener('pointerdown', gestionarClick)
}

function generarTablero() {
  const tam = 5
  const board = game.board() 

  for (let f = 0; f < 8; f++) {
    for (let c = 0; c < 8; c++) {
      const esBlanca = (f + c) % 2 === 0
      const mat = new THREE.MeshStandardMaterial({ color: esBlanca ? 0xffffff : 0x94a3b8 })
      const casilla = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), mat)
      casilla.rotation.x = -Math.PI / 2
      
      const square = String.fromCharCode(97 + c) + (8 - f)
      casilla.position.set((c * tam) - 17.5, 0, (f * tam) - 17.5)
      casilla.userData = { square } 
      escena.add(casilla)
      arregloCasillas.push(casilla)

      const pieza = board[f][c]
      if (pieza) {
        cargarPieza(pieza.type, pieza.color, casilla.position, square)
      }
    }
  }
}

function cargarPieza(type, color, pos, square) {
  const cargador = new STLLoader()
  cargador.load(modelos[type], (geo) => {
    geo.center()
    geo.computeBoundingBox()
    const size = new THREE.Vector3()
    geo.boundingBox.getSize(size)
    
    const escala = escalas[type] / Math.max(size.x, size.y, size.z)

    const mat = new THREE.MeshStandardMaterial({ 
      color: color === 'w' ? 0xf8fafc : 0x1e293b,
      metalness: 0.3, roughness: 0.3
    })

    const mesh = new THREE.Mesh(geo, mat)
    mesh.scale.set(escala, escala, escala)
    mesh.rotation.x = -Math.PI / 2
    mesh.rotation.z = color === 'w' ? Math.PI : 0 
    
    const altura = (size.z * escala) / 2
    mesh.position.set(pos.x, altura + 0.1, pos.z)
    mesh.castShadow = true
    mesh.userData = { type, color, square, destino: mesh.position.clone() }
    
    escena.add(mesh)
    piezasEnTablero.push(mesh)
  })
}

function gestionarClick(event) {
  if (estadoJuego.value !== 'JUGANDO') return

  const rect = renderizador.domElement.getBoundingClientRect()
  raton.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  raton.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  
  raycaster.setFromCamera(raton, camara)
  const intersecciones = raycaster.intersectObjects([...piezasEnTablero, ...arregloCasillas])

  if (intersecciones.length > 0) {
    const obj = intersecciones[0].object
    const esPieza = obj.userData.type !== undefined

    // 1. Seleccionar pieza del turno actual
    if (esPieza && obj.userData.color === game.turn()) {
      piezaSeleccionada = obj
      return
    }

    // 2. Ejecutar movimiento
    if (piezaSeleccionada) {
      const destinoSquare = esPieza ? obj.userData.square : obj.userData.square
      const origenSquare = piezaSeleccionada.userData.square

      try {
        const move = game.move({
          from: origenSquare,
          to: destinoSquare,
          promotion: 'q' // Coronación automática a reina para este ejemplo
        })

        if (move) {
          actualizarVista(move)
        }
      } catch (e) {
        mensajeAlerta.value = "Movimiento no permitido"
        setTimeout(() => mensajeAlerta.value = "", 1500)
      }
      piezaSeleccionada = null
    }
  }
}

function actualizarVista(move) {
  // Captura: eliminar pieza enemiga
  if (move.captured) {
    const victima = piezasEnTablero.find(p => p.userData.square === move.to && p !== piezaSeleccionada)
    if (victima) {
      escena.remove(victima)
      piezasEnTablero = piezasEnTablero.filter(p => p !== victima)
    }
  }

  // Mover pieza seleccionada
  const casillaDestino = arregloCasillas.find(c => c.userData.square === move.to)
  piezaSeleccionada.userData.destino.set(casillaDestino.position.x, piezaSeleccionada.position.y, casillaDestino.position.z)
  piezaSeleccionada.userData.square = move.to

  // Regla de Coronación Visual: reemplazar peón por reina
  if (move.flags.includes('p')) {
     escena.remove(piezaSeleccionada)
     piezasEnTablero = piezasEnTablero.filter(p => p !== piezaSeleccionada)
     cargarPieza('q', move.color, casillaDestino.position, move.to)
  }

  // Regla de Enroque Visual: recarga para simplificar el movimiento de la torre
  if (move.flags.includes('k') || move.flags.includes('q')) {
     setTimeout(() => window.location.reload(), 500)
  }

  verificarEstado()
}

function verificarEstado() {
  turnoActual.value = game.turn()

  if (game.isCheckmate()) {
    estadoJuego.value = 'FIN'
    mensajeAlerta.value = "¡JAQUE MATE!"
  } else if (game.inCheck()) {
    mensajeAlerta.value = "¡JAQUE!"
  } else {
    mensajeAlerta.value = ""
  }
}

const animar = () => {
  animacionId = requestAnimationFrame(animar)
  if (controles) controles.update()
  piezasEnTablero.forEach(p => p.position.lerp(p.userData.destino, 0.15))
  renderizador.render(escena, camara)
}

function manejarResize() {
  camara.aspect = window.innerWidth / window.innerHeight
  camara.updateProjectionMatrix()
  renderizador.setSize(window.innerWidth, window.innerHeight)
}

onBeforeUnmount(() => {
  cancelAnimationFrame(animacionId)
  if (renderizador) renderizador.dispose()
})
</script>

<template>
  <div class="chess-game">
    <div class="hud">
      <div class="glass">
        <h3>TURNO: <span :class="turnoActual === 'w' ? 'W' : 'B'">{{ turnoActual === 'w' ? 'BLANCAS' : 'NEGRAS' }}</span></h3>
        <p v-if="mensajeAlerta" class="alert">{{ mensajeAlerta }}</p>
      </div>
    </div>

    <div v-if="estadoJuego === 'FIN'" class="overlay">
       <div class="card">
         <h1>{{ mensajeAlerta }}</h1>
         <button onclick="window.location.reload()">Nueva Partida</button>
       </div>
    </div>

    <div ref="contenedor3D" class="canvas-3d"></div>
  </div>
</template>

<style scoped>
.chess-game { width: 100vw; height: 100vh; position: relative; overflow: hidden; background: #f0f4f8; }
.overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.7); z-index: 100; display: flex; align-items: center; justify-content: center; }
.card { background: white; padding: 40px; border-radius: 20px; text-align: center; }
.hud { position: absolute; top: 20px; left: 50%; transform: translateX(-50%); z-index: 10; pointer-events: none; }
.glass { background: rgba(255,255,255,0.8); backdrop-filter: blur(8px); padding: 15px 40px; border-radius: 50px; border: 1px solid white; text-align: center; }
.W { color: #3b82f6; }
.B { color: #1e293b; }
.alert { color: #ef4444; font-weight: bold; margin: 0; }
.canvas-3d { width: 100%; height: 100%; cursor: crosshair; }

button {
  margin-top: 20px;
  padding: 10px 20px;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: bold;
}
</style>