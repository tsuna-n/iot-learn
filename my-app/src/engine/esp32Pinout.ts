/**
 * ESP32 Hardware Pinout & GPIO Capability Validator
 * Accurately distinguishes Classic ESP32-WROOM-32 DevKit vs ESP32-C3 DevKitM-1.
 */

export type Esp32Variant = 'esp32-wroom-32' | 'esp32-c3'

export type PinCapability =
  | 'digital-in'
  | 'digital-out'
  | 'pwm'
  | 'adc1'
  | 'adc2'
  | 'touch'
  | 'dac'
  | 'i2c'
  | 'spi'
  | 'uart'
  | 'input-pullup'
  | 'power'
  | 'ground'

export interface Esp32PinSpec {
  id: string
  gpio?: number
  label: string
  side: 'left' | 'right'
  row: number
  capabilities: PinCapability[]
  inputOnly?: boolean
  strapping?: boolean
  notes: string
}

export interface BoardVariantSpec {
  id: Esp32Variant
  name: string
  architecture: string
  clockMhz: number
  voltage: string
  hasWifi: boolean
  hasBluetoothClassic: boolean
  hasBle: boolean
  hasTouch: boolean
  hasDac: boolean
  onboardLedPin: number
  pins: Esp32PinSpec[]
}

const classicLeftRows: Array<Omit<Esp32PinSpec, 'side' | 'row'>> = [
  { id: 'EN', label: 'EN', capabilities: ['digital-in'], notes: 'Chip enable / reset (active LOW)' },
  { id: '36', gpio: 36, label: 'VP / 36', capabilities: ['digital-in', 'adc1'], inputOnly: true, notes: 'Input only, ADC1_CH0 (no internal pull-up)' },
  { id: '39', gpio: 39, label: 'VN / 39', capabilities: ['digital-in', 'adc1'], inputOnly: true, notes: 'Input only, ADC1_CH3 (no internal pull-up)' },
  { id: '34', gpio: 34, label: 'GPIO 34', capabilities: ['digital-in', 'adc1'], inputOnly: true, notes: 'Input only, ADC1_CH6 (safe with Wi-Fi)' },
  { id: '35', gpio: 35, label: 'GPIO 35', capabilities: ['digital-in', 'adc1'], inputOnly: true, notes: 'Input only, ADC1_CH7 (safe with Wi-Fi)' },
  { id: '32', gpio: 32, label: 'GPIO 32', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc1', 'touch', 'input-pullup'], notes: 'ADC1_CH4, Touch9 (T9)' },
  { id: '33', gpio: 33, label: 'GPIO 33', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc1', 'touch', 'input-pullup'], notes: 'ADC1_CH5, Touch8 (T8)' },
  { id: '25', gpio: 25, label: 'GPIO 25', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'dac', 'input-pullup'], notes: 'DAC1, ADC2_CH8' },
  { id: '26', gpio: 26, label: 'GPIO 26', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'dac', 'input-pullup'], notes: 'DAC2, ADC2_CH9' },
  { id: '27', gpio: 27, label: 'GPIO 27', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'touch', 'input-pullup'], notes: 'ADC2_CH7, Touch7 (T7)' },
  { id: '14', gpio: 14, label: 'GPIO 14', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'touch', 'spi', 'input-pullup'], notes: 'HSPI CLK, Touch6 (T6)' },
  { id: '12', gpio: 12, label: 'GPIO 12', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'touch', 'spi', 'input-pullup'], strapping: true, notes: 'Strapping pin (boot fails if pulled HIGH), Touch5' },
  { id: '13', gpio: 13, label: 'GPIO 13', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'touch', 'spi', 'input-pullup'], notes: 'HSPI MOSI, Touch4 (T4)' },
  { id: 'GND_L', label: 'GND', capabilities: ['ground'], notes: 'Ground reference (0 V)' },
  { id: 'VIN', label: 'VIN (5V)', capabilities: ['power'], notes: '5 V USB power bus (not regulated 3.3 V)' },
]

const classicRightRows: Array<Omit<Esp32PinSpec, 'side' | 'row'>> = [
  { id: '23', gpio: 23, label: 'GPIO 23', capabilities: ['digital-in', 'digital-out', 'pwm', 'spi', 'input-pullup'], notes: 'VSPI MOSI, general I/O' },
  { id: '22', gpio: 22, label: 'GPIO 22', capabilities: ['digital-in', 'digital-out', 'pwm', 'i2c', 'input-pullup'], notes: 'Default I2C SCL' },
  { id: '1', gpio: 1, label: 'TX0 / 1', capabilities: ['digital-in', 'digital-out', 'uart'], notes: 'UART0 TX (USB serial debug)' },
  { id: '3', gpio: 3, label: 'RX0 / 3', capabilities: ['digital-in', 'digital-out', 'uart'], notes: 'UART0 RX (USB serial debug)' },
  { id: '21', gpio: 21, label: 'GPIO 21', capabilities: ['digital-in', 'digital-out', 'pwm', 'i2c', 'input-pullup'], notes: 'Default I2C SDA' },
  { id: '19', gpio: 19, label: 'GPIO 19', capabilities: ['digital-in', 'digital-out', 'pwm', 'spi', 'input-pullup'], notes: 'VSPI MISO, general I/O' },
  { id: '18', gpio: 18, label: 'GPIO 18', capabilities: ['digital-in', 'digital-out', 'pwm', 'spi', 'input-pullup'], notes: 'VSPI SCK, general I/O' },
  { id: '5', gpio: 5, label: 'GPIO 5', capabilities: ['digital-in', 'digital-out', 'pwm', 'spi', 'input-pullup'], strapping: true, notes: 'VSPI CS0, strapping pin' },
  { id: '17', gpio: 17, label: 'GPIO 17', capabilities: ['digital-in', 'digital-out', 'pwm', 'uart', 'input-pullup'], notes: 'UART2 TX' },
  { id: '16', gpio: 16, label: 'GPIO 16', capabilities: ['digital-in', 'digital-out', 'pwm', 'uart', 'input-pullup'], notes: 'UART2 RX' },
  { id: '4', gpio: 4, label: 'GPIO 4', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'touch', 'input-pullup'], notes: 'ADC2_CH0, Touch0 (T0)' },
  { id: '0', gpio: 0, label: 'GPIO 0', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'touch', 'input-pullup'], strapping: true, notes: 'BOOT button (strapping pin)' },
  { id: '2', gpio: 2, label: 'GPIO 2', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'touch', 'input-pullup'], strapping: true, notes: 'On-board blue LED, Touch2 (T2)' },
  { id: '15', gpio: 15, label: 'GPIO 15', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'touch', 'input-pullup'], strapping: true, notes: 'Strapping pin, Touch3 (T3)' },
  { id: '3V3', label: '3V3', capabilities: ['power'], notes: '3.3 V regulated output from AMS1117' },
]

const c3LeftRows: Array<Omit<Esp32PinSpec, 'side' | 'row'>> = [
  { id: '3V3', label: '3V3', capabilities: ['power'], notes: '3.3 V regulated output' },
  { id: 'EN', label: 'EN', capabilities: ['digital-in'], notes: 'Chip enable / reset' },
  { id: '0', gpio: 0, label: 'GPIO 0', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc1', 'input-pullup'], notes: 'ADC1_CH0' },
  { id: '1', gpio: 1, label: 'GPIO 1', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc1', 'input-pullup'], notes: 'ADC1_CH1' },
  { id: '2', gpio: 2, label: 'GPIO 2', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc1', 'input-pullup'], strapping: true, notes: 'ADC1_CH2, strapping pin' },
  { id: '3', gpio: 3, label: 'GPIO 3', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc1', 'input-pullup'], notes: 'ADC1_CH3' },
  { id: '4', gpio: 4, label: 'GPIO 4', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc1', 'i2c', 'spi', 'input-pullup'], notes: 'ADC1_CH4, I2C SDA (matrix), SPI' },
  { id: '5', gpio: 5, label: 'GPIO 5', capabilities: ['digital-in', 'digital-out', 'pwm', 'adc2', 'i2c', 'spi', 'input-pullup'], notes: 'ADC2_CH0, I2C SCL (matrix), SPI' },
  { id: '6', gpio: 6, label: 'GPIO 6', capabilities: ['digital-in', 'digital-out', 'pwm', 'spi', 'input-pullup'], notes: 'General I/O, SPI' },
  { id: '7', gpio: 7, label: 'GPIO 7', capabilities: ['digital-in', 'digital-out', 'pwm', 'spi', 'input-pullup'], notes: 'General I/O, SPI' },
  { id: 'GND_L', label: 'GND', capabilities: ['ground'], notes: 'Ground (0 V)' },
]

const c3RightRows: Array<Omit<Esp32PinSpec, 'side' | 'row'>> = [
  { id: 'VIN', label: '5V', capabilities: ['power'], notes: '5 V USB power' },
  { id: '8', gpio: 8, label: 'GPIO 8', capabilities: ['digital-in', 'digital-out', 'pwm', 'i2c', 'input-pullup'], strapping: true, notes: 'Onboard RGB/LED, I2C SDA' },
  { id: '9', gpio: 9, label: 'GPIO 9', capabilities: ['digital-in', 'digital-out', 'pwm', 'i2c', 'input-pullup'], strapping: true, notes: 'BOOT button, I2C SCL' },
  { id: '10', gpio: 10, label: 'GPIO 10', capabilities: ['digital-in', 'digital-out', 'pwm', 'input-pullup'], notes: 'General I/O' },
  { id: '18', gpio: 18, label: 'GPIO 18', capabilities: ['digital-in', 'digital-out'], notes: 'USB D- (avoid if using native USB)' },
  { id: '19', gpio: 19, label: 'GPIO 19', capabilities: ['digital-in', 'digital-out'], notes: 'USB D+ (avoid if using native USB)' },
  { id: '20', gpio: 20, label: 'RX / 20', capabilities: ['digital-in', 'digital-out', 'uart', 'input-pullup'], notes: 'UART0 RX' },
  { id: '21', gpio: 21, label: 'TX / 21', capabilities: ['digital-in', 'digital-out', 'uart', 'input-pullup'], notes: 'UART0 TX' },
  { id: 'GND', label: 'GND', capabilities: ['ground'], notes: 'Ground (0 V)' },
]

export const ESP32_VARIANTS: Record<Esp32Variant, BoardVariantSpec> = {
  'esp32-wroom-32': {
    id: 'esp32-wroom-32',
    name: 'ESP32 DevKit v1 (WROOM-32)',
    architecture: 'Dual-Core Xtensa LX6',
    clockMhz: 240,
    voltage: '3.3 V logic (5 V USB VIN)',
    hasWifi: true,
    hasBluetoothClassic: true,
    hasBle: true,
    hasTouch: true,
    hasDac: true,
    onboardLedPin: 2,
    pins: [
      ...classicLeftRows.map((p, row) => ({ ...p, side: 'left' as const, row })),
      ...classicRightRows.map((p, row) => ({ ...p, side: 'right' as const, row })),
    ],
  },
  'esp32-c3': {
    id: 'esp32-c3',
    name: 'ESP32-C3 DevKitM-1',
    architecture: 'Single-Core 32-bit RISC-V',
    clockMhz: 160,
    voltage: '3.3 V logic (5 V USB VIN)',
    hasWifi: true,
    hasBluetoothClassic: false,
    hasBle: true,
    hasTouch: false,
    hasDac: false,
    onboardLedPin: 8,
    pins: [
      ...c3LeftRows.map((p, row) => ({ ...p, side: 'left' as const, row })),
      ...c3RightRows.map((p, row) => ({ ...p, side: 'right' as const, row })),
    ],
  },
}

export interface PinValidationResult {
  valid: boolean
  severity: 'ok' | 'warning' | 'error'
  message: string
}

export function normalizePinId(pinId: string): string {
  const clean = pinId.trim().toUpperCase().replace(/^GPIO\s*/, '').replace(/^D/, '')
  if (clean === 'GND') return 'GND_L'
  return clean
}

export function findBoardPin(variant: Esp32Variant, pinId: string): Esp32PinSpec | undefined {
  const spec = ESP32_VARIANTS[variant]
  const norm = normalizePinId(pinId)
  return spec.pins.find((p) => p.id === norm || p.id === pinId || (p.gpio !== undefined && String(p.gpio) === norm))
}

export function validateGpioUsage(
  variant: Esp32Variant,
  pinId: string,
  requiredCapability: PinCapability,
  wifiActive = false,
): PinValidationResult {
  const board = ESP32_VARIANTS[variant]
  const pin = findBoardPin(variant, pinId)

  if (!pin) {
    return {
      valid: false,
      severity: 'error',
      message: `Pin ${pinId} does not exist on ${board.name}.`,
    }
  }

  if (requiredCapability === 'touch' && !board.hasTouch) {
    return {
      valid: false,
      severity: 'error',
      message: `${board.name} has no capacitive touch peripheral (use Classic ESP32 for touchRead).`,
    }
  }

  if (requiredCapability === 'digital-out' && pin.inputOnly) {
    return {
      valid: false,
      severity: 'error',
      message: `${pin.label} on ${board.name} is input-only and cannot drive outputs.`,
    }
  }

  if (requiredCapability === 'input-pullup' && pin.inputOnly) {
    return {
      valid: false,
      severity: 'error',
      message: `${pin.label} has no internal pull-up resistor; add an external 10 kΩ pull-up.`,
    }
  }

  if (requiredCapability === 'adc2' && wifiActive) {
    return {
      valid: false,
      severity: 'warning',
      message: `${pin.label} uses ADC2, which cannot be read reliably while Wi-Fi is active. Use ADC1 instead.`,
    }
  }

  if (!pin.capabilities.includes(requiredCapability)) {
    return {
      valid: false,
      severity: 'error',
      message: `${pin.label} on ${board.name} does not support ${requiredCapability}.`,
    }
  }

  if (pin.strapping) {
    return {
      valid: true,
      severity: 'warning',
      message: `${pin.label} is a boot strapping pin — avoid holding it at the wrong state during reset.`,
    }
  }

  return { valid: true, severity: 'ok', message: `${pin.label} valid for ${requiredCapability}.` }
}

/**
 * Shared geometric pin layout matching the Lesson createEsp32Board() 3D model
 * (28.3 × 51.5 mm PCB, 2.54 mm pin pitch, ±12.7 mm header rows, scaled 0.108 mm→cm,
 * rotated +90° around Y, shifted +0.115 along X so pins sit symmetrically along X).
 */
export const ESP32_PIN_LAYOUT = {
  scale: 0.108,
  offsetX: 0.115,
  offsetY: 0.175,
  startX: -1.921,
  pitch: 0.2743,
  rowZ: 1.372,
  pinY: 0.62,
  beadY: 0.74,
  stripWidth: 5.562,
  stripDepth: 1.12,
  stripCenterZ: 2.14,
} as const

/**
 * Local 3D coordinates (in Three.js scene units, 1 unit = ~1 cm) for an ESP32 DevKit header pin.
 * Aligned 1:1 with the physical gold header pins of the Lesson createEsp32Board() 3D model.
 */
export function getEsp32PinLocalPosition(pinId: string): { x: number; y: number; z: number } {
  const pin = findBoardPin('esp32-wroom-32', pinId)
  if (!pin) return { x: 0, y: ESP32_PIN_LAYOUT.pinY, z: 0 }
  const x = ESP32_PIN_LAYOUT.startX + pin.row * ESP32_PIN_LAYOUT.pitch
  const z = pin.side === 'left' ? ESP32_PIN_LAYOUT.rowZ : -ESP32_PIN_LAYOUT.rowZ
  return { x, y: ESP32_PIN_LAYOUT.pinY, z }
}
