import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { SQUARES, type Color, type Square, type PieceSymbol } from 'chess.js'
import { ArrowLeftRight, Plus, Undo2, ListOrdered, Timer, ChartNoAxesColumn, X } from 'lucide-react'
import { type GameProps, useScreen } from '../../app/context'
import { useSaved } from '../../shared/storage'
import { beep } from '../../shared/sound'
import Dialog from '../../components/Dialog'
import { Definitions, Piece } from './Piece'
import {
  colorName,
  material,
  computerReply,
  premoveOptions,
  type Premove,
  pieces,
  opponent,
  presets,
  minElo,
  maxElo,
  newMatch,
  notation,
  play,
  reconstruct,
  result,
  undo,
  type Settings,
  type Level,
} from './engine'
import { useOpponent } from './useOpponent'
import EvaluationBar from './EvaluationBar'
import './chess.css'
const themes = ['Sage', 'Walnut', 'Ocean', 'Slate']
function clock(time: number) {
  const seconds = Math.max(0, Math.ceil(time / 1000))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function Captures({ color, tally }: { color: Color; tally: ReturnType<typeof material>[Color] }) {
  const { captures, lead } = tally
  if (!captures.length && !lead) return null
  const opponentColor = color === 'w' ? 'b' : 'w'
  const names = captures.map(
    ({ type, count }) => count + ' ' + pieces[type] + (count > 1 ? 's' : ''),
  )
  const label = [
    names.length && colorName(color) + ' captured ' + names.join(', ') + '.',
    lead &&
      colorName(color) + ' leads by ' + lead + ' material point' + (lead === 1 ? '' : 's') + '.',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <div className="material" role="img" aria-label={label} title={label}>
      {captures.length > 0 && (
        <span className="captured-pieces">
          {captures.map(({ type, count }) => (
            <span key={type} className="piece-stack" data-count={count}>
              {Array.from({ length: count }, (_, i) => (
                <Piece key={i} piece={{ color: opponentColor, type }} />
              ))}
            </span>
          ))}
        </span>
      )}
      {lead > 0 && (
        <span className="material-lead" key={lead}>
          +{lead}
        </span>
      )}
    </div>
  )
}

export default function ChessApp({ active }: GameProps) {
  const { sound } = useScreen()
  const [match, save] = useSaved('chess', newMatch())
  // Only migrate the untouched pass-and-play board from earlier versions.
  if (
    !match.moves.length &&
    match.settings.level === 'Local' &&
    match.settings.elo == null &&
    !match.settings.minutes
  )
    save(newMatch())
  const [queued, queue] = useState<Premove>()
  const [theme, changeTheme] = useSaved('board', 'Sage')
  const [flip, reverse] = useSaved('flip', false)
  const [showEval, setShowEval] = useSaved('chess-evaluation', false)
  const [selected, select] = useState<Square>()
  const [cursor, focusSquare] = useState<Square>('e2')
  const [promotion, promote] = useState<Square>()
  const [settings, configure] = useState<Settings>()
  const [expanded, expand] = useState(false)
  const [ghost, setGhost] = useState<{ square: Square; x: number; y: number }>()
  const drag = useRef<{ from: Square; x: number; y: number; id: number } | undefined>(undefined)
  const log = useRef<HTMLDivElement>(null)
  const board = useMemo(() => reconstruct(match.moves), [match.moves])
  const turn = board.turn(),
    over = result(board, match),
    moves = useMemo(() => board.history({ verbose: true }), [board]),
    last = moves.at(-1),
    tally = useMemo(() => material(moves), [moves])
  const { minutes, side } = match.settings
  const { level, elo } = opponent(match.settings)
  const strengthName = elo ? elo + ' Elo' : 'Max'
  const thinking = !over && level !== 'Local' && side !== turn
  const playerColor = thinking ? side : turn
  const legal = useMemo(() => {
    if (!selected) return []
    return thinking
      ? premoveOptions(board, selected)
      : board.moves({ square: selected, verbose: true })
  }, [board, selected, thinking])
  const enabled = active && !over && !settings
  const engine = useOpponent(board, level, elo, enabled, thinking, (san) => {
    if (!enabled || !thinking) return
    save((old) =>
      old.moves === match.moves && !result(board, old) ? computerReply(old, san, queued) : old,
    )
    queue(undefined)
    if (sound) beep(365)
  })
  const running = enabled && engine.ready && !engine.error
  const interactive = enabled && !expanded && !engine.error
  useEffect(() => {
    if (!active || over) {
      clean()
      queue(undefined)
      return
    }
    function cancel(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        clean()
        queue(undefined)
      }
    }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [active, over])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [board, expanded])
  useEffect(() => {
    if (!running || !minutes || !match.moves.length) return
    let previous = performance.now()
    const handle = setInterval(() => {
      const now = performance.now(),
        elapsed = now - previous
      previous = now
      save((old) => ({
        ...old,
        remaining: { ...old.remaining, [turn]: Math.max(0, old.remaining[turn] - elapsed) },
      }))
    }, 250)
    return () => clearInterval(handle)
  }, [minutes, running, turn, match.moves.length, save])
  function clean() {
    select(undefined)
    promote(undefined)
    setGhost(undefined)
    drag.current = undefined
  }
  function move(from: Square, to: Square, choice?: PieceSymbol) {
    if (!interactive || board.get(from)?.color !== playerColor) return false
    const options = (
      from === selected
        ? legal
        : thinking
          ? premoveOptions(board, from)
          : board.moves({ square: from, verbose: true })
    ).filter((m) => m.to === to)
    if (!options.length) return false
    if (options[0].promotion && !choice) {
      select(from)
      promote(to)
      return true
    }
    const found = options.find((m) => m.promotion === choice)
    if (!found) return false
    if (thinking) {
      queue({ from, to, promotion: choice })
      clean()
      return true
    }
    const actual = board
      .moves({ square: from, verbose: true })
      .find((m) => m.to === to && m.promotion === choice)
    if (!actual) return false
    save((old) => play(old, actual.san))
    clean()
    if (sound) beep(actual.captured ? 220 : 470, 0.09, 'triangle', 150)
    return true
  }
  function tap(square: Square) {
    if (!interactive || promotion) return
    if (queued) queue(undefined)
    if (selected && move(selected, square)) return
    select(board.get(square)?.color === playerColor && selected !== square ? square : undefined)
  }
  function start(e: PointerEvent<HTMLButtonElement>, square: Square) {
    if (!interactive || promotion || e.button !== 0 || board.get(square)?.color !== playerColor)
      return
    queue(undefined)
    drag.current = { from: square, x: e.clientX, y: e.clientY, id: e.pointerId }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function dragPiece(e: PointerEvent) {
    const d = drag.current
    if (!d || e.pointerId !== d.id || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
    select(d.from)
    setGhost({ square: d.from, x: e.clientX, y: e.clientY })
  }
  function release(e: PointerEvent, square: Square) {
    if (e.button !== 0) return
    const d = drag.current
    drag.current = undefined
    setGhost(undefined)
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
      const dest = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('[data-square]')?.dataset.square as Square | undefined
      if (dest && interactive) move(d.from, dest)
    } else tap(square)
  }
  function player(c: Color) {
    const ai = level !== 'Local' && side !== c
    return (
      <div className={'player ' + (turn === c ? 'turn' : '')}>
        <span className="player-name" title={ai ? 'Computer · ' + strengthName : colorName(c)}>
          <span className={'color ' + c} />
          <b>
            {ai ? (
              <>
                Computer<span> · {strengthName}</span>
              </>
            ) : level === 'Local' ? (
              colorName(c)
            ) : (
              'You'
            )}
          </b>
        </span>
        <Captures color={c} tally={tally[c]} />
        {queued && !ai && (
          <button
            className="cancel-queue"
            aria-label="Cancel premove"
            title={'Cancel premove ' + queued.from + ' → ' + queued.to}
            onClick={() => queue(undefined)}
          >
            <span>
              {queued.from} → {queued.to}
              {queued.promotion?.toUpperCase()}
            </span>{' '}
            <X />
          </button>
        )}
        {minutes > 0 ? (
          <time>{clock(match.remaining[c])}</time>
        ) : (
          <small>
            {level === 'Local'
              ? 'Local'
              : thinking && !ai && !queued
                ? 'Set a premove'
                : colorName(c)}
          </small>
        )}
      </div>
    )
  }
  const history = (
    <div className="move-list" ref={log}>
      {!match.moves.length ? (
        <p>Play a move to begin.</p>
      ) : (
        match.moves.map((m, i) => (
          <span key={i}>
            {i % 2 === 0 && <small>{1 + i / 2}.</small>}
            {m}
          </span>
        ))
      )}
    </div>
  )
  return (
    <div className={'game chess ' + theme}>
      <Definitions />
      <div className={'chess-layout' + (showEval ? ' with-eval' : '')}>
        <div className="board-col">
          {player(flip ? 'w' : 'b')}
          {showEval && (
            <EvaluationBar board={board} flip={flip} active={active && !settings} over={over} />
          )}
          <div
            className="chess-board"
            aria-label="Chessboard"
            onContextMenu={(e) => {
              e.preventDefault()
              clean()
              queue(undefined)
            }}
          >
            {(flip ? [...SQUARES].reverse() : SQUARES).map((square, i) => {
              const p = board.get(square),
                hint = legal.some((m) => m.to === square),
                file = i % 8,
                rank = Math.floor(i / 8)
              return (
                <button
                  key={square}
                  data-square={square}
                  aria-label={notation(square, board)}
                  aria-pressed={selected === square}
                  tabIndex={cursor === square ? 0 : -1}
                  onFocus={() => focusSquare(square)}
                  onKeyDown={(e) => {
                    const offset = (
                      { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 } as Record<
                        string,
                        number
                      >
                    )[e.key]
                    if (!offset) return
                    e.preventDefault()
                    if ((file === 0 && offset === -1) || (file === 7 && offset === 1)) return
                    e.currentTarget.parentElement?.querySelectorAll('button')[i + offset]?.focus()
                  }}
                  className={[
                    (file + rank) % 2 ? 'dark' : 'light',
                    selected === square ? 'selected' : '',
                    queued && (queued.from === square || queued.to === square) ? 'queued' : '',
                    hint ? (p ? 'capture' : 'hinted') : '',
                    last && (last.from === square || last.to === square) ? 'last' : '',
                    p?.color === turn && p?.type === 'k' && board.inCheck() ? 'danger' : '',
                  ].join(' ')}
                  onPointerDown={(e) => start(e, square)}
                  onPointerMove={dragPiece}
                  onPointerUp={(e) => release(e, square)}
                  onPointerCancel={clean}
                  onClick={(e) => {
                    if (!e.detail) tap(square)
                  }}
                >
                  {file === 0 && <span className="rank">{square[1]}</span>}
                  {rank === 7 && <span className="file">{square[0]}</span>}
                  {p && ghost?.square !== square && <Piece piece={p} />}
                </button>
              )
            })}
          </div>
          {player(flip ? 'b' : 'w')}
        </div>
        <div className="chess-controls">
          <div className="turn-label">
            <span className="tagline">{level === 'Local' ? 'Two players' : 'vs Computer'}</span>
            <h2 aria-live="polite">
              {over ||
                (engine.error
                  ? 'Engine unavailable'
                  : !engine.ready
                    ? 'Loading engine…'
                    : thinking
                      ? queued
                        ? 'Premove queued'
                        : 'Thinking…'
                      : colorName(turn) + ' to move')}
              {!over && board.inCheck() ? ' · Check' : ''}
            </h2>
          </div>
          {engine.error && <button onClick={engine.retry}>Retry Stockfish</button>}
          <div className="chess-buttons">
            <button
              onClick={() => {
                if (thinking) engine.retry()
                queue(undefined)
                save(undo)
                clean()
              }}
              disabled={
                !match.moves.length ||
                (side === 'b' && level !== 'Local' && match.moves.length === 1)
              }
            >
              <Undo2 />
              Undo
            </button>
            <button onClick={() => reverse(!flip)}>
              <ArrowLeftRight />
              Flip
            </button>
            <button
              className="action"
              onClick={() => {
                queue(undefined)
                clean()
                configure({ ...match.settings, level, elo })
              }}
            >
              <Plus />
              New game
            </button>
          </div>
          <div className="board-options">
            <button className="show-moves" onClick={() => expand(true)}>
              <ListOrdered />
              Moves ({match.moves.length})
            </button>
            <button
              className="eval-toggle"
              aria-label="Evaluation bar"
              title="Stockfish evaluation bar"
              aria-pressed={showEval}
              onClick={() => setShowEval(!showEval)}
            >
              <ChartNoAxesColumn />
              Eval
            </button>
            <label>
              <span>Board</span>
              <select
                aria-label="Board theme"
                value={theme}
                onChange={(e) => changeTheme(e.target.value)}
              >
                {themes.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="history">
            <h3>
              Moves <small>{match.moves.length}</small>
            </h3>
            {!expanded && history}
          </div>
          <div className="chess-meta">
            <Timer size={15} />
            {minutes ? minutes + ' min per side' : 'Untimed'} · Saved locally
          </div>
        </div>
      </div>
      {ghost && board.get(ghost.square) && (
        <div className="drag-piece" style={{ left: ghost.x, top: ghost.y }}>
          <Piece piece={board.get(ghost.square)!} />
        </div>
      )}
      {active && expanded && (
        <Dialog title="Moves" close={() => expand(false)}>
          {history}
          <div className="tools">
            <button onClick={() => expand(false)}>Done</button>
          </div>
        </Dialog>
      )}
      {active && promotion && selected && (
        <Dialog title="Promote pawn" close={() => promote(undefined)}>
          <div className="tools">
            {(['q', 'r', 'b', 'n'] as const).map((type) => (
              <button
                className="promote"
                aria-label={pieces[type]}
                key={type}
                onClick={() => {
                  if (!move(selected, promotion, type)) clean()
                }}
              >
                <Piece piece={{ type, color: playerColor }} />
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {active && settings && (
        <Dialog title="New game" close={() => configure(undefined)}>
          <label>
            Opponent
            <select
              value={settings.level}
              onChange={(e) => configure({ ...settings, level: e.target.value as Level })}
            >
              <option value="Local">Two players</option>
              <option value="Stockfish">Computer</option>
            </select>
          </label>
          {settings.level === 'Stockfish' && (
            <div className="engine-choice">
              <label className="rating">
                <span>
                  Target Elo <strong>{settings.elo || 'Max · No limit'}</strong>
                </span>
                <input
                  type="range"
                  min={minElo}
                  max={maxElo}
                  step="10"
                  aria-label="Target Elo"
                  aria-valuetext={settings.elo ? settings.elo + ' Elo' : 'Max, no limit'}
                  value={settings.elo || maxElo}
                  onChange={(e) => configure({ ...settings, elo: Number(e.target.value) })}
                />
              </label>
              <div role="group" aria-label="Strength presets" className="presets">
                {presets.map(([label, value]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={settings.elo === value}
                    onClick={() => configure({ ...settings, elo: value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p>
                <a
                  href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2"
                  title="Stockfish 19 Lite · GPLv3 source"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Stockfish 19 Lite
                </a>{' '}
                · {settings.elo ? 'Elo is approximate.' : 'Playing at full strength.'}
              </p>
            </div>
          )}
          {settings.level !== 'Local' && (
            <label>
              Play as
              <select
                value={settings.side}
                onChange={(e) => configure({ ...settings, side: e.target.value as Color })}
              >
                <option value="w">White</option>
                <option value="b">Black</option>
              </select>
            </label>
          )}
          <label>
            Clock
            <select
              value={settings.minutes}
              onChange={(e) => configure({ ...settings, minutes: Number(e.target.value) })}
            >
              {[0, 3, 5, 10, 15].map((m) => (
                <option key={m} value={m}>
                  {m ? m + ' minutes' : 'Untimed'}
                </option>
              ))}
            </select>
          </label>
          {match.moves.length > 0 && <p>Starting a new game replaces this position.</p>}
          <div className="tools">
            <button onClick={() => configure(undefined)}>Cancel</button>
            <button
              className="action"
              onClick={() => {
                save(newMatch(settings))
                reverse(settings.side === 'b' && settings.level !== 'Local')
                configure(undefined)
                clean()
              }}
            >
              Start game
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
