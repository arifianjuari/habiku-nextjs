-- Jenis mutasi keluar baru: ortu membelikan sesuatu dari energi anak.
-- Dipisah dari migrasi pemakainya: nilai enum baru tidak bisa dipakai
-- di transaksi yang sama dengan `alter type ... add value`.
alter type public.ledger_type add value if not exists 'purchase_spend';
