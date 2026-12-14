/**
 * LabGuidePanel — Tab 5 ("5. คู่มือ") inside Free IoT Lab
 * Clear step-by-step guide covering summoning parts, 3D move/elevation,
 * 3D click-to-wire, real-time ERC safety checks, and live GPIO experiments.
 */

import type { LabPanelTab } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

export function LabGuidePanel({
  onJumpTab,
}: {
  onJumpTab: (tab: LabPanelTab) => void
}) {
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)
  return (
    <div className="sandbox-tab-body lab-guide-panel" role="tabpanel">
      <div className="lab-guide-hero">
        <strong>📖 คู่มือใช้งาน Free ESP32 IoT Lab</strong>
        <p>
          ทดลองต่อวงจร ESP32 แบบ 3 มิติได้อิสระ 50 รุ่นอุปกรณ์ (รวม SmartGrip &amp; GENU-Flex V1 IoT) พร้อมตรวจความปลอดภัยวงจร (ERC) แบบเรียลไทม์
        </p>
      </div>

      <section className="lab-guide-card">
        <h4>1. ขั้นตอนเริ่มต้นต่อวงจร 3 มิติ</h4>
        <ol className="lab-guide-steps">
          <li>
            <b>แท็บ 1. อุปกรณ์:</b> คลิก <code>+ เรียก</code> เพื่อวางอุปกรณ์ (LED, ตัวต้านทาน, เซ็นเซอร์, OLED, MPU6050, AS5600, FSR402, MOSFET) หรือเลือก <b>ชุดฝึกมือใหม่</b> ที่มี Checklist ตรวจทีละสาย
          </li>
          <li>
            <b>โหมดย้ายอุปกรณ์ (✋):</b> กด <code>✋ ย้ายอุปกรณ์</code> ด้านล่างจอเพื่อลากอุปกรณ์บน 3D ได้อิสระ (LED / ตัวต้านทาน / C จะดูดลงรู Breadboard 310 รูอัตโนมัติ) หรือใช้ปุ่ม <code>← → ↑ ↓</code> และ <code>▲ ▼</code> ยกสูง-ต่ำแนวตั้งในแท็บ <b>4. ย้าย/เก็บ</b>
          </li>
          <li>
            <b>แท็บ 2. ต่อสาย (🔌):</b> คลิกขาต้นทางบนฉาก 3D → ลากเมาส์ไปคลิกขาปลายทาง (หรือเลือกจากเมนู Dropdown) และดับเบิลคลิกที่สายไฟเพื่อถอดออกได้ทันที
          </li>
          <li>
            <b>แท็บ 3. ทดลอง:</b> กด <code>▶ จ่ายไฟและทดลองวงจร</code> เพื่อควบคุมแต่ละขา GPIO แบบ <code>HIGH / LOW / BLINK / PWM</code> และดูโค้ด Arduino C++ ที่สร้างอัตโนมัติ
          </li>
          <li>
            <b>ชุด GENU-Flex V1 IoT:</b> โหลดเทมเพลต <code>genuflex-v1-iot</code> ที่ให้ครบทั้ง Li-Po (<code>lipo-battery-3v7</code>), โมดูล VBAT divider (<code>vbat-divider-module</code>), สวิตช์ปลดฉุกเฉิน (<code>emergency-release-switch</code>), เซ็นเซอร์ Hall detent (<code>hall-detent-sensor</code>) และฮับ I2C 4 ช่อง (<code>i2c-hub-4ch</code>) — ห้ามต่อ Li-Po 4.2V เข้า <code>3V3</code> / GPIO โดยตรง ให้ผ่าน VBAT divider หรือ TP4056 + buck-boost 3.3V เท่านั้น
          </li>
        </ol>
      </section>

      <section className="lab-guide-card">
        <h4>2. ระบบตรวจความปลอดภัยวงจรอัตโนมัติ (ERC)</h4>
        <table className="lab-guide-table">
          <thead>
            <tr>
              <th>การตรวจเช็ค</th>
              <th>คำอธิบาย</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b>ไฟช็อต (Short Circuit)</b></td>
              <td>เตือนทันทีหากต่อ <code>3V3 / 5V</code> เข้า <code>GND</code> โดยตรงหรือผ่านราง Breadboard</td>
            </tr>
            <tr>
              <td><b>แรงดันเกิน (5V → 3.3V)</b></td>
              <td>ป้องกันการจ่าย <code>5V VIN</code> เข้าขา GPIO หรือโมดูล 3.3V (เช่น OLED, MPU6050, AS5600)</td>
            </tr>
            <tr>
              <td><b>ขั้วกลับด้าน &amp; ตัวต้านทาน</b></td>
              <td>ตรวจขั้ว LED / คาปาซิเตอร์อิเล็กโทรไลต์ และเตือนหากต่อ LED โดยไม่มีตัวต้านทานจำกัดกระแส</td>
            </tr>
            <tr>
              <td><b>I2C Address ชนกัน</b></td>
              <td>เตือนหากต่อ <b>MPU6050 2 ตัว</b> แล้วไม่ได้ต่อขา <code>AD0</code> ตัวที่ 2 เข้า <code>3.3V</code> (0x69)</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="lab-guide-card">
        <h4>3. คีย์ลัด &amp; การบันทึกวงจร</h4>
        <div className="lab-guide-cmd-list">
          <div>
            <code>คลิกขา 1 → คลิกขา 2</code>
            <span>ต่อสายจัมเปอร์บน 3D โดยตรง (กด <code>Esc</code> เพื่อยกเลิกสายที่กำลังลาก)</span>
          </div>
          <div>
            <code>ดับเบิลคลิกที่สายไฟ</code>
            <span>ถอดสายจัมเปอร์เส้นนั้นออกทันที</span>
          </div>
          <div>
            <code>↩ Undo · บันทึกวงจร (แท็บ 4)</code>
            <span>ย้อนกลับขั้นตอนก่อนหน้า หรือตั้งชื่อเพื่อบันทึก/โหลดวงจรไว้ใช้ภายหลัง</span>
          </div>
        </div>
        <div className="lab-guide-quick-row">
          <button type="button" className="lab-guide-try-btn" onClick={() => onJumpTab('parts')}>
            1. เลือกอุปกรณ์ →
          </button>
          <button type="button" className="lab-guide-secondary-btn" onClick={() => onJumpTab('wire')}>
            2. ไปต่อสาย →
          </button>
        </div>
      </section>

      <section className="lab-guide-card">
        <h4>4. เชื่อมต่อ Agent CLI &amp; MCP (3 ขั้นตอนง่ายสุด)</h4>
        <ol className="lab-guide-steps">
          <li>
            เปิดเว็บด้วย <code>pnpm dev</code> (Bridge ทำงานให้อัตโนมัติทันที)
          </li>
          <li>
            เช็กการเชื่อมต่อด้วย <code>pnpm lab status</code>
          </li>
          <li>
            สั่งต่อวงจรทันทีด้วย <code>pnpm lab template traffic-light</code> หรือ <code>pnpm lab apply circuit.json</code> (หรือกด <b>Copy MCP Config</b> ไปวางใน Antigravity / Claude Code / Codex / OpenCode)
          </li>
        </ol>
        <div className="lab-guide-quick-row">
          <button
            type="button"
            className="lab-guide-secondary-btn"
            onClick={() => setActiveDrawer('settings')}
          >
            🤖 เปิดแผงตั้งค่า &amp; Copy MCP Config →
          </button>
        </div>
      </section>
    </div>
  )
}
