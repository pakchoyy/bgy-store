import { safeUrl } from '@/lib/utils'

function Icon({ kind }) {
  if (kind === 'wa') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.13c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.26-.68-2.76-1.09-4.5-3.91-4.64-4.09-.13-.18-1.1-1.47-1.1-2.81 0-1.33.7-1.99.95-2.26.24-.27.53-.34.71-.34h.51c.16 0 .38-.06.6.46.23.54.77 1.87.84 2 .07.14.11.3.02.48-.09.18-.13.29-.27.45-.13.16-.28.35-.4.47-.13.13-.27.28-.12.55.16.27.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.13.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.23.6-.14.25.09 1.57.74 1.84.88.27.13.45.2.52.31.07.11.07.65-.17 1.33Z" />
      </svg>
    )
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

const Pill = ({ children }) => (
  <span className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-sm shadow-emerald-600/30">{children}</span>
)

export default function PromoCard({ promo }) {
  const href = safeUrl(promo.url)
  if (!href) return null
  const img = safeUrl(promo.gambar)
  const base = 'group block w-full bg-white text-left shadow-sm transition-[transform,box-shadow] duration-150 hover:shadow-md active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0ea5a0] focus-visible:ring-offset-2'
  const tombol = promo.tombol || 'Buka'
  const internal = /^https:\/\/(www\.)?kreacy\.my\.id\//i.test(href) || href.startsWith('/')
  const ext = internal ? {} : { target: '_blank', rel: 'noopener noreferrer' }

  if (promo.card_layout === 'compact') {
    return (
      <a href={href} {...ext} data-track-click data-promo={promo.id} className={`${base} rounded-xl p-2`}>
        <span className="flex items-center gap-2.5">
          {img ? (
            <img src={img} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#25d366] text-white"><Icon kind={promo.icon} /></span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold leading-snug text-gray-900 line-clamp-2">{promo.judul}</span>
            {promo.sub && <span className="block text-xs font-medium text-gray-600 line-clamp-1">{promo.sub}</span>}
          </span>
          <Pill>{tombol}</Pill>
        </span>
      </a>
    )
  }

  return (
    <a href={href} {...ext} data-track-click data-promo={promo.id} className={`${base} h-full overflow-hidden rounded-2xl`}>
      <span className="flex h-full flex-col">
        <span className="relative block aspect-square overflow-hidden">
          {img ? (
            <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-teal-600 to-[#123b35] px-3 text-center text-white">
              <Icon kind={promo.icon} />
              <span className="line-clamp-3 text-sm font-bold leading-snug">{promo.judul}</span>
            </span>
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1.5 p-2">
          <span className="min-w-0 flex-1">
            <span className="text-xs font-semibold leading-snug text-gray-900 line-clamp-2">{promo.judul}</span>
            {promo.sub && <span className="block text-xs font-medium text-gray-600 line-clamp-2">{promo.sub}</span>}
          </span>
          <span className="flex"><Pill>{tombol}</Pill></span>
        </span>
      </span>
    </a>
  )
}
