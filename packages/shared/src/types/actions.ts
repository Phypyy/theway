import type { GoodsType, TileTier } from './map'
import type { TrainTier } from './company'

export type ActionType =
  | 'BID_MINOR'
  | 'PASS_AUCTION'
  | 'LAY_TILE'
  | 'PLACE_TOKEN'
  | 'RUN_TRAINS'
  | 'PAY_DIVIDEND'
  | 'WITHHOLD'
  | 'BUY_TRAIN'
  | 'TAKE_LOAN'
  | 'MERGE_MINORS'
  | 'ACQUIRE_MINOR'
  | 'BUY_SHARE'
  | 'SELL_SHARES'
  | 'PASS_SR'

export interface BidMinorAction {
  type: 'BID_MINOR'
  minorId: string
  amount: number
}

export interface LayTileAction {
  type: 'LAY_TILE'
  companyId: string
  hexKey: string
  tier: TileTier
  rotation: number
}

export interface RunTrainsAction {
  type: 'RUN_TRAINS'
  companyId: string
  routes: Route[]
}

export interface Route {
  trainId: string
  hexKeys: string[]
  goodsDelivered: Array<{ hexKey: string; goodsType: GoodsType }>
}

export interface BuyTrainAction {
  type: 'BUY_TRAIN'
  companyId: string
  tier: TrainTier
  specialization?: GoodsType
}

export interface MergeMinorsAction {
  type: 'MERGE_MINORS'
  minorAId: string
  minorBId: string
}

export interface AcquireMinorAction {
  type: 'ACQUIRE_MINOR'
  companyId: string
  minorId: string
  price: number
}

export type PlayerAction =
  | BidMinorAction
  | LayTileAction
  | RunTrainsAction
  | BuyTrainAction
  | MergeMinorsAction
  | AcquireMinorAction
  | { type: 'PASS_AUCTION' }
  | { type: 'PAY_DIVIDEND'; companyId: string }
  | { type: 'WITHHOLD'; companyId: string }
  | { type: 'PLACE_TOKEN'; companyId: string; hexKey: string }
  | { type: 'TAKE_LOAN'; companyId: string }
  | { type: 'BUY_SHARE'; companyId: string; shares: number }
  | { type: 'SELL_SHARES'; companyId: string; shares: number }
  | { type: 'PASS_SR' }

export interface ActionRequest {
  gameId: string
  playerId: string
  action: PlayerAction
}

export interface ActionResponse {
  ok: boolean
  error?: string
}
