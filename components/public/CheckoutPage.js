'use client';

import Link from 'next/link';
import { BackButton } from '@/components/ui/back-button';
import WhatsAppBuyButton from '@/components/public/WhatsAppBuyButton';
import { BuyerFields, CheckoutSubmit, OrderSummary, PaymentLogos, TermsCheckbox } from '@/components/public/CheckoutParts';
import { useCheckout } from '@/lib/use-checkout';
import { formatRupiah } from '@/lib/utils';

export default function CheckoutPage({ products, waUrl }) {
  const product = products[0];
  const isCart = products.length > 1;
  const backHref = isCart ? '/produk' : `/produk/${product.slug}`;
  const price = products.reduce((sum, p) => sum + Number(p.sale_price || 0), 0);
  const checkout = useCheckout({ productIds: products.map((p) => p.id), price });

  return (
    <main className="min-h-screen overflow-x-clip bg-[#eef7f5] pb-4 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-12 w-full max-w-5xl items-center justify-between px-3 sm:px-6">
          <BackButton href={backHref} label="Kembali" />
          <h1 className="text-base font-bold tracking-tight sm:text-lg">Checkout</h1>
          <Link href={backHref} aria-label="Tutup checkout" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-500 text-white shadow-md shadow-red-500/30 ring-2 ring-red-100 transition hover:bg-red-600 active:scale-95"><svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg></Link>
        </div>
      </header>

      <form onSubmit={(e) => checkout.submit(e, { product_ids: products.map((p) => p.id) })} aria-busy={checkout.busy} className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-3 px-3 pt-3 sm:px-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)]">
        <div className="space-y-3">
          <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80 sm:p-4">
            {isCart && <p className="mb-2 text-[11px] font-bold text-slate-400">{products.length} produk di keranjang</p>}
            <ul className="divide-y divide-slate-100">
              {products.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-emerald-50 ring-1 ring-slate-200">
                    {item.cover_path ? <img src={item.cover_path} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs font-black text-emerald-700">K</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">{item.title}</p>
                    <p className="text-xs text-slate-500">1x produk digital</p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-emerald-700">{formatRupiah(item.sale_price)}</p>
                </li>
              ))}
            </ul>
          </section>

          <BuyerFields />
          <OrderSummary checkout={checkout} />
        </div>

        <div className="space-y-3">
          <PaymentLogos />
          <TermsCheckbox />
          <CheckoutSubmit checkout={checkout} className="sticky bottom-2 z-10" />
          <WhatsAppBuyButton waUrl={waUrl} product={isCart ? { title: products.map((p) => p.title).join(', '), sale_price: price } : product} />
        </div>
      </form>
    </main>
  );
}
