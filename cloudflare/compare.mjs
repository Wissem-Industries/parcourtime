// Asks the same addresses to the server of the image and to the simulator of Cloudflare, and
// refuses any difference a visitor or a search engine would see:
// bun cloudflare/compare.mjs
// Run it after cloudflare/build.mjs.
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { SITES } from './sites.mjs'

const SERVER_PORT = 4391
const { version } = await Bun.file('package.json').json()
const HEADERS = [
  'cache-control',
  'content-disposition',
  'content-security-policy',
  'content-type',
  'cross-origin-opener-policy',
  'location',
  'permissions-policy',
  'referrer-policy',
  'strict-transport-security',
  'x-content-type-options',
  'x-frame-options',
  'x-wsm-cv-version',
]
// What Cloudflare answers when the server says nothing: the browser asks again each time.
const DEFAULT_CACHE = 'public, max-age=0, must-revalidate'

const children = []
const start = (command, env = {}) => {
  const child = Bun.spawn(command, {
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', ...env },
    stdout: 'ignore',
    stderr: 'ignore',
  })
  children.push(child)
}
const until = async (url) => {
  for (let attempt = 0; attempt < 300; attempt++) {
    if ((await fetch(url).catch(() => null))?.ok) return
    await Bun.sleep(200)
  }
  throw new Error(`${url} does not answer`)
}

const type = (value = '') =>
  value.toLowerCase().replaceAll(' ', '').replace('text/javascript', 'application/javascript')
const ask = async (port, host, path, headers = {}) => {
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    headers: { host, accept: 'text/html,*/*', 'user-agent': 'wsm-build bot', ...headers },
    redirect: 'manual',
  })
  const body = Buffer.from(await response.arrayBuffer())
  return { status: response.status, headers: response.headers, body }
}

let differences = 0
const report = (site, path, what, server, cloudflare) => {
  differences++
  console.log(`${site.name} ${path} ${what}\n  server:     ${server}\n  cloudflare: ${cloudflare}`)
}

const compare = async (site, port, path, headers) => {
  const [a, b] = await Promise.all([
    ask(SERVER_PORT, site.host, path, headers),
    ask(port, site.host, path, headers),
  ])
  if (a.status !== b.status) return report(site, path, 'status', a.status, b.status)
  // The server gives few headers with a redirection: only its target matters.
  for (const name of a.status >= 300 && a.status < 400 ? ['location'] : HEADERS) {
    let left = a.headers.get(name) ?? undefined
    let right = b.headers.get(name) ?? undefined
    if (left === right) continue
    if (name === 'cache-control' && (a.status >= 400 || (!left && right === DEFAULT_CACHE)))
      continue
    if (name === 'content-type') {
      left = type(left)
      right = type(right)
      // A type the server guessed for a file whose extension says nothing.
      const guessed = left.startsWith('text/plain') && ['', 'application/gzip'].includes(right)
      if (guessed || left.split(';')[0] === right.split(';')[0]) continue
    }
    report(site, path, name, left, right)
  }
  if (a.status !== 200 || a.headers.has('content-encoding')) return
  // The images of a page have other addresses, and some pages name their host.
  const page = a.headers.get('content-type')?.startsWith('text/html')
  const content = ({ body }) =>
    page
      ? body
          .toString()
          .replaceAll(/\/(?:_ipx|_img)\/[^"\s]+/g, '/image')
          .replace('hosting:"cloudflare"', 'hosting:""')
      : body.toString('hex')
  if (content(a) !== content(b) && !site.wording?.includes(path))
    report(site, path, 'content', a.body.length, b.body.length)
}

// What a visitor sends that can change the answer.
const VISITORS = [
  { 'accept-language': 'en-GB,en;q=0.9' },
  { 'accept-language': 'de,fr;q=0.8,en;q=0.7' },
  { cookie: 'wsm_locale=en' },
  { cookie: 'wsm_locale=fr', 'accept-language': 'en' },
]

try {
  start(['bun', '.output/server/index.mjs'], {
    PORT: String(SERVER_PORT),
    NITRO_PORT: String(SERVER_PORT),
    WSM_RELEASE: `v${version}`,
    ...SITES.env,
  })
  await until(`http://127.0.0.1:${SERVER_PORT}/health`)
  for (const [index, site] of SITES.list.entries()) {
    const port = 4392 + index
    start([
      'cloudflare/node_modules/.bin/wrangler',
      'dev',
      '--config',
      `cloudflare/${site.config}`,
      '--port',
      String(port),
      '--inspector-port',
      '0',
    ])
    await until(`http://127.0.0.1:${port}/health`)
    const files = (await readdir('.output/public', { recursive: true, withFileTypes: true }))
      .filter((entry) => entry.isFile() && entry.name !== 'index.html')
      .map((entry) => join(entry.parentPath, entry.name).slice('.output/public'.length))
    const paths = [
      ...site.pages,
      ...(site.files ?? []),
      ...files.map(encodeURI),
      ...(site.compare ?? []),
    ]
    for (const path of paths) if (!site.different?.has(path)) await compare(site, port, path)
    for (const path of site.visitors ?? []) {
      for (const headers of VISITORS) await compare(site, port, path, headers)
    }
    console.log(`${site.name}: ${paths.length} addresses compared`)
  }
} finally {
  for (const child of children) child.kill()
}
if (differences) throw new Error(`${differences} difference(s)`)
