import type { FastifyPluginAsync } from 'fastify'
import bcrypt from 'bcrypt'
import { createUser, findUserByEmail } from '../db/users.js'

const SALT_ROUNDS = 12

interface RegisterBody { username: string; email: string; password: string }
interface LoginBody    { email: string; password: string }

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: RegisterBody }>('/auth/register', async (req, reply) => {
    const { username, email, password } = req.body

    if (!username || !email || !password) {
      return reply.code(400).send({ error: 'username, email, password required' })
    }
    if (password.length < 8) {
      return reply.code(400).send({ error: 'Password must be at least 8 characters' })
    }

    try {
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
      const user = await createUser(username, email, passwordHash)
      const token = fastify.jwt.sign({ userId: user.id, username: user.username })
      return { token, userId: user.id, username: user.username }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ''
      if (msg.includes('unique')) {
        return reply.code(409).send({ error: 'Username or email already taken' })
      }
      throw err
    }
  })

  fastify.post<{ Body: LoginBody }>('/auth/login', async (req, reply) => {
    const { email, password } = req.body

    if (!email || !password) {
      return reply.code(400).send({ error: 'email and password required' })
    }

    const user = await findUserByEmail(email)
    if (!user) return reply.code(401).send({ error: 'Invalid credentials' })

    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return reply.code(401).send({ error: 'Invalid credentials' })

    const token = fastify.jwt.sign({ userId: user.id, username: user.username })
    return { token, userId: user.id, username: user.username }
  })
}
