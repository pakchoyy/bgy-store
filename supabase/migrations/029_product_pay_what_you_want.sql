-- Produk gratis: tampilkan kolom "Bayar seikhlasnya" (opsional) sebelum tombol Download.
alter table public.products add column if not exists pay_what_you_want boolean not null default false;
grant select (pay_what_you_want) on public.products to anon;
update public.products set pay_what_you_want = true where slug = 'caaz54p6';

-- Rollback:
-- alter table public.products drop column if exists pay_what_you_want;
