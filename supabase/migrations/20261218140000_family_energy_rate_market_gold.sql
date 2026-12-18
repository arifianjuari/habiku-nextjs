-- Konsep v2 · K1 / K7 — G5, G13, G15.
--
-- K1: kurs energi ditetapkan ortu secara eksplisit (rupiah per 1 ⚡). Sebelumnya
--     kurs Rp1.000 hanya tersirat di perhitungan harga emas.
-- K7: emas hanya mengikuti harga pasar; mode harga manual dihapus; satuan "gram".

-- 1. Kurs energi keluarga. Bawaan 1000 = perilaku lama, jadi nilai energi yang
--    sudah ada tidak berubah.
alter table public.family_settings
  add column if not exists energy_rate_idr int not null default 1000;

alter table public.family_settings
  drop constraint if exists family_settings_energy_rate_idr_range;

alter table public.family_settings
  add constraint family_settings_energy_rate_idr_range
  check (energy_rate_idr between 1 and 1000000);

comment on column public.family_settings.energy_rate_idr is
  'Kurs energi keluarga: rupiah per 1 ⚡ (konsep v2 · K1). Dipakai untuk harga emas dan tampilan kewajiban ortu.';

-- 2. Acuan pasar terakhir dalam rupiah, agar harga emas bisa dihitung ulang
--    seketika saat kurs berubah tanpa menunggu cron harian.
alter table public.family_settings
  add column if not exists gold_market_idr_per_gram int,
  add column if not exists gold_price_updated_at timestamptz;

alter table public.family_settings
  drop constraint if exists family_settings_gold_market_idr_positive;

alter table public.family_settings
  add constraint family_settings_gold_market_idr_positive
  check (gold_market_idr_per_gram is null or gold_market_idr_per_gram > 0);

comment on column public.family_settings.gold_market_idr_per_gram is
  'Harga acuan emas dunia terakhir (rupiah per gram, tanpa spread).';
comment on column public.family_settings.gold_price_updated_at is
  'Waktu harga acuan emas terakhir diambil.';

-- 3. Emas hanya mengikuti harga pasar (K7). Harga manual tidak lagi diizinkan.
update public.family_settings
set gold_follow_market = true
where gold_follow_market is distinct from true;

alter table public.family_settings
  alter column gold_follow_market set default true;

alter table public.family_settings
  drop constraint if exists family_settings_gold_market_only;

alter table public.family_settings
  add constraint family_settings_gold_market_only
  check (gold_follow_market);

comment on column public.family_settings.gold_follow_market is
  'Selalu true sejak konsep v2 · K7: harga emas hanya dari acuan pasar (rupiah/gram ÷ energy_rate_idr, spread 2%).';

-- 4. Satuan emas selalu gram (G15).
update public.family_settings
set gold_unit_label = 'gram'
where gold_unit_label is distinct from 'gram';

alter table public.family_settings
  alter column gold_unit_label set default 'gram';

-- 5. RPC harga manual tidak dipakai lagi oleh aplikasi; cabut akses ortu.
revoke execute on function public.update_gold_prices (int, int) from authenticated;
