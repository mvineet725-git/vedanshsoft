import { readdirSync } from 'node:fs'
import { expect } from '@playwright/test'
import { loadEnv } from 'vite'
import { collectErrors, test } from './helpers'

const CORE_PAGES = ['/', '/societysphere', '/educationsphere', '/contact', '/pricing', '/about', '/faq', '/privacy-policy']
const OTHER_PAGES = [
  '/solutions', '/industries', '/solutions/cooperative-housing-society-software', '/solutions/school-management-software',
  '/solutions/coaching-institute-management-software', '/demo/society', '/demo/education', '/how-we-work', '/resources',
  '/articles', '/articles/digitize-housing-society-management', '/terms-of-use',
]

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

test('the public website holds no code of the admin area while that is switched off', async ({ page }) => {
  test.skip(loadEnv('production', '.').VITE_ENABLE_ADMIN === 'true', '.env.local switches it on')
  await page.goto('/admin/login')
  await expect(page.locator('h1')).toHaveText('404')
  const files = readdirSync('dist/assets')
  expect(files.length).toBeGreaterThan(20)
  expect(files.filter((name) => /admin/i.test(name))).toEqual([])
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

test('the header stays on the screen, and its demo button leads to the form', async ({ page, isMobile }) => {
  await page.goto('/')
  await page.locator('footer').scrollIntoViewIfNeeded()
  const demo = page.locator('header').getByRole('link', { name: isMobile ? 'Free Demo' : 'Request a Demo' })
  await expect(demo).toBeInViewport({ ratio: 1 })
  await demo.click()
  await expect(page).toHaveURL(/\/contact\?demo=true$/)
  await expect(page.getByRole('heading', { name: 'Request a Free Demo' })).toBeInViewport({ ratio: 1 })
})

test('a page opened from the footer starts at its top', async ({ page }) => {
  await page.goto('/')
  for (const [name, path] of [['Pricing', '/pricing'], ['About Us', '/about'], ['Pricing', '/pricing']]) {
    const link = page.locator('footer').getByRole('link', { name, exact: true })
    await link.scrollIntoViewIfNeeded()
    await link.click()
    await expect(page).toHaveURL(path)
    await expect(page.locator('h1')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  }
})

test('the mobile menu works in the middle of a page', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only')
  await page.goto('/')
  await page.locator('.process-steps').scrollIntoViewIfNeeded()
  const position = await page.evaluate(() => window.scrollY)
  expect(position).toBeGreaterThan(2000)

  const menu = page.locator('.site-nav')
  await expect(menu).toBeHidden() // also for the keyboard and screen readers
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(menu.getByRole('link', { name: 'Home' })).toBeInViewport({ ratio: 1 })
  await expect(menu.getByRole('link', { name: 'Request a Demo' })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe('hidden') // the page behind stands still

  await page.getByRole('button', { name: 'Close menu' }).click()
  await expect(menu).toBeHidden()
  expect(await page.evaluate(() => window.scrollY)).toBe(position)
})

test('tapping a city on a phone shows its answer on the screen', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only')
  await page.goto('/')
  for (const city of ['Mumbai', 'Kochi']) { // the first one and the last one, which has to be swiped to
    await page.locator('.city-chip', { hasText: city }).click()
    await expect(page.locator('.city-detail h3')).toContainText(city)
    await expect(page.locator('.city-detail h3')).toBeInViewport({ ratio: 1 })
  }
})

test('the home page shows real screens, labelled as demo data', async ({ page }) => {
  await page.goto('/')
  const images = page.locator('.explore-scenario-card img')
  await expect(images).toHaveCount(4)
  for (const img of await images.all()) {
    await expect(img).toHaveAttribute('loading', 'lazy')
    await expect(img).toHaveAttribute('alt', /with demo data$/)
    await img.scrollIntoViewIfNeeded()
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(720)
  }
  await expect(page.locator('.explore-scenario-note')).toContainText('No customer data is shown')
})

for (const path of [...CORE_PAGES, ...OTHER_PAGES]) {
  test(`${path} fits on phones, tablets and laptops, and its headings leave out no level`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'sets its own widths')
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible() // most pages load their content after the start
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 360, 390, 768, 1100]) {
      await page.setViewportSize({ width, height: 900 })
      // The page does not scroll sideways, so whatever is past the right edge cannot be reached.
      const cutOff = () => page.locator('main *').evaluateAll((elements) => elements.filter((element) => {
        const box = element.getBoundingClientRect()
        if (box.width < 2 || box.right <= document.documentElement.clientWidth + 1 || element.closest('svg')) return false
        for (let parent = element.parentElement; parent && parent.tagName !== 'MAIN'; parent = parent.parentElement) {
          if (/auto|scroll/.test(getComputedStyle(parent).overflowX)) return false // meant to be swiped, like a table
        }
        return true
      }).map((element) => `${element.tagName.toLowerCase()}.${element.className}`))
      await expect.poll(cutOff, `cut off at ${width}px`).toEqual([])
    }
    // Screen readers go from heading to heading, so an h4 never comes right after an h2.
    await expect(page.locator('.enquiry-form-placeholder')).toHaveCount(0) // the form brings its own headings
    const levels = await page.locator('h1, h2, h3, h4, h5, h6').evaluateAll((all) => all.map((heading) => Number(heading.tagName[1])))
    expect(levels.filter((level, i) => level > (levels[i - 1] ?? 0) + 1), `heading levels ${levels.join(' ')}`).toEqual([])
  })
}

test('the search field uses the font of the site and lights up when it is selected', async ({ page }) => {
  await page.goto('/faq')
  const field = page.getByPlaceholder('Search FAQs…')
  expect(await field.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('Inter Variable')
  const border = () => page.locator('.city-search-wrap').evaluate((element) => getComputedStyle(element).borderColor)
  const before = await border()
  await field.focus()
  await expect.poll(border).not.toBe(before)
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
