/**
 * SandboxPanel — Interactive Free IoT Circuit Builder & Real-Time Fault Alert HUD
 * Allows adding any IoT component, wiring any two pins with color-coded Dupont wires,
 * and displays immediate bilingual Thai/English electrical fault alerts when miswired.
 */

import { useEffect, useMemo, useState } from 'react'
import { componentRegistry } from '../../engine/componentRegistry.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

const ADDABLE_PARTS: Array<{
  defId: string
  label: string
  props?: Record<string, unknown>
}> = [
  { defId: 'led', label: 'LED แดง', props: { color: '#ef4444' } },
  { defId: 'led', label: 'LED เขียว', props: { color: '#22c55e' } },
  { defId: 'led', label: 'LED น้ำเงิน', props: { color: '#3b82f6' } },
  { defId: 'led', label: 'LED เหลือง', props: { color: '#eab308' } },
  { defId: 'rgb-led', label: 'RGB LED' },
  { defId: 'resistor', label: 'R 220Ω', props: { ohms: 220 } },
  { defId: 'resistor', label: 'R 330Ω', props: { ohms: 330 } },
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

function getSelectablePins(definitionId: string) {
  const def = componentRegistry.get(definitionId)
  if (!def) return []
  if (definitionId === 'breadboard') {
    // Provide clean, commonly used breadboard rail & column tie points so dropdown stays fast & readable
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
  const enterBlankBench = useSandboxStore((s) => s.enterBlankBench)
  const cloneFromLesson = useSandboxStore((s) => s.cloneFromLesson)
  const exitSandbox = useSandboxStore((s) => s.exitSandbox)
  const addComponent = useSandboxStore((s) => s.addComponent)
  const removeComponent = useSandboxStore((s) => s.removeComponent)
  const addWire = useSandboxStore((s) => s.addWire)
  const removeWire = useSandboxStore((s) => s.removeWire)
  const clearWires = useSandboxStore((s) => s.clearWires)
  const recheck = useSandboxStore((s) => s.recheck)

  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)

  const [fromCompId, setFromCompId] = useState('esp32-1')
  const [fromPinId, setFromPinId] = useState('18')
  const [toCompId, setToCompId] = useState('bb-1')
  const [toPinId, setToPinId] = useState('top_pos1')
  const [wireColor, setWireColor] = useState('#ea7a28')
  const [panelTab, setPanelTab] = useState<'wire' | 'parts' | 'list'>('wire')

  // Re-evaluate electrical rules whenever board variant changes
  useEffect(() => {
    if (sandboxMode) {
      recheck(boardVariant)
    }
  }, [boardVariant, sandboxMode, recheck])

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
    addWire(fromComp.id, resolvedFromPin, toComp.id, resolvedToPin, wireColor, boardVariant)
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
                ? 'เลือกเพิ่มอุปกรณ์และต่อสายจัมเปอร์เพื่อเริ่มทดลอง — ระบบจะตรวจจับไฟฟ้าลัดวงจรและการต่อผิดให้อัตโนมัติ'
                : `เชื่อมต่อแล้ว ${wires.length} เส้น — ไม่พบไฟฟ้าลัดวงจรหรือการต่อผิดขั้ว`}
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

      {/* Left Floating IoT Lab Builder Card */}
      <aside className="sandbox-builder-card" aria-label="Free IoT Wiring Sandbox">
        <div className="sandbox-card-head">
          <div>
            <strong>⚡ IoT Lab (ต่อวงจรอิสระ)</strong>
            <small>
              {electricalCheck.errorCount > 0
                ? `${electricalCheck.errorCount} จุดอันตราย · ${electricalCheck.warningCount} คำเตือน`
                : electricalCheck.warningCount > 0
                  ? `${electricalCheck.warningCount} คำเตือน`
                  : `${components.length} อุปกรณ์ · ${wires.length} สาย`}
            </small>
          </div>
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
            aria-selected={panelTab === 'list'}
            className={panelTab === 'list' ? 'is-active' : ''}
            onClick={() => setPanelTab('list')}
          >
            รายการ ({components.length})
          </button>
        </div>

        {panelTab === 'wire' && (
          <div className="sandbox-tab-body">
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
                  className={`color-dot${wireColor === c.hex ? ' is-selected' : ''}`}
                  style={{ background: c.hex }}
                  onClick={() => setWireColor(c.hex)}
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

        {panelTab === 'list' && (
          <div className="sandbox-tab-body sandbox-wire-list">
            {components.map((c) => (
              <div key={c.id} className="sandbox-wire-item">
                <span className="wire-desc">
                  <strong>{componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId}</strong> ({c.id})
                </span>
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
            ))}
          </div>
        )}
      </aside>
    </>
  )
}
