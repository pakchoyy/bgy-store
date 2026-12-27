import ProductCard from '@/components/public/ProductCard'
import ContentBlockCard from '@/components/public/ContentBlockCard'
import PromoCard from '@/components/public/PromoCard'
import { getCardLayout } from '@/lib/utils'
import ShowMore from '@/components/public/ShowMore'

function mergeItems(products, contentBlocks) {
  const blocks = [...contentBlocks].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
  if (!blocks.length) return products.map((p) => ({ ...p, _kind: 'product' }))

  const result = []
  let bi = 0
  for (const p of products) {
    while (bi < blocks.length && (blocks[bi].sort_order || 0) <= (p.sort_order || 0)) {
      result.push({ ...blocks[bi], _kind: 'block' })
      bi++
    }
    result.push({ ...p, _kind: 'product' })
  }
  while (bi < blocks.length) {
    result.push({ ...blocks[bi], _kind: 'block' })
    bi++
  }
  return result
}

const plainText = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()

// beforeBlock = { text, node }: node (mis. ulasan pembeli) disisipkan tepat di atas blok yang tulisannya memuat `text`.
export default function ProductStack({ products = [], contentBlocks = [], emptyText = 'Belum ada produk', beforeBlock = null, onSelect }) {
  const items = mergeItems(products, contentBlocks)

  if (!items.length) {
    return (
      <div className="bg-white/90 rounded-2xl p-8 text-center text-sm text-gray-500 shadow-sm">
        {emptyText}
      </div>
    )
  }

  // Kelompokkan per blok: blok dengan collapse_after hanya menampilkan N produk pertama di bawahnya.
  const nodes = []
  let limit = null
  let shown = 0
  let hidden = []
  const flush = () => {
    if (hidden.length) nodes.push(<ShowMore key={`more-${nodes.length}`} count={hidden.length}>{hidden}</ShowMore>)
    hidden = []
  }

  const marker = beforeBlock?.text ? beforeBlock.text.toLowerCase() : null
  let inserted = false

  items.forEach((item) => {
    if (item._kind === 'block') {
      flush()
      if (marker && !inserted && plainText(item.text_content || item.title).includes(marker)) {
        nodes.push(<div key="sisipan" className="col-span-6">{beforeBlock.node}</div>)
        inserted = true
      }
      limit = item.collapse_after || null
      shown = 0
      nodes.push(
        <div key={`block-${item.id}`} className="col-span-6">
          <ContentBlockCard block={item} />
        </div>
      )
      return
    }
    const node = (
      <div key={`product-${item.id}`} className={getCardLayout(item.card_layout).grid}>
        {item._promo ? <PromoCard promo={item} /> : <ProductCard product={item} onSelect={onSelect} />}
      </div>
    )
    if (limit && shown >= limit) hidden.push(node)
    else { nodes.push(node); shown++ }
  })
  flush()
  // Blok penanda tidak ada: sisipan tampil di paling bawah.
  if (beforeBlock?.node && marker && !inserted) nodes.push(<div key="sisipan" className="col-span-6">{beforeBlock.node}</div>)

  return <div className="grid grid-cols-6 gap-2.5">{nodes}</div>
}
