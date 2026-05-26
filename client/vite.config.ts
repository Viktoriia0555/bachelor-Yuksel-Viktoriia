import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Дозволяє зовнішні підключення
    port: 5173,
    watch: {
      usePolling: true, // Потрібно для Windows, щоб бачити зміни файлів через Docker Volume
    }
  }
})
