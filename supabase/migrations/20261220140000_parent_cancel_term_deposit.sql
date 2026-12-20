-- Ortu boleh membatalkan deposito yang masih terkunci; saldonya kembali ke dompet anak.
--
-- Keputusan (Desember 2026):
--   * Hanya ortu. Anak tetap menunggu jatuh tempo.
--   * Bunga yang sudah masuk tetap milik anak dan ikut kembali ke dompet.
--   * Bunga bulan berjalan hangus: hari-hari terkunci di bulan pembatalan tidak
--     dihitung saat akrual tanggal 1 (lewat pocket_locked_at).
--   * Kantong deposito bisa dipakai lagi untuk setoran baru.

alter table public.savings_transactions
  add column if not exists lock_cancelled_at timestamptz,
  add column if not exists lock_cancelled_by_account_id uuid references public.accounts (id) on delete set null,
  add column if not exists original_locked_until timestamptz;

comment on column public.savings_transactions.lock_cancelled_at is
  'Deposito dibatalkan ortu sebelum jatuh tempo; locked_until diset ke waktu ini, aslinya di original_locked_until.';

create index if not exists savings_transactions_lock_cancelled_by_idx
  on public.savings_transactions (lock_cancelled_by_account_id)
  where lock_cancelled_by_account_id is not null;

-- Hari terkunci untuk akrual bunga deposito. Bulan kalender tempat pembatalan
-- terjadi tidak dihitung sama sekali (bunga bulan berjalan hangus); bulan-bulan
-- sebelumnya tetap dihitung bila belum dibayar.
create or replace function public.pocket_locked_at (p_pocket_id uuid, p_at timestamptz)
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.savings_pockets p
    join public.savings_transactions t on t.pocket_id = p.id
    where p.id = p_pocket_id
      and p.pocket_type = 'term'
      and t.kind = 'deposit'
      and t.locked_until is not null
      and t.locked_until > p_at
      and (t.lock_cancelled_at is null or p_at < date_trunc('month', t.lock_cancelled_at))
  );
$$;

create or replace function public.cancel_term_deposit (
  p_pocket_id uuid,
  p_reason text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_pocket public.savings_pockets%rowtype;
  v_family_id uuid;
  v_amount int;
  v_reason text;
  v_ledger_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_pocket from public.savings_pockets where id = p_pocket_id and is_active for update;
  if not found then raise exception 'pocket_not_found' using errcode = 'P0001'; end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = v_pocket.profile_id;
  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_pocket.pocket_type <> 'term' or not public.pocket_is_locked(p_pocket_id) then
    raise exception 'pocket_not_locked' using errcode = 'P0001';
  end if;

  v_amount := public.compute_savings_pocket_balance(p_pocket_id)
    - public.compute_savings_reserved_balance(p_pocket_id);
  if v_amount < 1 then raise exception 'pocket_empty' using errcode = 'P0001'; end if;

  v_reason := nullif(trim(coalesce(p_reason, '')), '');
  if v_reason is not null and char_length(v_reason) > 160 then
    v_reason := substring(v_reason from 1 for 160);
  end if;

  -- Akhiri kunci sekarang; simpan tanggal jatuh tempo aslinya.
  update public.savings_transactions
  set original_locked_until = locked_until,
      locked_until = now(),
      lock_cancelled_at = now(),
      lock_cancelled_by_account_id = v_user
  where pocket_id = p_pocket_id
    and kind = 'deposit'
    and locked_until is not null
    and locked_until > now();

  -- Seluruh saldo (pokok + bunga yang sudah masuk) kembali ke dompet.
  insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
  values (v_pocket.profile_id, v_user, v_amount, 'savings_withdraw', null)
  returning id into v_ledger_id;

  insert into public.savings_transactions (
    pocket_id, profile_id, kind, amount, withdraw_status, note,
    requested_by_account_id, reviewed_by_account_id, reviewed_at, ledger_id
  )
  values (
    p_pocket_id, v_pocket.profile_id, 'withdraw', v_amount, 'approved',
    substring(('Deposito dibatalkan ortu' || coalesce(': ' || v_reason, '')) from 1 for 200),
    v_user, v_user, now(), v_ledger_id
  );

  insert into public.notifications (recipient_id, recipient_type, type, content)
  values (
    v_pocket.profile_id, 'profile', 'term_deposit_cancelled',
    'Deposito «' || v_pocket.name || '» dibatalkan Papa/Mama. '
      || v_amount::text || ' ⚡ kembali ke dompet.'
      || coalesce(' Alasan: ' || v_reason, '')
  );

  return v_amount;
end;
$$;

revoke all on function public.cancel_term_deposit (uuid, text) from public, anon;
grant execute on function public.cancel_term_deposit (uuid, text) to authenticated, service_role;
