// Buat tagihan QRIS traktir lalu pindah ke halaman pembayarannya. Melempar Error berisi pesan untuk pembeli.
export async function startTip(amount, productId) {
  const response = await fetch('/api/traktir', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount, product_id: productId }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'Gagal menyiapkan pembayaran. Coba lagi ya.')
  if (!data.payment_url || new URL(data.payment_url).protocol !== 'https:') throw new Error('Tautan pembayaran tidak tersedia.')
  window.location.assign(data.payment_url)
}
