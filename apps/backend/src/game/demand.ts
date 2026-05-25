import type { GameState, Route } from '@theway/shared'

export function consumeDemandTokens(state: GameState, routes: Route[]): GameState {
  const updatedMap = { ...state.map }
  let totalConsumed = 0

  for (const route of routes) {
    for (const delivery of route.goodsDelivered) {
      const hex = updatedMap[delivery.hexKey]
      if (!hex) continue

      const slotIdx = hex.demandSlots.findIndex(
        (s) => s.goodsType === delivery.goodsType && s.tokens > 0
      )
      if (slotIdx === -1) continue

      const updatedSlots = hex.demandSlots.map((s, i) =>
        i === slotIdx ? { ...s, tokens: s.tokens - 1 } : s
      )

      updatedMap[delivery.hexKey] = { ...hex, demandSlots: updatedSlots }
      totalConsumed++
    }
  }

  return {
    ...state,
    map: updatedMap,
    phase: {
      ...state.phase,
      demandConsumed: state.phase.demandConsumed + totalConsumed,
    },
  }
}

// called at the start of each SR
export function refillDemandTokens(state: GameState): GameState {
  const updatedMap = Object.fromEntries(
    Object.entries(state.map).map(([key, hex]) => [
      key,
      {
        ...hex,
        demandSlots: hex.demandSlots.map((slot) => ({
          ...slot,
          tokens: Math.min(slot.tokens + 1, slot.maxTokens),
        })),
      },
    ])
  )

  return { ...state, map: updatedMap }
}
