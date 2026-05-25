import type { GameState, PlayerAction } from '@theway/shared'
import { sql } from './client.js'

// ── Game State ────────────────────────────────────────────────────────────────

export async function loadGameState(gameId: string): Promise<GameState | null> {
  const rows = await sql<Array<{ state: GameState; action_count: number }>>`
    SELECT state, action_count
    FROM game_states
    WHERE game_id = ${gameId}
  `
  return rows[0]?.state ?? null
}

export async function saveGameState(
  gameId: string,
  state: GameState,
  actionCount: number
): Promise<void> {
  await sql`
    INSERT INTO game_states (game_id, state, action_count, updated_at)
    VALUES (${gameId}, ${sql.json(state as never)}, ${actionCount}, NOW())
    ON CONFLICT (game_id) DO UPDATE SET
      state        = EXCLUDED.state,
      action_count = EXCLUDED.action_count,
      updated_at   = NOW()
  `
}

// ── Action Log ────────────────────────────────────────────────────────────────

export async function appendAction(
  gameId: string,
  userId: string,
  actionIndex: number,
  action: PlayerAction
): Promise<void> {
  await sql`
    INSERT INTO game_actions (game_id, user_id, action_index, action)
    VALUES (${gameId}, ${userId}, ${actionIndex}, ${sql.json(action as never)})
  `
}

export async function loadActionLog(
  gameId: string,
  fromIndex = 0
): Promise<Array<{ actionIndex: number; userId: string; action: PlayerAction; createdAt: Date }>> {
  const rows = await sql<Array<{
    action_index: number
    user_id: string
    action: PlayerAction
    created_at: Date
  }>>`
    SELECT action_index, user_id, action, created_at
    FROM game_actions
    WHERE game_id = ${gameId}
      AND action_index >= ${fromIndex}
    ORDER BY action_index ASC
  `
  return rows.map((r) => ({
    actionIndex: r.action_index,
    userId: r.user_id,
    action: r.action,
    createdAt: r.created_at,
  }))
}

// ── Games ─────────────────────────────────────────────────────────────────────

export async function getGame(
  gameId: string
): Promise<{ id: string; playerCount: number; status: string } | null> {
  const rows = await sql<Array<{ id: string; player_count: number; status: string }>>`
    SELECT id, player_count, status FROM games WHERE id = ${gameId}
  `
  const row = rows[0]
  if (!row) return null
  return { id: row.id, playerCount: row.player_count, status: row.status }
}

export async function createGame(
  name: string,
  playerCount: number,
  createdBy: string
): Promise<string> {
  const rows = await sql<Array<{ id: string }>>`
    INSERT INTO games (name, player_count, created_by)
    VALUES (${name}, ${playerCount}, ${createdBy})
    RETURNING id
  `
  return rows[0].id
}

export async function getActiveGames(): Promise<Array<{
  id: string
  name: string
  playerCount: number
  currentPlayers: number
  createdAt: Date
}>> {
  return sql`
    SELECT
      g.id,
      g.name,
      g.player_count AS "playerCount",
      COUNT(gp.user_id)::int AS "currentPlayers",
      g.created_at AS "createdAt"
    FROM games g
    LEFT JOIN game_players gp ON gp.game_id = g.id
    WHERE g.status = 'lobby'
    GROUP BY g.id
    ORDER BY g.created_at DESC
    LIMIT 50
  `
}

export async function setGameStatus(
  gameId: string,
  status: 'active' | 'finished'
): Promise<void> {
  const col = status === 'active' ? 'started_at' : 'finished_at'
  await sql`
    UPDATE games
    SET status = ${status}, ${sql(col)} = NOW()
    WHERE id = ${gameId}
  `
}

// ── Players ───────────────────────────────────────────────────────────────────

export async function joinGame(
  gameId: string,
  userId: string,
  playerIndex: number,
  color: string
): Promise<void> {
  await sql`
    INSERT INTO game_players (game_id, user_id, player_index, color)
    VALUES (${gameId}, ${userId}, ${playerIndex}, ${color})
  `
}

export async function getGamePlayers(gameId: string): Promise<Array<{
  userId: string
  username: string
  playerIndex: number
  color: string
}>> {
  return sql`
    SELECT
      gp.user_id AS "userId",
      u.username,
      gp.player_index AS "playerIndex",
      gp.color
    FROM game_players gp
    JOIN users u ON u.id = gp.user_id
    WHERE gp.game_id = ${gameId}
    ORDER BY gp.player_index
  `
}
