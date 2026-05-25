import type { GameState } from '@theway/shared'

interface Props {
  gameState: GameState
  playerId: string
}

export function PlayerPanel({ gameState, playerId }: Props) {
  const player = gameState.players[playerId]
  if (!player) return null

  const netWorth = player.cash + player.shares.reduce((sum, h) => {
    const price = gameState.companies[h.companyId]?.stockPrice ?? 0
    return sum + h.shares * price
  }, 0)

  const isMyTurn = gameState.activePlayerId === playerId

  return (
    <div style={styles.container}>
      <div style={styles.label}>You — {player.name}</div>

      {isMyTurn && <div style={styles.turnBadge}>YOUR TURN</div>}

      <div style={styles.row}>
        <span style={styles.key}>Cash</span>
        <span style={styles.val}>${player.cash}</span>
      </div>
      <div style={styles.row}>
        <span style={styles.key}>Net Worth</span>
        <span style={styles.val}>${netWorth}</span>
      </div>

      {player.shares.length > 0 && (
        <>
          <div style={{ ...styles.label, marginTop: 8 }}>Holdings</div>
          {player.shares.filter((h) => h.shares > 0).map((h) => {
            const co = gameState.companies[h.companyId]
            return (
              <div key={h.companyId} style={styles.row}>
                <span style={{ ...styles.key, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: co?.color ?? '#888', display: 'inline-block' }} />
                  {co?.name ?? h.companyId}
                </span>
                <span style={styles.val}>{h.shares}× ${co?.stockPrice ?? '?'}</span>
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: { padding: '8px 0' },
  label:     { fontSize: 11, fontWeight: 700, color: '#aaa', marginBottom: 6, letterSpacing: 1 },
  turnBadge: { background: '#2a7a2a', color: '#7fff7f', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 3, marginBottom: 6, letterSpacing: 1, display: 'inline-block' },
  row:       { display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 },
  key:       { color: '#aaa' },
  val:       { color: '#fff', fontWeight: 600, fontFamily: 'monospace' },
}
