#!/usr/bin/env node
/**
 * Learn ESP32 — Model Context Protocol (MCP) stdio Server
 *
 * Zero external dependencies — pure Node.js JSON-RPC 2.0 over stdin/stdout.
 * Compatible with Antigravity CLI, Claude Code, Codex CLI, OpenCode, and any MCP client.
 * Never prints logs to stdout (only valid JSON-RPC frames); diagnostics go to stderr.
 */

import { getBridgeStatus, sendBridgeCommand } from './client.mjs'

const SERVER_INFO = {
  name: 'learn-esp32-lab',
  version: '1.0.0',
}

export const MCP_TOOLS = [
  {
    name: 'lab_status',
    description:
      'Check whether the local Learn ESP32 Agent Bridge and a live browser tab are connected, plus current mode, lesson, board variant, and ERC safety.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'lab_catalog',
    description:
      'Discover all 45 hardware parts available in Free IoT Lab (including SmartGrip & GENU-Flex parts) along with their catalog keys, definition types, default props, and valid pin IDs.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Optional filter: all, led, passive, sensor, display, actuator, power',
        },
        query: { type: 'string', description: 'Optional search substring (e.g. "mpu6050", "led", "220", "servo")' },
        includePins: { type: 'boolean', description: 'Include pin IDs per item (default true)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_pins',
    description:
      'List exact valid pin IDs and directions for a component instance ID (e.g. "esp32-1"), catalog key (e.g. "led-red"), component type (e.g. "mpu6050-module"), or "breadboard".',
    inputSchema: {
      type: 'object',
      required: ['target'],
      properties: {
        target: { type: 'string', description: 'Instance ID, catalog key, definitionId, or "breadboard"' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_state',
    description:
      'Read the compact live state of the Free IoT Lab bench: components, wires, GPIO modes/PWM, real-time ERC safety faults, energized components, and optional Arduino C++ sketch.',
    inputSchema: {
      type: 'object',
      properties: {
        includeSketch: { type: 'boolean', description: 'Include auto-generated Arduino C++ sketch (default false)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_build_circuit',
    description:
      'RECOMMENDED single-call atomic circuit builder. Places multiple parts with symbolic refs (e.g. "r1", "led1"), wires them with shorthand ["esp32-1:18", "r1:a"], sets GPIO/PWM, checks ERC safety, optionally powers on, and returns full state + Arduino sketch in ONE round trip.',
    inputSchema: {
      type: 'object',
      properties: {
        reset: { type: 'boolean', description: 'Start from a clean blank ESP32 + Breadboard bench (default true)' },
        boardVariant: {
          type: 'string',
          enum: ['esp32-wroom-32', 'esp32-c3'],
          description: 'Optional ESP32 board variant',
        },
        parts: {
          type: 'array',
          description: 'Components to place on the bench',
          items: {
            type: 'object',
            properties: {
              ref: { type: 'string', description: 'Symbolic alias used in wires (e.g. "r1", "led1")' },
              type: { type: 'string', description: 'Catalog key (e.g. "led-red", "res-220") or definitionId (e.g. "led", "resistor")' },
              key: { type: 'string', description: 'Alternative to type: exact catalog key' },
              props: { type: 'object', description: 'Optional component properties (e.g. { ohms: 220, color: "#ef4444" })' },
              x: { type: 'number' },
              y: { type: 'number' },
              z: { type: 'number' },
              rotDeg: { type: 'number' },
            },
          },
        },
        wires: {
          type: 'array',
          description: 'Wire list: each entry is either ["fromCompOrRef:pin", "toCompOrRef:pin"] or { from, to, color? }',
          items: {},
        },
        gpio: {
          type: 'object',
          description: 'Map of GPIO pin number to mode ("LOW" | "HIGH" | "BLINK" | "PWM"), e.g. { "18": "BLINK" }',
        },
        pwm: {
          type: 'object',
          description: 'Map of GPIO pin number to PWM duty 0..100, e.g. { "18": 75 }',
        },
        run: { type: 'boolean', description: 'Turn simulation power ON if ERC safeToPower is true' },
        includeSketch: { type: 'boolean', description: 'Include generated Arduino C++ sketch in response (default true)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_reset',
    description: 'Enter Free IoT Lab with a clean blank ESP32 + Breadboard bench.',
    inputSchema: {
      type: 'object',
      properties: {
        boardVariant: { type: 'string', enum: ['esp32-wroom-32', 'esp32-c3'] },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_load_template',
    description: 'Load a built-in Free IoT Lab circuit template.',
    inputSchema: {
      type: 'object',
      required: ['templateId'],
      properties: {
        templateId: {
          type: 'string',
          enum: ['blank', 'traffic-light', 'alarm-buzzer', 'servo-indicator', 'smartgrip-lab', 'genuflex-lab'],
        },
        includeSketch: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_add_part',
    description: 'Add a single component onto the 3D bench and return its assigned ID and valid pins.',
    inputSchema: {
      type: 'object',
      required: ['type'],
      properties: {
        type: { type: 'string', description: 'Catalog key or definitionId (e.g. "led-red", "resistor", "mpu6050-module")' },
        props: { type: 'object' },
        x: { type: 'number' },
        y: { type: 'number' },
        z: { type: 'number' },
        rotDeg: { type: 'number' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_move_part',
    description: 'Move, elevate (Y), or rotate an existing component on the 3D bench.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string' },
        x: { type: 'number' },
        y: { type: 'number' },
        z: { type: 'number' },
        dx: { type: 'number' },
        dy: { type: 'number' },
        dz: { type: 'number' },
        rotDeg: { type: 'number' },
        rotate90: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_remove_part',
    description: 'Remove a component (and any attached wires) from the bench.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_wire',
    description: 'Connect two pins with a jumper wire and immediately run ERC safety validation.',
    inputSchema: {
      type: 'object',
      required: ['from', 'to'],
      properties: {
        from: { type: 'string', description: 'Endpoint formatted as "componentId:pinId", e.g. "esp32-1:18"' },
        to: { type: 'string', description: 'Endpoint formatted as "componentId:pinId", e.g. "resistor-1:a"' },
        color: { type: 'string', description: 'Optional hex wire color (auto-assigned by signal type if omitted)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_unwire',
    description: 'Remove a jumper wire by wire ID or by its two endpoints.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        from: { type: 'string' },
        to: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_set_gpio',
    description: 'Set an ESP32 GPIO pin mode (LOW, HIGH, BLINK, PWM) and optional PWM duty (0..100).',
    inputSchema: {
      type: 'object',
      required: ['pin', 'mode'],
      properties: {
        pin: { type: 'string', description: 'GPIO number, e.g. "18"' },
        mode: { type: 'string', enum: ['LOW', 'HIGH', 'BLINK', 'PWM'] },
        pwm: { type: 'number', description: 'PWM duty percentage 0..100 when mode is PWM' },
        autoRun: { type: 'boolean', description: 'Auto-start simulation if ERC is safe (default true)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_set_power',
    description: 'Start or stop live circuit simulation (automatically blocked if ERC detects short circuits).',
    inputSchema: {
      type: 'object',
      required: ['running'],
      properties: { running: { type: 'boolean' } },
      additionalProperties: false,
    },
  },
  {
    name: 'lab_check_erc',
    description: 'Run real-time Electrical Rule Check (short circuits, 5V->3.3V overvoltage, missing LED resistors, reversed polarity, Dual-MPU6050 AD0 collisions).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'lab_get_sketch',
    description: 'Get the auto-generated Arduino C++ sketch matching the current custom Lab wiring.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'lesson_list',
    description: 'List all 22 interactive ESP32 lessons (including SmartGrip and GENU-Flex).',
    inputSchema: {
      type: 'object',
      properties: { category: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'lesson_open',
    description: 'Switch the app to a specific interactive 3D lesson (e.g. "blink", "smartgrip", "genu-flex").',
    inputSchema: {
      type: 'object',
      required: ['lessonId'],
      properties: { lessonId: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'camera_control',
    description: 'Adjust the 3D workspace camera (reset, rotateLeft, rotateRight, zoomIn, zoomOut, focus).',
    inputSchema: {
      type: 'object',
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['reset', 'rotateLeft', 'rotateRight', 'zoomIn', 'zoomOut', 'focus'] },
        target: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
      },
      additionalProperties: false,
    },
  },
]

export async function handleMcpRequest(msg, options = {}) {
  const { id, method, params } = msg ?? {}
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return null
  }
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    }
  }
  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} }
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } }
  }
  if (method === 'tools/call') {
    const toolName = params?.name
    const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {}
    let res
    if (toolName === 'lab_status') {
      const st = await getBridgeStatus(options.url)
      if (st.ok && st.connectedClients > 0) {
        const pingRes = await sendBridgeCommand('ping', {}, { url: st.bridgeUrl })
        res = { ok: true, data: { ...st, browser: pingRes.ok ? pingRes.data : null } }
      } else {
        res = st.ok ? { ok: true, data: st } : st
      }
    } else if (MCP_TOOLS.some((t) => t.name === toolName)) {
      res = await sendBridgeCommand(toolName, args, { url: options.url })
    } else {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown MCP tool "${toolName}"` },
      }
    }

    return {
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
        isError: !res.ok,
      },
    }
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  }
}

function startStdioServer() {
  let buffer = Buffer.alloc(0)
  let useContentLengthFraming = false

  function writeMessage(obj) {
    const json = JSON.stringify(obj)
    if (useContentLengthFraming) {
      const len = Buffer.byteLength(json, 'utf8')
      process.stdout.write(`Content-Length: ${len}\r\n\r\n${json}`)
    } else {
      process.stdout.write(`${json}\n`)
    }
  }

  async function processMessage(rawJson) {
    let msg
    try {
      msg = JSON.parse(rawJson)
    } catch {
      writeMessage({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
      return
    }
    try {
      const reply = await handleMcpRequest(msg)
      if (reply !== null && msg.id !== undefined) {
        writeMessage(reply)
      }
    } catch (err) {
      if (msg.id !== undefined) {
        writeMessage({
          jsonrpc: '2.0',
          id: msg.id,
          error: { code: -32603, message: err instanceof Error ? err.message : 'Internal error' },
        })
      }
    }
  }

  process.stdin.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk])
    while (buffer.length > 0) {
      const text = buffer.toString('utf8')
      if (text.startsWith('Content-Length:')) {
        useContentLengthFraming = true
        const sep = buffer.indexOf('\r\n\r\n')
        if (sep === -1) break
        const header = buffer.slice(0, sep).toString('utf8')
        const m = /Content-Length:\s*(\d+)/i.exec(header)
        if (!m) {
          buffer = Buffer.alloc(0)
          break
        }
        const bodyLen = Number(m[1])
        const bodyStart = sep + 4
        if (buffer.length < bodyStart + bodyLen) break
        const body = buffer.slice(bodyStart, bodyStart + bodyLen).toString('utf8')
        buffer = buffer.slice(bodyStart + bodyLen)
        void processMessage(body)
      } else {
        const nl = buffer.indexOf('\n')
        if (nl === -1) break
        const line = buffer.slice(0, nl).toString('utf8').trim()
        buffer = buffer.slice(nl + 1)
        if (line) void processMessage(line)
      }
    }
  })

  process.stdin.resume()
}

// Run stdio server only when executed directly (not when imported by unit tests)
const isDirectRun =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop() || '')
if (isDirectRun) {
  startStdioServer()
}
