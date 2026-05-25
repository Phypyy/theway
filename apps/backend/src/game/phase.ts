import type { GameState, GamePhase } from '@theway/shared'
import { releaseMinorsForPhase } from './auction.js'

const PHASE_THRESHOLDS: Record<GamePhase, { demandConsumed: number; majorsFormed: number }> = {
  1: { demandConsumed: 30, majorsFormed: 2 },
  2: { demandConsumed: 70, majorsFormed: 4 },
  3: { demandConsumed: Infinity, majorsFormed: Infinity },
}

const OR_COUNT_PER_PHASE: Record<GamePhase, number> = {
  1: 1,
  2: 2,
  3: 3,
}

export function checkPhaseAdvance(state: GameState): GameState {
  const { current, demandConsumed, majorsFormed } = state.phase
  if (current === 3) return state

  const nextPhase = (current + 1) as GamePhase
  const threshold = PHASE_THRESHOLDS[current]

  const shouldAdvance =
    demandConsumed >= threshold.demandConsumed ||
    majorsFormed >= threshold.majorsFormed

  if (!shouldAdvance) return state

  const newOrCount = OR_COUNT_PER_PHASE[nextPhase]

  const advanced: GameState = {
    ...state,
    phase: {
      ...state.phase,
      current: nextPhase,
      orCountPerSR: newOrCount,
    },
    log: [
      ...state.log,
      {
        timestamp: Date.now(),
        playerId: 'system',
        message: `Phase ${nextPhase} begins — ${newOrCount} OR per SR`,
      },
    ],
  }

  return releaseMinorsForPhase(advanced)
}
