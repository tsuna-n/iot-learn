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
import { GENUFLEX_V1_TH_PINOUT } from '../../data/genuFlexV1Data.ts'
import { getLessonScene } from '../../engine/lessonScenes.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import {
  SMARTGRIP_PART_MAP,
  SMARTGRIP_WIRES,
  type SmartGripWireSpec,
} from '../three/smartgrip/smartGripLayout.ts'
import {
  GENUFLEX_PART_MAP,
  GENUFLEX_WIRES,
  type GenuFlexWireGroup,
  type GenuFlexWireSpec,
} from '../three/genuflex/genuFlexLayout.ts'
import {
  GENUFLEX_V1_PART_MAP,
  GENUFLEX_V1_WIRES,
  type GenuFlexV1WireGroup,
  type GenuFlexV1WireSpec,
} from '../three/genuflex/genuFlexV1Layout.ts'
import { renderRichText } from './RichText.tsx'

type SmartGripWireGroup = 'all' | 'power' | 'fsr' | 'rgb' | 'motor' | 'button'
type GenuWireFilter = 'all' | GenuFlexWireGroup
type GenuV1WireFilter = 'all' | GenuFlexV1WireGroup

const WIRE_GROUPS: Array<{ id: SmartGripWireGroup; en: string; th: string }> = [
  { id: 'all', en: `All (${SMARTGRIP_WIRES.length})`, th: `ทั้งหมด (${SMARTGRIP_WIRES.length})` },
  { id: 'power', en: 'Power', th: 'ภาคจ่ายไฟ' },
  { id: 'fsr', en: '3× FSR', th: 'FSR×3' },
  { id: 'rgb', en: 'RGB LED', th: 'ไฟ RGB' },
  { id: 'motor', en: 'MOSFET Motor', th: 'มอเตอร์' },
  { id: 'button', en: 'Calib Btn', th: 'ปุ่มสอบเทียบ' },
]

const GENU_WIRE_GROUPS: Array<{ id: GenuWireFilter; en: string; th: string }> = [
  { id: 'all', en: `All (${GENUFLEX_WIRES.length})`, th: `ทั้งหมด (${GENUFLEX_WIRES.length})` },
  { id: 'power', en: 'Power', th: 'ภาคจ่ายไฟ' },
  { id: 'i2c', en: 'I2C Bus', th: 'บัส I2C' },
  { id: 'ad0', en: 'AD0 Strap', th: 'กำหนด AD0' },
  { id: 'io', en: 'Btn & LED', th: 'ปุ่ม/LED' },
  { id: 'vbat', en: 'VBAT ADC', th: 'วัดแบต' },
]

const GENU_V1_WIRE_GROUPS: Array<{ id: GenuV1WireFilter; en: string; th: string }> = [
  { id: 'all', en: `All (${GENUFLEX_V1_WIRES.length})`, th: `ทั้งหมด (${GENUFLEX_V1_WIRES.length})` },
  { id: 'power', en: 'Power (11)', th: 'ภาคจ่ายไฟ (11)' },
  { id: 'i2c', en: 'I2C Hub (18)', th: 'บัส I2C Hub (18)' },
  { id: 'ad0', en: 'AD0/DIR (3)', th: 'AD0/DIR (3)' },
  { id: 'safety', en: 'Safety (5)', th: 'Safety ฉุกเฉิน (5)' },
  { id: 'vbat', en: 'VBAT (3)', th: 'วัดแบต (3)' },
  { id: 'io', en: 'Btn & LED (5)', th: 'ปุ่ม/LED (5)' },
]

function getGenuV1WireTip(wire: GenuFlexV1WireSpec, isTh: boolean): string {
  switch (wire.group) {
    case 'power':
      return isTh
        ? 'แบต Li-Po 3.7V (3.0–4.2V) ต้องผ่าน TP4056 → สวิตช์ → Buck-Boost 3.3V + C 100µF/0.1µF ห้ามต่อไฟแบตตรงเข้า 3V3 ของ ESP32-C3 และปิดสวิตช์ทุกครั้งขณะชาร์จ USB-C'
        : 'Li-Po 3.7V (3.0–4.2V) MUST pass through TP4056 → Slide Switch → 3.3V Buck-Boost + 100µF/0.1µF caps. Never feed 4.2V direct to 3V3, and switch OFF during USB-C charging.'
    case 'i2c':
      return isTh
        ? 'GENU-Flex V1 ใช้บอร์ด I2C Hub 4CH รับสายหลักจาก GPIO4 (SDA) / GPIO5 (SCL) แล้วกระจายแบบดาวไปยัง 4 พอร์ต (0x68, 0x69, 0x36, 0x3C) ลดสายพันกันบนข้อเข่า'
        : 'GENU-Flex V1 routes ESP32-C3 GPIO4 (SDA) & GPIO5 (SCL) into the 4CH I2C Hub, branching cleanly in star topology to 0x68, 0x69, 0x36, and 0x3C at 100 kHz.'
    case 'ad0':
      return isTh
        ? 'ล็อกแอดเดรสไม่ให้ชนกัน: MPU6050 ต้นขา AD0→GND (0x68), MPU6050 หน้าแข้ง AD0→3.3V (0x69) และ AS5600 DIR→GND เพื่อหมุนตามเข็มเพิ่มระดับ 1→12'
        : 'Prevent I2C collisions: strap Thigh MPU6050 AD0→GND (0x68), Shin MPU6050 AD0→3.3V (0x69), and AS5600 DIR→GND for CW Level 1→12 direction.'
    case 'safety':
      return isTh
        ? 'ระบบความปลอดภัย V1: สวิตช์ปลดฉุกเฉินต่อ GPIO2 (INPUT_PULLUP Active-LOW, ปล่อยปกติ HIGH ตอนบูต) · เซนเซอร์ Hall Detent A3144 ต่อ GPIO3 ตรวจว่าปุ่มแรงต้านลงร่องล็อกสนิท'
        : 'V1 Safety Interlocks: Emergency Release micro-switch wires to GPIO2 (active-LOW, keep idle HIGH at boot strapping) and A3144 Hall Detent wires to GPIO3 to verify dial lock.'
    case 'vbat':
      return isTh
        ? 'โมดูล VBAT Divider (100kΩ/100kΩ) หารแรงดันแบตหลังสวิตช์ลงครึ่งหนึ่ง (1.50–2.10V) เข้า GPIO0 (ADC1) — ห้ามลืมต่อขา GND มิฉะนั้นไฟ 4.2V จะวิ่งเข้าขา GPIO0 ตรง!'
        : 'VBAT 100kΩ/100kΩ divider halves switched Li-Po voltage (1.50–2.10V) safely for GPIO0 ADC1 — always verify divider GND so 4.2V never passes through!'
    case 'io':
      return isTh
        ? 'ใน V1 ปุ่มตั้งศูนย์ 0° ย้ายมาต่อที่ GPIO10 (INPUT_PULLUP) ลง GND (เพราะ GPIO3 ใช้กับ Hall Detent) ส่วนไฟสถานะ LED ต่อ GPIO6 → R 220 Ω → LED → GND'
        : 'In V1, the 0° Calibration Button uses GPIO10 (INPUT_PULLUP → GND, freeing GPIO3 for Hall Detent), while Status LED uses GPIO6 → 220 Ω → LED → GND.'
  }
}

function getGenuWireTip(wire: GenuFlexWireSpec, isTh: boolean): string {
  switch (wire.group) {
    case 'power':
      return isTh
        ? '18650 (3.0–4.2V) ต้องผ่าน TP4056 → สวิตช์ → Buck-Boost 3.3V + C 100µF/0.1µF ห้ามต่อแบตเข้า 3V3 ตรง!'
        : '18650 (3.0–4.2V) MUST go through TP4056 → Switch → 3.3V Buck-Boost + 100µF/0.1µF caps (never direct to 3V3).'
    case 'i2c':
      return isTh
        ? 'บัส I2C ร่วมที่ GPIO4 (SDA) และ GPIO5 (SCL) ความเร็ว 100 kHz — ตรวจ R Pull-up ของทุกบอร์ดก่อนใส่เพิ่ม'
        : 'Shared 100 kHz I2C bus on GPIO4 (SDA) & GPIO5 (SCL). Check on-board module pull-ups before adding external resistors.'
    case 'ad0':
      return isTh
        ? 'ต่อ AD0 ของ MPU6050 ต้นขาลง GND (0x68) และหน้าแข้งเข้า 3.3V (0x69) เพื่อป้องกันแอดเดรส I2C ชนกัน'
        : 'Strap Thigh MPU6050 AD0 → GND (0x68) and Shin MPU6050 AD0 → 3.3V (0x69) to prevent I2C address collision.'
    case 'io':
      return isTh
        ? 'ปุ่มสอบเทียบต่อ GPIO3 (INPUT_PULLUP) ลง GND · LED สถานะต่อ GPIO6 → 220 Ω → LED → GND'
        : 'Calibration button wires GPIO3 (INPUT_PULLUP) → GND; Status LED uses GPIO6 → 220 Ω → LED → GND.'
    case 'vbat':
      return isTh
        ? 'วงจรแบ่งแรงดัน 100 kΩ / 100 kΩ หารแรงดันแบตลงครึ่งหนึ่ง (≤2.1V) ปลอดภัยสำหรับ ADC1 ที่ขา GPIO0'
        : '100 kΩ / 100 kΩ voltage divider halves VBAT (≤2.1 V max) safely into ESP32-C3 ADC1 on GPIO0.'
  }
}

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
  const genuFlexView = useSimulatorStore((s) => s.genuFlexView)
  const setGenuFlexView = useSimulatorStore((s) => s.setGenuFlexView)
  const genuFocusedWireId = useSimulatorStore((s) => s.genuFlexFocusedWireId)
  const setGenuFocusedWireId = useSimulatorStore((s) => s.setGenuFlexFocusedWireId)
  const setGenuSelectedPart = useSimulatorStore((s) => s.setGenuFlexSelectedPart)
  const wearPosture = useSimulatorStore((s) => s.genuFlexWearPosture)
  const setWearPosture = useSimulatorStore((s) => s.setGenuFlexWearPosture)
  const wearFocusedWireId = useSimulatorStore((s) => s.genuFlexWearFocusedWireId)
  const setWearFocusedWireId = useSimulatorStore((s) => s.setGenuFlexWearFocusedWireId)
  const wearWireGroup = useSimulatorStore((s) => s.genuFlexWearWireGroup)
  const setWearWireGroup = useSimulatorStore((s) => s.setGenuFlexWearWireGroup)
  const dispatchStageAction = useSimulatorStore((s) => s.dispatchStageAction)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)

  const summonBeginnerKit = useSandboxStore((s) => s.summonBeginnerKit)
  const cloneFromLesson = useSandboxStore((s) => s.cloneFromLesson)
  const loadTemplate = useSandboxStore((s) => s.loadTemplate)

  const [wireGroup, setWireGroup] = useState<SmartGripWireGroup>('all')
  const [genuWireGroup, setGenuWireGroup] = useState<GenuWireFilter>('all')
  const [activeLessonStep, setActiveLessonStep] = useState<number>(0)

  const isTh = language === 'th'
  const isSmartGrip = lessonId === 'smartgrip'
  const isGenuFlex = lessonId === 'genu-flex'
  const isGenuFlexV1 = lessonId === 'genu-flex-v1'
  const refLesson = useMemo(() => getRefLesson(lessonId), [lessonId])
  const scene = useMemo(() => getLessonScene(lessonId), [lessonId])

  const filteredWires = useMemo(
    () => (wireGroup === 'all' ? SMARTGRIP_WIRES : SMARTGRIP_WIRES.filter((w) => w.group === wireGroup)),
    [wireGroup],
  )
  const filteredGenuWires = useMemo(
    () => (genuWireGroup === 'all' ? GENUFLEX_WIRES : GENUFLEX_WIRES.filter((w) => w.group === genuWireGroup)),
    [genuWireGroup],
  )
  const filteredGenuV1Wires = useMemo(
    () => (wearWireGroup === 'all' ? GENUFLEX_V1_WIRES : GENUFLEX_V1_WIRES.filter((w) => w.group === wearWireGroup)),
    [wearWireGroup],
  )

  const focusedWire = useMemo(
    () => (focusedWireId ? SMARTGRIP_WIRES.find((w) => w.id === focusedWireId) ?? null : null),
    [focusedWireId],
  )
  const focusedGenuWire = useMemo(
    () => (genuFocusedWireId ? GENUFLEX_WIRES.find((w) => w.id === genuFocusedWireId) ?? null : null),
    [genuFocusedWireId],
  )
  const focusedGenuV1Wire = useMemo(
    () => (wearFocusedWireId ? GENUFLEX_V1_WIRES.find((w) => w.id === wearFocusedWireId) ?? null : null),
    [wearFocusedWireId],
  )

  if (!open) return null

  const lessonRows =
    isSmartGrip && isTh
      ? SMARTGRIP_TH_PINOUT
      : lessonId === 'genu-flex-v1' && isTh
        ? GENUFLEX_V1_TH_PINOUT
        : refLesson.pinout

  function selectGenuV1Wire(wire: GenuFlexV1WireSpec) {
    setWearFocusedWireId(wire.id)
    if (wearPosture !== 'wiring' && wearPosture !== 'exploded') {
      setWearPosture('wiring')
    }
    dispatchStageAction('selectPart', wire.fromPart)
  }

  function stepGenuV1Wire(delta: -1 | 1) {
    if (filteredGenuV1Wires.length === 0) return
    const currIdx = wearFocusedWireId ? filteredGenuV1Wires.findIndex((w) => w.id === wearFocusedWireId) : -1
    const nextIdx =
      currIdx < 0
        ? delta > 0
          ? 0
          : filteredGenuV1Wires.length - 1
        : (currIdx + delta + filteredGenuV1Wires.length) % filteredGenuV1Wires.length
    selectGenuV1Wire(filteredGenuV1Wires[nextIdx])
  }

  function selectGenuWire(wire: GenuFlexWireSpec) {
    setGenuFocusedWireId(wire.id)
    setGenuSelectedPart(wire.fromPart)
    if (genuFlexView !== 'wiring' && genuFlexView !== 'exploded') {
      setGenuFlexView('wiring')
    }
  }

  function stepGenuWire(delta: -1 | 1) {
    if (filteredGenuWires.length === 0) return
    const currIdx = genuFocusedWireId ? filteredGenuWires.findIndex((w) => w.id === genuFocusedWireId) : -1
    const nextIdx =
      currIdx < 0
        ? delta > 0
          ? 0
          : filteredGenuWires.length - 1
        : (currIdx + delta + filteredGenuWires.length) % filteredGenuWires.length
    selectGenuWire(filteredGenuWires[nextIdx])
  }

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

  function openInLab(
    mode:
      | 'fsr-divider'
      | 'mosfet-motor'
      | 'smartgrip-lab'
      | 'genuflex-dual-imu'
      | 'genuflex-as5600-oled'
      | 'genuflex-vbat-safety'
      | 'genuflex-lab'
      | 'genuflex-v1-iot'
      | 'lesson-clone',
  ) {
    setOpen(false)
    if (
      mode === 'fsr-divider' ||
      mode === 'mosfet-motor' ||
      mode === 'genuflex-dual-imu' ||
      mode === 'genuflex-as5600-oled' ||
      mode === 'genuflex-vbat-safety'
    ) {
      summonBeginnerKit(mode, boardVariant)
    } else if (mode === 'smartgrip-lab' || mode === 'genuflex-lab' || mode === 'genuflex-v1-iot') {
      loadTemplate(mode, boardVariant)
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
          <h3>
            {isSmartGrip
              ? 'SmartGrip (ESP32-C3)'
              : isGenuFlex
                ? 'GENU-Flex (ESP32-C3)'
                : isGenuFlexV1
                  ? 'GENU-Flex V1 IoT (Lesson 23)'
                  : refLesson.heading}
          </h3>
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
      ) : isGenuFlex ? (
        <>
          <div className="ewp-mode-bar">
            <button
              type="button"
              className={genuFlexView === 'exploded' ? 'is-active' : undefined}
              onClick={() => setGenuFlexView('exploded')}
            >
              {isTh ? '🧩 แยกชิ้นส่วน 3 มิติ' : '🧩 3D Exploded'}
            </button>
            <button
              type="button"
              className={genuFlexView === 'wiring' ? 'is-active' : undefined}
              onClick={() => setGenuFlexView('wiring')}
            >
              {isTh ? '🔌 กางวงจรดูสาย' : '🔌 Flat Wiring'}
            </button>
            {genuFocusedWireId && (
              <button
                type="button"
                className="ewp-clear-btn"
                onClick={() => setGenuFocusedWireId(null)}
              >
                {isTh ? 'แสดงทุกเส้น' : 'Show All'}
              </button>
            )}
          </div>

          <div className="ewp-group-chips" role="tablist">
            {GENU_WIRE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={genuWireGroup === g.id}
                className={genuWireGroup === g.id ? 'is-active' : undefined}
                onClick={() => {
                  setGenuWireGroup(g.id)
                  setGenuFocusedWireId(null)
                }}
              >
                {isTh ? g.th : g.en}
              </button>
            ))}
          </div>

          <div className="ewp-stepper-bar">
            <button type="button" onClick={() => stepGenuWire(-1)} aria-label="Previous wire">
              ‹ {isTh ? 'เส้นก่อนหน้า' : 'Prev Wire'}
            </button>
            <span>
              {focusedGenuWire
                ? `${filteredGenuWires.findIndex((w) => w.id === focusedGenuWire.id) + 1} / ${filteredGenuWires.length}`
                : isTh
                  ? `คลิกเลือกทีละเส้น (${filteredGenuWires.length})`
                  : `Click a wire (${filteredGenuWires.length})`}
            </span>
            <button type="button" onClick={() => stepGenuWire(1)} aria-label="Next wire">
              {isTh ? 'เส้นถัดไป' : 'Next Wire'} ›
            </button>
          </div>

          {focusedGenuWire && (
            <div className="ewp-focus-card" role="status" aria-live="polite">
              <div className="ewp-focus-top">
                <span className="wire-dot" style={{ ['--c' as string]: focusedGenuWire.color }} />
                <strong>{isTh ? focusedGenuWire.label.th : focusedGenuWire.label.en}</strong>
              </div>
              <div className="ewp-focus-pins">
                <code>
                  {GENUFLEX_PART_MAP.get(focusedGenuWire.fromPart)?.shortLabel} · {focusedGenuWire.fromPin}
                </code>
                <span>➔</span>
                <code>
                  {GENUFLEX_PART_MAP.get(focusedGenuWire.toPart)?.shortLabel} · {focusedGenuWire.toPin}
                </code>
              </div>
              <p className="ewp-focus-tip">{getGenuWireTip(focusedGenuWire, isTh)}</p>
            </div>
          )}

          <ol className="ewp-wire-list">
            {filteredGenuWires.map((wire, idx) => {
              const isSel = genuFocusedWireId === wire.id
              const fromName = GENUFLEX_PART_MAP.get(wire.fromPart)?.shortLabel ?? wire.fromPart
              const toName = GENUFLEX_PART_MAP.get(wire.toPart)?.shortLabel ?? wire.toPart
              return (
                <li key={wire.id}>
                  <button
                    type="button"
                    className={`ewp-wire-item${isSel ? ' is-selected' : ''}`}
                    onClick={() => selectGenuWire(wire)}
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

          {/* 1-Click Send GENU-Flex Practice Kits to Free IoT Lab */}
          <div className="ewp-lab-footer">
            <span className="ewp-lab-label">
              {isTh ? '⚡ นำอุปกรณ์ GENU-Flex ไปทดลองต่อสายเองที่ IoT LAB:' : '⚡ Practice GENU-Flex wiring in Free IoT Lab:'}
            </span>
            <div className="ewp-lab-btns">
              <button type="button" onClick={() => openInLab('genuflex-dual-imu')}>
                {isTh ? '🦵 ฝึกต่อ Dual IMU (0x68/69)' : '🦵 Dual IMU Kit'}
              </button>
              <button type="button" onClick={() => openInLab('genuflex-as5600-oled')}>
                {isTh ? '🧲 ฝึกต่อ AS5600+OLED' : '🧲 AS5600 + OLED Kit'}
              </button>
              <button type="button" onClick={() => openInLab('genuflex-vbat-safety')}>
                {isTh ? '🔋 ฝึกต่อแบต+Safety' : '🔋 VBAT + Safety Kit'}
              </button>
              <button type="button" className="is-accent" onClick={() => openInLab('genuflex-v1-iot')}>
                {isTh ? '⚡ เปิด GENU-Flex V1 IoT ครบชุด' : '⚡ Open GENU-Flex V1 IoT'}
              </button>
            </div>
          </div>
        </>
      ) : isGenuFlexV1 ? (
        <>
          {/* Quick switch between 3D Exploded IoT Tiers, Flat Wiring Bench, and X-Ray Wearable */}
          <div className="ewp-mode-bar">
            <button
              type="button"
              className={wearPosture === 'exploded' ? 'is-active' : undefined}
              onClick={() => setWearPosture('exploded')}
            >
              {isTh ? '🧩 แยกชิ้นส่วน 3D' : '🧩 3D Exploded'}
            </button>
            <button
              type="button"
              className={wearPosture === 'wiring' ? 'is-active' : undefined}
              onClick={() => setWearPosture('wiring')}
            >
              {isTh ? '🔌 กางผังต่อสาย' : '🔌 Flat Wiring'}
            </button>
            <button
              type="button"
              className={wearPosture === 'xray' ? 'is-active' : undefined}
              onClick={() => setWearPosture('xray')}
            >
              {isTh ? '🦴 X-Ray บนขา' : '🦴 X-Ray Leg'}
            </button>
            {(wearFocusedWireId || wearWireGroup !== 'all') && (
              <button
                type="button"
                className="ewp-clear-btn"
                onClick={() => {
                  setWearFocusedWireId(null)
                  setWearWireGroup('all')
                }}
              >
                {isTh ? 'แสดงทุกเส้น' : 'Show All'}
              </button>
            )}
          </div>

          {/* 6 V1 Subsystem Filter Chips (also highlights matching wires in 3D!) */}
          <div className="ewp-group-chips" role="tablist">
            {GENU_V1_WIRE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={wearWireGroup === g.id}
                className={wearWireGroup === g.id ? 'is-active' : undefined}
                onClick={() => {
                  setWearWireGroup(g.id)
                  setWearFocusedWireId(null)
                  if (wearPosture !== 'exploded' && wearPosture !== 'wiring') {
                    setWearPosture('wiring')
                  }
                }}
              >
                {isTh ? g.th : g.en}
              </button>
            ))}
          </div>

          {/* Step-by-Step Prev / Next Wire Stepper */}
          <div className="ewp-stepper-bar">
            <button type="button" onClick={() => stepGenuV1Wire(-1)} aria-label="Previous V1 wire">
              ‹ {isTh ? 'เส้นก่อนหน้า' : 'Prev Wire'}
            </button>
            <span>
              {focusedGenuV1Wire
                ? `${filteredGenuV1Wires.findIndex((w) => w.id === focusedGenuV1Wire.id) + 1} / ${filteredGenuV1Wires.length}`
                : isTh
                  ? `คลิกเลือกดูทีละเส้น (${filteredGenuV1Wires.length})`
                  : `Click a wire (${filteredGenuV1Wires.length})`}
            </span>
            <button type="button" onClick={() => stepGenuV1Wire(1)} aria-label="Next V1 wire">
              {isTh ? 'เส้นถัดไป' : 'Next Wire'} ›
            </button>
          </div>

          {focusedGenuV1Wire && (
            <div className="ewp-focus-card" role="status" aria-live="polite">
              <div className="ewp-focus-top">
                <span className="wire-dot" style={{ ['--c' as string]: focusedGenuV1Wire.color }} />
                <strong>{isTh ? focusedGenuV1Wire.label.th : focusedGenuV1Wire.label.en}</strong>
              </div>
              <div className="ewp-focus-pins">
                <code>
                  {GENUFLEX_V1_PART_MAP.get(focusedGenuV1Wire.fromPart)?.shortLabel} · {focusedGenuV1Wire.fromPin}
                </code>
                <span>➔</span>
                <code>
                  {GENUFLEX_V1_PART_MAP.get(focusedGenuV1Wire.toPart)?.shortLabel} · {focusedGenuV1Wire.toPin}
                </code>
              </div>
              <p className="ewp-focus-tip">{getGenuV1WireTip(focusedGenuV1Wire, isTh)}</p>
            </div>
          )}

          {/* Complete 45-Wire V1 Pin-by-Pin Checklist */}
          <ol className="ewp-wire-list">
            {filteredGenuV1Wires.map((wire, idx) => {
              const isSel = wearFocusedWireId === wire.id
              const fromName = GENUFLEX_V1_PART_MAP.get(wire.fromPart)?.shortLabel ?? wire.fromPart
              const toName = GENUFLEX_V1_PART_MAP.get(wire.toPart)?.shortLabel ?? wire.toPart
              return (
                <li key={wire.id}>
                  <button
                    type="button"
                    className={`ewp-wire-item${isSel ? ' is-selected' : ''}`}
                    onClick={() => selectGenuV1Wire(wire)}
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

          {/* 1-Click Send GENU-Flex V1 IoT Practice Kits to Free IoT Lab */}
          <div className="ewp-lab-footer">
            <span className="ewp-lab-label">
              {isTh ? '⚡ นำวงจร GENU-Flex V1 ไปฝึกต่อเองใน IoT LAB:' : '⚡ Practice GENU-Flex V1 wiring in Free IoT Lab:'}
            </span>
            <div className="ewp-lab-btns">
              <button type="button" onClick={() => openInLab('genuflex-dual-imu')}>
                {isTh ? '🦵 Dual IMU (0x68/69)' : '🦵 Dual IMU Kit'}
              </button>
              <button type="button" onClick={() => openInLab('genuflex-vbat-safety')}>
                {isTh ? '🔋 แบต + VBAT + Safety' : '🔋 VBAT + Safety Kit'}
              </button>
              <button type="button" className="is-accent" onClick={() => openInLab('genuflex-v1-iot')}>
                {isTh ? '⚡ เปิด GENU-Flex V1 ครบชุดใน LAB' : '⚡ Open Full V1 IoT in Lab'}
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
