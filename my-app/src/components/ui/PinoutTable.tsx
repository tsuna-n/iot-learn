/**
 * PinoutTable — Synchronized with 3D selection, live GPIO telemetry,
 * and ESP32 vs ESP32-C3 hardware variant capability validation.
 */

import { useMemo } from 'react'
import { validateCircuit } from '../../engine/circuitGraph.ts'
import { ESP32_VARIANTS } from '../../engine/esp32Pinout.ts'
import type { LessonSceneConfig } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

export function PinoutTable({ scene }: { scene: LessonSceneConfig }) {
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const selectedId = useSimulatorStore((s) => s.selectedComponentId)
  const setSelected = useSimulatorStore((s) => s.setSelectedComponent)

  const report = useMemo(
    () => validateCircuit(scene.components, scene.wires, scene.pinout, boardVariant, Boolean(scene.requiresWifi)),
    [scene, boardVariant],
  )

  const variantSpec = ESP32_VARIANTS[boardVariant]
  const boardWarnings: string[] = []
  if (scene.requiresBluetoothClassic && !variantSpec.hasBluetoothClassic) {
    boardWarnings.push(`${variantSpec.name} only supports BLE 5.0 (no Bluetooth Classic SPP).`)
  }
  if (scene.requiresTouch && !variantSpec.hasTouch) {
    boardWarnings.push(`${variantSpec.name} lacks hardware capacitive touch pins.`)
  }
  for (const check of report.pinChecks) {
    if (!check.valid) boardWarnings.push(check.message)
  }

  return (
    <div className="pinout-panel">
      <div className="pinout-intro">
        <p>How this circuit is wired on <strong>{variantSpec.name}</strong>.</p>
      </div>

      {boardWarnings.length > 0 && (
        <div className="variant-alert" role="status">
          <strong>Board Variant Check ({variantSpec.name})</strong>
          <ul>
            {boardWarnings.slice(0, 4).map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      <table className="pinout-table">
        <thead>
          <tr>
            <th>PIN</th>
            <th>CONNECTS TO</th>
            <th>WHAT IT DOES</th>
          </tr>
        </thead>
        <tbody>
          {scene.pinout.map((row) => {
            const isSelected = Boolean(row.componentId && row.componentId === selectedId)
            const firstToken = row.pin.match(/\b(?:3V3|GND|\d+)\b/i)?.[0]
            const livePin = firstToken ? snapshot.gpioStates[firstToken.toUpperCase()] ?? snapshot.gpioStates[firstToken] : undefined

            return (
              <tr
                key={row.pin}
                className={isSelected ? 'is-highlighted' : undefined}
                onClick={() => {
                  if (row.componentId) setSelected(row.componentId)
                }}
              >
                <td className="pin-cell">
                  <span className="pin-dot" style={{ background: row.dotColor }} />
                  <code>{row.pin}</code>
                  {livePin && (
                    <span className={`pin-live-pill${livePin.high ? ' is-high' : ''}`}>
                      {livePin.voltage.toFixed(1)}V
                    </span>
                  )}
                </td>
                <td className="connects-cell">{row.connectsTo}</td>
                <td className="desc-cell">{row.whatItDoes}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
