import type { FastifyPluginAsync } from 'fastify'
import type { ActionRequest, ActionResponse } from '@theway/shared'
import { applyAction, ActionError } from '../game/engine.js'
import { createInitialGameState } from '../game/factory.js'
import {
  loadGameState, saveGameState, appendAction,
  getActiveGames, createGame, getGame, joinGame, getGamePlayers, setGameStatus,
} from '../db/queries.js'
import { findUserById } from '../db/users.js'
import { gameRooms } from '../ws/rooms.js'

export const gameRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/games', async () => {
    return getActiveGames()
  })

  fastify.post<{ Body: { name: string; playerCount: number; userId: string } }>('/games', async (req, reply) => {
    const { name, playerCount, userId } = req.body

    const creator = await findUserById(userId)
    if (!creator) return reply.code(404).send({ error: 'User not found' })

    const gameId = await createGame(name, playerCount, userId)

    // add creator as player 0
    await joinGame(gameId, userId, 0, '#e74c3c')

    // create initial game state with creator as only player
    const initialState = createInitialGameState(gameId, [
      { id: userId, name: creator.username },
    ])
    await saveGameState(gameId, initialState, 0)

    reply.code(201)
    return { gameId }
  })

  fastify.post<{ Body: { userId: string } }>('/game/:id/join', async (req, reply) => {
    const { id } = req.params as { id: string }
    const { userId } = req.body

    const user = await findUserById(userId)
    if (!user) return reply.code(404).send({ error: 'User not found' })

    const currentState = await loadGameState(id)
    if (!currentState) return reply.code(404).send({ error: 'Game not found' })

    if (currentState.players[userId]) {
      // already in game — just return ok
      return { gameId: id }
    }

    const existingPlayers = await getGamePlayers(id)
    const playerIndex = existingPlayers.length
    const PLAYER_COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c']
    const color = PLAYER_COLORS[playerIndex] ?? '#888'

    await joinGame(id, userId, playerIndex, color)

    // add player to state
    const allPlayers = [
      ...existingPlayers.map((p) => ({ id: p.userId, name: p.username })),
      { id: userId, name: user.username },
    ]
    const newState = createInitialGameState(id, allPlayers)
    await saveGameState(id, newState, 0)

    // auto-start if lobby is now full
    const gameRecord = await getGame(id)
    if (gameRecord && allPlayers.length >= gameRecord.playerCount) {
      await setGameStatus(id, 'active')
    }

    gameRooms.broadcast(id, { type: 'STATE_UPDATE', state: newState })
    return { gameId: id, playerCount: allPlayers.length }
  })

  fastify.get('/game/:id', async (req, reply) => {
    const { id } = req.params as { id: string }
    const state = await loadGameState(id)
    if (!state) return reply.code(404).send({ error: 'Game not found' })
    return state
  })

  fastify.post<{ Body: ActionRequest }>('/game/:id/action', async (req, reply) => {
    const { id } = req.params as { id: string }
    const { playerId, action } = req.body

    const currentState = await loadGameState(id)
    if (!currentState) return reply.code(404).send({ error: 'Game not found' })

    try {
      const newState = applyAction(currentState, playerId, action)
      const actionCount = currentState.log.length
      await Promise.all([
        saveGameState(id, newState, actionCount),
        appendAction(id, playerId, actionCount, action),
      ])
      gameRooms.broadcast(id, { type: 'STATE_UPDATE', state: newState })
      const response: ActionResponse = { ok: true }
      return response
    } catch (err) {
      if (err instanceof ActionError) {
        return reply.code(400).send({ error: err.message })
      }
      throw err
    }
  })
}
