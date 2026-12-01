/**
 * Circuit.jsx — Interactive 3D Studio Stage matching learn-esp32.vercel.app
 * Hosts seamless transparent 3D Canvas, animated dashed SVG callout leader lines,
 * peripheral icon callout cards, SVG compass viewbar, draggable/resizable schematic card,
 * sleek floating bench controls, and Free IoT Lab Sandbox overlay.
 */

import { Suspense, lazy, useRef, useState } from 'react'
import { componentRegistry } from './engine/componentRegistry.ts'
import { getLessonScene } from './engine/lessonScenes.ts'
import { useSimulatorStore } from './store/useSimulatorStore.ts'
import { useSandboxStore } from './store/useSandboxStore.ts'
import { LessonControlsBar } from './components/ui/LessonControlsBar.tsx'
import { SchematicPanel } from './components/ui/SchematicPanel.tsx'
import { SandboxPanel } from './components/ui/SandboxPanel.tsx'
import { FeatureIconSvg } from './components/ui/RefIcons.tsx'
import { inferFeatureIcon } from './components/ui/iconMap.ts'

const SceneCanvas = lazy(() =>
  import('./components/three/SceneCanvas.tsx').then((m) => ({ default: m.SceneCanvas })),
)

const CALLOUT_PALETTE = ['#8f45b8', '#eeb12e', '#f86b1d', '#e0463c', '#2f78c4', '#26a586']

const LED_SWATCHES = [
  { name: 'Red', hex: '#e8392e' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Blue', hex: '#2b7de9' },
  { name: 'Purple', hex: '#8b5cf6' },
  { name: 'White', hex: '#f8fafc' },
]

const RESISTOR_CHOICES = [
  { ohms: 220, label: '220 Ω', note: 'About 6 mA: bright and safe.' },
  { ohms: 1000, label: '1 kΩ', note: 'About 1.3 mA: noticeably dimmer.' },
  { ohms: 10000, label: '10 kΩ', note: 'About 0.13 mA: barely glowing.' },
]

export default function Circuit({ lesson, onOpenSchematic, hideSandboxLauncher = false }) {
  const scene = getLessonScene(lesson.id)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)
  const cameraProjection = useSimulatorStore((s) => s.cameraProjection)
  const setCameraProjection = useSimulatorStore((s) => s.setCameraProjection)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const toggleLabels = useSimulatorStore((s) => s.toggleLabels)
  const showSchematicMini = useSimulatorStore((s) => s.showSchematicMini)
  const toggleSchematicMini = useSimulatorStore((s) => s.toggleSchematicMini)
  const selectedId = useSimulatorStore((s) => s.selectedComponentId)
  const setSelected = useSimulatorStore((s) => s.setSelectedComponent)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const ledColorOverrides = useSimulatorStore((s) => s.ledColorOverrides)
  const setLedColor = useSimulatorStore((s) => s.setLedColor)
  const resistorOhms = useSimulatorStore((s) => s.resistorOhms)
  const setResistorOhms = useSimulatorStore((s) => s.setResistorOhms)
  const sketchParams = useSimulatorStore((s) => s.sketchParams[lesson.id] ?? {})
  const setSketchParam = useSimulatorStore((s) => s.setSketchParam)
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const sandboxComponents = useSandboxStore((s) => s.components)
  const pendingPin = useSandboxStore((s) => s.pendingPin)
  const cancelPendingPin = useSandboxStore((s) => s.cancelPendingPin)
  const enterBlankBench = useSandboxStore((s) => s.enterBlankBench)
  const exitSandbox = useSandboxStore((s) => s.exitSandbox)
  const moveComponent = useSandboxStore((s) => s.moveComponent)
  const rotateComponent = useSandboxStore((s) => s.rotateComponent)
  const removeComponent = useSandboxStore((s) => s.removeComponent)
  const setLabToolMode = useSandboxStore((s) => s.setLabToolMode)

  const [hoveredCalloutId, setHoveredCalloutId] = useState(null)
  const [hoveredPinLabel, setHoveredPinLabel] = useState(null)

  const calloutHandlesRef = useRef({
    cards: new Map(),
    paths: new Map(),
    hotspots: new Map(),
  })
  const compassNeedleRef = useRef(null)

  const activeParts = sandboxMode ? sandboxComponents : scene.components
  const selectedInst = selectedId ? activeParts.find((c) => c.id === selectedId) : null
  const selectedDef = selectedInst ? componentRegistry.get(selectedInst.definitionId) : null

  return (
    <div className="circuit-stage">
      <div className="canvas-viewport">
        <Suspense
          fallback={
            <div className="canvas-loading" role="status">
              Initializing 3D ESP32 Workbench…
            </div>
          }
        >
          <SceneCanvas
            calloutHandlesRef={calloutHandlesRef}
            compassNeedleRef={compassNeedleRef}
            onHoverPinLabel={setHoveredPinLabel}
          />
        </Suspense>

        {/* Live 3D Pin Hover & Active Wiring Guide Pill in Lab Wire Mode */}
        {sandboxMode && (pendingPin || hoveredPinLabel) && (
          <div
            className={`sandbox-pin-tooltip${pendingPin ? ' is-pending' : ''}`}
            role="status"
            aria-live="polite"
          >
            <span className="pin-dot" />
            {pendingPin ? (
              hoveredPinLabel && hoveredPinLabel !== pendingPin.label ? (
                <span>
                  ต่อสาย <b>{pendingPin.label}</b> ➔ <b>{hoveredPinLabel}</b> (คลิกเพื่อเชื่อม)
                </span>
              ) : (
                <span>
                  เริ่มจาก <b>{pendingPin.label}</b> → คลิกขาปลายทางบนอุปกรณ์ (หรือกด Esc)
                </span>
              )
            ) : (
              <span>
                คลิกขา <b>{hoveredPinLabel}</b> เพื่อเริ่มต่อสาย
              </span>
            )}
            {pendingPin && (
              <button
                type="button"
                className="pin-cancel-btn"
                onClick={cancelPendingPin}
                aria-label="ยกเลิกการต่อสาย"
              >
                ✕ ยกเลิก
              </button>
            )}
          </div>
        )}

        {/* Dashed SVG leader lines + pulsing anchor dots pointing from peripheral cards to 3D parts */}
        {showLabels && !sandboxMode && (
          <svg className="leaders" aria-hidden="true">
            {scene.callouts.map((c, idx) => {
              const accent = CALLOUT_PALETTE[idx % CALLOUT_PALETTE.length]
              const isHot = hoveredCalloutId === c.id || (c.componentId && c.componentId === selectedId)
              return (
                <g
                  key={c.id}
                  className={`leader${isHot ? ' is-hot' : ''}`}
                  style={{ ['--c']: accent }}
                >
                  <path
                    ref={(node) => {
                      if (node) calloutHandlesRef.current.paths.set(c.id, node)
                      else calloutHandlesRef.current.paths.delete(c.id)
                    }}
                  />
                  <g
                    className="hotspot"
                    ref={(node) => {
                      if (node) calloutHandlesRef.current.hotspots.set(c.id, node)
                      else calloutHandlesRef.current.hotspots.delete(c.id)
                    }}
                  >
                    <circle className="dot-halo" r="8" />
                    <circle className="dot-anchor" r="5.5" />
                  </g>
                </g>
              )
            })}
          </svg>
        )}

        {/* Peripheral Floating Icon Callout Cards */}
        {showLabels && !sandboxMode && (
          <div className="callout-overlay-layer" aria-label="3D component callouts">
            {scene.callouts.map((c, idx) => {
              const accent = CALLOUT_PALETTE[idx % CALLOUT_PALETTE.length]
              const isSelected = Boolean(c.componentId && c.componentId === selectedId)
              const iconName = inferFeatureIcon(`${c.title} ${c.subtitle}`, idx)
              return (
                <button
                  key={c.id}
                  ref={(node) => {
                    if (node) calloutHandlesRef.current.cards.set(c.id, node)
                    else calloutHandlesRef.current.cards.delete(c.id)
                  }}
                  type="button"
                  className={`scene-callout callout has-dot${isSelected ? ' is-selected' : ''}`}
                  style={{ ['--c']: accent, ['--w']: '226px' }}
                  onPointerEnter={() => setHoveredCalloutId(c.id)}
                  onPointerLeave={() => setHoveredCalloutId((prev) => (prev === c.id ? null : prev))}
                  onClick={() => {
                    if (c.componentId) {
                      setSelected(c.componentId)
                      dispatchCamera('focus', [c.position.x, 0.4, c.position.z])
                    }
                  }}
                >
                  <FeatureIconSvg name={iconName} className="callout-icon" />
                  <span className="callout-copy">
                    <h3>{c.title}</h3>
                    <p>{c.subtitle}</p>
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {/* Optional standalone sandbox toggle (when not hosted in sidebar vertical pill) */}
        {!hideSandboxLauncher && (
          <button
            type="button"
            className={`sandbox-launch-btn${sandboxMode ? ' is-active' : ''}`}
            onClick={() => (sandboxMode ? exitSandbox() : enterBlankBench(boardVariant, 'parts'))}
          >
            {sandboxMode ? '✕ ออกจาก IoT Lab' : '⚡ ทดลองต่อวงจรอิสระ (IoT Lab)'}
          </button>
        )}

        {/* Free IoT Wiring Sandbox Builder & Real-time Fault Alerts */}
        <SandboxPanel />

        {/* Selected Component floating inspector & live 3D parameter popover (LED color/rate, Resistor Ω) */}
        {selectedDef && selectedInst && (
          <div className={`selected-part-pill${sandboxMode ? ' is-sandbox' : ''}`} role="status" aria-live="polite">
            <div className="selected-part-head">
              <div>
                <strong>{selectedDef.name}</strong>
                <span>{selectedDef.description}</span>
              </div>
              <button
                type="button"
                className="mini-close-btn"
                onClick={() => setSelected(null)}
                aria-label="Clear component selection"
              >
                ×
              </button>
            </div>

            {selectedInst.definitionId === 'led' && (
              <div className="part-popover-controls">
                <div className="part-control-row">
                  <span className="part-control-label">LED colour</span>
                  <div className="led-swatches" role="radiogroup" aria-label="LED colour">
                    {LED_SWATCHES.map((sw) => {
                      const activeHex = ledColorOverrides[selectedInst.id] ?? String(selectedInst.properties.color ?? '#e8392e')
                      const isCurrent = activeHex.toLowerCase() === sw.hex.toLowerCase()
                      return (
                        <button
                          key={sw.name}
                          type="button"
                          className={`led-swatch${isCurrent ? ' is-active' : ''}`}
                          style={{ background: sw.hex }}
                          title={sw.name}
                          aria-label={`LED colour ${sw.name}`}
                          aria-checked={isCurrent}
                          role="radio"
                          onClick={() => setLedColor(selectedInst.id, sw.hex)}
                        />
                      )
                    })}
                  </div>
                </div>

                {scene.editableParams.some((p) => p.key === 'blinkDelay') && (
                  <label className="part-rate-row">
                    <span>
                      Each lamp lit for <b>{sketchParams.blinkDelay ?? 500} ms</b>
                    </span>
                    <input
                      type="range"
                      min={100}
                      max={1500}
                      step={50}
                      value={sketchParams.blinkDelay ?? 500}
                      onChange={(e) => setSketchParam(lesson.id, 'blinkDelay', Number(e.target.value))}
                    />
                  </label>
                )}
              </div>
            )}

            {selectedInst.definitionId === 'resistor' && (
              <div className="part-popover-controls">
                <span className="part-control-label">Resistance (changes 3D bands &amp; LED brightness)</span>
                <div className="resistor-choices" role="radiogroup" aria-label="Resistance value">
                  {RESISTOR_CHOICES.map((ch) => {
                    const isCurrent = resistorOhms === ch.ohms
                    return (
                      <button
                        key={ch.ohms}
                        type="button"
                        role="radio"
                        aria-checked={isCurrent}
                        className={`resistor-choice${isCurrent ? ' is-active' : ''}`}
                        onClick={() => setResistorOhms(ch.ohms)}
                      >
                        <strong>{ch.label}</strong>
                        <small>{ch.note}</small>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            {sandboxMode && (
              <div className="part-popover-controls lab-part-quick-actions">
                <span className="part-control-label">ขยับ / จัดวางอุปกรณ์นี้บน 3D</span>
                <div className="lab-quick-move-row">
                  <button type="button" onClick={() => moveComponent(selectedInst.id, -0.45, 0)} title="ซ้าย">←</button>
                  <button type="button" onClick={() => moveComponent(selectedInst.id, 0, -0.45)} title="ขึ้น">↑</button>
                  <button type="button" onClick={() => moveComponent(selectedInst.id, 0, 0.45)} title="ลง">↓</button>
                  <button type="button" onClick={() => moveComponent(selectedInst.id, 0.45, 0)} title="ขวา">→</button>
                  {selectedInst.id !== 'esp32-1' && selectedInst.id !== 'bb-1' && (
                    <button type="button" onClick={() => rotateComponent(selectedInst.id)} title="หมุน 90°">↻ หมุน</button>
                  )}
                  <button type="button" className="is-drag" onClick={() => setLabToolMode('move')}>✋ ลากบน 3D</button>
                  {selectedInst.id !== 'esp32-1' && (
                    <button
                      type="button"
                      className="is-del"
                      onClick={() => {
                        removeComponent(selectedInst.id, boardVariant)
                        setSelected(null)
                      }}
                    >
                      🗑 ลบ
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Sleek Interactive Bench Controls Floating Pill (hidden in DIY Lab mode to keep stage clean) */}
        {!sandboxMode && <LessonControlsBar lesson={lesson} />}

        {/* Bottom-Center Reference Viewbar */}
        <div className="viewbar" id="viewbar" role="toolbar" aria-label="3D view">
          <p className="view-hint">Drag or WASD to pan · Q / E to rotate · Scroll to zoom</p>

          <button
            type="button"
            title="Turn left (Q)"
            aria-label="Rotate camera left"
            onClick={() => dispatchCamera('rotateLeft')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4.5 10.5A8 8 0 1 1 6 17" />
              <path d="M4 5v5.8h5.8" />
            </svg>
          </button>

          <button
            type="button"
            title="Turn right (E)"
            aria-label="Rotate camera right"
            onClick={() => dispatchCamera('rotateRight')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19.5 10.5A8 8 0 1 0 18 17" />
              <path d="M20 5v5.8h-5.8" />
            </svg>
          </button>

          <span className="viewbar-sep" aria-hidden="true" />

          <button
            type="button"
            title="Zoom out (−)"
            aria-label="Zoom out"
            onClick={() => dispatchCamera('zoomOut')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14" />
            </svg>
          </button>

          <button
            type="button"
            title="Zoom in (+)"
            aria-label="Zoom in"
            onClick={() => dispatchCamera('zoomIn')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>

          <span className="viewbar-sep sch-sep" aria-hidden="true" />

          <button
            type="button"
            className="sch-toggle"
            title={showSchematicMini ? 'Hide the schematic' : 'Show the schematic'}
            aria-label="Schematic"
            aria-pressed={showSchematicMini}
            onClick={toggleSchematicMini}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
              <path d="M6.5 12h2.2l1.3-2.6 2 5.2 2-5.2 1.3 2.6h2.2" />
            </svg>
          </button>

          <button
            type="button"
            className={showLabels ? 'is-toggled' : ''}
            title="Toggle 3D callout labels"
            aria-label="Toggle 3D callout labels"
            aria-pressed={showLabels}
            onClick={toggleLabels}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6.5h16a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-6l-2 3-2-3H4A1.5 1.5 0 0 1 2.5 15V8A1.5 1.5 0 0 1 4 6.5z" />
              <path d="M7.5 11.5h9" />
            </svg>
          </button>

          <button
            type="button"
            className={cameraProjection === 'perspective' ? 'is-toggled' : ''}
            title="Toggle Orthographic / Perspective projection"
            aria-label="Toggle camera projection"
            onClick={() =>
              setCameraProjection(cameraProjection === 'orthographic' ? 'perspective' : 'orthographic')
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3.5 20 8v8l-8 4.5L4 16V8z" />
              <path d="M4 8l8 4.5L20 8M12 12.5v8" />
            </svg>
          </button>

          <span className="viewbar-sep" aria-hidden="true" />

          <button
            type="button"
            className="compass"
            title="Reset view (R)"
            aria-label="Reset camera view"
            onClick={() => dispatchCamera('reset')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" />
              <g className="compass-needle" ref={compassNeedleRef}>
                <path d="M12 5.2 14.2 12h-4.4z" className="fill" />
                <path d="M12 18.8 9.8 12h4.4z" />
              </g>
            </svg>
          </button>
        </div>

        {/* Bottom-right floating draggable/resizable Schematic card */}
        {showSchematicMini && (
          <SchematicPanel
            schematic={scene.schematic}
            compact
            onExpand={onOpenSchematic}
            onClose={toggleSchematicMini}
          />
        )}
      </div>
    </div>
  )
}
