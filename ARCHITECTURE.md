# ARCHITECTURE.md — Learn ESP32 3D Learning & Simulation Platform

**Date:** 2026-12-01  
**Lead Architect:** Jcode Lead Agent  
**Reference:** https://learn-esp32.vercel.app/

---

## 1. Architectural Principles

1. **Strict Separation of Rendering and Simulation**
   - `src/engine/` contains pure TypeScript simulation logic, GPIO capability validation, circuit graph definitions, component metadata, and serial output modeling — zero React or Three.js dependencies.
   - `src/components/three/` contains React Three Fiber / Three.js WebGL scene rendering, camera rig, lighting, and reusable 3D component models.
   - `src/store/useSimulatorStore.ts` provides a **single authoritative Zustand store** shared by the 3D scene, control panels, schematic viewer, pinout table, interactive code editor, and serial monitor. No duplicated state across panels.
2. **Honest Simulation Boundaries**
   - **Behavioral Simulation (Implemented):** Deterministic, time- and input-driven simulation of all 20 ESP32 lessons, including GPIO digital states, LEDC PWM duty cycles, 12-bit ADC readings, capacitive touch, HC-SR04 echo timing, servo angles, DC motor RPM, WS2812 NeoPixel ring pixels, Wi-Fi/BLE/ESP-NOW event triggers, keypad matrix scanning, and interactive sketch parameter overrides (e.g., blink delay, alarm threshold).
   - **Circuit Graph & Pin Validation (Implemented):** Declarative node-and-wire circuit graph with terminal validation and variant-aware ESP32 GPIO capability checks (classic ESP32 DevKit v1 vs. ESP32-C3). This is a logical connectivity and electrical-safety rule validator, **not** a SPICE nodal analog solver.
   - **ESP32 Firmware Emulation (Not Emulated):** Arduino C++ sketches are not compiled to Xtensa/RISC-V machine code in the browser. Instead, editable numeric parameters in the sketch (such as `delay(500)` or alarm duration `3000`) directly parameterize the behavioral simulation engine and simulated Serial Monitor output.
   - **Real Hardware Connectivity (Interface Only):** A typed `HardwareBridge` interface is defined for future Web Serial API integration; all current sessions run in simulated bench mode with clear UI labeling.
3. **Preservation of Working Modules**
   - `my-app/src/lessons.js`, `my-app/src/simulation.js`, `my-app/src/Tutor.jsx`, `my-app/src/app.test.js`, `my-app/src/lessons.test.js`, `my-app/src/simulation.test.js`, and the Rust `backend-axum/` service remain intact and verified.
   - Existing user drafts (`IsoScene.jsx`, `IsoScene.css`, `isoHelpers.js`) are preserved untouched in the repository.

---

## 2. System Diagram

```mermaid
graph TD
    subgraph UI["Studio UI Layer (src/components/ui & App)"]
        Rail["Nav Rail (Home, Lessons, Components, Reference, Settings, Tutor)"]
        Info["Info Tabs (Overview, Pinout, Example, Specs)"]
        Code["Interactive Sketch Editor + Editable Params"]
        Serial["Serial Monitor"]
        Schem["Vector Schematic Panel"]
        Carousel["20-Lesson Carousel"]
        Tutor["AI Tutor (Tutor.jsx -> /api/tutor)"]
    end

    subgraph Store["Single Authoritative State (Zustand)"]
        State["useSimulatorStore\n- activeLessonId, completedLessons\n- running, elapsed, input, keypadCode\n- sketchParams (live editable overrides)\n- gpioStates, componentStates, serialLogs\n- cameraMode (ortho/persp), selectedId, showLabels"]
    end

    subgraph Engine["Pure Simulation & Circuit Engine (src/engine)"]
        Pinout["ESP32 Pinout & Capability Validator\n(Classic ESP32 vs ESP32-C3)"]
        Registry["IoT Component Registry (23+ components)"]
        Graph["Circuit Graph & Net Validator"]
        Sim["Simulation Engine + Event Scheduler\n(wraps & extends simulation.js)"]
        Lessons["20 Lesson Definitions & Declarative Scenes"]
        Bridge["HardwareBridge Interface (Simulated)"]
    end

    subgraph Three["3D WebGL Renderer (src/components/three)"]
        Canvas["SceneCanvas (R3F WebGL + Shadows)"]
        Cam["CameraRig (Ortho/Persp, Orbit, WASD/QE, Zoom, Reset)"]
        Models["Reusable 3D Component Library (23+ procedural models)"]
        Wires["3D CatmullRom Wire Renderer + Dupont Plugs"]
        Interact["Raycasting, Hover, Click-Select & 3D Drag Handles"]
    end

    subgraph Backend["Optional Rust Backend (backend-axum)"]
        Axum["Axum HTTP Server (/api/health, /api/models, /api/tutor)"]
    end

    UI <--> Store
    Store <--> Engine
    Store <--> Three
    Tutor --> Axum
```

---

## 3. Module Breakdown

### 3.1 Core Engine (`my-app/src/engine/`)

| Module | Responsibility |
| --- | --- |
| `types.ts` | Canonical TypeScript interfaces for components, pins, transforms, circuit graphs, scenes, GPIO states, simulation telemetry, schematics, pinout rows, sketch parameters, and serial messages. |
| `esp32Pinout.ts` | Authoritative pin capability tables for **ESP32-WROOM-32 DevKit (30/38-pin)** and **ESP32-C3 DevKitM-1**. Validates input-only pins (`34–39` on ESP32), ADC1 vs ADC2 (Wi-Fi conflict), touch channels (`T0–T9` on ESP32; none on ESP32-C3), DAC (`25, 26` on ESP32), strapping pins (`0, 2, 12, 15`), and flash pins (`6–11`). |
| `componentRegistry.ts` | Registry of all 23+ reusable IoT components (`esp32`, `breadboard`, `led`, `rgb-led`, `resistor`, `potentiometer`, `ldr`, `ultrasonic`, `oled`, `lcd`, `servo`, `stepper`, `dc-motor`, `h-bridge`, `ir-sensor`, `relay`, `water-pump`, `keypad`, `solar-panel`, `buzzer`, `reed-switch`, `neopixel-ring`, `wire`, `touch-pad`, `phone`, `robot-arm`, `fridge-door`, `obstacle`, `plant-pot`). Each entry defines ID, category, description, specifications, terminal positions, pin metadata, and default properties. |
| `circuitGraph.ts` | Builds and validates a `CircuitGraph` for any lesson scene: resolves component terminal world coordinates, checks terminal existence, validates ESP32 GPIO capabilities against the active board variant, and generates `PinoutRow[]` and schematic netlists. |
| `simulationEngine.ts` | Single authoritative behavioral simulation runner. Integrates with existing `src/simulation.js` while adding: live sketch parameter overrides (`delayMs`, `alarmMs`, `threshold`), per-pin `GpioPinState` map (voltage, mode, PWM duty, analog value), deterministic serial output generation, and `HardwareBridge` abstraction. |
| `lessonScenes.ts` | Declarative data-driven definitions for all **20 lessons**, combining component placements, 3D jumper wire connections, floating callouts, interactive controls, pinout tables, schematic descriptors, specifications, editable sketch parameters, and learning explanations. |

### 3.2 State Store (`my-app/src/store/`)

| Module | Responsibility |
| --- | --- |
| `useSimulatorStore.ts` | Zustand store managing active lesson, completion progress (persisted to `localStorage`), simulation clock/running state, interactive input value, keypad buffer, per-lesson sketch parameter overrides, derived `SimulationSnapshot` (GPIO states + component states + telemetry), Serial Monitor log buffer, 3D camera commands/projection mode, selected/hovered component, and active UI drawer/tab. |

### 3.3 3D Rendering Engine (`my-app/src/components/three/`)

| Module | Responsibility |
| --- | --- |
| `SceneCanvas.tsx` | React Three Fiber `<Canvas>` with warm studio lighting (hemisphere + directional key light with soft PCF shadows + rim light), subtle isometric drafting grid floor, WebGL context-loss / fallback boundary, and DPR clamping (`[1, 2]`) for smooth 60 FPS on integrated GPUs. |
| `CameraRig.tsx` | Supports both **Orthographic** (default isometric architectural view matching the reference) and **Perspective** cameras, smooth damping `OrbitControls` (drag to pan/orbit, scroll to zoom), keyboard controls (`W/A/S/D` pan, `Q/E` rotate ±45°/smooth, `+`/`-` zoom, `R` reset), and toolbar triggers (Turn Left, Turn Right, Zoom In, Zoom Out, Ortho/Persp toggle, Labels toggle, Reset). |
| `ComponentModels.tsx` | Reusable procedural Three.js 3D models for every component in the registry with shared geometries/materials and proper disposal: detailed ESP32-WROOM-32 DevKit (PCB, brushed metal RF shield, PCB antenna trace, gold 2×15 header pins, USB-C port, EN/BOOT tactile buttons, CP2102, AMS1117, glowing blue GPIO2 LED), Solderless Breadboard with `InstancedMesh` tie-point holes and red/blue power rails, 5mm LED & RGB LED with emissive glow halos, color-banded Resistors, rotatable Potentiometer knob, Photoresistor (LDR) with serpentine track, HC-SR04 Ultrasonic sensor with dual metallic transducers & animated echo rings, OLED & 16×2 LCD with dynamic canvas textures, SG90 Servo motor with rotating horn/arm, Stepper motor, DC Gearmotor with spinning wheel, L298N H-Bridge with heatsink, IR break-beam emitter/receiver + laser beam, Relay module, Water pump + tubing + potted plant + animated water drops, 4×3 Matrix Keypad with depressible keys, Tiltable Solar Panel with grid cells, Piezo Buzzer with sound waves, Fridge cabinet with draggable hinged door & Reed Switch, 12-LED WS2812 NeoPixel Ring, Capacitive Touch Pads, Smartphone screen, and 2-DOF Pick-and-Place Robot Arm. |
| `WireRenderer.tsx` | Smooth 3D `TubeGeometry` arched jumper wires (`CatmullRomCurve3`) connecting exact world-space component terminals with black Dupont connector housings and subtle hover/selection highlight. |
| `Scene3D.tsx` | Composes the active lesson scene from `lessonScenes.ts`, renders components, wires, interactive 3D drag handles (draggable fridge door, obstacle/car, sun/light orb, potentiometer knob), floating toggleable callout pins (`@react-three/drei` `<Html>`), and dispatches raycast click/hover events to Zustand. |

### 3.4 Studio UI Layer (`my-app/src/components/ui/`)

| Module | Responsibility |
| --- | --- |
| `SchematicPanel.tsx` | Clean interactive vector SVG circuit schematic generated from the lesson's circuit graph and schematic descriptor, rendered both as a collapsible mini-card inside the 3D stage and an expandable full modal. |
| `PinoutTable.tsx` | Structured pinout table (`PIN` with color dot | `CONNECTS TO` | `WHAT IT DOES`) synchronized with component selection in the 3D scene and ESP32 variant validation badges. |
| `InteractiveCodePanel.tsx` | Lightweight, zero-bloat syntax-highlighted Arduino C++ viewer/editor with inline clickable editable numeric literals (e.g., blink delay `500`, fridge alarm `3000`, night-light threshold `1500`) that live-update the simulation, Copy button, Run/Stop toggle, and integrated live **Serial Monitor** with timestamps, baud rate indicator (`115200`), and Clear/Stop controls. |
| `LessonControlsBar.tsx` | Contextual interactive bench controls synchronized with both the 3D scene and simulation store (sliders, switches, 4×3 keypad buttons, 4-key touch piano with Web Audio API optional tone synthesis, reset button, live telemetry badge). |
| `ComponentsDrawer.tsx` | Overlay drawer listing components in the current scene (plus full 23-component library toggle) with descriptions; clicking focuses/highlights the component in the 3D scene. |
| `LessonCarousel.tsx` | Bottom horizontal scrollable 20-lesson carousel with category badges, completion indicators, Earlier/More pagination buttons, and keyboard navigation. |
| `ReferenceModal.tsx` | Controls & keyboard shortcuts reference (`WASD`, `Q/E`, scroll, drag, click, `Space` run/pause, `R` reset), Settings (board variant ESP32 vs ESP32-C3, camera projection, audio tones, show callouts, high contrast/reduced motion), and AI Tutor integration (`Tutor.jsx`). |

---

## 4. Performance Strategy

- **Geometry & Material Reuse:** Common geometries (header pins, breadboard holes via `InstancedMesh`, resistor bodies, LED domes) are created once or memoized with `useMemo` and disposed on unmount.
- **No React Re-renders at 60Hz:** Continuous 3D animations (motor wheel rotation, radar sweep, wave pulses, LED pulsing) read mutable refs or Zustand `getState()` inside R3F `useFrame`, avoiding React tree reconciliation every animation frame.
- **DPR & Shadow Budgeting:** Canvas DPR capped at `[1, 2]`, shadow map sized at `1024×1024` for smooth rendering on integrated Intel Iris Xe / laptop GPUs.
- **Code Splitting:** Three.js / R3F vendor chunk separated in Vite `manualChunks`; no 15MB Monaco worker bloat.
- **Controlled Timers:** Single managed animation/clock loop when simulation is running, cleaned up reliably on unmount or pause.

---

## 5. Verification Plan

1. **Type Safety:** `pnpm --dir my-app typecheck` (`tsc --noEmit`) with strict mode enabled.
2. **Linting:** `pnpm --dir my-app lint` (ESLint covering `.js`, `.jsx`, `.ts`, `.tsx`).
3. **Unit Tests:** `pnpm --dir my-app test` covering:
   - Preserved legacy tests (`app.test.js`, `lessons.test.js`, `simulation.test.js`)
   - New engine tests (`esp32Pinout`, `componentRegistry`, `circuitGraph`, `simulationEngine`, `lessonScenes` across all 20 lessons)
4. **Production Build:** `pnpm --dir my-app build`.
5. **Backend Tests:** `cargo test --manifest-path backend-axum/Cargo.toml --locked`.
6. **Playwright Live E2E & Visual Verification:** Start Vite dev/preview server, load all 20 lessons in real Chromium via Playwright, verify controls mutate simulation state, test camera toolbar/keyboard, verify 0 console errors, capture desktop (1440×900) and mobile (390×844) comparison screenshots, and measure frame timing / bundle sizes.
