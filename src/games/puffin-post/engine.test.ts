import { describe, expect, it } from 'vitest'
import {
  advance,
  CARGO,
  HALF_WIDTH,
  RADIUS,
  STEP,
  WATER,
  collision,
  flight,
  flap,
  tick,
} from './engine'

describe('Puffin Post', () => {
  it('flaps with a consistent impulse and ends at the water', () => {
    const f = flight(1)
    for (const g of f.gates) g.x += 300
    flap(f)
    const start = f.velocity
    for (let i = 0; i < 0.2 / STEP; i++) tick(f)
    expect(f.y).toBeLessThan(195)
    expect(f.velocity).toBeLessThan(0)
    for (let i = 0; i < 0.35 / STEP; i++) tick(f)
    expect(f.velocity).toBeGreaterThan(600)
    flap(f)
    expect(f.velocity).toBe(start)
    for (let i = 0; i < 2 / STEP; i++) tick(f)
    expect(f.ended).toBe(true)
    expect(f.y + RADIUS).toBeGreaterThanOrEqual(WATER)
    const distance = f.distance
    flap(f)
    tick(f)
    expect(f.distance).toBe(distance)
  })
  it('crests quickly, drops faster than it rises, and never stacks lift', () => {
    const f = flight(9)
    const start = f.y
    flap(f)
    const impulse = f.velocity
    flap(f)
    expect(f.velocity).toBe(impulse)
    while (f.velocity < 0 && !f.ended) tick(f)
    const peak = f.sinceFlap
    expect(peak).toBeGreaterThan(0.2)
    expect(peak).toBeLessThan(0.24)
    expect(start - f.y).toBeCloseTo(45, 0)
    while (f.y < start && !f.ended) tick(f)
    expect(f.sinceFlap - peak).toBeLessThan(peak)
    expect(f.sinceFlap).toBeLessThan(0.43)
    while (!f.ended && f.sinceFlap < 1) tick(f)
    expect(f.ended).toBe(true)
    expect(f.sinceFlap).toBeLessThan(0.8)
  })
  it('resolves the same taps identically at 30, 60 and 120 frames per second', () => {
    function fly(ticksPerFrame: number) {
      const f = flight(20)
      flap(f)
      const taps = [49, 99, 149]
      for (let end = ticksPerFrame; end <= 180; end += ticksPerFrame) {
        const tap = taps.find((t) => t > end - ticksPerFrame && t <= end)
        advance(f, ticksPerFrame, tap === undefined ? null : (end - tap) * STEP)
      }
      return f
    }
    const full = fly(1)
    expect(full.score).toBe(1)
    expect(full.mail).toBe(1)
    expect(fly(2)).toEqual(full)
    expect(fly(4)).toEqual(full)
  })
  it('cannot rescue a collision that happened before the tap', () => {
    const f = flight(0)
    f.y = WATER - RADIUS - 1
    f.velocity = 500
    advance(f, 4, STEP)
    expect(f.ended).toBe(true)
  })
  it('uses narrow ropes, solid crates and forgiving corners', () => {
    const gate = flight(123).gates[0]
    const edge = gate.middle - gate.gap / 2
    gate.x = 0
    expect(collision(gate, edge + RADIUS + 0.5)).toBe(false)
    expect(collision(gate, edge + RADIUS - 0.5)).toBe(true)
    expect(collision(gate, gate.middle + gate.gap / 2)).toBe(true)
    expect(collision(gate, edge - CARGO - 14)).toBe(true)
    gate.x = HALF_WIDTH
    expect(collision(gate, edge - CARGO - 14)).toBe(false)
    expect(collision(gate, edge - CARGO + 14)).toBe(true)
    gate.x += RADIUS * 0.8
    expect(collision(gate, edge + RADIUS * 0.8)).toBe(false)
  })
  it('awards a point per clear even when a letter is skipped', () => {
    for (const offset of [0, 34]) {
      const f = flight(5)
      f.gates[0].x = 0
      f.y = f.gates[0].middle + offset
      f.velocity = -240
      for (let i = 0; i < 0.25 / STEP; i++) tick(f)
      expect(f.ended).toBe(false)
      expect(f.mail).toBe(offset === 0 ? 1 : 0)
      expect(f.score).toBe(1)
    }
  })
  it('keeps long routes playable at maximum speed with a bounded obstacle list', () => {
    for (const seed of [1, 123, 987654323, 0xffffffff]) {
      const f = flight(seed)
      flap(f)
      for (let i = 0; i < 80 / STEP; i++) {
        const gate = f.gates.find((g) => g.x > -24)!
        if (f.y > gate.middle + 19 && f.velocity >= 0) flap(f)
        tick(f)
      }
      expect(f.ended).toBe(false)
      expect(f.score).toBeGreaterThan(60)
      expect(f.gates.length).toBe(12)
      expect(f.gates[0].gap).toBe(96)
    }
  })
})
