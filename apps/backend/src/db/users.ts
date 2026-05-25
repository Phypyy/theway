import { sql } from './client.js'

export async function createUser(
  username: string,
  email: string,
  passwordHash: string
): Promise<{ id: string; username: string }> {
  const rows = await sql<Array<{ id: string; username: string }>>`
    INSERT INTO users (username, email, password_hash)
    VALUES (${username}, ${email}, ${passwordHash})
    RETURNING id, username
  `
  return rows[0]
}

export async function findUserByEmail(
  email: string
): Promise<{ id: string; username: string; password_hash: string } | null> {
  const rows = await sql<Array<{ id: string; username: string; password_hash: string }>>`
    SELECT id, username, password_hash
    FROM users
    WHERE email = ${email}
  `
  return rows[0] ?? null
}

export async function findUserById(
  id: string
): Promise<{ id: string; username: string } | null> {
  const rows = await sql<Array<{ id: string; username: string }>>`
    SELECT id, username FROM users WHERE id = ${id}
  `
  return rows[0] ?? null
}
