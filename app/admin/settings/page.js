import { revalidateTag } from 'next/cache'
import { assertAdminAction } from '@/lib/admin-auth'
import AdminToast, { DemoBadge } from '@/components/admin/AdminToast'
import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { demoSettings } from '@/lib/demo-data'
import SiteHealth from '@/components/admin/SiteHealth'

export const dynamic = 'force-dynamic'

async function saveSettings(formData) {
  'use server'
  await assertAdminAction()
  const raw = Object.fromEntries(formData)
  const supabase = await createClient()
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect(`/admin/settings?tab=${raw._tab || 'umum'}&toast=demo`)
  const keys = Object.keys(raw).filter(k => k !== '_tab')
  for (const key of keys) {
    const { error } = await supabase.from('settings').upsert({ key, value: raw[key] }, { onConflict: 'key' })
    if (error) redirect(`/admin/settings?tab=${raw._tab || 'umum'}&toast=error`)
  }
  revalidateTag('store')
  redirect(`/admin/settings?tab=${raw._tab || 'umum'}&toast=success`)
}

export default async function AdminSettings(props) {
  const searchParams = await props.searchParams
  const supabase = await createClient()
  const toast = searchParams?.toast
  const activeTab = searchParams?.tab || 'umum'
  if (activeTab === 'download') redirect('/admin/voucher?tab=kupon')
  const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL
  let settings = {}
  if (!isDemo) {
    const { data } = await supabase.from('settings').select('*')
    if (data) {
      for (const s of data) settings[s.key] = s.value
    }
  }
  if (!settings.site_name) settings = { ...demoSettings, ...settings }

  const tabs = [
    { id: 'umum', label: 'Umum' },
    { id: 'maintenance', label: 'Maintenance' },
    { id: 'sistem', label: 'Cek Sistem' },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg font-extrabold text-gray-900">Sistem</h1>
      </div>
      {isDemo && <DemoBadge />}
      <AdminToast toast={toast} message={{ success: 'Berhasil disimpan!', error: 'Gagal menyimpan pengaturan' }[toast]} />
      <div className="mb-4 flex w-full flex-wrap gap-1 rounded-lg bg-gray-100 p-1 sm:w-fit">
        {tabs.map(tab => (
          <a
            key={tab.id}
            href={`/admin/settings?tab=${tab.id}`}
            className={`shrink-0 whitespace-nowrap px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === tab.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {tab.label}
          </a>
        ))}
      </div>
      {activeTab === 'umum' && (
        <form action={saveSettings} className="max-w-2xl space-y-6">
          <input type="hidden" name="_tab" value="umum" />
          <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Nama Website</label>
              <input name="site_name" defaultValue={settings.site_name || ''} className="border border-gray-200 rounded-lg px-4 py-2.5 bg-gray-50 w-full text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Tagline</label>
              <input name="site_tagline" defaultValue={settings.site_tagline || ''} className="border border-gray-200 rounded-lg px-4 py-2.5 bg-gray-50 w-full text-sm" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="bg-emerald-700 hover:bg-emerald-800 text-white min-h-11 text-sm font-semibold px-6 py-2.5 rounded-lg hover:opacity-90 transition-opacity">
              Simpan
            </button>
          </div>
        </form>
      )}
      {activeTab === 'sistem' && <SiteHealth />}
      {activeTab === 'maintenance' && (
        <form action={saveSettings} className="max-w-2xl space-y-6">
          <input type="hidden" name="_tab" value="maintenance" />
          <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Mode Maintenance</h2>
                <p className="text-xs text-gray-400">Aktifkan untuk menampilkan halaman maintenance</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="hidden" name="maintenance_mode" value="false" />
                <input type="checkbox" name="maintenance_mode" value="true" defaultChecked={settings.maintenance_mode === 'true'} className="sr-only peer" />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:bg-emerald-500" />
              </label>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Pesan Maintenance</label>
              <textarea name="maintenance_message" rows={4} defaultValue={settings.maintenance_message || 'Kami sedang dalam perbaikan. Silakan kembali lagi nanti.'} className="border border-gray-200 rounded-lg px-4 py-2.5 bg-gray-50 w-full text-sm resize-y" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="bg-emerald-700 hover:bg-emerald-800 text-white min-h-11 text-sm font-semibold px-6 py-2.5 rounded-lg hover:opacity-90 transition-opacity">
              Simpan
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
