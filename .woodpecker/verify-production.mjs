// Waits until production answers with the released version:
// bun .woodpecker/verify-production.mjs <health URL>...
// An older container that still answers does not count as a deployment.
const urls = process.argv.slice(2)
const expected = process.env.CI_COMMIT_TAG
if (!urls.length || !expected) throw new Error('A health URL and a release tag are required.')

const check = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  const { version } = await response.json()
  if (version !== expected) throw new Error(`${url} still runs ${version ?? 'an unnamed version'}`)
}

let error
for (let attempt = 0; attempt < 60; attempt++) {
  try {
    for (const url of urls) await check(url)
    process.exit(0)
  } catch (caught) {
    error = caught
  }
  await Bun.sleep(5_000)
}
throw error
