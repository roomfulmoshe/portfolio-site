import { useEffect, useRef, useState } from 'react'
import { Pause, Volume2, VolumeX, Activity } from 'lucide-react'
import { useSaved } from '../../shared/storage'
import { beep } from '../../shared/sound'
import { type GameProps, useScreen } from '../../app/context'
import { blank, create, resize, tick, multiplier, upgrade, type World } from './engine'
import { draw } from './paint'
import './storm.css'
type Phase = 'ready' | 'playing' | 'paused' | 'upgrade' | 'end'
function info(w: World) {
  return {
    wave: w.wave,
    score: w.score,
    hp: w.hp,
    max: w.max,
    combo: multiplier(w),
    power: w.boost > 0 ? 'Triple shot' : w.slow > 0 ? 'Slow time' : '',
  }
}
const options = [
  ['blasters', 'Rapid fire', 'Shorter cooldown'],
  ['engines', 'Thrusters', 'Faster movement'],
  ['armor', 'Armor', 'More shield capacity'],
] as const
export default function VectorStorm({ active }: GameProps) {
  const { sound, reduced } = useScreen()
  const [mute, muteSound] = useSaved('storm.mute', false)
  const [steady, setSteady] = useSaved('storm.steady', false)
  const [best, save] = useSaved('storm.best', 0)
  const [phase, set] = useState<Phase>('ready')
  const world = useRef(create()),
    input = useRef(blank()),
    screen = useRef<HTMLCanvasElement>(null)
  const [hud, update] = useState(() => info(world.current))
  const audio = !mute && sound
  function launch() {
    const w = world.current
    world.current = create(w.width, w.height)
    update(info(world.current))
    set('playing')
  }
  useEffect(() => {
    if (!active) {
      if (phase === 'playing') set('paused')
      return
    }
    const canvas = screen.current!,
      w = world.current
    const paint = () => draw(canvas, w, reduced || steady, phase === 'ready')
    const measure = () => {
      const { clientWidth: x, clientHeight: y } = canvas
      if (!x || !y) return
      const factor = Math.min(2, devicePixelRatio)
      canvas.width = x * factor
      canvas.height = y * factor
      resize(w, x / y)
      paint()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(canvas)
    measure()
    const controls = blank()
    input.current = controls
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if ((k === 'p' || k === 'escape') && !e.repeat) {
        if (phase === 'playing') set('paused')
        else if (phase === 'paused') set('playing')
      }
      if (
        phase !== 'playing' ||
        !['a', 's', 'w', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)
      )
        return
      e.preventDefault()
      controls.keys.add(k)
    }
    const release = (e: KeyboardEvent) => controls.keys.delete(e.key.toLowerCase())
    const blur = () => {
      if (phase === 'playing') set('paused')
    }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', blur)
    let frame = 0,
      last = performance.now(),
      elapsed = 0,
      refresh = 0
    const loop = (time: number) => {
      elapsed += Math.min(0.1, (time - last) / 1000)
      last = time
      const score = w.score,
        hp = w.hp,
        fire = w.shot
      while (elapsed >= 1 / 60) {
        tick(w, controls, 1 / 60)
        elapsed -= 1 / 60
      }
      if (audio) {
        if (w.hp !== hp) beep(180, 0.2, 'triangle', 38)
        else if (w.score !== score) beep(260, 0.12, 'triangle', 65)
        else if (w.shot > fire) beep(510, 0.05, 'sine', 165)
      }
      paint()
      if (time - refresh > 85 || !w.hp || w.upgrade) {
        update(info(w))
        refresh = time
      }
      if (!w.hp || w.upgrade) {
        save((old) => Math.max(old, w.score))
        set(!w.hp ? 'end' : 'upgrade')
        return
      }
      frame = requestAnimationFrame(loop)
    }
    if (phase === 'playing') frame = requestAnimationFrame(loop)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', blur)
    }
  }, [phase, active, audio, reduced, steady, save])
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const el = e.currentTarget.getBoundingClientRect(),
      w = world.current
    input.current.target = {
      x: ((e.clientX - el.left) * w.width) / el.width,
      y: ((e.clientY - el.top) * w.height) / el.height,
    }
    input.current.touch = e.pointerType !== 'mouse'
  }
  return (
    <div className="game storm">
      <div className="storm-top">
        <div>
          <small>Score</small> {hud.score}
        </div>
        <div>
          <small>Wave</small> {hud.wave}
        </div>
        <div
          className="hp"
          role="meter"
          aria-label="Shield"
          aria-valuemin={0}
          aria-valuemax={hud.max}
          aria-valuenow={hud.hp}
        >
          <span style={{ width: (hud.hp / hud.max) * 100 + '%' }} />
        </div>
        <button
          className="square-btn"
          aria-label="Reduce shake"
          aria-pressed={steady || reduced}
          disabled={reduced}
          onClick={() => setSteady(!steady)}
        >
          <Activity />
        </button>
        <button className="square-btn" aria-label="Toggle sound" onClick={() => muteSound(!mute)}>
          {audio ? <Volume2 /> : <VolumeX />}
        </button>
        {phase === 'playing' && (
          <button className="square-btn" aria-label="Pause" onClick={() => set('paused')}>
            <Pause />
          </button>
        )}
      </div>
      <div className="field">
        <canvas
          aria-label="Vector Storm arena"
          ref={screen}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            point(e)
            input.current.pressed = true
          }}
          onPointerMove={point}
          onLostPointerCapture={() => {
            input.current.pressed = false
          }}
        />
        {phase === 'playing' ? (
          <div className="effects">
            {hud.combo > 1 && '×' + hud.combo + ' '}
            {hud.power}
          </div>
        ) : (
          <div key="overlay" className={'storm-overlay ' + phase}>
            {phase === 'ready' ? (
              <>
                <div className="tagline">Neon arena shooter</div>
                <h1>
                  VECTOR <em>STORM</em>
                </h1>
                <p>
                  Move with WASD or arrows. Hold the mouse to fire or Space to auto-aim. On touch,
                  drag to steer and fire.
                </p>
                <button className="action" onClick={launch}>
                  Launch
                </button>
                <small>Best score · {best}</small>
              </>
            ) : phase === 'upgrade' ? (
              <>
                <div className="tagline">Wave {hud.wave} clear</div>
                <h2>Choose an upgrade</h2>
                <div className="upgrades">
                  {options.map(([key, label, hint]) => (
                    <button
                      key={key}
                      onClick={() => {
                        upgrade(world.current, key)
                        update(info(world.current))
                        set('playing')
                      }}
                    >
                      {label}
                      <small>{hint}</small>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h2>{phase === 'paused' ? 'Paused' : 'System offline'}</h2>
                <p>
                  {hud.score} points · Wave {hud.wave} · Best {best}
                </p>
                {phase === 'paused' && (
                  <button className="action" onClick={() => set('playing')}>
                    Resume
                  </button>
                )}
                <button onClick={launch}>Restart</button>
                <button
                  onClick={() => {
                    world.current = create()
                    update(info(world.current))
                    set('ready')
                  }}
                >
                  Menu
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
