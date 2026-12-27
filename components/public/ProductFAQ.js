export default function ProductFAQ({ faqs }) {
  if (!faqs?.length) return null

  // Pertanyaan yang sama hanya tampil sekali. faqs sudah urut dari database.
  const unique = faqs.filter((faq, index) => faqs.findIndex((f) => f.question?.trim().toLowerCase() === faq.question?.trim().toLowerCase()) === index)

  return (
    <div className="space-y-2">
      {unique.map((faq) => (
        <details key={faq.id} name="faq-produk" className="group overflow-hidden rounded-xl border border-gray-100">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
            {faq.question}
            <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200 group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </summary>
          <div className="border-t border-gray-100 px-4 py-3 text-sm leading-relaxed text-gray-600">{faq.answer}</div>
        </details>
      ))}
    </div>
  )
}
