/**
 * SchematicPanel — Draggable & resizable floating schematic card + full modal view
 * styled identically to learn-esp32.vercel.app's .schematic-card.
 */

import { type PointerEvent as ReactPointerEvent, useState } from 'react'
import type { SchematicSpec } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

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
        className="sch-esp"
        x={boardX}
        y={boardY}
        width={boardW}
        height={boardH}
        rx="8"
      />
      <text
        x={boardX + boardW / 2}
        y={boardY + 20}
        textAnchor="middle"
        fill="#0f2239"
        fontSize="12"
        fontWeight="700"
      >
        {schematic.boardLabel}
      </text>

      {branches.map((branch, bi) => {
        const y = topPad + bi * rowH + rowH / 2
        const startX = boardX + boardW
        const count = branch.elements.length
        const span = width - startX - 28
        const step = count > 0 ? span / count : span

        return (
          <g key={`${branch.pin}-${bi}`}>
            <circle cx={startX} cy={y} r="3.5" fill={branch.color} />
            <text
              x={startX - 8}
              y={y + 4}
              textAnchor="end"
              fill="#0f2239"
              fontSize="10.5"
              fontWeight="600"
            >
              {branch.pin}
            </text>

            <line
              x1={startX + 4}
              y1={y}
              x2={startX + span - step * 0.25}
              y2={y}
              stroke={branch.color}
              strokeWidth="2"
            />

            {branch.elements.map((el, ei) => {
              const cx = startX + step * (ei + 0.5)
              if (el.kind === 'resistor') {
                return (
                  <g key={ei}>
                    <rect x={cx - 22} y={y - 8} width="44" height="16" rx="2" fill="#fffbf6" />
                    <path
                      d={`M${cx - 22} ${y} l4 -7 l7 14 l7 -14 l7 14 l7 -14 l6 7 l6 0`}
                      fill="none"
                      stroke="#24324a"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <text x={cx} y={y - 12} textAnchor="middle" fill="#6e7277" fontSize="10">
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
                      stroke="#24324a"
                      strokeWidth="1.6"
                    />
                    <line x1={cx + 8} y1={y - 9} x2={cx + 8} y2={y + 9} stroke="#24324a" strokeWidth="2" />
                    <path d={`M${cx - 2} ${y - 12} l5 -6 m-1 0 l3 0 l-1 3`} stroke={c} strokeWidth="1.4" fill="none" />
                    <path d={`M${cx + 5} ${y - 11} l5 -6 m-1 0 l3 0 l-1 3`} stroke={c} strokeWidth="1.4" fill="none" />
                    <text x={cx} y={y + 21} textAnchor="middle" fill="#0f2239" fontSize="10" fontWeight="600">
                      {el.label}
                    </text>
                  </g>
                )
              }

              if (el.kind === 'gnd') {
                return (
                  <g key={ei}>
                    <line x1={cx - 12} y1={y} x2={cx} y2={y} stroke="#24324a" strokeWidth="2" />
                    <line x1={cx} y1={y} x2={cx} y2={y + 10} stroke="#24324a" strokeWidth="2" />
                    <line x1={cx - 10} y1={y + 10} x2={cx + 10} y2={y + 10} stroke="#24324a" strokeWidth="2" />
                    <line x1={cx - 6} y1={y + 14} x2={cx + 6} y2={y + 14} stroke="#24324a" strokeWidth="1.7" />
                    <line x1={cx - 2.5} y1={y + 18} x2={cx + 2.5} y2={y + 18} stroke="#24324a" strokeWidth="1.5" />
                    <text x={cx} y={y - 8} textAnchor="middle" fill="#6e7277" fontSize="9.5">
                      {el.label}
                    </text>
                  </g>
                )
              }

              if (el.kind === 'switch') {
                return (
                  <g key={ei}>
                    <rect x={cx - 18} y={y - 10} width="36" height="20" fill="#fffbf6" />
                    <circle cx={cx - 14} cy={y} r="3" fill="#fffbf6" stroke="#24324a" strokeWidth="1.6" />
                    <circle cx={cx + 14} cy={y} r="3" fill="#fffbf6" stroke="#24324a" strokeWidth="1.6" />
                    <line x1={cx - 11} y1={y - 2} x2={cx + 11} y2={y - 10} stroke="#24324a" strokeWidth="2" />
                    <text x={cx} y={y + 18} textAnchor="middle" fill="#0f2239" fontSize="10" fontWeight="600">
                      {el.label}
                    </text>
                  </g>
                )
              }

              return (
                <g key={ei}>
                  <rect
                    className="sch-box"
                    x={cx - 38}
                    y={y - 14}
                    width="76"
                    height="28"
                    rx="6"
                    style={el.kind === 'vcc' ? { fill: '#fef2f2', stroke: '#d64a3a' } : undefined}
                  />
                  <text x={cx} y={y + (el.sublabel ? -1 : 3.5)} textAnchor="middle" fill="#0f2239" fontSize="10" fontWeight="700">
                    {el.label}
                  </text>
                  {el.sublabel && (
                    <text x={cx} y={y + 10} textAnchor="middle" fill="#6e7277" fontSize="8.5">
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

function CompactSchematicCard({ schematic, onExpand, onClose }: Omit<SchematicPanelProps, 'compact'>) {
  const [size, setSize] = useState({ w: 196, h: 134 })
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [moving, setMoving] = useState(false)
  const [resizing, setResizing] = useState(false)

  function startResize(e: ReactPointerEvent) {
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    const startY = e.clientY
    const startW = size.w
    const startH = size.h
    setResizing(true)

    const onMove = (ev: PointerEvent) => {
      const dx = startX - ev.clientX
      const dy = startY - ev.clientY
      setSize({
        w: Math.max(168, Math.min(440, startW + dx)),
        h: Math.max(114, Math.min(310, startH + dy)),
      })
    }
    const onUp = () => {
      setResizing(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  function startMove(e: ReactPointerEvent) {
    if ((e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    const startX = e.clientX
    const startY = e.clientY
    const orig = { ...offset }
    setMoving(true)

    const onMove = (ev: PointerEvent) => {
      setOffset({
        x: orig.x + (ev.clientX - startX),
        y: orig.y + (ev.clientY - startY),
      })
    }
    const onUp = () => {
      setMoving(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <section
      className={`schematic-card${moving ? ' is-moving' : ''}${resizing ? ' is-resizing' : ''}`}
      aria-label="Schematic"
      style={{
        width: `${size.w}px`,
        height: `${size.h}px`,
        transform: offset.x || offset.y ? `translate(${offset.x}px, ${offset.y}px)` : undefined,
      }}
      onPointerDown={startMove}
    >
      <header className="sch-head">
        <button
          type="button"
          className="sch-grip"
          title="Drag to resize"
          aria-label="Resize the schematic"
          onPointerDown={startResize}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M1.5 6.5 6.5 1.5M1.5 10.5 10.5 1.5" />
          </svg>
        </button>
        <h2 onDoubleClick={onExpand}>Schematic</h2>
        {onClose && (
          <button
            type="button"
            className="sch-close"
            title="Hide the schematic"
            aria-label="Hide the schematic"
            onClick={onClose}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
            </svg>
          </button>
        )}
      </header>
      <div
        className="sch-view schematic"
        role="button"
        tabIndex={0}
        aria-label="Open full schematic"
        onDoubleClick={onExpand}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onExpand?.()
          }
        }}
      >
        <SchematicSvg schematic={schematic} compact />
      </div>
    </section>
  )
}

export function SchematicPanel({ schematic, compact = false, onExpand, onClose }: SchematicPanelProps) {
  const layoutVersion = useSimulatorStore((s) => s.layoutVersion)

  if (compact) {
    return (
      <CompactSchematicCard
        key={layoutVersion}
        schematic={schematic}
        onExpand={onExpand}
        onClose={onClose}
      />
    )
  }

  return (
    <div className="schematic-full schematic">
      <SchematicSvg schematic={schematic} />
      {schematic.notes.length > 0 && (
        <div className="sch-notes schematic-notes">
          {schematic.notes.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </div>
      )}
    </div>
  )
}
