-- K9: klaim hadiah target menunggu persetujuan ortu; ortu boleh menolak.
--
-- Production sempat memakai versi "cair langsung" (migrasi
-- 20261106140000_auto_redeem_goal_reward di branch terpisah). Versi itu
-- mengurangi dompet dan menulis goals.current_hp secara langsung, sehingga
-- tidak cocok dengan Fase 2 (saldo target diturunkan dari buku besar;
-- perubahan langsung ditolak dengan goal_balance_is_derived).
--
-- Versi ini hanya membuat permintaan pending. Energi tetap di kantong target
-- sampai ortu menyetujui (approve_goal_reward_redeem mendebit kantong target
-- dan mencatat kurs rupiah) atau menolak (energi tetap di kantong; anak bisa
-- mengajukan lagi atau memindahkannya ke dompet).

create or replace function public.request_goal_reward_redeem (p_goal_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_goal public.goals%rowtype;
  v_family_id uuid;
  v_child_name text;
  v_amount int;
  v_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_goal from public.goals where id = p_goal_id for update;
  if not found then raise exception 'goal_not_found'; end if;

  v_amount := public.compute_goal_balance(p_goal_id);
  if v_goal.status <> 'ready_to_claim' or v_amount < 1 then
    raise exception 'goal_not_ready' using errcode = 'P0001';
  end if;

  select c.family_id, c.name into v_family_id, v_child_name
  from public.child_profiles c
  where c.id = v_goal.profile_id;

  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
  ) then
    raise exception 'forbidden';
  end if;

  if exists (
    select 1 from public.goal_claim_requests
    where goal_id = p_goal_id and status = 'pending'
  ) then
    raise exception 'claim_already_pending' using errcode = 'P0001';
  end if;

  insert into public.goal_claim_requests (goal_id, profile_id, requested_by_account_id)
  values (p_goal_id, v_goal.profile_id, v_user)
  returning id into v_id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  select a.id, 'account', 'goal_claim_pending',
    coalesce(v_child_name, 'Anak')
      || ' ingin mencairkan hadiah «' || v_goal.title || '» ('
      || v_amount::text || ' ⚡).'
  from public.accounts a
  where a.family_id = v_family_id
    and a.role in ('primary_parent', 'secondary_parent');

  return v_id;
end;
$$;

revoke all on function public.request_goal_reward_redeem (uuid) from public;
grant execute on function public.request_goal_reward_redeem (uuid) to authenticated;
