import { useState } from 'react'

interface Props {
  onRegister: (username: string, email: string, password: string) => Promise<string | null>
  onLogin:    (email: string, password: string) => Promise<string | null>
}

export function AuthForm({ onRegister, onLogin }: Props) {
  const [mode, setMode]         = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState<string | null>(null)
  const [loading, setLoading]   = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const err = mode === 'login'
      ? await onLogin(email, password)
      : await onRegister(username, email, password)
    setLoading(false)
    if (err) setError(err)
  }

  return (
    <div style={s.root}>
      <div style={s.card}>
        <h1 style={s.title}>Theway</h1>
        <p style={s.sub}>Southeast Asia railway economics</p>

        <div style={s.tabs}>
          {(['login', 'register'] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} style={{ ...s.tab, ...(mode === m ? s.activeTab : {}) }}>
              {m === 'login' ? 'Login' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} style={s.form}>
          {mode === 'register' && (
            <input style={s.input} placeholder="Username" value={username}
              onChange={(e) => setUsername(e.target.value)} required />
          )}
          <input style={s.input} type="email" placeholder="Email" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
          <input style={s.input} type="password" placeholder="Password" value={password}
            onChange={(e) => setPassword(e.target.value)} required minLength={8} />

          {error && <div style={s.error}>{error}</div>}

          <button type="submit" disabled={loading} style={s.submit}>
            {loading ? '…' : mode === 'login' ? 'Login' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  root:      { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#0a0a0a' },
  card:      { background: '#141414', border: '1px solid #2a2a2a', borderRadius: 8, padding: '32px 28px', width: 320 },
  title:     { color: '#fff', fontSize: 28, fontWeight: 800, margin: '0 0 4px', fontFamily: 'system-ui' },
  sub:       { color: '#666', fontSize: 12, margin: '0 0 24px', fontFamily: 'system-ui' },
  tabs:      { display: 'flex', marginBottom: 20, borderBottom: '1px solid #2a2a2a' },
  tab:       { flex: 1, background: 'none', border: 'none', color: '#666', fontSize: 13, padding: '8px 0', cursor: 'pointer' },
  activeTab: { color: '#fff', borderBottom: '2px solid #3b82f6' },
  form:      { display: 'flex', flexDirection: 'column', gap: 10 },
  input:     { background: '#1e1e1e', border: '1px solid #333', borderRadius: 4, color: '#fff', fontSize: 13, padding: '10px 12px', outline: 'none' },
  error:     { color: '#f87171', fontSize: 12 },
  submit:    { background: '#2563eb', border: 'none', borderRadius: 4, color: '#fff', fontSize: 13, fontWeight: 700, padding: '10px', cursor: 'pointer', marginTop: 4 },
}
