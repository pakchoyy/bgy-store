import crypto from 'crypto'
import { SITE_URL } from '@/lib/site'

const ORDER_SELECT = '*, product:products(*)'

export async function markOrderPaid(supabase, order, { mayarId, paymentId, voucherClaimed = false } = {}) {
  const downloadToken = order.download_token || `${order.id}-${Date.now()}-${crypto.randomBytes(24).toString('base64url')}`
  const expiresAt = order.token_expires_at || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  const { data: updated, error } = await supabase
    .from('orders')
    .update({
      status: 'paid',
      mayar_order_id: mayarId || order.mayar_order_id,
      mayar_payment_id: paymentId || order.mayar_payment_id,
      payment_id: paymentId || order.payment_id,
      paid_at: order.paid_at || new Date().toISOString(),
      download_token: downloadToken,
      token_expires_at: expiresAt,
    })
    .eq('id', order.id)
    .neq('status', 'paid')
    .select('id')

  if (error) throw error
  if (!updated?.length) return { alreadyPaid: true }

  const items = await getOrderItems(supabase, order)
  const limitedIds = items.length
    ? (await supabase.from('products').select('id, stock_type').in('id', items.map((i) => i.product_id).filter(Boolean))).data
        ?.filter((p) => p.stock_type === 'limited').map((p) => p.id) || []
    : order.product?.stock_type === 'limited' ? [order.product.id] : []
  for (const productId of limitedIds) {
    await supabase.rpc('decrement_stock_qty', { p_product_id: productId })
  }
  if (limitedIds.length) {
    // Sisa stok di toko langsung ikut berubah. Gagal pun tidak apa-apa: cache toko diperbarui tiap jam.
    try { (await import('next/cache')).revalidateTag('store') } catch {}
  }
  const itemTitle = items.length > 1 ? `${items.length} produk` : order.product?.title || 'produk'
  if (order.voucher_code && !voucherClaimed) {
    await supabase.rpc('increment_voucher_usage', { p_code: order.voucher_code })
  }

  const { error: notifError } = await supabase.from('notifications').insert({
    type: 'order_paid',
    message: order.product_id
      ? `${order.buyer_name} telah membayar ${itemTitle}`
      : `${order.buyer_name} traktir kopi Rp${Number(order.amount || 0).toLocaleString('id-ID')}`,
    payload: { order_id: order.id, product_id: order.product_id, buyer_name: order.buyer_name, payment_id: paymentId },
  })
  if (notifError) console.error('[orders] notification insert failed:', notifError)

  if (order.product_id) {
    try {
      const { sendDownloadEmail } = await import('@/lib/email')
      const siteUrl = SITE_URL
      // Produk lisensi bertuliskan "kode aktivasi", produk file bertuliskan "download".
      const { orderDeliveryKind } = await import('@/lib/delivery-kind.mjs')
      const delivered = await getOrderDownloads(supabase, order).catch(() => [])
      await sendDownloadEmail({
        kind: orderDeliveryKind(delivered.length ? delivered : [order.product]),
        to: order.buyer_email,
        buyerName: order.buyer_name,
        productTitle: items.length > 1 ? items.map((i) => i.title).join(', ') : order.product?.title,
        downloadUrl: `${siteUrl}/terima-kasih?token=${encodeURIComponent(downloadToken)}`,
        expiresAt,
      })
    } catch (emailError) {
      console.error('[orders] download email failed:', emailError)
    }
  }

  // Hemat kuota Resend: email admin hanya untuk pembelian produk (traktir cukup notifikasi di admin).
  if (order.product_id) {
    try {
      const { sendAdminOrderEmail } = await import('@/lib/email')
      await sendAdminOrderEmail({
        buyerName: order.buyer_name,
        buyerWhatsapp: order.buyer_whatsapp,
        title: items.length > 1 ? items.map((i) => i.title).join(', ') : order.product?.title,
        amount: order.amount,
        isTip: false,
      })
    } catch (adminEmailError) {
      console.error('[orders] admin email failed:', adminEmailError)
    }
  }

  return { paid: true }
}

export async function getOrderItems(supabase, order) {
  if (!order?.id || !order.product_id) return []
  const { data, error } = await supabase.from('order_items').select('product_id, title, price').eq('order_id', order.id).order('id')
  return error ? [] : data || []
}

function invoiceIdsFor(order) {
  const fromUrl = String(order.payment_url || '').split(/[?#]/)[0].split('/').filter(Boolean).pop()
  return [...new Set([order.mayar_order_id, order.mayar_payment_id, order.payment_id, fromUrl].filter(Boolean))]
}

export async function syncOrderWithMayar(supabase, orderOrId) {
  let order = orderOrId
  if (typeof orderOrId === 'string') {
    const { data } = await supabase.from('orders').select(ORDER_SELECT).eq('id', orderOrId).maybeSingle()
    order = data
  }
  if (!order) return null
  if (order.status !== 'pending' && order.status !== 'expired') return order.status

  const { hasMayarApiKey, getInvoice, invoiceIsPaid } = await import('@/lib/mayar')
  if (!hasMayarApiKey()) return order.status

  for (const id of invoiceIdsFor(order)) {
    try {
      const invoice = await getInvoice(id)
      if (invoiceIsPaid(invoice)) {
        await markOrderPaid(supabase, order, { mayarId: order.mayar_order_id || id })
        return 'paid'
      }
      if (invoice) return order.status
    } catch {}
  }
  return order.status
}

export async function findOrderForWebhook(supabase, { localOrderId, mayarId }) {
  if (localOrderId && /^[0-9a-f-]{36}$/i.test(localOrderId)) {
    const { data } = await supabase.from('orders').select(ORDER_SELECT).eq('id', localOrderId).maybeSingle()
    if (data) return data
  }
  if (!mayarId) return null
  for (const field of ['mayar_order_id', 'mayar_payment_id', 'payment_id']) {
    const { data } = await supabase.from('orders').select(ORDER_SELECT).eq(field, mayarId).maybeSingle()
    if (data) return data
  }
  return null
}

const FILE_COLUMNS = 'id, title, file_url, file_path, file_name'

async function selectProducts(supabase, ids, withBundle) {
  if (!ids.length) return []
  const columns = withBundle ? `${FILE_COLUMNS}, bundle_product_ids` : FILE_COLUMNS
  const { data, error } = await supabase.from('products').select(columns).in('id', ids)
  if (error && withBundle) return selectProducts(supabase, ids, false)
  return data || []
}

export async function getOrderDownloads(supabase, order) {
  if (!order?.product_id) return []
  const items = await getOrderItems(supabase, order)
  const baseIds = items.length ? items.map((i) => i.product_id).filter(Boolean) : [order.product_id]
  const base = await selectProducts(supabase, baseIds, true)
  const bundleIds = [...new Set(base.flatMap((p) => (Array.isArray(p.bundle_product_ids) ? p.bundle_product_ids : [])))]
    .filter((id) => !baseIds.includes(id))
  const included = await selectProducts(supabase, bundleIds, false)

  const hasFile = (p) => !!(p.file_url || p.file_path)
  const ordered = [
    ...baseIds.map((id) => base.find((p) => p.id === id)).filter(Boolean)
      .filter((p) => hasFile(p) || !(Array.isArray(p.bundle_product_ids) && p.bundle_product_ids.length)),
    ...bundleIds.map((id) => included.find((p) => p.id === id)).filter(Boolean),
  ]
  return ordered.map((p) => ({ product_id: p.id, title: p.title, file_url: p.file_url || null, file_name: p.file_name || null, has_file: hasFile(p) }))
}
