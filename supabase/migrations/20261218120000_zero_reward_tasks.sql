-- Konsep v2 · K4 / G1: misi boleh bernilai 0 ⚡.
-- Keluarga menyepakati sendiri tugas mana yang dibayar. Misi 0 ⚡ tetap dilacak
-- (persetujuan, streak, notifikasi) tetapi tidak menghasilkan mutasi energi.

-- 1. Constraint tabel: > 0 menjadi >= 0.
do $$
declare
  r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    where con.conrelid = 'public.tasks'::regclass
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%reward_points%'
  loop
    execute format('alter table public.tasks drop constraint %I', r.conname);
  end loop;
end;
$$;

alter table public.tasks
  add constraint tasks_reward_points_check check (reward_points >= 0);

alter table public.task_requests
  drop constraint if exists task_requests_reward_positive;

alter table public.task_requests
  add constraint task_requests_reward_positive check (requested_reward_points >= 0);

-- 2. Persetujuan laporan misi: lewati ledger & alokasi target bila 0 ⚡.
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
  v_multiplier numeric;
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

  if v_is_featured then
    v_multiplier := public._featured_multiplier_value(v_family_id);
    if v_multiplier is null or v_multiplier <= 0 then v_multiplier := 1.0; end if;
    v_amount := floor(v_base_amount::numeric * v_multiplier)::int;
  else
    v_amount := v_base_amount;
  end if;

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
        'Misi sorotan disetujui. +' || v_amount::text || ' ⚡ energi (sorotan x'
          || trim(trailing '.0' from v_multiplier::text) || ').'
      else 'Misi selesai disetujui. +' || v_amount::text || ' ⚡ energi.'
    end
  );
end;
$$;

-- 3. Ortu menyetujui usulan misi anak dengan nilai 0 ⚡.
create or replace function public.approve_task_request (
  p_request_id uuid,
  p_reward_points int default 2,
  p_category public.task_category default 'lainnya',
  p_max_submissions_per_period int default 1,
  p_frequency_type public.frequency_type default 'daily'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid;
  v_title text;
  v_task_id uuid;
  v_updated uuid;
begin
  if public.current_account_role() is distinct from 'primary_parent'
     and public.current_account_role() is distinct from 'secondary_parent' then
    raise exception 'forbidden' using errcode = 'P0001';
  end if;

  if p_reward_points is null or p_reward_points < 0 then
    raise exception 'invalid_reward' using errcode = 'P0001';
  end if;

  if coalesce(p_max_submissions_per_period, 0) < 1 then
    raise exception 'invalid_max_submissions' using errcode = 'P0001';
  end if;

  select tr.profile_id, trim(tr.title)
    into v_profile_id, v_title
  from public.task_requests tr
  join public.child_profiles c on c.id = tr.profile_id
  where tr.id = p_request_id
    and tr.status = 'pending'
    and c.family_id = public.current_family_id();

  if v_profile_id is null or char_length(coalesce(v_title, '')) = 0 then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  insert into public.tasks (
    profile_id,
    title,
    category,
    reward_points,
    frequency_type,
    frequency_config,
    max_submissions_per_period,
    is_active
  )
  values (
    v_profile_id,
    v_title,
    p_category,
    p_reward_points,
    p_frequency_type,
    '{}'::jsonb,
    p_max_submissions_per_period,
    true
  )
  returning id into v_task_id;

  update public.task_requests tr
  set
    status = 'approved',
    created_task_id = v_task_id,
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    updated_at = now()
  where tr.id = p_request_id
    and tr.status = 'pending'
  returning tr.id into v_updated;

  if v_updated is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  return v_task_id;
end;
$$;


-- 4. Anak boleh mengusulkan misi 0 ⚡.
create or replace function public.submit_task_request (
  p_profile_id uuid,
  p_title text,
  p_note text default null,
  p_requested_reward_points int default 5,
  p_requested_frequency_type public.frequency_type default 'daily',
  p_requested_max_submissions_per_period int default 1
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
  v_reward int;
  v_max int;
  v_freq public.frequency_type;
  v_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  v_title := trim(coalesce(p_title, ''));
  if char_length(v_title) = 0 then
    raise exception 'title_required' using errcode = 'P0001';
  end if;

  if p_requested_reward_points is null or p_requested_reward_points < 0 then
    raise exception 'invalid_reward' using errcode = 'P0001';
  end if;
  v_reward := p_requested_reward_points;

  v_max := greatest(0, coalesce(p_requested_max_submissions_per_period, 0));
  if v_max < 1 or v_max > 20 then
    raise exception 'invalid_max_submissions' using errcode = 'P0001';
  end if;

  v_freq := coalesce(p_requested_frequency_type, 'daily');
  if v_freq not in ('daily', 'weekly') then
    raise exception 'invalid_frequency' using errcode = 'P0001';
  end if;

  select c.family_id into v_family_id
  from public.child_profiles c
  where c.id = p_profile_id
    and c.archived_at is null;

  if v_family_id is null then
    raise exception 'profile_not_found' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.accounts a
    where a.id = v_user
      and a.family_id = v_family_id
  ) then
    raise exception 'forbidden' using errcode = 'P0001';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');

  insert into public.task_requests (
    profile_id,
    title,
    note,
    requested_reward_points,
    requested_frequency_type,
    requested_max_submissions_per_period,
    status
  )
  values (
    p_profile_id,
    v_title,
    v_note,
    v_reward,
    v_freq,
    v_max,
    'pending'
  )
  returning id into v_id;

  return v_id;
end;
$$;

