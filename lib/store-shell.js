import { fetchAll } from '@/lib/fetch-all'
import {
  demoNavItems,
  demoSettings,
  demoFooterConfig,
  demoProducts,
  demoCategories,
} from '@/lib/demo-data'
import { getAppearance, settingsToMap, withEffectivePrice } from '@/lib/utils'

export const PUBLIC_PRODUCT_COLUMNS = [
  'id', 'title', 'slug', 'description', 'category_id', 'type', 'purchase_button_label',
  'sale_price', 'original_price', 'stock_type', 'stock_qty', 'badge', 'badge_custom',
  'is_featured', 'pay_what_you_want', 'cover_path', 'preview_path', 'file_size', 'card_layout', 'sort_order',
  'is_active', 'published_at', 'meta_title', 'meta_description', 'download_count',
  'flash_price', 'flash_ends_at', 'semester', 'price_options', 'allow_custom_price', 'min_price', 'event_at',
].join(', ')

export function hasSupabase() {
  return (
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== 'your_supabase_url'
  )
}

export function getAnnouncement(settings) {
  if (settings.announcement_active !== 'true') return null
  const now = new Date()
  // Tanggal dari admin (YYYY-MM-DD) dihitung sebagai hari penuh WIB.
  const start = settings.announcement_start_date ? new Date(`${settings.announcement_start_date}T00:00:00+07:00`) : null
  const end = settings.announcement_end_date ? new Date(`${settings.announcement_end_date}T23:59:59+07:00`) : null
  if (start && start > now) return null
  if (end && end < now) return null
  return {
    text: settings.announcement_text,
    url: settings.announcement_url,
    bgColor: settings.announcement_bg_color,
    textColor: settings.announcement_text_color,
  }
}

export function demoShellData(extra = {}) {
  const settings = { ...demoSettings }
  return {
    navItems: demoNavItems,
    settings,
    appearance: getAppearance(settings),
    footerConfig: demoFooterConfig,
    announcement: getAnnouncement(settings),
    products: demoProducts.filter((p) => p.is_active),
    categories: demoCategories,
    contentBlocks: [],
    ...extra,
  }
}

export async function fetchStoreShell() {
  if (!hasSupabase()) {
    return demoShellData()
  }

  // Data toko sama untuk semua pengunjung: ambil tanpa cookie lalu simpan di cache server
  // 1 jam (bukan sehari) supaya flash sale, pengumuman berjadwal, dan stok tidak basi lama.
  // Perubahan dari admin langsung tampil lewat revalidateTag('store').
  const { unstable_cache } = await import('next/cache')
  const cached = unstable_cache(fetchStoreShellFresh, ['store-shell-v2'], { revalidate: 3600, tags: ['store'] })
  return cached()
}

async function fetchStoreShellFresh() {
  const { createClient } = await import('@supabase/supabase-js')
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Query gagal = lempar error, supaya data kosong tidak ikut tersimpan di cache dan halaman lama tetap dipakai.
  async function rows(query) {
    const { data, error } = await query
    if (error) throw new Error(`store-shell: ${error.message}`)
    return data || []
  }

  const [navItems, settingsRows, footerConfig, products, categories, contentBlocks, { soldCounts, hiddenFromHome }] = await Promise.all([
    rows(supabase.from('navigation_items').select('*').eq('is_visible', true).order('sort_order')),
    rows(supabase.from('settings').select('*')),
    rows(supabase.from('footer_config').select('*')),
    rows(supabase
      .from('products')
      .select(`${PUBLIC_PRODUCT_COLUMNS}, category:categories(*)`)
      .eq('is_active', true)
      .is('deleted_at', null)
      .order('sort_order')),
    rows(supabase.from('categories').select('*').order('sort_order')),
    rows(supabase.from('content_blocks').select('*').eq('is_active', true).order('sort_order')),
    fetchPrivateInfo(),
  ])

  const settings = settingsToMap(settingsRows)

  return {
    navItems,
    settings,
    appearance: getAppearance(settings),
    footerConfig,
    announcement: getAnnouncement(settings),
    products: products
      .filter((p) => !(p.semester && settings[`hide_semester_${p.semester}`] === 'true'))
      .map((p) => withEffectivePrice({ ...p, sold_count: soldCounts[p.id] || 0, show_on_home: !hiddenFromHome.has(p.id) })),
    categories,
    contentBlocks,
  }
}

// Jumlah terjual per produk: pesanan lunas (satuan + keranjang) ditambah sold_manual.
// Hanya angka yang dikirim ke halaman publik; data pesanan tidak pernah keluar.
// sold_manual dan show_on_home tidak bisa dibaca anon (hak kolom), jadi dibaca lewat service role.
async function fetchPrivateInfo() {
  const counts = {}
  const hiddenFromHome = new Set()
  const result = { soldCounts: counts, hiddenFromHome }
  const add = (id, n = 1) => { if (id) counts[id] = (counts[id] || 0) + n }
  try {
    const { hasServiceRole, createServiceClient } = await import('@/lib/supabase-server')
    if (!hasServiceRole()) return result
    const db = await createServiceClient()
    const { data: flags, error } = await db.from('products').select('id, sold_manual, show_on_home')
    if (error) throw error
    for (const row of flags) {
      add(row.id, Number(row.sold_manual) || 0)
      if (row.show_on_home === false) hiddenFromHome.add(row.id)
    }
    // Supabase mengembalikan maksimal 1000 baris per permintaan, jadi ambil per halaman.
    const all = async (query) => {
      const { data, error } = await fetchAll(query)
      if (error) throw error
      return data
    }
    const [items, singles] = await Promise.all([
      all(() => db.from('order_items').select('order_id, product_id, orders!inner(status)').eq('orders.status', 'paid').order('id')),
      all(() => db.from('orders').select('id, product_id').eq('status', 'paid').not('product_id', 'is', null).order('id')),
    ])
    const withItems = new Set()
    for (const it of items) { withItems.add(it.order_id); add(it.product_id) }
    for (const o of singles) if (!withItems.has(o.id)) add(o.product_id)
  } catch (e) {
    console.error('sold counts error:', e?.message)
  }
  return result
}
