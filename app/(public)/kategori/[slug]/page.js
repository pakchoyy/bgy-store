import LynkShell from '@/components/public/LynkShell'
import ProductStack from '@/components/public/ProductStack'
import { notFound } from 'next/navigation'
import { demoProducts, demoCategories } from '@/lib/demo-data'
import { fetchStoreShell, demoShellData, hasSupabase } from '@/lib/store-shell'

async function getData(slug) {
  if (!hasSupabase()) {
    const category = demoCategories.find((c) => c.slug === slug)
    if (!category) return { ...demoShellData(), category: null, products: [] }
    return {
      ...demoShellData(),
      category,
      products: demoProducts.filter((p) => p.category_id === category.id && p.is_active),
    }
  }

  const shell = await fetchStoreShell()
  const category = (shell.categories || []).find((c) => c.slug === slug)
  if (!category) return { ...shell, category: null, products: [] }

  return {
    ...shell,
    category,
    products: (shell.products || []).filter((p) => p.category_id === category.id),
  }
}

export async function generateMetadata(props) {
  const params = await props.params
  const { category } = await getData(params.slug)
  if (!category) return { title: 'Kategori tidak ditemukan | Kreacy', robots: { index: false } }
  return {
    title: `${category.name} | Kreacy`,
    description: `Kumpulan produk digital ${category.name} untuk guru dan pendidik.`,
  }
}

export default async function KategoriPage(props) {
  const params = await props.params
  const { slug } = params
  const data = await getData(slug)
  const { category, products, navItems, appearance, footerConfig, announcement } = data

  if (!category) notFound()

  return (
    <LynkShell
      appearance={appearance}
      navItems={navItems}
      footerConfig={footerConfig}
      announcement={announcement}
      topBarTitle={category.name}
      activeTabLabel={category.name}
    >
      <ProductStack products={products} emptyText="Belum ada produk di kategori ini" />
    </LynkShell>
  )
}
