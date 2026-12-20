# Supabase — Habiku

## Dokumentasi skema (sumber kebenaran)

**[`docs/database-architecture.md`](../docs/database-architecture.md)** — ERD, tabel, enum, RLS, triggers, RPC, Storage buckets.

Tipe TypeScript di `types/database.ts` diselaraskan dengan dokumen itu (manual). Setelah migrasi terpasang, generate ulang:

```bash
supabase gen types typescript --linked > types/database.ts
```

## Setup lokal (disarankan untuk dev)

Prasyarat: [Docker](https://docs.docker.com/get-docker/) + [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) (`brew install supabase/tap/supabase`).

```bash
supabase start          # migrasi + seed.sql
supabase status -o env  # URL & kunci → salin ke .env.local
```

Port API default di repo ini **55321** (bukan 54321) jika CleanMyMac memakai 54321. Studio: http://127.0.0.1:55323

**Akun dev seed:** `parent@habiku.id` / `Password123!` — tiga anak: **Adit** (PIN `1234`), **Bella** (`2345`), **Citra** (`3456`); masing-masing punya target aktif dan satu misi harian.

Reset ulang schema + seed:

```bash
supabase db reset
```

## Setup remote

1. Salin folder `supabase/migrations` dari repositori aplikasi lama (Expo), atau
2. `supabase link --project-ref <your-ref>`
3. `supabase db push`

## Edge Functions (reuse)

- `mark-missed-tick`
- `notify-parents-task-pending`
- `notify-parents-goal-request`

## Catatan Web vs Expo

- Tabel `account_push_tokens` saat ini berisi `expo_push_token` (mobile). Untuk Web Push (W4), rencanakan tabel/kolom tambahan atau migrasi terpisah — lihat PRD Next.js §7.3.
