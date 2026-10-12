import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: true,
  },
  server: {
    port: 4000,
    proxy: {
      '/api': {
        target: 'http://localhost:1000',
        changeOrigin: true,
      },
      '/order': {
        target: 'http://localhost:1000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:1000',
        changeOrigin: true,
      },
    },
  },
})

