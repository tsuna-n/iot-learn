/**
 * Circuit.jsx — Interactive 3D Studio Bench Stage
 * Hosts the React Three Fiber WebGL Canvas, camera control toolbar,
 * selected-part inspector pill, compact floating Schematic card,
 * and interactive LessonControlsBar.
 */

import { Suspense, lazy, useRef } from 'react'
import { componentRegistry } from './engine/componentRegistry.ts'
import { getLessonScene } from './engine/lessonScenes.ts'
import { useSimulatorStore } from './store/useSimulatorStore.ts'
import { useSandboxStore } from './store/useSandboxStore.ts'
import { LessonControlsBar } from './components/ui/LessonControlsBar.tsx'
import { SchematicPanel } from './components/ui/SchematicPanel.tsx'
import { SandboxPanel } from './components/ui/SandboxPanel.tsx'

const SceneCanvas = lazy(() =>
  import('./components/three/SceneCanvas.tsx').then((m) => ({ default: m.SceneCanvas })),
)

export default function Circuit({ lesson, onOpenSchematic }) {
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
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const sandboxComponents = useSandboxStore((s) => s.components)
  const cloneFromLesson = useSandboxStore((s) => s.cloneFromLesson)
  const exitSandbox = useSandboxStore((s) => s.exitSandbox)
  const calloutElementsRef = useRef(new Map())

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
          <SceneCanvas calloutElementsRef={calloutElementsRef} />
        </Suspense>

        {/* Zero-portal projected 3D callout overlay (hidden in free sandbox mode to keep bench clear) */}
        {showLabels && !sandboxMode && (
          <div className="callout-overlay-layer" aria-label="3D component callouts">
            {scene.callouts.map((c) => {
              const isSelected = Boolean(c.componentId && c.componentId === selectedId)
              return (
                <button
                  key={c.id}
                  ref={(node) => {
                    if (node) calloutElementsRef.current.set(c.id, node)
                    else calloutElementsRef.current.delete(c.id)
                  }}
                  type="button"
                  className={`scene-callout${isSelected ? ' is-selected' : ''}`}
                  onClick={() => {
                    if (c.componentId) {
                      setSelected(c.componentId)
                      dispatchCamera('focus', [c.position.x, 0.4, c.position.z])
                    }
                  }}
                >
                  <span className="callout-dot" style={{ background: c.color }} />
                  <span className="callout-copy">
                    <strong>{c.title}</strong>
                    <small>{c.subtitle}</small>
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {/* Top-left Free IoT Lab Mode toggle button */}
        <button
          type="button"
          className={`sandbox-launch-btn${sandboxMode ? ' is-active' : ''}`}
          onClick={() => (sandboxMode ? exitSandbox() : cloneFromLesson(lesson.id, boardVariant))}
        >
          {sandboxMode ? '✕ ออกจาก IoT Lab' : '⚡ ทดลองต่อวงจรอิสระ (IoT Lab)'}
        </button>

        {/* Free IoT Wiring Sandbox Builder & Real-time Fault Alerts */}
        <SandboxPanel />

        {/* Top-right board & interaction hint pill (hidden in sandbox mode to give fault alerts full room) */}
        {!sandboxMode && (
          <div className="stage-top-hint" aria-hidden="true">
            <span>Drag to orbit · Scroll to zoom · WASD pan</span>
          </div>
        )}

        {/* Selected Component floating inspector pill */}
        {selectedDef && selectedInst && (
          <div className="selected-part-pill" role="status" aria-live="polite">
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
        )}

        {/* Bottom-center 3D Camera Control Bar matching reference */}
        <div className="camera-toolbar" role="toolbar" aria-label="3D camera controls">
          <button
            type="button"
            title="Rotate Left (Q)"
            aria-label="Rotate camera left"
            onClick={() => dispatchCamera('rotateLeft')}
          >
            ↺
          </button>
          <button
            type="button"
            title="Rotate Right (E)"
            aria-label="Rotate camera right"
            onClick={() => dispatchCamera('rotateRight')}
          >
            ↻
          </button>
          <span className="toolbar-sep" aria-hidden="true" />
          <button
            type="button"
            title="Zoom Out (-)"
            aria-label="Zoom out"
            onClick={() => dispatchCamera('zoomOut')}
          >
            −
          </button>
          <button
            type="button"
            title="Zoom In (+)"
            aria-label="Zoom in"
            onClick={() => dispatchCamera('zoomIn')}
          >
            +
          </button>
          <span className="toolbar-sep" aria-hidden="true" />
          <button
            type="button"
            className={cameraProjection === 'perspective' ? 'is-toggled' : ''}
            title="Toggle Orthographic / Perspective projection"
            aria-label="Toggle camera projection"
            onClick={() =>
              setCameraProjection(cameraProjection === 'orthographic' ? 'perspective' : 'orthographic')
            }
          >
            {cameraProjection === 'orthographic' ? 'ISO' : '3D'}
          </button>
          <button
            type="button"
            className={showLabels ? 'is-toggled' : ''}
            title="Toggle 3D callout labels"
            aria-label="Toggle 3D callout labels"
            onClick={toggleLabels}
          >
            Labels
          </button>
          <button
            type="button"
            title="Reset Camera (R)"
            aria-label="Reset camera view"
            onClick={() => dispatchCamera('reset')}
          >
            Reset
          </button>
        </div>

        {/* Bottom-right floating Schematic mini-card */}
        {showSchematicMini && (
          <SchematicPanel
            schematic={scene.schematic}
            compact
            onExpand={onOpenSchematic}
            onClose={toggleSchematicMini}
          />
        )}
      </div>

      {/* Interactive lesson controls strip */}
      <LessonControlsBar lesson={lesson} />
    </div>
  )
}
