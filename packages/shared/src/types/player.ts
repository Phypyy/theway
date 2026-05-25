export interface ShareHolding {
  companyId: string
  shares: number
}

export interface Player {
  id: string
  name: string
  cash: number
  shares: ShareHolding[]
  priorityToken: boolean
  passedFirst: boolean
}

export function playerNetWorth(player: Player, stockPrices: Record<string, number>): number {
  const shareValue = player.shares.reduce((sum, h) => {
    const price = stockPrices[h.companyId] ?? 0
    return sum + h.shares * price
  }, 0)
  return player.cash + shareValue
}
