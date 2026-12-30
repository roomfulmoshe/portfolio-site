export type Tile = { value: number; id: number }
export type Cell = Tile | null
export type Position = {
  grid: Cell[]
  seed: number
  score: number
  serial: number
  won: boolean
  keep: boolean
  over: boolean
  turns: number
}
export type Direction = 'left' | 'right' | 'up' | 'down'
export function spawn(board: Position): Position {
  const grid = board.grid.slice()
  const spaces = grid.flatMap((t, i) => (t ? [] : [i]))
  if (!spaces.length) return board
  let seed = board.seed
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const index = spaces[Math.floor(rand() * spaces.length)]
  grid[index] = { value: rand() < 0.9 ? 2 : 4, id: board.serial + 1 }
  return { ...board, seed, grid, serial: board.serial + 1 }
}
export function start(seed: number): Position {
  return spawn(
    spawn({
      grid: Array<Cell>(16).fill(null),
      seed,
      serial: 0,
      score: 0,
      won: false,
      keep: false,
      over: false,
      turns: 0,
    }),
  )
}
export type Merge = { from: number; to: number; value: number }
export function slide(grid: Cell[], direction: Direction) {
  const output: Cell[] = Array(16).fill(null)
  const merges: Merge[] = []
  let points = 0
  const vertical = ['up', 'down'].includes(direction),
    reverse = ['right', 'down'].includes(direction)
  for (let line = 0; line < 4; line++) {
    const idx = (i: number) => {
      const n = reverse ? 3 - i : i
      return vertical ? n * 4 + line : line * 4 + n
    }
    const row = [0, 1, 2, 3].map((i) => grid[idx(i)]).filter((t): t is Tile => !!t)
    let slot = 0
    for (let i = 0; i < row.length; i++) {
      const t = row[i]
      if (row[i + 1]?.value === t.value) {
        for (const source of [t, row[i + 1]])
          merges.push({ from: grid.indexOf(source), to: idx(slot), value: t.value })
        points += 2 * t.value
        output[idx(slot++)] = { ...t, value: t.value * 2 }
        i++
      } else output[idx(slot++)] = t
    }
  }
  return { grid: output, points, merges, moved: output.some((v, i) => v?.value !== grid[i]?.value) }
}
function applyMove(board: Position, move: ReturnType<typeof slide>) {
  if (board.over || (board.won && !board.keep)) return board
  if (!move.moved) return board
  const next = spawn({
    ...board,
    score: board.score + move.points,
    grid: move.grid,
    turns: board.turns + 1,
  })
  next.won = next.grid.some((t) => t && t.value >= 2048)
  next.over = !next.grid.some(
    (t, i) =>
      !t ||
      t.value === next.grid[i + 4]?.value ||
      (i % 4 !== 3 && t.value === next.grid[i + 1]?.value),
  )
  return next
}
export function advance(board: Position, dir: Direction) {
  return applyMove(board, slide(board.grid, dir))
}
export type Run = { now: Position; past: Position[] }
export function turn(run: Run, dir: Direction) {
  const move = slide(run.now.grid, dir)
  const now = applyMove(run.now, move)
  return {
    run: now === run.now ? run : { now, past: [...run.past.slice(-9), run.now] },
    merges: move.merges,
    points: move.points,
  }
}
export function swipe(run: Run, dir: Direction) {
  return turn(run, dir).run
}
export function undo(run: Run): Run {
  const prev = run.past.at(-1)
  return prev ? { now: prev, past: run.past.slice(0, -1) } : run
}
