<a id="top"></a>

# Comprehensive Technical Manual — Harry Potter 3D Chess

> **Documentation Navigation:** [Project Overview (`README.md`)](./README.md) · [Manual Técnico en Español (`README_ES.md`)](./README_ES.md) · **Technical Manual in English (`README_EN.md`)**

Software engineering reference, internal architecture guide, API specification, data persistence manual, 3D graphics reference, and operations handbook for **Harry Potter 3D Chess — Interactive Magical 3D Chess** (`ajedrez3d`). Every statement, metric, schema, endpoint, and diagram in this document has been audited and verified directly against the source code, data models, binary assets, and automated test suites on the `main` branch.

---

## Table of Contents

1. [System Architecture and Execution Flow](#1-system-architecture-and-execution-flow)
   - [1.1 Four-Layer Modular Design](#11-four-layer-modular-design)
   - [1.2 Technology Stack and Dependencies](#12-technology-stack-and-dependencies)
   - [1.3 Entry Points and Lifecycle](#13-entry-points-and-lifecycle)
   - [1.4 Actual Implementation Status](#14-actual-implementation-status)
2. [Graphics System and 3D Models Documentation](#2-graphics-system-and-3d-models-documentation)
   - [2.1 Three-Dimensional Chess Piece Representation](#21-three-dimensional-chess-piece-representation)
   - [2.2 Harry Potter and Hogwarts Thematic Assets](#22-harry-potter-and-hogwarts-thematic-assets)
   - [2.3 3D Formats and Organization in `public/`](#23-3d-formats-and-organization-in-public)
   - [2.4 Exact Compression and Polygon Metrics](#24-exact-compression-and-polygon-metrics)
   - [2.5 Optimization Pipeline (`scripts/optimize-models.mjs`)](#25-optimization-pipeline-scriptsoptimize-modelsmjs)
   - [2.6 Progressive Loading, Normalization, and Board Coordinates](#26-progressive-loading-normalization-and-board-coordinates)
   - [2.7 PBR Materials, Skins, Holographic GLSL Shader, Lighting, and Shadows](#27-pbr-materials-skins-holographic-glsl-shader-lighting-and-shadows)
   - [2.8 GPU Memory Management and Logical Synchronization](#28-gpu-memory-management-and-logical-synchronization)
   - [2.9 Master Table of 3D Models and Visual Resources](#29-master-table-of-3d-models-and-visual-resources)
3. [Three.js Architecture, Rendering, and GSAP Animations](#3-threejs-architecture-rendering-and-gsap-animations)
   - [3.1 `ThreeSceneManager` and `WebGLRenderer` Initialization](#31-threescenemanager-and-webglrenderer-initialization)
   - [3.2 Scenarios, Weather Particles, and Time-of-Day Cycle](#32-scenarios-weather-particles-and-time-of-day-cycle)
   - [3.3 Camera and Controls (`CameraController`)](#33-camera-and-controls-cameracontroller)
   - [3.4 Board Construction and Raycasting (`ChessBoardManager`)](#34-board-construction-and-raycasting-chessboardmanager)
   - [3.5 GSAP Animation and Particle System (`AnimationManager`)](#35-gsap-animation-and-particle-system-animationmanager)
   - [3.6 Graphics Quality Profiles and Performance Optimization](#36-graphics-quality-profiles-and-performance-optimization)
   - [3.7 Render Loop and Chess Engine Interaction](#37-render-loop-and-chess-engine-interaction)
4. [Persistence Architecture and MongoDB Atlas](#4-persistence-architecture-and-mongodb-atlas)
   - [4.1 Role of MongoDB Atlas and Offline Resilience](#41-role-of-mongodb-atlas-and-offline-resilience)
   - [4.2 Connection Management and Lifecycle (`server/utils/db.ts`)](#42-connection-management-and-lifecycle-serverutilsdbts)
   - [4.3 Database, Collections, and Mongoose Models (`server/utils/models.ts`)](#43-database-collections-and-mongoose-models-serverutilsmodelsts)
   - [4.4 Complete Field Dictionary, Types, Validations, and Indexes](#44-complete-field-dictionary-types-validations-and-indexes)
   - [4.5 CRUD Operations and Endpoint Mapping](#45-crud-operations-and-endpoint-mapping)
   - [4.6 User Relationships with Statistics, Profiles, and Progression](#46-user-relationships-with-statistics-profiles-and-progression)
   - [4.7 Storage Matrix: MongoDB Atlas vs Browser Storage vs RAM](#47-storage-matrix-mongodb-atlas-vs-browser-storage-vs-ram)
   - [4.8 MongoDB Atlas Architecture and Data Flow Diagrams](#48-mongodb-atlas-architecture-and-data-flow-diagrams)
   - [4.9 Sample MongoDB Documents (Fictional Data)](#49-sample-mongodb-documents-fictional-data)
5. [Authentication, Sessions, and Google Identity Services](#5-authentication-sessions-and-google-identity-services)
6. [Chess Engine, Stockfish 18 AI (WASM), Puzzles, and Progression](#6-chess-engine-stockfish-18-ai-wasm-puzzles-and-progression)
7. [Hand Tracking (MediaPipe) and Augmented Reality (WebXR)](#7-hand-tracking-mediapipe-and-augmented-reality-webxr)
8. [Multiplayer and Real-Time Communication (Socket.io)](#8-multiplayer-and-real-time-communication-socketio)
9. [Backend, Server, and REST API Reference](#9-backend-server-and-rest-api-reference)
10. [Repository Tree and Complete File Reference](#10-repository-tree-and-complete-file-reference)
11. [Configuration, Installation, Testing, and Deployment](#11-configuration-installation-testing-and-deployment)
12. [Security Audit](#12-security-audit)

---

<a id="1-system-architecture-and-execution-flow"></a>

## 1. System Architecture and Execution Flow

<a id="11-four-layer-modular-design"></a>
### 1.1 Four-Layer Modular Design

The project follows a decoupled architecture built around independent *Domain Managers* with zero circular dependencies. Official chess rules are isomorphic and reside in a shared directory (`shared/chess/`) consumed simultaneously by the Nuxt/Vue client application, the Nuxt Nitro REST endpoints, and the authoritative Express/Socket.io WebSocket server.

```mermaid
flowchart TD
    subgraph Shared["Shared Isomorphic Layer (shared/chess/)"]
        Types["types.ts - TypeScript Contracts"]
        Engine["ChessEngine.ts - FIDE Rules (chess.js)"]
        Elo["elo.ts - ELO, XP, Levels, Achievements & Daily Challenge"]
        Puzzles["puzzles.ts - 16 Verified Puzzles"]
    end

    subgraph Frontend["Client Layer (app/ - Nuxt 4 + Vue 3)"]
        AppVue["app.vue - ClientOnly"]
        Orch["TableroJuego.vue - Root Orchestrator"]
        Components["12 Vue SFC Subcomponents (HUD, Panels, Modals)"]
        Composables["4 Composables (useChessTrainer, useHandTracking, useWebXR, useHologramShader)"]
        CoreManagers["10 Domain Managers (Game, AI, Auth, Stats, Audio, Multiplayer, Settings, Error, HandTracking, AR)"]
        ThreeManagers["5 3D Graphics Managers (ThreeScene, ChessBoard, ChessPiece, CameraController, Animation)"]
        Worker["Local Web Worker (Stockfish 18 Lite Single WASM)"]
    end

    subgraph NitroAPI["REST Backend Layer (server/ - Nuxt Nitro)"]
        ApiRoutes["13 HTTP Endpoints (/api/auth/*, /api/games, /api/stats, /api/puzzles/*, /api/historial)"]
        ServerUtils["Utilities (db.ts, models.ts, auth.ts, googleAuth.ts, session.ts, rateLimit.ts)"]
    end

    subgraph Realtime["Real-Time Layer (server.js)"]
        SocketSrv["Express 5 + Socket.io 4.8 - Authoritative Rooms, Matchmaking & Clocks"]
    end

    subgraph External["External Services"]
        Atlas[("MongoDB Atlas (usuarios, partidas, puzzle_attempts)")]
        GIS["Google Identity Services + Official JWKS"]
        MediaPipeCDN["MediaPipe WASM CDN + hand_landmarker.task Model"]
    end

    AppVue --> Orch
    Orch --> Components
    Orch --> Composables
    Orch --> CoreManagers
    Orch --> ThreeManagers
    CoreManagers <--> Shared
    CoreManagers <--> Worker
    CoreManagers <-->|"Fetch JSON + HttpOnly Cookie / Bearer"| ApiRoutes
    CoreManagers <-->|"WebSocket / Polling"| SocketSrv
    CoreManagers -.->|"Lazy load when camera is enabled"| MediaPipeCDN
    Components -.->|"OAuth 2.0 ID Token Popup"| GIS
    ApiRoutes --> ServerUtils
    ServerUtils --> Shared
    ServerUtils <-->|"Mongoose Pool"| Atlas
    ServerUtils -.->|"GET RS256 JWKS"| GIS
    SocketSrv --> Engine
    SocketSrv <-->|"Mongoose Partida"| Atlas
```

**Core architectural invariants verified in source code:**

1. **Single Source of Truth (`ChessEngine`):** No UI component or input handler mutates board state directly. Every action flows through `GameManager` (for local, AI, and puzzle modes) or `server.js` (for online multiplayer), both of which validate moves against `ChessEngine` before triggering animations or persistence.
2. **Decoupled Visual Bridge (`GameVisualBridge`):** `GameManager` never imports `three` or `gsap`. It communicates with the 3D subsystem via an injected 5-method bridge (`syncBoardFromEngine`, `animateMove`, `updateHighlights`, `focusCameraOnSquare`, `setCameraSide`).
3. **Graceful Degradation:**
   - Without `MONGODB_URI`: the entire application runs in guest/offline mode, persisting real computed statistics, achievements, and settings in `localStorage`.
   - Without `NUXT_PUBLIC_GOOGLE_CLIENT_ID`: `AuthModal.vue` hides the Google Sign-In section automatically while preserving email/password authentication.
   - Without WASM Web Worker support: `AIManager` falls back to `/ia-worker.js` and ultimately to a built-in depth-2 tactical heuristic search (`runLocalFallbackSearch`).
   - Without WebXR `immersive-ar` hardware: `ARManager` provides an honest **3D Tabletop Fallback** mode without simulating fake camera AR.

<a id="12-technology-stack-and-dependencies"></a>
### 1.2 Technology Stack and Dependencies

All dependencies declared in `package.json`:

| Package | Version | Scope | Technical Role in the Project |
| :--- | :--- | :---: | :--- |
| `nuxt` | `^4.4.4` | Production | Full-stack meta-framework (SSR/SPA + Nitro H3 server + `runtimeConfig`). |
| `vue` | `^3.5.33` | Production | Reactive state system (`ref`, `computed`, `watch`) and SFC UI components. |
| `vue-router` | `^5.0.6` | Production | Core routing integration required by Nuxt 4. |
| `three` | `^0.184.0` | Production | WebGL 3D engine, `GLTFLoader` and `STLLoader`, `OrbitControls`, custom GLSL shaders. |
| `gsap` | `^3.15.0` | Production | Smooth camera transitions and timeline-based piece animations. |
| `chess.js` | `^1.4.0` | Production | Strict FIDE rule enforcement, legal move generation, FEN, and PGN parsing. |
| `stockfish` | `^18.0.8` | Production | Stockfish 18 UCI chess engine compiled to WebAssembly (`stockfish-18-lite-single`). |
| `@mediapipe/tasks-vision` | `^0.10.18` | Production | Real-time 21-point hand landmark detection (`HandLandmarker`) over video streams. |
| `express` | `^5.2.1` | Production | HTTP server host and `/health` endpoint for the `server.js` process. |
| `socket.io` | `^4.8.3` | Production | Real-time bidirectional room, clock, and matchmaking server. |
| `socket.io-client` | `^4.8.3` | Production | WebSocket client managed by `MultiplayerManager.ts`. |
| `mongoose` | `^9.7.0` | Production | ODM providing strict schema validation and indexing on MongoDB Atlas. |
| `bcryptjs` | `^3.0.3` | Production | Adaptive password hashing (12 salt rounds). |
| `jsonwebtoken` | `^9.0.3` | Production | HS256 session JWT signing and RS256 cryptographic verification of Google ID tokens. |
| `dotenv` | `^17.4.2` | Production | Loads `.env` variables inside the standalone `server.js` process. |
| `@types/three` | `^0.184.0` | Development | TypeScript type definitions for Three.js. |
| `@types/jsonwebtoken` | `^9.0.10` | Development | TypeScript type definitions for `jsonwebtoken`. |

> [!NOTE]
> The static checker `scripts/lint.mjs` also uses `esbuild` and `@vue/compiler-sfc` provided transitively by `nuxt`, while automated tests use Node.js `>= 20` built-in `node:test` and `node:assert/strict`.

<a id="13-entry-points-and-lifecycle"></a>
### 1.3 Entry Points and Lifecycle

The system operates across **three independent entry points**:

1. **Frontend Web Application (`app/app.vue` → `app/components/TableroJuego.vue`):**
   - `app/app.vue` loads cinematic Google Fonts (`Cinzel Decorative`, `Cinzel`, `Crimson Text`, `MedievalSharp`) and wraps `<TableroJuego />` inside `<ClientOnly>` so WebGL, Web Audio, Web Workers, `localStorage`, and WebXR execute strictly in the browser.
   - During `onMounted` in `TableroJuego.vue`, initialization proceeds in deterministic order:
     1. Reactive subscriptions attach to `ErrorManager`, `GameManager`, `AuthenticationManager`, and `AudioManager`.
     2. `localStorage['hp_chess_tutorial_seen_v1']` is checked to open `TutorialModal.vue` automatically on first visit.
     3. `menu-intro.mp3` begins looping with a smooth fade-in while `MainMenuModal.vue` is displayed.
     4. The 3D object graph is instantiated: `ThreeSceneManager` → `CameraController` → `ChessBoardManager` → `ChessPieceManager` → `AnimationManager`, followed by wiring `GameVisualBridge` via `gameManager.attachVisuals(...)`.
     5. The board renders immediately using procedural `LatheGeometry` fallbacks so there is zero blank-canvas blocking, per-frame hooks are registered, and `sceneManager.startLoop(...)` begins rendering.
     6. Four non-blocking background tasks run concurrently via `Promise.allSettled([...])`:
        - `pieceManager.loadModelsProgressive(quality.useLowPolyLod)` (progressive `.lod.glb` and `.glb` loading).
        - `aiManager.init()` (spawning the local Stockfish 18 Web Worker and completing the UCI handshake).
        - `checkArSupport()` (querying `navigator.xr.isSessionSupported('immersive-ar')`).
        - `authManager.restoreSession()` followed by `refreshStats()` (hydrating authenticated user state from `GET /api/auth/user` and `GET /api/stats`).
   - During `onBeforeUnmount`, timers and global listeners are cleared and `.dispose()` / `.disconnect()` is invoked across every manager to release GPU buffers, audio contexts, and workers.

2. **REST API Server (`server/api/**` on Nuxt Nitro):**
   - Built into `.output/server/index.mjs` via `npm run build` (or deployed as serverless functions on Vercel).
   - Database-backed handlers lazily call `ensureDbConnection()` (`server/utils/db.ts`), reusing the warm Mongoose connection pool across requests.

3. **Real-Time Multiplayer Server (`server.js`):**
   - Exports the `createChessSocketServer(options)` factory (imported directly by `tests/multiplayer.test.ts` on ephemeral ports) and, when executed directly (`npm run server:socket`), starts an Express + Socket.io HTTP server on `PORT_SOCKET` (default `3001`).

<a id="14-actual-implementation-status"></a>
### 1.4 Actual Implementation Status

Based on the full codebase audit, the table below distinguishes fully implemented features from partial or scoped elements:

| Subsystem | Status | Code Verification |
| :--- | :---: | :--- |
| FIDE rules, check, checkmate, draws, FEN/PGN, and clocks | **Complete** | `shared/chess/ChessEngine.ts`, verified by 10 unit tests in `tests/chess-engine.test.ts`. |
| 3D scene, 5 scenarios, 5 skins, GLSL shader, GSAP, and LOD | **Complete** | `ThreeSceneManager.ts`, `ChessBoardManager.ts`, `ChessPieceManager.ts`, `AnimationManager.ts`. |
| Local Stockfish 18 WASM AI, 5 profiles, live eval & game review | **Complete** | `AIManager.ts` + `public/stockfish/stockfish-18-lite-single.*` + `AnalysisPanel.vue`. |
| Chess trainer and 16 verified puzzles with 3D arrows | **Complete** | `shared/chess/puzzles.ts`, `useChessTrainer.ts`, `POST /api/puzzles/attempt`. |
| Local registration & login (`bcrypt` + `HttpOnly` JWT) | **Complete** | `server/api/auth/register.js`, `login.js`, `logout.post.ts`, `user.js`, `profile.put.ts`. |
| Google Sign-In (GIS + RS256 JWKS verification + account linking) | **Complete** | `AuthModal.vue`, `server/utils/googleAuth.ts`, `server/api/auth/google.post.ts`. |
| MediaPipe hand tracking (21 landmarks) & WebXR AR | **Complete** | `HandTrackingManager.ts` and `ARManager.ts` (subject to client camera/XR hardware & HTTPS). |
| Authoritative Socket.io multiplayer, rooms, matchmaking & spectators | **Complete** | `server.js` + `MultiplayerManager.ts`, verified with live clients in `tests/multiplayer.test.ts`. |
| Password recovery (`POST /api/auth/recover`) | **Partial (SMTP transport)** | Generates the recovery token, stores its SHA-256 hash (`resetTokenHash`) with a 1-hour expiration, and resets passwords via `{ token, newPassword }`, while actual outbound SMTP email dispatch is left as a commented integration hook in `server/api/auth/recover.post.ts` (line 85). When `SMTP_*` is unset, it returns `status: 'unconfigured'`. |
| `movimientosDetallados` field in `GameSchema` | **Defined, unpopulated** | `MoveEntrySchema` is defined in `server/utils/models.ts`, whereas `POST /api/games` and `server.js` currently persist the SAN string array `movimientos` and `pgn`, leaving `movimientosDetallados` at its default `[]`. |
| ELO recalculation for online matches | **Client-triggered via API** | `server.js` persists the finished `Partida` document (`persistFinishedRoom`), while user ELO, XP, and achievement updates on `usuarios` execute when each authenticated client calls `StatisticsManager.recordCompletedGame` → `POST /api/games` upon game completion. |

---

<a id="2-graphics-system-and-3d-models-documentation"></a>

## 2. Graphics System and 3D Models Documentation

<a id="21-three-dimensional-chess-piece-representation"></a>
### 2.1 Three-Dimensional Chess Piece Representation

Every active piece on the board is instantiated by `ChessPieceManager.createPieceHolder(piece)` (`app/core/ChessPieceManager.ts`) as a composite `THREE.Group` stored in `pieceHolders: Map<string, THREE.Group>` keyed by algebraic square (`"a1"`..`"h8"`).

Each `holder` contains three vertically stacked child meshes without geometric overlap:

1. **Cylindrical Pedestal (`baseMesh`):** Reuses a single shared geometry `sharedBaseGeo = new THREE.CylinderGeometry(0.36, 0.4, 0.08, 28)` centered at `y = 0.04` with `castShadow = true` and `receiveShadow = true`.
2. **Decorative Metallic Ring (`ringMesh`):** Reuses `sharedRingGeo = new THREE.TorusGeometry(0.37, 0.022, 12, 32)` rotated `Math.PI / 2` on X at `y = 0.08`, tinted per skin (`ringWhiteColor` / `ringBlackColor`).
3. **Sculpted Piece Mesh (`pieceMesh`):** A `THREE.Mesh` resting atop the pedestal at `y = 0.08`, referencing the cached `BufferGeometry` in `highGeometries` or `lowGeometries` for its `PieceType` (`p`, `r`, `n`, `b`, `q`, `k`). Its Y-axis rotation faces the opposing army:
   ```ts
   pieceMesh.rotation.y = (isWhite ? Math.PI / 2 : -Math.PI / 2) + this.facingOffsetAngle
   ```
   where `facingOffsetAngle` defaults to `Math.PI` and can be rotated in `90°` increments from `SettingsModal.vue` (`rotateFacingOffset()`).

The composite `holder` is positioned at `(pos.x, 0.09, pos.z)`, matching the top face of the board squares (each square has height `0.14` centered at `y = 0.02`, placing its top surface at `y = 0.09`).

<a id="22-harry-potter-and-hogwarts-thematic-assets"></a>
### 2.2 Harry Potter and Hogwarts Thematic Assets

> [!IMPORTANT]
> **Strict Asset Verification:** The repository **does not contain external 3D model files (`.glb`, `.gltf`, or `.stl`) of specific Harry Potter characters, Hogwarts buildings, or wands**. All file-based 3D models represent the **6 chess piece archetypes** (`peon`, `torre`, `caballo`, `alfil`, `reina`, `rey`).

All Hogwarts thematic environments are composed through two mechanisms:
- **Illustrated WebP Backdrops (`public/*.webp`):** `gran_comedor.webp` (used by the *Great Hall* scenario and main menu backdrop fallback), `castillo.webp` (used by *Chamber of Secrets*, *Wizard Chess Hall*, and visual branding), and `casa_de_hagrid.webp` (used by *Forbidden Forest*).
- **Procedural 3D Scenery (`ThreeSceneManager.rebuildScenarioProps`):**
  - *Great Hall (`great_hall`):* Circular ring of `6` to `23` **enchanted floating candles** (`CylinderGeometry` cream body `0xfef9c3` + golden `SphereGeometry` flame `0xfbbf24`) oscillating vertically via a sine wave every frame.
  - *Chamber of Secrets (`chamber_of_secrets`) & Wizard Chess Hall (`wizard_chess_hall`):* Perimeter of `4` to `10` **monumental stone pillars** (`CylinderGeometry(0.32, 0.42, 4.2, 12)`) topped with **levitating arcane orbs** (`SphereGeometry(0.22, 12, 12)` in emerald `0x10b981` or amber `0xf59e0b`).
  - *Forbidden Forest (`forbidden_forest`):* `4` to `13` **glowing runic monoliths** (`ConeGeometry(0.45, 2.4, 6)` with `0x064e3b` emissive glow) accompanied by **floating wisps** (`SphereGeometry` in aquamarine `0x6ee7b7`).
  - *Classic Magic (`classic_magic`):* Translucent **astral ring** (`TorusGeometry(6.3, 0.035, 12, 72)`) beneath the board plane.

<a id="23-3d-formats-and-organization-in-public"></a>
### 2.3 3D Formats and Organization in `public/`

Three-dimensional assets inside `public/models/` are structured across two tiers:

```text
public/
├── gran_comedor.webp                # Illustrated backdrop (13,396 bytes)
├── castillo.webp                    # Illustrated backdrop (5,946 bytes)
├── casa_de_hagrid.webp              # Illustrated backdrop (9,858 bytes)
└── models/
    ├── peon.stl                     # Original Binary STL mesh (Z-up)
    ├── torre.stl                    # Original Binary STL mesh (Z-up)
    ├── caballo.stl                  # Original Binary STL mesh (Z-up)
    ├── alfil.stl                    # Original Binary STL mesh (Z-up)
    ├── reina.stl                    # Original Binary STL mesh (Z-up)
    ├── rey.stl                      # Original Binary STL mesh (Z-up, 70.79 MB)
    └── optimized/
        ├── peon.glb                 # Indexed binary glTF 2.0 (High quality)
        ├── peon.lod.glb             # Indexed binary glTF 2.0 (Low-Poly LOD)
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

**Formats and runtime roles:**
1. **`.glb` (Binary glTF 2.0 — Primary runtime format):** Single-node indexed mesh (`Uint16Array` indices when `vertexCount <= 65535`), storing `POSITION` (`FLOAT` `VEC3`) and area-weighted smooth `NORMAL` (`FLOAT` `VEC3`) attributes in Three.js-native **Y-up** coordinates.
2. **`.lod.glb` (Binary glTF 2.0 Low-Poly — Level of Detail):** Decimated variant loaded when quality is set to `low`, `medium`, or `performanceMode`.
3. **`.stl` (Binary STL — Master CAD source & secondary fallback):** Unindexed **Z-up** triangle soup (`84`-byte header + `50` bytes/triangle), retained as the input to `npm run optimize:models` and as a runtime fallback if `.glb` files are missing.
4. **`THREE.LatheGeometry` (In-memory procedural geometry — Instant fallback):** 20-segment turned silhouettes built synchronously in `ChessPieceManager`'s constructor so the board renders on frame 1 while `.glb` assets stream in the background.

<a id="24-exact-compression-and-polygon-metrics"></a>
### 2.4 Exact Compression and Polygon Metrics

Exact byte counts, vertex counts, and triangle counts read directly from the STL binary headers and GLB JSON accessors in the repository:

| Piece (`PieceType`) | Original STL Size | STL Triangles | High `.glb` (Bytes / KB) | High Vertices / Triangles | LOD `.lod.glb` (Bytes / KB) | LOD Vertices / Triangles | Reduction STL → High / LOD |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Pawn** (`peon` / `p`) | 2,149,284 B (2.05 MB) | 42,984 | 207,468 B (202.6 KB) | 5,564 v / 12,180 tris | 78,868 B (77.0 KB) | 2,047 v / 4,814 tris | -90.35% / -96.33% |
| **Rook** (`torre` / `r`) | 3,067,884 B (2.93 MB) | 61,356 | 98,124 B (95.8 KB) | 2,487 v / 6,264 tris | 39,232 B (38.3 KB) | 955 v / 2,576 tris | -96.80% / -98.72% |
| **Knight** (`caballo` / `n`) | 3,408,584 B (3.25 MB) | 68,170 | 135,124 B (132.0 KB) | 3,455 v / 8,558 tris | 45,204 B (44.1 KB) | 1,068 v / 3,118 tris | -96.04% / -98.67% |
| **Bishop** (`alfil` / `b`) | 2,142,984 B (2.04 MB) | 42,858 | 91,620 B (89.5 KB) | 2,340 v / 5,768 tris | 33,328 B (32.5 KB) | 780 v / 2,292 tris | -95.72% / -98.44% |
| **Queen** (`reina` / `q`) | 2,252,184 B (2.15 MB) | 45,042 | 100,036 B (97.7 KB) | 2,580 v / 6,208 tris | 37,692 B (36.8 KB) | 904 v / 2,520 tris | -95.56% / -98.33% |
| **King** (`rey` / `k`) | 74,226,984 B (70.79 MB) | 1,484,538 | 188,884 B (184.5 KB) | 3,578 v / 17,024 tris | 47,972 B (46.8 KB) | 784 v / 4,714 tris | -99.75% / -99.94% |
| **TOTAL** | **87,247,904 B (83.21 MB)** | **1,744,948** | **821,256 B (802.0 KB)** | **20,004 v / 56,002 tris** | **282,296 B (275.7 KB)** | **6,538 v / 20,034 tris** | **-99.06% / -99.68%** |

<a id="25-optimization-pipeline-scriptsoptimize-modelsmjs"></a>
### 2.5 Optimization Pipeline (`scripts/optimize-models.mjs`)

`scripts/optimize-models.mjs` (`npm run optimize:models`) implements a dependency-free pure Node.js geometry compiler that converts the 83.21 MB of raw STL meshes into GPU-ready GLB buffers in four stages:

1. **Binary STL Parsing & Basis Conversion (`parseBinarySTL`):** Verifies buffer integrity (`84 + triCount * 50`), strips flat facet normals, converts coordinates from Z-up to Y-up via `(x, y, z) = (sx, sz, -sy)`, and computes the axis-aligned bounding box (`bounds`).
2. **`O(N)` Spatial Vertex Clustering (`decimateAndIndex`):** Normalizes coordinates to unit scale relative to the largest dimension, centers X/Z, and rests the base at `minY = 0`. Quantizes space into a 3D voxel grid (`gridResolution = 62` for `rey`, `54` for other pieces in High; `gridResolution = 28` for all LODs). Vertices falling into the same cell merge into a single index averaging their exact coordinates (`sumX / count`), while degenerate triangles (`i0 === i1 || i1 === i2 || i2 === i0`) are discarded.
3. **Area-Weighted Smooth Normal Computation:** Computes the cross product of surviving triangle edges (`u × v`) —whose magnitude is proportional to triangle area—, accumulates contributions across its three vertices, and normalizes each resulting vertex normal.
4. **Binary glTF 2.0 Packaging (`buildGlbBuffer`):** 4-byte aligns (`padTo4`) the `positions`, `normals`, and `indices` typed arrays, builds the glTF 2.0 JSON descriptor (`generator: "harry-potter-3d-chess-optimizer"`) padded with `0x20` spaces, and writes the 12-byte GLB header (`magic: 0x46546c67`, `version: 2`) followed by the `JSON` (`0x4e4f534a`) and `BIN\0` (`0x004e4942`) chunks.

<a id="26-progressive-loading-normalization-and-board-coordinates"></a>
### 2.6 Progressive Loading, Normalization, and Board Coordinates

**Progressive loading flow in `ChessPieceManager.loadModelsProgressive(preferLowLod)`:**
- Iterates sequentially over `['p', 'r', 'n', 'b', 'q', 'k']`.
- For each archetype, attempts to load `/models/optimized/${name}.lod.glb` and `/models/optimized/${name}.glb` via `GLTFLoader.loadAsync`.
- Only if both GLB requests fail does it fall back to `/models/${name}.stl` via `STLLoader.loadAsync` with `rotateFromZUp = true` (`geo.rotateX(-Math.PI / 2)`).
- Every loaded geometry passes through `normalizeGeometry(geo, type, rotateFromZUp)`, uniformly scaling the mesh to its canonical target height in board units (`PIECE_TARGET_HEIGHTS`):
  - Pawn (`p`): `0.78` · Rook (`r`): `0.92` · Knight (`n`): `0.94` · Bishop (`b`): `0.96` · Queen (`q`): `1.12` · King (`k`): `1.20`.
- It then translates vertices by `geo.translate(-center.x, -minY, -center.z)` so the vertical axis passes through the geometric center and the base rests flush at `y = 0`.
- As each piece finishes loading, it reports progress (`17%` → `100%`) to `TableroJuego.vue`'s loading pill and calls `refreshMeshGeometriesForType(type)`, hot-swapping active on-screen meshes from `LatheGeometry` to GLB without interrupting gameplay.

**Algebraic-to-3D world mapping (`ChessBoardManager.ts`):**
- Each board square measures `1.0 × 1.0` world units on the `XZ` plane, centered around `(0, 0, 0)`.
- `squareToWorld(sq)`:
  - Files `a`..`h` (`f = 0..7`) → `x = f - 3.5` (from `a = -3.5` to `h = +3.5`).
  - Ranks `1`..`8` (`r = 0..7`) → `z = 3.5 - r` (White rank `1` at `z = +3.5`, Black rank `8` at `z = -3.5`).
- `worldToSquare(x, z)`: inverse mapping `f = Math.round(x + 3.5)`, `r = Math.round(3.5 - z)` bounded to `[0, 7]`.

<a id="27-pbr-materials-skins-holographic-glsl-shader-lighting-and-shadows"></a>
### 2.7 PBR Materials, Skins, Holographic GLSL Shader, Lighting, and Shadows

**Materials and unlockable piece skins (`PIECE_SKINS` in `SettingsManager.ts`):**
- In standard physical rendering mode, `ChessPieceManager` creates shared `THREE.MeshPhysicalMaterial` instances with `clearcoat: 0.9` (or `0` in `low` / `performanceMode`), configuring distinct `color`, `emissive`, `metalness`, and `roughness` values for white, black, and selected pieces across 5 skins:
  1. `imperial_ivory` (*Imperial Ivory & Ebony* — unlocked by default).
  2. `obsidian_gold` (*Alabaster & Golden Obsidian* — unlocked via `pawn_ascension`).
  3. `gryffindor_ruby` (*Gryffindor Gold & Ruby* — unlocked via `checkmate_artist`).
  4. `emerald_slytherin` (*Slytherin Silver & Emerald* — unlocked via `puzzle_solver_5`).
  5. `hologram_arcane` (*Arcane Hologram GLSL* — unlocked via `beat_expert_ai`).
- **Holographic GLSL Shader (`app/composables/useHologramShader.ts`):** When `hologram_arcane` or `holographicMode` is active, `ChessPieceManager` replaces PBR materials with a custom `THREE.ShaderMaterial` using `THREE.AdditiveBlending`, `transparent: true`, `depthWrite: false`, and `DoubleSide`:
  - *Vertex Shader:* Computes view-space normal (`vNormal`) and world-space position (`vWorldPosition`).
  - *Fragment Shader:* Computes **Fresnel** rim glow `pow(1.0 - abs(dot(viewDirection, vNormal)), 2.2)`, animated vertical scanlines driven by `uTime` (`sin(vWorldPosition.y * 14.0 - uTime * 4.5)`), and a fine X-axis interference grid; when `uSelected > 0.5`, overrides the base color to emerald energy `vec3(0.05, 1.0, 0.72)`.

**Cached Coordinate Textures (`ChessBoardManager.createCoordinateTile`):**
- The 32 perimeter coordinate tiles (`A`–`H` top/bottom and `1`–`8` left/right) are rendered onto `128 × 128` 2D `<canvas>` elements (`#3b2818` fill, `#d97706` gold border, `bold 68px Georgia, serif` in `#fde68a`) and cached inside `coordTextureCache` and `coordMaterialCache`, keeping exactly **16 unique `THREE.CanvasTexture`** objects in VRAM for all 32 meshes.

**Lighting and Shadows (`ThreeSceneManager.ts`):**
- Five simultaneous light sources dynamically reconfigured per scenario and time of day:
  1. `ambientLight` (`THREE.AmbientLight`): base fill illumination.
  2. `hemiLight` (`THREE.HemisphereLight(0xfef3c7, 0x0f172a, 0.65)`): warm sky / dark ground gradient.
  3. `mainLight` (`THREE.DirectionalLight` at `(6.5, 15, 9)`): key light casting soft `THREE.PCFSoftShadowMap` shadows with a tight orthographic frustum (`left/bottom = -8`, `right/top = 8`, `near = 2`, `far = 36`, `bias = -0.0005`) at `1024²` (`medium`), `2048²` (`high`), or `4096²` (`ultra`).
  4. `rimLight` (`THREE.DirectionalLight` at `(-7.5, 10, -8.5)`): backlight separating dark pieces from dark squares.
  5. `accentLight` (`THREE.PointLight` at `(0, 6.2, 0)`, distance `24`): overhead magical glow pulsing subtly (`Math.sin(elapsed * 5.2) * 0.12`).

<a id="28-gpu-memory-management-and-logical-synchronization"></a>
### 2.8 GPU Memory Management and Logical Synchronization

- **Shared Geometry & Material Pooling:** Even with 32 pieces on the board, `ChessPieceManager` holds only **6 active piece `BufferGeometry`** buffers, **1 pedestal `CylinderGeometry`**, **1 ring `TorusGeometry`**, and **8 shared materials**. In `ChessBoardManager`, all 64 squares share **1 `BoxGeometry(1, 0.14, 1)`**, and move indicators share **2 `RingGeometry`** and **3 `MeshBasicMaterial`** instances.
- **Incremental Diff Synchronization (`ChessPieceManager.syncBoardPieces`):** Rather than tearing down and recreating all 32 meshes after every ply, it diffs `pieceHolders` against `engine.getBoardPieces()`: unchanged pieces stay untouched, captured/moved pieces are removed, and only newly occupying pieces are created.
- **Explicit VRAM Disposal (`.dispose()`):**
  - When replacing procedural `LatheGeometry` buffers with loaded GLBs (`replaceCachedGeometry`), `old.dispose()` is called immediately.
  - Switching quality profiles, scenarios, weather systems, skins, or 3D hint arrows explicitly disposes prior geometries, materials, textures, and `mainLight.shadow.map` targets.
  - Unmounting `TableroJuego.vue` invokes the full `dispose()` chain across `AnimationManager`, `ChessPieceManager`, `ChessBoardManager`, `CameraController`, and `ThreeSceneManager`.

<a id="29-master-table-of-3d-models-and-visual-resources"></a>
### 2.9 Master Table of 3D Models and Visual Resources

| Model or Resource | Path | Format | Function | Consuming Module |
| :--- | :--- | :---: | :--- | :--- |
| Pawn (High Quality) | `public/models/optimized/peon.glb` | GLB (glTF 2.0) | Primary 3D mesh for pawns (`p`, 12,180 tris) in High/Ultra quality | `app/core/ChessPieceManager.ts` |
| Pawn (Lightweight LOD) | `public/models/optimized/peon.lod.glb` | GLB (glTF 2.0) | Decimated 3D mesh for pawns (`p`, 4,814 tris) in Low/Medium/Performance mode | `app/core/ChessPieceManager.ts` |
| Pawn (Original CAD) | `public/models/peon.stl` | Binary STL | Master source for `optimize-models.mjs` and runtime fallback if GLB is absent | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Rook (High Quality) | `public/models/optimized/torre.glb` | GLB (glTF 2.0) | Primary 3D mesh for rooks (`r`, 6,264 tris) in High/Ultra quality | `app/core/ChessPieceManager.ts` |
| Rook (Lightweight LOD) | `public/models/optimized/torre.lod.glb` | GLB (glTF 2.0) | Decimated 3D mesh for rooks (`r`, 2,576 tris) in Low/Medium/Performance mode | `app/core/ChessPieceManager.ts` |
| Rook (Original CAD) | `public/models/torre.stl` | Binary STL | Master source for `optimize-models.mjs` and runtime fallback if GLB is absent | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Knight (High Quality) | `public/models/optimized/caballo.glb` | GLB (glTF 2.0) | Primary 3D mesh for knights (`n`, 8,558 tris) in High/Ultra quality | `app/core/ChessPieceManager.ts` |
| Knight (Lightweight LOD) | `public/models/optimized/caballo.lod.glb` | GLB (glTF 2.0) | Decimated 3D mesh for knights (`n`, 3,118 tris) in Low/Medium/Performance mode | `app/core/ChessPieceManager.ts` |
| Knight (Original CAD) | `public/models/caballo.stl` | Binary STL | Master source for `optimize-models.mjs` and runtime fallback if GLB is absent | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Bishop (High Quality) | `public/models/optimized/alfil.glb` | GLB (glTF 2.0) | Primary 3D mesh for bishops (`b`, 5,768 tris) in High/Ultra quality | `app/core/ChessPieceManager.ts` |
| Bishop (Lightweight LOD) | `public/models/optimized/alfil.lod.glb` | GLB (glTF 2.0) | Decimated 3D mesh for bishops (`b`, 2,292 tris) in Low/Medium/Performance mode | `app/core/ChessPieceManager.ts` |
| Bishop (Original CAD) | `public/models/alfil.stl` | Binary STL | Master source for `optimize-models.mjs` and runtime fallback if GLB is absent | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Queen (High Quality) | `public/models/optimized/reina.glb` | GLB (glTF 2.0) | Primary 3D mesh for queens (`q`, 6,208 tris) in High/Ultra quality | `app/core/ChessPieceManager.ts` |
| Queen (Lightweight LOD) | `public/models/optimized/reina.lod.glb` | GLB (glTF 2.0) | Decimated 3D mesh for queens (`q`, 2,520 tris) in Low/Medium/Performance mode | `app/core/ChessPieceManager.ts` |
| Queen (Original CAD) | `public/models/reina.stl` | Binary STL | Master source for `optimize-models.mjs` and runtime fallback if GLB is absent | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| King (High Quality) | `public/models/optimized/rey.glb` | GLB (glTF 2.0) | Primary 3D mesh for kings (`k`, 17,024 tris) in High/Ultra quality | `app/core/ChessPieceManager.ts` |
| King (Lightweight LOD) | `public/models/optimized/rey.lod.glb` | GLB (glTF 2.0) | Decimated 3D mesh for kings (`k`, 4,714 tris) in Low/Medium/Performance mode | `app/core/ChessPieceManager.ts` |
| King (Original CAD) | `public/models/rey.stl` | Binary STL | Original high-density source (70.79 MB, 1.48M tris) for `optimize-models.mjs` | `scripts/optimize-models.mjs`, `app/core/ChessPieceManager.ts` |
| Initial Procedural Pieces | *(In-memory)* | `THREE.LatheGeometry` | 20-segment turned silhouettes for zero-blocking first-frame rendering | `app/core/ChessPieceManager.ts` |
| Hogwarts 3D Scenery Props | *(In-memory)* | `Cylinder` / `Sphere` / `Cone` / `Torus` | Floating candles, orb-topped pillars, runic monoliths, and astral ring per scenario | `app/core/ThreeSceneManager.ts` |
| Arcane Hologram Shader | *(In-memory)* | GLSL (`ShaderMaterial`) | Fresnel rim + animated scanline material for `hologram_arcane` skin | `app/composables/useHologramShader.ts`, `app/core/ChessPieceManager.ts` |
| Board Coordinates A-H / 1-8 | *(In-memory)* | `THREE.CanvasTexture` | 16 cached 128×128 textures mapped across 32 perimeter coordinate tiles | `app/core/ChessBoardManager.ts` |
| Great Hall Backdrop | `public/gran_comedor.webp` | WebP | Ambient background for `great_hall` scenario and main menu *Ken Burns* backdrop | `app/core/SettingsManager.ts`, `TableroJuego.vue`, `MainMenuModal.vue` |
| Hogwarts Castle Backdrop | `public/castillo.webp` | WebP | Ambient background for `chamber_of_secrets` and `wizard_chess_hall` | `app/core/SettingsManager.ts`, `TableroJuego.vue`, `MainMenuModal.vue` |
| Hagrid's Hut / Forest Backdrop | `public/casa_de_hagrid.webp` | WebP | Ambient background for `forbidden_forest` scenario | `app/core/SettingsManager.ts`, `TableroJuego.vue`, `MainMenuModal.vue` |

---

<a id="3-threejs-architecture-rendering-and-gsap-animations"></a>

## 3. Three.js Architecture, Rendering, and GSAP Animations

<a id="31-threescenemanager-and-webglrenderer-initialization"></a>
### 3.1 `ThreeSceneManager` and `WebGLRenderer` Initialization

`ThreeSceneManager` (`app/core/ThreeSceneManager.ts`) encapsulates the root `THREE.Scene`, exponential distance fog `THREE.FogExp2`, and `THREE.WebGLRenderer`:

- **Renderer Options:** `alpha: true` (allowing CSS `.webp` / gradient scenario backdrops or real-world WebXR AR camera passthrough to show behind the scene), `antialias` driven by the active quality profile, and `powerPreference: 'low-power'` when Performance Mode is enabled (`'high-performance'` otherwise).
- **Color Pipeline:** `toneMapping = THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.15` (dynamically scaled between `1.08` and `1.26` by time of day), and `outputColorSpace = THREE.SRGBColorSpace`.
- **Responsive Viewport:** Subscribes to both `window.addEventListener('resize')` and a container `ResizeObserver` to update renderer dimensions and camera aspect ratio cleanly.
- **WebXR-Ready Loop:** Uses `renderer.setAnimationLoop((_time, xrFrame) => { ... })` instead of raw `requestAnimationFrame`, enabling seamless WebXR session takeover while clamping `delta = Math.min(clock.getDelta(), 0.1)` to prevent physics jumps after tab backgrounding.

<a id="32-scenarios-weather-particles-and-time-of-day-cycle"></a>
### 3.2 Scenarios, Weather Particles, and Time-of-Day Cycle

- **5 Scenarios (`SCENARIOS` in `SettingsManager.ts`):** Each scenario specifies fog color/density, 4 light color/intensity pairs, 4 board colors (`boardLightSquare`, `boardDarkSquare`, `boardFrameColor`, `boardTrimColor`), default weather and time of day, musical frequencies (`ambientChord` in Hz for `AudioManager`), and procedural 3D props.
- **Weather System (`ThreeSceneManager.applyWeather` & `animateWeather`):** Spawns a `THREE.Points` cloud inside a `28 × 17 × 28` volume whose base particle count (`1000` in `rain`, `850` in `snow`, `420` in `embers` and `fireflies`) scales by `quality.particleMultiplier` (minimum `80`). Each frame mutates the `Float32Array` `position` attribute directly: fast vertical rainfall (`-9.5 * delta`), drifting snowfall (`-1.45 * delta`), rising additive embers (`+1.15 * delta`), and dual-axis sinusoidal fireflies.
- **AR Transparency Mode (`setArTransparencyMode`):** When entering an active WebXR AR session, hides `scenarioPropsGroup`, hides `weatherParticles`, and sets `scene.fog = null` so only the chess board and pieces overlay onto the user's physical table.

<a id="33-camera-and-controls-cameracontroller"></a>
### 3.3 Camera and Controls (`CameraController`)

`CameraController` (`app/core/CameraController.ts`) manages a `THREE.PerspectiveCamera(42, aspect, 0.1, 140)` paired with `OrbitControls`:

- **Orbital Constraints:** `enableDamping = true` (`dampingFactor = 0.08`), `minDistance = 4.2`, `maxDistance = 24` (`28` in `free` preset), `minPolarAngle = 0.05`, and `maxPolarAngle = Math.PI / 2.08` (preventing the camera from clipping beneath the board).
- **6 Camera Presets (`CAMERA_PRESETS`):**
  1. `classic` (`[0, 7.8, 9.2]` → `[0, 0, 0]`): standard player perspective.
  2. `top` (`[0, 13.8, 0.25]` → `[0, 0, 0]`): overhead tactical view.
  3. `cinematic` (`[7.6, 5.2, 7.6]` → `[0, 0.4, 0]`): autonomous smooth orbital sweep updated each frame via `lerp`.
  4. `side` (`[11.2, 6.4, 0]` → `[0, 0.2, 0]`): arbiter side view.
  5. `free` (`[-6.5, 8.6, 8.2]` → `[0, 0, 0]`): extended free exploration.
  6. `follow` (`[0, 6.2, 7.4]` → `[0, 0.25, 0]`): smoothly reframes via GSAP onto the destination square of every move (`focusOnWorldPoint`).
- **Perspective Flipping (`setSide` / `flipSide`):** Multiplies camera `X` and `Z` coordinates by `-1` when playing as Black (`perspectiveSide === 'b'`), tweening both `camera.position` and `controls.target` over `0.85 s` (`0.01 s` if `reducedMotion` is enabled).

<a id="34-board-construction-and-raycasting-chessboardmanager"></a>
### 3.4 Board Construction and Raycasting (`ChessBoardManager`)

`ChessBoardManager` (`app/core/ChessBoardManager.ts`) eliminates depth-buffer *Z-fighting* completely by combining physical vertical Y-offsets with GPU depth biasing (`polygonOffset`):

| Board Element | Geometry | `Y` Position | Z-Fighting Prevention |
| :--- | :--- | :---: | :--- |
| Outer Frame (`frameMesh`) | `BoxGeometry(9.6, 0.22, 9.6)` | `-0.19` | `polygonOffsetFactor: 2, polygonOffsetUnits: 2` |
| Gold Trim (`goldTrimMesh`) | `BoxGeometry(8.24, 0.14, 8.24)` | `-0.065` | `polygonOffsetFactor: 1, polygonOffsetUnits: 1` |
| 64 Squares (`squareMeshes`) | `BoxGeometry(1, 0.14, 1)` | `+0.02` (top face `+0.09`) | Physically elevated above trim |
| 32 Coordinates (`coordGroup`) | `PlaneGeometry(0.54, 0.54)` | `+0.095` | Elevated above outer frame (`±4.42`) |
| Legal Move Rings | `RingGeometry` | `+0.098` | `+0.008` clearance above square surface |
| King-in-Check Red Ring | `RingGeometry(0.36, 0.46, 32)` | `+0.100` | `+0.010` clearance above square surface |
| 3D Hint Arrow (`hintArrowGroup`) | `BoxGeometry` + `ConeGeometry` | `+0.120` | `+0.030` clearance above square surface |

**Tactical Highlight Color Coding (`updateHighlights`):**
- Checked King Square: Crimson (`0xdc2626`, emissive `0x991b1b`) + outer red ring.
- Selected Square: Emerald (`0x10b981`).
- Legal Capture Target (including *en passant*): Orange (`0xf97316`) + wide ring (`0.36–0.46`).
- Quiet Legal Target: Sky Blue (`0x38bdf8`) + inner ring (`0.14–0.23`).
- AI / Trainer Hint (`hintFrom` / `hintTo`): Purple (`0xa855f7`) + 3D directional arrow rotated via `Math.atan2(-dx, -dz)`.
- Hovered Square (`hoveredSquare`): Amber (`0xfbbf24`).
- Last Move (`lastMoveFrom` / `lastMoveTo`): Warm golden tint.

**Zero-GC Raycasting & Drag Filtering:**
- `getSquareAtNDC(ndcX, ndcY, camera)` reuses pre-allocated `THREE.Raycaster` and `THREE.Vector2` instances, intersecting only the 64 meshes in `squareMeshList` (`recursive = false`) to avoid garbage-collector spikes during `pointermove` or 60 FPS MediaPipe tracking.
- `getWorldPointOnDragPlane(ndcX, ndcY, camera)` intersects the pointer ray against a mathematical horizontal plane at `y = 0.75` (`new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.75)`) for mid-air hand dragging.
- In `TableroJuego.vue`, `onPointerUp` measures pointer travel distance since `onPointerDown` (`Math.hypot(dx, dy)`): any drag exceeding `8 px` is treated as an `OrbitControls` camera rotation rather than a square click.

<a id="35-gsap-animation-and-particle-system-animationmanager"></a>
### 3.5 GSAP Animation and Particle System (`AnimationManager`)

`AnimationManager` (`app/core/AnimationManager.ts`) translates each validated `MoveRecord` into a `gsap.timeline` scaled by `animationSpeed` (`0.4x`–`2.0x`) or collapsed to `0.04 s` when `reducedMotion === true`:

- **Board Entrance (`animateBoardEntrance`):** All 32 pieces drop in staggered waves from `y = 1.85..2.33` to `y = 0.09` with `bounce.out` easing.
- **Parabolic Trajectories:** Pieces interpolate `(x, z)` with `power2.inOut` while tracing a vertical arc (`power2.out` ascent, `power2.in` landing). Knights (`piece === 'n'`) leap higher (`y = 1.45`, base duration `0.44 s`) to clear intervening pieces; captures arc to `y = 0.72`, and quiet moves to `y = 0.36` (`0.34 s`).
- **Standard & *En Passant* Captures:** When `move.isEnPassant` is true, it resolves the captured pawn's actual square (`${move.to[0]}${move.from[1]}`). At `55%` of the attacker's flight, the captured piece levitates to `y = 1.55`, shrinks to `0.01` scale, bursts into 56 orange particles (`0xf97316`), and detaches from `boardGroup`.
- **Kingside & Queenside Castling:** Simultaneously reassigns and animates the corresponding rook (`h1→f1`, `a1→d1`, `h8→f8`, or `a8→d8`) over a `y = 0.62` arc with a golden particle burst.
- **Promotion & Checkmate:** Upon landing, a promoted pawn hot-swaps its mesh via `promotePieceVisual`, plays an `elastic.out(1, 0.5)` scale pop, and emits 52 golden particles. Checkmate triggers a dual `90 + 70` particle explosion simulated with gravity (`vel.y -= 4.2 * delta`) over an `0.85 s` lifetime.

<a id="36-graphics-quality-profiles-and-performance-optimization"></a>
### 3.6 Graphics Quality Profiles and Performance Optimization

Defined in `QUALITY_PROFILES` (`app/core/SettingsManager.ts`):

| Technical Parameter | `low` (& `performanceMode`) | `medium` | `high` *(default)* | `ultra` |
| :--- | :---: | :---: | :---: | :---: |
| `pixelRatioMax` | `1.0` | `1.5` | `2.0` | `2.0` |
| `shadowsEnabled` | `false` | `true` | `true` | `true` |
| `shadowMapSize` | `512` | `1024 × 1024` | `2048 × 2048` | `4096 × 4096` |
| `antialias` | `false` | `true` | `true` | `true` |
| `useLowPolyLod` (`.lod.glb`) | `true` (20k total tris) | `true` (20k total tris) | `false` (56k total tris) | `false` (56k total tris) |
| `clearcoatEnabled` | `false` | `true` | `true` | `true` |
| `particleMultiplier` | `0.20x` | `0.55x` | `1.00x` | `1.40x` |
| `ambientPropsDensity` | `0.25x` | `0.60x` | `1.00x` | `1.30x` |

<a id="37-render-loop-and-chess-engine-interaction"></a>
### 3.7 Render Loop and Chess Engine Interaction

```mermaid
sequenceDiagram
    autonumber
    actor User as "Player (Mouse / Touch / Gestures / XR)"
    participant Canvas as "TableroJuego.vue + ChessBoardManager"
    participant GM as "GameManager"
    participant CE as "ChessEngine (chess.js)"
    participant Anim as "AnimationManager (GSAP)"
    participant PM as "ChessPieceManager"
    participant Loop as "ThreeSceneManager.setAnimationLoop"

    User->>Canvas: Click / Hand Drop / XR Controller Ray
    Canvas->>Canvas: Raycast 64 squares -> algebraic square (e.g. "e4")
    Canvas->>GM: selectSquare("e4") / attemptMove("e2", "e4")
    GM->>CE: makeMove({ from: "e2", to: "e4" })
    CE-->>GM: { ok: true, move: MoveRecord }
    GM->>Canvas: updateHighlights() + focusCameraOnSquare("e4")
    GM->>Anim: visuals.animateMove(move, onAnimFinished)
    Anim->>PM: reassignPieceSquare("e2", "e4") / detachPieceAt(...)
    loop "Every WebGL / WebXR Frame (~60-120 FPS)"
        Loop->>Loop: animateWeather(delta) + animateScenarioProps(elapsed)
        Loop->>PM: updateHologramTime(delta) (GLSL uTime uniform)
        Loop->>Anim: update(delta) (particle physics + GSAP tweens)
        Loop->>Canvas: cameraController.update(delta) + updateArHitTest()
        Loop->>Loop: renderer.render(scene, camera)
    end
    Anim-->>GM: Callback onAnimFinished()
    GM->>PM: syncBoardFromEngine(false) (incremental diff reconciliation)
    GM->>GM: Check game-over state or request Stockfish 18 reply (AIManager)
```

---

<a id="4-persistence-architecture-and-mongodb-atlas"></a>

## 4. Persistence Architecture and MongoDB Atlas

<a id="41-role-of-mongodb-atlas-and-offline-resilience"></a>
### 4.1 Role of MongoDB Atlas and Offline Resilience

**MongoDB Atlas** serves as the cloud document database backing four core domains:
1. **Account Identity & Security (`usuarios`):** `bcrypt`-hashed local passwords, federated Google identity links (`googleId`, `authProvider`, `avatarUrl`), SHA-256 hashed password recovery tokens, and cross-device user settings.
2. **Competitive & Cosmetic Progression (`usuarios`):** `elo` rating, `xp`, `nivel`, cumulative win/loss/draw and streak counters, unlocked achievements, unlocked scenarios and piece skins, and daily challenge progress.
3. **Verifiable Match History (`partidas`):** Permanent record of completed matches (vs AI, online, and authenticated local matches), storing SAN moves, full PGN, final FEN, termination reason, and ELO delta (`eloDelta`, `eloAfter`).
4. **Tactical Training Telemetry (`puzzle_attempts`):** Per-attempt audit trail of solved puzzles, hints used, and points awarded.

**Non-blocking hybrid persistence:** Whenever `MONGODB_URI` is unset or unreachable:
- Gameplay read/write endpoints (`GET /api/games`, `POST /api/games`, `GET /api/stats`, `GET /api/historial`) return `{ status: 'offline' }` with HTTP `200`, and `StatisticsManager.ts` transparently falls back to `localStorage` (`hp_chess_real_stats_v1`).
- Identity-dependent endpoints (`/api/auth/login`, `/api/auth/register`, `/api/auth/google`, `/api/auth/recover`, `requireAuthUser`) return HTTP `503 Service Unavailable` with an explicit diagnostic message.
- `server.js` continues hosting all real-time multiplayer rooms in RAM if MongoDB connection fails on startup.

<a id="42-connection-management-and-lifecycle-serverutilsdbts"></a>
### 4.2 Connection Management and Lifecycle (`server/utils/db.ts`)

`server/utils/db.ts` manages all Nuxt Nitro database connections via `ensureDbConnection(explicitUri?: string): Promise<boolean>`:

- **Connection URI & Environment Variables:**
  - Reads `process.env.MONGODB_URI` (also mapped in `nuxt.config.ts` → `runtimeConfig.mongodbUri`, while `db.ts` evaluates `explicitUri ?? process.env.MONGODB_URI`).
  - Accepts both **MongoDB Atlas** DNS seedlist URIs (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/ajedrez_magico?retryWrites=true&w=majority`) and local URIs (`mongodb://127.0.0.1:27017/ajedrez_magico`).
- **Connection Pool Parameters:**
  | Mongoose Option | Value | Technical Rationale |
  | :--- | :--- | :--- |
  | `serverSelectionTimeoutMS` | `8000` (8 s) | Fails fast if the server IP is not whitelisted in Atlas or network is down, preventing hung serverless invocations. |
  | `socketTimeoutMS` | `45000` (45 s) | Releases stalled sockets after 45 seconds. |
  | `maxPoolSize` | `10` | Caps concurrent sockets per Node/Nitro instance to avoid exhausting connection limits on free Atlas M0 clusters. |
- **Serverless Lifecycle & Promise Deduplication:**
  - Maintains a module-scoped singleton promise (`connectPromise`).
  - If `mongoose.connection.readyState === 1` (*connected*), returns `true` immediately.
  - If `readyState === 2` (*connecting*), concurrent requests await the same in-flight `connectPromise`.
  - If `readyState` is `0` (*disconnected*) or `3` (*disconnecting*), resets `connectPromise = null` to trigger a clean reconnection.
- **Disconnection Recovery & Credential Redaction:**
  - `attachConnectionListeners()` binds one-time listeners on `mongoose.connection.on('disconnected')` and `mongoose.connection.on('error')` that clear `connectPromise = null` so the next incoming HTTP request reconnects automatically.
  - `sanitizeDbError(err)` scrubs any `mongodb://...` or `mongodb+srv://...` URI and any `//user:pass@` segment into `<redacted>` via regular expressions before logging to `console.error`, preventing credential leaks in Vercel or server logs.
- **Standalone Socket.io Connection (`server.js`):** Calls `mongoose.connect(mongoUri)` independently when `createChessSocketServer` initializes if `MONGODB_URI` is provided, degrading gracefully to memory-only mode on error.

<a id="43-database-collections-and-mongoose-models-serverutilsmodelsts"></a>
### 4.3 Database, Collections, and Mongoose Models (`server/utils/models.ts`)

The canonical database name configured in `.env.example` is **`ajedrez_magico`**. `server/utils/models.ts` defines **3 primary collections** with `strict: true` and `timestamps: true` (`createdAt`, `updatedAt`), plus **3 embedded sub-schemas** with `{ _id: false }`:

1. **`usuarios` Collection → `UserModel` (`mongoose.models.User`):** Stores accounts, credentials, federated Google profile fields, ELO/XP progression, embedded achievements (`UnlockedAchievementSchema`), daily challenge progress (`DailyProgressSchema`), unlocked cosmetics, and preferences.
2. **`partidas` Collection → `GameModel` (`mongoose.models.Partida`):** Stores completed games. *(Note: `server.js` defines a compatible `PartidaSchema` targeting the same `'partidas'` collection with the subset of fields produced by online rooms).*
3. **`puzzle_attempts` Collection → `PuzzleAttemptModel` (`mongoose.models.PuzzleAttempt`):** Stores verified puzzle attempts per authenticated user.

<a id="44-complete-field-dictionary-types-validations-and-indexes"></a>
### 4.4 Complete Field Dictionary, Types, Validations, and Indexes

#### A. `UserModel` — `usuarios` Collection (`timestamps: true, strict: true`)

| Field | Mongoose / TS Type | Required | Default | `select` | Validations and Constraints |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `_id` | `ObjectId` | Auto | `new ObjectId()` | `true` | Standard BSON primary key. |
| `username` | `String` | **Yes** | — | `true` | `unique: true`, `trim: true`, `minlength: 3`, `maxlength: 28` (further constrained to `3–24` chars by regex in `auth.ts`). |
| `email` | `String` | **Yes** | — | `true` | `unique: true`, `lowercase: true`, `trim: true`, `maxlength: 120`. |
| `password` | `String` (bcrypt hash) | **Conditional** | `undefined` | **`false`** | Required **only** when `this.isNew && !this.googleId && (!this.authProvider \|\| this.authProvider === 'local')`. Excluded from queries by default. |
| `googleId` | `String` | No | `undefined` | `true` | `trim: true`. Enforced by a **partial unique index** whenever its BSON type is `string`. Stripped before client serialization. |
| `authProvider` | `String` | No | `'local'` | `true` | `enum: ['local', 'google', 'both']`. |
| `emailVerified` | `Boolean` | No | `false` | `true` | Set to `true` upon Google authentication or account linking. |
| `avatarUrl` | `String \| null` | No | `null` | `true` | `maxlength: 500` (`googleAuth.ts` accepts only `https://` URLs). |
| `elo` | `Number` | No | `1200` | `true` | Competitive player rating (floored at `400` on updates). |
| `xp` | `Number` | No | `0` | `true` | Total accumulated experience points. |
| `nivel` | `Number` | No | `1` | `true` | Wizard level computed via `calculateLevelFromXp(xp)` (`1` to `100`). |
| `victorias` | `Number` | No | `0` | `true` | Cumulative win counter. |
| `derrotas` | `Number` | No | `0` | `true` | Cumulative loss counter. |
| `empates` | `Number` | No | `0` | `true` | Cumulative draw counter. |
| `rachaActual` | `Number` | No | `0` | `true` | Active consecutive win streak. |
| `mejorRacha` | `Number` | No | `0` | `true` | All-time best consecutive win streak. |
| `puzzlesResueltos` | `Number` | No | `0` | `true` | Total successful puzzle attempts. |
| `puzzlesCompletadosIds` | `[String]` | No | `[]` | `true` | Distinct puzzle IDs already solved (prevents farming full first-solve XP). |
| `logros` | `[UnlockedAchievementSchema]` | No | `[]` | `true` | Embedded `{ id: String (req), unlockedAt: Date (default Date.now) }` subdocuments (`_id: false`). |
| `escenariosDesbloqueados` | `[String]` | No | `['great_hall', 'classic_magic']` | `true` | Scenario IDs unlocked for this user. |
| `skinsDesbloqueados` | `[String]` | No | `['imperial_ivory']` | `true` | Piece skin IDs unlocked for this user. |
| `dailyChallengeProgress` | `DailyProgressSchema` | No | `{ dateKey: '', count: 0, completed: false }` | `true` | Embedded subdocument (`_id: false`) tracking UTC daily challenge progress (`YYYY-MM-DD`). |
| `preferencias` | `Schema.Types.Mixed` | No | `{}` | `true` | Whitelist-filtered settings object (22 allowed keys in `PUT /api/auth/profile`). |
| `resetTokenHash` | `String \| null` | No | `null` | **`false`** | Hex SHA-256 digest of the active password recovery token. |
| `resetTokenExpiresAt` | `Date \| null` | No | `null` | **`false`** | Expiration timestamp (+1 hour) of the recovery token. |
| `createdAt` / `updatedAt` | `Date` | Auto | `Date.now` | `true` | Managed automatically by `timestamps: true`. |

#### B. `GameModel` — `partidas` Collection (`timestamps: true, strict: true`)

| Field | Mongoose / TS Type | Required | Default | Validations and Notes |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | `new ObjectId()` | Match primary key. |
| `jugadorBlanco` | `String` | **Yes** | — | `trim: true`, `maxlength: 40`. White player display name. |
| `jugadorNegro` | `String` | **Yes** | — | `trim: true`, `maxlength: 40`. Black player display name. |
| `whiteUserId` | `ObjectId \| null` | No | `null` | `ref: 'User'`. *(In `server.js`, `PartidaSchema` types this as nullable `String`).* |
| `blackUserId` | `ObjectId \| null` | No | `null` | `ref: 'User'`. *(In `server.js`, `PartidaSchema` types this as nullable `String`).* |
| `resultado` | `String` | **Yes** | — | `enum: ['w', 'b', 'draw']`. |
| `motivoFin` | `String \| null` | No | `null` | E.g., `'checkmate'`, `'stalemate'`, `'resigned'`, `'timeout'`, `'abandoned'`, `'draw_agreement'`. |
| `modo` | `String` | No | `'local'` | `enum: ['bot', 'online', 'local', 'puzzle']` (defaults to `'online'` in `server.js`). |
| `aiProfile` | `String \| null` | No | `null` | Stockfish personality ID when `modo === 'bot'`. |
| `ritmo` | `String` | No *(Yes in `server.js`)* | `'10+0'` | Time control label `"minutes+increment"` (e.g., `"10+0"`, `"5+2"`). |
| `duracionSegundos` | `Number` | No | `0` | Match duration clamped to `[1, 86400]` in `POST /api/games`. |
| `movimientos` | `[String]` | No | `[]` | Array of SAN move strings (capped at 400 moves in API). |
| `movimientosDetallados` | `[MoveEntrySchema]` | No | `[]` | Embedded `{ san, uci, from, to, color, piece, captured, promotion }` subdocuments (`_id: false`). |
| `pgn` | `String` | No | `''` | Full PGN text (capped at 20,000 chars; re-verified via `ChessEngine.loadPgn`). |
| `fenFinal` | `String` | No | `''` | Final board position FEN string. |
| `eloAfter` | `Number \| null` | No | `null` | Authenticated user's resulting ELO after the match. |
| `eloDelta` | `Number` | No | `0` | Signed integer ELO change (`+` / `-`). |
| `fecha` | `Date` | No | `Date.now` | Match completion timestamp used for chronological sorting. |
| `createdAt` / `updatedAt` | `Date` | Auto | `Date.now` | Managed by Mongoose on `GameModel`. |

#### C. `PuzzleAttemptModel` — `puzzle_attempts` Collection (`timestamps: true, strict: true`)

| Field | Mongoose / TS Type | Required | Default | Validations and Notes |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | `new ObjectId()` | Attempt primary key. |
| `userId` | `ObjectId` | **Yes** | — | `ref: 'User'`. Authenticated user submitting the attempt. |
| `puzzleId` | `String` | **Yes** | — | ID in `VERIFIED_CHESS_PUZZLES` (e.g., `'m2_opera_morphy'`). |
| `solved` | `Boolean` | **Yes** | — | Server-verified outcome using `ChessEngine`. |
| `hintsUsed` | `Number` | No | `0` | Number of hints requested (`0–10`). |
| `attempts` | `Number` | No | `1` | Attempts taken during the puzzle session (`1–50`). |
| `pointsAwarded` | `Number` | No | `0` | Awarded score (`max(25, round(rating/10) - hintsUsed * 20)` when solved). |
| `createdAt` / `updatedAt` | `Date` | Auto | `Date.now` | Attempt audit timestamps. |

#### D. Summary of MongoDB Indexes

| Collection | Index Specification | Options | Technical Purpose |
| :--- | :--- | :--- | :--- |
| `usuarios` | `{ username: 1 }` | `unique: true` | Enforces unique wizard usernames and `O(log N)` duplicate checks. |
| `usuarios` | `{ email: 1 }` | `unique: true` | Enforces unique emails for local login and automatic Google linking. |
| `usuarios` | `{ googleId: 1 }` | `unique: true`, `partialFilterExpression: { googleId: { $type: 'string' } }` | **Partial unique index:** guarantees unique `googleId` values while allowing unlimited local accounts without `googleId`, avoiding `null` collision pitfalls of legacy `sparse` indexes. |
| `partidas` | `{ fecha: -1 }` | Standard | Speeds up global recent-game queries (`GET /api/games`, `GET /api/historial`). |
| `partidas` | `{ whiteUserId: 1, fecha: -1 }` | Compound | Accelerates per-user game history and `/api/stats` aggregation as White. |
| `partidas` | `{ blackUserId: 1, fecha: -1 }` | Compound | Accelerates per-user game history and `/api/stats` aggregation as Black. |

<a id="45-crud-operations-and-endpoint-mapping"></a>
### 4.5 CRUD Operations and Endpoint Mapping

Persistence follows an **append-only log for matches and puzzle attempts** combined with **controlled profile mutations** (no destructive `DELETE` endpoints exist, protecting competitive history integrity):

| Endpoint / Process | Model(s) | Mongoose Operations | Logical Transaction Summary |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/register` | `UserModel` | `findOne().lean()`, `create()` | Checks email/username availability and inserts a `local` account with a `bcrypt` password hash. |
| `POST /api/auth/login` | `UserModel` | `findOne({ email }).select('+password')` | Explicitly selects the hidden password hash and verifies it via `bcrypt.compare`. |
| `POST /api/auth/google` | `UserModel` | `findOne({ googleId })`, `findOne({ email }).select('+password')`, `exists()`, `create()`, `save()` | Resolves by `googleId`, links existing accounts by `email` (`authProvider: 'both'`), or registers a new Google user with `E11000` race recovery. |
| `GET /api/auth/user` | `UserModel` | `findById(decoded.id)` | Hydrates active session from JWT and returns sanitized profile + daily challenge. |
| `PUT /api/auth/profile` | `UserModel` | `findById()`, `markModified('preferencias')`, `save()` | Merges incoming settings against the 22-key whitelist on the `Mixed` `preferencias` field. |
| `POST /api/auth/recover` | `UserModel` | `findOne().select('+resetTokenHash +resetTokenExpiresAt [+password]')`, `save()` | Stores SHA-256 recovery token hash (request mode) or updates password and clears token (reset mode). |
| `GET /api/games` | `GameModel`, `UserModel` | `find(filter).sort({ fecha: -1 }).limit(limit).lean()` | Queries up to 50 recent games (global or filtered by `whiteUserId`/`blackUserId` when `?mine=true`). |
| `POST /api/games` | `GameModel`, `UserModel` | `findById()`, `user.save()`, `GameModel.create()` | Re-verifies PGN via `ChessEngine`, updates user ELO, XP, level, streaks, achievements, cosmetics, and daily challenge, and inserts the `partidas` document. |
| `GET /api/stats` | `GameModel`, `UserModel` | `findById()`, `GameModel.find({ $or: [...] }).sort({ fecha: -1 }).limit(100).lean()` | Aggregates the user's last 100 matches to compute win rate, average duration, and ELO `timeline`. |
| `GET /api/historial` | `GameModel` | `find().sort({ fecha: -1 }).limit(20).lean()` | Backward-compatible endpoint returning the 20 latest matches. |
| `POST /api/puzzles/attempt` | `PuzzleAttemptModel`, `UserModel` | `findById()`, `PuzzleAttemptModel.create()`, `user.save()` | Verifies UCI moves via `ChessEngine`, logs attempt, awards XP (`70%` of points on first solve, `15 XP` on repeats), and checks `puzzle_solver_5`. |
| `server.js` (`persistFinishedRoom`) | `Partida` (`partidas`) | `Partida.create()` | Automatically records every finished online room from the Socket.io server. |

<a id="46-user-relationships-with-statistics-profiles-and-progression"></a>
### 4.6 User Relationships with Statistics, Profiles, and Progression

Entity relationships combine **`ObjectId` references** (`partidas.whiteUserId` / `partidas.blackUserId` and `puzzle_attempts.userId` pointing to `usuarios._id`) with **intentional counter denormalization** inside `usuarios`:

- Fast summary fields (`elo`, `xp`, `nivel`, `victorias`, `derrotas`, `empates`, `rachaActual`, `mejorRacha`, `puzzlesResueltos`) reside directly on `usuarios` so `GET /api/auth/user` and the main menu header resolve in a single primary-key lookup (`findById`).
- Detailed historical analytics (SVG ELO curve, average duration, and recent game list) are computed dynamically in `GET /api/stats` using the compound indexes `{ whiteUserId: 1, fecha: -1 }` and `{ blackUserId: 1, fecha: -1 }` on `partidas`.
- Every newly unlocked achievement pushed into `user.logros` atomically adds its `xpReward` and appends any `unlocksScenario` or `unlocksSkin` into `escenariosDesbloqueados` and `skinsDesbloqueados` within the same `user.save()` call.

<a id="47-storage-matrix-mongodb-atlas-vs-browser-storage-vs-ram"></a>
### 4.7 Storage Matrix: MongoDB Atlas vs Browser Storage vs RAM

| Data / State | MongoDB Atlas | `localStorage` / `sessionStorage` | Process RAM (Server / Client) |
| :--- | :--- | :--- | :--- |
| User profile, ELO, XP, achievements & cosmetics | **Yes** (`usuarios`) | Guest fallback in `localStorage['hp_chess_real_stats_v1']` | Reactive cache in `AuthenticationManager` & `StatisticsManager` |
| Graphics, audio & hand-tracking preferences | **Yes** (`usuarios.preferencias`) | **Yes** (`localStorage['hp_chess_3d_settings_v2']`) | `SettingsManager` |
| Session JWT | No (stateless signed token) | `HttpOnly` cookie `hp_chess_session` + backup `localStorage['magical_chess_token']` | `AuthenticationManager.token` |
| Completed match history | **Yes** (`partidas`) | Up to 50 local matches in `hp_chess_real_stats_v1` | `GameManager` during active match |
| Puzzle trainer attempts, score & streak | **Yes** (`puzzle_attempts` + `usuarios`) | `localStorage['hp_chess_trainer_progress_v1']` | `useChessTrainer.ts` |
| First-visit tutorial dismissal flag | No | `localStorage['hp_chess_tutorial_seen_v1']` | `showTutorial` in `TableroJuego.vue` |
| Multiplayer room reconnection token | No | `sessionStorage['hp_chess_mp_session_v1']` | `rooms` (`Map`) in `server.js` |
| Live online rooms, active clocks & matchmaking queues | No (persisted on finish) | No | **RAM only** (`rooms`, `codeToRoomId`, `matchmakingQueues` in `server.js`) |
| Rate-limiting counters | No | No | **RAM only** (`buckets` in `rateLimit.ts` & `socket.data.rateBucket` in `server.js`) |
| Cached Google RSA JWKS public keys | No | No | **RAM only** (`jwksCache` in `googleAuth.ts` governed by `Cache-Control`) |

<a id="48-mongodb-atlas-architecture-and-data-flow-diagrams"></a>
### 4.8 MongoDB Atlas Architecture and Data Flow Diagrams

#### 1. Connection Architecture Between Frontend, Backends, and MongoDB Atlas

```mermaid
flowchart LR
    subgraph Client["Player Browser"]
        VueUI["TableroJuego.vue + Modals"]
        AuthMgr["AuthenticationManager"]
        StatsMgr["StatisticsManager"]
        MpMgr["MultiplayerManager"]
        LocalStore[("localStorage / sessionStorage")]
    end

    subgraph Nitro["Nuxt Nitro Server (/api/*)"]
        Endpoints["H3 REST Endpoints"]
        DbUtil["server/utils/db.ts - ensureDbConnection()"]
        Models["server/utils/models.ts - Mongoose Models"]
    end

    subgraph SocketNode["Real-Time Server (server.js)"]
        IoServer["Express + Socket.io (:3001)"]
        PartidaModel["Partida Model (Mongoose)"]
    end

    subgraph Cloud["MongoDB Atlas Cluster"]
        DB[("Database: ajedrez_magico (usuarios, partidas, puzzle_attempts)")]
    end

    VueUI --> AuthMgr
    VueUI --> StatsMgr
    VueUI --> MpMgr
    StatsMgr -.->|"Guest / Offline Fallback"| LocalStore
    AuthMgr <-->|"HTTPS + HttpOnly Cookie"| Endpoints
    StatsMgr <-->|"HTTPS REST JSON"| Endpoints
    Endpoints --> DbUtil
    Endpoints --> Models
    DbUtil <-->|"mongodb+srv:// (Pool max 10, Timeouts 8s/45s)"| DB
    Models <--> DB
    MpMgr <-->|"WebSocket (WSS/WS)"| IoServer
    IoServer --> PartidaModel
    PartidaModel <-->|"mongodb+srv://"| DB
```

#### 2. Registration and Authentication Flow Against MongoDB Atlas

```mermaid
sequenceDiagram
    autonumber
    actor Player as "Player"
    participant UI as "AuthModal.vue + AuthenticationManager"
    participant API as "Nitro (/api/auth/register | login | google)"
    participant DBConn as "ensureDbConnection (db.ts)"
    participant Users as "MongoDB Atlas (usuarios collection)"

    Player->>UI: Submits credentials or Google ID Token
    UI->>API: POST /api/auth/{register|login|google}
    API->>API: enforceRateLimit() + input/token validation
    API->>DBConn: ensureDbConnection()
    alt "Active connection (readyState === 1)"
        DBConn-->>API: true (reuses warm pool)
    else "Disconnected"
        DBConn->>Users: mongoose.connect(MONGODB_URI)
        Users-->>DBConn: Connection established
        DBConn-->>API: true
    end
    alt "Local Registration"
        API->>Users: findOne({ $or: [{ email }, { username }] })
        API->>Users: create({ username, email, password: bcrypt(12), authProvider: "local" })
    else "Local Login"
        API->>Users: findOne({ email }).select("+password")
        API->>API: bcrypt.compare(plain, user.password)
    else "Google Sign-In"
        API->>Users: findOne({ googleId }) -> or findOne({ email }).select("+password")
        API->>Users: create() new user or save() linking authProvider = "both"
    end
    Users-->>API: User Document
    API->>API: signSessionToken (JWT 7d) + sanitizeUserProfile(user)
    API-->>UI: Set-Cookie hp_chess_session (HttpOnly) + { status: "success", usuario }
```

#### 3. Model and Collection Relationships (Entity-Relationship Diagram)

```mermaid
erDiagram
    USUARIOS ||--o{ PARTIDAS : "plays as White (whiteUserId)"
    USUARIOS ||--o{ PARTIDAS : "plays as Black (blackUserId)"
    USUARIOS ||--o{ PUZZLE_ATTEMPTS : "submits attempts (userId)"
    USUARIOS ||--o{ EMBEDDED_ACHIEVEMENTS : "embeds logros array"
    USUARIOS ||--|| EMBEDDED_DAILY_PROGRESS : "embeds dailyChallengeProgress"
    PARTIDAS ||--o{ DETAILED_MOVES : "embeds movimientosDetallados"

    USUARIOS {
        ObjectId _id PK
        string username UK
        string email UK
        string password "select:false (optional if Google)"
        string googleId UK "partial unique index ($type:string)"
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

    EMBEDDED_ACHIEVEMENTS {
        string id
        date unlockedAt
    }

    EMBEDDED_DAILY_PROGRESS {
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

    DETAILED_MOVES {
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

#### 4. Data Read and Write Flow for Matches and Statistics

```mermaid
sequenceDiagram
    autonumber
    participant GM as "GameManager"
    participant SM as "StatisticsManager"
    participant PostGame as "POST /api/games"
    participant GetStats as "GET /api/stats"
    participant Atlas as "MongoDB Atlas"

    GM->>SM: recordCompletedGame(matchData)
    SM->>PostGame: JSON { resultado, modo, pgn, movimientos, playerColor... }
    PostGame->>PostGame: Verify PGN via ChessEngine (audit real castling/promotion)
    PostGame->>Atlas: UserModel.findById(jwt.id)
    Atlas-->>PostGame: User Document
    PostGame->>PostGame: Recalculate ELO, XP, Level, Streak, Achievements, Cosmetics & Daily Challenge
    PostGame->>Atlas: user.save() (updates usuarios)
    PostGame->>Atlas: GameModel.create({...}) (inserts into partidas)
    PostGame-->>SM: { persisted: true, eloDelta, xpGained, newlyUnlocked }
    SM->>GetStats: refreshFromServer() -> GET /api/stats
    GetStats->>Atlas: UserModel.findById() + GameModel.find({ $or: [whiteUserId, blackUserId] }).limit(100)
    Atlas-->>GetStats: User + Latest 100 matches
    GetStats-->>SM: Aggregated snapshot (winRate, avgDuration, ELO timeline, recentGames)
```

<a id="49-sample-mongodb-documents-fictional-data"></a>
### 4.9 Sample MongoDB Documents (Fictional Data)

> [!NOTE]
> **Fictional Example Data:** Every identifier, hash, and email address below is **synthetic illustrative data** demonstrating the exact document shapes persisted by Mongoose in MongoDB Atlas. None of these values represent real users or credentials.

#### Example 1: Document in `usuarios` Collection (Linked Account `both`)

```json
{
  "_id": "665f1a9c4f1c2b0012a8e101",
  "username": "Minerva_McGonagall",
  "email": "minerva.example@fictional-hogwarts.edu",
  "password": "$2b$12$FictionalExampleBcryptHashNotReal000000000000000000000",
  "googleId": "109876543210000000000",
  "authProvider": "both",
  "emailVerified": true,
  "avatarUrl": "https://lh3.googleusercontent.com/a/fictional-avatar-example",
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

#### Example 2: Document in `partidas` Collection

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

#### Example 3: Document in `puzzle_attempts` Collection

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

<a id="5-authentication-sessions-and-google-identity-services"></a>

## 5. Authentication, Sessions, and Google Identity Services

### 5.1 Architectural Separation: Authentication, Authorization, and Sessions

The project explicitly separates its three identity security concerns across distinct modules:

| Dimension | Project Definition | Responsible Modules | Technical Mechanism |
| :--- | :--- | :--- | :--- |
| **Authentication** *(Who are you?)* | Primary cryptographic verification of user identity during sign-in or registration. | `server/utils/auth.ts`, `server/utils/googleAuth.ts`, `/api/auth/login`, `/api/auth/register`, `/api/auth/google` | `bcrypt` comparison (12 rounds) for local accounts, or **RS256** asymmetric signature verification against Google's official **JWKS** certificates for Google ID tokens. |
| **Session Management** *(How does authenticated state persist?)* | Issuance, transport, hydration, and revocation of the application's own session token after authentication succeeds. | `server/utils/session.ts`, `app/core/AuthenticationManager.ts` | Application-signed **HS256** JWT (`JWT_SECRET`, `expiresIn: '7d'`), transported via `HttpOnly` cookie (`hp_chess_session`) and backed up as a `Bearer` token in `localStorage` (`magical_chess_token`). |
| **Authorization** *(What are you allowed to do?)* | Access control over endpoints, mutable profile fields, and actions within multiplayer rooms. | `requireAuthUser`, `getOptionalAuthUser` (`session.ts`), key whitelist in `profile.put.ts`, `getSocketRoleInRoom` (`server.js`) | HTTP `401` rejection on protected endpoints, 22-key whitelist filtering on `preferencias`, ownership filtering on `whiteUserId`/`blackUserId`, and multiplayer role enforcement (`SPECTATOR_READONLY`, `NOT_YOUR_TURN`). |

### 5.2 Available Authentication Methods

1. **Local Credentials (Email & Password):** Registration via `POST /api/auth/register` (`3–24` character username matching `^[a-zA-Z0-9_áéíóúÁÉÍÓÚñÑ-]{3,24}$`, lowercase-normalized email `<= 120` chars, and `8–128` character password hashed with `bcrypt.genSalt(12)`) and login via `POST /api/auth/login`.
2. **Federated Sign-In with Google (OAuth 2.0 / Google Identity Services):** Based on Google-signed **ID Tokens** delivered via client popup without requiring a `Client Secret` or server-side OAuth redirect callbacks.
3. **Password Recovery / Password Setup (`POST /api/auth/recover`):** Two-step flow issuing a 32-byte random hex token (`crypto.randomBytes(32).toString('hex')`) whose **SHA-256** hash (`hashRecoveryToken`) is saved in `resetTokenHash` with a 60-minute expiration (`resetTokenExpiresAt`). This flow also upgrades a Google-only account (`authProvider: 'google'`) to `authProvider: 'both'` once a password is set.
4. **Local Guest Mode:** Zero sign-up friction; all game modes, puzzles, and preferences work locally without an account.

### 5.3 Frontend Google Identity Services Integration

Implemented across `app/components/AuthModal.vue` and `app/core/AuthenticationManager.ts`:

1. **Conditional Activation:** `AuthModal.vue` reads `useRuntimeConfig().public.googleClientId` (`NUXT_PUBLIC_GOOGLE_CLIENT_ID`). When empty, `hasGoogleClientId` evaluates to `false` and the Google Sign-In divider and button host are omitted cleanly from the DOM.
2. **Popup Compatibility (COOP):** `nuxt.config.ts` sets the global response header `'Cross-Origin-Opener-Policy': 'same-origin-allow-popups'`, required so the `accounts.google.com` popup window can post credentials back via `postMessage` without browser cross-origin opener isolation blocking it.
3. **Lazy Idempotent Script Injection:** `loadGoogleIdentityScript()` dynamically appends `<script src="https://accounts.google.com/gsi/client" async defer>` to `document.head` only when `AuthModal.vue` mounts, reusing the existing script tag when `dataset.loaded === 'true'`.
4. **Initialization & Button Rendering:** Calls `window.google.accounts.id.initialize({ client_id, callback: handleGoogleCredential, auto_select: false, cancel_on_tap_outside: true })` and renders the official button via `gsi.renderButton(container, { type: 'standard', theme: 'filled_black', size: 'large', text: activeTab === 'register' ? 'signup_with' : 'signin_with', width })`.
5. **Backend Submission:** When Google returns `response.credential` (the RS256 JWT ID token), `AuthModal.vue` calls `authManager.loginWithGoogle(response.credential)`, dispatching `POST /api/auth/google` with `credentials: 'include'`.

### 5.4 Cryptographic Token Verification (RS256 + JWKS)

The backend **never trusts client-decoded claims**. `server/utils/googleAuth.ts` verifies every ID token server-side using only `node:crypto` and `jsonwebtoken`:

1. **Structural Pre-Validation (`verifyGoogleIdToken`):**
   - Ensures the server has a configured Google Client ID (`config_error` → HTTP `503` if missing).
   - Verifies token length `<= 4096` bytes and exactly `3` dot-separated JWT segments.
   - Base64URL-decodes the JWT header (`decodeJwtHeader`) and strictly requires `header.alg === 'RS256'` and a non-empty `header.kid`, **blocking JWT algorithm-confusion attacks** (`alg: 'HS256'` or `alg: 'none'`) before signature checking even begins.
2. **JWKS Fetching, RSA Key Construction, and Caching (`fetchGooglePublicKeys`):**
   - Fetches Google's official RSA public keys from `https://www.googleapis.com/oauth2/v3/certs` with a `5000 ms` timeout (`AbortSignal.timeout(5000)`).
   - Filters entries for `kty === 'RSA'`, `use === 'sig'` (if present), `alg === 'RS256'` (if present), `kid`, modulus `n`, and exponent `e`, converting each JWK into a native `crypto.KeyObject` via `crypto.createPublicKey({ key: { kty: 'RSA', n, e }, format: 'jwk' })`.
   - Caches the `Map<kid, KeyObject>` in memory (`jwksCache`), honoring the `max-age` directive from Google's HTTP `Cache-Control` header (clamped between `60 s` and `86400 s`, defaulting to `3600 s`).
   - **In-Flight Deduplication & Anti-Stampede Refresh:** Concurrent sign-ins during a cold cache await a single shared `jwksFetchInFlight` promise. If Google rotates keys and an unknown `kid` arrives, `resolveGooglePublicKey` triggers at most one forced refresh provided at least `5000 ms` have elapsed since `fetchedAt`.
3. **Signature & Claim Enforcement (`jwt.verify` + `validateGoogleTokenPayload`):**
   - Runs `jwt.verify(token, publicKey, { algorithms: ['RS256'], audience: clientId, issuer: ['https://accounts.google.com', 'accounts.google.com'] })`.
   - Explicitly validates every claim inside `validateGoogleTokenPayload`:
     - `aud === expectedClientId` (exact audience match).
     - `iss` in `ALLOWED_GOOGLE_ISSUERS` (`https://accounts.google.com` or `accounts.google.com`).
     - Finite numeric `exp` satisfying `exp * 1000 > nowMs`.
     - Strict boolean `email_verified === true` (rejects `false` or string `'true'` with `'unverified_email'` → HTTP `403`).
     - Non-empty `sub` and syntactically valid `email` (`isValidEmail`).
     - `picture`: accepted strictly when prefixed with `https://` (max 500 chars); non-HTTPS schemes (such as `http://` or `javascript:`) are sanitized to `null`.

### 5.5 Automatic Account Linking and User Resolution

Once `GoogleIdentityProfile` is cryptographically verified, `server/api/auth/google.post.ts` resolves the MongoDB user record:

1. **Primary Lookup by `googleId`:** `UserModel.findOne({ googleId: profile.googleId })`. If found, updates `emailVerified = true` or populates `avatarUrl` if previously empty, then issues a session.
2. **Automatic Linking by Normalized Email:** If not found by `googleId`, queries `UserModel.findOne({ email: profile.email }).select('+password')`:
   - If that email already has a **different** `googleId` attached, throws HTTP `409 Conflict` to prevent federated account takeover.
   - If it is an existing local account (`password` present), links `user.googleId = profile.googleId`, sets `user.emailVerified = true`, transitions `user.authProvider = 'both'`, preserves all existing passwords, ELO, XP, achievements, and match history, and saves (`linkedAccount = true`).
3. **Automatic Registration for New Users:** If neither `googleId` nor `email` exists:
   - Derives a sanitized base username via `buildGoogleUsernameBase(profile.givenName || profile.name, profile.email)` (collapsing spaces to `_`, stripping characters outside `USERNAME_REGEX`, slicing to 19 chars, or falling back to `'Mago'`).
   - `generateUniqueUsername` checks availability and, on collision, probes up to 12 random suffixes `_${randomInt(1000, 9999)}` before falling back to `Mago_${randomBytes(4).hex}`.
   - Creates the document with `authProvider: 'google'`, `emailVerified: true`, `avatarUrl: profile.picture`, and **no `password` field**.
   - **Race-Condition Recovery (`E11000`):** If two concurrent requests race on the same new Google user and `UserModel.create` throws duplicate key code `11000`, the handler catches it, re-fetches via `$or: [{ googleId }, { email }]`, completes linking if needed, and succeeds cleanly.

### 5.6 Session Handling, Cookies, and Request Identification

- **Session Issuance (`signSessionToken` + `setAuthSessionCookie`):** Signs an HS256 JWT containing `{ id: String(user._id), username: user.username }` valid for `7d` and sets the `hp_chess_session` cookie:
  ```ts
  {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7 // 604800 seconds (7 days)
  }
  ```
  The response JSON also returns `token` so `AuthenticationManager` can authenticate cross-port/cross-origin Socket.io handshakes (`socket.auth = { token }`).
- **Per-Request Identification (`extractTokenFromEvent` in `server/utils/session.ts`):**
  1. Checks `Authorization: Bearer <token>` header first.
  2. Falls back to the `HttpOnly` cookie `hp_chess_session`.
  3. Verifies signature and expiration via `verifySessionToken(token)` and loads the live user document via `UserModel.findById(decoded.id)`.
- **Symmetric Sign-Out (`POST /api/auth/logout` + `AuthenticationManager.logout`):**
  - Server calls `clearAuthSessionCookie(event)`, passing the **exact same cookie attribute options** (`httpOnly`, `sameSite`, `secure`, `path`) to `deleteCookie` to ensure reliable deletion across all browsers.
  - Client clears `localStorage['magical_chess_token']`, clears Socket.io auth state, and calls `window.google?.accounts?.id?.disableAutoSelect?.()`.

### 5.7 Error Handling and Authentication Security Measures

- **Password Login Guard for Google-Only Accounts:** In `POST /api/auth/login`, accounts created solely via Google (`!user.password`) are rejected immediately with the uniform `401` message without invoking `bcrypt.compare`.
- **Account Enumeration Prevention:** Both `/api/auth/login` (unknown email vs wrong password) and `/api/auth/recover` (existing vs non-existing email when SMTP is active) return identical responses.
- **NoSQL Injection Prevention:** `validateLoginInput` and `validateRegistrationInput` enforce `typeof raw.email === 'string'` and `typeof raw.password === 'string'` prior to any Mongoose query, neutralizing `{ "$ne": null }` operator payloads (tested in `tests/auth-stats.test.ts` and `tests/api-e2e.test.ts`).
- **Output Sanitization (`sanitizeUserProfile`):** Explicitly projects allowed `UserProfile` fields so `password`, `googleId`, `resetTokenHash`, and `resetTokenExpiresAt` are never leaked in API responses.

| Endpoint | Method | Rate Limit (per IP) | Purpose | Possible HTTP Status Codes |
| :--- | :---: | :---: | :--- | :--- |
| `/api/auth/register` | `POST` | `10 / 60 s` | Local account creation + session issuance | `200`, `400`, `405`, `409`, `429`, `500`, `503` |
| `/api/auth/login` | `POST` | `15 / 60 s` | Local email/password authentication | `200`, `401`, `405`, `429`, `500`, `503` |
| `/api/auth/google` | `POST` | `15 / 60 s` | Google RS256 verification, registration/linking & session | `200`, `400`, `401`, `403`, `409`, `429`, `500`, `503` |
| `/api/auth/logout` | `POST` | — | Symmetric removal of `hp_chess_session` cookie | `200` |
| `/api/auth/user` | `GET` | — | Hydrate authenticated profile & daily challenge | `200`, `401`, `405`, `503` |
| `/api/auth/profile` | `PUT` | `30 / 60 s` | Whitelisted user preferences update | `200`, `400`, `401`, `429`, `503` |
| `/api/auth/recover` | `POST` | `6 / 60 s` | SHA-256 recovery token request or password reset | `200`, `400`, `429`, `503` |

### 5.8 Registration and Sign-In Sequence Diagrams

#### A. Local Registration and Sign-In Sequence

```mermaid
sequenceDiagram
    autonumber
    actor U as "Player"
    participant Modal as "AuthModal.vue"
    participant Mgr as "AuthenticationManager"
    participant Reg as "POST /api/auth/register"
    participant Log as "POST /api/auth/login"
    participant DB as "MongoDB Atlas (usuarios)"

    alt "New Local Account Registration"
        U->>Modal: Enters username, email & password (>= 8 chars)
        Modal->>Mgr: register(username, email, password)
        Mgr->>Reg: POST JSON + credentials: "include"
        Reg->>Reg: enforceRateLimit(10/min) + validateRegistrationInput()
        Reg->>DB: findOne({ $or: [{ email }, { username }] })
        DB-->>Reg: null (available)
        Reg->>Reg: bcrypt.genSalt(12) -> bcrypt.hash(password)
        Reg->>DB: UserModel.create({ authProvider: "local", ... })
        DB-->>Reg: Created User document
        Reg->>Reg: signSessionToken(7d) + setAuthSessionCookie(HttpOnly)
        Reg-->>Mgr: 200 { status: "success", token, usuario: sanitizeUserProfile(user) }
    else "Email & Password Sign-In"
        U->>Modal: Enters email & password
        Modal->>Mgr: login(email, password)
        Mgr->>Log: POST JSON + credentials: "include"
        Log->>Log: enforceRateLimit(15/min) + validateLoginInput() (NoSQL guard)
        Log->>DB: findOne({ email }).select("+password")
        DB-->>Log: User document with bcrypt hash
        Log->>Log: verifyPassword(plain, user.password)
        Log->>Log: signSessionToken(7d) + setAuthSessionCookie(HttpOnly)
        Log-->>Mgr: 200 { status: "success", token, usuario: sanitizeUserProfile(user) }
    end
    Mgr->>Mgr: Store backup token in localStorage + notify subscribers
    Mgr-->>Modal: Active session -> sync preferences & statistics
```

#### B. Google Sign-In and Automatic Account Linking Sequence (RS256 + JWKS)

```mermaid
sequenceDiagram
    autonumber
    actor U as "Player"
    participant Modal as "AuthModal.vue"
    participant GIS as "Google Identity Services"
    participant Mgr as "AuthenticationManager"
    participant ApiG as "POST /api/auth/google"
    participant GAuth as "googleAuth.ts (RS256)"
    participant JWKS as "googleapis.com/oauth2/v3/certs"
    participant DB as "MongoDB Atlas (usuarios)"

    U->>Modal: Clicks official Google Sign-In button
    Modal->>GIS: OAuth 2.0 Popup (COOP: same-origin-allow-popups)
    GIS-->>Modal: response.credential (RS256 JWT ID Token)
    Modal->>Mgr: loginWithGoogle(credential)
    Mgr->>ApiG: POST { credential } (credentials: "include")
    ApiG->>ApiG: enforceRateLimit(15/min) + check token length & Client ID
    ApiG->>GAuth: verifyGoogleIdToken(credential, googleClientId)
    GAuth->>GAuth: Decode header -> enforce alg === "RS256" & kid
    alt "kid missing from jwksCache or cache expired"
        GAuth->>JWKS: GET public RSA JWK certificates (5s timeout)
        JWKS-->>GAuth: JSON JWK Keys + Cache-Control max-age
        GAuth->>GAuth: crypto.createPublicKey(jwk) -> refresh jwksCache
    end
    GAuth->>GAuth: jwt.verify(RS256) + validate aud, iss, exp & email_verified === true
    GAuth-->>ApiG: { ok: true, profile: { googleId, email, picture, name } }
    ApiG->>DB: UserModel.findOne({ googleId })
    alt "Existing user matched by googleId"
        DB-->>ApiG: User document
    else "Not found by googleId -> lookup by email"
        ApiG->>DB: UserModel.findOne({ email }).select("+password")
        alt "Existing local account with matching email"
            ApiG->>DB: Link googleId + authProvider = "both" + user.save()
        else "Brand-new Google user"
            ApiG->>ApiG: buildGoogleUsernameBase() + generateUniqueUsername()
            ApiG->>DB: UserModel.create({ authProvider: "google", emailVerified: true })
        end
    end
    ApiG->>ApiG: signSessionToken(7d) + setAuthSessionCookie(HttpOnly)
    ApiG-->>Mgr: 200 { status: "success", token, usuario: sanitizeUserProfile(user) }
    Mgr-->>U: Authenticated Hogwarts session ready
```

---

<a id="6-chess-engine-stockfish-18-ai-wasm-puzzles-and-progression"></a>

## 6. Chess Engine, Stockfish 18 AI (WASM), Puzzles, and Progression

### 6.1 Isomorphic Engine Architecture (`shared/chess/ChessEngine.ts`)

`ChessEngine` wraps a private `Chess` instance (`chess.js ^1.4.0`) alongside an enriched `records: MoveRecord[]` history, a `fenHistory: string[]` stack, and administrative termination flags (`forcedWinner`, `forcedReason`). It runs identically across:
- `app/core/GameManager.ts` (client match coordinator).
- `app/core/AIManager.ts` (UCI-to-SAN conversion and personality move simulation).
- `app/composables/useChessTrainer.ts` and `server/api/puzzles/attempt.post.ts` (puzzle verification).
- `server/api/games/index.post.ts` (anti-tampering PGN replay before granting castling or promotion achievements).
- `server.js` (isolated authoritative rule instance per online room).

### 6.2 Rules, Board Representation, and End-of-Game Detection

- **Board Representation:**
  - `getBoardPieces(): BoardPiece[]` scans the `8 × 8` `chess.board()` matrix and returns active pieces as `{ square, type: 'p'|'n'|'b'|'r'|'q'|'k', color: 'w'|'b' }`.
  - `getFen()` and `getPgn()` expose the canonical 6-field FEN and official PGN string.
  - `getMaterialBalance(): MaterialBalance` tallies live piece weights (`p=1, n=3, b=3, r=5, q=9, k=0`), computes `advantage = whiteScore - blackScore`, and derives `capturedByWhite` and `capturedByBlack` arrays for `ScoresheetPanel.vue`.
- **Move Validation & Special FIDE Moves:**
  - `makeMove({ from, to, promotion })` checks `isPromotionMove(from, to)` first. If a pawn reaches rank `8` or `1` without a specified promotion piece, it returns `{ ok: false, requiresPromotion: true }` so `GameManager` opens `PromotionModal.vue` (unless `autoPromoteQueen` is enabled in `SettingsManager`).
  - Full support for promotion to `q`, `r`, `b`, or `n`, kingside castling (`flags.includes('k')`), queenside castling (`flags.includes('q')`), and *en passant* capture (`flags.includes('e')`).
  - `makeUciMove(uci)` parses 4- or 5-character UCI strings (`"e2e4"`, `"e7e8q"`) from Stockfish and puzzles through the exact same validation pipeline.
- **Game State & Termination Detection (`getStatus(): GameStatus`):**
  - **Check (`inCheck`):** When `chess.isCheck()` is true, resolves the threatened king's exact square via `getKingSquare(turn)` (`checkedKingSquare`) to light up the 3D crimson warning ring.
  - **Checkmate (`checkmate`):** `chess.isCheckmate()` → awards victory to the side opposite the current turn.
  - **Five Draw Conditions:** Stalemate (`stalemate`), threefold repetition (`draw_threefold`), 50-move rule (`draw_fifty_move`, paired with `halfMoveClock` parsed from FEN field 5), insufficient mating material (`draw_insufficient_material`, e.g., `K vs K+N`), and mutual agreement (`draw_agreement`).
  - **Administrative Endings:** Resignation (`resigned`), clock flag (`timeout`), and disconnect abandonment (`abandoned`).

### 6.3 Stockfish 18 Integration via WebAssembly and Web Workers

The AI subsystem resides in `app/core/AIManager.ts` and runs **100% locally inside the client browser**, eliminating server CPU costs and network latency:

1. **Binary Asset Sync (`scripts/sync-assets.mjs`):** Copies `stockfish-18-lite-single.js` (21.4 KB) and `stockfish-18-lite-single.wasm` (7.29 MB) from `node_modules/stockfish/bin/` into `public/stockfish/`. The single-threaded **`lite-single`** WASM build is deliberately chosen because it does not require `SharedArrayBuffer` or `Cross-Origin-Embedder-Policy: require-corp`, allowing seamless coexistence with Google Identity Services popups and external assets.
2. **Worker Startup & Two-Tier Fallback (`AIManager.init`):**
   - Spawns `new Worker('/stockfish/stockfish-18-lite-single.js')` and sends `'uci'` guarded by an `8000 ms` initialization timeout.
   - If direct loading fails, retries via `/ia-worker.js` (`importScripts('/stockfish/stockfish-18-lite-single.js')`).
   - Upon receiving `'uciok'`, captures the engine identifier (`id name ...`), enables win-draw-loss output (`setoption name UCI_ShowWDL value true`), applies the active profile's UCI parameters, and confirms readiness with `'isready'` → `'readyok'`.
   - In non-Worker environments (such as Node.js unit tests), `runSearch` falls back seamlessly to `runLocalFallbackSearch(fen)`, a built-in tactical evaluator scoring checkmates, material gain, central control (`d4, e4, d5, e5`), castling, and immediate opponent recaptures.

### 6.4 Difficulty Levels and UCI Personalities (`AI_PROFILES`)

Each AI personality combines native Stockfish UCI options with the heuristic candidate selector `pickMoveForProfile(profile, lines, fen)`:

| Profile ID | UI Label | Target ELO | `Skill Level` | `UCI_LimitStrength` / `UCI_Elo` | `depth` | `moveTimeMs` | `MultiPV` | `pickMoveForProfile` Behavior (`styleBias`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `principiante` | Beginner (Apprentice) | ~950 | `0` | `true` / `1320` *(UCI floor)* | `5` | `280 ms` | `4` | `blunder_prone`: weighted random pick (`42% / 28% / 18% / 12%`) across the 4 `MultiPV` lines. |
| `defensivo` | Defensive (Guardian) | ~1450 | `9` | `true` / `1450` | `10` | `550 ms` | `3` | `solid`: filters lines within `<= 55 cp` of top move; bonuses for castling (`+65`) and quiet minor/pawn development (`+20`), penalty for uncastled king moves (`-35`). |
| `agresivo` | Aggressive (Duelist) | ~1550 | `11` | `true` / `1550` | `11` | `620 ms` | `3` | `aggressive`: filters lines within `<= 55 cp`; bonuses for mate (`+500`), check (`+42`), promotion (`+60`), capture (`+30`), and active queen/knight/bishop play (`+12`). |
| `equilibrado` | Balanced (Prefect) | ~1850 | `15` | `true` / `1850` | `13` | `850 ms` | `2` | `balanced`: tight `<= 28 cp` candidate window across top 2 lines. |
| `experto` | Expert (Grandmaster) | ~2500 | `20` | `false` *(unrestricted)* | `16` | `1300 ms` | `1` | `optimal`: always plays Stockfish 18's absolute top move (`top.bestMove`). |

### 6.5 Position Evaluation and Post-Game Review

- **White-Perspective Normalization (`parseUciInfoLine`):** Stockfish reports `score cp` and `score mate` relative to the side to move; `parseUciInfoLine` multiplies by `+1` on White's turn and `-1` on Black's turn so every UI component consumes scores normalized to **White's perspective** (`+` favors White, `-` favors Black).
- **Live Position Evaluation (`evaluatePosition` + `AnalysisPanel.vue`):** Runs an unrestricted search (`fullStrength = true`, `Skill Level 20`, `depth = 12`, `MultiPV = 3`, `1100 ms`), maps centipawns onto a smooth sigmoid bar `50 + Math.tanh(cp / 450) * 48`, displays up to 3 principal variations, and renders a 3D purple best-move arrow on the board (`showBestMoveHint` or `H` key).
- **Full Post-Game Review (`AIManager.analyzeGame`):** Evaluates `fenBefore` (`depth = 10`) and `fenAfter` (`depth = 8`) for every ply in match history, computes centipawn loss (`cpLoss`) for the moving side, and classifies move quality via `classifyMoveQuality`:
  - `brilliant` (`‼️`): engine top move involving an apparent piece-for-pawn sacrifice with `cpLoss <= 15`.
  - `best` (`⭐`): matches `bestMove` or `cpLoss <= 18`.
  - `good` (`✓`): `cpLoss <= 55`.
  - `inaccuracy` (`?!`): `cpLoss <= 125`.
  - `mistake` (`?`): `cpLoss <= 260`.
  - `blunder` (`??`): `cpLoss > 260`.
  - Overall accuracy (`whiteAccuracy`, `blackAccuracy`) uses the exponential curve `Math.round(103.1668 * Math.exp(-0.004354 * avgLoss) - 3.1669)` clamped to `[5, 100]`.

### 6.6 Puzzles and Trainer System (`shared/chess/puzzles.ts` + `useChessTrainer.ts`)

`VERIFIED_CHESS_PUZZLES` provides **16 tactical and endgame puzzles verified by automated tests** in `tests/puzzles-ai.test.ts` (every FEN loads cleanly, every solution ply is legal, and every mate puzzle ends in `isCheckmate === true` on the exact ply):
- **5 Mate in 1 (`1` ply):** `m1_pasillo_mazmorras` (850), `m1_beso_dama` (800), `m1_pastor_gran_comedor` (900), `m1_coz_hipogrifo` (1150), `m1_torre_astronomia` (820).
- **5 Mate in 2 (`3` plies player-opponent-player):** `m2_opera_morphy` (1350), `m2_sacrificio_torre_e8` (1280), `m2_inmortal_anderssen` (1580), `m2_anastasia_torre_oscura` (1520), `m2_sacrificio_coz` (1420).
- **3 Mate in 3 (`5` plies):** `m3_philidor_clasico` (1820), `m3_bateria_octava` (1620), `m3_sacrificio_h8` (1850).
- **2 Tactics (`3` plies) & 1 Endgame (`1` ply promotion):** `tac_tenedor_real` (980), `tac_clavada_diagonal` (1200), `end_coronacion_magica` (900).

During `mode === 'puzzle'`, `GameManager` invokes the `handlePuzzleMovePlayed` interceptor (`TableroJuego.vue`) → `trainer.evaluatePlayerMove(move.uci, engine)`:
- Wrong moves trigger `puzzle_fail` audio and automatically undo on the 3D board after `380 ms`.
- Correct intermediate moves wait `450 ms` before animating the opponent's forced reply via `gameManager.applyForcedMoveUci(replyUci)`.
- Solving the final step (including any alternate legal checkmate on the final ply) awards `max(25, round(rating/10) - hints*20 - extraAttempts*15 + streak*10)` points and syncs with `POST /api/puzzles/attempt`.

### 6.7 ELO, Experience, Levels, Achievements, and Daily Challenge (`shared/chess/elo.ts`)

1. **ELO Formula (`calculateEloDelta`):**
   - Expected score: $E = \frac{1}{1 + 10^{(R_{\text{opponent}} - R_{\text{player}}) / 400}}$
   - Dynamic development factor $K$: `K = 32` for provisional players (`gamesPlayed < 30`), `K = 16` when `playerElo >= 2000`, and `K = 24` otherwise.
   - Rating delta: $\Delta R = \text{round}(K \cdot (S - E))$ for $S \in \{0, 0.5, 1\}$, floored at `400`. Bot matches use the AI profile's nominal ELO (`950`, `1450`, `1550`, `1850`, `2400` in backend).
2. **XP, Levels, and Wizard Ranks (`calculateLevelFromXp` / `getWizardRankTitle`):**
   - Matches grant base XP (`+85` win, `+45` draw, `+25` loss) plus achievement and daily challenge bonuses.
   - Required XP from level $n$ to $n+1$ scales exponentially: $\text{XP}_{\text{req}}(n) = \text{round}(150 \cdot 1.18^{n-1})$ up to level `100`.
   - Rank titles: Levels `1–2`: *Aprendiz del Gran Comedor* · `3–4`: *Estudiante de Segundo Año* · `5–7`: *Duelista de Encantamientos* · `8–11`: *Prefecto de Estrategia* · `12–17`: *Auror Táctico* · `18–24`: *Archimago del Tablero* · `25+`: *Gran Maestro de Hogwarts*.
3. **9 Achievements Catalog (`ACHIEVEMENTS_CATALOG`):** `first_victory` (+100 XP, unlocks `forbidden_forest`), `checkmate_artist` (+150 XP, `gryffindor_ruby`), `castle_guardian` (+75 XP), `pawn_ascension` (+120 XP, `obsidian_gold`), `win_streak_3` (+200 XP, `chamber_of_secrets`), `puzzle_solver_5` (+180 XP, `emerald_slytherin`), `beat_expert_ai` (+300 XP, `wizard_chess_hall` + `hologram_arcane`), `online_duelist` (+160 XP), and `veteran_10` (+250 XP).
4. **Deterministic Daily Challenge (`getDailyChallenge`):** Computes an unsigned 32-bit polynomial hash (`hash = (hash * 31 + charCode) >>> 0`) over the UTC `YYYY-MM-DD` date key so client and server deterministically pick the same rotating challenge (`win_game`, `solve_puzzles`, `play_games`, or `castle_or_promote`, awarding `110–140` XP).

---

<a id="7-hand-tracking-mediapipe-and-augmented-reality-webxr"></a>

## 7. Hand Tracking (MediaPipe) and Augmented Reality (WebXR)

### 7.1 MediaPipe Hand Landmarker Pipeline

Computer-vision hand control is implemented in `app/core/HandTrackingManager.ts`, wrapped reactively by `app/composables/useHandTracking.ts`, and rendered in `app/components/HandTrackingHud.vue`.

- **Device Permissions & Video Capture (`startCamera`):**
  1. Checks `navigator.mediaDevices.getUserMedia` (restricted by browsers to secure contexts `HTTPS` or `http://localhost`, and explicitly allowed by `Permissions-Policy: camera=(self)` in `nuxt.config.ts`).
  2. Requests a front-facing `640 × 480` video stream (`facingMode: 'user'`, `audio: false`). If denied (`NotAllowedError`) or absent (`NotFoundError`), stops tracks cleanly and surfaces a clear status message while mouse and keyboard remain active.
  3. Lazily loads `@mediapipe/tasks-vision@0.10.18` WASM files from jsDelivr and the `float16` `hand_landmarker.task` model from Google's MediaPipe storage bucket, creating `HandLandmarker` in `VIDEO` mode (`numHands: 2`) with `delegate: 'GPU'` and automatic fallback to `delegate: 'CPU'`.
- **21-Landmark Detection & Dominant Hand Selection (`selectPreferredHand`):**
  - On each `requestAnimationFrame`, once `videoElement.readyState >= 2` and frame timestamp advances, runs `handLandmarker.detectForVideo(videoElement, nowMs)`.
  - Because front webcams present a mirrored image, MediaPipe labels the user's physical right hand as `'Left'` and vice versa; `selectPreferredHand` compensates for this mirror inversion to prioritize `dominantHand` (`'right'` or `'left'`) whenever two hands enter view.
  - Renders the mirrored 21-joint, 23-bone skeleton (`HAND_CONNECTIONS`) onto `HandTrackingHud.vue`'s overlay `<canvas>`, color-coded by active gesture.

### 7.2 Biomechanical Gesture Classification, Filtering, and Board Actions

`classifyHandLandmarks(lm, currentlyGrabbing)` is a pure, deterministic classifier (unit-tested in `tests/hand-tracking.test.ts` without a webcam):

1. **Palm Scale & Distance Guidance:** Computes `palmScale = (dist2D(lm[0], lm[9]) + dist2D(lm[5], lm[17])) * 0.5`. Values `> 0.34` report `'too_close'`, `< 0.09` report `'too_far'`, and intermediate values report `'optimal'`.
2. **Finger Extension Ratios:** Evaluates the 4 non-thumb fingers by comparing 2D Euclidean tip-to-wrist (`lm[0]`) distance against PIP-to-wrist distance multiplied by `1.13`:
   - Index: `dist2D(lm[8], lm[0]) > dist2D(lm[6], lm[0]) * 1.13`
   - Middle: `dist2D(lm[12], lm[0]) > dist2D(lm[10], lm[0]) * 1.13`
   - Ring: `dist2D(lm[16], lm[0]) > dist2D(lm[14], lm[0]) * 1.13`
   - Pinky: `dist2D(lm[20], lm[0]) > dist2D(lm[18], lm[0]) * 1.13`
3. **4-Gesture Decision Table and 3D Board Mapping (`TableroJuego.vue`):**

| Gesture | Biomechanical Rule | Tracking Landmark | Hysteresis | 3D Board Action |
| :--- | :--- | :---: | :---: | :--- |
| `POINTING` (☝️) | Only index extended (`!middle && !ring`) | Index tip (`lm[8]`) | Immediate (hover) | NDC raycast onto board squares; highlights hovered square and **levitates** (`y = 0.82`) legal friendly piece beneath cursor. |
| `FIST` (✊) | `0` fingers extended | Palm center (`lm[9]`) | `>= holdFrames` (`2–8`, def. `3`) | Grabs piece (`onGrabStart`), lifts to `y = 0.96`, and **drags continuously** across `dragPlane` (`x, z ∈ [-3.85, 3.85]`). |
| `OPEN_HAND` (🖐️) | `>= 3` fingers extended | Index tip (`lm[8]`) | `>= holdFrames` | When `GRABBED`, **releases** piece (`onDropRelease`): executes `attemptMove` on legal targets or animates smooth return if illegal. |
| `CANCEL` (✌️) | Index + middle extended, ring + pinky curled | Index tip (`lm[8]`) | `>= holdFrames` | Cancels active grab (`onGrabCancel`) and returns the lifted piece safely to its origin square. |

4. **Adaptive Jitter Filtering (`AdaptivePointFilter`) & Lost-Hand Recovery:**
   - Applies a `0.0025` micro-deadzone to eliminate physiological hand tremor and scales exponential smoothing `alpha = clamp(0.18 + speed * 3.4, 0.16, 0.62)` for fine precision when aiming slowly and low latency during wide sweeps.
   - If the hand leaves camera view mid-drag (`GRABBED`), after exactly **18 consecutive lost frames** (~300–600 ms) `handleLostTracking()` fires `onGrabCancel`, returning the piece safely without accidental drops.

### 7.3 Always-Active Alternative Controls

Hand tracking and WebXR AR are **strictly additive**:
- **Mouse / Trackpad:** Click piece and destination square, drag to orbit camera (`OrbitControls`), scroll wheel to zoom.
- **Touchscreen:** Tap to select/move, `1` finger to orbit (`THREE.TOUCH.ROTATE`), `2` fingers to pinch-zoom/pan (`THREE.TOUCH.DOLLY_PAN`).
- **Keyboard Shortcuts:** `1–6` (camera presets), `R` (reset camera), `F` (flip board side), `Arrow keys` (orbit), `+ / -` (zoom), `Z` (undo), `H` (evaluate & draw 3D Stockfish hint arrow), `M` (mute), `Esc` (clear selection or toggle menu).

### 7.4 WebXR Integration (`ARManager.ts` + `useWebXR.ts`)

1. **Capability Probing (`checkSupport`):** Checks `window.isSecureContext` (HTTPS) and queries `navigator.xr.isSessionSupported('immersive-ar')` (permitted via `Permissions-Policy: xr-spatial-tracking=(self)`).
2. **`immersive-ar` Session & Surface `hit-test`:**
   - Requests `navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root } })`.
   - Sets `renderer.xr.enabled = true`, enables `sceneManager.setArTransparencyMode(true)` (hiding fog, weather, and scenery props), scales `boardGroup` to `0.045` (~43 cm physical footprint for the 9.6-unit frame), and hides it until anchored.
   - Each XR frame, `updateHitTest` acquires a `'viewer'` reference space hit-test source and updates an emerald ring reticle (`RingGeometry(0.11, 0.15, 36)`) to match detected real-world tabletop poses.
3. **Anchoring, Spatial Transforms, and 3D Ray Interaction:**
   - The first screen tap (`select` event on XR controller 0) snaps `boardGroup.position` to the reticle matrix, reveals the board, and locks `isAnchored = true`.
   - Subsequent taps extract the XR controller's world rotation matrix (`controller.matrixWorld`), build a 3D ray `(origin, direction)`, and invoke `boardManager.getSquareFromRay(origin, direction)` → `gameManager.selectSquare(sq)`, allowing full interactive chess on a real table.
   - The AR HUD supports anchor unlocking/relocation (`toggleAnchorLock`), scaling between `0.02` and `0.12` (`±0.008`), and Y-axis rotation in `±15°` steps. Exiting (`exitSession`) cleanly restores `scale(1,1,1)`, `position(0,0,0)`, `rotation(0,0,0)`, fog, and 3D scenery.
4. **Platform Compatibility & Limitations:**
   - **Natively Supported:** Chrome on Android with Google Play Services for AR (ARCore) over HTTPS, and Meta Quest Browser (`immersive-ar`).
   - **Unsupported (Uses 3D Tabletop Fallback):** Desktop browsers (Windows/macOS/Linux) and Safari/WebKit on iOS/iPadOS (which lacks WebXR `immersive-ar` support). On these platforms, clicking `3D Mesa` toggles `isTabletopFallback` honestly without faking camera AR.

### 7.5 Computer Vision and WebXR Flowcharts

```mermaid
flowchart TD
    subgraph MediaPipeFlow["Gesture Control Pipeline (HandTrackingManager.ts)"]
        CamBtn["User clicks 'Manos' in HUD"] --> GetMedia["navigator.mediaDevices.getUserMedia (640x480)"]
        GetMedia -->|"Permission granted"| LoadMP["Load MediaPipe WASM + hand_landmarker.task (GPU -> CPU fallback)"]
        GetMedia -->|"NotAllowedError / No webcam"| FallbackInput["Keep mouse, keyboard & touch controls active"]
        LoadMP --> FrameLoop["requestAnimationFrame -> detectForVideo()"]
        FrameLoop --> HandFound{"Hand detected?"}
        HandFound -->|"Yes"| Classify["selectPreferredHand + classifyHandLandmarks (21 landmarks)"]
        Classify --> Filter["AdaptivePointFilter (deadzone + smoothing) + Hysteresis (holdFrames)"]
        Filter -->|"POINTING"| Hover["NDC Raycast -> Highlight square & levitate legal piece"]
        Filter -->|"FIST"| Grab["Select & drag piece across dragPlane (y = 0.96)"]
        Filter -->|"OPEN_HAND"| Drop["Release piece -> attemptMove() or return if illegal"]
        Filter -->|"CANCEL (V)"| CancelG["Cancel grab & return piece to origin square"]
        HandFound -->|"No (>= 18 frames while GRABBED)"| SafeRec["Safe recovery -> onGrabCancel()"]
    end

    subgraph WebXRFlow["Augmented Reality Pipeline (ARManager.ts)"]
        ArBtn["User clicks 'AR / 3D Mesa'"] --> CheckXR{"HTTPS + WebXR immersive-ar?"}
        CheckXR -->|"No (Desktop / iOS)"| Tabletop["Enable Honest 3D Tabletop Fallback Mode"]
        CheckXR -->|"Yes (Android ARCore / Quest)"| ReqXR["xr.requestSession('immersive-ar', hit-test + dom-overlay)"]
        ReqXR --> HitLoop["setArTransparencyMode(true) + updateHitTest() -> Show surface reticle"]
        HitLoop -->|"First XR select tap"| Anchor["Anchor boardGroup (scale 0.045) at tabletop pose"]
        Anchor -->|"Subsequent XR select taps"| XRRay["3D Controller Ray -> getSquareFromRay -> selectSquare()"]
    end
```

---

<a id="8-multiplayer-and-real-time-communication-socketio"></a>

## 8. Multiplayer and Real-Time Communication (Socket.io)

### 8.1 Authoritative Architecture (`server.js` + `MultiplayerManager.ts`)

Online multiplayer enforces a **strict server-authoritative model**: the client (`app/core/MultiplayerManager.ts` + `app/components/MultiplayerModal.vue`) **never applies online moves locally on its own**. When a user moves in `mode === 'online'`, `GameManager.attemptMove` performs a fast pre-check only to avoid redundant network traffic and emits `enviar_movimiento` to `server.js`; the local board updates and animates exclusively upon receiving `movimiento_aceptado` back from the server.

**In-memory server data structures (`server.js`):**
- `rooms: Map<string, Room>`: Primary room store keyed by `roomId` (`room_<uuid12>` or `match_<uuid12>`), each holding an isolated `new ChessEngine()`, `white` and `black` seats, `whiteTimeMs` / `blackTimeMs` clocks, `spectators: Set<socketId>`, room status `waiting | playing | finished`, `drawOfferBy`, and `disconnectTimers`.
- `codeToRoomId: Map<string, string>`: Secondary lookup mapping 6-character invitation codes (generated from unambiguous alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` via `crypto.randomInt`) to `roomId`.
- `matchmakingQueues: Map<number, QueueEntry[]>`: FIFO matchmaking queues partitioned by allowed time controls (`60`, `180`, `300`, `600`, `900`, `1800` seconds).

### 8.2 Player Identification and Socket Hardening

- **Optional JWT Handshake Verification (`io.use`):** When a client supplies `socket.handshake.auth.token` and `JWT_SECRET` is configured, `server.js` verifies the signature with `jwt.verify(token, jwtSecret)` and binds an immutable `socket.data.authUser = { userId, username }`. Missing or expired tokens degrade gracefully to guest identity (`userId: null`) sanitized through `sanitizeUsername` (stripping `<>"'\`\\` and clamping to `2–28` chars) with ELO clamped to `[400, 3200]`.
- **Per-Socket Rate Limiting (`checkRateLimit`):** Enforces a sliding `5000 ms` window (`RATE_WINDOW_MS`) allowing at most `40` events (`RATE_MAX_EVENTS`) per socket before rejecting with `error_evento` (`code: 'RATE_LIMIT'`). Payloads are capped at `maxHttpBufferSize: 100 KB` and CORS origins are checked strictly against `CORS_ORIGIN` (disallowing `*`).

### 8.3 Server Move Validation, Authoritative Clocks, and Disconnection Handling

1. **Five-Stage Validation on `enviar_movimiento`:**
   - Verifies active room existence and `room.status === 'playing'` (`INVALID_ROOM`).
   - Resolves `getSocketRoleInRoom` and blocks spectators (`SPECTATOR_READONLY`).
   - Checks `room.engine.validateTurn(role)` (`NOT_YOUR_TURN`).
   - Validates square coordinates against `/^[a-h][1-8]$/` (`BAD_COORDS`), deducts elapsed time since `room.lastTickAt` (declaring immediate `timeout` if `<= 0`), and executes `room.engine.makeMove({ from, to, promotion })` (`ILLEGAL_MOVE` on any FIDE violation).
   - Adds `room.incrementSeconds * 1000` to the mover's clock, clears pending draw offers from the opponent, and broadcasts `movimiento_aceptado`.
2. **Authoritative Server Clock (`250 ms` tick):** A global `250 ms` `setInterval` deducts elapsed milliseconds from the side to move across all `'playing'` rooms, triggers `declareTimeout` automatically at `0 ms`, and broadcasts `reloj_actualizado` once every `1000 ms`.
3. **45-Second Grace Window & Tokenized Reconnection:**
   - Joining or creating a room issues a secret 16-byte hex `sessionToken` (`crypto.randomBytes(16).toString('hex')`) stored by `MultiplayerManager` in `sessionStorage['hp_chess_mp_session_v1']`.
   - On unexpected `disconnect`, `seat.connected` becomes `false` and a `DISCONNECT_GRACE_MS = 45_000` (45 s) timer starts.
   - Reconnecting within 45 s and emitting `reconectar_sala` with `{ roomId, sessionToken }` rebinds `seat.socketId = socket.id`, cancels the abandonment timer, and broadcasts restored `estado_sala`. If 45 s expire without reconnection, `room.engine.declareAbandonment(role)` ends the match.

### 8.4 Socket.io Event Tables

#### Client → `server.js` Events

| Event | Input Payload | Server Action |
| :--- | :--- | :--- |
| `listar_salas` | *(empty)* | Emits `salas_publicas` with up to 30 non-finished public rooms sorted newest-first. |
| `crear_sala` | `{ usuario, timeControlSeconds, incrementSeconds, isPrivate, preferredColor }` | Creates `'waiting'` room, generates 6-char code and `sessionToken`, emits `sala_creada`. |
| `unirse_sala` | `{ code \| salaId \| roomId, usuario }` | Assigns remaining color seat, transitions room to `'playing'`, emits `sesion_asignada` & broadcasts `partida_iniciada`. |
| `buscar_partida` | `{ usuario, timeControlSeconds \| ritmo }` | Pairs immediately against a queued opponent at the same time control or enqueues and emits `esperando_oponente`. |
| `cancelar_busqueda` | *(empty)* | Removes socket from `matchmakingQueues` and emits `busqueda_cancelada`. |
| `unirse_espectador` | `{ code \| salaId }` | Adds socket to `room.spectators` (read-only) and emits `espectador_conectado`. |
| `reconectar_sala` | `{ roomId, sessionToken }` | Verifies seat `sessionToken`, clears 45 s grace timer, and broadcasts `estado_sala`. |
| `enviar_movimiento` | `{ roomId, from, to, promotion? }` | Validates role, turn, clock, and FIDE legality via `ChessEngine`; broadcasts `movimiento_aceptado` and `estado_sala` or `partida_finalizada`. |
| `ofrecer_tablas` | *(empty)* | Sets `room.drawOfferBy = role` and broadcasts `estado_sala`. |
| `responder_tablas` | `{ accept: boolean }` | Calls `room.engine.agreeDraw()` + `finishRoom()` if accepted; clears `drawOfferBy` otherwise. |
| `rendirse` | *(empty)* | Calls `room.engine.resign(role)` and finishes the match (`partida_finalizada`). |
| `abandonar_sala` | *(empty)* | Voluntary leave: deletes `'waiting'` room or declares immediate abandonment if `'playing'`. |

#### `server.js` → `MultiplayerManager.ts` Events

| Event | Recipient | Primary Payload | Client Effect |
| :--- | :--- | :--- | :--- |
| `salas_publicas` | Caller or Global Broadcast | `PublicRoomSummary[]` | Refreshes live public rooms list in `MultiplayerModal.vue`. |
| `sala_creada` | Host | `{ sessionToken, room: OnlineRoomState }` | Saves `sessionToken` in `sessionStorage` and displays shareable room code. |
| `sesion_asignada` | Joined / Matched Player | `{ roomId, sessionToken, role }` | Saves seat reconnection token in `sessionStorage`. |
| `esperando_oponente` | Queued Player | `{ timeControlSeconds }` | Sets reactive `mpSearching = true`. |
| `busqueda_cancelada` | Queued Player | *(empty)* | Resets `mpSearching = false`. |
| `partida_iniciada` | Both Players | `OnlineRoomState` (with `yourRole`) | Closes lobby modal, plays *Lumos* transition, and aligns camera to assigned side. |
| `partida_encontrada` | Matchmaking Pair | `{ salaId, code, blancas, negras, tuColor }` | Backward-compatible match notification emitted alongside `partida_iniciada`. |
| `espectador_conectado` | Spectator | `OnlineRoomState` (`yourRole: 'spectator'`) | Enters board in read-only spectator mode. |
| `estado_sala` | All Room Members (per role) | `OnlineRoomState` | Synchronizes FEN/PGN, connection badges, spectator count, and draw offers. |
| `movimiento_aceptado` | All Room Members | `{ roomId, move, fen, whiteTimeMs, blackTimeMs }` | `GameManager.applyOnlineAcceptedMove` plays audio and animates 3D move. |
| `reloj_actualizado` | All Room Members (every 1 s) | `{ roomId, whiteTimeMs, blackTimeMs, turn }` | Keeps HUD clocks synchronized drift-free. |
| `partida_finalizada` | All Room Members | `OnlineRoomState` (`status: 'finished'`) | Stops clocks, persists `Partida.create` in MongoDB, and displays end banner. |
| `error_evento` | Offending Socket | `{ code, message }` | Displays warning toast (`RATE_LIMIT`, `ROOM_NOT_FOUND`, `ROOM_FULL`, `SPECTATOR_READONLY`, `NOT_YOUR_TURN`, `BAD_COORDS`, `ILLEGAL_MOVE`, `RECONNECT_FAILED`, `RECONNECT_DENIED`, `INVALID_ROOM`). |

### 8.5 Real-Time Multiplayer and Reconnection Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    participant W as "White Client (MultiplayerManager)"
    participant S as "server.js (Express + Socket.io + ChessEngine)"
    participant B as "Black Client (MultiplayerManager)"
    participant DB as "MongoDB Atlas (partidas)"

    W->>S: crear_sala { timeControlSeconds: 300, incrementSeconds: 2, preferredColor: "w" }
    S-->>W: sala_creada { sessionToken: tokenW, room (code: "HP7K2M", status: "waiting") }
    B->>S: unirse_sala { code: "HP7K2M", usuario: { username: "Draco" } }
    S-->>B: sesion_asignada { roomId, sessionToken: tokenB, role: "b" }
    S-->>W: partida_iniciada (yourRole: "w")
    S-->>B: partida_iniciada (yourRole: "b")

    W->>S: enviar_movimiento { roomId, from: "e2", to: "e4" }
    S->>S: Validate role="w", turn="w", clock > 0 & ChessEngine.makeMove("e2","e4") + 2s increment
    S-->>W: movimiento_aceptado { move, fen, whiteTimeMs, blackTimeMs }
    S-->>B: movimiento_aceptado { move, fen, whiteTimeMs, blackTimeMs }

    Note over B,S: Transient network drop on Black Client
    B--xS: disconnect
    S->>S: black.connected = false + start disconnectTimers.b (45,000 ms)
    S-->>W: estado_sala (black.connected: false)
    B->>S: reconectar_sala { roomId, sessionToken: tokenB } (within 45s)
    S->>S: Verify sessionToken -> clearTimeout(disconnectTimers.b) + black.connected = true
    S-->>W: estado_sala (black.connected: true)
    S-->>B: estado_sala (full board & clock state restored)

    B->>S: rendirse
    S->>S: room.engine.resign("b") -> finishRoom()
    S-->>W: partida_finalizada (winner: "w", endReason: "resigned")
    S-->>B: partida_finalizada (winner: "w", endReason: "resigned")
    S->>DB: Partida.create({ modo: "online", resultado: "w", motivoFin: "resigned", ... })
```

---

<a id="9-backend-server-and-rest-api-reference"></a>

## 9. Backend, Server, and REST API Reference

### 9.1 Dual-Process Backend Architecture

Backend responsibilities are partitioned across two specialized Node.js runtimes according to statefulness:

1. **Stateless REST API on Nuxt Nitro (`server/api/**` & `server/utils/**`):**
   - Powered by Nuxt 4's **H3** HTTP engine. Each file under `server/api/` exports a self-contained `defineEventHandler`.
   - Designed for serverless execution (Vercel) or standalone Node (`.output/server/index.mjs`): holds no mandatory state across requests aside from warm performance caches (Mongoose connection pool in `db.ts`, Google JWKS public keys in `googleAuth.ts`, and per-IP rate buckets in `rateLimit.ts`).
2. **Stateful WebSocket Server (`server.js`):**
   - Persistent Node.js process running **Express 5** + **Socket.io 4.8**, maintaining live in-memory `ChessEngine` room instances, `250 ms` authoritative clock intervals, and `45 s` reconnection timers.
   - Exposes an HTTP healthcheck endpoint: `GET /health` → `{ status: 'ok', activeRooms: number, timestamp: number }`.

### 9.2 Server Utilities and Security Guards (`server/utils/`)

Rather than opaque global middleware chains, Nitro handlers explicitly compose six auditable utility modules:

- **`server/utils/db.ts`:** `ensureDbConnection()` and `sanitizeDbError()` (resilient MongoDB Atlas pooling and log redaction).
- **`server/utils/models.ts`:** Singleton Mongoose model exports (`UserModel`, `GameModel`, `PuzzleAttemptModel`).
- **`server/utils/auth.ts`:** Input validators (`validateRegistrationInput`, `validateLoginInput`), Google username sanitizer (`buildGoogleUsernameBase`), password hashing (`hashPassword`, `verifyPassword`), session JWT signing/verification (`signSessionToken`, `verifySessionToken`), SHA-256 recovery token hashing (`hashRecoveryToken`), and output projection (`sanitizeUserProfile`).
- **`server/utils/googleAuth.ts`:** Google JWKS caching and RS256 signature + claim validation (`verifyGoogleIdToken`, `validateGoogleTokenPayload`).
- **`server/utils/session.ts`:** Proxy-aware IP resolution (`getClientIp` via `x-forwarded-for`), rate-limit enforcement (`enforceRateLimit` throwing HTTP `429`), symmetric cookie helpers (`setAuthSessionCookie`, `clearAuthSessionCookie`), and authorization guards (`getOptionalAuthUser` for hybrid guest/authenticated routes and `requireAuthUser` for strictly protected routes).
- **`server/utils/rateLimit.ts`:** In-memory fixed-window limiter (`checkRateLimit(key, maxRequests, windowMs)`) returning `{ allowed, remaining, retryAfterSeconds }`.

### 9.3 Master Table of Verified HTTP Endpoints

| Method | Exact Route | Source File | Auth Required | Rate Limit | Purpose and Expected Response |
| :---: | :--- | :--- | :---: | :---: | :--- |
| `POST` | `/api/auth/register` | `server/api/auth/register.js` | Public | `10 / min` | Registers local account (`{ username, email, password }`), sets `HttpOnly` cookie, returns `{ status: 'success', message, token, usuario }`. |
| `POST` | `/api/auth/login` | `server/api/auth/login.js` | Public | `15 / min` | Authenticates `{ email, password }`, sets `HttpOnly` cookie, returns `{ status: 'success', token, usuario }`. |
| `POST` | `/api/auth/google` | `server/api/auth/google.post.ts` | Public (Google ID Token) | `15 / min` | Verifies `{ credential \| idToken }` RS256 against Google JWKS, creates/links account, returns `{ status: 'success', message, token, usuario }`. |
| `POST` | `/api/auth/logout` | `server/api/auth/logout.post.ts` | Public / Session | — | Deletes `hp_chess_session` cookie and returns `{ status: 'success', message }`. |
| `GET` | `/api/auth/user` | `server/api/auth/user.js` | **Yes** (`requireAuthUser`) | — | Returns `{ status: 'success', usuario, dailyChallenge }` or HTTP `401` if unauthenticated. |
| `PUT` | `/api/auth/profile` | `server/api/auth/profile.put.ts` | **Yes** (`requireAuthUser`) | `30 / min` | Filters `{ preferencias }` against the 22-key whitelist, saves to `usuarios`, returns `{ status: 'success', usuario }`. |
| `POST` | `/api/auth/recover` | `server/api/auth/recover.post.ts` | Public | `6 / min` | With `{ email }` generates SHA-256 recovery token (or returns `status: 'unconfigured'` if `SMTP_*` is unset); with `{ token, newPassword }` resets password. |
| `GET` | `/api/games` | `server/api/games/index.get.ts` | Optional (`getOptionalAuthUser`) | — | Lists MongoDB matches (`?limit=1..50&mine=true`). Returns `{ status: 'success' \| 'offline', partidas }`. |
| `POST` | `/api/games` | `server/api/games/index.post.ts` | Optional (`getOptionalAuthUser`) | `20 / min` | Re-verifies PGN with `ChessEngine`, saves match, and (when authenticated) updates ELO, XP, achievements, and daily challenge. Returns `{ status, persisted, gameId, eloDelta, xpGained, newlyUnlocked, usuario }`. |
| `GET` | `/api/stats` | `server/api/stats.get.ts` | Optional (`getOptionalAuthUser`) | — | Returns daily challenge, achievements catalog, and (for authenticated users) aggregated metrics across their latest 100 matches (`stats`, `levelProgress`, `recentGames`). |
| `GET` | `/api/historial` | `server/api/historial.js` | Public | — | Compatibility endpoint returning the 20 latest matches (`{ status: 'success' \| 'offline' \| 'error', partidas }`). |
| `GET` | `/api/puzzles` | `server/api/puzzles.js` | Public | — | With `?all=true` (and optional `categoria`, `dificultad` filters) returns `{ status: 'success', total, puzzles }`; without `all=true` returns a single random matching puzzle. |
| `POST` | `/api/puzzles/attempt` | `server/api/puzzles/attempt.post.ts` | Optional (`getOptionalAuthUser`) | `40 / min` | Replays `{ puzzleId, movesUci, hintsUsed, attempts }` on server `ChessEngine`; when authenticated, logs `puzzle_attempts` and awards XP/achievements (`{ status, persisted, verifiedSolved, pointsAwarded, newlyUnlocked, usuario }`). |
| `GET` | `/health` *(Socket.io port)* | `server.js` | Public | — | Express health endpoint on the multiplayer server (`:3001/health`) returning `{ status: 'ok', activeRooms, timestamp }`. |

---

<a id="10-repository-tree-and-complete-file-reference"></a>

## 10. Repository Tree and Complete File Reference

### 10.1 Verified Project Directory Tree

```text
chess/
├── .env.example                                  # Documented environment variable template
├── .gitignore                                    # Git exclusion rules (.env, node_modules, .nuxt, .output, public/stockfish/)
├── README.md                                     # Main project landing page
├── README_EN.md                                  # Comprehensive technical manual in English
├── README_ES.md                                  # Comprehensive technical manual in Spanish
├── nuxt.config.ts                                # Nuxt 4 config, runtimeConfig, HTTP security headers & Vite optimizeDeps
├── package-lock.json                             # Locked npm dependency graph
├── package.json                                  # Package manifest, 11 lifecycle scripts & dependencies
├── server.js                                     # Authoritative Express 5 + Socket.io 4.8 multiplayer server
├── tsconfig.json                                 # Nuxt 4 TypeScript project references
├── app/
│   ├── app.vue                                   # Root Vue component loading Google Fonts & <ClientOnly>
│   ├── components/
│   │   ├── AnalysisPanel.vue                     # Stockfish 18 live evaluation & post-game review sidebar
│   │   ├── AuthModal.vue                         # Login, registration, recovery & Google Identity Services modal
│   │   ├── GameHudTopBar.vue                     # In-game top HUD (turn, cameras, hands, AR, analysis, audio)
│   │   ├── HandTrackingHud.vue                   # Webcam preview + 21-point skeleton overlay + WebXR AR controls
│   │   ├── MainMenuModal.vue                     # Hogwarts cinematic main menu with 2D particles & wand trail
│   │   ├── MultiplayerModal.vue                  # Online Socket.io lobby (room creation, codes, matchmaking, spectators)
│   │   ├── ProfileStatsModal.vue                 # Wizard profile, SVG ELO chart, achievements, cosmetics & history
│   │   ├── PromotionModal.vue                    # Pawn promotion selector modal (Queen, Rook, Bishop, Knight)
│   │   ├── ScoresheetPanel.vue                   # Official SAN scoresheet, material balance, FEN/PGN copy & actions
│   │   ├── SettingsModal.vue                     # 3D quality, scenarios, skins, audio mixer & gesture calibration modal
│   │   ├── TableroJuego.vue                      # Central orchestrator wiring all 15 managers, 3D scene & subcomponents
│   │   ├── TrainerModal.vue                      # Filterable 16-puzzle tactical trainer catalog & streak scoreboard
│   │   └── TutorialModal.vue                     # Interactive 6-step apprentice onboarding grimoire
│   ├── composables/
│   │   ├── useChessTrainer.ts                    # Reactive puzzle trainer state & post-game coaching generator
│   │   ├── useHandTracking.ts                    # Vue reactive wrapper around HandTrackingManager
│   │   ├── useHologramShader.ts                  # Custom GLSL shader (Fresnel + scanlines) for holographic pieces
│   │   └── useWebXR.ts                           # Vue reactive wrapper around ARManager
│   └── core/
│       ├── AIManager.ts                          # Stockfish 18 WASM UCI client, 5 profiles, evaluation & game analysis
│       ├── ARManager.ts                          # WebXR immersive-ar session controller, hit-test & 3D tabletop fallback
│       ├── AnimationManager.ts                   # GSAP timelines for movement, captures, castling, promotion & bursts
│       ├── AudioManager.ts                       # Menu MP3 theme with fades, MP3 SFX, Web Audio synthesis & es-MX speech
│       ├── AuthenticationManager.ts              # Client session state, local auth, loginWithGoogle & preferences sync
│       ├── CameraController.ts                   # PerspectiveCamera, touch OrbitControls & 6 GSAP camera presets
│       ├── ChessBoardManager.ts                  # Z-fighting-free 3D board, cached coordinates, 3D arrows & raycasting
│       ├── ChessPieceManager.ts                  # Progressive GLB/LOD/STL loader, PBR/GLSL materials & diff sync
│       ├── ErrorManager.ts                       # Centralized toast notification bus & error history
│       ├── GameManager.ts                        # Match coordinator, turns, local clocks & decoupled 3D visual bridge
│       ├── HandTrackingManager.ts                # MediaPipe 21-point computer vision, adaptive filter & hysteresis
│       ├── MultiplayerManager.ts                 # Socket.io client with tokenized sessionStorage reconnection
│       ├── SettingsManager.ts                    # Persistent settings, 4 quality profiles, 5 scenarios & 5 skins
│       ├── StatisticsManager.ts                  # Hybrid (MongoDB / localStorage) ELO, XP, achievements & history store
│       └── ThreeSceneManager.ts                  # WebGL scene, 5 lights, fog, 3D weather, Hogwarts props & render loop
├── public/
│   ├── casa_de_hagrid.webp                       # Illustrated backdrop for Forbidden Forest scenario
│   ├── castillo.webp                             # Illustrated backdrop for Chamber of Secrets / Wizard Chess Hall
│   ├── favicon.ico                               # Browser tab favicon
│   ├── gran_comedor.webp                         # Illustrated backdrop for Great Hall scenario & main menu
│   ├── ia-worker.js                              # Fallback Web Worker importing local Stockfish 18
│   ├── robots.txt                                # Web crawler directives
│   ├── models/
│   │   ├── alfil.stl                             # Original Binary STL bishop mesh
│   │   ├── caballo.stl                           # Original Binary STL knight mesh
│   │   ├── peon.stl                              # Original Binary STL pawn mesh
│   │   ├── reina.stl                             # Original Binary STL queen mesh
│   │   ├── rey.stl                               # Original Binary STL king mesh
│   │   ├── torre.stl                             # Original Binary STL rook mesh
│   │   └── optimized/
│   │       ├── alfil.glb                         # Optimized glTF 2.0 High bishop mesh
│   │       ├── alfil.lod.glb                     # Optimized glTF 2.0 LOD bishop mesh
│   │       ├── caballo.glb                       # Optimized glTF 2.0 High knight mesh
│   │       ├── caballo.lod.glb                   # Optimized glTF 2.0 LOD knight mesh
│   │       ├── peon.glb                          # Optimized glTF 2.0 High pawn mesh
│   │       ├── peon.lod.glb                      # Optimized glTF 2.0 LOD pawn mesh
│   │       ├── reina.glb                         # Optimized glTF 2.0 High queen mesh
│   │       ├── reina.lod.glb                     # Optimized glTF 2.0 LOD queen mesh
│   │       ├── rey.glb                           # Optimized glTF 2.0 High king mesh
│   │       ├── rey.lod.glb                       # Optimized glTF 2.0 LOD king mesh
│   │       ├── torre.glb                         # Optimized glTF 2.0 High rook mesh
│   │       └── torre.lod.glb                     # Optimized glTF 2.0 LOD rook mesh
│   ├── sounds/
│   │   ├── capture.mp3                           # Piece capture sound effect
│   │   ├── check.mp3                             # King-in-check sound effect
│   │   ├── gameover.mp3                          # Match end sound effect
│   │   ├── menu-intro.mp3                        # Main menu background musical theme
│   │   └── move.mp3                              # Quiet piece movement sound effect
│   └── stockfish/                                # Generated by scripts/sync-assets.mjs (gitignored)
│       ├── stockfish-18-lite-single.js           # Stockfish 18 JS Web Worker bootstrap
│       └── stockfish-18-lite-single.wasm         # Stockfish 18 Lite Single WebAssembly binary
├── scripts/
│   ├── lint.mjs                                  # Static checker using esbuild, @vue/compiler-sfc & security rules
│   ├── optimize-models.mjs                       # STL -> GLB High + LOD geometry compiler
│   └── sync-assets.mjs                           # Stockfish 18 binary synchronizer into public/stockfish/
├── server/
│   ├── api/
│   │   ├── historial.js                          # GET /api/historial (latest 20 matches)
│   │   ├── puzzles.js                            # GET /api/puzzles (filtered catalog or random puzzle)
│   │   ├── stats.get.ts                          # GET /api/stats (aggregated statistics & ELO curve)
│   │   ├── auth/
│   │   │   ├── google.post.ts                    # POST /api/auth/google (Google RS256 sign-in & account linking)
│   │   │   ├── login.js                          # POST /api/auth/login (local authentication)
│   │   │   ├── logout.post.ts                    # POST /api/auth/logout (symmetric HttpOnly cookie removal)
│   │   │   ├── profile.put.ts                    # PUT /api/auth/profile (whitelisted preferences update)
│   │   │   ├── recover.post.ts                   # POST /api/auth/recover (SHA-256 token password recovery)
│   │   │   ├── register.js                       # POST /api/auth/register (bcrypt local registration)
│   │   │   └── user.js                           # GET /api/auth/user (authenticated session hydration)
│   │   ├── games/
│   │   │   ├── index.get.ts                      # GET /api/games (global or per-user match list)
│   │   │   └── index.post.ts                     # POST /api/games (match save + ELO/XP/achievements update)
│   │   └── puzzles/
│   │       └── attempt.post.ts                   # POST /api/puzzles/attempt (server-verified puzzle attempt)
│   └── utils/
│       ├── auth.ts                               # Input validation, bcrypt, JWT, Google usernames & sanitizeUserProfile
│       ├── db.ts                                 # Resilient MongoDB Atlas connector & credential log redactor
│       ├── googleAuth.ts                         # JWKS cache & RS256 cryptographic ID token verifier
│       ├── models.ts                             # Mongoose schemas & indexes (User, Partida, PuzzleAttempt)
│       ├── rateLimit.ts                          # In-memory per-key/IP fixed-window rate limiter
│       └── session.ts                            # H3 HttpOnly cookie helpers, client IP extraction & auth guards
├── shared/
│   └── chess/
│       ├── ChessEngine.ts                        # Isomorphic FIDE chess engine wrapping chess.js
│       ├── elo.ts                                # ELO formulas, XP levels, 9 achievements & daily challenge
│       ├── puzzles.ts                            # Catalog of 16 verified chess puzzles
│       └── types.ts                              # Shared TypeScript interfaces & types
└── tests/
    ├── api-e2e.test.ts                           # Live HTTP E2E test against production build (.output/server/index.mjs)
    ├── auth-stats.test.ts                        # Auth security, Google RS256/claims, rate-limit & stats unit tests
    ├── chess-engine.test.ts                      # Exhaustive FIDE rules, special moves, draws & ELO tests
    ├── hand-tracking.test.ts                     # Gesture classifier & adaptive point filter unit tests
    ├── models-components.test.ts                 # GLTFLoader parsing of all 12 GLBs & Vue SFC compilation tests
    ├── multiplayer.test.ts                       # Integration tests with real Socket.io server & multiple clients
    ├── puzzles-ai.test.ts                        # Legality of all 16 puzzles, UCI parser & AI personality tests
    └── smoke.test.ts                             # Fast environment & required static assets smoke test
```

---

### 10.2 Root Configuration Files and Socket.io Server

#### `package.json`
1. **Path:** `package.json`
2. **Purpose:** Primary Node.js/npm package manifest (`ajedrez3d`, `"type": "module"`).
3. **Responsibility:** Declares all 11 lifecycle scripts, 15 runtime dependencies, and 2 TypeScript `@types` devDependencies.
4. **Classes, Functions, or Components:** Declarative JSON configuration (`scripts`, `dependencies`, `devDependencies`).
5. **Inputs & Outputs:** Consumed by `npm`, Nuxt, and Vercel to resolve packages and build/test commands.
6. **Dependencies:** npm ecosystem (Node.js `>= 20`).
7. **Consuming Modules:** `npm` CLI, CI/CD pipelines, Vercel builder, and Nuxt CLI.
8. **Relationship with Other Files:** Orchestrates `scripts/sync-assets.mjs`, `scripts/optimize-models.mjs`, `scripts/lint.mjs`, `server.js`, and `tests/*.test.ts`.
9. **Architectural Importance:** Critical; guarantees automatic Stockfish 18 WASM asset synchronization prior to `dev`, `build`, `generate`, and `postinstall`.

#### `nuxt.config.ts`
1. **Path:** `nuxt.config.ts`
2. **Purpose:** Master Nuxt 4, Vite, and Nitro configuration file.
3. **Responsibility:** Isolates server-only secrets (`runtimeConfig`) from browser-exposed variables (`runtimeConfig.public`), applies 5 HTTP security headers across `/**`, sets HTML `<head>` metadata, and pre-bundles heavy browser dependencies in Vite (`optimizeDeps.include`).
4. **Classes, Functions, or Components:** Default export `defineNuxtConfig({...})`.
5. **Inputs & Outputs:** Reads `process.env.*` at startup/runtime and produces client and Nitro server build configurations.
6. **Dependencies:** `nuxt/config`.
7. **Consuming Modules:** Nuxt CLI, Nitro (`useRuntimeConfig`), and client components (`TableroJuego.vue`, `AuthModal.vue`).
8. **Relationship with Other Files:** Consumes `.env` and unlocks browser APIs for `HandTrackingManager.ts` (`camera=(self)`), `ARManager.ts` (`xr-spatial-tracking=(self)`), and `AuthModal.vue` (`COOP: same-origin-allow-popups`).
9. **Architectural Importance:** Critical; acts as the primary trust boundary separating backend secrets from client bundles.

#### `tsconfig.json`
1. **Path:** `tsconfig.json`
2. **Purpose:** Root TypeScript Project References file for Nuxt 4.
3. **Responsibility:** Delegates type resolution across the four Nuxt-generated contexts (`.nuxt/tsconfig.app.json`, `tsconfig.server.json`, `tsconfig.shared.json`, `tsconfig.node.json`).
4. **Classes, Functions, or Components:** Declarative TS JSON configuration.
5. **Inputs & Outputs:** Consumed by TypeScript language servers and compilers after `nuxt prepare`.
6. **Dependencies:** `.nuxt/tsconfig.*.json`.
7. **Consuming Modules:** IDEs and static analysis tools.
8. **Relationship with Other Files:** Paired with `scripts/lint.mjs` inside `npm run typecheck`.
9. **Architectural Importance:** Medium; maintains strict type consistency across `app/`, `server/`, and `shared/`.

#### `.env.example` and `.gitignore`
1. **Path:** `.env.example` and `.gitignore`
2. **Purpose:** Safe environment configuration template and Git exclusion policy.
3. **Responsibility:** `.env.example` documents all 13 supported environment variables without real secrets; `.gitignore` prevents committing `.env`, `.env.*` (while keeping `!.env.example`), build artifacts (`.nuxt`, `.output`, `node_modules`), and synced WASM binaries (`public/stockfish/`).
4. **Classes, Functions, or Components:** Plain-text configuration templates.
5. **Inputs & Outputs:** Copied to `.env` during local setup; enforced by Git.
6. **Dependencies:** None.
7. **Consuming Modules:** Developers, `tests/smoke.test.ts` (asserts `.env.example` exists), and Git.
8. **Relationship with Other Files:** Mirrors every variable read by `nuxt.config.ts`, `server.js`, `server/utils/db.ts`, `server/utils/auth.ts`, and `server/api/auth/recover.post.ts`.
9. **Architectural Importance:** High for operational hygiene and secret-leak prevention.

#### `server.js`
1. **Path:** `server.js`
2. **Purpose:** Authoritative real-time multiplayer server built on Express 5 and Socket.io 4.8.
3. **Responsibility:** Manages public/private rooms, 6-char invitation codes, time-control matchmaking queues, spectators, authoritative server clocks (`250 ms` tick), FIDE validation of every move via `ChessEngine`, 45-second reconnection grace windows, per-socket rate limiting, and MongoDB `partidas` persistence.
4. **Classes, Functions, or Components:** Exports `createChessSocketServer(options)` and defines `PartidaSchema`, `sanitizeUsername`, `sanitizeRoomCode`, `generateRoomCode`, `parseCorsOrigins`, `checkRateLimit`, `buildRoomStateForRole`, `broadcastRoomState`, `listPublicRooms`, `persistFinishedRoom`, `finishRoom`, `detachSocketFromCurrentRoom`, and `GET /health`.
5. **Inputs & Outputs:** Accepts HTTP/WebSocket connections and `PORT_SOCKET`, `CORS_ORIGIN`, `MONGODB_URI`, `JWT_SECRET`; emits synchronized Socket.io room events and writes finished matches to `partidas`.
6. **Dependencies:** `node:crypto`, `node:http`, `node:url`, `express`, `socket.io`, `mongoose`, `jsonwebtoken`, `dotenv`, `./shared/chess/ChessEngine.ts`.
7. **Consuming Modules:** Direct CLI execution (`npm run server:socket`), `app/core/MultiplayerManager.ts` (over WebSocket), and `tests/multiplayer.test.ts` (direct import).
8. **Relationship with Other Files:** Shares `ChessEngine.ts` with the client and writes to the same `partidas` collection modeled in `server/utils/models.ts`.
9. **Architectural Importance:** Critical; prevents turn spoofing, illegal moves, and clock tampering in online games.

---

### 10.3 Shared Isomorphic Modules (`shared/chess/`)

#### `shared/chess/types.ts`
1. **Path:** `shared/chess/types.ts`
2. **Purpose:** Single source of TypeScript contracts shared across frontend, Nitro API, and Socket.io.
3. **Responsibility:** Defines types for colors, pieces, game states (`GameStatus`, `MoveRecord`, `MaterialBalance`), AI profiles and reports (`AIProfileConfig`, `PositionEvaluation`, `GameAnalysisSummary`), graphics/scenario settings (`UserSettings`), puzzles (`ChessPuzzle`), online rooms (`OnlineRoomState`), and user profiles (`UserProfile` including `authProvider` and `avatarUrl`).
4. **Classes, Functions, or Components:** 32 exported types and interfaces.
5. **Inputs & Outputs:** Compile-time type definitions only (zero runtime footprint).
6. **Dependencies:** None.
7. **Consuming Modules:** Nearly every file across `shared/`, `app/`, and `server/`.
8. **Relationship with Other Files:** Enforces end-to-end structural parity between backend JSON payloads and Vue reactive state.
9. **Architectural Importance:** High; foundation of cross-layer type safety.

#### `shared/chess/ChessEngine.ts`
1. **Path:** `shared/chess/ChessEngine.ts`
2. **Purpose:** Official FIDE chess rules and game-state engine.
3. **Responsibility:** Validates turns and legal moves, manages pawn promotions, castling, and *en passant*, computes material balance, detects check/checkmate/draws/forced endings, and maintains full move history in `MoveRecord`, SAN, UCI, FEN, and PGN formats.
4. **Classes, Functions, or Components:** `ChessEngine` class plus `MoveInput` and `MoveResult` interfaces.
5. **Inputs & Outputs:** Accepts optional initial FEN and `{ from, to, promotion }` or UCI strings; outputs `MoveResult` and immutable `GameStatus` snapshots.
6. **Dependencies:** `chess.js`, `./types.ts`.
7. **Consuming Modules:** `GameManager.ts`, `AIManager.ts`, `useChessTrainer.ts`, `server.js`, `server/api/games/index.post.ts`, `server/api/puzzles/attempt.post.ts`, and test suites.
8. **Relationship with Other Files:** Universal rule authority across every runtime layer.
9. **Architectural Importance:** Critical; invariant logical core of the application.

#### `shared/chess/elo.ts`
1. **Path:** `shared/chess/elo.ts`
2. **Purpose:** Mathematical competitive rating and progression engine.
3. **Responsibility:** Computes adaptive-$K$ ELO rating deltas, XP level curves and progress percentages, wizard rank titles, the 9-achievement catalog with cosmetic unlocks, and deterministic daily challenges.
4. **Classes, Functions, or Components:** `calculateEloDelta`, `calculateLevelFromXp`, `getWizardRankTitle`, `getDailyChallenge`, `ACHIEVEMENTS_CATALOG`, `DEFAULT_UNLOCKED_SCENARIOS`, `DEFAULT_UNLOCKED_SKINS`, and `DailyChallenge` interface.
5. **Inputs & Outputs:** Accepts ratings, scores `0 | 0.5 | 1`, cumulative XP, or `Date`; returns integer ELO deltas, level progress objects, and daily challenge specs.
6. **Dependencies:** `./types.ts`.
7. **Consuming Modules:** `StatisticsManager.ts`, `ProfileStatsModal.vue`, `server/utils/models.ts`, `server/utils/auth.ts`, `server/api/auth/user.js`, `server/api/games/index.post.ts`, `server/api/puzzles/attempt.post.ts`, `server/api/stats.get.ts`, and `tests/chess-engine.test.ts`.
8. **Relationship with Other Files:** Guarantees identical level, ELO, and daily challenge calculations in cloud mode (MongoDB) and guest mode (`localStorage`).
9. **Architectural Importance:** High; unifies progression economics across client and server.

#### `shared/chess/puzzles.ts`
1. **Path:** `shared/chess/puzzles.ts`
2. **Purpose:** Verified static database of tactical and endgame chess puzzles.
3. **Responsibility:** Exports all 16 challenges (`VERIFIED_CHESS_PUZZLES`) with starting FEN, exact multi-ply UCI solution sequence, progressive hints, instructional explanation, rating, and category.
4. **Classes, Functions, or Components:** Exported constant `VERIFIED_CHESS_PUZZLES: ChessPuzzle[]`.
5. **Inputs & Outputs:** Exports an immutable array of 16 `ChessPuzzle` objects.
6. **Dependencies:** `./types.ts`.
7. **Consuming Modules:** `useChessTrainer.ts`, `server/api/puzzles.js`, `server/api/puzzles/attempt.post.ts`, and `tests/puzzles-ai.test.ts`.
8. **Relationship with Other Files:** Verified move-by-move against `ChessEngine.ts` in automated tests and server attempt validation.
9. **Architectural Importance:** Medium-High; powers offline-capable tactical training.

---

### 10.4 Frontend Entry Point and Core Managers (`app/app.vue` & `app/core/`)

#### `app/app.vue`
1. **Path:** `app/app.vue`
2. **Purpose:** Root Nuxt 4 application component.
3. **Responsibility:** Loads Google Fonts stylesheets, defines full-viewport dark base styling (`#020617`), and mounts `<TableroJuego />` strictly on the client via `<ClientOnly>`.
4. **Classes, Functions, or Components:** Root Vue SFC template.
5. **Inputs & Outputs:** Renders the root DOM tree in the browser.
6. **Dependencies:** Nuxt auto-imports (`ClientOnly`, `TableroJuego`).
7. **Consuming Modules:** Nuxt 4 runtime.
8. **Relationship with Other Files:** Direct parent of `app/components/TableroJuego.vue`.
9. **Architectural Importance:** High; isolates browser-only APIs from SSR execution.

#### `app/core/GameManager.ts`
1. **Path:** `app/core/GameManager.ts`
2. **Purpose:** Central client-side match lifecycle coordinator.
3. **Responsibility:** Coordinates turns, square selection, legal move attempts, pending promotions, local clocks (`500 ms` `setInterval`), async Stockfish 18 move requests, online room synchronization, spoken announcements, and end-of-match persistence.
4. **Classes, Functions, or Components:** `GameManager` class plus `GameVisualBridge` and `GameStateSnapshot` interfaces.
5. **Inputs & Outputs:** Injects `AIManager`, `AudioManager`, `AuthenticationManager`, `StatisticsManager`, `SettingsManager`, `ErrorManager`, and `MultiplayerManager`; emits `GameStateSnapshot` objects to subscribers.
6. **Dependencies:** `ChessEngine`, `types.ts`, and types of its 7 collaborating managers.
7. **Consuming Modules:** `TableroJuego.vue` and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Bridges pure `ChessEngine` state to the 3D scene through `attachVisuals(bridge)`.
9. **Architectural Importance:** Critical; client-side domain orchestrator.

#### `app/core/ThreeSceneManager.ts`
1. **Path:** `app/core/ThreeSceneManager.ts`
2. **Purpose:** WebGL context, lighting, atmosphere, Hogwarts scenery, and render-loop manager.
3. **Responsibility:** Configures `THREE.WebGLRenderer`, 5 dynamic lights, `FogExp2`, weather particle clouds, procedural Hogwarts 3D props, AR transparency mode, and `setAnimationLoop` frame hooks.
4. **Classes, Functions, or Components:** `ThreeSceneManager` class.
5. **Inputs & Outputs:** Accepts container `HTMLElement` and `SettingsManager`; exposes `scene`, `renderer`, lights, `addFrameHook`, `startLoop`, `applyQuality`, `applyScenario`, `applyTimeOfDay`, `applyWeather`, `setArTransparencyMode`, and `dispose`.
6. **Dependencies:** `three`, `types.ts`, `SettingsManager.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Hosts `ChessBoardManager.boardGroup` and renders using `CameraController.camera`.
9. **Architectural Importance:** Critical; core foundation of the 3D graphics subsystem.

#### `app/core/ChessBoardManager.ts`
1. **Path:** `app/core/ChessBoardManager.ts`
2. **Purpose:** 3D chess board builder, tactical square highlighter, and zero-GC raycaster.
3. **Responsibility:** Builds the frame, gold trim, 64 Z-fighting-free squares, and 32 cached-texture coordinate tiles; updates tactical highlight colors, legal rings, and 3D hint arrows; resolves NDC pointers and WebXR rays to algebraic squares.
4. **Classes, Functions, or Components:** `ChessBoardManager` class, `squareToWorld`, `worldToSquare`, `BOARD_FILES`, and `BoardHighlightState`.
5. **Inputs & Outputs:** Accepts `THREE.Scene` and `ScenarioId`; outputs square names (`"e4"`) or `THREE.Vector3` drag-plane points.
6. **Dependencies:** `three`, `types.ts`, `SettingsManager.ts`.
7. **Consuming Modules:** `TableroJuego.vue`, `ChessPieceManager.ts`, and `AnimationManager.ts` (via `squareToWorld`).
8. **Relationship with Other Files:** Its `boardGroup` parents all piece groups from `ChessPieceManager` and serves as the anchor node transformed by `ARManager`.
9. **Architectural Importance:** Critical; spatial bridge between user input and algebraic coordinates.

#### `app/core/ChessPieceManager.ts`
1. **Path:** `app/core/ChessPieceManager.ts`
2. **Purpose:** 3D piece loader, geometry normalizer, material/LOD manager, and incremental board synchronizer.
3. **Responsibility:** Builds instant `LatheGeometry` fallbacks, progressively loads `.lod.glb` and `.glb` (or `.stl`) meshes, normalizes heights and pivots, applies the 5 PBR skins or custom GLSL hologram shader, and performs diff-based `syncBoardPieces`.
4. **Classes, Functions, or Components:** `ChessPieceManager` class.
5. **Inputs & Outputs:** Accepts `boardGroup` and `BoardPiece[]` arrays; manages per-square `THREE.Group` holders and reports `0–100%` load progress.
6. **Dependencies:** `three`, `STLLoader.js`, `GLTFLoader.js`, `types.ts`, `useHologramShader.ts`, `SettingsManager.ts`, `ChessBoardManager.ts`.
7. **Consuming Modules:** `TableroJuego.vue` and `AnimationManager.ts`.
8. **Relationship with Other Files:** Loads the 12 optimized assets in `public/models/optimized/` (with fallback to `public/models/*.stl`).
9. **Architectural Importance:** Critical; governs GPU memory footprint and piece visual fidelity.

#### `app/core/CameraController.ts`
1. **Path:** `app/core/CameraController.ts`
2. **Purpose:** 3D camera perspective and orbital navigation controller.
3. **Responsibility:** Configures `PerspectiveCamera` and touch-friendly `OrbitControls`, switches across 6 camera presets, flips White/Black perspective, tracks destination squares in `follow` mode, and runs smooth GSAP camera tweens.
4. **Classes, Functions, or Components:** `CameraController` class, `CAMERA_PRESETS`, and `CameraPresetSpec`.
5. **Inputs & Outputs:** Accepts container element and `renderer.domElement`; updates camera matrices each frame.
6. **Dependencies:** `three`, `OrbitControls.js`, `gsap`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Supplies `camera` to `ThreeSceneManager` for rendering and `ChessBoardManager` for raycasting.
9. **Architectural Importance:** High; defines desktop and mobile viewing ergonomics.

#### `app/core/AnimationManager.ts`
1. **Path:** `app/core/AnimationManager.ts`
2. **Purpose:** GSAP cinematic move choreographer and 3D magical particle burst engine.
3. **Responsibility:** Runs GSAP timelines for board entrances, gesture hover lifts, parabolic piece flights, regular and *en passant* captures, castling rook slides, pawn promotions, and gravity-driven particle bursts.
4. **Classes, Functions, or Components:** `AnimationManager` class.
5. **Inputs & Outputs:** Accepts `boardGroup`, `ChessPieceManager`, and `MoveRecord` objects; invokes `onComplete` upon timeline finish.
6. **Dependencies:** `three`, `gsap`, `types.ts`, `ChessBoardManager.ts`, `ChessPieceManager.ts`.
7. **Consuming Modules:** `TableroJuego.vue` (bound to `GameManager`'s `GameVisualBridge`).
8. **Relationship with Other Files:** Manipulates `THREE.Group` holders managed by `ChessPieceManager`.
9. **Architectural Importance:** High; delivers tactile wizard-chess visual feedback decoupled from `chess.js`.

#### `app/core/AIManager.ts`
1. **Path:** `app/core/AIManager.ts`
2. **Purpose:** Local Stockfish 18 WASM controller, personality selector, and game analysis engine.
3. **Responsibility:** Manages the UCI Web Worker lifecycle, configures all 5 personalities (`AI_PROFILES`), parses White-normalized UCI lines, runs `MultiPV` position evaluations, performs full post-game move classification and accuracy scoring, and provides a local tactical fallback search.
4. **Classes, Functions, or Components:** `AIManager` class, `AI_PROFILES`, and exported pure helpers `parseUciInfoLine`, `evalToCentipawns`, `classifyMoveQuality`, `generateMoveCoachExplanation`, `pickMoveForProfile`.
5. **Inputs & Outputs:** Accepts FEN strings or `MoveRecord[]` histories; outputs UCI best moves (`"e2e4"`), `PositionEvaluation`, or `GameAnalysisSummary`.
6. **Dependencies:** `ChessEngine.ts`, `types.ts`, `/stockfish/stockfish-18-lite-single.js` (and `/ia-worker.js` fallback).
7. **Consuming Modules:** `GameManager.ts`, `TableroJuego.vue`, `MainMenuModal.vue`, `tests/puzzles-ai.test.ts`, and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Powers bot play, `AnalysisPanel.vue`, and `useChessTrainer.ts` coaching tips.
9. **Architectural Importance:** Critical; delivers Grandmaster-strength AI locally at zero backend cost.

#### `app/core/HandTrackingManager.ts`
1. **Path:** `app/core/HandTrackingManager.ts`
2. **Purpose:** Webcam computer-vision hand-tracking and gesture-recognition engine.
3. **Responsibility:** Requests `getUserMedia` camera access, initializes MediaPipe `HandLandmarker` (GPU/CPU), detects 21 hand landmarks, classifies 4 biomechanical gestures, filters jitter (`AdaptivePointFilter`), enforces frame hysteresis, renders the 2D skeleton overlay, and recovers grabbed pieces safely on tracking loss.
4. **Classes, Functions, or Components:** `HandTrackingManager` and `AdaptivePointFilter` classes, `classifyHandLandmarks` and `dist2D` functions, and state/config interfaces.
5. **Inputs & Outputs:** Accepts `<video>` and `<canvas>` elements plus calibration parameters; emits `onHoverMove`, `onGrabStart`, `onDragMove`, `onDropRelease`, `onGrabCancel`, and `onStateChange`.
6. **Dependencies:** `@mediapipe/tasks-vision`.
7. **Consuming Modules:** `app/composables/useHandTracking.ts` and `tests/hand-tracking.test.ts`.
8. **Relationship with Other Files:** Feeds normalized NDC cursor coordinates into `ChessBoardManager` inside `TableroJuego.vue`.
9. **Architectural Importance:** High; enables touchless wand-like piece manipulation.

#### `app/core/ARManager.ts`
1. **Path:** `app/core/ARManager.ts`
2. **Purpose:** WebXR Augmented Reality session manager and honest 3D tabletop fallback controller.
3. **Responsibility:** Probes `immersive-ar` capability, starts sessions with `hit-test` and `dom-overlay`, updates the 3D surface reticle, anchors/scales/rotates/translates `boardGroup`, emits 3D selection rays from XR controllers, and restores standard 3D transforms on exit.
4. **Classes, Functions, or Components:** `ARManager` class plus `ARStateSnapshot` and `ARCallbacks` interfaces.
5. **Inputs & Outputs:** Accepts `WebGLRenderer`, `Scene`, `boardGroup`, and `XRFrame`; emits state snapshots and `(origin, direction)` rays.
6. **Dependencies:** `three` and browser WebXR Device API.
7. **Consuming Modules:** `app/composables/useWebXR.ts`.
8. **Relationship with Other Files:** Coordinates with `ThreeSceneManager.setArTransparencyMode` and `ChessBoardManager.getSquareFromRay`.
9. **Architectural Importance:** Medium-High; brings tabletop AR gameplay to ARCore phones and XR headsets.

#### `app/core/MultiplayerManager.ts`
1. **Path:** `app/core/MultiplayerManager.ts`
2. **Purpose:** Real-time Socket.io client manager for online multiplayer.
3. **Responsibility:** Manages `socket.io-client` lifecycle against `server.js`, attaches authenticated user JWTs, persists room `sessionToken` in `sessionStorage` for automatic reconnection, and wraps all outbound and inbound Socket.io events.
4. **Classes, Functions, or Components:** `MultiplayerManager` class and `MultiplayerCallbacks` interface.
5. **Inputs & Outputs:** Accepts `serverUrl` and event callbacks; exposes `connect`, `createRoom`, `joinRoomByCode`, `startMatchmaking`, `cancelMatchmaking`, `spectateRoom`, `sendMove`, `offerDraw`, `respondDraw`, `resign`, `leaveRoom`, and `disconnect`.
6. **Dependencies:** `socket.io-client`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`, `GameManager.ts`, and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Client-side counterpart to `server.js`.
9. **Architectural Importance:** High; sole real-time network transport layer.

#### `app/core/AuthenticationManager.ts`
1. **Path:** `app/core/AuthenticationManager.ts`
2. **Purpose:** Client-side authentication, session hydration, and preferences synchronization manager.
3. **Responsibility:** Executes authenticated `fetch` calls (`credentials: 'include'` + `Bearer` backup) to `/api/auth/*`, maintains reactive user profile state, handles `loginWithGoogle(credential)`, and clears local tokens plus GIS auto-select on logout.
4. **Classes, Functions, or Components:** `AuthenticationManager` class and `AuthResponse` interface.
5. **Inputs & Outputs:** Accepts credentials or Google ID tokens; emits `(user, token)` to subscribers and returns `AuthResponse`.
6. **Dependencies:** `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`, `AuthModal.vue`, `StatisticsManager.ts`, `GameManager.ts`, and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Client consumer of all `server/api/auth/*` endpoints.
9. **Architectural Importance:** High; centralizes client identity across UI and multiplayer.

#### `app/core/StatisticsManager.ts`
1. **Path:** `app/core/StatisticsManager.ts`
2. **Purpose:** Hybrid cloud/local manager for player statistics, ELO, XP, achievements, unlocks, and match history.
3. **Responsibility:** Synchronizes with `GET /api/stats`, `POST /api/games`, and `POST /api/puzzles/attempt` when authenticated, or computes and persists identical real metrics locally in `localStorage['hp_chess_real_stats_v1']` for guests or offline sessions.
4. **Classes, Functions, or Components:** `StatisticsManager` class plus `RecordedGameEntry` and `ComputedStatsSnapshot` interfaces.
5. **Inputs & Outputs:** Injects `AuthenticationManager` and completed match/puzzle data; returns `ComputedStatsSnapshot` and newly unlocked IDs.
6. **Dependencies:** `shared/chess/elo.ts`, `types.ts`, `AuthenticationManager.ts`.
7. **Consuming Modules:** `TableroJuego.vue`, `GameManager.ts`, `MainMenuModal.vue`, `ProfileStatsModal.vue`, and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Ensures full feature parity between MongoDB Atlas accounts and guest players.
9. **Architectural Importance:** High; client progression persistence engine.

#### `app/core/AudioManager.ts`
1. **Path:** `app/core/AudioManager.ts`
2. **Purpose:** Multi-channel audio, ambient music, and speech synthesis manager.
3. **Responsibility:** Loops `menu-intro.mp3` with `900 ms` fade-in, `600 ms` fade-out, and automatic browser autoplay-block recovery; plays 4 preloaded `.mp3` SFX; synthesizes 13 magical tones and scenario-keyed ambient arpeggios via Web Audio API; narrates announcements in Spanish (`es-MX`) via `speechSynthesis`.
4. **Classes, Functions, or Components:** `AudioManager` class, `SfxEvent` type, and `MenuIntroState` interface.
5. **Inputs & Outputs:** Injects `SettingsManager` and receives game audio events; drives HTMLAudioElement, Web Audio nodes, and speech utterances.
6. **Dependencies:** `types.ts`, `SettingsManager.ts`, `public/sounds/*.mp3`, Web Audio API, and Web Speech API.
7. **Consuming Modules:** `TableroJuego.vue`, `GameManager.ts`, and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Reacts live to volume/mute/scenario updates from `SettingsManager`.
9. **Architectural Importance:** Medium-High; drives cinematic atmosphere and auditory feedback.

#### `app/core/SettingsManager.ts`
1. **Path:** `app/core/SettingsManager.ts`
2. **Purpose:** Central configuration store for graphics quality, scenarios, skins, audio, and gesture calibration.
3. **Responsibility:** Defines `QUALITY_PROFILES` (4), `SCENARIOS` (5), `PIECE_SKINS` (5), and `DEFAULT_USER_SETTINGS`, clamps numeric ranges, persists to `localStorage['hp_chess_3d_settings_v2']`, and notifies subscribers on updates.
4. **Classes, Functions, or Components:** `SettingsManager` class, `QUALITY_PROFILES`, `SCENARIOS`, `PIECE_SKINS`, `DEFAULT_USER_SETTINGS`, and config interfaces.
5. **Inputs & Outputs:** Accepts `Partial<UserSettings>` patches; emits validated `UserSettings` and resolves effective `QualityProfile`.
6. **Dependencies:** `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`, `ThreeSceneManager.ts`, `ChessBoardManager.ts`, `ChessPieceManager.ts`, `AudioManager.ts`, `GameManager.ts`, `MainMenuModal.vue`, `SettingsModal.vue`, `ProfileStatsModal.vue`, and tests.
8. **Relationship with Other Files:** Syncs user preferences to MongoDB Atlas via `AuthenticationManager.savePreferences` → `PUT /api/auth/profile`.
9. **Architectural Importance:** High; cross-cutting configuration authority.

#### `app/core/ErrorManager.ts`
1. **Path:** `app/core/ErrorManager.ts`
2. **Purpose:** Centralized UI toast notification bus and structured error reporter.
3. **Responsibility:** Stores a bounded 50-entry history of typed notifications (`info`, `success`, `warning`, `error`), isolates subscriber exceptions, and feeds `TableroJuego.vue`'s toast stack.
4. **Classes, Functions, or Components:** `ErrorManager` class, `NotificationSeverity`, and `AppNotification`.
5. **Inputs & Outputs:** Accepts `(source, message, severity, details?)`; emits `AppNotification` entries.
6. **Dependencies:** None.
7. **Consuming Modules:** `TableroJuego.vue`, `GameManager.ts`, and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Decouples user-facing feedback in core managers from DOM rendering.
9. **Architectural Importance:** Medium; standardizes client-side observability.

---

### 10.5 Reactive Vue Composables (`app/composables/`)

#### `app/composables/useChessTrainer.ts`
1. **Path:** `app/composables/useChessTrainer.ts`
2. **Purpose:** Reactive state and pedagogical evaluation engine for chess puzzles.
3. **Responsibility:** Filters the 16 puzzles by category/difficulty, serves hints, validates player moves ply-by-ply (including automatic opponent replies and equivalent final-step checkmates), persists score/streaks in `localStorage['hp_chess_trainer_progress_v1']`, and builds coaching tips from Stockfish game reviews.
4. **Classes, Functions, or Components:** `useChessTrainer()` composable and `PuzzleSessionState` interface.
5. **Inputs & Outputs:** Accepts UCI moves with `ChessEngine` or `AnalyzedMove[]`; exposes reactive `refs` and `syncFromApi`, `startPuzzle`, `requestHint`, `evaluatePlayerMove`, `buildCoachingRecommendations`.
6. **Dependencies:** `vue`, `ChessEngine.ts`, `puzzles.ts`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue` and `tests/puzzles-ai.test.ts`.
8. **Relationship with Other Files:** Drives `TrainerModal.vue` and the in-game active puzzle banner.
9. **Architectural Importance:** Medium-High; encapsulates all `puzzle` mode mechanics.

#### `app/composables/useHandTracking.ts`
1. **Path:** `app/composables/useHandTracking.ts`
2. **Purpose:** Vue 3 reactive lifecycle adapter for `HandTrackingManager`.
3. **Responsibility:** Surfaces hand-tracking state as Vue `ref`s and guarantees camera/detector disposal on `onBeforeUnmount`.
4. **Classes, Functions, or Components:** `useHandTracking(callbacks)`.
5. **Inputs & Outputs:** Accepts NDC interaction callbacks; returns reactive `refs` plus `startCamera`, `stopCamera`, and `updateCalibration`.
6. **Dependencies:** `vue`, `HandTrackingManager.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Bridges `HandTrackingManager.ts` to `HandTrackingHud.vue`.
9. **Architectural Importance:** Medium; adapts imperative computer-vision state into Vue reactivity.

#### `app/composables/useHologramShader.ts`
1. **Path:** `app/composables/useHologramShader.ts`
2. **Purpose:** Custom GLSL shader material factory for holographic chess pieces.
3. **Responsibility:** Compiles vertex and fragment shaders implementing Fresnel rim glow, animated scanlines (`uTime`), and emerald selection highlighting (`uSelected`).
4. **Classes, Functions, or Components:** `useHologramShader()` returning `createHologramMaterial`, `createPieceMaterial`, and `updateHologramTime`.
5. **Inputs & Outputs:** Accepts hex color, `isSelected` flag, and `deltaSeconds`; returns `THREE.ShaderMaterial` instances.
6. **Dependencies:** `three`.
7. **Consuming Modules:** `ChessPieceManager.ts`.
8. **Relationship with Other Files:** Time uniform updated per frame from `ThreeSceneManager`'s frame hook in `TableroJuego.vue`.
9. **Architectural Importance:** Medium; powers the unlockable `hologram_arcane` visual skin.

#### `app/composables/useWebXR.ts`
1. **Path:** `app/composables/useWebXR.ts`
2. **Purpose:** Vue 3 reactive lifecycle adapter for `ARManager`.
3. **Responsibility:** Exposes WebXR capability, anchoring state, scale, rotation, and status messages as Vue `ref`s, calling `manager.dispose()` on unmount.
4. **Classes, Functions, or Components:** `useWebXR(options)`.
5. **Inputs & Outputs:** Accepts `onSelectRay` and `onSessionToggle` callbacks; returns reactive AR state and control actions.
6. **Dependencies:** `vue`, `three`, `ARManager.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Connects `ARManager.ts` to `HandTrackingHud.vue` and `GameHudTopBar.vue`.
9. **Architectural Importance:** Medium; integrates WebXR sessions cleanly with Vue components.

---

### 10.6 Vue SFC UI Components (`app/components/`)

#### `app/components/TableroJuego.vue`
1. **Path:** `app/components/TableroJuego.vue`
2. **Purpose:** Root interactive orchestrator component of the client application.
3. **Responsibility:** Instantiates and wires all 15 managers and 3 interaction composables, hosts the WebGL canvas container, dispatches pointer/keyboard/gesture/AR input, triggers *Lumos* spell transitions, coordinates all HUD panels and modals, and disposes every resource on unmount.
4. **Classes, Functions, or Components:** Vue SFC `<script setup lang="ts">` (1,633 lines).
5. **Inputs & Outputs:** No external props; coordinates top-level client state and passes typed props/events to all 12 child components.
6. **Dependencies:** `vue`, `three`, all `app/core/*` managers, `app/composables/*`, `shared/chess/types.ts`, and all 12 `app/components/*` components.
7. **Consuming Modules:** `app/app.vue`.
8. **Relationship with Other Files:** Central integration hub of the entire client layer.
9. **Architectural Importance:** Critical; top-level assembly point of the user experience.

#### `app/components/MainMenuModal.vue`
1. **Path:** `app/components/MainMenuModal.vue`
2. **Purpose:** Hogwarts-inspired cinematic main menu overlay.
3. **Responsibility:** Displays wizard identity, ELO/level summary, and daily challenge seal; configures clock, Stockfish profile, side color, scenario, weather, and time of day; renders a 2D `<canvas>` with floating sparks and golden wand pointer trails; controls menu intro audio; launches all 4 Hogwarts House game portals, profile, auth, settings, and tutorial.
4. **Classes, Functions, or Components:** Vue SFC `MainMenuModal`.
5. **Inputs & Outputs:** Props: `user`, `stats`, `settings`, `engineName`, `canResume`, `menuIntroPlaying`, `menuIntroBlocked`, `muted`. Emits 12 typed events (`start-bot`, `start-local`, `open-multiplayer`, `open-trainer`, `open-profile`, `open-settings`, `open-auth`, `logout`, `toggle-intro-audio`, `open-tutorial`, `update-settings`, `close`).
6. **Dependencies:** `vue`, `AIManager.ts`, `SettingsManager.ts`, `StatisticsManager.ts`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Primary launchpad for every game mode.
9. **Architectural Importance:** High; primary visual storefront of the application.

#### `app/components/TutorialModal.vue`
1. **Path:** `app/components/TutorialModal.vue`
2. **Purpose:** 6-step interactive Apprentice Grimoire onboarding modal.
3. **Responsibility:** Walks players through game modes, FIDE controls, 3D cameras/scenarios, Stockfish/puzzles, MediaPipe/WebXR, and online play/performance, supporting keyboard navigation (`←`, `→`, `Esc`) and persistent dismissal in `localStorage`.
4. **Classes, Functions, or Components:** Vue SFC `TutorialModal`.
5. **Inputs & Outputs:** No props; emits `complete(dontShowAgain)` and `skip(dontShowAgain)`.
6. **Dependencies:** `vue`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Governed by `hp_chess_tutorial_seen_v1` and reopenable anytime from `MainMenuModal.vue`.
9. **Architectural Importance:** Medium; user onboarding guide.

#### `app/components/AuthModal.vue`
1. **Path:** `app/components/AuthModal.vue`
2. **Purpose:** Unified modal for local login, registration, password recovery, and official Google Identity Services sign-in.
3. **Responsibility:** Validates form inputs, lazily loads `https://accounts.google.com/gsi/client` whenever `NUXT_PUBLIC_GOOGLE_CLIENT_ID` is configured, renders the responsive Google Sign-In button, and delegates calls to `AuthenticationManager`.
4. **Classes, Functions, or Components:** Vue SFC `AuthModal`.
5. **Inputs & Outputs:** Prop: `authManager`. Emits `auth-success(user)` and `close`.
6. **Dependencies:** `vue`, `AuthenticationManager.ts`, `types.ts`, `useRuntimeConfig`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Drives `/api/auth/login`, `/api/auth/register`, `/api/auth/recover`, and `/api/auth/google`.
9. **Architectural Importance:** High; user identity gateway for local and Google OAuth flows.

#### `app/components/GameHudTopBar.vue`
1. **Path:** `app/components/GameHudTopBar.vue`
2. **Purpose:** Top in-game control bar.
3. **Responsibility:** Displays active turn, check/game-over pills, mode label, and Stockfish thinking status while offering quick toggles for camera presets, camera reset, board flip, MediaPipe hand tracking, WebXR AR, Stockfish analysis, puzzles, online lobby, profile, scoresheet, mute, and settings.
4. **Classes, Functions, or Components:** Vue SFC `GameHudTopBar`.
5. **Inputs & Outputs:** 13 state props; emits 13 action events to `TableroJuego.vue`.
6. **Dependencies:** `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Persistent navigation header during active gameplay.
9. **Architectural Importance:** Medium-High; primary in-match toolbar.

#### `app/components/ScoresheetPanel.vue`
1. **Path:** `app/components/ScoresheetPanel.vue`
2. **Purpose:** Official tournament SAN scoresheet and match action sidebar.
3. **Responsibility:** Renders player names, numeric material advantage, captured piece glyphs, scrollable paired SAN move table, and action buttons for Undo, Copy FEN, Copy PGN, Draw, Resign, and Reset.
4. **Classes, Functions, or Components:** Vue SFC `ScoresheetPanel`.
5. **Inputs & Outputs:** Props: `whiteName`, `blackName`, `history`, `material`, `fen`, `pgn`, `mode`, `isGameOver`, `isSpectator`. Emits `undo`, `draw`, `resign`, `reset`.
6. **Dependencies:** `vue`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Mirrors live `ChessEngine` move history and FEN/PGN state.
9. **Architectural Importance:** Medium-High; standard chess notation display and export panel.

#### `app/components/AnalysisPanel.vue`
1. **Path:** `app/components/AnalysisPanel.vue`
2. **Purpose:** Stockfish 18 live evaluation and post-game review sidebar.
3. **Responsibility:** Displays the live White/Black evaluation bar, search depth, `MultiPV` lines, 3D best-move hint trigger, and full post-game accuracy %, coach summary, and color-coded move-by-move classifications.
4. **Classes, Functions, or Components:** Vue SFC `AnalysisPanel`.
5. **Inputs & Outputs:** Props: `engineName`, `evaluation`, `evaluating`, `analyzingGame`, `analysisProgress`, `summary`, `coachTip`, `historyLength`. Emits `close`, `evaluate-now`, `show-best-hint`, `analyze-game`, `inspect-fen`.
6. **Dependencies:** `vue`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Renders `PositionEvaluation` and `GameAnalysisSummary` structures from `AIManager.ts`.
9. **Architectural Importance:** Medium-High; AI-assisted learning interface.

#### `app/components/HandTrackingHud.vue`
1. **Path:** `app/components/HandTrackingHud.vue`
2. **Purpose:** Live HUD for MediaPipe webcam hand tracking and WebXR AR spatial controls.
3. **Responsibility:** Renders mirrored webcam video overlaid with the 21-point `<canvas>` hand skeleton, signal quality pill, detected gesture, hovered square, distance guidance, sensitivity slider, floating screen cursor, and AR anchor/scale/rotate toolbar.
4. **Classes, Functions, or Components:** Vue SFC `HandTrackingHud` (exposes `videoEl` and `canvasEl` via `defineExpose`).
5. **Inputs & Outputs:** 13 gesture/AR state props; emits 7 calibration and AR transform events.
6. **Dependencies:** `vue`, `HandTrackingManager.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Supplies `<video>` and `<canvas>` DOM refs to `useHandTracking` / `HandTrackingManager`.
9. **Architectural Importance:** Medium-High; visual feedback loop for touchless and AR controls.

#### `app/components/MultiplayerModal.vue`
1. **Path:** `app/components/MultiplayerModal.vue`
2. **Purpose:** Online multiplayer lobby for room creation, matchmaking, code joining, and spectating.
3. **Responsibility:** Configures new rooms (time control, increment, preferred color, privacy), starts/cancels matchmaking, joins or spectates by 6-char room code, and lists live public rooms.
4. **Classes, Functions, or Components:** Vue SFC `MultiplayerModal`.
5. **Inputs & Outputs:** Props: `connectionStatus`, `connectionMessage`, `activeRoom`, `publicRooms`, `isSearching`. Emits `close`, `create-room`, `join-room`, `spectate-room`, `matchmaking`, `cancel-matchmaking`, `refresh-rooms`, `leave-room`.
6. **Dependencies:** `vue`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** UI frontend over `MultiplayerManager.ts`.
9. **Architectural Importance:** Medium-High; entry UI for Socket.io multiplayer.

#### `app/components/ProfileStatsModal.vue`
1. **Path:** `app/components/ProfileStatsModal.vue`
2. **Purpose:** Wizard profile, performance analytics, achievements, cosmetic wardrobe, and match history modal.
3. **Responsibility:** Displays XP level progress bar, daily challenge status, 8 KPI cards, SVG polyline ELO history chart color-coded by match outcome, 9-achievement grid, unlockable skin/scenario equipper, and recent match list showing active data source (`MongoDB` vs `Local`).
4. **Classes, Functions, or Components:** Vue SFC `ProfileStatsModal`.
5. **Inputs & Outputs:** Props: `user`, `stats`, `currentSkin`, `currentScenario`. Emits `close`, `equip-skin`, `equip-scenario`.
6. **Dependencies:** `vue`, `shared/chess/elo.ts`, `SettingsManager.ts`, `StatisticsManager.ts`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Renders `ComputedStatsSnapshot` from `StatisticsManager` and `/api/stats`.
9. **Architectural Importance:** Medium-High; complete visualization of cloud and local progression.

#### `app/components/TrainerModal.vue`
1. **Path:** `app/components/TrainerModal.vue`
2. **Purpose:** Tactical puzzle browser and filter modal.
3. **Responsibility:** Displays cumulative trainer score, streak, and completion count (`solved/16`), filters puzzles by category and difficulty, and launches random unsolved or specific selected puzzles.
4. **Classes, Functions, or Components:** Vue SFC `TrainerModal`.
5. **Inputs & Outputs:** Props from `useChessTrainer`; emits `close`, `select-puzzle`, `start-random`, `update-category`, `update-difficulty`.
6. **Dependencies:** `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** UI view for `useChessTrainer.ts`.
9. **Architectural Importance:** Medium; tactical training catalog UI.

#### `app/components/SettingsModal.vue`
1. **Path:** `app/components/SettingsModal.vue`
2. **Purpose:** Comprehensive graphics, aesthetics, audio, and gesture calibration dialog.
3. **Responsibility:** Exposes controls for 3D quality tier, animation speed, performance mode, GLSL hologram shader, reduced motion, board coordinates, auto-queen promotion, scenario, piece skin, weather, time of day, 90° piece orientation rotation, 3-channel audio mixer + voice narrator, 4 MediaPipe calibration sliders, and keyboard shortcut reference.
4. **Classes, Functions, or Components:** Vue SFC `SettingsModal`.
5. **Inputs & Outputs:** Prop: `settings`. Emits `close`, `update-settings`, `reset-defaults`, `rotate-pieces`.
6. **Dependencies:** `SettingsManager.ts`, `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Mutates `SettingsManager`, propagating live updates across Three.js, Audio, MediaPipe, and MongoDB Atlas.
9. **Architectural Importance:** Medium-High; central performance and accessibility control center.

#### `app/components/PromotionModal.vue`
1. **Path:** `app/components/PromotionModal.vue`
2. **Purpose:** Modal selector for pawn promotion piece choice.
3. **Responsibility:** Displays all 4 legal FIDE promotion choices (`Queen`, `Rook`, `Bishop`, `Knight`) with color-matched glyphs plus a cancel button.
4. **Classes, Functions, or Components:** Vue SFC `PromotionModal`.
5. **Inputs & Outputs:** Prop: `color`. Emits `select(piece)` and `cancel`.
6. **Dependencies:** `types.ts`.
7. **Consuming Modules:** `TableroJuego.vue`.
8. **Relationship with Other Files:** Triggered whenever `gameState.pendingPromotion` is populated by `GameManager`.
9. **Architectural Importance:** Medium; required for full FIDE underpromotion compliance.

---

### 10.7 Nitro Backend: Utilities and API Endpoints (`server/`)

#### `server/utils/db.ts`
1. **Path:** `server/utils/db.ts`
2. **Purpose:** Singleton Mongoose connection manager for MongoDB Atlas.
3. **Responsibility:** Opens, reuses, and automatically reconnects the Mongoose connection pool (`maxPoolSize: 10`, timeouts `8 s / 45 s`) while redacting URI credentials in error logs.
4. **Classes, Functions, or Components:** `ensureDbConnection(explicitUri?)`, `sanitizeDbError`, `attachConnectionListeners`.
5. **Inputs & Outputs:** Reads `MONGODB_URI`; returns `Promise<boolean>` reflecting live database availability.
6. **Dependencies:** `mongoose`.
7. **Consuming Modules:** `session.ts`, `register.js`, `login.js`, `google.post.ts`, `recover.post.ts`, `games/index.get.ts`, `games/index.post.ts`, `stats.get.ts`, `historial.js`.
8. **Relationship with Other Files:** Mandatory connection gate prior to querying `models.ts`.
9. **Architectural Importance:** Critical; ensures serverless stability and credential-safe logging.

#### `server/utils/models.ts`
1. **Path:** `server/utils/models.ts`
2. **Purpose:** Mongoose schema, validation, and index definitions.
3. **Responsibility:** Declares `UserSchema` (`usuarios`), `GameSchema` (`partidas`), `PuzzleAttemptSchema` (`puzzle_attempts`), their embedded sub-schemas, and indexes (including the partial unique index on `googleId`).
4. **Classes, Functions, or Components:** `UserModel`, `GameModel`, `PuzzleAttemptModel`.
5. **Inputs & Outputs:** Exports hot-reload-safe Mongoose model singletons (`mongoose.models.X || mongoose.model(...)`).
6. **Dependencies:** `mongoose`, `shared/chess/elo.ts`.
7. **Consuming Modules:** All database-backed API endpoints, `session.ts`, and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Defines physical MongoDB Atlas document contracts.
9. **Architectural Importance:** Critical; core persistence schema layer.

#### `server/utils/auth.ts`
1. **Path:** `server/utils/auth.ts`
2. **Purpose:** Cryptographic primitives, strict input validators, and user profile sanitizer.
3. **Responsibility:** Validates registration/login types (NoSQL injection defense), derives sanitized Google base usernames, hashes/verifies `bcrypt` passwords (12 rounds), signs/verifies `7d` session JWTs, computes SHA-256 recovery token digests, and projects safe `UserProfile` responses via `sanitizeUserProfile`.
4. **Classes, Functions, or Components:** `SESSION_COOKIE_NAME`, `normalizeEmail`, `isValidEmail`, `isValidUsername`, `buildGoogleUsernameBase`, `getJwtSecret`, `validateRegistrationInput`, `validateLoginInput`, `hashPassword`, `verifyPassword`, `signSessionToken`, `verifySessionToken`, `hashRecoveryToken`, `sanitizeUserProfile`.
5. **Inputs & Outputs:** Accepts raw request bodies, passwords, tokens, or Mongoose documents; outputs validated DTOs, hashes, JWTs, or sanitized `UserProfile` objects.
6. **Dependencies:** `node:crypto`, `bcryptjs`, `jsonwebtoken`, `shared/chess/elo.ts`, `shared/chess/types.ts`.
7. **Consuming Modules:** `googleAuth.ts`, `session.ts`, all `server/api/auth/*` routes, `games/index.post.ts`, `puzzles/attempt.post.ts`, `stats.get.ts`, and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Shared cryptographic backbone of the REST API.
9. **Architectural Importance:** Critical; enforces credential and session security invariants.

#### `server/utils/googleAuth.ts`
1. **Path:** `server/utils/googleAuth.ts`
2. **Purpose:** Self-contained cryptographic verifier for Google Identity Services ID tokens.
3. **Responsibility:** Fetches and caches Google's RSA public keys from Google's official JWKS endpoint respecting `Cache-Control`, enforces `RS256` + `kid` JWT headers, verifies RSA signatures, and validates `aud`, `iss`, `exp`, `email_verified === true`, `sub`, `email`, and `https://`-only `picture` URLs.
4. **Classes, Functions, or Components:** `GOOGLE_JWKS_URL`, `ALLOWED_GOOGLE_ISSUERS`, `validateGoogleTokenPayload`, `verifyGoogleIdToken`, plus `GoogleIdentityProfile`, `GooglePayloadValidationResult`, and `VerifyGoogleTokenOptions`.
5. **Inputs & Outputs:** Accepts `(idToken, expectedClientId, options?)`; returns `{ ok: true, profile }` or typed failure (`invalid_token | unverified_email | config_error`).
6. **Dependencies:** `node:crypto`, `jsonwebtoken`, `./auth.ts`.
7. **Consuming Modules:** `server/api/auth/google.post.ts` and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Verifies ID tokens acquired on the client by `AuthModal.vue`.
9. **Architectural Importance:** Critical; achieves full server-side RS256 verification without heavy third-party OAuth SDKs.

#### `server/utils/session.ts`
1. **Path:** `server/utils/session.ts`
2. **Purpose:** H3 cookie management, request authentication extraction, and rate-limit/authorization guards.
3. **Responsibility:** Extracts client IP (`x-forwarded-for`), enforces `enforceRateLimit`, sets and symmetrically deletes `HttpOnly` `hp_chess_session` cookies, reads `Bearer` or cookie tokens, and loads optional or mandatory authenticated `UserModel` instances.
4. **Classes, Functions, or Components:** `getClientIp`, `enforceRateLimit`, `setAuthSessionCookie`, `clearAuthSessionCookie`, `extractTokenFromEvent`, `getOptionalAuthUser`, `requireAuthUser`.
5. **Inputs & Outputs:** Accepts `H3Event`; writes `Set-Cookie` headers, returns Mongoose `User` documents, or throws HTTP `401 / 429 / 503` errors.
6. **Dependencies:** `h3`, `./auth.ts`, `./rateLimit.ts`, `./db.ts`, `./models.ts`.
7. **Consuming Modules:** All `server/api/auth/*`, `server/api/games/*`, `server/api/puzzles/attempt.post.ts`, and `server/api/stats.get.ts` handlers.
8. **Relationship with Other Files:** Bridges Nitro HTTP events with `auth.ts`, `rateLimit.ts`, and `models.ts`.
9. **Architectural Importance:** High; standardizes access control across every endpoint.

#### `server/utils/rateLimit.ts`
1. **Path:** `server/utils/rateLimit.ts`
2. **Purpose:** In-memory fixed-window request rate limiter.
3. **Responsibility:** Tracks request counts per composite key (`prefix:ip`) over millisecond windows and computes `retryAfterSeconds`.
4. **Classes, Functions, or Components:** `checkRateLimit(key, maxRequests, windowMs)` and `clearRateLimits()`.
5. **Inputs & Outputs:** Accepts bucket key and limits; returns `{ allowed, remaining, retryAfterSeconds }`.
6. **Dependencies:** None.
7. **Consuming Modules:** `server/utils/session.ts` and `tests/auth-stats.test.ts`.
8. **Relationship with Other Files:** Protects authentication and mutation endpoints against brute-force abuse.
9. **Architectural Importance:** Medium-High; first line of defense on API routes.

#### Authentication Endpoints (`server/api/auth/*`)
- **`server/api/auth/register.js` (`POST /api/auth/register`):** Local registration handler (`10/min` rate limit). Validates body with `validateRegistrationInput`, checks `email`/`username` uniqueness, hashes password with `bcrypt(12)`, creates `usuarios` record, sets `HttpOnly` session cookie, and returns `200` (or `400/405/409/429/500/503`).
- **`server/api/auth/login.js` (`POST /api/auth/login`):** Local login handler (`15/min` rate limit). Blocks NoSQL injection via `validateLoginInput`, queries `UserModel` with `.select('+password')`, rejects passwordless Google-only accounts, verifies `bcrypt.compare`, and issues JWT session.
- **`server/api/auth/google.post.ts` (`POST /api/auth/google`):** Google Sign-In and account-linking handler (`15/min` rate limit). Reads `googleClientId`, verifies RS256 ID token via `verifyGoogleIdToken`, resolves or links user in `usuarios` (handling `409` conflicts and `E11000` concurrency races), and issues JWT session.
- **`server/api/auth/logout.post.ts` (`POST /api/auth/logout`):** Sign-out handler invoking `clearAuthSessionCookie(event)`.
- **`server/api/auth/user.js` (`GET /api/auth/user`):** Protected handler (`requireAuthUser`) returning sanitized `UserProfile` and active `dailyChallenge`.
- **`server/api/auth/profile.put.ts` (`PUT /api/auth/profile`):** Protected handler (`requireAuthUser`, `30/min`) updating `user.preferencias` strictly through the 22-key `allowedKeys` whitelist.
- **`server/api/auth/recover.post.ts` (`POST /api/auth/recover`):** Dual-mode recovery handler (`6/min`) generating 1-hour SHA-256 recovery tokens (or reporting `status: 'unconfigured'` when `SMTP_*` is absent) and resetting passwords against valid `resetTokenHash` digests.

#### Match, Statistics, and Puzzle Endpoints (`server/api/games/*`, `puzzles/*`, `stats.get.ts`, `historial.js`, `puzzles.js`)
- **`server/api/games/index.get.ts` (`GET /api/games`):** Returns up to 50 matches sorted by `fecha: -1` (filtered to the authenticated user when `?mine=true`), or `{ status: 'offline', partidas: [] }` without MongoDB.
- **`server/api/games/index.post.ts` (`POST /api/games`):** Match persistence handler (`20/min`). Replays `pgn` in `ChessEngine` to verify real castling/promotions, updates user ELO (`AI_ELO_BY_PROFILE` or `opponentElo`), XP, level, streaks, 8 match achievements, cosmetic unlocks, and daily challenge on `UserModel`, and inserts into `GameModel`.
- **`server/api/stats.get.ts` (`GET /api/stats`):** Analytics handler joining the authenticated user document with their latest 100 `GameModel` records to compute wins/losses/draws, win rate %, average duration, and the last 20 ELO `timeline` points.
- **`server/api/historial.js` (`GET /api/historial`):** Lightweight compatibility endpoint returning the 20 most recent global `GameModel` documents.
- **`server/api/puzzles.js` (`GET /api/puzzles`):** Serves the full `VERIFIED_CHESS_PUZZLES` list filtered by `categoria` and `dificultad` (`?all=true`) or picks a random matching puzzle.
- **`server/api/puzzles/attempt.post.ts` (`POST /api/puzzles/attempt`):** Puzzle verification handler (`40/min`) replaying `movesUci` on `ChessEngine(puzzle.fen)` to confirm legality and solution/checkmate match, computing points, inserting into `PuzzleAttemptModel`, and updating XP, daily challenge, and `puzzle_solver_5` on `UserModel`.

---

### 10.8 Build, Asset, and Quality Scripts (`scripts/`)

#### `scripts/sync-assets.mjs`
1. **Path:** `scripts/sync-assets.mjs`
2. **Purpose:** Automated local binary synchronizer for Stockfish 18 WASM.
3. **Responsibility:** Copies `stockfish-18-lite-single.js` and `stockfish-18-lite-single.wasm` from `node_modules/stockfish/bin` to `public/stockfish/` whenever missing or size-mismatched.
4. **Classes, Functions, or Components:** `syncStockfish()`.
5. **Inputs & Outputs:** Reads `node_modules/stockfish/bin/*`; writes `public/stockfish/*`.
6. **Dependencies:** `node:fs`, `node:path`, `node:url`.
7. **Consuming Modules:** npm scripts `postinstall`, `dev`, `build`, `generate`, and `sync:assets`.
8. **Relationship with Other Files:** Supplies the engine binaries loaded by `AIManager.ts` and `ia-worker.js`.
9. **Architectural Importance:** High; keeps the 7.3 MB WASM binary out of Git while remaining 100% self-hosted.

#### `scripts/optimize-models.mjs`
1. **Path:** `scripts/optimize-models.mjs`
2. **Purpose:** STL-to-binary-glTF 2.0 (`.glb`) 3D mesh optimizer and LOD generator.
3. **Responsibility:** Parses all 6 Binary STL meshes, converts Z-up to Y-up, runs `O(N)` spatial grid decimation at High and LOD resolutions, computes area-weighted smooth vertex normals, and writes all 12 `.glb` and `.lod.glb` files.
4. **Classes, Functions, or Components:** `parseBinarySTL`, `decimateAndIndex`, `padTo4`, `buildGlbBuffer`.
5. **Inputs & Outputs:** Reads `public/models/*.stl` (83.21 MB); outputs `public/models/optimized/*.glb` (0.78 MB) and `*.lod.glb` (0.27 MB).
6. **Dependencies:** `node:fs`, `node:path`, `node:url`.
7. **Consuming Modules:** npm script `optimize:models`.
8. **Relationship with Other Files:** Outputs are verified by `tests/models-components.test.ts` and loaded by `ChessPieceManager.ts`.
9. **Architectural Importance:** High; cuts 3D download payload by over 99%.

#### `scripts/lint.mjs`
1. **Path:** `scripts/lint.mjs`
2. **Purpose:** Static TypeScript/JS syntax validator, Vue SFC compiler check, and basic security scanner.
3. **Responsibility:** Scans `app/`, `server/`, `shared/`, `scripts/`, `tests/`, `nuxt.config.ts`, and `server.js` (55 files), transforms TS/JS with `esbuild`, compiles `<script setup>` and `<template>` blocks of every `.vue` file with `@vue/compiler-sfc`, and flags `eval()`, `v-html`, or wildcard CORS `origin: '*'`.
4. **Classes, Functions, or Components:** `collectFiles`, `runSecurityChecks`, `lintVueFile`, `lintScriptFile`.
5. **Inputs & Outputs:** Reads source files; exits `0` when clean or `1` on syntax/compilation errors.
6. **Dependencies:** `node:fs`, `node:path`, `node:url`, `esbuild`, `@vue/compiler-sfc`.
7. **Consuming Modules:** npm scripts `lint` and `typecheck`.
8. **Relationship with Other Files:** Enforces syntax validity and baseline XSS hygiene across the repository.
9. **Architectural Importance:** Medium-High; zero-config static verification gate.

---

### 10.9 Automated Test Suites (`tests/`)

Executed via `npm test` (`node --test tests/*.test.ts` — **8 suites, 27 automated tests**):

1. **`tests/chess-engine.test.ts` (10 tests):** Covers legal/illegal moves, turn enforcement, Fool's Mate, stalemate, `O-O` and `O-O-O` castling, *en passant*, pawn promotion across all 4 piece types (`q, r, b, n`), threefold repetition, 50-move rule, insufficient material, `undo`, resignation, agreed draws, timeout, and ELO/XP/daily challenge calculations.
2. **`tests/auth-stats.test.ts` (5 tests):** Verifies NoSQL injection blocking, `bcrypt` hashing, JWT signing, SHA-256 recovery hashing, `sanitizeUserProfile` redaction (never exposing `password`, `googleId`, or `resetTokenHash`), Google ID token claim validation (`aud`, `iss`, `exp`, `email_verified`, `javascript:` avatar sanitization), conditional `UserModel` password requirement, **real RS256 cryptographic signature verification** using a generated 2048-bit RSA keypair (including forged signature and `HS256` algorithm-confusion rejection), `checkRateLimit`, and full `GameManager` + `StatisticsManager` progression.
3. **`tests/puzzles-ai.test.ts` (3 tests):** Iterates through all 16 `VERIFIED_CHESS_PUZZLES` validating FEN loading, ply legality, and exact checkmate in 1/2/3; tests `parseUciInfoLine` (including Black-turn sign inversion), `classifyMoveQuality`, `pickMoveForProfile` (defensive vs aggressive), and multi-move solving in `useChessTrainer` on *Morphy's Opera Game*.
4. **`tests/models-components.test.ts` (3 tests):** Parses all 12 `.glb` and `.lod.glb` assets with `THREE.GLTFLoader` asserting valid mesh, `> 100` vertices, matching normals, `>= 300` indices, and `> 95%` byte reduction; compiles every `.vue` component in `app/components/` with `@vue/compiler-sfc`; verifies cosmetic changes in `SettingsManager` never mutate `ChessEngine` FEN state.
5. **`tests/hand-tracking.test.ts` (2 tests):** Tests `classifyHandLandmarks` against synthetic 21-landmark poses for `FIST`, `POINTING`, `CANCEL`, and `OPEN_HAND`, and verifies `AdaptivePointFilter` deadzone and smoothing.
6. **`tests/multiplayer.test.ts` (2 tests):** Spins up live `createChessSocketServer` instances on ephemeral ports with real `socket.io-client` connections to test room creation/joining, read-only spectators, anti-cheat rejections (`SPECTATOR_READONLY`, `NOT_YOUR_TURN`, `ILLEGAL_MOVE`), synchronized Fool's Mate, automatic matchmaking, and agreed draws.
7. **`tests/api-e2e.test.ts` (1 end-to-end test — skipped cleanly if `.output/server/index.mjs` has not been built yet):** Spawns the compiled Nitro production server on port `3199` and probes HTTP security headers (including `COOP: same-origin-allow-popups`), `/api/puzzles?all=true`, `401` guard on `/api/auth/user`, NoSQL guard on `/api/auth/login`, `400` validation on `/api/auth/register`, `/api/auth/logout`, controlled `503` on unconfigured `/api/auth/google`, `/api/stats`, and `200 OK` static serving of `rey.glb`, `stockfish-18-lite-single.js`, and `menu-intro.mp3`.
8. **`tests/smoke.test.ts` (1 test):** Verifies `chess.js` readiness (20 opening moves) and on-disk presence of all 6 `.stl` models, 5 `.mp3` audio files, 2 Stockfish 18 binaries, and `.env.example`.

---

### 10.10 Multimedia, Web Workers, and Static Assets (`public/`)

*(All 18 3D `.stl`, `.glb`, and `.lod.glb` models and the 3 `.webp` backdrops are documented with exact metrics in Sections [2.4](#24-exact-compression-and-polygon-metrics) and [2.9](#29-master-table-of-3d-models-and-visual-resources)).*

| Asset in `public/` | Format | Exact Size | Verified Usage in the Application |
| :--- | :---: | ---: | :--- |
| `public/sounds/menu-intro.mp3` | MP3 Audio | 3,177,951 B (3.03 MB) | Main menu theme looped with fade-in/fade-out by `AudioManager.playMenuIntro()` while `MainMenuModal.vue` is open. |
| `public/sounds/capture.mp3` | MP3 Audio | 181,394 B (177.1 KB) | Preloaded sound effect triggered on standard and *en passant* captures (`playSfx('capture')`). |
| `public/sounds/gameover.mp3` | MP3 Audio | 70,080 B (68.4 KB) | Preloaded sound effect played upon checkmate, draw, resignation, or timeout (`playSfx('gameover')`). |
| `public/sounds/check.mp3` | MP3 Audio | 29,927 B (29.2 KB) | Preloaded alert played whenever a move places the opponent's king in check (`playSfx('check')`). |
| `public/sounds/move.mp3` | MP3 Audio | 11,040 B (10.8 KB) | Preloaded sound effect played on quiet piece moves (`playSfx('move')`). |
| `public/stockfish/stockfish-18-lite-single.js` | JS Worker | 21,429 B (20.9 KB) | Official Stockfish 18 JS loader synced by `scripts/sync-assets.mjs` and spawned as a `Worker` in `AIManager.ts`. |
| `public/stockfish/stockfish-18-lite-single.wasm` | WebAssembly | 7,295,411 B (6.96 MB) | Stockfish 18 Lite Single WASM UCI engine binary loaded by the JS worker above. |
| `public/ia-worker.js` | JS Worker | 483 B | Fallback bridge Web Worker calling `importScripts('/stockfish/stockfish-18-lite-single.js')` and reporting errors via `info string ERROR...`. |
| `public/favicon.ico` | ICO | 4,286 B (4.2 KB) | Standard site favicon served at the root URL. |
| `public/robots.txt` | Plain Text | 26 B | Allows full search crawler indexing (`User-Agent: *` / empty `Disallow:`). |

---

<a id="11-configuration-installation-testing-and-deployment"></a>

## 11. Configuration, Installation, Testing, and Deployment

### 11.1 Prerequisites

- **Node.js `>= 20.0.0`** (`v20 LTS` or `v22 / v24` recommended; required for native TypeScript execution in `node --test`, global `fetch`, and `AbortSignal.timeout`).
- **npm `>= 10.0.0`**.
- **Modern browser with WebGL 2.0 and WebAssembly support** (Chrome 110+, Edge 110+, Firefox 115+, Safari 16.4+).
- **Optional external services depending on enabled features:**
  - **MongoDB Atlas** cluster (free `M0` tier supported) or local `mongod` instance for accounts, cloud profiles, and global match history.
  - **Google Cloud Console** project with an *OAuth 2.0 Web Client ID* to enable *"Continue with Google"*.
  - **Webcam** (for MediaPipe hand tracking) or **Android device running Chrome + ARCore over HTTPS** (for WebXR `immersive-ar`).

### 11.2 Installation and `package.json` Scripts

```bash
# 1. Clone the official repository on the main branch
git clone -b main https://github.com/Alienangy2004/chess.git
cd chess

# 2. Install dependencies (automatically triggers postinstall: nuxt prepare + sync:assets)
npm install

# 3. Copy the environment template to your local .env file
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
```

#### Complete `package.json` Scripts Reference

| Script | Executed Command | Purpose and Usage |
| :--- | :--- | :--- |
| `npm run dev` | `node scripts/sync-assets.mjs && nuxt dev` | Syncs Stockfish 18 binaries and launches Nuxt 4 + Nitro API in HMR dev mode (`http://localhost:3000`). |
| `npm run server:socket` | `node server.js` | Launches the authoritative Express + Socket.io multiplayer server on `PORT_SOCKET` (`http://localhost:3001`). |
| `npm run build` | `node scripts/sync-assets.mjs && nuxt build` | Syncs Stockfish 18 and compiles the production client + Nitro server bundle into `.output/`. |
| `npm run generate` | `node scripts/sync-assets.mjs && nuxt generate` | Pre-renders static output when static generation is desired. |
| `npm run preview` | `nuxt preview` | Locally previews the compiled production build inside `.output/`. |
| `npm run postinstall` | `nuxt prepare && node scripts/sync-assets.mjs` | Automatic hook after `npm install`: generates `.nuxt/` types and syncs Stockfish 18 WASM files. |
| `npm run sync:assets` | `node scripts/sync-assets.mjs` | Manually synchronizes `public/stockfish/stockfish-18-lite-single.{js,wasm}`. |
| `npm run optimize:models` | `node scripts/optimize-models.mjs` | Recompiles all 6 `.stl` meshes into the 12 `.glb` and `.lod.glb` assets in `public/models/optimized/`. |
| `npm run lint` | `node scripts/lint.mjs` | Validates TS/JS syntax via `esbuild`, compiles all `.vue` SFCs, and audits security rules. |
| `npm run typecheck` | `nuxt prepare && node scripts/lint.mjs` | Regenerates Nuxt type declarations and executes the full static verification pass. |
| `npm test` | `node --test tests/*.test.ts` | Runs all 8 automated test suites (27 unit, Socket.io integration, and Nitro E2E tests). |

### 11.3 Environment Variables Configuration (`.env`) — Local vs Production

> [!CAUTION]
> **Credential Hygiene:** Never commit real `.env` secrets to Git, and never prefix `MONGODB_URI`, `JWT_SECRET`, or `SMTP_PASS` with `NUXT_PUBLIC_`. Only `NUXT_PUBLIC_*` variables are shipped to the browser bundle.

| Environment Variable | Scope | Required | Local Development Value (Fictional Example) | Production Value (Fictional Example) |
| :--- | :---: | :---: | :--- | :--- |
| `MONGODB_URI` | Server (Nitro + `server.js`) | Recommended *(required for accounts)* | `mongodb://127.0.0.1:27017/ajedrez_magico` *(or dev Atlas URI)* | `mongodb+srv://<db_user>:<db_password>@<cluster>.mongodb.net/ajedrez_magico?retryWrites=true&w=majority` |
| `JWT_SECRET` | Server (Nitro + `server.js`) | **Yes** (`>= 16` chars; `32+` recommended) | `dev_local_fictional_jwt_secret_minimum_32_chars` | Cryptographic random 64-char hex secret (`openssl rand -hex 32`) — **must match** across Vercel and `server.js`. |
| `NUXT_PUBLIC_GOOGLE_CLIENT_ID` | Public + Server | Optional *(enables Google button)* | `000000000000-example.apps.googleusercontent.com` | `000000000000-production.apps.googleusercontent.com` |
| `NUXT_PUBLIC_APP_URL` | Public + Server | **Yes** | `http://localhost:3000` | `https://your-production-domain.vercel.app` |
| `NUXT_PUBLIC_SOCKET_URL` | Public (Socket.io Client) | **Yes** | `http://localhost:3001` | `https://socket-your-domain.up.railway.app` *(HTTPS/WSS required)* |
| `PORT_SOCKET` | Server (`server.js`) | **Yes** (on `server.js`) | `3001` | Port injected by PaaS host (e.g., `3001` or `$PORT`) |
| `CORS_ORIGIN` | Server (`server.js`) | **Yes** (on `server.js`) | `http://localhost:3000` | `https://your-production-domain.vercel.app` *(comma-separated allowlist, no `*`)* |
| `SMTP_HOST` | Server (Nitro) | Optional | *(empty)* | `smtp.example-provider.com` |
| `SMTP_PORT` | Server (Nitro) | Optional | `587` | `587` (STARTTLS) or `465` (TLS) |
| `SMTP_USER` | Server (Nitro) | Optional | *(empty)* | `example_smtp_user` |
| `SMTP_PASS` | Server (Nitro) | Optional | *(empty)* | `<redacted_smtp_secret>` |
| `SMTP_FROM` | Server (Nitro) | Optional | `no-reply@ajedrez-magico.local` | `no-reply@your-domain.com` |

### 11.4 Step-by-Step MongoDB Atlas Setup

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas), create a project, and provision a cluster (e.g., free shared **M0** tier in the region closest to your Vercel deployment, such as `us-east-1`).
2. Under **Security → Database Access**, click **Add New Database User**:
   - Authentication Method: *Password*.
   - Create a dedicated application user with a high-entropy password (URL percent-encode special characters like `@`, `:`, `/`, or `%` when building the URI).
   - Minimum Privileges: **Built-in Role → Read and write to any database** (or a custom `readWrite` role scoped strictly to database `ajedrez_magico`).
3. Under **Security → Network Access**, click **Add IP Address**:
   - **Local Development:** Click *Add Current IP Address* to authorize your workstation IP.
   - **Vercel Serverless Production:** Because standard Vercel Serverless Functions use dynamic egress IPs unless *Vercel Static IPs* are enabled, authorize your static egress IPs or allow `0.0.0.0/0` paired strictly with high-entropy database credentials and mandatory TLS (`mongodb+srv://`).
4. Under **Deployment → Database → Connect → Drivers (Node.js)**, copy the connection string and explicitly include **`/ajedrez_magico`** before `?retryWrites=true&w=majority`.
5. On first connection, Mongoose automatically initializes the `usuarios`, `partidas`, and `puzzle_attempts` collections along with every declared index.

### 11.5 Google Cloud Console Setup for OAuth 2.0 (GIS)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Navigate to **APIs & Services → OAuth consent screen**:
   - Choose **External** user type (or *Internal* for private Workspace orgs).
   - Fill out application name (*Harry Potter 3D Chess*), support email, and keep only the default non-sensitive scopes (`email`, `profile`, `openid`).
   - While in *Testing* publishing status, list test accounts under *Test users*; click *Publish App* when ready for public sign-in.
3. Navigate to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - **Application type:** `Web application`.
   - **Authorized JavaScript origins:**
     - For local development, add **both** `http://localhost:3000` (and optionally `http://localhost` without port, as recommended by Google Identity Services to prevent popup postMessage mismatches across browsers).
     - For production, add your exact HTTPS domain without trailing slash: `https://your-production-domain.vercel.app`.
   - **Authorized redirect URIs:** Not required because the application uses the `gsi/client` popup ID Token flow rather than server redirect callbacks.
4. Copy the generated **Client ID** (`xxxx.apps.googleusercontent.com`) into `NUXT_PUBLIC_GOOGLE_CLIENT_ID` (both locally in `.env` and in Vercel Environment Variables). **Never place a Client Secret anywhere in the repository.**

### 11.6 Running in Development and Building for Production

#### Local Development (2 Terminals for Full Stack + Multiplayer)

```bash
# Terminal 1: Nuxt 4 Frontend + Nitro REST API (http://localhost:3000)
npm run dev

# Terminal 2: Authoritative Socket.io Multiplayer Server (http://localhost:3001)
npm run server:socket
```

#### Quality Verification and Production Build

```bash
# 1. Validate TypeScript syntax, compile all 13 Vue SFCs, and run security lint rules
npm run typecheck

# 2. Build production client + Nitro server (.output/public + .output/server/index.mjs)
npm run build

# 3. Run all 27 automated tests (including live E2E checks against .output/server/index.mjs)
npm test

# 4. Preview the production server locally
npm run preview
```

### 11.7 Deploying on Vercel and Companion WebSocket Hosting

Because **Vercel** runs Nuxt Nitro routes inside stateless **Serverless Functions** (ideal for all `/api/*` REST endpoints, Google Auth RS256 verification, and MongoDB Atlas, but incompatible with long-lived in-memory WebSocket processes), production deployment uses a clean two-service topology:

#### Step A — Deploy Nuxt 4 Frontend + Nitro API on Vercel
1. Import `https://github.com/Alienangy2004/chess` (`main` branch) into **Vercel**.
2. Vercel auto-detects the **Nuxt.js** framework preset:
   - **Build Command:** `npm run build` (executes `node scripts/sync-assets.mjs && nuxt build`, bundling Stockfish 18 WASM directly into Vercel's static CDN output).
   - **Output Directory:** `.output` (handled automatically by Nitro's Vercel preset).
   - **Node.js Version:** `20.x` or `22.x`.
3. Under **Project Settings → Environment Variables** in Vercel, configure for *Production* and *Preview*:
   - `MONGODB_URI` *(Sensitive)*
   - `JWT_SECRET` *(Sensitive — minimum 32 characters)*
   - `NUXT_PUBLIC_GOOGLE_CLIENT_ID`
   - `NUXT_PUBLIC_APP_URL` = `https://<your-project>.vercel.app`
   - `NUXT_PUBLIC_SOCKET_URL` = `https://<your-socket-host>`
   - *(Optional)* `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
4. Deploy and add the resulting Vercel HTTPS origin to **Authorized JavaScript origins** in Google Cloud Console.

#### Step B — Deploy Companion Socket.io Server `server.js` (Railway / Render / Fly.io / VPS)
1. Provision a persistent Node.js service from the same repository using start command `npm run server:socket` (`node server.js`) and healthcheck path `GET /health`.
2. Configure environment variables on the WebSocket host:
   - `PORT_SOCKET` (or platform-assigned port).
   - `CORS_ORIGIN` = `https://<your-project>.vercel.app` (no trailing slash; comma-separate custom domains if multiple).
   - `MONGODB_URI` = same MongoDB Atlas URI so finished online matches persist to `partidas`.
   - `JWT_SECRET` = **exact same secret** configured in Vercel so `io.use` verifies authenticated player JWTs.

### 11.8 Common Troubleshooting Guide

| Symptom / Error | Verified Root Cause | Resolution |
| :--- | :--- | :--- |
| *"Continue with Google"* button is hidden in `AuthModal.vue`. | `NUXT_PUBLIC_GOOGLE_CLIENT_ID` is empty or the server was not restarted after editing `.env`. | Set `NUXT_PUBLIC_GOOGLE_CLIENT_ID` in `.env` (or Vercel) and restart `npm run dev` / redeploy. |
| Google popup reports `origin_mismatch` or fails to return credentials to modal. | Current origin (`http://localhost:3000` or Vercel HTTPS URL) is missing from *Authorized JavaScript origins*, or a reverse proxy stripped `Cross-Origin-Opener-Policy: same-origin-allow-popups`. | Add exact origin in Google Cloud Console (allow 2–5 min propagation) and verify `COOP` header from `nuxt.config.ts`. |
| HTTP `503 Base de datos MongoDB no disponible` during login or registration. | Empty `MONGODB_URI`, invalid DB user credentials, or server IP blocked by Atlas *Network Access*. | Inspect server logs (`[db] No se pudo conectar a MongoDB:`), whitelist IP in Atlas, and URL-encode special password characters. |
| Multiplayer modal reports `Servidor Socket.io no disponible en http://localhost:3001`. | `server.js` is not running or `CORS_ORIGIN` omits the frontend origin. | Run `npm run server:socket` in a second terminal, probe `GET http://localhost:3001/health`, and verify `CORS_ORIGIN`. |
| AI displays `Fallback Táctico Local` instead of `Stockfish 18`. | `public/stockfish/stockfish-18-lite-single.wasm` is missing (gitignored directory). | Run `npm run sync:assets` to copy the WASM binaries from `node_modules/stockfish/bin/`. |
| MediaPipe hand camera or WebXR AR reports unavailable / denied. | App was opened over insecure `http://192.168.x.x` LAN IP instead of `HTTPS` or `http://localhost`, or browser camera permission is blocked. | Serve over **HTTPS** (default on Vercel) or `http://localhost:3000` and grant camera permission in browser site settings. |

---

<a id="12-security-audit"></a>

## 12. Security Audit

### 12.1 Security Controls Implemented and Verified in Code

1. **Secret Isolation:** `nuxt.config.ts` confines `mongodbUri`, `jwtSecret`, and `smtpPass` strictly inside private server-only `runtimeConfig`, exposing only `socketUrl`, `appUrl`, and `googleClientId` under `runtimeConfig.public`. `.gitignore` blocks `.env` and `.env.*`.
2. **Automatic Log Redaction (`server/utils/db.ts`):** `sanitizeDbError` strips `mongodb://`, `mongodb+srv://`, and `//user:pass@` substrings into `<redacted>` before printing connection errors.
3. **Cryptographic Token Validation & Algorithm-Confusion Defense:**
   - Google ID tokens are verified server-side (`server/utils/googleAuth.ts`) by asserting `header.alg === 'RS256'` and `header.kid` prior to running `jwt.verify` with `algorithms: ['RS256']` against RSA public keys fetched over HTTPS from Google's official JWKS endpoint, rejecting `HS256` tokens, expired tokens, mismatched `aud`/`iss`, and `email_verified !== true`.
   - Application session JWTs enforce a minimum `JWT_SECRET` length of `16` characters (`getJwtSecret` throws otherwise).
4. **Credential & User Data Protection:**
   - Passwords hashed via `bcryptjs` with **12 salt rounds** (`bcrypt.genSalt(12)`).
   - Password recovery tokens are never stored in plaintext: only their **SHA-256** digest (`hashRecoveryToken`) is persisted with a 1-hour TTL.
   - `UserSchema` marks `password`, `resetTokenHash`, and `resetTokenExpiresAt` as `select: false`, and every outbound user payload passes through `sanitizeUserProfile()`, projecting an explicit public whitelist (excluding `googleId` as well).
5. **Strict Input Validation & NoSQL Injection / XSS Defense:**
   - `validateLoginInput` and `validateRegistrationInput` enforce `typeof === 'string'` before touching Mongoose, defeating NoSQL query-operator injection (`{ "$ne": null }`).
   - All Mongoose schemas enforce `strict: true`.
   - `PUT /api/auth/profile` filters `preferencias` against a closed 22-key `Set`.
   - `validateGoogleTokenPayload` restricts `avatarUrl` to `/^https:\/\//i`, blocking `javascript:` and `data:` URI vectors (unit-tested in `tests/auth-stats.test.ts`).
   - `scripts/lint.mjs` statically scans all source files to forbid `eval()` and `v-html`.
6. **Secure Session Cookies & HTTP Hardening Headers:**
   - `hp_chess_session` cookie uses `httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`, and `path: '/'`, with symmetric attributes on `deleteCookie`.
   - Global headers in `nuxt.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(self), xr-spatial-tracking=(self), microphone=()`.
7. **Multi-Layer Rate Limiting & Explicit CORS Allowlists:**
   - Nitro per-IP `enforceRateLimit`: `6/min` on `/api/auth/recover`, `10/min` on `/api/auth/register`, `15/min` on `/api/auth/login` and `/api/auth/google`, `20/min` on `POST /api/games`, `30/min` on `PUT /api/auth/profile`, and `40/min` on `POST /api/puzzles/attempt`.
   - `server.js`: `app.disable('x-powered-by')`, `40` events per `5 s` per socket, `maxHttpBufferSize: 100 KB`, and dynamic `CORS_ORIGIN` validation that explicitly strips wildcard `'*'` entries.
8. **Server-Side Competitive Integrity:** `server.js` enforces roles, turns, clocks, and FIDE legality server-side, while `POST /api/games` and `POST /api/puzzles/attempt` replay PGN and UCI move sequences inside server-side `ChessEngine` instances before awarding special achievements or puzzle points.

### 12.2 Recommended MongoDB Atlas Access Policies

Because MongoDB Atlas access rules are configured in the cloud control plane outside the repository, data-tier hardening should follow:
- **Least Privilege:** Dedicated database user granted `readWrite` strictly on the `ajedrez_magico` database (never `atlasAdmin` or `dbAdminAnyDatabase`).
- **Encrypted Transport:** Mandatory `mongodb+srv://` TLS connections.
- **Network Access Restrictions:** Static egress IP allowlisting wherever supported by hosting providers, paired with periodic database password rotation.

### 12.3 Current Limitations and Future Hardening Recommendations

To separate currently implemented controls from recommended production scaling enhancements:

| Domain | Currently Implemented Control | Recommended Future Enhancement |
| :--- | :--- | :--- |
| **Rate-Limiter Backing Store** | Process-memory `Map` (`server/utils/rateLimit.ts`), effective per Node instance but isolated across serverless cold starts and lacking periodic expired-bucket eviction. | Migrate to a distributed TTL store (e.g., Upstash Redis / Vercel KV) and add periodic expired-key cleanup. |
| **Dual JWT Storage** | Primary `HttpOnly` cookie paired with a backup token in `localStorage['magical_chess_token']` to authenticate cross-origin handshakes against `server.js`. | Issue short-lived (`60 s`) single-use WebSocket handshake tickets via a REST endpoint so no long-lived JWT is stored in `localStorage`. |
| **Session Revocation** | Stateless `7d` JWT verified alongside live account existence (`UserModel.findById`). | Add a `sessionVersion` or `passwordChangedAt` field on `UserSchema` to immediately invalidate tokens issued prior to a password reset. |
| **Content-Security-Policy (CSP)** | Enforces `nosniff`, `X-Frame-Options`, `COOP`, `Referrer-Policy`, and `Permissions-Policy`, without an explicit `Content-Security-Policy` header. | Define a strict CSP allowing `'self'`, `'wasm-unsafe-eval'` (required for Stockfish/MediaPipe WASM), `https://accounts.google.com`, `https://fonts.googleapis.com`, `https://cdn.jsdelivr.net`, and `https://storage.googleapis.com`. |
| **`preferencias` Value Schemas** | `PUT /api/auth/profile` whitelists the 22 allowed keys without deep server-side value range checks (clamping runs client-side in `SettingsManager`). | Add server-side schema validation (e.g., Zod or typed validators) in `profile.put.ts` to enforce primitive types and payload bounds. |
| **Server-Side Online ELO Updates** | `server.js` persists the authoritative `Partida` document, while `usuarios` ELO updates occur when each client posts to `POST /api/games`. | Compute and persist ELO deltas for both authenticated seats atomically inside `server.js` `persistFinishedRoom()` keyed idempotently by `roomId`. |

---

<p align="right"><a href="#top">⬆️ Back to top</a></p>
