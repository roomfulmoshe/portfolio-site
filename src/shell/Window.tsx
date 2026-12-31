import { ChevronLeft, Minus, Plus, X, AppWindowMac } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { labels, type AppId } from '../app/routes'
import { useScreen } from '../app/context'
import { centered, clamp, resize, edges, type Edge, type Rect, type Bounds } from './geometry'
type Props = {
  id: AppId
  active: boolean
  phoneHome: boolean
  hidden: boolean
  order: number
  bounds: Bounds
  children: ReactNode
  close: () => void
  minimize: () => void
  zoom: boolean
  toggleZoom: () => void
  center: number
}
export default function WindowFrame({
  id,
  active,
  phoneHome,
  hidden,
  order,
  bounds,
  children,
  close,
  minimize,
  zoom,
  toggleZoom,
  center,
}: Props) {
  const { phone, open, switchApps, reduced } = useScreen()
  const [layer] = useState(Math.max(0, order))
  const [position, setPosition] = useState<Rect>()
  const lastCenter = useRef(center)
  const node = useRef<HTMLElement>(null)
  const [present, setPresent] = useState(false)
  const leaving = phoneHome && present && !reduced
  // Home is already underneath. Keep only the outgoing app painted until the
  // transition settles, including when a swipe interrupts its entrance.
  useLayoutEffect(() => {
    if (!leaving) {
      setPresent(phone && active)
      return
    }
    let current = true
    const transitions = node.current!.getAnimations()
    Promise.allSettled(transitions.map((transition) => transition.finished)).then(() => {
      if (current) setPresent(false)
    })
    return () => {
      current = false
    }
  }, [phone, active, leaving])
  const move = useRef<{ x: number; y: number; rect: Rect; edge?: Edge } | null>(null)
  useLayoutEffect(() => {
    if (center !== lastCenter.current) {
      setPosition(undefined)
      lastCenter.current = center
    }
  }, [center])
  useLayoutEffect(() => {
    if (!active || hidden) return
    const panel = node.current!
    const target = id === 'terminal' && !phone ? panel.querySelector('input') : null
    ;(target ?? panel).focus({ preventScroll: true })
  }, [active, id, phone, hidden])
  function exit(action: () => void, minimizing = false) {
    const el = node.current
    if (!el || reduced || !active) {
      action()
      return
    }
    const dock = document.querySelector<HTMLElement>('.dock a[href$="/' + id + '/"]')
    const end = dock?.getBoundingClientRect(),
      from = el.getBoundingClientRect()
    const transform =
      minimizing && end
        ? 'translate(' +
          (end.x + end.width / 2 - from.x - from.width / 2) +
          'px,' +
          (end.y - from.y - from.height / 2) +
          'px) scale(.12)'
        : 'scale(.94)'
    const animation = el.animate(
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform },
      ],
      { duration: minimizing ? 210 : 145, easing: 'ease-in' },
    )
    animation.onfinish = () => {
      if (el.isConnected && el.classList.contains('front')) action()
    }
  }
  const rect = zoom
    ? { x: 0, y: 0, ...bounds }
    : position
      ? clamp(position, bounds)
      : centered(id, bounds, layer)
  const start = (e: PointerEvent, edge?: Edge) => {
    if (phone || (zoom && !edge) || e.button !== 0 || (e.target as HTMLElement).closest('button'))
      return
    if (zoom && edge) toggleZoom()
    e.currentTarget.setPointerCapture(e.pointerId)
    move.current = { x: e.clientX, y: e.clientY, rect, edge }
  }
  const drag = (e: PointerEvent) => {
    const m = move.current
    if (!m || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - m.x,
      dy = e.clientY - m.y,
      r = m.rect
    setPosition(
      m.edge
        ? resize(r, m.edge, dx, dy, bounds)
        : clamp({ ...r, x: r.x + dx, y: r.y + dy }, bounds),
    )
  }
  const motion = {
    onPointerMove: drag,
    onLostPointerCapture: () => {
      move.current = null
    },
  }
  return (
    <section
      ref={node}
      hidden={hidden && !leaving}
      inert={leaving}
      role="region"
      aria-label={labels[id] + ' window'}
      tabIndex={-1}
      data-app={id}
      className={
        'window ' +
        (active ? 'front ' : '') +
        (leaving ? 'leaving ' : '') +
        (zoom ? 'maximized ' : '') +
        (id === 'terminal' ? 'term-window' : '')
      }
      style={
        phone
          ? undefined
          : { width: rect.width, height: rect.height, top: rect.y, left: rect.x, zIndex: order + 1 }
      }
      onPointerDownCapture={(e) => {
        if (!active && !(e.target as Element).closest('.lights')) open(id)
      }}
    >
      <header
        className="titlebar"
        onDoubleClick={(e) => {
          if (!phone && !(e.target as HTMLElement).closest('button')) toggleZoom()
        }}
        onPointerDown={(e) => start(e)}
        {...motion}
      >
        {phone ? (
          <button className="go-home" onClick={() => open('home')}>
            <ChevronLeft size={20} />
            Home
          </button>
        ) : (
          <div className="lights">
            <button type="button" aria-label={'Close ' + labels[id]} onClick={() => exit(close)}>
              <span>
                <X />
              </span>
            </button>
            <button
              type="button"
              aria-label={'Minimize ' + labels[id]}
              onClick={() => exit(minimize, true)}
            >
              <span>
                <Minus />
              </span>
            </button>
            <button
              type="button"
              aria-label={(zoom ? 'Restore ' : 'Zoom ') + labels[id]}
              onClick={toggleZoom}
            >
              <span>
                <Plus />
              </span>
            </button>
          </div>
        )}
        <strong>{id === 'terminal' && !phone ? 'moshe — portfolio — zsh' : labels[id]}</strong>
        {phone && (
          <button className="phone-switch" aria-label="Switch apps" onClick={switchApps}>
            <AppWindowMac size={21} />
          </button>
        )}
      </header>
      <div className="content" inert={!active}>
        {children}
      </div>
      {!phone &&
        edges.map((edge) => (
          <div
            key={edge}
            aria-hidden="true"
            className="resize"
            data-edge={edge}
            style={{ cursor: edge + '-resize' }}
            onPointerDown={(e) => start(e, edge)}
            {...motion}
          />
        ))}
    </section>
  )
}
