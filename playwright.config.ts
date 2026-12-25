import { defineConfig } from '@playwright/test'

const baseURL = 'http://localhost:4173'
// The visits of the tests must never reach the real counter.
const noCounter = 'http://127.0.0.1:9'
// `WSM_TARGET=cloudflare` runs the same tests on the files of cloudflare/build.mjs.
const onCloudflare = process.env.WSM_TARGET === 'cloudflare'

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
    command: onCloudflare
      ? `cloudflare/node_modules/.bin/wrangler dev --config cloudflare/wrangler.jsonc --port 4173 --var WSM_ANALYTICS_HOST:${noCounter}`
      : 'bun .output/server/index.mjs',
    url: `${baseURL}/health`,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: '4173',
      NUXT_PUBLIC_PLAUSIBLE_API_HOST: noCounter,
      WRANGLER_SEND_METRICS: 'false',
    },
  },
})
