// Any script Nuxt still writes in the page, except the structured data.
const NUXT_SCRIPT = /<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g

/**
 * No page has Vue, so the policy can refuse every inline script: the calendar only loads the light
 * script, and the error page none.
 */
export default defineNitroPlugin((nitroApp) => {
  const script = String(useRuntimeConfig().wsmLightScript ?? '')
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    if (!script) return
    for (const part of ['head', 'bodyPrepend', 'body', 'bodyAppend'] as const) {
      html[part] = html[part].map((code) => code.replace(NUXT_SCRIPT, ''))
    }
    if (event.path.startsWith('/__nuxt_error')) return
    html.head.push(`<script type="module" src="${script}"></script>`)
  })
})
