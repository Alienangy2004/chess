<!-- app/components/TutorialModal.vue -->
<!-- Tutorial interactivo estilo grimorio de Hogwarts: explicacion detallada paso a paso con opcion de omitir -->
<template>
  <div class="tutorial-backdrop" @click.self="skipTutorial">
    <div
      class="tutorial-grimoire"
      role="dialog"
      aria-modal="true"
      aria-label="Guía rápida de Harry Potter 3D Chess"
    >
      <span class="corner tl" aria-hidden="true"></span>
      <span class="corner tr" aria-hidden="true"></span>
      <span class="corner bl" aria-hidden="true"></span>
      <span class="corner br" aria-hidden="true"></span>

      <!-- Cabecera del tutorial -->
      <header class="tut-header">
        <div class="tut-title-block">
          <span class="tut-eyebrow">✦ PERGAMINO DEL APRENDIZ • PASO {{ currentStep + 1 }} DE {{ steps.length }} ✦</span>
          <h2>{{ activeStep.icon }} {{ activeStep.title }}</h2>
        </div>
        <button class="btn-skip-top" @click="skipTutorial">
          Omitir Tutorial ✕
        </button>
      </header>

      <!-- Indicadores de progreso clicables -->
      <nav class="step-dots" aria-label="Pasos del tutorial">
        <button
          v-for="(s, idx) in steps"
          :key="s.id"
          class="step-pill"
          :class="{ active: idx === currentStep, done: idx < currentStep }"
          :title="s.title"
          @click="goToStep(idx)"
        >
          <span class="pill-num">{{ idx + 1 }}</span>
          <span class="pill-label">{{ s.shortLabel }}</span>
        </button>
      </nav>

      <!-- Contenido animado del paso actual -->
      <Transition name="page-turn" mode="out-in">
        <section :key="activeStep.id" class="tut-body">
          <p class="tut-lead">{{ activeStep.summary }}</p>

          <div class="cards-grid">
            <article v-for="card in activeStep.highlights" :key="card.heading" class="info-card">
              <div class="card-head">
                <span class="card-icon">{{ card.icon }}</span>
                <h3>{{ card.heading }}</h3>
              </div>
              <p>{{ card.text }}</p>
            </article>
          </div>

          <div v-if="activeStep.tip" class="pro-tip">
            <strong>💡 Consejo rápido:</strong> {{ activeStep.tip }}
          </div>
        </section>
      </Transition>

      <!-- Barra inferior de navegación -->
      <footer class="tut-footer">
        <label class="dont-show-check">
          <input v-model="rememberDismiss" type="checkbox" />
          No mostrar automáticamente la próxima vez
        </label>

        <div class="footer-btns">
          <button class="btn-nav ghost" @click="skipTutorial">
            Omitir e ir al Menú
          </button>

          <button
            v-if="currentStep > 0"
            class="btn-nav"
            @click="prevStep"
          >
            ← Anterior
          </button>

          <button
            v-if="currentStep < steps.length - 1"
            class="btn-nav primary"
            @click="nextStep"
          >
            Siguiente →
          </button>

          <button
            v-else
            class="btn-nav finish"
            @click="finishTutorial"
          >
            ⚡ ¡Entendido, al Gran Comedor!
          </button>
        </div>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

interface TutorialHighlight {
  icon: string
  heading: string
  text: string
}

interface TutorialStep {
  id: string
  shortLabel: string
  icon: string
  title: string
  summary: string
  highlights: TutorialHighlight[]
  tip?: string
}

const emit = defineEmits<{
  (e: 'complete', dontShowAgain: boolean): void
  (e: 'skip', dontShowAgain: boolean): void
}>()

const currentStep = ref(0)
const rememberDismiss = ref(true)

const steps: TutorialStep[] = [
  {
    id: 'welcome',
    shortLabel: 'Inicio',
    icon: '⚡',
    title: 'Bienvenido a Harry Potter 3D Chess',
    summary:
      'En menos de un minuto conocerás cómo jugar, mover piezas, usar la IA Stockfish 18, activar gestos con cámara, jugar online y personalizar tu experiencia mágica.',
    highlights: [
      {
        icon: '🦁',
        heading: '4 Modos de Juego Reales',
        text: 'Elige entre Duelo vs Stockfish 18 IA (5 personalidades), Multijugador Online (Socket.io), Entrenador con 16 Puzzles o Duelo Local de 2 jugadores.'
      },
      {
        icon: '🎵',
        heading: 'Música de Intro y Ambiente',
        text: 'El tema musical suena mientras exploras el menú y se detiene suavemente en cuanto empieza tu partida. Puedes activarlo o silenciarlo en cualquier momento.'
      },
      {
        icon: '⚙️',
        heading: 'Siempre Accesible',
        text: 'Si prefieres empezar ya, pulsa "Omitir Tutorial". Podrás reabrir esta guía cuando quieras desde el menú principal.'
      }
    ],
    tip: 'Puedes avanzar o retroceder en esta guía usando las flechas izquierda/derecha del teclado o Escape para omitir.'
  },
  {
    id: 'controls',
    shortLabel: 'Jugar',
    icon: '♟️',
    title: 'Cómo Mover Piezas y Reglas Oficiales',
    summary:
      'Todas las jugadas siguen estrictamente las reglas oficiales FIDE validadas por chess.js. Nunca podrás hacer un movimiento ilegal por error.',
    highlights: [
      {
        icon: '🖱️',
        heading: 'Selección y Movimiento',
        text: 'Haz clic o toca una pieza de tu turno: la casilla brilla en verde, tus destinos legales aparecen en azul y las capturas disponibles muestran un anillo naranja.'
      },
      {
        icon: '👑',
        heading: 'Jugadas Especiales Completas',
        text: 'Soporta Enroque corto/largo (mueve el Rey 2 casillas), Captura al paso y Promoción de peón con selector para elegir Reina, Torre, Alfil o Caballo.'
      },
      {
        icon: '📋',
        heading: 'Planilla Oficial y Acciones',
        text: 'En el panel derecho ves el historial en notación SAN, ventaja de material, copiar FEN/PGN y botones para Deshacer, Tablas, Rendirse o Reiniciar.'
      }
    ],
    tip: 'El tablero diferencia automáticamente un clic para seleccionar pieza de un arrastre para girar la cámara.'
  },
  {
    id: 'cameras',
    shortLabel: 'Cámaras',
    icon: '🎥',
    title: 'Cámaras 3D, Escenarios y Atajos',
    summary:
      'Controla libremente el tablero tridimensional con ratón, pantalla táctil o teclado, y cambia de escenario mágico en vivo.',
    highlights: [
      {
        icon: '🧭',
        heading: '6 Perspectivas de Cámara',
        text: 'Cambia desde la barra superior (o teclas 1 al 6): Clásica, Superior, Cinematográfica, Lateral, Libre y Seguir Pieza.'
      },
      {
        icon: '⌨️',
        heading: 'Atajos de Teclado Útiles',
        text: 'R restaura la cámara, F voltea el tablero, Flechas orbitan, +/- acercan o alejan, Z deshace, H pide pista IA, M silencia y Esc abre el menú.'
      },
      {
        icon: '🏰',
        heading: '5 Escenarios y Clima 3D',
        text: 'Gran Comedor, Bosque Prohibido, Cámara de los Secretos, Sala de Ajedrez Mágico y Entorno Clásico, con nieve, lluvia, brasas o luciérnagas.'
      }
    ],
    tip: 'En móvil o tablet: usa 1 dedo para rotar la cámara y 2 dedos (pellizco) para hacer zoom.'
  },
  {
    id: 'ai_trainer',
    shortLabel: 'IA y Puzzles',
    icon: '🧠',
    title: 'Stockfish 18 IA, Análisis y Entrenador',
    summary:
      'Juega contra 5 perfiles reales de Stockfish 18 ejecutándose localmente en tu navegador y mejora tu nivel revisando tus partidas.',
    highlights: [
      {
        icon: '🤖',
        heading: '5 Personalidades Reales',
        text: 'Principiante (~950), Defensivo (~1450), Agresivo (~1550), Equilibrado (~1850) y Experto (~2500), cada uno con parámetros UCI propios.'
      },
      {
        icon: '📊',
        heading: 'Panel de Análisis y Pistas 3D',
        text: 'Pulsa "🧠 Análisis" para ver la barra de ventaja, mejores variantes, dibujar una flecha morada 3D con la mejor jugada y hacer Revisión Completa post-partida.'
      },
      {
        icon: '🧩',
        heading: '16 Puzzles Verificados',
        text: 'Practica Mate en 1, Mate en 2, Mate en 3, tácticas y finales. Gana puntos, rachas y pide pistas visuales si te atascas.'
      }
    ],
    tip: 'Al terminar cualquier partida, pulsa "Analizar Partida" para ver tu % de precisión y explicaciones de cada error o jugada brillante.'
  },
  {
    id: 'hands_ar',
    shortLabel: 'Gestos y AR',
    icon: '✋',
    title: 'Control por Gestos (MediaPipe) y WebXR AR',
    summary:
      'Si tienes cámara web o móvil Android compatible, puedes mover las piezas en el aire como con magia o proyectar el tablero sobre tu mesa.',
    highlights: [
      {
        icon: '☝️',
        heading: 'Flujo de 4 Gestos (✋ Manos)',
        text: '☝️ Índice: apunta y levita la pieza • ✊ Puño cerrado: agarra y arrastra • 🖐️ Mano abierta: suelta y mueve • ✌️ Gesto V: cancela la selección.'
      },
      {
        icon: '🎚️',
        heading: 'Calibración y Recuperación',
        text: 'Ajusta mano dominante (derecha/izquierda) y sensibilidad desde el HUD de cámara o Ajustes. Si quitas la mano a mitad, la pieza vuelve segura a su casilla.'
      },
      {
        icon: '🥽',
        heading: 'Realidad Aumentada (WebXR)',
        text: 'En Chrome Android con ARCore (HTTPS), pulsa "AR" para detectar una mesa, anclar, escalar y rotar el tablero. En PC/iOS se activa el modo alternativo Sobremesa 3D.'
      }
    ],
    tip: 'El ratón, teclado y pantalla táctil siguen funcionando siempre aunque tengas la cámara o AR apagados.'
  },
  {
    id: 'online_progress',
    shortLabel: 'Online y Perfil',
    icon: '🏆',
    title: 'Multijugador Online, Perfil y Rendimiento',
    summary:
      'Compite contra otros jugadores en tiempo real, sube de nivel desbloqueando logros y optimiza los gráficos según tu computadora.',
    highlights: [
      {
        icon: '🌐',
        heading: 'Salas Online Autoritativas',
        text: 'Crea salas públicas o privadas con código de 6 letras, únete al emparejamiento automático o entra como espectador (requiere ejecutar "npm run server:socket").'
      },
      {
        icon: '🏅',
        heading: 'ELO, Logros y Reto Diario',
        text: 'Registra tu cuenta para guardar partidas en MongoDB (o juega como invitado con estadísticas reales locales), completar el reto diario y desbloquear estilos y escenarios.'
      },
      {
        icon: '🚀',
        heading: 'Modo Rendimiento 3D',
        text: 'Si tu equipo tiene pocos recursos, abre "⚙️ Ajustes" y activa "Modo Rendimiento" o calidad Baja/Media para usar modelos LOD ultraligeros.'
      }
    ],
    tip: '¡Ya estás listo para jugar! Selecciona tu escenario y modo favorito en el Menú Principal.'
  }
]

const activeStep = computed(() => steps[currentStep.value]!)

function goToStep(index: number) {
  if (index >= 0 && index < steps.length) {
    currentStep.value = index
  }
}

function nextStep() {
  if (currentStep.value < steps.length - 1) {
    currentStep.value++
  }
}

function prevStep() {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

function skipTutorial() {
  emit('skip', rememberDismiss.value)
}

function finishTutorial() {
  emit('complete', rememberDismiss.value)
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') nextStep()
  else if (e.key === 'ArrowLeft') prevStep()
  else if (e.key === 'Escape') skipTutorial()
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<style scoped>
.tutorial-backdrop {
  position: fixed;
  inset: 0;
  z-index: 260;
  background: radial-gradient(circle at center, rgba(12, 16, 32, 0.88), rgba(2, 5, 14, 0.96));
  backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  overflow-y: auto;
}

.tutorial-grimoire {
  position: relative;
  width: 100%;
  max-width: 790px;
  max-height: 92vh;
  overflow-y: auto;
  padding: 24px 26px 20px;
  border-radius: 18px;
  background: linear-gradient(170deg, rgba(16, 21, 38, 0.97), rgba(8, 11, 23, 0.99));
  border: 1.5px solid rgba(245, 197, 86, 0.72);
  box-shadow:
    0 0 0 1px rgba(253, 224, 130, 0.16) inset,
    0 0 46px rgba(217, 119, 6, 0.25),
    0 28px 70px rgba(0, 0, 0, 0.9);
  color: #f8f1df;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.corner {
  position: absolute;
  width: 22px;
  height: 22px;
  border-color: #f5c556;
  border-style: solid;
  pointer-events: none;
}
.corner.tl {
  top: 9px;
  left: 9px;
  border-width: 2px 0 0 2px;
  border-top-left-radius: 4px;
}
.corner.tr {
  top: 9px;
  right: 9px;
  border-width: 2px 2px 0 0;
  border-top-right-radius: 4px;
}
.corner.bl {
  bottom: 9px;
  left: 9px;
  border-width: 0 0 2px 2px;
  border-bottom-left-radius: 4px;
}
.corner.br {
  bottom: 9px;
  right: 9px;
  border-width: 0 2px 2px 0;
  border-bottom-right-radius: 4px;
}

.tut-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.tut-eyebrow {
  display: block;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.7rem;
  letter-spacing: 2.2px;
  color: #d6b66f;
  margin-bottom: 4px;
}

.tut-title-block h2 {
  margin: 0;
  font-family: 'Cinzel Decorative', 'Cinzel', Georgia, serif;
  font-size: clamp(1.18rem, 2.8vw, 1.55rem);
  color: #fde68a;
  text-shadow: 0 2px 14px rgba(245, 158, 11, 0.35);
}

.btn-skip-top {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.45);
  background: rgba(15, 23, 42, 0.85);
  color: #cbd5e1;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.74rem;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}

.btn-skip-top:hover {
  border-color: #f5c556;
  color: #fef3c7;
}

.step-dots {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
}

.step-pill {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 7px 6px;
  border-radius: 9px;
  border: 1px solid rgba(148, 163, 184, 0.26);
  background: rgba(15, 23, 42, 0.72);
  color: #94a3b8;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.7rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.step-pill.done {
  border-color: rgba(16, 185, 129, 0.45);
  color: #6ee7b7;
  background: rgba(6, 78, 59, 0.25);
}

.step-pill.active {
  border-color: #f5c556;
  color: #fef3c7;
  background: rgba(180, 83, 9, 0.35);
  box-shadow: 0 0 14px rgba(245, 197, 86, 0.28);
}

.pill-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  font-size: 0.68rem;
}

.tut-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tut-lead {
  margin: 0;
  font-family: 'Crimson Text', Georgia, serif;
  font-size: 1.05rem;
  line-height: 1.48;
  color: #e6dcc7;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(215px, 1fr));
  gap: 10px;
}

.info-card {
  padding: 13px 14px;
  border-radius: 12px;
  background: rgba(24, 32, 54, 0.76);
  border: 1px solid rgba(212, 162, 68, 0.32);
}

.card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.card-icon {
  font-size: 1.35rem;
}

.card-head h3 {
  margin: 0;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.86rem;
  color: #fde68a;
}

.info-card p {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.81rem;
  line-height: 1.48;
  color: #cbd5e1;
}

.pro-tip {
  padding: 10px 13px;
  border-radius: 10px;
  background: rgba(180, 83, 9, 0.18);
  border-left: 3px solid #f5c556;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.81rem;
  color: #fef3c7;
}

.tut-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid rgba(212, 162, 68, 0.25);
}

.dont-show-check {
  display: flex;
  align-items: center;
  gap: 7px;
  font-family: system-ui, sans-serif;
  font-size: 0.78rem;
  color: #cbd5e1;
  cursor: pointer;
}

.footer-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.btn-nav {
  padding: 9px 14px;
  border-radius: 9px;
  border: 1px solid #475569;
  background: #1e293b;
  color: #f8fafc;
  font-family: 'Cinzel', Georgia, serif;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.2s, border-color 0.2s;
}

.btn-nav:hover {
  transform: translateY(-1px);
  border-color: #f5c556;
}

.btn-nav.ghost {
  background: transparent;
  color: #cbd5e1;
}

.btn-nav.primary {
  background: linear-gradient(135deg, #d97706, #92400e);
  border-color: #f5c556;
  color: #fffbeb;
}

.btn-nav.finish {
  background: linear-gradient(135deg, #059669, #065f46);
  border-color: #34d399;
  color: #ecfdf5;
  box-shadow: 0 0 18px rgba(16, 185, 129, 0.35);
}

.page-turn-enter-active,
.page-turn-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease, filter 0.25s ease;
}
.page-turn-enter-from {
  opacity: 0;
  transform: translateX(14px);
  filter: blur(4px);
}
.page-turn-leave-to {
  opacity: 0;
  transform: translateX(-14px);
  filter: blur(4px);
}

@media (max-width: 680px) {
  .step-dots {
    grid-template-columns: repeat(3, 1fr);
  }
  .pill-label {
    display: none;
  }
}
</style>
