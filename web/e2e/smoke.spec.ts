import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// The main flow a PM takes: open a project → inbox → a question → one of its citations → the viewer,
// which opens at the cited page with the span highlighted. Written against roles and test ids so it runs
// on the real dev data locally and on the fixture in CI.

// Below lg (1024px) the sidebar is a drawer and the viewer shows one pane at a time.
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024

async function openNav(page: Page) {
  if (!isMobile(page)) return
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible()
}

/** The first project whose inbox has a question citing a section or sheet. */
async function projectWithCitations(page: Page) {
  await page.goto('/')
  await page.locator('main a[href^="/p/"]').first().waitFor()
  const hrefs = await page.getByRole('main').getByRole('link').evaluateAll((links) =>
    links.map((a) => a.getAttribute('href')).filter((h): h is string => Boolean(h?.startsWith('/p/'))),
  )
  for (const href of hrefs) {
    await page.goto(`${href}/rfis`)
    await page.getByRole('status').filter({ hasText: /question/ }).first().waitFor()
    if (await page.locator('tr[data-refs]:not([data-refs="0"])').count()) return href
  }
  throw new Error('no project has a question with a resolved citation')
}

test('open project → inbox → question → citation → viewer highlight', async ({ page }) => {
  const href = await projectWithCitations(page)
  await page.goto('/')
  await page.locator(`main a[href="${href}"]`).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Model status' })).toBeVisible()

  await openNav(page)
  await page.getByRole('link', { name: /RFI inbox/ }).click()
  await expect(page.getByRole('heading', { name: 'Questions' })).toBeVisible()

  // A question that cites a spec section or sheet.
  await page.locator('tr[data-refs]:not([data-refs="0"]) [data-row-link]').first().click()
  await expect(page.getByRole('heading', { name: 'Official answer' })).toBeVisible()
  await expect(page.getByText(/Draft answer · arrives in M5/)).toBeVisible()

  await page.locator('[data-citation]').first().click()
  await expect(page).toHaveURL(/\/viewer\/[0-9a-f-]{36}\/\d+\?span=/)
  if (isMobile(page)) await page.getByRole('tab', { name: 'Text' }).click()
  await expect(page.getByTestId('page-text').locator('mark[data-hl]').first()).toBeVisible()
})

test('Cmd+K search opens a result in the viewer', async ({ page, browserName }) => {
  test.skip(isMobile(page), 'keyboard shortcut is a desktop flow')
  await page.goto('/')
  await page.getByRole('main').getByRole('link').first().click()
  await page.keyboard.press(browserName === 'webkit' ? 'Meta+k' : 'Control+k')
  const box = page.getByRole('combobox', { name: 'Search' })
  await expect(box).toBeFocused()
  await box.fill('roof drain')
  await expect(page.getByRole('option').first()).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/(viewer|rfis)\//)
})

test('the public demo shows real data only and no spend', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Public demo')).toBeVisible()
  await expect(page.getByRole('main').getByText('Synthetic', { exact: true })).toHaveCount(0)
  await page.goto('/health')
  await expect(page.getByText(/Spend figures are shown only to signed-in members/)).toBeVisible()
  await expect(page.getByText(/\$\d/)).toHaveCount(0)
})

test('later-milestone features show designed empty states, never numbers', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('main').getByRole('link').first().click()
  await expect(page.getByRole('heading', { name: 'Model status' })).toBeVisible()
  await openNav(page)
  await page.getByRole('link', { name: 'Schedule' }).click()
  await expect(page.getByRole('heading', { name: /No schedule for this project yet/ })).toBeVisible()
})

for (const path of ['/', '/health', '/login']) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([])
  })
}
