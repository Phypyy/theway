export type GoodsType = 'grain' | 'coal' | 'manufactured'

export type TerrainType = 'flat' | 'river' | 'mountain'

export type HexType =
  | 'empty'
  | 'minor_city'
  | 'major_city'
  | 'production'
  | 'offboard'

export type TileTier = 'basic' | 'advanced' | 'terminal'

export interface HexCoord {
  q: number
  r: number
  s: number
}

export interface DemandSlot {
  goodsType: GoodsType
  tokens: number
  maxTokens: number
}

export interface Hex {
  coord: HexCoord
  type: HexType
  terrain: TerrainType
  name?: string
  demandSlots: DemandSlot[]
  producesGoods?: GoodsType
  tile?: PlacedTile
  stationTokens: string[]
  isSealed: boolean
}

export interface PlacedTile {
  tier: TileTier
  rotation: number
  connections: number[]
}

export interface TileCost {
  flat: number
  river: number
  mountain: number
}

export const TILE_COSTS: Record<TileTier, TileCost> = {
  basic:    { flat: 0,   river: 20,  mountain: 40  },
  advanced: { flat: 20,  river: 40,  mountain: 80  },
  terminal: { flat: 60,  river: 80,  mountain: 120 },
}
