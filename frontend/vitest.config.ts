import { defineConfig } from 'vitest/config'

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
