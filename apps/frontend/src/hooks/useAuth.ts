import { useState, useCallback } from 'react'

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api'
const TOKEN_KEY = 'theway_token'
const USER_KEY  = 'theway_user'

export interface AuthUser { userId: string; username: string }

function loadStored(): { token: string; user: AuthUser } | null {
  const token = localStorage.getItem(TOKEN_KEY)
  const raw   = localStorage.getItem(USER_KEY)
  if (!token || !raw) return null
  try { return { token, user: JSON.parse(raw) as AuthUser } } catch { return null }
}

export function useAuth() {
  const [auth, setAuth] = useState<{ token: string; user: AuthUser } | null>(loadStored)

  const store = useCallback((token: string, user: AuthUser) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    setAuth({ token, user })
  }, [])

  const register = useCallback(async (username: string, email: string, password: string): Promise<string | null> => {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    })
    const data = await res.json()
    if (!res.ok) return (data as { error: string }).error
    const { token, userId } = data as { token: string; userId: string }
    store(token, { userId, username })
    return null
  }, [store])

  const login = useCallback(async (email: string, password: string): Promise<string | null> => {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) return (data as { error: string }).error
    const { token, userId, username } = data as { token: string; userId: string; username: string }
    store(token, { userId, username })
    return null
  }, [store])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setAuth(null)
  }, [])

  return { auth, register, login, logout }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}
