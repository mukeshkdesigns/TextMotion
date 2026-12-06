import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.NODE_ENV === 'production' ? '/textmotion/' : '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/lottie-web')) return 'vendor-lottie';
          if (id.includes('node_modules/opentype.js')) return 'vendor-opentype';
          if (id.includes('node_modules/jszip')) return 'vendor-zip';
          if (id.includes('node_modules/lucide-react')) return 'vendor-icons';
        }
      }
    }
  },
  server: {
    port: 5175,
    strictPort: true
  }
});

