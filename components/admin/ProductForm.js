'use client'

import { useState, useEffect, useRef } from 'react'
import useUnsavedChanges from '@/lib/use-unsaved-changes'
import { useRouter } from 'next/navigation'
import { getCardLayout, formatRupiah, calcDiscount, CARD_LAYOUTS, parsePreviewImages } from '@/lib/utils'
import { uploadMedia } from '@/lib/upload-media'
import RichTextEditor from '@/components/admin/RichTextEditor'
import FAQEditor from '@/components/admin/FAQEditor'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Checkbox } from '@/components/ui/checkbox'
import { useToast } from '@/components/ui/toast'
import { Select } from '@/components/ui/select'
import ProductCard from '@/components/public/ProductCard'

const BADGE_OPTIONS = [
  { value: 'baru', label: 'Baru' },
  { value: 'terlaris', label: 'Terlaris' },
  { value: 'diskon', label: 'Diskon' },
  { value: 'gratis', label: 'Gratis' },
  { value: 'premium', label: 'Premium' },
  { value: 'custom', label: 'Kustom' },
]

// "20000, 40.000, 50rb" -> [20000, 40000, 50000] (min Rp1.000, maks 6 pilihan)
function parsePriceOptions(text) {
  const list = String(text || '').split(/[,;\s]+/).map((part) => {
    const t = part.toLowerCase().replace(/\./g, '')
    const n = parseInt(t.replace(/[^0-9]/g, ''), 10)
    return /rb|k$/.test(t) ? n * 1000 : n
  }).filter((n) => Number.isFinite(n) && n >= 1000)
  return [...new Set(list)].sort((a, b) => a - b).slice(0, 6)
}

export default function ProductForm({ initialData, categories = [], productOptions = [] }) {
  const router = useRouter()
  const { addToast } = useToast()
  const isEditing = !!initialData
  const draftKey = isEditing ? `draft_product_${initialData.id}` : 'draft_product_new'

  const [form, setForm] = useState({
    title: '',
    description: '',
    faqs: [],
    category_id: '',
    type: 'free',
    purchase_button_label: 'Beli Sekarang',
    badges: [],
    badge_custom: '',
    is_featured: false,
    sale_price: 0,
    original_price: '',
    stock_type: 'unlimited',
    stock_qty: 1,
    cover_path: initialData?.cover_path || '',
    file_path: initialData?.file_path || '',
    file_url: initialData?.file_url || '',
    file_name: initialData?.file_name || '',
    file_size: initialData?.file_size || '',
    mime_type: initialData?.mime_type || '',
    card_layout: initialData?.card_layout || 'landscape',
    purchase_button_label: initialData?.purchase_button_label || 'Beli Sekarang',
    is_active: true,
    meta_title: '',
    meta_description: initialData?.meta_description || initialData?.meta_desc || '',
    ...initialData,
    badges: initialData?.badge ? [initialData.badge] : [],
    sale_price: initialData?.sale_price ?? 0,
    original_price: initialData?.original_price ?? '',
    stock_qty: initialData?.stock_qty ?? 1,
    card_layout: initialData?.card_layout || 'landscape',
    preview_images: parsePreviewImages(initialData?.preview_path),
    bundle_product_ids: Array.isArray(initialData?.bundle_product_ids) ? initialData.bundle_product_ids : [],
    semester: initialData?.semester ? String(initialData.semester) : '',
    price_options_text: Array.isArray(initialData?.price_options) ? initialData.price_options.join(', ') : '',
    allow_custom_price: !!initialData?.allow_custom_price,
    min_price: initialData?.min_price ?? '',
    event_at: initialData?.event_at
      ? new Date(new Date(initialData.event_at).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 16)
      : '',
    flash_price: initialData?.flash_price ?? '',
    flash_ends_at: initialData?.flash_ends_at
      ? new Date(new Date(initialData.flash_ends_at).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 16)
      : '',
  })

  // Dari tombol Tambah > Webinar: langsung produk berbayar dan lompat ke bagian Webinar
  useEffect(() => {
    if (initialData || new URLSearchParams(window.location.search).get('jenis') !== 'webinar') return
    setForm((f) => ({ ...f, type: 'paid', allow_custom_price: true }))
    setTimeout(() => document.getElementById('bagian-webinar')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300)
  }, [initialData])

  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deliveryMode, setDeliveryMode] = useState(initialData?.file_url ? 'link' : 'upload')
  const [linkPlatform, setLinkPlatform] = useState(() => /drive\.google\.com|docs\.google\.com/i.test(initialData?.file_url || '') ? 'gdrive' : 'other')
  const [uploadKind, setUploadKind] = useState(() => /\.pdf$/i.test(initialData?.file_name || '') ? 'pdf' : 'upload')
  const uploadingRef = useRef(false)
  const [coverPreview, setCoverPreview] = useState(null)
  const [savedDraft, setSavedDraft] = useState(false)
  const [draftError, setDraftError] = useState(false)
  const [pendingDraft, setPendingDraft] = useState(null)
  const {dirty, markSaved, leave} = useUnsavedChanges(form)

  useEffect(() => {
    setSavedDraft(false); setDraftError(false);
    if (!dirty) return;
    const timer = setTimeout(() => {
      try { localStorage.setItem(draftKey, JSON.stringify({...form, _timestamp:Date.now()})); setSavedDraft(true); }
      catch { setDraftError(true); }
    }, 800);
    return () => clearTimeout(timer);
  }, [form, draftKey, dirty])

  useEffect(() => {
    {
      try {
        const draft = localStorage.getItem(draftKey)
        if (draft) {
          const parsed = JSON.parse(draft)
          if (parsed.title) setPendingDraft(parsed)
        }
      } catch {}
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function applyPendingDraft() {
    if (!pendingDraft) return
    setSlugManuallyEdited(true)
    const { _timestamp, ...rest } = pendingDraft
    setForm(prev => ({
      ...prev,
      ...rest,
      cover_path: rest.cover_path || prev.cover_path,
      file_path: rest.file_path || prev.file_path,
      file_size: rest.file_size || prev.file_size,
    }))
    setPendingDraft(null)
  }

  function discardPendingDraft() {
    try { localStorage.removeItem(draftKey) } catch {}
    setPendingDraft(null)
  }

  const updateField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const toggleBadge = (badge) => {
    setForm(prev => ({
      ...prev,
      badges: prev.badges.includes(badge) ? [] : [badge],
      is_best_seller: false,
    }))
  }


  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving || uploadingRef.current) return
    if (deliveryMode === 'link' && form.file_url) {
      try {
        if (new URL(form.file_url).protocol !== 'https:') throw new Error()
      } catch {
        addToast('Masukkan tautan lengkap yang diawali https://', 'error')
        return
      }
    }
    if (deliveryMode === 'upload' && uploadKind === 'pdf' && form.file_path && !/\.pdf$/i.test(form.file_name || '')) {
      addToast('Unggah file PDF untuk mode PDF / Ebook, atau pilih Upload file.', 'error')
      return
    }
    setSaving(true)
    const isDemo =
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL === 'your_supabase_url'
    const payload = {
      title: form.title,
      description: form.description,
      category_id: form.category_id || null,
      type: form.type,
      purchase_button_label: form.purchase_button_label,
      sale_price: Number(form.sale_price) || 0,
      original_price: form.original_price ? Number(form.original_price) : null,
      stock_type: form.stock_type,
      stock_qty: Number(form.stock_qty) || 0,
      badge: form.badges.includes('custom') ? 'custom' : form.badges[0] || null,
      badge_custom: form.badge_custom || null,
      is_featured: form.is_featured,
      pay_what_you_want: form.type === 'free' && !!form.pay_what_you_want,
      cover_path: form.cover_path || null,
      preview_path: form.preview_images?.length ? JSON.stringify(form.preview_images) : null,
      bundle_product_ids: form.type === 'paid' ? form.bundle_product_ids || [] : [],
      price_options: form.type === 'paid' ? parsePriceOptions(form.price_options_text) : [],
      allow_custom_price: form.type === 'paid' && !!form.allow_custom_price,
      min_price: form.type === 'paid' && form.allow_custom_price && form.min_price !== '' ? Number(form.min_price) : null,
      event_at: form.event_at || null,
      flash_price: form.type === 'paid' && form.flash_price !== '' ? Number(form.flash_price) : null,
      flash_ends_at: form.type === 'paid' && form.flash_price !== '' ? form.flash_ends_at || null : null,
      semester: form.semester ? Number(form.semester) : null,
      file_path: deliveryMode === 'upload' ? form.file_path || null : null,
      file_url: deliveryMode === 'link' ? form.file_url || null : null,
      file_name: form.file_name || null,
      file_size: form.file_size || null,
      mime_type: form.mime_type || null,
      card_layout: form.card_layout || 'landscape',
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
      is_active: form.is_active,
      show_on_home: form.show_on_home !== false,
      sold_manual: Number(form.sold_manual) || 0,
      ...(isEditing ? { id: initialData.id } : {}),
    }
    try {
      const res = await fetch('/api/admin/products', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        addToast((data.error || 'Gagal menyimpan').replace(/[{}"]/g, ''), 'error')
      } else {
        addToast(isEditing ? 'Produk diperbarui!' : 'Produk berhasil disimpan!', 'success')
        if (data.warning) addToast(data.warning, 'error')
        if (isDemo && typeof window !== 'undefined') {
          const existing = JSON.parse(localStorage.getItem('_bgym_demo_products') || '[]')
          const next = isEditing
            ? existing.map((p) => (p.id === initialData.id ? { ...p, ...payload, id: p.id } : p))
            : [...existing, { ...payload, id: 'demo-' + Date.now(), is_active: true }]
          localStorage.setItem('_bgym_demo_products', JSON.stringify(next))
        }
        localStorage.removeItem(draftKey)
        setTimeout(() => {
          router.push('/admin/produk')
          router.refresh()
        }, 600)
      }
    } catch (e) {
      addToast(e.message || 'Gagal menyimpan', 'error')
    } finally {
      setSaving(false)
    }
  }

  const discount = calcDiscount(form.original_price, form.sale_price)
  const coverImage = coverPreview || (typeof form.cover_path === 'string' ? form.cover_path : '')

  const handlePreview = () => {
    if (initialData?.is_active && initialData.slug) window.open(`/produk/${initialData.slug}`, '_blank', 'noopener,noreferrer')
  }

  const handleUpload = async (e, kind) => {
    const file = e.target.files?.[0]
    if (!file || uploadingRef.current) return
    uploadingRef.current = true; setUploading(true)
    try {
      const media = await uploadMedia(file, kind === 'preview' ? 'cover' : kind)
      if (kind === 'cover') { setCoverPreview(media.url); updateField('cover_path', media.url) }
      else if (kind === 'preview') { updateField('preview_images', [...(form.preview_images || []), media.url].slice(0, 6)) }
      else { updateField('file_path', media.path); updateField('file_url', ''); updateField('file_size', (media.size / 1024 / 1024).toFixed(1) + ' MB') }
      setToast({ type: 'success', message: 'File berhasil diunggah. Simpan produk untuk menerapkan perubahan.' })
    } catch (error) { setToast({ type: 'error', message: error?.message || 'Unggahan gagal. Coba lagi.' }) }
    finally { uploadingRef.current = false; setUploading(false); e.target.value = '' }
  }

  return (
    <form onSubmit={handleSubmit}><fieldset disabled={saving || uploading} className="space-y-5 min-w-0">
      {pendingDraft && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-base">📝</span>
          <p className="min-w-0 flex-1 text-sm text-amber-900"><strong>Ada draft tersimpan</strong> di browser ini. Pulihkan untuk melanjutkan?</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={discardPendingDraft}>Buang</Button>
            <Button type="button" size="sm" onClick={applyPendingDraft}>Pulihkan</Button>
          </div>
        </div>
      )}
      {uploading && <p role="status">Mengunggah file…</p>}
      {draftError && <p role="status" className="text-sm text-amber-800">Draf belum bisa disimpan di browser ini. Simpan ke toko sebelum keluar.</p>}
      {dirty && !savedDraft && !draftError && <p role="status" className="text-sm text-slate-600">Perubahan belum disimpan ke toko.</p>}
      {dirty && savedDraft && (
        <div className="px-4 py-2 bg-blue-50 text-blue-600 text-xs rounded-lg border border-blue-200 flex items-center gap-2">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Draf tersimpan di browser ini. Belum disimpan ke toko.
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
      {/* Identitas */}
      <CardSection title="Identitas Produk">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Judul Produk</label>
          <input
            type="text"
            value={form.title}
            onChange={e => updateField('title', e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            placeholder="Masukkan judul produk"
            required
          />
        </div>
      </CardSection>

      <CardSection title="Foto Produk">
        <label className="group block cursor-pointer overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50 transition-colors hover:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500">
          {coverImage ? (
            <div className="relative aspect-[4/3] bg-cover bg-center" style={{ backgroundImage: `url("${coverImage}")` }}>
              <span className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-2 text-center text-sm font-semibold text-white">Ganti cover</span>
            </div>
          ) : (
            <div className="flex aspect-[4/3] flex-col items-center justify-center px-4 text-center">
              <svg aria-hidden="true" className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2 1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="mt-2 text-sm font-semibold text-emerald-700">Tambah foto produk</span>
              <span className="mt-1 text-xs text-gray-500">JPG, PNG, WebP · otomatis dikompres</span>
            </div>
          )}
          <input aria-label="Unggah atau ganti foto produk" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={e => handleUpload(e, 'cover')} className="sr-only" />
        </label>
        {coverImage && (
          <button type="button" onClick={() => { setCoverPreview(null); updateField('cover_path', '') }} className="min-h-10 text-sm font-semibold text-red-600 hover:text-red-700">
            Hapus cover
          </button>
        )}
      </CardSection>


      {/* Konten */}
      <CardSection title="Konten">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label>
          <RichTextEditor
            value={form.description}
            onChange={val => updateField('description', val)}
            placeholder="Tulis deskripsi produk..."
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">FAQ</label>
          <FAQEditor faqs={form.faqs} onChange={val => updateField('faqs', val)} />
        </div>
      </CardSection>

      {/* File produk */}
      <CardSection title="File Produk">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-100 p-1 sm:grid-cols-4">
            {[
              ['upload', 'Upload file'], ['pdf', 'PDF / Ebook'], ['gdrive', 'Google Drive'], ['other', 'Tautan lain'],
            ].map(([value, label]) => (
              <button key={value} type="button" aria-pressed={value === 'upload' || value === 'pdf' ? deliveryMode === 'upload' && uploadKind === value : deliveryMode === 'link' && linkPlatform === value} onClick={() => {
                if (value === 'upload' || value === 'pdf') { setDeliveryMode('upload'); setUploadKind(value); updateField('file_url', '') }
                else { setDeliveryMode('link'); setLinkPlatform(value); updateField('file_path', '') }
              }} className={`min-h-10 rounded-md px-2 text-xs font-semibold ${(value === 'upload' || value === 'pdf' ? deliveryMode === 'upload' && uploadKind === value : deliveryMode === 'link' && linkPlatform === value) ? 'bg-white text-emerald-800 shadow-sm' : 'text-gray-600'}`}>
                {label}
              </button>
            ))}
          </div>
          {deliveryMode === 'link' ? (
            <div>
              <label htmlFor="product-delivery-link" className="mb-1 block text-sm font-medium text-gray-700">Tautan file / materi</label>
              <input id="product-delivery-link" type="url" inputMode="url" value={form.file_url || ''} onChange={e => updateField('file_url', e.target.value)} placeholder={linkPlatform === 'gdrive' ? 'https://drive.google.com/...' : 'https://...'} className="w-full rounded-lg border border-gray-200 bg-[var(--input-bg)] px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
              <p className="mt-1 text-xs text-gray-500">Pastikan akses tautan dibuka untuk pembeli.</p>
            </div>
          ) : <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">File Produk</label>
            <label className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center hover:border-emerald-500 transition-colors cursor-pointer block">
              {form.file_path ? (
                <div>
                  <svg className="w-8 h-8 mx-auto text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-sm text-emerald-500 font-medium mt-2">Ganti File</p>
                  <p className="text-xs text-gray-400 mt-1">{form.file_size || 'File tersimpan'}</p>
                </div>
              ) : (
                <div>
                  <svg className="w-8 h-8 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-sm text-gray-400 mt-2">Klik untuk upload file</p>
                  <p className="text-xs text-gray-300 mt-1">PDF, ZIP, DOC, XLS (max 50MB)</p>
                </div>
              )}
              <input type="file" disabled={uploading} accept={uploadKind === 'pdf' ? '.pdf' : '.pdf,.zip,.doc,.docx,.xls,.xlsx,.ppt,.pptx'} onChange={e => { if (e.target.files?.[0]) { updateField('file_name', e.target.files[0].name); setUploadKind(/\.pdf$/i.test(e.target.files[0].name) ? 'pdf' : 'upload') } handleUpload(e, 'file') }} className="hidden" />
            </label>
          </div>}
        </div>
      </CardSection>

      {/* Klasifikasi */}
      <CardSection title="Klasifikasi">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
            <select
              value={form.category_id}
              onChange={e => updateField('category_id', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            >
              <option value="">Pilih kategori</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipe</label>
            <div className="flex gap-4 mt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="free"
                  checked={form.type === 'free'}
                  onChange={e => updateField('type', e.target.value)}
                  className="text-emerald-500 focus:ring-emerald-500"
                />
                <span className="text-sm font-medium text-gray-700">Free</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="paid"
                  checked={form.type === 'paid'}
                  onChange={e => updateField('type', e.target.value)}
                  className="text-emerald-500 focus:ring-emerald-500"
                />
                <span className="text-sm font-medium text-gray-700">Paid</span>
              </label>
            </div>
            {form.type === 'free' && (
              <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-gray-200 p-3">
                <input type="checkbox" checked={!!form.pay_what_you_want} onChange={e => updateField('pay_what_you_want', e.target.checked)} className="mt-0.5 h-4 w-4 text-emerald-500 focus:ring-emerald-500" />
                <span className="text-sm text-gray-700"><span className="font-medium">Bayar seikhlasnya</span><span className="block text-xs text-gray-500">Tampilkan kolom nominal opsional (saran Rp5.000) sebelum tombol Download. Kosong = tetap gratis.</span></span>
              </label>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
          <div className="flex flex-wrap gap-2">
            {[['', 'Tidak pakai semester'], ['1', 'Semester 1'], ['2', 'Semester 2']].map(([value, label]) => (
              <button
                key={value || 'none'}
                type="button"
                onClick={() => updateField('semester', value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${form.semester === value ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-gray-400">Produk bersemester bisa disembunyikan sekaligus lewat saklar di halaman daftar Produk.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Badge (pilih satu)</label>
          <div className="flex flex-wrap gap-2">
            {BADGE_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleBadge(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  form.badges.includes(opt.value)
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="mt-2">
            <input
              type="text"
              value={form.badge_custom}
              onChange={e => updateField('badge_custom', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              placeholder="Custom badge (opsional)"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={e => updateField('is_featured', e.target.checked)}
              className="peer relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-gray-200 transition-colors before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:shadow before:transition-transform checked:bg-emerald-500 checked:before:translate-x-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            />
            <span className="text-sm font-medium text-gray-700">Highlight (kartu bergoyang di toko)</span>
          </label>
        </div>
      </CardSection>

      {/* Harga */}
      {form.type === 'paid' && (
        <CardSection title="Harga">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Harga Jual (Rp)</label>
              <input
                type="number"
                value={form.sale_price}
                onChange={e => updateField('sale_price', parseInt(e.target.value) || 0)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                min="0"
              />
              <p className={`mt-1 text-xs ${Number(form.sale_price) > 0 && Number(form.sale_price) < 1000 ? 'font-semibold text-red-600' : 'text-gray-500'}`}>
                Minimal Rp1.000 — batas terkecil pembayaran online (QRIS/e-wallet).
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Harga Asli (Rp) — opsional</label>
              <input
                type="number"
                value={form.original_price}
                onChange={e => updateField('original_price', e.target.value ? parseInt(e.target.value) : '')}
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                min="0"
                placeholder="Contoh: 50000"
              />
            </div>
          </div>
          <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-sm font-medium text-gray-700 mb-1">Pratinjau Harga</p>
            <p className="text-2xl font-bold text-gray-900">{formatRupiah(form.sale_price)}</p>
            {discount.showDiscount && (
              <div className="mt-1 flex items-center gap-2">
                <span className="text-sm line-through text-gray-400">{formatRupiah(form.original_price)}</span>
                <span className="text-xs font-semibold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                  Hemat {formatRupiah(discount.saving)} ({discount.percent}%)
                </span>
              </div>
            )}
          </div>
        </CardSection>
      )}
      {/* Bentuk kartu */}
      <div id="bagian-webinar" className="scroll-mt-20" />
      <CardSection title="📅 Webinar / Acara (opsional)">
        <p className="text-xs leading-relaxed text-gray-500">
          Isi tanggal &amp; jam acara supaya muncul hitung mundur dan produk tampil di halaman <b>/webinar</b>. Kosongkan kalau bukan acara.
        </p>
        <label className="mt-3 block text-sm font-medium text-gray-700">
          Waktu acara (WIB)
          <input type="datetime-local" value={form.event_at} onChange={e => updateField('event_at', e.target.value)} className="mt-1 w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
        </label>
        {!form.event_at && <p className="mt-1 text-xs text-gray-500">Ketuk kotak di atas untuk memilih tanggal dan jam.</p>}
        {form.event_at && <button type="button" onClick={() => updateField('event_at', '')} className="mt-2 min-h-11 text-sm font-semibold text-red-600">Hapus waktu acara</button>}
      </CardSection>

      {form.type === 'paid' && (
        <CardSection title="💰 Nominal Pilihan Pembeli (opsional)">
          <p className="text-xs leading-relaxed text-gray-500">
            Pembeli memilih sendiri nominal yang dibayar, cocok untuk webinar atau donasi. Kosongkan dua-duanya kalau harga tetap (pakai Harga Jual).
          </p>
          <label className="mt-3 block text-sm font-medium text-gray-700">
            Pilihan nominal (Rp), pisahkan dengan koma
            <input inputMode="numeric" value={form.price_options_text} onChange={e => updateField('price_options_text', e.target.value)} placeholder="Contoh: 20000, 40000, 50000" className="mt-1 w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
          </label>
          {parsePriceOptions(form.price_options_text).length > 0 && (
            <p className="mt-1 text-xs text-emerald-700">Tampil: {parsePriceOptions(form.price_options_text).map((n) => `Rp${n.toLocaleString('id-ID')}`).join(' · ')}</p>
          )}
          <label className="mt-3 flex min-h-11 items-center gap-3 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={form.allow_custom_price} onChange={e => updateField('allow_custom_price', e.target.checked)} className="h-5 w-5 accent-emerald-600" />
            Boleh isi nominal sendiri
          </label>
          {form.allow_custom_price && (
            <label className="mt-2 block text-sm font-medium text-gray-700">
              Nominal minimal (Rp)
              <input type="number" min="1000" value={form.min_price} onChange={e => updateField('min_price', e.target.value === '' ? '' : parseInt(e.target.value) || 0)} placeholder="Contoh: 20000" className="mt-1 w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
              <span className="mt-1 block text-xs text-gray-500">Paling kecil Rp1.000 (batas pembayaran online).</span>
            </label>
          )}
        </CardSection>
      )}

      <CardSection title="Bentuk Kartu di Toko">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {CARD_LAYOUTS.map((layout) => {
            const active = form.card_layout === layout.value
            const bar = 'rounded-[3px] bg-current opacity-60'
            return (
              <button
                key={layout.value}
                type="button"
                aria-pressed={active}
                onClick={() => updateField('card_layout', layout.value)}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors ${active ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500' : 'border-gray-200 bg-white text-gray-400 hover:border-gray-300'}`}
              >
                <span className="flex h-14 w-full flex-col justify-center gap-1 rounded-lg bg-gray-50 p-1.5">
                  {layout.value === 'compact' && [0, 1, 2].map((i) => <span key={i} className="flex items-center gap-1"><span className={`h-2.5 w-2.5 ${bar}`} /><span className={`h-1.5 flex-1 ${bar}`} /></span>)}
                  {layout.value === 'landscape' && [0, 1].map((i) => <span key={i} className="flex items-center gap-1"><span className={`h-4 w-4 ${bar}`} /><span className={`h-2 flex-1 ${bar}`} /></span>)}
                  {layout.value === 'square' && <span className="mx-auto grid w-12 grid-cols-2 gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-4 ${bar}`} />)}</span>}
                  {layout.value === 'portrait' && <span className="grid grid-cols-3 gap-1">{[0, 1, 2].map((i) => <span key={i} className={`h-9 ${bar}`} />)}</span>}
                  {layout.value === 'wide' && <><span className={`h-6 ${bar}`} /><span className={`h-1.5 w-2/3 ${bar}`} /></>}
                </span>
                <span className={`text-[11px] font-semibold ${active ? 'text-emerald-700' : 'text-gray-600'}`}>{layout.label}</span>
              </button>
            )
          })}
        </div>
      </CardSection>

      <details className="group rounded-2xl border border-gray-200 bg-white/60 p-1 open:bg-transparent">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-xl px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          <span>Pengaturan lanjutan <span className="font-normal text-gray-500">— stok, SEO{form.type === 'paid' ? ', flash sale, bundle' : ''}</span></span>
          <span aria-hidden="true" className="transition-transform group-open:rotate-180">▾</span>
        </summary>
        <div className="mt-3 space-y-5">


      {form.type === 'paid' && (
        <CardSection title="⚡ Flash Sale (opsional)">
          <p className="text-xs leading-relaxed text-gray-500">
            Harga promo sementara dengan hitung mundur di halaman produk. Setelah waktu habis, harga otomatis kembali ke Harga Jual. Kosongkan harga untuk mematikan.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-gray-700">
              Harga flash sale (Rp)
              <input
                type="number"
                min="0"
                value={form.flash_price}
                onChange={e => updateField('flash_price', e.target.value === '' ? '' : parseInt(e.target.value) || 0)}
                placeholder="Contoh: 15000"
                className="mt-1 w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Berakhir (WIB)
              <input
                type="datetime-local"
                value={form.flash_ends_at}
                required={form.flash_price !== ''}
                onChange={e => updateField('flash_ends_at', e.target.value)}
                className="mt-1 w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>
          </div>
          {form.flash_price !== '' && Number(form.flash_price) >= Number(form.sale_price || 0) && (
            <p className="mt-2 text-xs font-semibold text-red-600">Harga flash sale harus lebih murah dari Harga Jual.</p>
          )}
          {form.flash_price !== '' && Number(form.flash_price) > 0 && Number(form.flash_price) < 1000 && (
            <p className="mt-2 text-xs font-semibold text-red-600">Minimal Rp1.000.</p>
          )}
        </CardSection>
      )}

      {form.type === 'paid' && (
        <CardSection title="Isi Paket / Bundle (opsional)">
          <p className="text-xs leading-relaxed text-gray-500">
            Centang produk lain yang ikut didapat pembeli saat membeli produk ini. Cocok untuk paket hemat, misalnya &ldquo;Paket Kelas 4 Lengkap&rdquo;. Pembeli akan mendapat tombol download untuk setiap produk yang dicentang.
          </p>
          {(() => {
            const options = productOptions.filter((p) => p.id !== initialData?.id)
            const picked = form.bundle_product_ids || []
            const worth = options.filter((p) => picked.includes(p.id)).reduce((sum, p) => sum + Number(p.sale_price || 0), 0)
            return options.length === 0 ? (
              <p className="mt-3 text-sm text-gray-400">Belum ada produk lain.</p>
            ) : (
              <>
                <div className="mt-3 max-h-64 space-y-1 overflow-y-auto rounded-xl border border-gray-200 p-2">
                  {options.map((p) => (
                    <label key={p.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={picked.includes(p.id)}
                        onChange={(e) => updateField('bundle_product_ids', e.target.checked ? [...picked, p.id] : picked.filter((id) => id !== p.id))}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm text-gray-800">{p.title}</span>
                      <span className="shrink-0 text-xs text-gray-500">{p.type === 'free' ? 'Gratis' : formatRupiah(p.sale_price)}</span>
                    </label>
                  ))}
                </div>
                {picked.length > 0 && (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    {picked.length} produk dalam paket · total harga satuan {formatRupiah(worth)}
                    {worth > Number(form.sale_price || 0) && ` · pembeli hemat ${formatRupiah(worth - Number(form.sale_price || 0))}`}
                  </p>
                )}
              </>
            )
          })()}
        </CardSection>
      )}

      {/* Stok */}
      <CardSection title="Stok">
        <div className="flex gap-4 mb-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="stock_type"
              value="unlimited"
              checked={form.stock_type === 'unlimited'}
              onChange={e => updateField('stock_type', e.target.value)}
              className="text-emerald-500 focus:ring-emerald-500"
            />
            <span className="text-sm font-medium text-gray-700">Unlimited</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="stock_type"
              value="limited"
              checked={form.stock_type === 'limited'}
              onChange={e => updateField('stock_type', e.target.value)}
              className="text-emerald-500 focus:ring-emerald-500"
            />
            <span className="text-sm font-medium text-gray-700">Limited</span>
          </label>
        </div>
        {form.stock_type === 'limited' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah Stok</label>
            <input
              type="number"
              value={form.stock_qty}
              onChange={e => updateField('stock_qty', parseInt(e.target.value) || 0)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              min="0"
            />
            {initialData?.stock_type === 'limited' && (
              <p className="text-xs text-gray-400 mt-1">Stok saat ini: {initialData.stock_qty}</p>
            )}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tambahan terjual (di luar toko)</label>
          <input
            type="number"
            min="0"
            value={form.sold_manual ?? 0}
            onChange={e => updateField('sold_manual', Math.max(0, parseInt(e.target.value) || 0))}
            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
          />
          <p className="text-xs text-gray-400 mt-1">Dijumlahkan dengan pesanan lunas di toko, tampil di kartu sebagai &quot;N× terjual&quot;. Isi bila ada penjualan di luar toko ini. Butuh SQL 022.</p>
        </div>
      </CardSection>

      {/* SEO */}
      <CardSection title="SEO">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Meta Title</label>
          <input
            type="text"
            value={form.meta_title}
            onChange={e => updateField('meta_title', e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            placeholder="{title} — Kreacy"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Meta Description</label>
          <textarea
            value={form.meta_description}
            onChange={e => updateField('meta_description', e.target.value)}
            rows={2}
            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-[var(--input-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            placeholder="Deskripsi singkat untuk SEO..."
          />
        </div>
      </CardSection>
        </div>
      </details>

        </div>
        <aside className="min-w-0 space-y-6 xl:sticky xl:top-4">

      <CardSection title="Pratinjau Isi (opsional)">
        <p className="text-xs leading-relaxed text-gray-500">Upload 2–6 screenshot halaman isi file. Pembeli bisa melihatnya sebelum membeli.</p>
        {form.preview_images?.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {form.preview_images.map((url, index) => (
              <div key={url} className="relative aspect-[3/4] overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                <img src={url} alt={`Pratinjau ${index + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-label={`Hapus pratinjau ${index + 1}`}
                  onClick={() => updateField('preview_images', form.preview_images.filter((u) => u !== url))}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white shadow"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
        {(form.preview_images?.length || 0) < 6 && (
          <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-3 text-sm font-semibold text-emerald-700 hover:border-emerald-500">
            + Tambah gambar pratinjau
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={e => handleUpload(e, 'preview')} className="sr-only" />
          </label>
        )}
      </CardSection>

      {/* Publish */}
      <CardSection title="Publikasi">
        <label className="flex items-center gap-3 cursor-pointer">
          <span className="flex-1 text-sm text-gray-700"><span className="font-medium">{form.is_active ? 'Aktif' : 'Draft'}</span><span className="block text-xs text-gray-500">Draft tidak terlihat pembeli.</span></span>
          <input type="checkbox" checked={form.is_active} onChange={e => updateField('is_active', e.target.checked)} className="peer relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-gray-200 transition-colors before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:shadow before:transition-transform checked:bg-emerald-500 checked:before:translate-x-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300" />
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <span className="flex-1 text-sm text-gray-700"><span className="font-medium">Tampil di Beranda</span><span className="block text-xs text-gray-500">Matikan supaya hanya muncul di Produk, Kategori, dan pencarian.</span></span>
          <input type="checkbox" checked={form.show_on_home !== false} onChange={e => updateField('show_on_home', e.target.checked)} className="peer relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-gray-200 transition-colors before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:shadow before:transition-transform checked:bg-emerald-500 checked:before:translate-x-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300" />
        </label>
      </CardSection>

      <CardSection title="Ringkasan">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Preview kartu di toko</p>
          <div
            className="grid grid-cols-6 gap-2 rounded-2xl bg-gradient-to-b from-emerald-500 to-[#e8f7f6] p-3"
            onClickCapture={(e) => { if (e.target.closest('a')) e.preventDefault() }}
          >
            <div className={getCardLayout(form.card_layout).grid}>
              <ProductCard product={{
                ...form,
                id: 'preview',
                title: form.title || 'Judul produk',
                cover_path: coverImage,
                sale_price: Number(form.sale_price) || 0,
                original_price: Number(form.original_price) || null,
                stock_qty: form.stock_type === 'limited' ? Number(form.stock_qty) || 0 : null,
              }} />
            </div>
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <p className="break-words font-semibold text-gray-900">{form.title || 'Judul produk'}</p>
          <p className="text-gray-600">{form.type === 'paid' ? formatRupiah(form.sale_price) : 'Gratis'}</p>
          <p className="text-xs text-gray-500">{categories.find(category => category.id === form.category_id)?.name || 'Belum ada kategori'} · {form.card_layout || 'landscape'}</p>
        </div>
        {form.type === 'paid' && (
          <div>
            <label htmlFor="purchase-button-label" className="block text-sm font-medium text-gray-700 mb-1">Teks tombol beli</label>
            <select id="purchase-button-label" value={form.purchase_button_label} onChange={e => updateField('purchase_button_label', e.target.value)} className="w-full rounded-lg border border-gray-200 bg-[var(--input-bg)] px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20">
              <option value="Beli Sekarang">Beli Sekarang</option>
              <option value="Pesan Sekarang">Pesan Sekarang</option>
              <option value="Dapatkan Sekarang">Dapatkan Sekarang</option>
            </select>
          </div>
        )}
      </CardSection>

        </aside>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-2 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={() => leave(() => router.back())}
          className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-600 ring-1 ring-inset ring-red-200 transition-colors hover:bg-red-100"
        >
          Batal
        </button>
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={!initialData?.is_active} title="Membuka versi produk yang sudah diterbitkan" onClick={handlePreview}
            className="whitespace-nowrap rounded-xl border border-emerald-500 bg-white px-3.5 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:border-gray-200 disabled:text-gray-400 disabled:hover:bg-white"
          >
            Lihat Terbitan
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="whitespace-nowrap rounded-xl bg-emerald-700 px-3.5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition-colors hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Menyimpan...' : isEditing ? 'Perbarui Produk' : 'Simpan Produk'}
          </button>
        </div>
      </div>
    </fieldset></form>
  )
}

function CardSection({ title, children }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5">
      <h3 className="mb-4 text-base font-bold text-gray-800">{title}</h3>
      <div className="space-y-4">{children}</div>
    </div>
  )
}
