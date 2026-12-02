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

import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { GENUFLEX_META, pickGenuLang } from '../../data/genuFlexData.ts'
import type { GenuFlexTimePoint } from '../../engine/genuFlexSim.ts'

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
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

  if (!open) return null
  const isTh = language === 'th'

  const recentReps = gf.repHistory.slice(-10)
  const lastPacketJson = gf.iot.lastPacket
    ? JSON.stringify(
        {
          deviceId: gf.iot.lastPacket.deviceId,
          firmwareVersion: gf.iot.lastPacket.firmwareVersion,
          readings: [
            {
              sequence: gf.iot.lastPacket.sequence,
              measuredAt: gf.iot.lastPacket.measuredAt,
              sessionId: gf.iot.lastPacket.sessionId,
              kneeAngleDeg: gf.iot.lastPacket.kneeAngleDeg,
              angularVelocityDegS: gf.iot.lastPacket.angularVelocityDegS,
              angularAccelDegS2: gf.iot.lastPacket.angularAccelDegS2,
              repCount: gf.iot.lastPacket.repCount,
              resistanceLevel: gf.iot.lastPacket.resistanceLevel,
              batteryPercent: gf.iot.lastPacket.batteryPercent,
              torqueNm: null,
              simulated: true,
            },
          ],
        },
        null,
        2,
      )
    : '// Waiting for next 1 Hz simulated telemetry interval...'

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
              {isTh ? 'GENU-FLEX · แดชบอร์ดฟื้นฟูข้อเข่าเรียลไทม์ (SIMULATED)' : 'GENU-FLEX · REAL-TIME REHABILITATION DASHBOARD (SIMULATED)'}
            </span>
            <h2>
              {isTh ? 'ติดตามจลนศาสตร์ข้อเข่า & Telemetry' : 'Knee Kinematics & IoT Telemetry'}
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

        <div className="gf-dash-body">
          {/* 12 Authoritative Live Metric Cards with Explicit Provenance Badges */}
          <div className="gf-metric-grid" aria-label="Live rehabilitation metrics">
            <div className="gf-metric-card">
              <div className="gf-metric-top">
                <span>{isTh ? 'มุมเข่าปัจจุบัน' : 'Current Knee Angle'}</span>
                <em className="gf-tag is-derived">DERIVED</em>
              </div>
              <strong>{gf.powerOn ? `${gf.estimatedAngleDeg.toFixed(1)}°` : '—'}</strong>
              <small>
                GT: {gf.groundTruth.kneeAngleDeg.toFixed(1)}° · Raw Accel: {gf.rawAccelRelativeAngleDeg.toFixed(1)}°
              </small>
            </div>

            <div className="gf-metric-card">
              <div className="gf-metric-top">
                <span>{isTh ? 'ช่วงการเคลื่อนไหว (ROM)' : 'Range of Motion (ROM)'}</span>
                <em className="gf-tag is-derived">DERIVED</em>
              </div>
              <strong>{gf.powerOn ? `${gf.romDeg.toFixed(1)}°` : '—'}</strong>
              <small>
                Min: {gf.minAngleDeg.toFixed(0)}° · Max: {gf.maxAngleDeg.toFixed(0)}°
              </small>
            </div>

            <div className="gf-metric-card">
              <div className="gf-metric-top">
                <span>{isTh ? 'จำนวนครั้ง / เป้าหมาย' : 'Repetitions / Target'}</span>
                <em className="gf-tag is-derived">FSM</em>
              </div>
              <strong>
                {gf.repCount} / {gf.config.targetReps}
              </strong>
              <small>
                Phase: {gf.repPhase} · Dir: {gf.movementDirection}
              </small>
            </div>

            <div className="gf-metric-card">
              <div className="gf-metric-top">
                <span>{isTh ? 'ระดับแรงต้าน (AS5600)' : 'Resistance Level'}</span>
                <em className="gf-tag is-sim">SIM-POS</em>
              </div>
              <strong>
                {gf.as5600.resistanceLevel !== null ? `Level ${gf.as5600.resistanceLevel} / 12` : 'FAULT'}
              </strong>
              <small>
                AS5600 Raw: {gf.as5600.raw12Bit} (0–4095) · Position only (not torque)
              </small>
            </div>

            <div className="gf-metric-card">
              <div className="gf-metric-top">
                <span>{isTh ? 'ความเร็ว & ความเร่งเชิงมุม' : 'Angular Velocity & Accel'}</span>
                <em className="gf-tag is-derived">DERIVED</em>
              </div>
              <strong>{gf.powerOn ? `${gf.estimatedVelocityDegS.toFixed(1)} °/s` : '—'}</strong>
              <small>α: {gf.powerOn ? `${gf.estimatedAccelDegS2.toFixed(0)} °/s²` : '—'}</small>
            </div>

            <div className="gf-metric-card">
              <div className="gf-metric-top">
                <span>{isTh ? 'เวลาเซสชัน' : 'Session Duration'}</span>
                <em className="gf-tag is-status">CLOCK</em>
              </div>
              <strong>{formatDuration(gf.sessionDurationMs)}</strong>
              <small>ID: {gf.sessionId} · {gf.config.sampleRateHz} Hz</small>
            </div>

            <div className="gf-metric-card">
              <div className="gf-metric-top">
                <span>{isTh ? 'แบตเตอรี่ 18650' : 'Battery Status'}</span>
                <em className="gf-tag is-sim">SIM-ADC</em>
              </div>
              <strong>
                {gf.batteryPercent}% ({gf.groundTruth.batteryVolts.toFixed(2)} V)
              </strong>
              <small>
                GPIO0: {gf.vbatDividerVolts.toFixed(2)} V (ADC {gf.vbatAdcRaw}) · {gf.estimatedCurrentMa} mA
              </small>
            </div>

            <div className="gf-metric-card">
              <div className="gf-metric-top">
                <span>{isTh ? 'การเชื่อมต่อ & สอบเทียบ' : 'Link & Calibration'}</span>
                <em className="gf-tag is-status">{gf.calibrated ? 'CAL OK' : 'UNCAL'}</em>
              </div>
              <strong>{gf.iot.wifiConnected ? gf.iot.wifiSsid : gf.iot.scenario.toUpperCase()}</strong>
              <small>
                Synced: {gf.iot.syncedCount} · Queue: {gf.iot.localBuffer.length}/60 · Offset: {gf.zeroAngleOffsetDeg.toFixed(1)}°
              </small>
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

          {/* Bottom Split: Repetition History Table + Live I2C Scanner & Simulated Telemetry Schema */}
          <div className="gf-bottom-grid">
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
                          <td>{(r.durationMs / 1000).toFixed(1)}s</td>
                          <td>L{r.resistanceLevel}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="gf-panel-box">
              <div className="gf-panel-head-inline">
                <h3>{isTh ? 'สแกน I2C & แพ็กเก็ต Telemetry จำลอง' : 'I2C Bus & Simulated Telemetry'}</h3>
                {gf.iot.localBuffer.length > 0 && gf.iot.wifiConnected && (
                  <button type="button" className="sg-mini-toggle is-on" onClick={syncBuffer}>
                    Sync {gf.iot.localBuffer.length}
                  </button>
                )}
              </div>
              <div className="gf-i2c-chips">
                {gf.i2cScan.map((dev) => (
                  <span key={`${dev.deviceName}-${dev.hex}`} className={`gf-i2c-badge is-${dev.status}`}>
                    <code>{dev.hex}</code> {dev.deviceName.split(' ')[0]} · {dev.status.toUpperCase()}
                  </span>
                ))}
              </div>
              <pre className="gf-json-preview">{lastPacketJson}</pre>
              <div className="gf-ble-frame">
                <span>GENU BLE v1 (18B):</span> <code>{gf.iot.lastBleFrameHex}</code>
              </div>
            </div>
          </div>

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
