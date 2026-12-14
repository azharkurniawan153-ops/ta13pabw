# Panduan Backend NestJS TOUGAR

## 1. Menjalankan

Prasyarat: Node.js 20 atau lebih baru (`node -v`). Tidak perlu database terpasang, bawaannya SQLite.

```bash
cd tougar-nest
npm install
cp .env.example .env          # Windows: copy .env.example .env
# buka .env, ganti JWT_SECRET dengan teks acak panjang
npm run start:dev             # server hidup di http://127.0.0.1:3000/api
```

Cek cepat: buka http://127.0.0.1:3000/api/destinasi, harus tampil `[]`.
Tabel dibuat otomatis saat server pertama kali jalan (TypeORM `synchronize: true`). Database ada di `data/tougar.sqlite`, file upload di `uploads/`.

Memakai MySQL (XAMPP): buat database kosong `tougar_nest`, lalu di `.env` ubah `DB_TYPE=mysql` dan isi `DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_DATABASE` (contoh ada di `.env.example`).

## 2. Struktur

```
src/
├── main.ts, setup.ts            titik masuk, prefix /api, CORS, ValidationPipe
├── app.module.ts                koneksi database + gabungan modul
├── auth/                        register, login, me, logout, JwtAuthGuard, tabel revoked_tokens
├── destinasi/                   entity, DTO, service, controller (CRUD + upload)
├── ulasan/                      entity, DTO, service, controller (CRUD)
├── users/user.entity.ts         tabel users
├── storage/                     simpan/hapus file + aturan validasi file
└── common/                      format error 422, decorator @CurrentUser
test/api.e2e-spec.ts             pengujian API otomatis (Jest + Supertest)
```

## 3. Tabel dan relasi

```
users (id, name, username*, email*, password[hash])
  │ 1
  ├──< N destinasis (id, user_id→users, nama, lokasi, deskripsi, harga_tiket, gambar, brosur)
  │                    │ 1
  └──< N ulasans ──────┴< N   (id, destinasi_id→destinasis, user_id→users, rating 1-5, komentar)
       unik: (destinasi_id, user_id)  -> satu pengguna satu ulasan per destinasi
```
`revoked_tokens(jti)` mencatat token yang sudah logout.
Hapus destinasi -> ulasannya ikut terhapus (`onDelete: CASCADE`) dan file gambar/brosur dihapus dari disk.

## 4. Daftar endpoint

| Method | URL | Token | Keterangan |
|---|---|---|---|
| POST | `/api/auth/register` | - | name, username, email, password (min 8). 409 jika email/username dipakai |
| POST | `/api/auth/login` | - | email, password -> `access_token` JWT |
| GET | `/api/auth/me` | ya | data pengguna login |
| POST | `/api/auth/logout` | ya | token dicabut |
| GET | `/api/destinasi` | - | daftar + `ulasans_count`, `ulasans_avg_rating` |
| GET | `/api/destinasi/:id` | - | detail + ulasan + nama penulis |
| POST | `/api/destinasi` | ya | form-data: nama, lokasi, deskripsi, harga_tiket, **gambar** (wajib), brosur (opsional) |
| PATCH | `/api/destinasi/:id` | pemilik | ubah data (JSON atau form-data) |
| POST | `/api/destinasi/:id` + `_method=PATCH` | pemilik | ubah data disertai file (dipakai React) |
| DELETE | `/api/destinasi/:id` | pemilik | hapus destinasi, ulasan, dan file |
| GET | `/api/destinasi/:id/gambar` , `/brosur` | - | membuka file |
| GET | `/api/destinasi/:id/ulasan` | - | ulasan sebuah destinasi |
| POST | `/api/destinasi/:id/ulasan` | ya | rating 1-5, komentar. 409 jika sudah pernah mengulas |
| GET | `/api/ulasan/:id` | - | satu ulasan |
| PATCH / DELETE | `/api/ulasan/:id` | pemilik | ubah / hapus ulasan |

Kode status: 200/201 sukses, 401 token salah, 403 bukan pemilik, 404 tidak ada, 409 duplikat, 422 validasi gagal (`{ "message": "...", "errors": { "field": ["pesan"] } }`).

## 5. Cara kerja bagian utama

**Login JWT** (`auth/auth.service.ts`): password dibandingkan dengan hash bcrypt; jika cocok, server membuat JWT berisi id pengguna (`sub`) dan id unik token (`jti`), ditandatangani `JWT_SECRET`, berlaku `JWT_EXPIRES_IN` detik. `JwtAuthGuard` membaca header `Authorization: Bearer <token>`, memeriksa tanda tangan, masa berlaku, dan apakah `jti` sudah dicabut (logout), lalu menaruh data pengguna di `req.user`. Route yang wajib login diberi `@UseGuards(JwtAuthGuard)`.

**Upload file** (`destinasi.controller.ts`, `storage/`): `FileFieldsInterceptor` (Multer) menerima field `gambar` dan `brosur`. File diperiksa dulu: jenis dibaca dari isi file (bukan dari nama), ukuran dibatasi 2 MB / 5 MB. Jika lolos, file disimpan dengan nama acak (UUID) di `uploads/destinasi/...`, dan hanya path-nya yang disimpan di database. Client menerima `gambar_url` / `brosur_url`, bukan path server.

**Kepemilikan**: ubah/hapus destinasi dan ulasan membandingkan `user_id` data dengan id pengguna di token; beda -> 403.

## 6. Pengujian

API (otomatis, database di memori):
```bash
npm run test:e2e
```
Aplikasi React Modul 12 sebagai penguji dari sisi pengguna: jalankan backend dan React, buka http://127.0.0.1:5173, lalu ikuti tabel uji manual di `../tougar-react/PANDUAN-REACT.md`, atau jalankan 31 skenario otomatis browser:
```bash
cd ../tougar-react
npx playwright install chromium     # sekali saja
npm run test:e2e
```
Hasil dan tangkapan layar tersimpan di `tougar-react/e2e/hasil/` (jadikan lampiran laporan).

## 7. Masalah yang sering muncul

| Gejala | Solusi |
|---|---|
| `JWT_SECRET belum diisi` | Salin `.env.example` menjadi `.env`, isi `JWT_SECRET` |
| React: "Tidak dapat terhubung ke server" | Backend belum jalan, atau `VITE_API_URL` di `tougar-react/.env` salah. Restart `npm run dev` setelah mengubah `.env` |
| CORS error | Buka React lewat `127.0.0.1:5173` atau `localhost:5173`, atau tambahkan origin lain di `FRONTEND_URL` (`.env` backend) lalu restart backend |
| `EADDRINUSE :::3000` | Port 3000 dipakai program lain. Ubah `PORT` di `.env` dan `VITE_API_URL` di React |
| Gambar > 2 MB / bukan gambar ditolak | Memang aturan tugas (422) |
| Ingin mengosongkan data | Hentikan server, hapus folder `data/` dan `uploads/`, jalankan lagi |
