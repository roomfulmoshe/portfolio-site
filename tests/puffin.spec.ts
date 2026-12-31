import { test, expect } from '@playwright/test'

const arcadeOrder = ['Chess', '2048', 'Blackjack', 'Puffin Post', 'Vector Storm', 'Neon Cycles']

test('Desktop Arcade launches Puffin Post, scores, retries and keeps earned scarves', async ({
  page,
}) => {
  const time = new Date('2026-03-01T12:00:00Z')
  await page.clock.install({ time })
  await page.clock.pauseAt(new Date(time.getTime() + 2000))
  await page.addInitScript(() => {
    const key = 'moshe.v2.puffin.progress'
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify({ best: 0, mail: 4, scarf: 0 }))
  })
  await page.goto('/games/')
  await expect(page.locator('.arcade h2')).toHaveText(arcadeOrder)
  const launch = page.getByRole('link', { name: /Puffin Post/ })
  await expect(page.locator('.dock')).not.toContainText('Puffin Post')
  await expect(page.locator('.dock')).toContainText('Vector Storm')
  await launch.click()
  const game = page.locator('.post')
  await expect(game).toHaveAttribute('data-phase', 'ready')
  await page.keyboard.press('Space')
  for (let i = 0; i < 3; i++) {
    await page.clock.runFor(416)
    await page.keyboard.press('Space')
  }
  await page.clock.runFor(280)
  await expect(game.locator('.post-count strong')).toHaveText('1')
  await expect(game.locator('.post-count span')).toHaveText('1')
  await page.keyboard.press('p')
  await page.clock.runFor(2000)
  await expect(game).toHaveAttribute('data-phase', 'paused')
  await page.keyboard.press('Space')
  await page.clock.runFor(1800)
  await expect(game).toHaveAttribute('data-phase', 'over')
  await expect(game).toContainText('Sunshine scarf unlocked')
  await page.getByRole('button', { name: 'Sunshine scarf' }).click()
  await page.clock.resume()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Sunshine scarf' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(game.locator('.post-actions span')).toHaveText('1')
  await page.keyboard.press('ArrowUp')
  await expect(game).toHaveAttribute('data-phase', 'over')
  await page.getByRole('button', { name: 'Fly again' }).click()
  await expect(game).toHaveAttribute('data-phase', 'flying')
  await expect(game.locator('.post-count strong')).toHaveText('0')
  await page.getByRole('button', { name: 'Back to Arcade' }).click()
  await expect(launch).toBeVisible()
})
test.describe('phone flight', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'no-preference',
  })
  test('tap to fly, suspend on Home and resume in landscape', async ({ page }) => {
    await page.goto('/')
    const home = page.getByRole('navigation', { name: 'Phone apps' })
    await expect(home).toBeVisible()
    await expect(home).not.toContainText('Vector Storm')
    await home.getByRole('link', { name: 'Puffin Post' }).tap()
    const game = page.locator('.post')
    await page.getByRole('button', { name: 'Tap to fly' }).tap()
    await expect(game).toHaveAttribute('data-phase', 'flying')
    await page.getByRole('button', { name: 'Home', exact: true }).tap()
    await expect(game).toBeHidden()
    await page.getByRole('link', { name: 'Arcade', exact: true }).tap()
    await expect(page.locator('.arcade h2')).toHaveText(arcadeOrder)
    const launch = page.locator('.arcade').getByRole('link', { name: /Puffin Post/ })
    await launch.tap()
    await expect(game).toHaveAttribute('data-phase', 'paused')
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(game.locator('.post-result')).toBeInViewport({ ratio: 1 })
    await page.getByRole('button', { name: 'Resume' }).tap()
    await expect(game).toHaveAttribute('data-phase', 'flying')
    await page.getByRole('button', { name: 'Pause flight' }).tap()
    await expect(game).toHaveAttribute('data-phase', 'paused')
    await page.getByRole('button', { name: 'Back to Arcade' }).tap()
    await expect(launch).toBeVisible()
    await page
      .locator('.arcade')
      .getByRole('link', { name: /Vector Storm/ })
      .tap()
    await expect(page.getByRole('button', { name: 'Launch', exact: true })).toBeVisible()
  })
})
