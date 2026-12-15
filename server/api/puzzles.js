// server/api/puzzles.js
// GET /api/puzzles — Sirve el catálogo verificado de 16 puzzles (Mate en 1, 2, 3, Tácticas y Finales).

import { VERIFIED_CHESS_PUZZLES } from '../../shared/chess/puzzles.ts'

export default defineEventHandler(event => {
  const query = getQuery(event)
  const categoria = typeof query.categoria === 'string' ? query.categoria : ''
  const dificultad = typeof query.dificultad === 'string' ? query.dificultad : ''
  const all = query.all === 'true' || query.all === '1'

  let list = VERIFIED_CHESS_PUZZLES
  if (categoria && categoria !== 'all') {
    list = list.filter(p => p.categoria === categoria)
  }
  if (dificultad && dificultad !== 'all') {
    list = list.filter(p => p.dificultad === dificultad)
  }

  if (all) {
    return {
      status: 'success',
      total: list.length,
      puzzles: list
    }
  }

  const pool = list.length > 0 ? list : VERIFIED_CHESS_PUZZLES
  const chosen = pool[Math.floor(Math.random() * pool.length)]
  return chosen
})
