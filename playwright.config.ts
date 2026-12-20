import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 90000,
  expect: { timeout: 12000 },
  use: {
    baseURL: 'http://127.0.0.1:5183',
    launchOptions: { executablePath: process.env.TEST_CHROMIUM },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node --import tsx api/local.ts',
    env: { PORT: '5183', RAAHAT_DB: ':memory:' },
    url: 'http://127.0.0.1:5183/api/health',
    timeout: 65000,
  },
})
