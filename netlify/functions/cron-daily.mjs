// Pengganti Vercel Cron di Netlify: memanggil /api/cron/daily sekali sehari (20:17 UTC = 03:17 WIB).
export default async () => {
  const base = process.env.URL
  const secret = process.env.CRON_SECRET
  if (!base || !secret) return new Response('URL/CRON_SECRET belum diatur', { status: 500 })
  const res = await fetch(`${base}/api/cron/daily`, { headers: { authorization: `Bearer ${secret}` } })
  return new Response(`cron daily: ${res.status}`, { status: res.ok ? 200 : 502 })
}

export const config = { schedule: '17 20 * * *' }
