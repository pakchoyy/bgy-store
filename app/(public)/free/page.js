import { Suspense } from 'react'
import LynkShell from '@/components/public/LynkShell'
import FreePageClient from './FreePageClient'
import { fetchStoreShell, demoShellDataWithProducts, hasSupabase } from '@/lib/store-shell'
import { demoProducts, demoCategories } from '@/lib/demo-data'

export const revalidate = 86400
// Data toko sama untuk semua pengunjung; tanpa ini fetch Supabase membuat halaman selalu dinamis.
export const dynamic = 'force-static'

export const metadata = {
  title: 'Produk Gratis | Kreacy',
  description: 'Download gratis modul ajar, ATP, dan media pembelajaran untuk guru dan pendidik.',
}

async function getData() {
  if (!hasSupabase()) {
    const saved = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('_bgym_demo_products') || '[]') : []
    return demoShellDataWithProducts(
      (saved.length ? saved : demoProducts).filter((p) => p.type === 'free' && p.is_active),
      { categories: demoCategories }
    )
  }

  const shell = await fetchStoreShell()
  return {
    ...shell,
    products: (shell.products || []).filter((p) => p.type === 'free'),
  }
}

export default async function FreePage() {
  const { products, categories, navItems, appearance, footerConfig, announcement, settings } =
    await getData()

  return (
    <LynkShell
      appearance={appearance}
      navItems={navItems}
      footerConfig={footerConfig}
      announcement={announcement}
      topBarTitle="Gratis"
      activeTabLabel="Gratis"
    >
      <Suspense
        fallback={
          <div className="bg-white/90 rounded-2xl p-6 text-center text-sm text-gray-400">
            Memuat...
          </div>
        }
      >
        <FreePageClient products={products} categories={categories} settings={settings} />
      </Suspense>
    </LynkShell>
  )
}
