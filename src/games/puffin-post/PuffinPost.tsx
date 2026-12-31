import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  LockKeyhole,
  Mail,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useScreen, type GameProps } from '../../app/context'
import { useSaved } from '../../shared/storage'
import { beep } from '../../shared/sound'
import { advance, flight, flap, HEIGHT, STEP } from './engine'
import { landscape } from './paint'
import { Puffin, scarves } from './Puffin'
import './post.css'

type Phase = 'ready' | 'flying' | 'paused' | 'over'
const fresh = () => flight(Math.floor(Math.random() * 2 ** 32))
export default function PuffinPost({ active }: GameProps) {
  const { sound, reduced, phone } = useScreen()
  const navigate = useNavigate()
  const location = useLocation()
  const [muted, mute] = useSaved('puffin.muted', false)
  const [record, save] = useSaved('puffin.progress', { best: 0, mail: 0, scarf: 0 })
  const [phase, setPhase] = useState<Phase>('ready')
  const [score, showScore] = useState(0)
  const [mail, showMail] = useState(0)
  const [bestBeaten, newBest] = useState(false)
  const [unlock, announce] = useState('')
  const [hint, setHint] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const bird = useRef<HTMLDivElement>(null)
  const [initial] = useState(() => flight(0))
  const world = useRef(initial)
  const [retryLocked, lockRetry] = useState(false)
  const clock = useRef(0)
  const tapAt = useRef<number | null>(null)
  const audio = sound && !muted
  const canDress = phase === 'ready' || phase === 'over'
  const paused = phase === 'paused'
  const over = phase === 'over'
  const ready = phase === 'ready'
  const prompt = ready ? (phone ? 'Tap to fly' : 'Click to fly') : paused ? 'Resume' : 'Fly again'
  useEffect(() => {
    if (!retryLocked) return
    const timeout = setTimeout(() => lockRetry(false), 230)
    return () => clearTimeout(timeout)
  }, [retryLocked])

  function tap() {
    if (!active || retryLocked) return
    if (ready || over) {
      world.current = fresh()
      showScore(0)
      showMail(0)
      newBest(false)
      announce('')
      setHint('')
    }
    if (phase === 'flying') {
      tapAt.current = performance.now() / 1000
    } else {
      tapAt.current = null
      flap(world.current)
      setPhase('flying')
    }
    if (audio) beep(360, 0.065, 'sine', 650)
  }
  function pause() {
    setPhase((old) => (old === 'flying' ? 'paused' : old))
  }
  const key = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
    if (['Escape', 'KeyP'].includes(e.code)) {
      if (!e.repeat) {
        if (paused) tap()
        else pause()
      }
      return
    }
    if (!['ArrowUp', 'KeyW', 'Space', 'Enter'].includes(e.code)) return
    if ((e.code === 'Space' || e.code === 'Enter') && (e.target as Element)?.closest?.('button,a'))
      return
    e.preventDefault()
    if (!e.repeat) tap()
  })
  useEffect(() => {
    if (!active) {
      pause()
      return
    }
    const listen = (e: KeyboardEvent) => key(e)
    window.addEventListener('keydown', listen)
    window.addEventListener('blur', pause)
    return () => {
      window.removeEventListener('keydown', listen)
      window.removeEventListener('blur', pause)
    }
  }, [active])

  const simulate = useEffectEvent((steps: number, through: number) => {
    const f = world.current
    const startScore = f.score,
      startMail = f.mail
    advance(f, steps, tapAt.current === null ? null : through - tapAt.current)
    tapAt.current = null
    if (f.score !== startScore) {
      showScore(f.score)
      if (f.score > record.best) {
        newBest(true)
        save((prev) => ({ ...prev, best: f.score }))
      }
      if (audio) beep(740, 0.095, 'sine', 1060)
    }
    if (f.mail !== startMail) {
      showMail(f.mail)
      const prize = scarves.find((s) => s.cost === record.mail + 1)
      if (prize) announce(prize.name + ' scarf unlocked!')
      save((prev) => ({ ...prev, mail: prev.mail + 1 }))
      if (audio) beep(1220, 0.1, 'sine', 1690)
    }
    if (f.ended) {
      lockRetry(true)
      setPhase('over')
      if (audio) beep(220, 0.18, 'triangle', 70)
    }
  })
  useLayoutEffect(() => {
    if (!active) return
    const scene = landscape(canvas.current!)
    const el = bird.current!
    const wing = el.querySelector<SVGGElement>('.post-wing')!
    const still = over || paused || reduced
    function paint() {
      const f = world.current
      const t = reduced ? 0 : clock.current
      const x = scene.draw(f, ready, t, reduced)
      if (x === undefined) return
      if (!ready) {
        // Stay nose-up through the crest and pitch into the dive as it accelerates.
        const angle = reduced ? 0 : Math.min(80, -25 + Math.max(0, f.velocity) ** 2 / 3200)
        el.style.left = x * 100 + '%'
        el.style.top = (f.y / HEIGHT) * 100 + '%'
        el.style.transform = 'translate(-50%, -50%) rotate(' + angle + 'deg)'
      }
      const swing = ready
        ? Math.sin(t * 8) * 24
        : 34 * Math.cos(Math.min(1, f.sinceFlap / 0.18) * Math.PI) + 8
      wing.style.transform = 'rotate(' + (reduced ? 0 : swing) + 'deg)'
    }
    const resize = () => {
      scene.resize()
      paint()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas.current!)
    resize()
    let id = 0,
      previous = performance.now(),
      carry = 0
    function frame() {
      const now = performance.now()
      const elapsed = (now - previous) / 1000
      previous = now
      if (elapsed > 0.45 && !ready) {
        pause()
        return
      }
      carry += Math.min(elapsed, 0.08)
      const steps = Math.floor(carry / STEP)
      carry -= steps * STEP
      clock.current += steps * STEP
      if (!ready) simulate(steps, now / 1000 - carry)
      paint()
      if (!world.current.ended) id = requestAnimationFrame(frame)
    }
    if (!still || phase === 'flying') id = requestAnimationFrame(frame)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(id)
    }
  }, [active, phase, reduced])
  const next = scarves.find((s) => s.cost > record.mail)
  return (
    <div className={'game post ' + phase} data-phase={phase} data-active={active}>
      <canvas aria-hidden="true" ref={canvas} />
      <div ref={bird} className="post-bird" aria-hidden="true">
        <Puffin color={scarves[record.scarf]?.color} />
      </div>
      <button
        className="post-field"
        disabled={retryLocked}
        aria-label={phase === 'flying' ? 'Flap' : prompt}
        aria-describedby="flight-guide"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return
          e.preventDefault()
          e.currentTarget.focus({ preventScroll: true })
          tap()
        }}
        onClick={(e) => {
          if (e.detail === 0) tap()
        }}
        onKeyDown={(e) => {
          if (['Space', 'Enter'].includes(e.code)) {
            e.preventDefault()
            if (!e.repeat) tap()
          }
        }}
      />
      <div className="post-hud" onMouseDown={(e) => e.preventDefault()}>
        <button
          aria-label="Back to Arcade"
          onClick={() => {
            if (location.state?.fromArcade) navigate(-1)
            else navigate('/games/', { replace: true })
          }}
        >
          <ChevronLeft size={19} />
          Arcade
        </button>
        <div className="post-actions">
          {ready && (
            <span>
              <Trophy size={17} />
              {record.best}
            </span>
          )}
          {phase === 'flying' && (
            <button
              aria-label="Pause flight"
              onPointerDown={(e) => {
                if (e.button === 0 && e.isPrimary) {
                  e.preventDefault()
                  pause()
                }
              }}
              onClick={pause}
            >
              <Pause size={17} fill="currentColor" />
            </button>
          )}
          <button
            aria-label="Flight sound"
            aria-pressed={audio}
            disabled={!sound}
            onClick={() => mute(!muted)}
          >
            {audio ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
        </div>
      </div>
      <span id="flight-guide" className="post-sr">
        Tap, click or press Space to flap. Fly between the crates and rocks. Collect letters to
        unlock scarves. Press P to pause.
      </span>
      {phase === 'flying' && (
        <div className="post-count">
          <strong key={score} aria-label={'Score ' + score}>
            {score}
          </strong>
          <span key={'letter' + mail}>
            <Mail size={15} />
            {mail}
          </span>
        </div>
      )}
      {ready && (
        <h1 className="post-logo">
          Puffin <em>Post</em>
        </h1>
      )}
      {(over || (paused && active)) && (
        <div className="post-result" role="status">
          <h2>{paused ? 'Paused' : bestBeaten ? 'New best!' : 'Flight over'}</h2>
          <div>
            <span>
              Score<b>{score}</b>
            </span>
            <span>
              Best<b>{record.best}</b>
            </span>
            <span>
              Mail<b>{mail}</b>
            </span>
          </div>
        </div>
      )}
      {(canDress || (paused && active)) && (
        <div className="post-invite" aria-hidden="true">
          <b>
            {over ? <RotateCcw size={20} /> : <Play size={18} fill="currentColor" />}
            {prompt}
          </b>
          <span>{phone ? 'Fly through gaps. Collect mail.' : 'Space to flap · P to pause'}</span>
        </div>
      )}
      {canDress && (
        <div className="post-locker" onMouseDown={(e) => e.preventDefault()}>
          <div className="post-swatches">
            <span>
              <Mail size={18} />
              {record.mail}
            </span>
            {scarves.map((s, i) => {
              const locked = s.cost > record.mail
              const label = locked
                ? s.name + ' unlocks at ' + s.cost + ' letters'
                : s.name + ' scarf'
              return (
                <button
                  key={s.name}
                  aria-label={label}
                  title={label}
                  aria-pressed={record.scarf === i}
                  onClick={() => {
                    setHint(label)
                    if (!locked) save({ ...record, scarf: i })
                  }}
                >
                  <span style={{ background: s.color }}>
                    {locked && <LockKeyhole size={13} strokeWidth={3} />}
                  </span>
                </button>
              )
            })}
          </div>
          <small aria-live="polite">
            {hint ||
              unlock ||
              (next ? 'Next scarf at ' + next.cost + ' letters' : 'All scarves unlocked')}
          </small>
        </div>
      )}
    </div>
  )
}
