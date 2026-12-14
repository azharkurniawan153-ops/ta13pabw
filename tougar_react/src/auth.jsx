import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi, setUnauthorizedHandler, tokenStore } from './api.js'
import { navigate } from './router.jsx'
import { useToast } from './components/Toast.jsx'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const toast = useToast()
  const [user, setUser] = useState(null)
  // loading = true selama token lama sedang diverifikasi ke GET /auth/me
  const [loading, setLoading] = useState(() => !!tokenStore.get())

  const clearSession = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  // Token ditolak server -> bersihkan sesi lalu arahkan ke halaman login
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      toast('Sesi berakhir, silakan login kembali.', 'error')
      navigate('/login', { replace: true })
    })
  }, [clearSession, toast])

  // Saat aplikasi dibuka: jika ada token tersimpan, pastikan masih valid
  useEffect(() => {
    if (!tokenStore.get()) return
    authApi.me()
      .then(setUser)
      .catch(() => clearSession())
      .finally(() => setLoading(false))
  }, [clearSession])

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password })
    tokenStore.set(res.access_token)
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(async () => {
    try { await authApi.logout() } catch { /* token sudah tidak valid pun tidak apa-apa */ }
    clearSession()
    navigate('/login', { replace: true })
  }, [clearSession])

  const value = useMemo(() => ({ user, loading, isLoggedIn: !!user, login, logout }), [user, loading, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
