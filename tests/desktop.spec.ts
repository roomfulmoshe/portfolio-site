import { test, expect, type Page } from '@playwright/test'
import { profile } from '../src/content/portfolio'
import { apps, path } from '../src/app/routes'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('shell commands, completions, history, themes, visual mode and inline links', async ({
  page,
}) => {
  await page.goto('/')
  const input = page.getByLabel('Terminal command')
  const run = async (s: string) => {
    await input.fill(s)
    await input.press('Enter')
  }
  await expect(page.locator('.term-role')).toContainText('AI Engineer')
  await run('cd projects')
  await input.fill('cat ink')
  await input.press('Tab')
  await expect(input).toHaveValue('cat inkwell.md')
  await run('cat inkwell.md | grep -i orbits')
  await expect(page.locator('.response').last()).toContainText('Gravity')
  await run('theme violet')
  await input.press('Control+r')
  await input.fill('cat ink')
  await input.press('Enter')
  await expect(input).toHaveValue('cat inkwell.md | grep -i orbits')
  await input.press('Control+c')
  await run('neofetch')
  await expect(page.locator('.response').last()).toContainText('violet')
  await run('matrix')
  await expect(page.locator('.matrix canvas')).toBeVisible()
  await input.press('Escape')
  await expect(page.locator('.matrix')).toHaveCount(0)
  await run('open ~/resume.pdf')
  await expect(page.locator('.pdf-text')).toContainText('Citibank')
  await expect(page).toHaveURL(/resume\/\?view=pdf/)
})

test('project details expand in place and every desktop app exposes all handles', async ({
  page,
}) => {
  await page.goto('/projects/')
  const cards = page.locator('.project')
  await expect(cards.first()).toBeVisible()
  for (const project of await cards.all()) {
    const summary = project.locator('summary')
    const heading = project.getByRole('heading', { level: 3 }).first()
    await summary.click()
    await expect(heading).toBeVisible()
    await summary.click()
    await expect(heading).toBeHidden()
  }
  for (const id of apps) {
    await page.goto(path(id))
    await expect(page.locator('.window.front .resize')).toHaveCount(8)
  }
  const frame = page.locator('.window.front')
  for (const edge of ['w', 'n', 'ne', 'sw']) {
    const handle = frame.locator('[data-edge=' + edge + ']')
    const box = (await handle.boundingBox())!
    const old = (await frame.boundingBox())!
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(
      x + (edge.includes('e') ? -12 : 12),
      y + (edge.includes('s') ? -12 : 12),
      { steps: 3 },
    )
    await page.mouse.up()
    const now = (await frame.boundingBox())!
    if (edge !== 'n') expect(now.width).toBeLessThan(old.width)
    if (edge !== 'w') expect(now.height).toBeLessThan(old.height)
  }
})
for (const w of [1366, 390]) {
  test(
    'in-window PDF preview, zoom, fit, download and summary at ' + w,
    async ({ page, context }) => {
      await page.setViewportSize({ width: w, height: 800 })
      await page.goto('/resume/')
      const summary = page.locator('.page-resume')
      await expect(summary).toContainText('3.83 GPA')
      await expect(summary).toContainText('3.99 GPA')
      await button(page, 'View PDF').click()
      await expect(page.locator('.pdf-text')).toContainText('Queens College')
      await expect(page.locator('.pdf-text')).toContainText('3.83/4.00')
      await expect(page.locator('.pdf-text')).toContainText('3.99/4.00')
      const sheet = page.locator('.paper canvas')
      const initial = (await sheet.boundingBox())!.width
      await button(page, 'Zoom in').click()
      await expect.poll(async () => (await sheet.boundingBox())?.width).toBeGreaterThan(initial)
      await button(page, 'Fit width').click()
      await expect.poll(async () => (await sheet.boundingBox())?.width).toBeCloseTo(initial, 0)
      await expect(page.locator('.pdf-footer')).toHaveText('Page 1 of 1')
      await expect(page).toHaveURL(/resume\/$/)
      expect(context.pages()).toHaveLength(1)
      const download = page.waitForEvent('download')
      await page.getByRole('link', { name: 'Download PDF' }).click()
      expect((await download).suggestedFilename()).toBe(profile.pdf.slice(1))
      await button(page, 'Back to résumé').click()
      await expect(button(page, 'View PDF')).toBeVisible()
    },
  )
}
test('phone hides Terminal everywhere and has a working mail draft without sending', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/terminal/')
  await expect(page.locator('.phone-home')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Terminal' })).toHaveCount(0)
  await button(page, 'Search').click()
  await page.getByLabel('Search apps and games').fill('terminal')
  await expect(page.getByText('No matching apps')).toBeVisible()
  await button(page, 'Cancel').click()
  const email = page.getByRole('link', { name: 'Email', exact: true })
  await email.click()
  await expect(page.getByLabel('Email address')).toHaveValue(profile.email)
  await page.getByLabel('Subject').fill('AI & design')
  await page.getByLabel('Message', { exact: true }).fill('Hello, Moshe!')
  await expect(page.getByRole('link', { name: 'Mail app' })).toHaveAttribute(
    'href',
    'mailto:' + profile.email + '?subject=AI%20%26%20design&body=Hello%2C%20Moshe!',
  )
  for (const [name, hostname, titleKey] of [
    ['Gmail', 'mail.google.com', 'su'],
    ['Outlook', 'outlook.live.com', 'subject'],
  ]) {
    const action = page.getByRole('link', { name, exact: true })
    const url = new URL((await action.getAttribute('href'))!)
    expect(url.hostname).toBe(hostname)
    expect(url.searchParams.get('to')).toBe(profile.email)
    expect(url.searchParams.get(titleKey)).toBe('AI & design')
    expect(url.searchParams.get('body')).toBe('Hello, Moshe!')
    // Exercise the new tab without passing a draft to a mail provider.
    await page
      .context()
      .route('https://' + hostname + '/**', (route) =>
        route.fulfill({ contentType: 'text/plain', body: 'Draft opened' }),
      )
    const [tab] = await Promise.all([page.waitForEvent('popup'), action.click()])
    await expect(tab.locator('body')).toContainText('Draft opened')
    await tab.close()
  }
  await button(page, 'Copy draft').click()
  await expect(page.getByRole('status')).toContainText(/Draft copied|Select the draft/)
  await button(page, 'Copy email').click()
  await expect(page.locator('.copy-status')).toBeVisible()
  await button(page, 'Home').click()
  await email.click()
  await expect(page.getByLabel('Subject')).toHaveValue('AI & design')
})
test('Stockfish Lite loads on demand and starts as White at maximum strength', async ({ page }) => {
  const engines: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/engines/')) engines.push(request.url())
  })
  await page.goto('/games/')
  await expect(page.locator('.arcade')).toBeVisible()
  expect(engines).toHaveLength(0)
  await page.goto('/games/chess/')
  await button(page, 'New game').click()
  const opponent = page.getByLabel('Opponent')
  await expect(opponent.locator('option')).toHaveText(['Two players', 'Computer'])
  await expect(opponent).toHaveValue('Stockfish')
  await expect(page.getByLabel('Target Elo')).toHaveValue('1800')
  await opponent.selectOption('Local')
  await expect(page.getByLabel('Target Elo')).toHaveCount(0)
  await opponent.selectOption({ label: 'Computer' })
  for (const [name, value] of [
    ['Low', '1320'],
    ['Medium', '1800'],
    ['Extra high', '2800'],
  ]) {
    await button(page, name).click()
    await expect(page.getByLabel('Target Elo')).toHaveValue(value)
    await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true')
  }
  await button(page, 'Max').click()
  await expect(page.getByLabel('Target Elo')).toHaveAttribute('aria-valuetext', 'Max, no limit')
  await page.getByLabel('Play as').selectOption('b')
  await button(page, 'Start game').click()
  await expect(page.getByText('Black to move')).toBeVisible({ timeout: 14000 })
  await expect(page.locator('.move-list span')).toHaveCount(1)
  expect(engines.some((url) => url.endsWith('stockfish-19-lite-single.js'))).toBe(true)
})

test('2048 animates both source tiles before revealing a merge and respects reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    const grid = Array(16).fill(null)
    grid[12] = { id: 1, value: 2 }
    grid[14] = { id: 2, value: 2 }
    const now = {
      grid,
      seed: 1280,
      score: 0,
      serial: 2,
      won: false,
      keep: false,
      over: false,
      turns: 0,
    }
    localStorage.setItem('moshe.v2.tiles.free', JSON.stringify({ run: { now, past: [] } }))
    // This seed spawns on square 10 and merges on 15, far from the board origin.
    document.addEventListener('animationstart', (e) => {
      if (
        (e.animationName === 'appearTile' || e.animationName === 'joinTile') &&
        !document.body.dataset.animations?.includes(e.animationName)
      ) {
        const index = e.animationName === 'appearTile' ? 10 : 15
        const slot = document.querySelectorAll('.tiles-board i')[index].getBoundingClientRect()
        const tile = (e.target as HTMLElement).getBoundingClientRect()
        const drift = Math.max(
          Math.abs(tile.x - slot.x),
          Math.abs(tile.y - slot.y),
          Math.abs(tile.width - slot.width),
        )
        if (drift > 1) document.body.dataset.drift = String(drift)
      }
      if (['glide', 'joinTile', 'appearTile'].includes(e.animationName)) {
        document.body.dataset.animations =
          (document.body.dataset.animations ?? '') + ' ' + e.animationName
      }
    })
  })
  await page.goto('/games/2048/')
  await expect(page.locator('.tile')).toHaveCount(2)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('body')).toHaveAttribute('data-animations', /glide glide .*joinTile/)
  await expect(page.locator('.incoming, .spawned')).toHaveCount(0)
  await expect(page.locator('body')).not.toHaveAttribute('data-drift')
  await expect(page.locator('body')).toHaveAttribute('data-animations', /appearTile/)
  await expect(page.locator('.tile[data-value="4"]').first()).toBeVisible()
  for (const key of ['ArrowUp', 'ArrowLeft', 'ArrowDown']) await page.keyboard.press(key)
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem('moshe.v2.tiles.free')!).run.now.turns),
    )
    .toBe(4)
  await expect(page.locator('.spawned')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.system')).toHaveClass(/reduce/)
  for (let i = 0; i < 4; i++) await button(page, 'Undo').click()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.tile[data-value="4"]').first()).toBeVisible()
  await expect(page.locator('.incoming,.merged,.spawned')).toHaveCount(0)
})

test('switching to phone mode from Terminal keeps other apps mounted', async ({ page }) => {
  await page.goto('/email/')
  await page.getByLabel('Subject').fill('Keep this draft')
  await page.getByRole('link', { name: 'Terminal', exact: true }).click()
  await expect(page.getByLabel('Terminal command')).toBeFocused()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.phone-home')).toBeVisible()
  await expect(page).toHaveURL(/4491\/$/)
  await page.getByRole('link', { name: 'Email', exact: true }).click()
  await expect(page.getByLabel('Subject')).toHaveValue('Keep this draft')
})
