import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:18931',
    headless: true,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || '/home/node/.cache/ms-playwright/chromium_headless_shell-1208/chrome-linux/headless_shell',
      args: ['--no-sandbox'],
    },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 18931 --strictPort',
    url: 'http://127.0.0.1:18931',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
