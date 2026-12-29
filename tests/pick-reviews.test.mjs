import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickReviews } from '../lib/pick-reviews.mjs'

const LONG = 'Sangat membantu pekerjaan guru setiap hari di sekolah'
const r = (id, name, comment, title, rating = 5) => ({ id, reviewer_name: name, comment, rating, product: { title } })
const ids = (rows) => pickReviews(rows).map((x) => x.id)

test('maksimal 2 per aplikasi, terpanjang dulu; PLUS dan PRO dihitung satu aplikasi', () => {
  assert.deepEqual(ids([
    r(1, 'A', LONG, 'Buat Soal PLUS · 3 Bulan'),
    r(2, 'B', `${LONG} sekali`, 'Buat Soal PRO · 6 Bulan'),
    r(3, 'C', `${LONG} dan sekolah`, 'Buat Soal PRO · 6 Bulan'),
    r(4, 'D', `${LONG}!`, 'Modul Ajar PRO · 6 Bulan'),
  ]), [3, 2, 4])
  assert.deepEqual(ids([r(1, 'A', LONG, 'Presensi Guru PLUS ✨'), r(2, 'B', `${LONG}!`, 'Presensi Siswa PRO 🚀'), r(3, 'C', `${LONG}!!`, 'Presensi Guru PRO 🚀')]), [3, 2])
})

test('komentar pendek, kosong, bernada keluhan, atau bintang rendah tidak ditampilkan', () => {
  assert.deepEqual(ids([r(1, 'A', 'Sangat membantu'), r(2, 'B', null), r(3, 'C', `${LONG}, tapi tolong ditambah mapel`), r(4, 'D', LONG, 'X', 3)]), [])
})

test('komentar sama dan penulis sama hanya sekali; anonim tidak digabung', () => {
  assert.deepEqual(ids([r(1, 'Sapawi', `${LONG} 1`, 'X'), r(2, 'Ayu', `${LONG} 1`, 'Y'), r(3, 'sapawi', LONG, 'Z')]), [1])
  assert.deepEqual(ids([r(1, 'Guru pengguna BGY', `${LONG} 1`, 'X'), r(2, 'Guru pengguna BGY', LONG, 'X')]), [1, 2])
})

import { shortProductTitle } from '../lib/pick-reviews.mjs'

test('judul produk di kartu ulasan tanpa harga', () => {
  assert.equal(shortProductTitle('Presensi Siswa PRO 🚀 Rp27.000/semester'), 'Presensi Siswa PRO 🚀')
  assert.equal(shortProductTitle('Buat Soal PRO · 6 Bulan'), 'Buat Soal PRO · 6 Bulan')
  assert.equal(shortProductTitle(null), '')
})
