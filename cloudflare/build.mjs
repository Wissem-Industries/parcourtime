// Writes the files of the site for Cloudflare from the server that was just built and tested:
// bun cloudflare/build.mjs
// Each page is asked to that server and kept as it answered, with its headers: what Cloudflare
// serves is what the container serves. cloudflare/sites.mjs lists the pages of each site.
import { createHash } from 'node:crypto'
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, extname, join } from 'node:path'
import { SITES } from './sites.mjs'

const PORT = 4390
const PUBLIC = '.output/public'
const { version } = JSON.parse(await readFile('package.json', 'utf8'))

// Set by the connection, by Cloudflare or by the program of the site, never by a file.
const IGNORED = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'date',
  'etag',
  'keep-alive',
  'last-modified',
  'set-cookie',
  'transfer-encoding',
  'vary',
])
const server = Bun.spawn(['bun', '.output/server/index.mjs'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    NITRO_PORT: String(PORT),
    WSM_RELEASE: `v${version}`,
    // Read by the pages that name the host of the site (legal notice).
    NUXT_PUBLIC_HOSTING: 'cloudflare',
    ...SITES.env,
  },
  stdout: 'ignore',
  stderr: 'inherit',
})

const ask = async (host, path, status = 200, language = '') => {
  const response = await fetch(`http://127.0.0.1:${PORT}${path}`, {
    // Named as a robot: the visits of a build are not counted.
    headers: {
      host,
      accept: 'text/html,*/*',
      'user-agent': 'wsm-build bot',
      'accept-language': language,
    },
    redirect: 'manual',
    signal: AbortSignal.timeout(60_000),
  })
  if (response.status !== status) throw new Error(`${host}${path}: ${response.status}`)
  const headers = Object.fromEntries(
    [...response.headers].filter(([name]) => !IGNORED.has(name.toLowerCase())),
  )
  return { body: Buffer.from(await response.arrayBuffer()), headers }
}

const ready = async () => {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error('The server stopped.')
    const answer = await fetch(`http://127.0.0.1:${PORT}/health`).catch(() => null)
    if (answer?.ok) return
    await Bun.sleep(100)
  }
  throw new Error('The server did not start.')
}

const filesOf = async (dir) =>
  (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(dir.length).replaceAll('\\', '/'))

/**
 * Lines of `_headers` for one address, knowing what the rules above already give it. A header given
 * twice is joined, not replaced, so the former one is removed first.
 */
const ruleFor = (path, headers, given) => {
  const removed = Object.keys(given).filter((key) => headers[key] !== given[key])
  const added = Object.entries(headers).filter(([key, value]) => given[key] !== value)
  if (!removed.length && !added.length) return []
  return [
    path,
    ...removed.map((key) => `  ! ${key}`),
    ...added.map(([key, value]) => `  ${key}: ${value}`),
  ]
}

/** One rule by folder with the headers most of its files have, then one by exception. */
const rulesForAssets = (entries, given, prefix = '/') => {
  const folders = new Map()
  const lines = []
  for (const entry of entries) {
    const rest = entry[0].slice(prefix.length)
    if (!rest.includes('/')) {
      lines.push(...ruleFor(...entry, given))
      continue
    }
    const folder = `${prefix}${rest.split('/')[0]}/`
    folders.set(folder, [...(folders.get(folder) ?? []), entry])
  }
  for (const [folder, inside] of folders) {
    const votes = Object.groupBy(inside, ([, headers]) => JSON.stringify(headers))
    const [[, usual]] = Object.values(votes).sort((a, b) => b.length - a.length)[0]
    lines.push(...ruleFor(`${folder}*`, usual, given))
    lines.push(...rulesForAssets(inside, usual, folder))
  }
  return lines
}

const build = async ({ name, host, pages, files = [], notFound = {}, alias = {}, copies = {} }) => {
  const out = join('.output/cloudflare', name)
  await rm(out, { recursive: true, force: true })
  await cp(PUBLIC, out, { recursive: true })
  // A page kept by Nuxt at build time is asked again like the others.
  await rm(join(out, 'index.html'), { force: true })

  const write = async (path, body) => {
    await mkdir(dirname(join(out, path)), { recursive: true })
    await writeFile(join(out, path), body)
  }

  const assets = []
  for (const path of await filesOf(out)) {
    const { headers } = await ask(host, encodeURI(path))
    // Cloudflare finds the type of a file from its extension.
    const { 'content-type': _type, ...rest } = headers
    assets.push([path, rest])
  }

  // Resized images: one plain name by image, since their addresses hold signs that a file cannot.
  const images = new Map()
  const keepImages = async (html) => {
    const found = new Set(html.match(/\/_ipx\/[^"\s]+?(?=["\s]|,\s)/g) ?? [])
    for (const address of found) {
      if (images.has(address)) continue
      const { body, headers } = await ask(host, address.replaceAll('&amp;', '&'))
      const type = headers['content-type']?.split('/')[1]
      if (!type) throw new Error(`${address}: no type`)
      const hash = createHash('sha256').update(body).digest('hex').slice(0, 16)
      const path = `/_img/${hash}.${type === 'jpeg' ? 'jpg' : type}`
      await write(path, body)
      images.set(address, path)
    }
    // The longest first: an address can be the beginning of another.
    return [...found]
      .sort((a, b) => b.length - a.length)
      .reduce((text, address) => text.replaceAll(address, images.get(address)), html)
  }

  const rules = new Map()
  const keep = async (path, file, status, language) => {
    const answer = await ask(host, path, status, language)
    const html = answer.headers['content-type']?.startsWith('text/html')
    await write(file, html ? await keepImages(answer.body.toString()) : answer.body)
    // The page itself says its type to Cloudflare by its extension.
    const { 'content-type': type, ...rest } = answer.headers
    return html ? rest : { ...rest, 'content-type': type }
  }
  const pageFile = (path) => (path === '/' ? '/index.html' : `${path}.html`)
  for (const path of pages) rules.set(path, await keep(path, pageFile(path), 200))
  for (const [path, asked] of Object.entries(alias)) {
    rules.set(path, await keep(asked, pageFile(path), 200))
  }
  for (const path of files) rules.set(path, await keep(path, path, 200))
  for (const [path, asked] of Object.entries(copies)) rules.set(path, await keep(asked, path, 200))
  // The error page of each language, given by the program of the site.
  for (const [folder, language] of Object.entries(notFound)) {
    const page = `${folder}/404`
    rules.set(page, await keep(page, `${page}.html`, 404, language))
  }

  // The headers of every answer go to `/*`; the others to the address that has them.
  const answers = [...rules.values(), ...assets.map(([, headers]) => headers)]
  const common = Object.fromEntries(
    Object.entries(answers[0]).filter(([key, value]) => answers.every((h) => h[key] === value)),
  )
  const sheet = ['/*', ...Object.entries(common).map(([key, value]) => `  ${key}: ${value}`)]
  for (const [path, headers] of rules) sheet.push(...ruleFor(path, headers, common))
  if (images.size) {
    const cache = { 'cache-control': 'public, max-age=31536000, immutable' }
    sheet.push(...ruleFor('/_img/*', { ...common, ...cache }, common))
  }
  sheet.push(...rulesForAssets(assets, common))
  const count = sheet.filter((line) => line.startsWith('/')).length
  const long = sheet.find((line) => line.length > 2000)
  if (count > 100 || long) throw new Error(`${name}: _headers is over the limits of Cloudflare`)
  await writeFile(join(out, '_headers'), `${sheet.join('\n')}\n`)

  // Every local address written in a page must exist here, unless the program of the site answers.
  const written = new Set((await filesOf(out)).map((path) => path))
  const known = (path) =>
    written.has(path) || pages.includes(path) || files.includes(path) || SITES.dynamic.has(path)
  const broken = new Set()
  for (const path of written) {
    if (extname(path) !== '.html') continue
    const html = await readFile(join(out, path), 'utf8')
    const addresses = [
      ...[...html.matchAll(/\s(?:href|src|action)="(\/(?!\/)[^"#?]*)/g)].map(([, url]) => url),
      ...[...html.matchAll(/\ssrcset="([^"]+)"/gi)].flatMap(([, set]) =>
        set.split(/,\s+/).map((entry) => entry.trim().split(/\s/)[0]),
      ),
    ]
    for (const url of addresses) {
      if (url.startsWith('/') && !known(decodeURI(url))) broken.add(`${path}: ${url}`)
    }
  }
  if (broken.size) throw new Error(`${name}, missing files:\n${[...broken].join('\n')}`)
  console.log(`${name}: ${written.size} files, ${count} header rules`)
}

try {
  await ready()
  for (const site of SITES.list) await build(site)
} finally {
  server.kill()
}
