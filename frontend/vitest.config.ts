import { defineConfig } from 'vitest/config'

// Vercel runs the tests before every release, next to the settings of the live site. The tests must not
// see those, or one of them could reach the real database or mailbox.
for (const name of Object.keys(process.env)) {
  if (/^(SQLSERVER|JWT|GMAIL|SMTP|INQUIRY|RETENTION|VITE)_/.test(name)) delete process.env[name]
}

// Unit tests: src/**/*.test.ts and api-tests/ (kept out of api/, where every file becomes a
// Vercel Function). Browser tests live in e2e/ and run with Playwright instead.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'api-tests/**/*.test.ts'],
    environment: 'node',
    // Tests that start a real SQL Server connection or hash many passwords need longer than 5 seconds.
    testTimeout: 30_000,
  },
})
