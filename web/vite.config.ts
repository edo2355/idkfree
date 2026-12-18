import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    assetsInlineLimit: 0, // Forzar que los SVG se traten como archivos separados
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'vendor-three';
          if (id.includes('node_modules/venuekit/')) return 'vendor-venuekit';
          if (id.includes('node_modules/zod/')) return 'vendor-zod';
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) return 'vendor-react';
          if (id.includes('node_modules/')) return 'vendor';
        },
      },
    },
  },
  server: {
    host: true,
  },
})
