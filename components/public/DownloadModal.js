'use client';

import { useState, useEffect, useCallback } from 'react';
import { CloseButton } from '@/components/ui/close-button';

const TIP_PRESETS = [5000, 10000, 20000, 50000];
const MIN_TIP = 1000;
const formatTip = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`;

export default function DownloadModal({ product, isOpen, onClose, settings, skipTraktir = false }) {
  const [phase, setPhase] = useState(skipTraktir ? 2 : 1);
  const [countdown, setCountdown] = useState(5);
  const [downloading, setDownloading] = useState(false);
  const [showTraktirForm, setShowTraktirForm] = useState(false);
  const [tipAmount, setTipAmount] = useState(5000);
  const [customTip, setCustomTip] = useState('');
  const [redirecting, setRedirecting] = useState(false);
  const [tipBusy, setTipBusy] = useState(false);
  const [tipError, setTipError] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const [downloaded, setDownloaded] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [confirmAgain, setConfirmAgain] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [email, setEmail] = useState('');
  const [emailState, setEmailState] = useState('idle');
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    if (!confirmAgain) return;
    const timer = setTimeout(() => setConfirmAgain(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmAgain]);

  useEffect(() => {
    if (isOpen) {
      setPhase(skipTraktir ? 2 : 1);
      setCountdown(5);
      setDownloading(false);
      setShowTraktirForm(false);
      setTipAmount(5000);
      setCustomTip('');
      setRedirecting(false);
      setTipBusy(false);
      setTipError('');
      setDownloadError('');
      setDownloaded(false);
      setConfirmAgain(false);
      setLinkUrl('');
      setLinkCopied(false);
      setEmailState('idle');
      setEmailError('');
    }
  }, [isOpen, skipTraktir]);

  useEffect(() => {
    const onPageShow = (event) => {
      if (event.persisted) {
        setTipBusy(false);
        setRedirecting(false);
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const triggerDownload = useCallback(async () => {
    setDownloading(true);
    setDownloadError('');
    try {
      const response = await fetch('/api/download/free', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: product.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) throw new Error(data.error || 'File belum dapat diunduh.');
      // Produk berupa tautan: tampilkan link-nya (bisa disalin / dikirim ke email), jangan langsung pindah halaman.
      if (data.kind === 'link') setLinkUrl(data.url);
      else window.location.assign(data.url);
      setDownloaded(true);
      setDownloading(false);
    } catch (e) {
      setDownloading(false);
      setDownloadError(e.message || 'File belum dapat diunduh. Coba lagi.');
    }
  }, [product]);

  useEffect(() => {
    if (phase !== 2 || downloading || downloadError || downloaded) return;
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
    triggerDownload();
  }, [phase, countdown, downloading, downloadError, downloaded, triggerDownload]);

  const handleSkipTraktir = useCallback(() => {
    setPhase(2);
  }, []);

  const submitTraktir = useCallback(async (event) => {
    event.preventDefault();
    setTipBusy(true);
    setTipError('');
    try {
      const response = await fetch('/api/traktir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: tipAmount, product_id: product.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menyiapkan pembayaran. Coba lagi ya.');
      if (!data.payment_url || new URL(data.payment_url).protocol !== 'https:') throw new Error('Tautan pembayaran tidak tersedia.');
      setRedirecting(true);
      window.location.assign(data.payment_url);
    } catch (submitError) {
      setTipError(submitError.message);
      setTipBusy(false);
    }
  }, [tipAmount, product]);

  const sendLinkEmail = useCallback(async (event) => {
    event.preventDefault();
    setEmailState('sending');
    setEmailError('');
    try {
      const response = await fetch('/api/download/free/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: product.id, email }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Email gagal dikirim.');
      setEmailState('sent');
    } catch (e) {
      setEmailError(e.message);
      setEmailState('idle');
    }
  }, [product, email]);

  const handleBackdropClick = useCallback((e) => {
    if (e.target === e.currentTarget && (phase === 1 || downloaded)) {
      onClose();
    }
  }, [phase, downloaded, onClose]);

  if (!isOpen || !product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-modal-title"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
      onClick={handleBackdropClick}
    >
      <div
        className={`bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transition-all duration-300 ${
          phase === 1 ? 'animate-fadeIn scale-100' : 'animate-slideUp'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {phase === 1 && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 id="download-modal-title" className="text-lg font-bold text-gray-900">Download {product.title}</h3>
              <CloseButton onClick={onClose} />
            </div>

            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-3 mb-2">
                {product.category && (
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: `${product.category.color}20`, color: product.category.color }}
                  >
                    {product.category.name}
                  </span>
                )}
                {product.file_size && (
                  <span className="text-xs text-gray-400">{product.file_size}</span>
                )}
              </div>
              <p className="text-sm text-gray-600 line-clamp-3">{(product.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}</p>
            </div>

            {!showTraktirForm && (
              <>
                <p className="text-sm text-gray-700 font-medium mb-4 text-center">
                  Dukung Pak Choy dengan traktir kopi agar semangat berkarya 😊
                </p>

                <button
                  onClick={() => setShowTraktirForm(true)}
                  className="w-full bg-gradient-to-r from-[#0ea5a0] via-[#0d7a8a] to-[#2d6a7f] text-white font-bold px-6 py-3 rounded-xl hover:shadow-md active:scale-[0.98] transition-all duration-200 mb-3"
                >
                  ☕ Traktir Kopi
                </button>

                <button
                  onClick={handleSkipTraktir}
                  className="w-full rounded-xl border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 font-semibold py-2.5 transition-colors"
                >
                  Kapan-kapan ya Pak, langsung download 😅
                </button>
              </>
            )}

            {showTraktirForm && (
              <form onSubmit={submitTraktir} aria-busy={tipBusy} aria-labelledby="traktir-title" className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="text-center">
                  <span className="text-3xl" aria-hidden="true">☕</span>
                  <h4 id="traktir-title" className="mt-1 text-base font-bold text-gray-900">Traktir Kopi untuk Pak Choy</h4>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">Pilih nominal atau isi sendiri. Setelah QRIS berhasil, file langsung bisa diunduh.</p>
                </div>

                {tipError && (
                  <p role="alert" className="mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                    {tipError}
                  </p>
                )}

                <fieldset className="mt-4">
                  <legend className="mb-1.5 text-xs font-semibold text-gray-600">Pilih nominal</legend>
                  <div className="grid grid-cols-4 gap-1.5">
                    {TIP_PRESETS.map((preset) => {
                      const active = !customTip && tipAmount === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={active}
                          onClick={() => { setCustomTip(''); setTipAmount(preset); }}
                          className={`rounded-lg border px-1 py-2 text-[11px] font-bold transition-colors ${
                            active ? 'border-emerald-500 bg-emerald-700 text-white' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {`${preset / 1000}rb`}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <label className="mt-3 block text-xs font-semibold text-gray-600">
                  Atau isi nominal sendiri
                  <span className="mt-1.5 flex h-11 items-center rounded-xl border border-gray-200 bg-white px-3 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
                    <span className="mr-1.5 text-sm font-semibold text-gray-400">Rp</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={customTip}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
                        setCustomTip(digits ? Number(digits).toLocaleString('id-ID') : '');
                        setTipAmount(Number(digits || 0));
                      }}
                      placeholder="contoh: 15.000"
                      className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-gray-900 outline-none"
                    />
                  </span>
                  {customTip && tipAmount < MIN_TIP && (
                    <span className="mt-1 block text-[11px] font-medium text-red-600">Minimal {formatTip(MIN_TIP)}</span>
                  )}
                </label>

                <button
                  type="submit"
                  disabled={tipBusy || tipAmount < MIN_TIP}
                  className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-700 px-6 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition-[background-color,transform] duration-150 hover:bg-emerald-800 active:scale-[0.97] disabled:opacity-60"
                >
                  {redirecting ? 'Membuka QRIS...' : tipBusy ? 'Menyiapkan QRIS...' : `☕ Traktir ${formatTip(tipAmount)}`}
                </button>

                <button
                  type="button"
                  onClick={() => setShowTraktirForm(false)}
                  disabled={tipBusy}
                  className="mt-2 w-full py-2 text-xs font-semibold text-gray-500 hover:text-gray-700 disabled:opacity-60"
                >
                  Kembali
                </button>
              </form>
            )}
          </div>
        )}

        {phase === 2 && (
          <div className="relative p-6 text-center">
            {(downloaded || downloadError) && (
              <CloseButton onClick={onClose} className="absolute right-4 top-4" />
            )}
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${downloaded ? 'bg-emerald-700' : 'bg-[#0ea5a0] animate-bounce'}`}>
              {downloaded ? (
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              )}
            </div>

            <h3 role="status" className="text-lg font-bold text-gray-900 mb-2">
              {linkUrl ? 'Link produk siap ✓' : downloaded
                ? product.is_link ? 'Link produk dibuka ✓' : 'Download dimulai ✓'
                : downloading ? (product.is_link ? 'Membuka link...' : 'Mengunduh...') : product.is_link ? 'Link Siap Dibuka' : 'Download Siap'}
            </h3>

            {linkUrl ? (
              <div className="mb-4 space-y-3 text-left">
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                  <p className="text-xs font-semibold text-gray-500">Link {product.title}</p>
                  <a href={linkUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-sm font-semibold text-emerald-700 underline underline-offset-2">{linkUrl}</a>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a href={linkUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-10 items-center justify-center rounded-lg bg-emerald-700 px-3 text-sm font-bold text-white hover:bg-emerald-800">Buka link</a>
                    <button type="button" onClick={() => { navigator.clipboard?.writeText(linkUrl).then(() => setLinkCopied(true)).catch(() => {}); }} className="min-h-10 rounded-lg border border-emerald-300 bg-white px-3 text-sm font-bold text-emerald-700 hover:bg-emerald-50">{linkCopied ? 'Tersalin ✓' : 'Salin link'}</button>
                  </div>
                </div>
                {emailState === 'sent' ? (
                  <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">Link sudah dikirim ke {email}. Cek juga folder spam.</p>
                ) : (
                  <form onSubmit={sendLinkEmail} className="rounded-xl border border-gray-200 p-3">
                    <label htmlFor="free-link-email" className="text-xs font-semibold text-gray-600">Takut lupa? Kirim link ke email (opsional)</label>
                    <div className="mt-1.5 flex gap-2">
                      <input id="free-link-email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" className="h-10 min-w-0 flex-1 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                      <button type="submit" disabled={emailState === 'sending'} className="h-10 shrink-0 rounded-lg bg-slate-900 px-3 text-sm font-bold text-white disabled:opacity-60">{emailState === 'sending' ? 'Mengirim...' : 'Kirim'}</button>
                    </div>
                    {emailError && <p role="alert" className="mt-1.5 text-xs font-semibold text-red-600">{emailError}</p>}
                  </form>
                )}
              </div>
            ) : downloaded ? (
              <p className="mb-4 text-sm text-gray-600">
                {product.is_link ? (
                  <>Simpan atau bookmark link produk supaya mudah dibuka lagi.</>
                ) : (
                  <>
                    <strong>Tidak perlu download lagi.</strong> Cek notifikasi HP, aplikasi <strong>File Manager → Download</strong>, atau Chrome <strong>⋮ → Download</strong>.
                    {product.file_name && <span className="mt-1 block break-all font-semibold text-gray-700">📄 {product.file_name}</span>}
                  </>
                )}
              </p>
            ) : (
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-3 mb-4">
                <p className="text-xs font-semibold text-amber-700">
                  {settings?.promo_download_text || '💡 Unduh dalam hitungan detik! File akan otomatis terdownload.'}
                </p>
              </div>
            )}

            {countdown > 0 && !downloading && !downloaded && !downloadError && (
              <div className="mb-4">
                <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2">
                  <div
                    className="bg-gradient-to-r from-[#0ea5a0] to-[#2d6a7f] h-2.5 rounded-full transition-all duration-1000 ease-linear"
                    style={{ width: `${((5 - countdown) / 5) * 100}%` }}
                  />
                </div>
                <p className="text-sm text-gray-500">Download otomatis dalam {countdown} detik...</p>
              </div>
            )}

            {downloadError && (
              <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {downloadError}
              </p>
            )}

            {downloaded && settings?.promo_after_download_code && (
              <div className="mb-4 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50 p-4 text-left">
                <p className="text-xs font-bold text-amber-700">🎁 Hadiah untukmu</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">{settings.promo_after_download_text || 'Diskon khusus untuk produk premium'}</p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 rounded-lg bg-white px-3 py-2 text-center text-base font-black tracking-widest text-amber-800 ring-1 ring-amber-200">{settings.promo_after_download_code}</code>
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard?.writeText(settings.promo_after_download_code).then(() => setCodeCopied(true)).catch(() => {}); }}
                    className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600"
                  >
                    {codeCopied ? 'Tersalin ✓' : 'Salin'}
                  </button>
                </div>
                <a href="/produk" className="mt-2 inline-block text-xs font-bold text-amber-800 underline underline-offset-2">Lihat produk premium →</a>
              </div>
            )}

            {downloaded ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  Selesai
                </button>
                {!linkUrl && <button
                  type="button"
                  onClick={() => {
                    if (!confirmAgain) { setConfirmAgain(true); return }
                    setConfirmAgain(false)
                    triggerDownload()
                  }}
                  className={`text-xs font-semibold underline hover:text-gray-700 ${confirmAgain ? 'text-amber-600' : 'text-gray-500'}`}
                >
                  {confirmAgain
                    ? (product.is_link ? 'Yakin buka link lagi? Klik sekali lagi' : 'File mungkin sudah ada di HP kamu. Klik lagi untuk tetap download')
                    : (product.is_link ? 'Buka link lagi' : 'File tidak ketemu? Download ulang')}
                </button>}
              </div>
            ) : !downloading && (downloadError || countdown === 0) ? (
              <button
                type="button"
                onClick={triggerDownload}
                className="mt-1 w-full rounded-xl bg-gradient-to-r from-[#0ea5a0] to-[#0d7a8a] px-6 py-3 text-sm font-bold text-white"
              >
                Coba lagi
              </button>
            ) : null}
          </div>
        )}
      </div>

      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .animate-slideUp { animation: slideUp 0.3s ease-out; }
      `}</style>
    </div>
  );
}
