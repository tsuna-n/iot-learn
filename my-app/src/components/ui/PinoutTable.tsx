/**
 * PinoutTable — Exact Pinout table matching https://learn-esp32.vercel.app/
 * with live GPIO telemetry and ESP32 vs ESP32-C3 hardware variant capability validation.
 */

import { useMemo } from 'react'
import { getRefLesson } from '../../data/referenceLessons.ts'
import { SMARTGRIP_TH_PINOUT } from '../../data/smartGripData.ts'
import { GENUFLEX_TH_PINOUT } from '../../data/genuFlexData.ts'
import { GENUFLEX_V1_TH_PINOUT } from '../../data/genuFlexV1Data.ts'
import { validateCircuit } from '../../engine/circuitGraph.ts'
import { ESP32_VARIANTS } from '../../engine/esp32Pinout.ts'
import type { LessonSceneConfig } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { renderRichText } from './RichText.tsx'
import { t } from './i18n.ts'

export function PinoutTable({ scene }: { scene: LessonSceneConfig }) {
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const running = useSimulatorStore((s) => s.running)
  const language = useSimulatorStore((s) => s.language)

  const refLesson = useMemo(() => getRefLesson(scene.lessonId), [scene.lessonId])
  const effectiveVariant = scene.targetBoard ?? boardVariant
  const isSmartGrip = scene.lessonId === 'smartgrip'
  const isGenuFlex = scene.lessonId === 'genu-flex'
  const isGenuFlexV1 = scene.lessonId === 'genu-flex-v1'

  const report = useMemo(
    () => validateCircuit(scene.components, scene.wires, scene.pinout, effectiveVariant, Boolean(scene.requiresWifi)),
    [scene, effectiveVariant],
  )

  const variantSpec = ESP32_VARIANTS[effectiveVariant]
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

  const rows =
    isSmartGrip && language === 'th'
      ? SMARTGRIP_TH_PINOUT
      : isGenuFlex && language === 'th'
        ? GENUFLEX_TH_PINOUT
        : isGenuFlexV1 && language === 'th'
          ? GENUFLEX_V1_TH_PINOUT
          : refLesson.pinout

  return (
    <div className="pinout-panel">
      <h2>{t(language, 'Pinout')}</h2>
      <p className="sub">
        {isSmartGrip
          ? language === 'th'
            ? 'ผังขาต่อสายสำหรับ ESP32-C3 Super Mini (16 ขา) ของ SmartGrip'
            : 'Verified ESP32-C3 Super Mini (16-pin) hardware wiring map.'
          : isGenuFlex
            ? language === 'th'
              ? 'ผังขาต่อสาย GENU-Flex บน ESP32-C3 Super Mini (I2C: GPIO4/5 · ปุ่ม: GPIO3 · LED: GPIO6 · แบต: GPIO0)'
              : 'GENU-Flex ESP32-C3 Super Mini wiring map (I2C GPIO4/5 · 0x68/0x69/0x36/0x3C · GPIO3/6/0).'
            : isGenuFlexV1
              ? language === 'th'
                ? 'ผังขา GENU-Flex V1 สวมใส่จริงบน ESP32-C3 (I2C Hub GPIO4/5 · VBAT GPIO0 · E-Release GPIO2 · Hall GPIO3 · Calib GPIO10 · LED GPIO6)'
                : 'GENU-Flex V1 Wearable ESP32-C3 map (I2C Hub GPIO4/5 · VBAT GPIO0 · E-Release GPIO2 · Hall GPIO3 · Calib GPIO10 · LED GPIO6).'
              : refLesson.refId === 'board'
              ? 'How the ESP32’s headers are grouped.'
              : t(language, 'How this circuit is wired.')}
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
            <th>{language === 'th' ? 'ขา' : 'Pin'}</th>
            <th>{language === 'th' ? 'เชื่อมต่อกับ' : 'Connects to'}</th>
            <th>{language === 'th' ? 'หน้าที่การทำงาน' : 'What it does'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([pin, connectsTo, whatItDoes, dotColor], idx) => {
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
                      {livePin.analogRaw !== undefined ? `${livePin.analogRaw}` : `${livePin.voltage.toFixed(1)}V`}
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
