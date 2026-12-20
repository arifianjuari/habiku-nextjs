/**
 * Galat saat memuat daftar profil anak.
 *
 * Dilempar, bukan diubah jadi daftar kosong: daftar kosong tampil sebagai
 * "Belum ada anak terdaftar", yang membuat ortu mengira data anaknya hilang.
 * React Query menandai query gagal, dan app/parent/error.tsx menangkap galat
 * dari server component.
 */
export function childListError(cause: { message?: string; code?: string }): Error {
  console.error("[child_profiles] gagal memuat daftar anak", cause);
  return new Error(`Gagal memuat daftar anak${cause.code ? ` (${cause.code})` : ""}`, {
    cause,
  });
}
