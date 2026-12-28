// Kartu promo di "Guru lain juga melihat" (semua halaman produk). Disimpan di settings.related_promo (JSON).
export const PROMO_SLOTS = [
  { id: 'saluran', label: 'Kartu ajakan 1 (mis. Join Saluran WA)', layout: 'compact', icon: 'wa' },
  { id: 'grup', label: 'Kartu ajakan 2 (mis. Join Grup WA)', layout: 'compact', icon: 'wa' },
  { id: 'iklan', label: 'Kartu iklan persegi 1 (mis. Presensi Siswa Pro)', layout: 'square', icon: 'star' },
  { id: 'iklan2', label: 'Kartu iklan persegi 2 (mis. Buat Soal Pro)', layout: 'square', icon: 'star' },
]

export const PROMO_DEFAULT = {
  saluran: { posisi: 0, aktif: true, judul: 'Join Saluran WA Pak Choy', sub: 'Info aplikasi & file untuk guru', url: 'https://whatsapp.com/channel/0029VbEGfOh1XquXeYnHCw2V', gambar: '', tombol: 'Gabung' },
  grup: { posisi: 1, aktif: false, judul: 'Join Grup WA Pak Choy', sub: 'Tanya jawab seputar aplikasi', url: '', gambar: '', tombol: 'Gabung' },
  iklan: { posisi: 2, aktif: false, judul: 'Presensi Siswa Pro', sub: '', url: '', gambar: '', tombol: 'Lihat' },
  iklan2: { posisi: 99, aktif: false, judul: 'Buat Soal Pro', sub: '', url: '', gambar: '', tombol: 'Lihat' },
}

export function parsePromo(raw) {
  let v = {}
  try { v = typeof raw === 'string' ? JSON.parse(raw) : raw || {} } catch { v = {} }
  const out = {}
  for (const s of PROMO_SLOTS) out[s.id] = { ...PROMO_DEFAULT[s.id], ...(v[s.id] || {}) }
  return out
}

const okUrl = (u) => /^https:\/\/[^\s]+$/i.test(String(u || '').trim())

const PANJANG = { judul: 80, sub: 120, url: 500, gambar: 500, tombol: 16 }

// Ubah sebagian kartu, mis. {"iklan":{"tombol":"Rp23.000"}}. Kartu dan kolom yang tidak disebut tetap seperti semula.
export function gabungPromo(raw, ubahan) {
  let u
  try { u = JSON.parse(ubahan) } catch { throw new Error('related_promo harus berupa JSON.') }
  const objek = (x) => x && typeof x === 'object' && !Array.isArray(x)
  if (!objek(u) || !Object.keys(u).length) throw new Error('related_promo harus berisi minimal satu kartu.')
  const hasil = parsePromo(raw)
  for (const [id, kolom] of Object.entries(u)) {
    if (!PROMO_SLOTS.some((s) => s.id === id)) throw new Error(`Kartu tidak dikenal: ${id}`)
    if (!objek(kolom)) throw new Error(`Isi kartu ${id} harus berupa objek.`)
    for (const [k, v] of Object.entries(kolom)) {
      const sah = k === 'aktif' ? typeof v === 'boolean'
        : k === 'posisi' ? Number.isInteger(v) && v >= 0 && v <= 99
          : Object.hasOwn(PANJANG, k) && typeof v === 'string' && v.trim().length <= PANJANG[k] && (!['url', 'gambar'].includes(k) || !v.trim() || okUrl(v))
      if (!sah) throw new Error(`Nilai ${id}.${k} tidak valid.`)
      hasil[id][k] = typeof v === 'string' ? v.trim() : v
    }
  }
  return JSON.stringify(hasil)
}

// posisi = jumlah produk sebelum kartu (0 = paling atas). Kalau produknya lebih sedikit, kartu ditaruh di akhir.
export function withPromo(products, promo, currentSlug = '') {
  const cards = PROMO_SLOTS.filter((s) => promo?.[s.id]?.aktif && okUrl(promo[s.id].url) && String(promo[s.id].judul || '').trim())
    .filter((s) => !(currentSlug && String(promo[s.id].url).includes(`/produk/${currentSlug}`)))
    .map((s, urut) => ({ ...promo[s.id], id: `promo-${s.id}`, _promo: true, card_layout: s.layout, icon: s.icon, _pos: Math.max(0, parseInt(promo[s.id].posisi, 10) || 0), _urut: urut }))
  if (!cards.length) return products
  cards.sort((a, b) => a._pos - b._pos || a._urut - b._urut)
  const out = []
  let c = 0
  products.forEach((p, n) => {
    while (c < cards.length && cards[c]._pos <= n) out.push(cards[c++])
    out.push(p)
  })
  return out.concat(cards.slice(c))
}
