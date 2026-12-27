'use client'

import { useEffect, useRef, useState } from 'react'
import { readRememberedVoucher } from '@/lib/voucher-memory'
import { MIN_ONLINE_PAYMENT } from '@/lib/pricing.mjs'

// Voucher + kirim pesanan, dipakai popup beli dan halaman checkout.
// Total di sini hanya tampilan: harga dan voucher selalu dihitung ulang di server.
export function useCheckout({ productIds, price }) {
  const [voucherCode, setVoucherCode] = useState('')
  const [voucher, setVoucher] = useState({ status: 'idle', message: '', discount: 0 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const usedCode = useRef('')
  const requestId = useRef(0)

  const total = Math.max(0, price - voucher.discount)
  const tooSmall = total > 0 && total < MIN_ONLINE_PAYMENT

  // Kode diubah: potongan lama tidak berlaku lagi sampai kode baru dicek.
  function editVoucherCode(value) {
    requestId.current++
    usedCode.current = ''
    setVoucherCode(value.toUpperCase())
    setVoucher({ status: 'idle', message: '', discount: 0 })
  }

  async function applyVoucher(rawCode = voucherCode) {
    const code = rawCode.trim().toUpperCase()
    const id = ++requestId.current
    usedCode.current = code
    if (!code) {
      setVoucher({ status: 'error', message: 'Masukkan kode voucher terlebih dahulu.', discount: 0 })
      return
    }
    setVoucher({ status: 'loading', message: '', discount: 0 })
    let next
    try {
      const response = await fetch(`/api/voucher/validate?code=${encodeURIComponent(code)}&amount=${price}&product_ids=${productIds.join(',')}`)
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Voucher tidak dapat digunakan.')
      next = { status: 'success', message: data.message, discount: Number(data.discount || 0) }
    } catch (e) {
      next = { status: 'error', message: e.message, discount: 0 }
    }
    // Jawaban lama (nominal sudah diganti lagi) diabaikan.
    if (id === requestId.current) setVoucher(next)
  }

  // Nominal berubah: hitung ulang voucher setelah pembeli selesai mengetik.
  useEffect(() => {
    if (!usedCode.current) return
    requestId.current++
    setVoucher({ status: 'loading', message: '', discount: 0 })
    const timer = setTimeout(() => applyVoucher(usedCode.current), 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [price])

  useEffect(() => {
    const remembered = readRememberedVoucher()
    if (remembered) {
      setVoucherCode(remembered)
      applyVoucher(remembered)
    }
    // Kembali dari halaman Mayar (tombol back): tombol jangan macet di "Memproses...".
    const onPageShow = (e) => { if (e.persisted) setBusy(false) }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function submit(event, extra) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, ...extra }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Pembayaran belum dapat diproses. Silakan coba lagi.')
      if (typeof data.redirect_url === 'string' && data.redirect_url.startsWith('/') && !data.redirect_url.startsWith('//')) {
        window.location.assign(data.redirect_url)
        return
      }
      if (!data.payment_url || new URL(data.payment_url).protocol !== 'https:') throw new Error('Tautan pembayaran tidak tersedia.')
      window.location.assign(data.payment_url)
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return { price, total, tooSmall, voucher, voucherCode, editVoucherCode, applyVoucher, busy, error, setError, submit }
}
