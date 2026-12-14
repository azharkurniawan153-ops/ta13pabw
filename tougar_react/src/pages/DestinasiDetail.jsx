import { useEffect, useState } from 'react'
import { Link, navigate, useParams } from '../router.jsx'
import { destinasiApi } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/Toast.jsx'
import Stars from '../components/Stars.jsx'
import { rupiah, tanggal } from '../utils.js'

export default function DestinasiDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const [d, setD] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    destinasiApi.show(id).then(setD).catch((e) => setError(e.message))
  }, [id])

  async function hapus() {
    if (!window.confirm(`Hapus destinasi "${d.nama}" beserta ulasannya?`)) return
    try {
      await destinasiApi.remove(d.id)
      toast('Destinasi berhasil dihapus.')
      navigate('/destinasi')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  if (error) return <div className="state"><div className="alert">{error}</div><Link to="/destinasi" className="btn">Kembali</Link></div>
  if (!d) return <p className="state">Memuat data…</p>

  const mine = d.user_id === user.id
  const ulasans = d.ulasans || []
  const avg = ulasans.length ? ulasans.reduce((s, u) => s + u.rating, 0) / ulasans.length : 0

  return (
    <>
      <p><Link to="/destinasi">← Semua destinasi</Link></p>
      <div className="card detail">
        {d.gambar_url && <img src={d.gambar_url} alt={d.nama} />}
        <div className="detail-body">
          <h1>{d.nama}</h1>
          <p className="muted">📍 {d.lokasi}</p>
          <p className="price">Tiket {rupiah(d.harga_tiket)}</p>
          <p className="pre">{d.deskripsi}</p>
          {d.brosur_url
            ? <p><a href={d.brosur_url} target="_blank" rel="noreferrer" className="btn btn-outline">📄 Buka brosur (PDF)</a></p>
            : <p className="muted">Tidak ada brosur.</p>}
          <div className="actions">
            <Link to={`/destinasi/${d.id}/ulasan`} className="btn">Lihat & tulis ulasan</Link>
            {mine && (
              <>
                <Link to={`/destinasi/${d.id}/edit`} className="btn btn-outline">Edit</Link>
                <button className="btn btn-danger" onClick={hapus}>Hapus</button>
              </>
            )}
          </div>
        </div>
      </div>

      <h2>Ulasan terbaru <span className="muted">({ulasans.length})</span></h2>
      {ulasans.length > 0 && <p><Stars value={avg} /> <span className="muted">rata-rata {avg.toFixed(1)}</span></p>}
      {ulasans.length === 0 && <p className="muted">Belum ada ulasan.</p>}
      {ulasans.slice(0, 3).map((u) => (
        <div className="card ulasan" key={u.id}>
          <strong>{u.user?.name}</strong> <Stars value={u.rating} /> <span className="muted">{tanggal(u.created_at)}</span>
          <p>{u.komentar}</p>
        </div>
      ))}
    </>
  )
}
