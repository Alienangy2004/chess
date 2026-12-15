// shared/chess/puzzles.ts
// Catálogo de 16 puzzles de ajedrez (Mate en 1, Mate en 2, Mate en 3, Tácticas y Finales)
// validados estrictamente jugada a jugada con ChessEngine.

import type { ChessPuzzle } from './types.ts'

export const VERIFIED_CHESS_PUZZLES: ChessPuzzle[] = [
  // ================= MATE EN 1 (5 puzzles) =================
  {
    id: 'm1_pasillo_mazmorras',
    titulo: 'Mate del Pasillo en las Mazmorras',
    descripcion: 'El rey negro quedó atrapado tras sus propios peones en la octava fila.',
    categoria: 'mate_in_1',
    dificultad: 'principiante',
    rating: 850,
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solucion: ['e1e8'],
    pistas: ['Observa la octava fila sin defensores.', 'Lleva tu torre blanca hasta e8.'],
    explicacion: 'Te8# da jaque mate del pasillo porque los peones f7, g7 y h7 bloquean al rey negro.',
    tema: 'Mate del pasillo'
  },
  {
    id: 'm1_beso_dama',
    titulo: 'El Beso de la Reina de Hogwarts',
    descripcion: 'Tu rey apoya directamente el ataque mortal de la dama.',
    categoria: 'mate_in_1',
    dificultad: 'principiante',
    rating: 800,
    fen: '6k1/8/6K1/8/8/8/1Q6/8 w - - 0 1',
    solucion: ['b2g7'],
    pistas: ['Coloca la dama justo frente al rey negro bajo la protección de tu rey.', 'Mueve la dama a g7.'],
    explicacion: 'Dg7# corta todas las casillas de escape del rey negro mientras el rey en g6 protege la dama.',
    tema: 'Mate con dama y rey'
  },
  {
    id: 'm1_pastor_gran_comedor',
    titulo: 'Hechizo del Pastor en el Gran Comedor',
    descripcion: 'El punto f7 es el punto más vulnerable en la apertura.',
    categoria: 'mate_in_1',
    dificultad: 'principiante',
    rating: 900,
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solucion: ['h5f7'],
    pistas: ['Tanto tu dama como tu alfil apuntan a f7.', 'Captura en f7 con la dama.'],
    explicacion: 'Dxf7# ejecuta el clásico Mate del Pastor con apoyo del alfil en c4.',
    tema: 'Ataque a f7'
  },
  {
    id: 'm1_coz_hipogrifo',
    titulo: 'Mate de la Coz del Hipogrifo',
    descripcion: 'El rey rival está encerrado en la esquina por sus propias piezas.',
    categoria: 'mate_in_1',
    dificultad: 'intermedio',
    rating: 1150,
    fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',
    solucion: ['h6f7'],
    pistas: ['El caballo puede dar un jaque que ninguna pieza puede capturar.', 'Salta con el caballo a f7.'],
    explicacion: 'Cf7# da el célebre mate de la coz: la torre en g8 y los peones g7/h7 ahogan al rey.',
    tema: 'Mate de la coz'
  },
  {
    id: 'm1_torre_astronomia',
    titulo: 'Torre de Astronomía (Mate de Escalera)',
    descripcion: 'Coordina ambas torres para sellar definitivamente la octava fila.',
    categoria: 'mate_in_1',
    dificultad: 'principiante',
    rating: 820,
    fen: '3k4/R7/8/8/8/8/1R6/6K1 w - - 0 1',
    solucion: ['b2b8'],
    pistas: ['Tu torre en a7 ya corta la séptima fila.', 'Sube la torre de b2 hasta b8.'],
    explicacion: 'Tb8# completa el mate de escalera con las dos torres.',
    tema: 'Mate de escalera'
  },

  // ================= MATE EN 2 (5 puzzles) =================
  {
    id: 'm2_opera_morphy',
    titulo: 'La Partida de la Ópera (Morphy, 1858)',
    descripcion: 'El sacrificio de dama más célebre de la historia del ajedrez.',
    categoria: 'mate_in_2',
    dificultad: 'intermedio',
    rating: 1350,
    fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16',
    solucion: ['b3b8', 'd7b8', 'd1d8'],
    pistas: [
      'Sacrifica la dama en la octava fila para desviar al caballo defensor.',
      'Juega Db8+ seguido de Td8#.'
    ],
    explicacion: '1.Db8+! Cxb8 2.Td8# — la torre entra en d8 protegida por el alfil de g5.',
    tema: 'Sacrificio de dama + desviación'
  },
  {
    id: 'm2_sacrificio_torre_e8',
    titulo: 'Tormenta sobre la Octava Fila',
    descripcion: 'Desvía la torre defensora con un sacrificio forzado.',
    categoria: 'mate_in_2',
    dificultad: 'intermedio',
    rating: 1280,
    fen: '5rk1/5ppp/8/1Q6/8/8/6PP/4R1K1 w - - 0 1',
    solucion: ['e1e8', 'f8e8', 'b5e8'],
    pistas: [
      'La torre negra defiende e8, pero la dama blanca también vigila esa casilla.',
      'Ofrece tu torre en e8 para que la dama remate en la jugada siguiente.'
    ],
    explicacion: '1.Te8! Txe8 2.Dxe8# elimina al único defensor de la última fila.',
    tema: 'Sobrecarga en última fila'
  },
  {
    id: 'm2_inmortal_anderssen',
    titulo: 'La Inmortal de Anderssen (1851)',
    descripcion: 'Remata el ataque legendario sacrificando la dama para despejar la diagonal.',
    categoria: 'mate_in_2',
    dificultad: 'avanzado',
    rating: 1580,
    fen: 'r1bk2nr/p2p1pNp/n2B4/1p1NP2P/6P1/3P1Q2/P1P1K3/q5b1 w - - 0 22',
    solucion: ['f3f6', 'g8f6', 'd6e7'],
    pistas: [
      'El caballo de g8 vigila e7: desvía ese defensor con un sacrificio espectacular.',
      'Juega Df6+! y tras Cxf6 remata con Ae7#.'
    ],
    explicacion: '1.Df6+! Cxf6 2.Ae7# — tres piezas menores tejen la red de mate inmortal.',
    tema: 'Sacrificio de dama + mate con piezas menores'
  },
  {
    id: 'm2_anastasia_torre_oscura',
    titulo: 'Mate de Anastasia en la Torre Oscura',
    descripcion: 'Tu caballo en e7 cierra la salida del rey enemigo: sacrifica la dama para abrir la columna H.',
    categoria: 'mate_in_2',
    dificultad: 'avanzado',
    rating: 1520,
    fen: '5r1k/4N1pp/8/4R2Q/8/8/6PP/6K1 w - - 0 1',
    solucion: ['h5h7', 'h8h7', 'e5h5'],
    pistas: [
      'El caballo en e7 controla tanto g8 como g6.',
      'Sacrifica la dama en h7 para atraer al rey y rematar con Th5#.'
    ],
    explicacion: '1.Dxh7+! Rxh7 2.Th5# completa el clásico Mate de Anastasia.',
    tema: 'Mate de Anastasia'
  },
  {
    id: 'm2_sacrificio_coz',
    titulo: 'Encantamiento de la Esquina Sellada',
    descripcion: 'Fuerza a la torre negra a encerrar a su propio rey en h8.',
    categoria: 'mate_in_2',
    dificultad: 'intermedio',
    rating: 1420,
    fen: 'r4r1k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1',
    solucion: ['c4g8', 'f8g8', 'h6f7'],
    pistas: [
      'Si la torre negra ocupa g8, el rey quedará completamente encerrado.',
      'Sacrifica la dama en g8 (protegida por el caballo) y remata con Cf7#.'
    ],
    explicacion: '1.Dg8+! Txg8 2.Cf7# — sacrificio de dama que conduce al mate de la coz.',
    tema: 'Sacrificio de dama + coz'
  },

  // ================= MATE EN 3 (3 puzzles) =================
  {
    id: 'm3_philidor_clasico',
    titulo: 'Legado de Philidor (Mate en 3)',
    descripcion: 'Combina jaque doble, sacrificio de dama y mate ahogado en 3 movimientos exactos.',
    categoria: 'mate_in_3',
    dificultad: 'maestro',
    rating: 1820,
    fen: '5rk1/5Npp/8/8/2Q5/8/6PP/6K1 w - - 0 1',
    solucion: ['f7h6', 'g8h8', 'c4g8', 'f8g8', 'h6f7'],
    pistas: [
      'Empieza con un jaque doble descubierto usando el caballo en f7.',
      'Tras 1.Ch6+ Rh8, sacrifica la dama en g8 y remata con Cf7#.'
    ],
    explicacion: '1.Ch6+ Rh8 2.Dg8+! Txg8 3.Cf7# — el patrón completo del Mate de Philidor.',
    tema: 'Jaque doble + mate de la coz'
  },
  {
    id: 'm3_bateria_octava',
    titulo: 'Asedio de la Sala de Ajedrez (Mate en 3)',
    descripcion: 'Supera la doble defensa de la última fila con tres impactos consecutivos sobre e8.',
    categoria: 'mate_in_3',
    dificultad: 'avanzado',
    rating: 1620,
    fen: 'r1r3k1/5ppp/8/8/8/4Q3/4RPPP/4R1K1 w - - 0 1',
    solucion: ['e3e8', 'c8e8', 'e2e8', 'a8e8', 'e1e8'],
    pistas: [
      'Tienes tres piezas pesadas alineadas en la columna e contra dos torres negras.',
      'Inicia con De8+ y sigue capturando en e8 con tus torres.'
    ],
    explicacion: '1.De8+ Txe8 2.Txe8+ Txe8 3.Txe8# aplasta la octava fila mediante fuerza bruta táctica.',
    tema: 'Batería triple en última fila'
  },
  {
    id: 'm3_sacrificio_h8',
    titulo: 'Tormenta de la Piedra Filosofal (Mate en 3)',
    descripcion: 'Destruye el escudo del rey enemigo con un espectacular sacrificio de dama en h8.',
    categoria: 'mate_in_3',
    dificultad: 'maestro',
    rating: 1850,
    fen: 'r1b3kr/ppp1Bp1p/1b6/n2P4/2p5/2Q2N2/P4PPP/RN2R1K1 w - - 0 1',
    solucion: ['c3h8', 'g8h8', 'e7f6', 'h8g8', 'e1e8'],
    pistas: [
      'Tu dama en c3 mira directamente a la torre negra en h8.',
      '1.Dxh8+ Rxh8 2.Af6+ Rg8 y la torre blanca remata en e8.'
    ],
    explicacion: '1.Dxh8+! Rxh8 2.Af6+ Rg8 3.Te8# coordina alfil y torre para un mate imparable.',
    tema: 'Sacrificio de dama + red de alfil y torre'
  },

  // ================= TÁCTICAS Y FINALES (3 puzzles) =================
  {
    id: 'tac_tenedor_real',
    titulo: 'Tenedor Real del Caballo Mágico',
    descripcion: 'Aprovecha el salto de tu caballo para capturar la dama con jaque y ganar la torre.',
    categoria: 'tactic',
    dificultad: 'principiante',
    rating: 980,
    fen: 'r1b1k2r/ppq2ppp/2n5/1N6/8/8/PPP2PPP/R2QKB1R w KQkq - 0 1',
    solucion: ['b5c7', 'e8f8', 'c7a8'],
    pistas: [
      'La casilla c7 ataca simultáneamente al rey en e8 y a la torre en a8.',
      'Captura la dama negra en c7 con tu caballo y luego la torre en a8.'
    ],
    explicacion: '1.Cxc7+ Rf8 2.Cxa8 gana dama y torre gracias al ataque doble del caballo.',
    tema: 'Tenedor de caballo'
  },
  {
    id: 'tac_clavada_diagonal',
    titulo: 'Clavada Absoluta de Hermione',
    descripcion: 'Clava la dama negra contra su propio rey a lo largo de la gran diagonal.',
    categoria: 'tactic',
    dificultad: 'intermedio',
    rating: 1200,
    fen: '8/6k1/8/4q3/8/8/8/1RB3K1 w - - 0 1',
    solucion: ['c1b2', 'e5b2', 'b1b2'],
    pistas: [
      'La dama negra y el rey negro comparten la gran diagonal a1-h8.',
      'Coloca tu alfil en b2 con apoyo de la torre en b1.'
    ],
    explicacion: '1.Ab2! clava absolutamente la dama negra contra el rey en g7, ganando la dama tras 1...Dxb2 2.Txb2.',
    tema: 'Clavada absoluta'
  },
  {
    id: 'end_coronacion_magica',
    titulo: 'Ascensión del Peón de Ron',
    descripcion: 'El rey negro no llega al cuadrado del peón: promueve con éxito a Reina.',
    categoria: 'endgame',
    dificultad: 'principiante',
    rating: 900,
    fen: '8/4P1k1/8/6K1/8/8/8/8 w - - 0 1',
    solucion: ['e7e8q'],
    pistas: ['El rey negro no alcanza el peón pasado.', 'Avanza el peón a e8 y elige Reina.'],
    explicacion: 'e8=D corona de inmediato, garantizando un final ganado de rey y dama contra rey.',
    tema: 'Promoción de peón'
  }
]
