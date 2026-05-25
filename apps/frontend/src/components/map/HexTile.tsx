import type { Hex } from '@theway/shared'
import { hexCorners } from '../../lib/hex'

const TERRAIN_COLORS: Record<string, string> = {
  flat:     '#c8d96e',
  river:    '#7ec8d9',
  mountain: '#9e8c7a',
}

const HEX_TYPE_COLORS: Record<string, string> = {
  major_city:  '#e8c547',
  minor_city:  '#f5e29a',
  production:  '#a8d47a',
  offboard:    '#7ab4d4',
  empty:       'transparent',
}

interface Props {
  hex: Hex
  cx: number
  cy: number
  size: number
  onClick?: () => void
  isInRoute?: boolean
  isRouteStart?: boolean
  routeIndex?: number
}

export function HexTile({ hex, cx, cy, size, onClick, isInRoute, isRouteStart, routeIndex }: Props) {
  const points = hexCorners(cx, cy, size)
  const fill = hex.type === 'empty' ? TERRAIN_COLORS[hex.terrain] : HEX_TYPE_COLORS[hex.type]
  const strokeColor = isRouteStart ? '#ff4444' : isInRoute ? '#f97316' : '#555'
  const strokeWidth = isInRoute ? 3 : 1

  return (
    <g onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <polygon
        points={points}
        fill={fill}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />
      {isInRoute && (
        <polygon
          points={points}
          fill={isRouteStart ? 'rgba(255,68,68,0.25)' : 'rgba(249,115,22,0.2)'}
          stroke="none"
          style={{ pointerEvents: 'none' }}
        />
      )}
      {isInRoute && routeIndex !== undefined && (
        <text
          x={cx}
          y={cy - size * 0.35}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={size * 0.22}
          fill={isRouteStart ? '#ff4444' : '#f97316'}
          fontWeight="bold"
          style={{ pointerEvents: 'none' }}
        >
          {routeIndex + 1}
        </text>
      )}
      {hex.name && (
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.18} fill="#333">
          {hex.name}
        </text>
      )}
      {hex.demandSlots.length > 0 && (
        <DemandTokens slots={hex.demandSlots} cx={cx} cy={cy + size * 0.3} size={size} />
      )}
    </g>
  )
}

function DemandTokens({ slots, cx, cy, size }: {
  slots: Hex['demandSlots']
  cx: number
  cy: number
  size: number
}) {
  const GOODS_COLORS = { grain: '#f5c518', coal: '#555', manufactured: '#4a90d9' }
  const r = size * 0.1
  return (
    <>
      {slots.flatMap((slot, si) =>
        Array.from({ length: slot.tokens }, (_, ti) => (
          <circle
            key={`${si}-${ti}`}
            cx={cx + (si - slots.length / 2) * r * 2.5 + r}
            cy={cy}
            r={r}
            fill={GOODS_COLORS[slot.goodsType]}
            stroke="#333"
            strokeWidth={0.5}
          />
        ))
      )}
    </>
  )
}
