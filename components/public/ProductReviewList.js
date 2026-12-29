const Stars = ({ value, className = '' }) => (
  <div className={`flex gap-0.5 ${className}`} role="img" aria-label={`${value} dari 5 bintang`}>
    {[1, 2, 3, 4, 5].map((star) => (
      <span key={star} aria-hidden="true" className={star <= Math.round(value) ? 'text-yellow-400' : 'text-gray-300'}>★</span>
    ))}
  </div>
)

const formatDate = (value) => new Date(value).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Jakarta' })

export default function ProductReviewList({ reviews, rating }) {
  if (!rating.count) {
    return <p className="py-8 text-center text-gray-500">Belum ada review untuk produk ini.</p>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-xl border border-yellow-100 bg-gradient-to-r from-yellow-50 to-orange-50 p-4">
        <div>
          <div className="text-3xl font-bold text-gray-900">{rating.average}</div>
          <Stars value={rating.average} className="mt-1" />
        </div>
        <div className="flex-1 text-sm text-gray-600">
          <p className="font-semibold">{rating.count} review</p>
          <p className="text-xs">{rating.fromBgy ? 'dari pembeli dan pengguna aplikasi Bantu Guru Yuk' : 'dari pembeli yang terverifikasi'}</p>
        </div>
      </div>

      {reviews.length > 0 && rating.count > reviews.length && <p className="text-xs text-gray-600">Ulasan pilihan</p>}
      <div className="space-y-3">
        {reviews.map((review) => (
          <div key={review.id} className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="mb-2 flex items-start justify-between">
              <div>
                <p className="font-semibold text-gray-900">{review.reviewer_name}</p>
                {review.reviewer_institution && <p className="text-xs text-gray-500">{review.reviewer_institution}</p>}
                <p className="text-xs text-gray-500">{formatDate(review.created_at)}</p>
              </div>
              <Stars value={review.rating} className="text-lg" />
            </div>
            {review.comment && <p className="text-sm leading-relaxed text-gray-700">{review.comment}</p>}
            <div className="mt-3 border-t border-gray-100 pt-3">
              {review.source === 'bgy' ? (
                <span className="inline-flex rounded-full bg-teal-50 px-2 py-1 text-xs font-medium text-teal-800">Pengguna aplikasi BGY</span>
              ) : (
                <span className="inline-flex rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700">✓ Pembeli Terverifikasi</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
