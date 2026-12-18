<a id="top"></a>

# Manual Técnico Integral — Harry Potter 3D Chess

> **Navegación de documentación:** [Portada Principal (`README.md`)](./README.md) · **Manual Técnico en Español (`README_ES.md`)** · [Technical Manual in English (`README_EN.md`)](./README_EN.md)

Documento de ingeniería de software, arquitectura interna, referencia de API, persistencia, gráficos tridimensionales y operación del proyecto **Harry Potter 3D Chess — Ajedrez Mágico 3D Interactivo** (`ajedrez3d`). Todo el contenido de este manual ha sido auditado y verificado directamente contra el código fuente, los esquemas de datos, los activos binarios y las suites de pruebas del repositorio en la rama `main`.

---

## Tabla de Contenidos

1. [Arquitectura General y Flujo de Ejecución](#1-arquitectura-general-y-flujo-de-ejecucion)
   - [1.1 Diseño Modular en Cuatro Capas](#11-diseno-modular-en-cuatro-capas)
   - [1.2 Stack Tecnológico y Dependencias](#12-stack-tecnologico-y-dependencias)
   - [1.3 Puntos de Entrada y Ciclo de Vida](#13-puntos-de-entrada-y-ciclo-de-vida)
   - [1.4 Estado Real de Implementación](#14-estado-real-de-implementacion)
2. [Sistema Gráfico y Documentación de Modelos 3D](#2-sistema-grafico-y-documentacion-de-modelos-3d)
   - [2.1 Representación Tridimensional de las Piezas](#21-representacion-tridimensional-de-las-piezas)
   - [2.2 Activos Temáticos de Harry Potter y Hogwarts](#22-activos-tematicos-de-harry-potter-y-hogwarts)
   - [2.3 Formatos 3D y Organización en `public/`](#23-formatos-3d-y-organizacion-en-public)
   - [2.4 Métricas Exactas de Compresión y Poligonaje](#24-metricas-exactas-de-compresion-y-poligonaje)
   - [2.5 Pipeline de Optimización (`scripts/optimize-models.mjs`)](#25-pipeline-de-optimizacion-scriptsoptimize-modelsmjs)
   - [2.6 Carga Progresiva, Normalización y Coordenadas del Tablero](#26-carga-progresiva-normalizacion-y-coordenadas-del-tablero)
   - [2.7 Materiales PBR, Skins, Shader GLSL Holográfico, Luces y Sombras](#27-materiales-pbr-skins-shader-glsl-holografico-luces-y-sombras)
   - [2.8 Gestión de Memoria Gráfica y Sincronización Lógica](#28-gestion-de-memoria-grafica-y-sincronizacion-logica)
   - [2.9 Tabla Maestra de Modelos 3D y Recursos Visuales](#29-tabla-maestra-de-modelos-3d-y-recursos-visuales)
3. [Arquitectura Three.js, Renderizado y Animaciones GSAP](#3-arquitectura-threejs-renderizado-y-animaciones-gsap)
   - [3.1 Inicialización de `ThreeSceneManager` y `WebGLRenderer`](#31-inicializacion-de-threescenemanager-y-webglrenderer)
   - [3.2 Escenarios, Partículas Climáticas y Ciclo Horario](#32-escenarios-particulas-climaticas-y-ciclo-horario)
   - [3.3 Cámara y Controles (`CameraController`)](#33-camara-y-controles-cameracontroller)
   - [3.4 Construcción del Tablero y Raycasting (`ChessBoardManager`)](#34-construccion-del-tablero-y-raycasting-chessboardmanager)
   - [3.5 Sistema de Animaciones y Partículas con GSAP (`AnimationManager`)](#35-sistema-de-animaciones-y-particulas-con-gsap-animationmanager)
   - [3.6 Perfiles de Calidad Gráfica y Optimización de Rendimiento](#36-perfiles-de-calidad-grafica-y-optimizacion-de-rendimiento)
   - [3.7 Ciclo de Renderizado e Interacción con el Motor de Ajedrez](#37-ciclo-de-renderizado-e-interaccion-con-el-motor-de-ajedrez)
4. [Arquitectura de Persistencia y MongoDB Atlas](#4-arquitectura-de-persistencia-y-mongodb-atlas)
   - [4.1 Función de MongoDB Atlas y Resiliencia Offline](#41-funcion-de-mongodb-atlas-y-resiliencia-offline)
   - [4.2 Administración y Ciclo de Vida de la Conexión (`server/utils/db.ts`)](#42-administracion-y-ciclo-de-vida-de-la-conexion-serverutilsdbts)
   - [4.3 Base de Datos, Colecciones y Modelos Mongoose (`server/utils/models.ts`)](#43-base-de-datos-colecciones-y-modelos-mongoose-serverutilsmodelsts)
   - [4.4 Diccionario Completo de Campos, Tipos, Validaciones e Índices](#44-diccionario-completo-de-campos-tipos-validaciones-e-indices)
   - [4.5 Operaciones CRUD y Mapeo de Endpoints](#45-operaciones-crud-y-mapeo-de-endpoints)
   - [4.6 Relación entre Usuarios, Estadísticas, Perfiles y Progreso](#46-relacion-entre-usuarios-estadisticas-perfiles-y-progreso)
   - [4.7 Matriz de Almacenamiento: MongoDB Atlas vs Navegador vs Memoria RAM](#47-matriz-de-almacenamiento-mongodb-atlas-vs-navegador-vs-memoria-ram)
   - [4.8 Diagramas de Arquitectura y Flujo de Datos con MongoDB Atlas](#48-diagramas-de-arquitectura-y-flujo-de-datos-con-mongodb-atlas)
   - [4.9 Ejemplos de Documentos MongoDB (Datos Ficticios)](#49-ejemplos-de-documentos-mongodb-datos-ficticios)
5. [Sistema de Autenticación, Sesiones y Google Identity Services](#5-sistema-de-autenticacion-sesiones-y-google-identity-services)
6. [Motor de Ajedrez, IA Stockfish 18 (WASM), Puzzles y Progresión](#6-motor-de-ajedrez-ia-stockfish-18-wasm-puzzles-y-progresion)
7. [Seguimiento de Manos (MediaPipe) y Realidad Aumentada (WebXR)](#7-seguimiento-de-manos-mediapipe-y-realidad-aumentada-webxr)
8. [Multijugador y Comunicación en Tiempo Real (Socket.io)](#8-multijugador-y-comunicacion-en-tiempo-real-socketio)
9. [Backend, Servidor y Referencia de API REST](#9-backend-servidor-y-referencia-de-api-rest)
10. [Árbol del Repositorio y Documentación Completa de Archivos](#10-arbol-del-repositorio-y-documentacion-completa-de-archivos)
11. [Configuración, Instalación, Pruebas y Despliegue](#11-configuracion-instalacion-pruebas-y-despliegue)
12. [Auditoría de Seguridad](#12-auditoria-de-seguridad)

---

<a id="1-arquitectura-general-y-flujo-de-ejecucion"></a>

## 1. Arquitectura General y Flujo de Ejecución

<a id="11-diseno-modular-en-cuatro-capas"></a>
### 1.1 Diseño Modular en Cuatro Capas

El proyecto adopta una arquitectura desacoplada orientada a gestores de dominio (*Domain Managers*) sin dependencias circulares. La lógica reglamentaria del ajedrez es isomórfica y reside en un paquete compartido (`shared/chess/`) que es consumido simultáneamente por la aplicación cliente Nuxt/Vue, los endpoints REST de Nuxt Nitro y el servidor WebSocket autoritativo en Express/Socket.io.

```mermaid
flowchart TD
    subgraph Shared["Capa Isomórfica Compartida (shared/chess/)"]
        Types["types.ts - Contratos TypeScript"]
        Engine["ChessEngine.ts - Reglas FIDE (chess.js)"]
        Elo["elo.ts - ELO, XP, Niveles, Logros y Reto Diario"]
        Puzzles["puzzles.ts - 16 Puzzles Verificados"]
    end

    subgraph Frontend["Capa Cliente (app/ - Nuxt 4 + Vue 3)"]
        AppVue["app.vue - ClientOnly"]
        Orch["TableroJuego.vue - Orquestador Principal"]
        Components["12 Subcomponentes Vue SFC (HUD, Paneles, Modales)"]
        Composables["4 Composables (useChessTrainer, useHandTracking, useWebXR, useHologramShader)"]
        CoreManagers["10 Managers de Dominio (Game, AI, Auth, Stats, Audio, Multiplayer, Settings, Error, HandTracking, AR)"]
        ThreeManagers["5 Managers Gráficos 3D (ThreeScene, ChessBoard, ChessPiece, CameraController, Animation)"]
        Worker["Web Worker Local (Stockfish 18 Lite Single WASM)"]
    end

    subgraph NitroAPI["Capa Backend REST (server/ - Nuxt Nitro)"]
        ApiRoutes["13 Endpoints HTTP (/api/auth/*, /api/games, /api/stats, /api/puzzles/*, /api/historial)"]
        ServerUtils["Utilidades (db.ts, models.ts, auth.ts, googleAuth.ts, session.ts, rateLimit.ts)"]
    end

    subgraph Realtime["Capa Tiempo Real (server.js)"]
        SocketSrv["Express 5 + Socket.io 4.8 - Salas, Matchmaking y Relojes Autoritativos"]
    end

    subgraph External["Servicios Externos"]
        Atlas[("MongoDB Atlas (usuarios, partidas, puzzle_attempts)")]
        GIS["Google Identity Services + JWKS Oficial"]
        MediaPipeCDN["CDN MediaPipe WASM + Modelo hand_landmarker.task"]
    end

    AppVue --> Orch
    Orch --> Components
    Orch --> Composables
    Orch --> CoreManagers
    Orch --> ThreeManagers
    CoreManagers <--> Shared
    CoreManagers <--> Worker
    CoreManagers <-->|"Fetch JSON + Cookie HttpOnly / Bearer"| ApiRoutes
    CoreManagers <-->|"WebSocket / Polling"| SocketSrv
    CoreManagers -.->|"Carga diferida al activar cámara"| MediaPipeCDN
    Components -.->|"Popup OAuth 2.0 ID Token"| GIS
    ApiRoutes --> ServerUtils
    ServerUtils --> Shared
    ServerUtils <-->|"Mongoose Pool"| Atlas
    ServerUtils -.->|"GET JWKS RS256"| GIS
    SocketSrv --> Engine
    SocketSrv <-->|"Mongoose Partida"| Atlas
```

**Principios clave de diseño verificables en código:**

1. **Fuente única de verdad (`ChessEngine`):** Ningún componente visual ni controlador de entrada modifica directamente el estado del tablero. Toda acción pasa por `GameManager` (en local/IA/puzzles) o por `server.js` (en multijugador online), que validan el movimiento sobre `ChessEngine` antes de disparar animaciones o persistencia.
2. **Puente visual desacoplado (`GameVisualBridge`):** `GameManager` no importa `three` ni `gsap`. Se comunica con el motor 3D mediante una interfaz inyectada con cinco métodos (`syncBoardFromEngine`, `animateMove`, `updateHighlights`, `focusCameraOnSquare`, `setCameraSide`).
3. **Degradación progresiva (*Graceful Degradation*):**
   - Sin `MONGODB_URI`: la aplicación funciona íntegramente en modo invitado/local persistiendo estadísticas reales, logros y preferencias en `localStorage`.
   - Sin `NUXT_PUBLIC_GOOGLE_CLIENT_ID`: `AuthModal.vue` oculta automáticamente la sección de Google Sign-In y mantiene el acceso local por correo y contraseña.
   - Sin Web Worker WASM: `AIManager` recurre a `/ia-worker.js` y, en última instancia, a un motor heurístico local (`runLocalFallbackSearch`) de profundidad 2.
   - Sin soporte WebXR (`immersive-ar`): `ARManager` ofrece un modo honesto de **Sobremesa 3D** sin simular realidad aumentada falsa.

<a id="12-stack-tecnologico-y-dependencias"></a>
### 1.2 Stack Tecnológico y Dependencias

Todas las dependencias declaradas en `package.json`:

| Paquete | Versión | Tipo | Rol Técnico en el Proyecto |
| :--- | :--- | :---: | :--- |
| `nuxt` | `^4.4.4` | Producción | Meta-framework full-stack (SSR/SPA + servidor Nitro H3 + `runtimeConfig`). |
| `vue` | `^3.5.33` | Producción | Sistema reactivo (`ref`, `computed`, `watch`) y componentes SFC. |
| `vue-router` | `^5.0.6` | Producción | Enrutamiento base requerido por Nuxt 4. |
| `three` | `^0.184.0` | Producción | Motor WebGL 3D, cargadores `GLTFLoader` y `STLLoader`, `OrbitControls`, shaders GLSL. |
| `gsap` | `^3.15.0` | Producción | Interpolación de cámaras y líneas de tiempo cinemáticas de piezas. |
| `chess.js` | `^1.4.0` | Producción | Validación estricta de reglas FIDE, generación de movimientos, FEN y PGN. |
| `stockfish` | `^18.0.8` | Producción | Motor UCI Stockfish 18 compilado a WebAssembly (`stockfish-18-lite-single`). |
| `@mediapipe/tasks-vision` | `^0.10.18` | Producción | Detección de manos de 21 puntos (`HandLandmarker`) en tiempo real sobre vídeo. |
| `express` | `^5.2.1` | Producción | Servidor HTTP base y endpoint `/health` para el proceso `server.js`. |
| `socket.io` | `^4.8.3` | Producción | Servidor bidireccional en tiempo real para salas, relojes y matchmaking. |
| `socket.io-client` | `^4.8.3` | Producción | Cliente WebSocket gestionado por `MultiplayerManager.ts`. |
| `mongoose` | `^9.7.0` | Producción | ODM con validación estricta de esquemas e índices sobre MongoDB Atlas. |
| `bcryptjs` | `^3.0.3` | Producción | Hashing adaptativo de contraseñas (12 rondas de sal). |
| `jsonwebtoken` | `^9.0.3` | Producción | Firma HS256 de sesiones propias y verificación criptográfica RS256 de ID tokens de Google. |
| `dotenv` | `^17.4.2` | Producción | Carga de `.env` en el proceso independiente `server.js`. |
| `@types/three` | `^0.184.0` | Desarrollo | Definiciones TypeScript para Three.js. |
| `@types/jsonwebtoken` | `^9.0.10` | Desarrollo | Definiciones TypeScript para `jsonwebtoken`. |

> [!NOTE]
> El script `scripts/lint.mjs` utiliza además `esbuild` y `@vue/compiler-sfc`, provistos transitivamente por el árbol de dependencias de `nuxt`, mientras que las pruebas emplean el ejecutor nativo `node:test` y `node:assert/strict` de Node.js `>= 20`.

<a id="13-puntos-de-entrada-y-ciclo-de-vida"></a>
### 1.3 Puntos de Entrada y Ciclo de Vida

El sistema cuenta con **tres puntos de entrada independientes**:

1. **Aplicación Web Frontend (`app/app.vue` → `app/components/TableroJuego.vue`):**
   - `app/app.vue` importa las fuentes cinematográficas (`Cinzel Decorative`, `Cinzel`, `Crimson Text`, `MedievalSharp`) y envuelve `<TableroJuego />` dentro de `<ClientOnly>` para garantizar que WebGL, Web Audio, Web Workers, `localStorage` y WebXR solo se ejecuten en el navegador.
   - Al montarse (`onMounted` en `TableroJuego.vue`), se ejecuta la siguiente secuencia:
     1. Suscripción reactiva a `ErrorManager`, `GameManager`, `AuthenticationManager` y `AudioManager`.
     2. Comprobación de `localStorage['hp_chess_tutorial_seen_v1']` para abrir automáticamente `TutorialModal.vue` en la primera visita.
     3. Reproducción con *fade-in* de `menu-intro.mp3` mientras `MainMenuModal.vue` está abierto.
     4. Instanciación ordenada del grafo 3D: `ThreeSceneManager` → `CameraController` → `ChessBoardManager` → `ChessPieceManager` → `AnimationManager`, seguida de la conexión del `GameVisualBridge` en `GameManager.attachVisuals(...)`.
     5. Renderizado inmediato del tablero con geometrías `LatheGeometry` procedurales para evitar pantallas en blanco, registro del *frame hook* por fotograma y arranque del bucle `sceneManager.startLoop(...)`.
     6. Ejecución concurrente no bloqueante vía `Promise.allSettled([...])` de cuatro tareas asíncronas:
        - `pieceManager.loadModelsProgressive(quality.useLowPolyLod)` (carga progresiva de modelos `.lod.glb` y `.glb`).
        - `aiManager.init()` (arranque del Web Worker local de Stockfish 18 y handshake UCI).
        - `checkArSupport()` (consulta de `navigator.xr.isSessionSupported('immersive-ar')`).
        - `authManager.restoreSession()` seguida de `refreshStats()` (hidratación del usuario autenticado desde `GET /api/auth/user` y `GET /api/stats`).
   - Al desmontarse (`onBeforeUnmount`), cancela temporizadores, elimina listeners globales y llama a `.dispose()` / `.disconnect()` en los managers activos para liberar GPU, audio y workers.

2. **Servidor API REST (`server/api/**` sobre Nuxt Nitro):**
   - Compilado en `.output/server/index.mjs` al ejecutar `npm run build` (o desplegado como funciones serverless en Vercel).
   - Cada endpoint invoca perezosamente `ensureDbConnection()` (`server/utils/db.ts`), reutilizando el pool activo de Mongoose entre invocaciones calientes.

3. **Servidor Multijugador en Tiempo Real (`server.js`):**
   - Exporta la factoría `createChessSocketServer(options)` (utilizada directamente en `tests/multiplayer.test.ts` sobre puertos efímeros) y, cuando se ejecuta como módulo principal (`npm run server:socket`), levanta un servidor HTTP Express + Socket.io en `PORT_SOCKET` (por defecto `3001`).

<a id="14-estado-real-de-implementacion"></a>
### 1.4 Estado Real de Implementación

Como resultado de la auditoría del código, se detallan las capacidades completamente operativas frente a los aspectos parciales o acotados:

| Subsistema | Estado | Verificación en Código |
| :--- | :---: | :--- |
| Reglas FIDE, jaque, mate, tablas, FEN/PGN y relojes | **Completo** | `shared/chess/ChessEngine.ts`, cubierto por 10 pruebas en `tests/chess-engine.test.ts`. |
| Escena 3D, 5 escenarios, 5 skins, shader GLSL, GSAP y LOD | **Completo** | `ThreeSceneManager.ts`, `ChessBoardManager.ts`, `ChessPieceManager.ts`, `AnimationManager.ts`. |
| IA Stockfish 18 WASM local, 5 perfiles, evaluación y revisión | **Completo** | `AIManager.ts` + `public/stockfish/stockfish-18-lite-single.*` + `AnalysisPanel.vue`. |
| Entrenador y 16 puzzles verificados con pistas 3D | **Completo** | `shared/chess/puzzles.ts`, `useChessTrainer.ts`, `POST /api/puzzles/attempt`. |
| Registro/Login local (`bcrypt` + JWT `HttpOnly`) | **Completo** | `server/api/auth/register.js`, `login.js`, `logout.post.ts`, `user.js`, `profile.put.ts`. |
| Login con Google (GIS + verificación RS256 JWKS + vinculación) | **Completo** | `AuthModal.vue`, `server/utils/googleAuth.ts`, `server/api/auth/google.post.ts`. |
| Seguimiento de manos MediaPipe (21 puntos) y WebXR AR | **Completo** | `HandTrackingManager.ts` y `ARManager.ts` (sujetos a hardware/HTTPS del cliente). |
| Multijugador Socket.io autoritativo con salas, matchmaking y espectadores | **Completo** | `server.js` + `MultiplayerManager.ts`, verificado con clientes reales en `tests/multiplayer.test.ts`. |
| Recuperación de contraseña (`POST /api/auth/recover`) | **Parcial (transporte SMTP)** | Genera criptográficamente el token, almacena su hash SHA-256 (`resetTokenHash`) con expiración de 1 hora y permite restablecer la contraseña con `{ token, newPassword }`, pero el despacho efectivo de correo SMTP está dejado como punto de integración comentado en `server/api/auth/recover.post.ts` (línea 85). Si `SMTP_*` no está configurado, informa honestamente `status: 'unconfigured'`. |
| Campo `movimientosDetallados` en `GameSchema` | **Definido sin poblar** | `MoveEntrySchema` está declarado en `server/utils/models.ts`, pero `POST /api/games` y `server.js` persisten actualmente el arreglo SAN `movimientos` y la cadena `pgn`, dejando `movimientosDetallados` en su valor por defecto `[]`. |
| Recálculo de ELO en partidas online | **Delegado al cliente vía API** | `server.js` persiste la partida finalizada en `partidas` (`persistFinishedRoom`), mientras que la actualización de ELO, XP y logros del documento `usuarios` se ejecuta cuando el cliente de cada jugador invoca `StatisticsManager.recordCompletedGame` → `POST /api/games` al finalizar la sala. |

---

<a id="2-sistema-grafico-y-documentacion-de-modelos-3d"></a>

## 2. Sistema Gráfico y Documentación de Modelos 3D

<a id="21-representacion-tridimensional-de-las-piezas"></a>
### 2.1 Representación Tridimensional de las Piezas

Cada pieza activa sobre el tablero es instanciada por `ChessPieceManager.createPieceHolder(piece)` (`app/core/ChessPieceManager.ts`) como un nodo compuesto `THREE.Group` registrado en `pieceHolders: Map<string, THREE.Group>` indexado por su casilla algebraica (`"a1"`..`"h8"`).

La estructura interna de cada `holder` consta de tres mallas superpuestas sin solapamiento geométrico:

1. **Pedestal cilíndrico (`baseMesh`):** Utiliza una única geometría compartida `sharedBaseGeo = new THREE.CylinderGeometry(0.36, 0.4, 0.08, 28)` centrada en `y = 0.04` con sombras activas (`castShadow = true`, `receiveShadow = true`).
2. **Anillo metálico decorativo (`ringMesh`):** Utiliza `sharedRingGeo = new THREE.TorusGeometry(0.37, 0.022, 12, 32)` rotado `Math.PI / 2` en el eje X y situado en `y = 0.08`, coloreado según el skin activo (`ringWhiteColor` / `ringBlackColor`).
3. **Cuerpo escultórico de la pieza (`pieceMesh`):** Malla `THREE.Mesh` posicionada sobre el pedestal en `y = 0.08`, cuya geometría apunta al caché compartido `highGeometries` o `lowGeometries` para su `PieceType` (`p`, `r`, `n`, `b`, `q`, `k`). Su rotación en Y enfrenta a ambos ejércitos:
   ```ts
   pieceMesh.rotation.y = (isWhite ? Math.PI / 2 : -Math.PI / 2) + this.facingOffsetAngle
   ```
   donde `facingOffsetAngle` vale inicialmente `Math.PI` y puede rotarse en pasos de `90°` desde `SettingsModal.vue` (`rotateFacingOffset()`).

El `holder` completo se coloca sobre la superficie superior de las casillas (`y = 0.09`, dado que cada casilla tiene altura `0.14` centrada en `y = 0.02`, situando su cara superior exactamente en `y = 0.09`).

<a id="22-activos-tematicos-de-harry-potter-y-hogwarts"></a>
### 2.2 Activos Temáticos de Harry Potter y Hogwarts

> [!IMPORTANT]
> **Verificación estricta de recursos:** El repositorio **no contiene archivos 3D externos (`.glb`, `.gltf` o `.stl`) de personajes de Harry Potter, edificios de Hogwarts ni varitas**. Los únicos modelos 3D basados en archivo corresponden a las **6 piezas de ajedrez** (`peon`, `torre`, `caballo`, `alfil`, `reina`, `rey`).

Toda la ambientación tridimensional de Hogwarts se construye combinando:
- **Fondos ilustrados WebP (`public/*.webp`):** `gran_comedor.webp` (usado en el escenario *Gran Comedor* y como respaldo del menú), `castillo.webp` (usado en *Cámara de los Secretos*, *Sala de Ajedrez Mágico* y emblema visual) y `casa_de_hagrid.webp` (usado en *Bosque Prohibido*).
- **Escenografía 3D procedural (`ThreeSceneManager.rebuildScenarioProps`):**
  - *Gran Comedor (`great_hall`):* Corona circular de `6` a `23` **velas flotantes encantadas** (`CylinderGeometry` color crema `0xfef9c3` + llama `SphereGeometry` dorada `0xfbbf24`) que oscilan verticalmente mediante una función sinusoidal en cada fotograma.
  - *Cámara de los Secretos (`chamber_of_secrets`) y Sala de Ajedrez Mágico (`wizard_chess_hall`):* Anillo de `4` a `10` **columnas monumentales de piedra** (`CylinderGeometry(0.32, 0.42, 4.2, 12)`) coronadas por **orbes mágicos levitantes** (`SphereGeometry(0.22, 12, 12)` en verde esmeralda `0x10b981` o ámbar `0xf59e0b`).
  - *Bosque Prohibido (`forbidden_forest`):* `4` a `13` **monolitos rúnicos** (`ConeGeometry(0.45, 2.4, 6)` con emisión `0x064e3b`) escoltados por **fuegos fatuos** (`SphereGeometry` color aguamarina `0x6ee7b7`).
  - *Entorno Mágico Clásico (`classic_magic`):* **Anillo astral** (`TorusGeometry(6.3, 0.035, 12, 72)`) semitransparente bajo el plano del tablero.

<a id="23-formatos-3d-y-organizacion-en-public"></a>
### 2.3 Formatos 3D y Organización en `public/`

Los activos tridimensionales se organizan dentro de `public/models/` en dos niveles:

```text
public/
├── gran_comedor.webp                # Fondo ilustrado (13,396 bytes)
├── castillo.webp                    # Fondo ilustrado (5,946 bytes)
├── casa_de_hagrid.webp              # Fondo ilustrado (9,858 bytes)
└── models/
    ├── peon.stl                     # Malla original Binary STL (Z-up)
    ├── torre.stl                    # Malla original Binary STL (Z-up)
    ├── caballo.stl                  # Malla original Binary STL (Z-up)
    ├── alfil.stl                    # Malla original Binary STL (Z-up)
    ├── reina.stl                    # Malla original Binary STL (Z-up)
    ├── rey.stl                      # Malla original Binary STL (Z-up, 70.79 MB)
    └── optimized/
        ├── peon.glb                 # glTF 2.0 binario indexado (Alta calidad)
        ├── peon.lod.glb             # glTF 2.0 binario indexado (Bajo poligonaje LOD)
        ├── torre.glb
        ├── torre.lod.glb
        ├── caballo.glb
        ├── caballo.lod.glb
        ├── alfil.glb
        ├── alfil.lod.glb
        ├── reina.glb
        ├── reina.lod.glb
        ├── rey.glb
        └── rey.lod.glb
```

**Formatos empleados y su propósito técnico:**
1. **`.glb` (Binary glTF 2.0 — Formato primario en tiempo de ejecución):** Contiene un único nodo con geometría indexada (`Uint16Array` cuando `vertexCount <= 65535`), atributos `POSITION` (`FLOAT` `VEC3`) y `NORMAL` (`FLOAT` `VEC3` suaves ponderadas por área), ya orientado en sistema de coordenadas **Y-up** nativo de Three.js.
2. **`.lod.glb` (Binary glTF 2.0 Low-Poly — Nivel de Detalle optimizado):** Variante decimada de la misma pieza para perfiles gráficos `low`, `medium` y cuando se activa `performanceMode`.
3. **`.stl` (Binary STL — Fuente maestra y fallback secundario):** Modelos CAD/escultura originales en orientación **Z-up** sin indexación de vértices (`84` bytes de cabecera + `50` bytes por triángulo). Conservados como fuente para `npm run optimize:models` y como fallback en `ChessPieceManager` si los `.glb` no estuvieran disponibles.
4. **`THREE.LatheGeometry` (Geometría procedural en memoria — Fallback instantáneo):** Perfiles de revolución de `20` segmentos generados en milisegundos durante el constructor de `ChessPieceManager` para que el tablero sea jugable desde el primer fotograma mientras los `.glb` se descargan en segundo plano.

<a id="24-metricas-exactas-de-compresion-y-poligonaje"></a>
### 2.4 Métricas Exactas de Compresión y Poligonaje

Valores reales extraídos directamente de las cabeceras binarias STL y de los descriptores de acceso (`accessors`) de los archivos GLB del repositorio:

| Pieza (`PieceType`) | Archivo STL Original | Triángulos STL | High `.glb` (Bytes / KB) | Vértices / Triángulos High | LOD `.lod.glb` (Bytes / KB) | Vértices / Triángulos LOD | Reducción STL → High / LOD |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Peón** (`p`) | 2,149,284 B (2.05 MB) | 42,984 | 207,468 B (202.6 KB) | 5,564 v / 12,180 tris | 78,868 B (77.0 KB) | 2,047 v / 4,814 tris | -90.35% / -96.33% |
| **Torre** (`r`) | 3,067,884 B (2.93 MB) | 61,356 | 98,124 B (95.8 KB) | 2,487 v / 6,264 tris | 39,232 B (38.3 KB) | 955 v / 2,576 tris | -96.80% / -98.72% |
| **Caballo** (`n`) | 3,408,584 B (3.25 MB) | 68,170 | 135,124 B (132.0 KB) | 3,455 v / 8,558 tris | 45,204 B (44.1 KB) | 1,068 v / 3,118 tris | -96.04% / -98.67% |
| **Alfil** (`b`) | 2,142,984 B (2.04 MB) | 42,858 | 91,620 B (89.5 KB) | 2,340 v / 5,768 tris | 33,328 B (32.5 KB) | 780 v / 2,292 tris | -95.72% / -98.44% |
| **Reina** (`q`) | 2,252,184 B (2.15 MB) | 45,042 | 100,036 B (97.7 KB) | 2,580 v / 6,208 tris | 37,692 B (36.8 KB) | 904 v / 2,520 tris | -95.56% / -98.33% |
| **Rey** (`k`) | 74,226,984 B (70.79 MB) | 1,484,538 | 188,884 B (184.5 KB) | 3,578 v / 17,024 tris | 47,972 B (46.8 KB) | 784 v / 4,714 tris | -99.75% / -99.94% |
| **TOTAL** | **87,247,904 B (83.21 MB)** | **1,744,948** | **821,256 B (802.0 KB)** | **20,004 v / 56,002 tris** | **282,296 B (275.7 KB)** | **6,538 v / 20,034 tris** | **-99.06% / -99.68%** |

<a id="25-pipeline-de-optimizacion-scriptsoptimize-modelsmjs"></a>
### 2.5 Pipeline de Optimización (`scripts/optimize-models.mjs`)

El script `scripts/optimize-models.mjs` (`npm run optimize:models`) implementa un compilador geométrico autónomo en Node.js puro (sin dependencias nativas externas) que transforma los 83.21 MB de archivos STL en mallas GLB listas para GPU en cuatro fases:

1. **Decodificación Binary STL y cambio de base (`parseBinarySTL`):** Valida que el tamaño del buffer coincida con `84 + triCount * 50`, descarta las normales planas del STL y transforma cada vértice de Z-up a Y-up mediante `(x, y, z) = (sx, sz, -sy)`, calculando simultáneamente la caja envolvente (`bounds`).
2. **Decimación espacial `O(N)` por agrupación de vértices (`decimateAndIndex`):** Normaliza las coordenadas al cubo unitario respecto a la dimensión máxima, centra X/Z y apoya la base en `minY = 0`. Cuantiza el espacio en una rejilla tridimensional (`gridResolution = 62` para `rey`, `54` para el resto en High; `gridResolution = 28` para todos los LOD). Todos los vértices que caen en la misma celda se fusionan en un único índice promediando sus posiciones exactas (`sumX / count`), y los triángulos colapsados (`i0 === i1 || i1 === i2 || i2 === i0`) se descartan.
3. **Recálculo de normales suaves:** Calcula el producto cruzado de las aristas de cada triángulo sobreviviente (`u × v`) —cuya magnitud es proporcional al área del triángulo—, acumula la contribución en sus tres vértices y normaliza cada vector resultante.
4. **Empaquetado binario glTF 2.0 (`buildGlbBuffer`):** Alinea a múltiplos de 4 bytes (`padTo4`) los buffers de `positions`, `normals` e `indices`, genera el descriptor JSON glTF 2.0 (`generator: "harry-potter-3d-chess-optimizer"`) rellenado con espacios `0x20` y escribe la cabecera GLB (`magic: 0x46546c67`, `version: 2`) seguida de los chunks `JSON` (`0x4e4f534a`) y `BIN\0` (`0x004e4942`).

<a id="26-carga-progresiva-normalizacion-y-coordenadas-del-tablero"></a>
### 2.6 Carga Progresiva, Normalización y Coordenadas del Tablero

**Flujo de carga en `ChessPieceManager.loadModelsProgressive(preferLowLod)`:**
- Recorre secuencialmente `['p', 'r', 'n', 'b', 'q', 'k']`.
- Para cada tipo, intenta cargar primero `/models/optimized/${name}.lod.glb` y luego `/models/optimized/${name}.glb` mediante `GLTFLoader.loadAsync`.
- Solo si ambos archivos GLB fallasen, intenta cargar `/models/${name}.stl` con `STLLoader.loadAsync` aplicando `rotateFromZUp = true` (`geo.rotateX(-Math.PI / 2)`).
- Cada geometría pasa por `normalizeGeometry(geo, type, rotateFromZUp)`, que escala uniformemente la pieza según su altura canónica en unidades del tablero (`PIECE_TARGET_HEIGHTS`):
  - Peón (`p`): `0.78` · Torre (`r`): `0.92` · Caballo (`n`): `0.94` · Alfil (`b`): `0.96` · Reina (`q`): `1.12` · Rey (`k`): `1.20`.
- A continuación traslada la geometría con `geo.translate(-center.x, -minY, -center.z)` para garantizar que el eje vertical pase por el centro geométrico y la suela descanse exactamente en `y = 0`.
- Al completarse cada pieza, emite el porcentaje (`17%` → `100%`) a la píldora de carga de `TableroJuego.vue` y ejecuta `refreshMeshGeometriesForType(type)`, sustituyendo en caliente la geometría `LatheGeometry` de las piezas en pantalla sin reiniciar la partida.

**Conversión entre notación algebraica y espacio 3D (`ChessBoardManager.ts`):**
- Cada casilla mide `1.0 × 1.0` unidades en el plano `XZ`, con el centro del tablero en `(0, 0, 0)`.
- `squareToWorld(sq)`:
  - Columnas `a`..`h` (`f = 0..7`) → `x = f - 3.5` (desde `a = -3.5` hasta `h = +3.5`).
  - Filas `1`..`8` (`r = 0..7`) → `z = 3.5 - r` (fila `1` blanca en `z = +3.5`, fila `8` negra en `z = -3.5`).
- `worldToSquare(x, z)`: operación inversa `f = Math.round(x + 3.5)`, `r = Math.round(3.5 - z)`, validando rango `[0, 7]`.

<a id="27-materiales-pbr-skins-shader-glsl-holografico-luces-y-sombras"></a>
### 2.7 Materiales PBR, Skins, Shader GLSL Holográfico, Luces y Sombras

**Materiales y estilos de piezas (`PIECE_SKINS` en `SettingsManager.ts`):**
- En modo físico estándar, `ChessPieceManager` crea materiales compartidos `THREE.MeshPhysicalMaterial` con barniz `clearcoat: 0.9` (o `0` en calidad `low` / `performanceMode`), configurando `color`, `emissive`, `metalness` y `roughness` diferenciados para piezas blancas, piezas negras y piezas seleccionadas:
  1. `imperial_ivory` (*Marfil Imperial y Ébano* — desbloqueado por defecto).
  2. `obsidian_gold` (*Alabastro y Obsidiana Dorada* — desbloqueado con logro `pawn_ascension`).
  3. `gryffindor_ruby` (*Oro y Rubí de Gryffindor* — desbloqueado con logro `checkmate_artist`).
  4. `emerald_slytherin` (*Plata y Esmeralda de Slytherin* — desbloqueado con logro `puzzle_solver_5`).
  5. `hologram_arcane` (*Holograma Arcano GLSL* — desbloqueado con logro `beat_expert_ai`).
- **Shader GLSL Holográfico (`app/composables/useHologramShader.ts`):** Cuando se selecciona `hologram_arcane` o se activa `holographicMode`, `ChessPieceManager` sustituye los materiales PBR por un `THREE.ShaderMaterial` personalizado con mezcla aditiva (`THREE.AdditiveBlending`, `transparent: true`, `depthWrite: false`, `DoubleSide`):
  - *Vertex Shader:* Calcula la normal en espacio vista (`vNormal`) y la posición en espacio mundo (`vWorldPosition`).
  - *Fragment Shader:* Calcula el término de borde **Fresnel** `pow(1.0 - abs(dot(viewDirection, vNormal)), 2.2)`, ondas horizontales de escaneo animadas con `uTime` (`sin(vWorldPosition.y * 14.0 - uTime * 4.5)`) y rejilla fina en X; si `uSelected > 0.5`, conmuta el color base a verde esmeralda energético `vec3(0.05, 1.0, 0.72)`.

**Texturas (`ChessBoardManager.createCoordinateTile`):**
- Las 32 placas de coordenadas (`A`–`H` arriba/abajo y `1`–`8` izquierda/derecha) se generan dinámicamente en `<canvas>` 2D de `128 × 128` píxeles (fondo `#3b2818`, borde dorado `#d97706`, tipografía `bold 68px Georgia, serif` en `#fde68a`) y se almacenan en `coordTextureCache` y `coordMaterialCache`, de modo que solo existen **16 `THREE.CanvasTexture`** únicas en VRAM para las 32 mallas.

**Iluminación y sombras (`ThreeSceneManager.ts`):**
- Esquema de **5 luces simultáneas** cuyos colores e intensidades se reconfiguran por escenario y hora del día:
  1. `ambientLight` (`THREE.AmbientLight`): iluminación global base.
  2. `hemiLight` (`THREE.HemisphereLight(0xfef3c7, 0x0f172a, 0.65)`): gradiente cielo cálido / suelo nocturno.
  3. `mainLight` (`THREE.DirectionalLight` en `(6.5, 15, 9)`): luz clave proyectando sombras suaves `THREE.PCFSoftShadowMap` con frustum ortográfico ajustado al tablero (`left/bottom = -8`, `right/top = 8`, `near = 2`, `far = 36`, `bias = -0.0005`) y resolución `1024²` (`medium`), `2048²` (`high`) o `4096²` (`ultra`).
  4. `rimLight` (`THREE.DirectionalLight` en `(-7.5, 10, -8.5)`): contraluz para recortar siluetas oscuras sobre casillas oscuras.
  5. `accentLight` (`THREE.PointLight` en `(0, 6.2, 0)`, alcance `24`): luz cenital mágica cuya intensidad pulsa suavemente (`Math.sin(elapsed * 5.2) * 0.12`).

<a id="28-gestion-de-memoria-grafica-y-sincronizacion-logica"></a>
### 2.8 Gestión de Memoria Gráfica y Sincronización Lógica

- **Instanciación de recursos compartidos:** Aunque haya 32 piezas en el tablero, solo existen **6 `BufferGeometry`** activas de piezas en memoria, **1 `CylinderGeometry`** de pedestal, **1 `TorusGeometry`** de anillo y **8 materiales** compartidos en `ChessPieceManager`. En `ChessBoardManager`, las 64 casillas comparten **1 única `BoxGeometry(1, 0.14, 1)`**, y los indicadores legales comparten **2 `RingGeometry`** y **3 `MeshBasicMaterial`**.
- **Sincronización incremental tipo *diff* (`ChessPieceManager.syncBoardPieces`):** En lugar de destruir y recrear las 32 piezas tras cada movimiento, compara el estado actual de `pieceHolders` contra `engine.getBoardPieces()`: conserva intactos los `THREE.Group` que no cambiaron de casilla/tipo/color, retira únicamente las piezas capturadas o desplazadas y crea solo las piezas nuevas.
- **Liberación explícita de VRAM (`.dispose()`):**
  - Al reemplazar geometrías procedurales por GLB (`replaceCachedGeometry`), se invoca inmediatamente `old.dispose()`.
  - Al cambiar de calidad gráfica, escenario, clima, skin o flecha de pista, se liberan explícitamente las geometrías, materiales, texturas y `mainLight.shadow.map` previos antes de asignar los nuevos.
  - Al desmontar `TableroJuego.vue`, se ejecuta la cadena completa de `dispose()` en `AnimationManager`, `ChessPieceManager`, `ChessBoardManager`, `CameraController` y `ThreeSceneManager`.

<a id="29-tabla-maestra-de-modelos-3d-y-recursos-visuales"></a>
### 2.9 Tabla Maestra de Modelos 3D y Recursos Visuales

| Modelo o recurso | Ruta | Formato | Función | Módulo que lo utiliza |
| :--- | :--- | :---: | :--- | :--- |
| Peón (Alta calidad) | `public/models/optimized/peon.glb` | GLB (glTF 2.0) | Malla 3D principal del peón (`p`, 12,180 tris) en calidad Alta/Ultra | `app/core/ChessPieceManager.ts` |
| Peón (LOD ligero) | `public/models/optimized/peon.lod.glb` | GLB (glTF 2.0) | Malla 3D reducida del peón (`p`, 4,814 tris) en calidad Baja/Media/Rendimiento | `app/core/ChessPieceManager.ts` |
| Peón (Original CAD) | `public/models/peon.stl` | Binary STL | Fuente maestra para `optimize-models.mjs` y fallback 3D si falta el GLB | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Torre (Alta calidad) | `public/models/optimized/torre.glb` | GLB (glTF 2.0) | Malla 3D principal de la torre (`r`, 6,264 tris) en calidad Alta/Ultra | `app/core/ChessPieceManager.ts` |
| Torre (LOD ligero) | `public/models/optimized/torre.lod.glb` | GLB (glTF 2.0) | Malla 3D reducida de la torre (`r`, 2,576 tris) en calidad Baja/Media/Rendimiento | `app/core/ChessPieceManager.ts` |
| Torre (Original CAD) | `public/models/torre.stl` | Binary STL | Fuente maestra para `optimize-models.mjs` y fallback 3D si falta el GLB | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Caballo (Alta calidad) | `public/models/optimized/caballo.glb` | GLB (glTF 2.0) | Malla 3D principal del caballo (`n`, 8,558 tris) en calidad Alta/Ultra | `app/core/ChessPieceManager.ts` |
| Caballo (LOD ligero) | `public/models/optimized/caballo.lod.glb` | GLB (glTF 2.0) | Malla 3D reducida del caballo (`n`, 3,118 tris) en calidad Baja/Media/Rendimiento | `app/core/ChessPieceManager.ts` |
| Caballo (Original CAD) | `public/models/caballo.stl` | Binary STL | Fuente maestra para `optimize-models.mjs` y fallback 3D si falta el GLB | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Alfil (Alta calidad) | `public/models/optimized/alfil.glb` | GLB (glTF 2.0) | Malla 3D principal del alfil (`b`, 5,768 tris) en calidad Alta/Ultra | `app/core/ChessPieceManager.ts` |
| Alfil (LOD ligero) | `public/models/optimized/alfil.lod.glb` | GLB (glTF 2.0) | Malla 3D reducida del alfil (`b`, 2,292 tris) en calidad Baja/Media/Rendimiento | `app/core/ChessPieceManager.ts` |
| Alfil (Original CAD) | `public/models/alfil.stl` | Binary STL | Fuente maestra para `optimize-models.mjs` y fallback 3D si falta el GLB | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Reina (Alta calidad) | `public/models/optimized/reina.glb` | GLB (glTF 2.0) | Malla 3D principal de la dama (`q`, 6,208 tris) en calidad Alta/Ultra | `app/core/ChessPieceManager.ts` |
| Reina (LOD ligero) | `public/models/optimized/reina.lod.glb` | GLB (glTF 2.0) | Malla 3D reducida de la dama (`q`, 2,520 tris) en calidad Baja/Media/Rendimiento | `app/core/ChessPieceManager.ts` |
| Reina (Original CAD) | `public/models/reina.stl` | Binary STL | Fuente maestra para `optimize-models.mjs` y fallback 3D si falta el GLB | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Rey (Alta calidad) | `public/models/optimized/rey.glb` | GLB (glTF 2.0) | Malla 3D principal del rey (`k`, 17,024 tris) en calidad Alta/Ultra | `app/core/ChessPieceManager.ts` |
| Rey (LOD ligero) | `public/models/optimized/rey.lod.glb` | GLB (glTF 2.0) | Malla 3D reducida del rey (`k`, 4,714 tris) en calidad Baja/Media/Rendimiento | `app/core/ChessPieceManager.ts` |
| Rey (Original CAD) | `public/models/rey.stl` | Binary STL | Fuente maestra original (70.79 MB, 1.48M tris) para `optimize-models.mjs` y fallback | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Piezas procedurales iniciales | *(En memoria)* | `THREE.LatheGeometry` | Geometrías torneadas de 20 segmentos para renderizado instantáneo sin bloqueo | `app/core/ChessPieceManager.ts` |
| Props 3D de Hogwarts | *(En memoria)* | `Cylinder` / `Sphere` / `Cone` / `Torus` | Velas flotantes, columnas con orbes, monolitos rúnicos y anillo astral por escenario | `app/core/ThreeSceneManager.ts` |
| Shader Holograma Arcano | *(En memoria)* | GLSL (`ShaderMaterial`) | Efecto Fresnel + líneas de escaneo animadas para el estilo `hologram_arcane` | `app/composables/useHologramShader.ts`, `app/core/ChessPieceManager.ts` |
| Placas de coordenadas A-H / 1-8 | *(En memoria)* | `THREE.CanvasTexture` | 16 texturas 128×128 cacheadas aplicadas sobre 32 planos perimetrales | `app/core/ChessBoardManager.ts` |
| Fondo Gran Comedor | `public/gran_comedor.webp` | WebP | Fondo ambiental para el escenario `great_hall` y telón *Ken Burns* del menú | `app/core/SettingsManager.ts`, `TableroJuego.vue`, `MainMenuModal.vue` |
| Fondo Castillo de Hogwarts | `public/castillo.webp` | WebP | Fondo ambiental para `chamber_of_secrets` y `wizard_chess_hall` | `app/core/SettingsManager.ts`, `TableroJuego.vue`, `MainMenuModal.vue` |
| Fondo Casa de Hagrid / Bosque | `public/casa_de_hagrid.webp` | WebP | Fondo ambiental para el escenario `forbidden_forest` | `app/core/SettingsManager.ts`, `TableroJuego.vue`, `MainMenuModal.vue` |

---

<a id="3-arquitectura-threejs-renderizado-y-animaciones-gsap"></a>

## 3. Arquitectura Three.js, Renderizado y Animaciones GSAP

<a id="31-inicializacion-de-threescenemanager-y-webglrenderer"></a>
### 3.1 Inicialización de `ThreeSceneManager` y `WebGLRenderer`

`ThreeSceneManager` (`app/core/ThreeSceneManager.ts`) encapsula la escena raíz `THREE.Scene`, la niebla exponencial `THREE.FogExp2` y el renderizador `THREE.WebGLRenderer`:

- **Parámetros del Renderer:** `alpha: true` (permite ver el fondo `.webp` / gradiente CSS del escenario o la cámara real del dispositivo en sesiones WebXR AR), `antialias` gobernado por el perfil de calidad, `powerPreference: 'low-power'` en Modo Rendimiento o `'high-performance'` en modo estándar.
- **Pipeline de color:** `toneMapping = THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.15` (ajustado dinámicamente entre `1.08` y `1.26` según el ciclo horario) y `outputColorSpace = THREE.SRGBColorSpace`.
- **Adaptación de ventana:** Escucha tanto `window.addEventListener('resize')` como un `ResizeObserver` sobre el contenedor DOM para recalcular dimensiones y relación de aspecto de la cámara sin deformación.
- **Bucle compatible con WebXR:** Utiliza `renderer.setAnimationLoop((_time, xrFrame) => { ... })` en lugar de `requestAnimationFrame` manual, lo cual es obligatorio para que WebXR tome el control del refresco estereoscópico/AR en dispositivos móviles y visores, limitando `delta = Math.min(clock.getDelta(), 0.1)` para evitar saltos físicos al cambiar de pestaña.

<a id="32-escenarios-particulas-climaticas-y-ciclo-horario"></a>
### 3.2 Escenarios, Partículas Climáticas y Ciclo Horario

- **5 Escenarios (`SCENARIOS` en `SettingsManager.ts`):** Cada escenario define paleta de niebla, 4 colores/intensidades de luz, 4 colores del tablero (`boardLightSquare`, `boardDarkSquare`, `boardFrameColor`, `boardTrimColor`), clima y hora predeterminados, acorde musical (`ambientChord` en Hz para `AudioManager`) y props 3D propios.
- **Sistema de clima (`ThreeSceneManager.applyWeather` y `animateWeather`):** Construye un sistema `THREE.Points` dentro de un volumen de `28 × 17 × 28` unidades cuyo conteo base (`1000` gotas en `rain`, `850` copos en `snow`, `420` partículas en `embers` y `fireflies`) se escala por `quality.particleMultiplier` (mínimo `80`). En cada fotograma actualiza el `Float32Array` del atributo `position`: caída vertical rápida en lluvia (`-9.5 * delta`), caída con deriva sinusoidal en nieve (`-1.45 * delta`), ascenso térmico con mezcla aditiva en brasas (`+1.15 * delta`) y vuelo orgánico bidimensional en luciérnagas.
- **Modo Transparencia AR (`setArTransparencyMode`):** Al entrar en una sesión WebXR activa, oculta `scenarioPropsGroup`, oculta `weatherParticles` y anula `scene.fog = null` para que únicamente el tablero y las piezas se superpongan limpiamente sobre la mesa física del usuario.

<a id="33-camara-y-controles-cameracontroller"></a>
### 3.3 Cámara y Controles (`CameraController`)

`CameraController` (`app/core/CameraController.ts`) administra una `THREE.PerspectiveCamera(42, aspect, 0.1, 140)` acoplada a `OrbitControls`:

- **Restricciones orbitales:** `enableDamping = true` (`dampingFactor = 0.08`), `minDistance = 4.2`, `maxDistance = 24` (`28` en cámara `free`), `minPolarAngle = 0.05` y `maxPolarAngle = Math.PI / 2.08` (impide que la cámara atraviese el suelo por debajo del tablero).
- **6 Perspectivas (`CAMERA_PRESETS`):**
  1. `classic` (`[0, 7.8, 9.2]` → `[0, 0, 0]`): vista isométrica de jugador.
  2. `top` (`[0, 13.8, 0.25]` → `[0, 0, 0]`): vista cenital 2D/3D.
  3. `cinematic` (`[7.6, 5.2, 7.6]` → `[0, 0.4, 0]`): paneo orbital autónomo continuo en `update(deltaSeconds)` usando interpolación `lerp`.
  4. `side` (`[11.2, 6.4, 0]` → `[0, 0.2, 0]`): plano lateral de arbitraje.
  5. `free` (`[-6.5, 8.6, 8.2]` → `[0, 0, 0]`): exploración libre ampliada.
  6. `follow` (`[0, 6.2, 7.4]` → `[0, 0.25, 0]`): reencuadra suavemente con GSAP sobre la casilla de destino tras cada jugada (`focusOnWorldPoint`).
- **Inversión de bando (`setSide` / `flipSide`):** Multiplica por `-1` las componentes `X` y `Z` de la cámara cuando el jugador juega con Negras (`perspectiveSide === 'b'`), animando simultáneamente `camera.position` y `controls.target` durante `0.85 s` (`0.01 s` si `reducedMotion` está activo).

<a id="34-construccion-del-tablero-y-raycasting-chessboardmanager"></a>
### 3.4 Construcción del Tablero y Raycasting (`ChessBoardManager`)

`ChessBoardManager` (`app/core/ChessBoardManager.ts`) elimina por completo el parpadeo por *Z-fighting* combinando separación geométrica en el eje `Y` y desplazamiento de profundidad en GPU (`polygonOffset`):

| Elemento del Tablero | Geometría | Posición `Y` | Prevención de Z-Fighting |
| :--- | :--- | :---: | :--- |
| Marco exterior (`frameMesh`) | `BoxGeometry(9.6, 0.22, 9.6)` | `-0.19` | `polygonOffsetFactor: 2, polygonOffsetUnits: 2` |
| Filete dorado (`goldTrimMesh`) | `BoxGeometry(8.24, 0.14, 8.24)` | `-0.065` | `polygonOffsetFactor: 1, polygonOffsetUnits: 1` |
| 64 Casillas (`squareMeshes`) | `BoxGeometry(1, 0.14, 1)` | `+0.02` (cara sup. `+0.09`) | Separación física sobre el marco |
| 32 Coordenadas (`coordGroup`) | `PlaneGeometry(0.54, 0.54)` | `+0.095` | Elevadas sobre el marco exterior (`±4.42`) |
| Anillos de jugadas legales | `RingGeometry` | `+0.098` | `+0.008` sobre la cara superior de la casilla |
| Anillo rojo de jaque al rey | `RingGeometry(0.36, 0.46, 32)` | `+0.100` | `+0.010` sobre la casilla |
| Flecha 3D de pista (`hintArrowGroup`) | `BoxGeometry` + `ConeGeometry` | `+0.120` | `+0.030` sobre la casilla |

**Código cromático de resaltado táctico (`updateHighlights`):**
- Rey en jaque: Rojo intenso (`0xdc2626`, emisión `0x991b1b`) + anillo exterior rojo.
- Casilla seleccionada: Verde esmeralda (`0x10b981`).
- Destino de captura (incluyendo *en passant*): Naranja (`0xf97316`) + anillo ancho (`0.36–0.46`).
- Destino legal silencioso: Azul cielo (`0x38bdf8`) + anillo central (`0.14–0.23`).
- Pista IA / Entrenador (`hintFrom` / `hintTo`): Púrpura (`0xa855f7`) + flecha tridimensional orientada con `Math.atan2(-dx, -dz)`.
- Cursor sobre casilla (`hoveredSquare`): Ámbar (`0xfbbf24`).
- Última jugada ejecutada (`lastMoveFrom` / `lastMoveTo`): Destello cálido sutil.

**Interacción y Raycasting:**
- `getSquareAtNDC(ndcX, ndcY, camera)` reutiliza instancias preasignadas de `THREE.Raycaster` y `THREE.Vector2` intersectando únicamente las 64 mallas de `squareMeshList` (`recursive = false`), evitando asignaciones en el recolector de basura durante `pointermove` o el bucle de 60 FPS de MediaPipe.
- `getWorldPointOnDragPlane(ndcX, ndcY, camera)` proyecta el rayo contra un plano horizontal matemático `y = 0.75` (`new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.75)`) para arrastrar piezas en el aire con la mano.
- En `TableroJuego.vue`, `onPointerUp` mide el desplazamiento del puntero desde `onPointerDown` (`Math.hypot(dx, dy)`): si supera `8 px`, interpreta el gesto como rotación de cámara en `OrbitControls` y cancela el clic sobre la casilla.

<a id="35-sistema-de-animaciones-y-particulas-con-gsap-animationmanager"></a>
### 3.5 Sistema de Animaciones y Partículas con GSAP (`AnimationManager`)

`AnimationManager` (`app/core/AnimationManager.ts`) traduce cada `MoveRecord` validado en una coreografía `gsap.timeline` cuya duración base se divide por `animationSpeed` (`0.4x`–`2.0x`) o se colapsa a `0.04 s` si `reducedMotion === true`:

- **Entrada inicial (`animateBoardEntrance`):** Las 32 piezas descienden escalonadamente desde `y = 1.85..2.33` hasta `y = 0.09` con curva `bounce.out`.
- **Desplazamiento parabólico:** Todas las piezas interpolan `(x, z)` con `power2.inOut` mientras describen un arco vertical (`power2.out` al subir, `power2.in` al aterrizar). El caballo (`piece === 'n'`) salta más alto (`y = 1.45`, duración base `0.44 s`) para salvar piezas intermedias; las capturas suben a `y = 0.72` y los movimientos tranquilos a `y = 0.36` (`0.34 s`).
- **Capturas normales y al paso (*En Passant*):** Si `move.isEnPassant` es verdadero, calcula la casilla real del peón capturado (`${move.to[0]}${move.from[1]}`). Al `55%` del vuelo de la pieza atacante, la pieza capturada se eleva a `y = 1.55`, se encoge a escala `0.01`, detona 56 partículas naranjas (`0xf97316`) y se elimina del `boardGroup`.
- **Enroque corto y largo:** Reasigna y anima simultáneamente la torre correspondiente (`h1→f1`, `a1→d1`, `h8→f8` o `a8→d8`) con salto parabólico a `y = 0.62` y estela dorada.
- **Promoción y Jaque Mate:** Al aterrizar un peón coronado, `promotePieceVisual` cambia su geometría en vivo, aplica un rebote elástico `elastic.out(1, 0.5)` y lanza 52 partículas doradas. Si la jugada es jaque mate, lanza una doble explosión mágica de `90 + 70` partículas con física gravitatoria (`vel.y -= 4.2 * delta`) y desvanecimiento progresivo de opacidad durante `0.85 s`.

<a id="36-perfiles-de-calidad-grafica-y-optimizacion-de-rendimiento"></a>
### 3.6 Perfiles de Calidad Gráfica y Optimización de Rendimiento

Configurados en `QUALITY_PROFILES` (`app/core/SettingsManager.ts`):

| Parámetro Técnico | `low` (y `performanceMode`) | `medium` | `high` *(por defecto)* | `ultra` |
| :--- | :---: | :---: | :---: | :---: |
| `pixelRatioMax` | `1.0` | `1.5` | `2.0` | `2.0` |
| `shadowsEnabled` | `false` | `true` | `true` | `true` |
| `shadowMapSize` | `512` | `1024 × 1024` | `2048 × 2048` | `4096 × 4096` |
| `antialias` | `false` | `true` | `true` | `true` |
| `useLowPolyLod` (`.lod.glb`) | `true` (20k tris total) | `true` (20k tris total) | `false` (56k tris total) | `false` (56k tris total) |
| `clearcoatEnabled` | `false` | `true` | `true` | `true` |
| `particleMultiplier` | `0.20x` | `0.55x` | `1.00x` | `1.40x` |
| `ambientPropsDensity` | `0.25x` | `0.60x` | `1.00x` | `1.30x` |

<a id="37-ciclo-de-renderizado-e-interaccion-con-el-motor-de-ajedrez"></a>
### 3.7 Ciclo de Renderizado e Interacción con el Motor de Ajedrez

```mermaid
sequenceDiagram
    autonumber
    actor User as "Jugador (Ratón / Táctil / Gestos / XR)"
    participant Canvas as "TableroJuego.vue + ChessBoardManager"
    participant GM as "GameManager"
    participant CE as "ChessEngine (chess.js)"
    participant Anim as "AnimationManager (GSAP)"
    participant PM as "ChessPieceManager"
    participant Loop as "ThreeSceneManager.setAnimationLoop"

    User->>Canvas: Clic / Drop gestual / Rayo XR
    Canvas->>Canvas: Raycast sobre 64 casillas -> casilla algebraica (ej. "e4")
    Canvas->>GM: selectSquare("e4") / attemptMove("e2", "e4")
    GM->>CE: makeMove({ from: "e2", to: "e4" })
    CE-->>GM: { ok: true, move: MoveRecord }
    GM->>Canvas: updateHighlights() + focusCameraOnSquare("e4")
    GM->>Anim: visuals.animateMove(move, onAnimFinished)
    Anim->>PM: reassignPieceSquare("e2", "e4") / detachPieceAt(...)
    loop "Cada fotograma WebGL / WebXR (~60-120 FPS)"
        Loop->>Loop: animateWeather(delta) + animateScenarioProps(elapsed)
        Loop->>PM: updateHologramTime(delta) (uniform uTime GLSL)
        Loop->>Anim: update(delta) (física de partículas + interpolación GSAP)
        Loop->>Canvas: cameraController.update(delta) + updateArHitTest()
        Loop->>Loop: renderer.render(scene, camera)
    end
    Anim-->>GM: Callback onAnimFinished()
    GM->>PM: syncBoardFromEngine(false) (reconciliación incremental diff)
    GM->>GM: Evaluar fin de partida o solicitar jugada a Stockfish 18 (AIManager)
```

---

<a id="4-arquitectura-de-persistencia-y-mongodb-atlas"></a>

## 4. Arquitectura de Persistencia y MongoDB Atlas

<a id="41-funcion-de-mongodb-atlas-y-resiliencia-offline"></a>
### 4.1 Función de MongoDB Atlas y Resiliencia Offline

**MongoDB Atlas** actúa como el almacén documental persistente en la nube para:
1. **Identidad y seguridad de cuentas (`usuarios`):** Credenciales locales cifradas con `bcrypt`, vínculo con identidad federada de Google (`googleId`, `authProvider`, `avatarUrl`), tokens de recuperación de contraseña hasheados y preferencias sincronizadas entre dispositivos.
2. **Progresión competitiva y cosmética (`usuarios`):** Rating `elo`, experiencia `xp`, `nivel`, estadísticas acumuladas (`victorias`, `derrotas`, `empates`, rachas), catálogo de logros desbloqueados, escenarios y skins desbloqueados y progreso del reto diario.
3. **Historial verificable de partidas (`partidas`):** Registro permanente de duelos finalizados (vs IA, online y locales autenticados), incluyendo movimientos SAN, PGN completo, FEN final, motivo de finalización y variación de ELO (`eloDelta`, `eloAfter`).
4. **Telemetría de entrenamiento táctico (`puzzle_attempts`):** Auditoría de intentos de resolución de puzzles, pistas consumidas y puntos otorgados por usuario.

**Estrategia híbrida sin bloqueo:** Si `MONGODB_URI` no está configurada o el clúster no es alcanzable:
- Los endpoints de lectura/escritura de juego (`GET /api/games`, `POST /api/games`, `GET /api/stats`, `GET /api/historial`) responden `{ status: 'offline' }` con HTTP `200` sin lanzar excepciones fatales, y `StatisticsManager.ts` conmuta automáticamente a `localStorage` (`hp_chess_real_stats_v1`).
- Los endpoints que exigen identidad persistente (`/api/auth/login`, `/api/auth/register`, `/api/auth/google`, `/api/auth/recover`, `requireAuthUser`) devuelven HTTP `503 Service Unavailable` con un mensaje descriptivo claro.
- El servidor `server.js` continúa operando todas las salas multijugador en memoria RAM si la conexión a MongoDB falla en el arranque.

<a id="42-administracion-y-ciclo-de-vida-de-la-conexion-serverutilsdbts"></a>
### 4.2 Administración y Ciclo de Vida de la Conexión (`server/utils/db.ts`)

El archivo `server/utils/db.ts` gestiona la conexión de todo el backend Nuxt Nitro mediante la función asíncrona `ensureDbConnection(explicitUri?: string): Promise<boolean>`:

- **Configuración de la URI y variables de entorno:**
  - Lee `process.env.MONGODB_URI` (también mapeada en `nuxt.config.ts` → `runtimeConfig.mongodbUri`, aunque `db.ts` lee directamente `explicitUri ?? process.env.MONGODB_URI`).
  - Soporta tanto el esquema de semilla DNS de **MongoDB Atlas** (`mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/ajedrez_magico?retryWrites=true&w=majority`) como instancias locales estándar (`mongodb://127.0.0.1:27017/ajedrez_magico`).
- **Parámetros del Pool de Conexiones:**
  | Opción de Mongoose | Valor | Propósito Técnico |
  | :--- | :--- | :--- |
  | `serverSelectionTimeoutMS` | `8000` (8 s) | Falla rápido si la IP del servidor no está autorizada en Atlas o no hay red, evitando bloquear funciones serverless. |
  | `socketTimeoutMS` | `45000` (45 s) | Cierra sockets inactivos o colgados tras 45 segundos. |
  | `maxPoolSize` | `10` | Limita a 10 conexiones simultáneas por instancia Node/Nitro para no saturar el límite de conexiones de clústeres Atlas M0 gratuitos. |
- **Ciclo de vida y reutilización en entornos Serverless:**
  - Mantiene una promesa singleton a nivel de módulo (`connectPromise`).
  - Si `mongoose.connection.readyState === 1` (*connected*), retorna `true` inmediatamente sin abrir nuevas conexiones.
  - Si `readyState === 2` (*connecting*), las peticiones concurrentes aguardan la misma `connectPromise` en vuelo.
  - Si `readyState` es `0` (*disconnected*) o `3` (*disconnecting*), limpia `connectPromise = null` e inicia una reconexión limpia.
- **Manejo de errores, desconexiones y sanitización de credenciales:**
  - `attachConnectionListeners()` registra una sola vez listeners sobre `mongoose.connection.on('disconnected')` y `mongoose.connection.on('error')` que invalidan `connectPromise = null` para que la siguiente petición HTTP reintente automáticamente la conexión.
  - La función `sanitizeDbError(err)` intercepta cualquier mensaje de error antes de enviarlo a `console.error` y reemplaza mediante expresiones regulares cualquier URI `mongodb://...` o `mongodb+srv://...` y cualquier par `//usuario:password@` por `<redacted>`, impidiendo fugas de credenciales en los registros de Vercel o consola.
- **Conexión en `server.js`:** El servidor independiente Socket.io abre su propia conexión `mongoose.connect(mongoUri)` al inicializarse `createChessSocketServer` si `MONGODB_URI` está definida; si falla, emite una advertencia en consola y opera en modo memoria.

<a id="43-base-de-datos-colecciones-y-modelos-mongoose-serverutilsmodelsts"></a>
### 4.3 Base de Datos, Colecciones y Modelos Mongoose (`server/utils/models.ts`)

El nombre de base de datos definido en la configuración del proyecto (`.env.example`) es **`ajedrez_magico`**. En `server/utils/models.ts` se declaran **3 colecciones principales** con `strict: true` y `timestamps: true` (`createdAt`, `updatedAt`), además de **3 subesquemas embebidos** con `{ _id: false }`:

1. **Colección `usuarios` → Modelo `UserModel` (`mongoose.models.User`):** Almacena cuentas, credenciales, perfil federado de Google, progreso ELO/XP, logros embebidos (`UnlockedAchievementSchema`), progreso del reto diario (`DailyProgressSchema`), desbloqueos cosméticos y preferencias.
2. **Colección `partidas` → Modelo `GameModel` (`mongoose.models.Partida`):** Almacena partidas finalizadas. *(Nota: `server.js` define un esquema homólogo `PartidaSchema` sobre la misma colección `'partidas'` con el subconjunto de campos aplicables a salas online).*
3. **Colección `puzzle_attempts` → Modelo `PuzzleAttemptModel` (`mongoose.models.PuzzleAttempt`):** Registra cada intento verificado de resolución de puzzles tácticos por un usuario autenticado.

<a id="44-diccionario-completo-de-campos-tipos-validaciones-e-indices"></a>
### 4.4 Diccionario Completo de Campos, Tipos, Validaciones e Índices

#### A. Modelo `UserModel` — Colección `usuarios` (`timestamps: true, strict: true`)

| Campo | Tipo Mongoose / TS | Obligatorio | Por Defecto | `select` | Validaciones y Restricciones |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `_id` | `ObjectId` | Auto | `new ObjectId()` | `true` | Clave primaria BSON estándar. |
| `username` | `String` | **Sí** | — | `true` | `unique: true`, `trim: true`, `minlength: 3`, `maxlength: 28` (validado además por regex `3–24` chars en `auth.ts`). |
| `email` | `String` | **Sí** | — | `true` | `unique: true`, `lowercase: true`, `trim: true`, `maxlength: 120`. |
| `password` | `String` (hash bcrypt) | **Condicional** | `undefined` | **`false`** | Obligatorio **solo** si `this.isNew && !this.googleId && (!this.authProvider \|\| this.authProvider === 'local')`. Excluido de consultas por defecto. |
| `googleId` | `String` | No | `undefined` | `true` | `trim: true`. Sujeto a **índice único parcial** cuando es de tipo `string`. Sanitizado antes de enviar al cliente. |
| `authProvider` | `String` | No | `'local'` | `true` | `enum: ['local', 'google', 'both']`. |
| `emailVerified` | `Boolean` | No | `false` | `true` | Pasa a `true` al autenticar o vincular con Google. |
| `avatarUrl` | `String \| null` | No | `null` | `true` | `maxlength: 500` (`googleAuth.ts` solo acepta URLs con prefijo `https://`). |
| `elo` | `Number` | No | `1200` | `true` | Rating competitivo del jugador (piso `400` en lógica de actualización). |
| `xp` | `Number` | No | `0` | `true` | Experiencia acumulada total. |
| `nivel` | `Number` | No | `1` | `true` | Nivel calculado por `calculateLevelFromXp(xp)` (`1` a `100`). |
| `victorias` | `Number` | No | `0` | `true` | Contador acumulado de partidas ganadas. |
| `derrotas` | `Number` | No | `0` | `true` | Contador acumulado de partidas perdidas. |
| `empates` | `Number` | No | `0` | `true` | Contador acumulado de tablas. |
| `rachaActual` | `Number` | No | `0` | `true` | Victorias consecutivas vigentes. |
| `mejorRacha` | `Number` | No | `0` | `true` | Máximo histórico de victorias consecutivas. |
| `puzzlesResueltos` | `Number` | No | `0` | `true` | Total de intentos exitosos de puzzles. |
| `puzzlesCompletadosIds` | `[String]` | No | `[]` | `true` | Lista de IDs únicos de puzzles ya superados (evita duplicar recompensa completa de XP). |
| `logros` | `[UnlockedAchievementSchema]` | No | `[]` | `true` | Subdocumentos `{ id: String (req), unlockedAt: Date (default Date.now) }` sin `_id`. |
| `escenariosDesbloqueados` | `[String]` | No | `['great_hall', 'classic_magic']` | `true` | IDs de escenarios habilitados para la cuenta. |
| `skinsDesbloqueados` | `[String]` | No | `['imperial_ivory']` | `true` | IDs de estilos de piezas habilitados para la cuenta. |
| `dailyChallengeProgress` | `DailyProgressSchema` | No | `{ dateKey: '', count: 0, completed: false }` | `true` | Subdocumento sin `_id` que rastrea el reto diario UTC (`YYYY-MM-DD`). |
| `preferencias` | `Schema.Types.Mixed` | No | `{}` | `true` | Objeto filtrado por lista blanca de 22 claves en `PUT /api/auth/profile`. |
| `resetTokenHash` | `String \| null` | No | `null` | **`false`** | Hash SHA-256 hexadecimal del token temporal de recuperación. |
| `resetTokenExpiresAt` | `Date \| null` | No | `null` | **`false`** | Fecha de caducidad (+1 hora) del token de recuperación. |
| `createdAt` / `updatedAt` | `Date` | Auto | `Date.now` | `true` | Generados automáticamente por `timestamps: true`. |

#### B. Modelo `GameModel` — Colección `partidas` (`timestamps: true, strict: true`)

| Campo | Tipo Mongoose / TS | Obligatorio | Por Defecto | Validaciones y Notas |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | `new ObjectId()` | Clave primaria de la partida. |
| `jugadorBlanco` | `String` | **Sí** | — | `trim: true`, `maxlength: 40`. Nombre visible de Blancas. |
| `jugadorNegro` | `String` | **Sí** | — | `trim: true`, `maxlength: 40`. Nombre visible de Negras. |
| `whiteUserId` | `ObjectId \| null` | No | `null` | `ref: 'User'`. *(En `server.js`, `PartidaSchema` lo declara como `String` nullable).* |
| `blackUserId` | `ObjectId \| null` | No | `null` | `ref: 'User'`. *(En `server.js`, `PartidaSchema` lo declara como `String` nullable).* |
| `resultado` | `String` | **Sí** | — | `enum: ['w', 'b', 'draw']`. |
| `motivoFin` | `String \| null` | No | `null` | Ej.: `'checkmate'`, `'stalemate'`, `'resigned'`, `'timeout'`, `'abandoned'`, `'draw_agreement'`. |
| `modo` | `String` | No | `'local'` | `enum: ['bot', 'online', 'local', 'puzzle']` (`'online'` por defecto en `server.js`). |
| `aiProfile` | `String \| null` | No | `null` | Personalidad de Stockfish cuando `modo === 'bot'`. |
| `ritmo` | `String` | No *(Sí en `server.js`)* | `'10+0'` | Formato `"minutos+incremento"` (ej. `"10+0"`, `"5+2"`). |
| `duracionSegundos` | `Number` | No | `0` | Duración real acotada a `[1, 86400]` en `POST /api/games`. |
| `movimientos` | `[String]` | No | `[]` | Lista de jugadas en notación SAN (máximo 400 jugadas en API). |
| `movimientosDetallados` | `[MoveEntrySchema]` | No | `[]` | Subdocumentos `{ san, uci, from, to, color, piece, captured, promotion }` sin `_id`. |
| `pgn` | `String` | No | `''` | Texto PGN completo (máx. 20,000 caracteres, re-verificado con `ChessEngine.loadPgn`). |
| `fenFinal` | `String` | No | `''` | Cadena FEN de la posición final del tablero. |
| `eloAfter` | `Number \| null` | No | `null` | ELO resultante del usuario autenticado tras la partida. |
| `eloDelta` | `Number` | No | `0` | Variación entera de ELO aplicada (`+` / `-`). |
| `fecha` | `Date` | No | `Date.now` | Marca temporal de finalización usada para ordenación cronológica. |
| `createdAt` / `updatedAt` | `Date` | Auto | `Date.now` | Generados por Mongoose en `GameModel`. |

#### C. Modelo `PuzzleAttemptModel` — Colección `puzzle_attempts` (`timestamps: true, strict: true`)

| Campo | Tipo Mongoose / TS | Obligatorio | Por Defecto | Validaciones y Notas |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | `new ObjectId()` | Identificador único del intento. |
| `userId` | `ObjectId` | **Sí** | — | `ref: 'User'`. Usuario autenticado que ejecutó el intento. |
| `puzzleId` | `String` | **Sí** | — | ID del catálogo `VERIFIED_CHESS_PUZZLES` (ej. `'m2_opera_morphy'`). |
| `solved` | `Boolean` | **Sí** | — | Resultado verificado en servidor con `ChessEngine`. |
| `hintsUsed` | `Number` | No | `0` | Cantidad de pistas empleadas (`0–10`). |
| `attempts` | `Number` | No | `1` | Número de intentos realizados en la sesión (`1–50`). |
| `pointsAwarded` | `Number` | No | `0` | Puntos calculados (`max(25, round(rating/10) - hintsUsed * 20)` si fue resuelto). |
| `createdAt` / `updatedAt` | `Date` | Auto | `Date.now` | Auditoría temporal del intento. |

#### D. Resumen de Índices Configurados en MongoDB

| Colección | Definición del Índice | Opciones | Propósito Técnico |
| :--- | :--- | :--- | :--- |
| `usuarios` | `{ username: 1 }` | `unique: true` | Garantiza nombres de mago únicos y búsquedas `O(log N)` en registro. |
| `usuarios` | `{ email: 1 }` | `unique: true` | Garantiza unicidad de correo para login local y vinculación con Google. |
| `usuarios` | `{ googleId: 1 }` | `unique: true`, `partialFilterExpression: { googleId: { $type: 'string' } }` | **Índice único parcial:** impide duplicar un `googleId` permitiendo múltiples usuarios locales donde `googleId` no existe (`undefined`), sin sufrir colisiones de `null` como ocurre con índices `sparse` clásicos. |
| `partidas` | `{ fecha: -1 }` | Estándar | Acelera listados globales recientes (`GET /api/games`, `GET /api/historial`). |
| `partidas` | `{ whiteUserId: 1, fecha: -1 }` | Compuesto | Acelera el historial y cálculo de estadísticas (`GET /api/stats`) cuando el usuario jugó con Blancas. |
| `partidas` | `{ blackUserId: 1, fecha: -1 }` | Compuesto | Acelera el historial y cálculo de estadísticas cuando el usuario jugó con Negras. |

<a id="45-operaciones-crud-y-mapeo-de-endpoints"></a>
### 4.5 Operaciones CRUD y Mapeo de Endpoints

El diseño de persistencia es **append-only para partidas e intentos** y **mutación controlada para perfiles** (no existen endpoints públicos `DELETE` para prevenir pérdida o manipulación de historial competitivo):

| Endpoint / Proceso | Modelo(s) | Operaciones Mongoose | Descripción de la Transacción Lógica |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/register` | `UserModel` | `findOne().lean()`, `create()` | Verifica ausencia de duplicados (`email` o `username`) e inserta usuario `authProvider: 'local'` con hash `bcrypt`. |
| `POST /api/auth/login` | `UserModel` | `findOne({ email }).select('+password')` | Recupera explícitamente el hash oculto y verifica contraseña con `bcrypt.compare`. |
| `POST /api/auth/google` | `UserModel` | `findOne({ googleId })`, `findOne({ email }).select('+password')`, `exists()`, `create()`, `save()` | Busca por `googleId`; si no existe, vincula por `email` (`authProvider: 'both'`) o registra usuario nuevo con reintento ante error `E11000`. |
| `GET /api/auth/user` | `UserModel` | `findById(decoded.id)` | Hidrata la sesión activa a partir del JWT y devuelve el perfil saneado + reto diario. |
| `PUT /api/auth/profile` | `UserModel` | `findById()`, `markModified('preferencias')`, `save()` | Aplica lista blanca de 22 claves sobre el campo `Mixed` `preferencias`. |
| `POST /api/auth/recover` | `UserModel` | `findOne().select('+resetTokenHash +resetTokenExpiresAt [+password]')`, `save()` | Guarda hash SHA-256 de recuperación (modo solicitud) o actualiza contraseña y limpia el token (modo restablecimiento). |
| `GET /api/games` | `GameModel`, `UserModel` | `find(filter).sort({ fecha: -1 }).limit(limit).lean()` | Consulta hasta 50 partidas (globales o filtradas por `whiteUserId`/`blackUserId` si `?mine=true`). |
| `POST /api/games` | `GameModel`, `UserModel` | `findById()`, `user.save()`, `GameModel.create()` | Re-verifica PGN con `ChessEngine`, recalcula ELO, XP, nivel, rachas, logros, cosméticos y reto diario del usuario, e inserta el documento en `partidas`. |
| `GET /api/stats` | `GameModel`, `UserModel` | `findById()`, `GameModel.find({ $or: [...] }).sort({ fecha: -1 }).limit(100).lean()` | Agrega las últimas 100 partidas del usuario para construir la curva temporal de ELO (`timeline`), porcentaje de victorias y duración media. |
| `GET /api/historial` | `GameModel` | `find().sort({ fecha: -1 }).limit(20).lean()` | Endpoint legado compatible que devuelve las 20 partidas más recientes. |
| `POST /api/puzzles/attempt` | `PuzzleAttemptModel`, `UserModel` | `findById()`, `PuzzleAttemptModel.create()`, `user.save()` | Verifica la solución UCI con `ChessEngine`, inserta el intento, suma XP (`70%` de puntos en primera resolución, `15 XP` en repeticiones) y evalúa `puzzle_solver_5`. |
| `server.js` (`persistFinishedRoom`) | `Partida` (`partidas`) | `Partida.create()` | Persiste automáticamente desde el servidor WebSocket toda partida online finalizada. |

<a id="46-relacion-entre-usuarios-estadisticas-perfiles-y-progreso"></a>
### 4.6 Relación entre Usuarios, Estadísticas, Perfiles y Progreso

Las relaciones entre entidades combinan **referencias débiles por `ObjectId`** (de `partidas.whiteUserId` / `partidas.blackUserId` y `puzzle_attempts.userId` hacia `usuarios._id`) con **desnormalización intencional de contadores** en el documento `usuarios`:

- Los totales rápidos (`elo`, `xp`, `nivel`, `victorias`, `derrotas`, `empates`, `rachaActual`, `mejorRacha`, `puzzlesResueltos`) viven directamente en `usuarios` para que `GET /api/auth/user` y el encabezado del menú respondan en una única lectura por clave primaria (`findById`).
- La serie histórica detallada (curva SVG de evolución ELO, duración promedio y listado de partidas recientes) se deriva dinámicamente en `GET /api/stats` cruzando `usuarios._id` contra los índices compuestos `{ whiteUserId: 1, fecha: -1 }` y `{ blackUserId: 1, fecha: -1 }` de la colección `partidas`.
- Cada logro otorgado en `user.logros` dispara atómicamente en la misma operación `user.save()` la adición de su `xpReward` y la inserción de su `unlocksScenario` o `unlocksSkin` en `escenariosDesbloqueados` y `skinsDesbloqueados`.

<a id="47-matriz-de-almacenamiento-mongodb-atlas-vs-navegador-vs-memoria-ram"></a>
### 4.7 Matriz de Almacenamiento: MongoDB Atlas vs Navegador vs Memoria RAM

| Dato / Estado | MongoDB Atlas | `localStorage` / `sessionStorage` | Memoria RAM (Servidor / Cliente) |
| :--- | :--- | :--- | :--- |
| Perfil de usuario, ELO, XP, logros y cosméticos | **Sí** (`usuarios`) | Respaldo invitado en `localStorage['hp_chess_real_stats_v1']` | Caché reactiva en `AuthenticationManager` y `StatisticsManager` |
| Preferencias gráficas, audio y calibración gestual | **Sí** (`usuarios.preferencias`) | **Sí** (`localStorage['hp_chess_3d_settings_v2']`) | `SettingsManager` |
| Token JWT de sesión | No (stateless firmado) | Cookie `HttpOnly` `hp_chess_session` + respaldo `localStorage['magical_chess_token']` | `AuthenticationManager.token` |
| Historial de partidas finalizadas | **Sí** (`partidas`) | Hasta 50 partidas locales en `hp_chess_real_stats_v1` | `GameManager` durante la partida activa |
| Intentos y racha del entrenador de puzzles | **Sí** (`puzzle_attempts` + `usuarios`) | `localStorage['hp_chess_trainer_progress_v1']` | `useChessTrainer.ts` |
| Estado de visualización del tutorial inicial | No | `localStorage['hp_chess_tutorial_seen_v1']` | `showTutorial` en `TableroJuego.vue` |
| Token de reconexión a sala multijugador | No | `sessionStorage['hp_chess_mp_session_v1']` | `rooms` (`Map`) en `server.js` |
| Salas online activas, relojes en vivo y colas de matchmaking | No (solo al finalizar) | No | **Exclusivamente en RAM** (`rooms`, `codeToRoomId`, `matchmakingQueues` en `server.js`) |
| Contadores de Rate Limiting | No | No | **Exclusivamente en RAM** (`buckets` en `rateLimit.ts` y `socket.data.rateBucket` en `server.js`) |
| Claves públicas RSA JWKS de Google | No | No | **Exclusivamente en RAM** (`jwksCache` en `googleAuth.ts` según `Cache-Control`) |

<a id="48-diagramas-de-arquitectura-y-flujo-de-datos-con-mongodb-atlas"></a>
### 4.8 Diagramas de Arquitectura y Flujo de Datos con MongoDB Atlas

#### 1. Arquitectura de conexión entre Frontend, Backends y MongoDB Atlas

```mermaid
flowchart LR
    subgraph Client["Navegador del Jugador"]
        VueUI["TableroJuego.vue + Modales"]
        AuthMgr["AuthenticationManager"]
        StatsMgr["StatisticsManager"]
        MpMgr["MultiplayerManager"]
        LocalStore[("localStorage / sessionStorage")]
    end

    subgraph Nitro["Servidor Nuxt Nitro (/api/*)"]
        Endpoints["Endpoints H3 REST"]
        DbUtil["server/utils/db.ts - ensureDbConnection()"]
        Models["server/utils/models.ts - Mongoose Models"]
    end

    subgraph SocketNode["Servidor Tiempo Real (server.js)"]
        IoServer["Express + Socket.io (:3001)"]
        PartidaModel["Modelo Partida (Mongoose)"]
    end

    subgraph Cloud["MongoDB Atlas Cluster"]
        DB[("Base de datos: ajedrez_magico (usuarios, partidas, puzzle_attempts)")]
    end

    VueUI --> AuthMgr
    VueUI --> StatsMgr
    VueUI --> MpMgr
    StatsMgr -.->|"Fallback sin sesión / offline"| LocalStore
    AuthMgr <-->|"HTTPS + Cookie HttpOnly"| Endpoints
    StatsMgr <-->|"HTTPS REST JSON"| Endpoints
    Endpoints --> DbUtil
    Endpoints --> Models
    DbUtil <-->|"mongodb+srv:// (Pool max 10, Timeouts 8s/45s)"| DB
    Models <--> DB
    MpMgr <-->|"WebSocket (WSS/WS)"| IoServer
    IoServer --> PartidaModel
    PartidaModel <-->|"mongodb+srv://"| DB
```

#### 2. Flujo de registro y autenticación contra MongoDB Atlas

```mermaid
sequenceDiagram
    autonumber
    actor Player as "Jugador"
    participant UI as "AuthModal.vue + AuthenticationManager"
    participant API as "Nitro (/api/auth/register | login | google)"
    participant DBConn as "ensureDbConnection (db.ts)"
    participant Users as "MongoDB Atlas (colección usuarios)"

    Player->>UI: Envía credenciales o ID Token de Google
    UI->>API: POST /api/auth/{register|login|google}
    API->>API: enforceRateLimit() + validación de esquema/token
    API->>DBConn: ensureDbConnection()
    alt "Conexión activa (readyState === 1)"
        DBConn-->>API: true (reutiliza pool)
    else "Desconectado"
        DBConn->>Users: mongoose.connect(MONGODB_URI)
        Users-->>DBConn: Conexión establecida
        DBConn-->>API: true
    end
    alt "Registro Local"
        API->>Users: findOne({ $or: [{ email }, { username }] })
        API->>Users: create({ username, email, password: bcrypt(12), authProvider: "local" })
    else "Login Local"
        API->>Users: findOne({ email }).select("+password")
        API->>API: bcrypt.compare(plain, user.password)
    else "Google Sign-In"
        API->>Users: findOne({ googleId }) -> o findOne({ email }).select("+password")
        API->>Users: create() nuevo o save() vinculando authProvider = "both"
    end
    Users-->>API: Documento User
    API->>API: signSessionToken (JWT 7d) + sanitizeUserProfile(user)
    API-->>UI: Set-Cookie hp_chess_session (HttpOnly) + { status: "success", usuario }
```

#### 3. Relaciones entre modelos y colecciones (Diagrama Entidad-Relación)

```mermaid
erDiagram
    USUARIOS ||--o{ PARTIDAS : "juega como blancas (whiteUserId)"
    USUARIOS ||--o{ PARTIDAS : "juega como negras (blackUserId)"
    USUARIOS ||--o{ PUZZLE_ATTEMPTS : "registra intentos (userId)"
    USUARIOS ||--o{ LOGROS_EMBEBIDOS : "contiene array logros"
    USUARIOS ||--|| PROGRESO_DIARIO_EMBEBIDO : "contiene dailyChallengeProgress"
    PARTIDAS ||--o{ MOVIMIENTOS_DETALLADOS : "contiene movimientosDetallados"

    USUARIOS {
        ObjectId _id PK
        string username UK
        string email UK
        string password "select:false (opcional si Google)"
        string googleId UK "índice único parcial ($type:string)"
        string authProvider "local | google | both"
        boolean emailVerified
        string avatarUrl
        number elo
        number xp
        number nivel
        number victorias
        number derrotas
        number empates
        number rachaActual
        number mejorRacha
        number puzzlesResueltos
        string_array puzzlesCompletadosIds
        string_array escenariosDesbloqueados
        string_array skinsDesbloqueados
        mixed preferencias
        string resetTokenHash "select:false"
        date resetTokenExpiresAt "select:false"
        date createdAt
        date updatedAt
    }

    LOGROS_EMBEBIDOS {
        string id
        date unlockedAt
    }

    PROGRESO_DIARIO_EMBEBIDO {
        string dateKey
        number count
        boolean completed
    }

    PARTIDAS {
        ObjectId _id PK
        string jugadorBlanco
        string jugadorNegro
        ObjectId whiteUserId FK
        ObjectId blackUserId FK
        string resultado "w | b | draw"
        string motivoFin
        string modo "bot | online | local | puzzle"
        string aiProfile
        string ritmo
        number duracionSegundos
        string_array movimientos
        string pgn
        string fenFinal
        number eloAfter
        number eloDelta
        date fecha
    }

    MOVIMIENTOS_DETALLADOS {
        string san
        string uci
        string from
        string to
        string color
        string piece
        string captured
        string promotion
    }

    PUZZLE_ATTEMPTS {
        ObjectId _id PK
        ObjectId userId FK
        string puzzleId
        boolean solved
        number hintsUsed
        number attempts
        number pointsAwarded
        date createdAt
    }
```

#### 4. Flujo de lectura y escritura de partidas y estadísticas

```mermaid
sequenceDiagram
    autonumber
    participant GM as "GameManager"
    participant SM as "StatisticsManager"
    participant PostGame as "POST /api/games"
    participant GetStats as "GET /api/stats"
    participant Atlas as "MongoDB Atlas"

    GM->>SM: recordCompletedGame(datosPartida)
    SM->>PostGame: JSON { resultado, modo, pgn, movimientos, playerColor... }
    PostGame->>PostGame: Validar PGN con ChessEngine (verificar enroque/promoción reales)
    PostGame->>Atlas: UserModel.findById(jwt.id)
    Atlas-->>PostGame: Documento Usuario
    PostGame->>PostGame: Recalcular ELO, XP, Nivel, Racha, Logros, Skins/Escenarios y Reto Diario
    PostGame->>Atlas: user.save() (actualiza usuarios)
    PostGame->>Atlas: GameModel.create({...}) (inserta en partidas)
    PostGame-->>SM: { persisted: true, eloDelta, xpGained, newlyUnlocked }
    SM->>GetStats: refreshFromServer() -> GET /api/stats
    GetStats->>Atlas: UserModel.findById() + GameModel.find({ $or: [whiteUserId, blackUserId] }).limit(100)
    Atlas-->>GetStats: Usuario + Últimas 100 partidas
    GetStats-->>SM: Snapshot agregado (winRate, avgDuration, timeline ELO, recentGames)
```

<a id="49-ejemplos-de-documentos-mongodb-datos-ficticios"></a>
### 4.9 Ejemplos de Documentos MongoDB (Datos Ficticios)

> [!NOTE]
> **Datos ficticios de ejemplo:** Todos los identificadores, hashes y correos mostrados a continuación son **ejemplos sintéticos ilustrativos** que representan fielmente la estructura real almacenada por Mongoose en MongoDB Atlas. No corresponden a ningún usuario ni credencial real.

#### Ejemplo 1: Documento en la colección `usuarios` (Cuenta vinculada `both`)

```json
{
  "_id": "665f1a9c4f1c2b0012a8e101",
  "username": "Minerva_McGonagall",
  "email": "minerva.ejemplo@hogwarts-ficticio.edu",
  "password": "$2b$12$EjemploFicticioDeHashBcryptNoReal000000000000000000000",
  "googleId": "109876543210000000000",
  "authProvider": "both",
  "emailVerified": true,
  "avatarUrl": "https://lh3.googleusercontent.com/a/avatar-ficticio-ejemplo",
  "elo": 1348,
  "xp": 745,
  "nivel": 4,
  "victorias": 6,
  "derrotas": 2,
  "empates": 1,
  "rachaActual": 3,
  "mejorRacha": 3,
  "puzzlesResueltos": 5,
  "puzzlesCompletadosIds": [
    "m1_pasillo_mazmorras",
    "m1_beso_dama",
    "m2_opera_morphy",
    "m2_inmortal_anderssen",
    "tac_tenedor_real"
  ],
  "logros": [
    { "id": "first_victory", "unlockedAt": "2026-06-10T18:20:00.000Z" },
    { "id": "checkmate_artist", "unlockedAt": "2026-06-10T18:20:00.000Z" },
    { "id": "win_streak_3", "unlockedAt": "2026-06-12T21:05:14.000Z" },
    { "id": "puzzle_solver_5", "unlockedAt": "2026-06-13T16:40:00.000Z" }
  ],
  "escenariosDesbloqueados": [
    "great_hall",
    "classic_magic",
    "forbidden_forest",
    "chamber_of_secrets"
  ],
  "skinsDesbloqueados": [
    "imperial_ivory",
    "gryffindor_ruby",
    "emerald_slytherin"
  ],
  "dailyChallengeProgress": {
    "dateKey": "2026-06-13",
    "count": 2,
    "completed": true
  },
  "preferencias": {
    "quality": "high",
    "scenario": "chamber_of_secrets",
    "pieceSkin": "emerald_slytherin",
    "weather": "embers",
    "masterVolume": 0.8
  },
  "resetTokenHash": null,
  "resetTokenExpiresAt": null,
  "createdAt": "2026-06-10T17:55:12.000Z",
  "updatedAt": "2026-06-13T16:40:00.000Z"
}
```

#### Ejemplo 2: Documento en la colección `partidas`

```json
{
  "_id": "665f2b104f1c2b0012a8e245",
  "jugadorBlanco": "Minerva_McGonagall",
  "jugadorNegro": "Stockfish (Equilibrado)",
  "whiteUserId": "665f1a9c4f1c2b0012a8e101",
  "blackUserId": null,
  "resultado": "w",
  "motivoFin": "checkmate",
  "modo": "bot",
  "aiProfile": "equilibrado",
  "ritmo": "10+0",
  "duracionSegundos": 312,
  "movimientos": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "O-O", "Nf6", "d3", "d6", "Bg5", "h6", "Bxf6", "Qxf6", "Nc3", "Bg4", "Nd5", "Qd8", "c3", "Ne7", "Nxe5", "Bxd1", "Nf6+", "gxf6", "Bxf7+", "Kf8", "Bh5", "Kg8", "Bf7+", "Kf8", "Ng6#"],
  "movimientosDetallados": [],
  "pgn": "1. e4 e5 2. Nf3 Nc6 ...",
  "fenFinal": "r2q1k1r/ppp1nB2/3p1pNp/2b5/4P3/2PP4/PP3PPP/R2b1RK1 b - - 3 16",
  "eloAfter": 1348,
  "eloDelta": 29,
  "fecha": "2026-06-12T21:05:14.000Z",
  "createdAt": "2026-06-12T21:05:14.000Z",
  "updatedAt": "2026-06-12T21:05:14.000Z"
}
```

#### Ejemplo 3: Documento en la colección `puzzle_attempts`

```json
{
  "_id": "665f30444f1c2b0012a8e310",
  "userId": "665f1a9c4f1c2b0012a8e101",
  "puzzleId": "m2_opera_morphy",
  "solved": true,
  "hintsUsed": 0,
  "attempts": 1,
  "pointsAwarded": 135,
  "createdAt": "2026-06-13T16:40:00.000Z",
  "updatedAt": "2026-06-13T16:40:00.000Z"
}
```

---

<a id="5-sistema-de-autenticacion-sesiones-y-google-identity-services"></a>

## 5. Sistema de Autenticación, Sesiones y Google Identity Services

### 5.1 Distinción Arquitectónica: Autenticación, Autorización y Sesiones

El sistema separa explícitamente las tres responsabilidades de seguridad en módulos diferenciados:

| Dimensión | Definición en el Proyecto | Módulos Responsables | Mecanismo Técnico |
| :--- | :--- | :--- | :--- |
| **Autenticación** *(¿Quién eres?)* | Verificación criptográfica de identidad primaria del usuario al iniciar sesión o registrarse. | `server/utils/auth.ts`, `server/utils/googleAuth.ts`, `/api/auth/login`, `/api/auth/register`, `/api/auth/google` | Comparación `bcrypt` (12 rondas) para cuentas locales o verificación de firma asimétrica **RS256** contra claves **JWKS** oficiales de Google para ID tokens. |
| **Administración de Sesiones** *(¿Cómo se conserva tu estado autenticado?)* | Emisión, transporte, restauración y destrucción del testigo de sesión propio de la aplicación tras autenticar. | `server/utils/session.ts`, `app/core/AuthenticationManager.ts` | JWT **HS256** propio firmado con `JWT_SECRET` (`expiresIn: '7d'`), almacenado en cookie `HttpOnly` (`hp_chess_session`) y respaldado como `Bearer` en `localStorage` (`magical_chess_token`). |
| **Autorización** *(¿Qué tienes permiso para hacer?)* | Control de acceso sobre endpoints, campos modificables y acciones dentro de salas online. | `requireAuthUser`, `getOptionalAuthUser` (`session.ts`), lista blanca en `profile.put.ts`, `getSocketRoleInRoom` (`server.js`) | Rechazo HTTP `401` en rutas privadas, filtrado de las 22 claves permitidas en `preferencias`, verificación de propiedad `whiteUserId`/`blackUserId` y bloqueo de espectadores (`SPECTATOR_READONLY`) o turnos ajenos (`NOT_YOUR_TURN`). |

### 5.2 Métodos de Autenticación Disponibles

1. **Credenciales Locales (Correo y Contraseña):** Registro en `POST /api/auth/register` (usuario de `3–24` caracteres `^[a-zA-Z0-9_áéíóúÁÉÍÓÚñÑ-]{3,24}$`, correo normalizado a minúsculas `<= 120` chars y contraseña de `8–128` chars hasheada con `bcrypt.genSalt(12)`) e inicio de sesión en `POST /api/auth/login`.
2. **Inicio de Sesión Federado con Google (OAuth 2.0 / Google Identity Services):** Flujo basado en **ID Tokens** firmados por Google, sin necesidad de `Client Secret` ni redirecciones de servidor OAuth clásicas.
3. **Recuperación / Establecimiento de Contraseña (`POST /api/auth/recover`):** Flujo de dos pasos mediante token aleatorio de 32 bytes (`crypto.randomBytes(32).toString('hex')`) cuyo hash **SHA-256** (`hashRecoveryToken`) se almacena en `resetTokenHash` con caducidad de 60 minutos (`resetTokenExpiresAt`). Permite además que una cuenta creada originalmente solo con Google (`authProvider: 'google'`) defina una contraseña local y pase a `authProvider: 'both'`.
4. **Modo Invitado Local:** No requiere autenticación; todas las partidas, puzzles y configuraciones son funcionales sin cuenta.

### 5.3 Integración de Google Identity Services en el Frontend

Implementada en `app/components/AuthModal.vue` y `app/core/AuthenticationManager.ts`:

1. **Activación condicional:** `AuthModal.vue` lee `useRuntimeConfig().public.googleClientId` (`NUXT_PUBLIC_GOOGLE_CLIENT_ID`). Si la cadena está vacía, `hasGoogleClientId` evalúa a `false` y el divisor *"o continúa con"* junto con el contenedor del botón no se renderizan, evitando errores en entornos locales sin credenciales de Google Cloud.
2. **Compatibilidad con Popups (COOP):** En `nuxt.config.ts` se define la cabecera global `'Cross-Origin-Opener-Policy': 'same-origin-allow-popups'`, indispensable para que la ventana emergente de `accounts.google.com` pueda comunicarse por `postMessage` con la ventana principal sin ser bloqueada por el aislamiento de origen del navegador.
3. **Carga diferida e idempotente del SDK:** `loadGoogleIdentityScript()` inserta dinámicamente `<script src="https://accounts.google.com/gsi/client" async defer>` en `document.head` únicamente cuando el usuario abre `AuthModal.vue`, reutilizando la instancia si el script ya fue cargado (`dataset.loaded === 'true'`).
4. **Inicialización y renderizado:** Invoca `window.google.accounts.id.initialize({ client_id, callback: handleGoogleCredential, auto_select: false, cancel_on_tap_outside: true })` y dibuja el botón oficial mediante `gsi.renderButton(container, { type: 'standard', theme: 'filled_black', size: 'large', text: activeTab === 'register' ? 'signup_with' : 'signin_with', width })`.
5. **Envío al backend:** Al completarse el consentimiento, Google entrega `response.credential` (el JWT ID token firmado). `AuthModal.vue` invoca `authManager.loginWithGoogle(response.credential)`, que ejecuta `POST /api/auth/google` con `credentials: 'include'`.

### 5.4 Verificación Criptográfica de Tokens (RS256 + JWKS)

El servidor **jamás confía en datos decodificados en el cliente**. `server/utils/googleAuth.ts` verifica cada ID token localmente usando exclusivamente `node:crypto` y `jsonwebtoken`:

1. **Validación estructural previa (`verifyGoogleIdToken`):**
   - Verifica que el servidor tenga configurado el Client ID (`config_error` → HTTP `503` si falta).
   - Comprueba que el token tenga longitud `<= 4096` bytes y exactamente `3` segmentos separados por `.`.
   - Decodifica en Base64URL el encabezado JWT (`decodeJwtHeader`) y exige estrictamente `header.alg === 'RS256'` y presencia de `header.kid`. Esto **bloquea de raíz ataques de confusión de algoritmo** (`alg: 'HS256'` o `alg: 'none'`).
2. **Obtención, conversión y caché de claves JWKS (`fetchGooglePublicKeys`):**
   - Descarga el conjunto oficial de claves públicas RSA de Google desde `https://www.googleapis.com/oauth2/v3/certs` con timeout de `5000 ms` (`AbortSignal.timeout(5000)`).
   - Filtra claves con `kty === 'RSA'`, `use === 'sig'` (si está presente), `alg === 'RS256'` (si está presente), `kid`, módulo `n` y exponente `e`, convirtiendo cada JWK en un `crypto.KeyObject` nativo mediante `crypto.createPublicKey({ key: { kty: 'RSA', n, e }, format: 'jwk' })`.
   - Almacena el mapa `Map<kid, KeyObject>` en memoria (`jwksCache`) respetando la directiva `max-age` de la cabecera HTTP `Cache-Control` devuelta por Google (acotada entre `60 s` y `86400 s`, por defecto `3600 s`).
   - **Deduplicación y anti-tormenta:** Si llegan múltiples inicios de sesión simultáneos con caché fría, comparten la misma promesa `jwksFetchInFlight`. Si llega un `kid` desconocido por rotación reciente de claves de Google, `resolveGooglePublicKey` fuerza un único refresco solo si han transcurrido más de `5000 ms` desde la última descarga.
3. **Verificación de firma y *claims* (`jwt.verify` + `validateGoogleTokenPayload`):**
   - Ejecuta `jwt.verify(token, publicKey, { algorithms: ['RS256'], audience: clientId, issuer: ['https://accounts.google.com', 'accounts.google.com'] })`.
   - Revalida explícitamente en `validateGoogleTokenPayload`:
     - `aud === expectedClientId` (audiencia exacta de esta aplicación).
     - `iss` perteneciente a `ALLOWED_GOOGLE_ISSUERS` (`https://accounts.google.com` o `accounts.google.com`).
     - `exp` numérico finito tal que `exp * 1000 > nowMs`.
     - `email_verified === true` estricto (booleano `true`; rechaza `false` o la cadena `'true'` con código `'unverified_email'` → HTTP `403`).
     - `sub` no vacío y `email` válido conforme a `isValidEmail`.
     - `picture`: solo se acepta si comienza por `https://` (máx. 500 caracteres); cualquier otro esquema (como `http://` o `javascript:`) se descarta convirtiéndolo en `null`.

### 5.5 Vinculación Automática de Cuentas y Resolución de Usuarios

Una vez verificada la identidad `GoogleIdentityProfile` en `server/api/auth/google.post.ts`, se ejecuta el algoritmo de resolución sobre `UserModel`:

1. **Búsqueda por `googleId`:** `UserModel.findOne({ googleId: profile.googleId })`. Si existe, actualiza `emailVerified = true` o completa `avatarUrl` si el usuario aún no tenía avatar, y emite sesión.
2. **Vinculación por correo existente:** Si no existía por `googleId`, busca `UserModel.findOne({ email: profile.email }).select('+password')`:
   - Si la cuenta ya tenía asociado un `googleId` **distinto** al del token, aborta con HTTP `409 Conflict` para impedir secuestro o colisión de identidades federadas.
   - Si era una cuenta local (`password` presente), asigna `user.googleId = profile.googleId`, marca `user.emailVerified = true`, actualiza `user.authProvider = 'both'`, conserva intactos su contraseña, ELO, XP, logros e historial, y guarda el documento (`linkedAccount = true`).
3. **Creación automática de cuenta nueva:** Si el correo tampoco existe:
   - Genera una base de nombre limpio con `buildGoogleUsernameBase(profile.givenName || profile.name, profile.email)` (reemplaza espacios por `_`, filtra caracteres fuera de `USERNAME_REGEX`, recorta a 19 caracteres o usa `'Mago'` como respaldo).
   - `generateUniqueUsername` verifica disponibilidad en BD y, si ya está ocupado, prueba hasta 12 sufijos aleatorios `_${randomInt(1000, 9999)}` o un respaldo `Mago_${randomBytes(4).hex}`.
   - Inserta el usuario con `authProvider: 'google'`, `emailVerified: true`, `avatarUrl: profile.picture` y **sin campo `password`**.
   - **Protección contra condiciones de carrera (`E11000`):** Si dos peticiones idénticas llegan en paralelo y `UserModel.create` lanza código MongoDB `11000`, captura la excepción, recupera el documento recién creado por `$or: [{ googleId }, { email }]` y completa la vinculación o inicio de sesión sin fallar.

### 5.6 Gestión de Sesiones, Cookies e Identificación en Peticiones

- **Emisión (`signSessionToken` + `setAuthSessionCookie`):** Genera un JWT firmado con `JWT_SECRET` cuyo payload contiene únicamente `{ id: String(user._id), username: user.username }` y caducidad `7d`. Se escribe en la cookie `hp_chess_session` con atributos:
  ```ts
  {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7 // 604800 segundos (7 días)
  }
  ```
  El endpoint devuelve además `token` en el cuerpo JSON para que `AuthenticationManager` pueda autenticar el handshake de Socket.io (`socket.auth = { token }`, ya que el servidor Socket.io corre en un puerto u origen distinto como `:3001`).
- **Identificación en cada petición (`extractTokenFromEvent` en `server/utils/session.ts`):**
  1. Inspecciona primero la cabecera `Authorization: Bearer <token>`.
  2. Si no está presente, lee la cookie `HttpOnly` `hp_chess_session`.
  3. Verifica firma y expiración con `verifySessionToken(token)` y comprueba la existencia real de la cuenta en MongoDB mediante `UserModel.findById(decoded.id)`.
- **Cierre de sesión (`POST /api/auth/logout` + `AuthenticationManager.logout`):**
  - El servidor llama a `clearAuthSessionCookie(event)`, que ejecuta `deleteCookie` pasando **exactamente las mismas opciones** (`httpOnly`, `sameSite`, `secure`, `path`) con las que se creó para garantizar su borrado en todos los navegadores.
  - El cliente limpia `localStorage['magical_chess_token']`, anula el token del cliente Socket.io y ejecuta `window.google?.accounts?.id?.disableAutoSelect?.()`.

### 5.7 Manejo de Errores y Medidas de Seguridad en Autenticación

- **Bloqueo de cuentas solo-Google en login por contraseña:** En `POST /api/auth/login`, si el usuario tiene `authProvider: 'google'` y `password` vacío/indefinido (`!user.password`), devuelve el mismo mensaje genérico `401 Correo o contraseña incorrectos` sin intentar `bcrypt.compare`.
- **Anti-enumeración de cuentas:** Tanto `/api/auth/login` (fallo de correo vs fallo de contraseña) como `/api/auth/recover` (correo existente vs inexistente cuando SMTP está activo) devuelven mensajes indistinguibles.
- **Anti-NoSQL Injection:** `validateLoginInput` y `validateRegistrationInput` exigen `typeof raw.email === 'string'` y `typeof raw.password === 'string'` antes de tocar Mongoose, neutralizando payloads `{ "$ne": null }` o `{ "$gt": "" }` (verificado en `tests/auth-stats.test.ts` y `tests/api-e2e.test.ts`).
- **Saneamiento de salida (`sanitizeUserProfile`):** Construye un objeto `UserProfile` explícito propiedad por propiedad, garantizando que `password`, `googleId`, `resetTokenHash` y `resetTokenExpiresAt` jamás se serialicen en respuestas HTTP.

| Endpoint | Método | Rate Limit (por IP) | Propósito | Códigos HTTP Posibles |
| :--- | :---: | :---: | :--- | :--- |
| `/api/auth/register` | `POST` | `10 / 60 s` | Alta de cuenta local + emisión de sesión | `200`, `400`, `405`, `409`, `429`, `500`, `503` |
| `/api/auth/login` | `POST` | `15 / 60 s` | Autenticación local por correo/contraseña | `200`, `401`, `405`, `429`, `500`, `503` |
| `/api/auth/google` | `POST` | `15 / 60 s` | Verificación RS256 de Google, alta/vinculación y sesión | `200`, `400`, `401`, `403`, `409`, `429`, `500`, `503` |
| `/api/auth/logout` | `POST` | — | Eliminación simétrica de cookie `hp_chess_session` | `200` |
| `/api/auth/user` | `GET` | — | Obtención del perfil autenticado y reto diario | `200`, `401`, `405`, `503` |
| `/api/auth/profile` | `PUT` | `30 / 60 s` | Actualización de preferencias con lista blanca | `200`, `400`, `401`, `429`, `503` |
| `/api/auth/recover` | `POST` | `6 / 60 s` | Solicitud de token SHA-256 o cambio de contraseña | `200`, `400`, `429`, `503` |

### 5.8 Diagramas de Secuencia de Registro e Inicio de Sesión

#### A. Flujo de Registro e Inicio de Sesión Local

```mermaid
sequenceDiagram
    autonumber
    actor U as "Jugador"
    participant Modal as "AuthModal.vue"
    participant Mgr as "AuthenticationManager"
    participant Reg as "POST /api/auth/register"
    participant Log as "POST /api/auth/login"
    participant DB as "MongoDB Atlas (usuarios)"

    alt "Registro de Nueva Cuenta Local"
        U->>Modal: Completa username, email y password (>= 8 chars)
        Modal->>Mgr: register(username, email, password)
        Mgr->>Reg: POST JSON + credentials: "include"
        Reg->>Reg: enforceRateLimit(10/min) + validateRegistrationInput()
        Reg->>DB: findOne({ $or: [{ email }, { username }] })
        DB-->>Reg: null (disponible)
        Reg->>Reg: bcrypt.genSalt(12) -> bcrypt.hash(password)
        Reg->>DB: UserModel.create({ authProvider: "local", ... })
        DB-->>Reg: Documento User creado
        Reg->>Reg: signSessionToken(7d) + setAuthSessionCookie(HttpOnly)
        Reg-->>Mgr: 200 { status: "success", token, usuario: sanitizeUserProfile(user) }
    else "Inicio de Sesión con Correo y Contraseña"
        U->>Modal: Completa email y password
        Modal->>Mgr: login(email, password)
        Mgr->>Log: POST JSON + credentials: "include"
        Log->>Log: enforceRateLimit(15/min) + validateLoginInput() (anti-NoSQL)
        Log->>DB: findOne({ email }).select("+password")
        DB-->>Log: Documento User con hash bcrypt
        Log->>Log: verifyPassword(plain, user.password)
        Log->>Log: signSessionToken(7d) + setAuthSessionCookie(HttpOnly)
        Log-->>Mgr: 200 { status: "success", token, usuario: sanitizeUserProfile(user) }
    end
    Mgr->>Mgr: Guardar respaldo en localStorage + notificar suscriptores
    Mgr-->>Modal: Sesión activa -> sincronizar preferencias y estadísticas
```

#### B. Flujo de Inicio de Sesión y Vinculación Automática con Google (RS256 + JWKS)

```mermaid
sequenceDiagram
    autonumber
    actor U as "Jugador"
    participant Modal as "AuthModal.vue"
    participant GIS as "Google Identity Services"
    participant Mgr as "AuthenticationManager"
    participant ApiG as "POST /api/auth/google"
    participant GAuth as "googleAuth.ts (RS256)"
    participant JWKS as "googleapis.com/oauth2/v3/certs"
    participant DB as "MongoDB Atlas (usuarios)"

    U->>Modal: Clic en botón oficial de Google
    Modal->>GIS: Popup OAuth 2.0 (COOP: same-origin-allow-popups)
    GIS-->>Modal: response.credential (ID Token JWT RS256)
    Modal->>Mgr: loginWithGoogle(credential)
    Mgr->>ApiG: POST { credential } (credentials: "include")
    ApiG->>ApiG: enforceRateLimit(15/min) + validar longitud y Client ID
    ApiG->>GAuth: verifyGoogleIdToken(credential, googleClientId)
    GAuth->>GAuth: Decodificar header -> exigir alg === "RS256" y kid
    alt "Clave kid no está en jwksCache o expiró"
        GAuth->>JWKS: GET certificados públicos RSA (timeout 5s)
        JWKS-->>GAuth: JSON JWK Keys + Cache-Control max-age
        GAuth->>GAuth: crypto.createPublicKey(jwk) -> actualizar jwksCache
    end
    GAuth->>GAuth: jwt.verify(RS256) + validar aud, iss, exp y email_verified === true
    GAuth-->>ApiG: { ok: true, profile: { googleId, email, picture, name } }
    ApiG->>DB: UserModel.findOne({ googleId })
    alt "Usuario ya vinculado por googleId"
        DB-->>ApiG: Usuario existente
    else "No existe por googleId -> buscar por email"
        ApiG->>DB: UserModel.findOne({ email }).select("+password")
        alt "Existe cuenta local con mismo correo"
            ApiG->>DB: Vincular googleId + authProvider = "both" + user.save()
        else "Usuario completamente nuevo"
            ApiG->>ApiG: buildGoogleUsernameBase() + generateUniqueUsername()
            ApiG->>DB: UserModel.create({ authProvider: "google", emailVerified: true })
        end
    end
    ApiG->>ApiG: signSessionToken(7d) + setAuthSessionCookie(HttpOnly)
    ApiG-->>Mgr: 200 { status: "success", token, usuario: sanitizeUserProfile(user) }
    Mgr-->>U: Sesión autenticada en Hogwarts
```

---

<a id="6-motor-de-ajedrez-ia-stockfish-18-wasm-puzzles-y-progresion"></a>

## 6. Motor de Ajedrez, IA Stockfish 18 (WASM), Puzzles y Progresión

### 6.1 Arquitectura Isomórfica del Motor (`shared/chess/ChessEngine.ts`)

`ChessEngine` encapsula una instancia privada de `Chess` (`chess.js ^1.4.0`) junto con un historial enriquecido `records: MoveRecord[]`, una pila de posiciones `fenHistory: string[]` y estados de finalización administrativa (`forcedWinner`, `forcedReason`). Es utilizado sin modificaciones por:
- `app/core/GameManager.ts` (partida activa en el cliente).
- `app/core/AIManager.ts` (conversión UCI → SAN y simulación estilística de candidatos).
- `app/composables/useChessTrainer.ts` y `server/api/puzzles/attempt.post.ts` (verificación de puzzles).
- `server/api/games/index.post.ts` (auditoría anti-manipulación de PGN antes de otorgar logros de enroque o promoción).
- `server.js` (instancia autoritativa por cada sala multijugador online).

### 6.2 Reglas, Representación del Tablero y Detección de Finales

- **Representación del tablero:**
  - `getBoardPieces(): BoardPiece[]` recorre la matriz `8 × 8` de `chess.board()` y devuelve las piezas presentes con `{ square, type: 'p'|'n'|'b'|'r'|'q'|'k', color: 'w'|'b' }`.
  - `getFen()` y `getPgn()` exportan en todo momento la cadena FEN de 6 campos y el registro PGN oficial.
  - `getMaterialBalance(): MaterialBalance` suma el material activo (`p=1, n=3, b=3, r=5, q=9, k=0`), calcula `advantage = whiteScore - blackScore` y extrae de `records` las listas cronológicas `capturedByWhite` y `capturedByBlack` mostradas en `ScoresheetPanel.vue`.
- **Validaciones y movimientos especiales:**
  - `makeMove({ from, to, promotion })` comprueba primero `isPromotionMove(from, to)`. Si un peón alcanza la fila `8` o `1` sin especificar pieza de coronación, rechaza la jugada con `{ ok: false, requiresPromotion: true }` para que `GameManager` despliegue `PromotionModal.vue` (salvo que `autoPromoteQueen` esté activado en `SettingsManager`).
  - Soporta íntegramente coronación a `q`, `r`, `b` o `n`, enroque corto (`flags.includes('k')`), enroque largo (`flags.includes('q')`) y captura al paso (`flags.includes('e')`).
  - `makeUciMove(uci)` traduce cadenas de 4 o 5 caracteres (`"e2e4"`, `"e7e8q"`) de Stockfish y de los puzzles al mismo flujo validado.
- **Detección exhaustiva de estado (`getStatus(): GameStatus`):**
  - **Jaque (`inCheck`):** Si `chess.isCheck()` es verdadero, localiza la casilla exacta del monarca amenazado mediante `getKingSquare(turn)` (`checkedKingSquare`) para encender la alerta roja 3D.
  - **Jaque mate (`checkmate`):** `chess.isCheckmate()` → declara ganador al bando opuesto al turno actual.
  - **Cinco modalidades de tablas:** Ahogado (`stalemate`), triple repetición de posición (`draw_threefold`), regla de los 50 movimientos sin captura ni avance de peón (`draw_fifty_move`, leída junto con `halfMoveClock` del quinto campo del FEN), material insuficiente (`draw_insufficient_material`, ej. `K vs K+N`) y tablas acordadas (`draw_agreement`).
  - **Finalizaciones de reloj o sala:** Rendición (`resigned`), caída de bandera (`timeout`) y desconexión prolongada (`abandoned`).

### 6.3 Integración de Stockfish 18 mediante WebAssembly y Web Workers

El motor de inteligencia artificial reside en `app/core/AIManager.ts` y opera **100% en local dentro del navegador del usuario**, sin latencia de servidor ni dependencia de APIs externas:

1. **Sincronización de binarios (`scripts/sync-assets.mjs`):** Copia `stockfish-18-lite-single.js` (21.4 KB) y `stockfish-18-lite-single.wasm` (7.29 MB) desde `node_modules/stockfish/bin/` hacia `public/stockfish/`. Se escogió deliberadamente la variante **`lite-single`** (monohilo WASM) porque no requiere `SharedArrayBuffer` ni cabeceras `Cross-Origin-Embedder-Policy: require-corp`, lo que permite coexistir sin conflictos con el popup externo de Google Identity Services y las imágenes/modelos externos.
2. **Arranque del Worker y cadena de respaldo (`AIManager.init`):**
   - Intenta instanciar `new Worker('/stockfish/stockfish-18-lite-single.js')` y envía el comando `'uci'` con un temporizador de guardia de `8000 ms`.
   - Si falla la carga directa, reintenta automáticamente con el worker puente `/ia-worker.js` (`importScripts('/stockfish/stockfish-18-lite-single.js')`).
   - Al recibir `'uciok'`, captura el nombre oficial del motor (`id name ...`), activa estadísticas WDL (`setoption name UCI_ShowWDL value true`), aplica las opciones UCI de la personalidad activa y confirma disponibilidad con `'isready'` → `'readyok'`.
   - Si el entorno carece de `Worker` (por ejemplo, ejecución en Node durante pruebas unitarias), `runSearch` delega transparentemente en `runLocalFallbackSearch(fen)`, un evaluador táctico propio que pondera jaque mate, material, control de las casillas centrales (`d4, e4, d5, e5`), enroque y recapturas inmediatas del rival.

### 6.4 Niveles de Dificultad y Personalidades UCI (`AI_PROFILES`)

Cada perfil combina parámetros nativos del protocolo UCI con el selector estilístico `pickMoveForProfile(profile, lines, fen)`:

| ID de Perfil | Etiqueta UI | ELO Objetivo | `Skill Level` | `UCI_LimitStrength` / `UCI_Elo` | `depth` | `moveTimeMs` | `MultiPV` | Comportamiento de `pickMoveForProfile` (`styleBias`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `principiante` | Principiante (Aprendiz) | ~950 | `0` | `true` / `1320` *(mínimo UCI)* | `5` | `280 ms` | `4` | `blunder_prone`: elección aleatoria ponderada (`42% / 28% / 18% / 12%`) entre las 4 líneas `MultiPV`. |
| `defensivo` | Defensivo (Guardián) | ~1450 | `9` | `true` / `1450` | `10` | `550 ms` | `3` | `solid`: filtra líneas a `<= 55 cp` de la mejor y bonifica enroque (`+65`), jugadas tranquilas de desarrollo (`+20`) y penaliza mover el rey sin enrocar (`-35`). |
| `agresivo` | Agresivo (Duelista) | ~1550 | `11` | `true` / `1550` | `11` | `620 ms` | `3` | `aggressive`: filtra líneas a `<= 55 cp` y bonifica mate (`+500`), jaque (`+42`), promoción (`+60`), captura (`+30`) y actividad de dama/caballo/alfil (`+12`). |
| `equilibrado` | Equilibrado (Prefecto) | ~1850 | `15` | `true` / `1850` | `13` | `850 ms` | `2` | `balanced`: tolerancia estricta de `<= 28 cp` entre las 2 mejores líneas. |
| `experto` | Experto (Gran Maestro) | ~2500 | `20` | `false` *(fuerza máxima)* | `16` | `1300 ms` | `1` | `optimal`: selecciona siempre la línea principal absoluta (`top.bestMove`) de Stockfish 18. |

### 6.5 Análisis de Posiciones y Revisión Post-Partida

- **Normalización de evaluación (`parseUciInfoLine`):** Stockfish emite `score cp` y `score mate` desde el punto de vista del bando al turno; `parseUciInfoLine` multiplica por `+1` si mueven Blancas o `-1` si mueven Negras, de modo que toda la aplicación trabaja en **perspectiva absoluta de Blancas** (`+` ventaja blanca, `-` ventaja negra).
- **Evaluación en vivo (`evaluatePosition` + `AnalysisPanel.vue`):** Ejecuta una búsqueda a fuerza máxima (`fullStrength = true`, `Skill Level 20`, `depth = 12`, `MultiPV = 3`, `1100 ms`), proyectando la ventaja en una barra sigmoidal `50 + Math.tanh(cp / 450) * 48`, mostrando hasta 3 variantes principales y permitiendo dibujar en el tablero 3D la flecha morada de la mejor jugada (`showBestMoveHint` o tecla `H`).
- **Revisión completa jugada a jugada (`AIManager.analyzeGame`):** Evalúa `fenBefore` (`depth = 10`) y `fenAfter` (`depth = 8`) para cada movimiento del historial, calcula la pérdida de centipeones `cpLoss` desde la perspectiva del jugador que movió y clasifica cada jugada con `classifyMoveQuality`:
  - `brilliant` (`‼️`): mejor jugada del motor con sacrificio aparente de pieza por peón y `cpLoss <= 15`.
  - `best` (`⭐`): coincide con `bestMove` o `cpLoss <= 18`.
  - `good` (`✓`): `cpLoss <= 55`.
  - `inaccuracy` (`?!`): `cpLoss <= 125`.
  - `mistake` (`?`): `cpLoss <= 260`.
  - `blunder` (`??`): `cpLoss > 260`.
  - La precisión global (`whiteAccuracy`, `blackAccuracy`) se calcula mediante la curva exponencial `Math.round(103.1668 * Math.exp(-0.004354 * avgLoss) - 3.1669)` acotada a `[5, 100]`.

### 6.6 Sistema de Puzzles y Entrenamiento (`shared/chess/puzzles.ts` + `useChessTrainer.ts`)

El catálogo `VERIFIED_CHESS_PUZZLES` contiene **16 problemas tácticos verificados automáticamente** en `tests/puzzles-ai.test.ts` (cada FEN carga sin errores, cada jugada UCI es legal y todos los problemas de mate terminan en `isCheckmate === true` en el ply exacto):
- **5 Mate en 1 (`1` ply):** `m1_pasillo_mazmorras` (850), `m1_beso_dama` (800), `m1_pastor_gran_comedor` (900), `m1_coz_hipogrifo` (1150), `m1_torre_astronomia` (820).
- **5 Mate en 2 (`3` plies jugador-rival-jugador):** `m2_opera_morphy` (1350), `m2_sacrificio_torre_e8` (1280), `m2_inmortal_anderssen` (1580), `m2_anastasia_torre_oscura` (1520), `m2_sacrificio_coz` (1420).
- **3 Mate en 3 (`5` plies):** `m3_philidor_clasico` (1820), `m3_bateria_octava` (1620), `m3_sacrificio_h8` (1850).
- **2 Tácticas (`3` plies) y 1 Final (`1` ply con coronación):** `tac_tenedor_real` (980), `tac_clavada_diagonal` (1200), `end_coronacion_magica` (900).

Cuando el usuario realiza una jugada en `mode === 'puzzle'`, `GameManager` invoca el interceptor `handlePuzzleMovePlayed` (`TableroJuego.vue`) → `trainer.evaluatePlayerMove(move.uci, engine)`:
- Si es incorrecta, reproduce `puzzle_fail` y deshace el movimiento en el tablero tras `380 ms`.
- Si es correcta y queda respuesta forzada del rival, espera `450 ms` y la ejecuta automáticamente con `gameManager.applyForcedMoveUci(replyUci)` animándola en 3D.
- Si completa el puzzle (aceptando también cualquier mate alternativo legal en el paso final), calcula puntos `max(25, round(rating/10) - hints*20 - extraAttempts*15 + streak*10)` y sincroniza con `POST /api/puzzles/attempt`.

### 6.7 Sistema de ELO, Experiencia, Niveles, Logros y Reto Diario (`shared/chess/elo.ts`)

1. **Fórmula ELO (`calculateEloDelta`):**
   - Puntuación esperada: $E = \frac{1}{1 + 10^{(R_{\text{rival}} - R_{\text{jugador}}) / 400}}$
   - Factor de desarrollo $K$ dinámico: `K = 32` durante las primeras 30 partidas (`gamesPlayed < 30`), `K = 16` si `playerElo >= 2000`, y `K = 24` en el tramo intermedio.
   - Variación: $\Delta R = \text{round}(K \cdot (S - E))$ donde $S \in \{0, 0.5, 1\}$, con suelo mínimo en `400` puntos. En duelos contra Stockfish se emplea el ELO nominal del perfil (`950`, `1450`, `1550`, `1850`, `2400` en backend).
2. **Experiencia (XP), Niveles y Rangos (`calculateLevelFromXp` / `getWizardRankTitle`):**
   - Cada partida otorga XP base (`+85` victoria, `+45` tablas, `+25` derrota), sumada a las recompensas de logros y retos diarios.
   - El umbral de XP requerido para subir del nivel $n$ al $n+1$ crece exponencialmente: $\text{XP}_{\text{req}}(n) = \text{round}(150 \cdot 1.18^{n-1})$ hasta nivel `100`.
   - Títulos de rango por nivel: Nivel `1–2`: *Aprendiz del Gran Comedor* · `3–4`: *Estudiante de Segundo Año* · `5–7`: *Duelista de Encantamientos* · `8–11`: *Prefecto de Estrategia* · `12–17`: *Auror Táctico* · `18–24`: *Archimago del Tablero* · `25+`: *Gran Maestro de Hogwarts*.
3. **Catálogo de 9 Logros (`ACHIEVEMENTS_CATALOG`):** `first_victory` (+100 XP, desbloquea `forbidden_forest`), `checkmate_artist` (+150 XP, `gryffindor_ruby`), `castle_guardian` (+75 XP), `pawn_ascension` (+120 XP, `obsidian_gold`), `win_streak_3` (+200 XP, `chamber_of_secrets`), `puzzle_solver_5` (+180 XP, `emerald_slytherin`), `beat_expert_ai` (+300 XP, `wizard_chess_hall` + `hologram_arcane`), `online_duelist` (+160 XP) y `veteran_10` (+250 XP).
4. **Reto Diario Determinista (`getDailyChallenge`):** Calcula un hash polinómico de 32 bits sin signo (`hash = (hash * 31 + charCode) >>> 0`) sobre la fecha UTC `YYYY-MM-DD` para seleccionar de forma idéntica en cliente y servidor uno de los 4 retos rotativos (`win_game`, `solve_puzzles`, `play_games`, `castle_or_promote`, con recompensas entre `110` y `140` XP).

---

<a id="7-seguimiento-de-manos-mediapipe-y-realidad-aumentada-webxr"></a>

## 7. Seguimiento de Manos (MediaPipe) y Realidad Aumentada (WebXR)

### 7.1 Pipeline de MediaPipe Hand Landmarker

El subsistema de visión por computador está implementado en `app/core/HandTrackingManager.ts`, envuelto reactivamente por `app/composables/useHandTracking.ts` y presentado visualmente en `app/components/HandTrackingHud.vue`.

- **Flujo de permisos y captura (`startCamera`):**
  1. Comprueba la existencia de `navigator.mediaDevices.getUserMedia` (disponible únicamente en contextos seguros `HTTPS` o `http://localhost`, habilitado por la cabecera `Permissions-Policy: camera=(self)` de `nuxt.config.ts`).
  2. Solicita flujo de vídeo frontal `640 × 480` (`facingMode: 'user'`, `audio: false`). Si el usuario rechaza el permiso (`NotAllowedError`) o no hay webcam (`NotFoundError`), limpia los tracks e informa un estado legible manteniendo activos ratón y teclado.
  3. Carga bajo demanda el runtime WASM de `@mediapipe/tasks-vision@0.10.18` desde jsDelivr y el modelo `hand_landmarker.task` (`float16`) desde el bucket oficial de Google MediaPipe, inicializando `HandLandmarker.createFromOptions` en modo `VIDEO` (`numHands: 2`) con `delegate: 'GPU'` y fallback automático a `delegate: 'CPU'`.
- **Detección de 21 puntos y selección de mano dominante (`selectPreferredHand`):**
  - En cada `requestAnimationFrame`, si `videoElement.readyState >= 2` y el timestamp avanzó, ejecuta `handLandmarker.detectForVideo(videoElement, nowMs)`.
  - Como la cámara frontal actúa en modo espejo, MediaPipe etiqueta la mano derecha física del usuario como `'Left'` y viceversa; `selectPreferredHand` compensa esta inversión para priorizar siempre la mano configurada en `dominantHand` (`'right'` o `'left'`) cuando aparecen dos manos en escena.
  - Dibuja el esqueleto espejado de 21 articulaciones y 23 huesos (`HAND_CONNECTIONS`) sobre el `<canvas>` superpuesto de `HandTrackingHud.vue`, coloreado dinámicamente según el gesto activo.

### 7.2 Clasificación Biomecánica de Gestos, Filtrado y Conversión en Acciones

`classifyHandLandmarks(lm, currentlyGrabbing)` es una función pura y determinista (verificada en `tests/hand-tracking.test.ts` sin webcam):

1. **Escala palmar y distancia a cámara:** Calcula `palmScale = (dist2D(lm[0], lm[9]) + dist2D(lm[5], lm[17])) * 0.5`. Si `palmScale > 0.34` avisa `'too_close'` (*Aléjate un poco*), si `< 0.09` avisa `'too_far'` (*Acércate un poco*) y en el rango intermedio indica `'optimal'`.
2. **Extensión de dedos:** Evalúa los 4 dedos largos comparando la distancia euclídea 2D de la punta a la muñeca (`lm[0]`) frente a su articulación PIP multiplicada por `1.13`:
   - Índice: `dist2D(lm[8], lm[0]) > dist2D(lm[6], lm[0]) * 1.13`
   - Medio: `dist2D(lm[12], lm[0]) > dist2D(lm[10], lm[0]) * 1.13`
   - Anular: `dist2D(lm[16], lm[0]) > dist2D(lm[14], lm[0]) * 1.13`
   - Meñique: `dist2D(lm[20], lm[0]) > dist2D(lm[18], lm[0]) * 1.13`
3. **Tabla de decisión de los 4 gestos y su acción en el tablero (`TableroJuego.vue`):**

| Gesto | Regla Biomecánica | Punto Guía | Histéresis | Acción en el Tablero 3D |
| :--- | :--- | :---: | :---: | :--- |
| `POINTING` (☝️) | Solo índice extendido (`!medio && !anular`) | Punta índice (`lm[8]`) | Inmediato (hover) | Raycast NDC sobre el tablero, resalta casilla y **levita** (`y = 0.82`) la pieza aliada bajo el cursor. |
| `FIST` (✊) | `0` dedos extendidos | Centro palma (`lm[9]`) | `>= holdFrames` (`2–8`, def. `3`) | Selecciona la pieza (`onGrabStart`), la eleva a `y = 0.96` y la **arrastra en tiempo real** sobre `dragPlane` (`x, z ∈ [-3.85, 3.85]`). |
| `OPEN_HAND` (🖐️) | `>= 3` dedos extendidos | Punta índice (`lm[8]`) | `>= holdFrames` | Si estaba en `GRABBED`, **suelta** la pieza (`onDropRelease`): ejecuta `attemptMove` si la casilla es legal o la devuelve animada a su origen si es ilegal. |
| `CANCEL` (✌️) | Índice + medio extendidos, anular + meñique cerrados | Punta índice (`lm[8]`) | `>= holdFrames` | Cancela inmediatamente el agarre activo (`onGrabCancel`) y posa la pieza de vuelta en su casilla original. |

4. **Estabilización (`AdaptivePointFilter`) y recuperación segura:**
   - El filtro adaptativo aplica una zona muerta de `0.0025` para suprimir el micro-temblor fisiológico del pulso y ajusta su ganancia exponencial `alpha = clamp(0.18 + speed * 3.4, 0.16, 0.62)` para ofrecer precisión milimétrica al apuntar despacio y baja latencia en desplazamientos rápidos.
   - Si la mano sale del encuadre durante un arrastre (`GRABBED`), tras exactamente **18 fotogramas** perdidos (~300–600 ms) `handleLostTracking()` dispara `onGrabCancel`, devolviendo la pieza con seguridad a su casilla de origen sin ejecutar movimientos accidentales.

### 7.3 Controles Alternativos Siempre Activos

El seguimiento de manos y la realidad aumentada son **aditivos y nunca excluyentes**:
- **Ratón / Trackpad:** Clic sobre pieza y casilla destino, arrastre con botón primario/secundario para `OrbitControls` y rueda para zoom.
- **Pantalla táctil:** Toque para seleccionar/mover, `1` dedo para rotar (`THREE.TOUCH.ROTATE`) y `2` dedos para zoom y paneo (`THREE.TOUCH.DOLLY_PAN`).
- **Teclado:** `1–6` (cámaras), `R` (reset cámara), `F` (girar perspectiva), `← → ↑ ↓` (orbitar), `+ / -` (zoom), `Z` (deshacer), `H` (evaluar y dibujar pista 3D de Stockfish), `M` (silenciar) y `Esc` (limpiar selección o alternar menú).

### 7.4 Integración con WebXR (`ARManager.ts` + `useWebXR.ts`)

1. **Verificación de soporte (`checkSupport`):** Comprueba `window.isSecureContext` (HTTPS) y consulta `navigator.xr.isSessionSupported('immersive-ar')` (autorizado por `Permissions-Policy: xr-spatial-tracking=(self)`).
2. **Sesión `immersive-ar` y `hit-test`:**
   - Solicita `navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root } })`.
   - Habilita `renderer.xr.enabled = true`, activa `sceneManager.setArTransparencyMode(true)` (sin niebla ni decorados), escala el `boardGroup` a `0.045` (~43 cm reales para las 9.6 unidades del marco) y lo oculta hasta anclarlo.
   - En cada fotograma XR, `updateHitTest` solicita `requestReferenceSpace('viewer')` → `requestHitTestSource` y posiciona una retícula circular verde esmeralda (`RingGeometry(0.11, 0.15, 36)`) sobre la matriz de pose de la superficie física detectada.
3. **Anclaje, transformaciones e interacción por rayo 3D:**
   - El primer toque en pantalla (`select` del controlador XR 0) copia la posición de la retícula al `boardGroup`, lo hace visible y fija `isAnchored = true`.
   - Con el tablero anclado, los toques posteriores extraen la matriz de rotación mundial del controlador XR (`controller.matrixWorld`), construyen un rayo `(origin, direction)` y llaman a `boardManager.getSquareFromRay(origin, direction)` → `gameManager.selectSquare(sq)`, permitiendo jugar la partida completa sobre la mesa física.
   - El HUD AR permite reubicar el anclaje (`toggleAnchorLock`), escalar entre `0.02` y `0.12` (`±0.008`) y rotar el tablero en incrementos de `±15°`. Al salir (`exitSession`), restaura `scale(1,1,1)`, `position(0,0,0)`, `rotation(0,0,0)`, la niebla y los escenarios 3D.
4. **Compatibilidad y limitaciones reales:**
   - **Soportado nativamente:** Google Chrome en Android con Google Play Services for AR (ARCore) bajo HTTPS y Meta Quest Browser (`immersive-ar`).
   - **No soportado (usa Fallback Sobremesa 3D):** Navegadores de escritorio (Windows/macOS/Linux) y Safari/WebKit en iOS/iPadOS (donde Apple no implementa la especificación WebXR `immersive-ar`). En estos equipos, pulsar el botón `3D Mesa` activa honestamente `isTabletopFallback` sin fingir acceso a cámara AR.

### 7.5 Diagramas de Flujo de Visión Artificial y WebXR

```mermaid
flowchart TD
    subgraph MediaPipeFlow["Flujo de Control por Gestos (HandTrackingManager.ts)"]
        CamBtn["Usuario pulsa 'Manos' en HUD"] --> GetMedia["navigator.mediaDevices.getUserMedia (640x480)"]
        GetMedia -->|"Permiso concedido"| LoadMP["Cargar MediaPipe WASM + hand_landmarker.task (GPU -> fallback CPU)"]
        GetMedia -->|"NotAllowedError / Sin cámara"| FallbackInput["Mantener ratón, teclado y táctil activos"]
        LoadMP --> FrameLoop["requestAnimationFrame -> detectForVideo()"]
        FrameLoop --> HandFound{"¿Mano detectada?"}
        HandFound -->|"Sí"| Classify["selectPreferredHand + classifyHandLandmarks (21 puntos)"]
        Classify --> Filter["AdaptivePointFilter (zona muerta + suavizado) + Histéresis (holdFrames)"]
        Filter -->|"POINTING"| Hover["Raycast NDC -> Resaltar casilla y levitar pieza legal"]
        Filter -->|"FIST"| Grab["Seleccionar y arrastrar pieza sobre dragPlane (y = 0.96)"]
        Filter -->|"OPEN_HAND"| Drop["Soltar pieza -> attemptMove() o retorno si es ilegal"]
        Filter -->|"CANCEL (V)"| CancelG["Cancelar selección y devolver pieza al origen"]
        HandFound -->|"No (>= 18 frames en GRABBED)"| SafeRec["Recuperación segura -> onGrabCancel()"]
    end

    subgraph WebXRFlow["Flujo de Realidad Aumentada (ARManager.ts)"]
        ArBtn["Usuario pulsa 'AR / 3D Mesa'"] --> CheckXR{"¿HTTPS + WebXR immersive-ar?"}
        CheckXR -->|"No (PC / iOS)"| Tabletop["Activar Modo Alternativo Sobremesa 3D"]
        CheckXR -->|"Sí (Android ARCore / Quest)"| ReqXR["xr.requestSession('immersive-ar', hit-test + dom-overlay)"]
        ReqXR --> HitLoop["setArTransparencyMode(true) + updateHitTest() -> Mostrar retícula"]
        HitLoop -->|"Primer evento XR select"| Anchor["Anclar boardGroup (escala 0.045) en pose de la mesa"]
        Anchor -->|"Toques XR select siguientes"| XRRay["Rayo 3D desde controlador -> getSquareFromRay -> selectSquare()"]
    end
```

---

<a id="8-multijugador-y-comunicacion-en-tiempo-real-socketio"></a>

## 8. Multijugador y Comunicación en Tiempo Real (Socket.io)

### 8.1 Arquitectura Autoritativa (`server.js` + `MultiplayerManager.ts`)

El modo multijugador online se rige por un modelo **servidor-autoritativo estricto**: el cliente (`app/core/MultiplayerManager.ts` + `app/components/MultiplayerModal.vue`) **jamás aplica localmente un movimiento online por su cuenta**. Cuando el jugador mueve en `mode === 'online'`, `GameManager.attemptMove` solo comprueba pre-legalidad visual básica para evitar tráfico inútil y emite `enviar_movimiento` al servidor `server.js`; el tablero local únicamente se mueve y anima cuando recibe de vuelta `movimiento_aceptado` desde el servidor.

**Estructuras de estado en memoria de `server.js`:**
- `rooms: Map<string, Room>`: Mapa principal indexado por `roomId` (`room_<uuid12>` o `match_<uuid12>`), donde cada sala contiene su propia instancia aislada de `new ChessEngine()`, asientos `white` y `black`, tiempos restantes `whiteTimeMs` / `blackTimeMs`, conjunto `spectators: Set<socketId>`, estado `waiting | playing | finished`, `drawOfferBy` y temporizadores `disconnectTimers`.
- `codeToRoomId: Map<string, string>`: Índice secundario que traduce códigos cortos de invitación de 6 caracteres (alfabeto `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` sin `I`, `O`, `0`, `1` para evitar confusión visual) hacia su `roomId`.
- `matchmakingQueues: Map<number, QueueEntry[]>`: Colas FIFO de emparejamiento automático segregadas por control de tiempo (`60`, `180`, `300`, `600`, `900`, `1800` segundos).

### 8.2 Identificación de Jugadores y Seguridad del Socket

- **Autenticación JWT opcional en el handshake (`io.use`):** Si el cliente adjunta `socket.handshake.auth.token` y `JWT_SECRET` está definido, `server.js` verifica la firma con `jwt.verify(token, jwtSecret)` y fija `socket.data.authUser = { userId, username }` inmutable para esa conexión. Si no hay token o expiró, degrada limpiamente a invitado (`userId: null`) aplicando `sanitizeUsername` (elimina `<>"'\`\\` y recorta a `2–28` caracteres) y acota el ELO declarado al rango `[400, 3200]`.
- **Protección contra abuso por socket (`checkRateLimit`):** Cada socket posee una ventana deslizante de `5000 ms` (`RATE_WINDOW_MS`) con un máximo de `40` eventos (`RATE_MAX_EVENTS`). Si se supera, el guardián rechaza el evento y emite `error_evento` con código `'RATE_LIMIT'`. Además, `maxHttpBufferSize` limita cualquier paquete entrante a `100 KB` y CORS valida el origen contra la lista blanca `CORS_ORIGIN` (rechazando comodines `*`).

### 8.3 Validación de Movimientos, Relojes Autoritativos y Desconexiones

1. **Validación en 5 pasos sobre `enviar_movimiento`:**
   - Verifica que la sala exista y `room.status === 'playing'` (`INVALID_ROOM`).
   - Verifica mediante `getSocketRoleInRoom` que el emisor sea `'w'` o `'b'` y no un espectador (`SPECTATOR_READONLY`).
   - Verifica con `room.engine.validateTurn(role)` que corresponda a su turno (`NOT_YOUR_TURN`).
   - Valida coordenadas con `/^[a-h][1-8]$/` (`BAD_COORDS`), descuenta el tiempo transcurrido desde `room.lastTickAt` (declarando `timeout` inmediato si llegó a `0`) y ejecuta `room.engine.makeMove({ from, to, promotion })` (`ILLEGAL_MOVE` si viola cualquier regla FIDE).
   - Si es legal, suma `room.incrementSeconds * 1000` al reloj del jugador, limpia ofertas de tablas pendientes del rival y difunde `movimiento_aceptado` a toda la sala.
2. **Reloj autoritativo de servidor:** Un `setInterval` global de `250 ms` descuenta el tiempo real del jugador al turno en todas las salas `playing`, declara `declareTimeout` automáticamente cuando un reloj cae a `<= 0 ms` y emite `reloj_actualizado` cada `1000 ms`.
3. **Ventana de gracia de 45 segundos y reconexión segura:**
   - Al crearse o unirse a una sala, cada jugador recibe un `sessionToken` criptográfico de 16 bytes (`crypto.randomBytes(16).toString('hex')`) que `MultiplayerManager` persiste en `sessionStorage['hp_chess_mp_session_v1']`.
   - Si un jugador sufre un corte de red (`disconnect`), su asiento pasa a `connected: false` y se inicia un temporizador `DISCONNECT_GRACE_MS = 45_000` (45 s).
   - Si reconecta antes de 45 segundos y envía `reconectar_sala` con `{ roomId, sessionToken }`, el servidor verifica el token secreto de asiento, reasigna `seat.socketId = socket.id`, cancela el temporizador de abandono y reenvía el `estado_sala` completo. Si expiran los 45 s, ejecuta `room.engine.declareAbandonment(role)` y cierra la partida.

### 8.4 Tablas de Eventos Socket.io

#### Eventos Emitidos por el Cliente → Escuchados por `server.js`

| Evento | Payload de Entrada | Acción en el Servidor |
| :--- | :--- | :--- |
| `listar_salas` | *(vacío)* | Devuelve en `salas_publicas` hasta 30 salas públicas no finalizadas ordenadas por `createdAt` descendente. |
| `crear_sala` | `{ usuario, timeControlSeconds, incrementSeconds, isPrivate, preferredColor }` | Crea sala en estado `'waiting'`, asigna código de 6 caracteres y `sessionToken`, y emite `sala_creada`. |
| `unirse_sala` | `{ code \| salaId \| roomId, usuario }` | Asigna el color libre al segundo jugador, cambia sala a `'playing'`, emite `sesion_asignada` y difunde `partida_iniciada`. |
| `buscar_partida` | `{ usuario, timeControlSeconds \| ritmo }` | Empareja instantáneamente con otro jugador en la cola del mismo ritmo (creando sala `'playing'`) o encola y emite `esperando_oponente`. |
| `cancelar_busqueda` | *(vacío)* | Retira el socket de `matchmakingQueues` y confirma con `busqueda_cancelada`. |
| `unirse_espectador` | `{ code \| salaId }` | Registra el socket en `room.spectators` en modo solo lectura y emite `espectador_conectado`. |
| `reconectar_sala` | `{ roomId, sessionToken }` | Revalida el `sessionToken` del asiento blanco o negro, cancela el timer de abandono de 45 s y sincroniza `estado_sala`. |
| `enviar_movimiento` | `{ roomId, from, to, promotion? }` | Valida rol, turno, reloj y legalidad FIDE en `ChessEngine`; difunde `movimiento_aceptado` y `estado_sala` o `partida_finalizada`. |
| `ofrecer_tablas` | *(vacío)* | Registra `room.drawOfferBy = role` y difunde `estado_sala` para mostrar el banner de tablas al rival. |
| `responder_tablas` | `{ accept: boolean }` | Si `accept === true`, ejecuta `room.engine.agreeDraw()` y `finishRoom()`; si no, limpia `drawOfferBy`. |
| `rendirse` | *(vacío)* | Ejecuta `room.engine.resign(role)` y finaliza la partida (`partida_finalizada`). |
| `abandonar_sala` | *(vacío)* | Salida voluntaria: elimina la sala si estaba `'waiting'` o declara abandono inmediato si estaba `'playing'`. |

#### Eventos Emitidos por `server.js` → Escuchados por `MultiplayerManager.ts`

| Evento | Destinatario | Payload Principal | Efecto en el Cliente |
| :--- | :--- | :--- | :--- |
| `salas_publicas` | Socket o Broadcast global | `PublicRoomSummary[]` | Actualiza la tabla en vivo de salas públicas en `MultiplayerModal.vue`. |
| `sala_creada` | Creador | `{ sessionToken, room: OnlineRoomState }` | Guarda `sessionToken` en `sessionStorage` y muestra el código para compartir. |
| `sesion_asignada` | Jugador unido / emparejado | `{ roomId, sessionToken, role }` | Almacena el token secreto de reconexión para ese asiento. |
| `esperando_oponente` | Jugador en cola | `{ timeControlSeconds }` | Activa el estado reactivo `mpSearching = true`. |
| `busqueda_cancelada` | Jugador en cola | *(vacío)* | Desactiva `mpSearching = false`. |
| `partida_iniciada` | Ambos jugadores | `OnlineRoomState` (con `yourRole`) | Cierra el lobby, lanza la transición *Lumos* y orienta la cámara al color asignado. |
| `partida_encontrada` | Jugadores de matchmaking | `{ salaId, code, blancas, negras, tuColor }` | Evento adicional de compatibilidad emitido al emparejar en `buscar_partida`. |
| `espectador_conectado` | Espectador | `OnlineRoomState` (`yourRole: 'spectator'`) | Abre el tablero en modo observador bloqueando la interacción con piezas. |
| `estado_sala` | Sala completa (por rol) | `OnlineRoomState` | Sincroniza FEN/PGN, jugadores conectados, espectadores y ofertas de tablas. |
| `movimiento_aceptado` | Sala completa | `{ roomId, move, fen, whiteTimeMs, blackTimeMs }` | `GameManager.applyOnlineAcceptedMove` reproduce audio y anima la jugada en 3D. |
| `reloj_actualizado` | Sala completa (cada 1 s) | `{ roomId, whiteTimeMs, blackTimeMs, turn }` | Sincroniza los cronómetros del HUD sin deriva entre clientes. |
| `partida_finalizada` | Sala completa | `OnlineRoomState` (`status: 'finished'`) | Detiene relojes, persiste en MongoDB (`Partida.create`) y muestra el banner final. |
| `error_evento` | Socket infractor | `{ code, message }` | Muestra notificación toast (`RATE_LIMIT`, `ROOM_NOT_FOUND`, `ROOM_FULL`, `SPECTATOR_READONLY`, `NOT_YOUR_TURN`, `BAD_COORDS`, `ILLEGAL_MOVE`, `RECONNECT_FAILED`, `RECONNECT_DENIED`, `INVALID_ROOM`). |

### 8.5 Diagrama de Comunicación Multijugador y Reconexión

```mermaid
sequenceDiagram
    autonumber
    participant W as "Cliente Blancas (MultiplayerManager)"
    participant S as "server.js (Express + Socket.io + ChessEngine)"
    participant B as "Cliente Negras (MultiplayerManager)"
    participant DB as "MongoDB Atlas (partidas)"

    W->>S: crear_sala { timeControlSeconds: 300, incrementSeconds: 2, preferredColor: "w" }
    S-->>W: sala_creada { sessionToken: tokenW, room (code: "HP7K2M", status: "waiting") }
    B->>S: unirse_sala { code: "HP7K2M", usuario: { username: "Draco" } }
    S-->>B: sesion_asignada { roomId, sessionToken: tokenB, role: "b" }
    S-->>W: partida_iniciada (yourRole: "w")
    S-->>B: partida_iniciada (yourRole: "b")

    W->>S: enviar_movimiento { roomId, from: "e2", to: "e4" }
    S->>S: Validar rol="w", turno="w", reloj > 0 y ChessEngine.makeMove("e2","e4") + incremento 2s
    S-->>W: movimiento_aceptado { move, fen, whiteTimeMs, blackTimeMs }
    S-->>B: movimiento_aceptado { move, fen, whiteTimeMs, blackTimeMs }

    Note over B,S: Corte temporal de red en Cliente Negras
    B--xS: disconnect
    S->>S: black.connected = false + iniciar disconnectTimers.b (45,000 ms)
    S-->>W: estado_sala (black.connected: false)
    B->>S: reconectar_sala { roomId, sessionToken: tokenB } (dentro de 45s)
    S->>S: Verificar sessionToken -> clearTimeout(disconnectTimers.b) + black.connected = true
    S-->>W: estado_sala (black.connected: true)
    S-->>B: estado_sala (estado completo restaurado)

    B->>S: rendirse
    S->>S: room.engine.resign("b") -> finishRoom()
    S-->>W: partida_finalizada (winner: "w", endReason: "resigned")
    S-->>B: partida_finalizada (winner: "w", endReason: "resigned")
    S->>DB: Partida.create({ modo: "online", resultado: "w", motivoFin: "resigned", ... })
```

---

<a id="9-backend-servidor-y-referencia-de-api-rest"></a>

## 9. Backend, Servidor y Referencia de API REST

### 9.1 Arquitectura Dual del Backend

El proyecto divide sus servicios de backend en dos procesos especializados según su modelo de estado:

1. **API REST Stateless en Nuxt Nitro (`server/api/**` y `server/utils/**`):**
   - Basada en el motor **H3** de Nuxt 4. Cada archivo en `server/api/` exporta un `defineEventHandler` que actúa como controlador HTTP autocontenido.
   - Ideal para despliegue serverless (Vercel) o servidor Node estándar (`.output/server/index.mjs`): no retiene estado crítico entre peticiones salvo cachés efímeras de optimización (el pool de conexiones Mongoose en `db.ts`, las claves públicas JWKS de Google en `googleAuth.ts` y los contadores por IP en `rateLimit.ts`).
2. **Servidor Stateful de WebSockets (`server.js`):**
   - Proceso Node.js persistente construido sobre **Express 5** y **Socket.io 4.8**, necesario para mantener vivas en memoria las instancias `ChessEngine` de cada sala, los bucles de reloj de `250 ms` y los temporizadores de reconexión de `45 s`.
   - Expone adicionalmente un endpoint HTTP de monitoreo: `GET /health` → `{ status: 'ok', activeRooms: number, timestamp: number }`.

### 9.2 Servicios, Utilidades y Middleware del Servidor (`server/utils/`)

En lugar de middlewares globales opacos, los controladores Nitro componen explícitamente seis módulos utilitarios auditables:

- **`server/utils/db.ts`:** `ensureDbConnection()` y `sanitizeDbError()` (gestión resiliente del pool de MongoDB Atlas).
- **`server/utils/models.ts`:** Definición y exportación singleton de `UserModel`, `GameModel` y `PuzzleAttemptModel`.
- **`server/utils/auth.ts`:** Validación de entradas (`validateRegistrationInput`, `validateLoginInput`), normalización de correo y nombres de Google (`buildGoogleUsernameBase`), criptografía de contraseñas (`hashPassword`, `verifyPassword`), tokens JWT de sesión (`signSessionToken`, `verifySessionToken`), hash SHA-256 de recuperación (`hashRecoveryToken`) y proyección segura de perfiles (`sanitizeUserProfile`).
- **`server/utils/googleAuth.ts`:** Descarga/caché JWKS de Google y verificación RS256 + validación de claims (`verifyGoogleIdToken`, `validateGoogleTokenPayload`).
- **`server/utils/session.ts`:** Extracción de IP real detrás de proxy (`getClientIp` leyendo `x-forwarded-for`), aplicación de límites de tasa (`enforceRateLimit` lanzando HTTP `429`), gestión simétrica de cookies (`setAuthSessionCookie`, `clearAuthSessionCookie`) y guardias de autorización (`getOptionalAuthUser` para endpoints mixtos invitado/autenticado y `requireAuthUser` para endpoints estrictamente privados).
- **`server/utils/rateLimit.ts`:** Algoritmo de ventana fija en memoria (`checkRateLimit(key, maxRequests, windowMs)`) que retorna `{ allowed, remaining, retryAfterSeconds }`.

### 9.3 Tabla Completa de Endpoints HTTP Reales

| Método | Ruta Exacta | Archivo Fuente | Autenticación | Rate Limit | Finalidad y Respuesta Esperada |
| :---: | :--- | :--- | :---: | :---: | :--- |
| `POST` | `/api/auth/register` | `server/api/auth/register.js` | Pública | `10 / min` | Registra usuario local (`{ username, email, password }`), fija cookie `HttpOnly` y devuelve `{ status: 'success', message, token, usuario }`. |
| `POST` | `/api/auth/login` | `server/api/auth/login.js` | Pública | `15 / min` | Autentica `{ email, password }`, fija cookie `HttpOnly` y devuelve `{ status: 'success', token, usuario }`. |
| `POST` | `/api/auth/google` | `server/api/auth/google.post.ts` | Pública (Token Google) | `15 / min` | Verifica `{ credential \| idToken }` RS256 contra JWKS de Google, crea o vincula cuenta y devuelve `{ status: 'success', message, token, usuario }`. |
| `POST` | `/api/auth/logout` | `server/api/auth/logout.post.ts` | Pública / Sesión | — | Elimina la cookie `hp_chess_session` y devuelve `{ status: 'success', message }`. |
| `GET` | `/api/auth/user` | `server/api/auth/user.js` | **Requerida** (`requireAuthUser`) | — | Devuelve `{ status: 'success', usuario, dailyChallenge }` o `401` si no hay sesión válida. |
| `PUT` | `/api/auth/profile` | `server/api/auth/profile.put.ts` | **Requerida** (`requireAuthUser`) | `30 / min` | Filtra `{ preferencias }` contra las 22 claves permitidas, persiste en `usuarios` y devuelve `{ status: 'success', usuario }`. |
| `POST` | `/api/auth/recover` | `server/api/auth/recover.post.ts` | Pública | `6 / min` | Con `{ email }` genera token SHA-256 (o devuelve `status: 'unconfigured'` si falta `SMTP_*`); con `{ token, newPassword }` restablece la contraseña. |
| `GET` | `/api/games` | `server/api/games/index.get.ts` | Opcional (`getOptionalAuthUser`) | — | Lista partidas de MongoDB (`?limit=1..50&mine=true`). Devuelve `{ status: 'success' \| 'offline', partidas }`. |
| `POST` | `/api/games` | `server/api/games/index.post.ts` | Opcional (`getOptionalAuthUser`) | `20 / min` | Valida PGN con `ChessEngine`, guarda la partida y, si hay usuario autenticado, recalcula ELO, XP, logros y reto diario. Devuelve `{ status, persisted, gameId, eloDelta, xpGained, newlyUnlocked, usuario }`. |
| `GET` | `/api/stats` | `server/api/stats.get.ts` | Opcional (`getOptionalAuthUser`) | — | Devuelve reto diario, catálogo de logros y, para usuarios autenticados, estadísticas agregadas sobre sus últimas 100 partidas (`stats`, `levelProgress`, `recentGames`). |
| `GET` | `/api/historial` | `server/api/historial.js` | Pública | — | Endpoint de compatibilidad que retorna las últimas 20 partidas (`{ status: 'success' \| 'offline' \| 'error', partidas }`). |
| `GET` | `/api/puzzles` | `server/api/puzzles.js` | Pública | — | Con `?all=true` (y filtros opcionales `categoria`, `dificultad`) devuelve `{ status: 'success', total, puzzles }`; sin `all=true` devuelve un puzzle aleatorio del filtro. |
| `POST` | `/api/puzzles/attempt` | `server/api/puzzles/attempt.post.ts` | Opcional (`getOptionalAuthUser`) | `40 / min` | Verifica en servidor `{ puzzleId, movesUci, hintsUsed, attempts }` con `ChessEngine`; si hay sesión, guarda en `puzzle_attempts` y otorga XP/logros (`{ status, persisted, verifiedSolved, pointsAwarded, newlyUnlocked, usuario }`). |
| `GET` | `/health` *(puerto Socket.io)* | `server.js` | Pública | — | Endpoint Express del servidor multijugador (`:3001/health`) que reporta `{ status: 'ok', activeRooms, timestamp }`. |

---

<a id="10-arbol-del-repositorio-y-documentacion-completa-de-archivos"></a>

## 10. Árbol del Repositorio y Documentación Completa de Archivos

### 10.1 Árbol Real y Actualizado del Proyecto

```text
chess/
├── .env.example                                  # Plantilla documentada de variables de entorno
├── .gitignore                                    # Reglas de exclusión Git (.env, node_modules, .nuxt, .output, public/stockfish/)
├── README.md                                     # Portada principal del proyecto
├── README_EN.md                                  # Manual técnico integral en inglés
├── README_ES.md                                  # Manual técnico integral en español
├── nuxt.config.ts                                # Configuración Nuxt 4, runtimeConfig, cabeceras HTTP y Vite optimizeDeps
├── package-lock.json                             # Árbol bloqueado de dependencias npm
├── package.json                                  # Metadatos del paquete, 11 scripts y dependencias
├── server.js                                     # Servidor autoritativo Express 5 + Socket.io 4.8
├── tsconfig.json                                 # Referencias de proyecto TypeScript generadas por Nuxt 4
├── app/
│   ├── app.vue                                   # Componente raíz con Google Fonts cinematográficas y <ClientOnly>
│   ├── components/
│   │   ├── AnalysisPanel.vue                     # Panel lateral de evaluación Stockfish 18 y revisión de partida
│   │   ├── AuthModal.vue                         # Modal de login, registro, recuperación y botón oficial de Google (GIS)
│   │   ├── GameHudTopBar.vue                     # Barra superior de partida (turno, cámaras, gestos, AR, análisis, audio)
│   │   ├── HandTrackingHud.vue                   # Visor de webcam + esqueleto de 21 puntos + controles WebXR AR
│   │   ├── MainMenuModal.vue                     # Menú principal estilo Hogwarts con partículas 2D y estela de varita
│   │   ├── MultiplayerModal.vue                  # Lobby online Socket.io (crear sala, código, matchmaking, espectadores)
│   │   ├── ProfileStatsModal.vue                 # Perfil del mago, gráfica SVG de ELO, logros, recompensas e historial
│   │   ├── PromotionModal.vue                    # Selector modal de coronación de peón (Reina, Torre, Alfil, Caballo)
│   │   ├── ScoresheetPanel.vue                   # Planilla oficial SAN, balance de material, copia FEN/PGN y acciones
│   │   ├── SettingsModal.vue                     # Panel de calidad 3D, escenarios, skins, mezclador de audio y gestos
│   │   ├── TableroJuego.vue                      # Orquestador central que integra los 15 managers, 3D y subcomponentes
│   │   ├── TrainerModal.vue                      # Catálogo filtrable de los 16 puzzles tácticos y marcador de racha
│   │   └── TutorialModal.vue                     # Guía interactiva de 6 pasos para nuevos jugadores
│   ├── composables/
│   │   ├── useChessTrainer.ts                    # Lógica reactiva del entrenador de puzzles y recomendaciones post-partida
│   │   ├── useHandTracking.ts                    # Adaptador reactivo Vue para HandTrackingManager
│   │   ├── useHologramShader.ts                  # Shader GLSL personalizado (Fresnel + scanlines) para piezas holográficas
│   │   └── useWebXR.ts                           # Adaptador reactivo Vue para ARManager
│   └── core/
│       ├── AIManager.ts                          # Cliente UCI para Stockfish 18 WASM, 5 perfiles, evaluación y análisis
│       ├── ARManager.ts                          # Controlador de sesiones WebXR immersive-ar, hit-test y fallback 3D
│       ├── AnimationManager.ts                   # Coreografías GSAP de movimiento, captura, enroque, promoción y partículas
│       ├── AudioManager.ts                       # Tema MP3 de menú con fade, SFX MP3, síntesis Web Audio y voz es-MX
│       ├── AuthenticationManager.ts              # Gestión de sesión en cliente, login local, loginWithGoogle y preferencias
│       ├── CameraController.ts                   # PerspectiveCamera, OrbitControls táctiles y 6 presets animados con GSAP
│       ├── ChessBoardManager.ts                  # Tablero 3D sin Z-fighting, coordenadas cacheadas, flechas y raycasting
│       ├── ChessPieceManager.ts                  # Carga progresiva GLB/LOD/STL, materiales PBR/GLSL y sync incremental
│       ├── ErrorManager.ts                       # Bus centralizado de notificaciones toast e historial de errores
│       ├── GameManager.ts                        # Coordinador de partidas, turnos, relojes locales y puente visual 3D
│       ├── HandTrackingManager.ts                # Visión artificial MediaPipe (21 puntos), filtro adaptativo e histéresis
│       ├── MultiplayerManager.ts                 # Cliente Socket.io con reconexión automática por sessionToken
│       ├── SettingsManager.ts                    # Persistencia de ajustes, 4 perfiles de calidad, 5 escenarios y 5 skins
│       ├── StatisticsManager.ts                  # Sincronización híbrida (MongoDB / localStorage) de ELO, XP y logros
│       └── ThreeSceneManager.ts                  # Escena WebGL, 5 luces, niebla, clima 3D, props de Hogwarts y render loop
├── public/
│   ├── casa_de_hagrid.webp                       # Ilustración de fondo para el escenario Bosque Prohibido
│   ├── castillo.webp                             # Ilustración de fondo para Cámara de los Secretos / Sala de Ajedrez
│   ├── favicon.ico                               # Icono de pestaña del navegador
│   ├── gran_comedor.webp                         # Ilustración de fondo para el escenario Gran Comedor y menú
│   ├── ia-worker.js                              # Web Worker de respaldo que importa Stockfish 18 local
│   ├── robots.txt                                # Directivas para rastreadores web
│   ├── models/
│   │   ├── alfil.stl                             # Malla original Binary STL del alfil
│   │   ├── caballo.stl                           # Malla original Binary STL del caballo
│   │   ├── peon.stl                              # Malla original Binary STL del peón
│   │   ├── reina.stl                             # Malla original Binary STL de la reina
│   │   ├── rey.stl                               # Malla original Binary STL del rey
│   │   ├── torre.stl                             # Malla original Binary STL de la torre
│   │   └── optimized/
│   │       ├── alfil.glb                         # Malla glTF 2.0 optimizada High del alfil
│   │       ├── alfil.lod.glb                     # Malla glTF 2.0 optimizada LOD del alfil
│   │       ├── caballo.glb                       # Malla glTF 2.0 optimizada High del caballo
│   │       ├── caballo.lod.glb                   # Malla glTF 2.0 optimizada LOD del caballo
│   │       ├── peon.glb                          # Malla glTF 2.0 optimizada High del peón
│   │       ├── peon.lod.glb                      # Malla glTF 2.0 optimizada LOD del peón
│   │       ├── reina.glb                         # Malla glTF 2.0 optimizada High de la reina
│   │       ├── reina.lod.glb                     # Malla glTF 2.0 optimizada LOD de la reina
│   │       ├── rey.glb                           # Malla glTF 2.0 optimizada High del rey
│   │       ├── rey.lod.glb                       # Malla glTF 2.0 optimizada LOD del rey
│   │       ├── torre.glb                         # Malla glTF 2.0 optimizada High de la torre
│   │       └── torre.lod.glb                     # Malla glTF 2.0 optimizada LOD de la torre
│   ├── sounds/
│   │   ├── capture.mp3                           # Efecto de sonido de captura de pieza
│   │   ├── check.mp3                             # Efecto de sonido de aviso de jaque
│   │   ├── gameover.mp3                          # Efecto de sonido de fin de partida
│   │   ├── menu-intro.mp3                        # Tema musical ambiental del menú principal
│   │   └── move.mp3                              # Efecto de sonido de desplazamiento de pieza
│   └── stockfish/                                # Generado por scripts/sync-assets.mjs (ignorado en Git)
│       ├── stockfish-18-lite-single.js           # Wrapper JS del Web Worker de Stockfish 18
│       └── stockfish-18-lite-single.wasm         # Binario WebAssembly de Stockfish 18 Lite Single
├── scripts/
│   ├── lint.mjs                                  # Verificador estático con esbuild, @vue/compiler-sfc y reglas de seguridad
│   ├── optimize-models.mjs                       # Compilador geométrico STL -> GLB High + LOD
│   └── sync-assets.mjs                           # Sincronizador de binarios Stockfish 18 hacia public/stockfish/
├── server/
│   ├── api/
│   │   ├── historial.js                          # GET /api/historial (últimas 20 partidas)
│   │   ├── puzzles.js                            # GET /api/puzzles (catálogo filtrable o puzzle aleatorio)
│   │   ├── stats.get.ts                          # GET /api/stats (estadísticas agregadas y curva ELO)
│   │   ├── auth/
│   │   │   ├── google.post.ts                    # POST /api/auth/google (login/vinculación con Google RS256)
│   │   │   ├── login.js                          # POST /api/auth/login (autenticación local)
│   │   │   ├── logout.post.ts                    # POST /api/auth/logout (limpieza de cookie HttpOnly)
│   │   │   ├── profile.put.ts                    # PUT /api/auth/profile (actualización segura de preferencias)
│   │   │   ├── recover.post.ts                   # POST /api/auth/recover (recuperación de contraseña por token SHA-256)
│   │   │   ├── register.js                       # POST /api/auth/register (registro local con bcrypt)
│   │   │   └── user.js                           # GET /api/auth/user (hidratación de sesión activa)
│   │   ├── games/
│   │   │   ├── index.get.ts                      # GET /api/games (listado de partidas globales o propias)
│   │   │   └── index.post.ts                     # POST /api/games (guardado de partida + cálculo ELO/XP/logros)
│   │   └── puzzles/
│   │       └── attempt.post.ts                   # POST /api/puzzles/attempt (validación y registro de puzzles)
│   └── utils/
│       ├── auth.ts                               # Validaciones, bcrypt, JWT, nombres Google y sanitizeUserProfile
│       ├── db.ts                                 # Conexión resiliente a MongoDB Atlas y redacción de errores
│       ├── googleAuth.ts                         # Caché JWKS y verificación criptográfica RS256 de ID tokens
│       ├── models.ts                             # Esquemas e índices Mongoose (User, Partida, PuzzleAttempt)
│       ├── rateLimit.ts                          # Limitador de frecuencia en memoria por clave/IP
│       └── session.ts                            # Helpers H3 de cookies HttpOnly, extracción de IP y guardias auth
├── shared/
│   └── chess/
│       ├── ChessEngine.ts                        # Motor reglamentario isomórfico basado en chess.js
│       ├── elo.ts                                # Fórmulas de ELO, niveles XP, 9 logros y reto diario
│       ├── puzzles.ts                            # Catálogo de 16 puzzles verificados
│       └── types.ts                              # Definiciones de tipos e interfaces compartidas
└── tests/
    ├── api-e2e.test.ts                           # Prueba E2E HTTP sobre el build de producción (.output/server/index.mjs)
    ├── auth-stats.test.ts                        # Pruebas de seguridad auth, Google RS256/claims, rate limit y stats
    ├── chess-engine.test.ts                      # Pruebas exhaustivas FIDE, jugadas especiales, tablas y ELO
    ├── hand-tracking.test.ts                     # Pruebas del clasificador de gestos y filtro adaptativo
    ├── models-components.test.ts                 # Pruebas de parseo GLTFLoader de los 12 GLB y compilación Vue SFC
    ├── multiplayer.test.ts                       # Pruebas de integración con servidor y clientes Socket.io reales
    ├── puzzles-ai.test.ts                        # Pruebas de legalidad de los 16 puzzles, parser UCI y perfiles IA
    └── smoke.test.ts                             # Prueba rápida de integridad del entorno y activos requeridos
```

---

### 10.2 Archivos de Configuración Raíz y Servidor Socket.io

#### `package.json`
1. **Ruta:** `package.json`
2. **Propósito:** Manifiesto principal de Node.js/npm del proyecto (`ajedrez3d`, `"type": "module"`).
3. **Responsabilidad:** Declarar los 11 scripts de ciclo de vida, las 15 dependencias de producción y las 2 dependencias de tipos de desarrollo.
4. **Clases, funciones o componentes:** Configuraciones declarativas JSON (`scripts`, `dependencies`, `devDependencies`).
5. **Entradas y salidas:** Leído por `npm`, Nuxt y Vercel para resolver módulos y comandos de compilación/pruebas.
6. **Dependencias:** Ecosistema npm (Node.js `>= 20`).
7. **Módulos que lo utilizan:** CLI de `npm`, CI/CD, Vercel y Nuxt CLI.
8. **Relación con otros archivos:** Invoca `scripts/sync-assets.mjs`, `scripts/optimize-models.mjs`, `scripts/lint.mjs`, `server.js` y `tests/*.test.ts`.
9. **Importancia arquitectónica:** Crítica; coordina la sincronización automática de binarios WASM antes de `dev`, `build`, `generate` y `postinstall`.

#### `nuxt.config.ts`
1. **Ruta:** `nuxt.config.ts`
2. **Propósito:** Configuración maestra de Nuxt 4, Vite y Nitro.
3. **Responsabilidad:** Separar variables secretas de servidor (`runtimeConfig`) de las variables públicas expuestas al navegador (`runtimeConfig.public`), inyectar las 5 cabeceras HTTP de seguridad en todas las rutas (`/**`), definir metadatos `<head>` y pre-empaquetar dependencias pesadas en Vite (`optimizeDeps.include`).
4. **Clases, funciones o componentes:** Exportación por defecto `defineNuxtConfig({...})`.
5. **Entradas y salidas:** Lee `process.env.*` en tiempo de arranque/ejecución y produce la configuración compilada de cliente y servidor Nitro.
6. **Dependencias:** `nuxt/config`.
7. **Módulos que lo utilizan:** Nuxt CLI, Nitro (`useRuntimeConfig`) y componentes cliente (`TableroJuego.vue`, `AuthModal.vue`).
8. **Relación con otros archivos:** Consume `.env` y habilita permisos de navegador para `HandTrackingManager.ts` (`camera=(self)`), `ARManager.ts` (`xr-spatial-tracking=(self)`) y `AuthModal.vue` (`COOP: same-origin-allow-popups`).
9. **Importancia arquitectónica:** Crítica; constituye la frontera de seguridad entre secretos de backend y cliente web.

#### `tsconfig.json`
1. **Ruta:** `tsconfig.json`
2. **Propósito:** Archivo raíz de configuración TypeScript con referencias de proyecto (*Project References*) de Nuxt 4.
3. **Responsabilidad:** Delegar la verificación de tipos en los cuatro contextos generados por `nuxt prepare` (`.nuxt/tsconfig.app.json`, `tsconfig.server.json`, `tsconfig.shared.json`, `tsconfig.node.json`).
4. **Clases, funciones o componentes:** Objeto JSON de configuración TS.
5. **Entradas y salidas:** Consumido por el compilador TypeScript e IDEs tras ejecutar `nuxt prepare`.
6. **Dependencias:** `.nuxt/tsconfig.*.json`.
7. **Módulos que lo utilizan:** Herramientas de análisis estático y editores de código.
8. **Relación con otros archivos:** Complementa a `scripts/lint.mjs` en el comando `npm run typecheck`.
9. **Importancia arquitectónica:** Media; garantiza coherencia de tipos entre `app/`, `server/` y `shared/`.

#### `.env.example` y `.gitignore`
1. **Ruta:** `.env.example` y `.gitignore`
2. **Propósito:** Plantilla segura de configuración de entorno y control de exclusiones de Git.
3. **Responsabilidad:** `.env.example` documenta las 13 variables de entorno admitidas sin incluir secretos reales; `.gitignore` bloquea la subida accidental de `.env`, `.env.*` (excepto `!.env.example`), artefactos de compilación (`.nuxt`, `.output`, `node_modules`) y binarios sincronizados (`public/stockfish/`).
4. **Clases, funciones o componentes:** Archivos declarativos de texto plano.
5. **Entradas y salidas:** Copiado manualmente a `.env` durante la instalación; interpretado por Git.
6. **Dependencias:** Ninguna.
7. **Módulos que lo utilizan:** Desarrolladores, `tests/smoke.test.ts` (verifica existencia de `.env.example`) y Git.
8. **Relación con otros archivos:** Refleja exactamente las variables leídas por `nuxt.config.ts`, `server.js`, `server/utils/db.ts`, `server/utils/auth.ts` y `server/api/auth/recover.post.ts`.
9. **Importancia arquitectónica:** Alta para higiene operativa y prevención de fugas de credenciales.

#### `server.js`
1. **Ruta:** `server.js`
2. **Propósito:** Servidor multijugador autoritativo en tiempo real basado en Express 5 y Socket.io 4.8.
3. **Responsabilidad:** Administrar salas públicas y privadas, códigos de invitación, colas de matchmaking por ritmo, espectadores, relojes de servidor (tick de 250 ms), validación FIDE de cada jugada con `ChessEngine`, ventana de reconexión de 45 s, rate limiting por socket y persistencia de partidas online en MongoDB.
4. **Clases, funciones o componentes:** Exporta `createChessSocketServer(options)` y define internamente `PartidaSchema`, `sanitizeUsername`, `sanitizeRoomCode`, `generateRoomCode`, `parseCorsOrigins`, `checkRateLimit`, `buildRoomStateForRole`, `broadcastRoomState`, `listPublicRooms`, `persistFinishedRoom`, `finishRoom`, `detachSocketFromCurrentRoom` y `GET /health`.
5. **Entradas y salidas:** Recibe conexiones HTTP/WebSocket y variables `PORT_SOCKET`, `CORS_ORIGIN`, `MONGODB_URI`, `JWT_SECRET`; emite eventos Socket.io sincronizados e inserta documentos en la colección `partidas`.
6. **Dependencias:** `node:crypto`, `node:http`, `node:url`, `express`, `socket.io`, `mongoose`, `jsonwebtoken`, `dotenv`, `./shared/chess/ChessEngine.ts`.
7. **Módulos que lo utilizan:** Ejecución directa (`npm run server:socket`), `app/core/MultiplayerManager.ts` (vía red) y `tests/multiplayer.test.ts` (importación directa).
8. **Relación con otros archivos:** Comparte `ChessEngine.ts` con el frontend y escribe en la misma colección `partidas` definida en `server/utils/models.ts`.
9. **Importancia arquitectónica:** Crítica; impide trampas de turno, jugadas ilegales o manipulación de reloj en partidas online.

---

### 10.3 Módulos Isomórficos Compartidos (`shared/chess/`)

#### `shared/chess/types.ts`
1. **Ruta:** `shared/chess/types.ts`
2. **Propósito:** Diccionario único de contratos TypeScript compartido entre cliente, API Nitro y Socket.io.
3. **Responsabilidad:** Tipar colores, piezas, estados de partida (`GameStatus`, `MoveRecord`, `MaterialBalance`), perfiles e informes de IA (`AIProfileConfig`, `PositionEvaluation`, `GameAnalysisSummary`), ajustes gráficos/escenarios (`UserSettings`), puzzles (`ChessPuzzle`), salas online (`OnlineRoomState`) y perfiles de usuario (`UserProfile` con `authProvider` y `avatarUrl`).
4. **Clases, funciones o componentes:** 32 tipos e interfaces exportadas.
5. **Entradas y salidas:** Solo tipos en tiempo de compilación (cero sobrecarga en tiempo de ejecución).
6. **Dependencias:** Ninguna.
7. **Módulos que lo utilizan:** Prácticamente todos los archivos de `shared/`, `app/` y `server/`.
8. **Relación con otros archivos:** Garantiza compatibilidad estructural entre payloads JSON del backend y el estado reactivo de Vue.
9. **Importancia arquitectónica:** Alta; base del tipado estático transversal del repositorio.

#### `shared/chess/ChessEngine.ts`
1. **Ruta:** `shared/chess/ChessEngine.ts`
2. **Propósito:** Motor lógico reglamentario del juego de ajedrez.
3. **Responsabilidad:** Validar turnos y movimientos legales, gestionar coronaciones, enroques y capturas al paso, calcular balance de material, detectar jaque/mate/tablas/estados forzados y mantener el historial completo en formatos `MoveRecord`, SAN, UCI, FEN y PGN.
4. **Clases, funciones o componentes:** Clase `ChessEngine` e interfaces `MoveInput`, `MoveResult`.
5. **Entradas y salidas:** Recibe FEN inicial opcional o coordenadas `{ from, to, promotion }` / jugadas UCI; devuelve `MoveResult` y snapshots inmutables `GameStatus`.
6. **Dependencias:** `chess.js`, `./types.ts`.
7. **Módulos que lo utilizan:** `GameManager.ts`, `AIManager.ts`, `useChessTrainer.ts`, `server.js`, `server/api/games/index.post.ts`, `server/api/puzzles/attempt.post.ts` y suites de pruebas.
8. **Relación con otros archivos:** Fuente única de verdad consumida por todas las capas.
9. **Importancia arquitectónica:** Crítica; núcleo invariante de las reglas del juego.

#### `shared/chess/elo.ts`
1. **Ruta:** `shared/chess/elo.ts`
2. **Propósito:** Motor matemático de progresión competitiva y gamificación.
3. **Responsabilidad:** Calcular deltas de rating ELO con factor $K$ adaptativo, niveles y porcentajes de XP, títulos de rango mágico, catálogo oficial de los 9 logros con sus desbloqueos cosméticos y selección determinista del reto diario.
4. **Clases, funciones o componentes:** `calculateEloDelta`, `calculateLevelFromXp`, `getWizardRankTitle`, `getDailyChallenge`, `ACHIEVEMENTS_CATALOG`, `DEFAULT_UNLOCKED_SCENARIOS`, `DEFAULT_UNLOCKED_SKINS` e interfaz `DailyChallenge`.
5. **Entradas y salidas:** Recibe ratings, puntajes `0 | 0.5 | 1`, XP acumulada o `Date`; retorna deltas enteros, objetos de progreso de nivel y definiciones de retos.
6. **Dependencias:** `./types.ts`.
7. **Módulos que lo utilizan:** `StatisticsManager.ts`, `ProfileStatsModal.vue`, `server/utils/models.ts`, `server/utils/auth.ts`, `server/api/auth/user.js`, `server/api/games/index.post.ts`, `server/api/puzzles/attempt.post.ts`, `server/api/stats.get.ts` y `tests/chess-engine.test.ts`.
8. **Relación con otros archivos:** Asegura que el cálculo de nivel, ELO y reto diario sea idéntico en modo online (MongoDB) y en modo invitado (`localStorage`).
9. **Importancia arquitectónica:** Alta; unifica toda la economía de progresión entre frontend y backend.

#### `shared/chess/puzzles.ts`
1. **Ruta:** `shared/chess/puzzles.ts`
2. **Propósito:** Base de datos estática verificada de problemas tácticos y finales.
3. **Responsabilidad:** Proveer los 16 desafíos (`VERIFIED_CHESS_PUZZLES`) con posición FEN, secuencia UCI exacta de solución, pistas progresivas, explicación pedagógica, rating y categoría.
4. **Clases, funciones o componentes:** Constante exportada `VERIFIED_CHESS_PUZZLES: ChessPuzzle[]`.
5. **Entradas y salidas:** Exporta el arreglo inmutable de 16 objetos `ChessPuzzle`.
6. **Dependencias:** `./types.ts`.
7. **Módulos que lo utilizan:** `useChessTrainer.ts`, `server/api/puzzles.js`, `server/api/puzzles/attempt.post.ts` y `tests/puzzles-ai.test.ts`.
8. **Relación con otros archivos:** Validado contra `ChessEngine.ts` tanto en pruebas automatizadas como en el endpoint de intentos.
9. **Importancia arquitectónica:** Media-Alta; alimenta el sistema de entrenamiento táctico sin requerir consultas de red obligatorias.

---

### 10.4 Punto de Entrada Frontend y Managers del Núcleo (`app/app.vue` y `app/core/`)

#### `app/app.vue`
1. **Ruta:** `app/app.vue`
2. **Propósito:** Componente raíz de la aplicación Nuxt 4.
3. **Responsabilidad:** Cargar las tipografías de Google Fonts, establecer estilos globales de pantalla completa sin scroll (`#020617`) y montar `<TableroJuego />` estrictamente en cliente mediante `<ClientOnly>`.
4. **Clases, funciones o componentes:** Template SFC raíz.
5. **Entradas y salidas:** Renderiza el árbol DOM principal en el navegador.
6. **Dependencias:** Auto-importación de Nuxt (`ClientOnly`, `TableroJuego`).
7. **Módulos que lo utilizan:** Runtime de Nuxt 4.
8. **Relación con otros archivos:** Padre directo de `app/components/TableroJuego.vue`.
9. **Importancia arquitectónica:** Alta; evita errores de SSR al aislar las APIs exclusivas del navegador.

#### `app/core/GameManager.ts`
1. **Ruta:** `app/core/GameManager.ts`
2. **Propósito:** Coordinador central del ciclo de vida de una partida en el cliente.
3. **Responsabilidad:** Orquestar turnos, selección de casillas, jugadas legales, coronaciones pendientes, relojes locales (`setInterval` de 500 ms), peticiones asíncronas a Stockfish 18, sincronización de salas online, anuncios narrados y persistencia al concluir el duelo.
4. **Clases, funciones o componentes:** Clase `GameManager` e interfaces `GameVisualBridge`, `GameStateSnapshot`.
5. **Entradas y salidas:** Recibe en su constructor instancias de `AIManager`, `AudioManager`, `AuthenticationManager`, `StatisticsManager`, `SettingsManager`, `ErrorManager` y `MultiplayerManager`; emite snapshots reactivos `GameStateSnapshot` a sus suscriptores.
6. **Dependencias:** `ChessEngine`, `types.ts` y tipos de los 7 managers colaboradores.
7. **Módulos que lo utilizan:** `TableroJuego.vue` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Conecta la lógica pura de `ChessEngine` con la capa visual 3D a través de `attachVisuals(bridge)`.
9. **Importancia arquitectónica:** Crítica; cerebro de aplicación en el lado cliente.

#### `app/core/ThreeSceneManager.ts`
1. **Ruta:** `app/core/ThreeSceneManager.ts`
2. **Propósito:** Gestor del contexto WebGL, iluminación, atmósfera, decorados de escenarios y bucle de renderizado.
3. **Responsabilidad:** Configurar `THREE.WebGLRenderer`, las 5 luces dinámicas, la niebla `FogExp2`, las partículas climáticas, los props 3D procedurales de Hogwarts, el modo transparencia para AR y el bucle `setAnimationLoop` con hooks por fotograma.
4. **Clases, funciones o componentes:** Clase `ThreeSceneManager`.
5. **Entradas y salidas:** Recibe el `HTMLElement` contenedor y `SettingsManager`; expone `scene`, `renderer`, luces, `addFrameHook`, `startLoop`, `applyQuality`, `applyScenario`, `applyTimeOfDay`, `applyWeather`, `setArTransparencyMode` y `dispose`.
6. **Dependencias:** `three`, `types.ts`, `SettingsManager.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Aloja el `boardGroup` de `ChessBoardManager` y renderiza con la cámara de `CameraController`.
9. **Importancia arquitectónica:** Crítica; motor base del subsistema gráfico 3D.

#### `app/core/ChessBoardManager.ts`
1. **Ruta:** `app/core/ChessBoardManager.ts`
2. **Propósito:** Constructor geométrico del tablero 3D, resaltados visuales tácticos y motor de raycasting.
3. **Responsabilidad:** Construir el marco, filete dorado, 64 casillas sin Z-fighting y 32 placas de coordenadas con texturas cacheadas; colorear estados tácticos, dibujar anillos y flechas 3D de pistas, y traducir coordenadas NDC o rayos WebXR en casillas algebraicas.
4. **Clases, funciones o componentes:** Clase `ChessBoardManager`, funciones `squareToWorld`, `worldToSquare`, constante `BOARD_FILES` e interfaz `BoardHighlightState`.
5. **Entradas y salidas:** Recibe `THREE.Scene` y `ScenarioId`; devuelve nombres de casilla (`"e4"`) o puntos `THREE.Vector3` en el plano de arrastre.
6. **Dependencias:** `three`, `types.ts`, `SettingsManager.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`, `ChessPieceManager.ts` y `AnimationManager.ts` (usan `squareToWorld`).
8. **Relación con otros archivos:** Su `boardGroup` es el contenedor padre de todas las piezas gestionadas por `ChessPieceManager` y el nodo transformado en AR por `ARManager`.
9. **Importancia arquitectónica:** Crítica; puente espacial entre la entrada del usuario y la cuadrícula algebraica.

#### `app/core/ChessPieceManager.ts`
1. **Ruta:** `app/core/ChessPieceManager.ts`
2. **Propósito:** Gestor de carga, normalización, materiales, LOD y ciclo de vida de las piezas 3D.
3. **Responsabilidad:** Generar fallbacks `LatheGeometry` instantáneos, cargar progresivamente los `.lod.glb` y `.glb` (o `.stl`), normalizar escalas y pivotes, aplicar los 5 skins PBR o el shader GLSL holográfico y sincronizar incrementalmente (*diff*) las piezas en escena.
4. **Clases, funciones o componentes:** Clase `ChessPieceManager`.
5. **Entradas y salidas:** Recibe `boardGroup` y arreglos `BoardPiece[]`; administra los `THREE.Group` de cada casilla ocupada y reporta progreso `0–100%`.
6. **Dependencias:** `three`, `STLLoader.js`, `GLTFLoader.js`, `types.ts`, `useHologramShader.ts`, `SettingsManager.ts`, `ChessBoardManager.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue` y `AnimationManager.ts`.
8. **Relación con otros archivos:** Consume los 12 modelos de `public/models/optimized/` (y los 6 `.stl` de `public/models/`).
9. **Importancia arquitectónica:** Crítica; responsable del rendimiento de memoria GPU y fidelidad visual de las piezas.

#### `app/core/CameraController.ts`
1. **Ruta:** `app/core/CameraController.ts`
2. **Propósito:** Controlador de perspectiva 3D y navegación de cámara.
3. **Responsabilidad:** Configurar `PerspectiveCamera` y `OrbitControls` multitáctiles, gestionar las 6 cámaras predefinidas, invertir perspectiva Blancas/Negras, seguir la última pieza movida y ejecutar paneos cinematográficos con GSAP.
4. **Clases, funciones o componentes:** Clase `CameraController`, constante `CAMERA_PRESETS` e interfaz `CameraPresetSpec`.
5. **Entradas y salidas:** Recibe el contenedor DOM y `renderer.domElement`; actualiza matrices de cámara en cada fotograma.
6. **Dependencias:** `three`, `OrbitControls.js`, `gsap`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Entrega `camera` a `ThreeSceneManager` para renderizado y a `ChessBoardManager` para raycasting.
9. **Importancia arquitectónica:** Alta; define la ergonomía visual en escritorio y móvil.

#### `app/core/AnimationManager.ts`
1. **Ruta:** `app/core/AnimationManager.ts`
2. **Propósito:** Motor de animaciones cinemáticas de jugadas y sistemas de partículas mágicas 3D.
3. **Responsabilidad:** Ejecutar líneas de tiempo GSAP para entradas, levitación gestual, arcos parabólicos, capturas normales y al paso, enroques, coronaciones y explosiones de partículas con gravedad.
4. **Clases, funciones o componentes:** Clase `AnimationManager`.
5. **Entradas y salidas:** Recibe `boardGroup`, `ChessPieceManager` y objetos `MoveRecord`; invoca el callback `onComplete` al concluir la línea de tiempo.
6. **Dependencias:** `three`, `gsap`, `types.ts`, `ChessBoardManager.ts`, `ChessPieceManager.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue` (conectado al `GameVisualBridge` de `GameManager`).
8. **Relación con otros archivos:** Opera exclusivamente sobre los `THREE.Group` expuestos por `ChessPieceManager`.
9. **Importancia arquitectónica:** Alta; materializa la sensación mágica del tablero sin acoplarse a `chess.js`.

#### `app/core/AIManager.ts`
1. **Ruta:** `app/core/AIManager.ts`
2. **Propósito:** Gestor del motor Stockfish 18 WASM, personalidades de juego y motor de análisis/entrenamiento.
3. **Responsabilidad:** Administrar el Web Worker UCI local, aplicar las 5 personalidades (`AI_PROFILES`), parsear salida UCI normalizada a Blancas, evaluar posiciones con `MultiPV`, ejecutar revisiones completas de partida calculando `cpLoss` y precisión %, y ofrecer búsqueda heurística de respaldo.
4. **Clases, funciones o componentes:** Clase `AIManager`, constante `AI_PROFILES` y funciones puras exportadas `parseUciInfoLine`, `evalToCentipawns`, `classifyMoveQuality`, `generateMoveCoachExplanation`, `pickMoveForProfile`.
5. **Entradas y salidas:** Recibe cadenas FEN o historiales `MoveRecord[]`; retorna jugadas UCI (`"e2e4"`), `PositionEvaluation` o `GameAnalysisSummary`.
6. **Dependencias:** `ChessEngine.ts`, `types.ts`, `/stockfish/stockfish-18-lite-single.js` (y fallback `/ia-worker.js`).
7. **Módulos que lo utilizan:** `GameManager.ts`, `TableroJuego.vue`, `MainMenuModal.vue`, `tests/puzzles-ai.test.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Alimenta tanto al oponente bot como a `AnalysisPanel.vue` y las recomendaciones de `useChessTrainer.ts`.
9. **Importancia arquitectónica:** Crítica; provee IA de nivel Gran Maestro sin coste de servidor.

#### `app/core/HandTrackingManager.ts`
1. **Ruta:** `app/core/HandTrackingManager.ts`
2. **Propósito:** Subsistema de visión artificial y reconocimiento de gestos con webcam.
3. **Responsabilidad:** Gestionar permisos `getUserMedia`, inicializar MediaPipe `HandLandmarker` (GPU/CPU), detectar 21 puntos, clasificar gestos biomecánicos, filtrar temblor (`AdaptivePointFilter`), aplicar histéresis, dibujar el esqueleto 2D y recuperar piezas con seguridad si se pierde la mano.
4. **Clases, funciones o componentes:** Clases `HandTrackingManager` y `AdaptivePointFilter`, funciones `classifyHandLandmarks` y `dist2D`, e interfaces de configuración/estado.
5. **Entradas y salidas:** Recibe elementos `<video>` y `<canvas>` más configuración de calibración; dispara callbacks `onHoverMove`, `onGrabStart`, `onDragMove`, `onDropRelease`, `onGrabCancel` y `onStateChange`.
6. **Dependencias:** `@mediapipe/tasks-vision`.
7. **Módulos que lo utilizan:** `app/composables/useHandTracking.ts` y `tests/hand-tracking.test.ts`.
8. **Relación con otros archivos:** Sus coordenadas NDC son proyectadas sobre el tablero 3D en `TableroJuego.vue` mediante `ChessBoardManager`.
9. **Importancia arquitectónica:** Alta; habilita la interacción gestual sin contacto.

#### `app/core/ARManager.ts`
1. **Ruta:** `app/core/ARManager.ts`
2. **Propósito:** Controlador de sesiones de Realidad Aumentada WebXR y modo alternativo de sobremesa.
3. **Responsabilidad:** Consultar soporte `immersive-ar`, iniciar sesiones con `hit-test` y `dom-overlay`, posicionar la retícula 3D sobre superficies reales, anclar/escalar/rotar/trasladar el `boardGroup`, emitir rayos de selección desde el controlador XR y restaurar la escena al salir.
4. **Clases, funciones o componentes:** Clase `ARManager` e interfaces `ARStateSnapshot`, `ARCallbacks`.
5. **Entradas y salidas:** Recibe `WebGLRenderer`, `Scene`, `boardGroup` y `XRFrame`; emite estado reactivo y rayos `(origin, direction)`.
6. **Dependencias:** `three` y WebXR Device API del navegador.
7. **Módulos que lo utilizan:** `app/composables/useWebXR.ts`.
8. **Relación con otros archivos:** Coordina con `ThreeSceneManager.setArTransparencyMode` y `ChessBoardManager.getSquareFromRay`.
9. **Importancia arquitectónica:** Media-Alta; extiende la escena Three.js a dispositivos móviles ARCore y visores XR.

#### `app/core/MultiplayerManager.ts`
1. **Ruta:** `app/core/MultiplayerManager.ts`
2. **Propósito:** Cliente de red en tiempo real para partidas online.
3. **Responsabilidad:** Gestionar la conexión `socket.io-client` hacia `server.js`, adjuntar el JWT del usuario autenticado, persistir el `sessionToken` de sala en `sessionStorage` para reconexión automática y encapsular todas las emisiones y escuchas de eventos Socket.io.
4. **Clases, funciones o componentes:** Clase `MultiplayerManager` e interfaz `MultiplayerCallbacks`.
5. **Entradas y salidas:** Recibe `serverUrl` y callbacks; expone métodos `connect`, `createRoom`, `joinRoomByCode`, `startMatchmaking`, `cancelMatchmaking`, `spectateRoom`, `sendMove`, `offerDraw`, `respondDraw`, `resign`, `leaveRoom` y `disconnect`.
6. **Dependencias:** `socket.io-client`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`, `GameManager.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Contraparte exacta en cliente de `server.js`.
9. **Importancia arquitectónica:** Alta; canal único de comunicación WebSocket.

#### `app/core/AuthenticationManager.ts`
1. **Ruta:** `app/core/AuthenticationManager.ts`
2. **Propósito:** Gestor de identidad, sesión y sincronización de preferencias en el cliente.
3. **Responsabilidad:** Ejecutar peticiones `fetch` autenticadas (`credentials: 'include'` + respaldo `Bearer`) contra `/api/auth/*`, mantener el perfil reactivo en memoria, gestionar `loginWithGoogle(credential)` y limpiar sesión local y auto-selección de GIS al cerrar sesión.
4. **Clases, funciones o componentes:** Clase `AuthenticationManager` e interfaz `AuthResponse`.
5. **Entradas y salidas:** Recibe credenciales o ID token de Google; emite `(user, token)` a sus suscriptores y devuelve `AuthResponse`.
6. **Dependencias:** `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`, `AuthModal.vue`, `StatisticsManager.ts`, `GameManager.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Consume todos los endpoints de `server/api/auth/*`.
9. **Importancia arquitectónica:** Alta; centraliza el estado de sesión en toda la interfaz.

#### `app/core/StatisticsManager.ts`
1. **Ruta:** `app/core/StatisticsManager.ts`
2. **Propósito:** Gestor híbrido (nube / local) de estadísticas, ELO, XP, logros, desbloqueos e historial.
3. **Responsabilidad:** Sincronizar con `GET /api/stats`, `POST /api/games` y `POST /api/puzzles/attempt` cuando el usuario está autenticado, o calcular y persistir exactamente las mismas métricas en `localStorage['hp_chess_real_stats_v1']` en modo invitado u offline.
4. **Clases, funciones o componentes:** Clase `StatisticsManager` e interfaces `RecordedGameEntry`, `ComputedStatsSnapshot`.
5. **Entradas y salidas:** Recibe `AuthenticationManager` y datos de partidas/puzzles completados; devuelve `ComputedStatsSnapshot` y recompensas recién desbloqueadas.
6. **Dependencias:** `shared/chess/elo.ts`, `types.ts`, `AuthenticationManager.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`, `GameManager.ts`, `MainMenuModal.vue`, `ProfileStatsModal.vue` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Garantiza paridad funcional entre usuarios registrados en MongoDB Atlas e invitados.
9. **Importancia arquitectónica:** Alta; motor de persistencia de progreso en cliente.

#### `app/core/AudioManager.ts`
1. **Ruta:** `app/core/AudioManager.ts`
2. **Propósito:** Subsistema integral de sonido, música ambiental y síntesis de voz.
3. **Responsabilidad:** Reproducir `menu-intro.mp3` en bucle con *fade-in* (900 ms), *fade-out* (600 ms) y desbloqueo automático ante bloqueo de *autoplay* del navegador; reproducir los 4 SFX `.mp3` reales; sintetizar 13 efectos mágicos y arpegios ambientales adaptados al acorde de cada escenario con Web Audio API; y narrar eventos en español (`es-MX`) con `speechSynthesis`.
4. **Clases, funciones o componentes:** Clase `AudioManager`, tipo `SfxEvent` e interfaz `MenuIntroState`.
5. **Entradas y salidas:** Recibe `SettingsManager` y eventos de juego; genera salida de audio multicanal (maestro, música, SFX, voz).
6. **Dependencias:** `types.ts`, `SettingsManager.ts`, `public/sounds/*.mp3`, Web Audio API y Web Speech API.
7. **Módulos que lo utilizan:** `TableroJuego.vue`, `GameManager.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Escucha cambios reactivos de volumen/escenario desde `SettingsManager`.
9. **Importancia arquitectónica:** Media-Alta; responsable de la inmersión audiovisual.

#### `app/core/SettingsManager.ts`
1. **Ruta:** `app/core/SettingsManager.ts`
2. **Propósito:** Repositorio central de configuración gráfica, estética, sonora y de accesibilidad/gestos.
3. **Responsabilidad:** Definir los catálogos maestros `QUALITY_PROFILES` (4), `SCENARIOS` (5), `PIECE_SKINS` (5) y `DEFAULT_USER_SETTINGS`, validar rangos numéricos (*clamping*), persistir en `localStorage['hp_chess_3d_settings_v2']` y notificar cambios en tiempo real.
4. **Clases, funciones o componentes:** Clase `SettingsManager`, constantes `QUALITY_PROFILES`, `SCENARIOS`, `PIECE_SKINS`, `DEFAULT_USER_SETTINGS` e interfaces asociadas.
5. **Entradas y salidas:** Recibe parches `Partial<UserSettings>`; emite `UserSettings` validados y devuelve el `QualityProfile` efectivo.
6. **Dependencias:** `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`, `ThreeSceneManager.ts`, `ChessBoardManager.ts`, `ChessPieceManager.ts`, `AudioManager.ts`, `GameManager.ts`, `MainMenuModal.vue`, `SettingsModal.vue`, `ProfileStatsModal.vue` y pruebas.
8. **Relación con otros archivos:** Sincroniza sus claves con MongoDB Atlas a través de `AuthenticationManager.savePreferences` → `PUT /api/auth/profile`.
9. **Importancia arquitectónica:** Alta; gobierna la configuración transversal de todos los subsistemas.

#### `app/core/ErrorManager.ts`
1. **Ruta:** `app/core/ErrorManager.ts`
2. **Propósito:** Bus centralizado de notificaciones de interfaz y reporte controlado de errores.
3. **Responsabilidad:** Registrar hasta 50 eventos tipados (`info`, `success`, `warning`, `error`), aislar fallos en suscriptores y alimentar la pila de *toasts* de `TableroJuego.vue`.
4. **Clases, funciones o componentes:** Clase `ErrorManager`, tipo `NotificationSeverity` e interfaz `AppNotification`.
5. **Entradas y salidas:** Recibe `(source, message, severity, details?)`; emite objetos `AppNotification`.
6. **Dependencias:** Ninguna.
7. **Módulos que lo utilizan:** `TableroJuego.vue`, `GameManager.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Canal estándar de retroalimentación al usuario desde los managers sin acoplarlos al DOM.
9. **Importancia arquitectónica:** Media; estandariza la observabilidad en cliente.

---

### 10.5 Composables Reactivos (`app/composables/`)

#### `app/composables/useChessTrainer.ts`
1. **Ruta:** `app/composables/useChessTrainer.ts`
2. **Propósito:** Estado reactivo y motor pedagógico del entrenador de puzzles.
3. **Responsabilidad:** Filtrar el catálogo de 16 puzzles por categoría/dificultad, gestionar pistas, evaluar jugadas del jugador paso a paso (incluyendo respuestas automáticas del rival y mates equivalentes), calcular puntuación/rachas en `localStorage['hp_chess_trainer_progress_v1']` y generar recomendaciones de entrenamiento a partir del análisis de Stockfish.
4. **Clases, funciones o componentes:** Función `useChessTrainer()` e interfaz `PuzzleSessionState`.
5. **Entradas y salidas:** Recibe jugadas UCI e instancias `ChessEngine` o `AnalyzedMove[]`; expone `refs` reactivos y métodos `syncFromApi`, `startPuzzle`, `requestHint`, `evaluatePlayerMove`, `buildCoachingRecommendations`.
6. **Dependencias:** `vue`, `ChessEngine.ts`, `puzzles.ts`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue` y `tests/puzzles-ai.test.ts`.
8. **Relación con otros archivos:** Alimenta `TrainerModal.vue` y el banner de puzzle activo del tablero.
9. **Importancia arquitectónica:** Media-Alta; encapsula toda la lógica del modo `puzzle`.

#### `app/composables/useHandTracking.ts`
1. **Ruta:** `app/composables/useHandTracking.ts`
2. **Propósito:** Puente reactivo Vue 3 sobre `HandTrackingManager`.
3. **Responsabilidad:** Exponer el estado del seguimiento de manos como `ref`s de Vue y destruir automáticamente la instancia y la cámara en `onBeforeUnmount`.
4. **Clases, funciones o componentes:** Función `useHandTracking(callbacks)`.
5. **Entradas y salidas:** Recibe callbacks de interacción NDC; retorna `refs` reactivos y `startCamera`, `stopCamera`, `updateCalibration`.
6. **Dependencias:** `vue`, `HandTrackingManager.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Conecta `HandTrackingManager.ts` con `HandTrackingHud.vue`.
9. **Importancia arquitectónica:** Media; adapta la clase imperativa al ciclo de vida declarativo de Vue.

#### `app/composables/useHologramShader.ts`
1. **Ruta:** `app/composables/useHologramShader.ts`
2. **Propósito:** Factoría de materiales GLSL para piezas holográficas.
3. **Responsabilidad:** Compilar los shaders de vértices y fragmentos con iluminación de borde Fresnel, ondas de escaneo temporales (`uTime`) y cambio cromático al seleccionar (`uSelected`).
4. **Clases, funciones o componentes:** Función `useHologramShader()` que retorna `createHologramMaterial`, `createPieceMaterial` y `updateHologramTime`.
5. **Entradas y salidas:** Recibe color hexadecimal, bandera `isSelected` y `deltaSeconds`; devuelve instancias `THREE.ShaderMaterial`.
6. **Dependencias:** `three`.
7. **Módulos que lo utilizan:** `ChessPieceManager.ts`.
8. **Relación con otros archivos:** Actualizado en cada fotograma desde el hook de `ThreeSceneManager` en `TableroJuego.vue`.
9. **Importancia arquitectónica:** Media; provee el efecto visual avanzado del skin desbloqueable `hologram_arcane`.

#### `app/composables/useWebXR.ts`
1. **Ruta:** `app/composables/useWebXR.ts`
2. **Propósito:** Puente reactivo Vue 3 sobre `ARManager`.
3. **Responsabilidad:** Exponer soporte, estado de anclaje, escala, rotación y mensajes WebXR como `ref`s de Vue, garantizando limpieza con `manager.dispose()` al desmontar.
4. **Clases, funciones o componentes:** Función `useWebXR(options)`.
5. **Entradas y salidas:** Recibe callbacks `onSelectRay` y `onSessionToggle`; retorna estado reactivo y métodos de control AR.
6. **Dependencias:** `vue`, `three`, `ARManager.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Conecta `ARManager.ts` con los controles AR de `HandTrackingHud.vue` y `GameHudTopBar.vue`.
9. **Importancia arquitectónica:** Media; integra WebXR limpiamente en el ecosistema Vue.

---

### 10.6 Componentes de Interfaz Vue SFC (`app/components/`)

#### `app/components/TableroJuego.vue`
1. **Ruta:** `app/components/TableroJuego.vue`
2. **Propósito:** Componente orquestador principal de la aplicación.
3. **Responsabilidad:** Instanciar e interconectar los 15 managers y 3 composables de interacción, alojar el contenedor WebGL, gestionar eventos de puntero/teclado/gestos/AR, controlar la transición mágica *Lumos*, coordinar la apertura de todos los paneles/modales y liberar todos los recursos al desmontarse.
4. **Clases, funciones o componentes:** Componente SFC con `<script setup lang="ts">` (1,633 líneas).
5. **Entradas y salidas:** Sin props externas; coordina el estado global de cliente y despacha props/eventos hacia los 12 subcomponentes hijos.
6. **Dependencias:** `vue`, `three`, todos los módulos de `app/core/*`, `app/composables/*`, `shared/chess/types.ts` y los 12 componentes de `app/components/*`.
7. **Módulos que lo utilizan:** `app/app.vue`.
8. **Relación con otros archivos:** Nodo raíz de integración de toda la capa cliente.
9. **Importancia arquitectónica:** Crítica; punto de ensamblaje de toda la experiencia interactiva.

#### `app/components/MainMenuModal.vue`
1. **Ruta:** `app/components/MainMenuModal.vue`
2. **Propósito:** Menú principal cinematográfico inspirado en Hogwarts.
3. **Responsabilidad:** Presentar el estado del jugador y el reto diario, permitir configurar reloj, personalidad de Stockfish, color, escenario, clima y ciclo horario, renderizar un `<canvas>` 2D propio con chispas flotantes y estela dorada de varita, controlar la música de intro y dar acceso a los 4 portales de juego (las 4 Casas), perfil, autenticación, ajustes y tutorial.
4. **Clases, funciones o componentes:** Componente SFC `MainMenuModal`.
5. **Entradas y salidas:** Props: `user`, `stats`, `settings`, `engineName`, `canResume`, `menuIntroPlaying`, `menuIntroBlocked`, `muted`. Emite 12 eventos tipados (`start-bot`, `start-local`, `open-multiplayer`, `open-trainer`, `open-profile`, `open-settings`, `open-auth`, `logout`, `toggle-intro-audio`, `open-tutorial`, `update-settings`, `close`).
6. **Dependencias:** `vue`, `AIManager.ts`, `SettingsManager.ts`, `StatisticsManager.ts`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Punto de partida de todas las sesiones de juego.
9. **Importancia arquitectónica:** Alta; fachada visual principal de la aplicación.

#### `app/components/TutorialModal.vue`
1. **Ruta:** `app/components/TutorialModal.vue`
2. **Propósito:** Guía interactiva estilo grimorio de 6 pasos para nuevos jugadores.
3. **Responsabilidad:** Explicar modos de juego, reglas y controles, cámaras/escenarios, IA/puzzles, gestos MediaPipe/WebXR y multijugador/rendimiento, con navegación por teclado (`←`, `→`, `Esc`) y casilla para recordar omisión en `localStorage`.
4. **Clases, funciones o componentes:** Componente SFC `TutorialModal`.
5. **Entradas y salidas:** Sin props; emite `complete(dontShowAgain)` y `skip(dontShowAgain)`.
6. **Dependencias:** `vue`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Controlado por la clave `hp_chess_tutorial_seen_v1` y reabrible desde `MainMenuModal.vue`.
9. **Importancia arquitectónica:** Media; onboarding de usuario.

#### `app/components/AuthModal.vue`
1. **Ruta:** `app/components/AuthModal.vue`
2. **Propósito:** Modal unificado de inicio de sesión, registro local, recuperación de contraseña y botón oficial de Google Identity Services.
3. **Responsabilidad:** Validar formularios locales, cargar dinámicamente `https://accounts.google.com/gsi/client` cuando `NUXT_PUBLIC_GOOGLE_CLIENT_ID` está configurado, renderizar el botón de Google adaptado al ancho del modal y delegar la autenticación en `AuthenticationManager`.
4. **Clases, funciones o componentes:** Componente SFC `AuthModal`.
5. **Entradas y salidas:** Prop: `authManager`. Emite `auth-success(user)` y `close`.
6. **Dependencias:** `vue`, `AuthenticationManager.ts`, `types.ts`, `useRuntimeConfig`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Inicia los flujos hacia `/api/auth/login`, `/api/auth/register`, `/api/auth/recover` y `/api/auth/google`.
9. **Importancia arquitectónica:** Alta; interfaz de entrada de identidad local y federada.

#### `app/components/GameHudTopBar.vue`
1. **Ruta:** `app/components/GameHudTopBar.vue`
2. **Propósito:** Barra de control superior durante la partida.
3. **Responsabilidad:** Mostrar turno activo, alertas de jaque/fin, modo actual e indicador de cálculo de Stockfish, y ofrecer selectores rápidos de cámara, volteo de tablero, activación de manos MediaPipe, WebXR AR, panel de análisis, puzzles, lobby online, perfil, planilla, silencio y ajustes.
4. **Clases, funciones o componentes:** Componente SFC `GameHudTopBar`.
5. **Entradas y salidas:** 13 props de estado booleano/enum; emite 13 eventos de acción hacia `TableroJuego.vue`.
6. **Dependencias:** `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Barra de navegación persistente fuera del menú principal.
9. **Importancia arquitectónica:** Media-Alta; control operativo en tiempo de partida.

#### `app/components/ScoresheetPanel.vue`
1. **Ruta:** `app/components/ScoresheetPanel.vue`
2. **Propósito:** Planilla oficial de anotación algebraica y panel de acciones de partida.
3. **Responsabilidad:** Mostrar nombres de jugadores, ventaja numérica de material, glifos de piezas capturadas, tabla desplazable de movimientos SAN por pares y botones para Deshacer, copiar FEN, copiar PGN, Tablas, Rendirse y Reiniciar.
4. **Clases, funciones o componentes:** Componente SFC `ScoresheetPanel`.
5. **Entradas y salidas:** Props: `whiteName`, `blackName`, `history`, `material`, `fen`, `pgn`, `mode`, `isGameOver`, `isSpectator`. Emite `undo`, `draw`, `resign`, `reset`.
6. **Dependencias:** `vue`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Refleja en tiempo real el historial producido por `ChessEngine`.
9. **Importancia arquitectónica:** Media-Alta; interfaz estándar de torneo y exportación FEN/PGN.

#### `app/components/AnalysisPanel.vue`
1. **Ruta:** `app/components/AnalysisPanel.vue`
2. **Propósito:** Panel lateral de evaluación en vivo con Stockfish 18 y revisión completa post-partida.
3. **Responsabilidad:** Renderizar la barra de ventaja blanco/negro, profundidad, líneas `MultiPV`, botón de mejor jugada 3D y el informe completo de precisión %, consejo del entrenador y clasificación coloreada jugada por jugada.
4. **Clases, funciones o componentes:** Componente SFC `AnalysisPanel`.
5. **Entradas y salidas:** Props: `engineName`, `evaluation`, `evaluating`, `analyzingGame`, `analysisProgress`, `summary`, `coachTip`, `historyLength`. Emite `close`, `evaluate-now`, `show-best-hint`, `analyze-game`, `inspect-fen`.
6. **Dependencias:** `vue`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Visualiza las estructuras `PositionEvaluation` y `GameAnalysisSummary` de `AIManager.ts`.
9. **Importancia arquitectónica:** Media-Alta; interfaz de aprendizaje asistido por IA.

#### `app/components/HandTrackingHud.vue`
1. **Ruta:** `app/components/HandTrackingHud.vue`
2. **Propósito:** HUD visual para el seguimiento de manos MediaPipe y los controles de sesión WebXR AR.
3. **Responsabilidad:** Mostrar el vídeo espejado de la cámara con el `<canvas>` del esqueleto de 21 puntos, calidad de señal, gesto detectado, casilla apuntada, estimación de distancia, control deslizante de sensibilidad, cursor flotante en pantalla y barra de anclaje/escala/rotación AR.
4. **Clases, funciones o componentes:** Componente SFC `HandTrackingHud` (expone `videoEl` y `canvasEl` vía `defineExpose`).
5. **Entradas y salidas:** 13 props de estado gestual y AR; emite 7 eventos de calibración y transformación espacial.
6. **Dependencias:** `vue`, `HandTrackingManager.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Provee las referencias DOM `<video>` y `<canvas>` consumidas por `useHandTracking` / `HandTrackingManager`.
9. **Importancia arquitectónica:** Media-Alta; retroalimentación visual indispensable para control gestual y AR.

#### `app/components/MultiplayerModal.vue`
1. **Ruta:** `app/components/MultiplayerModal.vue`
2. **Propósito:** Lobby de creación, búsqueda, unión y observación de partidas multijugador online.
3. **Responsabilidad:** Configurar salas nuevas (ritmo, incremento, color, privacidad), lanzar/cancelar matchmaking rápido, unirse o espectar por código de 6 caracteres y listar salas públicas activas en vivo.
4. **Clases, funciones o componentes:** Componente SFC `MultiplayerModal`.
5. **Entradas y salidas:** Props: `connectionStatus`, `connectionMessage`, `activeRoom`, `publicRooms`, `isSearching`. Emite `close`, `create-room`, `join-room`, `spectate-room`, `matchmaking`, `cancel-matchmaking`, `refresh-rooms`, `leave-room`.
6. **Dependencias:** `vue`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Interfaz directa sobre `MultiplayerManager.ts`.
9. **Importancia arquitectónica:** Media-Alta; puerta de entrada al subsistema Socket.io.

#### `app/components/ProfileStatsModal.vue`
1. **Ruta:** `app/components/ProfileStatsModal.vue`
2. **Propósito:** Panel de perfil del jugador, analítica de rendimiento, logros, inventario cosmético e historial.
3. **Responsabilidad:** Mostrar barra de nivel/XP, estado del reto diario, 8 KPIs competitivos, gráfica poligonal SVG de evolución de ELO coloreada por resultado, cuadrícula de los 9 logros, selector de skins/escenarios desbloqueados y lista de partidas recientes indicando fuente (`MongoDB` o `Local`).
4. **Clases, funciones o componentes:** Componente SFC `ProfileStatsModal`.
5. **Entradas y salidas:** Props: `user`, `stats`, `currentSkin`, `currentScenario`. Emite `close`, `equip-skin`, `equip-scenario`.
6. **Dependencias:** `vue`, `shared/chess/elo.ts`, `SettingsManager.ts`, `StatisticsManager.ts`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Presenta el `ComputedStatsSnapshot` generado por `StatisticsManager` y `/api/stats`.
9. **Importancia arquitectónica:** Media-Alta; visualizador completo de progresión y persistencia.

#### `app/components/TrainerModal.vue`
1. **Ruta:** `app/components/TrainerModal.vue`
2. **Propósito:** Selector interactivo de desafíos tácticos del entrenador.
3. **Responsabilidad:** Mostrar puntuación acumulada, racha y progreso (`resueltos/16`), filtrar por categoría y dificultad, lanzar un puzzle aleatorio no resuelto o elegir uno específico.
4. **Clases, funciones o componentes:** Componente SFC `TrainerModal`.
5. **Entradas y salidas:** Props de estado de `useChessTrainer`; emite `close`, `select-puzzle`, `start-random`, `update-category`, `update-difficulty`.
6. **Dependencias:** `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Interfaz visual de `useChessTrainer.ts`.
9. **Importancia arquitectónica:** Media; catálogo de entrenamiento táctico.

#### `app/components/SettingsModal.vue`
1. **Ruta:** `app/components/SettingsModal.vue`
2. **Propósito:** Panel integral de configuración técnica y preferencias del usuario.
3. **Responsabilidad:** Permitir ajustar calidad 3D, velocidad de animaciones, modo rendimiento, shader holográfico, movimiento reducido, coordenadas, auto-promoción a Reina, escenario, skin, clima, hora, rotación de piezas 90°, mezclador de 3 canales de audio + narrador, calibración de 4 parámetros de MediaPipe y consulta de atajos de teclado.
4. **Clases, funciones o componentes:** Componente SFC `SettingsModal`.
5. **Entradas y salidas:** Prop: `settings`. Emite `close`, `update-settings`, `reset-defaults`, `rotate-pieces`.
6. **Dependencias:** `SettingsManager.ts`, `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Mutador visual de `SettingsManager`, cuyos cambios se propagan en caliente a Three.js, Audio, MediaPipe y MongoDB Atlas.
9. **Importancia arquitectónica:** Media-Alta; centro de control de accesibilidad y rendimiento.

#### `app/components/PromotionModal.vue`
1. **Ruta:** `app/components/PromotionModal.vue`
2. **Propósito:** Diálogo modal de selección de pieza al coronar un peón.
3. **Responsabilidad:** Presentar las 4 opciones reglamentarias FIDE (`Reina`, `Torre`, `Alfil`, `Caballo`) con glifos adaptados al color del turno activo o permitir cancelar la jugada.
4. **Clases, funciones o componentes:** Componente SFC `PromotionModal`.
5. **Entradas y salidas:** Prop: `color`. Emite `select(piece)` y `cancel`.
6. **Dependencias:** `types.ts`.
7. **Módulos que lo utilizan:** `TableroJuego.vue`.
8. **Relación con otros archivos:** Se activa cuando `gameState.pendingPromotion` no es nulo en `GameManager`.
9. **Importancia arquitectónica:** Media; imprescindible para cumplir la regla FIDE de subpromoción.

---

### 10.7 Backend Nitro: Utilidades y Endpoints (`server/`)

#### `server/utils/db.ts`
1. **Ruta:** `server/utils/db.ts`
2. **Propósito:** Gestor singleton de conexión Mongoose a MongoDB Atlas.
3. **Responsabilidad:** Abrir, reutilizar y reconectar automáticamente el pool de conexiones (`maxPoolSize: 10`, timeouts `8 s / 45 s`) y redactar credenciales en trazas de error.
4. **Clases, funciones o componentes:** `ensureDbConnection(explicitUri?)`, `sanitizeDbError`, `attachConnectionListeners`.
5. **Entradas y salidas:** Lee `MONGODB_URI`; retorna `Promise<boolean>` indicando disponibilidad real de la base de datos.
6. **Dependencias:** `mongoose`.
7. **Módulos que lo utilizan:** `session.ts`, `register.js`, `login.js`, `google.post.ts`, `recover.post.ts`, `games/index.get.ts`, `games/index.post.ts`, `stats.get.ts`, `historial.js`.
8. **Relación con otros archivos:** Puerta obligatoria antes de ejecutar cualquier consulta sobre `models.ts`.
9. **Importancia arquitectónica:** Crítica; garantiza estabilidad en funciones serverless y protección de credenciales en logs.

#### `server/utils/models.ts`
1. **Ruta:** `server/utils/models.ts`
2. **Propósito:** Definición de esquemas, validaciones e índices Mongoose del backend.
3. **Responsabilidad:** Declarar `UserSchema` (`usuarios`), `GameSchema` (`partidas`), `PuzzleAttemptSchema` (`puzzle_attempts`), sus subesquemas y sus índices (incluido el índice único parcial de `googleId`).
4. **Clases, funciones o componentes:** `UserModel`, `GameModel`, `PuzzleAttemptModel`.
5. **Entradas y salidas:** Exporta modelos Mongoose idempotentes (`mongoose.models.X || mongoose.model(...)`).
6. **Dependencias:** `mongoose`, `shared/chess/elo.ts`.
7. **Módulos que lo utilizan:** Todos los endpoints con persistencia, `session.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Define el contrato físico de almacenamiento en MongoDB Atlas.
9. **Importancia arquitectónica:** Crítica; núcleo del modelo de datos.

#### `server/utils/auth.ts`
1. **Ruta:** `server/utils/auth.ts`
2. **Propósito:** Primitivas criptográficas, validadores de entrada y serializador seguro de usuarios.
3. **Responsabilidad:** Validar formatos y tipos en registro/login (anti-NoSQL), generar nombres base para usuarios Google, hashear/verificar contraseñas `bcrypt` (12 rondas), firmar/verificar JWT de sesión (`7d`), hashear tokens de recuperación con SHA-256 y limpiar documentos Mongoose en `sanitizeUserProfile`.
4. **Clases, funciones o componentes:** `SESSION_COOKIE_NAME`, `normalizeEmail`, `isValidEmail`, `isValidUsername`, `buildGoogleUsernameBase`, `getJwtSecret`, `validateRegistrationInput`, `validateLoginInput`, `hashPassword`, `verifyPassword`, `signSessionToken`, `verifySessionToken`, `hashRecoveryToken`, `sanitizeUserProfile`.
5. **Entradas y salidas:** Recibe payloads crudos, contraseñas, tokens o documentos Mongoose; devuelve objetos validados, hashes, JWTs o `UserProfile` saneados.
6. **Dependencias:** `node:crypto`, `bcryptjs`, `jsonwebtoken`, `shared/chess/elo.ts`, `shared/chess/types.ts`.
7. **Módulos que lo utilizan:** `googleAuth.ts`, `session.ts`, todos los endpoints de `server/api/auth/*`, `games/index.post.ts`, `puzzles/attempt.post.ts`, `stats.get.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Cinturón de seguridad transversal de la API REST.
9. **Importancia arquitectónica:** Crítica; concentra toda la higiene criptográfica local y de sesión.

#### `server/utils/googleAuth.ts`
1. **Ruta:** `server/utils/googleAuth.ts`
2. **Propósito:** Verificador criptográfico autónomo de ID Tokens de Google Identity Services.
3. **Responsabilidad:** Descargar y cachear las claves públicas RSA desde el endpoint JWKS de Google respetando `Cache-Control`, validar cabecera `RS256` + `kid`, verificar firma criptográfica y comprobar estrictamente `aud`, `iss`, `exp`, `email_verified === true`, `sub`, `email` y esquema `https://` del avatar.
4. **Clases, funciones o componentes:** `GOOGLE_JWKS_URL`, `ALLOWED_GOOGLE_ISSUERS`, `validateGoogleTokenPayload`, `verifyGoogleIdToken` e interfaces `GoogleIdentityProfile`, `GooglePayloadValidationResult`, `VerifyGoogleTokenOptions`.
5. **Entradas y salidas:** Recibe `(idToken, expectedClientId, options?)`; devuelve `{ ok: true, profile }` o error tipado (`invalid_token | unverified_email | config_error`).
6. **Dependencias:** `node:crypto`, `jsonwebtoken`, `./auth.ts`.
7. **Módulos que lo utilizan:** `server/api/auth/google.post.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Valida los tokens obtenidos en el frontend por `AuthModal.vue`.
9. **Importancia arquitectónica:** Crítica; elimina la necesidad de SDKs pesados externos manteniendo verificación criptográfica completa en servidor.

#### `server/utils/session.ts`
1. **Ruta:** `server/utils/session.ts`
2. **Propósito:** Gestión de cookies H3, identificación de sesión y guardias de autorización/rate-limit.
3. **Responsabilidad:** Resolver IP del cliente, aplicar `enforceRateLimit`, emitir y borrar simétricamente la cookie `HttpOnly` `hp_chess_session`, extraer tokens de `Authorization: Bearer` o cookie, y cargar el documento `UserModel` opcional u obligatorio.
4. **Clases, funciones o componentes:** `getClientIp`, `enforceRateLimit`, `setAuthSessionCookie`, `clearAuthSessionCookie`, `extractTokenFromEvent`, `getOptionalAuthUser`, `requireAuthUser`.
5. **Entradas y salidas:** Recibe `H3Event`; muta cabeceras `Set-Cookie`, retorna instancia Mongoose `User` o lanza errores HTTP `401 / 429 / 503`.
6. **Dependencias:** `h3`, `./auth.ts`, `./rateLimit.ts`, `./db.ts`, `./models.ts`.
7. **Módulos que lo utilizan:** Todos los endpoints de `server/api/auth/*`, `server/api/games/*`, `server/api/puzzles/attempt.post.ts` y `server/api/stats.get.ts`.
8. **Relación con otros archivos:** Conecta la capa HTTP de Nitro con `auth.ts`, `rateLimit.ts` y `models.ts`.
9. **Importancia arquitectónica:** Alta; estandariza el control de acceso en todos los controladores.

#### `server/utils/rateLimit.ts`
1. **Ruta:** `server/utils/rateLimit.ts`
2. **Propósito:** Limitador de tasa de peticiones en memoria.
3. **Responsabilidad:** Contabilizar solicitudes por clave (`prefijo:ip`) dentro de ventanas temporales en milisegundos y calcular `retryAfterSeconds`.
4. **Clases, funciones o componentes:** `checkRateLimit(key, maxRequests, windowMs)` y `clearRateLimits()`.
5. **Entradas y salidas:** Recibe clave y umbrales; devuelve `{ allowed, remaining, retryAfterSeconds }`.
6. **Dependencias:** Ninguna.
7. **Módulos que lo utilizan:** `server/utils/session.ts` y `tests/auth-stats.test.ts`.
8. **Relación con otros archivos:** Protege contra fuerza bruta y spam a los endpoints de escritura y autenticación.
9. **Importancia arquitectónica:** Media-Alta; primera línea de defensa en la API REST.

#### Endpoints de Autenticación (`server/api/auth/*`)
- **`server/api/auth/register.js` (`POST /api/auth/register`):** Controlador de alta de usuarios locales. Valida payload con `validateRegistrationInput`, aplica rate limit `10/min`, comprueba unicidad de `email`/`username`, hashea contraseña con `bcrypt(12)`, crea el documento en `usuarios`, emite cookie `HttpOnly` y retorna `200` (o `400/405/409/429/500/503`).
- **`server/api/auth/login.js` (`POST /api/auth/login`):** Controlador de inicio de sesión local. Aplica rate limit `15/min`, bloquea inyección NoSQL con `validateLoginInput`, recupera `UserModel` con `.select('+password')`, rechaza cuentas sin contraseña local, verifica con `bcrypt.compare` y emite sesión JWT.
- **`server/api/auth/google.post.ts` (`POST /api/auth/google`):** Controlador de autenticación y vinculación con Google. Aplica rate limit `15/min`, obtiene `googleClientId` de `useRuntimeConfig`, verifica el ID token con `verifyGoogleIdToken`, resuelve o vincula el usuario en `usuarios` (con manejo de colisiones `409` y carreras `E11000`) y emite sesión JWT.
- **`server/api/auth/logout.post.ts` (`POST /api/auth/logout`):** Controlador de cierre de sesión que invoca `clearAuthSessionCookie(event)`.
- **`server/api/auth/user.js` (`GET /api/auth/user`):** Controlador protegido por `requireAuthUser` que devuelve el `UserProfile` saneado y el `dailyChallenge` vigente.
- **`server/api/auth/profile.put.ts` (`PUT /api/auth/profile`):** Controlador protegido (`requireAuthUser`, rate limit `30/min`) que actualiza `user.preferencias` aceptando únicamente las 22 claves de la lista blanca `allowedKeys`.
- **`server/api/auth/recover.post.ts` (`POST /api/auth/recover`):** Controlador dual (`6/min`) para solicitar token de recuperación SHA-256 (informando `status: 'unconfigured'` si no hay variables `SMTP_*`) y para establecer nueva contraseña validando expiración `resetTokenExpiresAt > new Date()`.

#### Endpoints de Partidas, Estadísticas y Puzzles (`server/api/games/*`, `puzzles/*`, `stats.get.ts`, `historial.js`, `puzzles.js`)
- **`server/api/games/index.get.ts` (`GET /api/games`):** Lista hasta 50 partidas ordenadas por `fecha: -1` (filtradas por usuario autenticado si `?mine=true`), o `{ status: 'offline', partidas: [] }` sin BD.
- **`server/api/games/index.post.ts` (`POST /api/games`):** Controlador de registro de partida finalizada (`20/min`). Re-ejecuta el `pgn` en `ChessEngine` para auditar enroques y coronaciones reales, recalcula ELO (`AI_ELO_BY_PROFILE` u `opponentElo`), XP, nivel, rachas, los 8 logros de partida y el reto diario sobre `UserModel`, y crea el registro en `GameModel`.
- **`server/api/stats.get.ts` (`GET /api/stats`):** Controlador analítico que cruza el perfil del usuario con sus últimas 100 partidas en `GameModel` para computar victorias, derrotas, tablas, `% victoria`, duración media y los últimos 20 puntos de la serie temporal ELO (`timeline`).
- **`server/api/historial.js` (`GET /api/historial`):** Endpoint ligero de retrocompatibilidad que consulta las últimas 20 partidas globales en `GameModel`.
- **`server/api/puzzles.js` (`GET /api/puzzles`):** Sirve el catálogo completo filtrado por `categoria` y `dificultad` (`?all=true`) o extrae un puzzle aleatorio de `VERIFIED_CHESS_PUZZLES`.
- **`server/api/puzzles/attempt.post.ts` (`POST /api/puzzles/attempt`):** Controlador (`40/min`) que reproduce `movesUci` sobre `ChessEngine(puzzle.fen)` para verificar legalidad y coincidencia con la solución o jaque mate, calcula puntos, inserta en `PuzzleAttemptModel` y actualiza XP, reto diario y logro `puzzle_solver_5` en `UserModel`.

---

### 10.8 Scripts de Automatización y Calidad (`scripts/`)

#### `scripts/sync-assets.mjs`
1. **Ruta:** `scripts/sync-assets.mjs`
2. **Propósito:** Sincronizador automatizado de los binarios locales de Stockfish 18.
3. **Responsabilidad:** Copiar `stockfish-18-lite-single.js` y `stockfish-18-lite-single.wasm` desde `node_modules/stockfish/bin` hacia `public/stockfish/` solo cuando faltan o difieren en tamaño.
4. **Clases, funciones o componentes:** Función `syncStockfish()`.
5. **Entradas y salidas:** Lee `node_modules/stockfish/bin/*`; escribe en `public/stockfish/*`.
6. **Dependencias:** `node:fs`, `node:path`, `node:url`.
7. **Módulos que lo utilizan:** Scripts npm `postinstall`, `dev`, `build`, `generate` y `sync:assets`.
8. **Relación con otros archivos:** Abastece los binarios cargados por `AIManager.ts` e `ia-worker.js`.
9. **Importancia arquitectónica:** Alta; permite mantener el binario WASM de 7.3 MB fuera de Git sin depender de CDNs externos.

#### `scripts/optimize-models.mjs`
1. **Ruta:** `scripts/optimize-models.mjs`
2. **Propósito:** Compilador y optimizador geométrico de modelos 3D STL a glTF 2.0 binario (`.glb`).
3. **Responsabilidad:** Parsear los 6 archivos Binary STL, convertir ejes Z-up a Y-up, decimar vértices en tiempo lineal `O(N)` a dos resoluciones de rejilla (High y LOD), recalcular normales suaves ponderadas por área y escribir los 12 archivos `.glb` y `.lod.glb`.
4. **Clases, funciones o componentes:** `parseBinarySTL`, `decimateAndIndex`, `padTo4`, `buildGlbBuffer`.
5. **Entradas y salidas:** Lee `public/models/*.stl` (83.21 MB); genera `public/models/optimized/*.glb` (0.78 MB) y `*.lod.glb` (0.27 MB).
6. **Dependencias:** `node:fs`, `node:path`, `node:url`.
7. **Módulos que lo utilizan:** Script npm `optimize:models`.
8. **Relación con otros archivos:** Sus salidas son validadas por `tests/models-components.test.ts` y cargadas por `ChessPieceManager.ts`.
9. **Importancia arquitectónica:** Alta; reduce más del 99% el peso de descarga 3D de la aplicación.

#### `scripts/lint.mjs`
1. **Ruta:** `scripts/lint.mjs`
2. **Propósito:** Verificador estático de sintaxis TypeScript/JS, compilador de plantillas Vue SFC y escáner de reglas de seguridad.
3. **Responsabilidad:** Recorrer `app/`, `server/`, `shared/`, `scripts/`, `tests/`, `nuxt.config.ts` y `server.js` (55 archivos), transformar TS/JS con `esbuild`, compilar `<script setup>` y `<template>` de todos los `.vue` con `@vue/compiler-sfc` y auditar la ausencia de `eval()`, `v-html` y comodines CORS `origin: '*'`.
4. **Clases, funciones o componentes:** `collectFiles`, `runSecurityChecks`, `lintVueFile`, `lintScriptFile`.
5. **Entradas y salidas:** Lee el código fuente; termina con código `0` si no hay errores o `1` detallando fallos de compilación.
6. **Dependencias:** `node:fs`, `node:path`, `node:url`, `esbuild`, `@vue/compiler-sfc`.
7. **Módulos que lo utilizan:** Scripts npm `lint` y `typecheck`.
8. **Relación con otros archivos:** Garantiza integridad sintáctica y prevención básica de XSS en todo el repositorio.
9. **Importancia arquitectónica:** Media-Alta; control de calidad continuo sin sobrecarga de configuración externa.

---

### 10.9 Suite de Pruebas Automatizadas (`tests/`)

Ejecutadas mediante `npm test` (`node --test tests/*.test.ts` — **8 suites, 27 pruebas en total**):

1. **`tests/chess-engine.test.ts` (10 pruebas):** Verifica movimientos legales/ilegales, turnos, Mate del Loco, ahogado (*stalemate*), enroques `O-O` y `O-O-O`, captura al paso, coronación a las 4 piezas (`q, r, b, n`), triple repetición, regla de 50 movimientos, material insuficiente, `undo`, rendición, tablas acordadas, timeout y fórmulas de ELO/XP/reto diario.
2. **`tests/auth-stats.test.ts` (5 pruebas):** Verifica bloqueo de NoSQL injection, hashing `bcrypt`, firma JWT, hash SHA-256, `sanitizeUserProfile` (nunca expone `password`, `googleId` ni `resetTokenHash`), validación exhaustiva de claims de Google (`aud`, `iss`, `exp`, `email_verified`, sanitización de `javascript:` en `picture`), validación condicional de `UserModel` con/sin contraseña, **verificación criptográfica real RS256** con par de claves RSA de 2048 bits (incluyendo rechazo de firma falsa y de ataque de confusión `HS256`), `checkRateLimit` y flujo completo `GameManager` + `StatisticsManager`.
3. **`tests/puzzles-ai.test.ts` (3 pruebas):** Recorre los 16 puzzles de `VERIFIED_CHESS_PUZZLES` comprobando validez FEN, legalidad de cada jugada y mate exacto en 1/2/3; prueba `parseUciInfoLine` (inversión de signo en turno negro), `classifyMoveQuality`, `pickMoveForProfile` (defensivo vs agresivo) y resolución multi-jugada en `useChessTrainer` con *La Partida de la Ópera*.
4. **`tests/models-components.test.ts` (3 pruebas):** Parsea los 12 archivos `.glb` y `.lod.glb` con `THREE.GLTFLoader` verificando presencia de malla, vértices `> 100`, normales, índices `>= 300` y reducción `> 95%`; compila todos los `.vue` de `app/components/` con `@vue/compiler-sfc`; y verifica independencia entre cosméticos de `SettingsManager` y el FEN de `ChessEngine`.
5. **`tests/hand-tracking.test.ts` (2 pruebas):** Evalúa `classifyHandLandmarks` sobre vectores sintéticos de 21 articulaciones para `FIST`, `POINTING`, `CANCEL` y `OPEN_HAND`, y comprueba la zona muerta y suavizado de `AdaptivePointFilter`.
6. **`tests/multiplayer.test.ts` (2 pruebas):** Levanta instancias reales de `createChessSocketServer` en puertos locales efímeros y conecta clientes `socket.io-client` reales para verificar creación/unión por código, modo espectador, bloqueo anti-trampa (`SPECTATOR_READONLY`, `NOT_YOUR_TURN`, `ILLEGAL_MOVE`), Mate del Loco sincronizado, matchmaking automático y acuerdo de tablas.
7. **`tests/api-e2e.test.ts` (1 prueba integral — se omite limpiamente si no existe `.output/server/index.mjs`):** Lanza el servidor Nitro compilado en el puerto `3199` y verifica por HTTP real las cabeceras de seguridad (incluida `COOP: same-origin-allow-popups`), `/api/puzzles?all=true`, protección `401` en `/api/auth/user`, bloqueo NoSQL en `/api/auth/login`, validación `400` en `/api/auth/register`, `/api/auth/logout`, estado `503` controlado en `/api/auth/google` sin Client ID, `/api/stats` y descarga estática `200 OK` de `rey.glb`, `stockfish-18-lite-single.js` y `menu-intro.mp3`.
8. **`tests/smoke.test.ts` (1 prueba):** Comprueba disponibilidad de `chess.js` (20 movimientos iniciales) y existencia en disco de los 6 `.stl`, los 5 `.mp3`, los 2 archivos de Stockfish 18 y `.env.example`.

---

### 10.10 Recursos Multimedia, Web Workers y Activos Estáticos (`public/`)

*(Los 18 archivos 3D `.stl`, `.glb` y `.lod.glb` y los 3 fondos `.webp` ya están detallados con métricas exactas en las tablas de las secciones [2.4](#24-metricas-exactas-de-compresion-y-poligonaje) y [2.9](#29-tabla-maestra-de-modelos-3d-y-recursos-visuales)).*

| Recurso en `public/` | Formato | Tamaño Real | Uso Comprobable en la Aplicación |
| :--- | :---: | ---: | :--- |
| `public/sounds/menu-intro.mp3` | Audio MP3 | 3,177,951 B (3.03 MB) | Tema musical principal reproducido en bucle con *fade-in*/*fade-out* por `AudioManager.playMenuIntro()` mientras `MainMenuModal.vue` está abierto. |
| `public/sounds/capture.mp3` | Audio MP3 | 181,394 B (177.1 KB) | Efecto sonoro precargado por `AudioManager` para capturas normales y al paso (`playSfx('capture')`). |
| `public/sounds/gameover.mp3` | Audio MP3 | 70,080 B (68.4 KB) | Efecto sonoro al concluir una partida por jaque mate, tablas, rendición o tiempo (`playSfx('gameover')`). |
| `public/sounds/check.mp3` | Audio MP3 | 29,927 B (29.2 KB) | Efecto de alerta cuando un movimiento deja en jaque al rey rival (`playSfx('check')`). |
| `public/sounds/move.mp3` | Audio MP3 | 11,040 B (10.8 KB) | Efecto de sonido de desplazamiento limpio de pieza sobre el tablero (`playSfx('move')`). |
| `public/stockfish/stockfish-18-lite-single.js` | JS Worker | 21,429 B (20.9 KB) | Cargador JavaScript oficial de Stockfish 18 sincronizado por `scripts/sync-assets.mjs` e instanciado como `Worker` en `AIManager.ts`. |
| `public/stockfish/stockfish-18-lite-single.wasm` | WebAssembly | 7,295,411 B (6.96 MB) | Motor binario UCI Stockfish 18 Lite Single cargado por el worker anterior. |
| `public/ia-worker.js` | JS Worker | 483 B | Web Worker puente de respaldo que ejecuta `importScripts('/stockfish/stockfish-18-lite-single.js')` y reporta errores vía `info string ERROR...`. |
| `public/favicon.ico` | ICO | 4,286 B (4.2 KB) | Icono estándar servido en la raíz del sitio web. |
| `public/robots.txt` | Texto | 26 B | Permite indexación completa (`User-Agent: *` / `Disallow:` vacío). |

---

<a id="11-configuracion-instalacion-pruebas-y-despliegue"></a>

## 11. Configuración, Instalación, Pruebas y Despliegue

### 11.1 Requisitos Previos

- **Node.js `>= 20.0.0`** (recomendado `v20 LTS` o `v22 / v24`; requerido para soporte nativo de ejecución TypeScript en tests `node --test`, `fetch` global y `AbortSignal.timeout`).
- **npm `>= 10.0.0`**.
- **Navegador moderno con soporte WebGL 2.0 y WebAssembly** (Chrome 110+, Edge 110+, Firefox 115+, Safari 16.4+).
- **Servicios opcionales según las funciones a habilitar:**
  - Clúster **MongoDB Atlas** (tier gratuito `M0` compatible) o instancia local `mongod` para cuentas, perfiles en la nube e historial global.
  - Proyecto en **Google Cloud Console** con un *OAuth 2.0 Web Client ID* para el botón *"Continuar con Google"*.
  - **Cámara web** (para gestos MediaPipe) o **dispositivo Android con Chrome + ARCore sobre HTTPS** (para WebXR `immersive-ar`).

### 11.2 Instalación y Scripts de `package.json`

```bash
# 1. Clonar el repositorio oficial en la rama main
git clone -b main https://github.com/Alienangy2004/chess.git
cd chess

# 2. Instalar dependencias (dispara automáticamente postinstall: nuxt prepare + sync:assets)
npm install

# 3. Crear archivo local de variables de entorno a partir de la plantilla
cp .env.example .env   # En Windows PowerShell: Copy-Item .env.example .env
```

#### Referencia Completa de Scripts (`package.json`)

| Script | Comando Ejecutado | Cuándo y Para Qué Usarlo |
| :--- | :--- | :--- |
| `npm run dev` | `node scripts/sync-assets.mjs && nuxt dev` | Sincroniza Stockfish 18 e inicia Nuxt 4 + Nitro API en desarrollo con HMR (`http://localhost:3000`). |
| `npm run server:socket` | `node server.js` | Inicia el servidor multijugador Express + Socket.io en `PORT_SOCKET` (`http://localhost:3001`). |
| `npm run build` | `node scripts/sync-assets.mjs && nuxt build` | Sincroniza Stockfish 18 y compila el bundle de producción cliente + servidor Nitro en `.output/`. |
| `npm run generate` | `node scripts/sync-assets.mjs && nuxt generate` | Pre-renderiza activos estáticos cuando se requiere exportación estática. |
| `npm run preview` | `nuxt preview` | Levanta localmente el resultado compilado en `.output/` para validación previa a despliegue. |
| `npm run postinstall` | `nuxt prepare && node scripts/sync-assets.mjs` | Hook automático tras `npm install`: genera tipos `.nuxt/` y copia binarios WASM de Stockfish 18. |
| `npm run sync:assets` | `node scripts/sync-assets.mjs` | Fuerza manualmente la sincronización de `public/stockfish/stockfish-18-lite-single.{js,wasm}`. |
| `npm run optimize:models` | `node scripts/optimize-models.mjs` | Recompila los 6 modelos `.stl` hacia los 12 `.glb` y `.lod.glb` en `public/models/optimized/`. |
| `npm run lint` | `node scripts/lint.mjs` | Verifica sintaxis TS/JS con `esbuild`, compila todos los `.vue` SFC y audita reglas de seguridad. |
| `npm run typecheck` | `nuxt prepare && node scripts/lint.mjs` | Regenera definiciones de Nuxt y ejecuta la validación estática completa del código fuente. |
| `npm test` | `node --test tests/*.test.ts` | Ejecuta las 8 suites automatizadas (27 pruebas unitarias, integración Socket.io y E2E Nitro). |

### 11.3 Configuración de Variables de Entorno (`.env`) — Local vs Producción

> [!CAUTION]
> **Seguridad de credenciales:** Jamás publiques secretos reales en el control de versiones ni expongas `MONGODB_URI`, `JWT_SECRET` o `SMTP_PASS` con el prefijo `NUXT_PUBLIC_`. Solo las variables que comienzan con `NUXT_PUBLIC_` se envían al navegador.

| Variable de Entorno | Ámbito | Obligatoria | Valor en Desarrollo Local (Ejemplo Ficticio) | Valor en Producción (Ejemplo Ficticio) |
| :--- | :---: | :---: | :--- | :--- |
| `MONGODB_URI` | Servidor (Nitro + `server.js`) | Recomendada *(requerida para cuentas)* | `mongodb://127.0.0.1:27017/ajedrez_magico` *(o URI Atlas de dev)* | `mongodb+srv://<db_user>:<db_password>@<cluster>.mongodb.net/ajedrez_magico?retryWrites=true&w=majority` |
| `JWT_SECRET` | Servidor (Nitro + `server.js`) | **Sí** (`>= 16` chars; mín. recomendado `32+`) | `dev_local_jwt_secret_ficticio_minimo_32_chars` | Cadena aleatoria criptográfica de 64 caracteres hex (`openssl rand -hex 32`) — **idéntica** en Vercel y en el host de `server.js`. |
| `NUXT_PUBLIC_GOOGLE_CLIENT_ID` | Público + Servidor | Opcional *(habilita botón Google)* | `000000000000-ejemplo.apps.googleusercontent.com` | `000000000000-produccion.apps.googleusercontent.com` |
| `NUXT_PUBLIC_APP_URL` | Público + Servidor | **Sí** | `http://localhost:3000` | `https://tu-dominio-produccion.vercel.app` |
| `NUXT_PUBLIC_SOCKET_URL` | Público (Cliente Socket.io) | **Sí** | `http://localhost:3001` | `https://socket-tu-dominio.up.railway.app` *(HTTPS/WSS obligatorio)* |
| `PORT_SOCKET` | Servidor (`server.js`) | **Sí** (en `server.js`) | `3001` | Puerto inyectado por el PaaS (ej. `3001` o `$PORT`) |
| `CORS_ORIGIN` | Servidor (`server.js`) | **Sí** (en `server.js`) | `http://localhost:3000` | `https://tu-dominio-produccion.vercel.app` *(lista separada por comas, sin `*`)* |
| `SMTP_HOST` | Servidor (Nitro) | Opcional | *(vacío)* | `smtp.proveedor-ejemplo.com` |
| `SMTP_PORT` | Servidor (Nitro) | Opcional | `587` | `587` (STARTTLS) o `465` (TLS) |
| `SMTP_USER` | Servidor (Nitro) | Opcional | *(vacío)* | `usuario_smtp_ejemplo` |
| `SMTP_PASS` | Servidor (Nitro) | Opcional | *(vacío)* | `<secreto_smtp_redacted>` |
| `SMTP_FROM` | Servidor (Nitro) | Opcional | `no-reply@ajedrez-magico.local` | `no-reply@tu-dominio.com` |

### 11.4 Configuración Paso a Paso de MongoDB Atlas

1. Inicia sesión en [MongoDB Atlas](https://www.mongodb.com/atlas) y crea un proyecto y un clúster (por ejemplo, tier compartido **M0** en la región más cercana a tu despliegue de Vercel, como `us-east-1`).
2. En **Security → Database Access**, pulsa **Add New Database User**:
   - Método de autenticación: *Password*.
   - Asigna un usuario dedicado y una contraseña alfanumérica robusta (si contiene caracteres especiales como `@`, `:`, `/` o `%`, codifícala en formato URL Percent-Encoding al construir la URI).
   - Rol mínimo requerido: **Built-in Role → Read and write to any database** (o rol personalizado `readWrite` restringido exclusivamente a la base de datos `ajedrez_magico`).
3. En **Security → Network Access**, pulsa **Add IP Address**:
   - **En desarrollo local:** Pulsa *Add Current IP Address* para autorizar únicamente tu dirección pública actual.
   - **En producción con Vercel Serverless:** Dado que las funciones serverless de Vercel utilizan rangos dinámicos de IP salvo que uses *Vercel Static IPs*, autoriza las IPs salientes de tu plan o habilita acceso controlado `0.0.0.0/0` respaldado siempre por credenciales fuertes de alta entropía y TLS obligatorio (implícito en `mongodb+srv://`).
4. En **Deployment → Database → Connect → Drivers (Node.js)**, copia la cadena de conexión e inserta explícitamente el nombre de la base de datos **`/ajedrez_magico`** antes de `?retryWrites=true&w=majority`.
5. Al iniciar la aplicación y efectuarse la primera operación, Mongoose creará automáticamente las colecciones `usuarios`, `partidas` y `puzzle_attempts` junto con todos sus índices.

### 11.5 Configuración de Google Cloud Console para OAuth 2.0 (GIS)

1. Accede a [Google Cloud Console](https://console.cloud.google.com/) y crea o selecciona un proyecto.
2. Dirígete a **APIs & Services → OAuth consent screen**:
   - Selecciona tipo de usuario **External** (o *Internal* si es exclusivo para una organización Workspace).
   - Completa el nombre de la aplicación (*Harry Potter 3D Chess*), correo de soporte y solicita únicamente los alcances básicos no sensibles predeterminados (`email`, `profile`, `openid`).
   - Mientras la app esté en estado *Testing*, añade las cuentas de correo de prueba en *Test users*; para acceso público general, pulsa *Publish App*.
3. Dirígete a **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - **Application type:** `Web application`.
   - **Authorized JavaScript origins (Orígenes de JavaScript autorizados):**
     - Para desarrollo local, agrega **ambos**: `http://localhost:3000` (y opcionalmente `http://localhost` sin puerto, recomendado por Google Identity Services para evitar bloqueos de popup en ciertos navegadores).
     - Para producción, agrega el dominio exacto HTTPS sin barra final: `https://tu-dominio-produccion.vercel.app`.
   - **Authorized redirect URIs:** No se requieren URIs de redirección de backend porque el proyecto utiliza el flujo popup de ID Token del SDK `gsi/client`.
4. Copia el **Client ID** generado (`xxxx.apps.googleusercontent.com`) en la variable `NUXT_PUBLIC_GOOGLE_CLIENT_ID` (en `.env` local y en las variables de entorno de Vercel). **No copies ni almacenes el Client Secret en ningún archivo del proyecto.**

### 11.6 Ejecución en Desarrollo y Construcción para Producción

#### Desarrollo Local (2 terminales simultáneas para experiencia completa)

```bash
# Terminal 1: Frontend Nuxt 4 + API REST Nitro (http://localhost:3000)
npm run dev

# Terminal 2: Servidor Multijugador Autoritativo Socket.io (http://localhost:3001)
npm run server:socket
```

#### Verificación de Calidad y Compilación de Producción

```bash
# 1. Validar sintaxis TypeScript, compilación de los 13 componentes Vue SFC y reglas de seguridad
npm run typecheck

# 2. Compilar para producción (.output/public + .output/server/index.mjs)
npm run build

# 3. Ejecutar las 27 pruebas automatizadas (incluyendo la prueba E2E sobre .output/server/index.mjs)
npm test

# 4. Previsualizar localmente el servidor de producción
npm run preview
```

### 11.7 Despliegue en Vercel y Servidor WebSocket Complementario

Debido a que **Vercel** ejecuta el backend de Nuxt Nitro mediante **Serverless Functions** efímeras (excelentes para toda la API REST `/api/*`, Google Auth y MongoDB Atlas, pero incompatibles con mantener procesos WebSocket persistentes en memoria), la topología de producción recomendada consta de dos despliegues coordinados:

#### Paso A — Despliegue de Frontend Nuxt 4 + Nitro API en Vercel
1. Conecta el repositorio `https://github.com/Alienangy2004/chess` (rama `main`) en el panel de **Vercel**.
2. Vercel detectará automáticamente el preset **Nuxt.js**:
   - **Build Command:** `npm run build` (ejecuta `node scripts/sync-assets.mjs && nuxt build`, empaquetando automáticamente Stockfish 18 WASM dentro de los activos estáticos servidos por la CDN de Vercel).
   - **Output Directory:** `.output` (gestionado automáticamente por el preset Nitro de Vercel).
   - **Node.js Version:** `20.x` o `22.x`.
3. En **Project Settings → Environment Variables** de Vercel, define para los entornos *Production* y *Preview*:
   - `MONGODB_URI` *(Sensitive)*
   - `JWT_SECRET` *(Sensitive — mínimo 32 caracteres)*
   - `NUXT_PUBLIC_GOOGLE_CLIENT_ID`
   - `NUXT_PUBLIC_APP_URL` = `https://<tu-proyecto>.vercel.app`
   - `NUXT_PUBLIC_SOCKET_URL` = `https://<tu-servidor-socket>`
   - *(Opcionales)* `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
4. Despliega y añade la URL HTTPS resultante de Vercel en los **Orígenes de JavaScript autorizados** de Google Cloud Console.

#### Paso B — Despliegue del Servidor Multijugador `server.js` (Railway / Render / Fly.io / VPS)
1. Crea un servicio Node.js apuntando al mismo repositorio con comando de inicio `npm run server:socket` (`node server.js`) y ruta de healthcheck `GET /health`.
2. Configura sus variables de entorno:
   - `PORT_SOCKET` (o el puerto asignado por la plataforma).
   - `CORS_ORIGIN` = `https://<tu-proyecto>.vercel.app` (sin barra final; si tienes dominio personalizado, sepáralos por coma).
   - `MONGODB_URI` = la misma URI de MongoDB Atlas para persistir partidas online en `partidas`.
   - `JWT_SECRET` = **exactamente el mismo secreto** configurado en Vercel para que el middleware `io.use` verifique los JWT de los usuarios autenticados.

### 11.8 Solución de Errores Comunes (Troubleshooting)

| Síntoma / Error Observado | Causa Raíz Verificada en Código | Solución |
| :--- | :--- | :--- |
| El botón *"Continuar con Google"* no aparece en `AuthModal.vue`. | `NUXT_PUBLIC_GOOGLE_CLIENT_ID` está vacío o no se reinició el servidor tras editar `.env`. | Define `NUXT_PUBLIC_GOOGLE_CLIENT_ID` en `.env` (o Vercel) y reinicia `npm run dev` / redespliega. |
| Popup de Google muestra `redirect_uri_mismatch` o `origin_mismatch`, o no devuelve el token al modal. | El origen actual (`http://localhost:3000` o el dominio HTTPS de Vercel) no figura en *Authorized JavaScript origins*, o un proxy eliminó la cabecera `Cross-Origin-Opener-Policy: same-origin-allow-popups`. | Añade el origen exacto en Google Cloud Console (espera 2–5 min a que propague) y verifica que se preserve la cabecera `COOP` de `nuxt.config.ts`. |
| HTTP `503 Base de datos MongoDB no disponible` al iniciar sesión o registrarse. | `MONGODB_URI` vacía, usuario/contraseña incorrectos o IP del servidor bloqueada en *Network Access* de Atlas. | Revisa el log de servidor (`[db] No se pudo conectar a MongoDB:`), autoriza la IP en Atlas y verifica codificación URL de la contraseña. |
| Lobby multijugador indica `Servidor Socket.io no disponible en http://localhost:3001`. | El proceso `server.js` no está corriendo o `CORS_ORIGIN` no incluye la URL del frontend. | Ejecuta `npm run server:socket` en una segunda terminal y verifica `GET http://localhost:3001/health` y la variable `CORS_ORIGIN`. |
| Stockfish usa `Fallback Táctico Local` en lugar de `Stockfish 18`. | No existe `public/stockfish/stockfish-18-lite-single.wasm` (directorio ignorado en Git). | Ejecuta `npm run sync:assets` para copiar los binarios desde `node_modules/stockfish/bin/`. |
| La cámara de gestos MediaPipe o el botón WebXR AR indican falta de soporte / permiso. | El sitio se abrió por `http://` en una IP de red local (`192.168.x.x`) en lugar de `HTTPS` o `http://localhost`, o el permiso de cámara está bloqueado en el navegador. | Sirve la aplicación bajo **HTTPS** (automático en Vercel) o `http://localhost:3000` y concede permiso de cámara en la barra de direcciones. |

---

<a id="12-auditoria-de-seguridad"></a>

## 12. Auditoría de Seguridad

### 12.1 Medidas de Seguridad Realmente Implementadas en el Código

1. **Aislamiento de variables sensibles:** `nuxt.config.ts` mantiene `mongodbUri`, `jwtSecret` y `smtpPass` exclusivamente en la sección privada de `runtimeConfig` (accesible solo en Nitro), exponiendo únicamente `socketUrl`, `appUrl` y `googleClientId` en `runtimeConfig.public`. `.gitignore` excluye `.env` y `.env.*`.
2. **Redacción automática de credenciales en logs (`server/utils/db.ts`):** `sanitizeDbError` filtra con expresiones regulares cualquier cadena `mongodb://` o `mongodb+srv://` y cualquier bloque `//user:pass@` sustituyéndolos por `<redacted>` antes de imprimir errores de conexión.
3. **Verificación criptográfica de tokens y prevención de confusión de algoritmos:**
   - Los ID tokens de Google se verifican en servidor (`server/utils/googleAuth.ts`) comprobando explícitamente `header.alg === 'RS256'` y `header.kid` antes de invocar `jwt.verify` con `algorithms: ['RS256']` contra claves públicas RSA obtenidas por HTTPS del endpoint JWKS oficial de Google, rechazando tokens `HS256`, expirados, de otro `aud`/`iss` o con `email_verified !== true`.
   - Los JWT de sesión propia exigen que `JWT_SECRET` tenga al menos `16` caracteres (`getJwtSecret` lanza excepción si es más corto o vacío).
4. **Protección de credenciales y datos sensibles de usuario:**
   - Contraseñas hasheadas con `bcryptjs` usando **12 rondas de sal** (`bcrypt.genSalt(12)`).
   - Tokens de recuperación de contraseña nunca se guardan en texto plano: se almacena su digest **SHA-256** (`hashRecoveryToken`) con caducidad de 1 hora.
   - En `UserSchema`, los campos `password`, `resetTokenHash` y `resetTokenExpiresAt` declaran `select: false`, y toda respuesta pasa por `sanitizeUserProfile()`, que construye una lista blanca estricta de campos públicos (excluyendo también `googleId`).
5. **Validación estricta de entradas y prevención de Inyección NoSQL / XSS:**
   - `validateLoginInput` y `validateRegistrationInput` verifican `typeof === 'string'` antes de consultar Mongoose, impidiendo operadores de consulta inyectados (`{ "$ne": null }`).
   - `UserSchema`, `GameSchema` y `PuzzleAttemptSchema` operan con `strict: true`.
   - `PUT /api/auth/profile` filtra `preferencias` contra un `Set` cerrado de 22 nombres de propiedad permitidos.
   - `validateGoogleTokenPayload` solo acepta URLs `avatarUrl` que cumplan `/^https:\/\//i`, bloqueando vectores `javascript:` o `data:` (probado en `tests/auth-stats.test.ts`).
   - `scripts/lint.mjs` audita estáticamente todo el código para prohibir `eval()` y directivas `v-html`.
6. **Gestión segura de sesiones y cabeceras HTTP:**
   - Cookie `hp_chess_session` emitida con `httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'` y `path: '/'`, con eliminación simétrica en logout.
   - Cabeceras globales en `nuxt.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy: camera=(self), xr-spatial-tracking=(self), microphone=()`.
7. **Rate Limiting multicapa y configuración CORS estricta:**
   - En Nitro (`enforceRateLimit` por IP): `6/min` en `/api/auth/recover`, `10/min` en `/api/auth/register`, `15/min` en `/api/auth/login` y `/api/auth/google`, `20/min` en `POST /api/games`, `30/min` en `PUT /api/auth/profile` y `40/min` en `POST /api/puzzles/attempt`.
   - En `server.js`: `app.disable('x-powered-by')`, límite de `40` eventos cada `5 s` por socket, `maxHttpBufferSize: 100 KB` y validación dinámica de `CORS_ORIGIN` que filtra explícitamente cualquier comodín `'*'`.
8. **Integridad competitiva en servidor:** `server.js` valida turnos, roles, relojes y legalidad FIDE en el servidor, y `POST /api/games` junto con `POST /api/puzzles/attempt` re-ejecutan el PGN y las secuencias UCI en `ChessEngine` del lado servidor antes de conceder logros especiales o puntos de puzzle.

### 12.2 Reglas de Acceso Recomendadas en MongoDB Atlas

Dado que MongoDB Atlas es un servicio gestionado externo al código fuente, la seguridad de la capa de datos se completa aplicando en el panel de Atlas:
- **Principio de mínimo privilegio:** Usuario de base de datos exclusivo para la aplicación con permiso `readWrite` únicamente sobre la base `ajedrez_magico` (sin roles administrativos como `atlasAdmin` o `dbAdminAnyDatabase`).
- **Transporte cifrado:** Uso exclusivo de cadenas `mongodb+srv://` (que fuerzan TLS/SSL por defecto).
- **Restricción de red (*Network Access*):** Lista blanca de IPs estáticas de los servidores de producción siempre que el proveedor de hosting lo permita, y rotación periódica de la contraseña del usuario de base de datos.

### 12.3 Limitaciones Actuales y Recomendaciones de Seguridad para Escalado Futuro

Para mantener una distinción rigurosa entre lo que ya está implementado y las mejoras recomendadas para despliegues de alto tráfico:

| Área | Estado Actual Implementado | Recomendación Futura para Escalado |
| :--- | :--- | :--- |
| **Almacén de Rate Limiting** | `Map` en memoria de proceso (`server/utils/rateLimit.ts`), efectivo en servidor único pero independiente por instancia serverless y sin recolección periódica de claves vencidas. | Migrar a un almacén distribuido con TTL nativo (ej. Upstash Redis / Vercel KV) y añadir purga de buckets expirados. |
| **Transporte Dual de JWT** | Usa cookie `HttpOnly` como canal primario, pero conserva copia del JWT en `localStorage['magical_chess_token']` para autenticar el handshake cross-origin hacia `server.js`. | Emitir un ticket efímero de un solo uso (`60 s`) vía endpoint REST para autenticar el handshake WebSocket, eliminando por completo el JWT de `localStorage`. |
| **Revocación de Sesiones** | JWT stateless válido durante `7d` mientras la cuenta exista en `usuarios` (`requireAuthUser` consulta `findById`). | Añadir un campo `sessionVersion` o `passwordChangedAt` en `UserSchema` para invalidar instantáneamente tokens emitidos antes de un cambio de contraseña. |
| **Cabecera Content-Security-Policy (CSP)** | Se aplican `nosniff`, `X-Frame-Options`, `COOP`, `Referrer-Policy` y `Permissions-Policy`, sin cabecera `Content-Security-Policy` explícita. | Definir una CSP estricta que autorice explícitamente `'self'`, `'wasm-unsafe-eval'` (requerido por Stockfish/MediaPipe WASM), `https://accounts.google.com`, `https://fonts.googleapis.com`, `https://cdn.jsdelivr.net` y `https://storage.googleapis.com`. |
| **Validación de Tipos en `preferencias`** | `PUT /api/auth/profile` filtra las 22 claves permitidas por lista blanca, sin validar aún el tipo/rango profundo de cada valor en servidor (el *clamping* ocurre al hidratar en `SettingsManager`). | Añadir validación de esquema (ej. Zod o validador tipado propio) en `profile.put.ts` para acotar tipos y tamaños en servidor. |
| **Cálculo Autoritativo de ELO Online** | `server.js` guarda la `Partida` autoritativa, pero la actualización de `elo` en `usuarios` ocurre cuando cada cliente llama a `POST /api/games`. | Actualizar el ELO de ambos asientos autenticados directamente dentro de `persistFinishedRoom()` en `server.js` usando transacción Mongoose e idempotencia por `roomId`. |

---

<p align="right"><a href="#top">⬆️ Volver al inicio del manual</a></p>
