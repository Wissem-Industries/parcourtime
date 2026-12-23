// The release pipeline waits here for the version it has just published.
export default defineEventHandler(() => ({
  status: 'ok',
  version: process.env.WSM_RELEASE ?? 'dev',
}))
