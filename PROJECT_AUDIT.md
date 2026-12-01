# PROJECT_AUDIT.md — Learn ESP32 IoT Simulator

**Date:** 2026-12-01  
**Auditor:** Jcode Lead Agent  
**Repository:** /home/tsuna/project/iot_learn

---

## 1. Current Architecture

### Technology Stack
| Layer | Technology | Version |
|-------|------------|---------|
| Frontend Framework | React | 19.3.1 |
| Build Tool | Vite | 8.4.0 |
| Language | JavaScript (ESM) | — |
| Styling | CSS (custom, no framework) | — |
| Backend | Axum (Rust) | 0.8 / edition 2024 |
| Testing | Node.js built-in test runner | — |
| Linting | ESLint | 10.15.0 |

### Repository Structure
```
iot_learn/
├── my-app/                    # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx            # Main workspace shell with sidebar, lesson list, circuit panel
│   │   ├── Circuit.jsx        # SVG-based circuit visualization + controls
│   │   ├── IsoScene.jsx       # Isometric SVG scene renderer (hand-coded projection)
│   │   ├── isoHelpers.js      # Isometric math helpers (projector, shapes, wiring)
│   │   ├── simulation.js      # Simulation state engine (20 lesson kinds)
│   │   ├── lessons.js         # 20 lesson definitions (title, wiring, sketch, parts)
│   │   ├── Tutor.jsx          # AI tutor panel (calls /api/tutor via Axum)
│   │   ├── *.css              # Component-scoped stylesheets
│   │   └── *.test.js          # Unit tests (13 passing)
│   ├── package.json
│   └── vite.config.js         # Proxies /api → Axum (127.0.0.1:3001)
├── backend-axum/              # Rust Axum API server
│   ├── src/
│   │   ├── main.rs            # Entry point
│   │   ├── lib.rs             # Routes: /health, /models, /tutor
│   │   ├── gateway.rs         # Vercel AI Gateway integration
│   │   └── tests.rs           # 4 integration tests (passing)
│   └── Cargo.toml
└── README.md
```

### Rendering Approach
- **Current:** Hand-coded **SVG isometric projection** (`IsoScene.jsx`, `isoHelpers.js`)
  - `projector(s, cx, cy)` — axonometric projection matrix (cos 30°, 0.5 factor)
  - Primitive builders: `Box`, `Cyl`, `Wire`, `Callout`, `Esp32`, `Breadboard`, `Led`, `Resistor`, `Pot`, `Sonar`, `Car`, `Servo`, `Phone`, `Sun`
  - Per-lesson `scene(kind, state, P, t)` switch with 20 cases
  - CSS animations for glow, waves, dash, drops
- **Circuit.jsx:** Separate detailed SVG breadboard view (920×560 viewBox) with custom jumper routes
- **No Three.js, WebGL, or React Three Fiber** — pure SVG/CSS

### Simulation Architecture
- `getSimulation(lesson, running, elapsed, input, interaction)` — pure function
- Returns `{ kind, running, input, phase, leds[], level, status, ...lesson-specific fields }`
- 20 simulation kinds: `board`, `blink`, `switch`, `wifi`, `buzzer`, `touch`, `ring`, `rgb`, `light`, `distance`, `motor`, `gate`, `bluetooth`, `espnow`, `parking`, `pump`, `keypad`, `solar`, `radar`, `robot`
- Deterministic, time-based, input-driven — no physics engine

### State Management
- **App.jsx** owns all UI state: `activeId`, `completed[]`, `startedAt`, `elapsed`, `input`, `activeTab`, `category`
- `localStorage` persists completed lessons
- Circuit receives `running`, `elapsed`, `input`, `setInput` as props
- No global store (Context, Redux, Zustand) — prop drilling only

---

## 2. Existing Functionality (Working)

| Feature | Status | Location |
|---------|--------|----------|
| 20 lessons defined with title, category, summary, goal, parts, wiring, sketch | ✅ Complete | `lessons.js` |
| Simulation engine for all 20 lesson kinds | ✅ Complete | `simulation.js` |
| Lesson navigation (sidebar, category filter, prev/next) | ✅ Complete | `App.jsx` |
| Progress tracking (localStorage, progress bar) | ✅ Complete | `App.jsx` |
| Run/Pause/Reset simulation controls | ✅ Complete | `App.jsx`, `Circuit.jsx` |
| Input controls per lesson (range, toggle, keypad, touch piano) | ✅ Complete | `Circuit.jsx` |
| Live telemetry readout (status, elapsed time) | ✅ Complete | `Circuit.jsx` |
| Wiring guide + Arduino sketch tabs | ✅ Complete | `App.jsx` |
| AI Tutor panel (calls Axum → Vercel AI Gateway) | ✅ Complete | `Tutor.jsx`, `backend-axum` |
| Responsive layout (desktop, tablet, mobile breakpoints) | ✅ Complete | `App.css` |
| Unit tests (13 passing: lessons, simulation, app structure) | ✅ Passing | `*.test.js` |
| Lint clean (after fixes) | ✅ Passing | `eslint.config.js` |
| Production build succeeds | ✅ Passing | `vite build` |
| Axum backend: /health, /models, /tutor endpoints | ✅ Passing | `backend-axum` |

---

## 3. Broken / Incomplete Functionality

| Feature | Issue | Severity |
|---------|-------|----------|
| **No true 3D rendering** — SVG isometric only | Cannot rotate camera, no perspective, no raycasting, no object selection in 3D | Critical |
| **No camera controls** (pan, rotate, zoom) | Reference has WASD pan, Q/E rotate, scroll zoom | Critical |
| **No component interaction in 3D** | Reference: click components to highlight/inspect | High |
| **No schematic panel** | Reference shows visual schematic per lesson | High |
| **No per-lesson pinout table** | Reference shows wiring table with pin, connects-to, function | High |
| **Code editor not interactive** | Reference: delay values are editable buttons; copy/run buttons | Medium |
| **No serial monitor simulation** | Reference: shows serial output when sketch runs | Medium |
| **No Components library page** | Reference: 13 components with descriptions, clickable | Medium |
| **No Example/Specifications tabs** | Reference has 4 tabs: Overview, Pinout, Example, Specifications | Medium |
| **No progress per lesson** | Reference shows progress per category (Basics: 0/20) | Low |
| **Lesson list pagination** | Reference: Earlier/More buttons for 20 lessons | Low |
| **3D view component labels** | Reference: buttons for "Two Lamps", "GPIO 2·4", "Blue LED", etc. | Low |

---

## 4. Missing Functionality (vs. Reference)

| Missing Feature | Reference Implementation |
|-----------------|-------------------------|
| **Three.js / React Three Fiber 3D engine** | WebGL canvas with orthographic camera, drag/zoom/rotate |
| **Reusable 3D component models** | ESP32, breadboard, LEDs, resistors, sensors, servos, motors as GLTF/Three.js meshes |
| **Component registry & circuit graph** | Declarative component definitions with terminals, pin metadata |
| **Wire routing in 3D** | Curved 3D tubes between terminals with color coding |
| **Real-time component animation** | LED glow, servo rotation, motor spin, ultrasonic waves |
| **Lesson-specific 3D scenes** | Each lesson loads a composed 3D scene (not hardcoded SVG switch) |
| **Schematic SVG generator** | Auto-generated from circuit graph (KiCad-style or custom) |
| **Pinout table generator** | Auto-generated from lesson wiring + component pin metadata |
| **Interactive code editor** | Monaco/CodeMirror with editable numeric literals (delay values) |
| **Serial monitor component** | Simulated output based on sketch logic (Serial.print parsing) |
| **Components explorer page** | Grid of 20+ components with 3D preview + description |
| **Keyboard shortcuts reference** | Modal with WASD, Q/E, scroll, click interactions |
| **Settings panel** | Theme, camera sensitivity, units, language |
| **Multi-language support** | i18n framework (reference has Language dropdown) |

---

## 5. Technical Debt

| Area | Debt | Impact |
|------|------|--------|
| **IsoScene.jsx** | 530+ lines, massive `scene()` switch, hardcoded coordinates per lesson | Unmaintainable, cannot extend |
| **Circuit.jsx** | 170+ lines, hardcoded SVG breadboard, duplicate visual logic | Duplication with IsoScene |
| **isoHelpers.js** | Exports unused (`projector`, `pinAt` not imported anywhere) | Dead code |
| **Simulation + Visual coupling** | `lesson.simulation` string drives both logic and visual kind | Tight coupling, hard to separate |
| **No TypeScript** | All `.js`/`.jsx` — no type safety for component props, simulation state | Runtime errors, poor DX |
| **Prop drilling** | `App` → `Circuit` → `Board` passes 5+ props | Scaling issues |
| **CSS organization** | 3 separate CSS files, no design tokens, magic values | Inconsistent theming |
| **No component abstraction** | Each lesson case hand-codes shapes, wires, labels | 20× duplication |
| **Test coverage gaps** | No integration tests, no visual regression, no E2E | Regression risk |

---

## 6. Reference Compatibility Analysis

| Reference Feature | Current | Gap | Migration Effort |
|-------------------|---------|-----|------------------|
| **3D Canvas (Three.js)** | SVG isometric | Complete rewrite of renderer | High (new engine) |
| **Camera Controls** | None | New input handling + camera system | Medium |
| **Component Library** | Hardcoded per-lesson shapes | New declarative component system | High |
| **Circuit Graph** | Implicit in SVG paths | Explicit graph with terminals | Medium |
| **Schematic Panel** | None | SVG generator from graph | Medium |
| **Pinout Table** | None | Auto-generated from wiring | Low |
| **Code Editor** | Static `<pre><code>` | Interactive editor (Monaco) | Medium |
| **Serial Monitor** | None | Simulated output parser | Medium |
| **Components Page** | None | New page + 3D previews | Medium |
| **Tabs (Overview/Pinout/Example/Specs)** | Only Wiring/Sketch | Extend tab system | Low |
| **Lesson Pagination** | All 20 in sidebar | Paginated carousel | Low |
| **Progress by Category** | Flat list | Group by category | Low |
| **Settings/Language** | None | New panels + i18n | Medium |

---

## 7. Recommended Strategy: **Phase C — Refactor Selected Modules + Phase D — Reconstruct Missing Components**

**Do NOT do A (restore Git revision)** — no evidence a working Three.js version exists in history.  
**Do NOT do B (repair current)** — SVG isometric fundamentally cannot become true 3D.  
**Do NOT do D (full reconstruct)** — simulation engine, lessons data, UI shell, tests, backend are solid; keep them.

### Preservation Priority (Keep As-Is)
1. `simulation.js` — pure, tested, 20 kinds working
2. `lessons.js` — all 20 lessons with complete metadata
3. `App.jsx` shell — sidebar, progress, navigation, tabs (extend, don't replace)
4. `Tutor.jsx` + `backend-axum` — working AI integration
5. Unit tests — extend for new modules
5. CSS design system — extract tokens, migrate to CSS variables

### Reconstruction Priority (Build New)
1. **3D Rendering Engine** — Three.js + React Three Fiber + Drei (orthographic camera, controls)
2. **Component Registry** — TypeScript definitions for 20+ component types with terminals, pin metadata, 3D models
3. **Circuit Graph** — JSON-serializable graph: nodes (components), edges (wires), positions
4. **Scene Composer** — Per-lesson scene definition (declarative, data-driven)
5. **Schematic Generator** — SVG from circuit graph (topological layout)
6. **Pinout Table** — Auto-generated from lesson wiring + component pins
7. **Interactive Code Editor** — Monaco Editor with editable literals
8. **Serial Monitor** — Simulated output based on sketch patterns
9. **Components Explorer** — New route/page with 3D previews
10. **Camera Controls** — OrbitControls (pan/rotate/zoom) + keyboard (WASD/QE)

### Migration Path
| Phase | Action | Files Affected |
|-------|--------|----------------|
| 0 | Audit complete (this doc) | — |
| 1 | Add Three.js/R3F deps, TypeScript setup | `package.json`, `tsconfig.json`, `vite.config.ts` |
| 2 | Create `src/engine/` — ComponentRegistry, CircuitGraph, SceneComposer | New files |
| 3 | Create `src/components/three/` — Canvas, CameraControls, Component3D models | New files |
| 4 | Migrate `IsoScene.jsx` → `Scene3D.jsx` (R3F) | Replace IsoScene |
| 5 | Migrate `Circuit.jsx` → `Circuit3D.jsx` (breadboard + components) | Replace Circuit |
| 6 | Add `SchematicPanel`, `PinoutTable`, `CodeEditor`, `SerialMonitor` | New components |
| 7 | Extend `App.jsx` tabs, add Components page route | `App.jsx`, new `ComponentsPage.jsx` |
| 8 | Visual regression tests (Playwright) | `playwright.config.ts`, `tests/` |
| 9 | Performance audit, cleanup | — |

---

## 8. Prioritized Implementation Plan

| # | Task | Owner | Est. Effort | Dependencies |
|---|------|-------|-------------|--------------|
| 1 | **Setup: TypeScript + Three.js + R3F + Drei + Monaco** | Lead | 2h | — |
| 2 | **Component Registry & Type Definitions** | Lead | 3h | 1 |
| 3 | **Circuit Graph Data Model + Scene Composer** | Worker B | 3h | 2 |
| 4 | **3D Primitive Models (ESP32, Breadboard, LED, Resistor, Wire, Sensor, Servo, Motor)** | Worker A | 6h | 1, 2 |
| 5 | **R3F Canvas + Orthographic Camera + Controls (WASD/QE/Scroll)** | Worker A | 3h | 1, 4 |
| 6 | **Scene Composer: 20 Lesson Scene Definitions (data-driven)** | Worker B | 4h | 2, 3 |
| 7 | **Schematic Generator (SVG from CircuitGraph)** | Worker B | 3h | 3 |
| 8 | **Pinout Table Component (auto from wiring)** | Worker B | 2h | 3 |
| 9 | **Interactive Code Editor (Monaco) + Serial Monitor** | Worker C | 3h | 1 |
| 10 | **Components Explorer Page** | Worker A | 3h | 4, 5 |
| 11 | **App Integration: Replace IsoScene/Circuit, Extend Tabs, Add Routes** | Lead | 4h | 5, 6, 7, 8, 9 |
| 12 | **Visual Regression Tests (Playwright) + E2E** | Worker C | 3h | 11 |
| 13 | **Performance Optimization + Cleanup** | Lead | 2h | 11, 12 |
| 14 | **Documentation: ARCHITECTURE.md, IMPLEMENTATION_REPORT.md** | Lead | 1h | 13 |

**Total Estimated:** ~42 hours across 3 workers + Lead

---

## 9. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Three.js bundle size too large | Medium | High | Use tree-shaking, lazy-load lessons, code-split |
| 3D model creation time-consuming | High | Medium | Start with procedural Three.js geometries; GLTF later |
| Simulation/visual desync | Medium | High | Single source of truth: CircuitGraph drives both |
| Browser compatibility (WebGL) | Low | High | Fallback to SVG for unsupported clients |
| State management complexity | Medium | Medium | Keep simulation pure; React state only for UI |
| Worker coordination conflicts | Medium | Medium | Clear file ownership; git worktrees for parallel work |

---

## 10. Success Criteria (Definition of Done)

- [ ] All 20 lessons load in true 3D (WebGL) with camera controls
- [ ] Click any component → highlights, shows pinout tooltip
- [ ] Schematic panel shows accurate wiring diagram per lesson
- [ ] Pinout table matches reference (pin, connects-to, function)
- [ ] Code editor allows editing delay values; Copy/Run works
- [ ] Serial monitor shows simulated output when running
- [ ] Components page lists 20+ components with 3D previews
- [ ] Lesson pagination (Earlier/More) works
- [ ] Progress grouped by category (Basics, Wireless, Motion, etc.)
- [ ] All existing tests pass + new Playwright E2E tests pass
- [ ] Production build < 500KB gzipped (lazy-loaded lessons)
- [ ] 60 FPS on integrated GPU (Intel Iris Xe class)
- [ ] No console errors in production build
- [ ] Visual parity with reference at 1920×1080 and 375×667 viewports