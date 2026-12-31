// All distances are in flight coordinates. The phone and desktop use the
// same course, gravity and time to the first gap, regardless of aspect ratio.
export const HEIGHT = 500
export const WATER = 469
export const STEP = 1 / 120
export const HALF_WIDTH = 23
export const CARGO = 56
export const RADIUS = 10.5
export const SPACING = 188
// A tap cancels the dive immediately. Heavier gravity after the apex makes
// the drop distinct without making repeated taps stack extra lift.
const LIFT = -417
const RISE_GRAVITY = 1870
const FALL_GRAVITY = 2450
const MAX_FALL = 650

export type Gate = {
  x: number
  middle: number
  gap: number
  letterY: number
  taken: boolean
  passed: boolean
}
export type Flight = {
  y: number
  velocity: number
  distance: number
  gates: Gate[]
  score: number
  mail: number
  sinceFlap: number
  ended: boolean
  seed: number
  nextGate: number
}
export function flight(seed: number): Flight {
  const f: Flight = {
    y: 237,
    velocity: 0,
    distance: 0,
    gates: [],
    score: 0,
    mail: 0,
    sinceFlap: 0,
    ended: false,
    seed,
    nextGate: 0,
  }
  extend(f)
  return f
}
function extend(f: Flight) {
  // Generate ahead in world space so resizing never re-rolls a gap.
  while (f.gates.length < 12) {
    const last = f.gates.at(-1)
    const n = f.nextGate++
    f.seed = (Math.imul(f.seed, 1664525) + 1013904223) >>> 0
    // Sample inside the reachable band so successive gaps don't pile up at the edges.
    const reach = Math.min(112, 82 + n * 4)
    const low = last ? Math.max(152, last.middle - reach) : 224
    const high = last ? Math.min(345, last.middle + reach) : 224
    const middle = low + (f.seed / 2 ** 32) * (high - low)
    f.gates.push({
      x: last ? last.x + SPACING : 184,
      middle,
      gap: Math.max(96, 112 - n),
      letterY: middle + (n < 2 ? 0 : ((f.seed >>> 8) % 25) - 12),
      taken: false,
      passed: false,
    })
  }
}
export function flap(f: Flight) {
  if (f.ended) return
  f.velocity = LIFT
  f.sinceFlap = 0
}
function touches(x: number, y: number, w: number, top: number, bottom: number) {
  const dx = Math.max(0, Math.abs(x) - w)
  const dy = Math.max(0, top - y, y - bottom)
  return dx * dx + dy * dy < RADIUS * RADIUS
}
export function collision(g: Gate, y: number) {
  if (Math.abs(g.x) > HALF_WIDTH + RADIUS) return false
  const top = g.middle - g.gap / 2
  const bottom = g.middle + g.gap / 2
  return (
    touches(g.x, y, HALF_WIDTH, bottom, HEIGHT) ||
    touches(g.x, y, HALF_WIDTH, top - CARGO, top) ||
    touches(g.x, y, 5, 0, top - CARGO)
  )
}
export function tick(f: Flight) {
  if (f.ended) return
  f.sinceFlap += STEP
  const gravity = f.velocity < 0 ? RISE_GRAVITY : FALL_GRAVITY
  f.velocity = Math.min(MAX_FALL, f.velocity + gravity * STEP)
  f.y += f.velocity * STEP
  if (f.y < RADIUS) {
    f.y = RADIUS
    f.velocity = 0
  }
  const dx = Math.min(170, 148 + f.score * 1.1) * STEP
  f.distance += dx
  for (const gate of f.gates) gate.x -= dx
  if (f.y + RADIUS >= WATER || f.gates.some((g) => collision(g, f.y))) {
    f.ended = true
    return
  }
  for (const g of f.gates) {
    if (!g.taken && g.x * g.x + (f.y - g.letterY) ** 2 <= 19 ** 2) {
      f.mail++
      g.taken = true
    }
    if (!g.passed && g.x < -HALF_WIDTH - RADIUS) {
      g.passed = true
      f.score++
    }
  }
  if (f.gates[0].x < -225) {
    f.gates.shift()
    extend(f)
  }
}

// Split a long frame at the input time. A late tap must not rewind the
// preceding fall just because the display updates less often.
export function advance(f: Flight, steps: number, secondsSinceTap: number | null) {
  const after =
    secondsSinceTap === null ? 0 : Math.max(0, Math.min(steps, Math.round(secondsSinceTap / STEP)))
  for (let i = 0; i < steps - after; i++) tick(f)
  if (secondsSinceTap !== null) flap(f)
  for (let i = 0; i < after; i++) tick(f)
}
