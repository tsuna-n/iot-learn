import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { env } from 'node:process'
import path from 'node:path'

const proxy = {
  '/api': { target: env.AXUM_URL || 'http://127.0.0.1:3001', changeOrigin: true },
}

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      '@engine': path.resolve(import.meta.dirname, './src/engine'),
      '@components': path.resolve(import.meta.dirname, './src/components'),
      '@hooks': path.resolve(import.meta.dirname, './src/hooks'),
      '@store': path.resolve(import.meta.dirname, './src/store'),
    },
  },
  server: { proxy },
  preview: { proxy },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/')) return 'three-core'
          if (id.includes('/three-stdlib/') || id.includes('/@react-three/')) return 'r3f-vendor'
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/zustand/')) return 'react-vendor'
          return undefined
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
})
