# Learn ESP32 Lab

Interactive 3D ESP32 learning studio & Free IoT Wiring Lab with **23 hands-on lessons** (including **SmartGrip**, **GENU-Flex**, and the new **GENU-Flex V1 3D Wearable** lesson), **50 3D electronic components**, real-time **Electrical Rule Check (ERC)**, auto-generated Arduino C++ sketches, and a built-in **Agent CLI & MCP Bridge**.

> The browser simulation models each circuit's behavior deterministically. It does not compile or execute arbitrary Arduino firmware, and no physical board is required.

## Quick Start (Run Locally)

```bash
pnpm --dir my-app install --frozen-lockfile
pnpm dev
```

Open `http://localhost:5173` in your browser. Everything — all 23 lessons, the 50-part Free IoT Lab, ERC safety checks, and the local Agent CLI Bridge (`/__agent`) — works immediately with **one command**.

### Lesson 23 — `genu-flex-v1` (GENU-Flex V1 3D Wearable)

The newest lesson shows how the complete GENU-Flex V1 wearable knee brace fits a real human leg, with three live 3D postures: **Standing 3D** (`standing`), **Seated Rehab** (`seated`, drag the braced shin to flex 0°–135°), and **X-Ray IoT** (`xray`, translucent leg and enclosure revealing every internal board). Left/Right leg mirroring, 13 clickable wearable parts, a live OLED 0x3C, a 12-level resistance knob with Hall Detent lock feedback, an Emergency Release lever, and a 3D knee-angle protractor with the hold-target band all stay wired to the same Notion V1 telemetry as Lesson 22.

The catalog now also ships the **GENU-Flex V1 IoT** hardware set and its ready-made template:

- **New parts**: `lipo-battery-3v7` (3.7V Li-Po pouch), `vbat-divider-module` (100kΩ/100kΩ VBAT→ADC divider), `emergency-release-switch` (Active-LOW), `hall-detent-sensor` (A3144), and `i2c-hub-4ch` (4-channel 3.3V I2C hub)
- **Template**: `genuflex-v1-iot` — ESP32 + breadboard + I2C hub + 2× MPU6050 (0x68/0x69) + AS5600 (0x36) + OLED 0x3C + Li-Po + VBAT divider on GPIO0 + emergency release on GPIO2 + Hall detent on GPIO3 + status LED GPIO18 + calibration button GPIO19 + decoupling caps (passes ERC with 0 errors on both `esp32-wroom-32` and `esp32-c3`)
- **Safety rule**: never wire the raw 4.2V Li-Po straight into `3V3` / GPIO — route it through the VBAT divider or a TP4056 + 3.3V buck-boost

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
