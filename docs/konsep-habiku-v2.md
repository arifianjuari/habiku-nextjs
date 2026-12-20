# Konsep Habiku v2 — Energi sebagai Uang Anak

> **Status:** draf keputusan konsep, 18 Desember 2026.
> **Sifat:** dokumen ini mencatat keputusan produk hasil diskusi ulang konsep. Dokumen ini **belum** menggantikan [`prd-habiku-nextjs.md`](./prd-habiku-nextjs.md); PRD akan diperbarui setelah topik terbuka (§6) diputuskan.

---

## 1. Kenapa konsep ditinjau ulang

PRD lama ditulis sebagai spesifikasi *porting* dari versi React Native ("setara dengan mobile"), bukan dari pertanyaan produk. Akibatnya:

- **Satuan nilai tidak pernah didefinisikan.** Nilai yang sama tampil sebagai "poin" (notifikasi), "⚡ energi" (tabungan), dan "HP" (target).
- **Metafora bertabrakan.** Game (HP), keuangan (dompet, bunga, deposito, emas), dan alam (kebun) ditumpuk di satu satuan.
- **Dua buku untuk satu nilai.** Energi dicatat di dompet (`point_ledger`) *dan* di HP target (`goals.current_hp`) secara terpisah. Ini sudah menimbulkan selisih data di produksi dan belasan migrasi tambalan (lihat [`savings-diagnosis.md`](./savings-diagnosis.md)).
- **Kurs ke rupiah tersirat.** 1 ⚡ = Rp1.000 hanya muncul di perhitungan harga emas (`lib/gold/market-price.ts`), tidak pernah diputuskan atau ditampilkan.
- **Anak tidak benar-benar memilih.** Energi dari misi otomatis dialokasikan ke target (`allocate_energy_to_goals`), padahal maksud awalnya anak yang bebas memutuskan.

---

## 2. Keputusan

### K1 — Energi ⚡ adalah uang anak

- Energi setara uang sungguhan. Tujuannya literasi keuangan: anak belajar membagi uangnya ke beberapa tujuan.
- **Kurs ditetapkan orang tua secara eksplisit** di pengaturan keluarga (mis. 1 ⚡ = Rp1.000), bukan dikodekan diam-diam.
- **Dashboard ortu menampilkan total kewajiban**: "Total energi anak saat ini setara Rp X". Bunga dan kenaikan harga emas menambah kewajiban ini, dan ortu harus bisa melihatnya.
- Satu nama di seluruh aplikasi: **energi ⚡**. Istilah "poin" dan "HP" dihapus dari UI.

### K2 — Satu buku besar, empat tempat

Setiap ⚡ milik anak selalu berada di **tepat satu tempat**:

| Tempat | Fungsi |
|---|---|
| **Dompet** | Semua energi yang didapat masuk ke sini dulu. Belum dialokasikan. |
| **Kantong target** | Menabung untuk sesuatu yang diinginkan. Saat penuh → anak klaim → ortu memenuhi hadiah → energi keluar dari sistem. |
| **Kantong tabungan** | Fleksibel atau dikunci (deposito); bisa berbunga. |
| **Emas** | Aset yang nilainya mengikuti harga pasar. |

**Invarian:** `total energi anak = dompet + Σ kantong target + Σ kantong tabungan + nilai emas (dalam unit)`.
Tidak ada angka saldo yang hidup sendiri di luar buku besar.

Semua mutasi adalah salah satu dari tiga jenis:

| Jenis | Contoh | Efek pada total |
|---|---|---|
| **Masuk** (dari luar sistem) | misi disetujui, hadiah insidental, bunga | bertambah |
| **Pindah** (antar tempat) | dompet → kantong target, dompet → emas, tabungan → dompet | tetap |
| **Keluar** (ke dunia nyata) | klaim hadiah target, cairkan ke uang tunai | berkurang |

> Catatan desain: secara konsep, *kantong target* dan *kantong tabungan* bisa jadi satu entitas "kantong" dengan opsi **punya hadiah** dan **berbunga**. Di UI anak keduanya boleh tetap terpisah bila lebih mudah dipahami.

### K3 — Anak yang mengalokasikan

- Energi baru **selalu** masuk ke dompet. Tidak ada alokasi otomatis oleh sistem.
- Anak boleh membuat **aturan otomatis miliknya sendiri** (mis. "50% ke target Sepeda"), yang bisa diubah kapan saja. Bedanya dengan sekarang: anak yang memilih, bukan sistem.
- Energi yang dibiarkan menumpuk di dompet itu sah, karena itu juga bagian dari pelajaran.

### K4 — Tugas dan nilainya disepakati keluarga

- Aplikasi **tidak menentukan** tugas mana yang dibayar. Ortu dan anak yang menyepakatinya.
- Aplikasi wajib mendukung **misi berbayar** dan **misi 0 ⚡** (tetap dilacak: centang, streak, persetujuan, tapi tidak menghasilkan energi).
- Anak bisa **mengusulkan misi beserta nilainya**; ortu menyetujui, menolak, atau menawar. Tidak perlu fitur "kontrak" yang rumit: negosiasi sungguhan terjadi di luar aplikasi.

### K5 — Persetujuan lewat "gajian" berkala, auto-bayar setelah 48 jam

Tombol "approve per misi" dulu menanggung tiga hal sekaligus: memastikan misi dikerjakan, mengizinkan pembayaran, dan memberi pengakuan. Dengan 2 anak × 5 misi harian, itu ±300 persetujuan per bulan. Model baru:

- **Anak melapor misi selesai** → energi tampil sebagai **"akan diterima"**. Energi ini **belum** masuk dompet, jadi belum bisa dipindah ke target, tabungan, atau emas.
- **Gajian:** pada jadwal yang disepakati keluarga (mis. tiap malam atau tiap Minggu), ortu membuka **satu ringkasan** per anak, mencoret laporan yang tidak benar, lalu membayar semuanya dengan **satu tombol**. Saat itulah energi masuk dompet (jenis mutasi *masuk*, K2).
- **Auto-bayar:** jika ortu belum meninjau dalam **48 jam setelah jadwal gajian**, laporan yang tertunda otomatis dibayar.
- **Bukti foto tidak jadi bawaan.** Bisa diminta per misi bila disepakati. **Verifikasi AI tidak dibangun** (risiko privasi foto anak, salah tolak, dan biaya).
- **Hadiah insidental** dari ortu tetap langsung masuk dompet, karena ortu sendiri yang memberi.

Detail tambahan (diusulkan, **dikonfirmasi 18 Des 2026**):

1. **Auto-bayar berlaku untuk semua laporan**, tidak dibedakan per misi. Kalau nanti dibutuhkan misi "wajib dicek ortu", itu jadi tambahan, bukan bawaan.
2. **Pembayaran bersifat final.** Laporan yang ternyata tidak benar setelah dibayar tidak ditarik otomatis dari dompet. Ortu membicarakannya dengan anak, atau mencatat koreksi manual (`adjustment`) yang terlihat oleh anak.
3. **Coretan saat gajian wajib disertai alasan singkat** yang bisa dibaca anak, agar penolakan jadi bahan obrolan, bukan hukuman diam-diam.
4. **Pengingat ke ortu** dikirim saat jadwal gajian tiba dan 24 jam sebelum auto-bayar.

Risiko yang diterima: anak kecil menunggu pembayaran lebih lama (diimbangi perayaan kecil saat melapor), dan laporan tidak jujur bisa ikut terbayar lewat auto-bayar.

### K6 — Bonus check-in diganti uang saku tetap

Bonus check-in lama memberi 1–10 ⚡ per hari (bawaan 2 ⚡ ≈ Rp60.000/bulan per anak dengan kurs Rp1.000) hanya karena anak membuka aplikasi. Ini bertentangan dengan K1 (energi = uang), K5 (semua pemasukan lewat gajian), dan masalah yang ingin diselesaikan (anak terlalu tertarik ke layar).

- **Bonus check-in dihapus**, termasuk rantai check-in dan badge 7 hari check-in. Konsistensi diukur lewat streak misi, bukan kehadiran di aplikasi.
- **Uang saku tetap (opsional):** ortu menetapkan jumlah per periode (boleh 0). Dibayar otomatis bersama gajian (K5), lewat jenis mutasi *masuk*.
- Anak belajar dua sumber uang: **penghasilan tetap** (uang saku) dan **penghasilan dari kerja** (misi).
- Riwayat `bonus_checkin` lama tetap tercatat sebagai pemasukan historis.

### K7 — Emas: harga pasar saja, bebas transaksi dalam batas dari ortu

Emas dipertahankan karena relevan dengan budaya menabung di Indonesia dan mengajarkan dua hal yang tidak diajarkan tabungan: nilai bisa naik-turun, dan jual-beli ada biayanya (*spread*).

- **Hanya mode harga pasar** (acuan XAU dunia × kurs USD/IDR, *spread* 2%). **Mode harga manual dihapus**: harga yang bisa diubah ortu kapan saja bukan aset pasar dan bisa terasa curang bagi anak.
- **Harga dikonversi dengan kurs keluarga** (K1), bukan lagi "rupiah ÷ 1000" yang dikodekan.
- **Tanpa persetujuan per transaksi** (sesuai K3). Ortu menetapkan **batas**; di dalam batas itu anak bebas membeli dan menjual.
- **Kewajiban ortu** di dashboard (K1) menghitung emas dengan harga hari ini.
- Satuan ditampilkan sebagai **gram**, bukan "butir".
- Tetap **nonaktif secara bawaan**; ortu yang menyalakan.
- Saran (tidak dipaksakan aplikasi): ortu boleh membeli emas sungguhan seukuran kepemilikan anak untuk menutup risiko kenaikan harga.

Detail (dikonfirmasi):

1. **Bentuk batas:** persentase dari total energi anak, bawaan 30%. Batas hanya menolak **pembelian baru** yang melewatinya. Jika kepemilikan melewati batas karena harga naik, tidak ada yang dibekukan; anak tidak dipaksa menjual, dan menjual selalu boleh.
2. **Harga basi: tidak ada pembekuan.** Transaksi tetap memakai harga terakhir yang tersimpan, meski API acuan gagal atau pasar tutup (akhir pekan, libur). Tanggal harga ditampilkan agar anak dan ortu tahu harga itu dari kapan.
3. **Batas frekuensi: tidak ada**, seperti aplikasi sekarang. *Spread* 2% sudah menjadi biaya alami jual-beli berulang.

### K8 — Tidak ada pengaturan fitur menurut usia

- Aplikasi **tidak** menyesuaikan fitur berdasarkan usia anak: tidak ada preset dan tidak ada penguncian. Tanggal lahir hanya untuk profil.
- Sakelar fitur (tabungan, bunga, emas, dll.) tetap **per keluarga** di `family_settings`, seperti sekarang.
- **Konsekuensi yang diterima:** dalam keluarga dengan anak berbeda usia, semua anak mendapat fitur yang sama. Jika ini jadi masalah nyata, opsi paling ringan adalah sakelar per anak tanpa preset usia.

### K9 — Pencairan: klaim hadiah & tarik tunai, ortu boleh menolak

Sebelumnya satu-satunya jalan energi keluar adalah klaim hadiah target; tidak ada cara menarik energi menjadi uang tunai.

- **Dua jalur keluar** (jenis mutasi *keluar*, K2):
  1. **Klaim hadiah target**: ortu membelikan barangnya (jalur ini sudah ada).
  2. **Tarik tunai**: anak meminta sejumlah energi dari dompet; ortu menyerahkan uangnya (tunai atau transfer ke dompet digital anak).
- **Hanya dari dompet.** Tabungan atau target dipindah ke dompet dulu; pemindahan internal itu bebas (K3), kecuali deposito yang masih terkunci.
- **Ditahan saat diminta, keluar saat diserahkan.** Energi yang diminta ditahan agar tidak terpakai dua kali, dan baru dicatat keluar ketika ortu menekan **"Sudah diserahkan"**.
- **Ortu boleh menolak** permintaan tarik tunai maupun klaim hadiah.
- **Nilai rupiah dicatat saat penyerahan** (jumlah ⚡ × kurs saat itu), agar riwayat tetap benar meski kurs berubah.
- **Diproses di sesi gajian** (K5) bersama laporan misi, tapi boleh juga diproses kapan saja.
- **Aplikasi tidak memindahkan uang sungguhan.** Tidak ada integrasi bank atau dompet digital; aplikasi hanya mencatat.

**Tambahan Desember 2026: jalur keluar ketiga, "Dibelikan ortu".** Ortu sering membelikan sesuatu dari tabungan anak. Ortu bisa mencatatnya langsung (aksi cepat Beranda → *Dibelikan*, atau tombol di halaman Tabungan):

- **Sumber:** satu kantong tabungan **atau** dompet per pembelian. Pengecualian dari aturan "hanya dari dompet": energi kantong ditarik ke dompet lalu keluar dalam satu langkah, dan keduanya tercatat.
- **Tanpa persetujuan anak.** Langsung tercatat; anak mendapat notifikasi dengan nama barang dan sumbernya.
- **Deposito yang masih terkunci tidak bisa dipakai.**
- Dicatat di `energy_purchases` dan buku besar sebagai `purchase_spend`, dengan nilai rupiah saat itu (G18). RPC: `record_parent_purchase`.

**Ortu boleh membatalkan deposito yang masih terkunci** (tombol gembok di kartu kantong, halaman Tabungan). Seluruh saldo kantong (pokok + bunga yang sudah masuk) kembali ke dompet anak; **bunga bulan berjalan hangus** (bulan kalender pembatalan tidak dihitung saat akrual). Anak diberi tahu, alasan opsional. Kantong bisa disetor lagi. RPC: `cancel_term_deposit`. Anak sendiri tetap harus menunggu jatuh tempo.

Ini sengaja melunakkan K3 lebih jauh: ortu bisa mengurangi energi anak tanpa diminta. Penyeimbangnya adalah keterbukaan (notifikasi + riwayat), bukan persetujuan.

**Konsekuensi yang diterima:** energi adalah *uang anak yang dikelola bersama ortu*, bukan uang yang sepenuhnya milik anak. Ini melunakkan K1 dan K3 untuk jalur keluar; alokasi di dalam aplikasi (dompet ↔ kantong ↔ emas) tetap keputusan anak.

Detail (dikonfirmasi):

1. **Penolakan wajib disertai alasan** yang bisa dibaca anak (pilihan alasan cepat + isian bebas), dan energinya kembali utuh ke dompet.
2. **Kedaluwarsa mengikuti jadwal gajian:** permintaan yang belum diproses 48 jam setelah sesi gajian berikutnya kedaluwarsa, dan energinya kembali ke dompet. Tidak ada auto-bayar untuk tarik tunai karena uangnya harus diserahkan sungguhan.

### K10 — Target tetap dalam ⚡

- Harga target ditetapkan dalam ⚡ dan tidak dikaitkan dengan harga barang sesungguhnya.
- Selisih dengan harga nyata (atau perubahan kurs) diselesaikan keluarga di luar aplikasi. Aplikasi tidak menghitung atau melacaknya.

### K11 — Posisi fitur gamifikasi dan pendukung

Patokan: apakah fitur mendukung inti Habiku (misi → energi sebagai uang anak), dan apakah ada bukti fitur itu pernah dipakai.

| Keputusan | Fitur | Alasan singkat |
|---|---|---|
| **Pertahankan** | Streak per kategori | Mengukur konsistensi tanpa uang; satu-satunya "hadiah" untuk misi 0 ⚡ (K4) |
| **Pertahankan** | Kebun (galeri target tercapai) | Kenangan pencapaian, tanpa aturan baru |
| **Pertahankan** | Catatan tempel & pesan ortu | Komunikasi ortu → anak |
| **Pertahankan** | Tips harian | Ringan, bisa dimatikan |
| **Pertahankan** | Animasi mikro | Sudah ada sakelarnya |
| **Hapus** | Badge | Tidak pernah berjalan di produksi (trigger `award_eligible_badges` gagal: `badge_key is ambiguous`) |
| **Hapus** | Pengali misi sorotan (1,5–3×) | Bayaran ganda mengubah nilai misi yang disepakati (K4) |
| **Hapus** | Perjanjian konsekuensi (target "layu") | Uang anak yang "layu" adalah metafora yang salah; bertentangan dengan "tanpa framing hukuman". Hanya visual, tidak menyentuh energi |
| **Hapus** | Sorotan saudara | Membandingkan saudara berisiko memicu persaingan; nonaktif secara bawaan |
| **Hapus** | Pengingat check-in | Ikut hilang bersama check-in (K6) |
| **Hapus** | Sinkronisasi BigQuery | Tidak pernah dijadwalkan; mengirim data anak ke Google tanpa pemakai |
| **Hapus** | Refleksi sore (jurnal mood) | Fitur kesejahteraan yang terpisah dari misi dan uang; menambah tab tanpa mendukung inti |
| **Bekukan** | Target bersama keluarga | Menghitung energi semua anak; artinya perlu dipikir ulang setelah buku besar baru (Fase 2). Disembunyikan dulu |

Catatan: data pemakaian tidak tersedia. "Tidak ada yang kehilangan" hanya pasti benar untuk badge dan BigQuery; sisanya penilaian, dan bisa dipindah ke "pertahankan" bila ternyata dipakai.

---

## 3. Kesenjangan dengan kode saat ini

| # | Keadaan sekarang | Yang harus berubah | Status |
|---|---|---|---|
| G1 | `tasks.reward_points check (> 0)` dan `task_requests_reward_positive (>= 1)` | Izinkan 0 (K4) | ✅ Fase 1 |
| G2 | `approve_task_history` memanggil `allocate_energy_to_goals` → energi otomatis ke target | Energi masuk dompet saja; alokasi lewat aksi anak / aturan anak (K3) | ✅ Fase 2 — semua energi masuk dompet; anak memindahkan sendiri lewat `move_energy`. Aturan otomatis milik anak (K3) belum dibuat |
| G3 | `goals.current_hp` adalah saldo terpisah dari `point_ledger` | Saldo target diturunkan dari buku besar, bukan kolom yang diubah langsung (K2) | ✅ Fase 2 — saldo target = `sum(point_ledger)` per `goal_id`; `current_hp` hanya cermin yang diisi trigger dan menolak perubahan langsung |
| G4 | Banyak jenis transaksi khusus (`goal_saved_to_pocket`, `gold_sell_hp_restore`, `goal_redeem_spend`, …) untuk menambal dua buku | Disederhanakan menjadi masuk / pindah / keluar dengan kolom asal & tujuan (K2) | 🟡 Fase 2 — jenis `transfer` + kolom `goal_id`/`transfer_id`; jenis lama tetap dipakai untuk tabungan & emas |
| G5 | Kurs tersirat di `lib/gold/market-price.ts` (rupiah/gram ÷ 1000) | Kurs dari pengaturan keluarga; harga emas dihitung dari kurs itu (K1) | ✅ Fase 1 |
| G6 | Label "poin", "HP", "⚡" bercampur | Satu istilah: energi ⚡ (K1) | ✅ Fase 1 (UI & notifikasi; nama kolom DB tetap) |
| G7 | View `energy_drift` dipakai untuk mendeteksi selisih | Menjadi cek invarian K2; seharusnya selalu nol | ✅ Fase 2 — `energy_drift` kini cek invarian (cermin target, pasangan pindah, dompet negatif); view memakai `security_invoker` |
| G8 | Belum ada tampilan total kewajiban ortu dalam rupiah | Tambahkan ke dashboard ortu (K1) | ⬜ |
| G9 | `approve_task_history` dipanggil per laporan; antrean `app/parent/queue` tanpa aksi massal | Sesi gajian per anak: satu ringkasan, coret dengan alasan, bayar sekaligus (K5) | ⬜ |
| G10 | Status `pending` tidak pernah kedaluwarsa | Jadwal gajian per keluarga + job auto-bayar 48 jam (bisa memakai cron yang sudah ada) (K5) | ⬜ |
| G11 | Bukti foto hanya opsional global; verifikasi AI ada di PRD tapi tidak pernah dibuat | Opsi "wajib bukti" per misi; hapus verifikasi AI dari PRD (K5) | 🟡 Fase 1: verifikasi AI dihapus dari PRD; opsi wajib bukti per misi belum |
| G12 | `award_daily_checkin_bonus`, `daily_check_ins`, `family_settings.daily_check_in_bonus`, UI check-in di beranda anak, badge check-in | Dihapus; diganti pengaturan uang saku tetap per anak yang dibayar saat gajian (K6) | 🟡 Bonus dihentikan 21 Des 2026: `award_daily_checkin_bonus` selalu menolak, UI check-in & rantai di beranda anak dihapus, diganti hitungan misi selesai 7 hari (per tanggal misi). Uang saku tetap menunggu gajian (K5). `daily_check_ins` & kolom `daily_check_in_bonus` dibiarkan untuk riwayat |
| G13 | `family_settings.gold_sell_price_energy` / `gold_buy_price_energy` bisa diatur manual; `gold_follow_market` default `false` | Hapus mode manual; harga selalu dari acuan pasar dengan kurs keluarga (K7) | ✅ Fase 1 |
| G14 | `approve_gold_transaction` — setiap beli/jual menunggu persetujuan ortu (kedaluwarsa 7 hari) | Transaksi langsung, hanya dibatasi batas beli ortu (bawaan 30%); tanpa pembekuan harga basi dan tanpa batas frekuensi (K7) | ⬜ |
| G15 | `gold_unit_label` bawaan "butir" | Tampilkan "gram" (K7) | ✅ Fase 1 |
| G16 | Tidak ada jalur tarik tunai dari dompet | RPC minta / serahkan / tolak tarik tunai, dengan penahanan energi, alasan penolakan wajib, dan kedaluwarsa 48 jam setelah gajian berikutnya (K9) | ⬜ |
| G17 | `request_savings_withdraw` → menunggu persetujuan ortu untuk kembali ke dompet | Pindah tabungan → dompet tanpa persetujuan, kecuali deposito terkunci (K3, K9) | ✅ Fase 2 — tarik dari kantong tidak terkunci langsung ke dompet |
| G18 | Ledger tidak menyimpan nilai rupiah | Simpan kurs & nilai rupiah pada mutasi *keluar* (K9) | 🟡 Fase 2 — kolom `idr_rate`/`idr_amount`; diisi saat klaim hadiah. Tarik tunai menyusul (G16) |
| G19 | Badge: tabel `child_badges`, trigger `trg_task_history_award_badges` (rusak), rak badge anak | Hapus trigger dan UI; tabel dibiarkan untuk riwayat (K11) | ✅ K11 — trigger di-drop (migrasi 20261218150000), rak badge & rute `/child/badges` dihapus |
| G20 | `family_settings.featured_multiplier` dikalikan ke energi misi sorotan | Hapus pengali; misi sorotan (jika tetap ada) dibayar sesuai nilai misi (K11) | ✅ K11 — pengali dihapus dari `approve_task_history` dan pengaturan |
| G21 | Target "layu" & kartu perjanjian FSD | Hapus tampilan layu dan kartu FSD; penandaan misi terlewat (`missed`) tetap untuk streak (K11) | ✅ K11 — lencana/kartu layu & kartu FSD dihapus; kolom `visual_state` dibiarkan |
| G22 | Sorotan saudara, pengingat check-in, refleksi sore | Hapus UI, rute, dan sakelarnya (K11) | ✅ K11 — sorotan saudara, sakelar pengingat check-in, rute `/child/reflection` dihapus |
| G23 | `app/api/cron/sync-bigquery` | Hapus rute (K11) | ✅ K11 |
| G24 | Target bersama keluarga tampil di beranda ortu & anak | Sembunyikan sampai diputuskan ulang setelah Fase 2 (K11) | 🧊 K11 — disembunyikan di beranda ortu & anak; data dan RPC tetap |

Catatan Fase 2: kantong tabungan (`savings_transactions`) dan emas (`gold_holdings`) masih buku pembantu. Mutasi ke/dari dompet dicatat atomik di RPC yang sama, sehingga invarian K2 tetap berlaku, tetapi belum satu tabel.

---

## 4. Yang sengaja **tidak** diputuskan di dokumen ini

Semua fitur gamifikasi dan pendukung sudah diputuskan di K11.

---

## 5. Risiko yang sudah disadari

- **Kewajiban ortu tumbuh tanpa disadari** lewat bunga dan kenaikan harga emas. Mitigasi: K1 (kewajiban terlihat) + plafon bunga (sudah ada, ≤ 2000 bps).
- **Setiap kebiasaan punya harga** bila semua misi dibayar. Keputusan K4 menyerahkannya ke keluarga; aplikasi cukup memungkinkan misi 0 ⚡, tanpa memaksa.
- **Konsep keuangan terlalu abstrak untuk anak kecil.** Tidak ditangani lewat usia (K8); bergantung pada ortu yang menyalakan fitur.

---

## 6. Pertanyaan terbuka

1. ~~**Alur persetujuan ortu.**~~ Diputuskan di K5.
2. ~~**Bonus check-in harian.**~~ Diputuskan di K6.
3. ~~**Emas.**~~ Diputuskan di K7, termasuk detail batas, harga basi, dan frekuensi.
4. ~~**Fitur menurut usia.**~~ Diputuskan di K8: tidak diperlukan.
5. ~~**Cair ke uang nyata.**~~ Diputuskan di K9, termasuk alasan penolakan dan kedaluwarsa.
6. ~~**Migrasi data.**~~ Diputuskan di Fase 2 (migrasi `20261219110000`): saldo target yang belum selesai dipindahkan dari dompet ke kantong target apa adanya, sehingga angka di kartu target anak tidak berubah. Sisa HP di target yang sudah selesai kembali ke dompet. Bila target memegang lebih dari buku besar (dompet jadi negatif), selisihnya ditambahkan sebagai penyesuaian. Keduanya dicatat di `accounting_repairs`.
7. ~~**Posisi fitur gamifikasi.**~~ Diputuskan di K11.
8. ~~**Harga target dalam rupiah atau ⚡?**~~ Diputuskan di K10: tetap ⚡.
