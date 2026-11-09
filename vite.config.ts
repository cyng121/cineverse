import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    proxy: {
      '/api/tmdb-image': {
        target: 'https://image.tmdb.org',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/tmdb-image/, '/t/p'),
        headers: {
          Referer: 'https://www.themoviedb.org/',
          Origin: 'https://www.themoviedb.org',
        },
      },
      '/api/tmdb': {
        target: 'https://api.themoviedb.org',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/tmdb/, '/3'),
        headers: {
          Referer: 'https://www.themoviedb.org/',
          Origin: 'https://www.themoviedb.org',
        },
      },
      '/api/supabase': {
        target: 'https://hreiomdmiqqazuxlvyep.supabase.co',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/supabase/, ''),
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/framer-motion')) {
            return 'framer-motion'
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'lucide-icons'
          }
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) {
            return 'react-core'
          }
        },
      },
    },
  },
})
