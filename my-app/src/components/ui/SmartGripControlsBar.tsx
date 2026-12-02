/**
 * SmartGripControlsBar — Interactive Bench Control Dock & Live Telemetry HUD
 * Replaces the generic single-slider LessonControlsBar for SmartGrip with:
 * - Live telemetry: Grip %, Zone (Blue/Green/Red), Peak %, Reps, Hold duration, Motor, Battery V/%
 * - Primary controls: Master Grip slider, Calibrate (GPIO10), Power Switch, Start/Stop Exercise, Reset
 * - Expandable drawer: Individual FSR1/FSR2/FSR3 sliders + live 12-bit ADC (0–4095), configurable thresholds,
 *   RGB Common-Anode/Cathode toggle, and TP4056 USB-C charging safety interlock test
 * - Honest non-medical relative effort notice & TP4056 simultaneous charge+operate safety banner
 */

import { useState } from 'react'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { SMARTGRIP_META, pickLang } from '../../data/smartGripData.ts'

export function SmartGripControlsBar() {
  const sg = useSimulatorStore((s) => s.smartGrip)
  const language = useSimulatorStore((s) => s.language)
  const setMaster = useSimulatorStore((s) => s.setSmartGripMasterPressure)
  const setFinger = useSimulatorStore((s) => s.setSmartGripFingerPressure)
  const setPower = useSimulatorStore((s) => s.setSmartGripPower)
  const setUsbCharging = useSimulatorStore((s) => s.setSmartGripUsbCharging)
  const setExercise = useSimulatorStore((s) => s.setSmartGripExercise)
  const calibrate = useSimulatorStore((s) => s.triggerSmartGripCalibration)
  const resetSmartGrip = useSimulatorStore((s) => s.resetSmartGrip)
  const setThresholds = useSimulatorStore((s) => s.setSmartGripThresholds)
  const setRgbPolarity = useSimulatorStore((s) => s.setSmartGripRgbPolarity)

  const [expanded, setExpanded] = useState(false)
  const isTh = language === 'th'

  const masterValue = Math.round(
    (sg.rawFingerPressure[0] + sg.rawFingerPressure[1] + sg.rawFingerPressure[2]) / 3,
  )

  const zoneLabel = !sg.powerOn
    ? isTh
      ? 'ปิดไฟ'
      : 'OFF'
    : sg.zone === 'red'
      ? isTh
        ? 'แดง · สั่น'
        : 'RED · VIB'
      : sg.zone === 'green'
        ? isTh
          ? 'เขียว · เป้าหมาย'
          : 'GREEN'
        : isTh
          ? 'น้ำเงิน · เบา'
          : 'BLUE'

  return (
    <div
      className={`bench-controls-strip smartgrip-bench-dock${expanded ? ' is-expanded' : ''}`}
      role="region"
      aria-label={isTh ? 'แผงควบคุม SmartGrip' : 'SmartGrip interactive controls'}
    >
      {/* TP4056 Simultaneous Charge + Operate Safety Warning Banner */}
      {sg.chargePowerConflict && (
        <div className="sg-safety-banner is-danger" role="alert">
          <strong>{isTh ? 'คำเตือนภาคจ่ายไฟ TP4056:' : 'TP4056 Power Safety:'}</strong>{' '}
          {isTh
            ? 'ห้ามเปิดใช้งานพร้อมชาร์จ USB-C โดยไม่มีวงจร Power-Path (ทำให้ระบบตัดการชาร์จผิดพลาด) กรุณาปิดสวิตช์ก่อนชาร์จ'
            : 'Avoid operating while USB-C charging on a standard TP4056 (no load-sharing power-path MOSFET). Switch Power OFF to charge safely.'}
        </div>
      )}

      {/* Compact Live Telemetry Strip */}
      <div className="sg-telemetry-row">
        <span
          className="sg-zone-pill"
          data-zone={sg.zone}
          style={{ ['--zone-col' as string]: sg.powerOn ? sg.rgbHex : '#94a3b8' }}
        >
          <i />
          <b>{zoneLabel}</b>
        </span>

        <div className="sg-stat-chips" aria-live="polite">
          <span className="sg-stat">
            <small>{isTh ? 'แรงบีบ' : 'Grip'}</small>
            <strong className="telemetry-status">{sg.gripPercent}%</strong>
          </span>
          <span className="sg-stat">
            <small>{isTh ? 'สูงสุด' : 'Peak'}</small>
            <strong>{sg.peakGripPercent}%</strong>
          </span>
          <span className="sg-stat">
            <small>{isTh ? 'ครั้ง' : 'Reps'}</small>
            <strong>{sg.repCount}</strong>
          </span>
          <span className="sg-stat">
            <small>{isTh ? 'ค้าง' : 'Hold'}</small>
            <strong>{(sg.gripDurationMs / 1000).toFixed(1)}s</strong>
          </span>
          <span className="sg-stat">
            <small>{isTh ? 'มอเตอร์' : 'Motor'}</small>
            <strong className={sg.motorActive ? 'is-hot' : undefined}>
              {sg.motorActive ? (isTh ? 'สั่น' : 'ON') : isTh ? 'หยุด' : 'OFF'}
            </strong>
          </span>
          <span className="sg-stat">
            <small>18650</small>
            <strong>
              {sg.batteryVolts.toFixed(2)}V ({sg.batteryPercent}%)
            </strong>
          </span>
        </div>

        <button
          type="button"
          className={`sg-expand-btn${expanded ? ' is-open' : ''}`}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? isTh
              ? 'ย่อแผง ▾'
              : 'Less ▾'
            : isTh
              ? 'FSR · เกณฑ์ ▴'
              : 'FSRs & Limits ▴'}
        </button>
      </div>

      {/* Primary Quick Control Row */}
      <div className="sg-primary-row">
        <div className="sg-master-slider">
          <label htmlFor="sg-master-grip">
            {isTh ? 'แรงบีบรวม' : 'Grip Intensity'}
          </label>
          <input
            id="sg-master-grip"
            className="bench-range"
            type="range"
            min={0}
            max={100}
            value={masterValue}
            disabled={!sg.powerOn}
            onChange={(e) => setMaster(Number(e.target.value))}
          />
          <output>{masterValue}%</output>
        </div>

        <div className="sg-action-pills">
          <button
            type="button"
            className={`sg-pill-btn${sg.powerOn ? ' is-on' : ' is-off'}`}
            aria-pressed={sg.powerOn}
            onClick={() => setPower(!sg.powerOn)}
            title={isTh ? 'สวิตช์เปิด-ปิดภาคจ่ายไฟ' : 'Toggle ON/OFF power slide switch'}
          >
            {isTh ? (sg.powerOn ? '⚡ ไฟเปิด' : '⭘ ไฟปิด') : sg.powerOn ? '⚡ Power ON' : '⭘ Power OFF'}
          </button>

          <button
            type="button"
            className="sg-pill-btn is-cal"
            disabled={!sg.powerOn}
            onClick={calibrate}
            title={isTh ? 'กดปุ่ม GPIO10 เพื่อตั้งค่าฐาน 0%' : 'Press GPIO10 button to zero baseline'}
          >
            {isTh ? `◎ สอบเทียบ (${sg.calibrationCount})` : `◎ Calibrate (${sg.calibrationCount})`}
          </button>

          <button
            type="button"
            className={`sg-pill-btn${sg.exerciseActive ? ' is-active' : ''}`}
            aria-pressed={sg.exerciseActive}
            onClick={() => setExercise(!sg.exerciseActive)}
          >
            {sg.exerciseActive
              ? isTh
                ? '⏸ หยุดฝึก'
                : '⏸ Stop Exercise'
              : isTh
                ? '▶ เริ่มฝึก'
                : '▶ Start Exercise'}
          </button>

          <button
            type="button"
            className="sg-pill-btn"
            onClick={resetSmartGrip}
            title={isTh ? 'รีเซ็ตค่าทั้งหมด' : 'Reset simulation & counters'}
          >
            {isTh ? '↺ รีเซ็ต' : '↺ Reset'}
          </button>
        </div>
      </div>

      {/* Expandable Engineering Controls: Per-Finger FSRs + ADC 0-4095 + Thresholds + USB Charge Test */}
      {expanded && (
        <div className="sg-expanded-grid">
          <div className="sg-subpanel">
            <div className="sg-subhead">
              <strong>{isTh ? 'เซนเซอร์ FSR แยกแต่ละนิ้ว (12-bit ADC 0–4095)' : 'Individual FSR Force Sensors (ADC 0–4095)'}</strong>
            </div>
            {(
              [
                { idx: 0 as const, label: isTh ? 'FSR1 นิ้วชี้ (GPIO0)' : 'FSR1 Index (GPIO0)' },
                { idx: 1 as const, label: isTh ? 'FSR2 นิ้วกลาง (GPIO1)' : 'FSR2 Middle (GPIO1)' },
                { idx: 2 as const, label: isTh ? 'FSR3 นิ้วนาง (GPIO3)' : 'FSR3 Ring (GPIO3)' },
              ] as const
            ).map(({ idx, label }) => (
              <div key={idx} className="sg-finger-row">
                <label htmlFor={`sg-fsr-${idx}`}>{label}</label>
                <input
                  id={`sg-fsr-${idx}`}
                  type="range"
                  min={0}
                  max={100}
                  value={sg.rawFingerPressure[idx]}
                  disabled={!sg.powerOn}
                  onChange={(e) => setFinger(idx, Number(e.target.value))}
                />
                <span className="sg-adc-readout">
                  {sg.fingerPercent[idx]}% · <code>{sg.adcSmoothed[idx]}</code>
                </span>
              </div>
            ))}
          </div>

          <div className="sg-subpanel">
            <div className="sg-subhead">
              <strong>{isTh ? 'ตั้งค่าเกณฑ์โซน & ความปลอดภัย' : 'Configurable Thresholds & Power'}</strong>
            </div>
            <div className="sg-thresh-row">
              <label htmlFor="sg-th-green">{isTh ? 'เริ่มโซนเขียว' : 'Green min'}</label>
              <input
                id="sg-th-green"
                type="range"
                min={20}
                max={60}
                step={5}
                value={sg.config.thresholds.greenMin}
                onChange={(e) => setThresholds({ greenMin: Number(e.target.value) })}
              />
              <span>{sg.config.thresholds.greenMin}%</span>
            </div>
            <div className="sg-thresh-row">
              <label htmlFor="sg-th-red">{isTh ? 'โซนแดง + สั่น' : 'Red + Vibe'}</label>
              <input
                id="sg-th-red"
                type="range"
                min={65}
                max={95}
                step={5}
                value={sg.config.thresholds.redMin}
                onChange={(e) => setThresholds({ redMin: Number(e.target.value) })}
              />
              <span>{sg.config.thresholds.redMin}%</span>
            </div>
            <div className="sg-config-toggles">
              <button
                type="button"
                className={`sg-mini-toggle${sg.usbCharging ? ' is-on' : ''}`}
                aria-pressed={sg.usbCharging}
                onClick={() => setUsbCharging(!sg.usbCharging)}
              >
                {sg.usbCharging
                  ? isTh
                    ? '🔌 ถอดสายชาร์จ USB-C'
                    : '🔌 Unplug TP4056 USB-C'
                  : isTh
                    ? '🔌 เสียบสายชาร์จ TP4056'
                    : '🔌 Plug TP4056 USB-C'}
              </button>
              <button
                type="button"
                className="sg-mini-toggle"
                onClick={() =>
                  setRgbPolarity(
                    sg.config.rgbPolarity === 'common-anode' ? 'common-cathode' : 'common-anode',
                  )
                }
              >
                RGB: {sg.config.rgbPolarity === 'common-anode' ? 'Common-Anode' : 'Common-Cathode'}
              </button>
            </div>
          </div>

          <p className="sg-disclaimer">{pickLang(SMARTGRIP_META.medicalDisclaimer, language)}</p>
        </div>
      )}
    </div>
  )
}
