// Pengujian API otomatis (Jest + Supertest). Memakai database di memori dan folder upload sementara,
// sehingga data asli tidak tersentuh.   Jalankan:  npm run test:e2e
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import * as request from 'supertest';

const uploadDir = mkdtempSync(join(tmpdir(), 'tougar-test-'));
process.env.DB_TYPE = 'sqljs';
process.env.DB_FILE = ':memory:';
process.env.JWT_SECRET = 'rahasia-untuk-pengujian';
process.env.UPLOAD_DIR = uploadDir;

import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

describe('TOUGAR REST API', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  const stamp = Date.now().toString(36);
  const akunA = { name: 'Uji A', username: `uji_a_${stamp}`, email: `a_${stamp}@uji.test`, password: 'rahasia123' };
  const akunB = { name: 'Uji B', username: `uji_b_${stamp}`, email: `b_${stamp}@uji.test`, password: 'rahasia123' };
  let tokenA: string, tokenB: string, destId: number, ulasanId: number;
  const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    setupApp(app);
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
    rmSync(uploadDir, { recursive: true, force: true });
  });

  describe('Auth', () => {
    it('register -> 201, password tidak dikembalikan', async () => {
      const r = await http.post('/api/auth/register').send(akunA).expect(201);
      expect(r.body.user).toEqual({ id: expect.any(Number), name: akunA.name, username: akunA.username, email: akunA.email });
      await http.post('/api/auth/register').send(akunB).expect(201);
    });
    it('register email dobel -> 409', async () => {
      const r = await http.post('/api/auth/register').send({ ...akunA, username: 'lain_' + stamp }).expect(409);
      expect(r.body.message).toMatch(/sudah terdaftar/);
    });
    it('register data tidak valid -> 422 dengan errors per field', async () => {
      const r = await http.post('/api/auth/register').send({ name: '', username: 'a', email: 'x', password: '1' }).expect(422);
      expect(Object.keys(r.body.errors)).toEqual(expect.arrayContaining(['name', 'username', 'email', 'password']));
    });
    it('login salah -> 401', async () => {
      const r = await http.post('/api/auth/login').send({ email: akunA.email, password: 'salahsalah' }).expect(401);
      expect(r.body.message).toMatch(/salah/);
    });
    it('login benar -> 200 + token JWT', async () => {
      const a = await http.post('/api/auth/login').send({ email: akunA.email, password: akunA.password }).expect(200);
      expect(a.body.token_type).toBe('Bearer');
      expect(a.body.access_token.split('.')).toHaveLength(3);
      tokenA = a.body.access_token;
      tokenB = (await http.post('/api/auth/login').send({ email: akunB.email, password: akunB.password })).body.access_token;
    });
    it('route terproteksi tanpa / dengan token palsu -> 401', async () => {
      await http.get('/api/auth/me').expect(401);
      await http.get('/api/auth/me').set(bearer('999|tokenpalsu')).expect(401);
    });
    it('GET /auth/me dengan token -> data user', async () => {
      const r = await http.get('/api/auth/me').set(bearer(tokenA)).expect(200);
      expect(r.body.email).toBe(akunA.email);
      expect(r.body.password).toBeUndefined();
    });
  });

  describe('Destinasi (CRUD + upload)', () => {
    it('tambah tanpa login -> 401', async () => {
      await http.post('/api/destinasi').field('nama', 'x').expect(401);
    });
    it('tambah tanpa gambar -> 422', async () => {
      const r = await http.post('/api/destinasi').set(bearer(tokenA))
        .field('nama', 'Pantai Uji').field('lokasi', 'Garut').field('deskripsi', 'Deskripsi cukup panjang').field('harga_tiket', '1000')
        .expect(422);
      expect(r.body.errors.gambar[0]).toMatch(/wajib/);
    });
    it('field kosong -> 422 per field', async () => {
      const r = await http.post('/api/destinasi').set(bearer(tokenA))
        .field('nama', 'Hanya Nama').field('lokasi', '').field('deskripsi', '').field('harga_tiket', '')
        .attach('gambar', PNG, 'k.png').expect(422);
      expect(Object.keys(r.body.errors)).toEqual(expect.arrayContaining(['lokasi', 'deskripsi', 'harga_tiket']));
    });
    it('file bukan gambar (diganti nama .png) ditolak', async () => {
      const r = await http.post('/api/destinasi').set(bearer(tokenA))
        .field('nama', 'Pantai Uji').field('lokasi', 'Garut').field('deskripsi', 'Deskripsi cukup panjang').field('harga_tiket', '1000')
        .attach('gambar', Buffer.from('bukan gambar, hanya teks biasa'), { filename: 'palsu.png', contentType: 'image/png' })
        .expect(422);
      expect(r.body.errors.gambar[0]).toMatch(/JPG/);
    });
    it('gambar > 2 MB ditolak', async () => {
      const besar = Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024, 1)]);
      const r = await http.post('/api/destinasi').set(bearer(tokenA))
        .field('nama', 'Pantai Uji').field('lokasi', 'Garut').field('deskripsi', 'Deskripsi cukup panjang').field('harga_tiket', '1000')
        .attach('gambar', besar, 'besar.png').expect(422);
      expect(r.body.errors.gambar[0]).toMatch(/2 MB/);
    });
    it('tambah lengkap (gambar + brosur PDF) -> 201, path file tidak bocor', async () => {
      const r = await http.post('/api/destinasi').set(bearer(tokenA))
        .field('nama', 'Pantai Uji Coba').field('lokasi', 'Garut Selatan').field('deskripsi', 'Deskripsi pantai uji coba.').field('harga_tiket', '15000')
        .attach('gambar', PNG, 'g.png').attach('brosur', PDF, 'b.pdf').expect(201);
      destId = r.body.id;
      expect(r.body.gambar_url).toMatch(new RegExp(`/api/destinasi/${destId}/gambar$`));
      expect(r.body.brosur_url).toBeTruthy();
      expect(r.body.gambar).toBeUndefined();
      expect(r.body.harga_tiket).toBe(15000);
    });
    it('gambar & brosur dapat dibuka publik dengan tipe yang benar', async () => {
      const g = await http.get(`/api/destinasi/${destId}/gambar`).expect(200);
      expect(g.headers['content-type']).toMatch(/image\/png/);
      const b = await http.get(`/api/destinasi/${destId}/brosur`).expect(200);
      expect(b.headers['content-type']).toMatch(/pdf/);
    });
    it('daftar publik memuat ulasans_count & ulasans_avg_rating', async () => {
      const r = await http.get('/api/destinasi').expect(200);
      const d = r.body.find((x: any) => x.id === destId);
      expect(d.ulasans_count).toBe(0);
      expect(d.ulasans_avg_rating).toBeNull();
    });
    it('detail destinasi 404 jika tidak ada', async () => {
      await http.get('/api/destinasi/99999').expect(404);
      await http.get('/api/destinasi/abc').expect(404);
    });
    it('non-pemilik: PATCH & DELETE -> 403', async () => {
      await http.patch(`/api/destinasi/${destId}`).set(bearer(tokenB)).send({ nama: 'Bobol' }).expect(403);
      await http.delete(`/api/destinasi/${destId}`).set(bearer(tokenB)).expect(403);
    });
    it('pemilik: edit via POST + _method=PATCH, hapus brosur, ganti gambar', async () => {
      const r = await http.post(`/api/destinasi/${destId}`).set(bearer(tokenA))
        .field('_method', 'PATCH').field('nama', 'Pantai Uji Coba Baru').field('harga_tiket', '20000').field('hapus_brosur', '1')
        .attach('gambar', PNG, 'baru.png').expect(200);
      expect(r.body.nama).toBe('Pantai Uji Coba Baru');
      expect(r.body.harga_tiket).toBe(20000);
      expect(r.body.brosur_url).toBeNull();
      await http.get(`/api/destinasi/${destId}/brosur`).expect(404);
    });
    it('pemilik: PATCH JSON tanpa file', async () => {
      const r = await http.patch(`/api/destinasi/${destId}`).set(bearer(tokenA)).send({ lokasi: 'Cilauteureun' }).expect(200);
      expect(r.body.lokasi).toBe('Cilauteureun');
    });
  });

  describe('Ulasan (relasi 1-N dengan destinasi)', () => {
    it('tambah ulasan tanpa rating -> 422', async () => {
      await http.post(`/api/destinasi/${destId}/ulasan`).set(bearer(tokenA)).send({ komentar: 'Bagus sekali' }).expect(422);
    });
    it('tambah ulasan ke destinasi yang tidak ada -> 404', async () => {
      await http.post('/api/destinasi/99999/ulasan').set(bearer(tokenA)).send({ rating: 4, komentar: 'Bagus sekali' }).expect(404);
    });
    it('A menulis ulasan -> 201; ulasan kedua dari A -> 409', async () => {
      const r = await http.post(`/api/destinasi/${destId}/ulasan`).set(bearer(tokenA)).send({ rating: 4, komentar: 'Bagus sekali' }).expect(201);
      ulasanId = r.body.id;
      await http.post(`/api/destinasi/${destId}/ulasan`).set(bearer(tokenA)).send({ rating: 5, komentar: 'Mau ulasan lagi' }).expect(409);
    });
    it('B menulis ulasan di destinasi yang sama', async () => {
      await http.post(`/api/destinasi/${destId}/ulasan`).set(bearer(tokenB)).send({ rating: 2, komentar: 'Kurang bersih' }).expect(201);
      const r = await http.get(`/api/destinasi/${destId}/ulasan`).expect(200);
      expect(r.body).toHaveLength(2);
      expect(r.body[0].user).toEqual({ id: expect.any(Number), name: expect.any(String) });
      expect(r.body[0].user.email).toBeUndefined();
    });
    it('detail destinasi memuat ulasan; daftar memuat count & rata-rata', async () => {
      const det = await http.get(`/api/destinasi/${destId}`).expect(200);
      expect(det.body.ulasans).toHaveLength(2);
      const list = await http.get('/api/destinasi').expect(200);
      const d = list.body.find((x: any) => x.id === destId);
      expect(d.ulasans_count).toBe(2);
      expect(d.ulasans_avg_rating).toBe(3);
    });
    it('B tidak boleh mengubah/menghapus ulasan A -> 403', async () => {
      await http.patch(`/api/ulasan/${ulasanId}`).set(bearer(tokenB)).send({ rating: 1 }).expect(403);
      await http.delete(`/api/ulasan/${ulasanId}`).set(bearer(tokenB)).expect(403);
    });
    it('A mengubah ulasannya (rating 5)', async () => {
      const r = await http.patch(`/api/ulasan/${ulasanId}`).set(bearer(tokenA)).send({ rating: 5, komentar: 'Sudah diperbarui' }).expect(200);
      expect(r.body.rating).toBe(5);
      const one = await http.get(`/api/ulasan/${ulasanId}`).expect(200);
      expect(one.body.komentar).toBe('Sudah diperbarui');
    });
    it('rating di luar 1-5 -> 422', async () => {
      await http.patch(`/api/ulasan/${ulasanId}`).set(bearer(tokenA)).send({ rating: 9 }).expect(422);
    });
  });

  describe('Logout & hapus', () => {
    it('logout mencabut token: token lama -> 401', async () => {
      await http.post('/api/auth/logout').set(bearer(tokenB)).expect(200);
      await http.get('/api/auth/me').set(bearer(tokenB)).expect(401);
    });
    it('hapus destinasi -> ulasan ikut hilang, file 404', async () => {
      await http.delete(`/api/destinasi/${destId}`).set(bearer(tokenA)).expect(200);
      await http.get(`/api/destinasi/${destId}`).expect(404);
      await http.get(`/api/ulasan/${ulasanId}`).expect(404);
      await http.get(`/api/destinasi/${destId}/gambar`).expect(404);
    });
  });
});
