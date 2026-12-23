import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule, importModule } from 'nuxt/kit'

const BASE = '/_light'

/**
 * The page is served without Vue (route rule `noScripts`): this module builds the small script
 * that replaces it, and `server/plugins/light.ts` adds it to the page.
 */
export default defineNuxtModule({
  meta: { name: 'parcourtime-light' },
  async setup(_options, nuxt) {
    if (nuxt.options._prepare) return

    // Not in the build directory: Nuxt empties it after the modules have run.
    const outDir = join(nuxt.options.rootDir, 'node_modules/.cache/parcourtime-light')
    await rm(outDir, { recursive: true, force: true })
    const { build } = await importModule<typeof import('vite')>('vite')
    const result = await build({
      configFile: false,
      root: nuxt.options.rootDir,
      logLevel: 'warn',
      publicDir: false,
      base: `${BASE}/`,
      resolve: { alias: { '~': nuxt.options.srcDir } },
      build: {
        outDir,
        target: 'es2022',
        modulePreload: false,
        rollupOptions: {
          input: { light: join(nuxt.options.rootDir, 'light/main.ts') },
          output: { entryFileNames: '[name]-[hash].js' },
        },
      },
    })
    const outputs = [result].flat().flatMap((bundle) => ('output' in bundle ? bundle.output : []))
    const file = outputs.find((chunk) => chunk.type === 'chunk' && chunk.isEntry)?.fileName
    if (!file) throw new Error('The light script was not built')

    nuxt.options.runtimeConfig.wsmLightScript = `${BASE}/${file}`
    nuxt.options.nitro.publicAssets ??= []
    nuxt.options.nitro.publicAssets.push({ dir: outDir, baseURL: BASE, maxAge: 31_536_000 })
  },
})
