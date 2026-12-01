# REFERENCE_ANALYSIS.md — learn-esp32.vercel.app Deep Dive

**Date:** 2026-12-01  
**Analyst:** Jcode Lead Agent  
**Target URL:** https://learn-esp32.vercel.app/

---

## 1. Information Architecture

### Global Navigation (Persistent Header)
```
┌─────────────────────────────────────────────────────────────┐
│ Home | Lessons | Components | Reference | Settings | Language │
└─────────────────────────────────────────────────────────────┘
```
- Single-page application with hash routing (`#blink`, `#button`, etc.)
- Active lesson highlighted in Lessons panel

### Page Layout (Three-Column Responsive)
```
┌─────────────────┬──────────────────────────┬─────────────────┐
│  LEFT PANEL     │      CENTER (3D VIEW)    │   RIGHT PANEL   │
│  (Collapsible)  │                          │  (Stacked)      │
│                 │  ┌────────────────────┐  │ ┌─────────────┐ │
│  Components     │  │   3D CANVAS        │  │ │  Progress   │ │
│  Library        │  │   (Three.js)       │  │ │  Panel      │ │
│  (13 items)     │  │                    │  │ ├─────────────┤ │
│                 │  │  [Turn←] [Turn→]   │  │ │   Lesson    │ │
│                 │  │  [Zoom-] [Zoom+]   │  │ │  Info Tabs  │ │
│                 │  │  [Reset]           │  │ │             │ │
│                 │  └────────────────────┘  │ ├─────────────┤ │
│                 │                          │ │  Try It     │ │
│                 │                          │ │  Yourself   │ │
│                 │                          │ │  (Code Edit)│ │
│                 │                          │ ├─────────────┤ │
│                 │                          │ │  Schematic  │ │
│                 │                          │ └─────────────┘ │
└─────────────────┴──────────────────────────┴─────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ LESSONS CAROUSEL (Bottom, full-width)                       │
│ [Earlier]  Lesson 1  Lesson 2  ...  Lesson 20  [More]       │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. 3D Viewport (Center Panel)

### Camera System
- **Projection:** Orthographic (isometric default)
- **Controls:**
  - **Drag** / **WASD** → Pan (X/Z plane)
  - **Q / E** → Rotate around Y-axis (±90° steps apparent)
  - **Scroll** → Zoom (dolly)
  - **Toolbar Buttons:** Turn Left, Turn Right, Zoom Out, Zoom In, Reset View
- **Cursor:** Grab → Grabbing on drag
- **No perspective toggle observed** — orthographic only

### Scene Composition (Lesson 2: "Flash two LEDs")
```
3D Elements (clickable, highlighted on hover):
├── ESP32 Module (center-left)
│   ├── GPIO 2 pin → wire → Resistor → Red LED (left)
│   ├── GPIO 4 pin → wire → Resistor → Red LED (right)
│   └── Onboard Blue LED (GPIO 2) — glows with left LED
├── Breadboard (center-right)
│   ├── Power rails (red/blue lines)
│   ├── Component placement matching wiring
│   └── Wire tubes (curved, colored)
├── Component Labels (floating buttons):
│   ├── "Two Lamps" — highlights both LEDs
│   ├── "GPIO 2 · GPIO 4" — highlights pins
│   ├── "Blue LED" — highlights onboard LED
│   ├── "Resistors" — highlights both resistors
│   └── "GND" — highlights ground rail
└── Ground plane with subtle grid
```

### Visual Style
- **Lighting:** Single directional + ambient (soft shadows)
- **Materials:** PBR-ish — matte plastic for boards, emissive for LEDs
- **Colors:** 
  - ESP32: Dark green PCB, gold pins, silver shield
  - Breadboard: Beige with copper holes, red/blue power rails
  - Wires: Red (3V3), Black (GND), Orange/Yellow (GPIO), Green/Blue (signal)
  - LEDs: Red emissive when on, dim when off
  - Resistors: Beige body, color bands
- **Animations:** LED pulse (subtle), wire signal flow (not observed), servo rotation

### Interaction Model
- **Hover:** Component outline highlight + label button appears
- **Click:** Component selects → pinout table highlights row
- **Drag canvas:** Pan camera
- **No right-click context menu observed**

---

## 3. Right Panel — Stacked Sections

### 3.1 Progress Panel
```
┌──────────────────────────────────┐
│ Basics          ████████░░  0/20 │
│ [Progress bar]                   │
│ DEC 01, 2026   13:04:23          │
└──────────────────────────────────┘
```
- Category-based progress (Basics, Wireless, Motion, Sensors, Control)
- Real-time clock (client-side)

### 3.2 Lesson Information Tabs (4 tabs)
| Tab | Content |
|-----|---------|
| **Overview** | Description, bullet features, "What you'll learn" |
| **Pinout** | **Table**: Pin | Connects To | What It Does (per lesson wiring) |
| **Example** | Interactive code editor (see §5) |
| **Specifications** | Component specs, electrical characteristics, datasheet links |

**Pinout Table Example (Lesson 2):**
| Pin | Connects To | What It Does |
|-----|-------------|--------------|
| GPIO 2 | Resistor → left LED (+) | Also drives the blue LED on the board |
| GPIO 4 | Resistor → right LED (+) | Always the opposite of GPIO 2 |
| GND | − rail → both LEDs (−) | The short legs return the current to the board |

### 3.3 Try It Yourself (Code Editor)
```
┌────────────────────────────────────────┐
│ [Copy] [Run Sketch]                    │
├────────────────────────────────────────┤
│  1  const int LEFT = 2;  // board LED  │
│  2  const int RIGHT = 4;               │
│  3                                      │
│  4  void setup() {                     │
│  5    pinMode(LEFT, OUTPUT);           │
│  6    pinMode(RIGHT, OUTPUT);          │
│  7  }                                  │
│  8                                      │
│  9  void loop() {                      │
│ 10    digitalWrite(LEFT, HIGH);        │
│ 11    digitalWrite(RIGHT, LOW);        │
│ 12    delay( [500] );  ← EDITABLE BTN  │
│ 13    digitalWrite(LEFT, LOW);         │
│ 14    digitalWrite(RIGHT, HIGH);       │
│ 15    delay( [500] );  ← EDITABLE BTN  │
│ 16  }                                  │
├────────────────────────────────────────┤
│ Serial Monitor          [Stop Sketch]  │
│ > Hello from ESP32!                    │
│ > Uptime: 1000 ms                      │
│ > Uptime: 2000 ms                      │
└────────────────────────────────────────┘
```
- **Monaco Editor** (VS Code editor) with line numbers
- **Editable numeric literals** rendered as clickable buttons (inline)
- **Copy** button → copies to clipboard
- **Run Sketch** → starts simulation, shows serial output
- **Serial Monitor** — simulated output with timestamps
- **Stop Sketch** → halts simulation

### 3.4 Schematic Panel
```
┌────────────────────────────────────────┐
│ Schematic                              │
├────────────────────────────────────────┤
│  [SVG Diagram]                         │
│  ESP32 ◄──GPIO 2──[220Ω]──● Red LED   │
│       ◄──GPIO 4──[220Ω]──● Red LED   │
│       ◄──GND──────────────┴────────── │
│                                        │
│  "The board's own blue LED is on      │
│   GPIO 2 as well."                    │
└────────────────────────────────────────┘
```
- **Auto-generated SVG** (not hand-drawn per lesson)
- **Components labeled:** ESP32, GPIO pins, resistors (with Ω values), LEDs (with color)
- **Net-style routing** (orthogonal, not curved like 3D wires)
- **Explanatory text** below diagram

---

## 4. Bottom Panel — Lessons Carousel

### Structure
```
┌────────────────────────────────────────────────────────────┐
│ Lessons                              [Earlier] [More]      │
├────────────────────────────────────────────────────────────┤
│ ▸ Lesson 1: Meet the ESP32    (active)                     │
│   Lesson 2: Flash two LEDs                                    │
│   Lesson 3: Fridge alarm                                      │
│   ...                                                         │
│   Lesson 20: Pick and place                                   │
└────────────────────────────────────────────────────────────┘
```
- **20 lessons** in fixed order (matches `lessons.js`)
- **Pagination:** Earlier/More buttons (shows ~7 at a time)
- **Active lesson** highlighted with `▸` prefix and distinct style
- **Click** → loads lesson (hash route change)

### Lesson Categories (inferred from progress panel)
| Category | Lessons | Count |
|----------|---------|-------|
| Basics | 1–3 | 3 |
| Digital I/O | 4–6 | 3 |
| Wireless | 7–10 | 4 |
| Pulse & Sound | 11–12 | 2 |
| Sensors | 13–15 | 3 |
| Motion | 16–18 | 3 |
| Control Loops | 19–20 | 2 |
| **Total** | | **20** |

---

## 5. Components Library Page (Sidebar when "Components" nav active)

### 13 Components Listed
| Component | Description |
|-----------|-------------|
| Breadboard | Holes in each short row of five are joined underneath; each rail runs the whole length |
| 220 Ω resistor | Limits the current flowing through the circuit |
| 5 mm LED | Lights when current flows from the long leg (anode) to the short leg |
| Fridge with reed switch | Drag the door to open it. While shut, magnet holds reed switch closed |
| ESP32-WROOM-32 | Two 240 MHz cores, Wi-Fi and Bluetooth under one metal shield |
| USB-C port | Uploads sketches, powers the board and carries the serial monitor |
| Right pins | GPIOs 23–15, the serial pins, GND and 3V3 |
| Left pins | EN, analog-only pins 34–39, GPIOs 32–13, GND and VIN (5 V) |
| Blue LED (GPIO 2) | Wired to GPIO 2 — your sketch can switch it on |
| EN (reset) button | Restarts your sketch from the top |
| BOOT button | Hold while uploading if board won't flash. In sketch: GPIO 0, LOW while pressed |
| AMS1117 regulator | Turns 5 V from USB into 3.3 V the ESP32 runs on |
| CP2102 USB chip | Turns USB into serial so computer can talk to ESP32 |

### Interaction
- **Click component** → Shows in 3D view (isolated or highlighted)
- **Each item** = button with icon + title + description

---

## 6. Reference: Controls & Shortcuts (Modal/Page)

### Keyboard
| Key | Action |
|-----|--------|
| W / A / S / D | Pan camera (forward/left/back/right) |
| Q / E | Rotate camera left/right |
| Scroll | Zoom in/out |
| Drag (mouse) | Pan camera |
| Click component | Select / inspect |
| Escape | Deselect / close modals |

### Toolbar Buttons
| Button | Action |
|--------|--------|
| Turn Left | Rotate -90° |
| Turn Right | Rotate +90° |
| Zoom Out | Decrease zoom |
| Zoom In | Increase zoom |
| Reset View | Home position |

---

## 7. Visual Design System

### Colors (Observed)
```css
:root {
  --bg-primary: #fafafa;           /* Page background */
  --bg-panel: #ffffff;             /* Panel backgrounds */
  --bg-canvas: #f5f5f5;            /* 3D canvas background */
  --text-primary: #1a1a1a;         /* Headings */
  --text-secondary: #4a4a4a;       /* Body text */
  --text-muted: #888888;           /* Labels, timestamps */
  --accent-blue: #0066cc;          /* Links, active states */
  --accent-green: #2e7d32;         /* Success, running */
  --accent-red: #c62828;           /* Errors, stop */
  --accent-orange: #ef6c00;        /* Warnings, GPIO */
  --wire-red: #e53935;
  --wire-black: #212121;
  --wire-orange: #fb8c00;
  --wire-yellow: #fdd835;
  --wire-green: #43a047;
  --wire-blue: #1e88e5;
  --wire-purple: #8e24aa;
  --border-light: #e0e0e0;
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.08);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.12);
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
}
```

### Typography
- **UI Font:** System UI stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`)
- **Monospace:** `'JetBrains Mono', 'Fira Code', 'Monaco', monospace` (code editor, pinout table)
- **Sizes:** 12px base, 14px body, 16px headings, 20px h1

### Spacing
- **Grid:** 4px base unit
- **Panel padding:** 16px
- **Gap between panels:** 16px
- **Component gaps:** 8px

---

## 8. Technical Implementation Notes (Inferred)

### 3D Engine
- **Three.js** (r150+) with **React Three Fiber** + **Drei**
- **OrthographicCamera** with dynamic zoom
- **OrbitControls** (modified: no rotate by default, Q/E for rotation)
- **GLTFLoader** for component models (or procedural geometries)
- **InstancedMesh** for breadboard holes, LED arrays
- **Custom shaders** for LED glow, wire emission

### State Management
- **Zustand** or **Jotai** for global state (lesson, camera, selection)
- **React Context** for theme, settings
- **URL hash** for lesson routing (`#blink`, `#button`)

### Code Editor
- **@monaco-editor/react** with custom inline widget for numeric literals
- **Web Worker** for simulation (or main thread with `requestAnimationFrame`)
- **Serial output simulation** — parses `Serial.print*` patterns from sketch

### Schematic Generation
- **DAG layout** (topological sort) for component positioning
- **Orthogonal edge routing** (Manhattan-style)
- **SVG output** with `<defs>` for reusable symbols (resistor, LED, ESP32)

### Performance
- **Lazy load** lesson scenes (dynamic `import()`)
- **Code splitting** per lesson route
- **Texture atlas** for component materials
- **Frustum culling** automatic (Three.js)
- **Target:** 60 FPS on integrated GPU

---

## 9. Asset Inventory (Required for Reconstruction)

### 3D Models (Procedural or GLTF)
| Component | Complexity | Approach |
|-----------|------------|----------|
| ESP32 DevKit | High | GLTF (detailed) or procedural Box + pins |
| Breadboard | Medium | Procedural (InstancedMesh for holes) |
| 5mm LED | Low | Procedural Cylinder + Cone |
| Resistor (220Ω) | Low | Procedural Cylinder + color bands |
| Jumper Wire | Low | TubeGeometry (curved) |
| Reed Switch | Medium | Procedural Box + magnet |
| Ultrasonic (HC-SR04) | Medium | Procedural Box + cylinders |
| Servo (SG90) | Medium | Procedural Box + horn |
| DC Motor | Medium | Procedural Cylinder + shaft |
| H-Bridge (L298N) | High | GLTF or simplified Box |
| Potentiometer | Low | Procedural Cylinder + knob |
| NeoPixel Ring | Medium | InstancedMesh (12 LEDs) |
| OLED (SSD1306) | Low | Procedural Box + screen plane |
| Keypad (4×3) | Medium | Procedural Grid of buttons |
| Solar Panel | Low | Procedural Plane + frame |
| Water Pump | Medium | Procedural Box + tube |
| Buzzer (Piezo) | Low | Procedural Cylinder |
| IR Sensor | Low | Procedural Box + LED pair |

### Textures
- PCB pattern (ESP32, breadboard)
- Metal (pins, shields, screws)
- Plastic (component bodies)
- Emissive maps (LEDs, displays)

---

## 10. Gap Summary: Current vs. Reference

| Area | Current | Reference | Gap Size |
|------|---------|-----------|----------|
| **3D Engine** | SVG isometric | Three.js + R3F | **Complete rewrite** |
| **Camera** | None | Orbit + WASD/QE/Scroll | **New** |
| **Component System** | Hardcoded per-lesson | Declarative registry + 3D models | **New architecture** |
| **Scene Definition** | 500-line switch | Data-driven JSON/TS | **Refactor** |
| **Schematic** | None | Auto-generated SVG | **New** |
| **Pinout Table** | None | Auto-generated from wiring | **New** |
| **Code Editor** | Static `<pre>` | Monaco + inline widgets | **Replace** |
| **Serial Monitor** | None | Simulated output | **New** |
| **Components Page** | None | 13-item library + 3D preview | **New page** |
| **Lesson Carousel** | Sidebar list | Paginated bottom bar | **UI restructure** |
| **Progress by Category** | Flat list | Grouped progress bars | **Enhance** |
| **Tabs** | Wiring/Sketch | Overview/Pinout/Example/Specs | **Extend** |
| **Settings/Language** | None | Modal/pages | **New** |

---

## 11. Migration Strategy Confirmation

**CONFIRMED: Phase C (Refactor) + Phase D (Reconstruct)**

| Preserve (Zero Changes) | Extend (Modify) | Build New (Replace) |
|-------------------------|-----------------|---------------------|
| `simulation.js` | `App.jsx` (tabs, routing, state) | `IsoScene.jsx` → `Scene3D.tsx` |
| `lessons.js` | `Circuit.jsx` → `Circuit3D.tsx` | `isoHelpers.js` → `engine/` |
| `Tutor.jsx` + backend | `App.css` → design tokens | `SchematicPanel.tsx` |
| Unit tests | | `PinoutTable.tsx` |
| | | `CodeEditor.tsx` + `SerialMonitor.tsx` |
| | | `ComponentsPage.tsx` |
| | | `CameraControls.tsx` |
| | | `ComponentRegistry.ts` |
| | | `CircuitGraph.ts` |
| | | 20+ 3D component models |

**Next Step:** Begin Phase 1 — TypeScript + Three.js + R3F + Monaco setup