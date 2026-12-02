/**
 * GenuFlexCurriculumPanel — 15 Step-by-Step Interactive Learning Stages
 * Embedded natively inside the Learn ESP32 Info Card Overview tab for GENU-Flex.
 * Each stage provides:
 * - Learning objectives
 * - Required components
 * - Interactive 3D demonstration trigger (view switch + component focus)
 * - Pinout summary & wiring explanation
 * - Algorithm explanation
 * - Arduino C++ example loader
 * - Common engineering mistakes
 * - Practical hands-on exercise
 * Full English + Thai localization, enclosure verification note & clinical boundary notice.
 */

import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { GENUFLEX_META, GENUFLEX_STAGES, pickGenuLang } from '../../data/genuFlexData.ts'

export function GenuFlexCurriculumPanel() {
  const stageIdx = useSimulatorStore((s) => s.genuFlexStageIdx)
  const setStage = useSimulatorStore((s) => s.setGenuFlexStage)
  const codeMode = useSimulatorStore((s) => s.genuFlexCodeMode)
  const setCodeMode = useSimulatorStore((s) => s.setGenuFlexCodeMode)
  const setSelectedPart = useSimulatorStore((s) => s.setGenuFlexSelectedPart)
  const setDashboardOpen = useSimulatorStore((s) => s.setGenuFlexDashboardOpen)
  const language = useSimulatorStore((s) => s.language)

  const isTh = language === 'th'
  const stage = GENUFLEX_STAGES[stageIdx] ?? GENUFLEX_STAGES[0]

  function handleSelectStage(idx: number) {
    const target = GENUFLEX_STAGES[idx]
    if (!target) return
    setStage(idx, target.recommendedView)
  }

  function handleFocus3DDemo() {
    setStage(stageIdx, stage.recommendedView)
    if (stage.focusComponentIds[0]) {
      setSelectedPart(stage.focusComponentIds[0])
    }
  }

  return (
    <div className="sg-curriculum gf-curriculum" aria-label={isTh ? 'บทเรียนย่อย 15 ขั้นตอน' : '15-stage GENU-Flex curriculum'}>
      <div className="sg-curr-meta-badges">
        <span className="sg-badge is-cat">{pickGenuLang(GENUFLEX_META.category, language)}</span>
        <span className="sg-badge is-diff">{pickGenuLang(GENUFLEX_META.difficulty, language)}</span>
      </div>

      {/* Numbered 1–15 Stage Stepper (5x3 compact grid) */}
      <div className="sg-step-strip gf-step-strip" role="tablist" aria-label="Learning stages 1 to 15">
        {GENUFLEX_STAGES.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={idx === stageIdx}
            title={pickGenuLang(item.title, language)}
            className={`sg-step-num${idx === stageIdx ? ' is-active' : ''}`}
            onClick={() => handleSelectStage(idx)}
          >
            {item.number}
          </button>
        ))}
      </div>

      {/* Active Stage Card */}
      <article className="sg-section-card">
        <header className="sg-sec-head">
          <h3>{pickGenuLang(stage.title, language)}</h3>
          <div className="sg-sec-nav">
            <button
              type="button"
              disabled={stageIdx === 0}
              onClick={() => handleSelectStage(stageIdx - 1)}
              aria-label="Previous stage"
            >
              ‹
            </button>
            <span>{stage.number}/15</span>
            <button
              type="button"
              disabled={stageIdx === GENUFLEX_STAGES.length - 1}
              onClick={() => handleSelectStage(stageIdx + 1)}
              aria-label="Next stage"
            >
              ›
            </button>
          </div>
        </header>

        <p className="sg-sec-demo">{pickGenuLang(stage.demoCaption, language)}</p>

        <div className="sg-sec-quick-btns">
          <button type="button" className="sg-sec-btn is-accent" onClick={handleFocus3DDemo}>
            {isTh ? '🎯 โฟกัสเดโม 3 มิติ' : '🎯 Focus 3D Demo'}
          </button>
          <button
            type="button"
            className={`sg-sec-btn${codeMode === 'stage' ? ' is-active' : ''}`}
            onClick={() => setCodeMode(codeMode === 'stage' ? 'complete' : 'stage')}
          >
            {codeMode === 'stage'
              ? isTh ? 'ดูโค้ดเต็ม' : 'Full Firmware'
              : isTh ? 'โหลดโค้ดขั้นนี้' : 'Load Stage Code'}
          </button>
          <button
            type="button"
            className="sg-sec-btn"
            onClick={() => setDashboardOpen(true)}
          >
            {isTh ? '📊 แดชบอร์ด' : '📊 Dashboard'}
          </button>
        </div>

        <div className="sg-sec-block">
          <h4>{isTh ? 'วัตถุประสงค์การเรียนรู้' : 'Learning Objectives'}</h4>
          <ul>
            {stage.objectives.map((o, i) => (
              <li key={i}>{pickGenuLang(o, language)}</li>
            ))}
          </ul>
        </div>

        <div className="sg-sec-block">
          <h4>{isTh ? 'อุปกรณ์ที่ใช้' : 'Required Components'}</h4>
          <ul className="sg-comp-tags">
            {stage.components.map((c, i) => (
              <li key={i}>{pickGenuLang(c, language)}</li>
            ))}
          </ul>
        </div>

        <div className="sg-sec-block">
          <h4>{isTh ? 'ผังขาและการต่อวงจร' : 'Pinout & Wiring Explanation'}</h4>
          <ul className="gf-pin-summary">
            {stage.pinoutSummary.map((line, i) => (
              <li key={i}><code>{line}</code></li>
            ))}
          </ul>
          <p>{pickGenuLang(stage.wiringExplanation, language)}</p>
        </div>

        <div className="sg-sec-block is-algo">
          <h4>{isTh ? 'คำอธิบายอัลกอริทึม' : 'Algorithm Explanation'}</h4>
          <p>{pickGenuLang(stage.algorithmExplanation, language)}</p>
        </div>

        <div className="sg-sec-block is-warn">
          <h4>{isTh ? 'ข้อผิดพลาดที่พบบ่อย' : 'Common Mistakes'}</h4>
          <ul>
            {stage.commonMistakes.map((m, i) => (
              <li key={i}>{pickGenuLang(m, language)}</li>
            ))}
          </ul>
        </div>

        <div className="sg-sec-block is-ex">
          <h4>{isTh ? 'แบบฝึกหัดภาคปฏิบัติ' : 'Practical Exercise'}</h4>
          <p>{pickGenuLang(stage.practicalExercise, language)}</p>
        </div>
      </article>

      <p className="sg-med-note">{pickGenuLang(GENUFLEX_META.enclosureNote, language)}</p>
      <p className="sg-med-note">{pickGenuLang(GENUFLEX_META.clinicalDisclaimer, language)}</p>
    </div>
  )
}
