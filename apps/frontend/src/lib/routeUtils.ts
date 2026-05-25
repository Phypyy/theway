import type { GoodsType, Hex } from '@theway/shared'

export function autoDetectDeliveries(
  hexKeys: string[],
  gameMap: Record<string, Hex>,
): Array<{ hexKey: string; goodsType: GoodsType }> {
  const deliveries: Array<{ hexKey: string; goodsType: GoodsType }> = []
  const pending: GoodsType[] = []

  for (const key of hexKeys) {
    const hex = gameMap[key]
    if (!hex) continue

    if (hex.type === 'production' && hex.producesGoods) {
      pending.push(hex.producesGoods)
    } else if (
      hex.type === 'major_city' ||
      hex.type === 'minor_city' ||
      hex.type === 'offboard'
    ) {
      for (const goods of pending) {
        const slot = hex.demandSlots.find(
          (s) => s.goodsType === goods && s.tokens > 0,
        )
        if (slot) {
          deliveries.push({ hexKey: key, goodsType: goods })
          pending.splice(pending.indexOf(goods), 1)
          break
        }
      }
    }
  }

  return deliveries
}
