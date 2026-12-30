import { expect, it } from 'vitest'
import { centered, clamp, edges, resize } from './geometry'
import { apps } from '../app/routes'
it('keeps title bars and resize handles in the available desktop', () => {
  for (const space of [
    { width: 740, height: 382 },
    { width: 1120, height: 650 },
    { width: 290, height: 240 },
  ]) {
    for (const id of apps) {
      const rect = centered(id, space, 3)
      for (const test of [rect, clamp({ ...rect, x: -100, y: 980 }, space)]) {
        expect(test.x).toBeGreaterThanOrEqual(0)
        expect(test.y).toBeGreaterThanOrEqual(0)
        expect(test.x + test.width).toBeLessThanOrEqual(space.width)
        expect(test.y + test.height).toBeLessThanOrEqual(space.height)
      }
    }
  }
})
it('keeps opposite sides still across all eight handles', () => {
  const bounds = { width: 1000, height: 800 }
  const r = { width: 600, height: 400, x: 150, y: 120 }
  for (const side of edges) {
    const moved = resize(r, side, 28, 45, bounds)
    expect(moved.x).toBe(r.x + (side.includes('w') ? 28 : 0))
    expect(moved.y).toBe(r.y + (side.includes('n') ? 45 : 0))
    expect(moved.x + moved.width).toBe(750 + (side.includes('e') ? 28 : 0))
    expect(moved.y + moved.height).toBe(520 + (side.includes('s') ? 45 : 0))
  }
  expect(resize(r, 'nw', 800, 800, bounds)).toEqual({ x: 400, y: 215, width: 350, height: 305 })
})
