/**
 * Shared localhost HTTP client & auto-discovery helper for CLI and MCP Server.
 * Zero external npm dependencies (uses Node 22+ built-in fetch).
 */

const DEFAULT_CANDIDATE_PORTS = [5173, 4173, 4175, 4317]

export function normalizeBridgeUrl(raw) {
  const trimmed = String(raw || '').trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  if (trimmed.endsWith('/__agent')) return trimmed
  return `${trimmed}/__agent`
}

async function probeStatus(baseUrl, timeoutMs = 450) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${baseUrl}/status`, {
      method: 'GET',
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    const json = await res.json()
    if (!json || json.ok !== true) return null
    return { url: baseUrl, status: json }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function resolveBridge(explicitUrl) {
  const manual = normalizeBridgeUrl(explicitUrl || process.env.ESP32_LAB_URL)
  if (manual) {
    const hit = await probeStatus(manual, 1500)
    return hit ?? { url: manual, status: null }
  }

  const candidates = DEFAULT_CANDIDATE_PORTS.map((p) => `http://127.0.0.1:${p}/__agent`)
  const results = (await Promise.all(candidates.map((u) => probeStatus(u)))).filter(Boolean)
  if (results.length === 0) {
    return { url: candidates[0], status: null }
  }
  const withTab = results.find((r) => (r.status?.connectedClients ?? 0) > 0)
  return withTab ?? results[0]
}

export async function getBridgeStatus(explicitUrl) {
  const resolved = await resolveBridge(explicitUrl)
  if (!resolved.status) {
    return {
      ok: false,
      bridgeUrl: resolved.url,
      error: `Could not reach Learn ESP32 Agent Bridge (tried ${resolved.url} and default localhost ports 5173/4173/4175/4317). Start the app with "pnpm --dir my-app dev" first.`,
    }
  }
  return {
    ok: true,
    bridgeUrl: resolved.url,
    ...resolved.status,
  }
}

export async function sendBridgeCommand(action, params = {}, options = {}) {
  const resolved = await resolveBridge(options.url)
  if (!resolved.status) {
    return {
      ok: false,
      bridgeUrl: resolved.url,
      error: `Could not reach Learn ESP32 Agent Bridge at ${resolved.url}. Start the app with "pnpm --dir my-app dev" (or pass --url http://127.0.0.1:<port>) and open the browser tab.`,
    }
  }

  const timeoutMs = Number(options.timeoutMs) || 10_000
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs + 2000)
  try {
    const res = await fetch(`${resolved.url}/cmd`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, params, timeoutMs }),
    })
    const json = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }))
    return {
      bridgeUrl: resolved.url,
      ...json,
    }
  } catch (err) {
    return {
      ok: false,
      bridgeUrl: resolved.url,
      error: err instanceof Error ? err.message : 'Failed to communicate with Agent Bridge',
    }
  } finally {
    clearTimeout(timer)
  }
}
