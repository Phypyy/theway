import type { GameState } from '@theway/shared'

interface Props {
  gameState: GameState
  companyId: string | null
}

export function CompanyPanel({ gameState, companyId }: Props) {
  if (!companyId) return (
    <div style={styles.empty}>Select a company token on the stock market</div>
  )

  const co = gameState.companies[companyId]
  if (!co) return null

  const totalLoans = co.loans.reduce((s, l) => s + l.amount, 0)
  const totalInterest = co.loans.reduce((s, l) => s + l.interestPerOR, 0)
  const loanLimit = Math.floor(3 * co.stockPrice * co.sharesOutstanding)

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={{ width: 12, height: 12, borderRadius: '50%', background: co.color, display: 'inline-block', marginRight: 6 }} />
        <span style={styles.name}>{co.name}</span>
        <span style={styles.status}>{co.status}</span>
      </div>

      <div style={styles.section}>
        <Row label="Share Price"  value={`$${co.stockPrice}`} />
        <Row label="Treasury"     value={`$${co.treasury}`} />
        <Row label="Loans"        value={`$${totalLoans} ($${totalInterest}/OR)`} warn={totalLoans > 0} />
        <Row label="Loan limit"   value={`$${loanLimit}`} />
        <Row label="Shares pool"  value={`${co.sharesInPool}/${co.sharesOutstanding}`} />
      </div>

      {co.trains.length > 0 && (
        <>
          <div style={styles.sectionLabel}>Trains</div>
          {co.trains.map((t) => (
            <div key={t.id} style={styles.row}>
              <span style={styles.key}>
                Tier {t.tier}
                {t.specialization ? ` (${t.specialization})` : ''}
                {t.obsolete ? ' ⚠️' : ''}
              </span>
              <span style={styles.val}>cap {t.capacity} / {t.range}hex</span>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

function Row({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div style={styles.row}>
      <span style={styles.key}>{label}</span>
      <span style={{ ...styles.val, color: warn ? '#f87171' : '#fff' }}>{value}</span>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container:    { padding: '8px 0' },
  empty:        { fontSize: 11, color: '#555', padding: '8px 0', fontStyle: 'italic' },
  header:       { display: 'flex', alignItems: 'center', marginBottom: 8 },
  name:         { fontSize: 13, fontWeight: 700, color: '#fff', flex: 1 },
  status:       { fontSize: 9, color: '#888', letterSpacing: 1, textTransform: 'uppercase' },
  section:      { marginBottom: 8 },
  sectionLabel: { fontSize: 11, fontWeight: 700, color: '#aaa', marginBottom: 4, letterSpacing: 1 },
  row:          { display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 },
  key:          { color: '#aaa' },
  val:          { color: '#fff', fontWeight: 600, fontFamily: 'monospace' },
}
