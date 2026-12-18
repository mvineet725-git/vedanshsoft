import { expect, test } from '@playwright/test'
import { collectErrors } from './helpers'

const CORE_PAGES = ['/', '/societysphere', '/educationsphere', '/contact', '/pricing', '/about', '/faq', '/privacy-policy']

for (const path of CORE_PAGES) {
  test(`${path} renders with one H1 and one canonical, without errors`, async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(path)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.vedanshsoft.com${path}`)
    await expect(page.locator('meta[name="description"]')).toHaveCount(1)
    expect(errors).toEqual([])
  })
}

test('product demo button leads to the preselected inquiry form', async ({ page }) => {
  await page.goto('/societysphere')
  await page.getByRole('link', { name: 'Request a SocietySphere Demo' }).first().click()
  await expect(page).toHaveURL(/\/contact\?product=society&demo=true/)
  await expect(page.locator('.ms-option-card.is-selected')).toContainText('SocietySphere')
})

test('old product URL redirects and keeps the query and anchor', async ({ page }) => {
  await page.goto('/solutions/society-management?utm_source=x#faq')
  await expect(page).toHaveURL(/\/societysphere\?utm_source=x#faq$/)
})

test('pricing page shows both starting prices and preselects the product for a quote', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.locator('.pricing-plan.tone-society')).toContainText('₹10,000')
  await expect(page.locator('.pricing-plan.tone-society')).toContainText('per society per year')
  await expect(page.locator('.pricing-plan.tone-education')).toContainText('₹15,000')
  await expect(page.locator('.pricing-plan.tone-education')).toContainText('per institute per year')
  await expect(page.locator('.pricing-plan').first()).toContainText('Setup and training included')
  await page.getByRole('link', { name: 'Get an Exact EducationSphere Quote' }).click()
  await expect(page).toHaveURL(/\/pricing\?product=education#quote$/)
  await expect(page.locator('.ms-option-card.is-selected')).toContainText('EducationSphere')
})

test('product page shows its starting price', async ({ page }) => {
  await page.goto('/societysphere')
  await expect(page.locator('.product-hero-price')).toHaveText('From ₹10,000 per society per year · setup and training included')
})

test('unknown URL shows the 404 page, kept out of search', async ({ page }) => {
  await page.goto('/does-not-exist')
  await expect(page.locator('h1')).toHaveText('404')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
})

test('the font is served from this site, not Google', async ({ page }) => {
  const external: string[] = []
  page.on('request', (request) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) external.push(request.url())
  })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.fonts.check('16px "Inter Variable"'))).toBe(true)
  expect(external).toEqual([])
})

test('mobile menu opens and navigates', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only')
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.locator('.site-nav').getByRole('link', { name: 'EducationSphere' }).click()
  await expect(page).toHaveURL(/\/educationsphere$/)
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
})
