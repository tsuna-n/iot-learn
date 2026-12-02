/**
 * SmartGripCurriculumPanel — 10 Step-by-Step Interactive Learning Sections
 * Embedded natively inside the Learn ESP32 Info Card Overview tab for SmartGrip.
 * Each section provides:
 * - Learning objectives
 * - Component list
 * - Interactive 3D demonstration trigger (view switch + component focus)
 * - Wiring explanation
 * - Arduino C++ example loader
 * - Common wiring mistakes
 * - Practical exercise
 * Full English + Thai localization.
 */

import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { SMARTGRIP_META, SMARTGRIP_SECTIONS, pickLang } from '../../data/smartGripData.ts'

export function SmartGripCurriculumPanel() {
  const sectionIdx = useSimulatorStore((s) => s.smartGripSectionIdx)
  const setSection = useSimulatorStore((s) => s.setSmartGripSection)
  const codeMode = useSimulatorStore((s) => s.smartGripCodeMode)
  const setCodeMode = useSimulatorStore((s) => s.setSmartGripCodeMode)
  const setSelectedPart = useSimulatorStore((s) => s.setSmartGripSelectedPart)
  const language = useSimulatorStore((s) => s.language)

  const isTh = language === 'th'
  const sec = SMARTGRIP_SECTIONS[sectionIdx] ?? SMARTGRIP_SECTIONS[0]

  function handleSelectSection(idx: number) {
    const target = SMARTGRIP_SECTIONS[idx]
    if (!target) return
    setSection(idx, target.recommendedView)
  }

  function handleFocus3DDemo() {
    setSection(sectionIdx, sec.recommendedView)
    if (sec.focusComponentIds[0]) {
      setSelectedPart(sec.focusComponentIds[0])
    }
  }

  return (
    <div className="sg-curriculum" aria-label={isTh ? 'บทเรียนย่อย 10 ขั้นตอน' : '10-step SmartGrip curriculum'}>
      <div className="sg-curr-meta-badges">
        <span className="sg-badge is-cat">{pickLang(SMARTGRIP_META.category, language)}</span>
        <span className="sg-badge is-diff">{pickLang(SMARTGRIP_META.difficulty, language)}</span>
      </div>

      {/* Numbered 1–10 Section Stepper */}
      <div className="sg-step-strip" role="tablist" aria-label="Learning sections 1 to 10">
        {SMARTGRIP_SECTIONS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={idx === sectionIdx}
            title={pickLang(item.title, language)}
            className={`sg-step-num${idx === sectionIdx ? ' is-active' : ''}`}
            onClick={() => handleSelectSection(idx)}
          >
            {item.number}
          </button>
        ))}
      </div>

      {/* Active Section Card */}
      <article className="sg-section-card">
        <header className="sg-sec-head">
          <h3>{pickLang(sec.title, language)}</h3>
          <div className="sg-sec-nav">
            <button
              type="button"
              disabled={sectionIdx === 0}
              onClick={() => handleSelectSection(sectionIdx - 1)}
              aria-label="Previous section"
            >
              ‹
            </button>
            <span>{sec.number}/10</span>
            <button
              type="button"
              disabled={sectionIdx === SMARTGRIP_SECTIONS.length - 1}
              onClick={() => handleSelectSection(sectionIdx + 1)}
              aria-label="Next section"
            >
              ›
            </button>
          </div>
        </header>

        <p className="sg-sec-demo">{pickLang(sec.demoCaption, language)}</p>

        <div className="sg-sec-quick-btns">
          <button type="button" className="sg-sec-btn is-accent" onClick={handleFocus3DDemo}>
            {isTh ? '🎯 โฟกัสเดโม 3 มิติ' : '🎯 Focus 3D Demo'}
          </button>
          <button
            type="button"
            className={`sg-sec-btn${codeMode === 'section' ? ' is-active' : ''}`}
            onClick={() => setCodeMode(codeMode === 'section' ? 'complete' : 'section')}
          >
            {codeMode === 'section'
              ? isTh
                ? 'ดูโค้ดเต็ม SmartGrip'
                : 'Show Full Firmware'
              : isTh
                ? 'โหลดโค้ดหัวข้อนี้'
                : 'Load Section Code'}
          </button>
        </div>

        <div className="sg-sec-block">
          <h4>{isTh ? 'วัตถุประสงค์การเรียนรู้' : 'Learning Objectives'}</h4>
          <ul>
            {sec.objectives.map((o, i) => (
              <li key={i}>{pickLang(o, language)}</li>
            ))}
          </ul>
        </div>

        <div className="sg-sec-block">
          <h4>{isTh ? 'อุปกรณ์ที่ใช้' : 'Components'}</h4>
          <ul className="sg-comp-tags">
            {sec.components.map((c, i) => (
              <li key={i}>{pickLang(c, language)}</li>
            ))}
          </ul>
        </div>

        <div className="sg-sec-block">
          <h4>{isTh ? 'คำอธิบายการต่อวงจร' : 'Wiring Explanation'}</h4>
          <p>{pickLang(sec.wiringExplanation, language)}</p>
        </div>

        <div className="sg-sec-block is-warn">
          <h4>{isTh ? 'ข้อผิดพลาดที่พบบ่อย' : 'Common Wiring Mistakes'}</h4>
          <ul>
            {sec.commonMistakes.map((m, i) => (
              <li key={i}>{pickLang(m, language)}</li>
            ))}
          </ul>
        </div>

        <div className="sg-sec-block is-ex">
          <h4>{isTh ? 'แบบฝึกหัดภาคปฏิบัติ' : 'Practical Exercise'}</h4>
          <p>{pickLang(sec.practicalExercise, language)}</p>
        </div>
      </article>

      <p className="sg-med-note">{pickLang(SMARTGRIP_META.medicalDisclaimer, language)}</p>
    </div>
  )
}
