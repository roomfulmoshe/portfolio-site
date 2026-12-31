import { test, expect, type Page } from '@playwright/test'
import { routes, legacy, path, pageTitle, domain } from '../src/app/routes'
import { about, education, jobs, profile } from '../src/content/portfolio'
const btn = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true })
const dock = (page: Page, label: string) =>
  page
    .getByRole('navigation', { name: 'Dock', exact: true })
    .getByRole('link', { name: label, exact: true })
const square = (page: Page, id: string) => page.locator('[data-square="' + id + '"]')
async function twoPlayers(page: Page) {
  await btn(page, 'New game').click()
  await page.getByLabel('Opponent').selectOption('Local')
  await btn(page, 'Start game').click()
}
test('static deep links, canonical domain, resume, 404 and bookmarks', async ({
  request,
  page,
}) => {
  for (const r of routes) {
    const res = await request.get(r.path)
    expect(res.status()).toBe(200)
    const text = await res.text()
    expect(text).toContain('https://' + domain + r.path + '"')
    expect(text).toContain(pageTitle(r.id))
    expect(text).toContain(profile.pdf)
    expect(text).toContain('based in ' + profile.location + '.')
    if (r.id === 'about') expect(text).toContain(about[0])
    if (r.id === 'experience' || r.id === 'resume') {
      expect(text).toContain(jobs[0].details[0])
      expect(text).toContain(education[0])
    }
  }
  for (const [file, id] of Object.entries(legacy)) {
    if (file === 'index.html') continue
    const result = await request.get('/' + file)
    expect(await result.text()).toContain('location.replace("' + path(id) + '"')
  }
  expect((await (await request.get('/CNAME')).text()).trim()).toBe(domain)
  const pdf = await request.get(profile.pdf)
  expect(pdf.headers()['content-type']).toBe('application/pdf')
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
  const notices = await (await request.get('/third-party-notices.txt')).text()
  expect(notices).toContain('chess.js')
  expect(notices).toContain('Inter Project Authors')
  await page.goto('/chess.html')
  await expect(page).toHaveURL(/games\/chess\/$/)
  await expect(square(page, 'a1')).toBeVisible()
  const missing = await page.goto('/unlisted/')
  expect(missing?.status()).toBe(404)
  await expect(page.getByText('Page not found')).toBeVisible()
})
test('Terminal, Projects, history, Spotlight and menu controls', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.goto('/')
  const input = page.getByLabel('Terminal command')
  await expect(input).toBeFocused()
  await expect(page.locator('.term-role')).toContainText(profile.location)
  await input.fill('projects')
  await input.press('Enter')
  await expect(page).toHaveURL(/4491\/$/)
  await expect(page.getByRole('log')).toContainText('InkWell')
  await input.fill('open projects')
  await input.press('Enter')
  await expect(page).toHaveURL(/projects\/$/)
  await expect(page.locator('.project').first()).toBeInViewport({ ratio: 0.85 })
  expect(
    requests.some((url) => /Chess-|Blackjack-|Tiles-|VectorStorm-|NeonCycles-/.test(url)),
  ).toBe(false)
  expect(requests.every((url) => url.startsWith('http://127.0.0.1:4491/'))).toBe(true)
  await page.goBack()
  await expect(input).toBeFocused()
  await page.goForward()
  await expect(page.locator('.page-projects')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Search apps and games').fill('chess')
  await page.keyboard.press('Enter')
  await expect(square(page, 'e2')).toBeVisible()
  const apple = btn(page, 'Apple menu')
  // The menu mark must work even when the system font has no Apple glyph.
  await expect(apple.locator('svg path')).toBeVisible()
  await apple.click()
  await page.locator('.menu-panel').getByText('About').click()
  await expect(page.getByText('About me')).toBeVisible()
  await btn(page, 'View').click()
  await btn(page, 'Preview iPhone').click()
  await expect(page.locator('.phone-home')).toBeVisible()
  await btn(page, 'Desktop').click()
  await expect(input).toBeFocused()
})
test('desktop windows move, resize, minimize, restore, zoom, close and keep moves', async ({
  page,
}) => {
  await page.goto('/')
  await dock(page, 'Chess').click()
  await twoPlayers(page)
  const frame = page.locator('[data-app=chess]')
  await square(page, 'e2').click()
  await square(page, 'e4').click()
  await expect(page.getByText('Black to move')).toBeVisible()
  const before = (await frame.boundingBox())!
  await page.mouse.move(before.x + 200, before.y + 18)
  await page.mouse.down()
  await page.mouse.move(before.x + 110, before.y + 18, { steps: 4 })
  await page.mouse.up()
  const moved = (await frame.boundingBox())!
  expect(moved.x).toBeLessThan(before.x - 30)
  await page.mouse.move(moved.x + moved.width - 6, moved.y + moved.height - 6)
  await page.mouse.down()
  await page.mouse.move(moved.x + moved.width - 98, moved.y + moved.height - 28, { steps: 4 })
  await page.mouse.up()
  expect((await frame.boundingBox())!.width).toBeLessThan(before.width - 30)
  await btn(page, 'Minimize Chess').click()
  await expect(frame).toBeHidden()
  await dock(page, 'Chess').click()
  await expect(page.getByText('Black to move')).toBeVisible()
  await btn(page, 'Zoom Chess').click()
  expect((await frame.boundingBox())!.width).toBeGreaterThan(1100)
  expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(true)
  await btn(page, 'Restore Chess').click()
  await btn(page, 'Close Chess').click()
  await expect(frame).toHaveCount(0)
  await dock(page, 'Chess').click()
  await expect(page.getByText('Black to move')).toBeVisible()
})
test('optional local evaluation tracks forced mate, flip, undo and reload', async ({ page }) => {
  await page.goto('/games/chess/')
  await twoPlayers(page)
  const toggle = btn(page, 'Evaluation bar')
  const bar = page.getByRole('meter', { name: 'Position evaluation' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(bar).toHaveCount(0)
  await toggle.click()
  await expect(bar).toHaveText(/^[+−]?\d+\.\d$/)
  for (const id of ['f2', 'f3', 'e7', 'e5', 'g2', 'g4']) await square(page, id).click()
  await expect(bar).toHaveAttribute('aria-valuetext', 'Black has mate in 1')
  await expect(bar).toHaveText('M1')
  await btn(page, 'Flip').click()
  await expect(bar).toHaveAttribute('aria-valuenow', '0')
  const label = await bar.getByText('M1').boundingBox()
  expect(label!.y).toBeGreaterThan((await square(page, 'd8').boundingBox())!.y)
  await square(page, 'd8').click()
  await square(page, 'h4').click()
  await expect(bar).toHaveAttribute('aria-valuetext', 'Black wins by checkmate')
  await btn(page, 'Undo').click()
  await expect(bar).toHaveText('M1')
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(bar).toHaveText('M1')
  await toggle.click()
  await expect(bar).toHaveCount(0)
  await expect(square(page, 'd8')).toHaveAttribute('aria-label', 'd8 Black queen')
})
test('chess drag, flip, reset and Stockfish at a chosen Elo', async ({ page }) => {
  await page.goto('/games/chess/')
  await square(page, 'g1').dragTo(square(page, 'f3'))
  await expect(square(page, 'f3')).toHaveAttribute('aria-label', 'f3 White knight')
  await btn(page, 'Flip').click()
  await btn(page, 'New game').click()
  await page.getByLabel('Opponent').selectOption('Stockfish')
  await page.getByLabel('Target Elo').press('ArrowRight')
  await expect(page.getByLabel('Target Elo')).toHaveValue('1810')
  await btn(page, 'Start game').click()
  await expect(page.getByText('White to move')).toBeVisible()
  await expect(page.getByText('Computer · 1810 Elo')).toBeVisible()
  await btn(page, 'Evaluation bar').click()
  await square(page, 'e2').click()
  await square(page, 'e4').click()
  await expect(page.locator('.move-list span')).toHaveCount(2)
  await expect(page.getByRole('meter', { name: 'Position evaluation' })).toHaveText(
    /^[+−]?\d+\.\d$/,
  )
  await expect(page.getByText('White to move')).toBeVisible()
  await btn(page, 'Undo').click()
  await expect(square(page, 'e2')).toHaveAttribute('aria-label', 'e2 White pawn')
})
test('Blackjack deals, resolves insurance and plays the dealer', async ({ page }) => {
  await page.goto('/games/blackjack/')
  await btn(page, 'Bet 10').click()
  await btn(page, 'Deal · 10').click()
  await expect(page.locator('.hand').first()).toBeVisible()
  if (await btn(page, 'No insurance').isVisible()) await btn(page, 'No insurance').click()
  if (await btn(page, 'Stand').isVisible()) await btn(page, 'Stand').click()
  await expect(btn(page, 'Deal · 10')).toBeVisible({ timeout: 8000 })
  await expect(page.locator('.card.back')).toHaveCount(0)
})
test('2048 responds to keys and remembers daily and classic boards', async ({ page }) => {
  await page.goto('/games/2048/')
  const slots = page.locator('.tile')
  await expect(slots).toHaveCount(2)
  for (const key of ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'])
    await page.keyboard.press(key)
  await expect(btn(page, 'Undo')).toBeEnabled()
  const signature = () =>
    slots.evaluateAll((nodes) => nodes.map((n) => n.textContent + n.getAttribute('style')!))
  const board = await signature()
  await btn(page, 'Daily').click()
  await expect(page.getByText(/Daily board/)).toBeVisible()
  await btn(page, 'Classic').click()
  expect(await signature()).toEqual(board)
  await btn(page, 'Change theme').click()
  await page.reload()
  await expect(page.locator('.tiles.night')).toBeVisible()
  expect(await signature()).toEqual(board)
})
test('captures and material follow the player through a flip, exchange, undo and reload', async ({
  page,
}) => {
  await page.goto('/games/chess/')
  await twoPlayers(page)
  const players = page.locator('.player')
  const lead = page.locator('.material-lead')
  await expect(page.locator('.material')).toHaveCount(0)
  for (const squareId of [
    'e2',
    'e4',
    'e7',
    'e5',
    'g1',
    'f3',
    'b8',
    'c6',
    'f1',
    'b5',
    'a7',
    'a6',
    'b5',
    'c6',
  ])
    await square(page, squareId).click()
  await expect(lead).toHaveText('+3')
  await expect(players.last().getByRole('img', { name: /White captured 1 knight/ })).toBeVisible()
  await expect(players.last().locator('.chess-piece.b use')).toHaveAttribute('href', '#chess-n')
  await btn(page, 'Flip').click()
  await expect(players.first().locator('.material-lead')).toHaveText('+3')
  await square(page, 'd7').click()
  await square(page, 'c6').click()
  await expect(lead).toHaveCount(0)
  await expect(players.last().getByRole('img', { name: /Black captured 1 bishop/ })).toBeVisible()
  await expect(players.last().locator('.chess-piece.w use')).toHaveAttribute('href', '#chess-b')
  await btn(page, 'Undo').click()
  await page.reload()
  await expect(players.first().locator('.material-lead')).toHaveText('+3')
  await expect(players.last().locator('.material')).toHaveCount(0)
  await twoPlayers(page)
  await expect(page.locator('.material')).toHaveCount(0)
})
// Give slow browsers time to queue or cancel. Hold only the search command,
// then let the original Stockfish worker calculate its response normally.
async function holdSearch(page: Page) {
  const gate = await page.evaluateHandle(() => {
    const post = Worker.prototype.postMessage
    let pending: (() => void) | undefined
    Worker.prototype.postMessage = function (...args) {
      const send = () => Reflect.apply(post, this, args)
      if (String(args[0]).startsWith('go movetime ')) pending = send
      else send()
    }
    return () => {
      Worker.prototype.postMessage = post
      pending?.()
    }
  })
  return () => gate.evaluate((resume) => resume())
}
test('fresh chess lets you queue a reply to Stockfish or cancel it', async ({ page }) => {
  await page.goto('/games/chess/')
  await expect(page.getByText('Computer · 1800 Elo')).toBeVisible()
  await expect(page.getByText('White to move')).toBeVisible()
  const playReply = await holdSearch(page)
  for (const id of ['e2', 'e4', 'g1', 'f3']) await square(page, id).click()
  await expect(btn(page, 'Cancel premove')).toBeVisible()
  await expect(page.locator('.chess-board .queued')).toHaveCount(2)
  await playReply()
  await expect(square(page, 'f3')).toHaveAttribute('aria-label', 'f3 White knight')
  await expect(page.locator('.chess-board .queued')).toHaveCount(0)
  await expect(page.locator('.move-list span')).toHaveCount(4)
  await btn(page, 'Undo').click()
  await expect(square(page, 'g1')).toHaveAttribute('aria-label', 'g1 White knight')
  await btn(page, 'Undo').click()
  const playAfterCancel = await holdSearch(page)
  await square(page, 'e2').dragTo(square(page, 'e4'))
  await square(page, 'g1').dragTo(square(page, 'f3'))
  await btn(page, 'Cancel premove').click()
  await expect(btn(page, 'Cancel premove')).toHaveCount(0)
  await playAfterCancel()
  await expect(page.getByText('White to move')).toBeVisible()
  await expect(page.locator('.move-list span')).toHaveCount(2)
  await expect(square(page, 'g1')).toHaveAttribute('aria-label', 'g1 White knight')
})
test('hybrid desktop uses pointer and keyboard and pauses both action games', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1250, height: 820 },
    hasTouch: true,
  })
  await page.goto('/games/vector-storm/')
  await btn(page, 'Launch').click()
  const canvas = page.locator('.storm canvas')
  const bounds = (await canvas.boundingBox())!
  await page.mouse.move(bounds.x + bounds.width * 0.8, bounds.y + bounds.height * 0.45)
  await page.keyboard.down('d')
  await page.mouse.down()
  await expect
    .poll(() =>
      canvas.evaluate((c: HTMLCanvasElement) => {
        const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
        for (let i = 0; i < data.length; i += 4) {
          if ((i / 4) % c.width > c.width * 0.6 && data[i + 1] > 220 && data[i + 2] > 220)
            return true
        }
        return false
      }),
    )
    .toBe(true)
  await page.mouse.up()
  await page.keyboard.up('d')
  await dock(page, 'Neon Cycles').click()
  await btn(page, 'Start match').click()
  await expect(btn(page, 'Pause')).toBeVisible()
  await dock(page, 'Vector Storm').click()
  await expect(page.locator('.storm').getByText('Paused')).toBeVisible()
  await dock(page, 'Neon Cycles').click()
  await expect(page.locator('.cycles').getByText('Paused')).toBeVisible()
  await page.close()
})
test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('phone fits captured pieces, lead and clocks alongside the evaluation bar', async ({
    page,
  }) => {
    await page.goto('/games/chess/')
    await btn(page, 'New game').tap()
    await page.getByLabel('Opponent').selectOption('Local')
    await page.getByLabel('Clock').selectOption('3')
    await btn(page, 'Start game').tap()
    await btn(page, 'Evaluation bar').tap()
    for (const id of ['e2', 'e4', 'd7', 'd5', 'e4', 'd5']) await square(page, id).tap()
    const row = page.locator('.player').last()
    await expect(row.locator('.material-lead')).toHaveText('+1')
    for (const [width, height] of [
      [375, 667],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(row.getByRole('img', { name: /White captured 1 pawn/ })).toBeInViewport({
        ratio: 0.99,
      })
      await expect(row.locator('time')).toBeInViewport({ ratio: 0.99 })
      const lead = (await row.locator('.material-lead').boundingBox())!
      const clock = (await row.locator('time').boundingBox())!
      expect(lead.x + lead.width).toBeLessThan(clock.x)
    }
  })
  test('touch premove and Escape cancellation', async ({ page }) => {
    await page.goto('/games/chess/')
    await expect(page.getByText('White to move')).toBeVisible()
    const playReply = await holdSearch(page)
    for (const id of ['e2', 'e4', 'g1', 'f3']) await square(page, id).tap()
    await expect(btn(page, 'Cancel premove')).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(btn(page, 'Cancel premove')).toHaveCount(0)
    await playReply()
    await expect(page.getByText('White to move')).toBeVisible()
    await expect(page.locator('.move-list span')).toHaveCount(2)
  })
  test('home, app switcher, Back and rotation preserve a chess position', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.widget')).toContainText('Moshe Shtaygrud')
    await expect(page.locator('.widget')).toContainText(profile.location)
    await expect(page.locator('iframe,canvas')).toHaveCount(0)
    await page.getByRole('link', { name: 'Chess', exact: true }).tap()
    await twoPlayers(page)
    await btn(page, 'Evaluation bar').tap()
    const bar = page.getByRole('meter', { name: 'Position evaluation' })
    await square(page, 'e2').tap()
    await square(page, 'e4').tap()
    await expect(page.getByText('Black to move')).toBeVisible()
    for (const [width, height] of [
      [375, 667],
      [844, 390],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(btn(page, 'Home')).toBeVisible()
      await expect(bar).toBeInViewport({ ratio: 0.98 })
      await expect(btn(page, 'Evaluation bar')).toBeInViewport({ ratio: 0.98 })
      await expect(btn(page, 'New game')).toBeInViewport({ ratio: 0.98 })
      await expect(btn(page, 'Undo')).toBeInViewport({ ratio: 0.98 })
      await expect(page.getByText('Black to move')).toBeVisible()
    }
    await btn(page, 'Switch apps').tap()
    await page.getByRole('dialog').getByText('Projects').tap()
    await expect(page.locator('.page-projects')).toBeVisible()
    await page.goBack()
    await expect(page.getByText('Black to move')).toBeVisible()
    await btn(page, 'Home').tap()
    await expect(page.locator('.widget')).toBeVisible()
    await page.getByRole('link', { name: 'Chess', exact: true }).tap()
    await btn(page, 'Undo').tap()
    await expect(page.getByText('White to move')).toBeVisible()
  })
  test('Home, the bottom bar, a swipe and Back fade into Home without flashing or losing a draft', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const frame = page.locator('[data-app="email"]')
    const bar = btn(page, 'Return to Home Screen')
    for (const exit of ['Home', 'bar', 'swipe', 'Back']) {
      await page.getByRole('link', { name: 'Email', exact: true }).tap()
      await expect(frame).toBeVisible()
      const subject = page.getByLabel('Subject')
      if (exit === 'Home') await subject.fill('Draft')
      await expect(subject).toHaveValue('Draft')
      await frame.evaluate(async (el) => {
        if (!(el instanceof HTMLElement)) throw new Error('Email window is missing')
        await Promise.all(el.getAnimations().map((a) => a.finished))
        const home = document.querySelector<HTMLElement>('.phone-home')!
        let opacity = 1
        el.dataset.fade = 'waiting'
        const sample = () => {
          if (el.hidden) return
          const next = Number(getComputedStyle(el).opacity)
          if (next > opacity + 0.01 || !home.offsetWidth) {
            el.dataset.fade = 'flash'
            return
          }
          if (next < 1) el.dataset.fade = 'fading'
          opacity = next
          requestAnimationFrame(sample)
        }
        el.addEventListener('transitionrun', function watch(e) {
          if (e.target !== el || e.propertyName !== 'opacity' || !el.inert) return
          el.removeEventListener('transitionrun', watch)
          sample()
        })
      })
      const history = await page.evaluate(() => window.history.length)
      if (exit === 'Home') await btn(page, 'Home').tap()
      if (exit === 'bar') await bar.tap()
      if (exit === 'Back') await page.goBack()
      if (exit === 'swipe') {
        const box = (await bar.boundingBox())!
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        await page.mouse.move(box.x + box.width / 2, box.y - 90, { steps: 6 })
        await page.mouse.up()
      }
      await expect(frame).toBeHidden()
      await expect(frame).toHaveAttribute('data-fade', 'fading')
      await expect(page.getByRole('navigation', { name: 'Phone apps' })).toBeVisible()
      expect(await page.evaluate(() => window.history.length)).toBe(
        history + Number(exit !== 'Back'),
      )
    }
  })
  test('every phone app has an accessible, reachable Home button', async ({ page }) => {
    for (const { path: url, id } of routes) {
      if (id === 'home' || id === 'terminal') continue
      await page.goto(url)
      await expect(btn(page, 'Home')).toBeInViewport({ ratio: 1 })
      await page.locator('.game, .portfolio, .terminal').first().waitFor()
      await btn(page, 'Home').tap()
      await expect(page.locator('.phone-home')).toBeVisible()
    }
  })
})
