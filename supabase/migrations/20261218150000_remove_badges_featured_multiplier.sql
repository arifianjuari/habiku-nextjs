-- Konsep v2 · K11 — G19, G20.
--
-- G19: badge tidak pernah berjalan di produksi. Trigger award_eligible_badges gagal
--      dengan "column reference badge_key is ambiguous" (hanya tercatat sebagai WARNING).
--      Trigger dimatikan; tabel child_badges dan fungsinya dibiarkan untuk riwayat.
-- G20: pengali misi sorotan dihapus. Misi sorotan tetap boleh dipin ortu sebagai
--      penanda, tetapi dibayar sesuai nilai misi.

drop trigger if exists trg_task_history_award_badges on public.task_history;

create or replace function public.approve_task_history (p_task_history_id uuid, p_goal_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  th public.task_history%rowtype;
  t public.tasks%rowtype;
  v_family_id uuid;
  v_tz text;
  v_today date;
  v_ledger_id uuid;
  v_base_amount int;
  v_amount int;
  v_is_featured boolean;
  v_featured_id uuid;
  s public.streaks%rowtype;
  v_streak int;
  v_best int;
  v_has_active boolean;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into th from public.task_history where id = p_task_history_id for update;
  if not found then raise exception 'task_history_not_found'; end if;
  if th.status is distinct from 'pending' then raise exception 'not_pending' using errcode = 'P0001'; end if;

  select * into t from public.tasks where id = th.task_id;
  if not found or t.profile_id is distinct from th.profile_id then raise exception 'task_mismatch'; end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = th.profile_id;
  if v_family_id is null then raise exception 'profile_not_found'; end if;

  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_tz := (select f.timezone from public.families f where f.id = v_family_id);
  v_today := (timezone(coalesce(v_tz, 'UTC'), now()))::date;

  select task_id into v_featured_id from public.compute_featured_task(th.profile_id, v_today);
  v_is_featured := (v_featured_id is not null and v_featured_id = t.id);
  v_base_amount := t.reward_points;
  -- Konsep v2 · K11: tanpa pengali sorotan. Energi = nilai misi yang disepakati (K4).
  v_amount := v_base_amount;

  select exists (
    select 1 from public.goals where profile_id = th.profile_id and status = 'active'
  ) into v_has_active;

  -- Misi 0 ⚡: tetap disetujui (streak, status, notifikasi) tanpa mutasi energi.
  if v_amount <= 0 then
    v_amount := 0;
  elsif p_goal_id is null then
    if v_has_active then raise exception 'goal_required' using errcode = 'P0001'; end if;
  else
    if not exists (
      select 1 from public.goals
      where id = p_goal_id and profile_id = th.profile_id and status = 'active'
    ) then
      raise exception 'invalid_goal' using errcode = 'P0001';
    end if;
  end if;

  if v_amount > 0 then
    insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
    values (th.profile_id, v_user, v_amount, 'earn', p_task_history_id)
    returning id into v_ledger_id;

    perform public.allocate_energy_to_goals(th.profile_id, v_amount, v_ledger_id, p_goal_id);
  end if;

  select * into s from public.streaks
  where profile_id = th.profile_id and task_category = t.category
  for update;

  if not found then
    insert into public.streaks (profile_id, task_category, current_streak, best_streak, last_completed_date, updated_at)
    values (th.profile_id, t.category, 1, 1, v_today, now());
  else
    if s.last_completed_date is null then v_streak := 1;
    elsif s.last_completed_date = v_today then v_streak := s.current_streak;
    elsif s.last_completed_date = v_today - 1 then v_streak := s.current_streak + 1;
    else v_streak := 1;
    end if;
    v_best := greatest(s.best_streak, v_streak);
    update public.streaks
    set current_streak = v_streak, best_streak = v_best, last_completed_date = v_today, updated_at = now()
    where id = s.id;
  end if;

  update public.task_history
  set status = 'approved', approved_by_account_id = v_user, approved_at = now()
  where id = p_task_history_id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  values (
    th.profile_id, 'profile', 'task_approved',
    case
      when v_amount = 0 then 'Misi selesai disetujui.'
      when v_is_featured then
        'Misi sorotan disetujui. +' || v_amount::text || ' ⚡ energi.'
      else 'Misi selesai disetujui. +' || v_amount::text || ' ⚡ energi.'
    end
  );
end;
$$;
