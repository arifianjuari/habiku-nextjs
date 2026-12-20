-- Ringkasan per kantong tabungan, dijumlah di database.
--
-- Sebelumnya enrichPockets menarik SEMUA baris savings_transactions untuk semua
-- kantong lalu menjumlahkannya di aplikasi. PostgREST memotong hasil di max_rows
-- (1000), jadi begitu keluarga punya >1000 baris transaksi tabungan, saldo,
-- dana tertahan, bunga, dan kunci kantong dihitung dari data yang terpotong.
--
-- security invoker: RLS savings_transactions tetap berlaku, jadi pemanggil hanya
-- mendapat angka untuk kantong di keluarganya sendiri (kantong lain → 0/null).
--
-- Kolom:
--   balance                     sama dengan compute_savings_pocket_balance
--   reserved                    jumlah withdraw yang masih pending
--   interest_accrued            jumlah baris kind = 'interest'
--   latest_deposit_locked_until locked_until dari setoran terbaru (created_at)
--   has_active_deposit_lock     ada setoran dengan locked_until > now()
--                               (logika yang sama dengan pocket_is_locked,
--                               tanpa cek pocket_type; aplikasi yang mengecek)

create or replace function public.savings_pocket_summaries (p_pocket_ids uuid[])
returns table (
  pocket_id uuid,
  balance integer,
  reserved integer,
  interest_accrued integer,
  latest_deposit_locked_until timestamptz,
  has_active_deposit_lock boolean
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    p.id as pocket_id,
    coalesce(sum(
      case
        when t.kind in ('deposit', 'interest') then t.amount
        when t.kind = 'withdraw' and t.withdraw_status = 'approved' then -t.amount
        else 0
      end
    ), 0)::int as balance,
    coalesce(sum(t.amount) filter (
      where t.kind = 'withdraw' and t.withdraw_status = 'pending'
    ), 0)::int as reserved,
    coalesce(sum(t.amount) filter (where t.kind = 'interest'), 0)::int as interest_accrued,
    (
      select d.locked_until
      from public.savings_transactions d
      where d.pocket_id = p.id
        and d.kind = 'deposit'
      order by d.created_at desc, d.id desc
      limit 1
    ) as latest_deposit_locked_until,
    coalesce(bool_or(
      t.kind = 'deposit' and t.locked_until is not null and t.locked_until > now()
    ), false) as has_active_deposit_lock
  -- distinct: id ganda di argumen tidak boleh menggandakan jumlah.
  from (select distinct u.id from unnest(p_pocket_ids) as u (id)) as p
  left join public.savings_transactions t on t.pocket_id = p.id
  group by p.id;
$$;

comment on function public.savings_pocket_summaries (uuid[]) is
  'Per kantong: saldo (= compute_savings_pocket_balance), tarik pending, total bunga, locked_until setoran terbaru, dan apakah ada setoran yang masih terkunci. Dijumlah di DB agar tidak terpotong max_rows.';

revoke all on function public.savings_pocket_summaries (uuid[]) from public, anon;
grant execute on function public.savings_pocket_summaries (uuid[]) to authenticated, service_role;
