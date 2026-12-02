import assert from 'node:assert/strict'
import http from 'node:http'
import { spawn } from 'node:child_process'
import path from 'node:path'
import test from 'node:test'
import { createBridgeServer } from './bridgeCore.mjs'
import { getBridgeStatus, sendBridgeCommand } from './client.mjs'
import { handleMcpRequest, MCP_TOOLS } from './mcp-server.mjs'

/** Connects a lightweight simulated browser SSE listener to the bridge server */
function connectFakeBrowser(baseUrl, handler) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${baseUrl}/events?clientId=test-tab-1`, (res) => {
      let buf = ''
      let resolved = false
      res.setEncoding('utf8')
      res.on('data', (chunk) => {
        buf += chunk
        let idx
        while ((idx = buf.indexOf('\n\n')) !== -1) {
          const frame = buf.slice(0, idx)
          buf = buf.slice(idx + 2)
          let eventName = 'message'
          let dataStr = ''
          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim()
            if (line.startsWith('data:')) dataStr += line.slice(5).trim()
          }
          if (eventName === 'hello' && !resolved) {
            resolved = true
            resolve({ close: () => req.destroy() })
          } else if (eventName === 'cmd' && dataStr) {
            const payload = JSON.parse(dataStr)
            const reply = handler(payload)
            void fetch(`${baseUrl}/reply`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: payload.id, ...reply }),
            })
          }
        }
      })
    })
    req.on('error', (err) => {
      if (err && err.code !== 'ECONNRESET') reject(err)
    })
  })
}

test('HTTP/SSE bridge relays commands round-trip, blocks cross-origin requests, and reports missing browser tab cleanly', async () => {
  const srv = createBridgeServer({ host: '127.0.0.1', port: 0 })
  const { url } = await srv.listen()

  try {
    // 1. Status with 0 browser tabs connected
    const st0 = await getBridgeStatus(url)
    assert.equal(st0.ok, true)
    assert.equal(st0.connectedClients, 0)

    // 2. Command with no browser tab must return clear actionable 503 error
    const noTab = await sendBridgeCommand('ping', {}, { url })
    assert.equal(noTab.ok, false)
    assert.match(noTab.error, /No Learn ESP32 browser tab/)

    // 3. Cross-origin request from an untrusted website must be rejected with 403
    const evilRes = await fetch(`${url}/status`, { headers: { Origin: 'https://evil.example' } })
    assert.equal(evilRes.status, 403)

    // 4. Connect simulated browser SSE tab and verify full round-trip
    const tab = await connectFakeBrowser(url, ({ action, params }) => ({
      ok: true,
      data: { echoedAction: action, count: (params?.parts || []).length },
    }))

    try {
      const st1 = await getBridgeStatus(url)
      assert.equal(st1.connectedClients, 1)

      const res = await sendBridgeCommand('lab_build_circuit', { parts: [{ type: 'led' }, { type: 'resistor' }] }, { url })
      assert.equal(res.ok, true)
      assert.deepEqual(res.data, { echoedAction: 'lab_build_circuit', count: 2 })
      assert.ok(typeof res.durationMs === 'number')
    } finally {
      tab.close()
    }
  } finally {
    await srv.close()
  }
})

test('MCP server handles initialize, tools/list, tools/call and real stdio JSON-RPC framing', async () => {
  const srv = createBridgeServer({ host: '127.0.0.1', port: 0 })
  const { url } = await srv.listen()
  const tab = await connectFakeBrowser(url, ({ action }) => ({
    ok: true,
    data: { pong: true, via: action },
  }))

  try {
    const init = await handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }, { url })
    assert.equal(init.result.serverInfo.name, 'learn-esp32-lab')

    const listed = await handleMcpRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, { url })
    assert.equal(listed.result.tools.length, MCP_TOOLS.length)
    assert.ok(listed.result.tools.some((t) => t.name === 'lab_build_circuit'))

    const called = await handleMcpRequest(
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'lab_status', arguments: {} } },
      { url },
    )
    assert.equal(called.result.isError, false)
    const parsed = JSON.parse(called.result.content[0].text)
    assert.equal(parsed.ok, true)
    assert.equal(parsed.data.connectedClients, 1)
    assert.equal(parsed.data.browser.pong, true)

    // Real stdio subprocess framing test
    const mcpPath = path.resolve(import.meta.dirname, 'mcp-server.mjs')
    const child = spawn(process.execPath, [mcpPath], {
      env: { ...process.env, ESP32_LAB_URL: url },
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    const linePromise = new Promise((resolve, reject) => {
      let out = ''
      const timer = setTimeout(() => reject(new Error('MCP stdio timed out')), 5000)
      child.stdout.on('data', (chunk) => {
        out += chunk.toString('utf8')
        if (out.includes('\n')) {
          clearTimeout(timer)
          resolve(JSON.parse(out.split('\n')[0]))
        }
      })
      child.on('error', reject)
    })

    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'tools/list' }) + '\n')
    const stdioReply = await linePromise
    assert.equal(stdioReply.id, 9)
    assert.ok(stdioReply.result.tools.length >= 18)
    child.kill('SIGTERM')

    // Real CLI subprocess test with boolean flag (--json) placed BEFORE subcommand (status)
    const cliPath = path.resolve(import.meta.dirname, 'cli.mjs')
    const cliOut = await new Promise((resolve, reject) => {
      const p = spawn(process.execPath, [cliPath, '--url', url, '--json', 'status'], {
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      let out = ''
      let err = ''
      p.stdout.on('data', (c) => { out += c.toString('utf8') })
      p.stderr.on('data', (c) => { err += c.toString('utf8') })
      p.on('error', reject)
      p.on('close', (code) => resolve({ code, out, err }))
    })
    assert.equal(cliOut.code, 0, `CLI status failed: ${cliOut.err}`)
    const cliJson = JSON.parse(cliOut.out)
    assert.equal(cliJson.ok, true)
    assert.equal(cliJson.data.connectedClients, 1)
  } finally {
    tab.close()
    await srv.close()
  }
})
