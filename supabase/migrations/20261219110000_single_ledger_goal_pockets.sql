-- Konsep v2 · Fase 2 — satu buku besar untuk dompet dan kantong target (K2, K3).
--
-- Sebelumnya energi di target dicatat dua kali: total di `point_ledger` dan bagiannya
-- di `goals.current_hp` yang diubah langsung oleh banyak RPC. Keduanya sering tidak
-- cocok (lihat docs/savings-diagnosis.md).
--
-- Sekarang:
--   * Setiap baris `point_ledger` berada di satu tempat: dompet (`goal_id is null`)
--     atau kantong target (`goal_id = <target>`).
--   * Pindah dompet ↔ target ↔ target = dua baris bertipe 'transfer' dengan
--     `transfer_id` yang sama dan jumlah nol.
--   * `goals.current_hp` hanya cermin: diisi trigger dari buku besar dan menolak
--     perubahan langsung (G3).
--   * Energi baru selalu masuk dompet; sistem tidak lagi mengalokasikan ke target (G2).
--   * Kantong tabungan (`savings_transactions`) dan emas (`gold_holdings`) tetap
--     buku pembantu; mutasinya ke/dari dompet tercatat atomik di RPC yang sama.
--   * Menarik tabungan biasa ke dompet tidak lagi menunggu persetujuan ortu (G17).
--   * Klaim hadiah mencatat kurs dan nilai rupiah (G18, sebagian).
--
-- Migrasi data (pertanyaan terbuka §6, keputusan Fase 2):
--   * Saldo setiap target yang belum selesai dipindahkan dari dompet ke kantong target
--     apa adanya (yang dilihat anak di kartu target tidak berubah).
--   * Sisa HP di target yang sudah selesai dikembalikan ke dompet.
--   * Bila dompet menjadi negatif (target memegang lebih dari buku besar), selisihnya
--     ditambahkan sebagai 'adjustment' dan dicatat di accounting_repairs.

-- ---------------------------------------------------------------------------
-- 1. Kolom baru buku besar
-- ---------------------------------------------------------------------------

alter table public.point_ledger
  add column if not exists goal_id uuid references public.goals (id) on delete set null,
  add column if not exists transfer_id uuid,
  add column if not exists idr_rate int,
  add column if not exists idr_amount bigint;

comment on column public.point_ledger.goal_id is
  'Tempat energi: null = dompet, terisi = kantong target. Menghapus target mengembalikan saldonya ke dompet.';
comment on column public.point_ledger.transfer_id is
  'Pasangan baris pindah (type transfer); jumlah per transfer_id selalu nol.';
comment on column public.point_ledger.idr_rate is
  'Kurs keluarga (Rp per ⚡) saat energi keluar ke dunia nyata.';
comment on column public.point_ledger.idr_amount is
  'Nilai rupiah saat energi keluar: -amount × idr_rate.';

create index if not exists point_ledger_goal_id_idx
  on public.point_ledger (goal_id) where goal_id is not null;
create index if not exists point_ledger_transfer_id_idx
  on public.point_ledger (transfer_id) where transfer_id is not null;

alter table public.point_ledger
  drop constraint if exists point_ledger_transfer_has_id;
alter table public.point_ledger
  add constraint point_ledger_transfer_has_id
  check (type <> 'transfer' or transfer_id is not null);

-- ---------------------------------------------------------------------------
-- 2. Saldo diturunkan dari buku besar
-- ---------------------------------------------------------------------------

create or replace function public.compute_wallet_balance (p_profile_id uuid)
returns integer
language sql
stable
set search_path = public
as $$
  select coalesce(sum(amount), 0)::int
  from public.point_ledger
  where profile_id = p_profile_id
    and goal_id is null;
$$;

create or replace function public.compute_goal_balance (p_goal_id uuid)
returns integer
language sql
stable
set search_path = public
as $$
  select coalesce(sum(amount), 0)::int
  from public.point_ledger
  where goal_id = p_goal_id;
$$;

create or replace function public.compute_goal_held_energy (p_profile_id uuid)
returns integer
language sql
stable
set search_path = public
as $$
  select coalesce(sum(amount), 0)::int
  from public.point_ledger
  where profile_id = p_profile_id
    and goal_id is not null;
$$;

-- Dompet yang bisa dipakai: saldo dompet dikurangi pembelian emas yang masih menunggu.
create or replace function public.compute_wallet_available (p_profile_id uuid)
returns integer
language sql
stable
set search_path = public
as $$
  select (
    public.compute_wallet_balance(p_profile_id)
    - public.compute_gold_pending_buy_energy(p_profile_id)
  )::int;
$$;

-- Dipertahankan untuk kode lama: dulu "energi target yang bisa dipakai",
-- sekarang energi hanya bisa dipakai dari dompet (K9).
create or replace function public.compute_savable_goal_energy (p_profile_id uuid)
returns integer
language sql
stable
set search_path = public
as $$
  select public.compute_wallet_balance(p_profile_id);
$$;

create or replace function public.compute_unallocated_energy (p_profile_id uuid)
returns integer
language sql
stable
set search_path = public
as $$
  select public.compute_wallet_balance(p_profile_id);
$$;

-- Sistem tidak lagi mengalokasikan energi ke target (K3). Fungsi dibiarkan
-- sebagai no-op agar pemanggil lama (mis. bonus check-in) tidak gagal.
create or replace function public.allocate_energy_to_goals (
  p_profile_id uuid,
  p_amount integer,
  p_ledger_id uuid,
  p_preferred_goal_id uuid default null
)
returns integer
language sql
security definer
set search_path = public
as $$
  select 0;
$$;

grant execute on function public.compute_goal_balance (uuid) to authenticated;
grant execute on function public.compute_wallet_available (uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Migrasi data: saldo pembuka per tempat
-- ---------------------------------------------------------------------------

-- 3a. HP di target yang sudah selesai: kembali ke dompet (sudah ada di buku besar).
insert into public.accounting_repairs (profile_id, repair_kind, reference_id, amount, note)
select g.profile_id, 'v2_completed_goal_hp_to_wallet', g.id, g.current_hp,
  'Fase 2: sisa HP target selesai dikembalikan ke dompet'
from public.goals g
where g.status = 'completed' and g.current_hp > 0;

update public.goals
set current_hp = 0, updated_at = now()
where status = 'completed' and current_hp > 0;

-- 3b. Saldo target yang belum selesai: pindah dari dompet ke kantong target.
create temporary table _v2_goal_open (
  goal_id uuid,
  profile_id uuid,
  amount int,
  transfer_id uuid
);

insert into _v2_goal_open (goal_id, profile_id, amount, transfer_id)
select g.id, g.profile_id, g.current_hp, gen_random_uuid()
from public.goals g
where g.status in ('active', 'ready_to_claim', 'archived')
  and g.current_hp > 0;

insert into public.point_ledger (profile_id, account_id, amount, type, goal_id, transfer_id, created_at)
select o.profile_id, null, -o.amount, 'transfer', null, o.transfer_id, now()
from _v2_goal_open o;

insert into public.point_ledger (profile_id, account_id, amount, type, goal_id, transfer_id, created_at)
select o.profile_id, null, o.amount, 'transfer', o.goal_id, o.transfer_id, now()
from _v2_goal_open o;

-- 3c. Dompet negatif: target memegang lebih dari buku besar. Tutup dengan penyesuaian.
create temporary table _v2_wallet_fix as
select c.id as profile_id, -public.compute_wallet_balance(c.id) as amount
from public.child_profiles c
where public.compute_wallet_balance(c.id) < 0;

insert into public.point_ledger (profile_id, account_id, amount, type)
select f.profile_id, null, f.amount, 'adjustment'
from _v2_wallet_fix f;

insert into public.accounting_repairs (profile_id, repair_kind, reference_id, amount, note)
select f.profile_id, 'v2_negative_wallet_adjustment', null, f.amount,
  'Fase 2: HP target melebihi buku besar; selisih ditambahkan ke dompet'
from _v2_wallet_fix f;

drop table _v2_goal_open;
drop table _v2_wallet_fix;

-- ---------------------------------------------------------------------------
-- 4. Trigger: goals.current_hp adalah cermin buku besar
-- ---------------------------------------------------------------------------

create or replace function public._derive_goal_status (
  p_status public.goal_status,
  p_balance int,
  p_target int
)
returns public.goal_status
language sql
immutable
as $$
  select case
    when p_status in ('active', 'ready_to_claim') then
      case when p_balance >= p_target then 'ready_to_claim'::public.goal_status
           else 'active'::public.goal_status end
    else p_status
  end;
$$;

create or replace function public._goals_guard_balance ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.current_hp, 0) <> 0 then
      raise exception 'goal_balance_is_derived' using errcode = 'P0001';
    end if;
    new.current_hp := 0;
  elsif new.current_hp is distinct from old.current_hp
    and new.current_hp <> public.compute_goal_balance(new.id) then
    raise exception 'goal_balance_is_derived' using errcode = 'P0001';
  end if;

  new.status := public._derive_goal_status(new.status, new.current_hp, new.target_hp);
  return new;
end;
$$;

drop trigger if exists trg_goals_guard_balance on public.goals;
create trigger trg_goals_guard_balance
before insert or update on public.goals
for each row execute function public._goals_guard_balance();

create or replace function public._point_ledger_sync_places ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_goal uuid;
  v_profile uuid;
begin
  -- Cermin saldo target.
  for v_goal in
    select distinct x from unnest(array[
      case when tg_op in ('UPDATE', 'DELETE') then old.goal_id end,
      case when tg_op in ('INSERT', 'UPDATE') then new.goal_id end
    ]) as x where x is not null
  loop
    update public.goals
    set current_hp = public.compute_goal_balance(v_goal),
        updated_at = now()
    where id = v_goal
      and current_hp is distinct from public.compute_goal_balance(v_goal);
  end loop;

  -- Invarian: tidak ada tempat bersaldo negatif.
  if tg_op in ('INSERT', 'UPDATE') then
    v_profile := new.profile_id;
    if new.goal_id is null and public.compute_wallet_balance(v_profile) < 0 then
      raise exception 'insufficient_wallet' using errcode = 'P0001';
    end if;
    if new.goal_id is not null and public.compute_goal_balance(new.goal_id) < 0 then
      raise exception 'insufficient_goal_balance' using errcode = 'P0001';
    end if;
  end if;

  return null;
end;
$$;

drop trigger if exists trg_point_ledger_sync_places on public.point_ledger;
create trigger trg_point_ledger_sync_places
after insert or update or delete on public.point_ledger
for each row execute function public._point_ledger_sync_places();

-- Status target setelah migrasi saldo (mis. target penuh menjadi siap klaim).
update public.goals g
set status = public._derive_goal_status(g.status, g.current_hp, g.target_hp)
where g.status in ('active', 'ready_to_claim')
  and g.status is distinct from public._derive_goal_status(g.status, g.current_hp, g.target_hp);

-- ---------------------------------------------------------------------------
-- 5. Pindah energi antar dompet dan target (K3)
-- ---------------------------------------------------------------------------

create or replace function public.move_energy (
  p_profile_id uuid,
  p_from_goal_id uuid,
  p_to_goal_id uuid,
  p_amount integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_family_id uuid;
  v_amount int;
  v_from public.goals%rowtype;
  v_to public.goals%rowtype;
  v_transfer_id uuid := gen_random_uuid();
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  v_amount := coalesce(p_amount, 0);
  if v_amount < 1 then raise exception 'amount_required' using errcode = 'P0001'; end if;
  if p_from_goal_id is not distinct from p_to_goal_id then
    raise exception 'same_place' using errcode = 'P0001';
  end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = p_profile_id;
  if v_family_id is null then raise exception 'profile_not_found'; end if;
  if not exists (
    select 1 from public.accounts a where a.id = v_user and a.family_id = v_family_id
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Asal
  if p_from_goal_id is null then
    if public.compute_wallet_available(p_profile_id) < v_amount then
      raise exception 'insufficient_wallet' using errcode = 'P0001';
    end if;
  else
    select * into v_from from public.goals
    where id = p_from_goal_id and profile_id = p_profile_id
    for update;
    if not found or v_from.status not in ('active', 'ready_to_claim', 'archived') then
      raise exception 'invalid_from_goal' using errcode = 'P0001';
    end if;
    if exists (
      select 1 from public.goal_claim_requests
      where goal_id = v_from.id and status = 'pending'
    ) then
      raise exception 'claim_pending' using errcode = 'P0001';
    end if;
    if public.compute_goal_balance(v_from.id) < v_amount then
      raise exception 'insufficient_goal_balance' using errcode = 'P0001';
    end if;
  end if;

  -- Tujuan
  if p_to_goal_id is not null then
    select * into v_to from public.goals
    where id = p_to_goal_id and profile_id = p_profile_id
    for update;
    if not found or v_to.status <> 'active' then
      raise exception 'invalid_to_goal' using errcode = 'P0001';
    end if;
    if v_amount > greatest(0, v_to.target_hp - public.compute_goal_balance(v_to.id)) then
      raise exception 'destination_full' using errcode = 'P0001';
    end if;
  end if;

  insert into public.point_ledger (profile_id, account_id, amount, type, goal_id, transfer_id)
  values
    (p_profile_id, v_user, -v_amount, 'transfer', p_from_goal_id, v_transfer_id),
    (p_profile_id, v_user, v_amount, 'transfer', p_to_goal_id, v_transfer_id);

  return v_transfer_id;
end;
$$;

revoke all on function public.move_energy (uuid, uuid, uuid, integer) from public;
grant execute on function public.move_energy (uuid, uuid, uuid, integer) to authenticated;

-- Pindah antar target oleh ortu: sekarang lewat buku besar.
-- Versi lama di production mengembalikan void; tipe kembalian tidak bisa diubah
-- dengan create or replace, jadi fungsi di-drop dulu lalu grant dipasang ulang.
drop function if exists public.transfer_goal_hp (uuid, uuid, uuid, integer, text);

create function public.transfer_goal_hp (
  p_profile_id uuid,
  p_from_goal_id uuid,
  p_to_goal_id uuid,
  p_amount integer,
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
  v_note text;
  v_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;
  if p_from_goal_id is null or p_to_goal_id is null then
    raise exception 'goal_required' using errcode = 'P0001';
  end if;
  if p_from_goal_id = p_to_goal_id then
    raise exception 'same_goal' using errcode = 'P0001';
  end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = p_profile_id;
  if v_family_id is null then raise exception 'profile_not_found'; end if;
  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  perform public.move_energy(p_profile_id, p_from_goal_id, p_to_goal_id, p_amount);

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if v_note is not null and char_length(v_note) > 200 then
    v_note := substring(v_note from 1 for 200);
  end if;

  insert into public.goal_hp_transfers (
    profile_id, from_goal_id, to_goal_id, amount, initiated_by_account_id, note
  )
  values (p_profile_id, p_from_goal_id, p_to_goal_id, p_amount, v_user, v_note)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.transfer_goal_hp (uuid, uuid, uuid, integer, text) from public, anon;
grant execute on function public.transfer_goal_hp (uuid, uuid, uuid, integer, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 6. Energi masuk: selalu ke dompet (G2)
-- ---------------------------------------------------------------------------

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
  v_amount int;
  v_is_featured boolean;
  v_featured_id uuid;
  s public.streaks%rowtype;
  v_streak int;
  v_best int;
begin
  -- p_goal_id dibiarkan demi kompatibilitas pemanggil lama; tidak dipakai (K3).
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
  v_amount := greatest(0, coalesce(t.reward_points, 0));

  if v_amount > 0 then
    insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
    values (th.profile_id, v_user, v_amount, 'earn', p_task_history_id);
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
        'Misi sorotan disetujui. +' || v_amount::text || ' ⚡ masuk dompet.'
      else 'Misi selesai disetujui. +' || v_amount::text || ' ⚡ masuk dompet.'
    end
  );
end;
$$;

-- Hadiah insidental: satu jumlah, masuk dompet. Parameter target diabaikan;
-- p_hp_to_target dan p_energy_only dijumlahkan demi kompatibilitas.
create or replace function public.give_incidental_reward (
  p_profile_id uuid,
  p_title text,
  p_note text,
  p_category public.task_category,
  p_hp_to_target integer,
  p_energy_only integer,
  p_goal_id uuid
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
  v_ledger_id uuid;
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

  v_amount := greatest(0, coalesce(p_hp_to_target, 0)) + greatest(0, coalesce(p_energy_only, 0));
  if v_amount = 0 then raise exception 'amount_required' using errcode = 'P0001'; end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = p_profile_id;
  if v_family_id is null then raise exception 'profile_not_found'; end if;

  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
  values (p_profile_id, v_user, v_amount, 'earn', null)
  returning id into v_ledger_id;

  insert into public.incidental_rewards (
    profile_id, granted_by_account_id, title, note, category,
    hp_to_target, energy_only, goal_id, hp_ledger_id, energy_ledger_id
  )
  values (
    p_profile_id, v_user, v_title, v_note, coalesce(p_category, 'lainnya'),
    0, v_amount, null, null, v_ledger_id
  )
  returning id into v_id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  values (
    p_profile_id, 'profile', 'incidental_reward',
    'Energi insidental: ' || v_title || ' · +' || v_amount::text || ' ⚡ masuk dompet'
  );

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Tabungan: dari dan ke dompet saja
-- ---------------------------------------------------------------------------

create or replace function public.deposit_to_savings (p_pocket_id uuid, p_amount integer)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_pocket public.savings_pockets%rowtype;
  v_family_id uuid;
  v_amount int;
  v_ledger_id uuid;
  v_tx_id uuid;
  v_locked_until timestamptz;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  v_amount := greatest(0, coalesce(p_amount, 0));
  if v_amount < 1 then raise exception 'amount_required' using errcode = 'P0001'; end if;

  select * into v_pocket from public.savings_pockets where id = p_pocket_id and is_active;
  if not found then raise exception 'pocket_not_found'; end if;

  if v_pocket.pocket_type = 'term' and public.term_pocket_has_deposit(v_pocket.id) then
    raise exception 'term_pocket_full' using errcode = 'P0001';
  end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = v_pocket.profile_id;
  if not exists (
    select 1 from public.accounts a where a.id = v_user and a.family_id = v_family_id
  ) then
    raise exception 'forbidden';
  end if;

  if not coalesce(
    (select fs.savings_enabled from public.family_settings fs where fs.family_id = v_family_id),
    true
  ) then
    raise exception 'savings_disabled' using errcode = 'P0001';
  end if;

  if public.compute_wallet_available(v_pocket.profile_id) < v_amount then
    raise exception 'insufficient_wallet' using errcode = 'P0001';
  end if;

  if v_pocket.lock_months is not null and v_pocket.lock_months > 0 then
    v_locked_until := now() + (v_pocket.lock_months || ' months')::interval;
  end if;

  insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
  values (v_pocket.profile_id, v_user, -v_amount, 'savings_deposit', null)
  returning id into v_ledger_id;

  insert into public.savings_transactions (
    pocket_id, profile_id, kind, amount, ledger_id, requested_by_account_id,
    locked_until, principal_snapshot
  )
  values (
    p_pocket_id, v_pocket.profile_id, 'deposit', v_amount, v_ledger_id, v_user,
    v_locked_until, v_amount
  )
  returning id into v_tx_id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  select a.id, 'account', 'savings_deposit',
    (select name from public.child_profiles where id = v_pocket.profile_id)
    || ' menabung ' || v_amount::text || ' ⚡ ke kantong «' || v_pocket.name || '».'
  from public.accounts a
  where a.family_id = v_family_id
    and a.role in ('primary_parent', 'secondary_parent')
    and a.id <> v_user;

  return v_tx_id;
end;
$$;

-- G17: tabungan yang tidak terkunci langsung kembali ke dompet, tanpa persetujuan.
create or replace function public.request_savings_withdraw (
  p_pocket_id uuid,
  p_amount integer,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_pocket public.savings_pockets%rowtype;
  v_family_id uuid;
  v_amount int;
  v_available int;
  v_reserved int;
  v_note text;
  v_ledger_id uuid;
  v_tx_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  v_amount := greatest(0, coalesce(p_amount, 0));
  if v_amount < 1 then raise exception 'amount_required' using errcode = 'P0001'; end if;

  select * into v_pocket from public.savings_pockets where id = p_pocket_id and is_active for update;
  if not found then raise exception 'pocket_not_found'; end if;

  if public.pocket_is_locked(p_pocket_id) then
    raise exception 'pocket_locked' using errcode = 'P0001';
  end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = v_pocket.profile_id;
  if not exists (
    select 1 from public.accounts a where a.id = v_user and a.family_id = v_family_id
  ) then
    raise exception 'forbidden';
  end if;

  v_available := public.compute_savings_pocket_balance(p_pocket_id);
  v_reserved := public.compute_savings_reserved_balance(p_pocket_id);
  if v_available - v_reserved < v_amount then
    raise exception 'insufficient_pocket' using errcode = 'P0001';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if v_note is not null and char_length(v_note) > 200 then
    v_note := substring(v_note from 1 for 200);
  end if;

  insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
  values (v_pocket.profile_id, v_user, v_amount, 'savings_withdraw', null)
  returning id into v_ledger_id;

  insert into public.savings_transactions (
    pocket_id, profile_id, kind, amount, withdraw_status, note,
    requested_by_account_id, reviewed_by_account_id, reviewed_at, ledger_id
  )
  values (
    p_pocket_id, v_pocket.profile_id, 'withdraw', v_amount, 'approved', v_note,
    v_user, null, now(), v_ledger_id
  )
  returning id into v_tx_id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  select a.id, 'account', 'savings_withdraw_done',
    (select name from public.child_profiles where id = v_pocket.profile_id)
    || ' memindahkan ' || v_amount::text || ' ⚡ dari kantong «' || v_pocket.name || '» ke dompet.'
    || coalesce(' Catatan: ' || v_note, '')
  from public.accounts a
  where a.family_id = v_family_id
    and a.role in ('primary_parent', 'secondary_parent')
    and a.id <> v_user;

  return v_tx_id;
end;
$$;

-- Permintaan penarikan lama yang masih menunggu tetap bisa disetujui: energi ke dompet.
create or replace function public.approve_savings_withdraw (p_transaction_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_tx public.savings_transactions%rowtype;
  v_pocket public.savings_pockets%rowtype;
  v_family_id uuid;
  v_ledger_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_tx from public.savings_transactions where id = p_transaction_id for update;
  if not found or v_tx.kind <> 'withdraw' or v_tx.withdraw_status <> 'pending' then
    raise exception 'invalid_transaction';
  end if;

  select * into v_pocket from public.savings_pockets where id = v_tx.pocket_id;
  select c.family_id into v_family_id from public.child_profiles c where c.id = v_tx.profile_id;

  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden';
  end if;

  if public.compute_savings_pocket_balance(v_tx.pocket_id) < v_tx.amount then
    raise exception 'insufficient_pocket' using errcode = 'P0001';
  end if;

  insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
  values (v_tx.profile_id, v_user, v_tx.amount, 'savings_withdraw', null)
  returning id into v_ledger_id;

  update public.savings_transactions
  set withdraw_status = 'approved', ledger_id = v_ledger_id,
      reviewed_by_account_id = v_user, reviewed_at = now()
  where id = p_transaction_id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  values (
    v_tx.profile_id, 'profile', 'savings_withdraw_approved',
    'Penarikan ' || v_tx.amount::text || ' ⚡ dari kantong «' || v_pocket.name
      || '» disetujui. Energi kembali ke dompet.'
  );
end;
$$;

-- Target penuh → tabungan: energi keluar dari kantong target, bukan dari dompet.
create or replace function public.save_goal_hp_to_savings (p_goal_id uuid, p_pocket_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_goal public.goals%rowtype;
  v_pocket public.savings_pockets%rowtype;
  v_family_id uuid;
  v_amount int;
  v_locked_until timestamptz;
  v_ledger_id uuid;
  v_tx_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_goal from public.goals where id = p_goal_id for update;
  if not found then raise exception 'goal_not_found'; end if;
  if v_goal.status <> 'ready_to_claim' then
    raise exception 'goal_not_ready' using errcode = 'P0001';
  end if;

  v_amount := public.compute_goal_balance(v_goal.id);
  if v_amount < 1 then raise exception 'no_hp_to_save' using errcode = 'P0001'; end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = v_goal.profile_id;
  if not exists (
    select 1 from public.accounts a where a.id = v_user and a.family_id = v_family_id
  ) then
    raise exception 'forbidden';
  end if;

  if not coalesce((select fs.goal_save_enabled from public.family_settings fs where fs.family_id = v_family_id), true) then
    raise exception 'goal_save_disabled' using errcode = 'P0001';
  end if;

  if p_pocket_id is not null then
    select * into v_pocket from public.savings_pockets
    where id = p_pocket_id and profile_id = v_goal.profile_id and is_active;
  else
    select * into v_pocket from public.savings_pockets
    where profile_id = v_goal.profile_id and is_active and default_for_goal_save = true
    limit 1;
  end if;
  if not found then raise exception 'pocket_not_found' using errcode = 'P0001'; end if;

  if v_pocket.pocket_type = 'term' and public.term_pocket_has_deposit(v_pocket.id) then
    raise exception 'term_pocket_full' using errcode = 'P0001';
  end if;
  if v_pocket.pocket_type = 'term' and v_pocket.lock_months is not null then
    v_locked_until := now() + (v_pocket.lock_months || ' months')::interval;
  end if;

  update public.goal_claim_requests
  set status = 'rejected', reviewed_by_account_id = v_user, reviewed_at = now(),
      reject_reason = 'Dibatalkan otomatis: energi target sudah ditabung ke kantong.'
  where goal_id = v_goal.id and status = 'pending';

  insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id, goal_id)
  values (v_goal.profile_id, v_user, -v_amount, 'savings_deposit', null, v_goal.id)
  returning id into v_ledger_id;

  insert into public.savings_transactions (
    pocket_id, profile_id, kind, amount, requested_by_account_id,
    locked_until, principal_snapshot, ledger_id
  )
  values (
    v_pocket.id, v_goal.profile_id, 'deposit', v_amount, v_user,
    v_locked_until, v_amount, v_ledger_id
  )
  returning id into v_tx_id;

  update public.goals set status = 'completed', updated_at = now() where id = v_goal.id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  select a.id, 'account', 'goal_saved_to_pocket',
    (select name from public.child_profiles where id = v_goal.profile_id)
    || ' menabung ' || v_amount::text || ' ⚡ dari target «' || v_goal.title
    || '» ke kantong «' || v_pocket.name || '».'
  from public.accounts a
  where a.family_id = v_family_id
    and a.role in ('primary_parent', 'secondary_parent');

  insert into public.notifications (recipient_id, recipient_type, type, content)
  values (
    v_goal.profile_id, 'profile', 'goal_saved_to_pocket',
    'Kamu menabung ' || v_amount::text || ' ⚡ ke kantong «' || v_pocket.name || '»! 🎉'
  );

  return v_tx_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Klaim hadiah: energi keluar dari kantong target, dengan nilai rupiah (G18)
-- ---------------------------------------------------------------------------

create or replace function public.approve_goal_reward_redeem (p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_req public.goal_claim_requests%rowtype;
  v_goal public.goals%rowtype;
  v_family_id uuid;
  v_amount int;
  v_rate int;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_req from public.goal_claim_requests where id = p_request_id for update;
  if not found or v_req.status <> 'pending' then raise exception 'invalid_request'; end if;

  select * into v_goal from public.goals where id = v_req.goal_id for update;
  if not found then raise exception 'goal_not_ready' using errcode = 'P0001'; end if;
  v_amount := public.compute_goal_balance(v_req.goal_id);
  if v_goal.status <> 'ready_to_claim' or v_amount < 1 then
    raise exception 'goal_not_ready' using errcode = 'P0001';
  end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = v_req.profile_id;
  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden';
  end if;

  select coalesce(fs.energy_rate_idr, 1000) into v_rate
  from public.family_settings fs where fs.family_id = v_family_id;
  v_rate := coalesce(v_rate, 1000);

  insert into public.point_ledger (
    profile_id, account_id, amount, type, task_history_id, goal_id, idr_rate, idr_amount
  )
  values (
    v_req.profile_id, v_user, -v_amount, 'goal_redeem_spend', null, v_goal.id,
    v_rate, v_amount::bigint * v_rate
  );

  update public.goal_claim_requests
  set status = 'approved', reviewed_by_account_id = v_user, reviewed_at = now()
  where id = p_request_id;

  update public.goals set status = 'completed', updated_at = now() where id = v_goal.id;

  insert into public.notifications (recipient_id, recipient_type, type, content)
  values (
    v_req.profile_id, 'profile', 'goal_claim_approved',
    'Hadiah «' || v_goal.title || '» disetujui! Selamat menikmati hadiahmu! 🎁'
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Emas: beli dari dompet, jual ke dompet
-- ---------------------------------------------------------------------------

create or replace function public.approve_gold_transaction (p_transaction_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_tx public.gold_transactions%rowtype;
  v_family_id uuid;
  v_pending_buy int;
  v_ledger_id uuid;
begin
  v_user := auth.uid();
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_tx from public.gold_transactions where id = p_transaction_id for update;
  if not found or v_tx.status <> 'pending' then raise exception 'invalid_transaction'; end if;

  if v_tx.created_at < now() - interval '7 days' then
    raise exception 'gold_request_expired' using errcode = 'P0001';
  end if;

  select c.family_id into v_family_id from public.child_profiles c where c.id = v_tx.profile_id;
  if not exists (
    select 1 from public.accounts a
    where a.id = v_user and a.family_id = v_family_id
      and a.role in ('primary_parent', 'secondary_parent')
  ) then
    raise exception 'forbidden';
  end if;

  if v_tx.kind = 'buy' then
    v_pending_buy := public.compute_gold_pending_buy_energy(v_tx.profile_id) - v_tx.energy_amount;
    if public.compute_wallet_balance(v_tx.profile_id) < v_tx.energy_amount + v_pending_buy then
      raise exception 'insufficient_wallet' using errcode = 'P0001';
    end if;

    insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
    values (v_tx.profile_id, v_user, -v_tx.energy_amount, 'gold_buy', null)
    returning id into v_ledger_id;

    insert into public.gold_holdings (profile_id, quantity_milli, updated_at)
    values (v_tx.profile_id, v_tx.quantity_milli, now())
    on conflict (profile_id) do update
    set quantity_milli = gold_holdings.quantity_milli + excluded.quantity_milli,
        updated_at = now();

    update public.gold_transactions
    set status = 'approved', ledger_id = v_ledger_id,
        reviewed_by_account_id = v_user, reviewed_at = now()
    where id = p_transaction_id;

    insert into public.notifications (recipient_id, recipient_type, type, content)
    values (
      v_tx.profile_id, 'profile', 'gold_buy_approved',
      'Beli emas disetujui! +' || v_tx.quantity_milli::text || ' milli emas.'
    );
  elsif v_tx.kind = 'sell' then
    if public.compute_gold_balance(v_tx.profile_id) < v_tx.quantity_milli then
      raise exception 'insufficient_gold' using errcode = 'P0001';
    end if;

    update public.gold_holdings
    set quantity_milli = quantity_milli - v_tx.quantity_milli, updated_at = now()
    where profile_id = v_tx.profile_id;

    insert into public.point_ledger (profile_id, account_id, amount, type, task_history_id)
    values (v_tx.profile_id, v_user, v_tx.energy_amount, 'gold_sell', null)
    returning id into v_ledger_id;

    update public.gold_transactions
    set status = 'approved', ledger_id = v_ledger_id,
        reviewed_by_account_id = v_user, reviewed_at = now()
    where id = p_transaction_id;

    insert into public.notifications (recipient_id, recipient_type, type, content)
    values (
      v_tx.profile_id, 'profile', 'gold_sell_approved',
      'Jual emas disetujui! +' || v_tx.energy_amount::text || ' ⚡ masuk dompet.'
    );
  else
    raise exception 'invalid_transaction';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Cek invarian (G7): semua kolom selisih harus nol
-- ---------------------------------------------------------------------------

drop view if exists public.energy_drift;

create view public.energy_drift
with (security_invoker = true)
as
select
  c.id as profile_id,
  c.name,
  public.compute_wallet_balance(c.id) as wallet_balance,
  public.compute_goal_held_energy(c.id) as goal_held_energy,
  coalesce((
    select sum(public.compute_savings_pocket_balance(p.id))
    from public.savings_pockets p
    where p.profile_id = c.id and p.is_active
  ), 0)::int as savings_pocket_energy,
  public.compute_gold_balance(c.id) as gold_milli,
  -- Selisih cermin target terhadap buku besar.
  coalesce((
    select sum(abs(g.current_hp - public.compute_goal_balance(g.id)))
    from public.goals g
    where g.profile_id = c.id
  ), 0)::int as goal_mirror_drift,
  -- Pasangan pindah yang tidak berjumlah nol.
  coalesce((
    select count(*) from (
      select pl.transfer_id
      from public.point_ledger pl
      where pl.profile_id = c.id and pl.transfer_id is not null
      group by pl.transfer_id
      having sum(pl.amount) <> 0
    ) t
  ), 0)::int as unbalanced_transfers,
  (
    coalesce((
      select sum(abs(g.current_hp - public.compute_goal_balance(g.id)))
      from public.goals g
      where g.profile_id = c.id
    ), 0)
    + least(public.compute_wallet_balance(c.id), 0) * -1
  )::int as drift
from public.child_profiles c
where c.archived_at is null;

revoke all on public.energy_drift from anon;

comment on view public.energy_drift is
  'Konsep v2 K2: drift harus selalu 0. Saldo target = sum(point_ledger) per goal_id; dompet = goal_id null.';
