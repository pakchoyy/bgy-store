'use client'

import { useEffect, useRef, useState } from 'react'
import AnnouncementBar from '@/components/public/AnnouncementBar'
import Footer from '@/components/public/Footer'
import PageTabs from '@/components/public/PageTabs'
import SocialIcons from '@/components/public/SocialIcons'
import { navigationHref, uniqueNavigationItems } from '@/lib/navigation'
import { CART_UPDATED_EVENT, getCartItems, removeCartItem } from '@/lib/cart'
import { CloseButton } from '@/components/ui/close-button'
import Image from 'next/image'
import { canOptimize } from '@/components/public/ProductCard'

function formatCartPrice(value) {
  const amount = Number(value || 0)
  return amount > 0 ? `Rp${amount.toLocaleString('id-ID')}` : 'Gratis'
}

export default function LynkShell({
  appearance,
  navItems,
  footerConfig,
  announcement,
  children,
  activeTabLabel,
  topBarTitle = 'Home',
  pageHasHeading = false,
}) {
  // Pintu rahasia admin: ketuk judul header 5x dalam 3 detik. Tetap wajib login.
  const taps = useRef([])
  const secretAdminTap = () => {
    const now = Date.now()
    taps.current = [...taps.current.filter((t) => now - t < 3000), now]
    if (taps.current.length >= 5) {
      taps.current = []
      window.location.href = '/admin'
    }
  }

  const {
    profileName,
    profileHandle,
    profileAbout,
    profileAvatarUrl,
    bannerUrl,
    bannerEnabled,
    bgColor,
    bgStyle,
    bgImageUrl,
    socialLinks,
    siteName,
  } = appearance || {}
  const [cartOpen, setCartOpen] = useState(false)
  const [cartItems, setCartItems] = useState([])

  useEffect(() => {
    const syncCart = () => setCartItems(getCartItems())
    syncCart()
    window.addEventListener(CART_UPDATED_EVENT, syncCart)
    window.addEventListener('storage', syncCart)
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, syncCart)
      window.removeEventListener('storage', syncCart)
    }
  }, [])

  const bg = bgImageUrl
    ? {
        backgroundColor: bgColor || '#0ea5a0',
        backgroundImage: `${bgStyle === 'flat' ? 'linear-gradient(rgba(255,255,255,.16), rgba(255,255,255,.16))' : `linear-gradient(180deg, ${bgColor || '#0ea5a0'}bb 0%, ${bgColor || '#0ea5a0'}66 35%, #f0fdfa99 75%)`}, url("${bgImageUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed',
      }
    : bgStyle === 'flat'
      ? { backgroundColor: bgColor || '#0ea5a0' }
      : { backgroundImage: `linear-gradient(180deg, ${bgColor || '#0ea5a0'} 0%, ${bgColor || '#0ea5a0'}cc 35%, #f0fdfa 70%, #f8fafc 100%)` }
  const baseNavItems = [
    ...(navItems || []).filter((item) => item.is_visible !== false),
    { id: 'fallback-about', label: 'Tentang', target_url: '/halaman/tentang-kami', is_visible: true },
    { id: 'fallback-faq', label: 'FAQ', target_url: '/halaman/faq', is_visible: true },
    { id: 'fallback-orders', label: 'Cek Pesanan', target_url: '/cek-pesanan', is_visible: true },
  ]
  const rawMenuItems = [
    { key: 'home', label: 'Home', href: '/' },
    ...uniqueNavigationItems(baseNavItems).map((item) => {
      const href = navigationHref(item)
      return {
        key: item.id || item.label,
        label: item.label,
        href,
      }
    }),
  ]
  const seenMenuHrefs = new Set()
  const menuItems = rawMenuItems.filter((item) => {
    if (seenMenuHrefs.has(item.href)) return false
    seenMenuHrefs.add(item.href)
    return true
  })
  const cartTotal = cartItems.reduce((sum, item) => sum + Number(item.sale_price || 0), 0)
  const cartCheckoutHref = cartItems.length ? `/checkout?items=${cartItems.map((item) => item.id).join(',')}` : '/produk'

  return (
    <div className="min-h-screen" style={bg}>
      {announcement && (
        <AnnouncementBar
          text={announcement.text}
          url={announcement.url}
          bgColor={announcement.bgColor}
          textColor={announcement.textColor}
        />
      )}

      <div className="sticky top-0 z-40 mx-auto flex h-14 max-w-md items-center justify-between bg-[#123b35] px-4 text-white shadow-lg shadow-emerald-950/20">
        <details className="relative">
          <summary aria-label="Buka menu" className="flex h-10 w-10 list-none items-center justify-center rounded-full hover:bg-white/10 [&::-webkit-details-marker]:hidden">
            <span className="sr-only">Menu</span>
            <span aria-hidden="true" className="relative block h-3.5 w-5 before:absolute before:left-0 before:top-0 before:h-0.5 before:w-5 before:rounded-full before:bg-white after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-5 after:rounded-full after:bg-white">
              <span className="absolute left-0 top-1.5 h-0.5 w-5 rounded-full bg-white" />
            </span>
          </summary>
          <div className="absolute left-0 top-12 w-56 overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl ring-1 ring-black/5">
            <p className="border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-500">Pages</p>
            <nav className="max-h-72 overflow-y-auto py-1">
              {menuItems.map((item) => (
                <a key={item.key} href={item.href} className="block px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </details>
        <p onClick={secretAdminTap} className="mx-2 min-w-0 flex-1 cursor-default select-none truncate text-center text-lg font-semibold">{topBarTitle}</p>
        <div className="flex items-center gap-1">
          <details className="relative">
            <summary aria-label="Cari produk" className="flex h-10 w-10 list-none items-center justify-center rounded-full hover:bg-white/10 [&::-webkit-details-marker]:hidden">
              <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d="m21 21-4.35-4.35m1.1-5.4a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" />
              </svg>
            </summary>
            <form action="/cari" className="absolute right-0 top-12 flex w-72 gap-2 rounded-2xl bg-white p-3 text-slate-900 shadow-2xl ring-1 ring-black/5">
              <input name="q" type="search" placeholder="Cari produk..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
              <button type="submit" className="rounded-xl bg-[#123b35] px-4 py-2 text-sm font-semibold text-white">Cari</button>
            </form>
          </details>
          <button type="button" onClick={() => setCartOpen(open => !open)} aria-expanded={cartOpen} aria-label={`Cart, ${cartItems.length} produk`} className="relative flex h-10 min-w-12 items-center justify-center gap-1 rounded-full px-2 hover:bg-white/10">
            <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d="M3 3h2l.5 3m0 0L7 15h10l3-9H5.5Zm3 16a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
            </svg>
            <span className="hidden text-xs font-semibold min-[390px]:inline">Cart</span>
            {cartItems.length > 0 && <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1 text-xs font-semibold text-white">{cartItems.length}</span>}
          </button>
        </div>
      </div>
      {cartOpen && (
        <div className="fixed inset-0 z-50 md:absolute md:inset-auto md:right-[calc(50%-14rem)] md:top-14 md:w-[min(22rem,calc(100vw-2rem))]">
          <button type="button" aria-label="Tutup keranjang" onClick={() => setCartOpen(false)} className="absolute inset-0 bg-slate-950/55 md:hidden" />
          <section className="absolute inset-x-0 bottom-0 max-h-[78dvh] overflow-hidden rounded-t-[2rem] bg-white text-slate-900 shadow-2xl ring-1 ring-black/5 md:static md:max-h-none md:rounded-2xl">
            <div className="mx-auto mt-3 h-1.5 w-20 rounded-full bg-slate-200 md:hidden" />
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
              <svg aria-hidden="true" className="h-8 w-8 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.1} d="M3 3h2l.5 3m0 0L7 15h10l3-9H5.5Zm3 16a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
              </svg>
              <div className="min-w-0 flex-1">
                <p className="text-xl font-semibold">Cart ({cartItems.length})</p>
                <p className="text-xs text-slate-500">Pilih produk, lalu lanjut beli.</p>
              </div>
              <CloseButton label="Tutup keranjang" onClick={() => setCartOpen(false)} />
            </div>
            {cartItems.length ? (
              <>
                <div className="max-h-72 overflow-y-auto px-5 py-4">
                  {cartItems.map((item) => (
                    <div key={item.id} className="mb-2 flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 last:mb-0">
                      <a href={item.slug ? `/produk/${item.slug}` : '/produk'} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg transition-colors hover:bg-slate-50">
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-teal-50 text-[10px] font-bold text-[#0d7a8a]">
                          {item.cover_path ? <img src={item.cover_path} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : 'Kreacy'}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold leading-snug text-slate-900 line-clamp-2">{item.title}</span>
                          <span className="mt-1 block text-sm font-semibold text-emerald-700">{formatCartPrice(item.sale_price)}</span>
                        </span>
                        <span className="shrink-0 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">Lihat</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label={`Hapus ${item.title} dari keranjang`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M10 11v6m4-6v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
                <div className="space-y-3 border-t border-slate-100 px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-500">Total ({cartItems.length} item)</span>
                    <span className="font-bold text-slate-900">{formatCartPrice(cartTotal)}</span>
                  </div>
                  <a href={cartCheckoutHref} className="flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition-transform duration-150 hover:bg-emerald-800 active:scale-[0.96]">
                    {cartItems.length > 1 ? `Checkout Semua (${cartItems.length} produk)` : 'Beli Sekarang'}
                  </a>
                  <a href="/produk" className="flex min-h-12 w-full items-center justify-center rounded-xl border border-[#0ea5a0] px-4 py-3 text-sm font-semibold text-[#0d7a8a]">
                    Lanjut Belanja
                  </a>
                </div>
              </>
            ) : (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-semibold text-slate-700">Keranjang masih kosong</p>
                <a href="/produk" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0ea5a0] px-5 text-sm font-semibold text-white">Lihat Produk</a>
              </div>
            )}
          </section>
        </div>
      )}

      <div className="max-w-md mx-auto px-4 pt-8 pb-6">
        <header className="text-center text-white mb-4">
          <div className="relative w-20 h-20 mx-auto rounded-full border-[3px] border-white/50 shadow-lg overflow-hidden bg-white/20 mb-3">
            {profileAvatarUrl ? (
              canOptimize(profileAvatarUrl)
                ? <Image src={profileAvatarUrl} alt={profileName} width={80} height={80} sizes="80px" priority className="w-full h-full object-cover" />
                : <img src={profileAvatarUrl} alt={profileName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xl font-semibold">
                {(profileName || 'Kreacy').split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase() || 'Kreacy'}
              </div>
            )}
          </div>
          {pageHasHeading ? (
            <p className="text-lg font-semibold drop-shadow-sm">{profileName}</p>
          ) : (
            <h1 className="text-lg font-semibold drop-shadow-sm">{profileName}</h1>
          )}
          {profileHandle && (
            <p className="text-sm text-white/85 font-semibold mt-0.5">{profileHandle}</p>
          )}
          {profileAbout && (
            <p className="text-sm text-white/90 mt-2 leading-relaxed max-w-xs mx-auto">
              {profileAbout}
            </p>
          )}
          <SocialIcons links={socialLinks} className="mt-3" />
        </header>

        {bannerEnabled && bannerUrl && (
          <div className="rounded-2xl overflow-hidden shadow-lg mb-4 border border-white/20">
            <img src={bannerUrl} alt="Banner" fetchPriority="high" decoding="async" className="w-full h-auto object-cover" />
          </div>
        )}

        <PageTabs items={navItems} />

        {activeTabLabel && (
          <p className="rounded-lg bg-[#123b35] px-4 py-3 text-center text-sm font-semibold text-white shadow-sm mt-4 mb-3">
            {activeTabLabel}
          </p>
        )}

        <main className="mt-2">{children}</main>
      </div>

      <Footer config={footerConfig} siteName={siteName || profileName} />
    </div>
  )
}
