'use client';
import { useState, useEffect } from 'react';
import DownloadModal from './DownloadModal';
import BuyModal from './BuyModal';
import StickyBuyBar from './StickyBuyBar';
import { addCartItem } from '@/lib/cart';
import { isFlexiblePrice } from '@/lib/pricing.mjs';

const TIP_CHIPS = [5000, 10000, 25000];
const MIN_TIP = 1000;
const rp = (v) => `Rp${Number(v || 0).toLocaleString('id-ID')}`;

export default function ProductActions({ product, settings, waUrl }) {
  const [open, setOpen] = useState(false);
  const [cartMessage, setCartMessage] = useState('');
  const [tip, setTip] = useState(0);
  const [tipBusy, setTipBusy] = useState(false);
  const [tipError, setTipError] = useState('');
  const soldOut = product.stock_type === 'limited' && product.stock_qty <= 0;
  const isFree = product.type === 'free';
  // Nominal pilihan: beli langsung saja (keranjang memakai harga tetap).
  const canCart = !isFree && !soldOut && !isFlexiblePrice(product);
  const payTip = async () => {
    setTipBusy(true);
    setTipError('');
    try {
      const response = await fetch('/api/traktir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: tip, product_id: product.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Gagal menyiapkan pembayaran. Coba lagi ya.');
      if (!data.payment_url || new URL(data.payment_url).protocol !== 'https:') throw new Error('Tautan pembayaran tidak tersedia.');
      window.location.assign(data.payment_url);
    } catch (e) {
      setTipError(e.message);
      setTipBusy(false);
    }
  };
  const pwyw = isFree && !!product.pay_what_you_want;
  // Kembali dari halaman QRIS (tombol back): tombol jangan macet di "Menyiapkan QRIS".
  useEffect(() => {
    const onShow = (e) => { if (e.persisted) setTipBusy(false); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  const paying = pwyw && tip >= MIN_TIP;
  const openOrder = () => {
    if (soldOut) return;
    if (paying) payTip();
    else setOpen(true);
  };
  const addToCart = () => {
    if (!canCart) return;
    addCartItem(product);
    setCartMessage('Produk masuk keranjang.');
  };
  return <>
    {pwyw && !soldOut && (
      <div className="mb-3 rounded-[20px] border border-gray-200 bg-white p-3">
        <label htmlFor="bayar-seikhlasnya" className="flex items-baseline justify-between gap-2 text-sm font-semibold text-gray-800">
          <span className="text-balance">Bayar seikhlasnya <span className="ml-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Opsional</span></span>
          <span className="shrink-0 whitespace-nowrap text-xs font-medium text-gray-500">Saran {rp(5000)}</span>
        </label>
        <span className="mt-2 flex h-11 items-center rounded-lg border border-gray-300 bg-white px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
          <span className="mr-1.5 text-sm font-semibold text-gray-500">Rp</span>
          <input id="bayar-seikhlasnya" type="text" inputMode="numeric" autoComplete="off" aria-describedby="pwyw-hint" aria-invalid={tip > 0 && tip < MIN_TIP} placeholder="Ketik nominal sendiri"
            value={tip ? tip.toLocaleString('id-ID') : ''}
            onChange={(e) => { setTipError(''); setTip(Number(e.target.value.replace(/\D/g, '').slice(0, 8) || 0)); }}
            className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold tabular-nums text-gray-900 outline-none placeholder:font-normal placeholder:text-gray-400" />
        </span>
        <p id="pwyw-hint" className="mt-1.5 text-xs text-gray-500">Boleh dikosongkan, boleh juga dukung seikhlasnya.</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {TIP_CHIPS.map((v) => (
            <button key={v} type="button" aria-pressed={tip === v} onClick={() => { setTipError(''); setTip(tip === v ? 0 : v); }}
              className={`min-h-10 rounded-lg border text-sm font-bold tabular-nums transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.96] ${tip === v ? 'border-emerald-600 bg-emerald-700 text-white' : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100'}`}>
              {rp(v)}
            </button>
          ))}
        </div>
        {tip > 0 && tip < MIN_TIP && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">Minimal {rp(MIN_TIP)}, atau kosongkan untuk gratis.</p>}
        {tipError && <p role="alert" className="mt-1.5 text-xs font-semibold text-red-600">{tipError}</p>}
      </div>
    )}
    <div className={canCart ? 'grid gap-3 sm:grid-cols-[1fr_auto]' : ''}>
      <button type="button" id="main-buy-button" data-track-click data-product-id={product.id} disabled={soldOut || tipBusy || (pwyw && tip > 0 && tip < MIN_TIP)} onClick={openOrder} className={`relative z-10 w-full min-h-12 px-6 py-3 rounded-xl text-sm font-bold text-white shadow-lg transition-transform duration-150 active:scale-[0.96] disabled:bg-gray-400 disabled:shadow-none bg-emerald-700 hover:bg-emerald-800 shadow-emerald-600/25`}>{soldOut ? 'Stok Habis' : tipBusy ? 'Menyiapkan QRIS...' : paying ? `Bayar ${rp(tip)} & Download` : pwyw ? 'Download' : isFree ? 'Download Gratis' : product.purchase_button_label || 'Beli Sekarang'}</button>
      {canCart && (
          <button type="button" onClick={addToCart} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-brand-dark/20 bg-white px-5 py-3 text-sm font-semibold text-brand-dark shadow-sm transition-[background-color,transform] duration-150 hover:bg-teal-50 active:scale-[0.96]" aria-label={`Tambah ${product.title} ke keranjang`}>
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L20 8H7M12 10v4M10 12h4M10 21h.01M17 21h.01" />
          </svg>
          Keranjang
        </button>
      )}
    </div>
    {!soldOut && <p role="status" className="mt-2 text-center text-xs text-slate-500">{cartMessage || (pwyw ? (paying ? 'Terima kasih! Bayar via QRIS, setelah itu langsung bisa dibuka.' : 'Dukunganmu bikin Pak Choy makin semangat berkarya.') : isFree ? 'File disiapkan langsung dari halaman ini.' : canCart ? 'Bisa beli langsung atau simpan dulu ke keranjang.' : 'Pilih nominal saat membeli.')}</p>}
    {!pwyw && <StickyBuyBar product={product} onBuy={openOrder} onAddToCart={addToCart} />}
    {open && isFree && <DownloadModal skipTraktir={pwyw} product={product} settings={settings} isOpen onClose={() => setOpen(false)} />}
    {open && !isFree && <BuyModal product={product} waUrl={waUrl} isOpen onClose={() => setOpen(false)} />}
  </>;
}
