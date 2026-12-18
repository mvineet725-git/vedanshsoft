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

test('pricing page shows no prices, only quotes, and preselects the product for a quote', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.locator('main')).not.toContainText('₹')
  await expect(page.locator('.pricing-plan.tone-society')).toContainText('Custom Quote')
  await expect(page.locator('.pricing-plan.tone-education')).toContainText('Based on your requirements')
  await expect(page.locator('.pricing-plan').first()).toContainText('Setup and training included')
  await page.getByRole('link', { name: 'Get Your EducationSphere Quote' }).click()
  await expect(page).toHaveURL(/\/pricing\?product=education#quote$/)
  await expect(page.locator('.ms-option-card.is-selected')).toContainText('EducationSphere')
})

test('product page says pricing is quoted on requirements', async ({ page }) => {
  await page.goto('/societysphere')
  await expect(page.locator('.product-hero-price')).toHaveText('Pricing quoted on your requirements · setup and training included')
  await expect(page.locator('main')).not.toContainText('₹')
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

test('demo booking links open the Google Calendar booking page', async ({ page }) => {
  const booking = 'https://calendar.app.google/4kXPcC5JfvinYgqFA'
  await page.goto('/contact')
  await expect(page.locator(`.contact-channel[href="${booking}"]`)).toContainText('Book a Demo Time')
  await page.goto('/educationsphere')
  const productLink = page.locator(`.product-contact-card a[href="${booking}"]`)
  await expect(productLink).toHaveText('Book a demo time online')
  await expect(productLink).toHaveAttribute('target', '_blank')
})

test('footer and contact page link to the SocietySphere social accounts', async ({ page }) => {
  const urls = [
    'https://www.instagram.com/societysphere_india/',
    'https://www.facebook.com/profile.php?id=61597128706427',
    'https://www.youtube.com/@societysphere_india',
  ]
  await page.goto('/contact')
  for (const scope of ['.social-links-footer', '.social-links-contact']) {
    const box = page.locator(scope)
    await expect(box).toContainText('Follow SocietySphere')
    await expect(box.locator('a')).toHaveCount(3)
    for (const url of urls) {
      await expect(box.locator(`a[href="${url}"]`)).toHaveAttribute('target', '_blank')
    }
  }
})

test('product pages show real screens, labelled as demo data, and SocietySphere links its YouTube demos', async ({ page, request }) => {
  for (const [path, school] of [['/societysphere', 'Green Valley Residency'], ['/educationsphere', 'Riverdale Public School']]) {
    await page.goto(path)
    const section = page.locator('#screens')
    await expect(section).toContainText(`${school}, a fictional demo`)
    await expect(section).toContainText('No customer data is shown')
    const images = section.locator('.product-screen img')
    await expect(images).toHaveCount(6)
    for (const img of await images.all()) {
      await expect(img).toHaveAttribute('loading', 'lazy')
      await expect(img).toHaveAttribute('alt', /with demo data$/)
      await img.scrollIntoViewIfNeeded()
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(720)
    }
    for (const link of await section.locator('.product-screen a').all()) {
      const response = await request.get((await link.getAttribute('href'))!)
      expect(response.status()).toBe(200)
      expect(response.headers()['content-type']).toContain('image/webp')
    }
  }
  const videos = page.locator('#screens .product-screens-videos')
  await expect(videos).toHaveCount(0)
  await page.goto('/societysphere')
  const videoLinks = page.locator('#screens .product-screens-videos a')
  await expect(videoLinks).toHaveCount(4)
  for (const link of await videoLinks.all()) {
    await expect(link).toHaveAttribute('href', /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/)
    await expect(link).toHaveAttribute('target', '_blank')
  }
})
