-- Jalur keluar ketiga (melengkapi K9): ortu mencatat barang yang dibelikan untuk anak,
-- dibayar dari satu kantong tabungan atau dari dompet.
--
-- Keputusan (Desember 2026):
--   * Langsung tercatat tanpa persetujuan anak; anak mendapat notifikasi.
--   * Deposito yang masih terkunci tidak bisa dipakai.
--   * Satu sumber per pembelian: satu kantong tabungan ATAU dompet.
--
-- Pembukuan, dari kantong:
--   savings_transactions withdraw (approved) + point_ledger savings_withdraw +N (ke dompet)
--   point_ledger purchase_spend −N (keluar dari dompet, dengan nilai rupiah)
-- Dari dompet: hanya purchase_spend −N.
-- Saldo dompet tidak pernah negatif (trigger insufficient_wallet tetap berlaku).

create table public.energy_purchases (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.child_profiles (id) on delete cascade,
  recorded_by_account_id uuid references public.accounts (id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  note text check (note is null or char_length(note) <= 200),
  amount int not null check (amount > 0),
  -- null = dibayar dari dompet.
  pocket_id uuid references public.savings_pockets (id) on delete set null,
  -- Nama kantong saat pembelian, agar riwayat tetap terbaca bila kantong diganti nama/dihapus.
  pocket_name text,
  savings_transaction_id uuid references public.savings_transactions (id) on delete set null,
  spend_ledger_id uuid not null unique references public.point_ledger (id) on delete restrict,
  idr_rate int,
  idr_amount bigint,
  created_at timestamptz not null default now()
);

comment on table public.energy_purchases is
  'Barang yang dibelikan ortu dari energi anak (kantong tabungan atau dompet). Ditulis lewat record_parent_purchase.';

create index energy_purchases_profile_created_idx
  on public.energy_purchases (profile_id, created_at desc);
create index energy_purchases_pocket_idx on public.energy_purchases (pocket_id);
create index energy_purchases_savings_tx_idx on public.energy_purchases (savings_transaction_id);
create index energy_purchases_recorded_by_idx on public.energy_purchases (recorded_by_account_id);

alter table public.energy_purchases enable row level security;

create policy energy_purchases_select_family on public.energy_purchases
  for select to authenticated
  using (
    exists (
      select 1
      from public.child_profiles c
      join public.accounts a on a.family_id = c.family_id
      where c.id = energy_purchases.profile_id
        and a.id = (select auth.uid())
    )
  );

revoke all on public.energy_purchases from anon;
revoke insert, update, delete on public.energy_purchases from authenticated;
grant select on public.energy_purchases to authenticated;
grant all on public.energy_purchases to service_role;

create or replace function public.record_parent_purchase (
  p_profile_id uuid,
  p_title text,
  p_amount integer,
  p_pocket_id uuid default null,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_family_id uuid;
  v_title text;
  v_note text;
  v_amount int;
  v_pocket public.savings_pockets%rowtype;
  v_pocket_name text;
  v_available int;
  v_rate int;
  v_withdraw_ledger_id uuid;
  v_savings_tx_id uuid;
  v_spend_ledger_id uuid;
  v_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  v_title := trim(coalesce(p_title, ''));
  if char_length(v_title) = 0 then raise exception 'title_required' using errcode = 'P0001'; end if;
  if char_length(v_title) > 80 then v_title := substring(v_title from 1 for 80); end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if v_note is not null and char_length(v_note) > 200 then
    v_note := substring(v_note from 1 for 200);
  end if;

  v_amount := coalesce(p_amount, 0);
  if v_amount < 1 then raise exception 'amount_required' using errcode = 'P0001'; end if;

  -- Kunci profil anak: pembelian untuk anak yang sama diproses berurutan.
  select c.family_id into v_family_id
  from public.child_profiles c
  where c.id = p_profile_id and c.archived_at is null
  for update;
  if v_family_id is null then raise exception 'profile_not_found'; end if;

  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select coalesce(fs.energy_rate_idr, 1000) into v_rate
  from public.family_settings fs where fs.family_id = v_family_id;
  v_rate := coalesce(v_rate, 1000);

  if p_pocket_id is not null then
    select * into v_pocket
    from public.savings_pockets
    where id = p_pocket_id and profile_id = p_profile_id and is_active
    for update;
    if not found then raise exception 'pocket_not_found' using errcode = 'P0001'; end if;

    if public.pocket_is_locked(p_pocket_id) then
      raise exception 'pocket_locked' using errcode = 'P0001';
    end if;

    v_available := public.compute_savings_pocket_balance(p_pocket_id)
      - public.compute_savings_reserved_balance(p_pocket_id);
    if v_available < v_amount then
      raise exception 'insufficient_pocket' using errcode = 'P0001';
    end if;

    v_pocket_name := v_pocket.name;

    -- Kantong → dompet (sama seperti tarik tabungan biasa).
    insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
    values (p_profile_id, v_user, v_amount, 'savings_withdraw', null)
    returning id into v_withdraw_ledger_id;

    insert into public.savings_transactions (
      pocket_id, profile_id, kind, amount, withdraw_status, note,
      requested_by_account_id, reviewed_by_account_id, reviewed_at, ledger_id
    )
    values (
      p_pocket_id, p_profile_id, 'withdraw', v_amount, 'approved',
      substring(('Dibelikan: ' || v_title) from 1 for 200),
      v_user, v_user, now(), v_withdraw_ledger_id
    )
    returning id into v_savings_tx_id;
  else
    if public.compute_wallet_available(p_profile_id) < v_amount then
      raise exception 'insufficient_wallet' using errcode = 'P0001';
    end if;
  end if;

  -- Energi keluar dari dompet.
  insert into public.point_ledger (
    profile_id, account_id, amount, type, task_history_id, idr_rate, idr_amount
  )
  values (
    p_profile_id, v_user, -v_amount, 'purchase_spend', null,
    v_rate, v_amount::bigint * v_rate
  )
  returning id into v_spend_ledger_id;

  insert into public.energy_purchases (
    profile_id, recorded_by_account_id, title, note, amount,
    pocket_id, pocket_name, savings_transaction_id, spend_ledger_id, idr_rate, idr_amount
  )
  values (
    p_profile_id, v_user, v_title, v_note, v_amount,
    p_pocket_id, v_pocket_name, v_savings_tx_id, v_spend_ledger_id, v_rate, v_amount::bigint * v_rate
  )
  returning id into v_id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  values (
    p_profile_id, 'profile', 'parent_purchase',
    'Dibelikan: ' || v_title || ' · ' || v_amount::text || ' ⚡ dari '
      || case when v_pocket_name is not null then 'kantong «' || v_pocket_name || '»' else 'dompet' end
      || '.' || coalesce(' Catatan: ' || v_note, '')
  );

  return v_id;
end;
$$;

revoke all on function public.record_parent_purchase (uuid, text, integer, uuid, text) from public, anon;
grant execute on function public.record_parent_purchase (uuid, text, integer, uuid, text) to authenticated, service_role;
