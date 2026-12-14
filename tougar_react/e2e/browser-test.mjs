// Pengujian otomatis di browser (Chromium) untuk aplikasi TOUGAR React.
// Prasyarat: backend NestJS jalan di :3000 (npm run start:dev) dan React di :5173 (npm run dev).
// Jalankan:  npx playwright install chromium   (sekali saja)
//            npm run test:e2e
// Hasil: ringkasan PASS/FAIL di terminal + tangkapan layar di e2e/hasil/
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173'
const API = process.env.API_URL || 'http://127.0.0.1:3000/api'
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'hasil')
fs.mkdirSync(OUT, { recursive: true })

// ---- berkas uji dibuat di memori (tidak perlu fixture) ----
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')
const file = (name, mimeType, buffer) => ({ name, mimeType, buffer })

let pass = 0, fail = 0
const results = []
async function test(name, fn) {
  try { await fn(); pass++; results.push(['PASS', name]); console.log('  PASS', name) }
  catch (e) { fail++; results.push(['FAIL', name]); console.log('  FAIL', name, '\n       ', String(e.message).split('\n')[0]) }
}
const ok = (cond, msg) => { if (!cond) throw new Error(msg) }

const stamp = Date.now().toString(36)
const userA = { name: 'Penguji Satu', username: `penguji_${stamp}`, email: `a_${stamp}@uji.test`, password: 'rahasia123' }
const userB = { name: 'Penguji Dua', username: `penguji2_${stamp}`, email: `b_${stamp}@uji.test`, password: 'rahasia123' }

const browser = await chromium.launch()
const consoleErrors = []

async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => consoleErrors.push(e.message))
  page.on('console', (m) => {
    // respons 4xx yang memang diuji (401/403/422) otomatis tercatat browser; bukan bug aplikasi
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text())
  })
  page.on('dialog', (d) => d.accept()) // window.confirm -> OK
  return page
}
const shot = (page, n) => page.screenshot({ path: path.join(OUT, n + '.png') })
const token = (page) => page.evaluate(() => localStorage.getItem('tougar_token'))
const alertText = (page) => page.getByRole('alert').first().innerText()

async function register(page, u) {
  await page.goto(BASE + '/register')
  await page.fill('input[name=name]', u.name)
  await page.fill('input[name=username]', u.username)
  await page.fill('input[name=email]', u.email)
  await page.fill('input[name=password]', u.password)
  await page.getByRole('button', { name: 'Daftar' }).click()
  await page.waitForURL('**/destinasi')
}
async function login(page, u) {
  await page.goto(BASE + '/login')
  await page.fill('input[name=email]', u.email)
  await page.fill('input[name=password]', u.password)
  await page.getByRole('button', { name: 'Login' }).click()
}

const A = await newPage()
const B = await newPage()
let destId, destUrl

console.log('\n== 1. Protected route & login token ==')
await test('Halaman terproteksi tanpa login diarahkan ke /login', async () => {
  await A.goto(BASE + '/destinasi')
  await A.waitForURL('**/login')
  await shot(A, '01-login')
})
await test('Login dengan password salah ditolak (401) dan tidak ada token', async () => {
  await register(B, userB) // userB dipakai nanti; sekaligus memastikan email A belum ada
  await A.goto(BASE + '/login')
  await A.fill('input[name=email]', userB.email)
  await A.fill('input[name=password]', 'salahsalah')
  await A.getByRole('button', { name: 'Login' }).click()
  await A.getByRole('alert').waitFor()
  ok(/salah/i.test(await alertText(A)), 'pesan error tidak sesuai: ' + await alertText(A))
  ok((await token(A)) === null, 'token tidak boleh tersimpan')
})
await test('Registrasi: akun baru langsung login, token tersimpan, nama tampil di navbar', async () => {
  await register(A, userA)
  ok(!!(await token(A)), 'token kosong')
  await A.getByText(`Halo, ${userA.name}`).waitFor()
})
await test('Registrasi dengan email yang sudah ada -> 409', async () => {
  const P = await newPage()
  await P.goto(BASE + '/register')
  await P.fill('input[name=name]', 'Dobel')
  await P.fill('input[name=username]', 'dobel_' + stamp)
  await P.fill('input[name=email]', userA.email)
  await P.fill('input[name=password]', 'rahasia123')
  await P.getByRole('button', { name: 'Daftar' }).click()
  await P.getByRole('alert').waitFor()
  ok(/sudah terdaftar/i.test(await alertText(P)), await alertText(P))
  await P.context().close()
})
await test('Sudah login: membuka /login dialihkan ke /destinasi', async () => {
  await A.goto(BASE + '/login')
  await A.waitForURL('**/destinasi')
})
await test('Refresh halaman: sesi bertahan lewat token tersimpan (GET /auth/me)', async () => {
  await A.reload()
  await A.getByText(`Halo, ${userA.name}`).waitFor()
})

console.log('\n== 2. CRUD Destinasi + upload file ==')
await test('Form tambah: submit tanpa gambar -> pesan wajib', async () => {
  await A.goto(BASE + '/destinasi/baru')
  await A.getByRole('button', { name: 'Simpan' }).click()
  await A.getByText('Gambar destinasi wajib diunggah.').waitFor()
})
await test('Upload gambar > 2 MB ditolak di sisi klien', async () => {
  await A.setInputFiles('input[name=gambar]', file('besar.png', 'image/png', Buffer.alloc(3 * 1024 * 1024, 1)))
  await A.getByText('Ukuran gambar maksimal 2 MB.').waitFor()
})
await test('Upload file bukan gambar ditolak di sisi klien', async () => {
  await A.setInputFiles('input[name=gambar]', file('catatan.txt', 'text/plain', Buffer.from('halo')))
  await A.getByText(/harus berformat JPG/).waitFor()
})
await test('Upload brosur bukan PDF ditolak di sisi klien', async () => {
  await A.setInputFiles('input[name=brosur]', file('x.png', 'image/png', PNG))
  await A.getByText('Brosur harus berformat PDF.').waitFor()
  await A.setInputFiles('input[name=brosur]', []) // kosongkan lagi
})
await test('Validasi server (422): field kosong menampilkan pesan per field', async () => {
  await A.setInputFiles('input[name=gambar]', file('kecil.png', 'image/png', PNG))
  await A.fill('input[name=nama]', 'Hanya Nama')
  await A.getByRole('button', { name: 'Simpan' }).click()
  await A.locator('.field-error').first().waitFor()
  ok((await A.locator('.field-error').count()) >= 3, 'harusnya ada error lokasi, deskripsi, harga_tiket')
  await shot(A, '02-validasi-422')
})
await test('Tambah destinasi lengkap dengan gambar + brosur PDF -> tampil di halaman detail', async () => {
  await A.fill('input[name=nama]', 'Pantai Uji Coba')
  await A.fill('input[name=lokasi]', 'Garut Selatan')
  await A.fill('textarea[name=deskripsi]', 'Deskripsi pantai uji coba yang cukup panjang.')
  await A.fill('input[name=harga_tiket]', '15000')
  await A.setInputFiles('input[name=brosur]', file('brosur.pdf', 'application/pdf', PDF))
  await A.getByRole('button', { name: 'Simpan' }).click()
  await A.waitForURL(/\/destinasi\/\d+$/)
  destUrl = A.url(); destId = destUrl.split('/').pop()
  await A.getByRole('heading', { name: 'Pantai Uji Coba' }).waitFor()
  await A.getByText('Rp 15.000').first().waitFor()
  const w = await A.locator('.detail img').evaluate((i) => i.complete && i.naturalWidth)
  ok(w > 0, 'gambar tidak termuat dari API')
  ok(await A.getByRole('link', { name: /Buka brosur/ }).isVisible(), 'link brosur tidak ada')
  await shot(A, '03-detail')
})
await test('Brosur PDF dapat dibuka dari API (application/pdf)', async () => {
  const href = await A.getByRole('link', { name: /Buka brosur/ }).getAttribute('href')
  const r = await A.request.get(href)
  ok(r.status() === 200 && /pdf/.test(r.headers()['content-type']), `status ${r.status()} ${r.headers()['content-type']}`)
})
await test('Daftar destinasi menampilkan kartu, pencarian & filter "milik saya" bekerja', async () => {
  await A.goto(BASE + '/destinasi')
  await A.locator('[data-testid=destinasi-card]', { hasText: 'Pantai Uji Coba' }).waitFor()
  await A.fill('input[type=search]', 'zzzz-tidak-ada')
  await A.getByText('Belum ada destinasi yang cocok.').waitFor()
  await A.fill('input[type=search]', 'uji coba')
  ok((await A.locator('[data-testid=destinasi-card]').count()) === 1, 'pencarian gagal')
  await A.fill('input[type=search]', '')
  await A.getByLabel('Milik saya saja').check()
  ok((await A.locator('[data-testid=destinasi-card]').count()) === 1, 'filter milik saya gagal')
  await shot(A, '04-daftar')
})
await test('Edit: ubah nama & harga, hapus brosur -> tersimpan (POST + _method=PATCH)', async () => {
  await A.goto(`${BASE}/destinasi/${destId}/edit`)
  await A.locator('input[name=nama]').waitFor()
  ok((await A.inputValue('input[name=nama]')) === 'Pantai Uji Coba', 'data lama tidak terisi')
  await A.fill('input[name=nama]', 'Pantai Uji Coba Baru')
  await A.fill('input[name=harga_tiket]', '20000')
  await A.getByLabel('hapus brosur').check()
  await A.getByRole('button', { name: 'Simpan' }).click()
  await A.waitForURL(destUrl)
  await A.getByRole('heading', { name: 'Pantai Uji Coba Baru' }).waitFor()
  await A.getByText('Rp 20.000').first().waitFor()
  await A.getByText('Tidak ada brosur.').waitFor()
})
await test('Edit: ganti gambar dengan upload baru', async () => {
  await A.goto(`${BASE}/destinasi/${destId}/edit`)
  await A.locator('input[name=nama]').waitFor()
  await A.setInputFiles('input[name=gambar]', file('baru.png', 'image/png', PNG))
  await A.locator('img.preview').waitFor()
  await A.getByRole('button', { name: 'Simpan' }).click()
  await A.waitForURL(destUrl)
})

console.log('\n== 3. Ulasan (relasi destinasi 1-N ulasan) ==')
await test('Tambah ulasan tanpa rating -> error validasi 422', async () => {
  await A.goto(`${BASE}/destinasi/${destId}/ulasan`)
  await A.fill('textarea[name=komentar]', 'Bagus sekali tempatnya')
  await A.getByRole('button', { name: 'Kirim ulasan' }).click()
  await A.locator('.field-error').first().waitFor()
})
await test('Tambah ulasan valid (rating 4) -> muncul, form tulis ulasan hilang', async () => {
  await A.getByRole('radio', { name: '4 bintang' }).click()
  await A.getByRole('button', { name: 'Kirim ulasan' }).click()
  await A.locator('[data-testid=ulasan-item]', { hasText: 'Bagus sekali tempatnya' }).waitFor()
  await A.getByText('Anda sudah mengulas destinasi ini').waitFor()
  await shot(A, '05-ulasan')
})
await test('Edit ulasan (rating 5, komentar baru)', async () => {
  await A.locator('[data-testid=ulasan-item]').getByRole('button', { name: 'Edit' }).click()
  await A.getByRole('radio', { name: '5 bintang' }).click()
  await A.fill('textarea[name=komentar]', 'Komentar sudah diperbarui')
  await A.getByRole('button', { name: 'Simpan perubahan' }).click()
  await A.locator('[data-testid=ulasan-item]', { hasText: 'Komentar sudah diperbarui' }).waitFor()
  await A.getByLabel('Rating 5 dari 5').first().waitFor()
})
await test('Daftar destinasi menampilkan rata-rata rating dari ulasan', async () => {
  await A.goto(BASE + '/destinasi')
  await A.getByText('5.0 (1 ulasan)').waitFor()
})

console.log('\n== 4. Hak akses (pemilik vs pengguna lain) ==')
await test('Pengguna lain tidak melihat tombol Edit/Hapus destinasi orang lain', async () => {
  await B.goto(BASE + '/destinasi')
  const card = B.locator('[data-testid=destinasi-card]', { hasText: 'Pantai Uji Coba Baru' })
  await card.waitFor()
  ok((await card.getByRole('button', { name: 'Hapus' }).count()) === 0, 'tombol Hapus tampil untuk non-pemilik')
  ok((await card.getByRole('link', { name: 'Edit' }).count()) === 0, 'tombol Edit tampil untuk non-pemilik')
})
await test('Pengguna lain membuka URL edit langsung -> ditolak (izin)', async () => {
  await B.goto(`${BASE}/destinasi/${destId}/edit`)
  await B.getByText(/tidak memiliki izin/).waitFor()
})
await test('API menolak PATCH & DELETE dari non-pemilik dengan 403', async () => {
  const t = await token(B)
  const h = { Authorization: `Bearer ${t}`, Accept: 'application/json' }
  const r1 = await B.request.patch(`${API}/destinasi/${destId}`, { headers: h, data: { nama: 'Bobol' } })
  const r2 = await B.request.delete(`${API}/destinasi/${destId}`, { headers: h })
  ok(r1.status() === 403 && r2.status() === 403, `status ${r1.status()}/${r2.status()}`)
})
await test('Pengguna B menulis ulasan di destinasi yang sama (relasi banyak ulasan)', async () => {
  await B.goto(`${BASE}/destinasi/${destId}/ulasan`)
  await B.getByRole('radio', { name: '3 bintang' }).click()
  await B.fill('textarea[name=komentar]', 'Lumayan, ombaknya besar')
  await B.getByRole('button', { name: 'Kirim ulasan' }).click()
  await B.locator('[data-testid=ulasan-item]', { hasText: 'Lumayan' }).waitFor()
  ok((await B.locator('[data-testid=ulasan-item]').count()) === 2, 'harusnya 2 ulasan')
  // B tidak boleh mengedit ulasan A
  const itemA = B.locator('[data-testid=ulasan-item]', { hasText: 'Komentar sudah diperbarui' })
  ok((await itemA.getByRole('button', { name: 'Edit' }).count()) === 0, 'tombol edit ulasan orang lain tampil')
})
await test('Hapus ulasan milik sendiri', async () => {
  await B.locator('[data-testid=ulasan-item]', { hasText: 'Lumayan' }).getByRole('button', { name: 'Hapus' }).click()
  await B.getByText('Lumayan, ombaknya besar').waitFor({ state: 'detached' })
  await B.getByRole('heading', { name: 'Tulis ulasan' }).waitFor()
})

console.log('\n== 5. Sesi: token rusak, redirect balik, logout ==')
await test('Token rusak di localStorage -> sesi dibersihkan, diarahkan ke /login', async () => {
  const P = await newPage()
  await P.goto(BASE + '/login')
  await P.evaluate(() => localStorage.setItem('tougar_token', '999|tokenpalsu'))
  await P.goto(BASE + '/destinasi')
  await P.waitForURL('**/login')
  ok((await token(P)) === null, 'token palsu harus dihapus')
  await P.context().close()
})
await test('Buka halaman terproteksi -> login -> kembali ke halaman semula', async () => {
  const P = await newPage()
  await P.goto(BASE + '/destinasi/baru')
  await P.waitForURL('**/login')
  await login(P, userA)
  await P.waitForURL('**/destinasi/baru')
  await P.context().close()
})
await test('Logout: token dihapus, token lama dicabut di server (401), halaman terkunci lagi', async () => {
  const t = await token(A)
  await A.getByRole('button', { name: 'Logout' }).click()
  await A.waitForURL('**/login')
  ok((await token(A)) === null, 'token masih ada')
  const r = await A.request.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' } })
  ok(r.status() === 401, 'token lama masih valid: ' + r.status())
  await A.goto(BASE + '/destinasi')
  await A.waitForURL('**/login')
})

console.log('\n== 6. Hapus destinasi (beserta file & ulasan) ==')
await test('Hapus destinasi dari daftar -> hilang, file gambar 404', async () => {
  await login(A, userA)
  await A.waitForURL('**/destinasi')
  const gambarUrl = await A.locator('[data-testid=destinasi-card]', { hasText: 'Pantai Uji Coba Baru' }).locator('img').getAttribute('src')
  await A.locator('[data-testid=destinasi-card]', { hasText: 'Pantai Uji Coba Baru' }).getByRole('button', { name: 'Hapus' }).click()
  await A.locator('[data-testid=destinasi-card]', { hasText: 'Pantai Uji Coba Baru' }).waitFor({ state: 'detached' })
  const r = await A.request.get(gambarUrl)
  ok(r.status() === 404, 'status gambar ' + r.status())
})
await test('URL tak dikenal menampilkan halaman 404', async () => {
  await A.goto(BASE + '/tidak-ada')
  await A.getByRole('heading', { name: '404' }).waitFor()
})
await test('Tidak ada error JavaScript di console browser', async () => {
  ok(consoleErrors.length === 0, consoleErrors.join(' | '))
})

await browser.close()
console.log(`\nHasil: ${pass} lulus, ${fail} gagal dari ${pass + fail} skenario.`)
fs.writeFileSync(path.join(OUT, 'hasil-uji.txt'), results.map(([s, n]) => `${s}  ${n}`).join('\n') + `\n\n${pass} lulus, ${fail} gagal\n`)
process.exit(fail ? 1 : 0)
