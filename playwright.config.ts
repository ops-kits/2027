import { defineConfig } from '@playwright/test'

// Tests the static site exactly as it will be published. Uses the Chrome that is already installed.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 1,
  webServer: {
    command: 'pnpm generate && pnpm preview -l 4027',
    stdout: 'ignore',
    stderr: 'ignore',
    url: 'http://localhost:4027',
    timeout: 180_000,
  },
  use: {
    baseURL: 'http://localhost:4027',
    channel: 'chrome',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=default'] },
  },
})
