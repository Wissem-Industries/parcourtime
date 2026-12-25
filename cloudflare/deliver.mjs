// Sends the files of cloudflare/build.mjs to Cloudflare, with the token limited to these Workers:
//   bun cloudflare/deliver.mjs send      on main: keeps a version of each site, that nobody sees yet
//   bun cloudflare/deliver.mjs publish   at the release tag: opens the version of the same commit
// Nothing is built again for a release: what is published is what was tested on main.
import { SITES } from './sites.mjs'

const [action] = Bun.argv.slice(2)
const commit = process.env.CI_COMMIT_SHA
if (!['send', 'publish'].includes(action)) throw new Error('Expected send or publish')
if (!/^[0-9a-f]{40}$/.test(commit ?? '')) throw new Error('CI_COMMIT_SHA is missing')
const tag = commit.slice(0, 25)

const wrangler = async (site, ...args) => {
  const child = Bun.spawn(
    ['cloudflare/node_modules/.bin/wrangler', ...args, '--config', `cloudflare/${site.config}`],
    {
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' },
      stdout: 'pipe',
      stderr: 'inherit',
    },
  )
  const output = await new Response(child.stdout).text()
  if (await child.exited) throw new Error(`${site.name}: wrangler ${args[1]} failed\n${output}`)
  return output
}

for (const site of SITES.list) {
  if (action === 'send') {
    await wrangler(site, 'versions', 'upload', '--tag', tag, '--message', `main ${commit}`)
    console.log(`${site.name}: version ${tag} sent`)
    continue
  }
  const versions = JSON.parse(await wrangler(site, 'versions', 'list', '--json'))
  const version = versions.findLast((entry) => entry.annotations?.['workers/tag'] === tag)
  if (!version) throw new Error(`${site.name}: no version for ${commit}, main must finish first`)
  const release = process.env.CI_COMMIT_TAG ?? commit
  const target = `${version.id}@100`
  await wrangler(site, 'versions', 'deploy', target, '--message', release, '--yes')
  console.log(`${site.name}: ${release} published`)
}
