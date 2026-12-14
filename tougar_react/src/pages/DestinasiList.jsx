import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from '../router.jsx'
import { destinasiApi } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/Toast.jsx'
import Stars from '../components/Stars.jsx'
import { rupiah } from '../utils.js'

export default function DestinasiList() {
  const { user } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [onlyMine, setOnlyMine] = useState(false)

  const load = useCallback(() => {
    setError('')
    destinasiApi.list().then(setItems).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  const shown = useMemo(() => {
    if (!items) return []
    const k = q.trim().toLowerCase()
    return items.filter((d) =>
      (!onlyMine || d.user_id === user.id) &&
      (!k || d.nama.toLowerCase().includes(k) || d.lokasi.toLowerCase().includes(k)))
  }, [items, q, onlyMine, user.id])

  async function hapus(d) {
    if (!window.confirm(`Hapus destinasi "${d.nama}" beserta ulasannya?`)) return
    try {
      await destinasiApi.remove(d.id)
      toast('Destinasi berhasil dihapus.')
      load()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Destinasi Wisata Garut</h1>
        <Link to="/destinasi/baru" className="btn">+ Tambah Destinasi</Link>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Cari nama atau lokasi…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari destinasi" />
        <label className="check"><input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Milik saya saja</label>
      </div>

      {error && <div className="alert" role="alert">{error} <button className="link" onClick={load}>Coba lagi</button></div>}
      {!items && !error && <p className="state">Memuat data…</p>}
      {items && shown.length === 0 && <p className="state">Belum ada destinasi yang cocok.</p>}

      <div className="grid">
        {shown.map((d) => {
          const mine = d.user_id === user.id
          return (
            <article className="card dest" key={d.id} data-testid="destinasi-card">
              {d.gambar_url
                ? <img src={d.gambar_url} alt={d.nama} loading="lazy" />
                : <div className="noimg">Tanpa gambar</div>}
              <div className="dest-body">
                <h2><Link to={`/destinasi/${d.id}`}>{d.nama}</Link></h2>
                <p className="muted">📍 {d.lokasi}</p>
                <p className="price">{rupiah(d.harga_tiket)}</p>
                <p>
                  <Stars value={d.ulasans_avg_rating} />{' '}
                  <span className="muted">
                    {d.ulasans_count ? `${Number(d.ulasans_avg_rating).toFixed(1)} (${d.ulasans_count} ulasan)` : 'Belum ada ulasan'}
                  </span>
                </p>
                <div className="actions">
                  <Link to={`/destinasi/${d.id}/ulasan`} className="btn btn-small btn-outline">Ulasan</Link>
                  {mine && (
                    <>
                      <Link to={`/destinasi/${d.id}/edit`} className="btn btn-small btn-outline">Edit</Link>
                      <button className="btn btn-small btn-danger" onClick={() => hapus(d)}>Hapus</button>
                    </>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
