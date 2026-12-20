-- child_profiles tidak punya kebijakan UPDATE; mutasi ortu lewat RPC SECURITY DEFINER.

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
