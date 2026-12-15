// scripts/sync-assets.mjs
// Sincroniza los binarios locales de Stockfish 18 desde node_modules hacia public/stockfish/
// para ejecutar el motor localmente en un Web Worker sin depender de CDNs obsoletos.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const stockfishSrcDir = path.join(rootDir, 'node_modules', 'stockfish', 'bin')
const stockfishDestDir = path.join(rootDir, 'public', 'stockfish')

const STOCKFISH_FILES = [
  'stockfish-18-lite-single.js',
  'stockfish-18-lite-single.wasm'
]

function syncStockfish() {
  if (!fs.existsSync(stockfishSrcDir)) {
    console.warn('[sync-assets] node_modules/stockfish/bin no encontrado; omitiendo copia local.')
    return false
  }

  fs.mkdirSync(stockfishDestDir, { recursive: true })
  let copied = 0

  for (const filename of STOCKFISH_FILES) {
    const src = path.join(stockfishSrcDir, filename)
    const dest = path.join(stockfishDestDir, filename)
    if (!fs.existsSync(src)) {
      console.warn(`[sync-assets] Archivo faltante: ${src}`)
      continue
    }

    const srcStat = fs.statSync(src)
    const needsCopy = !fs.existsSync(dest) || fs.statSync(dest).size !== srcStat.size
    if (needsCopy) {
      fs.copyFileSync(src, dest)
      copied++
    }
  }

  console.log(
    `[sync-assets] Stockfish 18 sincronizado en public/stockfish/ (${copied} archivos actualizados).`
  )
  return true
}

syncStockfish()
