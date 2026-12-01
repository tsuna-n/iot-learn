/**
 * SandboxPanel — Full Interactive Free IoT Lab ("ต่อเอง ทดลองเอง")
 * Features:
 * - Starter circuit templates (Blank, Traffic Light 3 LEDs, Alarm Buzzer, Servo+LED) & Clone Lesson
 * - 3D Click-to-Wire mode (click any 2 pins on ESP32 / Breadboard / Parts) + Dropdown Wire Builder
 * - Real-time Electrical Rules Checking (ERC) fault alerts
 * - Live GPIO Bench (toggle LOW / HIGH / BLINK / PWM 0-100% per wired GPIO & run live!)
 * - Reposition & Rotate added parts on the 3D bench + Undo history
 * - Save & Load custom circuits in localStorage
 */

import { useEffect, useMemo, useState } from 'react'
import { componentRegistry } from '../../engine/componentRegistry.ts'
import {
  SANDBOX_TEMPLATES,
  type SandboxGpioMode,
  evaluateSandboxCircuit,
} from '../../engine/sandboxRuntime.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

const ADDABLE_PARTS: Array<{
  defId: string
  label: string
  props?: Record<string, unknown>
}> = [
  { defId: 'led', label: 'LED แดง', props: { color: '#e8392e' } },
  { defId: 'led', label: 'LED เขียว', props: { color: '#22c55e' } },
  { defId: 'led', label: 'LED น้ำเงิน', props: { color: '#2b7de9' } },
  { defId: 'led', label: 'LED เหลือง', props: { color: '#f59e0b' } },
  { defId: 'rgb-led', label: 'RGB LED' },
  { defId: 'resistor', label: 'R 220Ω', props: { ohms: 220 } },
  { defId: 'resistor', label: 'R 330Ω', props: { ohms: 330 } },
  { defId: 'resistor', label: 'R 1kΩ', props: { ohms: 1000 } },
  { defId: 'resistor', label: 'R 10kΩ', props: { ohms: 10000 } },
  { defId: 'potentiometer', label: 'Potentiometer' },
  { defId: 'ldr', label: 'LDR แสง' },
  { defId: 'ultrasonic', label: 'HC-SR04' },
  { defId: 'oled', label: 'OLED I2C' },
  { defId: 'lcd', label: 'LCD 16×2' },
  { defId: 'servo', label: 'SG90 Servo', props: { mode: 'gate' } },
  { defId: 'dc-motor', label: 'DC Motor' },
  { defId: 'h-bridge', label: 'L298N' },
  { defId: 'relay', label: '5V Relay' },
  { defId: 'water-pump', label: 'Water Pump' },
  { defId: 'buzzer', label: 'Buzzer' },
  { defId: 'neopixel-ring', label: 'NeoPixel' },
  { defId: 'keypad', label: '4×3 Keypad' },
  { defId: 'ir-sensor', label: 'IR Sensor' },
  { defId: 'reed-switch', label: 'Reed Switch' },
  { defId: 'stepper', label: 'Stepper' },
]

const WIRE_PALETTE = [
  { name: 'แดง (VCC)', hex: '#dc4a38' },
  { name: 'ดำ (GND)', hex: '#2c3138' },
  { name: 'ส้ม (GPIO)', hex: '#ea7a28' },
  { name: 'เหลือง', hex: '#e0ab24' },
  { name: 'เขียว', hex: '#389861' },
  { name: 'น้ำเงิน', hex: '#2d70c4' },
  { name: 'ม่วง', hex: '#825bc4' },
]

const GPIO_MODES: SandboxGpioMode[] = ['LOW', 'HIGH', 'BLINK', 'PWM']

function getSelectablePins(definitionId: string) {
  const def = componentRegistry.get(definitionId)
  if (!def) return []
  if (definitionId === 'breadboard') {
    const pins: Array<{ id: string; label: string }> = [
      { id: 'top_pos1', label: 'Top + Rail (Col 1)' },
      { id: 'top_pos10', label: 'Top + Rail (Col 10)' },
      { id: 'top_neg1', label: 'Top − Rail (Col 1)' },
      { id: 'top_neg10', label: 'Top − Rail (Col 10)' },
      { id: 'bot_pos1', label: 'Bot + Rail (Col 1)' },
      { id: 'bot_neg1', label: 'Bot − Rail (Col 1)' },
    ]
    for (const col of [2, 5, 8, 12, 16, 20, 24, 28]) {
      pins.push({ id: `a${col}`, label: `Row A${col}` })
      pins.push({ id: `e${col}`, label: `Row E${col}` })
      pins.push({ id: `f${col}`, label: `Row F${col}` })
      pins.push({ id: `j${col}`, label: `Row J${col}` })
    }
    return pins
  }
  return def.pins.map((p) => ({ id: p.id, label: p.label }))
}

export function SandboxPanel() {
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const components = useSandboxStore((s) => s.components)
  const wires = useSandboxStore((s) => s.wires)
  const electricalCheck = useSandboxStore((s) => s.electricalCheck)
  const wireClickMode = useSandboxStore((s) => s.wireClickMode)
  const pendingPin = useSandboxStore((s) => s.pendingPin)
  const selectedWireColor = useSandboxStore((s) => s.selectedWireColor)
  const gpioModes = useSandboxStore((s) => s.gpioModes)
  const gpioPwm = useSandboxStore((s) => s.gpioPwm)
  const history = useSandboxStore((s) => s.history)
  const savedCircuits = useSandboxStore((s) => s.savedCircuits)

  const enterBlankBench = useSandboxStore((s) => s.enterBlankBench)
  const loadTemplate = useSandboxStore((s) => s.loadTemplate)
  const cloneFromLesson = useSandboxStore((s) => s.cloneFromLesson)
  const exitSandbox = useSandboxStore((s) => s.exitSandbox)
  const addComponent = useSandboxStore((s) => s.addComponent)
  const removeComponent = useSandboxStore((s) => s.removeComponent)
  const moveComponent = useSandboxStore((s) => s.moveComponent)
  const rotateComponent = useSandboxStore((s) => s.rotateComponent)
  const addWire = useSandboxStore((s) => s.addWire)
  const removeWire = useSandboxStore((s) => s.removeWire)
  const clearWires = useSandboxStore((s) => s.clearWires)
  const undo = useSandboxStore((s) => s.undo)
  const recheck = useSandboxStore((s) => s.recheck)
  const setWireClickMode = useSandboxStore((s) => s.setWireClickMode)
  const setSelectedWireColor = useSandboxStore((s) => s.setSelectedWireColor)
  const cancelPendingPin = useSandboxStore((s) => s.cancelPendingPin)
  const setGpioMode = useSandboxStore((s) => s.setGpioMode)
  const setGpioPwm = useSandboxStore((s) => s.setGpioPwm)
  const saveCurrentCircuit = useSandboxStore((s) => s.saveCurrentCircuit)
  const loadSavedCircuit = useSandboxStore((s) => s.loadSavedCircuit)
  const deleteSavedCircuit = useSandboxStore((s) => s.deleteSavedCircuit)

  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const running = useSimulatorStore((s) => s.running)
  const elapsed = useSimulatorStore((s) => s.elapsed)
  const toggleRunning = useSimulatorStore((s) => s.toggleRunning)
  const setRunning = useSimulatorStore((s) => s.setRunning)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)

  const [fromCompId, setFromCompId] = useState('esp32-1')
  const [fromPinId, setFromPinId] = useState('18')
  const [toCompId, setToCompId] = useState('bb-1')
  const [toPinId, setToPinId] = useState('top_pos1')
  const [panelTab, setPanelTab] = useState<'wire' | 'parts' | 'run' | 'list'>('wire')
  const [saveName, setSaveName] = useState('')

  useEffect(() => {
    if (sandboxMode) {
      recheck(boardVariant)
    }
  }, [boardVariant, sandboxMode, recheck])

  const liveEval = useMemo(
    () =>
      sandboxMode
        ? evaluateSandboxCircuit(
            components,
            wires,
            gpioModes,
            gpioPwm,
            elapsed,
            electricalCheck.safeToPower,
            running,
          )
        : null,
    [sandboxMode, components, wires, gpioModes, gpioPwm, elapsed, electricalCheck.safeToPower, running],
  )

  const fromComp = components.find((c) => c.id === fromCompId) ?? components[0]
  const toComp = components.find((c) => c.id === toCompId) ?? components[components.length - 1] ?? components[0]

  const fromPins = useMemo(
    () => (fromComp ? getSelectablePins(fromComp.definitionId) : []),
    [fromComp],
  )
  const toPins = useMemo(
    () => (toComp ? getSelectablePins(toComp.definitionId) : []),
    [toComp],
  )

  const resolvedFromPin = fromPins.some((p) => p.id === fromPinId) ? fromPinId : (fromPins[0]?.id ?? '')
  const resolvedToPin = toPins.some((p) => p.id === toPinId) ? toPinId : (toPins[0]?.id ?? '')

  if (!sandboxMode) return null

  const faultyWireSet = new Set(electricalCheck.faultyWireIds)

  const handleConnect = () => {
    if (!fromComp || !toComp || !resolvedFromPin || !resolvedToPin) return
    addWire(fromComp.id, resolvedFromPin, toComp.id, resolvedToPin, selectedWireColor, boardVariant)
  }

  return (
    <>
      {/* Real-time Electrical Fault Alert Stack (top-center of 3D stage) */}
      <div className="sandbox-fault-stack" role="alert" aria-live="assertive">
        {electricalCheck.faults.length === 0 ? (
          <div className="fault-toast is-ok">
            <strong>✓ วงจรปลอดภัย (Circuit Safe)</strong>
            <span>
              {wires.length === 0
                ? 'คลิกที่จุดขาบนฉาก 3D หรือเลือกเพิ่มอุปกรณ์เพื่อเริ่มต่อเอง — ระบบตรวจจับลัดวงจรและต่อผิดขั้วอัตโนมัติ'
                : `เชื่อมต่อแล้ว ${wires.length} เส้น · ${liveEval?.statusSummary ?? 'ไม่พบไฟฟ้าลัดวงจร'}`}
            </span>
          </div>
        ) : (
          electricalCheck.faults.slice(0, 4).map((f) => (
            <div key={f.id} className={`fault-toast is-${f.severity}`}>
              <strong>
                {f.severity === 'error' ? '⚠ แจ้งเตือนต่อวงจรผิด: ' : '⚡ ข้อควรระวัง: '}
                {f.title}
              </strong>
              <span>{f.message}</span>
            </div>
          ))
        )}
      </div>

      {/* Left Floating Maker IoT Lab Builder Card */}
      <aside className="sandbox-builder-card" aria-label="Free IoT Wiring Sandbox">
        <div className="sandbox-card-head">
          <div>
            <strong>⚡ IoT Lab (ต่อเอง ทดลองเอง)</strong>
            <small>
              {electricalCheck.errorCount > 0
                ? `${electricalCheck.errorCount} จุดอันตราย · ${electricalCheck.warningCount} คำเตือน`
                : `${components.length} อุปกรณ์ · ${wires.length} สาย · ${liveEval?.connectedGpios.length ?? 0} GPIO`}
            </small>
          </div>
          <div className="sandbox-head-btns">
            <button
              type="button"
              className="mini-close-btn"
              disabled={history.length === 0}
              onClick={() => undo(boardVariant)}
              title="ย้อนกลับ (Undo)"
              aria-label="Undo last wiring change"
            >
              ↩
            </button>
            <button
              type="button"
              className="mini-close-btn"
              onClick={exitSandbox}
              title="ออกจากโหมดทดลองอิสระ"
              aria-label="Exit IoT Lab mode"
            >
              ×
            </button>
          </div>
        </div>

        {/* Starter Templates & Quick Actions */}
        <div className="sandbox-quick-actions">
          <button
            type="button"
            onClick={() => {
              enterBlankBench(boardVariant)
              dispatchCamera('reset')
            }}
          >
            บอร์ดเปล่า
          </button>
          <button
            type="button"
            onClick={() => {
              cloneFromLesson(activeLessonId, boardVariant)
              dispatchCamera('reset')
            }}
          >
            คัดลอกบทเรียน
          </button>
          <button type="button" onClick={() => clearWires(boardVariant)}>
            ล้างสายไฟ
          </button>
        </div>

        <div className="sandbox-templates-row" aria-label="Starter circuit templates">
          {SANDBOX_TEMPLATES.filter((tpl) => tpl.id !== 'blank').map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="sandbox-tpl-chip"
              title={tpl.description}
              onClick={() => {
                loadTemplate(tpl.id, boardVariant)
                setRunning(true)
                setPanelTab('run')
                dispatchCamera('reset')
              }}
            >
              <span>{tpl.name}</span>
              <small>{tpl.badge}</small>
            </button>
          ))}
        </div>

        {/* 4 Maker Tabs */}
        <div className="sandbox-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'wire'}
            className={panelTab === 'wire' ? 'is-active' : ''}
            onClick={() => setPanelTab('wire')}
          >
            ต่อสาย ({wires.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'parts'}
            className={panelTab === 'parts' ? 'is-active' : ''}
            onClick={() => setPanelTab('parts')}
          >
            + อุปกรณ์
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'run'}
            className={panelTab === 'run' ? 'is-active' : ''}
            onClick={() => setPanelTab('run')}
          >
            ทดลอง ({liveEval?.connectedGpios.length ?? 0})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'list'}
            className={panelTab === 'list' ? 'is-active' : ''}
            onClick={() => setPanelTab('list')}
          >
            จัดวาง
          </button>
        </div>

        {/* TAB 1: WIRE (3D Click-to-Wire + Dropdown Builder) */}
        {panelTab === 'wire' && (
          <div className="sandbox-tab-body">
            <button
              type="button"
              className={`sandbox-clickwire-toggle${wireClickMode ? ' is-on' : ''}`}
              aria-pressed={wireClickMode}
              onClick={() => setWireClickMode(!wireClickMode)}
            >
              <span>{wireClickMode ? '🎯 คลิกต่อสายบนฉาก 3D: เปิดอยู่' : '🎯 เปิดโหมดคลิกขาบนฉาก 3D'}</span>
              <small>{wireClickMode ? 'คลิก 2 ขาบน 3D เพื่อต่อสาย' : 'คลิกเพื่อแสดงจุดขาบนบอร์ด'}</small>
            </button>

            {pendingPin && (
              <div className="sandbox-pending-banner">
                <span>
                  กำลังต่อจาก <b>{pendingPin.componentId}.{pendingPin.pinId}</b> → คลิกขาปลายทางบนฉาก 3D
                </span>
                <button type="button" onClick={cancelPendingPin}>
                  ยกเลิก
                </button>
              </div>
            )}

            <label className="sandbox-field">
              <span>ต้นทาง (From)</span>
              <div className="sandbox-row">
                <select
                  aria-label="From component"
                  value={fromComp?.id ?? ''}
                  onChange={(e) => setFromCompId(e.target.value)}
                >
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId} ({c.id})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="From pin"
                  value={resolvedFromPin}
                  onChange={(e) => setFromPinId(e.target.value)}
                >
                  {fromPins.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="sandbox-field">
              <span>ปลายทาง (To)</span>
              <div className="sandbox-row">
                <select
                  aria-label="To component"
                  value={toComp?.id ?? ''}
                  onChange={(e) => setToCompId(e.target.value)}
                >
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId} ({c.id})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="To pin"
                  value={resolvedToPin}
                  onChange={(e) => setToPinId(e.target.value)}
                >
                  {toPins.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <div className="sandbox-colors" aria-label="Wire color">
              {WIRE_PALETTE.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  className={`color-dot${selectedWireColor === c.hex ? ' is-selected' : ''}`}
                  style={{ background: c.hex }}
                  onClick={() => setSelectedWireColor(c.hex)}
                />
              ))}
            </div>

            <button type="button" className="sandbox-connect-btn" onClick={handleConnect}>
              + ต่อสายจัมเปอร์ (Connect Wire)
            </button>

            {wires.length > 0 && (
              <div className="sandbox-wire-list">
                {wires.map((w) => {
                  const isFaulty = faultyWireSet.has(w.id)
                  return (
                    <div key={w.id} className={`sandbox-wire-item${isFaulty ? ' is-faulty' : ''}`}>
                      <span className="wire-swatch" style={{ background: isFaulty ? '#ef4444' : w.color }} />
                      <span className="wire-desc">
                        {w.fromComponentId}.{w.fromPinId} → {w.toComponentId}.{w.toPinId}
                        {isFaulty && <em> ⚠ ผิดพลาด</em>}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeWire(w.id, boardVariant)}
                        aria-label={`Remove wire ${w.id}`}
                      >
                        ×
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ADD COMPONENTS */}
        {panelTab === 'parts' && (
          <div className="sandbox-tab-body sandbox-parts-grid">
            {ADDABLE_PARTS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="sandbox-part-btn"
                onClick={() => {
                  const newId = addComponent(item.defId, item.props, boardVariant)
                  setToCompId(newId)
                  setPanelTab('wire')
                }}
              >
                + {item.label}
              </button>
            ))}
          </div>
        )}

        {/* TAB 3: LIVE EXPERIMENT & PER-GPIO BENCH */}
        {panelTab === 'run' && (
          <div className="sandbox-tab-body">
            <button
              type="button"
              className={`sandbox-power-btn${running ? ' is-running' : ''}`}
              disabled={!electricalCheck.safeToPower}
              onClick={toggleRunning}
            >
              {!electricalCheck.safeToPower
                ? '⚠ แก้ไขจุดลัดวงจรก่อนจ่ายไฟ'
                : running
                  ? '■ หยุดจ่ายไฟทดลอง (Stop)'
                  : '▶ จ่ายไฟและทดลองวงจร (Run Live)'}
            </button>

            {liveEval && liveEval.connectedGpios.length === 0 ? (
              <p className="sandbox-empty-note">
                ยังไม่มีขา GPIO ที่ต่อสายไว้ — ลองเลือกชุดตัวอย่าง <b>ไฟจราจร 3 สี</b> ด้านบน หรือต่อสายจาก ESP32 GPIO (เช่น 18, 19, 21) ไปยังอุปกรณ์ได้เลย
              </p>
            ) : (
              <div className="sandbox-gpio-list">
                {liveEval?.connectedGpios.map((g) => (
                  <div key={g.pin} className="sandbox-gpio-row">
                    <div className="sandbox-gpio-head">
                      <span className={`gpio-badge${g.isHigh ? ' is-high' : ''}`}>GPIO {g.pin}</span>
                      <small>{g.targets.length > 0 ? g.targets.join(', ') : 'Connected'}</small>
                    </div>
                    <div className="sandbox-gpio-modes" role="group" aria-label={`GPIO ${g.pin} mode`}>
                      {GPIO_MODES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={g.mode === m ? 'is-active' : ''}
                          onClick={() => {
                            if (!running && electricalCheck.safeToPower) setRunning(true)
                            setGpioMode(g.pin, m)
                          }}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    {g.mode === 'PWM' && (
                      <label className="sandbox-pwm-row">
                        <span>PWM / Angle: <b>{g.pwm}%</b></span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={g.pwm}
                          onChange={(e) => {
                            if (!running && electricalCheck.safeToPower) setRunning(true)
                            setGpioPwm(g.pin, Number(e.target.value))
                          }}
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: REPOSITION / ROTATE PARTS + SAVE / LOAD CIRCUITS */}
        {panelTab === 'list' && (
          <div className="sandbox-tab-body">
            <div className="sandbox-save-bar">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="ตั้งชื่อวงจรเพื่อบันทึก..."
                aria-label="Circuit name to save"
              />
              <button
                type="button"
                onClick={() => {
                  saveCurrentCircuit(saveName)
                  setSaveName('')
                }}
              >
                บันทึก
              </button>
            </div>

            {savedCircuits.length > 0 && (
              <div className="sandbox-saved-section">
                <span className="part-control-label">วงจรที่บันทึกไว้ ({savedCircuits.length})</span>
                <div className="sandbox-wire-list">
                  {savedCircuits.map((sc) => (
                    <div key={sc.id} className="sandbox-wire-item">
                      <span className="wire-desc">
                        <strong>{sc.name}</strong> · {sc.wires.length} สาย ({sc.savedAt})
                      </span>
                      <button
                        type="button"
                        className="sandbox-mini-load"
                        onClick={() => loadSavedCircuit(sc.id, boardVariant)}
                      >
                        โหลด
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedCircuit(sc.id)}
                        aria-label={`Delete saved circuit ${sc.name}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <span className="part-control-label">ย้ายตำแหน่ง / หมุนอุปกรณ์ ({components.length})</span>
            <div className="sandbox-wire-list">
              {components.map((c) => {
                const movable = c.id !== 'esp32-1' && c.id !== 'bb-1'
                return (
                  <div key={c.id} className="sandbox-wire-item sandbox-part-manage">
                    <span className="wire-desc">
                      <strong>{componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId}</strong> ({c.id})
                    </span>
                    {movable && (
                      <span className="sandbox-move-pad">
                        <button type="button" title="ซ้าย" onClick={() => moveComponent(c.id, -0.45, 0)}>←</button>
                        <button type="button" title="ขวา" onClick={() => moveComponent(c.id, 0.45, 0)}>→</button>
                        <button type="button" title="ขึ้น" onClick={() => moveComponent(c.id, 0, -0.45)}>↑</button>
                        <button type="button" title="ลง" onClick={() => moveComponent(c.id, 0, 0.45)}>↓</button>
                        <button type="button" title="หมุน 90°" onClick={() => rotateComponent(c.id)}>↻</button>
                      </span>
                    )}
                    {c.id !== 'esp32-1' && (
                      <button
                        type="button"
                        onClick={() => removeComponent(c.id, boardVariant)}
                        aria-label={`Remove ${c.id}`}
                      >
                        ×
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </aside>
    </>
  )
}
