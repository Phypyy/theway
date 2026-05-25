import type { FastifyPluginAsync } from 'fastify'
import { gameRooms } from './rooms.js'

export const wsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/game/:id/ws', { websocket: true }, (socket, req) => {
    const { id } = req.params as { id: string }
    gameRooms.join(id, socket)
  })
}
