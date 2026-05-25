import type { GameState, HexCoord, Route, GoodsType, Train } from '@theway/shared'

// ── Cube coordinate helpers ───────────────────────────────────────────────────

function parseKey(key: string): HexCoord {
  const [q, r, s] = key.split(',').map(Number)
  return { q, r, s }
}

function areAdjacent(a: HexCoord, b: HexCoord): boolean {
  // cube coords: adjacent iff exactly two coords differ by 1
  return (
    Math.abs(a.q - b.q) +
    Math.abs(a.r - b.r) +
    Math.abs(a.s - b.s)
  ) === 2
}

// ── Path validation ───────────────────────────────────────────────────────────

function isPathConnected(hexKeys: string[], state: GameState): string | null {
  if (hexKeys.length < 2) return 'Route must include at least 2 hexes'

  for (let i = 0; i < hexKeys.length - 1; i++) {
    const a = parseKey(hexKeys[i])
    const b = parseKey(hexKeys[i + 1])

    if (!areAdjacent(a, b)) {
      return `Hexes ${hexKeys[i]} and ${hexKeys[i + 1]} are not adjacent`
    }

    const hexA = state.map[hexKeys[i]]
    const hexB = state.map[hexKeys[i + 1]]
    if (!hexA || !hexB) return `Hex not found: ${hexKeys[i]}`
    if (hexA.isSealed || hexB.isSealed) return 'Route passes through sealed hex'

    // cities connect in all directions; track tiles checked via connection edges
    if (!hexesAreTrackConnected(hexKeys[i], hexKeys[i + 1], state)) {
      return `No track connection between ${hexKeys[i]} and ${hexKeys[i + 1]}`
    }
  }

  return null
}

function hexesAreTrackConnected(keyA: string, keyB: string, state: GameState): boolean {
  const hexA = state.map[keyA]
  const hexB = state.map[keyB]
  if (!hexA || !hexB) return false

  // cities always accept connections in all directions
  const aIsCity = hexA.type === 'major_city' || hexA.type === 'minor_city' || hexA.type === 'offboard'
  const bIsCity = hexB.type === 'major_city' || hexB.type === 'minor_city' || hexB.type === 'offboard'

  if (aIsCity && bIsCity) return true // city-to-city: connected if adjacent and both have track
  if (aIsCity || bIsCity) {
    // one side is city: needs a tile on the non-city hex pointing toward city
    const trackHex = aIsCity ? hexB : hexA
    return trackHex.tile !== undefined // tile must be laid
  }

  // both are track hexes: both need tiles
  return hexA.tile !== undefined && hexB.tile !== undefined
}

// ── Station check ─────────────────────────────────────────────────────────────

function routeHasCompanyStation(hexKeys: string[], companyId: string, state: GameState): boolean {
  return hexKeys.some((key) => {
    const hex = state.map[key]
    return hex?.stationTokens.includes(companyId)
  })
}

// ── Delivery validation ───────────────────────────────────────────────────────

function validateDeliveries(
  route: Route,
  train: Train,
  state: GameState
): string | null {
  if (route.goodsDelivered.length > train.capacity) {
    return `Train capacity is ${train.capacity}, route delivers ${route.goodsDelivered.length}`
  }

  // check each delivery
  for (const delivery of route.goodsDelivered) {
    if (!route.hexKeys.includes(delivery.hexKey)) {
      return `Delivery destination ${delivery.hexKey} is not on the route`
    }

    const destHex = state.map[delivery.hexKey]
    if (!destHex) return `Destination hex ${delivery.hexKey} not found`

    // destination must be a city or offboard with demand for this goods type
    const validDest = destHex.type === 'major_city' || destHex.type === 'minor_city' || destHex.type === 'offboard'
    if (!validDest) return `${delivery.hexKey} is not a valid delivery destination`

    const slot = destHex.demandSlots.find(
      (s) => s.goodsType === delivery.goodsType && s.tokens > 0
    )
    if (!slot) {
      return `No ${delivery.goodsType} demand token at ${destHex.name ?? delivery.hexKey}`
    }

    // goods source: production hex for this goods type must appear on route BEFORE destination
    const goodsSource = findGoodsSource(route.hexKeys, delivery.hexKey, delivery.goodsType, state)
    if (!goodsSource) {
      return `No ${delivery.goodsType} production hex found on route before ${destHex.name ?? delivery.hexKey}`
    }
  }

  // check for duplicate deliveries to same slot
  const destCounts = new Map<string, Map<GoodsType, number>>()
  for (const d of route.goodsDelivered) {
    if (!destCounts.has(d.hexKey)) destCounts.set(d.hexKey, new Map())
    const typeCount = destCounts.get(d.hexKey)!
    const current = typeCount.get(d.goodsType) ?? 0
    typeCount.set(d.goodsType, current + 1)

    const hex = state.map[d.hexKey]
    const slot = hex?.demandSlots.find((s) => s.goodsType === d.goodsType)
    if (slot && current + 1 > slot.tokens) {
      return `Not enough ${d.goodsType} demand tokens at ${hex?.name ?? d.hexKey}`
    }
  }

  return null
}

function findGoodsSource(
  hexKeys: string[],
  destKey: string,
  goodsType: GoodsType,
  state: GameState
): string | null {
  const destIdx = hexKeys.indexOf(destKey)
  for (let i = 0; i < destIdx; i++) {
    const hex = state.map[hexKeys[i]]
    if (hex?.type === 'production' && hex.producesGoods === goodsType) {
      return hexKeys[i]
    }
  }
  return null
}

// ── Main validator ────────────────────────────────────────────────────────────

export function validateRoute(
  route: Route,
  companyId: string,
  state: GameState
): string | null {
  // find the train
  const company = state.companies[companyId]
  if (!company) return 'Company not found'

  const train = company.trains.find((t) => t.id === route.trainId)
  if (!train) return 'Train not found'
  if (train.obsolete) return 'Train is obsolete and cannot run'

  // range check
  if (route.hexKeys.length - 1 > train.range) {
    return `Route length ${route.hexKeys.length - 1} exceeds train range ${train.range}`
  }

  // path connectivity
  const connErr = isPathConnected(route.hexKeys, state)
  if (connErr) return connErr

  // station check
  if (!routeHasCompanyStation(route.hexKeys, companyId, state)) {
    return `Route must pass through a ${company.name} station token`
  }

  // delivery validation
  const deliveryErr = validateDeliveries(route, train, state)
  if (deliveryErr) return deliveryErr

  return null
}

// ── Minor company validator (no station token required — uses home hex) ────────

export function validateMinorRoute(
  route: Route,
  minorId: string,
  state: GameState
): string | null {
  const minor = state.minors[minorId]
  if (!minor) return 'Minor company not found'

  const train = minor.trains.find((t) => t.id === route.trainId)
  if (!train) return 'Train not found'
  if (train.obsolete) return 'Train is obsolete'

  if (route.hexKeys.length - 1 > train.range) {
    return `Route length ${route.hexKeys.length - 1} exceeds train range ${train.range}`
  }

  // minor uses home hex as implicit station
  if (!route.hexKeys.includes(minor.homeHex)) {
    return `Minor route must include home hex ${minor.homeHex}`
  }

  const connErr = isPathConnected(route.hexKeys, state)
  if (connErr) return connErr

  const deliveryErr = validateDeliveries(route, train, state)
  if (deliveryErr) return deliveryErr

  return null
}

// ── Reachability (for UI hint: which hexes can this train reach?) ────────────

export function reachableHexes(
  startKey: string,
  range: number,
  state: GameState
): Set<string> {
  const visited = new Set<string>()
  const queue: Array<{ key: string; steps: number }> = [{ key: startKey, steps: 0 }]

  while (queue.length > 0) {
    const { key, steps } = queue.shift()!
    if (visited.has(key)) continue
    visited.add(key)
    if (steps >= range) continue

    const coord = parseKey(key)
    const neighbors: HexCoord[] = [
      { q: coord.q + 1, r: coord.r - 1, s: coord.s },
      { q: coord.q - 1, r: coord.r + 1, s: coord.s },
      { q: coord.q + 1, r: coord.r,     s: coord.s - 1 },
      { q: coord.q - 1, r: coord.r,     s: coord.s + 1 },
      { q: coord.q,     r: coord.r + 1, s: coord.s - 1 },
      { q: coord.q,     r: coord.r - 1, s: coord.s + 1 },
    ]

    for (const n of neighbors) {
      const nKey = `${n.q},${n.r},${n.s}`
      const hex = state.map[nKey]
      if (!hex || hex.isSealed || visited.has(nKey)) continue
      queue.push({ key: nKey, steps: steps + 1 })
    }
  }

  return visited
}
