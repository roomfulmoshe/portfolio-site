import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react'
import { Undo2, Volume2, VolumeX, Sun, Moon, ChartNoAxesColumn, HelpCircle } from 'lucide-react'
import { type GameProps, useScreen } from '../../app/context'
import { read, useSaved, write } from '../../shared/storage'
import { beep } from '../../shared/sound'
import Dialog from '../../components/Dialog'
import { turn, start, undo, type Run, type Direction } from './engine'
import './tiles.css'
const arrows: Record<string, Direction> = {
  ArrowRight: 'right',
  ArrowLeft: 'left',
  ArrowUp: 'up',
  ArrowDown: 'down',
  w: 'up',
  a: 'left',
  s: 'down',
  d: 'right',
}
const today = () => new Date().toISOString().slice(0, 10)
function fresh(daily: boolean, date: string): Run {
  return {
    now: start(daily ? Number(date.replaceAll('-', '')) : Math.floor(Math.random() * 2 ** 32)),
    past: [],
  }
}
const runKey = (daily: boolean) => (daily ? 'tiles.daily' : 'tiles.free')
function transform(index: number) {
  return 'translate(' + (index % 4) * 108.8889 + '%, ' + Math.floor(index / 4) * 108.8889 + '%)'
}
export default function Tiles({ active }: GameProps) {
  const { sound, reduced } = useScreen()
  const [daily, setDaily] = useSaved('tiles.mode', false)
  const [day, setDay] = useState(today)
  function restore(mode: boolean, date: string) {
    const record = read<{ day: string; run: Run } | null>(runKey(mode), null)
    return record && (!mode || record.day === date) ? record.run : fresh(mode, date)
  }
  const [run, set] = useState(() => restore(daily, day))
  const [dark, toggle] = useSaved('tiles.dark', false),
    [noisy, mute] = useSaved('tiles.sound', true)
  const [stats, update] = useSaved('tiles.stats', {
    best: 0,
    turns: 0,
    top: 0,
    rounds: 1,
    daily: { day: '', score: 0 },
  })
  const [panel, display] = useState<'stats' | 'help' | 'new' | null>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const { now } = run
  const [animation, animate] = useState<ReturnType<typeof turn>>()
  const pending = useRef<Direction[]>([])
  const motion = animation?.run === run && !reduced && active && !panel ? animation : undefined
  useEffect(() => {
    if (motion) return
    pending.current.length = 0
    if (animation) animate(undefined)
  }, [animation, motion])
  useEffect(() => {
    touch.current = null
  }, [active, panel, daily])
  useEffect(() => write(runKey(daily), { run, day }), [run, daily, day])
  useEffect(() => {
    if (!active) return
    const check = () => {
      if (today() !== day) {
        setDay(today())
        if (daily) set(restore(true, today()))
      }
    }
    check()
    const interval = setInterval(check, 30000)
    return () => clearInterval(interval)
  }, [active, day, daily])
  const best = daily ? (stats.daily.day === day ? stats.daily.score : 0) : stats.best
  function play(dir: Direction) {
    const next = turn(run, dir)
    const result = next.run
    if (result === run) return false
    if (noisy && sound) beep(result.now.score === now.score ? 290 : 530, 0.09, 'sine', 790)
    if (!reduced) animate(next)
    set(result)
    update({
      ...stats,
      turns: stats.turns + 1,
      top: Math.max(stats.top, ...result.now.grid.map((t) => t?.value ?? 0)),
      best: daily ? stats.best : Math.max(best, result.now.score),
      daily: daily ? { day, score: Math.max(best, result.now.score) } : stats.daily,
    })
    return true
  }
  function move(dir: Direction, repeat = false) {
    if (!active || panel) return
    if (!motion) return play(dir)
    // Finish this axis before turning. Held keys should never build up a backlog.
    if (!repeat && pending.current.length < 3) pending.current.push(dir)
  }
  function finishSlide() {
    if (!motion) return
    animate(undefined)
    while (pending.current.length) {
      if (play(pending.current.shift()!)) break
    }
  }
  const onKey = useEffectEvent(move)
  useEffect(() => {
    if (!active || panel) return
    const listener = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !Object.hasOwn(arrows, e.key)) return
      e.preventDefault()
      onKey(arrows[e.key], e.repeat)
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [active, panel])
  const blocked = now.over || (now.won && !now.keep)
  return (
    <div className={'game tiles ' + (dark ? 'night' : '')}>
      <div className="tile-app">
        <div className="tile-top">
          <h1>2048</h1>
          <div>
            <small>Score</small>
            <b>{now.score}</b>
          </div>
          <div>
            <small>Best</small>
            <b>{best}</b>
          </div>
        </div>
        <div className="tile-mode">
          <div>
            {[false, true].map((mode) => (
              <button
                key={String(mode)}
                aria-pressed={mode === daily}
                onClick={() => {
                  set(restore(mode, day))
                  setDaily(mode)
                }}
              >
                {mode ? 'Daily' : 'Classic'}
              </button>
            ))}
          </div>
          <button className="action" onClick={() => display('new')}>
            New game
          </button>
        </div>
        <div
          key={String(daily)}
          className={motion ? 'tiles-board sliding' : 'tiles-board'}
          aria-label="Tile board"
          onPointerDown={(e) => {
            if (blocked) return
            touch.current = { x: e.clientX, y: e.clientY }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerCancel={() => {
            touch.current = null
          }}
          onPointerUp={(e) => {
            const p = touch.current
            touch.current = null
            if (!p) return
            const x = e.clientX - p.x,
              y = e.clientY - p.y
            if (Math.max(Math.abs(x), Math.abs(y)) >= 18)
              move(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up')
          }}
        >
          {Array.from({ length: 16 }, (_, i) => (
            <i key={'slot' + i} />
          ))}
          {motion?.merges.map(({ from, to, value }) => (
            <div
              aria-hidden="true"
              className="tile incoming"
              key={'from-' + now.turns + '-' + from}
              data-value={value}
              style={{ '--from': transform(from), transform: transform(to) } as CSSProperties}
            >
              <b>{value}</b>
            </div>
          ))}
          {now.grid.map((tile, i) => {
            if (!tile) return null
            const effect = motion?.merges.some((m) => m.to === i)
              ? 'merged'
              : motion && tile.id === now.serial
                ? 'spawned'
                : ''
            return (
              <div
                key={tile.id + '-' + tile.value}
                className={'tile ' + effect}
                data-value={tile.value}
                onAnimationEnd={effect === 'spawned' ? finishSlide : undefined}
                style={{ transform: transform(i) }}
              >
                <b>{tile.value}</b>
              </div>
            )
          })}
          {blocked && (
            <div className="game-message">
              <h2>{now.over ? 'No moves left' : 'You made 2048!'}</h2>
              {!now.over && (
                <button
                  className="action"
                  onClick={() => set({ ...run, now: { ...now, keep: true } })}
                >
                  Keep playing
                </button>
              )}
              <button onClick={() => display('new')}>Try again</button>
            </div>
          )}
        </div>
        <div className="tools">
          <button disabled={!run.past.length} onClick={() => set(undo)}>
            <Undo2 />
            Undo
          </button>
          <button aria-label="Toggle sound" aria-pressed={noisy} onClick={() => mute(!noisy)}>
            {noisy ? <Volume2 /> : <VolumeX />}
          </button>
          <button aria-label="Change theme" onClick={() => toggle(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button aria-label="Statistics" onClick={() => display('stats')}>
            <ChartNoAxesColumn />
          </button>
          <button aria-label="How to play" onClick={() => display('help')}>
            <HelpCircle />
          </button>
        </div>
        <p>
          {daily
            ? 'Daily board · ' + day + ' UTC'
            : 'Swipe or use arrow keys to merge matching tiles.'}
        </p>
      </div>
      {panel && active && (
        <Dialog
          title={{ stats: 'Your stats', new: 'Start over?', help: 'How to play' }[panel]}
          close={() => display(null)}
        >
          {panel === 'help' ? (
            <>
              <p>
                Swipe, drag, or press an arrow key to slide every tile. Matching pairs combine once
                per move. Reach 2048 to win.
              </p>
              <p>
                The daily board starts with the same sequence for everyone, refreshed at midnight
                UTC. Your classic board is saved separately.
              </p>
            </>
          ) : panel === 'new' ? (
            <p>
              This replaces your current {daily ? 'daily' : 'classic'} board. Your best score stays.
            </p>
          ) : (
            <>
              <p>Best classic score · {stats.best}</p>
              <p>Largest tile · {Math.max(stats.top, ...now.grid.map((t) => t?.value ?? 0))}</p>
              <p>Total moves · {stats.turns}</p>
              <p>This board · {now.turns} moves</p>
              <p>Best today · {stats.daily.day === day ? stats.daily.score : 0}</p>
            </>
          )}
          <div className="tools">
            <button onClick={() => display(null)}>{panel === 'new' ? 'Cancel' : 'Done'}</button>
            {panel === 'new' && (
              <button
                className="action"
                onClick={() => {
                  set(fresh(daily, day))
                  update({ ...stats, rounds: stats.rounds + 1 })
                  display(null)
                }}
              >
                Start over
              </button>
            )}
          </div>
        </Dialog>
      )}
    </div>
  )
}
