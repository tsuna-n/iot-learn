import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { env } from 'node:process'
import path from 'node:path'
import { createAgentBridge } from './agent-bridge/bridgeCore.mjs'

const proxy = {
  '/api': { target: env.AXUM_URL || 'http://127.0.0.1:3001', changeOrigin: true },
}

/** Mounts the localhost Agent CLI HTTP+SSE Bridge at /__agent/* during dev & preview */
function agentBridgePlugin(): Plugin {
  const bridge = createAgentBridge({ prefix: '/__agent' })
  return {
    name: 'learn-esp32-agent-bridge',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void bridge.middleware(req, res, next)
      })
      server.httpServer?.once('close', () => bridge.close())
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void bridge.middleware(req, res, next)
      })
      server.httpServer?.once('close', () => bridge.close())
    },
  }
}

export default defineConfig({
  plugins: [react(), agentBridgePlugin()],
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
