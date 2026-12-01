import { useId } from 'react'
import './IsoScene.css'

const COS = 0.8660254
const BZ = 9

const WIRE = {
  red: ['#e2493b', '#9b2b21'], green: ['#47a96a', '#2a6b42'], black: ['#353940', '#111316'], orange: ['#f08a2b', '#ad5c12'],
  blue: ['#3e78c6', '#244a84'], yellow: ['#e8bf38', '#a5821a'], white: ['#eee7d8', '#a39a88'], purple: ['#8d6cc9', '#5b4389'],
}
const DOT = { orange: '#e8692e', blue: '#3a6fb0', purple: '#8a62c6', green: '#3f9a63', red: '#d9493b', ink: '#2d3b4a', yellow: '#d6a51f' }

const FRONT = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', '13']
const BACK = ['GND', '23', '22', 'TX', 'RX', '21', 'G2', '19', '18', '5', '17', '16', '4', '0']
const BOARD = { x0: -80, x1: -16, y0: 62, y1: 88 }

function projector(s, cx, cy) {
  const P = (x, y, z = 0) => [cx + (x - y) * COS * s, cy + (x + y) * 0.5 * s - z * s]
  P.s = s
  return P
}

const pt = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`
const poly = (list) => list.map(pt).join(' ')
const loop = (P, c, r, plane = 'xz', n = 32) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * Math.PI * 2
  const a = r * Math.cos(t)
  const b = r * Math.sin(t)
  return plane === 'xz' ? P(c[0] + a, c[1], c[2] + b) : plane === 'yz' ? P(c[0], c[1] + a, c[2] + b) : P(c[0] + a, c[1] + b, c[2])
})

function pinAt(name) {
  const front = FRONT.indexOf(name)
  const index = front >= 0 ? front : BACK.indexOf(name)
  const y = front >= 0 ? BOARD.y1 - 1.8 : BOARD.y0 + 1.8
  return [BOARD.x1 - 3.5 - Math.max(0, index) * 4.3, y, 9.2]
}

export function Box({ P, x, y, z = 0, w, d, h, c, className, opacity }) {
  const T = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]
  const L = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)]
  const R = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)]
  return (
    <g className={className} opacity={opacity} stroke="rgba(28,32,40,.32)" strokeWidth=".8" strokeLinejoin="round">
      <polygon points={poly(L)} fill={c[1]} />
      <polygon points={poly(R)} fill={c[2]} />
      <polygon points={poly(T)} fill={c[0]} />
    </g>
  )
}

function Cyl({ P, x, y, z = 0, r, h, top, side, className, children }) {
  const [bx, by] = P(x, y, z)
  const [tx, ty] = P(x, y, z + h)
  const rx = r * 1.2247 * P.s
  const ry = r * 0.7071 * P.s
  return (
    <g className={className}>
      <ellipse cx={bx} cy={by} rx={rx} ry={ry} fill={side} stroke="rgba(28,32,40,.32)" strokeWidth=".8" />
      <rect x={bx - rx} y={ty} width={rx * 2} height={Math.max(0, by - ty)} fill={side} />
      <path d={`M${bx - rx},${by}V${ty}M${bx + rx},${by}V${ty}`} stroke="rgba(28,32,40,.32)" strokeWidth=".8" />
      <ellipse cx={tx} cy={ty} rx={rx} ry={ry} fill={top} stroke="rgba(28,32,40,.32)" strokeWidth=".8" />
      {children}
    </g>
  )
}

function IsoText({ P, x, y, z, size = 3, fill = '#2d3b4a', plane = 'top', children, weight = 700 }) {
  const [ox, oy] = P(x, y, z)
  const s = P.s
  const m = plane === 'top' ? `${COS * s} ${0.5 * s} ${-COS * s} ${0.5 * s}` : `${COS * s} ${0.5 * s} 0 ${s}`
  return <text className="iso-text" transform={`matrix(${m} ${ox.toFixed(1)} ${oy.toFixed(1)})`} fontSize={size} fontWeight={weight} fill={fill} textAnchor="middle">{children}</text>
}

function Wire({ P, a, b, color = 'red', lift = 24 }) {
  const [main, dark] = WIRE[color]
  const p0 = P(...a)
  const p1 = P(...b)
  const c0 = P(a[0], a[1], a[2] + lift)
  const c1 = P(b[0], b[1], b[2] + lift)
  const d = `M${pt(p0)} C${pt(c0)} ${pt(c1)} ${pt(p1)}`
  const plug = ['#3b3f45', '#15171a', '#24272b']
  return (
    <g className="iso-wire" fill="none" strokeLinecap="round">
      <path d={d} stroke="rgba(70,45,20,.15)" strokeWidth={P.s * 2.2} transform={`translate(${P.s * 1.5} ${P.s * 3.4})`} />
      <path d={d} stroke={dark} strokeWidth={P.s * 1.9} />
      <path d={d} stroke={main} strokeWidth={P.s * 1.3} />
      <path d={d} stroke="#fff" strokeOpacity=".38" strokeWidth={P.s * 0.38} transform="translate(-.8 -1)" />
      <Box P={P} x={a[0] - 1.3} y={a[1] - 1.3} z={a[2] - 4} w={2.6} d={2.6} h={4} c={plug} />
      <Box P={P} x={b[0] - 1.3} y={b[1] - 1.3} z={b[2] - 4} w={2.6} d={2.6} h={4} c={plug} />
    </g>
  )
}

function Callout({ P, at, text, color = 'ink', dx = 9, dy = -10.5 }) {
  const [x, y] = P(...at)
  const width = text.length * 6.3 + 30
  return (
    <g className="iso-callout" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle r="5" fill="#fffdf8" stroke={DOT[color]} strokeWidth="3" />
      <g transform={`translate(${dx} ${dy})`}>
        <rect width={width} height="21" rx="10.5" fill="#fffdf8" stroke="rgba(45,53,66,.16)" />
        <circle cx="12" cy="10.5" r="3.8" fill={DOT[color]} />
        <text x="22" y="14.6">{text}</text>
      </g>
    </g>
  )
}

function Esp32({ P, x0 = BOARD.x0, y0 = BOARD.y0, z = 0, ledOn, small }) {
  const w = small ? 50 : 64
  const d = small ? 22 : 26
  const x1 = x0 + w
  const pins = Array.from({ length: small ? 11 : 14 }, (_, i) => x1 - 3.5 - i * 4.3)
  return (
    <g className="iso-esp32">
      <Box P={P} x={x0} y={y0} z={z} w={w} d={d} h={1.4} c={['#1d2126', '#0f1113', '#16191c']} />
      <Box P={P} x={x0 + 1} y={y0 + 0.4} z={z + 1.4} w={w - 2} d={d - 0.8} h={2.4} c={['#272b31', '#121417', '#1b1e22']} />
      {pins.map((px) => [y0 + 1.8, y0 + d - 1.8].map((py) => (
        <Box key={`${px}-${py}`} P={P} x={px - 1} y={py - 1} z={z + 3.8} w={2} d={2} h={1.4} c={['#d8b25a', '#8f7130', '#b18d42']} />
      )))}
      <Box P={P} x={x1 - 25} y={y0 + 5} z={z + 3.8} w={21} d={d - 10} h={2.2} c={['#d9dde0', '#8e959b', '#b5bbc0']} />
      <Box P={P} x={x1 - 4} y={y0 + 5} z={z + 3.8} w={3} d={d - 10} h={0.6} c={['#2d6a4f', '#1c4533', '#245a42']} />
      <IsoText P={P} x={x1 - 14.5} y={y0 + d / 2 + 1} z={z + 6.05} size={3.2} fill="#5d6670">ESP32</IsoText>
      <Box P={P} x={x0 - 1.5} y={y0 + d / 2 - 4} z={z + 3.8} w={7} d={8} h={2.6} c={['#c9ced2', '#7f868c', '#a2a9ae']} />
      <Box P={P} x={x0 + 9} y={y0 + 3} z={z + 3.8} w={3} d={3} h={1.4} c={['#e9e3d6', '#8a857b', '#b7b1a5']} />
      <Box P={P} x={x0 + 9} y={y0 + d - 6} z={z + 3.8} w={3} d={3} h={1.4} c={['#e9e3d6', '#8a857b', '#b7b1a5']} />
      <Box P={P} x={x0 + 15} y={y0 + d / 2 - 1} z={z + 3.8} w={2} d={2} h={0.9} c={ledOn ? ['#8ff0ff', '#3aa7c0', '#62c8dc'] : ['#4a6066', '#2c3a3e', '#3a4c51']} />
      {ledOn && <circle className="iso-glow" cx={P(x0 + 16, y0 + d / 2, z + 5)[0]} cy={P(x0 + 16, y0 + d / 2, z + 5)[1]} r={P.s * 3} fill="#7fe7ff" />}
    </g>
  )
}

function Breadboard({ P }) {
  const holes = []
  const rows = [3.5, 8, 14, 20, 26, 32, 38, 54, 60, 66, 72, 78, 84, 88.5]
  for (let i = 0; i < 24; i += 1) {
    for (const y of rows) {
      const [hx, hy] = P(6 + i * 6, y, BZ)
      holes.push(<ellipse key={`${i}-${y}`} cx={hx.toFixed(1)} cy={hy.toFixed(1)} rx={P.s * 0.95} ry={P.s * 0.55} />)
    }
  }
  const line = (y, color) => <polyline points={poly([P(3, y, BZ), P(147, y, BZ)])} stroke={color} strokeWidth={P.s * 0.45} />
  return (
    <g className="iso-breadboard">
      <Box P={P} x={0} y={0} z={0} w={150} d={92} h={BZ} c={['#f4ecde', '#d9c9ae', '#e8dbc5']} />
      <polygon points={poly([P(2, 44.5, BZ), P(148, 44.5, BZ), P(148, 47.5, BZ), P(2, 47.5, BZ)])} fill="#ddd0b9" />
      <g fill="#7b7262" opacity=".8">{holes}</g>
      {line(1.3, '#3a6fb0')}{line(10.4, '#d9493b')}{line(81.6, '#d9493b')}{line(90.7, '#3a6fb0')}
    </g>
  )
}

function Led({ P, x, y, color, on, z = BZ }) {
  const [top] = P(x, y, z + 6.5)
  const [, cy] = P(x, y, z + 6.5)
  return (
    <g>
      <Cyl P={P} x={x} y={y} z={z} r={2.7} h={5} top={on ? color : `${color}99`} side={on ? color : `${color}88`} />
      <ellipse cx={top} cy={cy} rx={P.s * 3.3} ry={P.s * 3.1} fill={on ? color : `${color}aa`} stroke="rgba(28,32,40,.3)" strokeWidth=".8" />
      <ellipse cx={top - P.s} cy={cy - P.s} rx={P.s * 1} ry={P.s * 0.8} fill="#fff" opacity=".6" />
      {on && <circle className="iso-glow" cx={top} cy={cy} r={P.s * 7} fill={color} />}
    </g>
  )
}

function Resistor({ P, x, y, along = 'y' }) {
  const bands = ['#7b4a2a', '#2d2d2d', '#c9473a']
  return along === 'y' ? (
    <g>
      <Box P={P} x={x - 1.3} y={y} z={BZ + 0.6} w={2.6} d={9} h={2.6} c={['#e6c38f', '#b4915e', '#cfac78']} />
      {bands.map((c, i) => <Box key={c} P={P} x={x - 1.4} y={y + 2 + i * 2} z={BZ + 0.55} w={2.8} d={0.8} h={2.75} c={[c, c, c]} />)}
    </g>
  ) : (
    <g>
      <Box P={P} x={x} y={y - 1.3} z={BZ + 0.6} w={9} d={2.6} h={2.6} c={['#e6c38f', '#b4915e', '#cfac78']} />
      {bands.map((c, i) => <Box key={c} P={P} x={x + 2 + i * 2} y={y - 1.4} z={BZ + 0.55} w={0.8} d={2.8} h={2.75} c={[c, c, c]} />)}
    </g>
  )
}

function Pot({ P, x, y, input }) {
  const a = ((-135 + input * 2.7) * Math.PI) / 180
  const c = P(x + 7, y + 7, BZ + 10.2)
  const tip = P(x + 7 + Math.cos(a) * 4.4, y + 7 + Math.sin(a) * 4.4, BZ + 10.2)
  return (
    <g>
      <Box P={P} x={x} y={y} z={BZ} w={14} d={14} h={3} c={['#3d6fb6', '#22477f', '#2f5c9c']} />
      <Cyl P={P} x={x + 7} y={y + 7} z={BZ + 3} r={5.5} h={7.2} top="#2b2f35" side="#17191c" />
      <line x1={c[0]} y1={c[1]} x2={tip[0]} y2={tip[1]} stroke="#f2ead9" strokeWidth={P.s * 0.9} strokeLinecap="round" />
    </g>
  )
}

function Waves({ P, at, count = 3, color = '#e8692e', className = 'iso-wave' }) {
  const [x, y] = P(...at)
  return (
    <g className={className} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round">
      {Array.from({ length: count }, (_, i) => {
        const r = 10 + i * 9
        return <path key={r} style={{ animationDelay: `${i * 0.25}s` }} d={`M${x - r * 0.75},${y - r * 0.55} A${r},${r} 0 0 1 ${x + r * 0.75},${y - r * 0.55}`} />
      })}
    </g>
  )
}

function Sonar({ P, x, y }) {
  const eye = (cx) => (
    <g key={cx}>
      <polygon points={poly(loop(P, [cx, y + 2.05, BZ + 6.5], 4.4, 'xz'))} fill="#cfd4d8" stroke="rgba(28,32,40,.35)" strokeWidth=".8" />
      <polygon points={poly(loop(P, [cx, y + 2.1, BZ + 6.5], 2.7, 'xz'))} fill="#2b3036" />
    </g>
  )
  return (
    <g>
      <Box P={P} x={x} y={y} z={BZ} w={24} d={2} h={12} c={['#3e78c0', '#2c5d9e', '#24508a']} />
      {eye(x + 6)}{eye(x + 18)}
      <IsoText P={P} x={x + 12} y={y + 2.05} z={BZ + 1.3} size={2.1} plane="front" fill="#e9f0f8">HC-SR04</IsoText>
    </g>
  )
}

function Car({ P, x, y, color = '#d9493b' }) {
  return (
    <g>
      <Box P={P} x={x} y={y} z={BZ} w={16} d={10} h={5} c={[color, '#8f2a20', '#b73a2e']} />
      <Box P={P} x={x + 4} y={y + 1.5} z={BZ + 5} w={8} d={7} h={4} c={['#dfe9f0', '#8ea3b3', '#b5c6d3']} />
      {[x + 3, x + 13].map((wx) => <polygon key={wx} points={poly(loop(P, [wx, y + 10.05, BZ + 1.5], 2.2, 'xz', 16))} fill="#1d2024" />)}
    </g>
  )
}

function Servo({ P, x, y, w = 10, d = 14, h = 10 }) {
  return <Box P={P} x={x} y={y} z={BZ} w={w} d={d} h={h} c={['#3e78c0', '#2a5793', '#336aae']} />
}

function Phone({ P, x, y, glyph, on }) {
  const [cx, cy] = P(x + 7, y + 15, BZ + 2.4)
  return (
    <g>
      <Box P={P} x={x} y={y} z={BZ} w={14} d={28} h={2.2} c={['#2a2e34', '#121417', '#1c1f23']} />
      <polygon points={poly([P(x + 1.2, y + 2, BZ + 2.25), P(x + 12.8, y + 2, BZ + 2.25), P(x + 12.8, y + 25, BZ + 2.25), P(x + 1.2, y + 25, BZ + 2.25)])} fill="#dceefa" />
      <ellipse cx={cx} cy={cy} rx={P.s * 5.5} ry={P.s * 3.2} fill={on ? '#3f9a63' : '#9aa8b2'} />
      <IsoText P={P} x={x + 7} y={y + 16.5} z={BZ + 2.3} size={3} fill="#fff">{glyph}</IsoText>
    </g>
  )
}

function Sun({ P, at, level }) {
  const [x, y] = P(...at)
  const day = level >= 30
  return day ? (
    <g className="iso-sun" opacity={0.45 + level / 180}>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2
        return <line key={i} x1={x + Math.cos(a) * 22} y1={y + Math.sin(a) * 22} x2={x + Math.cos(a) * 30} y2={y + Math.sin(a) * 30} stroke="#e8a92e" strokeWidth="3" strokeLinecap="round" />
      })}
      <circle cx={x} cy={y} r="16" fill="#f2c14e" stroke="#e39c2a" strokeWidth="2" />
    </g>
  ) : (
    <g className="iso-moon"><path d={`M${x + 6},${y - 17} a17,17 0 1 0 11,26 a13,13 0 1 1 -11,-26z`} fill="#c9d3e6" stroke="#8d9bb6" strokeWidth="2" /></g>
  )
}

function W(gpio, x, y, color) {
  return { a: pinAt(gpio), b: [x, y, BZ + 4], color }
}

function scene(kind, st, P, t) {
  const on = st.running
  const leds = st.leds ?? [false, false]
  const input = st.input ?? 0
  const out = { parts: [], wires: [], labels: [], hit: null, sky: null, focus: [100, 40, 12] }
  const add = (...items) => out.parts.push(...items)

  switch (kind) {
    case 'board': {
      out.focus = [-48, 75, 6]
      out.labels = [{ at: [BOARD.x1 - 14, BOARD.y0 + 13, 6.2], text: 'ESP32-WROOM-32', color: 'ink' }, { at: [BOARD.x0 + 2, BOARD.y0 + 13, 6.4], text: 'USB-C', color: 'orange', dx: -78 }, { at: [BOARD.x0 + 16, BOARD.y0 + 13, 4.8], text: on ? `SERIAL · ${st.heartbeat ?? 0}S` : 'ONBOARD LED', color: 'blue', dx: 10, dy: 8 }]
      out.wires = [W('3V3', 6, 81.6, 'red'), W('GND', 6, 1.3, 'black')]
      add(<path key="usb" d={`M${pt(P(BOARD.x0 - 1.5, 75, 5))} C${pt(P(BOARD.x0 - 30, 78, 2))} ${pt(P(BOARD.x0 - 40, 110, 0))} ${pt(P(BOARD.x0 - 30, 140, 0))}`} stroke="#3a3e44" strokeWidth={P.s * 2.2} fill="none" strokeLinecap="round" />)
      break
    }
    case 'blink':
      add(<Resistor key="r1" P={P} x={88} y={36} />, <Resistor key="r2" P={P} x={112} y={36} />, <Led key="l1" P={P} x={88} y={28} color="#ff5141" on={on && leds[0]} />, <Led key="l2" P={P} x={112} y={28} color="#4fdc84" on={on && leds[1]} />)
      out.wires = [W('18', 88, 60, 'orange'), W('19', 112, 60, 'yellow'), W('GND', 130, 90.7, 'black')]
      out.labels = [{ at: pinAt('18'), text: 'GPIO 18', color: 'orange', dx: -82 }, { at: pinAt('19'), text: 'GPIO 19', color: 'yellow', dx: -82, dy: -30 }, { at: [88, 28, BZ + 8], text: 'RED LED', color: 'red', dx: -80 }, { at: [112, 28, BZ + 8], text: 'GREEN LED', color: 'green' }]
      break
    case 'switch': {
      const open = st.active ? 1 : 0
      const my = 22 - open * 16
      add(<Box key="door" P={P} x={70} y={my - 3} z={BZ} w={40} d={2.4} h={26} c={['#f8f5ee', '#d8d2c6', '#e9e4da']} />, <Box key="mag" P={P} x={86} y={my} z={BZ} w={8} d={3} h={4} c={['#d9493b', '#8f2a20', '#b73a2e']} />, <Box key="reed" P={P} x={82} y={28} z={BZ + 0.5} w={16} d={3.2} h={3.2} c={['#cdeaf2cc', '#9cc8d4cc', '#b3d9e3cc']} />, <Resistor key="r" P={P} x={118} y={52} />, <Led key="led" P={P} x={118} y={64} color="#ff5141" on={on && leds[0]} />)
      out.wires = [W('23', 82, 38, 'green'), W('GND', 98, 38, 'black'), W('18', 118, 76, 'red')]
      out.labels = [{ at: pinAt('23'), text: 'GPIO 23 · REED', color: 'green', dx: -122 }, { at: [90, 29, BZ + 4], text: 'REED SWITCH', color: 'blue' }, { at: [90, my, BZ + 26], text: st.active ? 'DOOR OPEN' : 'DOOR CLOSED', color: st.active ? 'red' : 'ink' }, { at: [118, 64, BZ + 8], text: 'ALARM LED', color: 'red', dy: 4 }]
      out.hit = [90, my, BZ + 12]
      out.focus = [92, 28, 14]
      break
    }
    case 'wifi': case 'bluetooth': {
      const glyph = kind === 'wifi' ? 'ON' : st.active ? '1' : '0'
      add(<Resistor key="r" P={P} x={104} y={50} />, <Led key="led" P={P} x={104} y={62} color="#ffb23e" on={on && leds[0]} />, <Phone key="phone" P={P} x={124} y={14} glyph={glyph} on={on && st.active} />)
      if (on) add(<Waves key="w1" P={P} at={[BOARD.x1 - 12, BOARD.y0 + 13, 10]} color={kind === 'wifi' ? '#e8692e' : '#3a6fb0'} />, <Waves key="w2" P={P} at={[131, 28, BZ + 6]} color={kind === 'wifi' ? '#e8692e' : '#3a6fb0'} />)
      out.wires = [W('18', 104, 74, 'orange'), W('GND', 118, 90.7, 'black')]
      out.labels = [{ at: pinAt('18'), text: 'GPIO 18 · LED', color: 'orange', dx: -112 }, { at: [BOARD.x1 - 12, BOARD.y0 + 13, 7], text: kind === 'wifi' ? 'WI-FI AP' : 'BLUETOOTH SPP', color: 'blue', dy: -40 }, { at: [131, 18, BZ + 3], text: kind === 'wifi' ? 'PHONE · /TOGGLE' : 'SPP TERMINAL', color: 'purple' }]
      out.hit = [131, 28, BZ + 3]
      out.focus = [118, 40, 8]
      break
    }
    case 'espnow':
      add(<Esp32 key="b2" P={P} x0={70} y0={30} z={BZ} small ledOn={on && st.active} />)
      if (on) {
        const a = P(BOARD.x1 - 12, BOARD.y0 + 13, 8)
        const b = P(108, 41, BZ + 8)
        const path = `M${pt(a)} Q${(a[0] + b[0]) / 2},${Math.min(a[1], b[1]) - 90} ${pt(b)}`
        add(<path key="arc" d={path} className="iso-dash" fill="none" stroke="#3a6fb0" strokeWidth="2" strokeDasharray="6 7" />)
        if (st.active) add(<circle key="pkt" r="6" fill="#e8692e" stroke="#fff" strokeWidth="2"><animateMotion dur="1.4s" repeatCount="indefinite" path={path} /></circle>)
      }
      out.labels = [{ at: [BOARD.x1 - 12, BOARD.y0 + 13, 7], text: 'BOARD A · SENDER', color: 'orange', dx: -150 }, { at: [100, 41, BZ + 7], text: 'BOARD B · RECEIVER', color: 'blue' }, { at: [55, 20, BZ + 40], text: st.active ? 'PACKET SENT' : 'ESP-NOW READY', color: 'purple' }]
      out.hit = [100, 41, BZ + 6]
      out.focus = [95, 41, 8]
      break
    case 'buzzer': {
      add(<Resistor key="r" P={P} x={78} y={52} />, <Cyl key="pz" P={P} x={104} y={36} r={10} h={5} top="#2c3036" side="#15171a"><ellipse cx={P(104, 36, BZ + 5)[0]} cy={P(104, 36, BZ + 5)[1]} rx={P.s * 2.4} ry={P.s * 1.4} fill="#0c0d0f" /></Cyl>)
      if (on) add(<Waves key="w" P={P} at={[104, 36, BZ + 12]} count={4} className={`iso-wave speed-${input > 66 ? 3 : input > 33 ? 2 : 1}`} />)
      out.wires = [W('25', 78, 66, 'orange'), W('GND', 122, 54, 'black')]
      out.labels = [{ at: pinAt('25'), text: 'GPIO 25', color: 'orange', dx: -76 }, { at: [104, 36, BZ + 6], text: 'PIEZO', color: 'ink', dy: 6 }, { at: [118, 24, BZ + 28], text: `${st.frequency ?? 0} HZ`, color: 'purple' }]
      out.focus = [100, 40, 8]
      break
    }
    case 'touch': {
      const pads = [62, 80, 98, 116]
      pads.forEach((px, i) => {
        const lit = on && st.active && st.note === i + 1
        add(<Box key={px} P={P} x={px} y={20} z={BZ} w={13} d={13} h={0.9} c={lit ? ['#ffd08a', '#c78b3f', '#e3a65a'] : ['#e09a5c', '#a86a35', '#c37f45']} />)
        if (lit) add(<circle key={`g${px}`} className="iso-glow" cx={P(px + 6.5, 26.5, BZ + 1)[0]} cy={P(px + 6.5, 26.5, BZ + 1)[1]} r={P.s * 9} fill="#ffc46b" />)
      })
      add(<Cyl key="pz" P={P} x={112} y={64} r={6} h={4} top="#2c3036" side="#15171a" />)
      if (on && st.active) add(<Waves key="w" P={P} at={[112, 64, BZ + 9]} />)
      out.wires = [W('4', 68, 40, 'orange'), W('13', 86, 40, 'yellow'), W('14', 104, 40, 'green'), W('32', 122, 40, 'blue'), W('25', 106, 74, 'purple')]
      out.labels = [{ at: pinAt('13'), text: 'GPIO 4 · 13 · 14 · 32', color: 'orange', dx: -150, dy: 6 }, { at: [62, 20, BZ + 1], text: 'TOUCH PADS', color: 'yellow', dx: -96, dy: -26 }, { at: [112, 64, BZ + 5], text: st.active ? `${st.frequency} HZ` : 'PIEZO', color: 'purple', dy: 6 }]
      out.focus = [92, 30, 4]
      break
    }
    case 'ring': {
      const c = [112, 40, BZ + 25]
      const pixels = Array.from({ length: 12 }, (_, i) => {
        const a = Math.PI / 2 - (i / 12) * Math.PI * 2
        const p = [c[0] + Math.cos(a) * 17, c[1], c[2] + Math.sin(a) * 17]
        const lit = on && i < (st.level ?? 0)
        const color = `hsl(${Math.round(135 - i * 9)} 80% 55%)`
        const sq = [P(p[0] - 2.4, p[1] + 1.6, p[2] - 2.4), P(p[0] + 2.4, p[1] + 1.6, p[2] - 2.4), P(p[0] + 2.4, p[1] + 1.6, p[2] + 2.4), P(p[0] - 2.4, p[1] + 1.6, p[2] + 2.4)]
        const [gx, gy] = P(p[0], p[1] + 1.6, p[2])
        return <g key={i}><polygon points={poly(sq)} fill={lit ? color : '#e8e4dc'} stroke="rgba(28,32,40,.35)" strokeWidth=".8" />{lit && <circle className="iso-glow" cx={gx} cy={gy} r={P.s * 4.6} fill={color} />}</g>
      })
      const outer = loop(P, [c[0], c[1] + 1.4, c[2]], 21, 'xz', 40)
      const inner = loop(P, [c[0], c[1] + 1.4, c[2]], 12.5, 'xz', 40).reverse()
      add(<Pot key="pot" P={P} x={34} y={58} input={input} />, <Box key="stand" P={P} x={104} y={36} z={BZ} w={16} d={6} h={4} c={['#2b2f35', '#131518', '#1e2125']} />, <Box key="spine" P={P} x={110} y={38} z={BZ + 4} w={4} d={2} h={2} c={['#2b2f35', '#131518', '#1e2125']} />, <path key="ring" d={`M${poly(outer).replaceAll(' ', 'L')}Z M${poly(inner).replaceAll(' ', 'L')}Z`} fill="#24272c" fillRule="evenodd" stroke="rgba(0,0,0,.4)" strokeWidth=".8" />, ...pixels)
      out.wires = [W('34', 41, 76, 'orange'), W('3V3', 36, 81.6, 'red'), W('GND', 46, 90.7, 'black'), W('18', 108, 50, 'green'), W('5', 116, 50, 'red')]
      out.labels = [{ at: pinAt('34'), text: 'GPIO 34', color: 'orange', dx: -78 }, { at: pinAt('18'), text: 'GPIO 18 · DATA', color: 'blue', dy: -34 }, { at: [112, 41, BZ + 47], text: 'LED RING', color: 'purple' }, { at: [41, 65, BZ + 10], text: 'POTENTIOMETER', color: 'orange', dy: 10 }]
      out.hit = [41, 65, BZ + 8]
      out.focus = [112, 40, 26]
      break
    }
    case 'rgb': {
      const [sx, sy] = P(107, 45, BZ + 17)
      const grad = `${st.uid}-ball`
      add(<Pot key="pot" P={P} x={34} y={58} input={input} />, <Box key="base" P={P} x={98} y={36} z={BZ} w={18} d={18} h={4} c={['#d29a63', '#94643a', '#b57d4b']} />, <defs key="d"><radialGradient id={grad} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor={on ? st.color : '#ddd8ee'} /><stop offset="1" stopColor={on ? st.color : '#a9a3bd'} stopOpacity=".9" /></radialGradient></defs>, <circle key="ball" cx={sx} cy={sy} r={P.s * 13} fill={`url(#${grad})`} stroke="rgba(28,32,40,.25)" />)
      if (on) add(<circle key="glow" className="iso-glow" cx={sx} cy={sy} r={P.s * 22} fill={st.color} />)
      out.wires = [W('34', 41, 76, 'orange'), W('18', 100, 62, 'red'), W('19', 107, 62, 'green'), W('21', 114, 62, 'blue')]
      out.labels = [{ at: pinAt('18'), text: 'GPIO 18 · 19 · 21', color: 'red', dy: -34 }, { at: [107, 45, BZ + 31], text: 'RGB LED', color: 'purple' }, { at: [41, 65, BZ + 10], text: 'POTENTIOMETER', color: 'orange', dy: 10 }]
      out.hit = [41, 65, BZ + 8]
      out.focus = [107, 45, 16]
      break
    }
    case 'light': {
      const dark = input < 30
      add(<Cyl key="ldr" P={P} x={84} y={30} r={4} h={3} top="#d9a35a" side="#9e6f33"><path d={`M${pt(P(81.5, 30, BZ + 3))} q${P.s},-${P.s} ${P.s * 2},0 t${P.s * 2},0`} stroke="#7a3d1f" fill="none" strokeWidth="1.4" /></Cyl>, <Resistor key="r" P={P} x={84} y={50} />, <Resistor key="r2" P={P} x={118} y={50} />, <Led key="led" P={P} x={118} y={30} color="#ffd34d" on={on && dark} />)
      out.wires = [W('34', 80, 62, 'orange'), W('3V3', 88, 10.4, 'red'), W('18', 118, 62, 'green'), W('GND', 130, 90.7, 'black')]
      out.labels = [{ at: pinAt('34'), text: 'GPIO 34 · LDR', color: 'orange', dx: -112 }, { at: [84, 30, BZ + 4], text: 'PHOTORESISTOR', color: 'yellow', dx: -116, dy: -30 }, { at: [118, 30, BZ + 9], text: 'NIGHT LED', color: 'green' }]
      out.sky = { at: [150, -30, 70], level: input }
      out.hit = [150, -30, 70]
      out.focus = [100, 30, 6]
      break
    }
    case 'distance': case 'parking': {
      const oy = Math.min(80, 20 + (st.distance ?? 50) * (kind === 'parking' ? 0.7 : 0.5))
      add(<Sonar key="sonar" P={P} x={96} y={10} />)
      if (on) add(<Waves key="w" P={P} at={[108, 16, BZ + 6]} color="#3a6fb0" className="iso-wave iso-wave-flat" />)
      if (kind === 'parking') {
        add(<polyline key="bay1" points={poly([P(92, 18, BZ + 0.1), P(92, 90, BZ + 0.1)])} stroke="#fff" strokeWidth="3" />, <polyline key="bay2" points={poly([P(126, 18, BZ + 0.1), P(126, 90, BZ + 0.1)])} stroke="#fff" strokeWidth="3" />, <Led key="lr" P={P} x={40} y={58} color="#ff5141" on={on && leds[0]} />, <Led key="lg" P={P} x={54} y={58} color="#4fdc84" on={on && leds[1]} />, <Car key="car" P={P} x={101} y={oy - 4} color="#3a6fb0" />)
      } else {
        add(<Box key="oled" P={P} x={34} y={26} z={BZ} w={26} d={16} h={3} c={['#1c1f24', '#0e0f11', '#16181b']} />, <polygon key="scr" points={poly([P(36, 28, BZ + 3.05), P(58, 28, BZ + 3.05), P(58, 40, BZ + 3.05), P(36, 40, BZ + 3.05)])} fill="#0d2b3a" />, <IsoText key="txt" P={P} x={47} y={36} z={BZ + 3.1} size={6} fill="#7fe0ff">{on ? `${st.distance}cm` : '-- cm'}</IsoText>, <Box key="ob" P={P} x={100} y={oy} z={BZ} w={16} d={10} h={14} c={['#e98a4b', '#a95625', '#c96c35']} />)
      }
      out.wires = [W('26', 104, 22, 'yellow'), W('27', 112, 22, 'green'), W('GND', 120, 22, 'black'), ...(kind === 'parking' ? [W('18', 40, 70, 'red'), W('19', 54, 70, 'green')] : [W('21', 40, 50, 'blue'), W('22', 48, 50, 'white')])]
      out.labels = [{ at: pinAt('26'), text: 'GPIO 26 · TRIG', color: 'yellow', dx: -118 }, { at: pinAt('27'), text: 'GPIO 27 · ECHO', color: 'green', dx: -118, dy: 8 }, { at: [108, 11, BZ + 13], text: 'HC-SR04', color: 'blue' }, kind === 'parking' ? { at: [47, 58, BZ + 9], text: 'RED · GREEN LED', color: 'red', dx: -130 } : { at: [47, 34, BZ + 3], text: 'OLED', color: 'ink', dx: -50 }]
      out.hit = [108, oy + 5, BZ + 6]
      out.focus = [108, 30, 8]
      break
    }
    case 'radar': {
      const sweep = on ? 20 + Math.abs(((t / 18) % 280) - 140) : 90
      const target = input * 1.8
      const c = [106, 30, BZ + 0.2]
      const fan = [P(...c), ...Array.from({ length: 19 }, (_, i) => { const a = (i * 10 * Math.PI) / 180; return P(c[0] + Math.cos(a) * 46, c[1] + Math.sin(a) * 46, c[2]) })]
      const sa = (sweep * Math.PI) / 180
      const ta = (target * Math.PI) / 180
      const hit = on && Math.abs(sweep - target) < 14
      const blip = P(c[0] + Math.cos(ta) * 30, c[1] + Math.sin(ta) * 30, c[2])
      add(<polygon key="fan" points={poly(fan)} fill="rgba(63,154,99,.12)" stroke="rgba(63,154,99,.45)" />, <line key="sw" x1={P(...c)[0]} y1={P(...c)[1]} x2={P(c[0] + Math.cos(sa) * 46, c[1] + Math.sin(sa) * 46, c[2])[0]} y2={P(c[0] + Math.cos(sa) * 46, c[1] + Math.sin(sa) * 46, c[2])[1]} stroke="#3f9a63" strokeWidth="3" />, <circle key="blip" cx={blip[0]} cy={blip[1]} r={hit ? 9 : 5} fill={hit ? '#e8692e' : '#e8692e88'} className={hit ? 'iso-glow-solid' : ''} />, <Servo key="servo" P={P} x={100} y={24} w={12} d={8} h={9} />, <Sonar key="sonar" P={P} x={94} y={24} />)
      out.wires = [W('18', 98, 40, 'orange'), W('26', 104, 18, 'yellow'), W('27', 112, 18, 'green')]
      out.labels = [{ at: pinAt('18'), text: 'SERVO · GPIO 18', color: 'orange', dx: -122 }, { at: [106, 25, BZ + 13], text: 'HC-SR04', color: 'blue' }, { at: [blip[0], blip[1]].length && [c[0] + Math.cos(ta) * 30, c[1] + Math.sin(ta) * 30, c[2]], text: hit ? 'TARGET FOUND' : `TARGET ${Math.round(target)}°`, color: 'red', dy: 6 }]
      out.hit = [c[0] + Math.cos(ta) * 30, c[1] + Math.sin(ta) * 30, c[2]]
      out.focus = [106, 40, 6]
      break
    }
    case 'motor': {
      const a = ((st.motorAngle ?? 0) * Math.PI) / 180
      const c = [102, 50, BZ + 13]
      const tire = loop(P, c, 13, 'xz', 36)
      const spokes = [0, 1, 2, 3].map((i) => { const s = a + (i * Math.PI) / 2; return P(c[0] + Math.cos(s) * 10, c[1] + 0.2, c[2] + Math.sin(s) * 10) })
      add(<Box key="drv" P={P} x={36} y={54} z={BZ} w={20} d={16} h={2.5} c={['#cf4a3c', '#8a2a20', '#ad3a2e']} />, <Box key="hs" P={P} x={42} y={58} z={BZ + 2.5} w={8} d={8} h={5} c={['#2b2f35', '#131518', '#1e2125']} />, <Box key="mot" P={P} x={88} y={30} z={BZ} w={26} d={12} h={10} c={['#eebd3c', '#a8821f', '#cc9f2c']} />, <polygon key="tire" points={poly(tire)} fill="#26292e" stroke="#111" />, <polygon key="rim" points={poly(loop(P, [c[0], c[1] + 0.1, c[2]], 9.5, 'xz', 36))} fill="#eceae4" />, ...spokes.map((p, i) => <line key={`s${i}`} x1={P(...c)[0]} y1={P(...c)[1]} x2={p[0]} y2={p[1]} stroke="#e8692e" strokeWidth={P.s * 1.3} strokeLinecap="round" />), <circle key="hub" cx={P(...c)[0]} cy={P(...c)[1]} r={P.s * 2.2} fill="#2d3b4a" />)
      out.wires = [W('18', 40, 74, 'orange'), W('19', 46, 74, 'yellow'), W('21', 52, 74, 'blue'), W('GND', 56, 54, 'black')]
      out.labels = [{ at: pinAt('18'), text: 'GPIO 18 · PWM', color: 'orange', dx: -112 }, { at: [46, 62, BZ + 3], text: 'H-BRIDGE', color: 'red', dx: -88, dy: 8 }, { at: [101, 36, BZ + 10], text: `DC MOTOR · ${st.speed ?? 0}%`, color: 'yellow', dy: -40 }]
      out.hit = [102, 50, BZ + 13]
      out.focus = [100, 44, 12]
      break
    }
    case 'gate': {
      const a = ((st.angle ?? 0) * Math.PI) / 180
      const pv = [70, 46, BZ + 10]
      const end = P(pv[0] + Math.cos(a) * 66, pv[1], pv[2] + Math.sin(a) * 66)
      const p0 = P(...pv)
      add(<Box key="p1" P={P} x={112} y={14} z={BZ} w={4} d={4} h={14} c={['#2b2f35', '#131518', '#1e2125']} />, <Servo key="servo" P={P} x={62} y={40} />)
      if (!st.active) add(<line key="beam" className="iso-dash" x1={P(114, 18, BZ + 10)[0]} y1={P(114, 18, BZ + 10)[1]} x2={P(114, 76, BZ + 10)[0]} y2={P(114, 76, BZ + 10)[1]} stroke="#e2493b" strokeWidth="2.4" strokeDasharray="5 5" />)
      if (st.active) add(<Car key="car" P={P} x={106} y={38} />)
      add(<line key="boom" x1={p0[0]} y1={p0[1]} x2={end[0]} y2={end[1]} stroke="#f8f4ec" strokeWidth={P.s * 2.6} strokeLinecap="round" />, <line key="stripes" x1={p0[0]} y1={p0[1]} x2={end[0]} y2={end[1]} stroke="#e2493b" strokeWidth={P.s * 2.6} strokeDasharray="12 12" />, <circle key="pivot" cx={p0[0]} cy={p0[1]} r={P.s * 2.4} fill="#2d3b4a" />, <Box key="p2" P={P} x={112} y={74} z={BZ} w={4} d={4} h={14} c={['#2b2f35', '#131518', '#1e2125']} />)
      out.wires = [W('18', 64, 60, 'orange'), W('23', 116, 86, 'green')]
      out.labels = [{ at: pinAt('18'), text: 'SERVO · GPIO 18', color: 'orange', dx: -122 }, { at: [114, 76, BZ + 14], text: 'IR RECEIVER · GPIO 23', color: 'green', dy: 6 }, { at: [pv[0] + Math.cos(a) * 50, pv[1], pv[2] + Math.sin(a) * 50], text: `BOOM ${st.angle ?? 0}°`, color: 'red' }]
      out.hit = [112, 46, BZ + 8]
      out.focus = [92, 46, 18]
      break
    }
    case 'pump': {
      const wet = input / 100
      const soil = `rgb(${Math.round(176 - wet * 90)} ${Math.round(132 - wet * 70)} ${Math.round(92 - wet * 50)})`
      const [lx, ly] = P(112, 36, BZ + 13)
      add(<Box key="pump" P={P} x={52} y={56} z={BZ} w={12} d={16} h={9} c={['#3e78c0', '#2a5793', '#336aae']} />, <path key="tube" d={`M${pt(P(58, 56, BZ + 9))} C${pt(P(60, 30, BZ + 40))} ${pt(P(108, 30, BZ + 34))} ${pt(P(110, 34, BZ + 15))}`} stroke="#bfe0ee" strokeWidth={P.s * 1.4} fill="none" strokeLinecap="round" />, <Cyl key="pot" P={P} x={112} y={36} r={11} h={12} top={soil} side="#c76a3f" />, <Box key="probe" P={P} x={116} y={38} z={BZ + 6} w={3} d={1} h={12} c={['#3f9a63', '#28683f', '#348553']} />, ...[[-8, -10, -20], [6, -14, 22], [-2, -22, -4]].map(([dx, dy, r]) => <ellipse key={`${dx}${dy}`} cx={lx + dx} cy={ly + dy} rx="9" ry="15" transform={`rotate(${r} ${lx + dx} ${ly + dy})`} fill="#4aa86b" stroke="#2c6e43" strokeWidth="1.4" />))
      if (on && st.active) add(<g key="drops" className="iso-drops" fill="#58b6dd">{[0, 1, 2].map((i) => <circle key={i} style={{ animationDelay: `${i * 0.3}s` }} cx={P(110, 34, BZ + 15)[0] - 2 + i * 3} cy={P(110, 34, BZ + 15)[1]} r="3" />)}</g>)
      out.wires = [W('34', 118, 52, 'orange'), W('18', 56, 76, 'blue'), W('GND', 62, 76, 'black')]
      out.labels = [{ at: pinAt('34'), text: 'GPIO 34 · MOISTURE', color: 'orange', dx: -148 }, { at: [58, 64, BZ + 9], text: st.active ? 'PUMP ON' : 'PUMP · GPIO 18', color: 'blue', dx: -120, dy: 6 }, { at: [112, 36, BZ + 34], text: `SOIL ${Math.round(input)}%`, color: 'green' }]
      out.hit = [112, 36, BZ + 12]
      out.focus = [100, 40, 14]
      break
    }
    case 'keypad': {
      const keys = '123456789*0#'
      add(<Box key="pad" P={P} x={70} y={18} z={BZ} w={34} d={46} h={2} c={['#262a30', '#111316', '#1b1e22']} />)
      for (let i = 0; i < 12; i += 1) {
        const kx = 73 + (i % 3) * 10.5
        const ky = 21 + Math.floor(i / 3) * 10.5
        const pressed = on && st.code?.includes(keys[i])
        add(<Box key={`k${i}`} P={P} x={kx} y={ky} z={BZ + 2} w={8} d={8} h={pressed ? 0.6 : 1.6} c={pressed ? ['#f2a065', '#b8642c', '#d47c40'] : ['#efe9dc', '#a9a291', '#cbc4b3']} />, <IsoText key={`t${i}`} P={P} x={kx + 4} y={ky + 5.5} z={BZ + (pressed ? 2.65 : 3.65)} size={4.6} fill="#2d3b4a">{keys[i]}</IsoText>)
      }
      add(<Box key="lcd" P={P} x={34} y={24} z={BZ} w={26} d={14} h={3} c={['#3a6b55', '#1f4434', '#2b5a46']} />, <polygon key="scr" points={poly([P(36, 26, BZ + 3.05), P(58, 26, BZ + 3.05), P(58, 36, BZ + 3.05), P(36, 36, BZ + 3.05)])} fill={st.active ? '#c8f1a8' : '#a9d98c'} />, <IsoText key="code" P={P} x={47} y={33} z={BZ + 3.1} size={5.5} fill="#24402f">{st.active ? 'OPEN' : (st.code || '').padEnd(4, '_')}</IsoText>, <Servo key="servo" P={P} x={120} y={30} w={10} d={12} h={9} />, <Box key="bolt" P={P} x={st.active ? 130 : 124} y={34} z={BZ + 3} w={14} d={4} h={3} c={['#d0d5d9', '#7f868c', '#a2a9ae']} />)
      out.wires = [W('13', 76, 68, 'orange'), W('14', 84, 68, 'yellow'), W('21', 92, 68, 'green'), W('25', 124, 50, 'blue')]
      out.labels = [{ at: [87, 41, BZ + 4], text: 'KEYPAD 4×3', color: 'ink', dy: -60 }, { at: [47, 30, BZ + 3], text: 'LCD', color: 'green', dx: -48 }, { at: [125, 36, BZ + 9], text: st.active ? 'LOCK OPEN' : 'LOCK SERVO', color: st.active ? 'green' : 'blue' }]
      out.focus = [84, 40, 4]
      break
    }
    case 'solar': {
      const a = ((180 - input * 1.8) * Math.PI) / 180
      const tilt = a - Math.PI / 2
      const c = [100, 46, BZ + 22]
      const u = [Math.cos(tilt) * 16, 0, Math.sin(tilt) * 16]
      const corner = (su, sv) => P(c[0] + u[0] * su, c[1] + 12 * sv, c[2] + u[2] * su)
      add(<Servo key="servo" P={P} x={95} y={40} w={10} d={12} h={8} />, <Cyl key="post" P={P} x={100} y={46} z={BZ + 8} r={1.6} h={13} top="#9aa1a7" side="#6d7479" />, <polygon key="panel" points={poly([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)])} fill="#24427a" stroke="#c9d3e6" strokeWidth="2" />, <polyline key="g1" points={poly([corner(0, -1), corner(0, 1)])} stroke="#6d8fcf" />, <polyline key="g2" points={poly([corner(-1, 0), corner(1, 0)])} stroke="#6d8fcf" />, <Cyl key="l1" P={P} x={60} y={30} r={3} h={3} top="#d9a35a" side="#9e6f33" />, <Cyl key="l2" P={P} x={60} y={60} r={3} h={3} top="#d9a35a" side="#9e6f33" />)
      out.wires = [W('34', 60, 40, 'orange'), W('35', 60, 70, 'yellow'), W('18', 96, 58, 'blue')]
      out.labels = [{ at: pinAt('34'), text: 'LDR · GPIO 34 / 35', color: 'orange', dx: -140 }, { at: [100, 46, BZ + 30], text: 'SOLAR PANEL', color: 'blue' }, { at: [100, 40, BZ + 4], text: 'SERVO · GPIO 18', color: 'ink', dy: 6 }]
      out.sky = { at: [100 + Math.cos(a) * 80, 46 - 40, BZ + 30 + Math.sin(a) * 50], level: 100 }
      out.hit = out.sky.at
      out.focus = [100, 46, 22]
      break
    }
    case 'robot': {
      const yaw = ((st.angle ?? 90) * Math.PI) / 180
      const dir = (r, z) => [96 + Math.cos(yaw) * r, 46 + Math.sin(yaw) * r, z]
      const sh = P(96, 46, BZ + 16)
      const el = P(...dir(20, BZ + 24))
      const wr = P(...dir(32, BZ + 12))
      const pick = [96 + Math.cos(0.7) * 32, 46 + Math.sin(0.7) * 32]
      const drop = [96 + Math.cos(2.2) * 32, 46 + Math.sin(2.2) * 32]
      const carrying = on && yaw > 0.9 && yaw < 2.1
      add(<Box key="tray" P={P} x={drop[0] - 7} y={drop[1] - 7} z={BZ} w={14} d={14} h={2} c={['#d29a63', '#94643a', '#b57d4b']} />, !carrying && <Box key="cube" P={P} x={pick[0] - 3.5} y={pick[1] - 3.5} z={BZ} w={7} d={7} h={7} c={['#e8692e', '#a5481c', '#c85a25']} />, <Cyl key="base" P={P} x={96} y={46} r={9} h={6} top="#2d3b4a" side="#1a232d" />, <Cyl key="col" P={P} x={96} y={46} z={BZ + 6} r={3} h={10} top="#e8bf38" side="#b38f20" />, <path key="arm" d={`M${pt(sh)}L${pt(el)}L${pt(wr)}`} stroke="#e8bf38" strokeWidth={P.s * 3} fill="none" strokeLinecap="round" strokeLinejoin="round" />, <circle key="j1" cx={sh[0]} cy={sh[1]} r={P.s * 2.4} fill="#2d3b4a" />, <circle key="j2" cx={el[0]} cy={el[1]} r={P.s * 2.2} fill="#2d3b4a" />, <path key="grip" d={`M${wr[0] - 7},${wr[1] + 9}L${wr[0]},${wr[1]}L${wr[0] + 7},${wr[1] + 9}`} stroke="#2d3b4a" strokeWidth={P.s * 1.2} fill="none" strokeLinecap="round" />)
      if (carrying) add(<Box key="held" P={P} x={dir(32)[0] - 3} y={dir(32)[1] - 3} z={BZ + 3} w={6} d={6} h={6} c={['#e8692e', '#a5481c', '#c85a25']} />)
      out.wires = [W('18', 88, 62, 'orange'), W('19', 96, 62, 'yellow')]
      out.labels = [{ at: pinAt('18'), text: 'BASE · GPIO 18', color: 'orange', dx: -116 }, { at: dir(32, BZ + 12), text: 'GRIPPER · GPIO 19', color: 'yellow' }, { at: [pick[0], pick[1], BZ + 7], text: 'PICK', color: 'red', dy: 6 }, { at: [drop[0], drop[1], BZ + 2], text: 'PLACE', color: 'green', dx: -60, dy: 6 }]
      out.focus = [96, 46, 14]
      break
    }
    default:
      break
  }
  return out
}

export default function IsoScene({ lesson, state, running, elapsed = 0, zoom = 1, labels = true, onHitDown }) {
  const uid = useId().replaceAll(':', '')
  const kind = lesson.simulation
  const P = projector(2.85, 476, 214)
  const st = { ...state, running, uid }
  const s = scene(kind, st, P, elapsed)
  const dim = kind === 'light' ? Math.max(0, (40 - (state.input ?? 0)) / 40) * 0.28 : 0
  const hit = s.hit && P(...s.hit)
  return (
    <svg className="iso-scene" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${lesson.title}: ${state.status}`}>
      <g transform={`translate(450 300) scale(${zoom}) translate(-450 -300)`}>
        <ellipse cx="470" cy="420" rx="430" ry="120" fill="rgba(160,120,70,.08)" />
        {s.sky && <Sun P={P} at={s.sky.at} level={s.sky.level} />}
        <Esp32 P={P} ledOn={kind === 'board' && running && state.leds?.[0]} />
        <Breadboard P={P} />
        {s.parts.filter(Boolean).map((part, i) => <g key={i}>{part}</g>)}
        {s.wires.map((w, i) => <Wire key={i} P={P} a={w.a} b={w.b} color={w.color} />)}
        {dim > 0 && <rect x="-200" y="-200" width="1300" height="1000" fill="#1b2a4a" opacity={dim} pointerEvents="none" />}
        {labels && s.labels.map((l) => <Callout key={l.text} P={P} {...l} />)}
        {hit && onHitDown && <circle className="iso-hit" cx={hit[0]} cy={hit[1]} r="42" fill="transparent" onPointerDown={onHitDown} />}
      </g>
    </svg>
  )
}

const THUMB_STATE = { running: true, leds: [true, true], level: 9, active: true, color: 'hsl(300 88% 54%)', frequency: 520, note: 2, distance: 30, detected: true, speed: 60, motorAngle: 30, angle: 70, code: '12', input: 60, heartbeat: 3 }

export function LessonThumb({ kind }) {
  const probe = scene(kind, THUMB_STATE, projector(1, 0, 0), 0)
  const [fx, fy, fz] = probe.focus
  const s = kind === 'board' ? 0.95 : 0.78
  const P = projector(s, 0, 0)
  const [cx, cy] = P(fx, fy, fz)
  const T = projector(s, 48 - cx, 34 - cy)
  const parts = kind === 'board' ? [<Esp32 key="b" P={T} ledOn />] : scene(kind, { ...THUMB_STATE, uid: `t${kind}` }, T, 900).parts
  return <svg className="lesson-thumb" viewBox="0 0 96 64" aria-hidden="true">{parts.filter(Boolean).map((part, i) => <g key={i}>{part}</g>)}</svg>
}
