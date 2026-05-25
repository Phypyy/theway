-- Theway database schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Users ────────────────────────────────────────────────────────────────────

CREATE TABLE users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  username      TEXT        UNIQUE NOT NULL,
  email         TEXT        UNIQUE NOT NULL,
  password_hash TEXT        NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Games ────────────────────────────────────────────────────────────────────

CREATE TYPE game_status AS ENUM ('lobby', 'active', 'finished');

CREATE TABLE games (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT        NOT NULL,
  status        game_status NOT NULL DEFAULT 'lobby',
  player_count  INT         NOT NULL CHECK (player_count BETWEEN 2 AND 6),
  created_by    UUID        NOT NULL REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at    TIMESTAMPTZ,
  finished_at   TIMESTAMPTZ
);

-- ── Game Players (lobby join order → turn order) ──────────────────────────────

CREATE TABLE game_players (
  game_id      UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES users(id),
  player_index INT  NOT NULL, -- 0-based turn order
  color        TEXT NOT NULL,
  PRIMARY KEY (game_id, user_id),
  UNIQUE (game_id, player_index),
  UNIQUE (game_id, color)
);

-- ── Game State (one row per game — upserted on every action) ─────────────────

CREATE TABLE game_states (
  game_id      UUID        PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE,
  state        JSONB       NOT NULL,
  action_count INT         NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Action Log ───────────────────────────────────────────────────────────────

CREATE TABLE game_actions (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id      UUID        NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  user_id      UUID        NOT NULL REFERENCES users(id),
  action_index INT         NOT NULL, -- sequential per game
  action       JSONB       NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (game_id, action_index)
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX games_status_idx       ON games (status) WHERE status != 'finished';
CREATE INDEX game_actions_game_idx  ON game_actions (game_id, action_index);
CREATE INDEX game_players_user_idx  ON game_players (user_id);
