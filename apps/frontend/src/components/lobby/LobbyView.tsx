import { useState, useEffect, useCallback } from 'react'
import type { AuthUser } from '../../hooks/useAuth'
import { getToken } from '../../hooks/useAuth'

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api'

interface GameListing {
  id: string
  name: string
  playerCount: number
  currentPlayers: number
  createdAt: string
}

interface Props {
  user: AuthUser
  onJoinGame: (gameId: string) => void
  onLogout: () => void
}

export function LobbyView({ user, onJoinGame, onLogout }: Props) {
  const [games, setGames]         = useState<GameListing[]>([])
  const [newName, setNewName]     = useState('')
  const [newCount, setNewCount]   = useState(4)
  const [creating, setCreating]   = useState(false)
  const [error, setError]         = useState<string | null>(null)

  const authHeaders = useCallback(() => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getToken() ?? ''}`,
  }), [])

  const fetchGames = useCallback(async () => {
    const res = await fetch(`${API}/games`, { headers: authHeaders() })
    if (res.ok) setGames(await res.json() as GameListing[])
  }, [authHeaders])

  useEffect(() => {
    fetchGames()
    const id = setInterval(fetchGames, 5000)
    return () => clearInterval(id)
  }, [fetchGames])

  async function createGame(e: React.FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    setCreating(true)
    setError(null)
    const res = await fetch(`${API}/games`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ name: newName, playerCount: newCount, userId: user.userId }),
    })
    setCreating(false)
    if (!res.ok) { setError('Failed to create game'); return }
    const { gameId } = await res.json() as { gameId: string }
    onJoinGame(gameId)
  }

  async function joinGame(gameId: string) {
    // TODO: POST /api/game/:id/join — for now go directly
    onJoinGame(gameId)
  }

  return (
    <div style={s.root}>
      <div style={s.header}>
        <span style={s.title}>Theway — Lobby</span>
        <span style={s.user}>
          {user.username}
          <button onClick={onLogout} style={s.logoutBtn}>Logout</button>
        </span>
      </div>

      <div style={s.body}>
        <div style={s.col}>
          <h2 style={s.sectionTitle}>Open Games</h2>
          {games.length === 0 && <p style={s.empty}>No games available. Create one!</p>}
          {games.map((g) => (
            <div key={g.id} style={s.gameCard}>
              <div style={s.gameName}>{g.name}</div>
              <div style={s.gameMeta}>
                {g.currentPlayers}/{g.playerCount} players
              </div>
              <button
                onClick={() => joinGame(g.id)}
                disabled={g.currentPlayers >= g.playerCount}
                style={s.joinBtn}
              >
                {g.currentPlayers >= g.playerCount ? 'Full' : 'Join'}
              </button>
            </div>
          ))}
        </div>

        <div style={s.col}>
          <h2 style={s.sectionTitle}>New Game</h2>
          <form onSubmit={createGame} style={s.form}>
            <input
              style={s.input}
              placeholder="Game name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <label style={s.label}>Players</label>
            <div style={s.countRow}>
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNewCount(n)}
                  style={{ ...s.countBtn, ...(newCount === n ? s.countActive : {}) }}
                >
                  {n}
                </button>
              ))}
            </div>
            {error && <div style={s.error}>{error}</div>}
            <button type="submit" disabled={creating} style={s.createBtn}>
              {creating ? 'Creating…' : 'Create Game'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  root:         { minHeight: '100vh', background: '#0a0a0a', color: '#fff', fontFamily: 'system-ui, sans-serif' },
  header:       { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid #2a2a2a' },
  title:        { fontSize: 18, fontWeight: 800 },
  user:         { fontSize: 13, color: '#aaa', display: 'flex', alignItems: 'center', gap: 12 },
  logoutBtn:    { background: 'none', border: '1px solid #333', color: '#aaa', fontSize: 11, padding: '4px 10px', borderRadius: 4, cursor: 'pointer' },
  body:         { display: 'flex', gap: 32, padding: '32px 24px', maxWidth: 900, margin: '0 auto' },
  col:          { flex: 1 },
  sectionTitle: { fontSize: 14, fontWeight: 700, color: '#aaa', letterSpacing: 1, marginBottom: 16, textTransform: 'uppercase' },
  empty:        { color: '#555', fontSize: 13, fontStyle: 'italic' },
  gameCard:     { background: '#141414', border: '1px solid #2a2a2a', borderRadius: 6, padding: '12px 16px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 12 },
  gameName:     { flex: 1, fontSize: 14, fontWeight: 600 },
  gameMeta:     { fontSize: 12, color: '#666' },
  joinBtn:      { background: '#1d4ed8', border: 'none', color: '#fff', fontSize: 12, fontWeight: 700, padding: '6px 14px', borderRadius: 4, cursor: 'pointer' },
  form:         { display: 'flex', flexDirection: 'column', gap: 12 },
  label:        { fontSize: 12, color: '#aaa' },
  input:        { background: '#1e1e1e', border: '1px solid #333', borderRadius: 4, color: '#fff', fontSize: 13, padding: '10px 12px' },
  countRow:     { display: 'flex', gap: 6 },
  countBtn:     { background: '#1e1e1e', border: '1px solid #333', color: '#aaa', fontSize: 13, width: 36, height: 36, borderRadius: 4, cursor: 'pointer' },
  countActive:  { background: '#1d4ed8', border: '1px solid #1d4ed8', color: '#fff' },
  error:        { color: '#f87171', fontSize: 12 },
  createBtn:    { background: '#16a34a', border: 'none', color: '#fff', fontSize: 13, fontWeight: 700, padding: '10px', borderRadius: 4, cursor: 'pointer' },
}
