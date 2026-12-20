-- Urutan tampilan profil anak. Beranda dan halaman Anak memakai kolom ini.

alter table public.child_profiles
  add column if not exists sort_order integer not null default 0;

comment on column public.child_profiles.sort_order is
  'Urutan tampilan profil anak. Angka lebih kecil tampil lebih dulu.';

with ranked as (
  select
    id,
    (row_number() over (
      partition by family_id
      order by name asc, created_at asc, id asc
    ) - 1)::integer as rn
  from public.child_profiles
)
update public.child_profiles as c
set sort_order = ranked.rn
from ranked
where c.id = ranked.id;

create index if not exists child_profiles_family_sort_order_idx
  on public.child_profiles (family_id, sort_order);

create or replace function public.create_child_profile (
  p_name text,
  p_pin text,
  p_date_of_birth date,
  p_gender public.child_gender default 'other'
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_user uuid := auth.uid();
  v_fam uuid;
  v_id uuid;
  v_hash text;
  v_sort integer;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  v_fam := public.current_family_id();
  if v_fam is null then
    raise exception 'no_family';
  end if;
  if public.current_account_role() is distinct from 'primary_parent'
     and public.current_account_role() is distinct from 'secondary_parent' then
    raise exception 'forbidden';
  end if;
  if p_name is null or length(trim(p_name)) < 1 then
    raise exception 'name_required';
  end if;
  if p_pin is null or length(p_pin) < 4 or length(p_pin) > 12 then
    raise exception 'pin_invalid_length';
  end if;
  if p_pin !~ '^[0-9]+$' then
    raise exception 'pin_digits_only';
  end if;
  if p_date_of_birth is null then
    raise exception 'date_of_birth_required';
  end if;
  if p_date_of_birth > current_date then
    raise exception 'date_of_birth_future';
  end if;

  v_hash := crypt(p_pin, gen_salt('bf'));

  select coalesce(max(c.sort_order), -1) + 1
  into v_sort
  from public.child_profiles c
  where c.family_id = v_fam;

  insert into public.child_profiles (
    family_id,
    name,
    pin_hash,
    date_of_birth,
    gender,
    sort_order
  )
  values (
    v_fam,
    trim(p_name),
    v_hash,
    p_date_of_birth,
    coalesce(p_gender, 'other'::public.child_gender),
    v_sort
  )
  returning id into v_id;

  return v_id;
end;
$fn$;

revoke all on function public.create_child_profile (text, text, date, public.child_gender) from public;
grant execute on function public.create_child_profile (text, text, date, public.child_gender) to authenticated;

create or replace function public.reorder_child_profiles (p_profile_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_user uuid := auth.uid();
  v_fam uuid;
  v_count integer;
  v_id uuid;
  v_idx integer;
  v_updated integer;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  if public.current_account_role() is distinct from 'primary_parent'
     and public.current_account_role() is distinct from 'secondary_parent' then
    raise exception 'forbidden';
  end if;
  v_fam := public.current_family_id();
  if v_fam is null then
    raise exception 'no_family';
  end if;
  if p_profile_ids is null or cardinality(p_profile_ids) = 0 then
    raise exception 'order_required';
  end if;

  select count(*)
  into v_count
  from public.child_profiles c
  where c.family_id = v_fam
    and c.archived_at is null;

  if v_count <> cardinality(p_profile_ids) then
    raise exception 'order_mismatch';
  end if;

  if (
    select count(distinct profile_id)
    from unnest(p_profile_ids) as profile_id
  ) <> cardinality(p_profile_ids) then
    raise exception 'order_duplicate';
  end if;

  for v_idx, v_id in
    select ordinality - 1, profile_id
    from unnest(p_profile_ids) with ordinality as t(profile_id, ordinality)
  loop
    update public.child_profiles
    set sort_order = v_idx, updated_at = now()
    where id = v_id
      and family_id = v_fam
      and archived_at is null;

    get diagnostics v_updated = row_count;
    if v_updated <> 1 then
      raise exception 'forbidden';
    end if;
  end loop;
end;
$fn$;

revoke all on function public.reorder_child_profiles (uuid[]) from public;
grant execute on function public.reorder_child_profiles (uuid[]) to authenticated;

comment on function public.reorder_child_profiles (uuid[]) is
  'Ortu: simpan urutan profil anak aktif. Daftar harus mencakup semua anak yang belum diarsipkan.';
