// Publishes a release from the images that main already built and tested for this commit:
// bun .woodpecker/promote-image.mjs <image>...
// Each `sha-<commit>` image receives the version and `latest` names. Nothing is built,
// downloaded or changed: the released digest is the one main produced.
const registry = process.env.WSM_REGISTRY ?? 'https://ghcr.io'
const token = process.env.GITHUB_PACKAGES_TOKEN
const commit = process.env.CI_COMMIT_SHA
const tag = process.env.CI_COMMIT_TAG
const owner = 'wissem-industries'
const images = process.argv.slice(2)

if (!token || !commit || !tag || !images.length) {
  throw new Error('Registry credentials, commit, tag or image names are missing.')
}

const manifestTypes = [
  'application/vnd.oci.image.manifest.v1+json',
  'application/vnd.docker.distribution.manifest.v2+json',
].join(', ')

const checked = async (response, what) => {
  if (!response.ok) throw new Error(`${what}: registry returned ${response.status}`)
  return response
}

/** Reads the image of this commit and refuses it unless it declares this commit and version. */
const inspect = async (image) => {
  const repository = `${owner}/${image}`
  const scope = encodeURIComponent(`repository:${repository}:pull,push`)
  const login = await checked(
    await fetch(`${registry}/token?service=ghcr.io&scope=${scope}`, {
      headers: { Authorization: `Basic ${btoa(`WissemBad:${token}`)}` },
    }),
    `${image} sign-in`,
  )
  const headers = { Authorization: `Bearer ${(await login.json()).token}` }
  const base = `${registry}/v2/${repository}`
  const response = await checked(
    await fetch(`${base}/manifests/sha-${commit}`, {
      headers: { ...headers, Accept: manifestTypes },
    }),
    `${image} built by main for ${commit}`,
  )
  const manifest = await response.text()
  const { config } = JSON.parse(manifest)
  const details = await checked(
    await fetch(`${base}/blobs/${config.digest}`, { headers }),
    `${image} configuration`,
  )
  const labels = (await details.json()).config?.Labels ?? {}
  const revision = labels['org.opencontainers.image.revision']
  const version = labels['org.opencontainers.image.version']
  if (revision !== commit || version !== tag) {
    throw new Error(`${image} declares ${version} (${revision}), expected ${tag} (${commit})`)
  }
  return {
    image,
    base,
    headers,
    manifest,
    type: response.headers.get('content-type') ?? '',
    digest: `sha256:${new Bun.CryptoHasher('sha256').update(manifest).digest('hex')}`,
  }
}

const name = async ({ image, base, headers, manifest, type, digest }, reference) => {
  const response = await checked(
    await fetch(`${base}/manifests/${reference}`, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': type },
      body: manifest,
    }),
    `${image} ${reference}`,
  )
  const stored = response.headers.get('docker-content-digest')
  if (stored && stored !== digest) throw new Error(`${image} ${reference}: digest ${stored}`)
  console.log(`${image}:${reference} ${digest}`)
}

// Every image is checked before the first one is named: all of them are released, or none.
const ready = []
for (const image of images) ready.push(await inspect(image))
for (const image of ready) await name(image, tag)
if (!tag.includes('-')) for (const image of ready) await name(image, 'latest')
