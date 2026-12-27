import { rateLimited, tooMany } from '@/lib/rate-limit'
import { createServiceClient } from '@/lib/supabase-server'
import { revalidateTag } from 'next/cache'

// POST /api/reviews - Create new review
export async function POST(request) {
  if (rateLimited(request, 'reviews', 5, 10 * 60 * 1000)) return tooMany()
  try {
    const { product_id, order_id, reviewer_name, reviewer_institution, rating, comment } = await request.json()
    const name = String(reviewer_name || '').replace(/<[^>]*>/g, '').trim().slice(0, 100)
    const institution = String(reviewer_institution || '').replace(/<[^>]*>/g, '').trim().slice(0, 120) || null

    // Validasi input
    if (!product_id || !order_id || !name || !rating) {
      return Response.json(
        { error: 'Nama dan rating wajib diisi.' },
        { status: 400 }
      )
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return Response.json(
        { error: 'Rating harus 1 sampai 5.' },
        { status: 400 }
      )
    }

    const supabase = await createServiceClient()

    // Validasi order: harus status paid dan milik product ini
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, status, product_id, buyer_email')
      .eq('id', order_id)
      .single()

    // Pesanan keranjang menyimpan produk pertama di orders.product_id; produk lain ada di order_items.
    let inOrder = order?.product_id === product_id
    if (order && !inOrder) {
      const { data: item } = await supabase.from('order_items').select('id').eq('order_id', order.id).eq('product_id', product_id).maybeSingle()
      inOrder = !!item
    }
    if (orderError || !order || order.status !== 'paid' || !inOrder) {
      return Response.json(
        { error: 'Review hanya untuk pesanan yang sudah dibayar.' },
        { status: 403 }
      )
    }

    // Cek apakah sudah ada review dari user untuk produk ini
    const { data: existingReview } = await supabase
      .from('product_reviews')
      .select('id')
      .eq('order_id', order_id)
      .maybeSingle()

    if (existingReview) {
      return Response.json(
        { error: 'Kamu sudah memberi review untuk pesanan ini. Terima kasih!' },
        { status: 400 }
      )
    }

    // Sanitize comment
    const sanitizedComment = comment
      ? comment
          .replace(/<[^>]*>/g, '') // Remove HTML tags
          .slice(0, 1000) // Max 1000 chars
      : null

    const row = {
      product_id,
      order_id,
      reviewer_name: name,
      reviewer_email: order.buyer_email || null,
      rating,
      comment: sanitizedComment,
      is_approved: true, // hanya pembeli dengan order valid; admin cukup hapus jika spam
    }
    let { data: review, error: reviewError } = await supabase
      .from('product_reviews')
      .insert({ ...row, reviewer_institution: institution })
      .select()
      .single()

    if (reviewError && /reviewer_institution/.test(reviewError.message || '')) {
      ;({ data: review, error: reviewError } = await supabase
        .from('product_reviews')
        .insert({ ...row, reviewer_name: institution ? `${name} · ${institution}`.slice(0, 100) : name })
        .select()
        .single())
    }

    if (reviewError) {
      console.error('[API] Review creation error:', reviewError)
      return Response.json(
        { error: 'Review gagal dikirim. Coba lagi.' },
        { status: 500 }
      )
    }

    revalidateTag('store')
    return Response.json({
      success: true,
      review: { id: review.id, rating: review.rating, is_approved: review.is_approved },
      message: 'Review published.',
    })
  } catch (error) {
    console.error('[API] Reviews POST error:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
