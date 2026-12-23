// Writes the Dockerfile of the image with the version of package.json and the commit:
// bun .woodpecker/prepare-dockerfile.mjs <source> <destination>
// The release step refuses an image that does not declare the tag and the commit.
import { readFileSync, writeFileSync } from 'node:fs'

const [source, destination] = process.argv.slice(2)
if (!source || !destination) throw new Error('A source and a destination are required.')

const values = {
  IMAGE_VERSION: `v${JSON.parse(readFileSync('package.json', 'utf8')).version}`,
  IMAGE_REVISION: process.env.CI_COMMIT_SHA ?? 'unknown',
}

let dockerfile = readFileSync(source, 'utf8')
for (const [name, value] of Object.entries(values)) {
  const line = new RegExp(`^ARG ${name}=.*$`, 'm')
  if (!line.test(dockerfile)) throw new Error(`${source} does not declare ARG ${name}.`)
  dockerfile = dockerfile.replace(line, `ARG ${name}=${value}`)
}
writeFileSync(destination, dockerfile)
