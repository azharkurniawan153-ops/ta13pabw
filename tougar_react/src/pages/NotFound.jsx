import { Link } from '../router.jsx'

export default function NotFound() {
  return (
    <div className="state">
      <h1>404</h1>
      <p>Halaman tidak ditemukan.</p>
      <Link to="/destinasi" className="btn">Ke daftar destinasi</Link>
    </div>
  )
}
