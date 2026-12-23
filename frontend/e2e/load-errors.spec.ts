import { expect, type Page } from '@playwright/test'
import { test } from './helpers'

/**
 * Makes a built file fail, as after a deployment that replaced it: on the first page load only, or
 * on every load. Returns the number of page loads so far.
 */
async function failFile(page: Page, name: string, when: 'first load' | 'always') {
  let loads = 0
  page.on('request', (request) => {
    if (request.isNavigationRequest()) loads++
  })
  await page.route(`**/assets/${name}-*.js`, (route) => {
    if (when === 'first load' && loads > 1) return route.continue()
    // Vercel answers a missing file with the site's HTML page.
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>x</title>' })
  })
  return () => loads
}

test('a page whose files were replaced by a deployment recovers by itself', async ({ page }) => {
  const loads = await failFile(page, 'AboutPage', 'first load')
  await page.goto('/about')
  await expect(page.locator('footer')).toBeVisible()
  await expect(page.getByText('This page did not load')).toHaveCount(0)
  expect(loads()).toBe(2)
})

test('a page that keeps failing shows a message, not a blank page or a reload loop', async ({ page }) => {
  const loads = await failFile(page, 'AboutPage', 'always')
  await page.goto('/about')
  await expect.poll(loads).toBe(2)
  await expect(page.getByRole('button', { name: 'Reload the page' })).toBeVisible()
  await page.waitForTimeout(1500)
  expect(loads()).toBe(2)

  await page.getByRole('link', { name: 'Back to Home' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.locator('footer')).toBeVisible()
})

test('when only the inquiry form fails, the page stays and offers other ways to reach us', async ({ page }) => {
  await failFile(page, 'MultiStepEnquiryForm', 'always')
  await page.goto('/contact')
  const error = page.locator('.enquiry-form-error')
  await expect(error).toContainText('The inquiry form did not load')
  await expect(error.getByRole('link', { name: 'WhatsApp us' })).toHaveAttribute('href', /^https:\/\/wa\.me\//)
  await expect(page.locator('h1')).toHaveCount(1)
})
