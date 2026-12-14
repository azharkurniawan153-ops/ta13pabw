import { useState } from 'react'
import { Link, navigate } from '../router.jsx'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/Toast.jsx'

export default function Login() {
  const { login } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(''); setErrors({})
    try {
      const user = await login(form.email, form.password)
      toast(`Selamat datang, ${user.name}!`)
      // kembali ke halaman yang tadi dicoba dibuka (jika ada)
      let target = '/destinasi'
      try {
        target = sessionStorage.getItem('tougar_after_login') || target
        sessionStorage.removeItem('tougar_after_login')
      } catch { /* abaikan */ }
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message)
      setErrors(err.errors || {})
      setBusy(false)
    }
  }

  return (
    <div className="card narrow">
      <h1>Login</h1>
      <p className="muted">Masuk dengan akun TOUGAR untuk mengelola destinasi dan ulasan.</p>
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={submit} noValidate>
        <label>Email
          <input type="email" name="email" value={form.email} onChange={set('email')} autoComplete="email" required />
          {errors.email && <small className="field-error">{errors.email[0]}</small>}
        </label>
        <label>Password
          <input type="password" name="password" value={form.password} onChange={set('password')} autoComplete="current-password" required />
          {errors.password && <small className="field-error">{errors.password[0]}</small>}
        </label>
        <button className="btn" disabled={busy}>{busy ? 'Memproses…' : 'Login'}</button>
      </form>
      <p className="muted">Belum punya akun? <Link to="/register">Daftar</Link></p>
    </div>
  )
}
