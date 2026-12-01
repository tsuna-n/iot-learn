/**
 * ScenerySvg — Parametric decorative drafting frame and desert illustrations
 * matching learn-esp32.vercel.app's exact artboard background SVG.
 */

const BASE_W = 1672
const BASE_H = 941

type Anchor = 'lt' | 'ct' | 'rt' | 'lb' | 'rb'

interface SceneryShape {
  cls: string
  a?: Anchor
  min?: number
  closed?: boolean
  p?: Array<[number, number, Anchor, number]>
  d?: string
  circle?: [number, number, number]
  dots?: [number, number, number, number, number, number]
}

const SHAPES: SceneryShape[] = [
  {
    cls: 'frame',
    closed: true,
    p: [
      [118, 112, 'lt', 20],
      [600, 112, 'ct', 6],
      [616, 96, 'ct', 6],
      [744, 96, 'ct', 6],
      [760, 112, 'ct', 6],
      [1156, 112, 'rt', 20],
      [1156, 772, 'rb', 20],
      [520, 772, 'lb', 6],
      [504, 788, 'lb', 6],
      [274, 788, 'lb', 6],
      [258, 772, 'lb', 6],
      [118, 772, 'lb', 20],
    ],
  },
  { cls: 'ring-o', a: 'lt', min: 1270, circle: [563, 27, 5] },
  { cls: 'ring-n', a: 'lt', min: 1270, circle: [547, 41, 3.6] },
  { cls: 'teal', a: 'lt', min: 1270, d: 'M568 62C612 16 694 12 750 64' },
  { cls: 'dots', a: 'lt', min: 1420, dots: [770, 26, 7, 5, 15, 1.4] },
  { cls: 'sun', a: 'rt', min: 1330, circle: [951, 56, 19] },
  { cls: 'hill', a: 'rt', min: 1330, d: 'M940 108 992 64l22 18 48-48 36 34 20-14 32 32' },
  { cls: 'cactus', a: 'rt', min: 1330, d: 'M1004 105V86M1004 98h4.5a2.5 2.5 0 0 0 2.5-2.5V92' },
  { cls: 'orange', a: 'rt', min: 1330, d: 'm1046 121 7 7 7-7' },
  { cls: 'dot-teal', a: 'lt', circle: [150, 292, 5] },
  { cls: 'ochre', a: 'lt', d: 'M122 334q9-11 18 0t18 0 18 0 18 0' },
  { cls: 'dots-o', a: 'lt', dots: [141, 374, 2, 5, 13, 1.6] },
  { cls: 'teal', a: 'lt', d: 'M152 452v68l-30 20' },
  { cls: 'teal-soft', a: 'lt', d: 'm122 498 40 26v44l-40 24' },
  { cls: 'dots-o', a: 'lb', dots: [400, 779, 7, 1, 14, 1.5] },
  { cls: 'teal', a: 'rb', d: 'M936 772l22 22h72' },
  { cls: 'dots-t', a: 'rb', dots: [1046, 794, 3, 1, 10, 1.7] },
  { cls: 'orange', a: 'rb', d: 'M1096 808l14-16M1110 808l14-16' },
]

function anchorPoint(a: Anchor, x: number, y: number, dx: number, dy: number): [number, number] {
  const ax = a[0] === 'c' ? 0.5 : a[0] === 'r' ? 1 : 0
  const ay = a[1] === 'm' ? 0.5 : a[1] === 'b' ? 1 : 0
  return [x + dx * ax, y + dy * ay]
}

function roundedPolyPath(pts: Array<[number, number, number]>, closed: boolean): string {
  const n = pts.length
  const at = (i: number) => pts[(i + n) % n]
  let out = ''
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = pts[i]
    if (!(r && (closed || (i > 0 && i < n - 1)))) {
      out += `${i ? 'L' : 'M'}${x} ${y} `
      continue
    }
    const [px, py] = at(i - 1)
    const [nx, ny] = at(i + 1)
    const dp = Math.hypot(px - x, py - y) || 1
    const dn = Math.hypot(nx - x, ny - y) || 1
    const h = Math.min(r, dp / 2, dn / 2)
    const s1x = x + ((px - x) / dp) * h
    const s1y = y + ((py - y) / dp) * h
    const s2x = x + ((nx - x) / dn) * h
    const s2y = y + ((ny - y) / dn) * h
    out += `${i ? 'L' : 'M'}${s1x} ${s1y} Q${x} ${y} ${s2x} ${s2y} `
  }
  return out + (closed ? 'Z' : '')
}

export function ScenerySvg({ width = BASE_W, height = BASE_H }: { width?: number; height?: number }) {
  const dx = width - BASE_W
  const dy = height - BASE_H

  return (
    <svg className="scenery" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {SHAPES.map((shape, idx) => {
        if (shape.min && width < shape.min) return null
        if (shape.p) {
          const pts: Array<[number, number, number]> = shape.p.map(([x, y, a, r]) => [
            ...anchorPoint(a, x, y, dx, dy),
            r,
          ])
          return <path key={idx} d={roundedPolyPath(pts, Boolean(shape.closed))} className={shape.cls} />
        }
        const [tx, ty] = anchorPoint(shape.a ?? 'lt', 0, 0, dx, dy)
        const dotCircles: Array<{ cx: number; cy: number; r: number }> = []
        if (shape.dots) {
          const [ox, oy, cols, rows, step, r] = shape.dots
          for (let c = 0; c < cols; c++) {
            for (let row = 0; row < rows; row++) {
              dotCircles.push({ cx: ox + c * step, cy: oy + row * step, r })
            }
          }
        }
        return (
          <g key={idx} className={shape.cls} transform={`translate(${tx} ${ty})`}>
            {shape.d && <path d={shape.d} />}
            {shape.circle && (
              <circle cx={shape.circle[0]} cy={shape.circle[1]} r={shape.circle[2]} />
            )}
            {dotCircles.map((d, di) => (
              <circle key={di} cx={d.cx} cy={d.cy} r={d.r} />
            ))}
          </g>
        )
      })}
    </svg>
  )
}
