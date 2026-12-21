---
name: habiku-parent-ui
description: >-
  Habiku parent app visual system: formal and dense. Light gray canvas, flat
  white cards with hairline borders, grouped list rows, no shadows, 12-15px
  text, 44px taps, pa-ui primitives. Use when restyling or adding /parent
  pages, parent tabs, parent cards, parent header, parent bottom nav, or when
  the user asks to match the parent design on Misi, Tabungan, Target, Anak,
  Pengaturan, antrean, ledger, or other parent screens.
---

# Habiku Parent UI

Bahasa visual aplikasi orang tua: **formal, kecil, padat isi**. Seperti aplikasi
bank atau pengaturan ponsel, bukan aplikasi anak. Mode anak punya bahasa sendiri
(`components/child/ui/kid-ui.tsx`, font Fredoka). Jangan menyalin pola anak ke
`/parent`, dan sebaliknya.

Target perangkat: **HP saja** (satu kolom `max-w-lg`). Tidak ada tabel lebar.

Baca juga `.agents/skills/habiku-performance/SKILL.md` jika menyentuh route, tab,
fetch, atau navigasi.

## Sumber kebenaran

| Peran | File |
|---|---|
| Primitif UI parent | `components/parent/ui/pa-ui.tsx` |
| Bilah aksi bawah | `components/parent/ui/pa-action-bar.tsx` (+ slot id di `pa-action-bar-slot.ts`) |
| Shell | `app/parent/layout.tsx` |
| Header | `components/layout/parent-header-bar.tsx` |
| Bottom nav | `components/layout/parent-bottom-nav.tsx` |
| Tab anak (segmented) | `components/parent/child-tab-selector.tsx` |
| Rincian energi anak | `components/parent/child-energy-breakdown.tsx` |
| Format angka ⚡ | `formatEnergy` di `lib/energy/format-energy.ts` |
| Judul halaman | `ParentPageHeaderSync` di `components/layout/parent-page-header-context.tsx` |
| Contoh halaman | Beranda (`parent-home-*`), `point-ledger-list.tsx`, `tasks-client-view.tsx`, `app/parent/settings/page.tsx` |

## Shell

```tsx
<div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-[#F5F6F5] text-[15px] [--font-heading:var(--font-sans)]">
  <ParentHeaderBar />
  <div className="mx-auto min-h-0 w-full max-w-lg flex-1 overflow-y-auto px-3 pb-4 pt-3">{children}</div>
  <div id={PA_ACTION_BAR_SLOT_ID} className="shrink-0 border-t border-border bg-white empty:hidden" />
  <ParentBottomNavSlot />
</div>
```

- Kanvas abu sangat muda `#F5F6F5`; kartu putih di atasnya.
- Heading memakai DM Sans (variabel `--font-heading` dialihkan di shell). Jangan pakai Poppins/`font-heading` di parent.
- Jarak antar-bagian halaman `space-y-3` (Beranda `space-y-4`).
- Judul lewat `<ParentPageHeaderSync title description backHref backLabel />`. Deskripsi satu baris, pendek.

## Primitif (`pa-ui.tsx`)

| Komponen | Pakai untuk |
|---|---|
| `PaSection title count action` | Judul bagian: huruf kapital kecil abu `text-xs`, angka di sebelahnya, aksi teks di kanan |
| `PaSectionLink` | Aksi teks di kanan judul bagian (`min-h-11`, `text-primary`) |
| `PaList` | Satu kartu berisi baris `<li>` dengan garis pemisah. **Pola utama untuk semua daftar** |
| `PaCard` | Kartu putih datar untuk isi non-daftar (form, ringkasan) |
| `PaStatGrid items` | 2–4 angka berjajar dalam satu kartu (`tone: "attention"` untuk yang perlu tindakan) |
| `PaChip tone` | Label status kecil (neutral, primary, amber, red, emerald, blue) |
| `PaEmpty title icon action` | Keadaan kosong ringkas, garis putus-putus |
| `PaFilterChip active` | Filter (mis. pilih anak di Buku Besar); aktif = hitam |
| `PaSwitch checked onCheckedChange` | Saklar on/off; trek 36×20, area sentuh 44×44 |
| `PaActionBar` | Aksi utama halaman (Tambah Misi, Kantong baru). Dirender ke slot di atas bottom nav, jadi selalu di dasar layar dan tidak menutupi isi |

## Pola baris daftar

```tsx
<PaList>
  <li className="flex items-center gap-1 pr-1">
    <button className="flex min-h-14 min-w-0 flex-1 items-start gap-2.5 py-2.5 pl-3 text-left hover:bg-muted/50">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">Judul</p>
        <p className="text-xs text-muted-foreground">Meta · meta · meta</p>
      </div>
    </button>
    <button className="flex size-11 items-center justify-center rounded-lg text-muted-foreground/70 hover:bg-muted" aria-label="…">
      <Trash2 className="size-4" aria-hidden />
    </button>
  </li>
</PaList>
```

- Ketuk baris = buka/ubah. Aksi sekunder = tombol ikon tanpa bingkai `size-11`, abu; hover merah untuk hapus.
- Meta digabung dalam satu baris dengan ` · `, bukan chip berwarna.
- Angka di kanan: `text-sm font-semibold tabular-nums`. Plus = `text-emerald-700`, minus = `text-foreground` dengan tanda `−`.
- Setujui/Tolak dalam baris: `[X ikon size-11 bergaris]` + `[Setujui min-h-11 bg-primary]`.

## Warna

| Peran | Kelas |
|---|---|
| Kanvas | `bg-[#F5F6F5]` (shell) |
| Kartu | `bg-card border border-border`, **tanpa shadow, tanpa ring** (`Card` shadcn: tambah `ring-0`) |
| Teks | `text-foreground`, meta `text-muted-foreground` |
| Aksi utama | `bg-primary text-primary-foreground` (hijau Habiku) |
| Tautan aksi | `text-primary` |
| Perlu tindakan | `text-amber-700` / `PaChip tone="amber"` (hanya status, bukan dekorasi) |
| Ditolak / hapus | `text-red-600`, `hover:bg-red-50` |
| Bertambah | `text-emerald-700` |

Dilarang di parent: gradien, `shadow-*`, `backdrop-blur` pada kartu, `slate-*`, `violet-*`,
latar kartu berwarna (amber/rose/orange), sumur ikon berwarna, `animate-pulse/bounce`
dekoratif. Pengecualian: titik/segmen warna pada rincian energi (dompet amber, target
rose, tabungan violet, emas kuning) karena berfungsi sebagai legenda.

## Tipografi

- Isi `text-sm` (14px), meta `text-xs` (12px), label nav/stat `text-[11px]`. Tidak ada yang lebih kecil dari 11px.
- Judul baris `font-medium`; nama/angka penting `font-semibold`. Tidak ada `font-bold/black`.
- Angka energi selalu `formatEnergy(n)` (pemisah ribuan `1.336`) + `tabular-nums`.

## Header, nav, tab

- Header putih `border-b`, `py-1.5`, judul `text-base font-semibold`, tombol kembali `size-11`.
- Bottom nav: bar datar penuh lebar, putih, `border-t`. Tab aktif = teks tebal hitam + garis 2px di atas. Jangan ubah perilaku prefetch.
- Pilih anak: `ChildTabSelector` (segmented, `min-h-10`, nama depan saja).

## Kontrol dan akses

- Target sentuh minimal 44px (`min-h-11` / `size-11`). Kepadatan didapat dari teks kecil dan jarak rapat, **bukan** dari tombol kecil. Jangan pakai `data-compact` + `h-6/h-7` untuk tombol yang bisa diketuk.
- Fokus keyboard terlihat. Ikon dekoratif `aria-hidden`; tombol ikon wajib `aria-label`.
- Setiap tampilan data punya kosong, memuat, dan galat.
- Salinan UI bahasa Indonesia, ringkas, tanpa jargon teknis ("append-only", "ledger"). Hindari em dash.

## Energi anak

Total energi anak di parent = dompet + target + tabungan + nilai jual emas (≈), dihitung
server lewat `buildEnergyBreakdown` (`lib/parent/parent-home-data.ts`) dari fungsi saldo DB,
bukan menjumlah riwayat. Kartu Beranda dan halaman detail anak harus memakai sumber yang sama.

## Verifikasi

- [ ] Viewport 390px: tidak ada gulir horizontal
- [ ] Semua tombol/tab ≥ 44px
- [ ] Tidak ada shadow, gradien, atau latar kartu berwarna
- [ ] Angka ⚡ pakai pemisah ribuan
- [ ] Aksi utama di `PaActionBar`, menempel di atas bottom nav pada halaman pendek maupun panjang
- [ ] Kosong, memuat, galat masih ada
- [ ] Klik setiap kontrol yang diubah
