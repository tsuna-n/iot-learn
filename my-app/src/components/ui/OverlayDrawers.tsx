/**
 * OverlayDrawers — Floating .flyout panels matching learn-esp32.vercel.app:
 * - Lessons (with category filter & numbered/checked list)
 * - Reference (keyboard shortcuts with tactile <kbd> badges + simulation fidelity disclosure)
 * - Settings (reference toggle switches, board variant ESP32 vs ESP32-C3, camera projection, layout & progress reset)
 * - Language (2-column native language picker)
 * - AI Tutor (preserved backend-axum integration)
 */

import { lessons } from '../../lessons.js'
import { getRefLesson } from '../../data/referenceLessons.ts'
import { SMARTGRIP_META, pickLang } from '../../data/smartGripData.ts'
import { GENUFLEX_META, pickGenuLang } from '../../data/genuFlexData.ts'
import { ESP32_VARIANTS, type Esp32Variant } from '../../engine/esp32Pinout.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import Tutor from '../../Tutor.jsx'
import { CheckSvg } from './RefIcons.tsx'
import { LANGUAGES, t } from './i18n.ts'

interface LessonObj {
  id: string
  title: string
  category: string
  summary: string
}

const SHORTCUTS: Array<[string, string[], string]> = [
  ['Pan', ['W', 'A', 'S', 'D'], 'Drag across bench'],
  ['Zoom', ['+', '−'], 'Scroll or pinch'],
  ['Turn 90°', ['Q', 'E'], 'Or orbit with mouse'],
  ['Reset view', ['R'], 'Frame active circuit'],
  ['Run / stop', ['Space'], 'Start or pause sketch'],
  ['Switch lesson', ['[', ']'], 'Previous or next lesson'],
  ['Close drawer', ['Esc'], 'Clear part selection'],
  ['Resize schematic', [], 'Drag its top-left grip'],
  ['Move schematic', [], 'Drag it anywhere else'],
]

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
  const showGrid = useSimulatorStore((s) => s.showGrid)
  const toggleGrid = useSimulatorStore((s) => s.toggleGrid)
  const autoRotate = useSimulatorStore((s) => s.autoRotate)
  const toggleAutoRotate = useSimulatorStore((s) => s.toggleAutoRotate)
  const reducedMotion = useSimulatorStore((s) => s.reducedMotion)
  const toggleReducedMotion = useSimulatorStore((s) => s.toggleReducedMotion)
  const showSchematicMini = useSimulatorStore((s) => s.showSchematicMini)
  const toggleSchematicMini = useSimulatorStore((s) => s.toggleSchematicMini)
  const audioEnabled = useSimulatorStore((s) => s.audioEnabled)
  const setAudioEnabled = useSimulatorStore((s) => s.setAudioEnabled)
  const language = useSimulatorStore((s) => s.language)
  const setLanguage = useSimulatorStore((s) => s.setLanguage)
  const studioTheme = useSimulatorStore((s) => s.studioTheme)
  const setStudioTheme = useSimulatorStore((s) => s.setStudioTheme)
  const resetLayout = useSimulatorStore((s) => s.resetLayout)
  const resetProgress = useSimulatorStore((s) => s.resetProgress)

  if (activeDrawer === 'none' || activeDrawer === 'components') return null

  const categories = ['All lessons', ...new Set(lessons.map((l) => l.category))]
  const filtered = categoryFilter === 'All lessons' ? lessons : lessons.filter((l) => l.category === categoryFilter)
  const currentLangObj = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0]

  const topOffsets: Record<string, string> = {
    lessons: '104px',
    reference: '132px',
    settings: '148px',
    language: '120px',
    tutor: '124px',
  }

  return (
    <aside
      key={activeDrawer}
      className="flyout stage-drawer"
      data-kind={activeDrawer}
      style={{ ['--top' as string]: topOffsets[activeDrawer] ?? '112px' }}
      aria-label={`${activeDrawer} panel`}
    >
      {activeDrawer === 'lessons' && (
        <>
          <header className="flyout-head">
            <h2>{t(language, 'Lessons')}</h2>
            <span>{completedIds.length}/{lessons.length} done</span>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => setActiveDrawer('none')}
              aria-label="Close lessons drawer"
            >
              ×
            </button>
          </header>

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

          <ol className="fly-list">
            {filtered.map((item) => {
              const idx = lessons.findIndex((l) => l.id === item.id)
              const refLesson = getRefLesson(item.id)
              const isActive = item.id === activeLessonId
              const isDone = completedIds.includes(item.id)
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`drawer-lesson-btn${isActive ? ' is-current is-active' : ''}${isDone ? ' is-done' : ''}`}
                    onClick={() => {
                      selectLesson(item.id)
                      setActiveDrawer('none')
                    }}
                  >
                    <span className="fly-num">
                      {isDone ? <CheckSvg /> : idx + 1}
                    </span>
                    <span className="fly-text">
                      <b>
                        {item.id === 'smartgrip'
                          ? pickLang(SMARTGRIP_META.title, language)
                          : item.id === 'genu-flex'
                            ? pickGenuLang(GENUFLEX_META.title, language)
                            : refLesson.title}
                      </b>
                      <small>
                        {item.id === 'smartgrip'
                          ? `${pickLang(SMARTGRIP_META.category, language)} · ${pickLang(SMARTGRIP_META.difficulty, language)}`
                          : item.id === 'genu-flex'
                            ? `${pickGenuLang(GENUFLEX_META.category, language)} · ${pickGenuLang(GENUFLEX_META.difficulty, language)}`
                            : refLesson.heading}
                      </small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </>
      )}

      {activeDrawer === 'reference' && (
        <>
          <header className="flyout-head">
            <h2>{t(language, 'Reference')}</h2>
            <span>{t(language, 'Controls')}</span>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => setActiveDrawer('none')}
              aria-label="Close reference drawer"
            >
              ×
            </button>
          </header>

          <ul className="fly-list ref-list">
            {SHORTCUTS.map(([label, keys, note]) => (
              <li key={label}>
                <span className="fly-text">
                  <b>{label}</b>
                  {note && <small>{note}</small>}
                </span>
                {keys.length > 0 && (
                  <span className="ref-keys">
                    {keys.map((k) => (
                      <kbd key={k}>{k}</kbd>
                    ))}
                  </span>
                )}
              </li>
            ))}
          </ul>

          <div className="ref-fidelity">
            <h3>Simulation Fidelity (W · A · S · D)</h3>
            <ul className="honesty-list">
              <li>
                <strong>Behavioral Simulation:</strong> GPIO, PWM, ADC, sensors, actuators, and Serial output are simulated deterministically in the browser.
              </li>
              <li>
                <strong>Circuit Validation:</strong> Checks 3D wiring terminals, short circuits, and ESP32 vs ESP32-C3 pin constraints (not a SPICE analog solver).
              </li>
              <li>
                <strong>Firmware Sketches:</strong> Arduino-ESP32 3.x sketches with live editable parameters.
              </li>
            </ul>
          </div>
        </>
      )}

      {activeDrawer === 'settings' && (
        <>
          <header className="flyout-head">
            <h2>{t(language, 'Settings')}</h2>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => setActiveDrawer('none')}
              aria-label="Close settings drawer"
            >
              ×
            </button>
          </header>

          <ul className="fly-list">
            <li>
              <label className="switch">
                <span className="fly-text">
                  <b>Callout labels</b>
                  <small>Cards and pointers around the 3D view</small>
                </span>
                <input type="checkbox" checked={showLabels} onChange={toggleLabels} />
                <span className="switch-track"><span /></span>
              </label>
            </li>
            <li>
              <label className="switch">
                <span className="fly-text">
                  <b>Floor grid</b>
                  <small>The faint drafting grid under the board</small>
                </span>
                <input type="checkbox" checked={showGrid} onChange={toggleGrid} />
                <span className="switch-track"><span /></span>
              </label>
            </li>
            <li>
              <label className="switch">
                <span className="fly-text">
                  <b>Turntable</b>
                  <small>Gently orbit the 3D scene when idle</small>
                </span>
                <input type="checkbox" checked={autoRotate} onChange={toggleAutoRotate} />
                <span className="switch-track"><span /></span>
              </label>
            </li>
            <li>
              <label className="switch">
                <span className="fly-text">
                  <b>Sound</b>
                  <small>Buzzers and touch piano notes via Web Audio</small>
                </span>
                <input type="checkbox" checked={audioEnabled} onChange={(e) => setAudioEnabled(e.target.checked)} />
                <span className="switch-track"><span /></span>
              </label>
            </li>
            <li>
              <label className="switch">
                <span className="fly-text">
                  <b>Floating schematic</b>
                  <small>Show mini circuit diagram on the 3D stage</small>
                </span>
                <input type="checkbox" checked={showSchematicMini} onChange={toggleSchematicMini} />
                <span className="switch-track"><span /></span>
              </label>
            </li>
            <li>
              <label className="switch">
                <span className="fly-text">
                  <b>Reduce motion</b>
                  <small>Near-instant UI transitions</small>
                </span>
                <input type="checkbox" checked={reducedMotion} onChange={toggleReducedMotion} />
                <span className="switch-track"><span /></span>
              </label>
            </li>
            <li className="fly-action">
              <span className="fly-text">
                <b>Saved layout</b>
                <small>Schematic card position, size, and camera view</small>
              </span>
              <button type="button" className="fly-mini" onClick={resetLayout}>
                Reset
              </button>
            </li>
          </ul>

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
              Switching to ESP32-C3 runs live GPIO compatibility checks in the Pinout tab.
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
                Orthographic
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

          <div className="setting-group">
            <label>{t(language, 'Theme')}</label>
            <div className="segmented-btns">
              <button
                type="button"
                className={studioTheme === 'light' ? 'is-active' : ''}
                onClick={() => setStudioTheme('light')}
              >
                Light Studio
              </button>
              <button
                type="button"
                className={studioTheme === 'dark' ? 'is-active' : ''}
                onClick={() => setStudioTheme('dark')}
              >
                Dark Engineering
              </button>
            </div>
          </div>

          <button type="button" className="fly-reset" onClick={resetProgress}>
            {t(language, 'Reset progress')}
          </button>
        </>
      )}

      {activeDrawer === 'language' && (
        <>
          <header className="flyout-head">
            <h2>{t(language, 'Language')}</h2>
            <span lang={currentLangObj.code}>{currentLangObj.native}</span>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => setActiveDrawer('none')}
              aria-label="Close language drawer"
            >
              ×
            </button>
          </header>

          <ul className="fly-list lang-list">
            {LANGUAGES.map((lang) => {
              const isCurrent = lang.code === language
              return (
                <li key={lang.code}>
                  <button
                    type="button"
                    className={isCurrent ? 'is-current' : ''}
                    aria-pressed={isCurrent}
                    onClick={() => {
                      setLanguage(lang.code)
                      setActiveDrawer('none')
                    }}
                  >
                    <span className="fly-num">
                      {isCurrent ? <CheckSvg /> : (lang.badge ?? lang.code.toUpperCase())}
                    </span>
                    <span className="fly-text">
                      <b lang={lang.code}>{lang.native}</b>
                      {lang.name !== lang.native && <small>{lang.name}</small>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {activeDrawer === 'tutor' && (
        <>
          <header className="flyout-head">
            <h2>AI Tutor</h2>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => setActiveDrawer('none')}
              aria-label="Close tutor drawer"
            >
              ×
            </button>
          </header>
          <Tutor key={activeLesson.id} lesson={activeLesson} />
        </>
      )}
    </aside>
  )
}
