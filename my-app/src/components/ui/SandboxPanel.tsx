/**
 * SandboxPanel — DIY Free IoT Lab ("เรียกอุปกรณ์ แล้วต่อสายเอง")
 * Workflow:
 * 1. อุปกรณ์ (Summon): Browse illustrated hardware catalog (thumbnail, Thai/EN name, model) & spawn onto 3D bench
 * 2. ต่อสาย (Wire): 3D Click-to-Wire directly on board/part pins + Dropdown wire builder + color picker
 * 3. ทดลอง (Test): Power circuit & toggle wired GPIOs (LOW / HIGH / BLINK / PWM 0-100%)
 * 4. จัดวาง (Arrange): Move, rotate, remove summoned parts + Save/Load custom circuits
 * Real-time Electrical Rules Checking (ERC) monitors every wire for short circuits & faults.
 */

import { useEffect, useMemo, useState } from 'react'
import { componentRegistry } from '../../engine/componentRegistry.ts'
import { ESP32_VARIANTS, type Esp32Variant } from '../../engine/esp32Pinout.ts'
import {
  type SandboxGpioMode,
  evaluateSandboxCircuit,
} from '../../engine/sandboxRuntime.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import {
  LAB_CATALOG,
  LAB_CATEGORY_TABS,
  type LabCategory,
  type LabHardwareItem,
} from './labCatalog.ts'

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

function getSelectablePins(definitionId: string, boardVariant: Esp32Variant) {
  if (definitionId === 'esp32') {
    return ESP32_VARIANTS[boardVariant].pins.map((p) => ({ id: p.id, label: p.label }))
  }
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
  const panelTab = useSandboxStore((s) => s.activeLabTab)
  const setPanelTab = useSandboxStore((s) => s.setActiveLabTab)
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
  const [saveName, setSaveName] = useState('')
  const [category, setCategory] = useState<LabCategory>('all')
  const [query, setQuery] = useState('')
  const [lastAdded, setLastAdded] = useState<{ key: string; name: string; id: string } | null>(null)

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

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase()
    return LAB_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.spec.toLowerCase().includes(q) ||
        item.definitionId.toLowerCase().includes(q)
      )
    })
  }, [category, query])

  const countMatchingItem = (item: LabHardwareItem) =>
    components.filter((c) => {
      if (c.definitionId !== item.definitionId) return false
      if (item.props?.color && c.properties.color !== item.props.color) return false
      if (item.props?.ohms !== undefined && c.properties.ohms !== item.props.ohms) return false
      return true
    }).length

  const fromComp = components.find((c) => c.id === fromCompId) ?? components[0]
  const toComp = components.find((c) => c.id === toCompId) ?? components[components.length - 1] ?? components[0]

  const fromPins = useMemo(
    () => (fromComp ? getSelectablePins(fromComp.definitionId, boardVariant) : []),
    [fromComp, boardVariant],
  )
  const toPins = useMemo(
    () => (toComp ? getSelectablePins(toComp.definitionId, boardVariant) : []),
    [toComp, boardVariant],
  )

  const resolvedFromPin = fromPins.some((p) => p.id === fromPinId) ? fromPinId : (fromPins[0]?.id ?? '')
  const resolvedToPin = toPins.some((p) => p.id === toPinId) ? toPinId : (toPins[0]?.id ?? '')

  if (!sandboxMode) return null

  const faultyWireSet = new Set(electricalCheck.faultyWireIds)
  const addedPartCount = Math.max(0, components.length - 2)

  const handleSummonPart = (item: LabHardwareItem) => {
    const newId = addComponent(item.definitionId, item.props, boardVariant)
    setToCompId(newId)
    setLastAdded({ key: item.key, name: item.name, id: newId })
  }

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
                ? '1) เรียกอุปกรณ์ลงบอร์ด → 2) คลิก 2 ขาบนฉาก 3D เพื่อต่อสายเอง (ตรวจลัดวงจรอัตโนมัติ)'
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

      {/* Left Floating DIY IoT Lab Builder Card ("เรียกอุปกรณ์ แล้วต่อสายเอง") */}
      <aside className="sandbox-builder-card" aria-label="Free IoT Wiring Sandbox">
        <div className="sandbox-card-head">
          <div>
            <strong>⚡ IoT Lab · เรียกอุปกรณ์ & ต่อสายเอง</strong>
            <small>
              {electricalCheck.errorCount > 0
                ? `${electricalCheck.errorCount} จุดอันตราย · ${electricalCheck.warningCount} คำเตือน`
                : `เพิ่มแล้ว ${addedPartCount} ชิ้น · ${wires.length} สาย · ${liveEval?.connectedGpios.length ?? 0} GPIO`}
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
              title="ออกจากโหมด IoT Lab"
              aria-label="Exit IoT Lab mode"
            >
              ×
            </button>
          </div>
        </div>

        {/* Clean DIY Quick Actions (no pre-wired templates or lesson cloning) */}
        <div className="sandbox-quick-actions">
          <button
            type="button"
            onClick={() => {
              enterBlankBench(boardVariant)
              setLastAdded(null)
              dispatchCamera('reset')
            }}
          >
            บอร์ดเปล่า
          </button>
          <button type="button" onClick={() => clearWires(boardVariant)}>
            ล้างสายไฟ
          </button>
          <button
            type="button"
            className={wireClickMode ? 'is-active' : undefined}
            aria-pressed={wireClickMode}
            onClick={() => setWireClickMode(!wireClickMode)}
            title="เปิด/ปิดจุดขาคลิกต่อสายบนฉาก 3D"
          >
            {wireClickMode ? '● จุดขา 3D' : '○ จุดขา 3D'}
          </button>
        </div>

        {/* Pending 3D Pin Banner (always visible across tabs when user clicks a pin in 3D!) */}
        {pendingPin && (
          <div className="sandbox-pending-banner sandbox-pending-sticky">
            <span>
              กำลังลากสายจาก <b>{pendingPin.componentId}.{pendingPin.pinId}</b> → คลิกขาปลายทางบน 3D
            </span>
            <button type="button" onClick={cancelPendingPin}>
              ยกเลิก
            </button>
          </div>
        )}

        {/* 4 Step-Ordered DIY Lab Tabs */}
        <div className="sandbox-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'parts'}
            className={panelTab === 'parts' ? 'is-active' : ''}
            onClick={() => setPanelTab('parts')}
          >
            1. อุปกรณ์{addedPartCount > 0 ? ` (${addedPartCount})` : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'wire'}
            className={panelTab === 'wire' ? 'is-active' : ''}
            onClick={() => setPanelTab('wire')}
          >
            2. ต่อสาย ({wires.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'run'}
            className={panelTab === 'run' ? 'is-active' : ''}
            onClick={() => setPanelTab('run')}
          >
            3. ทดลอง ({liveEval?.connectedGpios.length ?? 0})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'list'}
            className={panelTab === 'list' ? 'is-active' : ''}
            onClick={() => setPanelTab('list')}
          >
            4. จัดวาง
          </button>
        </div>

        {/* TAB 1: SUMMON ILLUSTRATED COMPONENTS */}
        {panelTab === 'parts' && (
          <div className="sandbox-tab-body sandbox-catalog-tab">
            {lastAdded && (
              <div className="sandbox-summoned-banner">
                <span>
                  ✓ เรียก <b>{lastAdded.name}</b> ลงบอร์ดแล้ว
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setWireClickMode(true)
                    setPanelTab('wire')
                  }}
                >
                  ต่อสายเลย →
                </button>
              </div>
            )}

            <input
              type="search"
              className="lab-search-input sandbox-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาอุปกรณ์ หรือ รุ่น (LED, SG90, OLED)..."
              aria-label="ค้นหาอุปกรณ์ IoT"
            />

            <div className="lab-cat-pills sandbox-cat-pills" role="tablist" aria-label="หมวดหมู่อุปกรณ์ IoT">
              {LAB_CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={category === tab.id}
                  className={category === tab.id ? 'is-active' : undefined}
                  onClick={() => setCategory(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <ul className="sandbox-catalog-list">
              {filteredCatalog.map((item) => {
                const onBenchCount = countMatchingItem(item)
                const justAdded = lastAdded?.key === item.key
                return (
                  <li key={item.key} className="lab-part-card sandbox-part-card">
                    <img
                      className="lab-part-img sandbox-part-img"
                      src={item.thumbSvg}
                      alt={`${item.name} (${item.model})`}
                      width={42}
                      height={42}
                      loading="lazy"
                    />
                    <div className="lab-part-meta">
                      <strong className="lab-part-name">{item.name}</strong>
                      <div className="lab-part-model-row">
                        <span className="lab-model-badge">{item.model}</span>
                        <small className="lab-part-spec">{item.spec}</small>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`lab-summon-btn sandbox-summon-btn${justAdded ? ' is-added' : ''}`}
                      onClick={() => handleSummonPart(item)}
                      title={`เรียก ${item.name} (${item.model}) ลงบนบอร์ด 3D`}
                    >
                      {justAdded ? '✓ เพิ่ม' : '+ เรียก'}
                      {onBenchCount > 0 && <em className="lab-count-pill">×{onBenchCount}</em>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {/* TAB 2: WIRE YOURSELF (3D Click-to-Wire + Dropdown Builder) */}
        {panelTab === 'wire' && (
          <div className="sandbox-tab-body">
            <button
              type="button"
              className={`sandbox-clickwire-toggle${wireClickMode ? ' is-on' : ''}`}
              aria-pressed={wireClickMode}
              onClick={() => setWireClickMode(!wireClickMode)}
            >
              <span>{wireClickMode ? '🎯 คลิกต่อสายบนฉาก 3D: เปิดอยู่' : '🎯 เปิดโหมดคลิกขาบนฉาก 3D'}</span>
              <small>{wireClickMode ? 'คลิกขาต้นทาง → ขาปลายทางบน 3D เพื่อต่อสายเอง' : 'คลิกเพื่อแสดงจุดขาบนบอร์ดและอุปกรณ์'}</small>
            </button>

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
                ยังไม่มีขา GPIO ที่ต่อสายไว้ — ไปที่แท็บ <b>1. อุปกรณ์</b> เพื่อเรียก LED/ตัวต้านทาน แล้วต่อสายจากขา GPIO (เช่น 18, 19, 21) ในแท็บ <b>2. ต่อสาย</b> ได้เลย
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
