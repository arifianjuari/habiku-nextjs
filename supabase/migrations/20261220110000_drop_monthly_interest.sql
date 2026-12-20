-- Lanjutan 20261220100000_realistic_savings_interest: aplikasi sudah memakai bunga
-- per tahun dan RPC v3, jadi kolom bunga per bulan dan RPC v2 dihapus.
-- Nilai lama tersimpan di habiku_backup_20261219.savings_pocket_rates_20261220
-- dan habiku_backup_20261219.family_interest_caps_20261220.

drop function if exists public.create_savings_pocket_v2 (
  uuid, text, public.savings_pocket_type, text, text, int, int, int, numeric, boolean
);
drop function if exists public.update_savings_pocket_v2 (
  uuid, text, text, text, int, public.savings_pocket_type, int, int, numeric, boolean
);

alter table public.savings_pockets drop column if exists monthly_interest_bps;
alter table public.family_settings drop column if exists max_monthly_interest_bps;
