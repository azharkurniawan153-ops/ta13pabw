// Semua pemanggilan REST API NestJS (pengganti API Modul 11) lewat satu pintu ini.
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '')

const TOKEN_KEY = 'tougar_token'

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t) } catch { /* abaikan */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY) } catch { /* abaikan */ } },
}

export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message)
    this.status = status
    this.errors = errors // { field: ['pesan', ...] } dari respons 422 backend
  }
}

// Dipanggil AuthProvider: token ditolak server (401) -> paksa logout di sisi React.
let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

async function request(method, path, body) {
  const token = tokenStore.get()
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  let payload
  if (body instanceof FormData) {
    payload = body // Content-Type multipart + boundary diatur otomatis oleh browser
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: payload })
  } catch {
    throw new ApiError(0, 'Tidak dapat terhubung ke server. Pastikan backend NestJS (npm run start:dev) sedang berjalan.')
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    // 401 pada request yang membawa token = token kedaluwarsa / dicabut
    if (res.status === 401 && token) onUnauthorized()
    throw new ApiError(res.status, data?.message || `Terjadi kesalahan (${res.status})`, data?.errors)
  }
  return data
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b),
  patch: (p, b) => request('PATCH', p, b),
  delete: (p) => request('DELETE', p),
}

// ---- Endpoint ----
export const authApi = {
  register: (d) => api.post('/auth/register', d),
  login: (d) => api.post('/auth/login', d),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
}

export const destinasiApi = {
  list: () => api.get('/destinasi'),
  show: (id) => api.get(`/destinasi/${id}`),
  create: (formData) => api.post('/destinasi', formData),
  // Edit yang menyertakan file dikirim sebagai POST + _method=PATCH (method spoofing, sama seperti Modul 11).
  update: (id, formData) => { formData.append('_method', 'PATCH'); return api.post(`/destinasi/${id}`, formData) },
  remove: (id) => api.delete(`/destinasi/${id}`),
}

export const ulasanApi = {
  list: (destinasiId) => api.get(`/destinasi/${destinasiId}/ulasan`),
  create: (destinasiId, d) => api.post(`/destinasi/${destinasiId}/ulasan`, d),
  update: (id, d) => api.patch(`/ulasan/${id}`, d),
  remove: (id) => api.delete(`/ulasan/${id}`),
}
