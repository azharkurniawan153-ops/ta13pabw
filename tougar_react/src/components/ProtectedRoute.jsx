import { Navigate, usePath } from '../router.jsx'
import { useAuth } from '../auth.jsx'

// Halaman yang dibungkus komponen ini hanya bisa dibuka setelah login.
export default function ProtectedRoute({ children }) {
  const { isLoggedIn, loading } = useAuth()
  const path = usePath()

  if (loading) return <p className="state">Memeriksa sesi login…</p>
  if (!isLoggedIn) {
    try { sessionStorage.setItem('tougar_after_login', path) } catch { /* abaikan */ }
    return <Navigate to="/login" />
  }
  return children
}

// Kebalikannya: halaman login/register tidak perlu dibuka jika sudah login.
export function GuestRoute({ children }) {
  const { isLoggedIn, loading } = useAuth()
  if (loading) return <p className="state">Memeriksa sesi login…</p>
  if (isLoggedIn) return <Navigate to="/destinasi" />
  return children
}
