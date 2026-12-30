import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for (const width of [1366, 390]) {
  test('landing page and keyboard controls at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 })
    for (const route of ['/', '/projects/', '/games/chess/', '/games/vector-storm/']) {
      await page.goto(route)
      await page.locator(route.startsWith('/games/') ? '.game' : '.system').waitFor()
      await page.evaluate(() => document.fonts.ready)
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(
        violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        route,
      ).toEqual([])
    }
    const frame = page.locator('.front')
    await expect(frame.getByRole('meter')).toHaveAttribute('aria-valuenow', '100')
  })
}
test('keyboard can move a piece and leave the chessboard', async ({ page, browserName }) => {
  await page.goto('/games/chess/')
  const square = page.locator('[data-square=e2]')
  await square.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-square=e4]')).toHaveAttribute('aria-label', 'e4 White pawn')
  // macOS WebKit uses Option-Tab for native push buttons.
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
  )
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused()
})
