import LynkShell from '@/components/public/LynkShell'
import FreePageClient from './FreePageClient'
import { fetchStoreShell, demoShellData, hasSupabase } from '@/lib/store-shell'
import { demoProducts } from '@/lib/demo-data'

export const revalidate = 3600
// Data toko sama untuk semua pengunjung; tanpa ini fetch Supabase membuat halaman selalu dinamis.
export const dynamic = 'force-static'

export const metadata = {
  title: 'Produk Gratis | Kreacy',
  description: 'Download gratis modul ajar, ATP, dan media pembelajaran untuk guru dan pendidik.',
}

async function getData() {
  if (!hasSupabase()) {
    return demoShellData({ products: demoProducts.filter((p) => p.type === 'free' && p.is_active) })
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
      <FreePageClient products={products} categories={categories} settings={settings} />
    </LynkShell>
  )
}
