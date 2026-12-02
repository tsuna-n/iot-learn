# Learn ESP32 Lab

Interactive 3D ESP32 learning studio & Free IoT Wiring Lab with **22 hands-on lessons** (including **SmartGrip** and **GENU-Flex**), **45 3D electronic components**, real-time **Electrical Rule Check (ERC)**, auto-generated Arduino C++ sketches, and a built-in **Agent CLI & MCP Bridge**.

> The browser simulation models each circuit's behavior deterministically. It does not compile or execute arbitrary Arduino firmware, and no physical board is required.

## Quick Start (Run Locally)

```bash
pnpm --dir my-app install --frozen-lockfile
pnpm dev
```

Open `http://localhost:5173` in your browser. Everything — all 22 lessons, the 45-part Free IoT Lab, ERC safety checks, and the local Agent CLI Bridge (`/__agent`) — works immediately with **one command**.

---

## Agent CLI & MCP Quickstart (3 Steps)

Connect any AI Agent CLI (**Antigravity CLI, Claude Code, Codex CLI, OpenCode**) or terminal script directly to the live 3D workspace:

1. **Start the app**: `pnpm dev` and open `http://localhost:5173`
2. **Check connection**:
   ```bash
   pnpm lab status
   ```
3. **Wire a complete circuit in 1 command**:
   ```bash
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
   JSON
   ```

Or register the zero-dependency **MCP Server (`stdio`)** once in your Agent CLI config (or click **📋 Copy MCP Config** inside **Settings** in the web app):

```json
{
  "mcpServers": {
    "learn-esp32": {
      "command": "node",
      "args": ["my-app/agent-bridge/mcp-server.mjs"]
    }
  }
}
```

Full Thai cheat sheet, templates & troubleshooting: **[AGENT_CLI_GUIDE.md](./AGENT_CLI_GUIDE.md)**

---

## Verify

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

## Hosting

Serve the Vite production bundle (`my-app/dist`). For Vercel static hosting, set the project root to `my-app` with the Vite preset and `dist` output. The Agent CLI Bridge only activates on `localhost` / `127.0.0.1` and stays cleanly idle on remote deployments.
