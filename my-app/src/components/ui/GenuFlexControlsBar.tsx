/**
 * GenuFlexControlsBar — Interactive 3D Bench Control Dock & Live Kinematics/IoT HUD
 * Synchronizes knee angle, 12-level resistance knob, calibration button, start/pause/stop
 * exercise session, auto demo, power switch, speed, sensor noise, sampling rate, Wi-Fi/BLE/Offline
 * scenarios, I2C fault injection, and Live Rehabilitation Dashboard launcher.
 */

import { useState } from 'react'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { GENUFLEX_META, pickGenuLang } from '../../data/genuFlexData.ts'
import type { GenuFlexIoTScenario } from '../../engine/genuFlexSim.ts'

export function GenuFlexControlsBar() {
  const gf = useSimulatorStore((s) => s.genuFlex)
  const language = useSimulatorStore((s) => s.language)
  const dashboardOpen = useSimulatorStore((s) => s.genuFlexDashboardOpen)
  const setDashboardOpen = useSimulatorStore((s) => s.setGenuFlexDashboardOpen)
  const setKneeAngle = useSimulatorStore((s) => s.setGenuFlexKneeAngle)
  const setResistanceLevel = useSimulatorStore((s) => s.setGenuFlexResistanceLevel)
  const setPower = useSimulatorStore((s) => s.setGenuFlexPower)
  const setUsbCharging = useSimulatorStore((s) => s.setGenuFlexUsbCharging)
  const startExercise = useSimulatorStore((s) => s.startGenuFlexExercise)
  const pauseExercise = useSimulatorStore((s) => s.pauseGenuFlexExercise)
  const stopSession = useSimulatorStore((s) => s.stopGenuFlexSession)
  const setAutoDemo = useSimulatorStore((s) => s.setGenuFlexAutoDemo)
  const calibrate = useSimulatorStore((s) => s.triggerGenuFlexCalibration)
  const resetGenuFlex = useSimulatorStore((s) => s.resetGenuFlex)
  const updateConfig = useSimulatorStore((s) => s.updateGenuFlexConfig)
  const updateFaults = useSimulatorStore((s) => s.updateGenuFlexFaults)
  const setIoTScenario = useSimulatorStore((s) => s.setGenuFlexIoTScenario)
  const setBlePaired = useSimulatorStore((s) => s.setGenuFlexBlePaired)
  const setConnectionDropped = useSimulatorStore((s) => s.setGenuFlexConnectionDropped)
  const syncBuffer = useSimulatorStore((s) => s.syncGenuFlexBuffer)

  const [expanded, setExpanded] = useState(false)
  const isTh = language === 'th'

  const stateLabel =
    gf.deviceState === 'off'
      ? isTh ? 'ปิดไฟ' : 'OFF'
      : gf.deviceState === 'calibrating'
        ? isTh ? 'สอบเทียบ' : 'CALIB'
        : gf.deviceState === 'sensor_error'
          ? isTh ? 'I2C ผิดพลาด' : 'I2C ERR'
          : gf.deviceState === 'running'
            ? isTh ? 'กำลังฝึก' : 'RUNNING'
            : gf.iot.scenario === 'offline'
              ? isTh ? 'ออฟไลน์' : 'OFFLINE'
              : gf.iot.connectionDropped
                ? isTh ? 'สัญญาณหลุด' : 'DROPPED'
                : gf.iot.blePaired
                  ? 'WIFI+BLE'
                  : 'WIFI OK'

  return (
    <div
      className={`bench-controls-strip smartgrip-bench-dock genuflex-bench-dock${expanded ? ' is-expanded' : ''}`}
      role="region"
      aria-label={isTh ? 'แผงควบคุม GENU-Flex' : 'GENU-Flex interactive controls'}
    >
      {/* Power Safety Banner: TP4056 Simultaneous USB-C Charge + Operate */}
      {gf.chargePowerConflict && (
        <div className="sg-safety-banner is-danger" role="alert">
          <strong>{isTh ? 'คำเตือนภาคจ่ายไฟ TP4056:' : 'TP4056 Power Safety:'}</strong>{' '}
          {isTh
            ? 'ห้ามเปิดเครื่องใช้งานพร้อมชาร์จ USB-C โดยไม่มีวงจร Power-Path กรุณาปิดสวิตช์ก่อนชาร์จ และอย่าจ่ายไฟแบต 4.2V เข้าขา 3V3 โดยตรง'
            : 'Do not operate while USB-C charging on a standard TP4056 without a load-sharing power-path circuit. Turn Power OFF to charge safely.'}
        </div>
      )}

      {/* I2C Bus / Magnet Fault Alert Banner */}
      {gf.powerOn && gf.i2cErrorMessage && (
        <div className="sg-safety-banner is-danger" role="alert">
          <strong>{isTh ? 'แจ้งเตือนเซนเซอร์ I2C:' : 'I2C Diagnostic:'}</strong> {gf.i2cErrorMessage}
        </div>
      )}

      {/* Parallel I2C Pull-Up Resistance Warning */}
      {gf.powerOn && gf.i2cPullupWarning && !gf.i2cErrorMessage && (
        <div className="sg-safety-banner is-warn" role="status">
          <strong>{isTh ? 'คำเตือน R Pull-up บัส I2C:' : 'I2C Pull-Up Check:'}</strong>{' '}
          {isTh
            ? `ความต้านทานขนานลดลงเหลือ ~${gf.effectiveI2cPullupOhms} Ω — ตรวจ R Pull-up บนบอร์ดโมดูลก่อนใส่ 4.7 kΩ เพิ่ม`
            : `Combined parallel pull-up dropped to ~${gf.effectiveI2cPullupOhms} Ω — inspect module pull-ups before adding external 4.7 kΩ resistors.`}
        </div>
      )}

      {/* Live Telemetry Strip */}
      <div className="sg-telemetry-row">
        <span
          className="sg-zone-pill"
          data-state={gf.deviceState}
          style={{ ['--zone-col' as string]: gf.powerOn ? gf.statusLedColor : '#94a3b8' }}
        >
          <i />
          <b>{stateLabel}</b>
        </span>

        <div className="sg-stat-chips" aria-live="polite">
          <span className="sg-stat">
            <small>{isTh ? 'มุมเข่า' : 'Knee'}</small>
            <strong className="telemetry-status">
              {gf.powerOn ? `${gf.estimatedAngleDeg.toFixed(0)}°` : '—'}
            </strong>
          </span>
          <span className="sg-stat gf-hide-mobile">
            <small>ROM</small>
            <strong>{gf.powerOn ? `${gf.romDeg.toFixed(0)}°` : '—'}</strong>
          </span>
          <span className="sg-stat">
            <small>{isTh ? 'ครั้ง' : 'Reps'}</small>
            <strong>
              {gf.repCount}/{gf.config.targetReps}
            </strong>
          </span>
          <span className="sg-stat gf-hide-mobile">
            <small>{isTh ? 'แรงต้าน' : 'Level'}</small>
            <strong>{gf.as5600.resistanceLevel ? `L${gf.as5600.resistanceLevel}` : 'ERR'}</strong>
          </span>
          <span className="sg-stat gf-hide-mobile">
            <small>ω</small>
            <strong>{gf.powerOn ? `${Math.round(gf.estimatedVelocityDegS)}°/s` : '—'}</strong>
          </span>
          <span className="sg-stat gf-hide-mobile">
            <small>18650</small>
            <strong>{gf.batteryPercent}%</strong>
          </span>
        </div>

        <button
          type="button"
          className={`gf-dash-btn${dashboardOpen ? ' is-open' : ''}`}
          aria-pressed={dashboardOpen}
          onClick={() => setDashboardOpen(!dashboardOpen)}
        >
          {isTh ? '📊 แดชบอร์ด' : '📊 Dashboard'}
        </button>

        <button
          type="button"
          className={`sg-expand-btn${expanded ? ' is-open' : ''}`}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? isTh ? 'ย่อแผง ▾' : 'Less ▾'
            : isTh ? 'จูน · IoT · Fault ▴' : 'Tuning & IoT ▴'}
        </button>
      </div>

      {/* Primary Quick Control Row */}
      <div className="sg-primary-row gf-primary-row">
        <div className="sg-master-slider">
          <label htmlFor="gf-knee-angle">{isTh ? 'มุมข้อเข่า' : 'Knee Angle'}</label>
          <input
            id="gf-knee-angle"
            className="bench-range"
            type="range"
            min={0}
            max={135}
            value={Math.round(gf.groundTruth.kneeAngleDeg)}
            onChange={(e) => setKneeAngle(Number(e.target.value))}
          />
          <output>{Math.round(gf.groundTruth.kneeAngleDeg)}°</output>
        </div>

        {/* 12-Level Mechanical Resistance Knob Stepper */}
        <div className="gf-knob-stepper" aria-label="12-level resistance adjustment knob">
          <span>{isTh ? 'ปุ่มแรงต้าน' : 'Knob'}</span>
          <button
            type="button"
            aria-label="Decrease resistance level"
            disabled={gf.targetResistanceLevel <= 1}
            onClick={() => setResistanceLevel(gf.targetResistanceLevel - 1)}
          >
            −
          </button>
          <strong>L{gf.targetResistanceLevel}</strong>
          <button
            type="button"
            aria-label="Increase resistance level"
            disabled={gf.targetResistanceLevel >= 12}
            onClick={() => setResistanceLevel(gf.targetResistanceLevel + 1)}
          >
            +
          </button>
        </div>

        <div className="sg-action-pills">
          <button
            type="button"
            className={`sg-pill-btn${gf.powerOn ? ' is-on' : ' is-off'}`}
            aria-pressed={gf.powerOn}
            onClick={() => setPower(!gf.powerOn)}
          >
            {isTh ? (gf.powerOn ? '⚡ เปิด' : '⭘ ปิด') : gf.powerOn ? '⚡ ON' : '⭘ OFF'}
          </button>

          <button
            type="button"
            className="sg-pill-btn is-cal"
            disabled={!gf.powerOn}
            onClick={calibrate}
            title={isTh ? 'กดปุ่ม GPIO3 สอบเทียบศูนย์ 0°' : 'Press GPIO3 button to calibrate 0° baseline'}
          >
            {isTh ? `◎ สอบเทียบ` : `◎ Calibrate`}
          </button>

          {!gf.exerciseRunning ? (
            <button type="button" className="sg-pill-btn is-active" onClick={startExercise}>
              {isTh ? '▶ เริ่มฝึก' : '▶ Start'}
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`sg-pill-btn${gf.exercisePaused ? '' : ' is-active'}`}
                onClick={pauseExercise}
              >
                {gf.exercisePaused ? (isTh ? '▶ ต่อ' : '▶ Resume') : isTh ? '⏸ พัก' : '⏸ Pause'}
              </button>
              <button type="button" className="sg-pill-btn is-off" onClick={stopSession}>
                {isTh ? '■ จบ' : '■ Stop'}
              </button>
            </>
          )}

          <button
            type="button"
            className={`sg-pill-btn${gf.autoDemoActive ? ' is-active' : ''}`}
            aria-pressed={gf.autoDemoActive}
            onClick={() => setAutoDemo(!gf.autoDemoActive)}
          >
            {gf.autoDemoActive ? (isTh ? '⟳ หยุดสาธิต' : '⟳ Stop Demo') : isTh ? '⟳ สาธิตอัตโนมัติ' : '⟳ Auto Demo'}
          </button>

          <button type="button" className="sg-pill-btn" onClick={resetGenuFlex}>
            {isTh ? '↺ รีเซ็ต' : '↺ Reset'}
          </button>
        </div>
      </div>

      {/* Expandable Engineering Controls: Kinematics, DSP Noise/Rate, 3 IoT Scenarios & Fault Injection */}
      {expanded && (
        <div className="sg-expanded-grid gf-expanded-grid">
          {/* Column 1: Exercise Speed, Noise, Sampling Frequency & Complementary Filter */}
          <div className="sg-subpanel">
            <div className="sg-subhead">
              <strong>{isTh ? 'การจำลองเซนเซอร์ & ฟิลเตอร์ (DSP)' : 'Sensor Simulation & Complementary Filter'}</strong>
            </div>
            <div className="sg-thresh-row">
              <label htmlFor="gf-speed">{isTh ? 'ความเร็วฝึก' : 'Speed'}</label>
              <input
                id="gf-speed"
                type="range"
                min={0.3}
                max={2.5}
                step={0.1}
                value={gf.config.exerciseSpeed}
                onChange={(e) => updateConfig({ exerciseSpeed: Number(e.target.value) })}
              />
              <span>{gf.config.exerciseSpeed.toFixed(1)}×</span>
            </div>
            <div className="sg-thresh-row">
              <label htmlFor="gf-noise">{isTh ? 'สัญญาณรบกวน' : 'Noise'}</label>
              <input
                id="gf-noise"
                type="range"
                min={0}
                max={100}
                step={5}
                value={gf.config.noisePercent}
                onChange={(e) => updateConfig({ noisePercent: Number(e.target.value) })}
              />
              <span>{gf.config.noisePercent}%</span>
            </div>
            <div className="sg-thresh-row">
              <label htmlFor="gf-alpha">{isTh ? 'ฟิลเตอร์ α' : 'Filter α'}</label>
              <input
                id="gf-alpha"
                type="range"
                min={80}
                max={99}
                step={1}
                value={Math.round(gf.config.filterAlpha * 100)}
                onChange={(e) => updateConfig({ filterAlpha: Number(e.target.value) / 100 })}
              />
              <span>{gf.config.filterAlpha.toFixed(2)}</span>
            </div>
            <div className="sg-thresh-row">
              <label htmlFor="gf-max-lim">{isTh ? 'ลิมิตงอสูงสุด' : 'Demo Max°'}</label>
              <input
                id="gf-max-lim"
                type="range"
                min={60}
                max={135}
                step={5}
                value={gf.config.demoMaxAngleDeg}
                onChange={(e) => updateConfig({ demoMaxAngleDeg: Number(e.target.value) })}
              />
              <span>{gf.config.demoMaxAngleDeg}°</span>
            </div>
            <div className="sg-config-toggles">
              {[10, 20, 50, 100].map((hz) => (
                <button
                  key={hz}
                  type="button"
                  className={`sg-mini-toggle${gf.config.sampleRateHz === hz ? ' is-on' : ''}`}
                  onClick={() => updateConfig({ sampleRateHz: hz })}
                >
                  {hz} Hz
                </button>
              ))}
            </div>
          </div>

          {/* Column 2: 3 IoT Scenarios + BLE + Connection Loss + Fault Injection */}
          <div className="sg-subpanel">
            <div className="sg-subhead">
              <strong>{isTh ? 'การสื่อสาร IoT & จำลองข้อผิดพลาดฮาร์ดแวร์' : 'IoT Scenarios & Hardware Fault Lab'}</strong>
            </div>
            <div className="sg-config-toggles" role="group" aria-label="IoT operating scenario">
              {(
                [
                  { id: 'home_wifi', en: 'Home Wi-Fi', th: 'Home Wi-Fi' },
                  { id: 'client_wifi', en: 'Client Wi-Fi', th: 'Client Wi-Fi' },
                  { id: 'offline', en: 'Offline', th: 'ออฟไลน์' },
                ] as Array<{ id: GenuFlexIoTScenario; en: string; th: string }>
              ).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`sg-mini-toggle${gf.iot.scenario === sc.id ? ' is-on' : ''}`}
                  aria-pressed={gf.iot.scenario === sc.id}
                  onClick={() => setIoTScenario(sc.id)}
                >
                  {isTh ? sc.th : sc.en}
                </button>
              ))}
              <button
                type="button"
                className={`sg-mini-toggle${gf.iot.blePaired ? ' is-on' : ''}`}
                aria-pressed={gf.iot.blePaired}
                onClick={() => setBlePaired(!gf.iot.blePaired)}
              >
                BLE {gf.iot.blePaired ? 'Paired' : 'Off'}
              </button>
            </div>

            <div className="sg-config-toggles">
              <button
                type="button"
                className={`sg-mini-toggle${gf.iot.connectionDropped ? ' is-danger' : ''}`}
                disabled={gf.iot.scenario === 'offline'}
                onClick={() => setConnectionDropped(!gf.iot.connectionDropped)}
              >
                {gf.iot.connectionDropped
                  ? isTh ? '↻ เชื่อมเน็ตกลับ' : '↻ Reconnect'
                  : isTh ? '✕ ตัดสัญญาณ' : '✕ Drop Link'}
              </button>
              <button
                type="button"
                className="sg-mini-toggle"
                disabled={gf.iot.localBuffer.length === 0 || gf.iot.scenario === 'offline' || gf.iot.connectionDropped}
                onClick={syncBuffer}
              >
                {isTh ? `⬆ ซิงก์คิว (${gf.iot.localBuffer.length})` : `⬆ Sync Queue (${gf.iot.localBuffer.length})`}
              </button>
              <button
                type="button"
                className={`sg-mini-toggle${gf.usbCharging ? ' is-on' : ''}`}
                aria-pressed={gf.usbCharging}
                onClick={() => setUsbCharging(!gf.usbCharging)}
              >
                {gf.usbCharging ? '🔌 Unplug USB-C' : '🔌 Plug USB-C'}
              </button>
            </div>

            <div className="sg-config-toggles">
              <button
                type="button"
                className={`sg-mini-toggle${gf.faults.ad0AddressConflict ? ' is-danger' : ''}`}
                aria-pressed={gf.faults.ad0AddressConflict}
                onClick={() => updateFaults({ ad0AddressConflict: !gf.faults.ad0AddressConflict })}
              >
                AD0 Conflict (0x68!)
              </button>
              <button
                type="button"
                className={`sg-mini-toggle${gf.faults.shinImuDisconnected ? ' is-danger' : ''}`}
                onClick={() => updateFaults({ shinImuDisconnected: !gf.faults.shinImuDisconnected })}
              >
                {gf.faults.shinImuDisconnected ? 'Reconnect Shin IMU' : 'Unplug Shin IMU'}
              </button>
              <button
                type="button"
                className={`sg-mini-toggle${gf.faults.magnetFault !== 'ok' ? ' is-danger' : ''}`}
                onClick={() =>
                  updateFaults({ magnetFault: gf.faults.magnetFault === 'ok' ? 'missing' : 'ok' })
                }
              >
                {gf.faults.magnetFault === 'ok' ? 'Detach Magnet' : 'Attach Magnet'}
              </button>
              <button
                type="button"
                className={`sg-mini-toggle${gf.faults.redundantExternalPullups ? ' is-danger' : ''}`}
                onClick={() =>
                  updateFaults({ redundantExternalPullups: !gf.faults.redundantExternalPullups })
                }
              >
                Extra 4.7k Pull-ups
              </button>
            </div>
          </div>

          <p className="sg-disclaimer">{pickGenuLang(GENUFLEX_META.clinicalDisclaimer, language)}</p>
        </div>
      )}
    </div>
  )
}
