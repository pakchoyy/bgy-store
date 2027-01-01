# Pindah toko dari Vercel ke Cloudflare Workers

Branch: `pindah-cloudflare`. Toko di Vercel (`main`) tetap jalan sampai domain dipindah.
Butuh **Workers Paid ($5/bulan)**: ukuran Worker sekitar 2,8 MB terkompresi, batas paket gratis 3 MB dan CPU 10 ms.

## 1. Siapkan di dashboard Cloudflare
1. Aktifkan Workers Paid dan R2.
2. R2 > Create bucket, nama persis: `bgy-store-cache`.
3. Workers & Pages > Create > Import a repository > `pakchoyy/bgy-store`.
   - Nama Worker: `bgy-store` (harus sama dengan `wrangler.jsonc`)
   - Production branch: `pindah-cloudflare`
   - Build command: `npm run cf:build`
   - Deploy command: `npm run cf:deploy`

## 2. Variabel
Salin nilainya dari Vercel > Settings > Environment Variables. Jangan kirim nilainya lewat chat.

**Build variables** (Settings > Build), juga isi di Variables & Secrets:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`

**Variables & Secrets** (pakai tipe Secret untuk kunci):
`SUPABASE_SERVICE_ROLE_KEY`, `MAYAR_API_KEY`, `MAYAR_API_URL`, `MAYAR_WEBHOOK_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ADMIN_NOTIFY_EMAIL`, `ADMIN_EMAILS`, `BGY_ADMIN_EMAILS`, `CRON_SECRET`, `MCP_ADMIN_TOKEN`, `TRAKTIR_DEFAULT_EMAIL`, `TRAKTIR_DEFAULT_PHONE`, dan semua `KLAIM_HMAC_SECRET*` yang ada di Vercel.

## 3. Tes di alamat `*.workers.dev`
Databasenya sama dengan toko asli, jadi pesanan dan edit yang dibuat saat tes adalah sungguhan.
- [ ] Beranda, produk, cari, dan gambar tampil
- [ ] Login admin, ubah satu produk, perubahan langsung tampil
- [ ] Unduh produk gratis
- [ ] PDF ber-watermark (bila dipakai)
- [ ] Satu pembayaran sungguhan sampai lunas dan link unduhan masuk email
  (webhook Mayar masih ke domain utama; halaman tunggu mengecek status sendiri)

## 4. Pindah domain
1. Isi `"crons": ["17 20 * * *"]` di `wrangler.jsonc`, hapus `crons` di `vercel.json`.
2. Worker > Settings > Domains & Routes > tambah domain toko (dan `www`).
3. Alamat webhook Mayar tidak berubah karena domainnya sama. Tes satu pembayaran lagi.
4. Biarkan project Vercel seminggu sebagai cadangan. Untuk batal, arahkan DNS kembali ke Vercel.

Catatan: edit admin di Vercel tidak menyegarkan cache di Cloudflare, dan sebaliknya (maksimal telat 1 jam). Selama masa tes ini wajar.
