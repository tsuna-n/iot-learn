/**
 * PinoutTable — Exact Pinout table matching https://learn-esp32.vercel.app/
 * with live GPIO telemetry and ESP32 vs ESP32-C3 hardware variant capability validation.
 */

import { useMemo } from 'react'
import { getRefLesson } from '../../data/referenceLessons.ts'
import { validateCircuit } from '../../engine/circuitGraph.ts'
import { ESP32_VARIANTS } from '../../engine/esp32Pinout.ts'
import type { LessonSceneConfig } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { renderRichText } from './RichText.tsx'

export function PinoutTable({ scene }: { scene: LessonSceneConfig }) {
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const running = useSimulatorStore((s) => s.running)

  const refLesson = useMemo(() => getRefLesson(scene.lessonId), [scene.lessonId])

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
      <h2>Pinout</h2>
      <p className="sub">
        {refLesson.refId === 'board'
          ? 'How the ESP32’s headers are grouped.'
          : 'How this circuit is wired.'}
      </p>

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

      <table className="pin-table">
        <thead>
          <tr>
            <th>Pin</th>
            <th>Connects to</th>
            <th>What it does</th>
          </tr>
        </thead>
        <tbody>
          {refLesson.pinout.map(([pin, connectsTo, whatItDoes, dotColor], idx) => {
            const firstToken = pin.match(/\b(?:3V3|GND|\d+)\b/i)?.[0]
            const livePin = firstToken
              ? snapshot.gpioStates[firstToken.toUpperCase()] ?? snapshot.gpioStates[firstToken]
              : undefined

            return (
              <tr key={`${pin}-${idx}`}>
                <td>
                  <span className="wire-dot" style={{ ['--c' as string]: dotColor }} />
                  <code>{pin}</code>
                  {running && livePin && (
                    <span className={`pin-live-pill${livePin.high ? ' is-high' : ''}`}>
                      {livePin.voltage.toFixed(1)}V
                    </span>
                  )}
                </td>
                <td>{renderRichText(connectsTo)}</td>
                <td>{renderRichText(whatItDoes)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
