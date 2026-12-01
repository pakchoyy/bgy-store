'use client'

// Promo Buat Soal (sementara): kartu kecil di bawah layar, maks 2x sehari per perangkat (jeda 3 jam).
// Matikan: PROMO.aktif = false. Berhenti sendiri setelah PROMO.selesai.
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

const PROMO = {
  aktif: true,
  mulai: '2026-12-01T00:00:00+07:00',
  selesai: '2026-12-06T00:00:00+07:00', // sampai Sabtu 5 Des 23.59 WIB
  maksSehari: 2,
  jedaJam: 3,
  kampanye: 'promo-soal-des26',
  varian: [
    { judul: 'Soal ujian akhir semester belum jadi?', isi: 'Buat Soal menyusun soal, kunci jawaban, dan kisi-kisi sekaligus. Tinggal unduh PDF atau Word.', tombol: 'Coba gratis', url: 'https://www.bantuguruyuk.web.id/soal/' },
    { judul: 'Bikin soal gak sampai 10 menit', isi: 'Pilih materi, atur jumlah PG, isian, dan uraian. Kunci dan kisi-kisi ikut jadi.', tombol: 'Buat soal sekarang', url: 'https://www.bantuguruyuk.web.id/soal/' },
    { judul: 'Paket PRO Buat Soal Rp27.000', isi: 'Aktif 6 bulan, 50 kali generate. Versi gratis tetap bisa dipakai 1 kali sehari.', tombol: 'Lihat paket', url: '/produk/o3ye3a23' },
  ],
}
const KEY = 'bgy_promo_soal'
// Hanya di halaman jelajah; halaman produk, checkout, dan pesanan punya tombol sendiri di bawah layar.
const BOLEH = /^\/($|produk$|kategori(\/|$)|cari(\/|$)|halaman(\/|$))/

function hariWib() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}
function sibuk() {
  const a = document.activeElement
  if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return true
  return !!document.querySelector('[role="dialog"]:not([data-promo-soal]),[aria-modal="true"]')
}

export default function PromoSoal() {
  const pathname = usePathname() || '/'
  const [v, setV] = useState(null)
  const [on, setOn] = useState(false)
  const state = useRef(null)

  useEffect(() => {
    const now = Date.now()
    if (!PROMO.aktif || now < Date.parse(PROMO.mulai) || now >= Date.parse(PROMO.selesai) || !BOLEH.test(pathname)) return
    let s
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch { return }
    const hari = hariWib()
    if (s.klik === hari) return
    const n = s.d === hari ? (s.n || 0) : 0
    if (n >= PROMO.maksSehari || (s.last && now - s.last < PROMO.jedaJam * 3600e3)) return
    let coba = 0, timer
    const tampil = () => {
      if (sibuk()) { if (++coba < 8) timer = setTimeout(tampil, 15000); return }
      const pilihan = PROMO.varian.map((_, i) => i).filter((i) => i !== s.v)
      const idx = pilihan[Math.floor(Math.random() * pilihan.length)]
      const baru = { d: hari, n: n + 1, last: Date.now(), v: idx, klik: s.klik }
      try { localStorage.setItem(KEY, JSON.stringify(baru)) } catch {}
      state.current = baru
      setV(idx)
      requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)))
    }
    timer = setTimeout(tampil, 4000)
    return () => clearTimeout(timer)
  }, [pathname])

  useEffect(() => {
    if (v === null) return
    const onKey = (e) => { if (e.key === 'Escape') tutup() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [v])

  function tutup() {
    setOn(false)
    setTimeout(() => setV(null), 300)
  }
  function klik() {
    const s = { ...(state.current || {}), klik: hariWib() }
    try { localStorage.setItem(KEY, JSON.stringify(s)) } catch {}
    if (typeof window.gtag === 'function') window.gtag('event', 'promo_soal_click', { variant: v + 1 })
    tutup()
  }

  if (v === null) return null
  const V = PROMO.varian[v]
  const luar = /^https?:/.test(V.url)
  const sep = V.url.includes('?') ? '&' : '?'
  const href = `${V.url}${sep}utm_source=kreacy&utm_medium=popup&utm_campaign=${PROMO.kampanye}`

  return (
    <div
      role="dialog"
      aria-labelledby="promo-soal-judul"
      data-promo-soal=""
      className={`fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-sm gap-3 rounded-2xl border border-teal-500/30 bg-white p-3.5 pr-12 text-slate-800 shadow-2xl transition duration-300 motion-reduce:transition-none sm:left-auto sm:right-5 sm:mx-0 ${on ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
    >
      <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" /></svg>
      </span>
      <div className="min-w-0">
        <p id="promo-soal-judul" className="text-[15px] font-extrabold leading-snug">{V.judul}</p>
        <p className="mb-2.5 mt-1 text-[13px] leading-relaxed text-slate-600">{V.isi}</p>
        <a
          href={href}
          onClick={klik}
          {...(luar ? { target: '_blank', rel: 'noopener' } : {})}
          className="inline-flex min-h-10 items-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 px-4 text-sm font-extrabold text-white"
        >
          {V.tombol}
        </a>
      </div>
      <button type="button" onClick={tutup} aria-label="Tutup" className="absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:text-slate-600">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
      </button>
    </div>
  )
}
