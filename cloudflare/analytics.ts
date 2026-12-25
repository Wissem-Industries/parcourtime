// Relays the visits sent to /_w/api/event to the self-hosted counter, with the visitor address.

export const EVENT_PATH = '/_w/api/event'
/** A visit is a few hundred bytes: a larger request is refused. */
const LIMIT = 4 * 1024

/** The body of a request, or nothing when it is over the limit. */
export async function readLimited(request: Request, limit: number): Promise<ArrayBuffer | null> {
  if (Number(request.headers.get('content-length') ?? 0) > limit) return null
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength
    if (size > limit) return null
    chunks.push(chunk)
  }
  return new Blob(chunks).arrayBuffer()
}

/** Plausible reads X-Plausible-IP first: without it, every visit would have the same address. */
export function visitorHeaders(request: Request, contentType: string): Record<string, string> {
  const ip = request.headers.get('cf-connecting-ip')
  return {
    'content-type': contentType,
    'user-agent': request.headers.get('user-agent') ?? 'unknown',
    ...(ip && { 'x-plausible-ip': ip, 'x-forwarded-for': ip }),
  }
}

export async function relayVisit(request: Request, analyticsHost: string): Promise<Response> {
  const body = await readLimited(request, LIMIT)
  if (!body) return new Response(null, { status: 413 })
  try {
    const answer = await fetch(`${analyticsHost}/api/event`, {
      method: 'POST',
      headers: visitorHeaders(request, request.headers.get('content-type') ?? 'text/plain'),
      body,
      signal: AbortSignal.timeout(10_000),
    })
    return new Response(answer.body, { status: answer.status })
  } catch (error) {
    console.warn('Analytics event not relayed', String(error))
    return new Response(null, { status: 502 })
  }
}
