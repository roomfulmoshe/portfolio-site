import { Chess, type Color, type Square, type PieceSymbol } from 'chess.js'
export type Level = 'Local' | 'Stockfish'
export const stockfishURL = '/engines/stockfish-19-lite-single.js'
export const minElo = 1320,
  maxElo = 3190
export const presets = [
  ['Low', minElo],
  ['Medium', 1800],
  ['Extra high', 2800],
  ['Max', 0],
] as const
export type Settings = { level: Level; minutes: number; side: Color; elo?: number }
export type Clocks = Record<Color, number>
export type Match = { moves: string[]; settings: Settings; times: Clocks[]; remaining: Clocks }
export const defaultSettings: Settings = { level: 'Local', minutes: 0, side: 'w' }
export const colorName = (color: Color) => (color === 'w' ? 'White' : 'Black')
export const pieces: Record<PieceSymbol, string> = {
  k: 'king',
  q: 'queen',
  b: 'bishop',
  n: 'knight',
  r: 'rook',
  p: 'pawn',
}
export function newMatch(settings = defaultSettings): Match {
  const time = settings.minutes * 60 * 1000
  return { moves: [], settings, times: [], remaining: { w: time, b: time } }
}
export function reconstruct(moves: string[]) {
  const game = new Chess()
  for (const move of moves) game.move(move)
  return game
}
export function play(match: Match, san: string): Match {
  return { ...match, moves: [...match.moves, san], times: [...match.times, match.remaining] }
}
export function undo(match: Match) {
  if (!match.moves.length) return match
  const { side, level } = match.settings
  let step = match.moves.length - 1
  if (level !== 'Local' && (step % 2 === 0 ? 'w' : 'b') !== side) step--
  if (step < 0) return match
  return {
    ...match,
    moves: match.moves.slice(0, step),
    times: match.times.slice(0, step),
    remaining: match.times[step],
  }
}
export function result(game: Chess, match: Match) {
  const side = game.turn(),
    winner = colorName(side === 'w' ? 'b' : 'w')
  if (game.isCheckmate()) return winner + ' wins by checkmate'
  if (game.isStalemate()) return 'Draw by stalemate'
  if (game.isThreefoldRepetition()) return 'Draw by repetition'
  if (game.isInsufficientMaterial()) return 'Draw by insufficient material'
  if (game.isDrawByFiftyMoves()) return 'Draw by 50-move rule'
  if (match.settings.minutes && match.remaining[side] <= 0) return winner + ' wins on time'
  return ''
}
export function notation(square: Square, game: Chess) {
  const p = game.get(square)
  return square + (p ? ' ' + colorName(p.color) + ' ' + pieces[p.type] : '')
}

// Old saved matches used difficulty labels. Keep the position and migrate its strength.
export function opponent(settings: Settings) {
  const name = String(settings.level)
  const level: Level = name === 'Local' ? 'Local' : 'Stockfish'
  const legacy = name === 'Easy' ? 1320 : name === 'Hard' ? 0 : 1800
  const elo = settings.elo ?? legacy
  return { level, elo: elo === 0 ? 0 : Math.min(maxElo, Math.max(minElo, Math.round(elo))) }
}
export function enginePosition(game: Chess) {
  const moves = game.history({ verbose: true }).map((m) => m.lan)
  return 'position startpos' + (moves.length ? ' moves ' + moves.join(' ') : '')
}
export function strength(elo: number) {
  return elo
    ? ['setoption name UCI_LimitStrength value true', 'setoption name UCI_Elo value ' + elo]
    : ['setoption name UCI_LimitStrength value false', 'setoption name Skill Level value 20']
}

export type Evaluation = { white: number; label: string; description: string }

// UCI reports scores for the side to move. Keep White positive even on a flipped board.
export function readEvaluation(line: string, turn: Color): Evaluation | undefined {
  if (!line.startsWith('info ') || /upperbound|lowerbound/.test(line)) return
  const score = /\bscore (cp|mate) (-?\d+)/.exec(line)
  if (!score) return
  const value = Number(score[2]) * (turn === 'w' ? 1 : -1)
  const leader = value > 0 ? 'White' : 'Black'
  if (score[1] === 'mate') {
    return {
      white: value > 0 ? 100 : 0,
      label: 'M' + Math.abs(value),
      description: leader + ' has mate in ' + Math.abs(value),
    }
  }
  const pawns = Math.abs(value) / 100
  const amount = pawns.toFixed(pawns >= 10 ? 0 : 1)
  if (amount === '0.0') return { white: 50, label: '0.0', description: 'Even position' }
  return {
    // Compress large leads so a material advantage remains distinct from forced mate.
    white: 50 + 46 * Math.tanh(value / 500),
    label: (value > 0 ? '+' : '−') + amount,
    description: leader + ' ahead by ' + amount + (amount === '1.0' ? ' pawn' : ' pawns'),
  }
}
