import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gabungPromo } from '../lib/related-promo.js'

const lama = JSON.stringify({
  saluran: { aktif: true, posisi: 0, judul: 'Saluran', sub: 'a', url: 'https://wa.me/x', gambar: '', tombol: 'Gabung' },
  iklan: { aktif: true, posisi: 2, judul: 'PRO', sub: 'b', url: 'https://a.id/p', gambar: 'https://a.id/v2.png', tombol: 'Rp27.000' },
})

test('hanya kolom yang dikirim yang berubah', () => {
  const awal = JSON.parse(gabungPromo(lama, '{"iklan":{"tombol":"Rp27.000"}}'))
  const baru = JSON.parse(gabungPromo(lama, '{"iklan":{"tombol":"Rp23.000","gambar":"https://a.id/v3.webp"}}'))
  assert.deepEqual(baru, { ...awal, iklan: { ...awal.iklan, tombol: 'Rp23.000', gambar: 'https://a.id/v3.webp' } })
  assert.equal(baru.saluran.judul, 'Saluran')
  assert.equal(baru.iklan.judul, 'PRO')
})

test('kiriman yang salah ditolak', () => {
  for (const x of ['bukan json', '{}', '[]', '{"lain":{}}', '{"iklan":"x"}', '{"iklan":{"toString":"x"}}', '{"iklan":{"url":"javascript:alert(1)"}}',
    '{"iklan":{"posisi":100}}', '{"iklan":{"aktif":"true"}}', '{"iklan":{"tombol":"lebih dari enam belas huruf"}}']) {
    assert.throws(() => gabungPromo(lama, x), Error, x)
  }
})
