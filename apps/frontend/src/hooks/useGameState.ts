import { useState, useEffect, useCallback, useRef } from 'react'
import type { GameState, PlayerAction } from '@theway/shared'

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api'
const WS  = import.meta.env.VITE_WS_URL  ?? 'ws://localhost:3001'

export function useGameState(gameId: string, playerId: string) {
  const [state, setState] = useState<GameState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)

  // load initial state + subscribe
  useEffect(() => {
    let ws: WebSocket

    async function init() {
      try {
        const res = await fetch(`${API}/game/${gameId}`)
        if (!res.ok) throw new Error('Game not found')
        const data: GameState = await res.json()
        setState(data)

        ws = new WebSocket(`${WS}/game/${gameId}/ws`)
        wsRef.current = ws

        ws.onmessage = (event) => {
          const msg = JSON.parse(event.data as string)
          if (msg.type === 'STATE_UPDATE') setState(msg.state as GameState)
        }
        ws.onerror = () => setError('WebSocket error')
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load game')
      }
    }

    init()
    return () => ws?.close()
  }, [gameId])

  const sendAction = useCallback(async (action: PlayerAction): Promise<string | null> => {
    setPending(true)
    try {
      const res = await fetch(`${API}/game/${gameId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId, playerId, action }),
      })
      const data = await res.json()
      if (!res.ok) return (data as { error: string }).error
      return null
    } catch {
      return 'Network error'
    } finally {
      setPending(false)
    }
  }, [gameId, playerId])

  return { state, error, pending, sendAction }
}
