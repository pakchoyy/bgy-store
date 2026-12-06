// Kartu promo di "Guru lain juga melihat" (semua halaman produk). Disimpan di settings.related_promo (JSON).
export const PROMO_SLOTS = [
  { id: 'saluran', label: 'Kartu ajakan 1 (mis. Join Saluran WA)', layout: 'compact', icon: 'wa' },
  { id: 'grup', label: 'Kartu ajakan 2 (mis. Join Grup WA)', layout: 'compact', icon: 'wa' },
  { id: 'iklan', label: 'Kartu iklan persegi (mis. Presensi Siswa Pro)', layout: 'square', icon: 'star' },
]

export const PROMO_DEFAULT = {
  saluran: { aktif: true, judul: 'Join Saluran WA Pak Choy', sub: 'Info aplikasi & file gratis untuk guru', url: 'https://whatsapp.com/channel/0029VbEGfOh1XquXeYnHCw2V', gambar: '', tombol: 'Gabung' },
  grup: { aktif: false, judul: 'Join Grup WA Guru', sub: 'Diskusi & tanya jawab sesama guru', url: '', gambar: '', tombol: 'Gabung' },
  iklan: { aktif: false, judul: 'Presensi Siswa Pro', sub: '', url: '', gambar: '', tombol: 'Lihat' },
}

export function parsePromo(raw) {
  let v = {}
  try { v = typeof raw === 'string' ? JSON.parse(raw) : raw || {} } catch { v = {} }
  const out = {}
  for (const s of PROMO_SLOTS) out[s.id] = { ...PROMO_DEFAULT[s.id], ...(v[s.id] || {}) }
  return out
}

const okUrl = (u) => /^https:\/\/[^\s]+$/i.test(String(u || '').trim())

// Sisipkan kartu ajakan sebelum produk kompak pertama, kartu iklan di akhir (mengisi slot kosong di sebelah kartu persegi).
export function withPromo(products, promo, currentSlug = '') {
  const cards = PROMO_SLOTS.filter((s) => promo?.[s.id]?.aktif && okUrl(promo[s.id].url) && String(promo[s.id].judul || '').trim())
    .filter((s) => !(currentSlug && String(promo[s.id].url).includes(`/produk/${currentSlug}`)))
    .map((s) => ({ ...promo[s.id], id: `promo-${s.id}`, _promo: true, card_layout: s.layout, icon: s.icon }))
  if (!cards.length) return products
  const ajakan = cards.filter((c) => c.card_layout === 'compact')
  const iklan = cards.filter((c) => c.card_layout !== 'compact')
  const list = [...products]
  const i = list.findIndex((p) => p.card_layout === 'compact' || p.card_layout === 'landscape')
  list.splice(i < 0 ? list.length : i, 0, ...ajakan)
  return list.concat(iklan)
}
