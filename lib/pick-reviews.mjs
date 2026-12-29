// Ulasan yang ditampilkan: maksimal 2 per aplikasi, komentar panjang dan mendukung, yang terpanjang dulu.
// Ulasan lain tidak dihapus dan tetap dihitung di rata-rata bintang.
const MAX_PER_TOOL = 2
const MIN_LENGTH = 40
// Berisi permintaan atau keluhan: tidak dipajang.
const NOT_SUPPORTIVE = /\b(tapi|tetapi|namun|tolong|kurang|diskon|belum|error|gagal|susah|sulit)\b/i

// Produk PLUS dan PRO (juga Presensi Guru dan Siswa) memakai aplikasi yang sama.
function toolName(title) {
  const name = String(title || '').toLowerCase().split(/\s+(?:plus|pro)\b|\s+·/)[0].trim()
  return name.startsWith('presensi') ? 'presensi' : name
}

// Komentar yang sama (ulasan aplikasi disalin ke produk PLUS dan PRO) dan penulis yang sama hanya tampil sekali.
export function pickReviews(rows) {
  const seen = new Set()
  const perTool = {}
  return (rows || [])
    .map((row) => ({ row, comment: String(row.comment || '').trim() }))
    .filter(({ row, comment }) => row.rating >= 4 && comment.length >= MIN_LENGTH && !NOT_SUPPORTIVE.test(comment))
    .sort((a, b) => b.comment.length - a.comment.length)
    .filter(({ row, comment }) => {
      const commentKey = `komentar:${comment.toLowerCase().replace(/\s+/g, ' ')}`
      const name = String(row.reviewer_name || '').trim().toLowerCase()
      const nameKey = name && name !== ANON_NAME.toLowerCase() ? `nama:${name}` : null
      const tool = toolName(row.product?.title)
      if (seen.has(commentKey) || seen.has(nameKey) || (perTool[tool] || 0) >= MAX_PER_TOOL) return false
      seen.add(commentKey)
      if (nameKey) seen.add(nameKey)
      perTool[tool] = (perTool[tool] || 0) + 1
      return true
    })
    .map(({ row }) => row)
}

// Judul produk di kartu ulasan tanpa harga ("Presensi Siswa PRO 🚀 Rp27.000/semester" jadi "Presensi Siswa PRO 🚀").
export function shortProductTitle(title) {
  return String(title || '').replace(/\s*Rp\s?[\d.]+\s*\/\s*\w+/i, '').trim()
}

// Ulasan aplikasi BGY tanpa nama: tampil sebagai nama tersamar (mis. "S***i"), tetap sama untuk ulasan yang sama.
const ANON_NAME = 'Guru pengguna BGY'
const AWAL = 'ABDEFHIKLMNPRSTWY'
const AKHIR = 'aiouny'
export function maskAnonymous(review) {
  if (review?.reviewer_name !== ANON_NAME) return review
  let h = 0
  for (const ch of String(review.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return { ...review, reviewer_name: `${AWAL[h % AWAL.length]}***${AKHIR[(h >>> 8) % AKHIR.length]}` }
}
