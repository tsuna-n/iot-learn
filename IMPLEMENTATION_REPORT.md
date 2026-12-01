# Implementation Report — Learn ESP32 3D IoT Simulator

## 1. Executive Summary

The Learn ESP32 project (`/home/tsuna/project/iot_learn`) has been reconstructed from a flat 2D SVG circuit preview into a genuine interactive **Three.js / React Three Fiber 3D learning and simulation platform** modeled after `https://learn-esp32.vercel.app/` across all 20 lessons, while preserving every existing working module (`lessons.js`, `simulation.js`, `Tutor.jsx`, `backend-axum/`, and user-added `IsoScene.jsx` / `isoHelpers.js`).

## 2. What Was Built

### Phase 0 & 1 — Audit, Reference Analysis & Tooling
- Audited repository structure, baseline tests, lint, build, and Rust `backend-axum/` (`PROJECT_AUDIT.md`).
- Inspected `https://learn-esp32.vercel.app/` live in Playwright and captured visual reference screenshots (`REFERENCE_ANALYSIS.md`, `screenshots/ref-*.png`).
- Designed clean separation between rendering, simulation, and UI (`ARCHITECTURE.md`).
- Configured TypeScript (`tsconfig.json`, `pnpm --dir my-app typecheck`), Vite 8 code-splitting (`vite.config.ts`), ESLint flat config with `typescript-eslint`, and added `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, and `zustand`.

### Phase 2 — Pure Simulation Engine, Circuit Graph & Authoritative Store
- `my-app/src/engine/types.ts`: Strict TypeScript contracts for 3D transforms, component terminals, wires, pinout specs, GPIO states, Serial entries, and simulation snapshots.
- `my-app/src/engine/esp32Pinout.ts`: Variant-aware hardware capability validator distinguishing **Classic ESP32-WROOM-32** (34 GPIO, ADC1/ADC2, Wi-Fi + ADC2 restriction check, input-only GPIO 34–39, strapping pins, hardware Touch, Bluetooth Classic + BLE) from **ESP32-C3** (RISC-V GPIO 0–21, no GPIO 25–39, no hardware Touch, BLE 5.0 only).
- `my-app/src/engine/componentRegistry.ts`: Modular registry of **28 reusable IoT components** (ESP32 DevKit, 400/830pt Breadboard, 5mm LED, RGB LED, 12-pixel WS2812 Ring, Axial Resistor, Potentiometer, Piezo Buzzer, Reed Switch + Hinged Fridge Door, Capacitive Touch Pad, Photoresistor LDR + Lamp, HC-SR04 Ultrasonic Sensor, 0.96" I2C OLED, 16×2 LCD, SG90 Servo, DC Motor + Wheel, IR Break-Beam Pair, Smartphone Controller, Secondary ESP32 Peer, Soil Moisture Probe + Mini Pump, 4×3 Matrix Keypad, Solar Panel + Dual LDRs, 2-DOF Articulated Robot Arm, etc.), each defining named 3D local-space connection terminals.
- `my-app/src/engine/circuitGraph.ts`: World-space 3D terminal coordinate resolver (`resolveSceneWires`) and deterministic circuit validator (`validateCircuit`).
- `my-app/src/engine/simulationEngine.ts`: Behavioral simulation engine wrapping `src/simulation.js` with live inline sketch parameter overrides (`blinkDelay`, `alarmDelay`, `darkThreshold`, `dryThreshold`, `radarSpeed`), per-pin GPIO logic/voltage maps, deterministic Serial Monitor telemetry generation, and a clean `HardwareBridge` interface for future physical hardware integration.
- `my-app/src/engine/lessonScenes.ts`: Complete declarative 3D scene definitions for **all 20 lessons** (`meet-esp32` through `pick-and-place`), including 3D component transforms, jumper wires, synchronized pinout tables, floating 3D callouts, vector schematics, and editable sketch parameters.
- `my-app/src/store/useSimulatorStore.ts`: Single authoritative Zustand store driving the 3D scene, bench controls, right-side inspector, inline sketch parameters, Serial Monitor, board variant, and camera commands.

### Phase 3 — Real Three.js / React Three Fiber 3D Renderer & Studio UI
- `my-app/src/components/three/CameraRig.tsx`: True Orthographic (Isometric) + Perspective camera rig with `OrbitControls`, `WASD` pan, `Q`/`E` rotate, `+`/`-` zoom, `R` reset, smooth focus transitions, and viewport-sized frustum bounds.
- `my-app/src/components/three/WireRenderer.tsx`: Procedural `CatmullRomCurve3` arched 3D jumper wires with Dupont connector housings, hover/selection highlighting, and explicit WebGL geometry disposal on unmount.
- `my-app/src/components/three/ComponentModels.tsx`: Procedural 3D models for all 28 component types using `InstancedMesh` for ESP32 gold header pins and 420 breadboard contact holes, live `CanvasTexture` updates on the 0.96" OLED and 16×2 LCD displays, emissive LED/NeoPixel lighting, and `useFrame` animations (spinning motor wheel, hinged fridge door, servo gate/deadbolt/radar sweep, 2-DOF robot arm).
- `my-app/src/components/three/Scene3D.tsx` & `SceneCanvas.tsx`: Studio warm lighting, PCF soft shadows, architectural drafting grid, animated wireless packet arcs (Wi-Fi / Bluetooth / ESP-NOW), zero-portal 3D-to-2D projected callout coordinates (eliminating React 19 portal unmount race conditions), DPR clamping `[1, 2]`, and WebGL ErrorBoundary + `webglcontextlost` recovery.
- `my-app/src/components/ui/`:
  - `SchematicPanel.tsx`: Vector IEEE-style SVG schematic renderer (compact floating preview + full modal).
  - `PinoutTable.tsx`: Interactive pinout table with live GPIO voltage pills (`0.0V`/`3.3V`) and ESP32 vs ESP32-C3 variant compatibility alerts.
  - `InteractiveCodePanel.tsx`: Syntax-highlighted Arduino-ESP32 C++ viewer with clickable inline numeric parameters, Copy/Reset/Run controls, and live 115200-baud Serial Monitor.
  - `LessonControlsBar.tsx`: Synchronized interactive controls (toggles, range sliders, 4×3 keypad, 4-key touch piano with optional Web Audio piezo synthesizer).
  - `ComponentsDrawer.tsx`: Left floating drawer showing parts in the active 3D scene or the full 28-part catalog; clicking focuses the camera on the part.
  - `LessonCarousel.tsx`: Horizontal scrollable 20-lesson carousel with completion tracking persisted to `localStorage`.
  - `OverlayDrawers.tsx`: Lessons filter drawer, Reference & Shortcuts drawer (including explicit simulation fidelity disclosure), Settings drawer (ESP32 vs ESP32-C3 variant switch, camera projection, labels, schematic mini-card, Web Audio), and AI Tutor drawer embedding `Tutor.jsx`.
- `my-app/src/Circuit.jsx`, `App.jsx`, `App.css`, `index.css`: Warm architectural studio layout faithfully mirroring `learn-esp32.vercel.app` while maintaining full backward compatibility with `app.test.js` and `backend-axum/`.

## 3. Honest Simulation Boundaries

This platform clearly distinguishes its simulation fidelity inside the UI (`Reference` drawer and `Specifications` tab):
- **Behavioral Simulation:** GPIO states, PWM duty cycles, ADC values, sensor triggers, actuator motion, and Serial Monitor logs are modeled deterministically in JavaScript/TypeScript.
- **Circuit Graph Validation:** Validates 3D terminal connectivity and ESP32 vs ESP32-C3 pin constraints; it is not a SPICE analog/transient circuit solver.
- **Arduino Sketches:** Displays authentic Arduino-ESP32 3.x C++ code with live interactive parameter tuning; it does not emulate Xtensa/RISC-V machine code binaries.
- **Hardware Bridge:** Runs in virtual bench mode in the browser; a `HardwareBridge` interface is defined in `simulationEngine.ts` for future WebSerial/hardware integration.

## 4. Preserved Existing Modules
- `my-app/src/lessons.js` (untouched)
- `my-app/src/simulation.js` (untouched; wrapped by `simulationEngine.ts`)
- `my-app/src/Tutor.jsx` (untouched; embedded inside the AI Tutor drawer)
- `my-app/src/IsoScene.jsx` & `my-app/src/isoHelpers.js` (preserved; 2 baseline ESLint issues resolved in Phase 0)
- `backend-axum/` (untouched; all 4 Rust tests pass)
