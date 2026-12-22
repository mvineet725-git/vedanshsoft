import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end smoke tests (e2e/), run against the production build served by `vite preview`.
 * Locally they use the installed Google Chrome; CI installs Playwright's Chromium.
 * Run: npm run build && npm run test:e2e
 */
const channel = process.env.CI ? undefined : 'chrome'

const WITH_API = 'with-api.spec.ts'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run preview -- --port 4173 --strictPort',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      // The site as it will be once the backend is hosted (dist-api/), for with-api.spec.ts. Vite allows one preview per mode.
      command: 'npx vite build --outDir dist-api && npm run preview -- --outDir dist-api --mode with-api --port 4174 --strictPort',
      url: 'http://localhost:4174',
      env: { VITE_ENQUIRY_API: 'true', VITE_ENABLE_ADMIN: 'true', VITE_API_BASE_URL: 'http://localhost:5280' },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
  projects: [
    { name: 'desktop', testIgnore: WITH_API, use: { ...devices['Desktop Chrome'], channel } },
    { name: 'mobile', testIgnore: WITH_API, use: { ...devices['Pixel 7'], channel } },
    {
      name: 'with-api',
      testMatch: WITH_API,
      use: { ...devices['Desktop Chrome'], channel, baseURL: 'http://localhost:4174' },
    },
  ],
})
