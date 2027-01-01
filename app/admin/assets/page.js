import AdminToast, { DemoBadge } from '@/components/admin/AdminToast'
import { createClient } from '@/lib/supabase-server'
import AssetUploadCard from '@/components/admin/AssetUploadCard'

const assetSlots = [
  { key: 'logo', label: 'Logo Utama', type: 'image' },
  { key: 'logo_white', label: 'Logo Putih', type: 'image' },
  { key: 'logo_dark', label: 'Logo Gelap', type: 'image' },
  { key: 'favicon', label: 'Favicon', type: 'image' },
  { key: 'default_cover', label: 'Default Cover', type: 'image' },
  { key: 'og_image', label: 'OG Image', type: 'image' },
  { key: 'hero_bg', label: 'Hero Background', type: 'image' },
  { key: 'placeholder_image', label: 'Placeholder Image', type: 'image' },
  { key: 'no_image', label: 'No Image', type: 'image' },
  { key: 'image_404', label: '404 Image', type: 'image' },
  { key: 'promo_banner', label: 'Promo Banner', type: 'image' },
]

export default async function AdminAssets(props) {
  const searchParams = await props.searchParams
  const supabase = await createClient()
  const toast = searchParams?.toast
  const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL
  let assets = {}
  if (!isDemo) {
    const { data } = await supabase.from('assets').select('*, media:media(url, name)')
    if (data) {
      for (const a of data) assets[a.key] = a.media?.url || null
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg font-extrabold text-gray-900">Asset Manager</h1>
      </div>
      {isDemo && <DemoBadge />}
      <AdminToast toast={toast} message={{ success: 'Asset berhasil diperbarui!', error: 'Gagal memperbarui asset' }[toast]} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {assetSlots.map(slot => {
          const currentValue = assets[slot.key]
          return (
            <div key={slot.key} className="bg-white rounded-xl shadow-card p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{slot.key}</span>
                {currentValue && (
                  <span className="w-2 h-2 rounded-full bg-green-400" title="Tersedia" />
                )}
              </div>
              <div className={`aspect-video rounded-lg mb-3 flex items-center justify-center overflow-hidden ${currentValue ? 'bg-gray-100' : 'bg-gray-50 border-2 border-dashed border-gray-200'}`}>
                {currentValue ? (
                  <img src={currentValue} alt={slot.label} className="w-full h-full object-contain" />
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-[10px] text-gray-400">Kosong</span>
                  </div>
                )}
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">{slot.label}</h3>
              <AssetUploadCard slotKey={slot.key} currentUrl={currentValue} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
