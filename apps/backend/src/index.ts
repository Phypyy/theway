import Fastify from 'fastify'
import jwt from '@fastify/jwt'
import websocket from '@fastify/websocket'
import { gameRoutes } from './routes/game.js'
import { authRoutes } from './routes/auth.js'
import { wsRoutes } from './ws/index.js'

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required')

const fastify = Fastify({ logger: true })

await fastify.register(jwt, { secret: process.env.JWT_SECRET })
await fastify.register(websocket)
await fastify.register(authRoutes, { prefix: '/api' })
await fastify.register(gameRoutes, { prefix: '/api' })
await fastify.register(wsRoutes)

// auth middleware — verify JWT on protected routes
fastify.addHook('onRequest', async (req, reply) => {
  const open = ['/api/auth/register', '/api/auth/login']
  if (open.includes(req.url)) return
  if (req.url.startsWith('/game/') && req.url.endsWith('/ws')) return
  try {
    await req.jwtVerify()
  } catch {
    reply.code(401).send({ error: 'Unauthorized' })
  }
})

await fastify.listen({ port: Number(process.env.PORT ?? 3001), host: '0.0.0.0' })
