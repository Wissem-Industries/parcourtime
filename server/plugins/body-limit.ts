type Serve = (options: Record<string, unknown>) => unknown

/**
 * Nitro's Bun server reads a whole request body before any route sees it, up to Bun's own limit
 * of 128 MB. The only body this site reads is a visit event: larger ones get a 413, unread.
 * Same plugin as in Wissem UI, which this site does not use.
 */
export default defineNitroPlugin(() => {
  const { Bun } = globalThis as unknown as { Bun?: { serve: Serve } }
  if (!Bun) return
  const serve = Bun.serve
  Bun.serve = (options) => serve({ maxRequestBodySize: 64 * 1024, ...options })
})
