import type { GameState, Player } from '@theway/shared'
import { STOCK_PRICES } from '@theway/shared'
import { getSealedMap } from './map/data.js'

export const ALL_MINOR_IDS = [
  'minor_myitkyina',
  'minor_mandalay',
  'minor_lampang',
  'minor_chiang_mai',
  'minor_chiang_rai',
  'minor_udon_thani',
  'minor_nakhon_ratchasima',
  'minor_hue',
  'minor_haiphong',
  'minor_da_nang',
]

export const MINOR_COLORS: Record<string, string> = {
  minor_myitkyina:         '#e74c3c',
  minor_mandalay:          '#e67e22',
  minor_lampang:           '#f1c40f',
  minor_chiang_mai:        '#2ecc71',
  minor_chiang_rai:        '#1abc9c',
  minor_udon_thani:        '#3498db',
  minor_nakhon_ratchasima: '#9b59b6',
  minor_hue:               '#e91e63',
  minor_haiphong:          '#00bcd4',
  minor_da_nang:           '#ff5722',
}

// Starting cash by player count (18xx-style)
const STARTING_CASH: Record<number, number> = {
  2: 800,
  3: 700,
  4: 600,
  5: 500,
  6: 450,
}

const BANK_TOTAL = 12000
const PHASE1_MINOR_COUNT = 4

export function createInitialGameState(
  gameId: string,
  players: Array<{ id: string; name: string }>,
): GameState {
  const playerCount = players.length
  const startingCash = STARTING_CASH[playerCount] ?? 600
  const totalDistributed = playerCount * startingCash

  const playerOrder = players.map((p) => p.id)

  const playerMap: Record<string, Player> = {}
  for (const p of players) {
    playerMap[p.id] = {
      id: p.id,
      name: p.name,
      cash: startingCash,
      shares: [],
      priorityToken: false,
      passedFirst: false,
    }
  }

  return {
    id: gameId,
    phase: {
      current: 1,
      demandConsumed: 0,
      majorsFormed: 0,
      orCountPerSR: 1,
    },
    round: 1,
    roundType: 'SR',
    playerOrder,
    activePlayerId: playerOrder[0],
    players: playerMap,
    minors: {},
    companies: {},
    map: getSealedMap(playerCount),
    stockMarket: {
      prices: STOCK_PRICES,
      companyPositions: {},
    },
    bank: BANK_TOTAL - totalDistributed,
    allMinorIds: ALL_MINOR_IDS,
    availableMinors: ALL_MINOR_IDS.slice(0, PHASE1_MINOR_COUNT),
    activeAuction: null,
    pendingRevenue: {},
    log: [{
      timestamp: Date.now(),
      playerId: 'system',
      message: `Game started — ${playerCount} players, $${startingCash} each`,
    }],
  }
}
