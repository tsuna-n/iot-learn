/**
 * App.jsx — Learn ESP32 Interactive 3D Studio
 * Pixel-faithful architectural artboard matching https://learn-esp32.vercel.app/:
 * - Scaled 1672x941 desktop artboard with dynamic parametric ScenerySvg + compact mobile CSS Grid
 * - Left sidebar navigation (Home, Lessons, Components, Reference, Settings, Language)
 *   + Desert illustration & vertical Free IoT Lab pill
 * - Top-left Wi-Fi wave logo + LEARN ESP32 condensed lockup
 * - Top-right floating StatusHeader (progress bar + live clock + cactus)
 * - Center seamless 3D stage with dashed SVG callout leaders, compass viewbar & draggable schematic
 * - Right Info Card (Overview with feature icons, Pinout table, Example numbered steps, Specs 2-col grid)
 * - Right Try It Yourself Code Card (expand, copy, orange Play/Stop + slide-up resizable Serial Monitor)
 * - Bottom Lessons strip with bold ink-illustrated thumbnails and circular check badges
 */

import { useEffect, useState } from 'react'
import { lessons } from './lessons.js'
import { getRefLesson } from './data/referenceLessons.ts'
import Circuit from './Circuit.jsx'
import { getLessonScene } from './engine/lessonScenes.ts'
import { evaluateSandboxCircuit, generateSandboxSketch } from './engine/sandboxRuntime.ts'
import { useSimulatorStore } from './store/useSimulatorStore.ts'
import { useSandboxStore } from './store/useSandboxStore.ts'
import { useAgentBridgeClient } from './hooks/useAgentBridge.ts'
import { ComponentsDrawer } from './components/ui/ComponentsDrawer.tsx'
import { LabDrawer } from './components/ui/LabDrawer.tsx'
import { OverlayDrawers } from './components/ui/OverlayDrawers.tsx'
import { PinoutTable } from './components/ui/PinoutTable.tsx'
import { InteractiveCodePanel } from './components/ui/InteractiveCodePanel.tsx'
import { SchematicPanel } from './components/ui/SchematicPanel.tsx'
import { LessonCarousel } from './components/ui/LessonCarousel.tsx'
import { StatusHeader } from './components/ui/StatusHeader.tsx'
import { ScenerySvg } from './components/ui/ScenerySvg.tsx'
import { SmartGripCurriculumPanel } from './components/ui/SmartGripCurriculumPanel.tsx'
import { GenuFlexCurriculumPanel } from './components/ui/GenuFlexCurriculumPanel.tsx'
import { GenuFlexV1FitPanel } from './components/ui/GenuFlexV1FitPanel.tsx'
import { GenuFlexDashboardModal } from './components/ui/GenuFlexDashboardModal.tsx'
import {
  SMARTGRIP_META,
  SMARTGRIP_TH_EXAMPLE,
  SMARTGRIP_TH_SPECS,
  pickLang,
} from './data/smartGripData.ts'
import {
  GENUFLEX_META,
  GENUFLEX_TH_EXAMPLE,
  GENUFLEX_TH_SPECS,
  pickGenuLang,
} from './data/genuFlexData.ts'
import {
  GENUFLEX_V1_META,
  GENUFLEX_V1_TH_EXAMPLE,
  GENUFLEX_V1_TH_SPECS,
} from './data/genuFlexV1Data.ts'
import {
  BrandLogoSvg,
  ExpandIcon,
  FeatureIconSvg,
  SideDesertSvg,
  SideNavIcon,
} from './components/ui/RefIcons.tsx'
import { renderRichText } from './components/ui/RichText.tsx'
import { t } from './components/ui/i18n.ts'
import './App.css'

const PROGRESS_STORAGE_KEY = 'esp32-workspace-completed-v1'
const BASE_W = 1672
const BASE_H = 941

function computeArtboardLayout() {
  if (typeof window === 'undefined') {
    return { compact: false, scale: 1, width: BASE_W, height: BASE_H }
  }
  const vw = document.documentElement.clientWidth || window.innerWidth
  const vh = document.documentElement.clientHeight || window.innerHeight
  let s = Math.min(vw / BASE_W, vh / BASE_H)
  if (s < 0.8) s = Math.min(vw / 1280, vh / BASE_H, 0.8)
  const compact = s < 0.62 || vw / vh < 0.95
  if (compact) {
    return { compact: true, scale: 1, width: vw, height: vh }
  }
  return { compact: false, scale: s, width: vw / s, height: vh / s }
}

export default function App() {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const completedIds = useSimulatorStore((s) => s.completedIds)
  const running = useSimulatorStore((s) => s.running)
  const elapsed = useSimulatorStore((s) => s.elapsed)
  const activeTab = useSimulatorStore((s) => s.activeTab)
  const activeDrawer = useSimulatorStore((s) => s.activeDrawer)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const language = useSimulatorStore((s) => s.language)
  const studioTheme = useSimulatorStore((s) => s.studioTheme)
  const reducedMotion = useSimulatorStore((s) => s.reducedMotion)
  const infoExpanded = useSimulatorStore((s) => s.infoExpanded)
  const codeExpanded = useSimulatorStore((s) => s.codeExpanded)
  const setActiveTab = useSimulatorStore((s) => s.setActiveTab)
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)
  const setInfoExpanded = useSimulatorStore((s) => s.setInfoExpanded)
  const toggleComplete = useSimulatorStore((s) => s.toggleComplete)
  const tick = useSimulatorStore((s) => s.tick)
  const hydrateCompleted = useSimulatorStore((s) => s.hydrateCompleted)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)

  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const labPanelOpen = useSandboxStore((s) => s.labPanelOpen)
  const sandboxComponents = useSandboxStore((s) => s.components)
  const sandboxWires = useSandboxStore((s) => s.wires)
  const sandboxCheck = useSandboxStore((s) => s.electricalCheck)
  const sandboxGpioModes = useSandboxStore((s) => s.gpioModes)
  const sandboxGpioPwm = useSandboxStore((s) => s.gpioPwm)
  const enterBlankBench = useSandboxStore((s) => s.enterBlankBench)
  const setLabPanelOpen = useSandboxStore((s) => s.setLabPanelOpen)
  const toggleLabPanel = useSandboxStore((s) => s.toggleLabPanel)
  const exitSandbox = useSandboxStore((s) => s.exitSandbox)

  useAgentBridgeClient()

  const sandboxSketch = sandboxMode
    ? generateSandboxSketch(
        evaluateSandboxCircuit(
          sandboxComponents,
          sandboxWires,
          sandboxGpioModes,
          sandboxGpioPwm,
          elapsed,
          sandboxCheck.safeToPower,
          running,
        ).connectedGpios,
        sandboxComponents,
        sandboxWires,
      )
    : null

  const [schematicModalOpen, setSchematicModalOpen] = useState(false)
  const [artboard, setArtboard] = useState(computeArtboardLayout)
  const [loaded, setLoaded] = useState(false)

  const activeLesson = lessons.find((l) => l.id === activeLessonId) ?? lessons[0]
  const refLesson = getRefLesson(activeLesson.id)
  const scene = getLessonScene(activeLesson.id)
  const isDone = completedIds.includes(activeLesson.id)
  const lessonInitialInput = activeLesson.initialInput ?? 0

  // Smooth scaled artboard & compact mode detection matching learn-esp32.vercel.app fit()
  useEffect(() => {
    const sync = () => {
      const next = computeArtboardLayout()
      document.documentElement.classList.toggle('compact', next.compact)
      setArtboard(next)
    }
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [])

  // Brief splash loader dismissal
  useEffect(() => {
    const id = window.setTimeout(() => setLoaded(true), 120)
    return () => window.clearTimeout(id)
  }, [])

  // Sync reduced motion class & light/dark studio theme
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion)
  }, [reducedMotion])

  useEffect(() => {
    document.documentElement.dataset.theme = studioTheme
  }, [studioTheme])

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

  // Close open flyout on outside click
  useEffect(() => {
    if (activeDrawer === 'none') return undefined
    const onPointerDown = (e) => {
      const target = e.target
      if (!(target instanceof Element)) return
      if (
        target.closest('.flyout') ||
        target.closest('.side-nav') ||
        target.closest('.sandbox-agent-pill')
      ) {
        return
      }
      setActiveDrawer('none')
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [activeDrawer, setActiveDrawer])

  // Drive deterministic simulation loop via setInterval when running
  useEffect(() => {
    if (!running) return undefined
    const timer = window.setInterval(() => {
      tick(performance.now())
    }, 90)
    return () => window.clearInterval(timer)
  }, [running, tick])

  function toggleDrawer(name) {
    setActiveDrawer(activeDrawer === name ? 'none' : name)
  }

  function toggleSandbox() {
    if (sandboxMode) {
      exitSandbox()
    } else {
      setActiveDrawer('none')
      enterBlankBench(boardVariant, 'wire')
    }
  }

  function openLabMenu() {
    if (!sandboxMode) {
      setActiveDrawer('none')
      enterBlankBench(boardVariant, 'parts')
      dispatchCamera('reset')
    } else if (activeDrawer !== 'none') {
      setActiveDrawer('none')
      setLabPanelOpen(true)
    } else {
      toggleLabPanel()
    }
  }

  const artboardStyle = artboard.compact
    ? undefined
    : {
        width: `${artboard.width}px`,
        height: `${artboard.height}px`,
        transform: `scale(${artboard.scale})`,
      }

  const isSmartGrip = activeLesson.id === 'smartgrip'
  const isGenuFlex = activeLesson.id === 'genu-flex'
  const isGenuFlexV1 = activeLesson.id === 'genu-flex-v1'
  const exampleSteps =
    isSmartGrip && language === 'th'
      ? SMARTGRIP_TH_EXAMPLE
      : isGenuFlex && language === 'th'
        ? GENUFLEX_TH_EXAMPLE
        : isGenuFlexV1 && language === 'th'
          ? GENUFLEX_V1_TH_EXAMPLE
          : refLesson.example?.length
            ? refLesson.example
            : [...scene.exampleNotes, ...activeLesson.wiring]
  const displaySpecs =
    isSmartGrip && language === 'th'
      ? SMARTGRIP_TH_SPECS
      : isGenuFlex && language === 'th'
        ? GENUFLEX_TH_SPECS
        : isGenuFlexV1 && language === 'th'
          ? GENUFLEX_V1_TH_SPECS
          : refLesson.specs
  const displayHeading = isSmartGrip
    ? pickLang(SMARTGRIP_META.title, language)
    : isGenuFlex
      ? pickGenuLang(GENUFLEX_META.title, language)
      : isGenuFlexV1
        ? pickGenuLang(GENUFLEX_V1_META.title, language)
        : refLesson.heading
  const displayLede =
    isSmartGrip && language === 'th'
      ? SMARTGRIP_META.description.th
      : isGenuFlex && language === 'th'
        ? GENUFLEX_META.description.th
        : isGenuFlexV1 && language === 'th'
          ? GENUFLEX_V1_META.description.th
          : refLesson.lede

  return (
    <>
      <div className={`loader${loaded ? ' is-done' : ''}`} role="status" aria-live="polite">
        <div className="loader-inner">
          <BrandLogoSvg className="loader-logo" />
          <p className="loader-title">
            reverts <span>iot</span>
          </p>
          <div className="loader-track" aria-hidden="true">
            <span className="loader-fill" style={{ transform: loaded ? 'scaleX(1)' : 'scaleX(0.42)' }} />
            <span className="loader-shine" />
          </div>
          <p className="loader-step">Loading 3D Workbench</p>
        </div>
      </div>

      <div
        id="app"
        className="artboard"
        style={artboardStyle}
        data-initial-input={lessonInitialInput}
        data-elapsed={Math.round(elapsed)}
      >
        {!artboard.compact && <ScenerySvg width={artboard.width} height={artboard.height} />}

        {/* Sidebar Navigation (matching learn-esp32.vercel.app) */}
        <nav className="sidebar" aria-label="Main">
          <ul className="side-nav">
            <li className={activeDrawer === 'none' && !sandboxMode ? 'is-active' : undefined}>
              <button
                type="button"
                aria-label="Home workbench"
                title="Home"
                onClick={() => {
                  if (sandboxMode) exitSandbox()
                  setActiveDrawer('none')
                  dispatchCamera('reset')
                }}
              >
                <SideNavIcon name="home" />
                <span className="side-label">{t(language, 'Home')}</span>
              </button>
            </li>
            <li className={activeDrawer === 'lessons' ? 'is-on' : undefined}>
              <button
                type="button"
                aria-label="Lessons list"
                title="Lessons"
                onClick={() => toggleDrawer('lessons')}
              >
                <SideNavIcon name="lessons" />
                <span className="side-label">{t(language, 'Lessons')}</span>
              </button>
            </li>
            <li className={activeDrawer === 'components' ? 'is-on' : undefined}>
              <button
                type="button"
                aria-label="Components explorer"
                title="Components"
                onClick={() => toggleDrawer('components')}
              >
                <SideNavIcon name="parts" />
                <span className="side-label">{t(language, 'Components')}</span>
              </button>
            </li>
            <li
              className={
                activeDrawer === 'lab' || (sandboxMode && activeDrawer === 'none' && labPanelOpen)
                  ? 'is-on'
                  : sandboxMode
                    ? 'is-active'
                    : undefined
              }
            >
              <button
                type="button"
                className="side-lab-btn"
                aria-label="IoT Lab catalog"
                aria-expanded={sandboxMode ? labPanelOpen && activeDrawer === 'none' : false}
                title="IoT LAB — เรียกอุปกรณ์ แล้วต่อสายเอง"
                onClick={openLabMenu}
              >
                <SideNavIcon name="lab" />
                <span className="side-label">{t(language, 'Lab')}</span>
              </button>
            </li>
            <li className={activeDrawer === 'reference' ? 'is-on' : undefined}>
              <button
                type="button"
                aria-label="Reference and shortcuts"
                title="Reference: controls and shortcuts"
                onClick={() => toggleDrawer('reference')}
              >
                <SideNavIcon name="reference" />
                <span className="side-label">{t(language, 'Reference')}</span>
              </button>
            </li>
            <li className={activeDrawer === 'settings' ? 'is-on' : undefined}>
              <button
                type="button"
                aria-label="Studio settings"
                title="Settings"
                onClick={() => toggleDrawer('settings')}
              >
                <SideNavIcon name="settings" />
                <span className="side-label">{t(language, 'Settings')}</span>
              </button>
            </li>
            <li className={activeDrawer === 'language' ? 'is-on' : undefined}>
              <button
                type="button"
                aria-label="Language"
                title="Language"
                onClick={() => toggleDrawer('language')}
              >
                <SideNavIcon name="language" />
                <span className="side-label">{t(language, 'Language')}</span>
              </button>
            </li>
          </ul>

          <SideDesertSvg />

          <button
            type="button"
            className={`credit credit-side sandbox-launch-btn${sandboxMode ? ' is-active' : ''}`}
            onClick={toggleSandbox}
            title={sandboxMode ? 'Exit Free IoT Lab' : 'Open Free IoT Wiring Lab'}
          >
            <span className="credit-text">
              <small>{sandboxMode ? 'Active mode' : 'Free Wiring'}</small>
              <b>{sandboxMode ? 'Exit IoT Lab' : 'ESP32 IoT Lab'}</b>
            </span>
            <span className="credit-rule" aria-hidden="true" />
            <svg className="credit-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M13 2 4.5 13.5H12L11 22l8.5-11.5H12z" />
            </svg>
          </button>
        </nav>

        {/* Floating Sidebar Flyouts */}
        {activeDrawer === 'components' && <ComponentsDrawer scene={scene} />}
        {activeDrawer === 'lab' && <LabDrawer />}
        <OverlayDrawers />

        {/* Brand Lockup (Top Left) */}
        <header className="brand">
          <BrandLogoSvg className="brand-logo" />
          <div className="brand-text">
            <h1>
              reverts <span>iot</span>
            </h1>
            <p>
              <span>{t(language, 'Explore')}</span> <i>·</i> <span>{t(language, 'Build')}</span> <i>·</i>{' '}
              <span>{t(language, 'Connect')}</span> <i>·</i> <span>{t(language, 'Create')}</span>
            </p>
          </div>
        </header>

        {/* Center 3D Stage */}
        <main className="stage" id="stage">
          <Circuit
            lesson={activeLesson}
            onOpenSchematic={() => setSchematicModalOpen(true)}
            hideSandboxLauncher
          />
        </main>

        {/* Top-Right Status Card (Progress + Live Clock + Cactus) */}
        <StatusHeader
          categoryLabel="Basics"
          completedCount={completedIds.length}
          totalCount={lessons.length}
        />

        {/* Right Info Panel (Overview / Pinout / Example / Specifications) */}
        <section
          className={`info-card${infoExpanded ? ' is-expanded' : ''}${codeExpanded ? ' is-covered' : ''}`}
          aria-label="Lesson information"
        >
          <div className="tabs" role="tablist" aria-label="Lesson information">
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
                className={activeTab === tab.id ? 'is-active' : undefined}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="info-body info-card-body" role="tabpanel">
            <button
              type="button"
              className="expand"
              aria-label={infoExpanded ? 'Collapse panel' : 'Expand panel'}
              aria-expanded={infoExpanded}
              onClick={() => setInfoExpanded(!infoExpanded)}
            >
              <ExpandIcon expanded={infoExpanded} />
            </button>

            <div className="info-content">
              {activeTab === 'overview' && (
                <>
                  <h2>{displayHeading}</h2>
                  <p className="lede">{renderRichText(displayLede)}</p>
                  {isSmartGrip ? (
                    <SmartGripCurriculumPanel />
                  ) : isGenuFlex ? (
                    <GenuFlexCurriculumPanel />
                  ) : isGenuFlexV1 ? (
                    <GenuFlexV1FitPanel />
                  ) : (
                    <ul className="features">
                      {refLesson.features.map(([iconName, text], i) => (
                        <li key={i}>
                          <span className="feature-icon">
                            <FeatureIconSvg name={iconName} />
                          </span>
                          <span>{renderRichText(text)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="info-section-actions">
                    <button
                      type="button"
                      className="schematic-open-btn"
                      onClick={() => setSchematicModalOpen(true)}
                    >
                      {t(language, 'Schematic')}
                    </button>
                    <button
                      type="button"
                      className={`overview-pill-btn${isDone ? ' is-done' : ''}`}
                      aria-pressed={isDone}
                      onClick={() => toggleComplete(activeLesson.id)}
                    >
                      {isDone ? '✓ Completed' : 'Mark Complete'}
                    </button>
                  </div>
                </>
              )}

              {activeTab === 'pinout' && <PinoutTable scene={scene} />}

              {activeTab === 'example' && (
                <>
                  <h2>{t(language, 'How the code works')}</h2>
                  <ol className="steps">
                    {exampleSteps.map((step, i) => (
                      <li key={i}>{renderRichText(step)}</li>
                    ))}
                  </ol>
                </>
              )}

              {activeTab === 'specifications' && (
                <>
                  <h2>{t(language, 'Specifications')}</h2>
                  <dl className="spec-grid">
                    {displaySpecs.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{renderRichText(value)}</dd>
                      </div>
                    ))}
                  </dl>
                  {isSmartGrip && (
                    <p className="sg-med-note">{pickLang(SMARTGRIP_META.simulatorNotice, language)}</p>
                  )}
                  {isGenuFlex && (
                    <>
                      <p className="sg-med-note">{pickGenuLang(GENUFLEX_META.enclosureNote, language)}</p>
                      <p className="sg-med-note">{pickGenuLang(GENUFLEX_META.clinicalDisclaimer, language)}</p>
                    </>
                  )}
                  {isGenuFlexV1 && (
                    <>
                      <p className="sg-med-note">{pickGenuLang(GENUFLEX_V1_META.wearFitNote, language)}</p>
                      <p className="sg-med-note">{pickGenuLang(GENUFLEX_V1_META.clinicalDisclaimer, language)}</p>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* Bottom-Right Try It Yourself Code & Serial Monitor Card */}
        <InteractiveCodePanel
          lessonId={activeLesson.id}
          sketch={sandboxSketch ?? activeLesson.sketch}
          scene={scene}
        />

        {/* Bottom Lessons Strip */}
        <LessonCarousel />

        {/* Compact Mobile Footer */}
        <footer className="app-foot">
          <button
            type="button"
            className={`credit credit-row${sandboxMode ? ' is-active' : ''}`}
            onClick={toggleSandbox}
          >
            <svg className="credit-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M13 2 4.5 13.5H12L11 22l8.5-11.5H12z" />
            </svg>
            <span className="credit-rule" aria-hidden="true" />
            <span className="credit-text">
              <small>{sandboxMode ? 'Active mode' : 'Free Wiring'}</small>
              <b>{sandboxMode ? 'Exit IoT Lab' : 'ESP32 IoT Lab'}</b>
            </span>
          </button>
        </footer>
      </div>

      {/* GENU-Flex Real-Time Rehabilitation Dashboard Modal */}
      {(isGenuFlex || isGenuFlexV1) && <GenuFlexDashboardModal />}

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
    </>
  )
}
