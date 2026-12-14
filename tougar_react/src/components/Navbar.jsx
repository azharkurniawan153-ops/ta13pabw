import { Link, usePath } from '../router.jsx'
import { useAuth } from '../auth.jsx'

export default function Navbar() {
  const { user, isLoggedIn, logout } = useAuth()
  const path = usePath()
  const active = (p) => (path === p || path.startsWith(p + '/') ? 'active' : '')

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to={isLoggedIn ? '/destinasi' : '/login'} className="brand">TOUGAR <span>Tour Garut</span></Link>
        <nav>
          {isLoggedIn ? (
            <>
              <Link to="/destinasi" className={active('/destinasi')}>Destinasi</Link>
              <span className="who">Halo, <strong>{user.name}</strong></span>
              <button className="btn btn-ghost" onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className={active('/login')}>Login</Link>
              <Link to="/register" className={active('/register')}>Daftar</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
