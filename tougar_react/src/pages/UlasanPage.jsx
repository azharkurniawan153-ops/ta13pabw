import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from '../router.jsx'
import { destinasiApi, ulasanApi } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/Toast.jsx'
import Stars from '../components/Stars.jsx'
import { tanggal } from '../utils.js'

// Pemilih rating 1-5 (tombol bintang)
function RatingInput({ value, onChange }) {
  return (
    <div className="rating-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={`${n} bintang`}
          className={n <= value ? 'on' : ''} onClick={() => onChange(n)}>★</button>
      ))}
    </div>
  )
}

// Form tambah / ubah satu ulasan
function UlasanForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [rating, setRating] = useState(initial?.rating || 0)
  const [komentar, setKomentar] = useState(initial?.komentar || '')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(''); setErrors({})
    try {
      await onSubmit({ rating, komentar })
      if (!initial) { setRating(0); setKomentar('') }
    } catch (err) {
      setError(err.message); setErrors(err.errors || {})
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {error && <div className="alert" role="alert">{error}</div>}
      <div>
        <span className="label-text">Rating</span>
        <RatingInput value={rating} onChange={setRating} />
        {errors.rating && <small className="field-error">{errors.rating[0]}</small>}
      </div>
      <label>Komentar (min. 5 karakter)
        <textarea name="komentar" rows="3" value={komentar} onChange={(e) => setKomentar(e.target.value)} />
        {errors.komentar && <small className="field-error">{errors.komentar[0]}</small>}
      </label>
      <div className="actions">
        <button className="btn" disabled={busy}>{busy ? 'Menyimpan…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-outline" onClick={onCancel}>Batal</button>}
      </div>
    </form>
  )
}

export default function UlasanPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const [destinasi, setDestinasi] = useState(null)
  const [ulasans, setUlasans] = useState(null)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)

  const load = useCallback(() => {
    Promise.all([destinasiApi.show(id), ulasanApi.list(id)])
      .then(([d, u]) => { setDestinasi(d); setUlasans(u) })
      .catch((e) => setError(e.message))
  }, [id])
  useEffect(load, [load])

  async function tambah(data) {
    await ulasanApi.create(id, data)
    toast('Ulasan berhasil ditambahkan.')
    load()
  }
  async function ubah(ulasanId, data) {
    await ulasanApi.update(ulasanId, data)
    toast('Ulasan berhasil diperbarui.')
    setEditingId(null)
    load()
  }
  async function hapus(u) {
    if (!window.confirm('Hapus ulasan ini?')) return
    try {
      await ulasanApi.remove(u.id)
      toast('Ulasan berhasil dihapus.')
      load()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  if (error) return <div className="state"><div className="alert">{error}</div><Link to="/destinasi" className="btn">Kembali</Link></div>
  if (!destinasi || !ulasans) return <p className="state">Memuat data…</p>

  const sudahMengulas = ulasans.some((u) => u.user_id === user.id)

  return (
    <>
      <p><Link to={`/destinasi/${destinasi.id}`}>← {destinasi.nama}</Link></p>
      <h1>Ulasan: {destinasi.nama}</h1>

      {sudahMengulas ? (
        <p className="muted">Anda sudah mengulas destinasi ini. Ubah atau hapus ulasan Anda di bawah.</p>
      ) : (
        <div className="card">
          <h2>Tulis ulasan</h2>
          <UlasanForm submitLabel="Kirim ulasan" onSubmit={tambah} />
        </div>
      )}

      <h2>Semua ulasan <span className="muted">({ulasans.length})</span></h2>
      {ulasans.length === 0 && <p className="muted">Belum ada ulasan. Jadilah yang pertama!</p>}
      {ulasans.map((u) => (
        <div className="card ulasan" key={u.id} data-testid="ulasan-item">
          {editingId === u.id ? (
            <UlasanForm initial={u} submitLabel="Simpan perubahan" onSubmit={(d) => ubah(u.id, d)} onCancel={() => setEditingId(null)} />
          ) : (
            <>
              <strong>{u.user?.name}</strong> <Stars value={u.rating} /> <span className="muted">{tanggal(u.created_at)}</span>
              <p>{u.komentar}</p>
              {u.user_id === user.id && (
                <div className="actions">
                  <button className="btn btn-small btn-outline" onClick={() => setEditingId(u.id)}>Edit</button>
                  <button className="btn btn-small btn-danger" onClick={() => hapus(u)}>Hapus</button>
                </div>
              )}
            </>
          )}
        </div>
      ))}
    </>
  )
}
