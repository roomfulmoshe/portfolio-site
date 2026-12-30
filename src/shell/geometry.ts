import type { AppId } from '../app/routes'
export type Bounds = { width: number; height: number }
export type Rect = Bounds & { x: number; y: number }
const sizes: Partial<Record<AppId, [number, number]>> = {
  terminal: [790, 512],
  about: [697, 603],
  resume: [803, 722],
  contact: [520, 465],
  chess: [856, 617],
  blackjack: [815, 628],
  'vector-storm': [900, 622],
  'neon-cycles': [866, 610],
  '2048': [520, 646],
  games: [690, 520],
  projects: [882, 648],
}
export function clamp(rect: Rect, space: Bounds): Rect {
  const width = Math.min(space.width, Math.max(350, rect.width)),
    height = Math.min(space.height, Math.max(305, rect.height))
  const x = Math.max(0, Math.min(rect.x, space.width - width)),
    y = Math.max(0, Math.min(rect.y, space.height - height))
  return { x: Math.round(x), y: Math.round(y), width, height }
}
export function centered(id: AppId, space: Bounds, layer: number): Rect {
  const [w, h] = sizes[id] ?? [716, 568]
  const width = Math.min(space.width - 26, w),
    height = Math.min(space.height - 22, h)
  const shift = (layer % 4) * 22
  return clamp(
    {
      x: (space.width - width) / 2 + shift,
      y: (space.height - height) / 2 + shift * 0.55,
      width,
      height,
    },
    space,
  )
}

export const edges = ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'] as const
export type Edge = (typeof edges)[number]

// Anchor the opposite edge while enforcing the same minimums as clamp.
export function resize(rect: Rect, edge: Edge, dx: number, dy: number, space: Bounds): Rect {
  const right = rect.x + rect.width,
    bottom = rect.y + rect.height
  const x = edge.includes('w') ? Math.max(0, Math.min(right - 350, rect.x + dx)) : rect.x
  const y = edge.includes('n') ? Math.max(0, Math.min(bottom - 305, rect.y + dy)) : rect.y
  const width = (edge.includes('e') ? Math.min(space.width, right + dx) : right) - x
  const height = (edge.includes('s') ? Math.min(space.height, bottom + dy) : bottom) - y
  return clamp({ x, y, width, height }, space)
}
