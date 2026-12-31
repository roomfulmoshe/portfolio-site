import { CARGO, HALF_WIDTH, HEIGHT, WATER, type Flight, type Gate } from './engine'

type Pen = CanvasRenderingContext2D
const navy = '#123751'
const tau = Math.PI * 2
const wrap = (n: number, max: number) => ((n % max) + max) % max
function path(c: Pen, points: number[], color: string, stroke?: string) {
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fillStyle = color
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.stroke()
  }
}
function dot(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function rect(c: Pen, x: number, y: number, w: number, h: number, color: string, r = 0) {
  c.fillStyle = color
  if (!r) return c.fillRect(x, y, w, h)
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function cloud(c: Pen, x: number, y: number, scale: number) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.fillStyle = '#fffcdf'
  c.beginPath()
  c.moveTo(-115, 0)
  c.quadraticCurveTo(-119, -7, -88, -9)
  c.bezierCurveTo(-87, -25, -60, -31, -49, -24)
  c.bezierCurveTo(-41, -77, 27, -73, 32, -31)
  c.quadraticCurveTo(63, -41, 72, -13)
  c.bezierCurveTo(95, -12, 116, -9, 118, 0)
  c.fill()
  path(
    c,
    [
      -111, 0, -64, -6, -40, -4, -24, -13, -3, -10, 13, -22, 30, -15, 54, -16, 68, -5, 91, -6, 118,
      0,
    ],
    '#ffe3c1',
  )
  rect(c, -65, 5, 95, 4, '#fff6da', 3)
  rect(c, 52, 4, 82, 3, '#ffebc8', 2)
  c.restore()
}
function pine(c: Pen, x: number, y: number, h: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(h / 40, h / 40)
  path(
    c,
    [-10, 0, -4, -11, -8, -10, -3, -23, -5, -21, 0, -40, 6, -21, 3, -23, 8, -10, 4, -11, 11, 0],
    color,
  )
  c.restore()
}
function lighthouse(c: Pen, x: number, y: number) {
  c.save()
  c.translate(x, y)
  path(c, [-11, 0, -6, -65, 6, -65, 11, 0], '#fff4cf', '#42607b')
  path(c, [4, -64, 6, -64, 10, 0, 4, 0], '#e0bcb0')
  for (const i of [0, 1]) {
    const b = -57 + 27 * i
    path(c, [-6.6 - i * 2, b, 6.6 + i * 2, b, 8 + i * 2, b + 13, -8 - i * 2, b + 13], '#ec5441')
    rect(c, -3, b + 15, 3.6, 7, navy, 1.5)
  }
  rect(c, -7, -78, 14, 14, navy)
  rect(c, -5, -76, 10, 10, '#ffe67e')
  rect(c, -3, -75, 4, 7, '#fffcdf')
  rect(c, -10, -66, 20, 4, navy, 1)
  rect(c, -1, -91, 2, 10, navy)
  path(c, [-1, -91, -14, -87, -1, -84], '#fa5743')
  path(c, [-10, -78, 0, -86, 10, -78], '#e64036', navy)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    path(c, [7, -73, 41, -78, 41, -64, 7, -69], '#fff9b54d')
    c.restore()
  }
  rect(c, 10, -15, 23, 16, '#ffe6b7')
  path(c, [7, -14, 18, -23, 29, -23, 36, -14], '#d34838')
  rect(c, 15, -10, 5, 10, '#73575d')
  rect(c, 24, -10, 4, 5, '#826369')
  c.restore()
}
// Paint the detailed, stationary postcard once per resize.
function coast(c: Pen, w: number) {
  c.lineWidth = 1.4
  const sky = c.createLinearGradient(0, 0, 0, 376)
  sky.addColorStop(0, '#258cd0')
  sky.addColorStop(0.4, '#61cdf1')
  sky.addColorStop(0.78, '#ffdeaf')
  sky.addColorStop(1, '#ffab82')
  c.fillStyle = sky
  c.fillRect(0, 0, w, HEIGHT)
  const sunX = w * 0.72
  for (const [size, color] of [
    [88, '#fff1b430'],
    [61, '#fff4b954'],
    [43, '#fff5c5'],
  ] as const)
    dot(c, sunX, 282, size, color)
  cloud(c, w * 0.55, 320, 0.85)
  cloud(c, w * 0.04, 299, 1.05)
  cloud(c, w * 0.96, 318, 1.3)
  for (let i = -1; i < w / 262 + 1; i++) {
    const x = i * 262
    path(
      c,
      [
        x - 10,
        378,
        x + 35,
        299,
        x + 54,
        312,
        x + 83,
        280,
        x + 122,
        308,
        x + 150,
        302,
        x + 234,
        337,
        x + 281,
        321,
        x + 293,
        378,
      ],
      '#a2b5c7',
    )
    path(
      c,
      [x + 51, 324, x + 83, 280, x + 122, 308, x + 89, 294, x + 91, 306, x + 81, 299],
      '#ffe2cf',
    )
    path(
      c,
      [x, 374, x + 130, 319, x + 171, 331, x + 196, 320, x + 282, 353, x + 280, 382],
      '#779fb8',
    )
  }
  const ocean = c.createLinearGradient(0, 364, 0, HEIGHT)
  ocean.addColorStop(0, '#70d5db')
  ocean.addColorStop(0.42, '#299db6')
  ocean.addColorStop(1, '#145885')
  c.fillStyle = ocean
  c.fillRect(0, 364, w, HEIGHT)
  for (let i = 0; i < 38; i++) {
    rect(
      c,
      sunX + Math.sin(i * 4) * 19 - 19,
      365 + 2.8 * i,
      20 + 20 * Math.cos(i * 7),
      2,
      '#ffeea987',
      1,
    )
  }
  // Scrubby headlands with a lighthouse overlooking the channel.
  for (const side of [1, -1]) {
    c.save()
    if (side === -1) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    const span = Math.min(238, w * 0.34)
    const shore = side === 1 ? 405 : 388
    path(
      c,
      [
        0,
        shore - 70,
        span * 0.34,
        shore - 43,
        span * 0.47,
        shore - 43,
        span * 0.96,
        shore - 5,
        span,
        shore,
        0,
        shore,
      ],
      '#316887',
    )
    for (let i = 0; i < 16; i++) {
      const t = i / 16
      pine(c, span * t, shore - 52 + 48 * t, (1 - t) * 45 + 8 + Math.cos(i * 2) * 9, '#316887')
    }
    path(
      c,
      [
        0,
        shore,
        0,
        shore - 34,
        span * 0.38,
        shore - 32,
        span * 0.5,
        shore - 25,
        span * 0.56,
        shore - 29,
        span * 0.81,
        shore - 12,
        span * 0.95,
        shore - 8,
        span,
        shore,
      ],
      '#204c69',
    )
    rect(c, 0, shore, span + 8, 2, '#ebfaca', 1)
    c.restore()
  }
  const lx = w - Math.min(w * 0.157, 115)
  lighthouse(c, lx, 367)
  path(c, [lx - 52, 381, lx - 31, 364, lx + 20, 361, lx + 53, 372, lx + 60, 382], '#204c69')
  path(
    c,
    [lx - 48, 377, lx - 26, 361, lx + 15, 359, lx + 46, 368, lx + 11, 364, lx - 25, 367],
    '#87bc75',
  )
  rect(c, lx - 66, 383, 99, 2, '#b2e3de', 1)
  // A pair of little sailboats.
  for (const [x, y, s] of [
    [w * 0.19, 421, 1],
    [w * 0.61, 390, 0.54],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    path(c, [-16, -3, 16, -3, 10, 2, -10, 2], '#254462')
    path(c, [0, -6, 0, -39, -15, -6], '#fff3d0')
    path(c, [3, -6, 3, -32, 14, -6], '#fa6c48')
    rect(c, -23, 3, 42, 1.5, '#e7f9e9', 1)
    c.restore()
  }
}
function ripples(c: Pen, w: number, t: number, travel: number) {
  for (let i = 0; i < w / 6; i++) {
    const x = wrap(i * 97 - travel * 0.2 - t * (1 + (i % 4)), w + 30) - 25
    const y = 369 + ((i * 31) % 96)
    rect(c, x, y, 5 + (i % 22), 1.7, i % 3 ? '#e2fcfa73' : '#2e83a494', 1)
  }
}
function water(c: Pen, w: number, t: number, travel: number) {
  for (const [deep, speed, color] of [
    [0, 0.46, '#e1fff5'],
    [4, 0.46, '#39cbd2'],
    [13, 0.72, '#148ca7'],
    [21, 1, '#096788'],
  ] as const) {
    c.beginPath()
    c.moveTo(0, HEIGHT)
    for (let i = 0; i <= w + 5; i += 5) {
      const phase = (i + travel * speed + t * 12) / 10
      c.lineTo(i, WATER + deep + Math.sin(phase) * 2 + 1.7 * Math.cos(phase * 2))
    }
    c.lineTo(w + 5, HEIGHT)
    c.fillStyle = color
    c.fill()
  }
}
function cargo(c: Pen, edge: number) {
  c.save()
  c.translate(0, edge)
  const h = CARGO
  const r = HALF_WIDTH
  rect(c, -5, -edge, 10, edge - h + 6, navy)
  for (let y = -h; y > -edge; y -= 11) {
    path(c, [-3, y, -3, y - 6, 3, y - 11, 3, y - 5], '#6a94a6')
  }
  dot(c, 0, -h, 8, navy)
  dot(c, 0, -h, 4, '#ffc249')
  rect(c, -r, -h, 2 * r, h, navy, 5)
  rect(c, -20, -h + 3, 40, h - 6, '#ad5430', 3)
  for (const x of [-18, -6, 6]) rect(c, x, -51, 11, 32, '#ee9840', 1)
  path(c, [-19, -48, -14, -51, 19, -25, 14, -19], '#ffbc56', '#964225')
  path(c, [-19, -25, 13, -51, 19, -47, -14, -19], '#ffc458', '#964225')
  for (const y of [-53, -22]) {
    rect(c, -21, y, 42, 5, '#214967', 1)
    rect(c, -18, y, 3, 3, '#97ced2', 1)
    rect(c, 15, y, 3, 3, '#97ced2', 1)
  }
  rect(c, -20, -16, 40, 13, '#fc5341', 2)
  for (const x of [-19, -3, 13]) path(c, [x, -4, x + 5, -15, x + 11, -15, x + 6, -4], '#fff5ce')
  c.restore()
}
function stack(c: Pen, y: number) {
  const h = HEIGHT - y
  c.save()
  c.translate(0, y)
  path(c, [-23, 7, -21, h, 22, h, 22, 6, 16, 2, -18, 2], '#183852', navy)
  for (let j = 6; j < h; j += 54) {
    path(c, [-20, j, -5, j + 2, -8, j + 46, -20, j + 56], '#346184')
    path(c, [-4, j + 1, 15, j + 4, 11, j + 25, 1, j + 39, -7, j + 45], '#284e71')
    path(c, [-20, j, -6, j + 3, -19, j + 27], '#5992a5')
    path(c, [10, j + 30, 20, j + 19, 19, j + 56, -4, j + 52], '#122f4f')
    path(c, [-3, j + 4, 11, j + 6, 0, j + 18], '#387494')
    path(c, [-20, j + 56, -6, j + 46, 7, j + 49, -3, j + 50], '#0e344e')
  }
  rect(c, -24, 1, 48, 16, navy, 5)
  rect(c, -23, 2, 46, 13, '#128377', 4)
  for (let i = -17; i <= 18; i += 8) dot(c, i, 7 + Math.sin(i) * 2, 6, '#58b94e')
  rect(c, -22, 0, 44, 6, '#b0e866', 3)
  for (const x of [-15, 13]) {
    dot(c, x, 2, 2.6, '#fff6d3')
    dot(c, x, 2, 1.1, '#fc9632')
  }
  c.restore()
}
function letter(c: Pen, g: Gate, t: number) {
  c.save()
  c.translate(0, g.letterY + Math.sin(t * 3) * 1.6)
  c.rotate(-0.12)
  dot(c, 0, 0, 16, '#fff8b23d')
  rect(c, -12, -9, 24, 18, '#99421d', 3)
  rect(c, -10.5, -7.5, 21, 15, '#ffbd3a', 2)
  path(c, [-9, 6, 0, -2, 9, 6], '#ffe28c')
  path(c, [-10, -7, 0, 1, 10, -7], '#fffae1', '#d57624')
  dot(c, 0, 1, 2.7, '#ed4738')
  const s = 3 + Math.sin(t * 6)
  c.translate(12, -9)
  path(c, [-s, 0, -1, -1, 0, -s * 1.5, 1, -1, s, 0, 1, 1, 0, s * 1.5, -1, 1], '#fffcdc')
  c.restore()
}
export function landscape(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const sky = document.createElement('canvas')
  const bg = sky.getContext('2d')!
  let width = 0,
    scale = 1
  function resize() {
    const { clientHeight: h, clientWidth: w } = canvas
    if (!w || !h) return
    const dpr = Math.min(devicePixelRatio, 2)
    canvas.width = sky.width = Math.round(w * dpr)
    canvas.height = sky.height = Math.round(h * dpr)
    scale = canvas.height / HEIGHT
    width = canvas.width / scale
    bg.setTransform(scale, 0, 0, scale, 0, 0)
    coast(bg, width)
  }
  function draw(f: Flight, menu: boolean, t: number, reduced: boolean) {
    if (!width) return
    const birdX = Math.min(width * 0.265, 155)
    const drift = reduced ? 0 : f.distance
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(sky, 0, 0)
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    const breeze = drift * 0.07 + t * 2
    const cloudX = (p: number) => wrap(width * p - breeze + 110, width + 220) - 110
    cloud(c, cloudX(0.04), 150, 0.89)
    cloud(c, cloudX(0.97), 117, 0.69)
    cloud(c, cloudX(0.83), 212, 0.49)
    cloud(c, cloudX(0.23), 239, 0.39)
    ripples(c, width, t, drift)
    for (let i = 0; i < 5; i++) {
      const x = wrap(width * (0.1 + i * 0.23) - drift * 0.11 - t * (4 + i), width + 30) - 15
      const y = 180 + ((i * 61) % 117) + Math.cos(t * 2 + i) * 3
      c.strokeStyle = '#316a8799'
      c.lineWidth = 1.8
      c.beginPath()
      c.moveTo(x - 7, y - 3)
      c.quadraticCurveTo(x - 2, y - 4, x, y)
      c.quadraticCurveTo(x + 2, y - 4, x + 7, y - 3)
      c.stroke()
    }
    if (!menu)
      for (const g of f.gates) {
        const x = birdX + g.x
        if (x < -30 || x > width + 30) continue
        c.save()
        c.translate(x, 0)
        c.lineWidth = 1.5
        cargo(c, g.middle - g.gap / 2)
        stack(c, g.middle + g.gap / 2)
        if (!g.taken) letter(c, g, t)
        else if (!reduced && g.x > -55) {
          const progress = Math.min(1, (19 - g.x) / 74)
          c.globalAlpha = 1 - progress
          for (let i = 0; i < 9; i++) {
            const angle = (tau * i) / 9,
              d = 8 + 30 * progress
            dot(
              c,
              Math.sin(angle) * d,
              g.letterY + Math.cos(angle) * d,
              2.8 - progress,
              i % 2 ? '#fff9b1' : '#ffb421',
            )
          }
        }
        c.restore()
      }
    if (!menu && !reduced && !f.ended && f.sinceFlap < 0.25) {
      const k = f.sinceFlap / 0.25
      c.globalAlpha = 0.7 * (1 - k)
      for (let i = -1; i <= 1; i++)
        rect(
          c,
          birdX - 22 - 21 * k - (i === 0 ? 7 : 0),
          f.y + 8 * i + 14 * k,
          9 + 5 * k,
          1.9,
          '#fffde8',
          1,
        )
      c.globalAlpha = 1
    }
    water(c, width, t, drift)
    return birdX / width
  }
  return { resize, draw }
}
