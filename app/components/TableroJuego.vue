<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import * as THREE from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js' // REVERTIDO: Cargador nativo para tus modelos .stl
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Chess } from 'chess.js'
import { gsap } from 'gsap'
import { io } from 'socket.io-client'
import AuthModal from './AuthModal.vue'

// --- ESTADOS REACTIVOS (UI & SISTEMA DE LOGROS) ---
const contenedor3D = ref(null)
let escena, camara, renderizador, controles, animacionId, raycaster, raton
let arregloCasillas = [], piezasEnTablero = [], piezaSeleccionada = null
let workerBot = null, socket = null, sistemaParticulasClima = null

const game = new Chess()
const turnoActual = ref('w')
const estadoJuego = ref('MENU') // MENU, JUGANDO, FIN
const mensajeAlerta = ref('')
const movimientoPendienteCoronacion = ref(null)

// Estados reactivos de sesión, autenticación y modos extendidos
const mostrarModalAuth = ref(false)
const usuarioAutenticado = ref(null)
const codigoSalaEspectadorInput = ref('')
const leccionAcademiaActual = ref(0)
const baseLeccionesAcademia = [
  { titulo: "Apertura Italiana (Línea Principal)", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3", instruccion: "Felicidades, has llegado al desarrollo italiano estándar. Estudia la posición.", jugadaEsperada: "e7e5" },
  { titulo: "Defensa Siciliana", fen: "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2", instruccion: "La negra responde con C5, disputando el centro de forma asimétrica.", jugadaEsperada: "c7c5" }
]

// Datos del modo Multijugador / Espectador
const salaIdActual = ref('')
const miColorOnline = ref('w') 

// Ajustes generales de la partida
const modoSeleccionado = ref('ia') 
const dificultadIA = ref('intermedio')
const personalidadIA = ref('normal')
const skinTablero = ref('madera') 

// Ambiente e iluminación mágica
const climaActual = ref('nieve') 
const cicloDiaNoche = ref('noche') 
let luzDireccionalAmbiental;

// Configuración de los Relojes
const ritmoTiempo = ref('10') 
const tiempoBlanco = ref(600) 
const tiempoNegro = ref(600)
let intervaloReloj = null

// Perfil local del Mago
const perfilUsuario = ref({ username: 'Amateur Mágico', nivel: 1, xp: 0, logros: [], victorias: 0 })

// Modelos en formato .stl configurados en la raíz pública de tu proyecto
// CORRECCIÓN: Rutas actualizadas para apuntar a tu carpeta /models/ de public
const modelos = { 
  p: '/models/peon.stl', 
  r: '/models/torre.stl', 
  n: '/models/caballo.stl', 
  b: '/models/alfil.stl', 
  q: '/models/reina.stl', 
  k: '/models/rey.stl' 
}
const escalas = { p: 4.5, r: 7.5, n: 8.0, b: 8.5, q: 10.0, k: 11.0 }

// --- 🎙️ NARRADOR DE VOZ NATIVO (Web Speech API) ---
function narrarMovimiento(texto) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel(); 
    const mensaje = new SpeechSynthesisUtterance(texto);
    mensaje.lang = 'es-MX';
    mensaje.rate = 1.1; 
    window.speechSynthesis.speak(mensaje);
  }
}

function reproducirSonido(tipo) {
  const audio = new Audio(`/sounds/${tipo}.mp3`)
  audio.play().catch(() => {})
}

function obtenerMaterialCasilla(esBlanca) {
  if (skinTablero.value === 'cristal') {
    return new THREE.MeshPhysicalMaterial({ color: esBlanca ? 0xffffff : 0x00aaff, transmission: 0.6, thickness: 1.2, roughness: 0.1 })
  } else if (skinTablero.value === 'cyberpunk') {
    return new THREE.MeshStandardMaterial({ color: esBlanca ? 0x0f172a : 0x020617, emissive: esBlanca ? 0x00ffcc : 0xff0055, emissiveIntensity: 0.2, roughness: 0.2 })
  } else {
    return new THREE.MeshStandardMaterial({ color: esBlanca ? 0xdbeafe : 0x1e3a8a, roughness: 0.5 })
  }
}

onMounted(async () => {
  initThree()
  generarTableroVisual()
  initBotWorker()
  initSocketCliente() 
  animar()
  window.addEventListener('resize', manejarResize)

  // Consultar token guardado localmente al recargar la página
  const token = localStorage.getItem('magical_chess_token')
  if (token) {
    try {
      const respuesta = await $fetch('/api/auth/user', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (respuesta.status === 'success') {
        usuarioAutenticado.value = respuesta.usuario
        perfilUsuario.value.username = respuesta.usuario.username
        perfilUsuario.value.nivel = respuesta.usuario.nivel || 1
        perfilUsuario.value.xp = respuesta.usuario.xp || 0
      }
    } catch (e) {
      localStorage.removeItem('magical_chess_token') 
    }
  }
})

// --- 🌐 MANEJO DE SOCKETS (ONLINE / ESPECTADOR) ---
function initSocketCliente() {
  socket = io('http://localhost:3001');

  socket.on('partida_encontrada', (data) => {
    salaIdActual.value = data.salaId;
    miColorOnline.value = data.tuColor;
    mensajeAlerta.value = `¡Partida Online! Juegas con ${data.tuColor === 'w' ? 'BLANCAS' : 'NEGRAS'}`;
    narrarMovimiento(`Partida encontrada. Te corresponden las piezas ${data.tuColor === 'w' ? 'blancas' : 'negras'}.`);
    
    estadoJuego.value = 'JUGANDO';
    iniciarRelojes();
  });

  socket.on('recibir_movimiento', (data) => {
    const move = game.move({ from: data.from, to: data.to, promotion: data.promotion || 'q' });
    if (move) {
      piezaSeleccionada = piezasEnTablero.find(p => p.userData.square === data.from);
      actualizarVista(move, data.promotion || 'q');
      piezaSeleccionada = null;
    }
  });

  socket.on('esperando_oponente', () => {
    mensajeAlerta.value = "Buscando oponente en el Caldero Chorreante...";
    narrarMovimiento("Buscando oponente en línea.");
  });

  socket.on('espectador_conectado', (data) => {
    mensajeAlerta.value = data.mensaje;
    narrarMovimiento("Conectado como espectador del duelo.");
  });
}

function buscarPartidaOnline() {
  modoSeleccionado.value = 'online';
  socket.emit('buscar_partida', { usuario: perfilUsuario.value, ritmo: ritmoTiempo.value });
}

function unirseComoEspectador() {
  if (!codigoSalaEspectadorInput.value) return
  modoSeleccionado.value = 'espectador'
  estadoJuego.value = 'JUGANDO'
  mensajeAlerta.value = "Modo Espectador: Solo Lectura"
  
  socket.emit('unirse_espectador', { salaId: codigoSalaEspectadorInput.value })
  crearEfectoClima()
  actualizarCicloLuz()
}

// --- ACADEMIA DE MAGIA ---
function cargarLeccionAcademia(indice) {
  modoSeleccionado.value = 'academia'
  leccionAcademiaActual.value = indice
  const leccion = baseLeccionesAcademia[indice]
  
  game.load(leccion.fen)
  estadoJuego.value = 'JUGANDO'
  generarTableroVisual()
  
  mensajeAlerta.value = leccion.titulo
  narrarMovimiento(`Lección de academia: ${leccion.titulo}. ${leccion.instruccion}`);
}

function alAutenticarUsuario(datosUsuario) {
  usuarioAutenticado.value = datosUsuario
  perfilUsuario.value.username = datosUsuario.username
  perfilUsuario.value.nivel = datosUsuario.nivel || 1
  perfilUsuario.value.xp = datosUsuario.xp || 0
  mostrarModalAuth.value = false
  narrarMovimiento(`Bienvenido de vuelta, mago ${datosUsuario.username}`);
}

function cerrarSesion() {
  localStorage.removeItem('magical_chess_token')
  usuarioAutenticado.value = null
  perfilUsuario.value.username = 'Amateur Mágico'
  perfilUsuario.value.nivel = 1
  perfilUsuario.value.xp = 0
}

// --- CLIMA DINÁMICO ---
function crearEfectoClima() {
  if (sistemaParticulasClima) escena.remove(sistemaParticulasClima);
  if (climaActual.value === 'despejado') return;

  const cantidadParticulas = 1200;
  const geometria = new THREE.BufferGeometry();
  const posiciones = new Float32Array(cantidadParticulas * 3);

  for (let i = 0; i < cantidadParticulas * 3; i += 3) {
    posiciones[i] = Math.random() * 100 - 50;  
    posiciones[i + 1] = Math.random() * 60;     
    posiciones[i + 2] = Math.random() * 100 - 50; 
  }

  geometria.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
  
  const material = new THREE.PointsMaterial({ color: 0xffffff, size: 0.6, transparent: true, opacity: 0.8 });
  sistemaParticulasClima = new THREE.Points(geometria, material);
  escena.add(sistemaParticulasClima);
}

function actualizarCicloLuz() {
  if (!luzDireccionalAmbiental) return;
  if (cicloDiaNoche.value === 'noche') {
    luzDireccionalAmbiental.intensity = 0.15;
    luzDireccionalAmbiental.color.setHex(0x1e293b); 
    escena.background.setHex(0x020617);
  } else {
    luzDireccionalAmbiental.intensity = 0.9;
    luzDireccionalAmbiental.color.setHex(0xfffae6); 
    escena.background.setHex(0xf0f4f8);
  }
}

// --- RELOJES ---
function iniciarRelojes() {
  if (intervaloReloj) clearInterval(intervaloReloj)
  if (ritmoTiempo.value === 'infinito' || modoSeleccionado.value === 'analisis' || modoSeleccionado.value === 'editor' || modoSeleccionado.value === 'espectador' || modoSeleccionado.value === 'academia') return 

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
    if (colorQueAcabaDeMover === 'w') tiempoBlanco.value = 60;
    else tiempoNegro.value = 60;
  }
}

function iniciarJuego(modo) {
  modoSeleccionado.value = modo
  estadoJuego.value = 'JUGANDO'
  
  if (ritmoTiempo.value === '1') { tiempoBlanco.value = 60; tiempoNegro.value = 60; }
  else if (ritmoTiempo.value === '5') { tiempoBlanco.value = 300; tiempoNegro.value = 300; }
  else if (ritmoTiempo.value === '10') { tiempoBlanco.value = 600; tiempoNegro.value = 600; }

  crearEfectoClima();
  actualizarCicloLuz();
  iniciarRelojes()
  narrarMovimiento("La partida ha comenzado. Que la magia te acompañe.");
}

async function cargarPuzzleModo() {
  modoSeleccionado.value = 'puzzle';
  const data = await $fetch('/api/puzzles');
  game.load(data.fen);
  estadoJuego.value = 'JUGANDO';
  generarTableroVisual();
  mensajeAlerta.value = data.titulo;
  narrarMovimiento(`Acertijo cargado: ${data.titulo}`);
}

// --- LÓGICA DE THREE.JS (MALLAS CON STLLOADER DE ENTRADA) ---
function initThree() {
  escena = new THREE.Scene()
  escena.background = new THREE.Color(0xf0f4f8)
  
  camara = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000)
  camara.position.set(0, 60, 80)

  renderizador = new THREE.WebGLRenderer({ antialias: true })
  renderizador.setSize(window.innerWidth, window.innerHeight)
  renderizador.shadowMap.enabled = true
  contenedor3D.value.appendChild(renderizador.domElement)

  escena.add(new THREE.AmbientLight(0xffffff, 0.6))
  luzDireccionalAmbiental = new THREE.DirectionalLight(0xffffff, 0.8)
  luzDireccionalAmbiental.position.set(20, 50, 30)
  luzDireccionalAmbiental.castShadow = true
  escena.add(luzDireccionalAmbiental)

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
      if (pieza) cargarPiece(pieza.type, pieza.color, casilla.position, square);
    }
  }
}

function cargarPiece(type, color, pos, square) {
  const cargador = new STLLoader() // Regresado de forma nativa a STLLoader por tus modelos estáticos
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
  if (modoSeleccionado.value === 'espectador') return;
  if (modoSeleccionado.value === 'online' && game.turn() !== miColorOnline.value) return;
  if (modoSeleccionado.value === 'ia' && game.turn() === 'b') return 

  const rect = renderizador.domElement.getBoundingClientRect()
  raton.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  raton.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  
  raycaster.setFromCamera(raton, camara)
  const intersecciones = raycaster.intersectObjects([...piezasEnTablero, ...arregloCasillas])

  if (intersecciones.length > 0) {
    const obj = intersecciones[0].object
    const esPieza = obj.userData.type !== undefined

    if (esPieza && obj.userData.color === game.turn()) {
      if (piezaSeleccionada && piezaSeleccionada !== obj) {
        gsap.to(piezaSeleccionada.position, { y: piezaSeleccionada.userData.alturaBase, duration: 0.2 })
      }
      piezaSeleccionada = obj
      gsap.to(piezaSeleccionada.position, { y: piezaSeleccionada.userData.alturaBase + 1.5, duration: 0.2, ease: "power2.out" })
      return
    }

    if (piezaSeleccionada) {
      const destinoSquare = esPieza ? obj.userData.square : obj.userData.square;
      const origenSquare = piezaSeleccionada.userData.square;

      if (!destinoSquare) return;

      const esPeon = piezaSeleccionada.userData.type === 'p'
      const esFilaCoronacion = destinoSquare.endsWith('8') || destinoSquare.endsWith('1')

      if (esPeon && esFilaCoronacion) {
        const movimientosPosibles = game.moves({ square: origenSquare, verbose: true })
        if (movimientosPosibles.some(m => m.to === destinoSquare)) {
          movimientoPendienteCoronacion.value = { from: origenSquare, to: destinoSquare }
          return
        }
      }

      try {
        const colorHumano = game.turn()
        const move = game.move({ from: origenSquare, to: destinoSquare, promotion: 'q' })
        if (move) {
          reproducirSonido(move.captured ? 'capture' : 'move')
          
          if (modoSeleccionado.value === 'online') {
            socket.emit('enviar_movimiento', { salaId: salaIdActual.value, from: origenSquare, to: destinoSquare, promotion: 'q' });
          }

          procesarReinicioRelojTurnoActual(colorHumano)
          actualizarVista(move)
          piezaSeleccionada = null 
        }
      } catch (e) {
        gsap.to(piezaSeleccionada.position, { y: piezaSeleccionada.userData.alturaBase, duration: 0.2 })
        piezaSeleccionada = null
      }
    }
  }
}

function procesarCoronacionHumana(piezaElegida) {
  const { from, to } = movimientoPendienteCoronacion.value
  const colorHumano = game.turn()

  try {
    const move = game.move({ from, to, promotion: piezaElegida })
    if (move) {
      reproducirSonido(move.captured ? 'capture' : 'move')
      if (modoSeleccionado.value === 'online') {
        socket.emit('enviar_movimiento', { salaId: salaIdActual.value, from, to, promotion: piezaElegida });
      }
      procesarReinicioRelojTurnoActual(colorHumano)
      actualizarVista(move, piezaElegida)
    }
  } catch (e) {}
  movimientoPendienteCoronacion.value = null
  piezaSeleccionada = null
}

function actualizarVista(move, piezaCoronadaUCI = 'q') {
  const casillaDestino = arregloCasillas.find(c => c.userData.square === move.to)
  const piezaQueSeMueve = piezaSeleccionada; 

  piezaQueSeMueve.userData.square = move.to
  gsap.killTweensOf(piezaQueSeMueve.position)

  let textoNarracion = `${move.color === 'w' ? 'Blancas' : 'Negras'} mueven a ${move.to}.`;
  if (move.captured) textoNarracion += ` Captura realizada.`;
  narrarMovimiento(textoNarracion);

  const tl = gsap.timeline({
    onComplete: () => {
      piezaQueSeMueve.position.y = piezaQueSeMueve.userData.alturaBase

      if (move.captured) {
        const victima = piezasEnTablero.find(p => p.userData.square === move.to && p !== piezaQueSeMueve)
        if (victima) { escena.remove(victima); piezasEnTablero = piezasEnTablero.filter(p => p !== victima); }
      }

      if (move.flags.includes('k') || move.flags.includes('q')) generarTableroVisual();

      if (move.flags.includes('p')) {
         escena.remove(piezaQueSeMueve)
         piezasEnTablero = piezasEnTablero.filter(p => p !== piezaQueSeMueve)
         cargarPiece(piezaCoronadaUCI, move.color, casillaDestino.position, move.to)
      }

      verificarEstadoDePartida()
    }
  })

  tl.to(piezaQueSeMueve.position, { x: casillaDestino.position.x, z: casillaDestino.position.z, duration: 0.45, ease: "power2.inOut" }, 0)
  tl.to(piezaQueSeMueve.position, { y: piezaQueSeMueve.userData.alturaBase + 3.5, duration: 0.225, ease: "power1.out" }, 0)
  .to(piezaQueSeMueve.position, { y: piezaQueSeMueve.userData.alturaBase, duration: 0.225, ease: "power1.in" }, 0.225)
}

function verificarEstadoDePartida() {
  turnoActual.value = game.turn()

  if (game.isCheckmate()) {
    estadoJuego.value = 'FIN'
    mensajeAlerta.value = "¡JAQUE MATE!"
    narrarMovimiento("Jaque mate. Fin de la partida.");
    reproducirSonido('gameover')
    
    if (modoSeleccionado.value === 'online') {
      socket.emit('registrar_fin_partida', {
        blancas: { nombre: 'Jugador 1' }, negras: { nombre: 'Jugador 2' },
        resultado: game.turn() === 'b' ? 'w' : 'b', ritmo: ritmoTiempo.value,
        historialMovimientos: game.history()
      });
    }
  } else if (game.inCheck()) {
    mensajeAlerta.value = "¡JAQUE!"
    narrarMovimiento("¡Jaque al Rey!");
    reproducirSonido('check')
  }

  if (game.turn() === 'b' && estadoJuego.value === 'JUGANDO' && modoSeleccionado.value === 'ia') {
    setTimeout(consultarBot, 600)
  }
}

function finalizarPartidaPorTiempo(ganador) {
  estadoJuego.value = 'FIN'
  mensajeAlerta.value = `¡Tiempo agotado! Ganan las ${ganador}`
}

function reiniciarPartidaCompleta() {
  if (intervaloReloj) clearInterval(intervaloReloj)
  game.reset()
  generarTableroVisual()
  estadoJuego.value = 'MENU'
}

const animar = () => {
  animacionId = requestAnimationFrame(animar)
  if (controles) controles.update()

  if (sistemaParticulasClima) {
    const posiciones = sistemaParticulasClima.geometry.attributes.position.array;
    for (let i = 1; i < posiciones.length; i += 3) {
      posiciones[i] -= 0.18; 
      if (posiciones[i] < 0) posiciones[i] = 50; 
    }
    sistemaParticulasClima.geometry.attributes.position.needsUpdate = true;
  }

  renderizador.render(escena, camara)
}

function manejarResize() {
  camara.aspect = window.innerWidth / window.innerHeight
  camara.updateProjectionMatrix()
  renderizador.setSize(window.innerWidth, window.innerHeight)
}

function initBotWorker() {
  workerBot = new Worker('/ia-worker.js')
  workerBot.onmessage = (event) => {
    const msg = event.data
    if (msg.includes('bestmove')) {
      const moveStr = msg.split(' ')[1]
      const from = moveStr.substring(0, 2)
      const to = moveStr.substring(2, 4)
      const promo = moveStr.length === 5 ? moveStr.substring(4, 5) : 'q'
      const move = game.move({ from, to, promotion: promo })
      if (move) {
        piezaSeleccionada = piezasEnTablero.find(p => p.userData.square === from)
        actualizarVista(move, promo)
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
</script>

<template>
  <div class="chess-game">
    <div v-if="estadoJuego === 'MENU'" class="overlay">
      <div class="card panel-config deep-hogwarts">
        <h1 class="titulo-magico">⚡ AJEDREZ MÁGICO ⚡</h1>
        
        <div class="perfil-mini deep-hogwarts">
          <div v-if="usuarioAutenticado">
            <p>🧙‍♂️ Mago: <strong>{{ usuarioAutenticado.username }}</strong></p>
            <p>Nivel de Hechicería: <strong>{{ perfilUsuario.nivel }}</strong> ({{ perfilUsuario.xp }} XP)</p>
            <button class="btn-logout" @click="cerrarSesion">Cerrar Sesión</button>
          </div>
          <div v-else class="text-center">
            <p>Estás jugando como Invitado Anónimo.</p>
            <button class="btn-login-trigger" @click="mostrarModalAuth = true">Iniciar Sesión / Registrarse</button>
          </div>
        </div>

        <hr />
        
        <div class="config-section">
          <label>Modalidad de Juego:</label>
          <select v-model="ritmoTiempo">
            <option value="1">1 Minuto por jugada (Relámpago)</option>
            <option value="5">5 Minutos Totales (Blitz)</option>
            <option value="10">10 Minutos Totales (Estándar)</option>
            <option value="infinito">Sin Tiempo (Modo Amateur)</option>
          </select>
        </div>

        <div class="config-section">
          <label>Clima Exterior (Castillo):</label>
          <select v-model="climaActual">
            <option value="nieve">Tormenta de Nieve (Hogwarts)</option>
            <option value="despejado">Cielo Despejado</option>
          </select>
        </div>

        <div class="config-section">
          <label>Ciclo Horario:</label>
          <select v-model="cicloDiaNoche" @change="actualizarCicloLuz">
            <option value="noche">Medianoche Lúgubre</option>
            <option value="dia">Gran Comedor de Día</option>
          </select>
        </div>

        <div class="btn-group-modos">
          <button class="btn-play gold" @click="iniciarJuego('ia')">Jugar vs Bot IA (Stockfish)</button>
          <button class="btn-play online-btn" @click="buscarPartidaOnline">Buscar Partida Online (Socket.io)</button>
          <button class="btn-play puzzle-btn" @click="cargarPuzzleModo">Resolver Puzzles Históricos</button>
          <button class="btn-play local" @click="iniciarJuego('local')">Duelo Local (2 Jugadores)</button>
          
          <div class="espectador-box-ui">
            <input v-model="codigoSalaEspectadorInput" type="text" placeholder="Código de sala online..." />
            <button class="btn-play spectate-btn" @click="unirseComoEspectador">Observar Partida</button>
          </div>
          
          <button class="btn-play academia-btn" @click="cargarLeccionAcademia(0)">Entrar a la Academia de Magia</button>
        </div>
      </div>
    </div>

    <div v-if="movimientoPendienteCoronacion" class="overlay modal-coronacion-z">
       <div class="card text-center animate-pop gold-border">
          <h2 class="titulo-coronacion">Coronación del Peón</h2>
          <div class="opciones-coronacion">
             <button class="btn-opcion-pieza" @click="procesarCoronacionHumana('q')">♛ Reina</button>
             <button class="btn-opcion-pieza" @click="procesarCoronacionHumana('r')">♜ Torre</button>
             <button class="btn-opcion-pieza" @click="procesarCoronacionHumana('b')">♝ Alfil</button>
             <button class="btn-opcion-pieza" @click="procesarCoronacionHumana('n')">♞ Caballo</button>
          </div>
       </div>
    </div>

    <div v-if="estadoJuego === 'FIN'" class="overlay">
       <div class="card mat-dialog">
         <h2>DUELO CONCLUIDO</h2>
         <h1>{{ mensajeAlerta }}</h1>
         <button class="btn-restart" @click="reiniciarPartidaCompleta">Volver al Menú</button>
       </div>
    </div>

    <div v-if="estadoJuego === 'JUGANDO'" class="hud">
      <div class="glass flex-hud">
        <div class="reloj-box">Blanco: <strong>{{ ritmoTiempo !== 'infinito' ? tiempoBlanco + 's' : '∞' }}</strong></div>
        <div class="estado-turno">Turno: {{ game.turn() === 'w' ? 'BLANCAS' : 'NEGRAS' }}</div>
        <div class="reloj-box">Negro: <strong>{{ ritmoTiempo !== 'infinito' ? tiempoNegro + 's' : '∞' }}</strong></div>
      </div>
      <p v-if="mensajeAlerta" class="toast-alerta">{{ mensajeAlerta }}</p>
    </div>

    <div ref="contenedor3D" class="canvas-3d"></div>

    <AuthModal v-if="mostrarModalAuth" @auth-success="alAutenticarUsuario" @close="mostrarModalAuth = false" />
  </div>
</template>

<style scoped>
.chess-game { width: 100vw; height: 100vh; position: relative; overflow: hidden; }
.overlay { position: absolute; inset: 0; background: rgba(11, 16, 27, 0.9); z-index: 100; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(6px); }
.deep-hogwarts { background: #0f172a !important; color: #f8fafc !important; border: 2px solid #d97706; }
.titulo-magico { font-family: 'Cinzel', serif, system-ui; text-align: center; color: #fbbf24; font-size: 1.8rem; letter-spacing: 2px; text-shadow: 0 0 10px rgba(251,191,36,0.4); margin-top: 0; }

.card { background: white; padding: 35px; border-radius: 24px; box-shadow: 0 25px 60px rgba(0,0,0,0.5); max-width: 450px; width: 90%; }
.config-section { margin-bottom: 15px; display: flex; flex-direction: column; gap: 5px; text-align: left; }
.config-section label { font-size: 0.9rem; color: #94a3b8; }
.config-section select { padding: 11px; border-radius: 8px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; font-size: 1rem; width: 100%; }

.btn-group-modos { display: flex; flex-direction: column; gap: 11px; margin-top: 20px; }
.btn-play { padding: 13px; border: none; border-radius: 12px; font-size: 1rem; font-weight: bold; color: white; cursor: pointer; transition: all 0.2s ease-in-out; text-align: center; width: 100%; box-sizing: border-box; }
.btn-play.gold { background: #d97706; }
.btn-play.gold:hover { background: #b45309; transform: translateY(-1px); }
.btn-play.online-btn { background: #2563eb; }
.btn-play.online-btn:hover { background: #1d4ed8; }
.btn-play.puzzle-btn { background: #059669; }
.btn-play.puzzle-btn:hover { background: #047857; }
.btn-play.local { background: #475569; }
.btn-play.local:hover { background: #334155; }

/* Modal Coronación */
.modal-coronacion-z { z-index: 300; }
.opciones-coronacion { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 15px; }
.btn-opcion-pieza { padding: 15px; font-size: 1.1rem; font-weight: bold; border-radius: 12px; border: 1px solid #d97706; background: #1e293b; color: #fbbf24; cursor: pointer; }
.btn-opcion-pieza:hover { background: #d97706; color: white; }

.hud { position: absolute; top: 20px; left: 50%; transform: translateX(-50%); z-index: 10; pointer-events: none; width: 90%; max-width: 600px; }
.glass { background: rgba(15, 23, 42, 0.85); backdrop-filter: blur(12px); padding: 12px 30px; border-radius: 30px; border: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center; color: white; }
.canvas-3d { width: 100%; height: 100%; }
.btn-restart { margin-top: 20px; width: 100%; padding: 12px; background: #2563eb; color: white; border: none; border-radius: 8px; font-weight: bold; cursor: pointer; }

/* Botones adicionales e interactivos del HUD */
.btn-login-trigger { background: #d97706; border: none; color: white; padding: 10px 15px; border-radius: 8px; font-weight: bold; cursor: pointer; margin-top: 8px; width: 100%; transition: background 0.2s; }
.btn-login-trigger:hover { background: #b45309; }
.btn-logout { background: #ef4444; border: none; color: white; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 0.85rem; margin-top: 8px; transition: background 0.2s; }
.btn-logout:hover { background: #dc2626; }
.espectador-box-ui { display: flex; gap: 8px; margin-top: 5px; width: 100%; box-sizing: border-box; }
.espectador-box-ui input { padding: 12px; border-radius: 12px; border: 1px solid #475569; background: #1e293b; color: white; flex: 1; min-width: 0; font-size: 1rem; }
.spectate-btn { background: #6b21a8 !important; width: auto !important; white-space: nowrap; }
.spectate-btn:hover { background: #581c87 !important; }
.academia-btn { background: #0369a1 !important; margin-top: 5px; }
.academia-btn:hover { background: #0284c7 !important; }
.perfil-mini { background: #1e293b; padding: 15px; border-radius: 16px; margin-bottom: 20px; font-size: 0.95rem; border: 1px solid #334155 !important; }
.perfil-mini p { margin: 4px 0; }
.text-center { text-align: center; }
.toast-alerta { text-align: center; background: #ef4444; color: white; font-weight: bold; padding: 8px 20px; border-radius: 20px; margin: 10px auto 0; width: max-content; box-shadow: 0 5px 15px rgba(239,68,68,0.3); }

.animate-pop { animation: pop 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes pop {
  0% { transform: scale(0.9); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
</style>