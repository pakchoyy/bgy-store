'use client'

import { useState } from 'react'
import DownloadModal from '@/components/public/DownloadModal'
import ProdukFilter from '@/components/public/ProdukFilter'

export default function FreePageClient({ products, categories, settings }) {
  const [downloadProduct, setDownloadProduct] = useState(null)
  const used = new Set(products.map((p) => p.category_id))

  return (
    <>
      <ProdukFilter
        basePath="/free"
        products={products}
        categories={categories.filter((c) => used.has(c.id))}
        placeholder="Cari produk gratis..."
        emptyText="Tidak ada produk gratis ditemukan"
        onSelect={setDownloadProduct}
      />
      {downloadProduct && <DownloadModal product={downloadProduct} settings={settings} onClose={() => setDownloadProduct(null)} />}
    </>
  )
}
