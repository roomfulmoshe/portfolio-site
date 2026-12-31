import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { matchRoutes, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { routes, path, legacy, pageTitle, type AppId, type Id } from '../app/routes'
import { ScreenContext } from '../app/context'
import Application from '../app/Applications'
import { Dock, Phone } from './Launchers'
import WindowFrame from './Window'
import { Menu, Spotlight } from './Menu'
import { useSaved } from '../shared/storage'
import { unlockSound } from '../shared/sound'

function useMedia(query: string) {
  const [matches, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const changed = () => set(media.matches)
    media.addEventListener('change', changed)
    return () => media.removeEventListener('change', changed)
  }, [query])
  return matches
}
type Stack = { running: AppId[]; visible: AppId[] }
function front(s: Stack, id: AppId): Stack {
  return {
    running: s.running.includes(id) ? s.running : [...s.running, id],
    visible: [...s.visible.filter((a) => a !== id), id],
  }
}
export default function Shell() {
  const location = useLocation(),
    navigate = useNavigate()
  const route = matchRoutes(routes, location)?.[0]?.route.id
  const old = location.pathname.slice(1)
  const compact = useMedia('(max-width: 760px), (max-height: 500px) and (pointer: coarse)')
  const systemMotion = useMedia('(prefers-reduced-motion: reduce)')
  const [preview, setPreview] = useState(
    () => new URLSearchParams(location.search).get('mode') === 'iphone',
  )
  const phone = compact || preview
  const target = phone && route === 'terminal' ? 'home' : route
  const [sound, audio] = useSaved('sound', true),
    [motion, setMotion] = useSaved('motion', false),
    [dim, setDim] = useSaved('dim', false)
  const reduced = systemMotion || motion
  const [search, setSearch] = useState(false)
  const swipeStart = useRef<number | null>(null)
  const [hidden, setHidden] = useState(document.hidden)
  const [zoom, setZoom] = useState<AppId[]>([]),
    [center, reset] = useState(0)
  const [stack, setStack] = useState<Stack>({ running: [], visible: [] })
  const workspace = useRef<HTMLDivElement>(null)
  const [bounds, setBounds] = useState({ width: innerWidth - 16, height: innerHeight - 158 })
  const focus =
    target === 'home' ? (phone || location.state?.bare ? undefined : 'terminal') : target
  const open = (id: Id) => {
    if (target !== id || location.state?.bare) navigate(path(id))
  }
  const switchLayout = () => {
    setPreview(!preview)
    navigate('/', { replace: true })
  }
  useLayoutEffect(() => {
    if (!target) return
    document.title = pageTitle(target)
    setStack((old) => (focus ? front(old, focus) : { ...old, visible: [] }))
    setSearch(false)
  }, [target, focus, location.key])
  useLayoutEffect(() => {
    const el = workspace.current
    if (!el || phone) return
    const measure = () => setBounds({ width: el.clientWidth, height: el.clientHeight })
    const ro = new ResizeObserver(measure)
    measure()
    ro.observe(el)
    return () => ro.disconnect()
  }, [phone, !!target])
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (!e.defaultPrevented && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch((s) => !s)
      }
    }
    const visibility = () => setHidden(document.hidden)
    const enable = () => {
      if (sound) unlockSound()
    }
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('keydown', shortcut)
    document.addEventListener('pointerdown', enable, true)
    document.addEventListener('keydown', enable, true)
    return () => {
      document.removeEventListener('keydown', shortcut)
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('pointerdown', enable, true)
      document.removeEventListener('keydown', enable, true)
    }
  }, [sound])
  // Redirect without replacing the workspace. Open drafts and games stay mounted.
  useEffect(() => {
    if (phone && route === 'terminal') navigate('/', { replace: true })
  }, [phone, route, navigate])
  if (!target) {
    if (Object.hasOwn(legacy, old))
      return <Navigate replace to={path(legacy[old]) + location.search + location.hash} />
    return (
      <main className="missing">
        <h1>Page not found</h1>
        <button onClick={() => open('home')}>Return home</button>
      </main>
    )
  }
  const remove = (id: AppId, close: boolean) => {
    const visible = stack.visible.filter((a) => a !== id)
    setStack({ running: close ? stack.running.filter((a) => a !== id) : stack.running, visible })
    if (close) setZoom((z) => z.filter((a) => a !== id))
    if (focus === id) {
      const next = visible.at(-1)
      navigate(path(next ?? 'home'), { replace: true, state: next ? null : { bare: true } })
      if (!next)
        requestAnimationFrame(() =>
          document.querySelector<HTMLAnchorElement>('.dock a[href="' + path(id) + '"]')?.focus(),
        )
    }
  }
  const toggleZoom = (id: AppId) =>
    setZoom((old) => (old.includes(id) ? old.filter((a) => a !== id) : [...old, id]))
  return (
    <ScreenContext.Provider
      value={{
        phone,
        open,
        running: stack.running,
        reduced,
        sound,
        switchApps: () => setSearch(true),
      }}
    >
      <main
        className={
          'system ' +
          (phone ? 'phone' : 'mac') +
          (preview && !compact ? ' simulated' : '') +
          (dim ? ' dim' : '') +
          (reduced ? ' reduce' : '')
        }
      >
        {!phone && (
          <Menu
            running={stack.running}
            focus={focus}
            toggleZoom={() => focus && toggleZoom(focus)}
            close={() => focus && remove(focus, true)}
            minimize={() => focus && remove(focus, false)}
            reset={() => {
              reset((x) => x + 1)
              setZoom([])
            }}
            search={() => setSearch(true)}
            flip={switchLayout}
            audio={() => audio(!sound)}
            motion={() => setMotion(!motion)}
            wallpaper={() => setDim(!dim)}
            dim={dim}
          />
        )}
        {phone && (
          <Phone
            covered={!!focus}
            search={() => setSearch(true)}
            flip={preview ? switchLayout : undefined}
          />
        )}
        <div className="workspace" ref={workspace}>
          {stack.running.map((id) => {
            const active = id === focus
            return (
              <WindowFrame
                key={id}
                id={id}
                active={active}
                phoneHome={phone && !focus}
                order={stack.visible.indexOf(id)}
                bounds={bounds}
                hidden={phone ? !active : !stack.visible.includes(id)}
                close={() => remove(id, true)}
                minimize={() => remove(id, false)}
                zoom={zoom.includes(id)}
                toggleZoom={() => toggleZoom(id)}
                center={center}
              >
                <Application id={id} active={active && !hidden && !search} />
              </WindowFrame>
            )
          })}
        </div>
        {!phone && <Dock running={stack.running} />}
        {phone && focus && (
          <button
            className="home-indicator"
            aria-label="Return to Home Screen"
            onPointerDown={(e) => {
              swipeStart.current = e.clientY
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerUp={(e) => {
              if (swipeStart.current === null || swipeStart.current - e.clientY <= 20) return
              swipeStart.current = null
              open('home')
            }}
            onClick={(e) => {
              if (swipeStart.current !== null || !e.detail) open('home')
            }}
          >
            <span />
          </button>
        )}
        {search && <Spotlight running={stack.running} dismiss={() => setSearch(false)} />}
      </main>
    </ScreenContext.Provider>
  )
}
