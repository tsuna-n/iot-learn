/**
 * App.jsx — Learn ESP32 Interactive 3D Studio
 * Warm studio layout modeled after learn-esp32.vercel.app:
 * - Far-left vertical icon rail (Home, Lessons, Components, Reference, Settings, AI Tutor)
 * - Top brand header + progress/clock card
 * - Interactive Three.js 3D Workbench stage + overlay drawers
 * - Right Lesson Information card (Overview, Pinout, Example, Specifications) + Try It Yourself Code & Serial Monitor
 * - Bottom scrollable 20-lesson carousel
 */

import { useEffect, useState } from 'react'
import { lessons } from './lessons.js'
import Circuit from './Circuit.jsx'
import { getLessonScene } from './engine/lessonScenes.ts'
import { ESP32_VARIANTS } from './engine/esp32Pinout.ts'
import { useSimulatorStore } from './store/useSimulatorStore.ts'
import { ComponentsDrawer } from './components/ui/ComponentsDrawer.tsx'
import { OverlayDrawers } from './components/ui/OverlayDrawers.tsx'
import { PinoutTable } from './components/ui/PinoutTable.tsx'
import { InteractiveCodePanel } from './components/ui/InteractiveCodePanel.tsx'
import { SchematicPanel } from './components/ui/SchematicPanel.tsx'
import { LessonCarousel } from './components/ui/LessonCarousel.tsx'
import './App.css'

const PROGRESS_STORAGE_KEY = 'esp32-learn-completed-v2'

export default function App() {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const completedIds = useSimulatorStore((s) => s.completedIds)
  const running = useSimulatorStore((s) => s.running)
  const elapsed = useSimulatorStore((s) => s.elapsed)
  const activeTab = useSimulatorStore((s) => s.activeTab)
  const activeDrawer = useSimulatorStore((s) => s.activeDrawer)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const setActiveTab = useSimulatorStore((s) => s.setActiveTab)
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)
  const selectLesson = useSimulatorStore((s) => s.selectLesson)
  const toggleComplete = useSimulatorStore((s) => s.toggleComplete)
  const tick = useSimulatorStore((s) => s.tick)
  const hydrateCompleted = useSimulatorStore((s) => s.hydrateCompleted)

  const [schematicModalOpen, setSchematicModalOpen] = useState(false)

  const activeLesson = lessons.find((l) => l.id === activeLessonId) ?? lessons[0]
  const activeIndex = Math.max(0, lessons.findIndex((l) => l.id === activeLesson.id))
  const scene = getLessonScene(activeLesson.id)
  const isDone = completedIds.includes(activeLesson.id)
  const variantSpec = ESP32_VARIANTS[boardVariant]

  // Hydrate completed progress from localStorage once
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROGRESS_STORAGE_KEY)
      if (!saved) return
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((id) => lessons.some((l) => l.id === id))
        hydrateCompleted(valid)
      }
    } catch {
      // Ignore storage read issues
    }
  }, [hydrateCompleted])

  // Persist completed progress to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(completedIds))
    } catch {
      // Ignore storage write issues
    }
  }, [completedIds])

  // Drive deterministic simulation loop via setInterval when running
  useEffect(() => {
    if (!running) return undefined
    const timer = window.setInterval(() => {
      tick(performance.now())
    }, 90)
    return () => window.clearInterval(timer)
  }, [running, tick])

  // Respect lesson initialInput contract when switching lessons (handled cleanly in store)
  const lessonInitialInput = activeLesson.initialInput ?? 0

  function toggleDrawer(name) {
    setActiveDrawer(activeDrawer === name ? 'none' : name)
  }

  return (
    <div className="studio-shell" data-initial-input={lessonInitialInput} data-elapsed={Math.round(elapsed)}>
      {/* Far-left vertical navigation rail */}
      <nav className="icon-rail" aria-label="Studio navigation">
        <button
          type="button"
          className={`rail-btn${activeDrawer === 'none' ? ' is-active' : ''}`}
          aria-label="Home workbench"
          title="Workbench"
          onClick={() => setActiveDrawer('none')}
        >
          <span className="rail-icon" aria-hidden="true">⌂</span>
          <span className="rail-label">Home</span>
        </button>

        <button
          type="button"
          className={`rail-btn${activeDrawer === 'lessons' ? ' is-active' : ''}`}
          aria-label="Lessons list"
          title="All 20 Lessons"
          onClick={() => toggleDrawer('lessons')}
        >
          <span className="rail-icon" aria-hidden="true">▤</span>
          <span className="rail-label">Lessons</span>
        </button>

        <button
          type="button"
          className={`rail-btn${activeDrawer === 'components' ? ' is-active' : ''}`}
          aria-label="Components explorer"
          title="3D Components"
          onClick={() => toggleDrawer('components')}
        >
          <span className="rail-icon" aria-hidden="true">⊞</span>
          <span className="rail-label">Parts</span>
        </button>

        <button
          type="button"
          className={`rail-btn${activeDrawer === 'reference' ? ' is-active' : ''}`}
          aria-label="Reference and shortcuts"
          title="Shortcuts & Simulation Info"
          onClick={() => toggleDrawer('reference')}
        >
          <span className="rail-icon" aria-hidden="true">?</span>
          <span className="rail-label">Ref</span>
        </button>

        <button
          type="button"
          className={`rail-btn${activeDrawer === 'tutor' ? ' is-active' : ''}`}
          aria-label="AI Tutor"
          title="ESP32 AI Tutor"
          onClick={() => toggleDrawer('tutor')}
        >
          <span className="rail-icon" aria-hidden="true">✦</span>
          <span className="rail-label">Tutor</span>
        </button>

        <div className="rail-spacer" />

        <button
          type="button"
          className={`rail-btn${activeDrawer === 'settings' ? ' is-active' : ''}`}
          aria-label="Studio settings"
          title="Settings & Board Variant"
          onClick={() => toggleDrawer('settings')}
        >
          <span className="rail-icon" aria-hidden="true">⚙</span>
          <span className="rail-label">Config</span>
        </button>
      </nav>

      {/* Main content area right of the icon rail */}
      <div className="studio-main">
        {/* Top studio header */}
        <header className="studio-header">
          <div className="brand-lockup">
            <div className="brand-chip-badge" aria-hidden="true">32</div>
            <div>
              <h1>LEARN ESP32</h1>
              <p className="brand-tagline">EXPLORE · BUILD · CONNECT · CREATE</p>
            </div>
          </div>

          <div className="header-center-meta">
            <span className="lesson-pill-badge">
              LESSON {activeIndex + 1} OF {lessons.length}
            </span>
            <strong className="header-lesson-title">{scene.referenceTitle}</strong>
          </div>

          <div className="header-right-actions">
            <button
              type="button"
              className="variant-pill-btn"
              onClick={() => toggleDrawer('settings')}
              title="Switch ESP32 target board variant"
            >
              <span className="variant-dot" />
              {variantSpec.name}
            </button>
            <button
              type="button"
              className={`complete-pill-btn${isDone ? ' is-done' : ''}`}
              aria-pressed={isDone}
              onClick={() => toggleComplete(activeLesson.id)}
            >
              {isDone ? '✓ Completed' : 'Mark Done'}
            </button>
          </div>
        </header>

        {/* Middle Studio Split: Center 3D Canvas + Right Info & Code Panel */}
        <div className="studio-workspace">
          {/* Center 3D Canvas + Floating Drawers */}
          <main className="stage-column">
            <Circuit
              lesson={activeLesson}
              onOpenSchematic={() => setSchematicModalOpen(true)}
            />

            {activeDrawer === 'components' && <ComponentsDrawer scene={scene} />}
            <OverlayDrawers activeLesson={activeLesson} />
          </main>

          {/* Right Panel: Lesson Info Card + Try It Yourself Code & Serial Monitor */}
          <aside className="inspector-column" aria-label="Lesson information and code">
            <section className="info-card">
              <div className="info-card-tabs" role="tablist" aria-label="Lesson tabs">
                {[
                  { id: 'overview', label: 'OVERVIEW' },
                  { id: 'pinout', label: 'PINOUT' },
                  { id: 'example', label: 'EXAMPLE' },
                  { id: 'specifications', label: 'SPECIFICATIONS' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    className={`info-tab-btn${activeTab === tab.id ? ' is-active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="info-card-body">
                {activeTab === 'overview' && (
                  <div className="tab-pane">
                    <div className="lesson-heading-row">
                      <h2>{scene.referenceTitle}</h2>
                      <button
                        type="button"
                        className="schematic-open-btn"
                        onClick={() => setSchematicModalOpen(true)}
                      >
                        Schematic
                      </button>
                    </div>
                    <p className="lesson-lead">{activeLesson.summary}</p>
                    <p className="lesson-goal-box">
                      <strong>Lab Goal:</strong> {activeLesson.goal}
                    </p>

                    {scene.overviewBullets.length > 0 && (
                      <>
                        <h3>Key Concepts</h3>
                        <ul className="concept-list">
                          {scene.overviewBullets.map((bullet, i) => (
                            <li key={i}>{bullet}</li>
                          ))}
                        </ul>
                      </>
                    )}

                    <h3>Wiring Steps</h3>
                    <ol className="wiring-list">
                      {activeLesson.wiring.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>

                    <h3>Parts on Bench</h3>
                    <div className="parts-chip-list">
                      {activeLesson.parts.map((part) => (
                        <span key={part} className="part-pill">{part}</span>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'pinout' && (
                  <div className="tab-pane">
                    <PinoutTable scene={scene} />
                  </div>
                )}

                {activeTab === 'example' && (
                  <div className="tab-pane">
                    <h2>{scene.referenceTitle} — Experiment Notes</h2>
                    <div className="example-notes-stack">
                      {scene.exampleNotes.map((note, i) => (
                        <p key={i} className="lesson-lead">{note}</p>
                      ))}
                      {scene.schematic.notes.map((note, i) => (
                        <p key={`s-${i}`} className="example-circuit-note">{note}</p>
                      ))}
                    </div>
                    <div className="example-wiring-box">
                      <h3>Bench Checklist</h3>
                      <ul>
                        {activeLesson.wiring.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="lesson-nav-mini">
                      <button
                        type="button"
                        disabled={activeIndex === 0}
                        onClick={() => selectLesson(lessons[activeIndex - 1].id)}
                      >
                        ← Previous Lesson
                      </button>
                      <button
                        type="button"
                        disabled={activeIndex === lessons.length - 1}
                        onClick={() => selectLesson(lessons[activeIndex + 1].id)}
                      >
                        Next Lesson →
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'specifications' && (
                  <div className="tab-pane">
                    <h2>Hardware & Circuit Specifications</h2>
                    <dl className="spec-dl">
                      {scene.specifications.map((row) => (
                        <div key={row.label} className="spec-row">
                          <dt>{row.label}</dt>
                          <dd>{row.value}</dd>
                        </div>
                      ))}
                      <div className="spec-row">
                        <dt>Target MCU</dt>
                        <dd>{variantSpec.name} ({variantSpec.architecture})</dd>
                      </div>
                      <div className="spec-row">
                        <dt>Flash / RAM</dt>
                        <dd>{variantSpec.flashMb} MB Flash · {variantSpec.sramKb} KB SRAM</dd>
                      </div>
                      <div className="spec-row">
                        <dt>Simulation Mode</dt>
                        <dd>Behavioral 3D Digital Twin (non-SPICE)</dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>
            </section>

            {/* Bottom Right Card: Interactive Code + Serial Monitor */}
            <InteractiveCodePanel
              lessonId={activeLesson.id}
              sketch={activeLesson.sketch}
              scene={scene}
            />
          </aside>
        </div>

        {/* Bottom Horizontal 20-Lesson Carousel */}
        <LessonCarousel />
      </div>

      {/* Expanded Vector Schematic Modal */}
      {schematicModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Circuit schematic for ${scene.referenceTitle}`}
          onClick={() => setSchematicModalOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="modal-kicker">CIRCUIT SCHEMATIC</span>
                <h2>{scene.referenceTitle}</h2>
              </div>
              <button
                type="button"
                className="mini-close-btn"
                onClick={() => setSchematicModalOpen(false)}
                aria-label="Close schematic dialog"
              >
                ×
              </button>
            </div>
            <SchematicPanel schematic={scene.schematic} />
          </div>
        </div>
      )}
    </div>
  )
}
