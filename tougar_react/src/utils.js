export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
export const tanggal = (s) => (s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

// Batas sama dengan aturan validasi di backend NestJS (src/storage/file-rules.ts)
export const MAX_GAMBAR = 2 * 1024 * 1024
export const MAX_BROSUR = 5 * 1024 * 1024
export const TIPE_GAMBAR = ['image/jpeg', 'image/png', 'image/webp']

export function cekGambar(file) {
  if (!file) return null
  if (!TIPE_GAMBAR.includes(file.type)) return 'Gambar harus berformat JPG, JPEG, PNG, atau WEBP.'
  if (file.size > MAX_GAMBAR) return 'Ukuran gambar maksimal 2 MB.'
  return null
}
export function cekBrosur(file) {
  if (!file) return null
  if (file.type !== 'application/pdf') return 'Brosur harus berformat PDF.'
  if (file.size > MAX_BROSUR) return 'Ukuran brosur maksimal 5 MB.'
  return null
}
