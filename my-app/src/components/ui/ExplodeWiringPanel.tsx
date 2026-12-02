/**
 * ExplodeWiringPanel — Interactive "แยกชิ้นส่วน IoT & ดูวิธีต่อสายแบบละเอียด"
 * Works across BOTH SmartGrip (all 38 wires grouped into 5 electrical stages with
 * single-wire 3D highlighting + Exploded/Flat-Wiring toggle) AND all 20 Lessons
 * (explodes 3D parts on the bench + lists step-by-step pin wiring with click-to-focus).
 * Also offers 1-click "ส่งไปทดลองต่อเองที่ IoT Lab" launchers!
 */

import { useMemo, useState } from 'react'
import { getRefLesson } from '../../data/referenceLessons.ts'
import { SMARTGRIP_TH_PINOUT } from '../../data/smartGripData.ts'
import { getLessonScene } from '../../engine/lessonScenes.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import {
  SMARTGRIP_PART_MAP,
  SMARTGRIP_WIRES,
  type SmartGripWireSpec,
} from '../three/smartgrip/smartGripLayout.ts'
import { renderRichText } from './RichText.tsx'

type SmartGripWireGroup = 'all' | 'power' | 'fsr' | 'rgb' | 'motor' | 'button'

const WIRE_GROUPS: Array<{ id: SmartGripWireGroup; en: string; th: string }> = [
  { id: 'all', en: `All (${SMARTGRIP_WIRES.length})`, th: `ทั้งหมด (${SMARTGRIP_WIRES.length})` },
  { id: 'power', en: 'Power', th: 'ภาคจ่ายไฟ' },
  { id: 'fsr', en: '3× FSR', th: 'FSR×3' },
  { id: 'rgb', en: 'RGB LED', th: 'ไฟ RGB' },
  { id: 'motor', en: 'MOSFET Motor', th: 'มอเตอร์' },
  { id: 'button', en: 'Calib Btn', th: 'ปุ่มสอบเทียบ' },
]

function getWireTip(wire: SmartGripWireSpec, isTh: boolean): string {
  switch (wire.group) {
    case 'power':
      return isTh
        ? 'ไฟแบต 18650 (3.0–4.2V) ต้องผ่าน TP4056 → สวิตช์ → Buck-Boost 3.3V ห้ามเข้า 3V3 ตรง!'
        : '18650 (3.0–4.2V) MUST go through protected TP4056 → Switch → 3.3V Buck-Boost (never direct to 3V3).'
    case 'fsr':
      return isTh
        ? 'วงจรแบ่งแรงดัน 3.3V → FSR → จุดอ่าน ADC (GPIO0/1/3) → 10 kΩ → GND (เว้น GPIO2 ที่เป็น Strapping)'
        : 'Voltage divider: 3.3V → FSR → ADC node (GPIO0/1/3) → 10 kΩ → GND (skips strapping GPIO2).'
    case 'rgb':
      return isTh
        ? 'หลอด Common-Anode ต่อขายาวสุดเข้า 3.3V และใส่ 220 Ω แยกทุกสี (PWM แบบ Active-LOW)'
        : 'Common-Anode ties longest pin (+) to 3.3V with one 220 Ω resistor per cathode (active-LOW PWM).'
    case 'motor':
      return isTh
        ? 'ห้ามต่อมอเตอร์เข้า GPIO7 ตรง! ใช้ AO3400 N-MOSFET + 100 Ω + 100 kΩ และหันแถบเงิน 1N5819 ไปทาง +3.3V'
        : 'Never drive motor directly from GPIO7! Use AO3400 MOSFET + 100 Ω/100 kΩ and 1N5819 silver band to +3.3V.'
    case 'button':
      return isTh
        ? 'ต่อข้ามขาปุ่ม 4 ขาแบบทแยงมุมเข้า GPIO10 (INPUT_PULLUP) และ GND เพื่อกันกดค้าง'
        : 'Wire diagonally across the 4-pin tactile switch between GPIO10 (INPUT_PULLUP) and GND.'
  }
}

export function ExplodeWiringPanel({ lessonId }: { lessonId: string }) {
  const open = useSimulatorStore((s) => s.explodedWiringOpen)
  const setOpen = useSimulatorStore((s) => s.setExplodedWiringOpen)
  const language = useSimulatorStore((s) => s.language)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const smartGripView = useSimulatorStore((s) => s.smartGripView)
  const setSmartGripView = useSimulatorStore((s) => s.setSmartGripView)
  const focusedWireId = useSimulatorStore((s) => s.smartGripFocusedWireId)
  const setFocusedWireId = useSimulatorStore((s) => s.setSmartGripFocusedWireId)
  const setSmartGripSelectedPart = useSimulatorStore((s) => s.setSmartGripSelectedPart)
  const dispatchStageAction = useSimulatorStore((s) => s.dispatchStageAction)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)

  const summonBeginnerKit = useSandboxStore((s) => s.summonBeginnerKit)
  const cloneFromLesson = useSandboxStore((s) => s.cloneFromLesson)
  const loadTemplate = useSandboxStore((s) => s.loadTemplate)

  const [wireGroup, setWireGroup] = useState<SmartGripWireGroup>('all')
  const [activeLessonStep, setActiveLessonStep] = useState<number>(0)

  const isTh = language === 'th'
  const isSmartGrip = lessonId === 'smartgrip'
  const refLesson = useMemo(() => getRefLesson(lessonId), [lessonId])
  const scene = useMemo(() => getLessonScene(lessonId), [lessonId])

  const filteredWires = useMemo(
    () => (wireGroup === 'all' ? SMARTGRIP_WIRES : SMARTGRIP_WIRES.filter((w) => w.group === wireGroup)),
    [wireGroup],
  )

  const focusedWire = useMemo(
    () => (focusedWireId ? SMARTGRIP_WIRES.find((w) => w.id === focusedWireId) ?? null : null),
    [focusedWireId],
  )

  if (!open) return null

  const lessonRows = isSmartGrip && isTh ? SMARTGRIP_TH_PINOUT : refLesson.pinout

  function selectSmartGripWire(wire: SmartGripWireSpec) {
    setFocusedWireId(wire.id)
    setSmartGripSelectedPart(wire.fromPart)
    if (smartGripView === 'assembled' || smartGripView === 'interactive') {
      setSmartGripView('wiring')
    }
  }

  function stepSmartGripWire(delta: -1 | 1) {
    if (filteredWires.length === 0) return
    const currIdx = focusedWireId ? filteredWires.findIndex((w) => w.id === focusedWireId) : -1
    const nextIdx =
      currIdx < 0
        ? delta > 0
          ? 0
          : filteredWires.length - 1
        : (currIdx + delta + filteredWires.length) % filteredWires.length
    selectSmartGripWire(filteredWires[nextIdx])
  }

  function openInLab(mode: 'fsr-divider' | 'mosfet-motor' | 'smartgrip-lab' | 'lesson-clone') {
    setOpen(false)
    if (mode === 'fsr-divider' || mode === 'mosfet-motor') {
      summonBeginnerKit(mode, boardVariant)
    } else if (mode === 'smartgrip-lab') {
      loadTemplate('smartgrip-lab', boardVariant)
    } else {
      cloneFromLesson(lessonId, boardVariant)
    }
    dispatchCamera('reset')
  }

  return (
    <aside
      className="explode-wiring-panel"
      role="region"
      aria-label={isTh ? 'โหมดแยกชิ้นส่วนและวิธีต่อสายแบบละเอียด' : 'Exploded parts and detailed wiring guide'}
    >
      <header className="ewp-head">
        <div>
          <span className="ewp-kicker">
            {isTh ? '🧩 แยกชิ้นส่วน · วิธีต่อสายแบบละเอียด' : '🧩 EXPLODED PARTS · DETAILED WIRING'}
          </span>
          <h3>{isSmartGrip ? 'SmartGrip (ESP32-C3)' : refLesson.heading}</h3>
        </div>
        <button
          type="button"
          className="mini-close-btn"
          aria-label={isTh ? 'ปิดโหมดแยกชิ้นส่วน' : 'Close exploded wiring guide'}
          onClick={() => setOpen(false)}
        >
          ×
        </button>
      </header>

      {isSmartGrip ? (
        <>
          {/* Quick switch between 3D Exploded Layers vs Flat Complete Wiring Bench */}
          <div className="ewp-mode-bar">
            <button
              type="button"
              className={smartGripView === 'exploded' ? 'is-active' : undefined}
              onClick={() => setSmartGripView('exploded')}
            >
              {isTh ? '🧩 แยกชั้นอุปกรณ์ 3 มิติ' : '🧩 3D Exploded'}
            </button>
            <button
              type="button"
              className={smartGripView === 'wiring' ? 'is-active' : undefined}
              onClick={() => setSmartGripView('wiring')}
            >
              {isTh ? '🔌 กางวงจรดูสายชัด ๆ' : '🔌 Flat Wiring'}
            </button>
            {focusedWireId && (
              <button
                type="button"
                className="ewp-clear-btn"
                onClick={() => setFocusedWireId(null)}
              >
                {isTh ? 'แสดงทุกเส้น' : 'Show All'}
              </button>
            )}
          </div>

          {/* Subsystem filter chips */}
          <div className="ewp-group-chips" role="tablist">
            {WIRE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={wireGroup === g.id}
                className={wireGroup === g.id ? 'is-active' : undefined}
                onClick={() => {
                  setWireGroup(g.id)
                  setFocusedWireId(null)
                }}
              >
                {isTh ? g.th : g.en}
              </button>
            ))}
          </div>

          {/* Focused Wire Stepper Card */}
          <div className="ewp-stepper-bar">
            <button type="button" onClick={() => stepSmartGripWire(-1)} aria-label="Previous wire">
              ‹ {isTh ? 'เส้นก่อนหน้า' : 'Prev Wire'}
            </button>
            <span>
              {focusedWire
                ? `${filteredWires.findIndex((w) => w.id === focusedWire.id) + 1} / ${filteredWires.length}`
                : isTh
                  ? `คลิกเลือกทีละเส้น (${filteredWires.length})`
                  : `Click a wire (${filteredWires.length})`}
            </span>
            <button type="button" onClick={() => stepSmartGripWire(1)} aria-label="Next wire">
              {isTh ? 'เส้นถัดไป' : 'Next Wire'} ›
            </button>
          </div>

          {focusedWire && (
            <div className="ewp-focus-card" role="status" aria-live="polite">
              <div className="ewp-focus-top">
                <span className="wire-dot" style={{ ['--c' as string]: focusedWire.color }} />
                <strong>{isTh ? focusedWire.label.th : focusedWire.label.en}</strong>
              </div>
              <div className="ewp-focus-pins">
                <code>
                  {SMARTGRIP_PART_MAP.get(focusedWire.fromPart)?.shortLabel} · {focusedWire.fromPin}
                </code>
                <span>➔</span>
                <code>
                  {SMARTGRIP_PART_MAP.get(focusedWire.toPart)?.shortLabel} · {focusedWire.toPin}
                </code>
              </div>
              <p className="ewp-focus-tip">{getWireTip(focusedWire, isTh)}</p>
            </div>
          )}

          {/* Detailed Pin-by-Pin Wire Checklist */}
          <ol className="ewp-wire-list">
            {filteredWires.map((wire, idx) => {
              const isSel = focusedWireId === wire.id
              const fromName = SMARTGRIP_PART_MAP.get(wire.fromPart)?.shortLabel ?? wire.fromPart
              const toName = SMARTGRIP_PART_MAP.get(wire.toPart)?.shortLabel ?? wire.toPart
              return (
                <li key={wire.id}>
                  <button
                    type="button"
                    className={`ewp-wire-item${isSel ? ' is-selected' : ''}`}
                    onClick={() => selectSmartGripWire(wire)}
                  >
                    <span className="ewp-step-idx">{idx + 1}</span>
                    <span className="wire-dot" style={{ ['--c' as string]: wire.color }} />
                    <span className="ewp-wire-text">
                      <b>{isTh ? wire.label.th : wire.label.en}</b>
                      <small>
                        {fromName} [{wire.fromPin}] ➔ {toName} [{wire.toPin}] · {wire.net}
                      </small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          {/* 1-Click Send SmartGrip Practice Kits to Free IoT Lab */}
          <div className="ewp-lab-footer">
            <span className="ewp-lab-label">
              {isTh ? '⚡ นำอุปกรณ์ไปทดลองต่อสายเองที่ IoT LAB:' : '⚡ Practice wiring in Free IoT Lab:'}
            </span>
            <div className="ewp-lab-btns">
              <button type="button" onClick={() => openInLab('fsr-divider')}>
                {isTh ? '🖐️ ฝึกต่อ FSR+10kΩ' : '🖐️ FSR Divider Kit'}
              </button>
              <button type="button" onClick={() => openInLab('mosfet-motor')}>
                {isTh ? '📳 ฝึกต่อ MOSFET+มอเตอร์' : '📳 MOSFET Motor Kit'}
              </button>
              <button type="button" className="is-accent" onClick={() => openInLab('smartgrip-lab')}>
                {isTh ? '⚡ เปิดวงจร SmartGrip ใน LAB' : '⚡ Open SmartGrip in Lab'}
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="ewp-lesson-note">
            {isTh
              ? 'ชิ้นส่วน 3 มิติถูกแยกออกจากบอร์ดแล้ว คลิกแต่ละขั้นตอนเพื่อโฟกัสอุปกรณ์และตรวจดูขาต่อสายอย่างละเอียด'
              : '3D parts are separated for inspection. Click any wiring step below to focus that component and inspect its pin connections.'}
          </p>

          <ol className="ewp-wire-list">
            {lessonRows.map(([pin, connectsTo, whatItDoes, dotColor], idx) => {
              const sceneRow = scene.pinout[idx]
              const isSel = activeLessonStep === idx
              return (
                <li key={`${pin}-${idx}`}>
                  <button
                    type="button"
                    className={`ewp-wire-item${isSel ? ' is-selected' : ''}`}
                    onClick={() => {
                      setActiveLessonStep(idx)
                      if (sceneRow?.componentId) {
                        dispatchStageAction('focusPart', sceneRow.componentId)
                      }
                    }}
                  >
                    <span className="ewp-step-idx">{idx + 1}</span>
                    <span className="wire-dot" style={{ ['--c' as string]: dotColor }} />
                    <span className="ewp-wire-text">
                      <b>
                        <code>{pin}</code> ➔ {renderRichText(connectsTo)}
                      </b>
                      <small>{renderRichText(whatItDoes)}</small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          <div className="ewp-lab-footer">
            <button
              type="button"
              className="ewp-lab-full-btn"
              onClick={() => openInLab('lesson-clone')}
            >
              {isTh
                ? '⚡ ส่งอุปกรณ์บทเรียนนี้ไปลองต่อสายเองใน IoT Lab →'
                : '⚡ Send these parts to Free IoT Lab to practice wiring →'}
            </button>
          </div>
        </>
      )}
    </aside>
  )
}
