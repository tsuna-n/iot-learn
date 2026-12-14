/**
 * Shared constants for all 20 ESP32 reference lessons and their 3D IoT hardware stage.
 */

export const ESP32_SPECS: Array<[string, string]> = [
  ['Chip', 'ESP32-D0WD, 2 × Xtensa LX6'],
  ['Clock speed', 'Up to 240 MHz'],
  ['Wi-Fi', '802.11 b/g/n, 2.4 GHz'],
  ['Bluetooth', 'v4.2 Classic + BLE'],
  ['Logic level', '3.3 V (not 5 V tolerant)'],
  ['Flash / SRAM', '4 MB / 520 KB'],
  ['GPIO on headers', '25 (34–39 input only)'],
  ['Analog in', '15 × 12-bit, 0–4095'],
  ['Touch pins', '9'],
  ['Size', '51 × 28 mm'],
]

export const RGB_PRESETS = [
  { rgb: [255, 90, 0] as [number, number, number], color: '#f57a1f', label: 'Orange' },
  { rgb: [0, 200, 150] as [number, number, number], color: '#1fbf98', label: 'Teal' },
  { rgb: [170, 0, 255] as [number, number, number], color: '#a43cf0', label: 'Purple' },
]

export const PIANO_PITCHES = [262, 294, 330, 349, 392, 440, 494, 523]

export const PIANO_MELODY = [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, -1, 1, 1, -1]

export const WIFI_NETWORKS: Record<string, { ssid: string; ip: string }> = {
  home: { ssid: 'HomeWiFi', ip: '192.168.1.42' },
  maker: { ssid: 'MakerSpace', ip: '10.0.0.17' },
  hotspot: { ssid: 'MyPhone', ip: '172.20.10.3' },
}

export const PUMP_THRESHOLDS = { low: 25, high: 90 }

export const BT_NAMES: Record<string, string> = {
  lamp: 'ESP32-Lamp',
  night: 'Night-Light',
  mine: 'My-ESP32',
}

export const THUMB_WIDTHS: Record<string, number> = {
  board: 96,
  crossing: 80,
  fridge: 64,
  ring: 72,
  moodlamp: 80,
  tablelamp: 64,
  oled: 64,
  siren: 104,
  wheel: 96,
  barrier: 96,
  solar: 84,
  radar: 100,
  stepper: 132,
  safe: 92,
  bay: 84,
  wifi: 88,
  keys: 110,
  phone: 64,
  espnow: 104,
  tank: 84,
  smartgrip: 92,
  genuflex: 96,
  'genuflex-v1': 96,
}

export const LESSON_CARD_WIDTHS: Record<string, number> = {
  board: 296,
  blink: 262,
  button: 250,
  wifi: 236,
  sound: 274,
  piano: 268,
  knob: 234,
  rgb: 236,
  light: 244,
  sensor: 262,
  motor: 270,
  servo: 262,
  bluetooth: 246,
  espnow: 262,
  project: 300,
  pump: 250,
  keypad: 250,
  solar: 262,
  radar: 230,
  stepper: 318,
  smartgrip: 278,
  'genu-flex': 284,
  'genu-flex-v1': 294,
}

export function formatStageNumber(val: number, decimals = 0): string {
  return Number(val).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: false,
  })
}

export function formatStageText(text: string, vars?: Record<string, unknown>): string {
  if (text == null || text === '') return text
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match))
}
