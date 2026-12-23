import { expect, type Page } from '@playwright/test'
import { VISITOR, captureWindowOpen, mockInquiryApi, openedUrls, test } from './helpers'

// Runs against a second build with the form's API and the admin area switched on
// (see playwright.config.ts). The API itself is mocked here; api-tests/ has its own tests.

const TOKEN_KEY = 'vss_admin_token'
const LEAD = {
  enquiryId: 7, enquiryReferenceNumber: 'VSS-20261222-ABCDEFGHJ', fullName: VISITOR.name, mobileNumber: '+919876543210',
  productInterestedIn: 0, enquirySource: 1, status: 1, createdAt: '2026-12-22T06:00:00Z', updatedAt: '2026-12-22T06:00:00Z',
  nextFollowUpDate: '2026-12-01T00:00:00Z', version: 3, notes: [], statusHistory: [],
}

/** Answers one API address and returns the request bodies it received. */
async function mockApi(page: Page, path: string, status: number, body: object, method = 'GET') {
  const bodies: unknown[] = []
  await page.route((url) => url.pathname === path, async (route) => {
    if (route.request().method() !== method) return route.fallback()
    bodies.push(route.request().postDataJSON())
    await route.fulfill({ status, json: body })
  })
  return bodies
}

async function signIn(page: Page, role: 'Admin' | 'Staff', mustChangePassword = false) {
  // Only on the first page load, so a test can see that the app itself removed it.
  await page.addInitScript((key) => {
    if (!sessionStorage.getItem('seeded')) localStorage.setItem(key, 'test-token')
    sessionStorage.setItem('seeded', '1')
  }, TOKEN_KEY)
  await mockApi(page, '/api/auth/me', 200, { email: 'user@test.local', displayName: 'Test User', roles: [role], mustChangePassword })
}
const savedToken = (page: Page) => page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)

async function submitForm(page: Page) {
  await page.goto('/contact?product=society&utm_source=google')
  const form = page.locator('form.ms-form').first()
  await form.getByRole('button', { name: 'Next' }).click()
  await form.getByRole('button', { name: 'Next' }).click()
  await page.fill('#fullName', VISITOR.name)
  await page.fill('#mobileNumber', '98765 43210')
  await form.getByRole('button', { name: 'Next' }).click()
  await page.check('#consentAccepted')
  await form.getByRole('button', { name: 'Send on WhatsApp' }).click()
}

test('a saved inquiry shows its reference number and is not emailed twice', async ({ page }) => {
  await captureWindowOpen(page)
  const emailed = await mockInquiryApi(page, { status: 200, body: { ok: true } })
  const saved = await mockApi(page, '/api/enquiries', 200, { enquiryReferenceNumber: LEAD.enquiryReferenceNumber }, 'POST')
  await submitForm(page)

  await expect(page.locator('.enquiry-confirmation')).toContainText(`Your reference number is ${LEAD.enquiryReferenceNumber}`)
  expect(saved).toEqual([expect.objectContaining({ mobileNumber: VISITOR.mobile, utmSource: 'google', submissionKey: expect.stringMatching(/^[0-9a-f-]{36}$/) })])
  expect(emailed).toHaveLength(0)
  expect(await openedUrls(page)).toHaveLength(1)
})

test('when the API is down the inquiry is emailed instead', async ({ page }) => {
  await captureWindowOpen(page)
  const emailed = await mockInquiryApi(page, { status: 200, body: { ok: true } })
  await page.route('**/api/enquiries', (route) => route.abort())
  await submitForm(page)

  await expect(page.locator('.enquiry-confirmation')).toContainText('We have received your inquiry')
  await expect(page.locator('.enquiry-confirmation')).not.toContainText('reference number')
  expect(emailed).toHaveLength(1)
  expect(await openedUrls(page)).toHaveLength(1)
})

test('the privacy policy says that inquiries are saved', async ({ page }) => {
  await page.goto('/privacy-policy')
  await expect(page.locator('.legal-content')).toContainText('saved in our inquiry database')
  await expect(page.locator('.legal-content')).not.toContainText('does not keep a database')
})

test('an ended session returns to sign-in, but a network problem does not sign out', async ({ page }) => {
  await signIn(page, 'Admin')
  await page.route('**/api/auth/me', (route) => route.abort(), { times: 1 })
  await mockApi(page, '/api/enquiries', 401, {})
  await page.goto('/admin/enquiries')

  await expect(page.getByRole('alert')).toContainText('The server did not answer')
  expect(await savedToken(page)).toBe('test-token')

  await page.getByRole('button', { name: 'Try Again' }).click()
  await expect(page).toHaveURL(/\/admin\/login$/)
  expect(await savedToken(page)).toBeNull()
})

test('logging out ends the session on the server too, without waiting for it', async ({ page }) => {
  await signIn(page, 'Admin')
  await mockApi(page, '/api/enquiries', 200, { items: [LEAD], totalCount: 1, page: 1, pageSize: 20, totalPages: 1 })
  const ended: string[] = []
  await page.route('**/api/auth/logout', (route) => {
    ended.push(`${route.request().method()} ${route.request().headers().authorization}`)
    return route.abort()
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/admin/enquiries')
  const signOut = page.getByRole('button', { name: 'Sign Out' })
  await expect(signOut).toBeInViewport({ ratio: 1 }) // also on a phone
  await signOut.click()

  await expect(page).toHaveURL(/\/admin\/login$/)
  expect(await savedToken(page)).toBeNull()
  await expect.poll(() => ended).toEqual(['POST Bearer test-token'])
})

test('a password from an administrator must be replaced before anything else', async ({ page }) => {
  await signIn(page, 'Staff', true)
  await mockApi(page, '/api/enquiries', 200, { items: [LEAD], totalCount: 1, page: 1, pageSize: 20, totalPages: 1 })
  const session = { token: 'own-token', expiresAt: '2026-12-22T07:00:00Z', email: 'user@test.local', displayName: 'Test User', roles: ['Staff'], mustChangePassword: false }
  const sent = await mockApi(page, '/api/auth/change-password', 200, session, 'POST')
  await page.goto('/admin/enquiries')

  await expect(page).toHaveURL(/\/admin\/change-password$/)
  await expect(page.getByText('Choose your own to continue')).toBeVisible()
  await page.getByRole('link', { name: 'Inquiries' }).click()
  await expect(page).toHaveURL(/\/admin\/change-password$/) // there is no way around it
  await page.fill('#currentPassword', 'Only-The-First-1')
  for (const field of ['#newPassword', '#confirmPassword']) await page.fill(field, 'Green-Tea-Cup-1')
  await page.getByRole('button', { name: 'Change Password' }).click()

  await expect(page.getByRole('status')).toContainText('has been changed')
  expect(sent).toEqual([{ currentPassword: 'Only-The-First-1', newPassword: 'Green-Tea-Cup-1' }])
  expect(await savedToken(page)).toBe('own-token')
  await page.getByRole('link', { name: 'Inquiries' }).click()
  await expect(page.getByRole('link', { name: LEAD.enquiryReferenceNumber })).toBeVisible()
})

test('an unknown address below /admin shows the 404 page', async ({ page }) => {
  await page.goto('/admin/no-such-page')
  await expect(page.locator('h1')).toHaveText('404')
})

test('an administrator sees how many contacts each person has seen', async ({ page }) => {
  await signIn(page, 'Admin')
  const person = (email: string, seen: object) => ({ id: email, email, displayName: 'Person', roles: ['Staff'], disabledAt: null, ...seen })
  await mockApi(page, '/api/admin/users', 200, [
    person('busy@test.local', { contactsToday: 12, contactsBusiestDay: 1234, busiestDay: '2026-12-21T00:00:00.000Z' }),
    person('new@test.local', { contactsToday: 0, contactsBusiestDay: null, busiestDay: null, temporaryPasswordUntil: '2099-12-29T20:00:00.000Z' }),
    person('late@test.local', { contactsToday: 0, contactsBusiestDay: null, busiestDay: null, temporaryPasswordUntil: '2026-12-01T20:00:00.000Z' }),
  ])
  await page.goto('/admin/users')

  const busy = page.getByRole('row', { name: /busy@test\.local/ })
  await expect(busy).toContainText('12 today')
  await expect(busy).toContainText('most: 1,234 on 21 Dec')
  await expect(busy).toContainText('Active')
  const fresh = page.getByRole('row', { name: /new@test\.local/ })
  await expect(fresh).toContainText('0 today')
  await expect(fresh).not.toContainText('most')
  await expect(fresh).toContainText('First password, until 30 Dec') // the day in India
  await expect(page.getByRole('row', { name: /late@test\.local/ })).toContainText('First password expired')
})

test('the admin pages fit on a phone, a tablet and a laptop', async ({ page }) => {
  const email = 'a.very.long.address.of.a.housing.society@example.com'
  await signIn(page, 'Admin')
  await mockApi(page, '/api/enquiries/7', 200, { ...LEAD, email })
  await mockApi(page, '/api/admin/dashboard-summary', 200, {
    totalEnquiries: 3, newEnquiries: 1, followUpsDueToday: 0, overdueFollowUps: 0, recentEnquiries: [LEAD],
    enquiriesByProduct: { SocietyManagementSoftware: 1, EducationManagementSoftware: 2 },
    enquiriesByStatus: { New: 1, FollowUpRequired: 2 },
    enquiriesBySource: { ContactPage: 1, SocietyPage: 2 },
  })
  // The page does not scroll sideways, so a card past the right edge cannot be reached.
  const rightEdge = () => page.locator('.card, .stat-card-v2')
    .evaluateAll((cards) => Math.max(...cards.map((card) => card.getBoundingClientRect().right)))

  for (const width of [390, 1024, 1366]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/admin')
    await expect(page.locator('.recharts-bar-rectangle path')).toHaveCount(2)
    expect(await rightEdge(), `dashboard at ${width}px`).toBeLessThanOrEqual(width)

    await page.goto('/admin/enquiries/7')
    await expect(page.getByText(email)).toBeVisible()
    expect(await rightEdge(), `inquiry at ${width}px`).toBeLessThanOrEqual(width)
  }
})

test('staff see neither the export nor user management', async ({ page }) => {
  await signIn(page, 'Staff')
  await mockApi(page, '/api/enquiries', 200, { items: [LEAD], totalCount: 1, page: 1, pageSize: 20, totalPages: 1 })
  await page.goto('/admin/enquiries')

  await expect(page.getByRole('link', { name: LEAD.enquiryReferenceNumber })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Export CSV' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0)
})

test('typing searches once, and a failed export is reported instead of saved', async ({ page }) => {
  await signIn(page, 'Admin')
  const searches = await mockApi(page, '/api/enquiries', 200, { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 })
  await mockApi(page, '/api/admin/enquiries/export', 500, {})
  await page.goto('/admin/enquiries')
  await expect(page.getByText('No inquiries match your filters.')).toBeVisible()
  const before = searches.length
  await page.locator('#search').pressSequentially('green park', { delay: 20 })
  await page.waitForTimeout(700)
  expect(searches.length - before).toBe(1)

  let downloads = 0
  page.on('download', () => downloads++)
  await page.getByRole('button', { name: 'Export CSV' }).click()
  await expect(page.getByRole('alert')).toContainText('Something went wrong')
  expect(downloads).toBe(0)
})

test('a follow-up date can be cleared, and a conflicting change is explained', async ({ page }) => {
  await signIn(page, 'Admin')
  await mockApi(page, '/api/enquiries/7', 200, LEAD)
  const saved = await mockApi(page, '/api/enquiries/7/follow-up', 200, { ...LEAD, nextFollowUpDate: null, version: 4 }, 'PUT')
  await mockApi(page, '/api/enquiries/7/status', 409, { message: 'This inquiry was changed by someone else.' }, 'PATCH')
  await page.goto('/admin/enquiries/7')

  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(page.getByText('Not scheduled')).toBeVisible()
  expect(saved).toEqual([{ nextFollowUpDate: null, version: 3 }])

  await page.locator('select.form-select').first().selectOption({ label: 'Qualified' })
  await expect(page.getByRole('alert')).toContainText('changed by someone else')
})
