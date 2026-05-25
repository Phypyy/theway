import type { GameState, Hex } from '@theway/shared'
import { hexToPixel, hexCorners, hexKey } from '../../lib/hex'
import { HexTile } from './HexTile'

interface Props {
  gameState: GameState
  hexSize?: number
  onHexClick?: (hex: Hex) => void
  routeHexKeys?: string[]
}

export function HexGrid({ gameState, hexSize = 48, onHexClick, routeHexKeys }: Props) {
  const hexes = Object.values(gameState.map).filter((h) => !h.isSealed)
  const routeSet = new Set(routeHexKeys ?? [])

  const pixels = hexes.map((h) => hexToPixel(h.coord, hexSize))
  const minX = Math.min(...pixels.map((p) => p.x)) - hexSize
  const minY = Math.min(...pixels.map((p) => p.y)) - hexSize
  const maxX = Math.max(...pixels.map((p) => p.x)) + hexSize
  const maxY = Math.max(...pixels.map((p) => p.y)) + hexSize

  return (
    <svg
      viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
      style={{ width: '100%', height: '100%' }}
    >
      <g>
        {hexes.map((hex) => {
          const { x, y } = hexToPixel(hex.coord, hexSize)
          const key = hexKey(hex.coord)
          const routeIdx = routeHexKeys?.indexOf(key) ?? -1
          return (
            <HexTile
              key={key}
              hex={hex}
              cx={x}
              cy={y}
              size={hexSize}
              onClick={() => onHexClick?.(hex)}
              isInRoute={routeSet.has(key)}
              isRouteStart={routeIdx === 0}
              routeIndex={routeIdx >= 0 ? routeIdx : undefined}
            />
          )
        })}
      </g>
    </svg>
  )
}
