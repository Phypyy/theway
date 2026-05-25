import type { WebSocket } from '@fastify/websocket'

const rooms = new Map<string, Set<WebSocket>>()

export const gameRooms = {
  join(gameId: string, socket: WebSocket) {
    if (!rooms.has(gameId)) rooms.set(gameId, new Set())
    rooms.get(gameId)!.add(socket)
    socket.on('close', () => rooms.get(gameId)?.delete(socket))
  },

  broadcast(gameId: string, message: unknown) {
    const payload = JSON.stringify(message)
    rooms.get(gameId)?.forEach((socket) => {
      if (socket.readyState === socket.OPEN) socket.send(payload)
    })
  },
}
