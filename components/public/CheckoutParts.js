'use client'

import { useState } from 'react'
import { formatRupiah } from '@/lib/utils'
import { MIN_ONLINE_PAYMENT } from '@/lib/pricing.mjs'

// Potongan form yang sama di popup beli dan halaman checkout.
const card = 'rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80 sm:p-4'
const input = 'mt-1 block h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100'
const label = 'text-sm font-semibold text-slate-700'
const required = <span className="text-red-500">*</span>

const PAYMENT_LOGOS = [
  ['QRIS', 'qris'], ['GoPay', 'gopay'], ['DANA', 'dana'], ['OVO', 'ovo'], ['ShopeePay', 'shopeepay'], ['LinkAja', 'linkaja'],
  ['BCA', 'bca'], ['Mandiri', 'mandiri'], ['BNI', 'bni'], ['BRI', 'bri'], ['BSI', 'bsi'], ['Permata', 'permata'],
  ['Alfamart', 'alfamart'], ['Indomaret', 'indomaret'], ['Visa', 'visa'], ['Mastercard', 'mastercard'],
]

export function BuyerFields() {
  return (
    <section className={card}>
      <p className="mb-2 text-[11px] font-bold text-slate-400">Data pembeli</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className={`${label} sm:col-span-2`}>{required} Email
          <input name="buyer_email" type="email" autoComplete="email" required maxLength={254} placeholder="nama@email.com" className={input} />
        </label>
        <label className={label}>{required} Nama
          <input name="buyer_name" autoComplete="name" required maxLength={120} placeholder="Nama lengkap" className={input} />
        </label>
        <label className={label}>{required} WhatsApp
          <input name="buyer_whatsapp" type="tel" autoComplete="tel" required pattern="[0-9+ \(\)\-]{8,25}" inputMode="tel" placeholder="08xxxxxxxxxx" className={input} />
        </label>
      </div>
    </section>
  )
}

export function OrderSummary({ checkout }) {
  const { price, total, voucher, voucherCode, editVoucherCode, applyVoucher } = checkout
  const [opened, setOpened] = useState(false)
  // Voucher yang diingat dari link/kupon langsung memperlihatkan hasilnya.
  const open = opened || voucher.status !== 'idle'

  return (
    <section className={card}>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between gap-4"><span className="text-slate-500">Subtotal</span><span>{formatRupiah(price)}</span></div>
        <div className="flex justify-between gap-4 text-emerald-700"><span>Diskon</span><span>- {formatRupiah(voucher.discount)}</span></div>
        <div className="flex justify-between gap-4 border-t border-slate-200 pt-2 text-base font-bold"><span>Total</span><span>{formatRupiah(total)}</span></div>
      </div>
      <input type="hidden" name="voucher_code" value={voucherCode} />
      {!open && (
        <button type="button" onClick={() => setOpened(true)} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-500 px-4 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-200">
          <span aria-hidden="true">%</span>Tambah voucher
        </button>
      )}
      {open && (
        <div className="mt-3 rounded-xl bg-emerald-50 p-2.5">
          <div className="flex gap-2">
            <input
              value={voucherCode}
              onChange={(e) => { setOpened(true); editVoucherCode(e.target.value) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyVoucher() } }}
              autoComplete="off"
              aria-label="Kode voucher"
              placeholder="Kode voucher"
              className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
            <button type="button" onClick={() => applyVoucher()} disabled={voucher.status === 'loading'} className="h-11 rounded-lg bg-emerald-700 px-4 text-xs font-bold text-white disabled:opacity-60">
              {voucher.status === 'loading' ? 'Cek...' : 'Pakai'}
            </button>
          </div>
          {voucher.message && (
            <p role={voucher.status === 'error' ? 'alert' : 'status'} className={`mt-1.5 text-xs font-semibold ${voucher.status === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{voucher.message}</p>
          )}
        </div>
      )}
    </section>
  )
}

export function PaymentLogos() {
  return (
    <section className={card}>
      <p className="text-xs font-semibold text-slate-500">Metode pembayaran tersedia di halaman Mayar</p>
      <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {PAYMENT_LOGOS.map(([name, file]) => (
          <div key={file} title={name} className="flex h-9 w-14 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-1">
            <img src={`/logos/${file}.svg`} alt={name} loading="lazy" className="h-full w-full object-contain" />
          </div>
        ))}
      </div>
    </section>
  )
}

export function TermsCheckbox() {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-1 text-sm text-slate-700">
      <input required type="checkbox" className="h-5 w-5 shrink-0 accent-emerald-600" />
      <span>Saya menyetujui <a href="/halaman/syarat-dan-ketentuan" target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-700 underline underline-offset-2">Syarat dan Ketentuan</a>.</span>
    </label>
  )
}

export function CheckoutSubmit({ checkout, disabled = false, className = '' }) {
  const { total, tooSmall, voucher, busy, error } = checkout
  return (
    <>
      {tooSmall && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
          Total pembayaran online minimal {formatRupiah(MIN_ONLINE_PAYMENT)}. {voucher.discount > 0 ? 'Hapus atau ganti voucher.' : 'Hubungi admin untuk produk ini.'}
        </p>
      )}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-center text-sm font-semibold text-red-700">{error}</p>}
      <button disabled={busy || tooSmall || disabled} className={`h-12 w-full rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}>
        {busy ? 'Memproses...' : total === 0 ? 'Ambil Gratis dengan Voucher' : `Beli sekarang - ${formatRupiah(total)}`}
      </button>
    </>
  )
}
