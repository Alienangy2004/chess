# ⚡ Harry Potter 3D Chess — Ajedrez Mágico 3D Interactivo

Videojuego web de **Ajedrez en 3D** inspirado en el universo mágico de *Hogwarts*, construido con **Nuxt 4, Vue 3, TypeScript, Three.js, GSAP, Stockfish 18 (WASM local), MediaPipe Hand Landmarker, WebXR AR, Socket.io y MongoDB**.

---

## Tabla de Contenidos

1. [Arquitectura Modular](#1-arquitectura-modular)
2. [Tecnologías y Stack](#2-tecnologías-y-stack)
3. [Instalación y Requisitos](#3-instalación-y-requisitos)
4. [Variables de Entorno](#4-variables-de-entorno)
5. [Configuración de MongoDB](#5-configuración-de-mongodb)
6. [Ejecución del Frontend y Servidor Socket.io](#6-ejecución-del-frontend-y-servidor-socketio)
7. [Configuración de Stockfish 18 Local](#7-configuración-de-stockfish-18-local)
8. [Control por Gestos con MediaPipe](#8-control-por-gestos-con-mediapipe)
9. [Compatibilidad de Realidad Aumentada (WebXR)](#9-compatibilidad-de-realidad-aumentada-webxr)
10. [Optimización de Activos 3D (STL → GLB + LOD)](#10-optimización-de-activos-3d-stl--glb--lod)
11. [Seguridad Implementada](#11-seguridad-implementada)
12. [API REST y Eventos Socket.io](#12-api-rest-y-eventos-socketio)
13. [Scripts y Pruebas Automatizadas](#13-scripts-y-pruebas-automatizadas)
14. [Despliegue en Producción](#14-despliegue-en-producción)

---

## 1. Arquitectura Modular

El proyecto separa estrictamente la lógica reglamentaria del ajedrez, la presentación 3D, la IA, el control gestual/AR, la red multijugador y la persistencia mediante **15 managers independientes** sin dependencias circulares:

```text
ajedrez/
├── shared/chess/
│   ├── types.ts                     # Contratos TypeScript compartidos cliente/servidor
│   ├── ChessEngine.ts               # Motor lógico autoritativo sobre chess.js (reglas completas)
│   ├── elo.ts                       # Cálculo ELO, niveles XP, catálogo de logros y reto diario
│   └── puzzles.ts                   # 16 puzzles (Mate en 1, 2, 3, tácticas y finales) validados
├── app/
│   ├── core/
│   │   ├── GameManager.ts           # Coordinador central de partidas, turnos y relojes
│   │   ├── ThreeSceneManager.ts     # Escena WebGL, iluminación, 5 escenarios, clima y calidad
│   │   ├── ChessBoardManager.ts     # Tablero 3D sin Z-fighting, coordenadas, raycasting y pistas
│   │   ├── ChessPieceManager.ts     # Carga progresiva GLB/LOD/STL, materiales compartidos y sync diff
│   │   ├── CameraController.ts      # 6 perspectivas de cámara, OrbitControls táctiles y GSAP
│   │   ├── AnimationManager.ts      # Arcos, capturas, enroque, promoción, jaque/mate y partículas
│   │   ├── AIManager.ts             # Stockfish 18 Web Worker, 5 perfiles reales y análisis post-partida
│   │   ├── HandTrackingManager.ts   # MediaPipe 21 puntos, filtro adaptativo y recuperación segura
│   │   ├── ARManager.ts             # WebXR immersive-ar, hit-test, anclaje, escala/rotación y fallback 3D
│   │   ├── MultiplayerManager.ts    # Cliente Socket.io real con salas, código, matchmaking y reconexión
│   │   ├── AuthenticationManager.ts # Sesiones reales (/api/auth/*), cookies HttpOnly + Bearer JWT
│   │   ├── StatisticsManager.ts     # Estadísticas reales, historial, ELO, logros y desbloqueos
│   │   ├── AudioManager.ts          # MP3 + Web Audio API + música ambiental por escenario + voz
│   │   ├── SettingsManager.ts       # Preferencias persistentes, 4 perfiles de calidad y modo rendimiento
│   │   └── ErrorManager.ts          # Bus centralizado de errores y notificaciones
│   ├── composables/
│   │   ├── useHandTracking.ts       # Envoltorio reactivo de HandTrackingManager
│   │   ├── useWebXR.ts              # Envoltorio reactivo de ARManager
│   │   ├── useHologramShader.ts     # Shader GLSL Fresnel + scanlines
│   │   └── useChessTrainer.ts       # Entrenador táctico, puzzles, puntuación y consejos IA
│   └── components/
│       ├── TableroJuego.vue         # Orquestador raíz limpio
│       ├── MainMenuModal.vue        # Menú principal comercial y selección de modo/escenario
│       ├── GameHudTopBar.vue        # HUD superior con cámaras, audio, manos, AR, análisis y perfil
│       ├── ScoresheetPanel.vue      # Planilla oficial de torneo, material, FEN/PGN y acciones
│       ├── AnalysisPanel.vue        # Barra de evaluación Stockfish 18, PV y revisión de partida
│       ├── TrainerModal.vue         # Selector de puzzles y entrenador inteligente
│       ├── MultiplayerModal.vue     # Lobby online: crear/unirse/matchmaking/salas públicas/espectador
│       ├── ProfileStatsModal.vue    # Perfil, ELO, gráfica de evolución, logros, recompensas e historial
│       ├── SettingsModal.vue        # Calidad gráfica, escenarios, mezclador audio, gestos y atajos
│       ├── HandTrackingHud.vue      # Vista webcam + esqueleto 21 puntos + controles AR
│       ├── PromotionModal.vue       # Selector de coronación (Reina, Torre, Alfil, Caballo)
│       └── AuthModal.vue            # Login, registro y recuperación de contraseña
├── server/
│   ├── utils/                       # db.ts, models.ts (estricto), auth.ts, session.ts, rateLimit.ts
│   └── api/
│       ├── auth/                    # register.js, login.js, logout.post.ts, user.js, profile.put.ts, recover.post.ts
│       ├── games/                   # index.get.ts, index.post.ts
│       ├── puzzles/                 # attempt.post.ts
│       ├── puzzles.js               # GET /api/puzzles
│       ├── stats.get.ts             # GET /api/stats
│       └── historial.js             # GET /api/historial
├── server.js                        # Servidor autoritativo Express + Socket.io con chess.js
├── scripts/
│   ├── sync-assets.mjs              # Copia Stockfish 18 local a public/stockfish/
│   ├── optimize-models.mjs          # Conversión STL -> GLB + LOD (-99% peso)
│   └── lint.mjs                     # Verificación de sintaxis TS/JS, SFC Vue y checks de seguridad
└── tests/                           # Pruebas automatizadas (node --test)
```

---

## 2. Tecnologías y Stack

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend / Metaframework** | Nuxt 4 (`^4.4.4`), Vue 3 (`^3.5.33`), TypeScript |
| **Gráficos 3D y Animación** | Three.js (`^0.184.0`), GSAP (`^3.15.0`), shaders GLSL personalizados |
| **Reglas e Inteligencia Artificial** | `chess.js` (`^1.4.0`), `stockfish` (`^18.0.8` Lite Single WASM en Web Worker) |
| **Visión Artificial y AR** | `@mediapipe/tasks-vision` (`^0.10.18`), WebXR Device API (`immersive-ar` + `hit-test`) |
| **Multijugador Tiempo Real** | Express 5, Socket.io (`^4.8.3`), `socket.io-client` |
| **Backend y Persistencia** | Nuxt Nitro, MongoDB + Mongoose (`^9.7.0`), `bcryptjs`, `jsonwebtoken` |

---

## 3. Instalación y Requisitos

### Requisitos previos
- **Node.js `v20+`** (probado en `v24.13.1`, incluye `node --test` nativo).
- **npm `v10+`**.
- **MongoDB** local o **MongoDB Atlas** (requerido para cuentas persistentes `/api/auth/*`, historial en servidor y estadísticas sincronizadas; los modos Local, IA y Puzzles también funcionan sin base de datos).
- **Cámara web** (opcional, únicamente para el modo de control gestual con MediaPipe).

### Pasos de instalación

```bash
git clone https://github.com/Alienangy2004/chess.git
cd chess
npm install
npm run sync:assets
```

> `npm run sync:assets` (ejecutado también automáticamente en `postinstall`, `dev` y `build`) copia el motor local **Stockfish 18** (`stockfish-18-lite-single.js` y `.wasm`) desde `node_modules/stockfish/bin/` hacia `public/stockfish/`.

---

## 4. Variables de Entorno

Copia `.env.example` como `.env` y completa tus valores reales:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/ajedrez_magico
JWT_SECRET=reemplaza_esto_por_un_secreto_criptografico_de_32_o_mas_caracteres
PORT_SOCKET=3001
CORS_ORIGIN=http://localhost:3000
NUXT_PUBLIC_SOCKET_URL=http://localhost:3001
NUXT_PUBLIC_APP_URL=http://localhost:3000

# Opcional: servicio SMTP para envío real de enlaces de recuperación de contraseña
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=no-reply@ajedrez-magico.local
```

> **Seguridad:** Ningún secreto (`MONGODB_URI`, `JWT_SECRET`, credenciales SMTP) se expone al navegador; `nuxt.config.ts` separa `runtimeConfig` privado del bloque `runtimeConfig.public`.

---

## 5. Configuración de MongoDB

### Opción A — MongoDB Local
1. Inicia el servicio `mongod` en el puerto `27017`.
2. Define `MONGODB_URI=mongodb://127.0.0.1:27017/ajedrez_magico` en `.env`.

### Opción B — MongoDB Atlas
1. Crea un clúster en MongoDB Atlas y autoriza tu IP.
2. Configura `MONGODB_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/ajedrez_magico`.

Las colecciones (`usuarios`, `partidas`, `puzzle_attempts`) e índices se crean automáticamente mediante los esquemas estrictos en `server/utils/models.ts`.

---

## 6. Ejecución del Frontend y Servidor Socket.io

### Terminal 1 — Frontend Nuxt 4 + Nitro API (`http://localhost:3000`)

```bash
npm run dev
```

### Terminal 2 — Servidor Multijugador Autoritativo Socket.io (`http://localhost:3001`)

```bash
npm run server:socket
```

Puedes comprobar el estado del servidor multijugador en `http://localhost:3001/health`.

---

## 7. Configuración de Stockfish 18 Local

Se eliminó la discrepancia previa entre `package.json` (`stockfish@^18.0.8`) y `public/ia-worker.js` (que antes cargaba Stockfish 10 desde CDN):

- El script `npm run sync:assets` instala `stockfish-18-lite-single.js` y `stockfish-18-lite-single.wasm` en `public/stockfish/` (versión single-threaded WASM que no exige encabezados COOP/COEP restrictivos).
- `AIManager.ts` ejecuta el motor dentro de un Web Worker dedicado sin bloquear el hilo de renderizado 3D, utilizando comandos UCI reales (`Skill Level`, `UCI_LimitStrength`, `UCI_Elo`, `MultiPV`, `UCI_ShowWDL`, `depth`, `movetime`).
- Incluye **5 perfiles diferenciados** (`Principiante`, `Defensivo`, `Agresivo`, `Equilibrado`, `Experto`), barra de evaluación en tiempo real, variantes principales y análisis completo post-partida con detección de errores graves, errores, imprecisiones y jugadas brillantes.

---

## 8. Control por Gestos con MediaPipe

Implementado en `app/core/HandTrackingManager.ts` y `app/composables/useHandTracking.ts`:

- **Gestos soportados:**
  - `☝️ POINTING` (índice extendido): apunta y levita piezas legales de tu turno.
  - `✊ FIST` (puño cerrado): agarra y arrastra la pieza sobre el plano 3D del tablero.
  - `🖐️ OPEN_HAND` (mano abierta): suelta y confirma el movimiento (validado con `ChessEngine`).
  - `✌️ CANCEL` (índice y medio extendidos): cancela la selección actual devolviendo la pieza.
- **Estabilidad y calibración:** filtro adaptativo anti-temblor, histéresis configurable (`2–8` fotogramas), selección de mano dominante (`Derecha`/`Izquierda`), umbral de confianza mínima, indicador de distancia y **recuperación automática segura** si la mano sale de cámara durante un arrastre.
- **Requisitos:** HTTPS (o `http://localhost`) y permiso de cámara del navegador. Ratón, teclado y pantalla táctil permanecen siempre activos como alternativa.

---

## 9. Compatibilidad de Realidad Aumentada (WebXR)

Implementado en `app/core/ARManager.ts` y `app/composables/useWebXR.ts`:

- **Dispositivos y navegadores compatibles realmente:**
  - **Android** con **Google Play Services for AR (ARCore)** usando **Google Chrome** actualizado sobre **HTTPS**.
  - Visores compatibles con WebXR `immersive-ar` (por ejemplo, **Meta Quest Browser** en modo Passthrough).
- **No compatible nativamente:** Safari en iOS (no implementa WebXR `immersive-ar`) ni navegadores de escritorio sin visor XR.
- **Comportamiento en equipos no compatibles:** detecta honestamente la falta de soporte y habilita el **Modo Sobremesa 3D** como alternativa sin simular AR falsa.
- **Funciones AR disponibles en dispositivos compatibles:** detección de superficies por `hit-test`, retícula 3D, colocación y bloqueo de anclaje sobre mesa, escala (`-`/`+`), rotación (`-15°`/`+15°`), traslación, interacción con piezas sincronizada con `ChessEngine` y recuperación completa al salir de la sesión.

---

## 10. Optimización de Activos 3D (STL → GLB + LOD)

Los modelos STL originales pesaban **83.21 MB** en total (con `rey.stl` de **70.79 MB / 1,484,538 triángulos**). El script `npm run optimize:models` genera versiones glTF 2.0 binarias indexadas con normales suaves y dos niveles de detalle en `public/models/optimized/`:

| Pieza | STL Original | High GLB | LOD GLB |
| :--- | ---: | ---: | ---: |
| `rey` | 70.79 MB (1,484,538 tris) | 184.5 KB (17,024 tris) | 46.8 KB (4,714 tris) |
| `caballo` | 3.25 MB (68,170 tris) | 132.0 KB (8,558 tris) | 44.1 KB (3,118 tris) |
| `torre` | 2.93 MB (61,356 tris) | 95.8 KB (6,264 tris) | 38.3 KB (2,576 tris) |
| `reina` | 2.15 MB (45,042 tris) | 97.7 KB (6,208 tris) | 36.8 KB (2,520 tris) |
| `peon` | 2.05 MB (42,984 tris) | 202.6 KB (12,180 tris) | 77.0 KB (4,814 tris) |
| `alfil` | 2.04 MB (42,858 tris) | 89.5 KB (5,768 tris) | 32.5 KB (2,292 tris) |
| **TOTAL** | **83.21 MB** | **0.78 MB (-99.06%)** | **0.27 MB (-99.68%)** |

Adicionalmente:
- Carga progresiva inmediata (geometrías procedurales Lathe al inicio + reemplazo progresivo por GLB optimizados).
- Geometrías de pedestal/anillo y materiales PBR/holográficos compartidos (cero recreación ni fugas GPU por jugada).
- Sincronización incremental de piezas (diff) y limpieza explícita con `.dispose()` en todos los managers 3D.
- 4 perfiles de calidad gráfica (`Baja`, `Media`, `Alta`, `Ultra`) + **Modo Rendimiento**.

---

## 11. Seguridad Implementada

- **Servidor autoritativo (`server.js`):** valida cada movimiento con `ChessEngine` (`chess.js`), comprueba turno y pertenencia a la sala, rechaza jugadas ilegales o de espectadores, administra relojes en el servidor y aplica *rate limiting* por socket.
- **CORS restringido:** lista blanca configurable vía `CORS_ORIGIN` (sin `*`).
- **Autenticación segura:** contraseñas hasheadas con `bcryptjs` (12 rondas), validación estricta de tipos para prevenir inyección NoSQL (`{ $ne: null }`), cookies `HttpOnly` + `SameSite=Lax`, JWT con expiración, `select: false` en contraseñas y tokens de recuperación, mensajes de error genéricos contra enumeración de correos y *rate limiting* en endpoints `/api/auth/*`.
- **Cabeceras HTTP de seguridad** en `nuxt.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## 12. API REST y Eventos Socket.io

### Endpoints REST (Nuxt Nitro)
- `POST /api/auth/register` — Registro con validación estricta, hash bcrypt y cookie de sesión.
- `POST /api/auth/login` — Inicio de sesión seguro con JWT + cookie `HttpOnly`.
- `POST /api/auth/logout` — Cierre de sesión.
- `GET /api/auth/user` — Perfil autenticado y reto diario.
- `PUT /api/auth/profile` — Persistencia de preferencias del jugador.
- `POST /api/auth/recover` — Recuperación de contraseña (requiere SMTP configurado en `.env`).
- `GET /api/puzzles` — Catálogo validado de 16 puzzles (`?all=true&categoria=&dificultad=`).
- `POST /api/puzzles/attempt` — Validación de solución en servidor, puntuación, XP y logros.
- `GET /api/games` / `POST /api/games` — Consulta y guardado de partidas reales con cálculo ELO/XP/logros.
- `GET /api/stats` — Estadísticas agregadas reales y línea de tiempo ELO.
- `GET /api/historial` — Últimas 20 partidas (compatible hacia atrás).

### Eventos Socket.io (`server.js`)
- `crear_sala`, `unirse_sala`, `listar_salas`, `buscar_partida`, `cancelar_busqueda`, `unirse_espectador`, `reconectar_sala`
- `enviar_movimiento` → servidor emite `movimiento_aceptado`, `estado_sala`, `reloj_actualizado`, `partida_finalizada` o `error_evento`
- `ofrecer_tablas`, `responder_tablas`, `rendirse`, `abandonar_sala`

---

## 13. Scripts y Pruebas Automatizadas

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Sincroniza Stockfish 18 e inicia Nuxt en desarrollo (`:3000`) |
| `npm run server:socket` | Inicia el servidor autoritativo Socket.io (`:3001`) |
| `npm run build` | Compila la aplicación Nuxt 4 para producción |
| `npm run preview` | Previsualiza el build de producción |
| `npm run sync:assets` | Copia binarios locales de Stockfish 18 a `public/stockfish/` |
| `npm run optimize:models` | Genera/actualiza los modelos GLB + LOD desde los STL |
| `npm run lint` | Analiza sintaxis TS/JS, compila todos los Vue SFC y ejecuta checks de seguridad |
| `npm run typecheck` | Prepara tipos de Nuxt y verifica todos los archivos fuente |
| `npm test` | Ejecuta toda la suite automatizada (`node --test tests/*.test.ts`) |

---

## 14. Despliegue en Producción

1. **Frontend + Nitro API (Vercel / Node.js):**
   - Configura las variables de entorno de producción (`MONGODB_URI`, `JWT_SECRET`, `NUXT_PUBLIC_SOCKET_URL`, `NUXT_PUBLIC_APP_URL`).
   - Ejecuta `npm run build` (genera `.output/`). HTTPS automático garantiza compatibilidad con cámara MediaPipe y WebXR.
2. **Servidor Socket.io (`server.js`):**
   - Despliégalo en un servicio con soporte WebSockets persistentes (Railway, Render, Fly.io o VPS Node.js) configurando `PORT_SOCKET`, `CORS_ORIGIN` (con la URL HTTPS de tu frontend), `MONGODB_URI` y `JWT_SECRET`.
