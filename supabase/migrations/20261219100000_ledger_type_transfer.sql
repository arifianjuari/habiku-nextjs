-- Konsep v2 · Fase 2 (K2): jenis mutasi "pindah" antar tempat di buku besar.
-- Dipisah dari migrasi utama karena nilai enum baru belum bisa dipakai
-- di transaksi yang sama dengan `alter type ... add value`.

alter type public.ledger_type add value if not exists 'transfer';
