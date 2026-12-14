const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, Number.isFinite(Number(value)) ? Number(value) : 0))

const labels = {
  board: 'Serial ready', blink: 'Alternating GPIO output', switch: 'Door contact open', wifi: 'Wi-Fi access point online',
  buzzer: 'Tone generator ready', touch: 'Touch pad idle', ring: 'LED ring tracking input', rgb: 'RGB mixer ready',
  light: 'Light sensor reading', distance: 'Ultrasonic echo received', motor: 'PWM motor driver ready', gate: 'Beam clear',
  bluetooth: 'Bluetooth link connected', espnow: 'Peer link ready', parking: 'Parking sensor active', pump: 'Moisture monitor active',
  keypad: 'Keypad waiting', solar: 'Light tracker ready', radar: 'Sweep sensor active', robot: 'Servo sequence ready',
  smartgrip: 'SmartGrip ready · Blue zone (0%)',
  'genu-flex': 'GENU-Flex ready · Knee 35° · Level 4',
  'genu-flex-v1': 'GENU-Flex V1 Wearable ready · Knee 34° · Level 4',
}

export function getSimulation(lesson, running, elapsed = 0, input = 0, interaction = {}) {
  const kind = lesson?.simulation ?? 'board'
  const value = clamp(input)
  const time = running ? Math.max(0, Number(elapsed) || 0) : 0
  const phase = Math.floor(time / 500)
  const state = { kind, running: Boolean(running), input: value, phase, leds: [false, false], level: 0, status: labels[kind] ?? 'Simulation ready' }

  switch (kind) {
    case 'board':
      state.heartbeat = running ? Math.floor(time / 1000) : 0
      state.status = running ? (state.heartbeat ? `Serial heartbeat · ${state.heartbeat}s` : 'Serial ready') : 'Paused · ready to upload'
      state.leds = [Boolean(running && phase % 2 === 0), false]
      break
    case 'blink':
      state.leds = running ? [phase % 2 === 0, phase % 2 !== 0] : [false, false]
      state.status = running ? (state.leds[0] ? 'GPIO18 HIGH · GPIO19 LOW' : 'GPIO18 LOW · GPIO19 HIGH') : 'Paused · both outputs LOW'
      break
    case 'switch': case 'gate':
      state.active = value >= 50
      if (kind === 'gate') state.angle = state.active ? 90 : 0
      state.leds = [Boolean(running && state.active), false]
      state.status = kind === 'switch' ? (state.active ? 'Door open · alarm HIGH' : 'Door closed · alarm LOW') : (state.active ? 'Beam blocked · gate triggered' : 'Beam clear · waiting')
      break
    case 'wifi': case 'bluetooth': case 'espnow':
      state.active = value >= 50
      state.leds = [Boolean(running && state.active), false]
      state.status = kind === 'espnow' ? (state.active ? 'Packet sent · peer acknowledged' : 'Peer ready · waiting for packet') : `${kind === 'wifi' ? 'Wi-Fi' : 'Bluetooth'} ${running ? 'connected' : 'offline'} · remote output ${state.active && running ? 'ON' : 'OFF'}`
      break
    case 'touch':
      state.note = Math.round(value)
      state.frequency = [null, 262, 294, 330, 349][state.note] ?? null
      state.active = state.note >= 1 && state.note <= 4
      state.leds = [Boolean(running && state.active), false]
      state.status = state.active ? `Touch pad ${state.note} · ${state.frequency} Hz` : 'Pads released · listening'
      break
    case 'buzzer':
      state.frequency = Math.round(180 + value * 18)
      state.status = `${state.frequency} Hz · ${value < 10 ? 'low' : value > 75 ? 'high' : 'mid'} pitch`
      break
    case 'ring': case 'light': case 'solar':
      state.level = Math.round(value * (kind === 'ring' ? 12 : 10) / 100)
      state.status = kind === 'light' ? `${Math.round(value * 40)} lux · ${value < 30 ? 'dark' : 'bright'}` : kind === 'solar' ? `Light angle ${Math.round(value * 1.8)}° · servo tracking` : `${state.level} of 12 LEDs lit`
      break
    case 'rgb':
      state.color = `hsl(${Math.round(220 - value * 2.2)} 88% 54%)`
      state.status = `Color blend ${Math.round(value)}% · ${value < 50 ? 'blue to violet' : 'violet to red'}`
      break
    case 'distance': case 'parking': case 'radar': {
      const centimeters = 5 + (100 - value) * (kind === 'parking' ? 0.8 : 1.15)
      state.distance = Math.round(centimeters)
      state.detected = value > 65
      if (kind === 'parking') {
        state.active = centimeters < 30
        state.leds = running ? [state.active, !state.active] : [false, false]
        state.status = `${state.distance} cm · ${state.active ? 'occupied · red LED' : 'bay clear · green LED'}`
      } else state.status = `${state.distance} cm · ${state.detected ? 'target detected' : 'clear range'}`
      break
    }
    case 'motor':
      state.speed = Math.round(value)
      state.motorAngle = (time * state.speed * 0.72 / 1000) % 360
      state.status = `${state.speed}% PWM · ${value > 0 ? 'motor spinning' : 'motor stopped'}`
      break
    case 'pump':
      state.active = value < 35
      state.status = `${Math.round(value)}% moisture · ${state.active ? 'pump watering' : 'soil hydrated'}`
      break
    case 'keypad':
      state.code = String(interaction.code ?? '').slice(0, 4)
      state.active = state.code === '1234'
      state.status = state.active ? 'Code 1234 accepted · lock open' : state.code ? `Code ${'•'.repeat(state.code.length)} · enter 1234` : 'Enter 1, 2, 3, 4 to unlock'
      break
    case 'robot':
      state.angle = running ? Math.round((Math.sin(time / 850) + 1) * 45 + 20) : Math.round(value * 1.8)
      state.status = running ? `Pick-and-place sequence · base ${state.angle}°` : `Arm position · ${state.angle}°`
      break
    case 'smartgrip': {
      const pct = Math.round(value)
      const zone = pct >= 80 ? 'RED + VIBRATE' : pct >= 35 ? 'GREEN' : 'BLUE'
      state.active = pct >= 80
      state.level = pct
      state.color = pct >= 80 ? '#e8392e' : pct >= 35 ? '#22c55e' : '#2b7de9'
      state.leds = [Boolean(running && pct >= 80), Boolean(running && pct >= 35 && pct < 80)]
      state.status = `Grip ${pct}% · LED ${zone}${pct >= 80 ? ' · Motor ON' : ''}`
      break
    }
    case 'genu-flex': {
      const angle = Math.round(value * 1.35)
      state.angle = angle
      state.level = Math.max(1, Math.min(12, Math.round(value / 9) + 1))
      state.active = angle >= 72
      state.color = angle >= 72 ? '#22c55e' : '#2b7de9'
      state.leds = [Boolean(running), Boolean(running && angle >= 72)]
      state.status = `Knee ${angle}° · I2C 0x68/0x69/0x36/0x3C · Level ${state.level}`
      break
    }
    case 'genu-flex-v1': {
      const angle = Math.round(value * 1.35)
      state.angle = angle
      state.level = Math.max(1, Math.min(12, Math.round(value / 9) + 1))
      state.active = angle >= 72
      state.color = angle >= 72 ? '#22c55e' : '#26a586'
      state.leds = [Boolean(running), Boolean(running && angle >= 72)]
      state.status = `V1 Wearable · Knee ${angle}° · Level ${state.level} · Detent Locked · E-Release OK`
      break
    }
    default:
      state.status = running ? 'Simulation running' : 'Simulation paused'
  }

  if (!running && !['board', 'blink'].includes(kind)) state.leds = [false, false]
  return state
}
