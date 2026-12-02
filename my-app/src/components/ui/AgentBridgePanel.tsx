/**
 * AgentBridgePanel — Compact Agent CLI & MCP Connection Panel inside Settings Drawer.
 * Shows live localhost bridge status, enable/disable toggle, 1-click Copy buttons
 * for MCP JSON config + CLI batch wiring command, and live incoming command log.
 */

import { useState } from 'react'
import { useAgentBridgeStore } from '../../hooks/useAgentBridge.ts'

const MCP_SNIPPET = JSON.stringify(
  {
    mcpServers: {
      'learn-esp32': {
        command: 'node',
        args: ['my-app/agent-bridge/mcp-server.mjs'],
      },
    },
  },
  null,
  2,
)

const CLI_QUICK_SNIPPET = `pnpm lab status
pnpm lab apply - <<'JSON'
{
  "reset": true,
  "parts": [
    { "ref": "r1", "type": "resistor", "props": { "ohms": 220 } },
    { "ref": "led1", "key": "led-red" }
  ],
  "wires": [
    ["esp32-1:18", "r1:a"],
    ["r1:b", "led1:anode"],
    ["led1:cathode", "esp32-1:GND"]
  ],
  "gpio": { "18": "BLINK" },
  "run": true
}
JSON`

export function AgentBridgePanel() {
  const enabled = useAgentBridgeStore((s) => s.enabled)
  const status = useAgentBridgeStore((s) => s.status)
  const clientId = useAgentBridgeStore((s) => s.clientId)
  const recentLogs = useAgentBridgeStore((s) => s.recentLogs)
  const setEnabled = useAgentBridgeStore((s) => s.setEnabled)
  const clearLogs = useAgentBridgeStore((s) => s.clearLogs)
  const [copiedKey, setCopiedKey] = useState<'mcp' | 'cli' | null>(null)

  const statusText =
    status === 'connected'
      ? `เชื่อมต่อแล้ว (${clientId})`
      : status === 'connecting'
        ? 'กำลังเชื่อมต่อ /__agent...'
        : status === 'disabled'
          ? 'ปิดรับคำสั่งชั่วคราว'
          : 'ยังไม่พบ Local Bridge (รัน pnpm dev)'

  async function copyText(key: 'mcp' | 'cli', text: string) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Fallback for non-HTTPS clipboard environments
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopiedKey(key)
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800)
  }

  return (
    <div className="setting-group agent-bridge-card" aria-label="Agent CLI Bridge">
      <div className="agent-bridge-head">
        <div className="agent-bridge-title">
          <span className={`agent-dot is-${status}`} aria-hidden="true" />
          <strong>🤖 Agent CLI &amp; MCP Bridge</strong>
        </div>
        <button
          type="button"
          className={`agent-toggle-pill${enabled ? ' is-on' : ''}`}
          aria-pressed={enabled}
          onClick={() => setEnabled(!enabled)}
        >
          {enabled ? 'เปิดรับคำสั่ง' : 'ปิดอยู่'}
        </button>
      </div>

      <p className="setting-note agent-bridge-status-line">{statusText}</p>

      <div className="agent-copy-row">
        <button type="button" onClick={() => void copyText('mcp', MCP_SNIPPET)}>
          {copiedKey === 'mcp' ? '✓ คัดลอก MCP แล้ว' : '📋 Copy MCP Config'}
        </button>
        <button type="button" onClick={() => void copyText('cli', CLI_QUICK_SNIPPET)}>
          {copiedKey === 'cli' ? '✓ คัดลอก CLI แล้ว' : '⚡ Copy CLI ตัวอย่าง'}
        </button>
      </div>

      <pre className="agent-cli-hint">{`pnpm lab status\npnpm lab template traffic-light\npnpm lab:mcp`}</pre>

      {recentLogs.length > 0 && (
        <div className="agent-log-box">
          <div className="agent-log-head">
            <span>คำสั่งล่าสุดจาก Agent ({recentLogs.length})</span>
            <button type="button" onClick={clearLogs}>
              ล้าง
            </button>
          </div>
          <ul className="agent-log-list">
            {recentLogs.slice(0, 6).map((log) => (
              <li key={log.id} className={log.ok ? 'is-ok' : 'is-err'}>
                <b>{log.ok ? '✓' : '✗'}</b>
                <code>{log.action}</code>
                <small>{log.durationMs}ms · {log.at}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
