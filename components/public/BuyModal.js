'use client';

import { useState } from 'react';
import { CloseButton } from '@/components/ui/close-button';
import { Modal } from '@/components/ui/modal';
import WhatsAppBuyButton from '@/components/public/WhatsAppBuyButton';
import { BuyerFields, CheckoutSubmit, OrderSummary, PaymentLogos, TermsCheckbox } from '@/components/public/CheckoutParts';
import { useCheckout } from '@/lib/use-checkout';
import { formatRupiah } from '@/lib/utils';
import { isFlexiblePrice, priceChoices, customMinimum, resolveChosenPrice } from '@/lib/pricing.mjs';

export default function BuyModal({ product, onClose, waUrl }) {
  // Nominal pilihan (webinar dll.): pembeli pilih salah satu atau isi sendiri.
  const flexible = isFlexiblePrice(product);
  const choices = flexible ? priceChoices(product) : [];
  const [chosen, setChosen] = useState(() => (flexible ? (choices[0] || customMinimum(product)) : 0));
  const [customText, setCustomText] = useState('');
  const chosenCheck = flexible ? resolveChosenPrice(product, chosen) : { price: Number(product.sale_price || 0) };
  const price = chosenCheck.price || 0;
  const checkout = useCheckout({ productIds: [product.id], price });
  const { busy } = checkout;

  return (
    <Modal label="Checkout" onClose={onClose} dismissible={!busy} className="animate-slideUp mx-0 mb-0 !mt-auto max-h-[92dvh] w-full max-w-none rounded-t-2xl bg-[#eef7f5] shadow-2xl open:flex sm:!m-auto sm:max-w-md sm:rounded-2xl">
      <div className="flex min-h-0 w-full flex-col">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <p className="text-sm font-bold text-slate-900">Checkout</p>
          <CloseButton onClick={onClose} disabled={busy} />
        </div>

        <div className="overflow-y-auto overscroll-contain">
          <form onSubmit={(e) => checkout.submit(e, { product_id: product.id, ...(flexible ? { amount: price } : {}) })} aria-busy={busy} className="space-y-3 p-3">
            <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-emerald-50 ring-1 ring-slate-200">
                  {product.cover_path ? (
                    <img src={product.cover_path} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs font-black text-emerald-700">K</div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-semibold leading-snug">{product.title}</p>
                  <p className="text-xs text-slate-500">1x produk digital</p>
                </div>
                <p className="shrink-0 text-sm font-bold">{formatRupiah(price)}</p>
              </div>
            </section>

            {flexible && (
              <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80" aria-labelledby="nominal-title">
                <p id="nominal-title" className="text-sm font-semibold text-slate-700">Pilih nominal</p>
                {choices.length > 0 && (
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {choices.map((value) => (
                      <button key={value} type="button" aria-pressed={!customText && chosen === value} onClick={() => { setCustomText(''); setChosen(value); }} className={`min-h-11 rounded-xl px-2 text-sm font-bold transition-colors ${!customText && chosen === value ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-800 ring-1 ring-slate-200'}`}>
                        {formatRupiah(value)}
                      </button>
                    ))}
                  </div>
                )}
                {product.allow_custom_price && (
                  <label className="mt-3 block text-sm text-slate-700">
                    {choices.length > 0 ? 'Atau isi nominal sendiri' : 'Isi nominal'} <span className="text-slate-500">(minimal {formatRupiah(customMinimum(product))})</span>
                    <span className="mt-1 flex h-11 items-center rounded-xl border border-slate-300 bg-white px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
                      <span className="text-sm font-semibold text-slate-500">Rp</span>
                      <input
                        inputMode="numeric"
                        value={customText}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
                          setCustomText(digits ? Number(digits).toLocaleString('id-ID') : '');
                          setChosen(digits ? Number(digits) : (choices[0] || 0));
                        }}
                        placeholder={customMinimum(product).toLocaleString('id-ID')}
                        className="min-w-0 flex-1 bg-transparent px-2 text-[15px] font-bold text-slate-900 outline-none"
                        aria-label="Nominal sendiri"
                      />
                    </span>
                  </label>
                )}
                {chosenCheck.error && <p role="alert" className="mt-2 text-xs font-semibold text-red-600">{chosenCheck.error}</p>}
              </section>
            )}

            <BuyerFields />
            <OrderSummary checkout={checkout} />
            <PaymentLogos />
            <TermsCheckbox />
            <CheckoutSubmit checkout={checkout} disabled={!!chosenCheck.error} />
            <WhatsAppBuyButton waUrl={waUrl} product={product} className="pt-1 pb-[env(safe-area-inset-bottom)]" />
          </form>
        </div>
      </div>
    </Modal>
  );
}
