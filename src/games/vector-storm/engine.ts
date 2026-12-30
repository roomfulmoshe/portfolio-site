export type Point = { x: number; y: number }
export type Body = Point & { vx: number; vy: number; r: number }
export type Foe = Body & {
  kind: 'scout' | 'gunner' | 'splitter' | 'shard' | 'boss'
  hp: number
  max: number
  speed: number
  timer: number
}
type Shot = Body & { enemy: boolean; life: number }
type Drop = Point & { kind: 'shield' | 'burst' | 'slow' | 'pulse'; life: number }
type Spark = Body & { life: number; color: string }
export type Upgrade = 'blasters' | 'engines' | 'armor'
export type Input = { keys: Set<string>; target?: Point; pressed: boolean; touch: boolean }
export const blank = (): Input => ({ keys: new Set(), pressed: false, touch: false })
export const palette = {
  scout: '#ff507f',
  gunner: '#ffc052',
  splitter: '#b087ff',
  shard: '#eab1ff',
  boss: '#ff527b',
  ship: '#58f7ff',
  shield: '#4dffb2',
  burst: '#ffdf7a',
  slow: '#9faaff',
  pulse: '#ff72bb',
}
const TAU = Math.PI * 2
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function create(width = 860, height = 565) {
  return {
    width,
    height,
    ship: { x: width / 2, y: height / 2, vx: 0, vy: 0, r: 12 },
    angle: -Math.PI / 2,
    hp: 100,
    max: 100,
    score: 0,
    combo: 0,
    streak: 0,
    wave: 1,
    budget: 7,
    spawn: 0.8,
    invincible: 1.1,
    shot: 0,
    boost: 0,
    slow: 0,
    age: 0,
    shake: 0,
    upgrade: false,
    skills: { blasters: 0, engines: 0, armor: 0 },
    foes: [] as Foe[],
    shots: [] as Shot[],
    drops: [] as Drop[],
    sparks: [] as Spark[],
  }
}
export type World = ReturnType<typeof create>
export function resize(w: World, aspect: number) {
  const height = clamp(670 / Math.sqrt(aspect), 420, 1000),
    width = height * aspect
  for (const body of [w.ship, ...w.foes, ...w.shots, ...w.drops, ...w.sparks]) {
    body.x *= width / w.width
    body.y *= height / w.height
  }
  w.width = width
  w.height = height
}
function spawn(w: World, kind: Foe['kind'], x: number, y: number) {
  const [r, hp, speed] = {
    scout: [12, 1, 76],
    gunner: [15, 2, 57],
    splitter: [18, 3, 62],
    shard: [8, 1, 139],
    boss: [34, 14 + 3 * w.wave, 52],
  }[kind]
  w.foes.push({
    x,
    y,
    vx: 0,
    vy: 0,
    kind,
    r,
    hp,
    max: hp,
    speed: speed + Math.min(55, w.wave * 3),
    timer: 1.2,
  })
}
export function upgrade(w: World, key: Upgrade) {
  if (!w.upgrade) return
  w.skills[key]++
  if (key === 'armor') w.max += 25
  w.hp = Math.min(w.max, w.hp + (key === 'armor' ? 55 : 22))
  w.wave++
  w.spawn = 0.65
  w.budget = 5 + w.wave * 2
  w.shots = []
  w.upgrade = false
  w.invincible = 1.5
  if (w.wave % 4 === 0) spawn(w, 'boss', w.width / 2, -20)
}
function blast(w: World, p: Point, color: string, n: number) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU,
      v = 25 + Math.random() * 140
    w.sparks.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      r: 1 + Math.random() * 2,
      life: 0.1 + Math.random() * 0.42,
      color,
    })
  }
}
function fire(w: World, p: Point, angle: number, enemy: boolean, speed: number) {
  const vx = Math.cos(angle),
    vy = Math.sin(angle)
  w.shots.push({
    x: p.x + vx * 12,
    y: p.y + vy * 12,
    r: enemy ? 4 : 3,
    vx: vx * speed,
    vy: vy * speed,
    enemy,
    life: 4,
  })
}
function hit(w: World) {
  if (w.invincible > 0) return
  w.hp = Math.max(0, w.hp - 20)
  w.invincible = 1.05
  w.streak = 0
  w.shake = 8
  blast(w, w.ship, palette.ship, 18)
}
function destroy(w: World, foe: Foe) {
  blast(w, foe, palette[foe.kind], foe.kind === 'boss' ? 80 : 13)
  w.combo = 2.25
  w.streak++
  w.score += foe.max * 100 * multiplier(w)
  if (foe.kind === 'splitter') {
    spawn(w, 'shard', foe.x - 10, foe.y)
    spawn(w, 'shard', foe.x + 10, foe.y)
  }
  if (Math.random() < 0.18 || foe.kind === 'boss') {
    const kinds = ['shield', 'slow', 'burst', 'pulse'] as const
    w.drops.push({ x: foe.x, y: foe.y, kind: kinds[Math.floor(Math.random() * 4)], life: 8 })
  }
}
export const multiplier = (w: World) => Math.min(5, 1 + Math.floor(w.streak / 4))
export function tick(w: World, input: Input, dt: number) {
  if (w.upgrade || !w.hp) return
  const p = w.ship
  w.age += dt
  w.shake = Math.max(0, w.shake - dt * 32)
  w.invincible = Math.max(0, w.invincible - dt)
  w.boost = Math.max(0, w.boost - dt)
  w.slow = Math.max(0, w.slow - dt)
  w.combo -= dt
  if (w.combo <= 0) w.streak = 0
  const down = (a: string, b: string) => Number(input.keys.has(a) || input.keys.has(b))
  let dx = down('d', 'arrowright') - down('a', 'arrowleft'),
    dy = down('s', 'arrowdown') - down('w', 'arrowup')
  if (input.touch && input.target && input.pressed) {
    dx = input.target.x - p.x
    dy = input.target.y - p.y
    if (Math.hypot(dx, dy) < 11) {
      dx = 0
      dy = 0
    }
  }
  const speed = (242 + w.skills.engines * 22) / (Math.hypot(dx, dy) || 1)
  p.vx += (dx * speed - p.vx) * 0.22
  p.vy += (dy * speed - p.vy) * 0.22
  p.x = clamp(p.x + p.vx * dt, 14, w.width - 14)
  p.y = clamp(p.y + p.vy * dt, 14, w.height - 14)
  const nearest = w.foes.reduce<Foe | undefined>(
    (prev, f) => (!prev || distance(f, p) < distance(prev, p) ? f : prev),
    undefined,
  )
  const aim = input.touch || input.keys.has(' ') ? (nearest ?? input.target) : input.target
  if (aim) w.angle = Math.atan2(aim.y - p.y, aim.x - p.x)
  w.shot -= dt
  if ((input.pressed || input.keys.has(' ')) && w.shot <= 0) {
    const count = w.boost ? 3 : 1
    for (let i = 0; i < count; i++)
      fire(w, p, w.angle + (i - (count - 1) / 2) * 0.22, false, 570 + w.skills.blasters * 13)
    w.shot = Math.max(0.066, 0.18 * Math.pow(0.84, w.skills.blasters))
  }
  w.spawn -= dt
  if (w.spawn <= 0 && w.budget > 0) {
    const horizontal = Math.random() < 0.5
    const kind =
      w.wave >= 3 && Math.random() < 0.25
        ? 'splitter'
        : w.wave >= 2 && Math.random() < 0.32
          ? 'gunner'
          : 'scout'
    spawn(
      w,
      kind,
      horizontal ? Math.random() * w.width : Math.random() < 0.5 ? -14 : w.width + 14,
      horizontal ? (Math.random() < 0.5 ? -14 : w.height + 14) : Math.random() * w.height,
    )
    w.budget--
    w.spawn = Math.max(0.27, 1.15 - w.wave * 0.072)
  }
  const slow = w.slow > 0 ? 0.38 : 1
  for (const f of w.foes) {
    const a = Math.atan2(p.y - f.y, p.x - f.x),
      dist = distance(f, p)
    const boss = f.kind === 'boss',
      ranged = f.kind === 'gunner' || boss
    const pace = ranged && dist < 180 ? 0.22 : 1
    const angle = a + (pace < 1 ? 1.6 : 0)
    f.x += Math.cos(angle) * dt * f.speed * slow * pace
    f.y += Math.sin(angle) * dt * f.speed * slow * pace
    f.timer -= dt * slow
    if (ranged && f.timer <= 0) {
      const shots = boss ? 10 : 1
      for (let i = 0; i < shots; i++) fire(w, f, a + (i * TAU) / shots, true, boss ? 140 : 167)
      f.timer = boss ? 0.95 : 1.85
    }
    if (distance(f, p) < f.r + p.r) {
      hit(w)
      if (!boss) f.hp = 0
    }
  }
  for (const s of w.shots) {
    const delta = dt * (s.enemy ? slow : 1)
    s.x += s.vx * delta
    s.y += s.vy * delta
    s.life -= delta
    if (s.enemy) {
      if (distance(p, s) < p.r + s.r) {
        hit(w)
        s.life = 0
      }
    } else
      for (const f of w.foes) {
        if (f.hp > 0 && distance(f, s) < f.r + s.r) {
          s.life = 0
          f.hp--
          if (!f.hp) destroy(w, f)
          else blast(w, s, palette[f.kind], 4)
          break
        }
      }
  }
  for (const d of w.drops) {
    d.life -= dt
    if (distance(d, p) > p.r + 13) continue
    if (d.kind === 'shield') w.hp = Math.min(w.max, w.hp + 30)
    if (d.kind === 'slow') w.slow = 5
    if (d.kind === 'burst') w.boost = 9
    if (d.kind === 'pulse') {
      for (let i = 0; i < 36; i++) fire(w, p, (TAU * i) / 36, false, 408)
    }
    d.life = 0
    blast(w, d, palette[d.kind], 22)
  }
  for (const s of w.sparks) {
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.life -= dt
  }
  w.sparks = w.sparks.filter((s) => s.life > 0)
  w.drops = w.drops.filter((s) => s.life > 0)
  w.foes = w.foes.filter((f) => f.hp > 0)
  w.shots = w.shots.filter(
    (s) => s.life > 0 && s.y > -24 && s.x > -24 && s.x < w.width + 24 && s.y < w.height + 24,
  )
  if (!w.budget && !w.foes.length && w.hp) w.upgrade = true
}
