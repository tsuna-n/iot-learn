# Verification & Test Report — Learn ESP32 3D Studio

## 1. Automated Verification Summary

All quality gates passed with **exit code 0** on the final build:

| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Typecheck | `pnpm --dir my-app typecheck` | **PASS** | `tsc --noEmit` — 0 errors |
| ESLint Static Analysis | `pnpm --dir my-app lint` | **PASS** | `eslint .` — 0 errors, 0 warnings |
| Frontend Unit & Engine Tests | `pnpm --dir my-app test` | **PASS** | **17 / 17 passed** (`app.test.js`, `lessons.test.js`, `simulation.test.js`, `engine.test.ts`) |
| Production Bundle Build | `pnpm --dir my-app build` | **PASS** | Built in `325 ms`, zero warnings; initial JS `47.54 kB` gzip (`SceneCanvas` + `r3f-vendor` `237.79 kB` gzip lazy-loaded) |
| Rust Axum Backend Tests | `cargo test --manifest-path backend-axum/Cargo.toml --locked` | **PASS** | **4 / 4 passed** (health, validation, rate limiting, model requests) |
| Full-Stack Live E2E (`pnpm test:e2e`) | `my-app/e2e/verify-all.mjs` (Rust Axum + Vite Preview + Chromium WebGL) | **PASS** | **15 / 15 suites passed (100%)**: all 20 lessons × 4 tabs, 5 drawers, 5 live editable params, ESP32-C3 checks, persistence, mobile `390×844`, **0 console/page errors** |

## 2. Production Bundle Breakdown

| Asset | Raw Size | Gzipped Size | Loading Strategy |
| :--- | ---: | ---: | :--- |
| `dist/index.html` | `0.89 kB` | `0.45 kB` | Initial HTML |
| `dist/assets/index-*.css` | `26.12 kB` | `5.72 kB` | Initial CSS |
| `dist/assets/index-*.js` | `166.15 kB` | `47.18 kB` | Initial App Shell |
| `dist/assets/SceneCanvas-*.js` | `46.52 kB` | `10.16 kB` | Lazy-loaded 3D Stage |
| `dist/assets/r3f-vendor-*.js` | `1,104.05 kB` | `304.15 kB` | Lazy-loaded Three.js + R3F + Drei |

## 3. Live Browser E2E Test Coverage (Playwright)

Executed against `pnpm --dir my-app preview` (`http://127.0.0.1:4173/`) using Chromium with WebGL enabled:
- **Initial Load & Canvas Check:** Loaded in `2.39 s` under software SwiftShader WebGL; verified `<canvas>` renders at `904 × 684 px` inside the desktop studio stage.
- **Simulation & Serial Monitor:** Started Lesson 2 (`Flash two LEDs`), verified live `RUNNING` state and timestamped Serial Monitor streaming (`[00:00.0] [ESP32] Setup complete · BLINK active`, `LED_RED=LOW LED_GREEN=HIGH`).
- **Inline Sketch Parameter Editing:** Clicked highlighted `500` ms chip inside the Arduino sketch, verified range slider popover opens and cleanly dismisses.
- **Components Drawer & Selection:** Opened `Parts` drawer (`6 in view` / `Full library (28)`), selected a component, verified floating `.selected-part-pill` renders centered without colliding with the drawer, and dismissed it.
- **ESP32 vs ESP32-C3 Pin Validation:** Switched target MCU in `Config` drawer to `ESP32-C3` on Lesson 3 (`Guard the fridge`, uses GPIO 23/18; verified GPIO capability alert displays cleanly in `PINOUT` tab) and restored Classic `ESP32 DevKit v1 (WROOM-32)`.
- **Vector Schematic Modal:** Opened full SVG schematic modal via `Schematic` button and closed cleanly.
- **3D Camera Controls:** Exercised `Rotate Right`, `Zoom In`, `ISO ↔ 3D` projection toggle, `Reset`, and mouse drag orbit directly on the WebGL `<canvas>`.
- **All 20 Lessons Live Smoke + Interactive Controls:** Iterated through every card in the bottom 20-lesson carousel, ran each simulation, exercised lesson-specific controls (Lesson 3 Fridge Door toggle, Lesson 6 Touch Piano pad, Lesson 7 NeoPixel 75% slider, Lesson 17 Keypad PIN `1-2-3-4` unlocking LCD + deadbolt servo, Lesson 20 Robot Arm 68% slider), and recorded live telemetry for all 20 lessons with **0 `console.error`s** and **0 `pageerror`s**.
- **Mobile Responsive Verification (`390×844`):** Loaded Lesson 2 on mobile viewport, ran simulation, and verified zero errors and clean stacked layout.

## 4. Bugs Discovered & Fixed During Live Browser Verification

1. **WebGL Canvas Collapsed Height (`150 px`):** `.circuit-stage` inside flex `.stage-column` did not expand to fill vertical space on initial paint. Fixed by giving `.circuit-stage` `flex: 1; display: flex; flex-direction: column;` and anchoring `.canvas-viewport > div:first-child` with `position: absolute; inset: 0;`. Verified final size `904 × 684 px`.
2. **OrthographicCamera `<Html distanceFactor>` 750× Label Blowup:** `@react-three/drei`'s `<Html distanceFactor={14}>` multiplied CSS scale by `camera.zoom * distanceFactor` under `OrthographicCamera`, enlarging callout buttons across the viewport. Resolved by replacing `<Html>` portals with a zero-portal 3D-to-2D projection overlay (`Vector3.project(camera)` in `useFrame`), which simultaneously eliminated React 19 portal `NotFoundError: removeChild` errors during fast lesson switching.
3. **Selection Pill Overlap with Components Drawer:** `.selected-part-pill` shared `top: 12px; left: 12px;` with `.stage-drawer`. Repositioned `.selected-part-pill` to centered top (`left: 50%; transform: translateX(-50%)`) so both remain accessible simultaneously.
4. **Lesson 3 Inline Parameter Default:** `fridge-alarm` `editableParams` displayed `0` instead of `20` for `delay(20)`. Corrected `defaultValue` to `20` in `lessonScenes.ts`.
5. **Overview Tab `Parts on Bench`:** Replaced undefined `activeLesson.why` section with structured `activeLesson.parts` pills matching `lessons.js`.

## 5. Visual Comparison Screenshots

| View | Reference Screenshot | Rebuilt 3D App Screenshot |
| :--- | :--- | :--- |
| Lesson 1 — Meet the ESP32 | — | `screenshots/app-desktop-lesson1-meet.png` |
| Lesson 2 — Flash two LEDs (Clean) | `screenshots/ref-desktop-blink-clean.png` | `screenshots/app-desktop-lesson2-blink-clean.png` |
| Lesson 2 — Flash two LEDs (Drawer + Pinout) | `screenshots/ref-desktop-blink.png` | `screenshots/app-desktop-lesson2-blink.png` |
| Lesson 3 — Guard the fridge (Door Open) | `screenshots/ref-lesson3-fridge.png` | `screenshots/app-desktop-lesson3-fridge.png` |
| Lesson 7 — Fill a ring of LEDs (NeoPixel) | — | `screenshots/app-desktop-lesson7-neopixel.png` |
| Lesson 17 — Keypad door lock (LCD + Servo) | — | `screenshots/app-desktop-lesson17-keypad.png` |
| Lesson 20 — Pick and place (2-DOF Robot Arm) | — | `screenshots/app-desktop-lesson20-robot.png` |
| Mobile Responsive (`390×844`) | — | `screenshots/app-mobile-lesson2-blink.png` |
