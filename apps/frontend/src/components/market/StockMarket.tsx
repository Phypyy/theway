import type { GameState } from '@theway/shared'
import { STOCK_PRICES } from '@theway/shared'

interface Props {
  gameState: GameState
  onSelectCompany: (companyId: string) => void
  selectedCompanyId: string | null
}

export function StockMarket({ gameState, onSelectCompany, selectedCompanyId }: Props) {
  const { companies, stockMarket } = gameState

  // group companies by price index
  const byIndex = new Map<number, string[]>()
  for (const [id, idx] of Object.entries(stockMarket.companyPositions)) {
    if (!byIndex.has(idx)) byIndex.set(idx, [])
    byIndex.get(idx)!.push(id)
  }

  return (
    <div style={styles.container}>
      <div style={styles.label}>Stock Market</div>
      <div style={styles.track}>
        {STOCK_PRICES.map((price, idx) => {
          const tokens = byIndex.get(idx) ?? []
          return (
            <div key={price} style={styles.cell}>
              <div style={styles.price}>${price}</div>
              <div style={styles.tokenRow}>
                {tokens.map((id) => {
                  const co = companies[id]
                  const selected = id === selectedCompanyId
                  return (
                    <div
                      key={id}
                      title={co?.name}
                      onClick={() => onSelectCompany(id)}
                      style={{
                        ...styles.token,
                        background: co?.color ?? '#888',
                        outline: selected ? '2px solid white' : 'none',
                      }}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: { padding: '8px 0' },
  label:     { fontSize: 11, fontWeight: 700, color: '#aaa', marginBottom: 6, letterSpacing: 1 },
  track:     { display: 'flex', gap: 2, flexWrap: 'wrap' },
  cell:      { width: 36, minHeight: 44, background: '#1e1e1e', borderRadius: 3, padding: '2px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  price:     { fontSize: 9, color: '#ccc', marginBottom: 2 },
  tokenRow:  { display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center' },
  token:     { width: 12, height: 12, borderRadius: '50%', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.3)' },
}
