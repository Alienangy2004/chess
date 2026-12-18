<a id="inicio"></a>

<div align="center">

<img src="public/castillo.webp" alt="Castillo de Hogwarts — Harry Potter 3D Chess" width="165" />

# ⚡ Harry Potter 3D Chess
### *Ajedrez Mágico 3D Interactivo inspirado en Hogwarts*
*Interactive 3D Wizard's Chess Web Application*

<p>
  <a href="./README_ES.md"><img src="https://img.shields.io/badge/%F0%9F%93%98_Manual_T%C3%A9cnico_Integral-Espa%C3%B1ol_(README__ES)-740001?style=for-the-badge" alt="Manual Técnico Español" /></a>
  <a href="./README_EN.md"><img src="https://img.shields.io/badge/%F0%9F%93%97_Comprehensive_Technical_Manual-English_(README__EN)-1A472A?style=for-the-badge" alt="Technical Manual English" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Nuxt-4.4-00DC82?style=flat-square&logo=nuxt.js&logoColor=white" alt="Nuxt 4.4" />
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vue.js&logoColor=white" alt="Vue 3.5" />
  <img src="https://img.shields.io/badge/TypeScript-ESM-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js-0.184-000000?style=flat-square&logo=three.js&logoColor=white" alt="Three.js 0.184" />
  <img src="https://img.shields.io/badge/GSAP-3.15-88CE02?style=flat-square&logo=greensock&logoColor=black" alt="GSAP 3.15" />
  <img src="https://img.shields.io/badge/Stockfish-18_WASM-8B0000?style=flat-square" alt="Stockfish 18 WASM" />
  <img src="https://img.shields.io/badge/MediaPipe-21_Landmarks-0097A7?style=flat-square" alt="MediaPipe" />
  <img src="https://img.shields.io/badge/WebXR-immersive--ar-FF6F00?style=flat-square" alt="WebXR AR" />
  <img src="https://img.shields.io/badge/Socket.io-4.8-010101?style=flat-square&logo=socket.io&logoColor=white" alt="Socket.io 4.8" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Google-Sign--In_(RS256)-4285F4?style=flat-square&logo=google&logoColor=white" alt="Google Sign-In" />
  <img src="https://img.shields.io/badge/Tests-27_Passing-10B981?style=flat-square" alt="27 Tests Passing" />
</p>

</div>

---

## 📜 Tabla de Contenido Breve

1. [🏰 Presentación del Ajedrez 3D Mágico](#presentacion)
2. [🖼️ Escenarios y Capturas Visuales](#capturas)
3. [✨ Características Principales](#caracteristicas)
4. [🧰 Stack Tecnológico](#tecnologias)
5. [🌍 Aplicación Desplegada y Repositorio](#despliegue)
6. [⚡ Instrucciones Rápidas de Inicio](#inicio-rapido)
7. [📚 Documentación Técnica Integral Bilingüe (`README_ES.md` / `README_EN.md`)](#documentacion)

---

<a id="presentacion"></a>

## 🏰 1. Presentación del Ajedrez 3D Mágico

**Harry Potter 3D Chess** es una aplicación web interactiva de ajedrez tridimensional construida sobre **Nuxt 4, Vue 3, Three.js y TypeScript** que recrea la atmósfera cinematográfica del ajedrez mágico de Hogwarts respetando de forma estricta todas las **reglas oficiales FIDE** (`chess.js`).

Combina renderizado WebGL físicamente basado (PBR) y shaders **GLSL** con modelos 3D optimizados en formato **glTF 2.0 binario (`.glb` + `.lod.glb`, reducción >99% de peso)**, inteligencia artificial **Stockfish 18 (WebAssembly local)** con 5 personalidades, control táctil/ratón/teclado junto con **seguimiento de manos por cámara (MediaPipe Hand Landmarker)**, **Realidad Aumentada (WebXR)**, **multijugador online autoritativo (Socket.io)** e **inicio de sesión con Google (RS256 + JWKS)** respaldado por **MongoDB Atlas**.

<div align="center">

| 🧙‍♂️ **15** Managers Core | 🧩 **13** Componentes Vue | 🏰 **5** Escenarios 3D | 🤖 **5** Perfiles Stockfish 18 | 🧩 **16** Puzzles Verificados | 🧪 **27** Pruebas Automatizadas |
| :---: | :---: | :---: | :---: | :---: | :---: |

</div>

---

<a id="capturas"></a>

## 🖼️ 2. Escenarios y Capturas Visuales

Recursos gráficos incluidos en el proyecto (`public/*.webp`) que ambientan el menú cinematográfico y los escenarios mágicos 3D:

<div align="center">

| <img src="public/gran_comedor.webp" alt="Gran Comedor de Hogwarts" width="260" /> | <img src="public/castillo.webp" alt="Castillo de Hogwarts" width="260" /> | <img src="public/casa_de_hagrid.webp" alt="Bosque Prohibido y Casa de Hagrid" width="260" /> |
| :---: | :---: | :---: |
| **Gran Comedor de Hogwarts**<br/><sub>Velas flotantes 3D, brasas cálidas y luz dorada</sub> | **Castillo y Cámara de Ajedrez**<br/><sub>Columnas monumentales, orbes arcanos y piedra ancestral</sub> | **Bosque Prohibido**<br/><sub>Niebla nocturna, monolitos rúnicos y luciérnagas</sub> |

</div>

---

<a id="caracteristicas"></a>

## ✨ 3. Características Principales

### 🏠 Cuatro Modos de Juego (Los 4 Portales de Hogwarts)

| Casa | Modo | Descripción |
| :---: | :--- | :--- |
| 🦁 **Gryffindor** | **Duelo vs Stockfish 18 IA** | Motor WASM ejecutado localmente en Web Worker con 5 personalidades reales (`Principiante` ~950 a `Experto` ~2500), análisis `MultiPV`, flecha 3D de mejor jugada y revisión completa post-partida con % de precisión. |
| 🦅 **Ravenclaw** | **Multijugador Online** | Servidor autoritativo `server.js` (Express 5 + Socket.io 4.8) con salas públicas/privadas por código de 6 caracteres, matchmaking por ritmo, espectadores en vivo, relojes de servidor y ventana de reconexión de 45 s. |
| 🐍 **Slytherin** | **Entrenador y Puzzles** | 16 problemas tácticos verificados (Mate en 1, 2 y 3, Tácticas y Finales) con respuestas automáticas del rival, pistas visuales 3D, rachas y puntuación. |
| 🦡 **Hufflepuff** | **Duelo Local (2 Magos)** | Partida presencial en el mismo dispositivo con relojes configurables, planilla oficial SAN y exportación FEN/PGN. |

### 🪄 Sistemas Destacados

- **Gráficos 3D Optimizados y GSAP:** Tablero sin *Z-fighting*, 6 perspectivas de cámara, 5 escenarios de Hogwarts, 5 climas de partículas 3D, 5 skins de piezas (incluido shader GLSL *Holograma Arcano*) y mallas `.glb` + `.lod.glb` que reducen los modelos originales de `83.21 MB` a `0.78 MB` (High) y `0.27 MB` (LOD).
- **Control por Gestos (MediaPipe) y WebXR AR:** Reconocimiento biomecánico de 21 puntos (`POINTING`, `FIST`, `OPEN_HAND`, `CANCEL`) con filtro adaptativo anti-temblor y proyección sobre mesas reales con `immersive-ar` (`hit-test`), manteniendo ratón, teclado y pantalla táctil siempre disponibles.
- **Identidad Segura y Nube (Google + MongoDB Atlas):** Registro/login local con `bcrypt` (12 rondas), botón oficial de **Google Identity Services** verificado criptográficamente en servidor (**RS256 + JWKS**), vinculación automática de cuentas (`local` ↔ `google` → `both`), cookies `HttpOnly` y modo offline/invitado transparente.
- **Progresión y Audio Cinematográfico:** Cálculo de ELO con factor $K$ dinámico, niveles de XP, 9 logros con recompensas cosméticas, reto diario determinista, tutorial interactivo de 6 pasos, tema musical de menú (`menu-intro.mp3`), síntesis Web Audio API y narrador de voz (`es-MX`).

---

<a id="tecnologias"></a>

## 🧰 4. Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend & UI** | Nuxt `^4.4.4`, Vue `^3.5.33`, TypeScript, CSS Cinematográfico + Canvas 2D |
| **Renderizado 3D & Animación** | Three.js `^0.184.0` (`GLTFLoader`, `STLLoader`, `OrbitControls`), GSAP `^3.15.0`, Shaders GLSL |
| **Motor de Ajedrez & IA** | `chess.js` `^1.4.0` (isomórfico en `shared/chess/`), `stockfish` `^18.0.8` (Lite Single WASM Worker) |
| **Visión Artificial & XR** | `@mediapipe/tasks-vision` `^0.10.18` (Hand Landmarker), WebXR Device API (`immersive-ar`) |
| **Tiempo Real** | Express `^5.2.1`, Socket.io `^4.8.3`, `socket.io-client` `^4.8.3` |
| **Backend, Auth & Base de Datos** | Nuxt Nitro (H3), MongoDB Atlas + Mongoose `^9.7.0`, Google Identity Services (RS256 JWKS), `bcryptjs` `^3.0.3`, `jsonwebtoken` `^9.0.3` |
| **Calidad & Pruebas** | Node.js Native Test Runner (`node --test`, 27 pruebas), `esbuild` + `@vue/compiler-sfc` (`scripts/lint.mjs`) |

---

<a id="despliegue"></a>

## 🌍 5. Aplicación Desplegada y Repositorio

- **Repositorio Oficial (GitHub):** [https://github.com/Alienangy2004/chess](https://github.com/Alienangy2004/chess) *(rama `main`)*
- **Entorno de Despliegue (Vercel + WebSocket Host):** La aplicación frontend y la API REST Nitro están preparadas para despliegue serverless directo en **Vercel** (ver sección de *Deployments* en [github.com/Alienangy2004/chess/deployments](https://github.com/Alienangy2004/chess/deployments)), conectadas a **MongoDB Atlas**, **Google Identity Services** y al servidor persistente `server.js` para Socket.io.
  - Consulta la guía completa de despliegue en producción y configuración de variables en Vercel en [`README_ES.md` — Sección 11.7](./README_ES.md#11-configuracion-instalacion-pruebas-y-despliegue) o [`README_EN.md` — Section 11.7](./README_EN.md#11-configuration-installation-testing-and-deployment).

---

<a id="inicio-rapido"></a>

## ⚡ 6. Instrucciones Rápidas de Inicio

> **Requisitos:** Node.js `>= 20` y npm `>= 10`. *(MongoDB Atlas y Google Client ID son opcionales para jugar localmente contra Stockfish 18 o resolver puzzles).*

```bash
# 1. Clonar el repositorio e instalar dependencias (sincroniza Stockfish 18 automáticamente)
git clone -b main https://github.com/Alienangy2004/chess.git
cd chess
npm install

# 2. Crear archivo de variables de entorno desde la plantilla
cp .env.example .env      # En Windows PowerShell: Copy-Item .env.example .env

# 3. Iniciar Frontend Nuxt 4 + API Nitro en http://localhost:3000
npm run dev

# 4. (Opcional, en otra terminal) Iniciar servidor multijugador Socket.io en http://localhost:3001
npm run server:socket

# 5. Ejecutar validación estática y las 27 pruebas automatizadas
npm run lint
npm test
```

---

<a id="documentacion"></a>

## 📚 7. Documentación Técnica Integral Bilingüe

Para conocer en profundidad la arquitectura interna, esquemas de base de datos, verificación criptográfica, protocolos en tiempo real e inventario completo archivo por archivo, consulta los manuales técnicos integrales:

| Manual | Idioma | Contenido Técnico Incluido |
| :--- | :---: | :--- |
| **[📘 `README_ES.md` — Manual Técnico Integral](./README_ES.md)** | Español | Arquitectura de 4 capas · Modelos 3D (`.stl` → `.glb`/`.lod.glb`), Three.js, shaders GLSL y GSAP · Persistencia en **MongoDB Atlas** (esquemas, índices, ER y documentos de ejemplo) · Autenticación local y **Google OAuth RS256 + JWKS** · Motor `ChessEngine` y **Stockfish 18 WASM** · **MediaPipe** (21 puntos) y **WebXR AR** · Protocolo **Socket.io** · Referencia de **API REST** · Documentación individual de los archivos del proyecto · Guía de despliegue en **Vercel** y auditoría de seguridad. |
| **[📗 `README_EN.md` — Comprehensive Technical Manual](./README_EN.md)** | English | Complete 1:1 technical translation covering 4-layer architecture · 3D asset pipeline (`.stl` → `.glb`/`.lod.glb`), Three.js, GLSL shaders & GSAP · **MongoDB Atlas** persistence, schemas, partial indexes, ER diagrams & sample documents · Local auth & **Google Sign-In RS256 + JWKS** · `ChessEngine` & **Stockfish 18 WASM** · **MediaPipe** hand tracking & **WebXR AR** · Authoritative **Socket.io** protocol · **REST API** specification · Complete file-by-file reference · **Vercel** deployment & security audit. |

---

<div align="center">

### ⚡ *“Travesura realizada.” — “Mischief Managed.”* ⚡

Repositorio mantenido por **[Alienangy2004](https://github.com/Alienangy2004)** · [⬆️ Volver arriba](#inicio)

</div>
