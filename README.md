# ⚡ Harry Potter 3D Chess — Ajedrez Mágico 3D Interactivo

Videojuego web de **Ajedrez en 3D** inspirado en las películas de *Harry Potter* (Hogwarts), construido con **Nuxt 4, Vue 3, TypeScript, Three.js, GSAP, Stockfish 18 (WASM local), MediaPipe Hand Landmarker, WebXR AR, Socket.io y MongoDB**.

> **Destacado de la versión actual:**
> - Menú cinematográfico estilo películas de *Harry Potter* con partículas doradas, estela de varita, portales de las 4 Casas, transiciones mágicas (*Lumos*) y tema musical de intro (`menu-intro.mp3`) que se apaga suavemente al comenzar la partida.
> - **Tutorial interactivo paso a paso** antes de entrar al menú (con opción de completarlo u omitirlo en cualquier momento y reabrirlo cuando se necesite).
> - **Arquitectura modular de 15 managers** + **13 componentes Vue** + capa compartida `shared/chess/`.
> - Modelos 3D optimizados de **83.21 MB (STL)** a **0.78 MB (High GLB) / 0.27 MB (LOD GLB)** — reducción del **99%**.
> - **Stockfish 18 local**, **16 puzzles verificados**, **multijugador autoritativo Socket.io** con validación `chess.js` en servidor y **25 pruebas automatizadas**.

---

## Tabla de Contenidos

1. [Guía Rápida para Jugadores](#1-guía-rápida-para-jugadores)
2. [Experiencia Cinematográfica, Tutorial y Audio](#2-experiencia-cinematográfica-tutorial-y-audio)
3. [Arquitectura Modular](#3-arquitectura-modular)
4. [Stack Tecnológico](#4-stack-tecnológico)
5. [Instalación y Requisitos](#5-instalación-y-requisitos)
6. [Variables de Entorno](#6-variables-de-entorno)
7. [Configuración de MongoDB](#7-configuración-de-mongodb)
8. [Ejecución del Frontend y Servidor Socket.io](#8-ejecución-del-frontend-y-servidor-socketio)
9. [Motor Stockfish 18 Local y Entrenador](#9-motor-stockfish-18-local-y-entrenador)
10. [Control por Gestos con MediaPipe](#10-control-por-gestos-con-mediapipe)
11. [Compatibilidad de Realidad Aumentada (WebXR)](#11-compatibilidad-de-realidad-aumentada-webxr)
12. [Optimización 3D (STL → GLB + LOD)](#12-optimización-3d-stl--glb--lod)
13. [Seguridad Implementada](#13-seguridad-implementada)
14. [Referencia de API REST y Socket.io](#14-referencia-de-api-rest-y-socketio)
15. [Scripts y Pruebas Automatizadas](#15-scripts-y-pruebas-automatizadas)
16. [Despliegue en Producción](#16-despliegue-en-producción)

---

## 1. Guía Rápida para Jugadores

### Al entrar por primera vez
1. Se abre el **Tutorial Interactivo del Aprendiz** (6 pasos ilustrados con todo el funcionamiento del juego).
   - Puedes recorrerlo con **Anterior / Siguiente** (o flechas del teclado `←` / `→`).
   - Puedes saltarlo de inmediato con **Omitir Tutorial** (o tecla `Esc`).
   - Siempre podrás reabrirlo desde el botón **`📖 Ver Tutorial`** del Menú Principal.
2. En el **Menú Principal de Hogwarts** elige tu control de tiempo, escenario mágico, clima y modo de juego:
   - **🦁 Duelo vs Stockfish 18 IA:** elige entre 5 personalidades reales (`Principiante`, `Defensivo`, `Agresivo`, `Equilibrado`, `Experto`) y tu color (`Blancas` o `Negras`).
   - **🦅 Multijugador Online:** crea una sala pública o privada con código de 6 caracteres, únete por código, usa el emparejamiento automático o entra como espectador.
   - **🐍 Entrenador y Puzzles:** resuelve 16 problemas tácticos verificados (Mate en 1, Mate en 2, Mate en 3, Tácticas y Finales) con pistas 3D y puntuación.
   - **🦡 Duelo Local (2 Magos):** partida presencial en el mismo tablero 3D.

### Controles de Ratón, Táctil y Teclado

| Control | Acción |
| :--- | :--- |
| **Clic / Toque en pieza** | Selecciona pieza (resaltado verde), destinos legales (azul) y capturas (anillo naranja) |
| **Arrastrar con ratón / 1 dedo** | Orbita libremente la cámara 3D sin seleccionar piezas por accidente |
| **Rueda del ratón / 2 dedos** | Acerca o aleja el zoom |
| **Teclas `1` – `6`** | Cambia entre las 6 cámaras (`Clásica`, `Superior`, `Cinematográfica`, `Lateral`, `Libre`, `Seguir Pieza`) |
| **`R` / `F`** | Restaurar cámara / Voltear perspectiva del tablero |
| **`Flechas` / `+` `-`** | Orbitar cámara / Zoom |
| **`Z` / `H`** | Deshacer jugada / Pedir pista visual 3D a Stockfish 18 |
| **`M` / `Esc`** | Silenciar o activar audio / Limpiar selección o abrir Menú |

---

## 2. Experiencia Cinematográfica, Tutorial y Audio

- **Menú estilo películas de Harry Potter ([MainMenuModal.vue](app/components/MainMenuModal.vue)):**
  - Tipografía clásica de fantasía (`Cinzel Decorative`, `Cinzel`, `Crimson Text`), escudo dorado, filigranas en las 4 esquinas, fondo con zoom lento *Ken Burns* y lienzo `<canvas>` de partículas mágicas flotantes + estela dorada de varita al mover el puntero.
  - **Transiciones mágicas ([TableroJuego.vue](app/components/TableroJuego.vue)):** transición `<Transition name="hogwarts-portal">` para el menú, `<Transition name="spell-modal">` para los modales y velo dorado *Lumos* con arpegio de celesta al iniciar cada duelo.
- **Tutorial Interactivo ([TutorialModal.vue](app/components/TutorialModal.vue)):**
  - Se muestra automáticamente la primera vez (guarda preferencia en `localStorage` bajo `hp_chess_tutorial_seen_v1`) y puede omitirse o reabrirse en cualquier momento.
- **Sistema de Audio ([AudioManager.ts](app/core/AudioManager.ts)):**
  - **Tema de intro del menú (`public/sounds/menu-intro.mp3`):** suena en bucle con *fade-in* mientras navegas por el tutorial y el menú principal. Al iniciar cualquier partida (o volver al tablero), ejecuta un *fade-out* suave, se detiene y se reinicia a `0` automáticamente.
  - **Durante la partida:** reproduce efectos `.mp3` reales (`move.mp3`, `capture.mp3`, `check.mp3`, `gameover.mp3`), síntesis mágica Web Audio API (selección, enroque, promoción, logro, transición *Lumos*), música ambiental adaptable a cada uno de los 5 escenarios y narrador por voz (`es-MX`), todos con volumen independiente y silenciado total.

---

## 3. Arquitectura Modular

El sistema separa limpiamente entrada, lógica reglamentaria, escena 3D, IA, red y persistencia sin dependencias circulares:

```mermaid
flowchart TD
    subgraph UI["Capa de Interfaz Modular (13 Componentes Vue)"]
        Menu["MainMenuModal + TutorialModal\nTema MP3 Intro + Transiciones Lumos"]
        HUD["GameHudTopBar + ScoresheetPanel\nAnalysisPanel + HandTrackingHud"]
        Modals["AuthModal + MultiplayerModal + TrainerModal\nProfileStatsModal + SettingsModal + PromotionModal"]
    end

    subgraph Core["Capa de Coordinación y Reglas"]
        GM["GameManager"]
        Engine["ChessEngine (shared/chess/)\nFuente única de verdad chess.js"]
        AI["AIManager\nStockfish 18 WASM Worker"]
        Audio["AudioManager\nIntro MP3 + SFX + Ambiente + Voz"]
        Settings["SettingsManager + ErrorManager"]
    end

    subgraph Scene3D["Capa 3D, Visión y AR"]
        Scene["ThreeSceneManager\n5 Escenarios + Clima + Calidad"]
        Board["ChessBoardManager + ChessPieceManager\nGLB/LOD + Materiales Compartidos"]
        Anim["AnimationManager + CameraController"]
        XR["HandTrackingManager (MediaPipe)\nARManager (WebXR)"]
    end

    subgraph Backend["Backend Seguro y Tiempo Real"]
        Nitro["Nuxt Nitro API (/api/*)\nbcrypt + JWT HttpOnly + Rate Limit"]
        Socket["server.js (Express + Socket.io)\nValidación ChessEngine + Relojes"]
        Mongo[("MongoDB / Mongoose\nusuarios, partidas, puzzle_attempts")]
    end

    UI --> GM
    GM <--> Engine
    GM <--> AI
    GM --> Audio
    GM --> Scene3D
    GM <--> Nitro
    GM <--> Socket
    Nitro --> Mongo
    Socket --> Mongo
    Socket <--> Engine
```

### Estructura de Directorios

```text
ajedrez/
├── shared/chess/
│   ├── types.ts                     # Tipos compartidos frontend/backend
│   ├── ChessEngine.ts               # Motor lógico oficial (chess.js)
│   ├── elo.ts                       # Cálculo ELO, niveles XP, logros y reto diario
│   └── puzzles.ts                   # 16 puzzles tácticos y de mate verificados
├── app/
│   ├── app.vue                      # Raíz con fuentes cinematográficas y <ClientOnly>
│   ├── core/                        # 15 managers independientes:
│   │   ├── GameManager.ts           # Coordinación general, turnos, relojes
│   │   ├── ThreeSceneManager.ts     # Escena 3D, luces, 5 escenarios, clima, calidad
│   │   ├── ChessBoardManager.ts     # Tablero sin Z-fighting, coordenadas, raycasting
│   │   ├── ChessPieceManager.ts     # Carga progresiva GLB/LOD/STL, sync incremental
│   │   ├── CameraController.ts      # 6 cámaras, OrbitControls táctiles y GSAP
│   │   ├── AnimationManager.ts      # Animaciones de movimiento/captura/enroque/mate
│   │   ├── AIManager.ts             # Stockfish 18 local, 5 perfiles y análisis
│   │   ├── HandTrackingManager.ts   # MediaPipe 21 puntos, filtro adaptativo y recuperación
│   │   ├── ARManager.ts             # WebXR immersive-ar, hit-test y fallback 3D
│   │   ├── MultiplayerManager.ts    # Cliente Socket.io con salas, matchmaking y reconexión
│   │   ├── AuthenticationManager.ts # Sesiones reales (/api/auth/*)
│   │   ├── StatisticsManager.ts     # Estadísticas reales, historial, logros y desbloqueos
│   │   ├── AudioManager.ts          # Intro MP3 del menú, SFX, música ambiental y voz
│   │   ├── SettingsManager.ts       # Preferencias, calidad gráfica y modo rendimiento
│   │   └── ErrorManager.ts          # Notificaciones y errores centralizados
│   ├── composables/
│   │   ├── useHandTracking.ts       # Envoltorio reactivo de HandTrackingManager
│   │   ├── useWebXR.ts              # Envoltorio reactivo de ARManager
│   │   ├── useHologramShader.ts     # Shader GLSL Fresnel + scanlines
│   │   └── useChessTrainer.ts       # Entrenador inteligente y progreso de puzzles
│   └── components/                  # 13 componentes SFC modulares:
│       ├── TableroJuego.vue         # Orquestador principal + transiciones Lumos
│       ├── TutorialModal.vue        # Guía interactiva inicial (completable u omitible)
│       ├── MainMenuModal.vue        # Menú cinematográfico Harry Potter
│       ├── GameHudTopBar.vue        # HUD superior en partida
│       ├── ScoresheetPanel.vue      # Planilla oficial, material, FEN/PGN y acciones
│       ├── AnalysisPanel.vue        # Evaluación Stockfish 18, PV y revisión post-partida
│       ├── TrainerModal.vue         # Catálogo y filtros de puzzles
│       ├── MultiplayerModal.vue     # Lobby online real
│       ├── ProfileStatsModal.vue    # Perfil, ELO, gráfica, logros, recompensas e historial
│       ├── SettingsModal.vue        # Gráficos, escenarios, audio, gestos y atajos
│       ├── HandTrackingHud.vue      # Cámara 21 puntos + controles AR
│       ├── PromotionModal.vue       # Selector de coronación (Reina/Torre/Alfil/Caballo)
│       └── AuthModal.vue            # Inicio de sesión, registro y recuperación
├── public/
│   ├── models/                      # Modelos STL originales (fallback)
│   ├── models/optimized/            # Modelos GLB High + LOD (-99% peso)
│   ├── sounds/                      # menu-intro.mp3, move.mp3, capture.mp3, check.mp3, gameover.mp3
│   ├── stockfish/                   # Stockfish 18 local (generado por npm run sync:assets)
│   └── ia-worker.js                 # Worker compatible con Stockfish 18 local
├── server/
│   ├── utils/                       # db.ts, models.ts, auth.ts, session.ts, rateLimit.ts
│   └── api/                         # Endpoints Nitro REST (auth, games, stats, puzzles, historial)
├── server.js                        # Servidor autoritativo Express + Socket.io
├── scripts/                         # sync-assets.mjs, optimize-models.mjs, lint.mjs
└── tests/                           # 6 suites automatizadas (25 pruebas con node --test)
```

---

## 4. Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Framework Web** | Nuxt 4 (`^4.4.4`), Vue 3 (`^3.5.33`), TypeScript |
| **Gráficos 3D y Animación** | Three.js (`^0.184.0`), GSAP (`^3.15.0`), shaders GLSL |
| **Reglas e IA** | `chess.js` (`^1.4.0`), `stockfish` (`^18.0.8` Lite Single WASM local) |
| **Visión Artificial y AR** | `@mediapipe/tasks-vision` (`^0.10.18`), WebXR Device API (`immersive-ar`) |
| **Multijugador Tiempo Real** | Express 5, Socket.io (`^4.8.3`), `socket.io-client` |
| **Backend y Base de Datos** | Nuxt Nitro, MongoDB + Mongoose (`^9.7.0`), `bcryptjs`, `jsonwebtoken` |

---

## 5. Instalación y Requisitos

### Requisitos previos
- **Node.js `v20+`** (probado en `v24.13.1`, incluye `node --test` nativo).
- **npm `v10+`**.
- **MongoDB** local o **MongoDB Atlas** (requerido para cuentas, historial en nube y estadísticas persistentes en servidor; el modo invitado/local/IA/puzzles funciona también sin base de datos).
- **Cámara web** (opcional, únicamente para el control por gestos con MediaPipe).

### Instalación rápida

```bash
git clone https://github.com/Alienangy2004/chess.git
cd chess
npm install
npm run sync:assets
```

> `npm run sync:assets` (ejecutado automáticamente en `postinstall`, `dev` y `build`) copia `stockfish-18-lite-single.js` y `stockfish-18-lite-single.wasm` desde `node_modules/stockfish/bin/` hacia `public/stockfish/`.

---

## 6. Variables de Entorno

Copia `.env.example` como `.env` en la raíz del proyecto y completa tus credenciales reales:

```env
# Base de datos MongoDB
MONGODB_URI=mongodb://127.0.0.1:27017/ajedrez_magico

# Secreto criptográfico JWT (mínimo 32 caracteres en producción)
JWT_SECRET=reemplaza_esto_por_un_secreto_criptografico_de_32_o_mas_caracteres

# Servidor Multijugador Socket.io
PORT_SOCKET=3001
CORS_ORIGIN=http://localhost:3000

# URLs públicas del frontend
NUXT_PUBLIC_SOCKET_URL=http://localhost:3001
NUXT_PUBLIC_APP_URL=http://localhost:3000

# Opcional: servicio SMTP para envío real de recuperación de contraseña
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=no-reply@ajedrez-magico.local
```

> Los secretos de servidor nunca se exponen al cliente; `nuxt.config.ts` separa estrictamente `runtimeConfig` privado de `runtimeConfig.public`.

---

## 7. Configuración de MongoDB

- **Local:** inicia `mongod` en el puerto `27017` y apunta `MONGODB_URI=mongodb://127.0.0.1:27017/ajedrez_magico`.
- **Atlas:** crea un clúster, autoriza tu IP y configura tu cadena `mongodb+srv://...` en `MONGODB_URI`.

Las colecciones (`usuarios`, `partidas`, `puzzle_attempts`) e índices se crean automáticamente mediante los esquemas estrictos de `server/utils/models.ts`.

---

## 8. Ejecución del Frontend y Servidor Socket.io

### Terminal 1 — Aplicación Nuxt 4 + Nitro API (`http://localhost:3000`)

```bash
npm run dev
```

### Terminal 2 — Servidor Autoritativo Socket.io (`http://localhost:3001`)

```bash
npm run server:socket
```

Estado de salud del servidor multijugador: `GET http://localhost:3001/health`.

---

## 9. Motor Stockfish 18 Local y Entrenador

- **Motor local WASM:** ejecuta `stockfish-18-lite-single.js` + `.wasm` en un Web Worker dedicado sin requerir encabezados COOP/COEP ni CDNs externos obsoletos.
- **5 Perfiles reales con UCI diferenciado:**
  - `Principiante` (~950 ELO, `Skill Level 0`, `MultiPV 4`, profundidad 5).
  - `Defensivo` (~1450 ELO, prioriza enroque y estructura sólida sobre líneas cercanas).
  - `Agresivo` (~1550 ELO, favorece jaques, capturas e iniciativa sobre líneas cercanas).
  - `Equilibrado` (~1850 ELO, `Skill Level 15`, profundidad 13).
  - `Experto` (~2500 ELO, fuerza máxima de Stockfish 18 sin limitación).
- **Análisis y Entrenador:** barra de ventaja en vivo, 3 variantes principales, flecha 3D de mejor jugada, revisión completa post-partida (precisión %, brillantes, mejores, buenas, imprecisiones, errores y errores graves) y **16 puzzles verificados** (5 Mate en 1, 5 Mate en 2, 3 Mate en 3, 2 Tácticas y 1 Final).

---

## 10. Control por Gestos con MediaPipe

Implementado en `app/core/HandTrackingManager.ts` y `app/composables/useHandTracking.ts`:

| Gesto | Acción |
| :--- | :--- |
| `☝️ POINTING` (Índice extendido) | Apunta al tablero y levita suavemente la pieza legal bajo el cursor |
| `✊ FIST` (Puño cerrado) | Agarra la pieza y la arrastra sobre el plano 3D |
| `🖐️ OPEN_HAND` (Mano abierta) | Suelta y ejecuta la jugada (si es ilegal, regresa suavemente a su casilla) |
| `✌️ CANCEL` (Índice + medio en V) | Cancela la selección actual devolviendo la pieza |

Incluye filtro adaptativo anti-temblor, histéresis configurable (`2–8` fotogramas), selección de mano dominante (`Derecha`/`Izquierda`), calibración de sensibilidad y confianza, indicador de distancia y **recuperación automática segura** si se pierde la mano a mitad de un arrastre. Requiere HTTPS o `http://localhost` y permiso de cámara; ratón, teclado y pantalla táctil permanecen activos en todo momento.

---

## 11. Compatibilidad de Realidad Aumentada (WebXR)

Implementado en `app/core/ARManager.ts` y `app/composables/useWebXR.ts`:

- **Compatible realmente con:** **Google Chrome en Android** con **ARCore** instalado sobre **HTTPS**, y visores compatibles con WebXR `immersive-ar` (como **Meta Quest Browser**).
- **No compatible nativamente:** Safari en iOS y navegadores de escritorio estándar. En estos equipos se informa la compatibilidad real y se ofrece el **Modo Sobremesa 3D** como alternativa.
- **Controles AR:** detección de superficie (`hit-test`), retícula 3D, colocación y bloqueo de anclaje, escala (`-`/`+`), rotación (`-15°`/`+15°`), traslación, selección de piezas sincronizada con `ChessEngine` y restauración limpia al salir.

---

## 12. Optimización 3D (STL → GLB + LOD)

El script `npm run optimize:models` convierte los modelos STL originales a **glTF 2.0 binarios indexados** con dos niveles de detalle en `public/models/optimized/`:

| Pieza | STL Original | High GLB | LOD GLB |
| :--- | ---: | ---: | ---: |
| `rey` | 70.79 MB (1,484,538 tris) | 184.5 KB (17,024 tris) | 46.8 KB (4,714 tris) |
| `caballo` | 3.25 MB (68,170 tris) | 132.0 KB (8,558 tris) | 44.1 KB (3,118 tris) |
| `torre` | 2.93 MB (61,356 tris) | 95.8 KB (6,264 tris) | 38.3 KB (2,576 tris) |
| `reina` | 2.15 MB (45,042 tris) | 97.7 KB (6,208 tris) | 36.8 KB (2,520 tris) |
| `peon` | 2.05 MB (42,984 tris) | 202.6 KB (12,180 tris) | 77.0 KB (4,814 tris) |
| `alfil` | 2.04 MB (42,858 tris) | 89.5 KB (5,768 tris) | 32.5 KB (2,292 tris) |
| **TOTAL** | **83.21 MB** | **0.78 MB (-99.06%)** | **0.27 MB (-99.68%)** |

Incluye además carga progresiva inmediata, geometrías/materiales compartidos, sincronización *diff* sin reconstrucción total del tablero, limpieza explícita con `.dispose()`, 4 niveles de calidad (`Baja`, `Media`, `Alta`, `Ultra`) y **Modo Rendimiento**.

---

## 13. Seguridad Implementada

- **Autoridad en servidor (`server.js`):** validación obligatoria de cada movimiento con `ChessEngine`, verificación de turno/rol, relojes en servidor, bloqueo de espectadores, rate limiting por socket y CORS por lista blanca (`CORS_ORIGIN`).
- **Autenticación robusta:** `bcryptjs` (12 rondas), validación estricta de tipos contra inyección NoSQL (`{ $ne: null }`), cookies `HttpOnly` + `SameSite=Lax`, tokens JWT firmados, `select: false` en contraseñas y tokens de recuperación, errores H3 limpios usando `message`, protección contra enumeración de cuentas y rate limiting por IP.
- **Cabeceras HTTP de seguridad** en `nuxt.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## 14. Referencia de API REST y Socket.io

### Endpoints REST (Nuxt Nitro)
- `POST /api/auth/register` — Registro seguro con cookie `HttpOnly` y JWT.
- `POST /api/auth/login` — Inicio de sesión protegido contra fuerza bruta e inyección NoSQL.
- `POST /api/auth/logout` — Cierre de sesión y limpieza de cookie.
- `GET /api/auth/user` — Perfil autenticado limpio y reto diario.
- `PUT /api/auth/profile` — Guardado de preferencias en cuenta.
- `POST /api/auth/recover` — Recuperación de contraseña (condicionada a configuración SMTP real).
- `GET /api/puzzles` — Catálogo de 16 puzzles (`?all=true&categoria=&dificultad=`).
- `POST /api/puzzles/attempt` — Validación de solución con `ChessEngine`, XP y logros.
- `GET /api/games` / `POST /api/games` — Historial y guardado real de partidas con recálculo ELO/XP/logros.
- `GET /api/stats` — Estadísticas agregadas reales y línea de evolución ELO.
- `GET /api/historial` — Últimas 20 partidas (compatibilidad hacia atrás).

### Eventos Socket.io (`server.js`)
- `crear_sala`, `unirse_sala`, `listar_salas`, `buscar_partida`, `cancelar_busqueda`, `unirse_espectador`, `reconectar_sala`
- `enviar_movimiento` → el servidor valida y emite `movimiento_aceptado`, `estado_sala`, `reloj_actualizado`, `partida_finalizada` o `error_evento`
- `ofrecer_tablas`, `responder_tablas`, `rendirse`, `abandonar_sala`

---

## 15. Scripts y Pruebas Automatizadas

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Sincroniza Stockfish 18 e inicia Nuxt en desarrollo (`:3000`) |
| `npm run server:socket` | Inicia el servidor autoritativo Socket.io (`:3001`) |
| `npm run build` | Compila frontend y servidor Nitro para producción |
| `npm run preview` | Ejecuta la previsualización del build de producción |
| `npm run sync:assets` | Sincroniza los binarios locales de Stockfish 18 en `public/stockfish/` |
| `npm run optimize:models` | Convierte y optimiza los modelos `.stl` a `.glb` High + LOD |
| `npm run lint` | Valida sintaxis TS/JS, compila todos los Vue SFC y ejecuta auditoría de seguridad |
| `npm run typecheck` | Regenera tipos de Nuxt y valida todos los archivos fuente |
| `npm test` | Ejecuta las **25 pruebas automatizadas** (`tests/*.test.ts`) |

### Cobertura de Pruebas (`tests/`)
- `chess-engine.test.ts` — Reglas FIDE completas, movimientos especiales, tablas, deshacer y cálculo ELO/XP.
- `puzzles-ai.test.ts` — Legalidad y jaque mate de los 16 puzzles, parser UCI, 5 perfiles IA y flujo del entrenador.
- `hand-tracking.test.ts` — Clasificación biomecánica de gestos (`FIST`, `POINTING`, `OPEN_HAND`, `CANCEL`) y filtro adaptativo.
- `multiplayer.test.ts` — Integración real Socket.io (salas, matchmaking, espectadores, anti-trampa, tablas y mate).
- `auth-stats.test.ts` — Validación NoSQL-safe, bcrypt, JWT, rate limiting, estadísticas reales y desbloqueos.
- `models-components.test.ts` — Validación de los 12 `.glb`/`.lod.glb` con `THREE.GLTFLoader` y compilación de todos los SFC Vue.
- `api-e2e.test.ts` — Pruebas HTTP en vivo sobre `.output/server/index.mjs` (rutas, cabeceras de seguridad, activos GLB, Stockfish y `menu-intro.mp3`).

---

## 16. Despliegue en Producción

1. **Frontend + Nitro API (Vercel / Node.js):**
   - Configura `MONGODB_URI`, `JWT_SECRET`, `NUXT_PUBLIC_SOCKET_URL` y `NUXT_PUBLIC_APP_URL`.
   - Ejecuta `npm run build` (despliegue sobre HTTPS automático, necesario para cámara MediaPipe y WebXR).
2. **Servidor Socket.io (`server.js`):**
   - Despliégalo en un host con soporte WebSockets persistentes (Railway, Render, Fly.io o VPS Node.js) configurando `PORT_SOCKET`, `CORS_ORIGIN` (URL HTTPS de tu frontend), `MONGODB_URI` y `JWT_SECRET`.
