<a id="inicio"></a>

<div align="center">

<img src="public/castillo.webp" alt="Castillo de Hogwarts" width="160" />

# ⚡ Harry Potter 3D Chess
### *Ajedrez Mágico 3D Interactivo inspirado en Hogwarts*

<a href="#inicio">
  <img src="https://readme-typing-svg.demolab.com?font=Cinzel&weight=700&size=22&duration=3200&pause=900&color=D4AF37&center=true&vCenter=true&width=720&lines=%E2%99%9F%EF%B8%8F+Ajedrez+3D+con+Three.js+y+GSAP;%F0%9F%A4%96+Stockfish+18+local+(WASM)+con+5+personalidades;%F0%9F%96%90%EF%B8%8F+Control+por+gestos+con+MediaPipe;%F0%9F%8C%90+Multijugador+autoritativo+Socket.io;%F0%9F%94%90+Inicio+de+sesi%C3%B3n+con+Google+%2B+MongoDB+Atlas" alt="Características animadas" />
</a>

<p>
  <img src="https://img.shields.io/badge/Nuxt-4.4-00DC82?style=for-the-badge&logo=nuxt.js&logoColor=white" alt="Nuxt 4" />
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?style=for-the-badge&logo=vue.js&logoColor=white" alt="Vue 3" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js-0.184-000000?style=for-the-badge&logo=three.js&logoColor=white" alt="Three.js" />
</p>
<p>
  <img src="https://img.shields.io/badge/Stockfish-18_WASM-8B0000?style=for-the-badge&logo=lichess&logoColor=white" alt="Stockfish 18" />
  <img src="https://img.shields.io/badge/Socket.io-4.8-010101?style=for-the-badge&logo=socket.io&logoColor=white" alt="Socket.io" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Google-Sign--In-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Google Sign-In" />
</p>
<p>
  <img src="https://img.shields.io/badge/pruebas-27_pasando-success?style=flat-square&logo=checkmarx&logoColor=white" alt="27 pruebas" />
  <img src="https://img.shields.io/badge/modelos_3D-%E2%88%9299%25_peso-D4AF37?style=flat-square" alt="-99% peso" />
  <img src="https://img.shields.io/badge/puzzles-16_verificados-7F5AF0?style=flat-square" alt="16 puzzles" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/WebXR-AR-FF6F00?style=flat-square&logo=googlearcore&logoColor=white" alt="WebXR" />
  <img src="https://img.shields.io/github/last-commit/Alienangy2004/chess?style=flat-square&color=740001" alt="Último commit" />
</p>

<p>
  <a href="#guia-rapida"><b>🎮 Jugar</b></a> •
  <a href="#novedades"><b>✨ Novedades</b></a> •
  <a href="#arquitectura"><b>🏛️ Arquitectura</b></a> •
  <a href="#instalacion"><b>⚙️ Instalación</b></a> •
  <a href="#google"><b>🔐 Google</b></a> •
  <a href="#api"><b>📡 API</b></a> •
  <a href="#pruebas"><b>🧪 Pruebas</b></a>
</p>

</div>

---

<div align="center">

| 🧙‍♂️ **15** Managers | 🧩 **13** Componentes Vue | 🏰 **5** Escenarios | 🤖 **5** Perfiles IA | 🏆 **9** Logros | 🧪 **27** Pruebas |
| :---: | :---: | :---: | :---: | :---: | :---: |

</div>

Videojuego web de **Ajedrez en 3D** inspirado en las películas de *Harry Potter*, construido con **Nuxt 4, Vue 3, TypeScript, Three.js, GSAP, Stockfish 18 (WASM local), MediaPipe Hand Landmarker, WebXR AR, Socket.io, MongoDB Atlas y Google Identity Services**.

---

<a id="novedades"></a>

## ✨ Novedades de esta versión

> [!TIP]
> **🆕 Inicio de sesión con Google + MongoDB Atlas.** Ahora puedes entrar con tu cuenta de Google con un clic; el servidor verifica criptográficamente el token y crea o vincula tu perfil mágico en la nube.

| | Novedad | Detalle |
| :---: | :--- | :--- |
| 🔐 | **Google Sign-In (OAuth 2.0 / GIS)** | Botón oficial de Google en [AuthModal.vue](app/components/AuthModal.vue), verificación **RS256 + JWKS** en servidor ([googleAuth.ts](server/utils/googleAuth.ts)) sin dependencias extra. |
| 🔗 | **Vinculación automática de cuentas** | Si ya tenías cuenta con correo y contraseña, se enlaza con Google (`authProvider: both`). Nuevos usuarios reciben un nombre único generado automáticamente. |
| 🖼️ | **Avatar de Google** | Se guarda la foto de perfil (`avatarUrl`, solo `https://`) y el correo verificado (`emailVerified`). |
| ☁️ | **MongoDB Atlas robusto** | Reconexión automática, timeouts ajustados (`8 s` selección / `45 s` socket), pool de `10` conexiones y **ocultación de credenciales** en los logs. |
| 🛡️ | **Seguridad reforzada** | Rate limit `15/min` en `/api/auth/google`, índice único parcial en `googleId`, cookies con opciones simétricas al cerrar sesión y cabecera `COOP: same-origin-allow-popups`. |
| 🧪 | **+2 pruebas nuevas** | Validación de *claims* (`aud`, `iss`, `exp`, `email_verified`) y verificación criptográfica real con una clave JWK RSA. |
| 📖 | **Tutorial interactivo** | Guía del Aprendiz de 6 pasos, omitible y reabrible desde el menú. |
| 🎵 | **Tema musical del menú** | `menu-intro.mp3` con *fade-in* / *fade-out* al iniciar la partida. |

<details>
<summary><b>📜 Historial de versiones (clic para expandir)</b></summary>

<br/>

```mermaid
timeline
    title Evolución del proyecto
    section Fundamentos
        Tablero 3D : Primer commit con chess.js
                   : Tablero y piezas STL
    section Mejoras
        Ajedrez mejorado : Managers modulares
                         : README inicial
        Menú y progreso : Perfil, logros y puzzles
                        : Música de menú y errores
    section Experiencia
        Tutorial : Guía interactiva de 6 pasos
    section Nube
        MongoDB Atlas : Google Sign-In
                      : Vinculación de cuentas
```

</details>

---

## 📚 Tabla de Contenidos

<details open>
<summary><b>Mostrar / ocultar índice</b></summary>

1. [🎮 Guía Rápida para Jugadores](#guia-rapida)
2. [🗺️ Mapa de Funcionalidades](#mapa)
3. [🎬 Experiencia Cinematográfica, Tutorial y Audio](#experiencia)
4. [🏆 Progresión: ELO, XP, Logros y Desbloqueos](#progresion)
5. [🏛️ Arquitectura Modular](#arquitectura)
6. [🧰 Stack Tecnológico](#stack)
7. [⚙️ Instalación y Requisitos](#instalacion)
8. [🔑 Variables de Entorno](#variables)
9. [☁️ Configuración de MongoDB Atlas / Local](#mongodb)
10. [🔐 Inicio de Sesión con Google](#google)
11. [🚀 Ejecución del Frontend y Servidor Socket.io](#ejecucion)
12. [🤖 Motor Stockfish 18 Local y Entrenador](#stockfish)
13. [🖐️ Control por Gestos con MediaPipe](#gestos)
14. [🥽 Realidad Aumentada (WebXR)](#webxr)
15. [📦 Optimización 3D (STL → GLB + LOD)](#optimizacion)
16. [🛡️ Seguridad Implementada](#seguridad)
17. [📡 Referencia de API REST y Socket.io](#api)
18. [🧪 Scripts y Pruebas Automatizadas](#pruebas)
19. [🌍 Despliegue en Producción](#despliegue)

</details>

---

<a id="guia-rapida"></a>

## 🎮 1. Guía Rápida para Jugadores

### 🪄 Flujo del jugador

```mermaid
flowchart LR
    A(["🌟 Primera visita"]) --> B["📖 Tutorial del Aprendiz<br/>6 pasos"]
    B -->|Completar u Omitir| C{"🏰 Menú Principal<br/>de Hogwarts"}
    C --> L["🔐 Iniciar sesión<br/>Correo o Google"]
    L --> C
    C --> D["🦁 Duelo vs<br/>Stockfish 18"]
    C --> E["🦅 Multijugador<br/>Online"]
    C --> F["🐍 Entrenador<br/>y Puzzles"]
    C --> G["🦡 Duelo Local<br/>2 Magos"]
    D & E & F & G --> H(["✨ Transición Lumos<br/>→ Tablero 3D"])
    H --> I["📊 Análisis, ELO,<br/>XP y Logros"]
```

### 🏠 Modos de juego (las 4 Casas)

<table>
  <tr>
    <td align="center" width="25%"><h3>🦁</h3><b>Duelo vs Stockfish 18</b><br/><sub>5 personalidades reales (<code>Principiante</code>, <code>Defensivo</code>, <code>Agresivo</code>, <code>Equilibrado</code>, <code>Experto</code>) y elección de color.</sub></td>
    <td align="center" width="25%"><h3>🦅</h3><b>Multijugador Online</b><br/><sub>Salas públicas o privadas con código de 6 caracteres, emparejamiento automático y modo espectador.</sub></td>
    <td align="center" width="25%"><h3>🐍</h3><b>Entrenador y Puzzles</b><br/><sub>16 problemas verificados (Mate en 1, 2 y 3, Tácticas y Finales) con pistas 3D y puntuación.</sub></td>
    <td align="center" width="25%"><h3>🦡</h3><b>Duelo Local</b><br/><sub>Partida presencial entre 2 magos en el mismo tablero 3D.</sub></td>
  </tr>
</table>

### ⌨️ Controles de Ratón, Táctil y Teclado

| Control | Acción |
| :--- | :--- |
| 🖱️ **Clic / Toque en pieza** | Selecciona pieza (verde), destinos legales (azul) y capturas (anillo naranja) |
| 🖱️ **Arrastrar / 1 dedo** | Orbita la cámara 3D sin seleccionar piezas por accidente |
| 🖱️ **Rueda / 2 dedos** | Acerca o aleja el zoom |
| <kbd>1</kbd> – <kbd>6</kbd> | Cámaras: `Clásica`, `Superior`, `Cinematográfica`, `Lateral`, `Libre`, `Seguir Pieza` |
| <kbd>R</kbd> / <kbd>F</kbd> | Restaurar cámara / Voltear perspectiva |
| <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> / <kbd>+</kbd> <kbd>-</kbd> | Orbitar cámara / Zoom |
| <kbd>Z</kbd> / <kbd>H</kbd> | Deshacer jugada / Pista visual 3D de Stockfish 18 |
| <kbd>M</kbd> / <kbd>Esc</kbd> | Silenciar audio / Limpiar selección o abrir Menú |

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="mapa"></a>

## 🗺️ 2. Mapa de Funcionalidades

```mermaid
mindmap
  root(("⚡ HP 3D Chess"))
    Juego
      Reglas FIDE con chess.js
      6 cámaras GSAP
      Coronación y enroque animados
      Relojes y controles de tiempo
    IA
      Stockfish 18 WASM local
      5 personalidades UCI
      Análisis en vivo y flecha 3D
      Revisión post-partida
    Interacción
      Ratón, teclado y táctil
      Gestos MediaPipe 21 puntos
      Realidad Aumentada WebXR
    Online
      Socket.io autoritativo
      Salas y matchmaking
      Espectadores y reconexión
    Cuenta
      Correo y contraseña
      Google Sign-In
      MongoDB Atlas
      ELO, XP y logros
    Ambiente
      5 escenarios de Hogwarts
      5 climas mágicos
      Música, SFX y narrador
```

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="experiencia"></a>

## 🎬 3. Experiencia Cinematográfica, Tutorial y Audio

<div align="center">

| <img src="public/gran_comedor.webp" alt="Gran Comedor" width="220" /> | <img src="public/castillo.webp" alt="Castillo" width="220" /> | <img src="public/casa_de_hagrid.webp" alt="Casa de Hagrid" width="220" /> |
| :---: | :---: | :---: |
| **Gran Comedor** | **Castillo de Hogwarts** | **Casa de Hagrid** |

</div>

<details>
<summary><b>🏰 Menú estilo películas de Harry Potter</b></summary>

<br/>

- Implementado en [MainMenuModal.vue](app/components/MainMenuModal.vue).
- Tipografía de fantasía (`Cinzel Decorative`, `Cinzel`, `Crimson Text`), escudo dorado, filigranas en las 4 esquinas y fondo con zoom lento *Ken Burns*.
- Lienzo `<canvas>` de partículas mágicas flotantes + **estela dorada de varita** que sigue al puntero.
- **Transiciones mágicas** ([TableroJuego.vue](app/components/TableroJuego.vue)): `<Transition name="hogwarts-portal">` para el menú, `<Transition name="spell-modal">` para modales y velo dorado *Lumos* con arpegio de celesta al iniciar cada duelo.

</details>

<details>
<summary><b>📖 Tutorial Interactivo del Aprendiz</b></summary>

<br/>

- Implementado en [TutorialModal.vue](app/components/TutorialModal.vue): 6 pasos ilustrados.
- Navegación con **Anterior / Siguiente** o <kbd>←</kbd> / <kbd>→</kbd>; omitir con **Omitir Tutorial** o <kbd>Esc</kbd>.
- Se muestra automáticamente la primera vez (`localStorage` → `hp_chess_tutorial_seen_v1`) y se reabre desde **`📖 Ver Tutorial`**.

</details>

<details>
<summary><b>🎵 Sistema de Audio</b></summary>

<br/>

Implementado en [AudioManager.ts](app/core/AudioManager.ts):

```mermaid
stateDiagram-v2
    [*] --> MenuIntro: Abrir app
    MenuIntro: 🎵 menu-intro.mp3 (bucle + fade-in)
    MenuIntro --> Partida: Iniciar duelo (fade-out → reset a 0)
    Partida: ♟️ SFX + música ambiental + narrador es-MX
    Partida --> MenuIntro: Volver al menú
    Partida --> Silencio: Tecla M
    Silencio --> Partida: Tecla M
```

- **Efectos reales:** `move.mp3`, `capture.mp3`, `check.mp3`, `gameover.mp3`.
- **Síntesis Web Audio API:** selección, enroque, promoción, logro y transición *Lumos*.
- **Música ambiental** adaptada a cada escenario, **narrador por voz** (`es-MX`) y volumen independiente por canal.

</details>

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="progresion"></a>

## 🏆 4. Progresión: ELO, XP, Logros y Desbloqueos

Cada partida guardada recalcula **ELO**, **XP**, **nivel**, **rachas** y **logros** en el servidor ([elo.ts](shared/chess/elo.ts)). Además existe un **Reto Diario** rotativo con recompensa de XP.

| Logro | Nombre | XP | Desbloquea |
| :---: | :--- | ---: | :--- |
| 🏆 | Primera Victoria Mágica | 100 | 🌲 Escenario *Bosque Prohibido* |
| 👑 | Artista del Jaque Mate | 150 | 🦁 Skin *Rubí de Gryffindor* |
| 🏰 | Guardián del Enroque | 75 | — |
| ✨ | Ascensión del Peón | 120 | ⚫ Skin *Obsidiana y Oro* |
| 🔥 | Racha de Fénix (3) | 200 | 🐍 Escenario *Cámara de los Secretos* |
| 🧩 | Mente de Ravenclaw | 180 | 💚 Skin *Esmeralda de Slytherin* |
| 🤖 | Vencedor de Stockfish | 300 | ♟️ *Sala de Ajedrez Mágico* + 🔮 Skin *Holograma Arcano* |
| 🌐 | Duelista del Ministerio | 160 | — |
| 📜 | Veterano del Tablero | 250 | — |

```mermaid
xychart-beta
    title "XP otorgada por logro"
    x-axis ["Victoria", "Mate", "Enroque", "Peón", "Racha", "Ravenclaw", "Stockfish", "Online", "Veterano"]
    y-axis "XP" 0 --> 320
    bar [100, 150, 75, 120, 200, 180, 300, 160, 250]
```

<details>
<summary><b>🏰 Escenarios, climas y skins disponibles</b></summary>

<br/>

| Escenarios | Climas | Skins de piezas |
| :--- | :--- | :--- |
| 🍽️ Gran Comedor *(inicial)* | ❄️ Nieve | 🤍 Marfil Imperial *(inicial)* |
| ✨ Clásico Mágico *(inicial)* | 🌧️ Lluvia | ⚫ Obsidiana y Oro |
| 🌲 Bosque Prohibido | 🔥 Brasas | 💚 Esmeralda de Slytherin |
| 🐍 Cámara de los Secretos | 🌟 Luciérnagas | ❤️ Rubí de Gryffindor |
| ♟️ Sala de Ajedrez Mágico | ☀️ Despejado | 🔮 Holograma Arcano (shader Fresnel) |

</details>

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="arquitectura"></a>

## 🏛️ 5. Arquitectura Modular

El sistema separa entrada, reglas, escena 3D, IA, red y persistencia sin dependencias circulares:

```mermaid
flowchart TD
    subgraph UI["🧩 Capa de Interfaz (13 Componentes Vue)"]
        Menu["MainMenuModal + TutorialModal<br/>Intro MP3 + Transiciones Lumos"]
        HUD["GameHudTopBar + ScoresheetPanel<br/>AnalysisPanel + HandTrackingHud"]
        Modals["AuthModal (Correo + Google) + MultiplayerModal<br/>TrainerModal + ProfileStatsModal<br/>SettingsModal + PromotionModal"]
    end

    subgraph Core["🧠 Coordinación y Reglas"]
        GM["GameManager"]
        Engine["ChessEngine (shared/chess/)<br/>Fuente única de verdad chess.js"]
        AI["AIManager<br/>Stockfish 18 WASM Worker"]
        Audio["AudioManager"]
        Auth["AuthenticationManager<br/>Sesión + loginWithGoogle"]
        Settings["SettingsManager + ErrorManager"]
    end

    subgraph Scene3D["🎨 3D, Visión y AR"]
        Scene["ThreeSceneManager<br/>5 Escenarios + Clima + Calidad"]
        Board["ChessBoardManager + ChessPieceManager<br/>GLB/LOD + Materiales Compartidos"]
        Anim["AnimationManager + CameraController"]
        XR["HandTrackingManager (MediaPipe)<br/>ARManager (WebXR)"]
    end

    subgraph Backend["🔒 Backend Seguro y Tiempo Real"]
        Nitro["Nuxt Nitro API (/api/*)<br/>bcrypt + JWT HttpOnly + Rate Limit"]
        GAuth["googleAuth.ts<br/>RS256 + JWKS de Google"]
        Socket["server.js (Express + Socket.io)<br/>Validación ChessEngine + Relojes"]
        Mongo[("☁️ MongoDB Atlas<br/>usuarios, partidas, puzzle_attempts")]
    end

    Google(["🌐 Google Identity Services"])

    UI --> GM
    UI --> Auth
    GM <--> Engine
    GM <--> AI
    GM --> Audio
    GM --> Scene3D
    Auth <--> Nitro
    GM <--> Socket
    Modals -. botón GIS .-> Google
    Nitro --> GAuth
    GAuth -. claves públicas .-> Google
    Nitro --> Mongo
    Socket --> Mongo
    Socket <--> Engine
```

<details>
<summary><b>📁 Estructura de Directorios (clic para expandir)</b></summary>

<br/>

```text
ajedrez/
├── shared/chess/
│   ├── types.ts                     # Tipos compartidos frontend/backend (UserProfile con authProvider/avatarUrl)
│   ├── ChessEngine.ts               # Motor lógico oficial (chess.js)
│   ├── elo.ts                       # ELO, niveles XP, logros, desbloqueos y reto diario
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
│   │   ├── AuthenticationManager.ts # Sesiones reales + 🆕 loginWithGoogle()
│   │   ├── StatisticsManager.ts     # Estadísticas, historial, logros y desbloqueos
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
│       └── AuthModal.vue            # Login, registro, recuperación + 🆕 botón de Google
├── public/
│   ├── models/                      # Modelos STL originales (fallback)
│   ├── models/optimized/            # Modelos GLB High + LOD (-99% peso)
│   ├── sounds/                      # menu-intro, move, capture, check, gameover (.mp3)
│   ├── stockfish/                   # Stockfish 18 local (generado por npm run sync:assets)
│   └── ia-worker.js                 # Worker compatible con Stockfish 18 local
├── server/
│   ├── utils/
│   │   ├── db.ts                    # 🆕 Conexión Atlas resiliente + logs sin credenciales
│   │   ├── models.ts                # 🆕 Esquemas con googleId, authProvider, avatarUrl
│   │   ├── auth.ts                  # Validación, JWT, perfil saneado y nombres Google
│   │   ├── googleAuth.ts            # 🆕 Verificación RS256 de ID tokens de Google (JWKS)
│   │   ├── session.ts               # Cookies HttpOnly simétricas + rate limit
│   │   └── rateLimit.ts             # Limitador en memoria por IP / clave
│   └── api/                         # Endpoints Nitro REST (auth, google, games, stats, puzzles)
├── server.js                        # Servidor autoritativo Express + Socket.io
├── scripts/                         # sync-assets.mjs, optimize-models.mjs, lint.mjs
└── tests/                           # 8 suites automatizadas (27 pruebas con node --test)
```

</details>

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="stack"></a>

## 🧰 6. Stack Tecnológico

<div align="center">

<img src="https://skillicons.dev/icons?i=nuxtjs,vue,ts,threejs,nodejs,express,mongodb,gcp,vercel&theme=dark" alt="Stack" />

</div>

| Capa | Tecnologías |
| :--- | :--- |
| 🌐 **Framework Web** | Nuxt 4 (`^4.4.4`), Vue 3 (`^3.5.33`), TypeScript |
| 🎨 **Gráficos 3D y Animación** | Three.js (`^0.184.0`), GSAP (`^3.15.0`), shaders GLSL |
| ♟️ **Reglas e IA** | `chess.js` (`^1.4.0`), `stockfish` (`^18.0.8` Lite Single WASM local) |
| 🖐️ **Visión Artificial y AR** | `@mediapipe/tasks-vision` (`^0.10.18`), WebXR Device API (`immersive-ar`) |
| ⚡ **Multijugador Tiempo Real** | Express 5, Socket.io (`^4.8.3`), `socket.io-client` |
| 🗄️ **Backend y Base de Datos** | Nuxt Nitro, MongoDB Atlas + Mongoose (`^9.7.0`), `bcryptjs`, `jsonwebtoken` |
| 🔐 **Identidad** | Google Identity Services (GIS), verificación RS256 con `node:crypto` + `jsonwebtoken` |

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="instalacion"></a>

## ⚙️ 7. Instalación y Requisitos

### ✅ Requisitos previos

- [x] **Node.js `v20+`** (probado en `v24.13.1`, incluye `node --test` nativo)
- [x] **npm `v10+`**
- [ ] **MongoDB Atlas** o local *(necesario para cuentas, historial en nube y estadísticas; invitado/local/IA/puzzles funcionan sin BD)*
- [ ] **Google Client ID** *(opcional, solo para el botón “Continuar con Google”)*
- [ ] **Cámara web** *(opcional, solo para gestos con MediaPipe)*

### ⚡ Instalación rápida

```bash
git clone https://github.com/Alienangy2004/chess.git
cd chess
npm install
cp .env.example .env      # en Windows PowerShell: Copy-Item .env.example .env
npm run sync:assets
```

> [!NOTE]
> `npm run sync:assets` (ejecutado automáticamente en `postinstall`, `dev` y `build`) copia `stockfish-18-lite-single.js` y `.wasm` desde `node_modules/stockfish/bin/` hacia `public/stockfish/`.

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="variables"></a>

## 🔑 8. Variables de Entorno

Copia `.env.example` como `.env` y completa tus credenciales:

```env
# --- Base de datos MongoDB Atlas / Local ---
# Local: mongodb://127.0.0.1:27017/ajedrez_magico
# Atlas: mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/ajedrez_magico?retryWrites=true&w=majority
MONGODB_URI=

# --- Seguridad y Autenticación JWT (mínimo 32 caracteres en producción) ---
JWT_SECRET=

# --- 🆕 Google Identity Services (OAuth 2.0 / Sign-In con Google) ---
NUXT_PUBLIC_GOOGLE_CLIENT_ID=

# --- Servidor Multijugador Socket.io ---
PORT_SOCKET=3001
CORS_ORIGIN=http://localhost:3000

# --- Frontend (runtimeConfig público) ---
NUXT_PUBLIC_SOCKET_URL=http://localhost:3001
NUXT_PUBLIC_APP_URL=http://localhost:3000

# --- Recuperación de contraseña por correo (opcional) ---
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=no-reply@ajedrez-magico.local
```

| Variable | Obligatoria | Ámbito | Descripción |
| :--- | :---: | :---: | :--- |
| `MONGODB_URI` | ⚠️ Para cuentas | 🔒 Servidor | Cadena de conexión Atlas o local |
| `JWT_SECRET` | ✅ | 🔒 Servidor | Firma de sesiones (≥ 32 caracteres) |
| `NUXT_PUBLIC_GOOGLE_CLIENT_ID` | ➖ Opcional | 🌐 Público | Client ID web de Google; si está vacío, el botón se oculta |
| `PORT_SOCKET` / `CORS_ORIGIN` | ✅ | 🔒 Servidor | Puerto y orígenes permitidos de Socket.io |
| `NUXT_PUBLIC_SOCKET_URL` / `NUXT_PUBLIC_APP_URL` | ✅ | 🌐 Público | URLs del frontend y del socket |
| `SMTP_*` | ➖ Opcional | 🔒 Servidor | Envío real de recuperación de contraseña |

> [!CAUTION]
> **Nunca subas `.env` al repositorio.** Los secretos del servidor jamás se exponen al cliente: `nuxt.config.ts` separa `runtimeConfig` privado de `runtimeConfig.public`. El Client ID de Google es público por diseño (no es un secreto).

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="mongodb"></a>

## ☁️ 9. Configuración de MongoDB Atlas / Local

<details open>
<summary><b>☁️ MongoDB Atlas (recomendado)</b></summary>

<br/>

1. Crea un clúster gratuito (M0) en [MongoDB Atlas](https://www.mongodb.com/atlas).
2. En **Database Access**, crea un usuario con permisos de lectura/escritura.
3. En **Network Access**, autoriza tu IP (o `0.0.0.0/0` solo para pruebas).
4. Copia la cadena `mongodb+srv://...` en `MONGODB_URI` añadiendo el nombre de la base (`/ajedrez_magico`).

</details>

<details>
<summary><b>💻 MongoDB Local</b></summary>

<br/>

Inicia `mongod` en el puerto `27017` y usa `MONGODB_URI=mongodb://127.0.0.1:27017/ajedrez_magico`.

</details>

### 🔄 Ciclo de conexión resiliente ([db.ts](server/utils/db.ts))

```mermaid
stateDiagram-v2
    [*] --> SinURI: MONGODB_URI vacío
    SinURI --> [*]: Modo invitado / local
    [*] --> Conectando: ensureDbConnection()
    Conectando --> Conectado: OK (timeout 8 s)
    Conectando --> Fallo: Error
    Fallo --> Conectando: Siguiente petición reintenta
    Conectado --> Desconectado: evento disconnected / error
    Desconectado --> Conectando: Promesa limpiada → reconexión
```

| Parámetro | Valor |
| :--- | :--- |
| `serverSelectionTimeoutMS` | `8000` |
| `socketTimeoutMS` | `45000` |
| `maxPoolSize` | `10` |
| Logs | Credenciales `mongodb+srv://user:pass@` reemplazadas por `<redacted>` |

Las colecciones (`usuarios`, `partidas`, `puzzle_attempts`) e índices (incluido el **índice único parcial de `googleId`**) se crean automáticamente desde [models.ts](server/utils/models.ts).

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="google"></a>

## 🔐 10. Inicio de Sesión con Google

### 🛠️ Configuración en Google Cloud Console

1. Abre [Google Cloud Console → APIs y servicios → Credenciales](https://console.cloud.google.com/apis/credentials).
2. Configura la **Pantalla de consentimiento OAuth** (tipo *Externo*).
3. Crea un **ID de cliente OAuth** de tipo **Aplicación web**.
4. En **Orígenes de JavaScript autorizados** agrega `http://localhost:3000` y tu dominio HTTPS de producción.
5. Copia el Client ID en `NUXT_PUBLIC_GOOGLE_CLIENT_ID` y reinicia `npm run dev`.

> [!IMPORTANT]
> No se necesita *Client Secret*: el flujo usa **ID tokens** de Google Identity Services que el servidor verifica con las claves públicas oficiales de Google.

### 🔁 Flujo completo de autenticación

```mermaid
sequenceDiagram
    autonumber
    actor U as 🧙 Jugador
    participant M as AuthModal.vue
    participant G as Google Identity Services
    participant A as AuthenticationManager
    participant S as POST /api/auth/google
    participant K as JWKS de Google
    participant DB as MongoDB Atlas

    U->>M: Clic en "Continuar con Google"
    M->>G: Carga gsi/client y abre popup
    G-->>M: credential (ID token JWT RS256)
    M->>A: loginWithGoogle(credential)
    A->>S: { credential }
    S->>S: Rate limit (15 / min) y validación de formato
    S->>K: Obtener claves públicas (caché según Cache-Control)
    K-->>S: Claves RSA (kid)
    S->>S: Verificar firma RS256 + aud + iss + exp + email_verified
    alt googleId existente
        S->>DB: findOne({ googleId })
    else correo ya registrado
        S->>DB: Vincular googleId → authProvider "both"
    else usuario nuevo
        S->>DB: create({ username único, googleId, avatarUrl })
    end
    DB-->>S: Usuario
    S-->>A: Cookie HttpOnly + perfil saneado
    A-->>U: ✨ ¡Bienvenido a Hogwarts!
```

### 🔗 Estados del proveedor de autenticación

```mermaid
stateDiagram-v2
    [*] --> local: Registro con correo y contraseña
    [*] --> google: Primer acceso con Google
    local --> both: Inicia sesión con Google (mismo correo)
    google --> both: Recupera / establece contraseña
    both --> both: Puede entrar por ambos métodos
```

<details>
<summary><b>🔍 Validaciones aplicadas al ID token</b></summary>

<br/>

| # | Comprobación | Resultado si falla |
| :---: | :--- | :---: |
| 1 | Formato JWT de 3 segmentos y ≤ 4096 caracteres | `400` / `401` |
| 2 | Cabecera `alg: RS256` con `kid` | `401` |
| 3 | Firma contra la clave JWK oficial de Google (refresco si Google rota claves) | `401` |
| 4 | `aud` igual al Client ID configurado | `401` |
| 5 | `iss` ∈ `accounts.google.com` / `https://accounts.google.com` | `401` |
| 6 | `exp` no vencido | `401` |
| 7 | `email_verified === true` | `403` |
| 8 | `sub` y correo válidos; avatar solo `https://` | `401` |
| — | Client ID no configurado en el servidor | `503` |
| — | `googleId` distinto ya vinculado a ese correo | `409` |

</details>

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="ejecucion"></a>

## 🚀 11. Ejecución del Frontend y Servidor Socket.io

<table>
<tr>
<th>🖥️ Terminal 1 — Nuxt 4 + Nitro API</th>
<th>⚡ Terminal 2 — Socket.io autoritativo</th>
</tr>
<tr>
<td>

```bash
npm run dev
# http://localhost:3000
```

</td>
<td>

```bash
npm run server:socket
# http://localhost:3001
```

</td>
</tr>
</table>

Estado de salud del servidor multijugador: `GET http://localhost:3001/health`.

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="stockfish"></a>

## 🤖 12. Motor Stockfish 18 Local y Entrenador

- **Motor local WASM:** `stockfish-18-lite-single.js` + `.wasm` en un Web Worker dedicado, sin COOP/COEP ni CDNs externos.

```mermaid
xychart-beta
    title "ELO aproximado por personalidad de Stockfish 18"
    x-axis ["Principiante", "Defensivo", "Agresivo", "Equilibrado", "Experto"]
    y-axis "ELO" 0 --> 2700
    bar [950, 1450, 1550, 1850, 2500]
    line [950, 1450, 1550, 1850, 2500]
```

| Perfil | ELO | Configuración UCI |
| :--- | :---: | :--- |
| 🐣 `Principiante` | ~950 | `Skill Level 0`, `MultiPV 4`, profundidad 5 |
| 🛡️ `Defensivo` | ~1450 | Prioriza enroque y estructura sólida |
| ⚔️ `Agresivo` | ~1550 | Favorece jaques, capturas e iniciativa |
| ⚖️ `Equilibrado` | ~1850 | `Skill Level 15`, profundidad 13 |
| 🧠 `Experto` | ~2500 | Fuerza máxima sin limitación |

**Análisis y Entrenador:** barra de ventaja en vivo, 3 variantes principales, flecha 3D de mejor jugada y revisión post-partida (precisión %, brillantes, mejores, buenas, imprecisiones, errores y errores graves).

```mermaid
pie showData
    title 16 puzzles verificados por categoría
    "Mate en 1" : 5
    "Mate en 2" : 5
    "Mate en 3" : 3
    "Tácticas" : 2
    "Finales" : 1
```

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="gestos"></a>

## 🖐️ 13. Control por Gestos con MediaPipe

Implementado en [HandTrackingManager.ts](app/core/HandTrackingManager.ts) y [useHandTracking.ts](app/composables/useHandTracking.ts):

```mermaid
stateDiagram-v2
    [*] --> Apuntando: ☝️ POINTING
    Apuntando --> Agarrando: ✊ FIST sobre pieza legal
    Agarrando --> Soltando: 🖐️ OPEN_HAND
    Soltando --> Apuntando: Jugada legal ejecutada / pieza regresa si es ilegal
    Agarrando --> Apuntando: ✌️ CANCEL
    Agarrando --> Apuntando: Mano perdida → recuperación segura
```

| Gesto | Acción |
| :---: | :--- |
| ☝️ `POINTING` | Apunta al tablero y levita la pieza legal bajo el cursor |
| ✊ `FIST` | Agarra la pieza y la arrastra sobre el plano 3D |
| 🖐️ `OPEN_HAND` | Suelta y ejecuta la jugada (si es ilegal, regresa a su casilla) |
| ✌️ `CANCEL` | Cancela la selección devolviendo la pieza |

Incluye filtro adaptativo anti-temblor, histéresis configurable (`2–8` fotogramas), mano dominante, calibración de sensibilidad/confianza e indicador de distancia.

> [!NOTE]
> Requiere HTTPS o `http://localhost` y permiso de cámara. Ratón, teclado y táctil siguen activos en todo momento.

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="webxr"></a>

## 🥽 14. Realidad Aumentada (WebXR)

Implementado en [ARManager.ts](app/core/ARManager.ts) y [useWebXR.ts](app/composables/useWebXR.ts):

| Plataforma | Estado |
| :--- | :---: |
| Chrome Android + ARCore (HTTPS) | ✅ Compatible |
| Meta Quest Browser (`immersive-ar`) | ✅ Compatible |
| Safari iOS | ❌ → Modo Sobremesa 3D |
| Navegadores de escritorio | ❌ → Modo Sobremesa 3D |

**Controles AR:** detección de superficie (`hit-test`), retícula 3D, anclaje, escala (`-`/`+`), rotación (`±15°`), traslación, selección sincronizada con `ChessEngine` y restauración limpia al salir.

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="optimizacion"></a>

## 📦 15. Optimización 3D (STL → GLB + LOD)

`npm run optimize:models` convierte los STL a **glTF 2.0 binarios indexados** con dos niveles de detalle en `public/models/optimized/`:

```mermaid
xychart-beta
    title "Peso total de los modelos 3D (MB)"
    x-axis ["STL original", "GLB High", "GLB LOD"]
    y-axis "MB" 0 --> 90
    bar [83.21, 0.78, 0.27]
```

| Pieza | STL Original | High GLB | LOD GLB |
| :--- | ---: | ---: | ---: |
| ♚ `rey` | 70.79 MB (1,484,538 tris) | 184.5 KB (17,024 tris) | 46.8 KB (4,714 tris) |
| ♞ `caballo` | 3.25 MB (68,170 tris) | 132.0 KB (8,558 tris) | 44.1 KB (3,118 tris) |
| ♜ `torre` | 2.93 MB (61,356 tris) | 95.8 KB (6,264 tris) | 38.3 KB (2,576 tris) |
| ♛ `reina` | 2.15 MB (45,042 tris) | 97.7 KB (6,208 tris) | 36.8 KB (2,520 tris) |
| ♟ `peon` | 2.05 MB (42,984 tris) | 202.6 KB (12,180 tris) | 77.0 KB (4,814 tris) |
| ♝ `alfil` | 2.04 MB (42,858 tris) | 89.5 KB (5,768 tris) | 32.5 KB (2,292 tris) |
| **TOTAL** | **83.21 MB** | **0.78 MB (-99.06%)** | **0.27 MB (-99.68%)** |

Incluye carga progresiva, geometrías/materiales compartidos, sincronización *diff*, limpieza con `.dispose()`, 4 niveles de calidad (`Baja`, `Media`, `Alta`, `Ultra`) y **Modo Rendimiento**.

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="seguridad"></a>

## 🛡️ 16. Seguridad Implementada

```mermaid
flowchart LR
    R(["📨 Petición"]) --> RL["⏱️ Rate limit<br/>por IP / socket"]
    RL --> V["🧹 Validación estricta<br/>de tipos (anti NoSQL)"]
    V --> AU{"🔐 Autenticación"}
    AU -->|Correo| B["bcrypt 12 rondas"]
    AU -->|Google| GV["RS256 + JWKS<br/>aud / iss / exp"]
    B & GV --> J["🎫 JWT firmado<br/>Cookie HttpOnly + SameSite=Lax"]
    J --> OK(["✅ Respuesta saneada<br/>sin password ni tokens"])
```

- **Autoridad en servidor (`server.js`):** validación de cada movimiento con `ChessEngine`, verificación de turno/rol, relojes en servidor, bloqueo de espectadores, rate limiting por socket y CORS por lista blanca.
- **Autenticación robusta:** `bcryptjs` (12 rondas), bloqueo de inyección NoSQL (`{ $ne: null }`), JWT firmados, `select: false` en contraseñas y tokens de recuperación, protección contra enumeración de cuentas y rate limiting por IP.
- **🆕 Google Sign-In:** verificación criptográfica local (sin confiar en el cliente), caché de JWKS con refresco anti-tormenta, índice único parcial `googleId`, cuentas solo-Google sin contraseña no pueden usar el login por contraseña y manejo de condiciones de carrera (`E11000`).
- **🆕 Logs seguros:** las cadenas de conexión de MongoDB se ocultan (`<redacted>`) y los errores internos no revelan detalles al cliente.
- **Cabeceras HTTP** en `nuxt.config.ts`: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y 🆕 `Cross-Origin-Opener-Policy: same-origin-allow-popups` (necesaria para el popup de Google).

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="api"></a>

## 📡 17. Referencia de API REST y Socket.io

<details open>
<summary><b>🔐 Autenticación</b></summary>

<br/>

| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| ![POST](https://img.shields.io/badge/POST-49CC90?style=flat-square) | `/api/auth/register` | Registro con cookie `HttpOnly` y JWT |
| ![POST](https://img.shields.io/badge/POST-49CC90?style=flat-square) | `/api/auth/login` | Login protegido contra fuerza bruta e inyección NoSQL |
| ![POST](https://img.shields.io/badge/POST-49CC90?style=flat-square) | `/api/auth/google` 🆕 | Verifica el ID token de Google, crea o vincula la cuenta y emite sesión |
| ![POST](https://img.shields.io/badge/POST-49CC90?style=flat-square) | `/api/auth/logout` | Cierre de sesión y limpieza de cookie |
| ![GET](https://img.shields.io/badge/GET-61AFFE?style=flat-square) | `/api/auth/user` | Perfil autenticado (incluye `authProvider` y `avatarUrl`) y reto diario |
| ![PUT](https://img.shields.io/badge/PUT-FCA130?style=flat-square) | `/api/auth/profile` | Guardado de preferencias |
| ![POST](https://img.shields.io/badge/POST-49CC90?style=flat-square) | `/api/auth/recover` | Recuperación de contraseña (requiere SMTP) |

</details>

<details>
<summary><b>♟️ Partidas, estadísticas y puzzles</b></summary>

<br/>

| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| ![GET](https://img.shields.io/badge/GET-61AFFE?style=flat-square) | `/api/puzzles` | Catálogo de 16 puzzles (`?all=true&categoria=&dificultad=`) |
| ![POST](https://img.shields.io/badge/POST-49CC90?style=flat-square) | `/api/puzzles/attempt` | Valida la solución con `ChessEngine`, XP y logros |
| ![GET](https://img.shields.io/badge/GET-61AFFE?style=flat-square) | `/api/games` | Historial de partidas |
| ![POST](https://img.shields.io/badge/POST-49CC90?style=flat-square) | `/api/games` | Guarda partida y recalcula ELO/XP/logros |
| ![GET](https://img.shields.io/badge/GET-61AFFE?style=flat-square) | `/api/stats` | Estadísticas agregadas y evolución ELO |
| ![GET](https://img.shields.io/badge/GET-61AFFE?style=flat-square) | `/api/historial` | Últimas 20 partidas (compatibilidad) |

</details>

<details>
<summary><b>⚡ Eventos Socket.io (<code>server.js</code>)</b></summary>

<br/>

```mermaid
sequenceDiagram
    participant B as ⚪ Blancas
    participant S as 🛡️ server.js
    participant N as ⚫ Negras
    B->>S: crear_sala / buscar_partida
    N->>S: unirse_sala / buscar_partida
    S-->>B: estado_sala
    S-->>N: estado_sala
    B->>S: enviar_movimiento (e2e4)
    S->>S: Validar turno, rol y legalidad (ChessEngine)
    S-->>B: movimiento_aceptado + reloj_actualizado
    S-->>N: movimiento_aceptado + reloj_actualizado
    N->>S: ofrecer_tablas / rendirse
    S-->>B: partida_finalizada
```

- **Salas:** `crear_sala`, `unirse_sala`, `listar_salas`, `buscar_partida`, `cancelar_busqueda`, `unirse_espectador`, `reconectar_sala`
- **Juego:** `enviar_movimiento` → `movimiento_aceptado`, `estado_sala`, `reloj_actualizado`, `partida_finalizada` o `error_evento`
- **Final:** `ofrecer_tablas`, `responder_tablas`, `rendirse`, `abandonar_sala`

</details>

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="pruebas"></a>

## 🧪 18. Scripts y Pruebas Automatizadas

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Sincroniza Stockfish 18 e inicia Nuxt en desarrollo (`:3000`) |
| `npm run server:socket` | Inicia el servidor autoritativo Socket.io (`:3001`) |
| `npm run build` | Compila frontend y servidor Nitro para producción |
| `npm run preview` | Previsualiza el build de producción |
| `npm run sync:assets` | Sincroniza los binarios de Stockfish 18 en `public/stockfish/` |
| `npm run optimize:models` | Convierte y optimiza los `.stl` a `.glb` High + LOD |
| `npm run lint` | Valida TS/JS, compila los Vue SFC y ejecuta auditoría de seguridad |
| `npm run typecheck` | Regenera tipos de Nuxt y valida todos los archivos fuente |
| `npm test` | Ejecuta las **27 pruebas automatizadas** (`tests/*.test.ts`) |

```mermaid
pie showData
    title 27 pruebas por suite
    "chess-engine" : 10
    "auth-stats (incl. Google)" : 5
    "puzzles-ai" : 3
    "models-components" : 3
    "hand-tracking" : 2
    "multiplayer" : 2
    "api-e2e" : 1
    "smoke" : 1
```

<details>
<summary><b>📋 Cobertura detallada por suite</b></summary>

<br/>

| Suite | Pruebas | Cobertura |
| :--- | :---: | :--- |
| `chess-engine.test.ts` | 10 | Reglas FIDE, movimientos especiales, tablas, deshacer y cálculo ELO/XP |
| `auth-stats.test.ts` | 5 | NoSQL-safe, bcrypt, JWT, rate limiting, estadísticas y 🆕 **Google Auth** (claims + firma RS256 real) |
| `puzzles-ai.test.ts` | 3 | Legalidad y mate de los 16 puzzles, parser UCI, 5 perfiles IA y entrenador |
| `models-components.test.ts` | 3 | Los 12 `.glb`/`.lod.glb` con `GLTFLoader` y compilación de todos los SFC |
| `hand-tracking.test.ts` | 2 | Clasificación de gestos y filtro adaptativo |
| `multiplayer.test.ts` | 2 | Socket.io real: salas, matchmaking, espectadores, anti-trampa, tablas y mate |
| `api-e2e.test.ts` | 1 | HTTP en vivo sobre `.output/server/index.mjs`: rutas, cabeceras, 🆕 `/api/auth/google`, GLB, Stockfish y `menu-intro.mp3` |
| `smoke.test.ts` | 1 | Dependencias críticas y activos locales presentes |

</details>

<p align="right"><a href="#inicio">⬆️ Volver arriba</a></p>

---

<a id="despliegue"></a>

## 🌍 19. Despliegue en Producción

```mermaid
flowchart LR
    U(["👤 Navegador"]) -->|HTTPS| V["▲ Vercel / Node.js<br/>Nuxt + Nitro API"]
    U -->|WSS| R["🚂 Railway / Render / Fly.io<br/>server.js Socket.io"]
    U -.->|Popup GIS| G(["🌐 Google"])
    V --> A[("☁️ MongoDB Atlas")]
    R --> A
    V -.->|JWKS| G
```

<details open>
<summary><b>1️⃣ Frontend + Nitro API (Vercel / Node.js)</b></summary>

<br/>

- Configura `MONGODB_URI`, `JWT_SECRET`, `NUXT_PUBLIC_GOOGLE_CLIENT_ID`, `NUXT_PUBLIC_SOCKET_URL` y `NUXT_PUBLIC_APP_URL`.
- Agrega tu dominio HTTPS a los **Orígenes de JavaScript autorizados** de Google Cloud.
- Ejecuta `npm run build` (HTTPS es necesario para MediaPipe, WebXR y Google Sign-In).

</details>

<details>
<summary><b>2️⃣ Servidor Socket.io (<code>server.js</code>)</b></summary>

<br/>

- Despliega en un host con WebSockets persistentes (Railway, Render, Fly.io o VPS).
- Configura `PORT_SOCKET`, `CORS_ORIGIN` (URL HTTPS del frontend), `MONGODB_URI` y `JWT_SECRET`.

</details>

<details>
<summary><b>3️⃣ MongoDB Atlas</b></summary>

<br/>

- Autoriza en **Network Access** las IPs de salida de tus servidores.
- Usa un usuario de base de datos dedicado con permisos mínimos.

</details>

---

<div align="center">

### ⚡ *“Travesura realizada.”* ⚡

Hecho con 🪄 por **[Alienangy2004](https://github.com/Alienangy2004)**

<a href="#inicio"><img src="https://img.shields.io/badge/⬆️_Volver_arriba-740001?style=for-the-badge" alt="Volver arriba" /></a>

</div>
