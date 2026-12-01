/**
 * OverlayDrawers — Lessons curriculum list, Reference & Shortcuts,
 * Settings (Board Variant ESP32 vs ESP32-C3, Camera Projection, Audio, Callouts),
 * and preserved AI Tutor drawer.
 */

import { lessons } from '../../lessons.js'
import { ESP32_VARIANTS, type Esp32Variant } from '../../engine/esp32Pinout.ts'
import { LESSON_SCENE_MAP } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import Tutor from '../../Tutor.jsx'

interface LessonObj {
  id: string
  title: string
  category: string
  summary: string
}

export function OverlayDrawers({ activeLesson }: { activeLesson: LessonObj }) {
  const activeDrawer = useSimulatorStore((s) => s.activeDrawer)
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const completedIds = useSimulatorStore((s) => s.completedIds)
  const selectLesson = useSimulatorStore((s) => s.selectLesson)
  const categoryFilter = useSimulatorStore((s) => s.categoryFilter)
  const setCategoryFilter = useSimulatorStore((s) => s.setCategoryFilter)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const setBoardVariant = useSimulatorStore((s) => s.setBoardVariant)
  const cameraProjection = useSimulatorStore((s) => s.cameraProjection)
  const setCameraProjection = useSimulatorStore((s) => s.setCameraProjection)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const toggleLabels = useSimulatorStore((s) => s.toggleLabels)
  const showSchematicMini = useSimulatorStore((s) => s.showSchematicMini)
  const toggleSchematicMini = useSimulatorStore((s) => s.toggleSchematicMini)
  const audioEnabled = useSimulatorStore((s) => s.audioEnabled)
  const setAudioEnabled = useSimulatorStore((s) => s.setAudioEnabled)

  if (activeDrawer === 'none' || activeDrawer === 'components') return null

  const categories = ['All lessons', ...new Set(lessons.map((l) => l.category))]
  const filtered = categoryFilter === 'All lessons' ? lessons : lessons.filter((l) => l.category === categoryFilter)

  return (
    <aside className="stage-drawer" aria-label={`${activeDrawer} panel`}>
      <div className="stage-drawer-head">
        <h2>{activeDrawer.toUpperCase()}</h2>
        <button type="button" className="mini-close-btn" onClick={() => setActiveDrawer('none')} aria-label={`Close ${activeDrawer} drawer`}>
          ×
        </button>
      </div>

      {activeDrawer === 'lessons' && (
        <div className="drawer-body">
          <select
            className="drawer-select"
            aria-label="Filter lessons by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <ul className="drawer-lesson-list">
            {filtered.map((item) => {
              const idx = lessons.findIndex((l) => l.id === item.id)
              const scene = LESSON_SCENE_MAP.get(item.id)
              const isActive = item.id === activeLessonId
              const isDone = completedIds.includes(item.id)
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`drawer-lesson-btn${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
                    onClick={() => {
                      selectLesson(item.id)
                      setActiveDrawer('none')
                    }}
                  >
                    <span className="drawer-step">{isDone ? '✓' : String(idx + 1).padStart(2, '0')}</span>
                    <span>
                      <strong>{scene?.referenceTitle ?? item.title}</strong>
                      <small>{item.category}</small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {activeDrawer === 'reference' && (
        <div className="drawer-body reference-copy">
          <h3>3D Camera & Shortcuts</h3>
          <dl className="shortcut-grid">
            <dt>Drag / Scroll</dt><dd>Orbit, pan, and zoom the 3D bench</dd>
            <dt>W · A · S · D</dt><dd>Pan camera across the breadboard</dd>
            <dt>Q · E</dt><dd>Rotate camera left / right</dd>
            <dt>+ · − · R</dt><dd>Zoom in, zoom out, reset camera</dd>
            <dt>Click Part</dt><dd>Select part or interact (Fridge door, Touch pads, Keypad, Pot)</dd>
          </dl>

          <h3>Simulation Fidelity Notice</h3>
          <ul className="honesty-list">
            <li><strong>Behavioral Simulation:</strong> GPIO, PWM, ADC, sensors, actuators, and Serial output are simulated deterministically in the browser.</li>
            <li><strong>Circuit Validation:</strong> Validates wiring terminals and ESP32 vs ESP32-C3 pin rules (not a SPICE analog solver).</li>
            <li><strong>Firmware Sketches:</strong> Arduino-ESP32 3.x reference sketches with live editable parameters (not native Xtensa binary emulation).</li>
            <li><strong>Hardware Bridge:</strong> Virtual bench mode; real USB board flashing uses Arduino IDE / PlatformIO.</li>
          </ul>
        </div>
      )}

      {activeDrawer === 'settings' && (
        <div className="drawer-body settings-copy">
          <div className="setting-group">
            <label htmlFor="board-variant-select">ESP32 Target Board</label>
            <select
              id="board-variant-select"
              className="drawer-select"
              value={boardVariant}
              onChange={(e) => setBoardVariant(e.target.value as Esp32Variant)}
            >
              {Object.values(ESP32_VARIANTS).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.architecture})
                </option>
              ))}
            </select>
            <p className="setting-note">
              Switching to ESP32-C3 runs live GPIO compatibility checks in the Pinout tab (flags missing GPIO 25–39, Touch, and BT Classic).
            </p>
          </div>

          <div className="setting-group">
            <label>3D Camera Projection</label>
            <div className="segmented-btns">
              <button
                type="button"
                className={cameraProjection === 'orthographic' ? 'is-active' : ''}
                onClick={() => setCameraProjection('orthographic')}
              >
                Orthographic (Iso)
              </button>
              <button
                type="button"
                className={cameraProjection === 'perspective' ? 'is-active' : ''}
                onClick={() => setCameraProjection('perspective')}
              >
                Perspective
              </button>
            </div>
          </div>

          <label className="setting-toggle">
            <input type="checkbox" checked={showLabels} onChange={toggleLabels} />
            <span>Show floating 3D callout labels</span>
          </label>
          <label className="setting-toggle">
            <input type="checkbox" checked={showSchematicMini} onChange={toggleSchematicMini} />
            <span>Show floating Schematic preview card</span>
          </label>
          <label className="setting-toggle">
            <input type="checkbox" checked={audioEnabled} onChange={(e) => setAudioEnabled(e.target.checked)} />
            <span>Enable Web Audio tone synthesis (Siren & Piano)</span>
          </label>
        </div>
      )}

      {activeDrawer === 'tutor' && (
        <div className="drawer-body">
          <Tutor key={activeLesson.id} lesson={activeLesson} />
        </div>
      )}
    </aside>
  )
}
