import { useEffect, useRef } from 'react'
import { useScreen } from '../../app/context'

export default function Matrix({ stop }: { stop: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { reduced } = useScreen()
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')
    if (!ctx) return
    const glyphs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ{}<>/+=%$#@'
    const ink = getComputedStyle(el).color
    let columns: number[] = []
    function draw() {
      if (!ctx) return
      ctx.fillStyle = 'rgba(2,8,12,0.13)'
      ctx.fillRect(0, 0, el.width, el.height)
      ctx.font = '14px monospace'
      columns.forEach((y, i) => {
        ctx.fillStyle = ink
        ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * 15, y)
        ctx.fillStyle = '#efffff'
        ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * 15, y + 16)
        columns[i] = y > el.height + 20 && Math.random() > 0.83 ? 0 : y + 16
      })
    }
    const ro = new ResizeObserver(() => {
      el.width = el.clientWidth
      el.height = el.clientHeight
      columns = Array.from(
        { length: Math.ceil(el.width / 15) },
        () => Math.random() * el.height - 200,
      )
      for (let i = 0; i < 15; i++) draw()
    })
    ro.observe(el)
    const timer = reduced ? undefined : setInterval(draw, 58)
    return () => {
      clearInterval(timer)
      ro.disconnect()
    }
  }, [reduced])
  return (
    <button className="matrix" onClick={stop}>
      <canvas ref={canvas} aria-hidden="true" />
      <span>Press Esc or click to return</span>
    </button>
  )
}
