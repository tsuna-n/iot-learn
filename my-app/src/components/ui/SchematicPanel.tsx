/**
 * Vector Circuit Schematic Renderer
 * Generates clean IEEE-style schematic SVG diagrams directly from each lesson's SchematicSpec.
 */

import type { SchematicSpec } from '../../engine/lessonScenes.ts'

interface SchematicPanelProps {
  schematic: SchematicSpec
  compact?: boolean
  onExpand?: () => void
  onClose?: () => void
}

export function SchematicSvg({ schematic, compact = false }: { schematic: SchematicSpec; compact?: boolean }) {
  const branches = schematic.branches
  const rowH = 56
  const topPad = 24
  const height = Math.max(130, topPad * 2 + branches.length * rowH)
  const width = 460
  const boardX = 16
  const boardW = 104
  const boardH = Math.max(88, branches.length * rowH + 14)
  const boardY = (height - boardH) / 2

  return (
    <svg
      className={compact ? 'schematic-svg is-compact' : 'schematic-svg'}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Circuit schematic for ${schematic.boardLabel}`}
    >
      {/* ESP32 MCU Block */}
      <rect
        x={boardX}
        y={boardY}
        width={boardW}
        height={boardH}
        rx="8"
        fill="#fdfbf7"
        stroke="#273645"
        strokeWidth="2"
      />
      <text
        x={boardX + boardW / 2}
        y={boardY + 20}
        textAnchor="middle"
        fill="#1e2d3d"
        fontSize="11"
        fontWeight="800"
        fontFamily="Manrope, sans-serif"
      >
        {schematic.boardLabel}
      </text>

      {/* Branches */}
      {branches.map((branch, bi) => {
        const y = topPad + bi * rowH + rowH / 2
        const startX = boardX + boardW
        const count = branch.elements.length
        const span = width - startX - 28
        const step = count > 0 ? span / count : span

        return (
          <g key={`${branch.pin}-${bi}`}>
            {/* Pin label inside MCU box */}
            <circle cx={startX} cy={y} r="3.5" fill={branch.color} />
            <text
              x={startX - 8}
              y={y + 3.5}
              textAnchor="end"
              fill="#3d4f60"
              fontSize="9.5"
              fontWeight="600"
              fontFamily="DM Mono, monospace"
            >
              {branch.pin}
            </text>

            {/* Continuous branch line */}
            <line
              x1={startX + 4}
              y1={y}
              x2={startX + span - step * 0.25}
              y2={y}
              stroke={branch.color}
              strokeWidth="2"
            />

            {/* Elements along branch */}
            {branch.elements.map((el, ei) => {
              const cx = startX + step * (ei + 0.5)
              if (el.kind === 'resistor') {
                return (
                  <g key={ei}>
                    <rect x={cx - 22} y={y - 8} width="44" height="16" rx="2" fill="#fdfbf7" />
                    <path
                      d={`M${cx - 22} ${y} l4 -7 l7 14 l7 -14 l7 14 l7 -14 l6 7 l6 0`}
                      fill="none"
                      stroke="#273645"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <text x={cx} y={y - 12} textAnchor="middle" fill="#4c5c6b" fontSize="9" fontFamily="DM Mono, monospace">
                      {el.label}
                    </text>
                  </g>
                )
              }

              if (el.kind === 'led') {
                const c = el.color ?? '#ef4444'
                return (
                  <g key={ei}>
                    <polygon
                      points={`${cx - 10},${y - 9} ${cx - 10},${y + 9} ${cx + 8},${y}`}
                      fill={c}
                      stroke="#273645"
                      strokeWidth="1.6"
                    />
                    <line x1={cx + 8} y1={y - 9} x2={cx + 8} y2={y + 9} stroke="#273645" strokeWidth="2" />
                    {/* Emitted light arrows */}
                    <path d={`M${cx - 2} ${y - 12} l5 -6 m-1 0 l3 0 l-1 3`} stroke={c} strokeWidth="1.4" fill="none" />
                    <path d={`M${cx + 5} ${y - 11} l5 -6 m-1 0 l3 0 l-1 3`} stroke={c} strokeWidth="1.4" fill="none" />
                    <text x={cx} y={y + 21} textAnchor="middle" fill="#3a4a58" fontSize="9" fontWeight="600">
                      {el.label}
                    </text>
                  </g>
                )
              }

              if (el.kind === 'gnd') {
                return (
                  <g key={ei}>
                    <line x1={cx - 12} y1={y} x2={cx} y2={y} stroke="#273645" strokeWidth="2" />
                    <line x1={cx} y1={y} x2={cx} y2={y + 10} stroke="#273645" strokeWidth="2" />
                    <line x1={cx - 10} y1={y + 10} x2={cx + 10} y2={y + 10} stroke="#273645" strokeWidth="2" />
                    <line x1={cx - 6} y1={y + 14} x2={cx + 6} y2={y + 14} stroke="#273645" strokeWidth="1.7" />
                    <line x1={cx - 2.5} y1={y + 18} x2={cx + 2.5} y2={y + 18} stroke="#273645" strokeWidth="1.5" />
                    <text x={cx} y={y - 8} textAnchor="middle" fill="#4c5c6b" fontSize="8.5" fontFamily="DM Mono, monospace">
                      {el.label}
                    </text>
                  </g>
                )
              }

              if (el.kind === 'switch') {
                return (
                  <g key={ei}>
                    <rect x={cx - 18} y={y - 10} width="36" height="20" fill="#fdfbf7" />
                    <circle cx={cx - 14} cy={y} r="3" fill="#fdfbf7" stroke="#273645" strokeWidth="1.6" />
                    <circle cx={cx + 14} cy={y} r="3" fill="#fdfbf7" stroke="#273645" strokeWidth="1.6" />
                    <line x1={cx - 11} y1={y - 2} x2={cx + 11} y2={y - 10} stroke="#273645" strokeWidth="2" />
                    <text x={cx} y={y + 18} textAnchor="middle" fill="#3a4a58" fontSize="9" fontWeight="600">
                      {el.label}
                    </text>
                  </g>
                )
              }

              // Generic IC / Sensor / Actuator / VCC block
              return (
                <g key={ei}>
                  <rect
                    x={cx - 38}
                    y={y - 14}
                    width="76"
                    height="28"
                    rx="6"
                    fill={el.kind === 'vcc' ? '#fef2f2' : '#f4efe4'}
                    stroke={el.kind === 'vcc' ? '#dc4a38' : '#273645'}
                    strokeWidth="1.6"
                  />
                  <text x={cx} y={y + (el.sublabel ? -1 : 3.5)} textAnchor="middle" fill="#1e2d3d" fontSize="9" fontWeight="700">
                    {el.label}
                  </text>
                  {el.sublabel && (
                    <text x={cx} y={y + 10} textAnchor="middle" fill="#64748b" fontSize="7.5" fontFamily="DM Mono, monospace">
                      {el.sublabel}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}

export function SchematicPanel({ schematic, compact = false, onExpand, onClose }: SchematicPanelProps) {
  if (compact) {
    return (
      <div className="schematic-mini-card" role="region" aria-label="Schematic preview">
        <div className="schematic-mini-head">
          <button type="button" className="schematic-mini-title" onClick={onExpand} title="Expand schematic">
            <span>SCHEMATIC</span>
          </button>
          {onClose && (
            <button type="button" className="mini-close-btn" onClick={onClose} aria-label="Hide schematic preview">
              ×
            </button>
          )}
        </div>
        <button type="button" className="schematic-mini-body" onClick={onExpand} aria-label="Open full schematic">
          <SchematicSvg schematic={schematic} compact />
        </button>
      </div>
    )
  }

  return (
    <div className="schematic-full">
      <SchematicSvg schematic={schematic} />
      {schematic.notes.length > 0 && (
        <div className="schematic-notes">
          {schematic.notes.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </div>
      )}
    </div>
  )
}
