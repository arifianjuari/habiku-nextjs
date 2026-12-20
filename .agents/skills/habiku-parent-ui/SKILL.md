---
name: habiku-parent-ui
description: >-
  Habiku parent app visual system: white canvas, Habiku green accents, black
  navigation ink, selective card elevation, one profile menu, and 44px taps.
  Use when restyling or adding /parent pages, parent tabs, parent cards,
  parent header, parent bottom nav, or when the user asks to match the parent
  home design on Misi, Tabungan, Target, Anak, Pengaturan, antrian, ledger,
  or other parent screens.
---

# Habiku Parent UI

Arah desain untuk aplikasi orang tua. Kanvas putih bersih, aksen Habiku hijau, navigasi tinta hitam, kartu utama sedikit terangkat. Halaman anak memakai bahasa visual sendiri di `app/child/layout.tsx`. Jangan menyalin pola parent ke `/child`.

Baca juga `.agents/skills/habiku-performance/SKILL.md` jika menyentuh route, tab, fetch, atau navigasi.

## Sumber kebenaran

Ikuti file ini, jangan mengira-ngira token:

| Peran | File |
|---|---|
| Token warna | `app/globals.css` |
| Font | `app/layout.tsx` (`DM_Sans` isi, `Poppins` heading) |
| Shell parent | `app/parent/layout.tsx` |
| Header | `components/layout/parent-header-bar.tsx` |
| Menu profil | `components/layout/parent-profile-menu.tsx` |
| Bottom nav | `components/layout/parent-bottom-nav.tsx` |
| Contoh kartu utama | `components/parent/parent-home-hero.tsx`, `parent-quick-actions.tsx`, `child-card.tsx` |
| Contoh daftar datar | `components/parent/parent-activity-feed.tsx` |
| Judul halaman | `ParentPageHeaderSync` di `components/layout/parent-page-header-context.tsx` |

## Design Read

Reading this as: aplikasi orang tua untuk keluarga, bahasa visual kanvas putih dengan aksen hijau Habiku, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

- Satu titik fokus per layar: ringkasan atau aksi utama halaman itu.
- Warna hidup di angka, sapaan, well ikon, dan tautan aksi. Latar tetap putih.
- Gerak hanya hover, active, dan transisi warna.

## Shell

Parent layout sudah menyediakan kerangka. Halaman baru cukup mengisi area konten.

```tsx
<div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-white">
  <ParentHeaderBar />
  <div className="mx-auto min-h-0 w-full max-w-lg flex-1 overflow-y-auto px-4 py-4">
    {children}
  </div>
  <ParentBottomNavSlot />
</div>
```

- Lebar konten `max-w-lg`. Padding horizontal `px-4`.
- Scroll hanya di kolom konten. Bottom nav tetap di viewport.
- Set judul lewat `<ParentPageHeaderSync title="..." />`. Subhalaman isi `backHref` dan `backLabel`.
- Header kanan hanya `ParentProfileMenu`. Pengaturan dan Keluar ada di dalam menu itu.

## Warna

Pakai token semantik. Netral (putih, hitam, abu) tidak dihitung sebagai warna inti.

| Peran | Kelas / token | Alasan |
|---|---|---|
| Kanvas | `bg-white` pada shell parent | Permukaan tenang agar kartu dan angka terbaca |
| Teks utama | `text-foreground` (`oklch(0.2 0.02 160)`) | Tinta hampir hitam untuk judul dan nav aktif |
| Teks sekunder | `text-muted-foreground` | Label dan meta |
| Aksen merek | `text-primary`, `bg-primary/10` (`--primary: oklch(0.45 0.12 160)`) | Sapaan, angka ringkas, tautan aksi, well ikon |
| Perhatian | `bg-amber-100 text-amber-800` | Antrian tertunda dan bonus |
| Sukses / belanja | `bg-emerald-100 text-emerald-800` | Aksi Dibelikan dan status selesai |
| Bahaya | `variant="destructive"` atau `text-red-*` | Keluar dan status ditolak |
| Kartu | `bg-card border-border` | Permukaan di atas kanvas |

Aturan pemakaian:

- Tab bottom nav yang aktif memakai `text-foreground` dan well `bg-foreground/10`. Hijau merek tetap untuk konten, angka, dan tautan.
- Well ikon aksi cepat: `size-11 rounded-2xl` plus kelas well di atas. Kontras teks well harus lolos WCAG AA.
- Hindari palet `slate-*` dan `violet-*` pada halaman parent baru. Itu sisa restyle lama.
- Hindari `backdrop-blur` pada kartu daftar parent. Kartu memakai `bg-card` padat.

## Tipografi

- Judul halaman dan angka besar: `font-heading font-bold` atau `font-black`.
- Isi: `font-sans`.
- Label nav: `text-[11px]`. Meta: `text-xs` atau `text-[10px]`.
- Angka ringkas: `tabular-nums text-primary`.

## Kartu dan elevasi

Bayangan menandai hierarki. Tulis alasan satu baris di kode saat menambah bayangan baru.

Token bayangan kartu utama:

```txt
shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]
```

Pakai pada:

- Kartu ringkasan halaman
- Kartu aksi utama
- Kartu profil anak
- Skeleton yang meniru kartu itu

Biarkan datar (`border border-border bg-card`, tanpa shadow):

- Baris daftar aktivitas, ledger, antrian
- Empty state daftar yang hanya mengisi ruang
- Dialog, kecuali overlay memang perlu terpisah dari halaman

Bentuk kartu: `rounded-2xl`. Empty state profil boleh `rounded-3xl` plus `border-dashed`.

Jika kartu berbayang ada di carousel `overflow-x-auto`, beri ruang vertikal (`py-4 -my-2` atau setara) agar bayangan tidak terpotong.

Skeleton meniru bentuk dan bayangan kartu yang akan muncul.

## Header dan profil

- Header: `sticky top-0 z-30 border-b border-border/60 bg-white px-4 py-3`.
- Tombol profil: `size-11 rounded-full`, `aria-label="Profil"`.
- Item menu minimal `min-h-11`. Tautan memakai `render={<Link href="..." />}` dan `nativeButton={false}` (Base UI).
- Escape menutup menu. Keluar memanggil `signOut` dan menampilkan status pending.

## Bottom nav

- Kapsul mengambang: `rounded-full border border-border bg-card`.
- Setiap tab `min-h-12`. Ikon well `size-9`.
- Prefetch tab tetap mengikuti `parent-bottom-nav.tsx`. Jangan mengubah perilaku prefetch saat restyle visual.

## Kontrol dan akses

- Target sentuh minimal 44px (`min-h-11` atau `size-11`).
- Tautan teks aksi: `inline-flex min-h-11 items-center`.
- Fokus keyboard terlihat. Jangan hapus outline tanpa pengganti.
- Ikon dekoratif: `aria-hidden`. Tombol ikon: `aria-label`.
- Setiap tampilan data punya empty, loading, dan error.
- Salinan UI dalam bahasa Indonesia. Hindari karakter em dash.

## Menerapkan ke halaman lain

Saat merapikan Misi, Tabungan, Target, Anak, antrian, ledger, incidental, atau Pengaturan:

1. Biarkan shell, header, profil, dan bottom nav apa adanya.
2. Set judul dengan `ParentPageHeaderSync`.
3. Ganti `slate-*` / `violet-*` / glass ke token di atas.
4. Angkat hanya kartu ringkasan atau aksi utama halaman itu. Daftar tetap datar.
5. Pertahankan alur, data, dan copy yang sudah benar. Ubah kulit visual, bukan perilaku, kecuali diminta.
6. Samakan skeleton dengan kartu baru.

Urutan kerja yang disarankan: satu halaman selesai dan diverifikasi, baru halaman berikutnya.

## Verifikasi

Sebelum selesai:

- [ ] Viewport 375px: `document.body.scrollWidth` sama dengan lebar viewport
- [ ] Tombol dan tab minimal 44px
- [ ] Tab aktif hitam, tautan aksi hijau
- [ ] Bayangan hanya pada kartu utama
- [ ] Menu Profil: buka, Pengaturan ke `/parent/settings`, Escape menutup, Keluar ke `/login`
- [ ] Empty, loading, dan error masih ada
- [ ] Klik setiap kontrol yang diubah

## Yang dihindari

- Mengembalikan dua ikon header (Pengaturan + Keluar) di samping profil
- Mewarnai tab aktif dengan hijau
- Memberi shadow ke setiap kartu dan setiap baris daftar
- Mengganti kanvas parent dengan gradient penuh seperti shell anak
- Menambah warna di luar hijau Habiku, amber, emerald, dan merah status
