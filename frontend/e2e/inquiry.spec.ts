import { expect, type Page } from '@playwright/test'
import { VISITOR, captureWindowOpen, mockInquiryApi, openedUrls, test } from './helpers'

async function fillToReview(page: Page, { consent = true, mobile = VISITOR.mobile } = {}) {
  const form = page.locator('form.ms-form').first()
  await form.getByRole('button', { name: 'Next' }).click()
  await page.fill('#organizationName', VISITOR.organization)
  await page.fill('#city', VISITOR.city)
  await form.getByRole('button', { name: 'Next' }).click()
  await page.fill('#fullName', VISITOR.name)
  await page.fill('#mobileNumber', mobile)
  await page.fill('#email', VISITOR.email)
  await form.getByRole('button', { name: 'Next' }).click()
  await page.fill('#message', VISITOR.message)
  if (consent) await page.check('#consentAccepted')
  return form
}

for (const product of [
  { param: 'society', name: 'SocietySphere', category: 'Society Management System', interest: 0 },
  { param: 'education', name: 'EducationSphere', category: 'Education Management System', interest: 1 },
]) {
  test(`${product.name} demo request reaches WhatsApp and the inbox copy`, async ({ page }) => {
    await captureWindowOpen(page)
    const posted = await mockInquiryApi(page, { status: 200, body: { ok: true } })
    await page.goto(`/contact?product=${product.param}&demo=true&utm_campaign=e2e&utm_source=google`)

    await expect(page.locator('.ms-option-card.is-selected')).toContainText(product.name)
    const form = await fillToReview(page)
    await form.getByRole('button', { name: 'Send on WhatsApp' }).click()

    await expect(page.locator('.enquiry-confirmation')).toContainText(`All done, ${VISITOR.name}!`)
    await expect(page.locator('.enquiry-confirmation')).toContainText('We have received your inquiry')

    const [whatsapp] = await openedUrls(page)
    expect(whatsapp).toContain('https://wa.me/919172476575?text=')
    const text = decodeURIComponent(new URL(whatsapp).searchParams.get('text') ?? '')
    for (const expected of [
      `Product: ${product.name}`,
      `Category: ${product.category}`,
      `Organization: ${VISITOR.organization}`,
      `City: ${VISITOR.city}`,
      `Name: ${VISITOR.name}`,
      `Mobile: ${VISITOR.mobile}`,
      `Email: ${VISITOR.email}`,
      `Requirements: ${VISITOR.message}`,
      'Campaign: e2e, source: google',
    ]) {
      expect(text).toContain(expected)
    }

    expect(posted).toHaveLength(1)
    expect(posted[0]).toMatchObject({
      productInterestedIn: product.interest,
      fullName: VISITOR.name,
      mobileNumber: VISITOR.mobile,
      email: VISITOR.email,
      consentAccepted: true,
      websiteUrl: '',
      campaign: 'e2e, source: google',
    })

    const mailto = await page.getByRole('link', { name: 'Send by Email' }).getAttribute('href')
    expect(decodeURIComponent(mailto ?? '')).toContain(`subject=${product.name} demo inquiry from ${VISITOR.name}`)
  })
}

test('when the inbox copy fails, WhatsApp still opens and the visitor is asked to press Send', async ({ page }) => {
  await captureWindowOpen(page)
  await mockInquiryApi(page, { status: 503, body: { ok: false, error: 'not_configured' } })
  await page.goto('/contact?product=society')
  const form = await fillToReview(page)
  await form.getByRole('button', { name: 'Send on WhatsApp' }).click()

  await expect(page.locator('.enquiry-confirmation')).toContainText(`Almost done, ${VISITOR.name}!`)
  await expect(page.locator('.enquiry-confirmation')).toContainText('Just press Send')
  expect(await openedUrls(page)).toHaveLength(1)
})

test('the example phone format and long ad tracking text still reach the inbox', async ({ page }) => {
  await captureWindowOpen(page)
  const posted = await mockInquiryApi(page, { status: 200, body: { ok: true } })
  await page.goto(`/contact?product=society&utm_campaign=${'c'.repeat(300)}`)
  const form = await fillToReview(page, { mobile: '98765 43210' })
  await form.getByRole('button', { name: 'Send on WhatsApp' }).click()

  await expect(page.locator('.enquiry-confirmation')).toContainText(`All done, ${VISITOR.name}!`)
  expect(posted).toHaveLength(1)
  expect(posted[0]).toMatchObject({ mobileNumber: VISITOR.mobile, campaign: 'c'.repeat(200) })
})

test('invalid contact details are rejected with clear messages', async ({ page }) => {
  await page.goto('/contact?product=society')
  const form = page.locator('form.ms-form').first()
  await form.getByRole('button', { name: 'Next' }).click()
  await form.getByRole('button', { name: 'Next' }).click()
  await form.getByRole('button', { name: 'Next' }).click()
  await expect(form).toContainText('Please enter your full name.')
  await expect(form).toContainText('Mobile number is required.')

  await page.fill('#fullName', VISITOR.name)
  await page.fill('#mobileNumber', '12345')
  await page.fill('#email', 'not-an-email')
  await form.getByRole('button', { name: 'Next' }).click()
  await expect(form).toContainText('Enter a valid 10-digit Indian mobile number')
  await expect(form).toContainText('Enter a valid email address.')
})

test('without consent nothing is sent', async ({ page }) => {
  await captureWindowOpen(page)
  const posted = await mockInquiryApi(page, { status: 200, body: { ok: true } })
  await page.goto('/contact?product=education')
  const form = await fillToReview(page, { consent: false })
  await form.getByRole('button', { name: 'Send on WhatsApp' }).click()

  await expect(form).toContainText('You must accept the privacy policy to continue.')
  await expect(page.locator('#consentAccepted')).toBeFocused()
  expect(await openedUrls(page)).toHaveLength(0)
  expect(posted).toHaveLength(0)
})

test('text that is too long, for example from a link, is explained and can be corrected', async ({ page }) => {
  await page.goto(`/contact?product=society&city=${'c'.repeat(120)}`)
  const form = page.locator('form.ms-form').first()
  await form.getByRole('button', { name: 'Next' }).click()
  await form.getByRole('button', { name: 'Next' }).click()
  await expect(form).toContainText('Please shorten this to 100 characters or fewer.')
  await page.fill('#city', VISITOR.city)
  await form.getByRole('button', { name: 'Next' }).click()
  await expect(page.locator('#fullName')).toBeVisible()
})
