import type { Hex, HexCoord, HexType, TerrainType, GoodsType, DemandSlot } from '@theway/shared'

function coord(q: number, r: number): HexCoord {
  return { q, r, s: -q - r }
}

function slots(...entries: Array<[GoodsType, number]>): DemandSlot[] {
  return entries.map(([goodsType, max]) => ({ goodsType, tokens: max, maxTokens: max }))
}

function hex(
  q: number,
  r: number,
  type: HexType,
  terrain: TerrainType,
  name?: string,
  demandSlots: DemandSlot[] = [],
  producesGoods?: GoodsType,
  sealedBelow?: number // sealed when playerCount < sealedBelow
): [string, Hex] {
  const c = coord(q, r)
  const key = `${q},${r},${-q - r}`
  return [
    key,
    {
      coord: c,
      type,
      terrain,
      name,
      demandSlots,
      producesGoods,
      tile: undefined,
      stationTokens: [],
      isSealed: (sealedBelow ?? 0) > 0,
    },
  ]
}

// shorthand helpers
const flat  = (q: number, r: number, name?: string, demand?: DemandSlot[], produces?: GoodsType, seal?: number) =>
  hex(q, r, 'empty',       'flat',     name, demand, produces, seal)
const mtn   = (q: number, r: number, name?: string, demand?: DemandSlot[], produces?: GoodsType, seal?: number) =>
  hex(q, r, 'empty',       'mountain', name, demand, produces, seal)
const river = (q: number, r: number, name?: string, demand?: DemandSlot[], produces?: GoodsType, seal?: number) =>
  hex(q, r, 'empty',       'river',    name, demand, produces, seal)
const major = (q: number, r: number, name: string, demand: DemandSlot[]) =>
  hex(q, r, 'major_city',  'flat',     name, demand)
const minor = (q: number, r: number, name: string, demand: DemandSlot[], terrain: TerrainType = 'flat') =>
  hex(q, r, 'minor_city',  terrain,    name, demand)
const prod  = (q: number, r: number, goodsType: GoodsType, terrain: TerrainType = 'flat', seal?: number) =>
  hex(q, r, 'production',  terrain,    undefined, [], goodsType, seal)
const port  = (q: number, r: number, name: string, demand: DemandSlot[]) =>
  hex(q, r, 'offboard',    'flat',     name, demand)

// ─── Map Definition ──────────────────────────────────────────────────────────
// Pointy-top cube coordinates. North = low r, South = high r.
// Geography: North=mountains/coal, Central=rivers/grain, Coastal=manufacturing, South=ports
//
// Sealed regions (isSealed managed server-side by playerCount):
//   r <= -4  → sealed for < 4 players
//   r <= -3  → sealed for < 3 players
// ─────────────────────────────────────────────────────────────────────────────

const hexEntries: Array<[string, Hex]> = [
  // ── FAR NORTH (offboard / sealed ≤3p) ────────────────────────────────────
  port( 0, -5, 'Yunnan',       slots(['coal', 3], ['grain', 3])),         // China off-board

  // ── r = -4 (sealed ≤2p) ──────────────────────────────────────────────────
  mtn(-2, -4, undefined, [], undefined, 3),
  mtn(-1, -4, undefined, [], undefined, 3),
  mtn( 0, -4, undefined, [], undefined, 3),
  mtn( 1, -4, undefined, [], undefined, 3),

  // ── r = -3 (north mountains, sealed ≤2p) ─────────────────────────────────
  mtn(-3, -3, undefined, [], undefined, 3),
  prod(-2, -3, 'coal', 'mountain', 3),                    // northern coal
  mtn(-1, -3, undefined, [], undefined, 3),
  prod( 0, -3, 'coal', 'mountain', 3),                    // northern coal
  mtn( 1, -3, undefined, [], undefined, 3),
  mtn( 2, -3, undefined, [], undefined, 3),

  // ── r = -2 (mountains + coal belt) ───────────────────────────────────────
  mtn(-4, -2),
  prod(-3, -2, 'coal', 'mountain'),                       // Shan plateau coal
  mtn(-2, -2),
  prod(-1, -2, 'coal', 'mountain'),                       // Laos coal
  mtn( 0, -2),
  prod( 1, -2, 'coal', 'mountain'),                       // North Vietnam coal
  mtn( 2, -2),
  prod( 3, -2, 'coal', 'flat'),                           // Gulf of Tonkin coal

  // ── r = -1 ───────────────────────────────────────────────────────────────
  mtn(-5, -1),
  minor(-4, -1, 'Myitkyina',    slots(['coal', 2]),             'mountain'),
  minor(-2, -1, 'Mandalay',     slots(['grain', 2], ['manufactured', 2]), 'flat'),
  minor(-1, -1, 'Lampang',      slots(['grain', 2]),             'mountain'),
  flat(  0, -1),
  minor( 2, -1, 'Hue',          slots(['manufactured', 2]),      'flat'),
  minor( 3, -1, 'Haiphong',     slots(['manufactured', 2]),      'flat'),
  port(  5, -1, 'Hong Kong',    slots(['manufactured', 4], ['coal', 4], ['grain', 4])), // east off-board

  // ── r = 0 (major cities appear) ──────────────────────────────────────────
  port( -6,  0, 'Calcutta',     slots(['grain', 3], ['coal', 3], ['manufactured', 3])), // west off-board
  mtn( -5,  0),
  minor(-3,  0, 'Chiang Mai',   slots(['grain', 2]),             'mountain'),
  river(-2,  0, 'Irrawaddy R.'),
  flat( -1,  0),
  minor( 1,  0, 'Udon Thani',   slots(['grain', 2]),             'flat'),
  river( 2,  0, 'Mekong R.'),
  major( 3,  0, 'Hanoi',        slots(['grain', 3], ['manufactured', 3])),
  flat(  4,  0),

  // ── r = 1 ────────────────────────────────────────────────────────────────
  mtn( -5,  1),
  major(-4,  1, 'Yangon',       slots(['grain', 3], ['manufactured', 3])),
  river(-3,  1, 'Irrawaddy R.'),
  minor(-2,  1, 'Chiang Rai',   slots(['grain', 2]),             'flat'),
  flat( -1,  1),
  minor( 1,  1, 'Nakhon Ratchasima', slots(['grain', 2]),       'flat'),
  river( 2,  1, 'Mekong R.'),
  prod(  3,  1, 'grain', 'flat'),                        // Vietnam coastal grain
  minor( 4,  1, 'Da Nang',      slots(['manufactured', 2]),      'flat'),
  prod(  5,  1, 'manufactured', 'flat'),                  // Vietnam coast manuf.

  // ── r = 2 ────────────────────────────────────────────────────────────────
  prod( -5,  2, 'manufactured', 'flat'),                  // Myanmar coast
  prod( -4,  2, 'grain', 'flat'),                        // Irrawaddy delta grain
  prod( -3,  2, 'grain', 'river'),                       // delta grain
  major(-1,  2, 'Bangkok',      slots(['grain', 3], ['manufactured', 3])),
  river( 0,  2, 'Chao Phraya R.'),
  river( 1,  2, 'Mekong R.'),
  prod(  2,  2, 'grain', 'river'),                       // Mekong valley grain
  minor( 3,  2, 'Phnom Penh',   slots(['grain', 2], ['manufactured', 2]), 'river'),
  prod(  4,  2, 'manufactured', 'flat'),                  // Vietnam coast
  flat(  5,  2),

  // ── r = 3 ────────────────────────────────────────────────────────────────
  flat( -5,  3),
  minor(-4,  3, 'Mergui',       slots(['manufactured', 2]),      'flat'),
  minor(-3,  3, 'Penang',       slots(['manufactured', 2]),      'flat'),
  flat( -2,  3),
  flat( -1,  3),
  prod(  0,  3, 'grain', 'flat'),                        // Thailand central grain
  minor( 1,  3, 'Battambang',   slots(['grain', 2]),             'flat'),
  major( 3,  3, 'Saigon',       slots(['grain', 3], ['manufactured', 3])),
  prod(  4,  3, 'grain', 'river'),                       // Mekong delta grain

  // ── r = 4 ────────────────────────────────────────────────────────────────
  flat( -4,  4),
  minor(-3,  4, 'Phuket',       slots(['manufactured', 2]),      'flat'),
  flat( -2,  4),
  flat( -1,  4),
  prod(  0,  4, 'grain', 'flat'),                        // Thailand south grain
  flat(  1,  4),
  prod(  3,  4, 'grain', 'flat'),                        // Vietnam south grain
  flat(  4,  4),

  // ── r = 5 ────────────────────────────────────────────────────────────────
  flat( -3,  5),
  minor(-2,  5, 'Ipoh',         slots(['manufactured', 2]),      'flat'),
  prod( -1,  5, 'manufactured', 'flat'),                  // Malaysia manuf.
  major( 0,  5, 'Kuala Lumpur', slots(['manufactured', 3], ['grain', 3])),
  prod(  1,  5, 'manufactured', 'flat'),                  // Malaysia coast
  flat(  2,  5),
  flat(  3,  5),

  // ── r = 6 ────────────────────────────────────────────────────────────────
  flat( -2,  6),
  flat( -1,  6),
  flat(  0,  6),
  flat(  1,  6),
  flat(  2,  6),

  // ── r = 7 (5-6p extension) ───────────────────────────────────────────────
  port(  0,  7, 'Singapore',    slots(['manufactured', 4], ['grain', 4], ['coal', 4])),
  flat( -1,  7),
  flat(  1,  7),
]

export const SEA_MAP: Record<string, Hex> = Object.fromEntries(hexEntries)

// Apply sealed status based on player count
export function getSealedMap(playerCount: number): Record<string, Hex> {
  return Object.fromEntries(
    Object.entries(SEA_MAP).map(([key, h]) => {
      let sealed = false
      const { r } = h.coord
      if (playerCount <= 2 && r <= -3) sealed = true
      if (playerCount <= 3 && r <= -4) sealed = true
      // r=7 extension only for 5-6p
      if (playerCount <= 4 && r >= 7) sealed = true
      return [key, { ...h, isSealed: sealed }]
    })
  )
}

// Minor company home hex mapping
export const MINOR_HOME_HEXES: Record<string, string> = {
  minor_myitkyina:          '-4,-1,5',
  minor_mandalay:           '-2,-1,3',
  minor_lampang:            '-1,-1,2',
  minor_chiang_mai:         '-3,0,3',
  minor_chiang_rai:         '-2,1,1',
  minor_udon_thani:         '1,0,-1',
  minor_nakhon_ratchasima:  '1,1,-2',
  minor_hue:                '2,-1,-1',
  minor_haiphong:           '3,-1,-2',
  minor_da_nang:            '4,1,-5',
  minor_phnom_penh:         '3,2,-5',
  minor_battambang:         '1,3,-4',
  minor_penang:             '-3,3,0',
  minor_mergui:             '-4,3,1',
  minor_phuket:             '-3,4,-1',
  minor_ipoh:               '-2,5,-3',
}
