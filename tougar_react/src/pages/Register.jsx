import { useState } from 'react'
import { Link, navigate } from '../router.jsx'
import { authApi } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/Toast.jsx'

export default function Register() {
  const { login } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(''); setErrors({})
    try {
      await authApi.register(form)
      await login(form.email, form.password) // setelah daftar langsung masuk
      toast('Registrasi berhasil, Anda sudah login.')
      navigate('/destinasi', { replace: true })
    } catch (err) {
      setError(err.message)
      setErrors(err.errors || {})
      setBusy(false)
    }
  }

  const field = (k, label, type = 'text', auto) => (
    <label>{label}
      <input type={type} name={k} value={form[k]} onChange={set(k)} autoComplete={auto} required />
      {errors[k] && <small className="field-error">{errors[k][0]}</small>}
    </label>
  )

  return (
    <div className="card narrow">
      <h1>Daftar Akun</h1>
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={submit} noValidate>
        {field('name', 'Nama lengkap', 'text', 'name')}
        {field('username', 'Username (min. 4 karakter, huruf/angka/_/-)', 'text', 'username')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password (min. 8 karakter)', 'password', 'new-password')}
        <button className="btn" disabled={busy}>{busy ? 'Memproses…' : 'Daftar'}</button>
      </form>
      <p className="muted">Sudah punya akun? <Link to="/login">Login</Link></p>
    </div>
  )
}
