-- Ringkasan energi per anak, dijumlah di database.
--
-- Sebelumnya halaman ortu menarik SEMUA baris point_ledger anak sekeluarga lalu
-- menjumlahkannya di aplikasi. PostgREST memotong hasil di max_rows (1000), jadi
-- begitu keluarga punya >1000 baris, jumlahnya salah (mis. dompet −165, padahal 2).
--
-- security invoker: RLS point_ledger_select_family tetap berlaku, jadi pemanggil
-- hanya mendapat angka untuk anak di keluarganya sendiri (anak lain → 0).

create or replace function public.energy_summary_by_profile (p_profile_ids uuid[])
returns table (
  profile_id uuid,
  wallet_balance integer,
  total_energy integer,
  earn_total integer
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    p.id as profile_id,
    coalesce(sum(l.amount) filter (where l.goal_id is null), 0)::int as wallet_balance,
    coalesce(sum(l.amount), 0)::int as total_energy,
    coalesce(sum(l.amount) filter (where l.type = 'earn'), 0)::int as earn_total
  from unnest(p_profile_ids) as p (id)
  left join public.point_ledger l on l.profile_id = p.id
  group by p.id;
$$;

comment on function public.energy_summary_by_profile (uuid[]) is
  'Per anak: saldo dompet (goal_id null), total energi (dompet + kantong target), total earn. Dijumlah di DB agar tidak terpotong max_rows.';

revoke all on function public.energy_summary_by_profile (uuid[]) from public, anon;
grant execute on function public.energy_summary_by_profile (uuid[]) to authenticated, service_role;
