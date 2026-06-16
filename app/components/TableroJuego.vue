<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import * as THREE from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Chess } from 'chess.js'
import { gsap } from 'gsap'

// --- ESTADOS REACTIVOS (UI & SISTEMA DE LOGROS) ---
const contenedor3D = ref(null)
let escena, camara, renderizador, controles, animacionId, raycaster, raton
let arregloCasillas = [], piezasEnTablero = [], piezaSeleccionada = null
let workerBot = null

const game = new Chess()
const turnoActual = ref('w')
const estadoJuego = ref('MENU') // MENU, JUGANDO, FIN
const mensajeAlerta = ref('')

// Control para el menú interactivo de coronación
const movimientoPendienteCoronacion = ref(null)

// Ajustes del modo de juego y personalización
const modoSeleccionado = ref('ia') // 'ia' o 'local'
const dificultadIA = ref('intermedio')
const personalidadIA = ref('normal')
const skinTablero = ref('madera') // madera, cristal, cyberpunk

// Configuración y Relojes de juego
const ritmoTiempo = ref('10') // '1', '5', '10', 'infinito'
const tiempoBlanco = ref(600) 
const tiempoNegro = ref(600)
let intervaloReloj = null

// Sistema de Progresión guardado localmente
const perfilUsuario = ref({
  xp: 0,
  nivel: 1,
  victorias: 0,
  derrotas: 0,
  logros: []
})

const modelos = { p: '/peon.stl', r: '/torre.stl', n: '/caballo.stl', b: '/alfil.stl', q: '/reina.stl', k: '/rey.stl' }
const escalas = { p: 4.5, r: 7.5, n: 8.0, b: 8.5, q: 10.0, k: 11.0 }

// --- SISTEMA DE AUDIO ---
function reproducirSonido(tipo) {
  const audio = new Audio(`/sounds/${tipo}.mp3`)
  audio.play().catch(() => { /* Prevenir errores si el usuario no ha interactuado */ })
}

// --- CONFIGURACIÓN DE TEXTURAS Y SKINS ---
function obtenerMaterialCasilla(esBlanca) {
  if (skinTablero.value === 'cristal') {
    return new THREE.MeshPhysicalMaterial({
      color: esBlanca ? 0xffffff : 0x00aaff,
      transmission: 0.6,
      thickness: 1.2,
      roughness: 0.1
    })
  } else if (skinTablero.value === 'cyberpunk') {
    return new THREE.MeshStandardMaterial({
      color: esBlanca ? 0x0f172a : 0x020617,
      emissive: esBlanca ? 0x00ffcc : 0xff0055,
      emissiveIntensity: 0.2,
      roughness: 0.2
    })
  } else {
    return new THREE.MeshStandardMaterial({
      color: esBlanca ? 0xdbeafe : 0x1e3a8a, 
      roughness: 0.5
    })
  }
}

onMounted(() => {
  cargarProgresoLocal()
  initThree()
  generarTableroVisual()
  initBotWorker()
  animar()
  window.addEventListener('resize', manejarResize)
})

// --- SISTEMA DE LOGROS Y PROGRESION ---
function cargarProgresoLocal() {
  const guardado = localStorage.getItem('chess_engine_v3_profile')
  if (guardado) {
    perfilUsuario.value = JSON.parse(guardado)
  }
}

function guardarProgresoLocal() {
  localStorage.setItem('chess_engine_v3_profile', JSON.stringify(perfilUsuario.value))
}

function ganarXP(cantidad) {
  perfilUsuario.value.xp += cantidad
  const nuevoNivel = Math.floor(perfilUsuario.value.xp / 300) + 1
  if (nuevoNivel > perfilUsuario.value.nivel) {
    perfilUsuario.value.nivel = nuevoNivel
    mensajeAlerta.value = `¡SUBISTE AL NIVEL ${nuevoNivel}!`
    setTimeout(() => mensajeAlerta.value = "", 3000)
  }
  guardarProgresoLocal()
}

function desbloquearLogro(id, titulo) {
  if (!perfilUsuario.value.logros.includes(id)) {
    perfilUsuario.value.logros.push(id)
    mensajeAlerta.value = `🏆 LOGRO: ${titulo}`
    reproducirSonido('gameover')
    setTimeout(() => mensajeAlerta.value = "", 3000)
    guardarProgresoLocal()
  }
}

// --- RELOJ ---
function iniciarRelojes() {
  if (intervaloReloj) clearInterval(intervaloReloj)
  if (ritmoTiempo.value === 'infinito') return 

  intervaloReloj = setInterval(() => {
    if (estadoJuego.value !== 'JUGANDO') return
    
    if (game.turn() === 'w') {
      tiempoBlanco.value--
      if (tiempoBlanco.value <= 0) finalizarPartidaPorTiempo('NEGRAS')
    } else {
      tiempoNegro.value--
      if (tiempoNegro.value <= 0) finalizarPartidaPorTiempo('BLANCAS')
    }
  }, 1000)
}

function procesarReinicioRelojTurnoActual(colorQueAcabaDeMover) {
  if (ritmoTiempo.value === '1') {
    if (colorQueAcabaDeMover === 'w') {
      tiempoBlanco.value = 60
    } else {
      tiempoNegro.value = 60
    }
  }
}

function formatearTiempo(segundos) {
  const m = Math.floor(segundos / 60).toString().padStart(2, '0')
  const s = (segundos % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

function iniciarJuego(modo) {
  modoSeleccionado.value = modo
  estadoJuego.value = 'JUGANDO'
  
  if (ritmoTiempo.value === '1') {
    tiempoBlanco.value = 60
    tiempoNegro.value = 60
  } else if (ritmoTiempo.value === '5') {
    tiempoBlanco.value = 300
    tiempoNegro.value = 300
  } else if (ritmoTiempo.value === '10') {
    tiempoBlanco.value = 600
    tiempoNegro.value = 600
  }

  iniciarRelojes()
  
  if (modo === 'ia') {
    workerBot.postMessage({
      type: 'SET_DIFFICULTY',
      level: dificultadIA.value,
      personality: personalidadIA.value
    })
  }
}

// --- LÓGICA DE STOCKFISH WORKER ---
function initBotWorker() {
  workerBot = new Worker('/ia-worker.js')
  workerBot.onmessage = (event) => {
    const msg = event.data
    if (msg.includes('bestmove')) {
      const moveStr = msg.split(' ')[1]
      const from = moveStr.substring(0, 2)
      const to = moveStr.substring(2, 4)
      
      // La IA suele enviar un 5to carácter si corona (ej: e7e8q). Si no viene, por defecto es 'q'
      const promotionPiece = moveStr.length === 5 ? moveStr.substring(4, 5) : 'q'
      
      const colorBot = game.turn()
      const move = game.move({ from, to, promotion: promotionPiece })
      if (move) {
        piezaSeleccionada = piezasEnTablero.find(p => p.userData.square === from)
        procesarReinicioRelojTurnoActual(colorBot)
        actualizarVista(move, promotionPiece)
        piezaSeleccionada = null
      }
    }
  }
}

function consultarBot() {
  if (game.turn() === 'b' && estadoJuego.value === 'JUGANDO' && modoSeleccionado.value === 'ia') {
    mensajeAlerta.value = "La IA está calculando..."
    workerBot.postMessage(`position fen ${game.fen()}`)
    
    let ms = 500
    if (dificultadIA.value === 'intermedio') ms = 1200
    if (dificultadIA.value === 'experto') ms = 2500
    
    workerBot.postMessage(`go movetime ${ms}`)
  }
}

// --- CONTROL GRÁFICO (THREE.JS) ---
function initThree() {
  escena = new THREE.Scene()
  escena.background = new THREE.Color(skinTablero.value === 'cyberpunk' ? 0x020617 : 0xf0f4f8)
  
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

function generarTableroVisual() {
  piezasEnTablero.forEach(p => gsap.killTweensOf(p.position))

  arregloCasillas.forEach(c => escena.remove(c))
  piezasEnTablero.forEach(p => escena.remove(p))
  arregloCasillas = []; piezasEnTablero = []

  const tam = 5
  const board = game.board() 

  for (let f = 0; f < 8; f++) {
    for (let c = 0; c < 8; c++) {
      const esBlanca = (f + c) % 2 === 0
      const mat = obtenerMaterialCasilla(esBlanca)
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
      metalness: skinTablero.value === 'cyberpunk' ? 0.8 : 0.2,
      roughness: 0.3
    })

    const mesh = new THREE.Mesh(geo, mat)
    mesh.scale.set(escala, escala, escala)
    mesh.rotation.x = -Math.PI / 2
    mesh.rotation.z = color === 'w' ? Math.PI : 0 
    
    const alturaY = (size.z * escala) / 2
    mesh.position.set(pos.x, alturaY + 0.1, pos.z)
    mesh.castShadow = true
    
    mesh.userData = { type, color, square, alturaBase: alturaY + 0.1 }
    
    escena.add(mesh)
    piezasEnTablero.push(mesh)
  })
}

function gestionarClick(event) {
  if (estadoJuego.value !== 'JUGANDO' || movimientoPendienteCoronacion.value) return
  if (modoSeleccionado.value === 'ia' && game.turn() === 'b') return 

  const rect = renderizador.domElement.getBoundingClientRect()
  raton.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  raton.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  
  raycaster.setFromCamera(raton, camara)
  const intersecciones = raycaster.intersectObjects([...piezasEnTablero, ...arregloCasillas])

  if (intersecciones.length > 0) {
    const obj = intersecciones[0].object
    const esPieza = obj.userData.type !== undefined

    // Seleccionar una pieza propia
    if (esPieza && obj.userData.color === game.turn()) {
      if (piezaSeleccionada && piezaSeleccionada !== obj) {
        gsap.killTweensOf(piezaSeleccionada.position)
        gsap.to(piezaSeleccionada.position, {
          y: piezaSeleccionada.userData.alturaBase,
          duration: 0.2,
          ease: "power1.out"
        })
      }
      
      piezaSeleccionada = obj
      
      gsap.killTweensOf(piezaSeleccionada.position)
      gsap.to(piezaSeleccionada.position, {
        y: piezaSeleccionada.userData.alturaBase + 1.5,
        duration: 0.2,
        ease: "power2.out"
      })
      return
    }

    // Intentar mover pieza seleccionada previa
    if (piezaSeleccionada) {
      const destinoSquare = esPieza ? obj.userData.square : obj.userData.square
      const origenSquare = piezaSeleccionada.userData.square

      // Verificar si es un movimiento de peón intentando coronar (Llegar a fila 8 o fila 1)
      const esPeon = piezaSeleccionada.userData.type === 'p'
      const esFilaCoronacion = destinoSquare.endsWith('8') || destinoSquare.endsWith('1')

      if (esPeon && esFilaCoronacion) {
        // Validación previa antes de desplegar la interfaz de UI de elección
        const movimientosPosibles = game.moves({ square: origenSquare, verbose: true })
        const esMovimientoLegal = movimientosPosibles.some(m => m.to === destinoSquare)

        if (esMovimientoLegal) {
          // Guardamos temporalmente los datos y abrimos el modal para el humano
          movimientoPendienteCoronacion.value = { from: origenSquare, to: destinoSquare }
          return
        }
      }

      // Movimientos normales sin coronación interactiva inmediata
      try {
        const colorHumano = game.turn()
        const move = game.move({ from: origenSquare, to: destinoSquare, promotion: 'q' })
        if (move) {
          reproducirSonido(move.captured ? 'capture' : 'move')
          procesarReinicioRelojTurnoActual(colorHumano)
          actualizarVista(move)
          piezaSeleccionada = null 
        }
      } catch (e) {
        gsap.killTweensOf(piezaSeleccionada.position)
        gsap.to(piezaSeleccionada.position, {
          y: piezaSeleccionada.userData.alturaBase,
          duration: 0.2,
          ease: "power1.out"
        })
        mensajeAlerta.value = "Movimiento no permitido"
        setTimeout(() => mensajeAlerta.value = "", 1500)
        piezaSeleccionada = null
      }
    }
  }
}

// Función ejecutada cuando el usuario elige la pieza en el modal de la interfaz
function procesarCoronacionHumana(piezaElegida) {
  if (!movimientoPendienteCoronacion.value) return

  const { from, to } = movimientoPendienteCoronacion.value
  const colorHumano = game.turn()

  try {
    const move = game.move({ from, to, promotion: piezaElegida })
    if (move) {
      reproducirSonido(move.captured ? 'capture' : 'move')
      procesarReinicioRelojTurnoActual(colorHumano)
      actualizarVista(move, piezaElegida)
    }
  } catch (e) {
    // Si falla por alguna razón exótica, devolvemos la pieza original a su posición
    if (piezaSeleccionada) {
      gsap.to(piezaSeleccionada.position, { y: piezaSeleccionada.userData.alturaBase, duration: 0.2 })
    }
  }

  // Limpieza de banderas de control
  movimientoPendienteCoronacion.value = null
  piezaSeleccionada = null
}

function actualizarVista(move, piezaCoronadaUCI = 'q') {
  const casillaDestino = arregloCasillas.find(c => c.userData.square === move.to)
  const piezaQueSeMueve = piezaSeleccionada; 

  piezaQueSeMueve.userData.square = move.to
  gsap.killTweensOf(piezaQueSeMueve.position)

  const tl = gsap.timeline({
    onComplete: () => {
      piezaQueSeMueve.position.y = piezaQueSeMueve.userData.alturaBase

      if (move.captured) {
        const victima = piezasEnTablero.find(p => p.userData.square === move.to && p !== piezaQueSeMueve)
        if (victima) {
          escena.remove(victima)
          piezasEnTablero = piezasEnTablero.filter(p => p !== victima)
        }
      }

      if (move.flags.includes('k') || move.flags.includes('q')) {
         desbloquearLogro('enroque_ok', 'Fortaleza Real (Hacer Enroque)')
         generarTableroVisual()
      }

      // CORONACIÓN SELECCIONABLE Soportada aquí de forma dinámica
      if (move.flags.includes('p')) {
         escena.remove(piezaQueSeMueve)
         piezasEnTablero = piezasEnTablero.filter(p => p !== piezaQueSeMueve)
         // Cargamos el tipo de pieza exacto solicitado en lugar de forzar siempre la reina 'q'
         cargarPieza(piezaCoronadaUCI, move.color, casillaDestino.position, move.to)
      }

      verificarEstadoDePartida()
    }
  })

  tl.to(piezaQueSeMueve.position, {
    x: casillaDestino.position.x,
    z: casillaDestino.position.z,
    duration: 0.45,
    ease: "power2.inOut"
  }, 0)

  tl.to(piezaQueSeMueve.position, {
    y: piezaQueSeMueve.userData.alturaBase + 3.5,
    duration: 0.225,
    ease: "power1.out"
  }, 0)
  .to(piezaQueSeMueve.position, {
    y: piezaQueSeMueve.userData.alturaBase,
    duration: 0.225,
    ease: "power1.in"
  }, 0.225)
}

function verificarEstadoDePartida() {
  turnoActual.value = game.turn()

  if (game.isCheckmate()) {
    estadoJuego.value = 'FIN'
    mensajeAlerta.value = "¡JAQUE MATE!"
    reproducirSonido('gameover')
    if (game.turn() === 'b') {
      perfilUsuario.value.victorias++
      ganarXP(100)
      desbloquearLogro('first_win', 'Conquistador de Tableros')
    } else {
      perfilUsuario.value.derrotas++
      ganarXP(10)
    }
    guardarProgresoLocal()
  } else if (game.inCheck()) {
    mensajeAlerta.value = "¡JAQUE!"
    reproducirSonido('check')
    const reyAtacado = piezasEnTablero.find(p => p.userData.type === 'k' && p.userData.color === game.turn())
    if (reyAtacado) {
      controles.target.copy(reyAtacado.position)
    }
  } else {
    mensajeAlerta.value = ""
  }

  if (game.turn() === 'b' && estadoJuego.value === 'JUGANDO' && modoSeleccionado.value === 'ia') {
    setTimeout(consultarBot, 600)
  }
}

function finalizarPartidaPorTiempo(ganador) {
  estadoJuego.value = 'FIN'
  mensajeAlerta.value = `¡Tiempo agotado! Ganan las ${ganador}`
  reproducirSonido('gameover')
}

function cambiarSkin() {
  escena.background = new THREE.Color(skinTablero.value === 'cyberpunk' ? 0x020617 : 0xf0f4f8)
  generarTableroVisual()
}

function reiniciarPartidaCompleta() {
  if (intervaloReloj) clearInterval(intervaloReloj)
  game.reset()
  turnoActual.value = 'w'
  mensajeAlerta.value = ''
  piezaSeleccionada = null
  movimientoPendienteCoronacion.value = null
  generarTableroVisual()
  estadoJuego.value = 'MENU'
}

const animar = () => {
  animacionId = requestAnimationFrame(animar)
  if (controles) controles.update()
  renderizador.render(escena, camara)
}

function manejarResize() {
  camara.aspect = window.innerWidth / window.innerHeight
  camara.updateProjectionMatrix()
  renderizador.setSize(window.innerWidth, window.innerHeight)
}

onBeforeUnmount(() => {
  cancelAnimationFrame(animacionId)
  if (intervaloReloj) clearInterval(intervaloReloj)
  if (renderizador) renderizador.dispose()
  if (workerBot) workerBot.terminate()
})
</script>

<template>
  <div class="chess-game">
    <div v-if="estadoJuego === 'MENU'" class="overlay">
      <div class="card panel-config">
        <h1 class="titulo">CHESS ENGINE V3</h1>
        
        <div class="perfil-mini">
          <p>Nivel: <strong>{{ perfilUsuario.nivel }}</strong> ({{ perfilUsuario.xp }} XP)</p>
          <p>Logros Desbloqueados: <strong>{{ perfilUsuario.logros.length }}</strong></p>
        </div>

        <hr />

        <div class="config-section">
          <label>Estilo Visual (Skin):</label>
          <select v-model="skinTablero" @change="cambiarSkin">
            <option value="madera">Madera Clásica</option>
            <option value="cristal">Cristal Traslúcido</option>
            <option value="cyberpunk">Neón Cyberpunk</option>
          </select>
        </div>

        <div class="config-section">
          <label>Ritmo de Tiempo (Dificultad):</label>
          <select v-model="ritmoTiempo">
            <option value="1">1 Minuto por jugada (Experto - Reiniciable)</option>
            <option value="5">5 Minutos totales (Experto)</option>
            <option value="10">10 Minutos totales (Estándar)</option>
            <option value="infinito">Sin Tiempo Libre (Amateur)</option>
          </select>
        </div>

        <div class="config-section">
          <label>Dificultad de la IA:</label>
          <select v-model="dificultadIA">
            <option value="principiante">Principiante (Depth 1)</option>
            <option value="intermedio">Intermedio (Depth 10)</option>
            <option value="experto">Experto (Depth 20)</option>
          </select>
        </div>

        <div class="config-section">
          <label>Personalidad del Bot:</label>
          <select v-model="personalidadIA">
            <option value="normal">Estándar Equilibrado</option>
            <option value="agresivo">El Agresivo (Busca Sacrificios)</option>
            <option value="defensivo">El Defensivo (Sólido)</option>
          </select>
        </div>

        <div class="btn-group-modos">
          <button class="btn-play" @click="iniciarJuego('ia')">Jugar vs Bot (IA)</button>
          <button class="btn-play local" @click="iniciarJuego('local')">Multijugador Local</button>
        </div>
      </div>
    </div>

    <div v-if="movimientoPendienteCoronacion" class="overlay modal-coronacion-z">
       <div class="card text-center animate-pop">
          <h2 class="titulo-coronacion">Coronación de Peón</h2>
          <p class="sub-coronacion">Selecciona la pieza en la que deseas transformar tu peón:</p>
          <div class="opciones-coronacion">
             <button class="btn-opcion-pieza" @click="procesarCoronacionHumana('q')">
               <span class="icono-p">♛</span> Reina
             </button>
             <button class="btn-opcion-pieza" @click="procesarCoronacionHumana('r')">
               <span class="icono-p">♜</span> Torre
             </button>
             <button class="btn-opcion-pieza" @click="procesarCoronacionHumana('b')">
               <span class="icono-p">♝</span> Alfil
             </button>
             <button class="btn-opcion-pieza" @click="procesarCoronacionHumana('n')">
               <span class="icono-p">♞</span> Caballo
             </button>
          </div>
       </div>
    </div>

    <div v-if="estadoJuego === 'FIN'" class="overlay">
       <div class="card mat-dialog">
         <h2>PARTIDA TERMINADA</h2>
         <h1>{{ mensajeAlerta }}</h1>
         <button class="btn-restart" @click="reiniciarPartidaCompleta">Regresar al Menú</button>
       </div>
    </div>

    <div v-if="estadoJuego === 'JUGANDO'" class="hud">
      <div class="glass flex-hud">
        <div class="reloj-box">
          <span v-if="ritmoTiempo !== 'infinito'">Blanco: <strong>{{ formatearTiempo(tiempoBlanco) }}</strong></span>
          <span v-else>Blanco: <strong>∞ (Amateur)</strong></span>
        </div>
        <div class="estado-turno">Turno: <span :class="game.turn() === 'w' ? 'text-W' : 'text-B'">{{ game.turn() === 'w' ? 'BLANCAS' : 'NEGRAS' }}</span></div>
        <div class="reloj-box">
          <span v-if="ritmoTiempo !== 'infinito'">Negro: <strong>{{ formatearTiempo(tiempoNegro) }}</strong></span>
          <span v-else>Negro: <strong>∞ (Amateur)</strong></span>
        </div>
      </div>
      <p v-if="mensajeAlerta" class="toast-alerta">{{ mensajeAlerta }}</p>
    </div>

    <div ref="contenedor3D" class="canvas-3d"></div>
  </div>
</template>

<style scoped>
.chess-game { width: 100vw; height: 100vh; position: relative; overflow: hidden; }
.overlay { position: absolute; inset: 0; background: rgba(15, 23, 42, 0.85); z-index: 100; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
.modal-coronacion-z { z-index: 200; } /* Asegura que el selector de coronación se dibuje sobre el HUD */

.card { background: white; padding: 35px; border-radius: 24px; box-shadow: 0 20px 50px rgba(0,0,0,0.3); max-width: 450px; width: 90%; color: #1e293b; font-family: system-ui, sans-serif; }
.text-center { text-align: center; }
.titulo { font-size: 2.2rem; font-weight: 800; color: #1e3a8a; margin-top: 0; text-align: center; }

.perfil-mini { background: #f1f5f9; padding: 10px 20px; border-radius: 12px; margin-bottom: 15px; font-size: 0.95rem; }
.config-section { margin-bottom: 15px; display: flex; flex-direction: column; gap: 5px; }
.config-section select { padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; background: white; font-size: 1rem; color: #334155; }

.btn-group-modos { display: flex; flex-direction: column; gap: 10px; margin-top: 25px; }
.btn-play { padding: 14px; border: none; border-radius: 12px; font-size: 1.1rem; font-weight: bold; color: white; background: #2563eb; cursor: pointer; transition: all 0.2s; }
.btn-play:hover { background: #1d4ed8; transform: translateY(-2px); }
.btn-play.local { background: #475569; }
.btn-play.local:hover { background: #334155; }

/* Estilos específicos añadidos para el Selector de Coronación */
.titulo-coronacion { font-size: 1.6rem; font-weight: 700; color: #0f172a; margin: 0 0 10px 0; }
.sub-coronacion { font-size: 0.95rem; color: #64748b; margin-bottom: 25px; }
.opciones-coronacion { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.btn-opcion-pieza { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 15px; border: 2px solid #e2e8f0; border-radius: 16px; background: #f8fafc; font-size: 1rem; font-weight: 600; color: #334155; cursor: pointer; transition: all 0.15s ease-in-out; }
.btn-opcion-pieza:hover { border-color: #2563eb; background: #eff6ff; color: #2563eb; transform: scale(1.03); }
.icono-p { font-size: 1.8rem; margin-bottom: 4px; }

.hud { position: absolute; top: 20px; left: 50%; transform: translateX(-50%); z-index: 10; pointer-events: none; width: 90%; max-width: 600px; }
.glass { background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(12px); padding: 12px 30px; border-radius: 30px; border: 1px solid rgba(255,255,255,0.5); display: flex; justify-content: space-between; align-items: center; box-shadow: 0 10px 30px rgba(0,0,0,0.08); font-family: system-ui, sans-serif; }

.reloj-box { font-size: 1.1rem; color: #334155; min-width: 120px; text-align: center; }
.estado-turno { font-size: 1.2rem; font-weight: bold; color: #0f172a; }
.text-W { color: #2563eb; }
.text-B { color: #dc2626; }

.toast-alerta { text-align: center; background: #ef4444; color: white; font-weight: bold; padding: 8px 20px; border-radius: 20px; margin: 10px auto 0; width: max-content; box-shadow: 0 5px 15px rgba(239,68,68,0.3); }
.canvas-3d { width: 100%; height: 100%; }
.btn-restart { margin-top: 20px; width: 100%; padding: 12px; border: none; background: #2563eb; color: white; font-weight: bold; border-radius: 8px; cursor: pointer; }

/* Animación sutil de entrada para modales */
.animate-pop { animation: pop 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes pop {
  0% { transform: scale(0.9); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
</style>