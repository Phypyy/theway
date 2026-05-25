import type { GameState, PlayerAction } from '@theway/shared'
import { calculateTotalRevenue } from './revenue.js'
import { payDividend, withhold, moveStockPrice } from './stock.js'
import { consumeDemandTokens, refillDemandTokens } from './demand.js'
import { checkPhaseAdvance } from './phase.js'
import { validateRoute, validateMinorRoute } from './map/routes.js'
import { TILE_COSTS } from '@theway/shared'
import { startAuction, placeBid, passAuction } from './auction.js'

export class ActionError extends Error {}

export function applyAction(
  state: GameState,
  playerId: string,
  action: PlayerAction
): GameState {
  validateTurn(state, playerId, action)

  switch (action.type) {
    case 'RUN_TRAINS':        return handleRunTrains(state, playerId, action.companyId, action.routes)
    case 'PAY_DIVIDEND':      return handlePayDividend(state, action.companyId)
    case 'WITHHOLD':          return handleWithhold(state, action.companyId)
    case 'LAY_TILE':          return handleLayTile(state, playerId, action)
    case 'BUY_TRAIN':         return handleBuyTrain(state, playerId, action)
    case 'TAKE_LOAN':         return handleTakeLoan(state, action.companyId)
    case 'BUY_SHARE':         return handleBuyShare(state, playerId, action.companyId, action.shares)
    case 'SELL_SHARES':       return handleSellShares(state, playerId, action.companyId, action.shares)
    case 'BID_MINOR':         return handleBidMinor(state, playerId, action.minorId, action.amount)
    case 'PASS_AUCTION':      return handlePassAuction(state, playerId)
    case 'PASS_SR':           return handlePassSR(state, playerId)
    case 'MERGE_MINORS':      return handleMergeMinors(state, playerId, action.minorAId, action.minorBId)
    case 'ACQUIRE_MINOR':     return handleAcquireMinor(state, playerId, action.companyId, action.minorId, action.price)
    case 'PLACE_TOKEN':       return handlePlaceToken(state, action.companyId, action.hexKey)
    default:
      throw new ActionError(`Unknown action type`)
  }
}

function validateTurn(state: GameState, playerId: string, action: PlayerAction): void {
  if (state.activePlayerId !== playerId) {
    throw new ActionError('Not your turn')
  }
}

function handleRunTrains(
  state: GameState,
  playerId: string,
  companyId: string,
  routes: import('@theway/shared').Route[]
): GameState {
  const isMinor   = companyId in state.minors
  const isMajor   = companyId in state.companies
  if (!isMinor && !isMajor) throw new ActionError('Company not found')

  const entity = isMinor ? state.minors[companyId] : state.companies[companyId]
  if (entity.presidentId !== playerId) throw new ActionError('Not your company')

  for (const route of routes) {
    const err = isMinor
      ? validateMinorRoute(route, companyId, state)
      : validateRoute(route, companyId, state)
    if (err) throw new ActionError(err)
  }

  const revenue = calculateTotalRevenue(routes, state)
  let next = consumeDemandTokens(state, routes)
  next = checkPhaseAdvance(next)

  if (isMinor) {
    // forced dividend: 50% president, 50% treasury
    const presidentCut = Math.floor(revenue / 2)
    const treasuryCut  = revenue - presidentCut
    const minor     = next.minors[companyId]
    const president = next.players[minor.presidentId]
    if (!president) throw new ActionError('Minor president not found')
    return {
      ...next,
      minors: {
        ...next.minors,
        [companyId]: { ...minor, treasury: minor.treasury + treasuryCut },
      },
      players: {
        ...next.players,
        [minor.presidentId]: { ...president, cash: president.cash + presidentCut },
      },
      bank: next.bank - revenue,
      log: appendLog(next, playerId,
        `${minor.name} earned $${revenue} ($${presidentCut} to president, $${treasuryCut} to treasury)`),
    }
  }

  // major company: pay loan interest before storing pending revenue
  const company       = next.companies[companyId]
  const totalInterest = company.loans.reduce((sum, l) => sum + l.interestPerOR, 0)

  let afterInterest = next
  if (totalInterest > 0) {
    afterInterest = {
      ...next,
      companies: {
        ...next.companies,
        [companyId]: { ...company, treasury: company.treasury - totalInterest },
      },
      bank: next.bank + totalInterest,
    }
  }

  const netRevenue = Math.max(0, revenue - totalInterest)
  return {
    ...afterInterest,
    pendingRevenue: { ...afterInterest.pendingRevenue, [companyId]: netRevenue },
    log: appendLog(afterInterest, playerId,
      `${company.name} ran trains for $${revenue}${totalInterest > 0 ? ` (−$${totalInterest} interest)` : ''}, $${netRevenue} pending`),
  }
}

function handlePayDividend(state: GameState, companyId: string): GameState {
  const revenue = state.pendingRevenue[companyId] ?? 0
  const next = payDividend(state, companyId, revenue)
  const { [companyId]: _, ...remaining } = next.pendingRevenue
  return { ...next, pendingRevenue: remaining }
}

function handleWithhold(state: GameState, companyId: string): GameState {
  const revenue = state.pendingRevenue[companyId] ?? 0
  const next = withhold(state, companyId, revenue)
  const { [companyId]: _, ...remaining } = next.pendingRevenue
  return { ...next, pendingRevenue: remaining }
}

function handleLayTile(state: GameState, playerId: string, action: import('@theway/shared').LayTileAction): GameState {
  const hex = state.map[action.hexKey]
  if (!hex) throw new ActionError('Invalid hex')
  if (hex.isSealed) throw new ActionError('Hex is sealed for this player count')
  if (hex.type === 'offboard') throw new ActionError('Cannot lay tile on off-board hex')

  // enforce upgrade order
  if (hex.tile) {
    const TIER_ORDER: Record<string, number> = { basic: 0, advanced: 1, terminal: 2 }
    if ((TIER_ORDER[action.tier] ?? -1) <= TIER_ORDER[hex.tile.tier]) {
      throw new ActionError(`Must upgrade to higher tier than existing ${hex.tile.tier}`)
    }
  }

  const cost = TILE_COSTS[action.tier][hex.terrain]

  // deduct from minor or major treasury
  const { companyId } = action
  const isMinor = companyId in state.minors
  const isMajor = companyId in state.companies
  if (!isMinor && !isMajor) throw new ActionError('Company not found')

  const entity = isMinor ? state.minors[companyId] : state.companies[companyId]
  if (entity.presidentId !== playerId) throw new ActionError('Not your company')
  if (entity.treasury < cost) throw new ActionError(`Insufficient treasury: need $${cost}, have $${entity.treasury}`)

  const newMap = {
    ...state.map,
    [action.hexKey]: {
      ...hex,
      tile: { tier: action.tier, rotation: action.rotation, connections: [] },
    },
  }

  if (isMinor) {
    const minor = state.minors[companyId]
    return {
      ...state,
      map: newMap,
      minors: { ...state.minors, [companyId]: { ...minor, treasury: minor.treasury - cost } },
      bank: state.bank + cost,
      log: appendLog(state, playerId, `${minor.name} laid ${action.tier} tile at ${action.hexKey} for $${cost}`),
    }
  }

  const company = state.companies[companyId]
  return {
    ...state,
    map: newMap,
    companies: { ...state.companies, [companyId]: { ...company, treasury: company.treasury - cost } },
    bank: state.bank + cost,
    log: appendLog(state, playerId, `${company.name} laid ${action.tier} tile at ${action.hexKey} for $${cost}`),
  }
}

const TRAIN_PRICES: Record<number, number> = { 1: 100, 2: 200, 3: 350 }

function handleBuyTrain(state: GameState, playerId: string, action: import('@theway/shared').BuyTrainAction): GameState {
  const price = TRAIN_PRICES[action.tier]
  if (!price) throw new ActionError('Invalid train tier')

  const isMinor = action.companyId in state.minors
  const isMajor = action.companyId in state.companies
  if (!isMinor && !isMajor) throw new ActionError('Company not found')

  const entity = isMinor ? state.minors[action.companyId] : state.companies[action.companyId]
  if (entity.presidentId !== playerId) throw new ActionError('Not your company')
  if (entity.treasury < price) throw new ActionError('Insufficient treasury')

  const newTrain: import('@theway/shared').Train = {
    id: `train-${Date.now()}`,
    tier: action.tier,
    capacity: action.tier === 1 ? 1 : action.tier === 2 ? 2 : 3,
    range:    action.tier === 1 ? 3 : action.tier === 2 ? 5 : 8,
    specialization: action.specialization,
    obsolete: false,
  }

  if (isMinor) {
    const minor = state.minors[action.companyId]
    return {
      ...state,
      minors: {
        ...state.minors,
        [action.companyId]: { ...minor, treasury: minor.treasury - price, trains: [...minor.trains, newTrain] },
      },
      bank: state.bank + price,
      log: appendLog(state, playerId, `${minor.name} bought Tier ${action.tier} train for $${price}`),
    }
  }

  const company = state.companies[action.companyId]
  return {
    ...state,
    companies: {
      ...state.companies,
      [action.companyId]: { ...company, treasury: company.treasury - price, trains: [...company.trains, newTrain] },
    },
    bank: state.bank + price,
    log: appendLog(state, playerId, `${company.name} bought Tier ${action.tier} train for $${price}`),
  }
}

function handleTakeLoan(state: GameState, companyId: string): GameState {
  const company = state.companies[companyId]
  if (!company) throw new ActionError('Company not found')

  const LOAN_AMOUNT = 100
  const LOAN_INTEREST = 10
  const maxLoans = Math.floor(3 * company.stockPrice * company.sharesOutstanding / LOAN_AMOUNT)

  if (company.loans.length >= maxLoans) throw new ActionError('Loan limit reached')

  const newLoan: import('@theway/shared').Loan = {
    id: `loan-${Date.now()}`,
    amount: LOAN_AMOUNT,
    interestPerOR: LOAN_INTEREST,
  }

  return {
    ...state,
    companies: {
      ...state.companies,
      [companyId]: {
        ...company,
        treasury: company.treasury + LOAN_AMOUNT,
        loans: [...company.loans, newLoan],
      },
    },
    bank: state.bank - LOAN_AMOUNT,
  }
}

function handleBuyShare(state: GameState, playerId: string, companyId: string, shares: number): GameState {
  const company = state.companies[companyId]
  const player = state.players[playerId]
  if (!company || !player) throw new ActionError('Not found')

  const cost = company.stockPrice * shares
  if (player.cash < cost) throw new ActionError('Insufficient cash')
  if (company.sharesInPool < shares) throw new ActionError('Not enough shares in pool')

  const existingHolding = player.shares.find((s) => s.companyId === companyId)
  const updatedShares = existingHolding
    ? player.shares.map((s) => s.companyId === companyId ? { ...s, shares: s.shares + shares } : s)
    : [...player.shares, { companyId, shares }]

  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: { ...player, cash: player.cash - cost, shares: updatedShares },
    },
    companies: {
      ...state.companies,
      [companyId]: { ...company, sharesInPool: company.sharesInPool - shares },
    },
    bank: state.bank + cost,
  }
}

function handleSellShares(state: GameState, playerId: string, companyId: string, shares: number): GameState {
  const company = state.companies[companyId]
  const player = state.players[playerId]
  if (!company || !player) throw new ActionError('Not found')

  const holding = player.shares.find((s) => s.companyId === companyId)
  if (!holding || holding.shares < shares) throw new ActionError('Not enough shares to sell')

  const proceeds = company.stockPrice * shares
  const updatedShares = player.shares.map((s) =>
    s.companyId === companyId ? { ...s, shares: s.shares - shares } : s
  ).filter((s) => s.shares > 0)

  let next: GameState = {
    ...state,
    players: {
      ...state.players,
      [playerId]: { ...player, cash: player.cash + proceeds, shares: updatedShares },
    },
    companies: {
      ...state.companies,
      [companyId]: { ...company, sharesInPool: company.sharesInPool + shares },
    },
    bank: state.bank - proceeds,
  }

  return moveStockPriceDown(next, companyId, shares)
}

function handleBidMinor(state: GameState, playerId: string, minorId: string, amount: number): GameState {
  // if no active auction → start one; if active → place a bid
  if (!state.activeAuction) {
    return startAuction(state, playerId, minorId, amount)
  }
  if (state.activeAuction.minorId !== minorId) {
    throw new ActionError(`Auction is active for ${state.activeAuction.minorId}, not ${minorId}`)
  }
  return placeBid(state, playerId, amount)
}

function handlePassAuction(state: GameState, playerId: string): GameState {
  return passAuction(state, playerId)
}

function handlePassSR(state: GameState, playerId: string): GameState {
  const player = state.players[playerId]
  if (!player) throw new ActionError('Player not found')
  // mark player as passed; first to pass gets SR priority next round
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: { ...player, passedFirst: !Object.values(state.players).some((p) => p.passedFirst) },
    },
  }
}

function handleMergeMinors(state: GameState, playerId: string, minorAId: string, minorBId: string): GameState {
  const minorA = state.minors[minorAId]
  const minorB = state.minors[minorBId]
  if (!minorA || !minorB) throw new ActionError('Minor not found')

  const largerMinor = minorA.treasury >= minorB.treasury ? minorA : minorB
  const smallerMinor = largerMinor === minorA ? minorB : minorA

  const majorId = `major-${Date.now()}`
  const newMajor: import('@theway/shared').Company = {
    id: majorId,
    name: `${largerMinor.name} & Co.`,
    color: largerMinor.color,
    status: 'major_ipo',
    presidentId: largerMinor.presidentId,
    treasury: minorA.treasury + minorB.treasury,
    loans: [],
    trains: [...minorA.trains, ...minorB.trains],
    stockPrice: 100, // starting price at IPO — TODO: let president set par
    sharesOutstanding: 5,
    sharesInPool: 2, // 2 president shares assigned + 1 other = 3; 2 IPO
    homeHex: largerMinor.homeHex,
    tokens: [],
  }

  // assign 2 shares to larger minor president, 1 to smaller
  const assignShares = (pid: string, count: number, s: GameState): GameState => {
    const player = s.players[pid]
    if (!player) return s
    const existing = player.shares.find((h) => h.companyId === majorId)
    return {
      ...s,
      players: {
        ...s.players,
        [pid]: {
          ...player,
          shares: existing
            ? player.shares.map((h) => h.companyId === majorId ? { ...h, shares: h.shares + count } : h)
            : [...player.shares, { companyId: majorId, shares: count }],
        },
      },
    }
  }

  const updatedMinors = { ...state.minors }
  delete updatedMinors[minorAId]
  delete updatedMinors[minorBId]

  let next: GameState = {
    ...state,
    minors: updatedMinors,
    companies: { ...state.companies, [majorId]: newMajor },
    phase: { ...state.phase, majorsFormed: state.phase.majorsFormed + 1 },
  }
  next = assignShares(largerMinor.presidentId, 2, next)
  next = assignShares(smallerMinor.presidentId, 1, next)
  next = checkPhaseAdvance(next)

  return {
    ...next,
    log: appendLog(next, playerId, `${minorAId} + ${minorBId} merged into ${majorId}`),
  }
}

function handleAcquireMinor(state: GameState, playerId: string, companyId: string, minorId: string, price: number): GameState {
  const company = state.companies[companyId]
  const minor = state.minors[minorId]
  if (!company || !minor) throw new ActionError('Not found')
  if (company.treasury < price) throw new ActionError('Insufficient treasury')

  const minorPresident = state.players[minor.presidentId]
  if (!minorPresident) throw new ActionError('Minor president not found')

  const updatedMinors = { ...state.minors }
  delete updatedMinors[minorId]

  return {
    ...state,
    minors: updatedMinors,
    companies: {
      ...state.companies,
      [companyId]: {
        ...company,
        treasury: company.treasury - price + minor.treasury,
        trains: [...company.trains, ...minor.trains],
      },
    },
    players: {
      ...state.players,
      [minor.presidentId]: {
        ...minorPresident,
        cash: minorPresident.cash + price,
      },
    },
    log: appendLog(state, playerId, `${companyId} acquired ${minorId} for $${price}`),
  }
}

function handlePlaceToken(state: GameState, companyId: string, hexKey: string): GameState {
  const hex = state.map[hexKey]
  if (!hex) throw new ActionError('Invalid hex')

  return {
    ...state,
    map: {
      ...state.map,
      [hexKey]: {
        ...hex,
        stationTokens: [...hex.stationTokens, companyId],
      },
    },
  }
}

function findCompanyByTrain(state: GameState, trainId: string): string | null {
  for (const [id, company] of Object.entries(state.companies)) {
    if (company.trains.some((t) => t.id === trainId)) return id
  }
  return null
}

function moveStockPriceDown(state: GameState, companyId: string, sharesCount: number): GameState {
  return moveStockPrice(state, companyId, -sharesCount)
}

function appendLog(state: GameState, playerId: string, message: string): import('@theway/shared').GameLogEntry[] {
  return [...state.log, { timestamp: Date.now(), playerId, message }]
}
