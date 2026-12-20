import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The API has no CORS. In dev, the browser calls /api on Vite, and Vite forwards it to tuoicay-api.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
