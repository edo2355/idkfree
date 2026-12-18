import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'vendor-three';
          if (id.includes('node_modules/venuekit/')) return 'vendor-venuekit';
          if (id.includes('node_modules/zod/')) return 'vendor-zod';
          // React + react-dom + react-router-dom + resto de deps van juntos en 'vendor'
          if (id.includes('node_modules/')) return 'vendor';
        },
      },
    },
  },
  server: {
    host: true,
  },
})
