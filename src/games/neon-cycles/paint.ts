import { type Arena, W, H } from './engine'
const cyan = '#40f4ff',
  amber = '#ff9452'
export function paint(canvas: HTMLCanvasElement, arena: Arena, preview: boolean) {
  const g = canvas.getContext('2d')!
  g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  const bg = g.createRadialGradient(W * 0.5, H * 0.5, 2, W * 0.5, H * 0.5, 35)
  bg.addColorStop(0, '#18204a')
  bg.addColorStop(1, '#080c20')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  g.strokeStyle = '#829fff20'
  g.lineWidth = 0.034
  g.beginPath()
  for (let x = 0; x < W; x++) {
    g.moveTo(x, 0)
    g.lineTo(x, H)
  }
  for (let y = 0; y < H; y++) {
    g.moveTo(0, y)
    g.lineTo(W, y)
  }
  g.stroke()
  const trail = (points: number[][], color: string) => {
    g.save()
    g.beginPath()
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (const [x, y] of points) g.lineTo(x + 0.5, y + 0.5)
    g.shadowBlur = 21
    g.shadowColor = color
    g.strokeStyle = color
    g.lineWidth = 0.75
    g.stroke()
    g.shadowBlur = 0
    g.lineWidth = 0.18
    g.strokeStyle = '#ffffffc7'
    g.stroke()
    const [x, y] = points.at(-1)!
    g.shadowBlur = 10
    g.fillStyle = color
    g.fillRect(x - 0.16, y - 0.16, 1.32, 1.32)
    g.fillStyle = '#fff'
    g.fillRect(x + 0.09, y + 0.09, 0.82, 0.82)
    g.restore()
  }
  if (preview) {
    trail(
      [
        [0, 30],
        [6, 30],
        [6, 15],
        [2, 15],
        [2, 5],
        [19, 5],
        [19, 2],
        [26, 2],
      ],
      cyan,
    )
    trail(
      [
        [52, 4],
        [46, 4],
        [46, 17],
        [50, 17],
        [50, 30],
        [38, 30],
        [38, 34],
        [26, 34],
      ],
      amber,
    )
  } else
    arena.riders.forEach((r, i) =>
      trail(
        r.trail.map((k) => [k % W, Math.floor(k / W)]),
        i ? amber : cyan,
      ),
    )
}
