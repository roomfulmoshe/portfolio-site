import { describe, it, expect } from 'vitest'
import {
  enginePosition,
  material,
  premoveOptions,
  computerReply,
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
  describe('material and captures', () => {
    const tally = (line: string) =>
      material(reconstruct(line.split(' ')).history({ verbose: true }))

    it('shows just the net lead and keeps both sets of pieces after a trade', () => {
      const opening = 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6'
      expect(tally(opening)).toEqual({
        w: { captures: [{ type: 'n', count: 1 }], lead: 3 },
        b: { captures: [], lead: 0 },
      })
      expect(tally(opening + ' dxc6')).toEqual({
        w: { captures: [{ type: 'n', count: 1 }], lead: 0 },
        b: { captures: [{ type: 'b', count: 1 }], lead: 0 },
      })
    })

    it('groups duplicates and counts the pawn taken en passant', () => {
      const score = tally('e4 a6 e5 d5 exd6 cxd6 d4 e5 dxe5')
      expect(score.w).toEqual({ captures: [{ type: 'p', count: 2 }], lead: 1 })
      expect(score.b).toEqual({ captures: [{ type: 'p', count: 1 }], lead: 0 })
    })

    it('values a promotion separately from any captures on that move', () => {
      const score = tally('a4 h5 a5 h4 a6 h3 axb7 hxg2 bxa8=Q gxh1=N')
      const captures = [
        { type: 'p', count: 1 },
        { type: 'r', count: 1 },
      ]
      expect(score.w).toEqual({ captures, lead: 6 })
      expect(score.b).toEqual({ captures, lead: 0 })
    })

    it('recomputes the lead after a premove recapture and undo', () => {
      const match = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6'].reduce(play, newMatch())
      const played = computerReply(match, 'dxc6', { from: 'f3', to: 'e5' })
      const read = (moves: string[]) => material(reconstruct(moves).history({ verbose: true }))
      expect(read(played.moves).w.lead).toBe(1)
      expect(read(undo(played).moves).w.lead).toBe(0)
      expect(read([]).w).toEqual({ captures: [], lead: 0 })
    })
  })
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
      const match = moves.reduce(play, newMatch({ level: 'Local', minutes: 0, side: 'w' }))
      const after = reconstruct(match.moves)
      after.undo()
      expect(reconstruct(undo(match).moves).fen()).toBe(after.fen())
    })
  }
  it('defaults to the computer and rechecks conditional premoves after its actual reply', () => {
    expect(newMatch().settings.level).toBe('Stockfish')
    const m = ['e4', 'a6', 'e5'].reduce(play, newMatch())
    const queued = { from: 'e5', to: 'd6' } as const
    expect(premoveOptions(reconstruct(m.moves), 'e5')).toContainEqual(queued)
    expect(computerReply(m, 'd5', queued).moves.at(-1)).toBe('exd6')
    expect(computerReply(m, 'e6', queued).moves).toEqual([...m.moves, 'e6'])
    expect(undo(computerReply(m, 'd5', queued)).moves).toEqual([...m.moves, 'd5'])
  })
  it('supports promotion and discards a premove that cannot answer checkmate', () => {
    const m = 'a4 h5 a5 h4 a6 h3 axb7'.split(' ').reduce(play, newMatch())
    const choices = premoveOptions(reconstruct(m.moves), 'b7').filter((p) => p.to === 'a8')
    expect(choices).toHaveLength(4)
    expect(computerReply(m, 'hxg2', { from: 'b7', to: 'a8', promotion: 'n' }).moves.at(-1)).toBe(
      'bxa8=N',
    )
    const loss = ['f3', 'e5', 'g4'].reduce(play, newMatch())
    expect(computerReply(loss, 'Qh4#', { from: 'b1', to: 'c3' }).moves).toHaveLength(4)
  })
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
