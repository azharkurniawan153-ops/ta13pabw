// Router sederhana berbasis History API. Cara pakainya mirip react-router:
//   <Routes routes={[{ path: '/destinasi/:id', element: <Detail /> }]} />
//   <Link to="/destinasi">, <Navigate to="/login" replace />, useParams(), useNavigate()
import { createContext, useContext, useEffect, useState } from 'react'

const PathContext = createContext('/')
const ParamsContext = createContext({})

export function navigate(to, { replace = false } = {}) {
  window.history[replace ? 'replaceState' : 'pushState'](null, '', to)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

export function Router({ children }) {
  const [path, setPath] = useState(window.location.pathname)
  useEffect(() => {
    const onChange = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onChange)
    return () => window.removeEventListener('popstate', onChange)
  }, [])
  return <PathContext.Provider value={path}>{children}</PathContext.Provider>
}

export const usePath = () => useContext(PathContext)
export const useParams = () => useContext(ParamsContext)
export const useNavigate = () => navigate

// '/destinasi/:id' cocok dengan '/destinasi/5' -> { id: '5' }
function match(pattern, path) {
  if (pattern === '*') return {}
  const a = pattern.split('/').filter(Boolean)
  const b = path.split('/').filter(Boolean)
  if (a.length !== b.length) return null
  const params = {}
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i])
    else if (a[i] !== b[i]) return null
  }
  return params
}

export function Routes({ routes }) {
  const path = usePath()
  for (const r of routes) {
    const params = match(r.path, path)
    if (params) {
      // key = path, agar halaman di-mount ulang ketika pindah ke data lain
      return <ParamsContext.Provider key={path} value={params}>{r.element}</ParamsContext.Provider>
    }
  }
  return null
}

export function Link({ to, children, onClick, ...rest }) {
  const handle = (e) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }
  return <a href={to} onClick={handle} {...rest}>{children}</a>
}

export function Navigate({ to, replace = true }) {
  useEffect(() => { navigate(to, { replace }) }, [to, replace])
  return null
}
