import { palette, type World } from './engine'
export function draw(canvas: HTMLCanvasElement, w: World, reduced: boolean, menu: boolean) {
  const g = canvas.getContext('2d')!,
    { width, height } = w
  g.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  const bg = g.createRadialGradient(
    width * 0.45,
    height * 0.56,
    0,
    width * 0.52,
    height * 0.56,
    Math.max(width, height) * 0.7,
  )
  bg.addColorStop(0, '#241548')
  bg.addColorStop(0.6, '#101330')
  bg.addColorStop(1, '#040718')
  g.fillStyle = bg
  g.fillRect(0, 0, width, height)
  g.save()
  if (!reduced && w.shake) g.translate(Math.random() * w.shake, Math.random() * w.shake)
  g.fillStyle = '#b3c2ff50'
  for (let x = 7; x < width; x += 28)
    for (let y = 7; y < height; y += 28) g.fillRect(x, y, 1.6, 1.6)
  g.lineWidth = 2
  function ship(x: number, y: number, angle: number, scale: number) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.scale(scale, scale)
    g.strokeStyle = palette.ship
    g.fillStyle = '#167ba8'
    g.shadowColor = palette.ship
    g.shadowBlur = 15
    g.beginPath()
    g.moveTo(17, 0)
    g.lineTo(-12, 12)
    g.lineTo(-7, 0)
    g.lineTo(-12, -12)
    g.closePath()
    g.stroke()
    g.fill()
    g.fillStyle = '#fff'
    g.fillRect(-5, -2, 10, 4)
    g.fillStyle = '#f45afd'
    g.beginPath()
    g.moveTo(-10, -4)
    g.lineTo(-24 - Math.sin(w.age * 34) * 5, 0)
    g.lineTo(-10, 4)
    g.fill()
    g.restore()
  }
  if (menu) {
    g.strokeStyle = '#7d52de50'
    g.lineWidth = 1.25
    g.beginPath()
    for (let i = -12; i <= 12; i++) {
      g.moveTo(width / 2 + i * 35, height * 0.67)
      g.lineTo(width / 2 + i * 110, height)
    }
    for (let i = 0; i <= 10; i++) {
      const y = height * (0.67 + i * i * 0.0033)
      g.moveTo(0, y)
      g.lineTo(width, y)
    }
    g.stroke()
    ship(width * 0.13, height * 0.34, -0.45, 1.55)
    ship(width * 0.86, height * 0.69, -2.64, 1.25)
    g.restore()
    return
  }
  for (const s of w.sparks) {
    g.fillStyle = s.color
    g.globalAlpha = Math.min(1, s.life * 3)
    g.fillRect(s.x, s.y, s.r, s.r)
  }
  g.globalAlpha = 1
  for (const f of w.foes) {
    g.save()
    g.translate(f.x, f.y)
    g.rotate(w.age * (f.kind === 'boss' ? 0.55 : 1.5))
    const n = { scout: 4, gunner: 6, boss: 12, shard: 3, splitter: 5 }[f.kind]
    g.strokeStyle = palette[f.kind]
    g.fillStyle = g.strokeStyle + '46'
    g.shadowColor = g.strokeStyle
    g.shadowBlur = 9
    g.beginPath()
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n
      g.lineTo(Math.cos(a) * f.r, Math.sin(a) * f.r)
    }
    g.closePath()
    g.fill()
    g.stroke()
    g.fillStyle = g.strokeStyle
    g.fillRect(-3, -3, 6, 6)
    g.restore()
    if (f.kind === 'boss') {
      g.fillStyle = palette.boss
      g.fillRect(f.x - 30, f.y - 43, (60 * f.hp) / f.max, 4)
    }
  }
  for (const s of w.shots) {
    g.fillStyle = s.enemy ? '#ff9e6f' : '#88faff'
    g.beginPath()
    g.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    g.fill()
  }
  for (const d of w.drops) {
    g.fillStyle = palette[d.kind]
    g.beginPath()
    g.arc(d.x, d.y, 11, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#12142c'
    g.font = 'bold 15px sans-serif'
    g.textAlign = 'center'
    g.fillText({ shield: '+', burst: '3', slow: 'S', pulse: '✷' }[d.kind], d.x, d.y + 5)
  }
  if (w.invincible) {
    g.strokeStyle = '#4ffffbbb'
    g.beginPath()
    g.arc(w.ship.x, w.ship.y, 22, 0, Math.PI * 2)
    g.stroke()
  }
  ship(w.ship.x, w.ship.y, w.angle, 1)
  g.restore()
}
