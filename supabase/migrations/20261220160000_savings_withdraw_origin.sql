-- Riwayat: tandai asal setiap penarikan tabungan, agar halaman Riwayat bisa
-- menampilkan pembatalan deposito, penutupan deposito, dan pembelian ortu
-- dengan jelas (bukan sekadar "Tarik dari Tabungan").
--
-- null = penarikan biasa oleh anak (atau data lama).

alter table public.savings_transactions
  add column if not exists withdraw_origin text;

alter table public.savings_transactions
  drop constraint if exists savings_transactions_withdraw_origin_check;
alter table public.savings_transactions
  add constraint savings_transactions_withdraw_origin_check
  check (
    withdraw_origin is null
    or (kind = 'withdraw' and withdraw_origin in (
      'parent_cancel_term', 'parent_delete_pocket', 'parent_purchase'
    ))
  );

comment on column public.savings_transactions.withdraw_origin is
  'Asal penarikan oleh ortu: parent_cancel_term (deposito dibatalkan), parent_delete_pocket (kantong dihapus, sisa ke dompet), parent_purchase (dibelikan). null = anak.';

-- Isi data yang sudah ada. Catatan ini hanya pernah ditulis oleh RPC ortu,
-- dan dicocokkan juga dengan jejak strukturalnya (pembelian / kunci batal / kantong nonaktif).
update public.savings_transactions t
set withdraw_origin = 'parent_purchase'
where t.kind = 'withdraw'
  and t.withdraw_origin is null
  and exists (select 1 from public.energy_purchases e where e.savings_transaction_id = t.id);

update public.savings_transactions t
set withdraw_origin = 'parent_cancel_term'
where t.kind = 'withdraw'
  and t.withdraw_origin is null
  and (t.note = 'Deposito dibatalkan ortu' or t.note like 'Deposito dibatalkan ortu: %')
  and exists (
    select 1 from public.savings_transactions d
    where d.pocket_id = t.pocket_id
      and d.kind = 'deposit'
      and d.lock_cancelled_at is not null
  );

update public.savings_transactions t
set withdraw_origin = 'parent_delete_pocket'
where t.kind = 'withdraw'
  and t.withdraw_origin is null
  and t.note = 'Kantong dihapus ortu; saldo kembali ke dompet'
  and exists (
    select 1 from public.savings_pockets p
    where p.id = t.pocket_id and not p.is_active
  );

-- RPC ortu: isi withdraw_origin. Selain itu isi fungsi tidak berubah.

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
      requested_by_account_id, reviewed_by_account_id, reviewed_at, ledger_id,
      withdraw_origin
    )
    values (
      p_pocket_id, p_profile_id, 'withdraw', v_amount, 'approved',
      substring(('Dibelikan: ' || v_title) from 1 for 200),
      v_user, v_user, now(), v_withdraw_ledger_id,
      'parent_purchase'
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
    requested_by_account_id, reviewed_by_account_id, reviewed_at, ledger_id,
    withdraw_origin
  )
  values (
    p_pocket_id, v_pocket.profile_id, 'withdraw', v_amount, 'approved',
    substring(('Deposito dibatalkan ortu' || coalesce(': ' || v_reason, '')) from 1 for 200),
    v_user, v_user, now(), v_ledger_id,
    'parent_cancel_term'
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

create or replace function public.delete_savings_pocket (p_pocket_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_pocket public.savings_pockets%rowtype;
  v_family_id uuid;
  v_balance int;
  v_reserved int;
  v_ledger_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_pocket
  from public.savings_pockets
  where id = p_pocket_id and is_active
  for update;
  if not found then
    raise exception 'pocket_not_found' using errcode = 'P0001';
  end if;

  select c.family_id into v_family_id
  from public.child_profiles c
  where c.id = v_pocket.profile_id;

  if not exists (
    select 1 from public.accounts a
    where a.id = v_user
      and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden';
  end if;

  if not coalesce(
    (select fs.savings_enabled from public.family_settings fs where fs.family_id = v_family_id),
    true
  ) then
    raise exception 'savings_disabled' using errcode = 'P0001';
  end if;

  if public.pocket_is_locked(p_pocket_id) then
    raise exception 'pocket_locked' using errcode = 'P0001';
  end if;

  v_reserved := public.compute_savings_reserved_balance(p_pocket_id);
  if v_reserved > 0 then
    raise exception 'pending_withdrawals' using errcode = 'P0001';
  end if;

  v_balance := public.compute_savings_pocket_balance(p_pocket_id);
  if v_balance > 0 then
    if v_pocket.pocket_type <> 'term' then
      raise exception 'pocket_not_empty' using errcode = 'P0001';
    end if;

    -- Deposito terbuka: sisa saldo kembali ke dompet sebelum kantong dihapus.
    insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
    values (v_pocket.profile_id, v_user, v_balance, 'savings_withdraw', null)
    returning id into v_ledger_id;

    insert into public.savings_transactions (
      pocket_id, profile_id, kind, amount, withdraw_status, note,
      requested_by_account_id, reviewed_by_account_id, reviewed_at, ledger_id,
      withdraw_origin
    )
    values (
      p_pocket_id, v_pocket.profile_id, 'withdraw', v_balance, 'approved',
      'Kantong dihapus ortu; saldo kembali ke dompet',
      v_user, v_user, now(), v_ledger_id,
      'parent_delete_pocket'
    );

    insert into public.notifications (recipient_id, recipient_type, type, content)
    values (
      v_pocket.profile_id, 'profile', 'savings_pocket_deleted',
      'Deposito «' || v_pocket.name || '» ditutup Papa/Mama. '
        || v_balance::text || ' ⚡ kembali ke dompet.'
    );
  end if;

  update public.savings_pockets
  set is_active = false
  where id = p_pocket_id;
end;
$$;
