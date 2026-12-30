import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Search,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Monitor,
  Smartphone,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { labels, apps, path, type AppId } from '../app/routes'
import { useScreen } from '../app/context'
import { profile } from '../content/portfolio'
import { Apple, Icon } from '../components/Icon'
import { Clock } from './Launchers'
export function Spotlight({ dismiss, running }: { dismiss: () => void; running: AppId[] }) {
  const { open, phone } = useScreen()
  const [query, set] = useState(''),
    [index, select] = useState(0)
  const list = [...running.slice().reverse(), ...apps.filter((id) => !running.includes(id))].filter(
    (id) =>
      !(phone && id === 'terminal') &&
      (id + ' ' + labels[id] + ' ' + (id === 'games' ? 'play games' : ''))
        .toLowerCase()
        .includes(query.toLowerCase()),
  )
  const d = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = d.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={d}
      className="spotlight"
      aria-label="Spotlight"
      onCancel={dismiss}
      onClick={(e) => {
        if (e.target === d.current) dismiss()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (list[index]) {
            dismiss()
            open(list[index])
          }
        }}
      >
        <label>
          <Search />
          <input
            autoFocus
            placeholder="Search apps and games"
            aria-label="Search apps and games"
            value={query}
            onChange={(e) => {
              set(e.target.value)
              select(0)
            }}
            onKeyDown={(e) => {
              if (!list.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return
              e.preventDefault()
              const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length
              select(next)
              d.current?.querySelectorAll('a')[next]?.scrollIntoView({ block: 'nearest' })
            }}
          />
          <button type="button" onClick={dismiss}>
            Cancel
          </button>
        </label>
        <div>
          {list.length ? (
            list.map((id, i) => (
              <Link
                key={id}
                className={i === index ? 'picked' : ''}
                onClick={dismiss}
                to={path(id)}
              >
                <Icon id={id} />
                {labels[id]}
                {running.includes(id) && <small style={{ marginLeft: 'auto' }}>Open</small>}
              </Link>
            ))
          ) : (
            <p>No matching apps</p>
          )}
        </div>
      </form>
    </dialog>
  )
}
type Props = {
  focus?: AppId
  running: AppId[]
  toggleZoom: () => void
  minimize: () => void
  close: () => void
  reset: () => void
  search: () => void
  flip: () => void
  audio: () => void
  motion: () => void
  wallpaper: () => void
  dim: boolean
}
export function Menu(p: Props) {
  const { sound, reduced } = useScreen()
  const [menu, set] = useState('')
  const bar = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!menu) return
    const outside = (e: Event) => {
      if (!bar.current?.contains(e.target as Node)) set('')
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        set('')
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape, true)
    }
  }, [menu])
  const links = (items: AppId[]) =>
    items.map((id) => (
      <Link to={path(id)} key={id}>
        {labels[id]}
        {id === p.focus && <Check size={15} />}
      </Link>
    ))
  function trigger(text: string, children: React.ReactNode, icon?: React.ReactNode) {
    return (
      <div
        className="menu-item"
        onMouseEnter={() => {
          if (menu) set(text)
        }}
      >
        <button
          aria-expanded={text === menu}
          aria-label={text}
          onClick={() => set(menu === text ? '' : text)}
        >
          {icon ?? text}
        </button>
        {menu === text && (
          <div className="menu-panel" onClick={() => set('')}>
            {children}
          </div>
        )}
      </div>
    )
  }
  return (
    <header className="menubar" ref={bar}>
      {trigger(
        'Apple menu',
        <>
          {links(['about', 'skills', 'contact'])}
          <hr />
          <a href={profile.github} rel="noopener noreferrer" target="_blank">
            GitHub ↗
          </a>
          <button onClick={p.flip}>
            Preview iPhone <Smartphone size={15} />
          </button>
        </>,
        <Apple />,
      )}
      {trigger(profile.name, links(['about', 'projects', 'experience', 'resume', 'contact']))}
      {trigger(
        'File',
        <>
          {links(['terminal', 'projects', 'games'])}
          <hr />
          <a href={profile.pdf} download>
            Download résumé
          </a>
          <button onClick={() => window.print()}>Print…</button>
        </>,
      )}
      {p.focus === 'terminal' &&
        trigger(
          'Edit',
          <>
            <button
              onClick={() => document.querySelector<HTMLInputElement>('.terminal input')?.select()}
            >
              Select command
            </button>
            <button
              onClick={() => document.querySelector<HTMLInputElement>('.terminal input')?.focus()}
            >
              Focus input
            </button>
            <hr />
            <button onClick={() => document.dispatchEvent(new Event('terminal-clear'))}>
              Clear Terminal <span>Ctrl L</span>
            </button>
          </>,
        )}
      {trigger(
        'View',
        <>
          <button onClick={p.search}>
            Spotlight <span>⌘ K</span>
          </button>
          <button onClick={p.flip}>Preview iPhone</button>
          <button onClick={p.wallpaper}>{p.dim ? 'Brighten' : 'Dim'} wallpaper</button>
          {document.fullscreenEnabled && (
            <button
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen()
                else void document.documentElement.requestFullscreen().catch(() => {})
              }}
            >
              Toggle full screen
            </button>
          )}
        </>,
      )}
      {trigger(
        'Window',
        <>
          <button disabled={!p.focus} onClick={p.minimize}>
            Minimize
          </button>
          <button disabled={!p.focus} onClick={p.toggleZoom}>
            Zoom or restore
          </button>
          <button disabled={!p.focus} onClick={p.close}>
            Close
          </button>
          <button onClick={p.reset}>Arrange windows</button>
          <hr />
          {links(p.running)}
        </>,
      )}
      {trigger(
        'Help',
        <>
          <p>
            Choose an app from the dock or type “open chess” in Terminal. Use ⌘ K or Ctrl K to
            search. Double-click a title bar to zoom.
          </p>
          {links(['terminal', 'contact'])}
        </>,
      )}
      <div className="menu-right">
        <button
          aria-label="Spotlight"
          onClick={() => {
            set('')
            p.search()
          }}
        >
          <Search size={16} />
        </button>
        {trigger(
          'Control Center',
          <>
            <button onClick={p.audio}>Sound {sound ? <Volume2 /> : <VolumeX />}</button>
            <button onClick={p.motion}>Reduce motion {reduced && <Check />}</button>
            <button onClick={p.wallpaper}>Dim wallpaper {p.dim && <Check />}</button>
            <button onClick={p.flip}>
              iPhone preview <Monitor />
            </button>
          </>,
          <SlidersHorizontal size={16} />,
        )}
        <Clock />
      </div>
    </header>
  )
}
