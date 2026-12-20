-- Konsep v2 · K6 / G12: bonus check-in harian dihapus.
-- Energi setara uang (K1); membuka aplikasi bukan pekerjaan. Uang saku tetap
-- (pengganti di K6) dibuat bersama fitur gajian (K5).
--
-- Fungsi dipertahankan agar klien lama yang masih memanggilnya mendapat galat
-- yang jelas, bukan "function not found". Tidak ada lagi energi yang dibayar.
-- Riwayat lama (point_ledger type 'bonus_checkin', tabel daily_check_ins) tetap
-- tersimpan sebagai pemasukan historis.

create or replace function public.award_daily_checkin_bonus (p_profile_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
begin
  raise exception 'checkin_bonus_removed'
    using errcode = 'P0001',
          hint = 'Bonus check-in dihapus (konsep v2 K6).';
end;
$fn$;

revoke execute on function public.award_daily_checkin_bonus (uuid) from public, anon, authenticated;
grant execute on function public.award_daily_checkin_bonus (uuid) to service_role;

comment on function public.award_daily_checkin_bonus (uuid) is
  'Dihapus (konsep v2 K6): selalu menolak. Riwayat bonus_checkin lama tetap tersimpan.';
