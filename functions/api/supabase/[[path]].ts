// Cloudflare Pages Function: relays /api/supabase/* to Supabase.
const UPSTREAM = 'https://hreiomdmiqqazuxlvyep.supabase.co'
const ALLOWED = /^(rest|auth|storage|realtime|functions)\/v\d+(\/|$)/

interface Ctx {
  request: Request
  params: { path?: string | string[] }
}

const SKIP_REQ = new Set(['host', 'cf-connecting-ip', 'x-forwarded-for', 'x-real-ip', 'cookie', 'origin', 'referer'])

export const onRequest = async ({ request, params }: Ctx): Promise<Response> => {
  const raw = params.path
  const path = Array.isArray(raw) ? raw.join('/') : raw ?? ''
  if (!ALLOWED.test(path)) return new Response('Not found', { status: 404 })

  const url = new URL(request.url)
  const target = `${UPSTREAM}/${path}${url.search}`

  const headers = new Headers()
  request.headers.forEach((v, k) => {
    if (!SKIP_REQ.has(k.toLowerCase())) headers.set(k, v)
  })

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
  const res = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    redirect: 'manual',
  })

  const out = new Response(res.body, res)
  out.headers.set('cache-control', 'no-store')
  return out
}