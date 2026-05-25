import type { GameState, Route, GoodsType, HexType } from '@theway/shared'

const GOODS_VALUE: Record<GoodsType, number> = {
  grain:         20,
  coal:          30,
  manufactured:  40,
}

const PER_HEX_RATE = 10

const DESTINATION_BONUS: Record<HexType, number> = {
  empty:       0,
  production:  0,
  minor_city:  0,
  major_city:  20,
  offboard:    40,
}

const SPECIALIZATION_BONUS = 20

function findTrainByRouteId(trainId: string, state: GameState) {
  for (const company of Object.values(state.companies)) {
    const t = company.trains.find((tr) => tr.id === trainId)
    if (t) return t
  }
  for (const minor of Object.values(state.minors)) {
    const t = minor.trains.find((tr) => tr.id === trainId)
    if (t) return t
  }
  return undefined
}

export function calculateRouteRevenue(route: Route, state: GameState): number {
  let total = 0

  const train = findTrainByRouteId(route.trainId, state)

  for (const delivery of route.goodsDelivered) {
    const destHex = state.map[delivery.hexKey]
    if (!destHex) continue

    const goodsValue = GOODS_VALUE[delivery.goodsType]
    const distance = route.hexKeys.indexOf(delivery.hexKey) + 1
    const destBonus = DESTINATION_BONUS[destHex.type] ?? 0
    const specBonus =
      train?.specialization === delivery.goodsType ? SPECIALIZATION_BONUS : 0

    total += goodsValue + distance * PER_HEX_RATE + destBonus + specBonus
  }

  return total
}

export function calculateTotalRevenue(routes: Route[], state: GameState): number {
  return routes.reduce((sum, route) => sum + calculateRouteRevenue(route, state), 0)
}
