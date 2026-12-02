#!/usr/bin/env node
/**
 * Optional standalone localhost Agent CLI Bridge server.
 * Note: Vite `dev` and `preview` already mount `/__agent/*` automatically!
 * Use this standalone server only if serving a static build without Vite.
 */

import { createBridgeServer } from './bridgeCore.mjs'

const host = process.env.ESP32_BRIDGE_HOST || '127.0.0.1'
const port = Number(process.env.ESP32_BRIDGE_PORT || 4317)

const srv = createBridgeServer({ host, port })
const info = await srv.listen()
console.log(`[esp32-agent-bridge] Listening on ${info.url} (status: ${info.url}/status)`)

const shutdown = async () => {
  await srv.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
