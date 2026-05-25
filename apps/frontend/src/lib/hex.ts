import type { HexCoord } from '@theway/shared'

const SQRT3 = Math.sqrt(3)

export function hexToPixel(coord: HexCoord, size: number): { x: number; y: number } {
  // pointy-top orientation
  const x = size * (SQRT3 * coord.q + (SQRT3 / 2) * coord.r)
  const y = size * ((3 / 2) * coord.r)
  return { x, y }
}

export function hexCorners(cx: number, cy: number, size: number): string {
  const corners = Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i + 30) // pointy-top: +30deg offset
    return `${cx + size * Math.cos(angle)},${cy + size * Math.sin(angle)}`
  })
  return corners.join(' ')
}

export function hexKey(coord: HexCoord): string {
  return `${coord.q},${coord.r},${coord.s}`
}
