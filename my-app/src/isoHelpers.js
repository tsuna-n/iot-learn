const COS = 0.8660254

export function projector(s, cx, cy) {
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

export const WIRE = {
  red: ['#e2493b', '#9b2b21'], green: ['#47a96a', '#2a6b42'], black: ['#353940', '#111316'], orange: ['#f08a2b', '#ad5c12'],
  blue: ['#3e78c6', '#244a84'], yellow: ['#e8bf38', '#a5821a'], white: ['#eee7d8', '#a39a88'], purple: ['#8d6cc9', '#5b4389'],
}
export const DOT = { orange: '#e8692e', blue: '#3a6fb0', purple: '#8a62c6', green: '#3f9a63', red: '#d9493b', ink: '#2d3b4a', yellow: '#d6a51f' }

export const FRONT = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', '13']
export const BACK = ['GND', '23', '22', 'TX', 'RX', '21', 'G2', '19', '18', '5', '17', '16', '4', '0']
export const BOARD = { x0: -80, x1: -16, y0: 62, y1: 88 }

export function pinAt(name) {
  const front = FRONT.indexOf(name)
  const index = front >= 0 ? front : BACK.indexOf(name)
  const y = front >= 0 ? BOARD.y1 - 1.8 : BOARD.y0 + 1.8
  return [BOARD.x1 - 3.5 - Math.max(0, index) * 4.3, y, 9.2]
}

export { pt, poly, loop }