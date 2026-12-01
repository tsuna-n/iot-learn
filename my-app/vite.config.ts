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
      '@': path.resolve(__dirname, './src'),
      '@engine': path.resolve(__dirname, './src/engine'),
      '@components': path.resolve(__dirname, './src/components'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@store': path.resolve(__dirname, './src/store'),
    },
  },
  server: { proxy },
  preview: { proxy },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three-core'
          if (id.includes('node_modules/@react-three')) return 'r3f-vendor'
          if (id.includes('node_modules/react') || id.includes('node_modules/zustand')) return 'react-vendor'
          return undefined
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
})
