// Any script Nuxt still writes in the page, except the structured data.
const NUXT_SCRIPT = /<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g

/** Pages without Vue only load the light script, so the policy can refuse every inline script. */
export default defineNitroPlugin((nitroApp) => {
  const script = String(useRuntimeConfig().wsmLightScript ?? '')
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    if (!script || !getRouteRules(event).noScripts) return
    for (const part of ['head', 'bodyPrepend', 'body', 'bodyAppend'] as const) {
      html[part] = html[part].map((code) => code.replace(NUXT_SCRIPT, ''))
    }
    html.head.push(`<script type="module" src="${script}"></script>`)
  })
})
