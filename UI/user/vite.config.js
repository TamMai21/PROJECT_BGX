import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'


// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    sourcemap: true,
  },
  server: {
    port: 3000,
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

