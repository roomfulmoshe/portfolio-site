import { createArena, turn, step } from './engine'
import { it, expect } from 'vitest'
it('resolves simultaneous entry as a draw', () => {
  const a = createArena()
  a.riders[0].x = 4
  a.riders[1].x = 6
  step(a)
  expect(a.winner).toBe(0)
})
it('blocks reversal and crashes into walls', () => {
  const a = createArena()
  turn(a.riders[0], 3)
  step(a)
  expect(a.riders[0].x).toBe(8)
  turn(a.riders[0], 0)
  for (let i = 0; i < 20; i++) step(a)
  expect(a.winner).toBe(2)
})
