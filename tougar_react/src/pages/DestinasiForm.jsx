import { useEffect, useState } from 'react'
import { Link, navigate, useParams } from '../router.jsx'
import { destinasiApi } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/Toast.jsx'
import { cekBrosur, cekGambar } from '../utils.js'

// Dipakai untuk dua halaman: /destinasi/baru (tambah) dan /destinasi/:id/edit (ubah)
export default function DestinasiForm() {
  const { id } = useParams()
  const edit = !!id
  const { user } = useAuth()
  const toast = useToast()

  const [form, setForm] = useState({ nama: '', lokasi: '', deskripsi: '', harga_tiket: '' })
  const [gambar, setGambar] = useState(null)
  const [brosur, setBrosur] = useState(null)
  const [hapusBrosur, setHapusBrosur] = useState(false)
  const [current, setCurrent] = useState(null) // data lama saat edit
  const [preview, setPreview] = useState(null)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(edit)
  const [busy, setBusy] = useState(false)

  // Mode edit: ambil data lama
  useEffect(() => {
    if (!edit) return
    destinasiApi.show(id)
      .then((d) => {
        if (d.user_id !== user.id) { setError('Anda tidak memiliki izin untuk mengubah destinasi ini.'); return }
        setCurrent(d)
        setForm({ nama: d.nama, lokasi: d.lokasi, deskripsi: d.deskripsi, harga_tiket: String(d.harga_tiket) })
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [edit, id, user.id])

  // Pratinjau gambar yang baru dipilih
  useEffect(() => {
    if (!gambar) { setPreview(null); return }
    const url = URL.createObjectURL(gambar)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [gambar])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  function pilihFile(kind, file) {
    const msg = kind === 'gambar' ? cekGambar(file) : cekBrosur(file)
    setErrors((er) => ({ ...er, [kind]: msg ? [msg] : undefined }))
    if (kind === 'gambar') setGambar(msg ? null : file)
    else setBrosur(msg ? null : file)
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!edit && !gambar) { setErrors({ ...errors, gambar: ['Gambar destinasi wajib diunggah.'] }); return }

    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, v))
    if (gambar) fd.append('gambar', gambar)
    if (brosur) fd.append('brosur', brosur)
    if (edit && hapusBrosur && !brosur) fd.append('hapus_brosur', '1')

    setBusy(true); setErrors({})
    try {
      const saved = edit ? await destinasiApi.update(id, fd) : await destinasiApi.create(fd)
      toast(edit ? 'Destinasi berhasil diperbarui.' : 'Destinasi berhasil ditambahkan.')
      navigate(`/destinasi/${saved.id}`)
    } catch (err) {
      setError(err.message)       // contoh: "The nama field is required."
      setErrors(err.errors || {}) // pesan 422 per field
      setBusy(false)
    }
  }

  if (loading) return <p className="state">Memuat data…</p>
  if (edit && !current) return <div className="state"><div className="alert">{error}</div><Link to="/destinasi" className="btn">Kembali</Link></div>

  const err = (k) => errors[k] && <small className="field-error">{errors[k][0]}</small>

  return (
    <div className="card narrow wide">
      <h1>{edit ? 'Edit Destinasi' : 'Tambah Destinasi'}</h1>
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={submit} noValidate>
        <label>Nama destinasi
          <input name="nama" value={form.nama} onChange={set('nama')} maxLength={150} />{err('nama')}
        </label>
        <label>Lokasi
          <input name="lokasi" value={form.lokasi} onChange={set('lokasi')} maxLength={150} />{err('lokasi')}
        </label>
        <label>Deskripsi (min. 10 karakter)
          <textarea name="deskripsi" rows="5" value={form.deskripsi} onChange={set('deskripsi')} />{err('deskripsi')}
        </label>
        <label>Harga tiket (Rp)
          <input name="harga_tiket" type="number" min="0" value={form.harga_tiket} onChange={set('harga_tiket')} />{err('harga_tiket')}
        </label>

        <label>Gambar {edit ? '(kosongkan jika tidak diganti)' : '(wajib)'} — JPG/PNG/WEBP, maks. 2 MB
          <input name="gambar" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pilihFile('gambar', e.target.files[0])} />
          {err('gambar')}
        </label>
        {(preview || current?.gambar_url) && (
          <img className="preview" src={preview || current.gambar_url} alt="Pratinjau gambar" />
        )}

        <label>Brosur PDF (opsional) — maks. 5 MB
          <input name="brosur" type="file" accept="application/pdf" onChange={(e) => pilihFile('brosur', e.target.files[0])} />
          {err('brosur')}
        </label>
        {edit && current?.brosur_url && (
          <p className="muted">
            Brosur saat ini: <a href={current.brosur_url} target="_blank" rel="noreferrer">buka</a>{' '}
            <label className="check inline"><input type="checkbox" checked={hapusBrosur} onChange={(e) => setHapusBrosur(e.target.checked)} /> hapus brosur</label>
          </p>
        )}

        <div className="actions">
          <button className="btn" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
          <Link to={edit ? `/destinasi/${id}` : '/destinasi'} className="btn btn-outline">Batal</Link>
        </div>
      </form>
    </div>
  )
}
