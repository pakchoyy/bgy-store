import { revalidateTag } from 'next/cache'
import { assertAdminAction } from '@/lib/admin-auth'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import AdminToast from '@/components/admin/AdminToast'
import AdminTabs, { APPEARANCE_TABS } from '@/components/admin/AdminTabs'
import { PROMO_SLOTS, parsePromo } from '@/lib/related-promo'

export const dynamic = 'force-dynamic'

async function simpan(formData) {
  'use server'
  await assertAdminAction()
  const supabase = await createClient()
  const val = {}
  for (const s of PROMO_SLOTS) {
    const f = (k, max) => String(formData.get(`${s.id}_${k}`) || '').trim().slice(0, max)
    val[s.id] = {
      aktif: formData.getAll(`${s.id}_aktif`).pop() === 'true',
      posisi: Math.min(99, Math.max(0, parseInt(formData.get(`${s.id}_posisi`), 10) || 0)),
      judul: f('judul', 80), sub: f('sub', 120), url: f('url', 500), gambar: f('gambar', 500), tombol: f('tombol', 16),
    }
  }
  const { error } = await supabase.from('settings').upsert([{ key: 'related_promo', value: JSON.stringify(val) }], { onConflict: 'key' })
  revalidateTag('store')
  redirect(`/admin/promo-produk?toast=${error ? 'error' : 'success'}`)
}

const inp = 'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#25bd83] focus:ring-2 focus:ring-emerald-100'

export default async function PromoProduk(props) {
  const searchParams = await props.searchParams
  const supabase = await createClient()
  const { data } = await supabase.from('settings').select('value').eq('key', 'related_promo').maybeSingle()
  const promo = parsePromo(data?.value)
  return (
    <>
      <AdminTabs tabs={APPEARANCE_TABS} active="promo" />
      <AdminToast toast={searchParams?.toast} message={searchParams?.toast === 'success' ? 'Kartu promo disimpan' : undefined} />
      <div className="max-w-2xl space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Kartu promo di halaman produk</h1>
          <p className="mt-1 text-sm text-slate-500">Tampil di bagian &quot;Guru lain juga melihat&quot; di semua halaman produk. Atur letaknya lewat kolom Posisi: angka = jumlah produk sebelum kartu (0 = paling atas, 99 = paling bawah). Kartu persegi tampil berdampingan dengan kartu persegi di sebelahnya. Kartu hanya tampil kalau dicentang aktif dan link diawali https://.</p>
        </div>
        <form action={simpan} className="space-y-4">
          {PROMO_SLOTS.map((s) => {
            const v = promo[s.id]
            return (
              <fieldset key={s.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
                <legend className="px-1 text-sm font-bold text-slate-800">{s.label}</legend>
                <label className="flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-700">
                  <input type="hidden" name={`${s.id}_aktif`} value="false" />
                  <input type="checkbox" name={`${s.id}_aktif`} value="true" defaultChecked={v.aktif} className="h-5 w-5 accent-emerald-600" />
                  Tampilkan
                </label>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">Judul<input name={`${s.id}_judul`} defaultValue={v.judul} maxLength={80} className={inp} /></label>
                  <label className="text-sm font-medium text-slate-700">Posisi (setelah produk ke-…)<input name={`${s.id}_posisi`} type="number" min={0} max={99} defaultValue={v.posisi} className={inp} /></label>
                  <label className="text-sm font-medium text-slate-700">Tulisan tombol<input name={`${s.id}_tombol`} defaultValue={v.tombol} maxLength={16} placeholder="Gabung" className={inp} /></label>
                  <label className="text-sm font-medium text-slate-700 sm:col-span-2">Keterangan singkat<input name={`${s.id}_sub`} defaultValue={v.sub} maxLength={120} className={inp} /></label>
                  <label className="text-sm font-medium text-slate-700 sm:col-span-2">Link (https://…)<input name={`${s.id}_url`} defaultValue={v.url} type="url" placeholder="https://" className={inp} /></label>
                  <label className="text-sm font-medium text-slate-700 sm:col-span-2">Gambar (opsional, link gambar dari menu Media){s.layout === 'square' ? ' — persegi 1:1' : ''}<input name={`${s.id}_gambar`} defaultValue={v.gambar} placeholder="Kosongkan untuk ikon bawaan" className={inp} /></label>
                </div>
              </fieldset>
            )
          })}
          <button type="submit" className="min-h-11 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800">Simpan</button>
        </form>
      </div>
    </>
  )
}
