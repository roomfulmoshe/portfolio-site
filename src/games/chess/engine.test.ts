import { describe, it, expect } from 'vitest'
import {
  enginePosition,
  readEvaluation,
  strength,
  opponent,
  newMatch,
  play,
  reconstruct,
  undo,
  result,
} from './engine'
describe('chess', () => {
  it('reports a position from White’s perspective regardless of turn', () => {
    const score = readEvaluation('info depth 12 multipv 1 score cp 120 nodes 80', 'w')
    expect(score?.label).toBe('+1.2')
    expect(score?.white).toBeGreaterThan(50)
    expect(readEvaluation('info score cp -120', 'b')).toEqual(score)
    expect(readEvaluation('info score cp 120', 'b')?.label).toBe('−1.2')
    expect(readEvaluation('info score cp 0', 'b')?.white).toBe(50)
    expect(readEvaluation('info score cp 40 lowerbound', 'w')).toBeUndefined()
    expect(readEvaluation('bestmove e2e4', 'w')).toBeUndefined()
  })
  it('shows forced mates for the winning side', () => {
    expect(readEvaluation('info depth 11 score mate 3', 'b')).toEqual({
      white: 0,
      label: 'M3',
      description: 'Black has mate in 3',
    })
    expect(readEvaluation('info score mate -2', 'b')?.white).toBe(100)
  })
  for (const line of [
    'e4 a6 e5 d5 exd6',
    'a4 h5 a5 h4 a6 h3 axb7 hxg2 bxa8=Q',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 O-O',
  ]) {
    it('restores the position before ' + line, () => {
      const moves = line.split(' ')
      const match = moves.reduce(play, newMatch())
      const after = reconstruct(match.moves)
      after.undo()
      expect(reconstruct(undo(match).moves).fen()).toBe(after.fen())
    })
  }
  it('detects mate and resets the side', () => {
    const m = 'f3 e5 g4 Qh4#'.split(' ').reduce(play, newMatch())
    expect(result(reconstruct(m.moves), m)).toContain('Black wins')
    expect(reconstruct(newMatch().moves).turn()).toBe('w')
  })
  it('gives Stockfish the move history and restores the human turn', () => {
    const first = play(newMatch({ side: 'w', minutes: 0, level: 'Stockfish' }), 'e4')
    const board = reconstruct(first.moves)
    expect(enginePosition(board)).toBe('position startpos moves e2e4')
    const reply = 'e5'
    expect(strength(1950)).toContain('setoption name UCI_Elo value 1950')
    expect(strength(0)).toContain('setoption name UCI_LimitStrength value false')
    expect(opponent({ ...first.settings, elo: 800 }).elo).toBe(1320)
    expect(undo(play(first, reply)).moves).toEqual([])
  })
  it('detects repetition from saved moves', () =>
    expect(reconstruct('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8'.split(' ')).isThreefoldRepetition()).toBe(
      true,
    ))
})
