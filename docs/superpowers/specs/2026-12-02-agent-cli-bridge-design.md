# Agent CLI Bridge & MCP Server — Design Spec

Date: 2026-12-02  
Project: Learn ESP32 (`my-app`)

## 1. Goal

Enable any external AI Agent CLI (Antigravity CLI, Claude Code, Codex CLI, OpenCode, Gemini CLI, or shell scripts) to connect directly to a live Learn ESP32 browser session and efficiently inspect, assemble, wire, verify (ERC), run, and read back circuits and lessons — without brittle GUI/Playwright automation and with minimal token/round-trip overhead.

## 2. Architecture

```
Agent CLI (MCP stdio OR terminal command)
   ├── my-app/agent-bridge/mcp-server.mjs  (JSON-RPC 2.0 MCP server over stdio)
   └── my-app/agent-bridge/cli.mjs         (Human & --json terminal CLI)
                │
                │ HTTP JSON over 127.0.0.1
                ▼
   my-app/agent-bridge/bridgeCore.mjs      (Pure Node HTTP + SSE relay)
   ├── Mounted directly inside my-app/vite.config.ts at /__agent/* (dev & preview)
   └── Optional standalone runner: my-app/agent-bridge/server.mjs (default :4317)
                ▲
                │ EventSource (SSE) + POST /__agent/reply (auto-reconnect)
                ▼
   Browser App (React 19 + Three.js + Zustand)
   ├── src/engine/agentBridgeRuntime.ts    (Pure command dispatcher + batch circuit builder)
   ├── src/hooks/useAgentBridge.ts         (SSE subscriber + enable/disable toggle + activity log)
   └── src/components/ui/AgentBridgePanel.tsx (Connection status, live log & 1-click Copy MCP/CLI setup)
```

### Security & Constraints
- **Localhost only**: Bridge binds/serves strictly on `127.0.0.1` (and rejects non-local/browser cross-origin requests without matching localhost origin).
- **Zero extra runtime npm dependencies**: Bridge core, CLI, and MCP server use only Node.js 22+ built-ins (`node:http`, `node:crypto`, `node:fs`, `node:path`, `node:readline`).
- **User control**: Browser app includes a live enable/disable switch (`allowRemoteControl`, default enabled in local dev/preview) and shows a compact live badge whenever an Agent CLI connects or executes commands.
- **No regressions**: All 22 lessons (including SmartGrip and GENU-Flex), 45 Free IoT Lab catalog items, ERC safety rules, and existing unit/E2E suites remain intact.

## 3. Wire Protocol (`/__agent/*`)

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/__agent/status` | `GET` | Returns `{ ok, bridgeVersion, connectedClients, lastSeenMs, pendingCommands, historyCount }`. |
| `/__agent/events?clientId=<id>` | `GET` (SSE) | Browser subscribes here. Receives `hello`, `ping` heartbeats (15s), and `cmd` events `{ id, action, params }`. |
| `/__agent/reply` | `POST` | Browser posts `{ id, ok, data?, error? }` to resolve the awaiting CLI/MCP HTTP call. |
| `/__agent/cmd` | `POST` | CLI/MCP posts `{ action, params?, timeoutMs? }`. Relay pushes `cmd` over SSE to active browser client and awaits matching reply (default 10s timeout). Returns `{ ok, data?, error?, durationMs }`. |
| `/__agent/history` | `GET` | Returns the last 25 executed agent commands (sanitized summary) for debugging/status. |

## 4. Token-Efficient Agent Command Set

Every action returns concise structured JSON with self-correcting error hints (valid part keys / pin IDs) when an agent passes an invalid name.

### Discovery & Inspection
- `ping` — Verify live browser bridge latency, current mode (`lab` | `lesson`), active lesson ID, and board variant.
- `lab_catalog` `{ category?, query?, includePins? }` — List matching parts from the 45-item `LAB_CATALOG` with `key`, `definitionId`, `name`, `model`, `category`, `defaultProps`, and valid `pins` (`id`, `label`, `direction`).
- `lab_pins` `{ target }` — Inspect every valid pin ID on a component instance ID (`esp32-1`, `led-1`), a catalog key (`led-red`), a `definitionId` (`mpu6050-module`), or `breadboard` (returns summarized rail & terminal coordinate format `top_pos1..23`, `a1..j23`).
- `lab_state` `{ includeSketch? }` — Compact snapshot of current Lab state (`sandboxMode`, `boardVariant`, `running`, `components`, `wires`, `gpioModes`, `gpioPwm`, `erc`, `liveEval`, optional `sketch`).

### High-Efficiency Atomic Circuit Builder
- `lab_build_circuit` `{ reset?, boardVariant?, parts?, wires?, gpio?, pwm?, run?, includeSketch? }`:
  - `parts`: Array of `{ ref?, type, key?, props?, x?, y?, z?, rotDeg? }`. Resolves catalog keys (`led-red`, `res-220`, `mpu6050-i2c`) OR raw `definitionId` (`led`, `resistor`, `mpu6050-module`). Maps symbolic `ref` (e.g. `"r1"`, `"led1"`) to the real component ID!
  - `wires`: Array of either `["fromCompOrRef:pin", "toCompOrRef:pin"]` or `{ from, to, color? }`. Supports fuzzy case-insensitive pin normalization + smart color auto-assignment (red for VCC/3V3, black for GND, orange/blue/green for signals) + self-correcting error listing exact valid pins if a pin is invalid.
  - `gpio`: Record of `{ "18": "HIGH" | "LOW" | "BLINK" | "PWM" }`, `pwm`: Record of `{ "18": 60 }`.
  - `run`: Starts simulation if `erc.safeToPower === true` (never forces power on when short circuit exists; clearly reports `powerBlockedByErc: true`).
  - Returns `{ ok, refs, addedIds, wiresAdded, wireErrors, erc, liveEval, sketch }` in ONE round trip!

### Granular Lab Operations
- `lab_reset` `{ boardVariant? }` — Open clean blank bench (`esp32-1` + `bb-1`).
- `lab_load_template` `{ templateId }` — Load any built-in Lab template (`blank`, `traffic-light`, `alarm-buzzer`, `servo-indicator`, `smartgrip-lab`, `genuflex-lab`).
- `lab_add_part` `{ type?, key?, ref?, props?, x?, y?, z?, rotDeg? }` — Add one component and return its assigned ID & valid pins.
- `lab_move_part` `{ id, x?, y?, z?, dx?, dy?, dz?, rotDeg?, rotate90? }` — Reposition or elevate a part cleanly.
- `lab_remove_part` `{ id }` — Remove a component and its attached wires.
- `lab_wire` `{ from, to, color? }` — Connect two endpoints (`"comp:pin"`).
- `lab_unwire` `{ id?, from?, to? }` — Remove a wire by ID or endpoints.
- `lab_set_gpio` `{ pin, mode, pwm? }` — Set GPIO mode (`LOW` | `HIGH` | `BLINK` | `PWM`) and duty cycle.
- `lab_set_power` `{ running }` — Start/stop live simulation (respecting ERC safety).
- `lab_check_erc` — Return full real-time ERC safety report (`safeToPower`, `errorCount`, `warningCount`, `faults`).
- `lab_get_sketch` — Return auto-generated Arduino C++ sketch matching current Lab wiring.

### Lessons & 3D Camera Control
- `lesson_list` `{ category? }` — List all 22 lessons (`id`, `number`, `title`, `category`).
- `lesson_open` `{ lessonId }` — Exit Lab mode if active and switch to the requested lesson (`smartgrip`, `genu-flex`, `blink`, etc.).
- `lesson_set_input` `{ input?, running? }` — Drive lesson interactive input slider (`0..100`) and run/pause state.
- `camera_control` `{ action, target? }` — Trigger `reset`, `rotateLeft`, `rotateRight`, `zoomIn`, `zoomOut`, or `focus`.

## 5. CLI & MCP Ergonomics

### Terminal CLI (`my-app/agent-bridge/cli.mjs`, invoked via `pnpm --dir my-app lab <cmd>`)
- Auto-discovers bridge URL via `--url`, `ESP32_LAB_URL`, or probing `http://127.0.0.1:5173/__agent`, `http://127.0.0.1:4173/__agent`, `http://127.0.0.1:4175/__agent`, `http://127.0.0.1:4317/__agent`.
- Supports `--json` flag for machine-readable stdout + concise human-readable default output.
- Subcommands: `status`, `catalog [query]`, `pins <target>`, `state`, `reset`, `template <id>`, `add <typeOrKey> [--ohms N] [--color #hex] [--x N] [--z N]`, `move <id> ...`, `rm <id>`, `wire <a:pin> <b:pin> [--color #hex]`, `unwire <id>`, `apply <file.json | ->`, `gpio <pin> <mode> [pwm]`, `run`, `stop`, `erc`, `sketch`, `lessons`, `lesson <id>`, `camera <action>`.

### MCP Server (`my-app/agent-bridge/mcp-server.mjs`, invoked via `pnpm --dir my-app lab:mcp` or `node my-app/agent-bridge/mcp-server.mjs`)
- Implements MCP over JSON-RPC 2.0 `stdio` (newline-delimited JSON + Content-Length header framing compatibility).
- Handles `initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`.
- Exposes focused high-value tools (`lab_status`, `lab_catalog`, `lab_pins`, `lab_state`, `lab_build_circuit`, `lab_add_part`, `lab_move_part`, `lab_remove_part`, `lab_wire`, `lab_unwire`, `lab_set_gpio`, `lab_set_power`, `lab_check_erc`, `lab_get_sketch`, `lab_reset`, `lab_load_template`, `lesson_list`, `lesson_open`, `camera_control`).

## 6. Browser UI Integration

- **Compact Live Badge**: When connected to the local bridge AND either an agent recently executed a command or user toggled the Agent CLI panel open, show a subtle status indicator in the Settings drawer (`Agent CLI Bridge`) and a small non-intrusive badge inside IoT Lab header.
- **Agent CLI Setup Panel (inside Settings Drawer + quick button from Lab Guide)**:
  - Connection indicator (`Connected to /__agent` / `Paused` / `Offline`).
  - Toggle switch: `Enable Agent CLI Control`.
  - Recent command log (last 8 commands with status badge & duration ms).
  - 1-click **Copy** buttons for:
    1. MCP JSON config snippet (works with Antigravity CLI, Claude Code, Codex, OpenCode).
    2. Quick CLI wiring command example (`pnpm --dir my-app lab apply ...`).

## 7. Verification Strategy

1. `my-app/src/engine/agentBridgeRuntime.test.ts` — Unit tests for catalog discovery, pin lookup + fuzzy suggestions, atomic `lab_build_circuit` with symbolic refs, ERC short-circuit power interlock, GPIO/PWM control, Arduino sketch generation, and lesson switching.
2. `my-app/agent-bridge/bridge.test.mjs` — Integration tests for `bridgeCore.mjs` HTTP+SSE round-trip, timeout handling, and `mcp-server.mjs` JSON-RPC `initialize` / `tools/list` / `tools/call`.
3. `my-app/e2e/verify-all.mjs` — Real Playwright browser session connected to Vite preview `/__agent/*`, executing `node my-app/agent-bridge/cli.mjs` as a real child process to run `status`, `catalog`, `apply` (LED + 220Ω circuit), `erc`, `sketch`, verifying the live 3D Lab DOM updates and capturing a screenshot (`screenshots/app-agent-cli-connected.png`) with zero console/page errors.
