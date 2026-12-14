/**
 * GenuFlexDashboardModal — Real-Time Knee Rehabilitation Telemetry & Kinematics Dashboard
 *
 * Displays all required real-time metrics with explicit provenance tags
 * (SIMULATED SENSOR vs DERIVED KINEMATIC vs STATUS) and 5 crisp vector SVG charts:
 * 1. Knee Angle over Time (Ground Truth dashed vs Complementary Filter solid)
 * 2. Angular Velocity over Time (°/s)
 * 3. Angular Acceleration over Time (°/s²)
 * 4. Estimated Range of Motion per Repetition (bar chart)
 * 5. Repetition History table
 * Plus live I2C bus scan status, local offline queue / sync indicator,
 * typed JSON telemetry preview (torqueNm: null, simulated: true), and 18-byte BLE v1 frame hex.
 */

import { useState } from 'react'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { GENUFLEX_META, pickGenuLang } from '../../data/genuFlexData.ts'
import {
  GENUFLEX_ALERT_CATALOG,
  GENUFLEX_DEVICE_ID,
  type GenuFlexAlertDefinition,
  type GenuFlexCalibrationStatus,
  type GenuFlexMovementPhase,
  type GenuFlexSensorHealth,
  type GenuFlexSessionStatus,
  type GenuFlexTimePoint,
  computeGenuFlexDashboardSummary,
} from '../../engine/genuFlexSim.ts'

type DashboardTab = 'metrics' | 'system' | 'alerts'

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

function formatMovementPhase(phase: GenuFlexMovementPhase, isTh: boolean): string {
  switch (phase) {
    case 'flexion':
      return isTh ? 'งอเข่า (Flexion)' : 'Flexion'
    case 'extension':
      return isTh ? 'เหยียดเข่า (Extension)' : 'Extension'
    case 'still':
      return isTh ? 'อยู่นิ่ง (Still)' : 'Still'
    case 'unknown':
    default:
      return isTh ? 'ไม่ทราบค่า (Unknown)' : 'Unknown'
  }
}

function formatSessionStatus(status: GenuFlexSessionStatus, isTh: boolean): string {
  switch (status) {
    case 'idle':
      return isTh ? 'สแตนด์บาย (idle)' : 'Idle'
    case 'calibrating':
      return isTh ? 'กำลังตั้งศูนย์ (calibrating)' : 'Calibrating'
    case 'ready':
      return isTh ? 'พร้อมฝึก (ready)' : 'Ready'
    case 'training':
      return isTh ? 'กำลังฝึก (training)' : 'Training'
    case 'paused':
      return isTh ? 'พักชั่วคราว (paused)' : 'Paused'
    case 'completed':
      return isTh ? 'จบการฝึก (completed)' : 'Completed'
    case 'error':
      return isTh ? 'ผิดพลาด (error)' : 'Error'
  }
}

function formatCalibrationStatus(status: GenuFlexCalibrationStatus, isTh: boolean): string {
  switch (status) {
    case 'not_calibrated':
      return isTh ? 'ยังไม่ตั้งศูนย์ (not_calibrated)' : 'Not Calibrated'
    case 'calibrating':
      return isTh ? 'กำลังตั้งศูนย์ (calibrating)' : 'Calibrating'
    case 'calibrated':
      return isTh ? 'ตั้งศูนย์แล้ว (calibrated)' : 'Calibrated'
    case 'failed':
      return isTh ? 'ตั้งศูนย์ไม่สำเร็จ (failed)' : 'Failed'
  }
}

function sensorBadgeClass(health: GenuFlexSensorHealth): string {
  if (health === 'ok') return 'is-ok'
  if (health === 'stale') return 'is-stale'
  return 'is-missing'
}

function LineChartSvg({
  points,
  yMin,
  yMax,
  primaryColor,
  secondaryColor,
  getPrimary,
  getSecondary,
  unit,
  label,
}: {
  points: GenuFlexTimePoint[]
  yMin: number
  yMax: number
  primaryColor: string
  secondaryColor?: string
  getPrimary: (p: GenuFlexTimePoint) => number
  getSecondary?: (p: GenuFlexTimePoint) => number
  unit: string
  label: string
}) {
  const w = 320
  const h = 112
  const padL = 34
  const padR = 10
  const padT = 10
  const padB = 18
  const plotW = w - padL - padR
  const plotH = h - padT - padB
  const span = Math.max(1, yMax - yMin)

  const mapPoints = (getter: (p: GenuFlexTimePoint) => number) => {
    if (points.length === 0) return ''
    return points
      .map((p, idx) => {
        const x = padL + (points.length <= 1 ? plotW : (idx / (points.length - 1)) * plotW)
        const val = Math.max(yMin, Math.min(yMax, getter(p)))
        const y = padT + (1 - (val - yMin) / span) * plotH
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }

  const zeroY = yMin < 0 && yMax > 0 ? padT + (1 - (0 - yMin) / span) * plotH : null
  const primaryPts = mapPoints(getPrimary)
  const secondaryPts = getSecondary ? mapPoints(getSecondary) : ''

  return (
    <svg className="gf-chart-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      {/* Horizontal grid & labels */}
      {[yMax, (yMax + yMin) / 2, yMin].map((val, i) => {
        const y = padT + (i / 2) * plotH
        return (
          <g key={i}>
            <line x1={padL} y1={y} x2={w - padR} y2={y} className="gf-chart-grid" />
            <text x={padL - 4} y={y + 3} textAnchor="end" className="gf-chart-axis">
              {Math.round(val)}
              {i === 0 ? unit : ''}
            </text>
          </g>
        )
      })}
      {zeroY !== null && (
        <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} className="gf-chart-zero" />
      )}
      {secondaryPts && secondaryColor && (
        <polyline
          points={secondaryPts}
          fill="none"
          stroke={secondaryColor}
          strokeWidth="1.5"
          strokeDasharray="4 3"
          opacity="0.72"
        />
      )}
      {primaryPts && (
        <polyline
          points={primaryPts}
          fill="none"
          stroke={primaryColor}
          strokeWidth="2.1"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

export function GenuFlexDashboardModal() {
  const open = useSimulatorStore((s) => s.genuFlexDashboardOpen)
  const setOpen = useSimulatorStore((s) => s.setGenuFlexDashboardOpen)
  const gf = useSimulatorStore((s) => s.genuFlex)
  const language = useSimulatorStore((s) => s.language)
  const startExercise = useSimulatorStore((s) => s.startGenuFlexExercise)
  const pauseExercise = useSimulatorStore((s) => s.pauseGenuFlexExercise)
  const stopSession = useSimulatorStore((s) => s.stopGenuFlexSession)
  const setAutoDemo = useSimulatorStore((s) => s.setGenuFlexAutoDemo)
  const syncBuffer = useSimulatorStore((s) => s.syncGenuFlexBuffer)
  const setLegSide = useSimulatorStore((s) => s.setGenuFlexLegSide)

  const [activeTab, setActiveTab] = useState<DashboardTab>('metrics')
  const [copiedJson, setCopiedJson] = useState(false)

  if (!open) return null
  const isTh = language === 'th'

  const recentReps = gf.repHistory.slice(-10)
  const summary = computeGenuFlexDashboardSummary(
    gf.repHistory,
    gf.iot.overflowDroppedCount,
    gf.repCount > gf.repHistory.length,
  )
  const v1JsonText = JSON.stringify(gf.v1Snapshot, null, 2)
  const activeAlertSet = new Set(gf.activeAlerts)
  const errCount = gf.errorCodes.length

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard?.writeText(v1JsonText)
      setCopiedJson(true)
      window.setTimeout(() => setCopiedJson(false), 1600)
    } catch {
      setCopiedJson(false)
    }
  }

  return (
    <div
      className="modal-backdrop gf-dash-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isTh ? 'แดชบอร์ดฟื้นฟูข้อเข่า GENU-Flex' : 'GENU-Flex Real-Time Rehabilitation Dashboard'}
      onClick={() => setOpen(false)}
    >
      <div className="modal-card gf-dash-modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head gf-dash-head">
          <div>
            <span className="modal-kicker">
              {isTh ? 'GENU-FLEX V1 · แดชบอร์ดฟื้นฟูข้อเข่าตามสเปก Notion (SIMULATED)' : 'GENU-FLEX V1 · NOTION TELEMETRY DASHBOARD (SIMULATED)'}
            </span>
            <h2>
              {isTh ? 'ติดตามจลนศาสตร์ข้อเข่า & ข้อมูลระบบ V1' : 'Knee Kinematics & V1 Telemetry'}
            </h2>
          </div>
          <div className="gf-dash-head-actions">
            {!gf.exerciseRunning ? (
              <button type="button" className="sg-sec-btn is-accent" onClick={startExercise}>
                {isTh ? '▶ เริ่มฝึก' : '▶ Start Session'}
              </button>
            ) : (
              <>
                <button type="button" className="sg-sec-btn" onClick={pauseExercise}>
                  {gf.exercisePaused ? (isTh ? '▶ ต่อ' : '▶ Resume') : isTh ? '⏸ พัก' : '⏸ Pause'}
                </button>
                <button type="button" className="sg-sec-btn" onClick={stopSession}>
                  {isTh ? '■ จบ' : '■ Stop'}
                </button>
              </>
            )}
            <button
              type="button"
              className={`sg-sec-btn${gf.autoDemoActive ? ' is-active' : ''}`}
              onClick={() => setAutoDemo(!gf.autoDemoActive)}
            >
              {gf.autoDemoActive ? (isTh ? 'หยุดสาธิต' : 'Stop Demo') : isTh ? '⟳ สาธิต' : '⟳ Auto Demo'}
            </button>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => setOpen(false)}
              aria-label="Close rehabilitation dashboard"
            >
              ×
            </button>
          </div>
        </header>

        {/* 3 Notion-Aligned Dashboard Tabs */}
        <nav className="gf-tabs" role="tablist" aria-label="GENU-Flex V1 Dashboard Sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'metrics'}
            className={`gf-tab-btn${activeTab === 'metrics' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('metrics')}
          >
            {isTh ? 'ค่าฝึก 12 ค่า & กราฟ' : '12 Metrics & Summary'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'system'}
            className={`gf-tab-btn${activeTab === 'system' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('system')}
          >
            {isTh ? 'ข้อมูลระบบ & JSON V1' : '12 System Info & JSON V1'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'alerts'}
            className={`gf-tab-btn${activeTab === 'alerts' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('alerts')}
          >
            {isTh ? 'ข้อความแจ้งเตือน 20 รายการ' : '20 Status & Alerts'}
            {errCount > 0 && <em className="gf-tab-badge is-err">{errCount}</em>}
          </button>
        </nav>

        <div className="gf-dash-body">
          {/* Stale Data & Emergency Safety Banners */}
          {gf.dataStale && (
            <div className="gf-stale-banner" role="alert">
              <strong>{isTh ? '⚠ ข้อมูลไม่อัปเดต (Stale Data ≥3s):' : '⚠ Stale Data Warning (≥3s):'}</strong>{' '}
              {isTh
                ? 'การเชื่อมต่อขาดหายหรืออยู่ในโหมดออฟไลน์เกิน 3 วินาที ห้ามนำค่าค้างไปแสดงเป็นค่าสด'
                : 'Telemetry link offline/disconnected for ≥3 s. Displayed values must not be treated as live.'}
            </div>
          )}

          {gf.powerOn && gf.faults.emergencyRelease && (
            <div className="gf-stale-banner is-error" role="alert">
              <strong>{isTh ? '🛑 ปลดแรงต้านฉุกเฉิน (EMERGENCY RELEASE):' : '🛑 EMERGENCY RELEASE:'}</strong>{' '}
              {isTh
                ? 'สวิตช์ปลดแรงต้านฉุกเฉินทำงาน ระบบหยุดการฝึกทันที'
                : 'Hardware emergency release switch triggered — training stopped immediately.'}
            </div>
          )}

          {activeTab === 'metrics' && (
            <>
              {/* All 12 Notion V1 Training Value Cards */}
              <div className="gf-metric-grid" aria-label="12 Notion V1 training metrics">
                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '1. มุมเข่าปัจจุบัน' : '1. Knee Angle'}</span>
                    <em className="gf-tag is-derived">50 ms</em>
                  </div>
                  <strong>{gf.kneeAngleDeg !== null ? `${gf.kneeAngleDeg.toFixed(1)}°` : '—'}</strong>
                  <small>
                    GT: {gf.groundTruth.kneeAngleDeg.toFixed(1)}° · Raw: {gf.rawAccelRelativeAngleDeg.toFixed(1)}°
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '2. จำนวนครั้งที่ทำครบ' : '2. Rep Count'}</span>
                    <em className="gf-tag is-derived">FSM</em>
                  </div>
                  <strong>
                    {gf.repCount} / {gf.config.targetReps}
                  </strong>
                  <small>
                    Phase: {gf.repPhase} · {gf.legSide.toUpperCase()}
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '3. ช่วงมุมรอบล่าสุด' : '3. Last Rep ROM'}</span>
                    <em className="gf-tag is-derived">ON REP</em>
                  </div>
                  <strong>{gf.lastRepRomDeg !== null ? `${gf.lastRepRomDeg.toFixed(1)}°` : '—'}</strong>
                  <small>
                    Session ROM: {gf.romDeg.toFixed(0)}° ({gf.minAngleDeg.toFixed(0)}°–{gf.maxAngleDeg.toFixed(0)}°)
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '4. ระดับแรงต้าน' : '4. Resistance Level'}</span>
                    <em className="gf-tag is-sim">AS5600</em>
                  </div>
                  <strong>
                    {gf.resistanceLevel !== null
                      ? `Level ${gf.resistanceLevel} / 12`
                      : gf.faults.resistanceNotLocked
                        ? isTh ? 'ยังไม่ลงล็อก' : 'NOT LOCKED'
                        : '—'}
                  </strong>
                  <small>
                    Raw: {gf.as5600.raw12Bit} (0–4095) · Position only (no torque)
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '5. เวลารอบล่าสุด' : '5. Last Rep Duration'}</span>
                    <em className="gf-tag is-derived">ON REP</em>
                  </div>
                  <strong>{gf.lastRepDurationS !== null ? `${gf.lastRepDurationS.toFixed(2)} s` : '—'}</strong>
                  <small>
                    Min valid ≥ {(gf.config.minRepDurationMs / 1000).toFixed(1)} s · ROM ≥ {gf.config.minValidRomDeg}°
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '6. ความเร็วการงอ–เหยียด' : '6. Angular Velocity'}</span>
                    <em className="gf-tag is-derived">50 ms</em>
                  </div>
                  <strong>
                    {gf.angularVelocityDegS !== null ? `${gf.angularVelocityDegS.toFixed(1)} °/s` : '—'}
                  </strong>
                  <small>
                    α: {gf.kneeAngleDeg !== null ? `${gf.estimatedAccelDegS2.toFixed(0)} °/s²` : '—'}
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '7. เวลาฝึกสะสม' : '7. Session Active Time'}</span>
                    <em className="gf-tag is-status">CLOCK</em>
                  </div>
                  <strong>{gf.sessionActiveS.toFixed(1)} s</strong>
                  <small>
                    {formatDuration(gf.sessionDurationMs)} · {gf.config.sampleRateHz} Hz · {gf.sessionId ?? 'idle'}
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '8. แบตเตอรี่คงเหลือ' : '8. Battery Pct'}</span>
                    <em className="gf-tag is-sim">5 s ADC</em>
                  </div>
                  <strong>{gf.batteryPct !== null ? `${gf.batteryPct}%` : '—'}</strong>
                  <small>
                    {gf.batteryVoltageV !== null
                      ? `${gf.batteryVoltageV.toFixed(2)} V · GPIO0 ADC ${gf.vbatAdcRaw}`
                      : isTh ? 'ADC ไม่พร้อมใช้งาน' : 'Battery ADC unavailable'}
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '9. เวลาค้างที่มุมเป้าหมาย' : '9. Current Hold'}</span>
                    <em className={`gf-tag ${gf.isHoldingTarget ? 'is-status' : 'is-derived'}`}>
                      {gf.isHoldingTarget ? 'HOLD ACTIVE' : '50 ms'}
                    </em>
                  </div>
                  <strong>{gf.currentHoldS !== null ? `${gf.currentHoldS.toFixed(1)} s` : '—'}</strong>
                  <small>
                    Target:{' '}
                    {gf.config.targetAngleDeg !== null
                      ? `${gf.config.targetAngleDeg}° ±${gf.config.toleranceDeg}° (≥${gf.config.holdConfirmS}s)`
                      : isTh ? 'ปิดใช้งาน' : 'Disabled'}
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '10. สถานะการเคลื่อนไหว' : '10. Movement Phase'}</span>
                    <em className="gf-tag is-derived">DERIVED</em>
                  </div>
                  <strong className="gf-metric-phase">{formatMovementPhase(gf.movementPhase, isTh)}</strong>
                  <small>Deadband ±3.5 °/s · Dir: {gf.movementDirection}</small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '11. จังหวะฝึกช่วงล่าสุด' : '11. Recent Cadence'}</span>
                    <em className="gf-tag is-derived">2–5 REPS</em>
                  </div>
                  <strong>{gf.recentCadenceRpm !== null ? `${gf.recentCadenceRpm.toFixed(1)} rpm` : '—'}</strong>
                  <small>
                    Streak: {gf.cadenceStreakDurationsS.length}/5 consecutive reps
                  </small>
                </div>

                <div className="gf-metric-card">
                  <div className="gf-metric-top">
                    <span>{isTh ? '12. ความเร็วสูงสุดรอบล่าสุด' : '12. Last Rep Peak Speed'}</span>
                    <em className="gf-tag is-derived">ON REP</em>
                  </div>
                  <strong>
                    {gf.lastRepPeakSpeedDegS !== null ? `${gf.lastRepPeakSpeedDegS.toFixed(1)} °/s` : '—'}
                  </strong>
                  <small>Max |ω| recorded in last valid rep</small>
                </div>
              </div>

              {/* 3 Notion Dashboard Summary Cards (สรุปผล 3 ค่า) */}
              <div className="gf-summary-strip" aria-label="3 Dashboard Summary Values">
                <div className="gf-summary-head">
                  <strong>{isTh ? 'สรุปผลเซสชัน 3 ค่า (คำนวณจากรอบที่สมบูรณ์)' : 'Session Summary (3 Values from Valid Reps)'}</strong>
                  <div className="gf-summary-badges">
                    <span className="gf-tag is-status">Valid Reps: {summary.valid_rep_count}</span>
                    {summary.data_incomplete && (
                      <span className="gf-tag is-warn">data_incomplete</span>
                    )}
                  </div>
                </div>
                <div className="gf-summary-cards">
                  <div className="gf-summary-tile">
                    <span>{isTh ? 'ROM เฉลี่ย (avg_rep_rom_deg)' : 'Avg Rep ROM'}</span>
                    <strong>{summary.avg_rep_rom_deg !== null ? `${summary.avg_rep_rom_deg.toFixed(1)}°` : '—'}</strong>
                  </div>
                  <div className="gf-summary-tile">
                    <span>{isTh ? 'ROM สูงสุด (max_rep_rom_deg)' : 'Max Rep ROM'}</span>
                    <strong>{summary.max_rep_rom_deg !== null ? `${summary.max_rep_rom_deg.toFixed(1)}°` : '—'}</strong>
                  </div>
                  <div className="gf-summary-tile">
                    <span>{isTh ? 'เวลาเฉลี่ยต่อรอบ (avg_rep_duration_s)' : 'Avg Rep Duration'}</span>
                    <strong>
                      {summary.avg_rep_duration_s !== null ? `${summary.avg_rep_duration_s.toFixed(2)} s` : '—'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* 4 Real-Time SVG Kinematic Charts */}
              <div className="gf-charts-grid">
                <div className="gf-chart-card">
                  <div className="gf-chart-head">
                    <strong>{isTh ? 'มุมข้อเข่าตามเวลา (°)' : 'Knee Angle over Time (°)'}</strong>
                    <span className="gf-legend">
                      <i style={{ background: '#f86b1d' }} /> Filtered
                      <i style={{ background: '#64748b' }} /> Ground Truth
                    </span>
                  </div>
                  <LineChartSvg
                    points={gf.history}
                    yMin={0}
                    yMax={135}
                    primaryColor="#f86b1d"
                    secondaryColor="#64748b"
                    getPrimary={(p) => p.estimatedAngleDeg}
                    getSecondary={(p) => p.groundTruthAngleDeg}
                    unit="°"
                    label="Knee angle over time chart"
                  />
                </div>

                <div className="gf-chart-card">
                  <div className="gf-chart-head">
                    <strong>{isTh ? 'ความเร็วเชิงมุม (°/s)' : 'Angular Velocity over Time (°/s)'}</strong>
                    <span className="gf-legend">
                      <i style={{ background: '#2d70c4' }} /> ω (deg/s)
                    </span>
                  </div>
                  <LineChartSvg
                    points={gf.history}
                    yMin={-160}
                    yMax={160}
                    primaryColor="#2d70c4"
                    getPrimary={(p) => p.angularVelocityDegS}
                    unit="°/s"
                    label="Angular velocity over time chart"
                  />
                </div>

                <div className="gf-chart-card">
                  <div className="gf-chart-head">
                    <strong>{isTh ? 'ความเร่งเชิงมุม (°/s²)' : 'Angular Acceleration over Time (°/s²)'}</strong>
                    <span className="gf-legend">
                      <i style={{ background: '#27a689' }} /> α (deg/s²)
                    </span>
                  </div>
                  <LineChartSvg
                    points={gf.history}
                    yMin={-450}
                    yMax={450}
                    primaryColor="#27a689"
                    getPrimary={(p) => p.angularAccelDegS2}
                    unit=""
                    label="Angular acceleration over time chart"
                  />
                </div>

                {/* Chart 4: Estimated Range of Motion per Repetition */}
                <div className="gf-chart-card">
                  <div className="gf-chart-head">
                    <strong>{isTh ? 'ROM ต่อรอบการฝึก (°)' : 'Estimated ROM per Repetition (°)'}</strong>
                    <span className="gf-legend">{recentReps.length} reps logged</span>
                  </div>
                  {recentReps.length === 0 ? (
                    <p className="gf-empty-chart">
                      {isTh
                        ? 'เริ่มฝึกหรือกด Auto Demo เพื่อบันทึกกราฟ ROM ต่อรอบ'
                        : 'Flex & extend the knee (or click Auto Demo) to populate per-repetition ROM bars.'}
                    </p>
                  ) : (
                    <svg className="gf-chart-svg" viewBox="0 0 320 112" role="img" aria-label="Estimated ROM per repetition chart">
                      {recentReps.map((rep, idx) => {
                        const barW = Math.min(26, Math.floor(270 / Math.max(recentReps.length, 4)) - 4)
                        const x = 28 + idx * (barW + 5)
                        const barH = Math.max(6, (Math.min(135, rep.romDeg) / 135) * 76)
                        const y = 90 - barH
                        return (
                          <g key={rep.repNumber}>
                            <rect x={x} y={y} width={barW} height={barH} rx="3" fill="#27a689" />
                            <text x={x + barW / 2} y={y - 3} textAnchor="middle" className="gf-chart-axis">
                              {Math.round(rep.romDeg)}°
                            </text>
                            <text x={x + barW / 2} y={104} textAnchor="middle" className="gf-chart-axis">
                              #{rep.repNumber}
                            </text>
                          </g>
                        )
                      })}
                    </svg>
                  )}
                </div>
              </div>

              {/* Repetition History Table with Peak °/s column */}
              <div className="gf-panel-box">
                <h3>{isTh ? 'ประวัติรอบการฝึก (Repetition History)' : 'Repetition History'}</h3>
                {recentReps.length === 0 ? (
                  <p className="gf-muted-note">
                    {isTh ? 'ยังไม่มีรอบที่สมบูรณ์ (ต้องผ่านเกณฑ์เหยียด → งอ ≥72° → เหยียด ≥500 ms)' : 'No completed reps yet (requires ≤22° → ≥72° → ≤22°, ≥500 ms, ROM ≥30°).'}
                  </p>
                ) : (
                  <table className="gf-rep-table">
                    <thead>
                      <tr>
                        <th>Rep</th>
                        <th>Min°</th>
                        <th>Max°</th>
                        <th>ROM°</th>
                        <th>Dur</th>
                        <th>Peak °/s</th>
                        <th>Lvl</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentReps
                        .slice()
                        .reverse()
                        .map((r) => (
                          <tr key={r.repNumber}>
                            <td>#{r.repNumber}</td>
                            <td>{r.minAngleDeg.toFixed(0)}°</td>
                            <td>{r.maxAngleDeg.toFixed(0)}°</td>
                            <td><strong>{r.romDeg.toFixed(0)}°</strong></td>
                            <td>{(r.durationMs / 1000).toFixed(2)}s</td>
                            <td>{r.peakSpeedDegS.toFixed(0)}°/s</td>
                            <td>L{r.resistanceLevel}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {activeTab === 'system' && (
            <>
              {/* All 12 System Info Tiles */}
              <div className="gf-sys-grid" aria-label="12 Notion System Info fields">
                <div className="gf-sys-card">
                  <span>{isTh ? '1. แรงดันแบตเตอรี่ (battery_voltage_v)' : '1. Battery Voltage'}</span>
                  <strong>{gf.batteryVoltageV !== null ? `${gf.batteryVoltageV.toFixed(2)} V` : '—'}</strong>
                  <small>GPIO0 Divider: {gf.vbatDividerVolts.toFixed(2)} V · ADC {gf.vbatAdcRaw}</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '2. สถานะการฝึก (session_status)' : '2. Session Status'}</span>
                  <strong>{formatSessionStatus(gf.sessionStatus, isTh)}</strong>
                  <small>Device FSM: {gf.deviceState}</small>
                </div>

                <div className="gf-sys-card gf-sys-sensors">
                  <span>{isTh ? '3. สถานะเซนเซอร์ (sensor_status)' : '3. Sensor Status'}</span>
                  <div className="gf-sensor-badges">
                    <span className={`gf-i2c-badge ${sensorBadgeClass(gf.sensorStatus.thigh_imu)}`}>
                      thigh_imu: {gf.sensorStatus.thigh_imu}
                    </span>
                    <span className={`gf-i2c-badge ${sensorBadgeClass(gf.sensorStatus.shank_imu)}`}>
                      shank_imu: {gf.sensorStatus.shank_imu}
                    </span>
                    <span className={`gf-i2c-badge ${sensorBadgeClass(gf.sensorStatus.dial)}`}>
                      dial: {gf.sensorStatus.dial}
                    </span>
                    <span className={`gf-i2c-badge ${sensorBadgeClass(gf.sensorStatus.battery_adc)}`}>
                      battery_adc: {gf.sensorStatus.battery_adc}
                    </span>
                  </div>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '4. สถานะตั้งศูนย์ (calibration_status)' : '4. Calibration Status'}</span>
                  <strong>{formatCalibrationStatus(gf.calibrationStatus, isTh)}</strong>
                  <small>Zero offset: {gf.zeroAngleOffsetDeg.toFixed(1)}° · Count: {gf.calibrationCount}</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '5. รหัสอุปกรณ์ (device_id)' : '5. Device ID'}</span>
                  <strong className="gf-mono-val">{GENUFLEX_DEVICE_ID}</strong>
                  <small>BLE: {gf.iot.bleDeviceName}</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '6. รหัสรอบการฝึก (session_id)' : '6. Session ID'}</span>
                  <strong className="gf-mono-val">{gf.sessionId ?? 'null'}</strong>
                  <small>Counter: #{gf.sessionCounter}</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '7. รหัสการเปิดเครื่อง (boot_id)' : '7. Boot ID'}</span>
                  <strong className="gf-mono-val">{gf.bootId}</strong>
                  <small>Regenerates on power OFF → ON</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '8. ลำดับข้อความ (seq)' : '8. Sequence (seq)'}</span>
                  <strong>{gf.telemetrySequence}</strong>
                  <small>Synced: {gf.iot.syncedCount} · Queue: {gf.iot.localBuffer.length}/60</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '9. เวลาที่เกิดข้อมูล (timestamp_ms)' : '9. Timestamp (ms)'}</span>
                  <strong>{Math.round(gf.simTimeMs)} ms</strong>
                  <small>battery_sample_ts: {gf.batterySampleTimestampMs ?? 'null'}</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '10. เวอร์ชันรูปแบบข้อมูล (schema_version)' : '10. Schema Version'}</span>
                  <strong>v1 (Notion V1)</strong>
                  <small>message_type: {gf.v1Snapshot.message_type}</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '11. ข้างที่สวม (leg_side)' : '11. Leg Side'}</span>
                  <div className="gf-leg-switch" role="group" aria-label="Select worn leg side">
                    <button
                      type="button"
                      className={`sg-mini-toggle${gf.legSide === 'left' ? ' is-on' : ''}`}
                      onClick={() => setLegSide('left')}
                    >
                      {isTh ? 'ขาซ้าย (left)' : 'Left'}
                    </button>
                    <button
                      type="button"
                      className={`sg-mini-toggle${gf.legSide === 'right' ? ' is-on' : ''}`}
                      onClick={() => setLegSide('right')}
                    >
                      {isTh ? 'ขาขวา (right)' : 'Right'}
                    </button>
                  </div>
                  <small>{isTh ? 'เปลี่ยนข้างจะรีเซ็ตเซสชันและตั้งศูนย์ใหม่' : 'Switching side resets calibration & session'}</small>
                </div>

                <div className="gf-sys-card">
                  <span>{isTh ? '12. ข้อผิดพลาดที่ตรวจพบ (error_codes)' : '12. Error Codes'}</span>
                  <strong>{gf.errorCodes.length === 0 ? (isTh ? 'ไม่มี (0)' : 'None (0)') : `${gf.errorCodes.length} active`}</strong>
                  <small>{gf.errorCodes.length > 0 ? gf.errorCodes.join(', ') : 'All monitored checks normal'}</small>
                </div>
              </div>

              {/* I2C Bus Scan + V1 Logical JSON Snapshot & 18B BLE Frame */}
              <div className="gf-panel-box">
                <div className="gf-panel-head-inline">
                  <h3>{isTh ? 'สแกน I2C & V1 Logical JSON Snapshot' : 'I2C Bus & V1 Logical JSON Snapshot'}</h3>
                  <div className="gf-dash-head-actions">
                    {gf.iot.localBuffer.length > 0 && gf.iot.wifiConnected && (
                      <button type="button" className="sg-mini-toggle is-on" onClick={syncBuffer}>
                        Sync {gf.iot.localBuffer.length}
                      </button>
                    )}
                    <button type="button" className="sg-mini-toggle is-on" onClick={handleCopyJson}>
                      {copiedJson ? (isTh ? '✓ คัดลอกแล้ว' : '✓ Copied') : isTh ? 'คัดลอก JSON' : 'Copy JSON'}
                    </button>
                  </div>
                </div>
                <div className="gf-i2c-chips">
                  {gf.i2cScan.map((dev) => (
                    <span key={`${dev.deviceName}-${dev.hex}`} className={`gf-i2c-badge is-${dev.status}`}>
                      <code>{dev.hex}</code> {dev.deviceName.split(' ')[0]} · {dev.status.toUpperCase()}
                    </span>
                  ))}
                </div>
                <pre className="gf-json-preview gf-json-v1">{v1JsonText}</pre>
                <div className="gf-ble-frame">
                  <span>GENU BLE v1 (18B):</span> <code>{gf.iot.lastBleFrameHex}</code>
                </div>
              </div>
            </>
          )}

          {activeTab === 'alerts' && (
            <>
              <div className="gf-panel-box">
                <h3>
                  {isTh
                    ? `สถานะที่ทำงานอยู่ตอนนี้ (${gf.activeAlerts.length} / 20)`
                    : `Currently Active Status & Alerts (${gf.activeAlerts.length} / 20)`}
                </h3>
                <div className="gf-active-alerts-strip">
                  {gf.activeAlerts.length === 0 ? (
                    <span className="gf-muted-note">{isTh ? 'อุปกรณ์ปิดอยู่ (ไม่มีสถานะทำงาน)' : 'Device powered off'}</span>
                  ) : (
                    gf.activeAlerts.map((code) => {
                      const def = GENUFLEX_ALERT_CATALOG.find((a) => a.code === code) as GenuFlexAlertDefinition | undefined
                      if (!def) return null
                      return (
                        <span key={code} className={`gf-alert-pill is-${def.severity}`}>
                          <code>{code}</code> {isTh ? def.titleTh : def.titleEn}
                        </span>
                      )
                    })
                  )}
                </div>
              </div>

              <div className="gf-panel-box">
                <h3>{isTh ? 'แค็ตตาล็อกข้อความแจ้งเตือน 20 รายการ (Notion V1)' : '20 Status & Alert Messages Catalog'}</h3>
                <table className="gf-rep-table gf-alert-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Code</th>
                      <th>{isTh ? 'ชื่อสถานะ' : 'Title'}</th>
                      <th>{isTh ? 'ความหมายและเงื่อนไข' : 'Meaning'}</th>
                      <th>{isTh ? 'ระดับ' : 'Severity'}</th>
                      <th>{isTh ? 'สถานะสด' : 'Live'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GENUFLEX_ALERT_CATALOG.map((item, idx) => {
                      const isActive = activeAlertSet.has(item.code)
                      return (
                        <tr key={item.code} className={isActive ? `is-alert-active is-${item.severity}` : undefined}>
                          <td>{idx + 1}</td>
                          <td><code>{item.code}</code></td>
                          <td>
                            <strong>{item.titleTh}</strong>
                            <br />
                            <small>{item.titleEn}</small>
                          </td>
                          <td>{item.meaningTh}</td>
                          <td>
                            <span className={`gf-sev-tag is-${item.severity}`}>{item.severity.toUpperCase()}</span>
                          </td>
                          <td>
                            <span className={`gf-live-badge ${isActive ? 'is-active' : 'is-standby'}`}>
                              {isActive ? 'ACTIVE' : 'STANDBY'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Explicit Scientific Honesty & Non-Clinical Boundary Notice */}
          <div className="gf-honesty-box" role="note">
            <strong>{isTh ? 'ขอบเขตทางวิทยาศาสตร์และการศึกษา:' : 'Scientific Measurement Scope & Educational Boundary:'}</strong>{' '}
            {pickGenuLang(GENUFLEX_META.clinicalDisclaimer, language)}{' '}
            {pickGenuLang(GENUFLEX_META.simulatorNotice, language)}
          </div>
        </div>
      </div>
    </div>
  )
}
