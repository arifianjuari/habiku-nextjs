-- Deposito yang sudah tidak terkunci (jatuh tempo atau dibatalkan ortu) boleh dihapus
-- walau masih berisi. Sisa saldonya kembali ke dompet anak lebih dulu, lalu kantong
-- dinonaktifkan. Kantong akumulatif tetap harus kosong sebelum dihapus.
--
-- Catatan: akrual bunga hanya memproses kantong aktif, jadi bunga yang belum dibayar
-- untuk bulan berjalan pada kantong yang dihapus hangus.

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
      requested_by_account_id, reviewed_by_account_id, reviewed_at, ledger_id
    )
    values (
      p_pocket_id, v_pocket.profile_id, 'withdraw', v_balance, 'approved',
      'Kantong dihapus ortu; saldo kembali ke dompet',
      v_user, v_user, now(), v_ledger_id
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

revoke all on function public.delete_savings_pocket (uuid) from public, anon;
grant execute on function public.delete_savings_pocket (uuid) to authenticated, service_role;
