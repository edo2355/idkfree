import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    assetsInlineLimit: 0, // Forzar que los SVG se traten como archivos separados
  },
  server: {
    host: true,
  },
})
