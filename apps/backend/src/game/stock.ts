import type { GameState } from '@theway/shared'
import { STOCK_PRICES } from '@theway/shared'

export function moveStockPrice(
  state: GameState,
  companyId: string,
  steps: number
): GameState {
  const currentIdx = state.stockMarket.companyPositions[companyId] ?? 0
  const newIdx = Math.max(0, Math.min(STOCK_PRICES.length - 1, currentIdx + steps))
  const newPrice = STOCK_PRICES[newIdx]

  return {
    ...state,
    stockMarket: {
      ...state.stockMarket,
      companyPositions: {
        ...state.stockMarket.companyPositions,
        [companyId]: newIdx,
      },
    },
    companies: {
      ...state.companies,
      [companyId]: {
        ...state.companies[companyId],
        stockPrice: newPrice,
      },
    },
  }
}

export function payDividend(state: GameState, companyId: string, revenue: number): GameState {
  const company = state.companies[companyId]
  if (!company) return state

  const perShare = Math.floor(revenue / company.sharesOutstanding)
  const updatedPlayers = { ...state.players }

  for (const [playerId, player] of Object.entries(state.players)) {
    const holding = player.shares.find((s) => s.companyId === companyId)
    if (!holding) continue
    updatedPlayers[playerId] = {
      ...player,
      cash: player.cash + perShare * holding.shares,
    }
  }

  // bank receives shares held in pool
  const nextState = {
    ...state,
    players: updatedPlayers,
    bank: state.bank - revenue + perShare * company.sharesInPool,
  }

  return moveStockPrice(nextState, companyId, +1)
}

export function withhold(state: GameState, companyId: string, revenue: number): GameState {
  const company = state.companies[companyId]
  if (!company) return state

  const nextState = {
    ...state,
    companies: {
      ...state.companies,
      [companyId]: {
        ...company,
        treasury: company.treasury + revenue,
      },
    },
  }

  return moveStockPrice(nextState, companyId, -1)
}
