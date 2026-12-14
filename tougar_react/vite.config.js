import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Origin http://127.0.0.1:5173 dan http://localhost:5173 diizinkan di CORS backend NestJS
// (FRONTEND_URL di .env backend).
export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
})
