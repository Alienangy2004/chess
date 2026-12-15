// public/ia-worker.js
// Web Worker compatible que carga el motor local Stockfish 18 (lite-single WASM)
// sincronizado desde node_modules/stockfish mediante `npm run sync:assets`.

try {
  // Carga directa del motor local Stockfish 18 WASM (sin dependencia de CDN Stockfish 10)
  importScripts('/stockfish/stockfish-18-lite-single.js')
} catch (err) {
  self.postMessage(
    `info string ERROR cargando Stockfish 18 local: ${err && err.message ? err.message : String(err)}`
  )
}
