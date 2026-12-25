// Runs only for an address that is not a file of the site: Cloudflare serves the files by itself.
import { EVENT_PATH, relayVisit } from './analytics'

interface Env {
  ASSETS: Fetcher
  WSM_ANALYTICS_HOST: string
}

/** The error page with the status of a missing page. */
async function notFound(request: Request, env: Env, page = '/404'): Promise<Response> {
  const answer = await env.ASSETS.fetch(new URL(page, request.url))
  return new Response(request.method === 'HEAD' ? null : answer.body, {
    status: 404,
    headers: { ...Object.fromEntries(answer.headers), 'cache-control': 'no-cache' },
  })
}

export default {
  fetch(request, env) {
    if (request.method === 'POST' && new URL(request.url).pathname === EVENT_PATH) {
      return relayVisit(request, env.WSM_ANALYTICS_HOST)
    }
    return notFound(request, env)
  },
} satisfies ExportedHandler<Env>
