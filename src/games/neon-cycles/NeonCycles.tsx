import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  ArrowLeft,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { type GameProps, useScreen } from '../../app/context'
import { useSaved } from '../../shared/storage'
import { beep } from '../../shared/sound'
import { createArena, turn, auto, step, type Mode, type Direction, W, H } from './engine'
import { paint } from './paint'
import './neon.css'
type Phase = 'setup' | 'playing' | 'paused' | 'round' | 'end'
const keys = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'],
  wasd = ['w', 'd', 's', 'a']
function Pad({ player, steer }: { player: number; steer: (p: number, d: Direction) => void }) {
  return (
    <div className={'pad p' + player}>
      {[ArrowUp, ArrowRight, ArrowDown, ArrowLeft].map((Glyph, i) => (
        <button
          key={i}
          aria-label={'Player ' + (player + 1) + ' ' + keys[i].slice(5)}
          onPointerDown={(e) => {
            e.preventDefault()
            steer(player, i as Direction)
          }}
          onClick={(e) => {
            if (!e.detail) steer(player, i as Direction)
          }}
        >
          <Glyph />
        </button>
      ))}
    </div>
  )
}
export default function NeonCycles({ active }: GameProps) {
  const { sound } = useScreen()
  const [mode, setMode] = useSaved<Mode>('cycles.mode', 'Medium')
  const [muted, mute] = useSaved('cycles.mute', false)
  const [phase, set] = useState<Phase>('setup')
  const [score, update] = useState([0, 0])
  const [wins, remember] = useSaved('cycles.wins', 0)
  const canvas = useRef<HTMLCanvasElement>(null),
    arena = useRef(createArena())
  const [count, setCount] = useState(0)
  const two = mode === 'Two players',
    audio = sound && !muted
  function start() {
    if (phase !== 'round') update([0, 0])
    arena.current = createArena()
    setCount(3)
    set('playing')
  }
  function steer(player: number, d: Direction) {
    if (phase === 'playing' && active) turn(arena.current.riders[player], d)
  }
  useEffect(() => {
    if (!active && phase === 'playing') set('paused')
    if (!active) return
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (phase === 'playing') set('paused')
        else if (phase === 'paused') set('playing')
        return
      }
      if (phase !== 'playing') return
      const k = keys.indexOf(e.key),
        w = wasd.indexOf(e.key.toLowerCase())
      if (k >= 0 || w >= 0) {
        e.preventDefault()
        steer(two && k >= 0 ? 1 : 0, (k >= 0 ? k : w) as Direction)
      }
    }
    const pause = () => {
      if (phase === 'playing') set('paused')
    }
    window.addEventListener('keydown', key)
    window.addEventListener('blur', pause)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('blur', pause)
    }
  }, [active, phase, two])
  useEffect(() => {
    const board = arena.current
    paint(canvas.current!, board, phase === 'setup')
    if (!active || phase !== 'playing') return
    if (count) {
      const timer = setTimeout(() => {
        if (audio) beep(620, 0.05)
        setCount(count - 1)
      }, 410)
      return () => clearTimeout(timer)
    }
    const frame = setInterval(
      () => {
        if (!two) auto(board, mode)
        if (audio && board.riders.some((r) => r.dir !== r.next)) beep(460, 0.06, 'triangle', 670)
        step(board)
        paint(canvas.current!, board, false)
        if (board.winner !== null) {
          clearInterval(frame)
          if (audio) beep(200, 0.34, 'sawtooth', 42)
          const points = score.map((n, i) => n + Number(board.winner === i + 1))
          update(points)
          set(points.includes(2) ? 'end' : 'round')
          if (points[0] === 2 && !two) remember((n) => n + 1)
        }
      },
      mode === 'Easy' ? 136 : mode === 'Hard' ? 78 : 101,
    )
    return () => clearInterval(frame)
  }, [active, phase, mode, two, score, count, audio, remember])
  const rival = two ? 'P2' : 'CPU'
  const winner = arena.current.winner
  return (
    <div className="game cycles">
      <div className="cycle-wrap">
        <header>
          <b>P1 · {score[0]}</b>
          <small>Best of three</small>
          <b>
            {rival} · {score[1]}
          </b>
          <button className="square-btn" aria-label="Toggle sound" onClick={() => mute(!muted)}>
            {audio ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className="square-btn"
            aria-label={phase === 'playing' ? 'Pause' : 'Restart'}
            onClick={() => (phase === 'playing' ? set('paused') : set('setup'))}
            disabled={phase === 'setup'}
          >
            {phase === 'playing' ? <Pause /> : <RotateCcw />}
          </button>
        </header>
        <div className="arena">
          <canvas width={W * 24} height={H * 24} ref={canvas} aria-label="Neon Cycles arena" />
          {count > 0 && phase === 'playing' && <strong className="count">{count}</strong>}
          {phase !== 'playing' && (
            <div className="cycle-overlay">
              {phase === 'setup' ? (
                <>
                  <h1>
                    NEON <em>CYCLES</em>
                  </h1>
                  <p>Box in your rival. Avoid both trails and the walls.</p>
                  <div className="tools">
                    <select
                      aria-label="Opponent"
                      value={mode}
                      onChange={(e) => setMode(e.target.value as Mode)}
                    >
                      {['Easy', 'Medium', 'Hard', 'Two players'].map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                    <button className="action" onClick={start}>
                      Start match
                    </button>
                  </div>
                  <small>{two ? 'Local multiplayer' : 'Matches won · ' + wins}</small>
                </>
              ) : (
                <>
                  <h2>
                    {phase === 'paused'
                      ? 'Paused'
                      : !winner
                        ? 'Double crash'
                        : (winner === 1 ? 'P1' : rival) +
                          ' wins the ' +
                          (phase === 'end' ? 'match' : 'round')}
                  </h2>
                  <div className="tools">
                    <button
                      className="action"
                      onClick={() => (phase === 'paused' ? set('playing') : start())}
                    >
                      {phase === 'paused'
                        ? 'Resume'
                        : phase === 'end'
                          ? 'Play again'
                          : 'Next round'}
                    </button>
                    <button onClick={() => set('setup')}>Menu</button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
        <footer>
          <Pad player={0} steer={steer} />
          <small>
            {two ? 'P1 · WASD  /  P2 · Arrows' : 'Steer with WASD, arrows or the pad'}
            <br />P to pause
          </small>
          {two && <Pad player={1} steer={steer} />}
        </footer>
      </div>
    </div>
  )
}
