// Pintu masuk Cloudflare: membungkus hasil build OpenNext dengan IP asli, cache gambar, dan cron harian.
import handler from './.open-next/worker.js'

export { DOQueueHandler, DOShardedTagCache } from './.open-next/worker.js'

const CACHED_PATHS = /^\/(_next\/image$|og\/produk\/|pwa-icon$)/

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    // x-forwarded-for bisa diisi sembarang oleh pengunjung; rate limit harus memakai IP dari Cloudflare.
    const headers = new Headers(request.headers)
    const ip = request.headers.get('cf-connecting-ip')
    if (ip) headers.set('x-forwarded-for', ip)
    const req = new Request(request, { headers })

    if (request.method !== 'GET' || !CACHED_PATHS.test(url.pathname)) return handler.fetch(req, env, ctx)

    // Format gambar bergantung pada header Accept, jadi ikut jadi kunci cache.
    const accept = request.headers.get('accept') || ''
    const format = accept.includes('image/avif') ? 'avif' : accept.includes('image/webp') ? 'webp' : 'asli'
    const keyUrl = new URL(url)
    keyUrl.searchParams.set('__format', format)
    const key = new Request(keyUrl)

    const hit = await caches.default.match(key)
    if (hit) return hit

    const response = await handler.fetch(req, env, ctx)
    if (response.status === 200) {
      const copy = new Response(response.clone().body, response)
      copy.headers.delete('set-cookie')
      copy.headers.delete('vary')
      ctx.waitUntil(caches.default.put(key, copy))
    }
    return response
  },

  async scheduled(_event, env, ctx) {
    const request = new Request('https://cron.internal/api/cron/daily', {
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    })
    const response = await handler.fetch(request, env, ctx)
    if (!response.ok) throw new Error(`cron harian gagal: ${response.status}`)
    console.log('cron harian:', await response.text())
  },
}

export default worker
