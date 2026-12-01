import type { FeatureIconName } from './RefIcons.tsx'

/** Pick an appropriate line-art icon for an Overview bullet or Callout item */
export function inferFeatureIcon(text: string, idx: number): FeatureIconName {
  const s = text.toLowerCase()
  if (s.includes('wi-fi') || s.includes('wifi') || s.includes('esp-now')) return 'wifi'
  if (s.includes('bluetooth')) return 'bluetooth'
  if (s.includes('usb')) return 'usbc'
  if (s.includes('3.3') || s.includes('volt') || s.includes('power') || s.includes('relay')) return 'bolt'
  if (s.includes('gpio') || s.includes('pin')) return 'pins'
  if (s.includes('led') || s.includes('rgb') || s.includes('neopixel')) return 'led'
  if (s.includes('resistor') || s.includes('ohm')) return 'resistor'
  if (s.includes('buzzer') || s.includes('tone') || s.includes('siren') || s.includes('note')) return 'speaker'
  if (s.includes('servo') || s.includes('gate') || s.includes('arm')) return 'servo'
  if (s.includes('motor') || s.includes('wheel') || s.includes('stepper')) return 'motor'
  if (s.includes('ultrasonic') || s.includes('distance') || s.includes('radar')) return 'sensor'
  if (s.includes('sun') || s.includes('solar') || s.includes('light') || s.includes('ldr')) return 'sun'
  if (s.includes('magnet') || s.includes('reed') || s.includes('door')) return 'magnet'
  if (s.includes('piano') || s.includes('touch') || s.includes('keypad')) return 'keys'
  if (s.includes('pwm') || s.includes('adc')) return 'pwm'
  if (s.includes('serial') || s.includes('monitor')) return 'console'
  if (s.includes('gnd') || s.includes('ground')) return 'ground'
  const fallback: FeatureIconName[] = ['chip', 'bolt', 'pins', 'wave']
  return fallback[idx % fallback.length]
}
