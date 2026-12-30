import { it, expect } from 'vitest'
import { tick, create, blank, resize, upgrade } from './engine'
it('accepts simultaneous mouse fire and keyboard movement', () => {
  const w = create(),
    input = blank()
  input.keys.add('d')
  input.pressed = true
  input.target = { x: 800, y: 300 }
  for (let i = 0; i < 20; i++) tick(w, input, 1 / 60)
  expect(w.ship.x).toBeGreaterThan(435)
  expect(w.shots.length).toBeGreaterThan(0)
})
it('preserves relative position across changes of aspect ratio', () => {
  const w = create()
  resize(w, 0.6)
  expect(w.ship.x / w.width).toBeCloseTo(0.5)
})
it('offers a choice and waits between waves', () => {
  const w = create()
  w.budget = 0
  w.wave = 3
  tick(w, blank(), 1 / 60)
  expect(w.upgrade).toBe(true)
  const prev = w.age
  tick(w, blank(), 1 / 60)
  expect(w.age).toBe(prev)
  upgrade(w, 'armor')
  expect(w.foes[0].kind).toBe('boss')
  expect(w.max).toBe(125)
})
