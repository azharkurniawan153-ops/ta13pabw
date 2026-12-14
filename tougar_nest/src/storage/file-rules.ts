// Aturan file upload (sama dengan Modul 11):
//   gambar : JPG/JPEG/PNG/WEBP, maksimal 2 MB, wajib saat tambah
//   brosur : PDF, maksimal 5 MB, opsional
// Jenis file dibaca dari isi (magic bytes), bukan dari nama/Content-Type kiriman client,
// sehingga file .exe yang diganti namanya menjadi .png tetap ditolak.

export type FileKind = 'jpg' | 'png' | 'webp' | 'pdf';

export const MAX_GAMBAR = 2 * 1024 * 1024;
export const MAX_BROSUR = 5 * 1024 * 1024;

export function detectKind(buf: Buffer): FileKind | null {
  if (buf.length < 12) return buf.subarray(0, 4).toString('latin1') === '%PDF' ? 'pdf' : null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (buf.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  return null;
}

// Kembalikan { error } jika tidak lolos, atau { kind } jika lolos
export function checkGambar(file: Express.Multer.File): { error?: string; kind?: FileKind } {
  const kind = detectKind(file.buffer);
  if (!kind || kind === 'pdf') return { error: 'Gambar harus berformat JPG, JPEG, PNG, atau WEBP.' };
  if (file.size > MAX_GAMBAR) return { error: 'Ukuran gambar maksimal 2 MB.' };
  return { kind };
}

export function checkBrosur(file: Express.Multer.File): { error?: string; kind?: FileKind } {
  if (detectKind(file.buffer) !== 'pdf') return { error: 'Brosur harus berformat PDF.' };
  if (file.size > MAX_BROSUR) return { error: 'Ukuran brosur maksimal 5 MB.' };
  return { kind: 'pdf' };
}
