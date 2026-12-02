/**
 * Browser SSE Client + Live Activity Store for Learn ESP32 Agent CLI Bridge.
 *
 * Connects to the local `/__agent/events` SSE stream when running on localhost
 * (zero console errors when hosted statically without a local bridge), executes
 * incoming commands via `executeAgentCommand`, and posts JSON replies back to `/__agent/reply`.
 */

import { useEffect } from 'react'
import { create } from 'zustand'
import { executeAgentCommand, type AgentCommandResult } from '../engine/agentBridgeRuntime.ts'

export type AgentBridgeStatus = 'idle' | 'connecting' | 'connected' | 'offline' | 'disabled'

export interface AgentCommandLogEntry {
  id: string
  action: string
  ok: boolean
  durationMs: number
  at: string
  error?: string
}

const STORAGE_KEY = 'esp32-agent-bridge-enabled-v1'
const MAX_LOGS = 10

function isLocalhostEnv(): boolean {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
}

function readInitialEnabled(): boolean {
  if (!isLocalhostEnv()) return false
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === 'false') return false
    return true
  } catch {
    return true
  }
}

function makeClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tab-${crypto.randomUUID().slice(0, 8)}`
  }
  return `tab-${Math.random().toString(36).slice(2, 10)}`
}

interface AgentBridgeStoreState {
  enabled: boolean
  status: AgentBridgeStatus
  bridgeUrl: string
  clientId: string
  recentLogs: AgentCommandLogEntry[]
  lastCommandAt: number

  setEnabled: (next: boolean) => void
  setStatus: (status: AgentBridgeStatus) => void
  pushLog: (entry: AgentCommandLogEntry) => void
  clearLogs: () => void
}

export const useAgentBridgeStore = create<AgentBridgeStoreState>((set) => ({
  enabled: readInitialEnabled(),
  status: 'idle',
  bridgeUrl: '/__agent',
  clientId: makeClientId(),
  recentLogs: [],
  lastCommandAt: 0,

  setEnabled: (next) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next))
    } catch {
      // ignore private mode
    }
    set({ enabled: next, status: next ? 'connecting' : 'disabled' })
  },

  setStatus: (status) => set({ status }),

  pushLog: (entry) =>
    set((state) => ({
      recentLogs: [entry, ...state.recentLogs].slice(0, MAX_LOGS),
      lastCommandAt: Date.now(),
    })),

  clearLogs: () => set({ recentLogs: [] }),
}))

declare global {
  interface Window {
    __esp32AgentExec?: (action: string, params?: Record<string, unknown>) => AgentCommandResult
  }
}

export function useAgentBridgeClient() {
  const enabled = useAgentBridgeStore((s) => s.enabled)
  const bridgeUrl = useAgentBridgeStore((s) => s.bridgeUrl)
  const clientId = useAgentBridgeStore((s) => s.clientId)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (isLocalhostEnv()) {
      window.__esp32AgentExec = executeAgentCommand
    }
    if (!enabled) {
      useAgentBridgeStore.getState().setStatus('disabled')
      return
    }
    if (!isLocalhostEnv()) {
      useAgentBridgeStore.getState().setStatus('offline')
      return
    }

    let cancelled = false
    let source: EventSource | null = null
    let retryTimer: number | null = null

    async function connect() {
      if (cancelled) return
      useAgentBridgeStore.getState().setStatus('connecting')
      try {
        const res = await fetch(`${bridgeUrl}/status`, { cache: 'no-store' })
        if (!res.ok) throw new Error('Bridge unavailable')
        const json = (await res.json()) as { ok?: boolean }
        if (!json?.ok) throw new Error('Invalid bridge status')
      } catch {
        if (!cancelled) {
          useAgentBridgeStore.getState().setStatus('offline')
        }
        return
      }

      if (cancelled) return
      const es = new EventSource(`${bridgeUrl}/events?clientId=${encodeURIComponent(clientId)}`)
      source = es

      es.addEventListener('hello', () => {
        if (!cancelled) useAgentBridgeStore.getState().setStatus('connected')
      })

      es.addEventListener('cmd', (ev) => {
        if (cancelled) return
        const started = performance.now()
        let parsed: { id?: string; action?: string; params?: Record<string, unknown> }
        try {
          parsed = JSON.parse((ev as MessageEvent).data)
        } catch {
          return
        }
        const id = parsed.id ?? ''
        const action = parsed.action ?? ''
        let result: AgentCommandResult
        try {
          result = executeAgentCommand(action, parsed.params ?? {})
        } catch (err) {
          result = {
            ok: false,
            error: err instanceof Error ? err.message : 'Unexpected browser execution error',
          }
        }
        const durationMs = Math.max(1, Math.round(performance.now() - started))
        useAgentBridgeStore.getState().pushLog({
          id: id || String(Date.now()),
          action,
          ok: result.ok,
          durationMs,
          at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          ...(result.ok ? {} : { error: result.error }),
        })

        void fetch(`${bridgeUrl}/reply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id,
            ok: result.ok,
            ...(result.data !== undefined ? { data: result.data } : {}),
            ...(result.error !== undefined ? { error: result.error } : {}),
          }),
        }).catch(() => {
          // Ignore network blip during teardown
        })
      })

      es.onerror = () => {
        if (cancelled) return
        es.close()
        source = null
        useAgentBridgeStore.getState().setStatus('offline')
        retryTimer = window.setTimeout(() => {
          void connect()
        }, 4000)
      }
    }

    void connect()

    return () => {
      cancelled = true
      if (retryTimer !== null) window.clearTimeout(retryTimer)
      if (source) source.close()
    }
  }, [enabled, bridgeUrl, clientId])
}
