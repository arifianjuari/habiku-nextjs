-- Data dev lokal Habiku — hanya untuk `supabase db reset` / lingkungan lokal.
-- Akun login: parent@habiku.id / Password123!
-- Anak (3): Adit PIN 1234 | Bella PIN 2345 | Citra PIN 3456

create extension if not exists pgcrypto with schema extensions;

-- UUID tetap agar mudah di-debug
-- parent: 11111111-1111-4111-8111-111111111111
-- family: 22222222-2222-4222-8222-222222222222
-- child Adit:  33333333-3333-4333-8333-333333333333
-- child Bella: 33333333-3333-4333-8333-333333333334
-- child Citra: 33333333-3333-4333-8333-333333333335

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token,
  is_super_admin
)
values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-4111-8111-111111111111',
  'authenticated',
  'authenticated',
  'parent@habiku.id',
  extensions.crypt('Password123!', extensions.gen_salt('bf')),
  timezone('utc'::text, now()),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"display_name":"Ortu Demo"}'::jsonb,
  timezone('utc'::text, now()),
  timezone('utc'::text, now()),
  '',
  '',
  '',
  '',
  false
)
on conflict (id) do nothing;

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
values (
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  jsonb_build_object(
    'sub', '11111111-1111-4111-8111-111111111111',
    'email', 'parent@habiku.id',
    'email_verified', true
  ),
  'email',
  '11111111-1111-4111-8111-111111111111',
  timezone('utc'::text, now()),
  timezone('utc'::text, now()),
  timezone('utc'::text, now())
)
on conflict do nothing;

insert into public.families (id, name, timezone)
values (
  '22222222-2222-4222-8222-222222222222',
  'Keluarga Demo Habiku',
  'Asia/Jakarta'
)
on conflict (id) do nothing;

insert into public.accounts (id, family_id, role, display_name)
values (
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  'primary_parent',
  'Ortu Demo'
)
on conflict (id) do nothing;

insert into public.child_profiles (id, family_id, name, pin_hash)
values
  (
    '33333333-3333-4333-8333-333333333333',
    '22222222-2222-4222-8222-222222222222',
    'Adit',
    extensions.crypt('1234', extensions.gen_salt('bf'))
  ),
  (
    '33333333-3333-4333-8333-333333333334',
    '22222222-2222-4222-8222-222222222222',
    'Bella',
    extensions.crypt('2345', extensions.gen_salt('bf'))
  ),
  (
    '33333333-3333-4333-8333-333333333335',
    '22222222-2222-4222-8222-222222222222',
    'Citra',
    extensions.crypt('3456', extensions.gen_salt('bf'))
  )
on conflict (id) do nothing;

insert into public.goals (id, profile_id, title, target_hp, current_hp, status)
values
  (
    '55555555-5555-4555-8555-555555555555',
    '33333333-3333-4333-8333-333333333333',
    'Sepeda Baru',
    100,
    0,
    'active'
  ),
  (
    '55555555-5555-4555-8555-555555555556',
    '33333333-3333-4333-8333-333333333334',
    'Buku Cerita Favorit',
    80,
    0,
    'active'
  ),
  (
    '55555555-5555-4555-8555-555555555557',
    '33333333-3333-4333-8333-333333333335',
    'Mainan Robot',
    120,
    0,
    'active'
  )
on conflict (id) do nothing;

insert into public.tasks (
  id,
  profile_id,
  title,
  category,
  reward_points,
  frequency_type,
  frequency_config,
  max_submissions_per_period,
  is_active
)
values
  (
    '44444444-4444-4444-8444-444444444444',
    '33333333-3333-4333-8333-333333333333',
    'Merapikan Tempat Tidur',
    'kebersihan',
    5,
    'daily',
    '{}'::jsonb,
    1,
    true
  ),
  (
    '44444444-4444-4444-8444-444444444445',
    '33333333-3333-4333-8333-333333333334',
    'Mengerjakan PR Matematika',
    'belajar',
    8,
    'daily',
    '{}'::jsonb,
    1,
    true
  ),
  (
    '44444444-4444-4444-8444-444444444446',
    '33333333-3333-4333-8333-333333333335',
    'Menyapu Ruang Tamu',
    'kebersihan',
    6,
    'daily',
    '{}'::jsonb,
    1,
    true
  )
on conflict (id) do nothing;