import type { GameState, AuctionState, MinorCompany } from '@theway/shared'
import { ActionError } from './engine.js'
import { MINOR_HOME_HEXES } from './map/data.js'
import { MINOR_COLORS } from './factory.js'

const MIN_BID = 50  // minimum opening bid = lowest stock price

// ── Start auction ─────────────────────────────────────────────────────────────

export function startAuction(
  state: GameState,
  playerId: string,
  minorId: string,
  openingBid: number
): GameState {
  if (state.activeAuction) throw new ActionError('Auction already in progress')
  if (state.roundType !== 'SR') throw new ActionError('Auctions only happen in Stock Rounds')
  if (!state.availableMinors.includes(minorId)) throw new ActionError(`${minorId} is not available for auction`)
  if (openingBid < MIN_BID) throw new ActionError(`Minimum opening bid is $${MIN_BID}`)

  const player = state.players[playerId]
  if (!player) throw new ActionError('Player not found')
  if (player.cash < openingBid) throw new ActionError('Insufficient cash')

  // bidding order: starts from bidder, wraps around player order
  const myIdx = state.playerOrder.indexOf(playerId)
  const biddingOrder = [
    ...state.playerOrder.slice(myIdx + 1),
    ...state.playerOrder.slice(0, myIdx),
  ].filter((id) => id !== playerId)

  const auction: AuctionState = {
    minorId,
    openingBid,
    currentBid: openingBid,
    currentBidderId: playerId,
    biddingOrder,
    passedPlayerIds: [],
  }

  return {
    ...state,
    activeAuction: auction,
    log: appendLog(state, playerId, `Started auction for ${minorId} — opening bid $${openingBid}`),
  }
}

// ── Place a bid ───────────────────────────────────────────────────────────────

export function placeBid(
  state: GameState,
  playerId: string,
  amount: number
): GameState {
  const auction = requireAuction(state)
  requireBidderTurn(auction, playerId)

  if (amount <= auction.currentBid) {
    throw new ActionError(`Bid must be higher than current bid of $${auction.currentBid}`)
  }

  const player = state.players[playerId]
  if (!player) throw new ActionError('Player not found')
  if (player.cash < amount) throw new ActionError('Insufficient cash')

  // advance bidding order: bidder moves to end, next player is now up
  const [, ...rest] = auction.biddingOrder
  const updatedAuction: AuctionState = {
    ...auction,
    currentBid: amount,
    currentBidderId: playerId,
    biddingOrder: [...rest, playerId],
  }

  return {
    ...state,
    activeAuction: updatedAuction,
    log: appendLog(state, playerId, `Bid $${amount} for ${auction.minorId}`),
  }
}

// ── Pass auction ──────────────────────────────────────────────────────────────

export function passAuction(
  state: GameState,
  playerId: string
): GameState {
  const auction = requireAuction(state)
  requireBidderTurn(auction, playerId)

  const [, ...rest] = auction.biddingOrder
  const updatedAuction: AuctionState = {
    ...auction,
    biddingOrder: rest,
    passedPlayerIds: [...auction.passedPlayerIds, playerId],
  }

  // give priority token to the passing player
  const player = state.players[playerId]
  let next: GameState = {
    ...state,
    activeAuction: updatedAuction,
    players: {
      ...state.players,
      [playerId]: { ...player, priorityToken: true },
    },
    log: appendLog(state, playerId, `Passed auction for ${auction.minorId}`),
  }

  // check if auction is over
  if (isAuctionComplete(updatedAuction)) {
    next = resolveAuction(next)
  }

  return next
}

// ── Resolve auction ───────────────────────────────────────────────────────────

function resolveAuction(state: GameState): GameState {
  const auction = requireAuction(state)
  const { minorId, currentBid, currentBidderId } = auction

  if (!currentBidderId) {
    // no bid placed — minor returns to available pool (no priority token given)
    return {
      ...state,
      activeAuction: null,
      log: appendLog(state, 'system', `Auction for ${minorId} had no bids — minor remains available`),
    }
  }

  const winner = state.players[currentBidderId]
  if (!winner) throw new ActionError('Auction winner not found')
  if (winner.cash < currentBid) throw new ActionError('Winner cannot afford winning bid')

  const homeHex = MINOR_HOME_HEXES[minorId]
  if (!homeHex) throw new ActionError(`No home hex defined for ${minorId}`)

  // derive name from map hex (or fall back to minorId)
  const hexName = state.map[homeHex]?.name ?? minorId

  const newMinor: MinorCompany = {
    id: minorId,
    name: hexName,
    color: MINOR_COLORS[minorId] ?? '#888888',
    presidentId: currentBidderId,
    treasury: currentBid,
    trains: [],
    homeHex,
  }

  const availableMinors = state.availableMinors.filter((id) => id !== minorId)

  return {
    ...state,
    activeAuction: null,
    availableMinors,
    bank: state.bank - currentBid,   // bid comes from winner's cash, goes to bank via minor treasury
    players: { ...state.players, [currentBidderId]: { ...winner, cash: winner.cash - currentBid } },
    minors: { ...state.minors, [minorId]: newMinor },
    log: appendLog(
      state,
      currentBidderId,
      `Won auction for ${hexName} — paid $${currentBid}, becomes president`
    ),
  }
}

// ── Phase drip: release next batch of minors ──────────────────────────────────

const MINOR_DRIP: Record<number, number> = {
  1: 4,  // phase 1 → release 4 minors
  2: 3,  // phase 2 → release 3 minors
  3: 3,  // phase 3 → release last 3 minors
}

export function releaseMinorsForPhase(state: GameState): GameState {
  const { current } = state.phase
  const alreadyReleased = new Set([
    ...state.availableMinors,
    ...Object.keys(state.minors),
  ])

  const unreleased = state.allMinorIds.filter((id) => !alreadyReleased.has(id))
  const count = MINOR_DRIP[current] ?? 0
  const toRelease = unreleased.slice(0, count)

  if (toRelease.length === 0) return state

  return {
    ...state,
    availableMinors: [...state.availableMinors, ...toRelease],
    log: appendLog(
      state,
      'system',
      `Phase ${current}: ${toRelease.length} new minors available for auction`
    ),
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function requireAuction(state: GameState): AuctionState {
  if (!state.activeAuction) throw new ActionError('No active auction')
  return state.activeAuction
}

function requireBidderTurn(auction: AuctionState, playerId: string): void {
  if (auction.biddingOrder[0] !== playerId) {
    throw new ActionError('Not your turn to bid')
  }
}

function isAuctionComplete(auction: AuctionState): boolean {
  // auction ends when biddingOrder is empty (everyone else has passed or bid once after last raise)
  return auction.biddingOrder.length === 0
}

function appendLog(
  state: GameState,
  playerId: string,
  message: string
): import('@theway/shared').GameLogEntry[] {
  return [...state.log, { timestamp: Date.now(), playerId, message }]
}
