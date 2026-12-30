export const W = 53,
  H = 37
export type Direction = 0 | 1 | 2 | 3
export type Mode = 'Easy' | 'Medium' | 'Hard' | 'Two players'
export type Rider = { x: number; y: number; dir: Direction; next: Direction; trail: number[] }
export type Arena = { cells: Uint8Array; riders: [Rider, Rider]; winner: number | null }
const dx = [0, 1, 0, -1],
  dy = [-1, 0, 1, 0]
export function createArena(): Arena {
  const cells = new Uint8Array(W * H)
  const rider = (x: number, dir: Direction, n: number): Rider => {
    const y = Math.floor(H / 2),
      idx = y * W + x
    cells[idx] = n
    return { x, y, dir, next: dir, trail: [idx] }
  }
  return { cells, riders: [rider(7, 1, 1), rider(W - 8, 3, 2)], winner: null }
}
function pos(x: number, y: number) {
  return x < 0 || x >= W || y < 0 || y >= H ? -1 : y * W + x
}
export function turn(r: Rider, d: Direction) {
  if ((r.dir + 2) % 4 !== d) r.next = d
}
export function step(arena: Arena) {
  if (arena.winner !== null) return
  const next = arena.riders.map((r) => pos(r.x + dx[r.next], r.y + dy[r.next]))
  const hit = next.map((i) => i < 0 || !!arena.cells[i] || next[0] === next[1])
  if (hit[0] || hit[1]) {
    arena.winner = hit[0] && hit[1] ? 0 : hit[0] ? 2 : 1
    return
  }
  arena.riders.forEach((r, i) => {
    r.x += dx[r.next]
    r.y += dy[r.next]
    r.dir = r.next
    r.trail.push(next[i])
    arena.cells[next[i]] = i + 1
  })
}
function reachable(cells: Uint8Array, start: number, limit: number) {
  const seen = new Set([start]),
    queue = [start]
  for (let i = 0; i < queue.length && queue.length < limit; i++) {
    const x = queue[i] % W,
      y = Math.floor(queue[i] / W)
    for (let d = 0; d < 4; d++) {
      const n = pos(x + dx[d], y + dy[d])
      if (n >= 0 && !cells[n] && !seen.has(n)) {
        seen.add(n)
        queue.push(n)
      }
    }
  }
  return queue.length
}
export function auto(arena: Arena, level: Mode) {
  const [player, r] = arena.riders
  let best = -Infinity
  for (const d of [0, 1, 2, 3] as const) {
    const x = r.x + dx[d],
      y = r.y + dy[d],
      idx = pos(x, y)
    if (idx < 0 || arena.cells[idx]) continue
    let ray = 0
    while (ray < 16) {
      const n = pos(x + dx[d] * ray, y + dy[d] * ray)
      if (n < 0 || arena.cells[n]) break
      ray++
    }
    const dist = Math.abs(player.x - x) + Math.abs(player.y - y)
    const score =
      level === 'Easy'
        ? Math.random() * 10 + (r.dir === d ? 8 : 0)
        : reachable(arena.cells, idx, level === 'Hard' ? 300 : 38) +
          ray * 0.45 +
          (d === r.dir ? 4 : 0) +
          Math.random() * 4 -
          (level === 'Hard' ? dist * 0.29 : 0) -
          (dist === 1 ? 15 : 0)
    if (score > best) {
      r.next = d
      best = score
    }
  }
}
