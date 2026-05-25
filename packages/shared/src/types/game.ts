import type { Hex } from './map'
import type { Company, MinorCompany } from './company'
import type { Player } from './player'

export type GamePhase = 1 | 2 | 3

export type RoundType = 'SR' | 'OR'

export interface PhaseState {
  current: GamePhase
  demandConsumed: number
  majorsFormed: number
  orCountPerSR: number
}

export interface StockMarket {
  prices: number[]
  companyPositions: Record<string, number>
}

export const STOCK_PRICES = [
  50, 60, 70, 80, 90, 100, 110, 120, 135, 150, 165, 180, 200, 220, 245, 270, 300
]

export interface AuctionState {
  minorId: string
  openingBid: number
  currentBid: number
  currentBidderId: string | null   // null = no bid placed yet
  biddingOrder: string[]           // players who haven't passed, in turn order
  passedPlayerIds: string[]
}

export interface GameState {
  id: string
  phase: PhaseState
  round: number
  roundType: RoundType
  playerOrder: string[]
  activePlayerId: string
  players: Record<string, Player>
  minors: Record<string, MinorCompany>
  companies: Record<string, Company>
  map: Record<string, Hex>
  stockMarket: StockMarket
  bank: number
  allMinorIds: string[]            // all 10 minor IDs for this game (fixed at start)
  availableMinors: string[]        // minors available for auction this phase
  activeAuction: AuctionState | null
  pendingRevenue: Record<string, number>  // companyId → revenue held for dividend/withhold
  log: GameLogEntry[]
}

export interface GameLogEntry {
  timestamp: number
  playerId: string
  message: string
}
