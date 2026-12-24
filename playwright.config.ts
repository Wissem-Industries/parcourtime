import { defineConfig } from '@playwright/test'

const baseURL = 'http://localhost:4173'

// Runs against the production build: `bun run build` first.
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    // CI and sandboxes provide their own Chromium.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: 'bun .output/server/index.mjs',
    url: `${baseURL}/health`,
    reuseExistingServer: !process.env.CI,
    // The visits of the tests must never reach the real counter.
    env: { PORT: '4173', NUXT_PUBLIC_PLAUSIBLE_API_HOST: 'http://127.0.0.1:9' },
  },
})
