import { it, expect } from 'vitest'
import { advance, slide, start, swipe, undo } from './engine'
function row(numbers: number[]) {
  return numbers
    .concat(Array(16 - numbers.length).fill(0))
    .map((value, id) => (value ? { value, id } : null))
}
it('merges each original pair once', () => {
  const m = slide(row([2, 2, 2, 2]), 'left')
  expect(m.points).toBe(8)
  expect(m.grid.slice(0, 4).map((t) => t?.value)).toEqual([4, 4, undefined, undefined])
})
it('replays a daily sequence', () =>
  expect(advance(start(42), 'up')).toEqual(advance(start(42), 'up')))
it('can undo a winning move and play again', () => {
  const run = { now: { ...start(2), grid: row([1024, 1024]) }, past: [] }
  const won = swipe(run, 'left')
  expect(won.now.won).toBe(true)
  expect(undo(won)).toEqual(run)
  expect(swipe(undo(won), 'right').now.score).toBe(2048)
})
it('tracks both incoming tiles for each pair, in travel order', () => {
  const board = row([2, 2, 4, 4])
  expect(slide(board, 'right').merges.map(({ from, to }) => [from, to])).toEqual([
    [3, 3],
    [2, 3],
    [1, 2],
    [0, 2],
  ])
  expect(slide(board, 'up').merges).toEqual([])
})
