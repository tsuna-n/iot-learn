/**
 * Learn ESP32 — Localhost HTTP + SSE Agent CLI Bridge Core
 *
 * Pure Node.js (zero external npm dependencies).
 * Relays structured JSON commands from any Agent CLI / MCP server
 * directly into the live Learn ESP32 browser tab over Server-Sent Events (SSE)
 * and returns the browser's live state / ERC / Arduino sketch response.
 *
 * Security:
 * - Designed exclusively for loopback (127.0.0.1 / localhost).
 * - Rejects cross-site browser Origins to prevent CSRF from external tabs.
 */

import http from 'node:http'
import crypto from 'node:crypto'

export const BRIDGE_VERSION = '1.0.0'
const MAX_BODY_BYTES = 512 * 1024
const MAX_HISTORY = 25

function isAllowedOrigin(origin) {
  if (!origin) return true
  try {
    const u = new URL(origin)
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '::1'
  } catch {
    return false
  }
}

function sendJson(res, status, payload, origin) {
  const body = JSON.stringify(payload)
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  }
  if (origin && isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Vary'] = 'Origin'
  }
  res.writeHead(status, headers)
  res.end(body)
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request payload exceeds 512 KB limit'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim()
      if (!raw) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(new Error('Invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

export function createAgentBridge({ prefix = '/__agent' } = {}) {
  const cleanPrefix = prefix.replace(/\/+$/, '')
  /** @type {Map<string, { id: string; res: http.ServerResponse; connectedAt: number; lastSeen: number }>} */
  const clients = new Map()
  /** @type {Map<string, { resolve: (val: any) => void; timer: NodeJS.Timeout; startedAt: number; action: string }>} */
  const pending = new Map()
  /** @type {Array<{ id: string; action: string; ok: boolean; durationMs: number; ts: number; error?: string }>} */
  const history = []
  let lastSeenMs = 0

  const heartbeat = setInterval(() => {
    const now = Date.now()
    const frame = `event: ping\ndata: ${JSON.stringify({ ts: now })}\n\n`
    for (const [id, client] of clients.entries()) {
      try {
        client.res.write(frame)
        client.lastSeen = now
      } catch {
        clients.delete(id)
      }
    }
  }, 15_000)
  if (typeof heartbeat.unref === 'function') heartbeat.unref()

  function pushHistory(entry) {
    history.unshift(entry)
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY
  }

  function getStatus() {
    return {
      ok: true,
      bridgeVersion: BRIDGE_VERSION,
      connectedClients: clients.size,
      clientIds: Array.from(clients.keys()),
      lastSeenMs,
      pendingCommands: pending.size,
      historyCount: history.length,
    }
  }

  function pickClient(preferredId) {
    if (preferredId && clients.has(preferredId)) {
      return clients.get(preferredId)
    }
    let best = null
    for (const client of clients.values()) {
      if (!best || client.connectedAt >= best.connectedAt) {
        best = client
      }
    }
    return best
  }

  function dispatchCommand({ action, params = {}, timeoutMs = 10_000, clientId }) {
    if (typeof action !== 'string' || !action.trim()) {
      return Promise.resolve({
        status: 400,
        body: { ok: false, error: 'Missing required string field "action".' },
      })
    }

    if (action === 'bridge_status') {
      return Promise.resolve({ status: 200, body: { ok: true, data: getStatus(), durationMs: 0 } })
    }

    const client = pickClient(clientId)
    if (!client) {
      return Promise.resolve({
        status: 503,
        body: {
          ok: false,
          error:
            'No Learn ESP32 browser tab is connected to the Agent Bridge. Open the web app (e.g. http://127.0.0.1:5173) and ensure Agent CLI Control is enabled.',
          bridgeStatus: getStatus(),
        },
      })
    }

    const id = crypto.randomUUID()
    const startedAt = Date.now()
    const clampedTimeout = Math.max(500, Math.min(30_000, Number(timeoutMs) || 10_000))

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        pending.delete(id)
        const durationMs = Date.now() - startedAt
        const error = `Timed out waiting ${clampedTimeout}ms for browser tab to reply to "${action}".`
        pushHistory({ id, action, ok: false, durationMs, ts: Date.now(), error })
        resolve({ status: 504, body: { ok: false, error, durationMs } })
      }, clampedTimeout)

      pending.set(id, {
        resolve: (reply) => {
          clearTimeout(timer)
          pending.delete(id)
          const durationMs = Date.now() - startedAt
          const ok = Boolean(reply?.ok)
          pushHistory({
            id,
            action,
            ok,
            durationMs,
            ts: Date.now(),
            ...(ok ? {} : { error: String(reply?.error || 'Command failed') }),
          })
          resolve({
            status: ok ? 200 : 400,
            body: {
              ok,
              ...(reply?.data !== undefined ? { data: reply.data } : {}),
              ...(reply?.error !== undefined ? { error: reply.error } : {}),
              durationMs,
            },
          })
        },
        timer,
        startedAt,
        action,
      })

      try {
        const frame = `event: cmd\ndata: ${JSON.stringify({ id, action, params })}\n\n`
        client.res.write(frame)
        client.lastSeen = Date.now()
        lastSeenMs = client.lastSeen
      } catch {
        clearTimeout(timer)
        pending.delete(id)
        clients.delete(client.id)
        resolve({
          status: 503,
          body: { ok: false, error: 'Browser SSE connection dropped while sending command. Please retry.' },
        })
      }
    })
  }

  async function middleware(req, res, next) {
    const rawUrl = req.url || '/'
    const parsed = new URL(rawUrl, 'http://127.0.0.1')
    const pathname = parsed.pathname

    if (!pathname.startsWith(cleanPrefix + '/') && pathname !== cleanPrefix) {
      if (typeof next === 'function') next()
      return false
    }

    const origin = req.headers.origin
    if (!isAllowedOrigin(origin)) {
      sendJson(res, 403, { ok: false, error: 'Cross-origin access denied; Agent Bridge is localhost-only.' })
      return true
    }

    if (req.method === 'OPTIONS') {
      const headers = {
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '600',
      }
      if (origin) {
        headers['Access-Control-Allow-Origin'] = origin
        headers['Vary'] = 'Origin'
      }
      res.writeHead(204, headers)
      res.end()
      return true
    }

    const subPath = pathname.slice(cleanPrefix.length) || '/'

    if (req.method === 'GET' && (subPath === '/status' || subPath === '/')) {
      sendJson(res, 200, getStatus(), origin)
      return true
    }

    if (req.method === 'GET' && subPath === '/history') {
      sendJson(res, 200, { ok: true, history }, origin)
      return true
    }

    if (req.method === 'GET' && subPath === '/events') {
      const clientId = (parsed.searchParams.get('clientId') || crypto.randomUUID()).slice(0, 64)
      const headers = {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      }
      if (origin) {
        headers['Access-Control-Allow-Origin'] = origin
        headers['Vary'] = 'Origin'
      }
      res.writeHead(200, headers)
      if (typeof res.flushHeaders === 'function') res.flushHeaders()

      const now = Date.now()
      clients.set(clientId, { id: clientId, res, connectedAt: now, lastSeen: now })
      lastSeenMs = now
      res.write(`event: hello\ndata: ${JSON.stringify({ clientId, bridgeVersion: BRIDGE_VERSION, ts: now })}\n\n`)

      req.on('close', () => {
        const current = clients.get(clientId)
        if (current && current.res === res) {
          clients.delete(clientId)
        }
      })
      return true
    }

    if (req.method === 'POST' && subPath === '/reply') {
      try {
        const body = await readJsonBody(req)
        const id = typeof body.id === 'string' ? body.id : ''
        const waiter = pending.get(id)
        if (!waiter) {
          sendJson(res, 404, { ok: false, error: 'Unknown or already expired command id.' }, origin)
          return true
        }
        lastSeenMs = Date.now()
        waiter.resolve(body)
        sendJson(res, 200, { ok: true }, origin)
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Bad reply payload' }, origin)
      }
      return true
    }

    if (req.method === 'POST' && subPath === '/cmd') {
      try {
        const body = await readJsonBody(req)
        const result = await dispatchCommand(body)
        sendJson(res, result.status, result.body, origin)
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Bad command payload' }, origin)
      }
      return true
    }

    sendJson(res, 404, { ok: false, error: `Unknown Agent Bridge route: ${req.method} ${pathname}` }, origin)
    return true
  }

  function close() {
    clearInterval(heartbeat)
    for (const waiter of pending.values()) {
      clearTimeout(waiter.timer)
      waiter.resolve({ ok: false, error: 'Bridge shutting down' })
    }
    pending.clear()
    for (const client of clients.values()) {
      try {
        client.res.end()
      } catch {
        // ignore closed sockets
      }
    }
    clients.clear()
  }

  return {
    prefix: cleanPrefix,
    middleware,
    getStatus,
    dispatchCommand,
    close,
  }
}

export function createBridgeServer({ host = '127.0.0.1', port = 4317, prefix = '/__agent' } = {}) {
  const bridge = createAgentBridge({ prefix })
  const server = http.createServer((req, res) => {
    void bridge.middleware(req, res, () => {
      sendJson(res, 404, { ok: false, error: `Not found. Bridge endpoints live under ${bridge.prefix}/*` })
    })
  })
  server.on('close', () => bridge.close())
  return {
    bridge,
    server,
    listen: () =>
      new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(port, host, () => {
          const addr = server.address()
          const actualPort = typeof addr === 'object' && addr ? addr.port : port
          resolve({ host, port: actualPort, url: `http://${host}:${actualPort}${bridge.prefix}` })
        })
      }),
    close: () =>
      new Promise((resolve) => {
        bridge.close()
        server.close(() => resolve())
      }),
  }
}
