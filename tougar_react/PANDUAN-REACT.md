# Panduan Aplikasi React TOUGAR

Aplikasi ReactJS (Vite) dari Modul 12. Di tugas ini ia dipakai sebagai alat uji untuk REST API NestJS (`../tougar-nest`). Kode React hanya disesuaikan pada alamat API (`.env`) dan teks pesan; seluruh fitur tetap sama karena API NestJS memakai bentuk request/respons yang sama dengan API Modul 11.

## Menjalankan

1. Jalankan backend lebih dulu (lihat `../tougar-nest/PANDUAN-NESTJS.md`), pastikan http://127.0.0.1:3000/api/destinasi menampilkan JSON.
2. Di folder ini:
```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env   (isi: VITE_API_URL=http://127.0.0.1:3000/api)
npm run dev              # http://127.0.0.1:5173
```
3. Buka http://127.0.0.1:5173, pilih **Daftar**, buat akun, lalu pakai aplikasi.

## Halaman

| Halaman | Memanggil |
|---|---|
| `/login`, `/register` | `POST /auth/login`, `POST /auth/register` |
| `/destinasi` | `GET /destinasi` (kartu, pencarian, filter "milik saya", hapus) |
| `/destinasi/:id` | `GET /destinasi/:id` |
| `/destinasi/baru`, `/destinasi/:id/edit` | `POST /destinasi`, `POST /destinasi/:id` + `_method=PATCH` (upload gambar & brosur) |
| `/destinasi/:id/ulasan` | `GET/POST /destinasi/:id/ulasan`, `PATCH/DELETE /ulasan/:id` |

Token JWT disimpan di `localStorage` (`tougar_token`) dan dikirim sebagai `Authorization: Bearer ...`. Halaman data dibungkus `ProtectedRoute`: tanpa token diarahkan ke `/login`.

## Uji manual (untuk laporan)

Buka F12 -> tab Network (status request) dan Application -> Local Storage (token).

| No | Skenario | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| 1 | Protected route | Tanpa login buka `/destinasi` | Diarahkan ke `/login` |
| 2 | Login salah | Password salah | "Email atau password salah" (401), tidak ada token |
| 3 | Register | Isi form Daftar | Masuk ke `/destinasi`, token muncul di Local Storage |
| 4 | Sesi bertahan | Tekan F5 | Tetap login (`GET /auth/me` = 200) |
| 5 | Validasi klien | Tambah destinasi tanpa gambar | "Gambar destinasi wajib diunggah." |
| 6 | Ukuran file | Pilih gambar > 2 MB | "Ukuran gambar maksimal 2 MB." |
| 7 | Validasi server | Isi nama saja, kirim | 422, pesan merah di tiap field kosong |
| 8 | Create + upload | Isi lengkap + gambar + PDF | Redirect ke detail, gambar tampil, brosur terbuka |
| 9 | Read | Buka `/destinasi` | Kartu tampil, pencarian dan filter bekerja |
| 10 | Update | Edit nama/harga, ganti gambar, centang hapus brosur | Perubahan tersimpan |
| 11 | Relasi | Buka Ulasan, rating 4 + komentar | Ulasan muncul; rating di Daftar berubah |
| 12 | Update ulasan | Edit jadi 5 bintang | Rata-rata menjadi 5.0 |
| 13 | Hak akses | Login akun lain | Tombol Edit/Hapus destinasi orang lain tidak ada; URL `/edit` ditolak |
| 14 | Delete | Hapus destinasi | Hilang dari daftar; ulasan dan file ikut terhapus |
| 15 | Logout | Klik Logout | Token terhapus; token lama ditolak 401 |
| 16 | Token palsu | Ubah isi `tougar_token`, refresh | Kembali ke `/login` |

## Uji otomatis (browser sungguhan)

`e2e/browser-test.mjs` menjalankan 31 skenario di Chromium dengan dua akun (mencakup tabel di atas, ditambah: brosur PDF bisa dibuka, PATCH/DELETE non-pemilik ditolak 403, token lama ditolak 401 setelah logout, file 404 setelah destinasi dihapus, tidak ada error console). Backend dan React harus sedang jalan:

```bash
npx playwright install chromium     # sekali saja
npm run test:e2e
```
Hasil ditulis ke `e2e/hasil/hasil-uji.txt` dan tangkapan layar ke `e2e/hasil/`.
