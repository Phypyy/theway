import type { GoodsType } from './map'

export type CompanyStatus =
  | 'minor_available'
  | 'minor_active'
  | 'major_ipo'
  | 'major_active'
  | 'nationalized'
  | 'dissolved'

export type TrainTier = 1 | 2 | 3

export interface Train {
  id: string
  tier: TrainTier
  capacity: number
  range: number
  specialization?: GoodsType
  obsolete: boolean
}

export const TRAIN_STATS: Record<TrainTier, { capacity: number; range: number }> = {
  1: { capacity: 1, range: 3 },
  2: { capacity: 2, range: 5 },
  3: { capacity: 3, range: 8 },
}

export interface Loan {
  id: string
  amount: number
  interestPerOR: number
}

export interface Company {
  id: string
  name: string
  color: string
  status: CompanyStatus
  presidentId: string
  treasury: number
  loans: Loan[]
  trains: Train[]
  stockPrice: number
  sharesOutstanding: number
  sharesInPool: number
  homeHex: string
  tokens: string[]
}

export interface MinorCompany {
  id: string
  name: string
  color: string
  presidentId: string
  treasury: number
  trains: Train[]
  homeHex: string
}
