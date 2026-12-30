import {
  useRef,
  useState,
  useLayoutEffect,
  useEffect,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { labels, path, type Id } from '../app/routes'
import { useScreen, type GameProps } from '../app/context'
import { profile } from '../content/portfolio'
import { complete, execute, initialSession, type Result } from './terminal/shell'
import { prettyPath } from './terminal/files'
import Matrix from './terminal/Matrix'

function Prompt({ cwd = '/' }: { cwd?: string }) {
  return (
    <span className="prompt">
      visitor<span>@</span>moshe <em>{prettyPath(cwd)}</em> %
    </span>
  )
}
function Links({ items }: { items: Id[] }) {
  return (
    <div className="term-links">
      {items.map((id) => (
        <Link key={id} to={path(id)}>
          {labels[id]} <span>↗</span>
        </Link>
      ))}
    </div>
  )
}
function Welcome() {
  return (
    <>
      <div>
        <Prompt /> whoami
      </div>
      <pre aria-hidden="true" className="wordmark">{String.raw` __  __           _
|  \/  | ___  ___| |__   ___
| |\/| |/ _ \/ __| '_ \ / _ \
| |  | | (_) \__ \ | | |  __/
|_|  |_|\___/|___/_| |_|\___|`}</pre>
      <h1>{profile.name}</h1>
      <div className="term-role">
        {profile.role} <span>·</span> {profile.location}
      </div>
      <p>{profile.intro}</p>
      <Links items={['projects', 'experience', 'resume', 'contact']} />
      <div className="hint">
        Try <b>help</b>, <b>projects</b> or <b>neofetch</b>. Use <b>open chess</b> to launch a
        window.
      </div>
    </>
  )
}
type RecordLine = Result & { text: string; cwd: string; key: number }
function ShellOutput({ line }: { line: RecordLine }) {
  if (line.effect === 'home') return <Welcome />
  return (
    <>
      <div className="echo">
        <Prompt cwd={line.cwd} /> {line.text}
      </div>
      {line.output && (
        <pre className={line.error ? 'response error' : 'response'}>
          {line.output.split('\n').map((s, i) => {
            const link = s.startsWith('https://') ? (
              <a href={s} target="_blank" rel="noopener noreferrer">
                {s}
              </a>
            ) : s === profile.email ? (
              <Link to="/email/">{s}</Link>
            ) : null
            return (
              <span key={i}>
                {i > 0 ? '\n' : ''}
                {link ?? s}
              </span>
            )
          })}
        </pre>
      )}
      {line.links && <Links items={line.links} />}
    </>
  )
}
export default function Terminal({ active }: GameProps) {
  const { open, running } = useScreen()
  const navigate = useNavigate()
  const [session, saveSession] = useState(initialSession)
  const [lines, setLines] = useState<RecordLine[]>([
    { text: '', key: 0, cwd: '/', output: '', effect: 'home' },
  ])
  const [command, set] = useState('')
  const [choices, suggest] = useState<string[]>([])
  const [rain, showRain] = useState(false)
  const [query, search] = useState<string>()
  const input = useRef<HTMLInputElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const index = useRef(0),
    serial = useRef(0),
    draft = useRef('')
  const found = query === undefined ? '' : session.history.findLast((s) => s.includes(query))
  function reset() {
    setLines([])
    set('')
    suggest([])
    search(undefined)
    showRain(false)
    input.current?.focus()
  }
  useEffect(() => {
    document.addEventListener('terminal-clear', reset)
    return () => document.removeEventListener('terminal-clear', reset)
  }, [])
  useLayoutEffect(() => {
    const el = content.current!
    const item = el.querySelector<HTMLElement>('.output:last-child')
    el.scrollTop =
      item && item.offsetHeight + 64 > el.clientHeight ? item.offsetTop - 8 : el.scrollHeight
  }, [lines, choices])
  useLayoutEffect(() => {
    if (command || query !== undefined) content.current!.scrollTop = content.current!.scrollHeight
  }, [command, query])
  function submit(e: FormEvent) {
    e.preventDefault()
    if (query !== undefined) {
      set(found ?? command)
      search(undefined)
      return
    }
    const text = command.trim()
    const cwd = session.cwd
    const next = { ...session, notes: new Map(session.notes) }
    const result = text
      ? execute(next, text, {
          running,
          size: innerWidth + ' × ' + innerHeight,
          uptime: performance.now() / 1000,
        })
      : { output: '' }
    saveSession(next)
    index.current = next.history.length
    draft.current = ''
    set('')
    suggest([])
    if (result.effect === 'clear') {
      setLines([])
      return
    }
    const line = { ...result, text, cwd, key: ++serial.current }
    setLines((old) => (result.effect === 'home' ? [line] : [...old.slice(-80), line]))
    if (result.preview) navigate('/resume/?view=pdf')
    else if (result.open) open(result.open)
    if (result.effect === 'matrix') showRain(true)
  }
  function keydown(e: KeyboardEvent<HTMLInputElement>) {
    const { key, ctrlKey, currentTarget: el } = e
    const history = session.history
    if (
      (ctrlKey &&
        key === 'c' &&
        !getSelection()?.toString() &&
        el.selectionStart === el.selectionEnd) ||
      key === 'Escape'
    ) {
      e.preventDefault()
      if (query === undefined && key === 'c' && !rain) {
        const line = { text: command + '^C', output: '', cwd: session.cwd, key: ++serial.current }
        setLines((old) => [...old.slice(-80), line])
      }
      showRain(false)
      search(undefined)
      suggest([])
      set('')
      index.current = history.length
      return
    }
    if (rain) {
      e.preventDefault()
      showRain(false)
      return
    }
    if (key === 'r' && ctrlKey) {
      e.preventDefault()
      if (query === undefined) search(command)
      return
    }
    if (query !== undefined) return
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      e.preventDefault()
      if (index.current === history.length) draft.current = command
      index.current = Math.max(
        0,
        Math.min(index.current + (key === 'ArrowUp' ? -1 : 1), history.length),
      )
      set(history[index.current] ?? draft.current)
      suggest([])
      requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length))
    } else if (key === 'Tab' && command && !e.shiftKey) {
      const { value, matches } = complete(session, command)
      if (value !== command || matches.length > 1) {
        e.preventDefault()
        set(value)
        suggest(matches.length > 1 ? matches : [])
      }
    } else if (ctrlKey && ['a', 'e', 'u', 'l'].includes(key)) {
      e.preventDefault()
      const pos = el.selectionStart ?? 0
      if (key === 'l') setLines([])
      if (key === 'a') el.setSelectionRange(0, 0)
      if (key === 'e') el.setSelectionRange(command.length, command.length)
      if (key === 'u') set(command.slice(pos))
    }
  }
  return (
    <div
      className={'terminal ' + session.theme}
      ref={content}
      onClick={(e) => {
        if (!(e.target as Element).closest('a,button') && !getSelection()?.toString())
          input.current?.focus()
      }}
    >
      <div role="log" aria-label="Terminal output" aria-live="polite">
        {lines.map((line) => (
          <div className="output" key={line.key}>
            <ShellOutput line={line} />
          </div>
        ))}
      </div>
      {choices.length > 1 && <div className="completions">{choices.join('    ')}</div>}
      <form onSubmit={submit}>
        {query === undefined ? <Prompt cwd={session.cwd} /> : <b>reverse-i-search</b>}
        <input
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          ref={input}
          aria-label="Terminal command"
          maxLength={1024}
          value={query ?? command}
          onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest' })}
          onChange={(e) => {
            if (query === undefined) set(e.target.value)
            else search(e.target.value)
            if (choices.length) suggest([])
          }}
          onKeyDown={keydown}
        />
      </form>
      {query !== undefined && (
        <div className="hint">{found ?? 'No match'} · Enter to recall · Esc to cancel</div>
      )}
      {rain && active && (
        <Matrix
          stop={() => {
            showRain(false)
            input.current?.focus()
          }}
        />
      )}
    </div>
  )
}
