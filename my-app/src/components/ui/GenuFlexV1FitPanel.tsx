/**
 * GenuFlexV1FitPanel — Right-Side Overview Guide for Lesson 23 (GENU-Flex V1 3D Wearable)
 *
 * Displays:
 * - Category & difficulty badges + quick posture jump bar (Standing / Seated / X-Ray) & Left/Right toggle
 * - 5-step interactive Wearable Fitting & Safety Guide (GENUFLEX_V1_WEAR_STEPS)
 * - Clickable 13-zone Wearable Hardware Checklist (GENUFLEX_V1_WEAR_PARTS) synced to 3D highlight & camera focus
 * - Fit guidance note & clinical safety disclaimer
 */

import { useState } from 'react'
import {
  type GenuFlexWearPartId,
  type GenuFlexWearPosture,
  useSimulatorStore,
} from '../../store/useSimulatorStore.ts'
import {
  GENUFLEX_V1_META,
  GENUFLEX_V1_WEAR_PARTS,
  GENUFLEX_V1_WEAR_STEPS,
} from '../../data/genuFlexV1Data.ts'
import { pickGenuLang } from '../../data/genuFlexData.ts'

const POSTURE_QUICK_BTNS: Array<{ id: GenuFlexWearPosture; en: string; th: string }> = [
  { id: 'standing', en: 'Standing', th: 'ยืนสวมใส่' },
  { id: 'seated', en: 'Seated', th: 'นั่งฝึก' },
  { id: 'xray', en: 'X-Ray IoT', th: 'X-Ray ภายใน' },
  { id: 'exploded', en: 'Exploded', th: 'แยกชิ้นส่วน' },
  { id: 'wiring', en: 'Wiring', th: 'ผังต่อสาย' },
]

export function GenuFlexV1FitPanel() {
  const posture = useSimulatorStore((s) => s.genuFlexWearPosture)
  const setPosture = useSimulatorStore((s) => s.setGenuFlexWearPosture)
  const selectedPart = useSimulatorStore((s) => s.genuFlexWearSelectedPart)
  const setSelectedPart = useSimulatorStore((s) => s.setGenuFlexWearSelectedPart)
  const explodedWiringOpen = useSimulatorStore((s) => s.explodedWiringOpen)
  const setExplodedWiringOpen = useSimulatorStore((s) => s.setExplodedWiringOpen)
  const dispatchStageAction = useSimulatorStore((s) => s.dispatchStageAction)
  const setDashboardOpen = useSimulatorStore((s) => s.setGenuFlexDashboardOpen)
  const legSide = useSimulatorStore((s) => s.genuFlex.legSide)
  const setLegSide = useSimulatorStore((s) => s.setGenuFlexLegSide)
  const language = useSimulatorStore((s) => s.language)

  const [activeStepIdx, setActiveStepIdx] = useState(0)
  const isTh = language === 'th'
  const currentStep = GENUFLEX_V1_WEAR_STEPS[activeStepIdx] ?? GENUFLEX_V1_WEAR_STEPS[0]

  function handleSelectStep(idx: number) {
    const step = GENUFLEX_V1_WEAR_STEPS[idx]
    if (!step) return
    setActiveStepIdx(idx)
    setPosture(step.recommendedPosture)
    if (step.focusPartIds[0]) {
      setSelectedPart(step.focusPartIds[0])
    }
  }

  function handleInspectPart(partId: GenuFlexWearPartId) {
    const internalParts = new Set<GenuFlexWearPartId>([
      'wear-esp32',
      'wear-i2c-hub',
      'wear-lipo',
      'wear-vbat-divider',
    ])
    if (internalParts.has(partId) && posture !== 'xray' && posture !== 'exploded' && posture !== 'wiring') {
      setPosture('xray')
    }
    setSelectedPart(partId)
    dispatchStageAction('focusPart', partId)
  }

  return (
    <div
      className="sg-curriculum gf-curriculum gf-wear-fit-panel"
      aria-label={isTh ? 'คู่มือสวมใส่ GENU-Flex V1 3 มิติ' : 'GENU-Flex V1 3D wearable fit guide'}
    >
      <div className="sg-curr-meta-badges">
        <span className="sg-badge is-cat">{pickGenuLang(GENUFLEX_V1_META.category, language)}</span>
        <span className="sg-badge is-diff">{pickGenuLang(GENUFLEX_V1_META.difficulty, language)}</span>
      </div>

      {/* Quick Posture + Leg Side + Dashboard Actions */}
      <div className="gf-wear-quick-bar">
        <div className="gf-wear-quick-group" role="group" aria-label={isTh ? 'สลับท่าทาง 3 มิติ' : 'Quick posture switch'}>
          {POSTURE_QUICK_BTNS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`sg-sec-btn${posture === p.id ? ' is-active' : ''}`}
              onClick={() => setPosture(p.id)}
            >
              {isTh ? p.th : p.en}
            </button>
          ))}
        </div>
        <div className="gf-wear-quick-group">
          <button
            type="button"
            className="sg-sec-btn"
            onClick={() => setLegSide(legSide === 'left' ? 'right' : 'left')}
          >
            {legSide === 'left'
              ? isTh ? '🦵 ขาซ้าย ⇄ ขวา' : '🦵 Left ⇄ Right'
              : isTh ? '🦵 ขาขวา ⇄ ซ้าย' : '🦵 Right ⇄ Left'}
          </button>
          <button
            type="button"
            className={`sg-sec-btn${explodedWiringOpen ? ' is-active' : ''}`}
            onClick={() => setExplodedWiringOpen(!explodedWiringOpen)}
          >
            {isTh ? '🧩 แยกชิ้นส่วน & ต่อสายทีละเส้น' : '🧩 Explode & Wire Guide'}
          </button>
          <button
            type="button"
            className="sg-sec-btn is-accent"
            onClick={() => setDashboardOpen(true)}
          >
            {isTh ? '📊 แดชบอร์ด V1' : '📊 V1 Dashboard'}
          </button>
        </div>
      </div>

      {/* 5-Step Wearable Fitting & Safety Stepper */}
      <div className="gf-wear-steps-section">
        <div className="gf-wear-subhead">
          <h4>{isTh ? 'วิธีสวมใส่จริง 5 ขั้นตอน' : '5-Step Wearable Fitting Guide'}</h4>
          <span>{currentStep.step}/5</span>
        </div>

        <div className="gf-wear-step-pills" role="tablist" aria-label="Wearable fitting steps 1 to 5">
          {GENUFLEX_V1_WEAR_STEPS.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={idx === activeStepIdx}
              className={`sg-step-num${idx === activeStepIdx ? ' is-active' : ''}`}
              onClick={() => handleSelectStep(idx)}
              title={pickGenuLang(st.title, language)}
            >
              {st.step}
            </button>
          ))}
        </div>

        <article className="sg-section-card gf-wear-step-card">
          <header className="sg-sec-head">
            <h3>{pickGenuLang(currentStep.title, language)}</h3>
            <div className="sg-sec-nav">
              <button
                type="button"
                disabled={activeStepIdx === 0}
                onClick={() => handleSelectStep(activeStepIdx - 1)}
                aria-label="Previous fitting step"
              >
                ‹
              </button>
              <button
                type="button"
                disabled={activeStepIdx === GENUFLEX_V1_WEAR_STEPS.length - 1}
                onClick={() => handleSelectStep(activeStepIdx + 1)}
                aria-label="Next fitting step"
              >
                ›
              </button>
            </div>
          </header>

          <p className="gf-wear-step-inst">{pickGenuLang(currentStep.instruction, language)}</p>

          <div className="sg-sec-block is-warn">
            <h4>{isTh ? 'จุดตรวจความปลอดภัย' : 'Safety Check'}</h4>
            <p>{pickGenuLang(currentStep.safetyCheck, language)}</p>
          </div>
        </article>
      </div>

      {/* Clickable 13-Point Wearable IoT Hardware Checklist */}
      <div className="gf-wear-parts-section">
        <div className="gf-wear-subhead">
          <h4>{isTh ? 'อุปกรณ์บนร่างกาย 13 จุด (คลิกไฮไลต์ 3 มิติ)' : '13 Wearable Hardware Zones (Click to Highlight)'}</h4>
          <span>13</span>
        </div>

        <ul className="gf-wear-parts-list">
          {GENUFLEX_V1_WEAR_PARTS.map((part) => {
            const active = selectedPart === part.id
            return (
              <li key={part.id}>
                <button
                  type="button"
                  className={`gf-wear-part-item${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => handleInspectPart(part.id)}
                >
                  <div className="gf-wear-part-top">
                    <strong>{part.shortLabel}</strong>
                    <code>{part.pinOrBus.split('·')[0].trim()}</code>
                  </div>
                  <small>{pickGenuLang(part.mountZone, language)}</small>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <p className="sg-med-note">{pickGenuLang(GENUFLEX_V1_META.wearFitNote, language)}</p>
      <p className="sg-med-note">{pickGenuLang(GENUFLEX_V1_META.clinicalDisclaimer, language)}</p>
    </div>
  )
}
