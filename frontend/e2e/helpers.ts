import { expect, test as base, type Page } from '@playwright/test'

/** Every test also fails when the security policy in vercel.json, which the preview sends too, blocks something on the page. */
export const test = base.extend<{ securityPolicy: void }>({
  securityPolicy: [async ({ page }, runTest) => {
    const blocked: string[] = []
    await page.exposeFunction('reportBlocked', (what: string) => blocked.push(what))
    await page.addInitScript(() => {
      const { reportBlocked } = window as unknown as { reportBlocked: (what: string) => void }
      document.addEventListener('securitypolicyviolation', (event) => reportBlocked(`${event.effectiveDirective}: ${event.blockedURI}`))
    })
    await runTest()
    expect(blocked).toEqual([])
  }, { auto: true }],
})

/** Test data only: never real people or company addresses. */
export const VISITOR = {
  organization: 'Green Park Residency',
  city: 'Nagpur',
  name: 'Test Person',
  mobile: '9876543210',
  email: 'test.person@example.com',
  message: 'Need maintenance billing and notices.',
}

/** Records window.open calls instead of opening WhatsApp. */
export async function captureWindowOpen(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __opened: string[] }
    w.__opened = []
    window.open = (url?: string | URL) => {
      w.__opened.push(String(url))
      return null
    }
  })
}

export function openedUrls(page: Page) {
  return page.evaluate(() => (window as unknown as { __opened: string[] }).__opened)
}

/**
 * Answers POST /api/inquiry in the browser (vite preview has no functions, and tests must
 * never send email). Returns the request bodies it received.
 */
export async function mockInquiryApi(page: Page, response: { status: number; body: object }) {
  const bodies: Record<string, unknown>[] = []
  await page.route('**/api/inquiry', async (route) => {
    bodies.push(route.request().postDataJSON())
    await route.fulfill({ status: response.status, contentType: 'application/json', body: JSON.stringify(response.body) })
  })
  return bodies
}

/** Collects uncaught errors and console errors. */
export function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}
