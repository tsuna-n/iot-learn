# Agent CLI Bridge & MCP Server Implementation Plan

> **For agentic workers:** Implement task-by-task cleanly with tests after every layer.

**Goal:** Build a zero-dependency local HTTP/SSE bridge inside Vite, a browser command runtime + UI status/copy panel, a terminal CLI (`esp32-lab`), and a standard `stdio` MCP server so any Agent CLI can connect and wire/verify/run circuits in Learn ESP32 effortlessly.

**Architecture:** `bridgeCore.mjs` runs as a Vite dev/preview middleware at `/__agent/*` (and optional standalone server). The browser app connects via `EventSource` in `useAgentBridge.ts` and executes commands through `agentBridgeRuntime.ts` against `useSandboxStore` and `useSimulatorStore`. Both `cli.mjs` and `mcp-server.mjs` call `/__agent/cmd` over `127.0.0.1` and receive compact JSON responses.

**Tech Stack:** Node.js 22+ built-ins (`http`, `readline`, `fs`, `path`, `crypto`), Vite 8 plugin hooks, React 19, Zustand 5, TypeScript, Playwright E2E.

## Global Constraints
- Zero new runtime npm dependencies in `my-app/package.json`.
- Localhost (`127.0.0.1`) only; never execute arbitrary JS (`eval` / `Function`).
- Preserve all 22 lessons, 45 Lab hardware parts, ERC checks, and existing tests with zero regressions.

---

### Task 1: Bridge Core & Vite Middleware Plugin
- **Create:** `my-app/agent-bridge/bridgeCore.mjs` (reusable HTTP/SSE router + command correlation + standalone `createBridgeServer`)
- **Create:** `my-app/agent-bridge/server.mjs` (optional standalone runner on `127.0.0.1:4317`)
- **Modify:** `my-app/vite.config.ts` (register `agentBridgePlugin()` on both `configureServer` and `configurePreviewServer`)

### Task 2: Browser Agent Bridge Runtime (`agentBridgeRuntime.ts`)
- **Create:** `my-app/src/engine/agentBridgeRuntime.ts`
- Implements every command: `ping`, `lab_catalog`, `lab_pins`, `lab_state`, `lab_build_circuit`, `lab_reset`, `lab_load_template`, `lab_add_part`, `lab_move_part`, `lab_remove_part`, `lab_wire`, `lab_unwire`, `lab_set_gpio`, `lab_set_power`, `lab_check_erc`, `lab_get_sketch`, `lesson_list`, `lesson_open`, `lesson_set_input`, `camera_control`.
- Includes symbolic ref resolution, fuzzy pin/catalog error hints, smart wire colors, and ERC safety interlock.

### Task 3: Browser SSE Hook & Agent CLI UI Panel
- **Create:** `my-app/src/hooks/useAgentBridge.ts` (SSE listener, auto-reconnect, live activity log store, enable/disable toggle)
- **Create:** `my-app/src/components/ui/AgentBridgePanel.tsx` (status pill, live log, 1-click Copy MCP config & CLI command)
- **Modify:** `my-app/src/App.jsx`, `my-app/src/components/ui/OverlayDrawers.tsx`, `my-app/src/components/ui/LabGuidePanel.tsx`, `my-app/src/App.css`

### Task 4: Zero-Dep CLI Tool & MCP Server (`stdio`)
- **Create:** `my-app/agent-bridge/cli.mjs` (auto-discovery, human + `--json` output, stdin/file `apply`, all subcommands)
- **Create:** `my-app/agent-bridge/mcp-server.mjs` (JSON-RPC 2.0 MCP over `stdio` exposing all structured tools + schemas)
- **Modify:** `my-app/package.json` (`lab`, `lab:mcp`, `lab:bridge` scripts)

### Task 5: Unit & Integration Tests
- **Create:** `my-app/src/engine/agentBridgeRuntime.test.ts`
- **Create:** `my-app/agent-bridge/bridge.test.mjs`
- **Modify:** `my-app/package.json` (`test` script includes `agent-bridge/*.test.mjs`)

### Task 6: Real CLI-to-Browser E2E Test & Full Verification
- **Modify:** `my-app/e2e/verify-all.mjs` (spawn real `cli.mjs` against live Vite preview `/__agent/*`, build & verify LED circuit live in browser, capture `screenshots/app-agent-cli-connected.png`)
- Run fresh `typecheck`, `lint`, `test`, `build`, `test:e2e`, and visually inspect screenshot.
