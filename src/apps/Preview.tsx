import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight, Download, Minus, Plus, MoveHorizontal } from 'lucide-react'
import { getDocument, GlobalWorkerOptions, TextLayer, type PDFPageProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { profile } from '../content/portfolio'
import './preview.css'
GlobalWorkerOptions.workerSrc = worker

function Sheet({
  page,
  width,
  fail,
}: {
  page: PDFPageProxy
  width: number
  fail: (value: boolean) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const scale = width / page.getViewport({ scale: 1 }).width
  const viewport = page.getViewport({ scale })
  useEffect(() => {
    const surface = canvas.current!,
      layer = text.current!
    const viewport = page.getViewport({ scale })
    // Limit backing resolution on small devices while zooming.
    const ratio = Math.min(Math.max(devicePixelRatio, 1.75), 3, 3400 / viewport.height)
    surface.width = Math.ceil(viewport.width * ratio)
    surface.height = Math.ceil(viewport.height * ratio)
    const task = page.render({ canvas: surface, viewport, transform: [ratio, 0, 0, ratio, 0, 0] })
    const letters = new TextLayer({
      container: layer,
      textContentSource: page.streamTextContent(),
      viewport,
    })
    let cancelled = false
    Promise.all([task.promise, letters.render()]).catch(() => {
      if (!cancelled) fail(true)
    })
    return () => {
      cancelled = true
      task.cancel()
      letters.cancel()
      layer.replaceChildren()
    }
  }, [page, scale, fail])
  return (
    <div
      className="paper"
      style={{ width, height: viewport.height, '--total-scale-factor': scale } as CSSProperties}
    >
      <canvas aria-hidden="true" ref={canvas} />
      <div className="pdf-text" ref={text} />
    </div>
  )
}
export default function Preview({ back }: { back: () => void }) {
  const [pages, setPages] = useState<PDFPageProxy[]>([])
  const [error, setError] = useState(false)
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState<number>()
  const [available, setAvailable] = useState(0)
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const area = scroll.current!
    const observer = new ResizeObserver(() => {
      if (area.clientWidth) setAvailable(area.clientWidth - 26)
    })
    observer.observe(area)
    const loader = getDocument({ url: profile.pdf })
    let gone = false
    loader.promise
      .then(async (doc) => {
        const loaded = await Promise.all(
          Array.from({ length: doc.numPages }, (_, i) => doc.getPage(i + 1)),
        )
        if (!gone) setPages(loaded)
      })
      .catch(() => {
        if (!gone) setError(true)
      })
    return () => {
      gone = true
      observer.disconnect()
      void loader.destroy()
    }
  }, [])
  const page = pages[index]
  const natural = page?.getViewport({ scale: 96 / 72 }).width ?? 816
  const width = zoom === undefined ? Math.min(available, natural * 1.8) : Math.round(natural * zoom)
  const factor = width / natural
  function changeZoom(delta: number) {
    setZoom(Math.max(0.25, Math.min(2.5, Math.round((factor + delta) * 100) / 100)))
  }
  return (
    <div
      className="preview"
      onKeyDown={(e) => {
        if (e.key === 'Escape') back()
      }}
    >
      <div className="pdf-toolbar">
        <button aria-label="Back to résumé" onClick={back} autoFocus>
          <ChevronLeft />
          <span>Summary</span>
        </button>
        <div>
          <button aria-label="Zoom out" disabled={factor <= 0.25} onClick={() => changeZoom(-0.2)}>
            <Minus />
          </button>
          <button aria-label="Actual size" onClick={() => setZoom(1)}>
            {Math.round(factor * 100)}%
          </button>
          <button aria-label="Zoom in" disabled={factor >= 2.5} onClick={() => changeZoom(0.2)}>
            <Plus />
          </button>
          <button aria-label="Fit width" title="Fit width" onClick={() => setZoom(undefined)}>
            <MoveHorizontal />
          </button>
        </div>
        <a href={profile.pdf} download aria-label="Download PDF">
          <Download />
          <span>Download</span>
        </a>
      </div>
      <div className="paper-tray" ref={scroll} tabIndex={0} aria-label="Résumé PDF">
        {error ? (
          <p role="alert">Unable to show the PDF. You can still download it above.</p>
        ) : page && width > 0 ? (
          <Sheet page={page} width={width} fail={setError} />
        ) : (
          <p>Opening PDF…</p>
        )}
      </div>
      {page && (
        <div className="pdf-footer">
          {pages.length > 1 && (
            <button
              disabled={!index}
              aria-label="Previous page"
              onClick={() => setIndex(index - 1)}
            >
              <ChevronLeft />
            </button>
          )}
          Page {index + 1} of {pages.length}
          {pages.length > 1 && (
            <button
              disabled={index === pages.length - 1}
              aria-label="Next page"
              onClick={() => setIndex(index + 1)}
            >
              <ChevronRight />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
