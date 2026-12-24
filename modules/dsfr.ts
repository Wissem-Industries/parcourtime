import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import type { AtRule, Plugin, Rule } from 'postcss'

const DSFR_CLASS = /\.((?:fr|ri)-[\w-]+)/g
// Written by the DSFR badge component and the light script from a type.
const BADGES = ['success', 'info', 'new', 'warning', 'error'].map((type) => `fr-badge--${type}`)

const usedClasses = async (dir: string) => {
  const files = await readdir(dir, { recursive: true })
  const sources = await Promise.all(
    files.filter((file) => file.endsWith('.vue')).map((file) => readFile(join(dir, file), 'utf8')),
  )
  const found = sources.join('\n').match(/\bfr-[\w-]+/g) ?? []
  return new Set([...found, ...BADGES, 'fr-badge', 'fr-badge--sm'])
}

/** Keeps the DSFR rules whose classes the pages use: the whole sheets weigh ten times more. */
const keepUsed = (used: Set<string>): Plugin => ({
  postcssPlugin: 'dsfr-used',
  // The site has its own, lighter files of the same font (assets/css/main.css). Done first: Vite
  // copies every file that a rule names.
  Once(root) {
    if (!root.source?.input.file?.includes('@gouvfr')) return
    root.walkAtRules('font-face', (rule) => {
      rule.remove()
    })
  },
  OnceExit(root) {
    root.walkRules((rule: Rule) => {
      const kept = rule.selectors.filter((selector) => {
        // Never set by this site: the dark theme and the right-to-left layout.
        if (/\[data-fr-theme|\[data-fr-scheme|\[dir=/.test(selector)) return false
        const required = selector.replace(/:not\([^)]*\)/g, '')
        return [...required.matchAll(DSFR_CLASS)].every(([, name = '']) => used.has(name))
      })
      if (!kept.length) rule.remove()
      else if (kept.length < rule.selectors.length) rule.selectors = kept
    })
    root.walkAtRules((rule: AtRule) => {
      if (rule.nodes && !rule.nodes.length) rule.remove()
    })
  },
})

export default defineNuxtModule({
  meta: { name: 'parcourtime-dsfr' },
  async setup(_options, nuxt) {
    if (nuxt.options.dev || nuxt.options._prepare) return
    const used = await usedClasses(nuxt.options.srcDir)
    nuxt.hook('vite:extendConfig', (config) => {
      const { css } = config
      if (!css || typeof css.postcss !== 'object') throw new Error('No PostCSS configuration')
      css.postcss.plugins = [...(css.postcss.plugins ?? []), keepUsed(used)]
    })
  },
})
