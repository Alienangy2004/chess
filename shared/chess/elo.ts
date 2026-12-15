// shared/chess/elo.ts
// Sistema consistente de ELO, niveles, experiencia, logros y retos diarios.

import type { AchievementDefinition, PieceSkinId, ScenarioId } from './types.ts'

export function calculateEloDelta(
  playerElo: number,
  opponentElo: number,
  score: 0 | 0.5 | 1,
  gamesPlayed = 0
): number {
  const kFactor = gamesPlayed < 30 ? 32 : playerElo >= 2000 ? 16 : 24
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400))
  return Math.round(kFactor * (score - expected))
}

export function calculateLevelFromXp(xp: number): {
  nivel: number
  xpInLevel: number
  xpForNextLevel: number
  progressPercent: number
  rango: string
} {
  const safeXp = Math.max(0, Math.floor(xp))
  let nivel = 1
  let remaining = safeXp
  let required = 150

  while (remaining >= required && nivel < 100) {
    remaining -= required
    nivel++
    required = Math.round(150 * Math.pow(1.18, nivel - 1))
  }

  const progressPercent = Math.min(100, Math.round((remaining / required) * 100))
  return {
    nivel,
    xpInLevel: remaining,
    xpForNextLevel: required,
    progressPercent,
    rango: getWizardRankTitle(nivel)
  }
}

export function getWizardRankTitle(nivel: number): string {
  if (nivel >= 25) return 'Gran Maestro de Hogwarts'
  if (nivel >= 18) return 'Archimago del Tablero'
  if (nivel >= 12) return 'Auror Táctico'
  if (nivel >= 8) return 'Prefecto de Estrategia'
  if (nivel >= 5) return 'Duelista de Encantamientos'
  if (nivel >= 3) return 'Estudiante de Segundo Año'
  return 'Aprendiz del Gran Comedor'
}

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: 'first_victory',
    title: 'Primera Victoria Mágica',
    description: 'Gana tu primera partida de ajedrez.',
    icon: '🏆',
    xpReward: 100,
    unlocksScenario: 'forbidden_forest'
  },
  {
    id: 'checkmate_artist',
    title: 'Artista del Jaque Mate',
    description: 'Finaliza una partida mediante jaque mate oficial.',
    icon: '👑',
    xpReward: 150,
    unlocksSkin: 'gryffindor_ruby'
  },
  {
    id: 'castle_guardian',
    title: 'Guardián del Enroque',
    description: 'Realiza un enroque corto o largo durante una partida.',
    icon: '🏰',
    xpReward: 75
  },
  {
    id: 'pawn_ascension',
    title: 'Ascensión del Peón',
    description: 'Corona un peón en la octava o primera fila.',
    icon: '✨',
    xpReward: 120,
    unlocksSkin: 'obsidian_gold'
  },
  {
    id: 'win_streak_3',
    title: 'Racha de Fenix (3)',
    description: 'Consigue 3 victorias consecutivas.',
    icon: '🔥',
    xpReward: 200,
    unlocksScenario: 'chamber_of_secrets'
  },
  {
    id: 'puzzle_solver_5',
    title: 'Mente de Ravenclaw',
    description: 'Resuelve 5 puzzles tácticos verificados.',
    icon: '🧩',
    xpReward: 180,
    unlocksSkin: 'emerald_slytherin'
  },
  {
    id: 'beat_expert_ai',
    title: 'Vencedor de Stockfish',
    description: 'Derrota a la IA en nivel Equilibrado o Experto.',
    icon: '🤖',
    xpReward: 300,
    unlocksScenario: 'wizard_chess_hall',
    unlocksSkin: 'hologram_arcane'
  },
  {
    id: 'online_duelist',
    title: 'Duelista del Ministerio',
    description: 'Completa una partida multijugador online.',
    icon: '🌐',
    xpReward: 160
  },
  {
    id: 'veteran_10',
    title: 'Veterano del Tablero',
    description: 'Completa al menos 10 partidas registradas.',
    icon: '📜',
    xpReward: 250
  }
]

export const DEFAULT_UNLOCKED_SCENARIOS: ScenarioId[] = ['great_hall', 'classic_magic']
export const DEFAULT_UNLOCKED_SKINS: PieceSkinId[] = ['imperial_ivory']

export interface DailyChallenge {
  id: string
  dateKey: string
  title: string
  description: string
  target: number
  xpReward: number
  type: 'play_games' | 'win_game' | 'solve_puzzles' | 'castle_or_promote'
}

export function getDailyChallenge(date = new Date()): DailyChallenge {
  const dateKey = date.toISOString().slice(0, 10)
  let hash = 0
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0
  }

  const pool: Omit<DailyChallenge, 'id' | 'dateKey'>[] = [
    {
      title: 'Reto Diario: Victoria en Hogwarts',
      description: 'Gana 1 partida en cualquier modo (IA, Local u Online).',
      target: 1,
      xpReward: 120,
      type: 'win_game'
    },
    {
      title: 'Reto Diario: Entrenamiento Táctico',
      description: 'Resuelve 2 puzzles de ajedrez verificados.',
      target: 2,
      xpReward: 140,
      type: 'solve_puzzles'
    },
    {
      title: 'Reto Diario: Práctica Constante',
      description: 'Completa 2 partidas de principio a fin.',
      target: 2,
      xpReward: 110,
      type: 'play_games'
    },
    {
      title: 'Reto Diario: Maniobra Especial',
      description: 'Realiza un enroque o una promoción de peón en una partida.',
      target: 1,
      xpReward: 130,
      type: 'castle_or_promote'
    }
  ]

  const chosen = pool[hash % pool.length]!
  return {
    id: `daily_${dateKey}`,
    dateKey,
    ...chosen
  }
}
