import { useState } from 'react'
import type { GameState, PlayerAction } from '@theway/shared'
import type { RouteBuilderState } from '../game/GameBoard'

interface Props {
  gameState: GameState
  playerId: string
  pending: boolean
  onAction: (action: PlayerAction) => Promise<string | null>
  selectedCompanyId?: string | null
  routeBuilder?: RouteBuilderState | null
  routeError?: string | null
  onStartRouteBuilder?: (companyId: string) => void
  onConfirmTrainRoute?: () => void
  onSkipTrainRoute?: () => void
  onCancelRouteBuilder?: () => void
}

export function ActionPanel({
  gameState, playerId, pending, onAction,
  selectedCompanyId, routeBuilder, routeError,
  onStartRouteBuilder, onConfirmTrainRoute, onSkipTrainRoute, onCancelRouteBuilder,
}: Props) {
  const [actionError, setActionError] = useState<string | null>(null)
  const isMyTurn = gameState.activePlayerId === playerId

  async function dispatch(action: PlayerAction) {
    setActionError(null)
    const err = await onAction(action)
    if (err) setActionError(err)
  }

  const recentLog = [...gameState.log].reverse().slice(0, 6)

  const activeCompanyTrains = selectedCompanyId
    ? (gameState.companies[selectedCompanyId] ?? gameState.minors[selectedCompanyId])?.trains ?? []
    : []

  const isPresidentOfSelected = selectedCompanyId
    ? (gameState.companies[selectedCompanyId] ?? gameState.minors[selectedCompanyId])?.presidentId === playerId
    : false

  return (
    <div style={styles.container}>
      <div style={styles.left}>
        <div style={styles.label}>Actions</div>

        {routeBuilder ? (
          <RouteBuilderPanel
            gameState={gameState}
            routeBuilder={routeBuilder}
            routeError={routeError ?? null}
            pending={pending}
            onConfirm={onConfirmTrainRoute!}
            onSkip={onSkipTrainRoute!}
            onCancel={onCancelRouteBuilder!}
          />
        ) : !isMyTurn ? (
          <div style={styles.waiting}>Waiting for {gameState.players[gameState.activePlayerId]?.name ?? '…'}</div>
        ) : (
          <div style={styles.buttons}>
            {gameState.roundType === 'SR' && <>
              <Btn label="Buy Share"
                onClick={() => dispatch({ type: 'BUY_SHARE', companyId: selectedCompanyId ?? '', shares: 1 })}
                disabled={pending || !selectedCompanyId} />
              <Btn label="Sell Share"
                onClick={() => dispatch({ type: 'SELL_SHARES', companyId: selectedCompanyId ?? '', shares: 1 })}
                disabled={pending || !selectedCompanyId} />
              {gameState.activeAuction && <>
                <Btn label="Bid Minor"
                  onClick={() => dispatch({ type: 'BID_MINOR', minorId: gameState.activeAuction!.minorId, amount: gameState.activeAuction!.currentBid + 10 })}
                  disabled={pending} />
                <Btn label="Pass Bid"
                  onClick={() => dispatch({ type: 'PASS_AUCTION' })}
                  disabled={pending} warn />
              </>}
              <Btn label="Pass" onClick={() => dispatch({ type: 'PASS_SR' })} disabled={pending} />
            </>}
            {gameState.roundType === 'OR' && <>
              <Btn label="Lay Tile"
                onClick={() => dispatch({ type: 'LAY_TILE', companyId: selectedCompanyId ?? '', hexKey: '', tier: 'basic', rotation: 0 })}
                disabled={pending || !selectedCompanyId} />
              <Btn
                label="Run Trains"
                onClick={() => selectedCompanyId && onStartRouteBuilder?.(selectedCompanyId)}
                disabled={pending || !selectedCompanyId || !isPresidentOfSelected || activeCompanyTrains.length === 0}
              />
              <Btn label="Pay Div"
                onClick={() => dispatch({ type: 'PAY_DIVIDEND', companyId: selectedCompanyId ?? '' })}
                disabled={pending || !selectedCompanyId || gameState.pendingRevenue[selectedCompanyId ?? ''] == null} />
              <Btn label="Withhold"
                onClick={() => dispatch({ type: 'WITHHOLD', companyId: selectedCompanyId ?? '' })}
                disabled={pending || !selectedCompanyId || gameState.pendingRevenue[selectedCompanyId ?? ''] == null} />
              <Btn label="Buy Train"
                onClick={() => dispatch({ type: 'BUY_TRAIN', companyId: selectedCompanyId ?? '', tier: 1 })}
                disabled={pending || !selectedCompanyId} />
              <Btn label="Place Token"
                onClick={() => dispatch({ type: 'PLACE_TOKEN', companyId: selectedCompanyId ?? '', hexKey: '' })}
                disabled={pending || !selectedCompanyId} />
              <Btn label="Take Loan"
                onClick={() => dispatch({ type: 'TAKE_LOAN', companyId: selectedCompanyId ?? '' })}
                disabled={pending || !selectedCompanyId} warn />
            </>}
          </div>
        )}

        {actionError && <div style={styles.error}>{actionError}</div>}
        {!routeBuilder && selectedCompanyId && (
          <div style={styles.hint}>Selected: {(gameState.companies[selectedCompanyId] ?? gameState.minors[selectedCompanyId])?.name}</div>
        )}
      </div>

      <div style={styles.right}>
        <div style={styles.label}>
          Log — Round {gameState.round} {gameState.roundType} — Phase {gameState.phase.current}
        </div>
        {recentLog.map((entry, i) => (
          <div key={i} style={styles.logEntry}>
            <span style={styles.logPlayer}>{gameState.players[entry.playerId]?.name ?? entry.playerId}</span>
            {' '}{entry.message}
          </div>
        ))}
      </div>
    </div>
  )
}

function RouteBuilderPanel({
  gameState, routeBuilder, routeError, pending,
  onConfirm, onSkip, onCancel,
}: {
  gameState: GameState
  routeBuilder: RouteBuilderState
  routeError: string | null
  pending: boolean
  onConfirm: () => void
  onSkip: () => void
  onCancel: () => void
}) {
  const company = gameState.companies[routeBuilder.companyId] ?? gameState.minors[routeBuilder.companyId]
  const train = company?.trains[routeBuilder.trainIndex]
  const totalTrains = company?.trains.length ?? 0
  const hexCount = routeBuilder.currentHexKeys.length
  const hasRoute = hexCount >= 2

  return (
    <div style={rbStyles.root}>
      <div style={rbStyles.header}>
        Train {routeBuilder.trainIndex + 1}/{totalTrains}
        {train && <span style={rbStyles.trainInfo}> T{train.tier} · Range {train.range} · Cap {train.capacity}</span>}
      </div>
      <div style={rbStyles.hexList}>
        {hexCount === 0
          ? <span style={{ color: '#555' }}>Click hexes on map to build route…</span>
          : routeBuilder.currentHexKeys.map((k, i) => (
            <span key={k} style={rbStyles.hexChip}>
              {i > 0 && <span style={{ color: '#555' }}>→</span>} {k}
            </span>
          ))
        }
      </div>
      {routeError && <div style={rbStyles.error}>{routeError}</div>}
      <div style={rbStyles.buttons}>
        <Btn label={hasRoute ? 'Confirm Route' : 'Skip Train'} onClick={hasRoute ? onConfirm : onSkip} disabled={pending} />
        {hasRoute && <Btn label="Skip Train" onClick={onSkip} disabled={pending} />}
        <Btn label="Cancel" onClick={onCancel} disabled={false} warn />
      </div>
    </div>
  )
}

function Btn({ label, onClick, disabled, warn }: { label: string; onClick: () => void; disabled: boolean; warn?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...styles.btn,
        background: warn ? '#7f1d1d' : '#1e3a5f',
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      {label}
    </button>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container:  { display: 'flex', gap: 16, padding: '10px 16px', background: '#111', borderTop: '1px solid #333', height: 120, overflow: 'hidden' },
  left:       { flex: '0 0 auto', minWidth: 340 },
  right:      { flex: 1, overflow: 'hidden' },
  label:      { fontSize: 11, fontWeight: 700, color: '#aaa', marginBottom: 6, letterSpacing: 1 },
  waiting:    { fontSize: 12, color: '#666', fontStyle: 'italic' },
  buttons:    { display: 'flex', flexWrap: 'wrap', gap: 4 },
  btn:        { border: 'none', color: '#fff', fontSize: 11, fontWeight: 600, padding: '4px 8px', borderRadius: 4, letterSpacing: 0.5 },
  error:      { fontSize: 11, color: '#f87171', marginTop: 4 },
  hint:       { fontSize: 10, color: '#555', marginTop: 4 },
  logEntry:   { fontSize: 11, color: '#ccc', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  logPlayer:  { color: '#60a5fa', fontWeight: 600 },
}

const rbStyles: Record<string, React.CSSProperties> = {
  root:       { display: 'flex', flexDirection: 'column', gap: 4 },
  header:     { fontSize: 12, fontWeight: 700, color: '#f97316' },
  trainInfo:  { color: '#aaa', fontWeight: 400 },
  hexList:    { fontSize: 10, color: '#ccc', display: 'flex', flexWrap: 'wrap', gap: 2, maxHeight: 28, overflow: 'hidden' },
  hexChip:    { display: 'flex', alignItems: 'center', gap: 2 },
  error:      { fontSize: 11, color: '#f87171' },
  buttons:    { display: 'flex', gap: 4, flexWrap: 'wrap' },
}
