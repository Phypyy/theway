import { useState } from 'react'
import type { Hex, Route } from '@theway/shared'
import { useGameState } from '../../hooks/useGameState'
import { HexGrid } from '../map/HexGrid'
import { StockMarket } from '../market/StockMarket'
import { PlayerPanel } from '../panels/PlayerPanel'
import { CompanyPanel } from '../panels/CompanyPanel'
import { ActionPanel } from '../panels/ActionPanel'
import { hexKey } from '../../lib/hex'
import { autoDetectDeliveries } from '../../lib/routeUtils'

export interface RouteBuilderState {
  companyId: string
  trainIndex: number
  currentHexKeys: string[]
  completedRoutes: Route[]
}

interface Props {
  gameId: string
  playerId: string
}

export function GameBoard({ gameId, playerId }: Props) {
  const { state, error, pending, sendAction } = useGameState(gameId, playerId)
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null)
  const [selectedHex, setSelectedHex] = useState<Hex | null>(null)
  const [routeBuilder, setRouteBuilder] = useState<RouteBuilderState | null>(null)
  const [routeError, setRouteError] = useState<string | null>(null)

  if (error) return <div style={styles.error}>Error: {error}</div>
  if (!state)  return <div style={styles.loading}>Loading game…</div>

  const activeCompany = selectedCompanyId
    ? (state.companies[selectedCompanyId] ?? state.minors[selectedCompanyId])
    : null

  function startRouteBuilder(companyId: string) {
    const company = state!.companies[companyId] ?? state!.minors[companyId]
    const trains = company?.trains ?? []
    if (trains.length === 0) {
      setRouteError('No trains to run')
      return
    }
    setRouteError(null)
    setRouteBuilder({ companyId, trainIndex: 0, currentHexKeys: [], completedRoutes: [] })
  }

  function handleHexClick(hex: Hex) {
    if (!routeBuilder) {
      setSelectedHex(hex)
      return
    }
    const key = hexKey(hex.coord)
    setRouteBuilder((prev) => {
      if (!prev) return prev
      const idx = prev.currentHexKeys.indexOf(key)
      if (idx >= 0) {
        return { ...prev, currentHexKeys: prev.currentHexKeys.slice(0, idx) }
      }
      return { ...prev, currentHexKeys: [...prev.currentHexKeys, key] }
    })
  }

  function confirmTrainRoute() {
    if (!routeBuilder || !state) return
    const company = state.companies[routeBuilder.companyId] ?? state.minors[routeBuilder.companyId]
    const train = company?.trains[routeBuilder.trainIndex]
    if (!train) return

    const newRoute: Route = {
      trainId: train.id,
      hexKeys: routeBuilder.currentHexKeys,
      goodsDelivered: autoDetectDeliveries(routeBuilder.currentHexKeys, state.map),
    }
    const nextIndex = routeBuilder.trainIndex + 1
    const company2 = state.companies[routeBuilder.companyId] ?? state.minors[routeBuilder.companyId]
    const trainCount = company2?.trains.length ?? 0

    setRouteBuilder({
      ...routeBuilder,
      trainIndex: nextIndex,
      currentHexKeys: [],
      completedRoutes: [...routeBuilder.completedRoutes, newRoute],
    })

    if (nextIndex >= trainCount) {
      submitRoutes([...routeBuilder.completedRoutes, newRoute])
    }
  }

  function skipTrainRoute() {
    if (!routeBuilder || !state) return
    const company = state.companies[routeBuilder.companyId] ?? state.minors[routeBuilder.companyId]
    const trainCount = company?.trains.length ?? 0
    const nextIndex = routeBuilder.trainIndex + 1

    if (nextIndex >= trainCount) {
      submitRoutes(routeBuilder.completedRoutes)
    } else {
      setRouteBuilder({ ...routeBuilder, trainIndex: nextIndex, currentHexKeys: [] })
    }
  }

  async function submitRoutes(routes: Route[]) {
    setRouteError(null)
    const err = await sendAction({
      type: 'RUN_TRAINS',
      companyId: routeBuilder!.companyId,
      routes,
    })
    if (err) {
      setRouteError(err)
    } else {
      setRouteBuilder(null)
    }
  }

  function cancelRouteBuilder() {
    setRouteBuilder(null)
    setRouteError(null)
  }

  const currentRouteHexKeys = routeBuilder?.currentHexKeys

  return (
    <div style={styles.root}>
      <div style={styles.main}>
        <HexGrid
          gameState={state}
          onHexClick={handleHexClick}
          routeHexKeys={currentRouteHexKeys}
        />
        {routeBuilder && (
          <div style={styles.routeOverlay}>
            Building route — Train {routeBuilder.trainIndex + 1} of{' '}
            {(state.companies[routeBuilder.companyId] ?? state.minors[routeBuilder.companyId])?.trains.length ?? 0}
            {' '}· {routeBuilder.currentHexKeys.length} hexes
            {routeError && <span style={styles.routeErr}> · {routeError}</span>}
          </div>
        )}
      </div>

      <div style={styles.sidebar}>
        <div style={styles.sideSection}>
          <StockMarket
            gameState={state}
            onSelectCompany={setSelectedCompanyId}
            selectedCompanyId={selectedCompanyId}
          />
        </div>

        <div style={styles.divider} />

        <div style={styles.sideSection}>
          <CompanyPanel
            gameState={state}
            companyId={selectedCompanyId}
          />
        </div>

        <div style={styles.divider} />

        <div style={styles.sideSection}>
          <PlayerPanel
            gameState={state}
            playerId={playerId}
          />
        </div>

        {selectedHex && !routeBuilder && (
          <>
            <div style={styles.divider} />
            <div style={styles.sideSection}>
              <div style={styles.hexLabel}>
                {selectedHex.name ?? selectedHex.type}
              </div>
              <div style={{ fontSize: 11, color: '#888' }}>
                {selectedHex.terrain} · {selectedHex.type}
              </div>
              {selectedHex.demandSlots.map((slot, i) => (
                <div key={i} style={{ fontSize: 11, color: '#ccc', marginTop: 2 }}>
                  {slot.goodsType}: {slot.tokens}/{slot.maxTokens} tokens
                </div>
              ))}
              {selectedHex.producesGoods && (
                <div style={{ fontSize: 11, color: '#86efac', marginTop: 2 }}>
                  Produces: {selectedHex.producesGoods}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div style={styles.bottom}>
        <ActionPanel
          gameState={state}
          playerId={playerId}
          pending={pending}
          onAction={sendAction}
          selectedCompanyId={selectedCompanyId}
          routeBuilder={routeBuilder}
          routeError={routeError}
          onStartRouteBuilder={startRouteBuilder}
          onConfirmTrainRoute={confirmTrainRoute}
          onSkipTrainRoute={skipTrainRoute}
          onCancelRouteBuilder={cancelRouteBuilder}
        />
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  root:         { display: 'grid', gridTemplateColumns: '1fr 260px', gridTemplateRows: '1fr 120px', height: '100vh', background: '#0a0a0a', color: '#fff', fontFamily: 'system-ui, sans-serif' },
  main:         { gridColumn: 1, gridRow: 1, overflow: 'hidden', position: 'relative' },
  sidebar:      { gridColumn: 2, gridRow: '1 / 3', background: '#141414', borderLeft: '1px solid #2a2a2a', overflowY: 'auto', padding: '12px 10px' },
  bottom:       { gridColumn: 1, gridRow: 2, overflow: 'hidden' },
  sideSection:  { marginBottom: 4 },
  divider:      { height: 1, background: '#2a2a2a', margin: '8px 0' },
  hexLabel:     { fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 2 },
  routeOverlay: { position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,0.75)', color: '#f97316', fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 4, border: '1px solid #f97316', pointerEvents: 'none' },
  routeErr:     { color: '#f87171' },
  error:        { color: '#f87171', padding: 24, fontFamily: 'system-ui' },
  loading:      { color: '#aaa', padding: 24, fontFamily: 'system-ui' },
}
