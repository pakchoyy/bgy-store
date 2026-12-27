export default function FAQAccordion({ items = [] }) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <details key={item.question} name="faq" open={index === 0} className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-4 py-4 text-sm font-semibold text-slate-900 transition-colors duration-150 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
            {item.question}
            <span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[#0d7a8a] transition-transform duration-150 group-open:rotate-45">+</span>
          </summary>
          <div className="border-t border-slate-100 px-4 pb-4 pt-3 text-sm leading-6 text-slate-600">{item.answer}</div>
        </details>
      ))}
    </div>
  )
}
