import { useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { AuthForm } from './components/auth/AuthForm'
import { LobbyView } from './components/lobby/LobbyView'
import { GameBoard } from './components/game/GameBoard'

export default function App() {
  const { auth, register, login, logout } = useAuth()
  const [gameId, setGameId] = useState<string | null>(null)

  if (!auth) {
    return <AuthForm onRegister={register} onLogin={login} />
  }

  if (!gameId) {
    return (
      <LobbyView
        user={auth.user}
        onJoinGame={setGameId}
        onLogout={logout}
      />
    )
  }

  return (
    <GameBoard
      gameId={gameId}
      playerId={auth.user.userId}
    />
  )
}
