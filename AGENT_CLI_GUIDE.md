# คู่มือใช้งาน Agent CLI & MCP แบบง่ายที่สุด (Learn ESP32)

เชื่อมต่อ **Agent CLI** (Antigravity CLI, Claude Code, Codex CLI, OpenCode หรือเทอร์มินัลทั่วไป) เข้ามาวางอุปกรณ์ ต่อสาย ตรวจความปลอดภัยวงจร (ERC) และสั่งเปิดไฟบนหน้าเว็บ **Learn ESP32 3D** ได้สดๆ ใน **3 ขั้นตอน**

---

## เริ่มใช้งานใน 3 ขั้นตอน (ไม่เกิน 30 วินาที)

### ขั้นตอนที่ 1 — เปิดเว็บ Learn ESP32
```bash
pnpm dev
```
เปิดเบราว์เซอร์ไปที่ `http://localhost:5173` (ระบบ Agent Bridge ที่ `/__agent` จะทำงานให้อัตโนมัติทันที ไม่ต้องรันเซิร์ฟเวอร์เพิ่ม)

### ขั้นตอนที่ 2 — เช็กว่าเชื่อมต่อแล้ว
```bash
pnpm lab status
```
ถ้าเห็น `Tabs: 1 connected` แปลว่าพร้อมสั่งงานแล้ว!

### ขั้นตอนที่ 3 — สั่งต่อวงจรทันที!

**วิธี A: ลองโหลดวงจรสำเร็จรูปใน 1 บรรทัด**
```bash
pnpm lab template traffic-light
pnpm lab run
```

**วิธี B: สั่งต่อวงจรเองทั้งชุดในคำสั่งเดียว (เร็วและประหยัด Token ที่สุดสำหรับ AI Agent)**
```bash
pnpm lab apply - <<'JSON'
{
  "reset": true,
  "parts": [
    { "ref": "r1", "type": "resistor", "props": { "ohms": 220 } },
    { "ref": "led1", "key": "led-red" }
  ],
  "wires": [
    ["esp32-1:18", "r1:a"],
    ["r1:b", "led1:anode"],
    ["led1:cathode", "esp32-1:GND"]
  ],
  "gpio": { "18": "BLINK" },
  "run": true
}
JSON
```
หน้าเว็บ 3D จะสลับเข้าโหมด IoT Lab วางตัวต้านทาน 220Ω + LED สีแดง ต่อสาย 3 เส้น ตรวจ ERC เปิดไฟกระพริบ และสร้างโค้ด Arduino C++ ให้อัตโนมัติทันที!

---

## วิธีสั่งให้ AI Agent CLI ใช้งานแทนเรา (ง่ายที่สุด!)

### แบบที่ 1: ไม่ต้องตั้งค่าอะไรเลย — แค่พิมพ์สั่ง Agent CLI ตรงๆ
เปิด Agent CLI ในโฟลเดอร์โปรเจกต์นี้แล้วสั่งเป็นภาษาไทยหรืออังกฤษได้เลย เช่น:
> *"ช่วยใช้คำสั่ง `pnpm lab` ต่อวงจรไฟ LED สีแดงกับสีเขียวผ่านตัวต้านทาน 220Ω เข้าขา GPIO 18 และ 19 ให้หน่อย แล้วเช็ก ERC และเปิดไฟกระพริบ"*

### แบบที่ 2: เชื่อมผ่าน MCP Server (ตั้งค่าครั้งเดียว ใช้เป็น Tool ได้ตลอด)
ก๊อปบล็อกนี้ไปใส่ในไฟล์ตั้งค่า MCP ของ **Antigravity CLI / Claude Code / Codex / OpenCode** (หรือกดปุ่ม **📋 Copy MCP Config** ในหน้า **Settings** ของแอป):

```json
{
  "mcpServers": {
    "learn-esp32": {
      "command": "node",
      "args": ["my-app/agent-bridge/mcp-server.mjs"]
    }
  }
}
```
> หมายเหตุ: หากเปิด Agent CLI จากโฟลเดอร์อื่น ให้ใส่ Path เต็มของไฟล์ `my-app/agent-bridge/mcp-server.mjs`

---

## สรุปคำสั่งที่ใช้บ่อย (Cheat Sheet)

| คำสั่ง | ทำอะไร |
| --- | --- |
| `pnpm lab status` | เช็กว่าหน้าเว็บเชื่อมต่อ Bridge อยู่หรือไม่ |
| `pnpm lab catalog [คำค้น]` | ดูรายชื่ออุปกรณ์ 50 รุ่น พร้อมชื่อขา Pin ทั้งหมด |
| `pnpm lab pins <ชื่อชิ้น>` | ดูรายชื่อขาที่ถูกต้อง (เช่น `esp32-1`, `mpu6050`, `breadboard`) |
| `pnpm lab state --sketch` | ดูสถานะวงจร, ผลตรวจ ERC และโค้ด Arduino ปัจจุบัน |
| `pnpm lab apply <ไฟล์.json \| ->` | วางของ + ต่อสาย + คุม GPIO + เปิดไฟ ในคำสั่งเดียว |
| `pnpm lab add led-red` | เรียกอุปกรณ์ทีละชิ้น |
| `pnpm lab wire esp32-1:18 led-1:anode` | ต่อสายทีละเส้น (ใส่สีอัตโนมัติ + เช็กไฟช็อตทันที) |
| `pnpm lab gpio 18 PWM 75` | สั่งขา GPIO (`LOW` / `HIGH` / `BLINK` / `PWM 0..100`) |
| `pnpm lab run` / `pnpm lab stop` | เปิด / ปิดการจ่ายไฟทดลอง |
| `pnpm lab erc` | ตรวจความปลอดภัยวงจร (ไฟช็อต, 5V เกิน, ขั้วกลับ, I2C ชน) |
| `pnpm lab sketch` | พิมพ์โค้ด Arduino C++ ที่สร้างจากวงจรปัจจุบัน |
| `pnpm lab lessons` / `pnpm lab lesson genu-flex-v1` | ดูรายชื่อและสลับเปิดบทเรียนทั้ง 23 บทเรียน (บทที่ 23 คือ `genu-flex-v1`) |

> **ชุด GENU-Flex V1 IoT (ใหม่)**: เรียกอุปกรณ์ใหม่ด้วย alias สั้นๆ ผ่าน `pnpm lab add` / `lab_add_part` ได้แก่ `lipo` (`lipo-battery-3v7`), `vbat` หรือ `divider` (`vbat-divider-module`), `estop` หรือ `emergency` (`emergency-release-switch`), `hall` หรือ `detent` (`hall-detent-sensor`) และ `i2chub` หรือ `hub` (`i2c-hub-4ch`) — โหลดชุดครบเครื่องด้วย `pnpm lab apply` / `lab_load_template` พร้อมเทมเพลต `genuflex-v1-iot` (ผ่าน ERC 0 ข้อผิดพลาดทั้ง `esp32-wroom-32` และ `esp32-c3`)
>
> **ความปลอดภัยแบตเตอรี่**: ห้ามต่อ Li-Po 4.2V เข้า `3V3` / GPIO โดยตรง ต้องผ่าน VBAT divider หรือ TP4056 + buck-boost 3.3V เท่านั้น

> **บทเรียนที่ 23 — `genu-flex-v1` (สวมใส่จริง 3D)**: เปิดด้วย `pnpm lab lesson genu-flex-v1` หรือ URL `#genu-flex-v1` ระบบจะสลับบอร์ดเป็น `esp32-c3` และเปิดท่าสวมใส่ `standing` ให้อัตโนมัติ พร้อม 3 ท่า (`standing` / `seated` / `xray`), สลับขาซ้าย-ขวา, คลิกอุปกรณ์สวมใส่ได้ 13 จุด, และใช้ข้อมูล Notion V1 ชุดเดียวกับบทที่ 22

> เติม `--json` หลัง `pnpm lab` (เช่น `pnpm lab --json state`) เมื่อต้องการผลลัพธ์แบบ JSON ล้วนสำหรับสคริปต์หรือ AI Agent

---

## ตัวอย่างวงจรสำเร็จรูป (Copy ไปรันได้เลย)

### 1. Servo Motor หมุนด้วย PWM (GPIO 18)
```bash
pnpm lab apply - <<'JSON'
{
  "reset": true,
  "parts": [{ "ref": "s1", "type": "servo" }],
  "wires": [
    ["esp32-1:3V3", "s1:vcc"],
    ["esp32-1:GND", "s1:gnd"],
    ["esp32-1:18", "s1:sig"]
  ],
  "gpio": { "18": "PWM" },
  "pwm": { "18": 75 },
  "run": true
}
JSON
```

### 2. GENU-Flex Dual MPU6050 I2C (0x68 + 0x69)
```bash
pnpm lab template genuflex-lab
pnpm lab erc
```

---

## แก้ปัญหาเบื้องต้น
- **ขึ้น `No Learn ESP32 browser tab is connected`**: เปิด `http://localhost:5173` ในเบราว์เซอร์ แล้วเช็กใน **Settings → 🤖 Agent CLI & MCP Bridge** ว่าสวิตช์เป็น **เปิดรับคำสั่ง**
- **รันเว็บคนละพอร์ต**: ระบุพอร์ตด้วย `--url http://127.0.0.1:5174` หรือตั้งค่า `ESP32_LAB_URL=http://127.0.0.1:5174`
- **ความปลอดภัย**: Bridge เปิดรับเฉพาะ `127.0.0.1` (เครื่องตัวเองเท่านั้น) และปิดรับคำสั่งได้ทันทีจากหน้า **Settings**
