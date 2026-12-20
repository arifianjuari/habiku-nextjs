-- Bunga tabungan mengikuti cara bank: persen per tahun, saldo harian, batas keluarga.
--
-- Sebelumnya:
--   * Bunga diatur dalam %/bulan sampai 20%/bulan (±790%/tahun majemuk).
--   * Bunga satu bulan dihitung dari saldo akhir bulan, jadi setoran di tanggal 30
--     mendapat bunga penuh sebulan.
--   * Bunga di bawah 1 ⚡ dibuang tiap bulan, jadi kantong kecil tidak pernah berbunga.
--   * Batas keluarga (5%/bulan) hanya dicek di form buat kantong; form edit dan RPC
--     mengizinkan 20%/bulan (migrasi 20260630140000_savings_interest_free_cap).
--   * Koefisien bonus kunci bisa melipatgandakan bunga sampai 5×.
--
-- Sekarang:
--   * `annual_interest_bps`: bunga per tahun (100 = 1%/tahun), plafon mutlak 10%/tahun.
--   * `family_settings.max_annual_interest_bps`: batas keluarga, bawaan 6%/tahun;
--     dicek di RPC buat dan ubah kantong, bukan hanya di form.
--   * Bunga harian = saldo akhir hari × bunga tahunan ÷ 365, dijumlahkan per bulan
--     kalender dan dikreditkan sekali sebulan (majemuk bulanan, seperti bank).
--   * Pecahan di bawah 1 ⚡ disimpan (`interest_carry_milli`) dan ikut bulan berikutnya.
--   * Deposito berbunga hanya pada hari-hari selama masih terkunci.
--   * Koefisien bonus kunci tidak dipakai lagi (selalu 1); bunga deposito diatur langsung.
--
-- Kolom dan RPC lama (`monthly_interest_bps`, `max_monthly_interest_bps`,
-- `*_savings_pocket_v2`) dihapus di migrasi berikutnya, setelah aplikasi memakai v3.

-- ---------------------------------------------------------------------------
-- 0. Cadangan pengaturan lama
-- ---------------------------------------------------------------------------

create schema if not exists habiku_backup_20261219;
revoke all on schema habiku_backup_20261219 from public, anon, authenticated;

create table if not exists habiku_backup_20261219.savings_pocket_rates_20261220 as
select id, profile_id, name, pocket_type, monthly_interest_bps, lock_months,
  lock_bonus_coefficient, now() as backed_up_at
from public.savings_pockets;

create table if not exists habiku_backup_20261219.family_interest_caps_20261220 as
select family_id, max_monthly_interest_bps, savings_interest_enabled, now() as backed_up_at
from public.family_settings;

revoke all on all tables in schema habiku_backup_20261219 from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Kolom baru
-- ---------------------------------------------------------------------------

alter table public.savings_pockets
  add column if not exists annual_interest_bps int not null default 0,
  add column if not exists interest_carry_milli int not null default 0,
  add column if not exists interest_accrued_through date;

alter table public.savings_pockets
  drop constraint if exists savings_pockets_annual_interest_bps_range;
alter table public.savings_pockets
  add constraint savings_pockets_annual_interest_bps_range
  check (annual_interest_bps between 0 and 1000);

alter table public.savings_pockets
  drop constraint if exists savings_pockets_interest_carry_range;
alter table public.savings_pockets
  add constraint savings_pockets_interest_carry_range
  check (interest_carry_milli between 0 and 999);

comment on column public.savings_pockets.annual_interest_bps is
  'Bunga per tahun dalam basis poin (100 = 1%/tahun). Plafon mutlak 1000 = 10%/tahun.';
comment on column public.savings_pockets.interest_carry_milli is
  'Sisa bunga di bawah 1 ⚡ (per seribu ⚡) yang dibawa ke akrual bulan berikutnya.';
comment on column public.savings_pockets.interest_accrued_through is
  'Bulan terakhir (tanggal 1) yang sudah dihitung bunganya, termasuk bulan yang hasilnya 0.';

alter table public.family_settings
  add column if not exists max_annual_interest_bps int not null default 600;

alter table public.family_settings
  drop constraint if exists family_settings_max_annual_interest_bps_range;
alter table public.family_settings
  add constraint family_settings_max_annual_interest_bps_range
  check (max_annual_interest_bps between 0 and 1000);

comment on column public.family_settings.max_annual_interest_bps is
  'Batas bunga kantong keluarga per tahun (bawaan 600 = 6%/tahun, maks 1000 = 10%/tahun).';

-- ---------------------------------------------------------------------------
-- 2. Konversi data lama
-- ---------------------------------------------------------------------------

-- Bunga per bulan × 12, lalu dibatasi plafon keluarga bawaan (6%/tahun).
update public.savings_pockets
set annual_interest_bps = least(600, greatest(0, coalesce(monthly_interest_bps, 0)) * 12),
    lock_bonus_coefficient = 1.0;

-- Bulan yang sudah diberi bunga tidak dihitung ulang.
update public.savings_pockets p
set interest_accrued_through = x.last_period
from (
  select pocket_id, max(accrual_period) as last_period
  from public.savings_transactions
  where kind = 'interest' and accrual_period is not null
  group by pocket_id
) x
where x.pocket_id = p.id;

-- ---------------------------------------------------------------------------
-- 3. Saldo untuk akrual
-- ---------------------------------------------------------------------------

-- Saldo kantong pada suatu waktu. Bunga dianggap masuk di akhir bulan akrualnya,
-- jadi bunga bulan lalu yang baru diposting hari ini tetap ikut berbunga bulan ini.
create or replace function public.savings_pocket_balance_for_accrual (
  p_pocket_id uuid,
  p_as_of timestamptz
)
returns integer
language sql
stable
set search_path = public
as $$
  select coalesce(sum(
    case
      when kind = 'deposit' and created_at <= p_as_of then amount
      when kind = 'interest'
        and coalesce(
          (accrual_period + interval '1 month' - interval '1 microsecond'),
          created_at
        ) <= p_as_of then amount
      when kind = 'withdraw'
        and withdraw_status = 'approved'
        and coalesce(reviewed_at, created_at) <= p_as_of then -amount
      else 0
    end
  ), 0)::int
  from public.savings_transactions
  where pocket_id = p_pocket_id;
$$;

revoke all on function public.savings_pocket_balance_for_accrual (uuid, timestamptz) from public, anon;

-- ---------------------------------------------------------------------------
-- 4. Akrual bunga: saldo harian ÷ 365, dikreditkan per bulan
-- ---------------------------------------------------------------------------

create or replace function public.accrue_savings_interest ()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pocket record;
  v_count int := 0;
  v_family_interest boolean;
  v_first_activity timestamptz;
  v_start_period date;
  v_end_period date;
  v_period date;
  v_day date;
  v_day_end timestamptz;
  v_balance_days bigint;
  v_milli numeric;
  v_interest int;
  v_carry int;
  v_ledger_id uuid;
begin
  -- Hanya bulan kalender yang sudah lewat.
  v_end_period := (date_trunc('month', now()) - interval '1 month')::date;

  for v_pocket in
    select p.*, c.family_id
    from public.savings_pockets p
    join public.child_profiles c on c.id = p.profile_id
    where p.is_active and p.annual_interest_bps > 0
    for update of p
  loop
    select coalesce(fs.savings_interest_enabled, true) into v_family_interest
    from public.family_settings fs where fs.family_id = v_pocket.family_id;

    if not coalesce(v_family_interest, true) then
      continue;
    end if;

    v_start_period := greatest(
      v_pocket.interest_accrued_through,
      (
        select max(t.accrual_period)
        from public.savings_transactions t
        where t.pocket_id = v_pocket.id and t.kind = 'interest'
      )
    );

    if v_start_period is not null then
      v_start_period := (v_start_period + interval '1 month')::date;
    else
      select coalesce(
        (
          select min(t.created_at)
          from public.savings_transactions t
          where t.pocket_id = v_pocket.id and t.kind = 'deposit'
        ),
        v_pocket.created_at
      )
      into v_first_activity;

      v_start_period := date_trunc('month', v_first_activity)::date;
    end if;

    if v_start_period is null or v_start_period > v_end_period then
      continue;
    end if;

    v_carry := v_pocket.interest_carry_milli;
    v_period := v_start_period;

    while v_period <= v_end_period loop
      -- Jumlah saldo akhir hari selama bulan ini (deposito: hanya hari terkunci).
      v_balance_days := 0;
      v_day := v_period;
      while v_day < (v_period + interval '1 month')::date loop
        v_day_end := (v_day + 1)::timestamptz - interval '1 microsecond';
        if v_pocket.pocket_type <> 'term'
           or public.pocket_locked_at(v_pocket.id, v_day_end) then
          v_balance_days := v_balance_days
            + greatest(0, public.savings_pocket_balance_for_accrual(v_pocket.id, v_day_end));
        end if;
        v_day := v_day + 1;
      end loop;

      -- Bunga dalam per-seribu ⚡: saldo × hari × (bps/10000) ÷ 365 × 1000.
      v_milli := v_carry + (v_balance_days::numeric * v_pocket.annual_interest_bps / 3650);
      v_interest := floor(v_milli / 1000)::int;
      v_carry := least(999, floor(v_milli - v_interest::numeric * 1000)::int);

      if v_interest >= 1 then
        insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
        values (v_pocket.profile_id, null, v_interest, 'savings_interest', null)
        returning id into v_ledger_id;

        insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
        values (v_pocket.profile_id, null, -v_interest, 'savings_deposit', null);

        insert into public.savings_transactions (
          pocket_id, profile_id, kind, amount, ledger_id,
          requested_by_account_id, last_interest_at, accrual_period
        )
        values (
          v_pocket.id, v_pocket.profile_id, 'interest', v_interest, v_ledger_id,
          null, now(), v_period
        );

        insert into public.notifications (recipient_id, recipient_type, type, content)
        values (
          v_pocket.profile_id, 'profile', 'savings_interest_posted',
          'Bunga ' || v_interest::text || ' ⚡ ('
            || to_char(v_period, 'TMMonth YYYY')
            || ') masuk ke kantong «' || v_pocket.name || '».'
        );

        v_count := v_count + 1;
      end if;

      update public.savings_pockets
      set interest_carry_milli = v_carry,
          interest_accrued_through = v_period
      where id = v_pocket.id;

      v_period := (v_period + interval '1 month')::date;
    end loop;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.accrue_savings_interest () from public, anon, authenticated;
grant execute on function public.accrue_savings_interest () to service_role;

-- ---------------------------------------------------------------------------
-- 5. Buat dan ubah kantong (v3): bunga per tahun, batas keluarga dicek di server
-- ---------------------------------------------------------------------------

create or replace function public._family_max_annual_interest_bps (p_family_id uuid)
returns integer
language sql
stable
set search_path = public
as $$
  select least(1000, greatest(0, coalesce(
    (select fs.max_annual_interest_bps from public.family_settings fs where fs.family_id = p_family_id),
    600
  )));
$$;

revoke all on function public._family_max_annual_interest_bps (uuid) from public, anon;

create or replace function public.create_savings_pocket_v3 (
  p_profile_id uuid,
  p_name text,
  p_pocket_type public.savings_pocket_type default 'flexible',
  p_emoji text default '🐷',
  p_accent_color text default '#8B5CF6',
  p_target_amount int default null,
  p_annual_interest_bps int default 0,
  p_lock_months int default null,
  p_default_for_goal_save boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_family_id uuid;
  v_name text;
  v_bps int;
  v_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  v_name := trim(coalesce(p_name, ''));
  if char_length(v_name) = 0 then raise exception 'name_required' using errcode = 'P0001'; end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = p_profile_id;
  if v_family_id is null then raise exception 'profile_not_found'; end if;

  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden';
  end if;

  if not coalesce((select fs.savings_enabled from public.family_settings fs where fs.family_id = v_family_id), true) then
    raise exception 'savings_disabled' using errcode = 'P0001';
  end if;

  if p_pocket_type = 'term' and (p_lock_months is null or p_lock_months < 1) then
    raise exception 'lock_months_required' using errcode = 'P0001';
  end if;

  v_bps := greatest(0, coalesce(p_annual_interest_bps, 0));
  if v_bps > public._family_max_annual_interest_bps(v_family_id) then
    raise exception 'interest_rate_too_high' using errcode = 'P0001';
  end if;

  if p_default_for_goal_save then
    update public.savings_pockets
    set default_for_goal_save = false
    where profile_id = p_profile_id and default_for_goal_save = true;
  end if;

  insert into public.savings_pockets (
    profile_id, name, emoji, accent_color, target_amount, created_by_account_id,
    pocket_type, annual_interest_bps, lock_months, lock_bonus_coefficient, default_for_goal_save
  )
  values (
    p_profile_id,
    substring(v_name from 1 for 40),
    coalesce(nullif(trim(p_emoji), ''), '🐷'),
    coalesce(nullif(trim(p_accent_color), ''), '#8B5CF6'),
    case when p_target_amount is not null and p_target_amount > 0 then p_target_amount else null end,
    v_user,
    coalesce(p_pocket_type, 'flexible'),
    v_bps,
    case when p_pocket_type = 'term' then least(36, p_lock_months) else null end,
    1.0,
    coalesce(p_default_for_goal_save, false)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.create_savings_pocket_v3 (
  uuid, text, public.savings_pocket_type, text, text, int, int, int, boolean
) from public, anon;
grant execute on function public.create_savings_pocket_v3 (
  uuid, text, public.savings_pocket_type, text, text, int, int, int, boolean
) to authenticated, service_role;

create or replace function public.update_savings_pocket_v3 (
  p_pocket_id uuid,
  p_name text,
  p_emoji text default '🐷',
  p_accent_color text default '#8B5CF6',
  p_target_amount int default null,
  p_pocket_type public.savings_pocket_type default 'flexible',
  p_annual_interest_bps int default 0,
  p_lock_months int default null,
  p_default_for_goal_save boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_family_id uuid;
  v_pocket public.savings_pockets%rowtype;
  v_name text;
  v_balance int;
  v_new_type public.savings_pocket_type;
  v_new_bps int;
  v_new_lock_months int;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_pocket from public.savings_pockets where id = p_pocket_id and is_active;
  if not found then raise exception 'pocket_not_found' using errcode = 'P0001'; end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = v_pocket.profile_id;
  if v_family_id is null then raise exception 'profile_not_found'; end if;

  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden';
  end if;

  if not coalesce((select fs.savings_enabled from public.family_settings fs where fs.family_id = v_family_id), true) then
    raise exception 'savings_disabled' using errcode = 'P0001';
  end if;

  v_name := trim(coalesce(p_name, ''));
  if char_length(v_name) = 0 then raise exception 'name_required' using errcode = 'P0001'; end if;

  v_new_bps := greatest(0, coalesce(p_annual_interest_bps, v_pocket.annual_interest_bps));
  if v_new_bps > public._family_max_annual_interest_bps(v_family_id) then
    raise exception 'interest_rate_too_high' using errcode = 'P0001';
  end if;

  v_balance := public.compute_savings_pocket_balance(p_pocket_id);

  if v_balance = 0 then
    v_new_type := coalesce(p_pocket_type, v_pocket.pocket_type);
    if v_new_type = 'term' and (p_lock_months is null or p_lock_months < 1) then
      raise exception 'lock_months_required' using errcode = 'P0001';
    end if;
    v_new_lock_months := case when v_new_type = 'term' then least(36, p_lock_months) else null end;
  else
    v_new_type := v_pocket.pocket_type;
    if v_pocket.pocket_type = 'term' then
      v_new_lock_months := least(36, greatest(1, coalesce(p_lock_months, v_pocket.lock_months)));
    else
      v_new_lock_months := v_pocket.lock_months;
    end if;
  end if;

  if coalesce(p_default_for_goal_save, false) then
    update public.savings_pockets
    set default_for_goal_save = false
    where profile_id = v_pocket.profile_id
      and default_for_goal_save = true
      and id <> p_pocket_id;
  end if;

  update public.savings_pockets
  set
    name = substring(v_name from 1 for 40),
    emoji = coalesce(nullif(trim(p_emoji), ''), '🐷'),
    accent_color = coalesce(nullif(trim(p_accent_color), ''), '#8B5CF6'),
    target_amount = case when p_target_amount is not null and p_target_amount > 0 then p_target_amount else null end,
    pocket_type = v_new_type,
    annual_interest_bps = v_new_bps,
    lock_months = v_new_lock_months,
    lock_bonus_coefficient = 1.0,
    default_for_goal_save = coalesce(p_default_for_goal_save, false)
  where id = p_pocket_id;

  if v_pocket.pocket_type = 'term' and v_balance > 0 and v_new_lock_months is not null then
    update public.savings_transactions t
    set locked_until = t.created_at + (v_new_lock_months || ' months')::interval
    where t.pocket_id = p_pocket_id
      and t.kind = 'deposit'
      and t.amount > 0;
  end if;
end;
$$;

revoke all on function public.update_savings_pocket_v3 (
  uuid, text, text, text, int, public.savings_pocket_type, int, int, boolean
) from public, anon;
grant execute on function public.update_savings_pocket_v3 (
  uuid, text, text, text, int, public.savings_pocket_type, int, int, boolean
) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 6. Batas keluarga turun → kantong di atas batas ikut turun
-- ---------------------------------------------------------------------------

create or replace function public._family_settings_clamp_pocket_interest ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.max_annual_interest_bps is distinct from old.max_annual_interest_bps then
    update public.savings_pockets p
    set annual_interest_bps = new.max_annual_interest_bps
    from public.child_profiles c
    where c.id = p.profile_id
      and c.family_id = new.family_id
      and p.annual_interest_bps > new.max_annual_interest_bps;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_family_settings_clamp_pocket_interest on public.family_settings;
create trigger trg_family_settings_clamp_pocket_interest
after update of max_annual_interest_bps on public.family_settings
for each row execute function public._family_settings_clamp_pocket_interest();
