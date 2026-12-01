/**
 * SchematicPanel — Draggable & resizable floating schematic card + full modal view
 * rendering the exact vector engineering schematics from https://learn-esp32.vercel.app/,
 * synchronized live with LED colors and resistor values.
 */

import { type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { getDefaultLessonValues, getRefLesson } from '../../data/referenceLessons.ts'
import { buildReferenceSchematic } from '../../data/referenceSchematics.ts'
import type { SchematicSpec } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

interface SchematicPanelProps {
  schematic: SchematicSpec
  compact?: boolean
  onExpand?: () => void
  onClose?: () => void
}

function ReferenceSchematicSvg({
  svgMarkup,
  compact,
}: {
  svgMarkup: string
  compact: boolean
}) {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    el.innerHTML = svgMarkup
    const svg = el.querySelector('svg')
    if (svg) {
      svg.classList.add('schematic-svg')
      if (compact) svg.classList.add('is-compact')
      svg.removeAttribute('width')
      svg.removeAttribute('height')
    }
  }, [svgMarkup, compact])

  return <div ref={hostRef} className="ref-sch-svg-host" />
}

export function SchematicSvg({ schematic, compact = false }: { schematic: SchematicSpec; compact?: boolean }) {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const lessonValuesMap = useSimulatorStore((s) => s.lessonValues)

  const built = useMemo(() => {
    const refLesson = getRefLesson(activeLessonId)
    const vals = {
      ...getDefaultLessonValues(refLesson),
      ...(lessonValuesMap[activeLessonId] ?? {}),
    }
    return buildReferenceSchematic(refLesson, vals, 420)
  }, [activeLessonId, lessonValuesMap])

  if (built?.svg) {
    return <ReferenceSchematicSvg svgMarkup={built.svg} compact={compact} />
  }

  const branches = schematic.branches
  const rowH = 56
  const topPad = 24
  const height = Math.max(130, topPad * 2 + branches.length * rowH)
  const width = 460
  return (
    <svg
      className={compact ? 'schematic-svg is-compact' : 'schematic-svg'}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Circuit schematic for ${schematic.boardLabel}`}
    >
      <rect className="sch-esp" x={16} y={24} width={104} height={height - 48} rx="8" />
      <text x={68} y={48} textAnchor="middle" fill="#0f2239" fontSize="12" fontWeight="700">
        {schematic.boardLabel}
      </text>
    </svg>
  )
}

function CompactSchematicCard({ schematic, onExpand, onClose }: Omit<SchematicPanelProps, 'compact'>) {
  const [size, setSize] = useState({ w: 204, h: 142 })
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
        w: Math.max(168, Math.min(460, startW + dx)),
        h: Math.max(118, Math.min(340, startH + dy)),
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
          aria-label="Resize the schematic"
          title="Drag to resize"
          onPointerDown={startResize}
        />
        <h2>Schematic</h2>
        {onExpand && (
          <button
            type="button"
            className="sch-expand"
            onClick={onExpand}
            aria-label="Expand schematic"
            title="Expand schematic"
          >
            ⤢
          </button>
        )}
        {onClose && (
          <button
            type="button"
            className="sch-close"
            onClick={onClose}
            aria-label="Hide the schematic"
            title="Hide schematic"
          >
            ×
          </button>
        )}
      </header>
      <div className="sch-view">
        <SchematicSvg schematic={schematic} compact />
      </div>
    </section>
  )
}

export function SchematicPanel({ schematic, compact = false, onExpand, onClose }: SchematicPanelProps) {
  const layoutVersion = useSimulatorStore((s) => s.layoutVersion)
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const lessonValuesMap = useSimulatorStore((s) => s.lessonValues)

  const notes = useMemo(() => {
    const refLesson = getRefLesson(activeLessonId)
    const vals = {
      ...getDefaultLessonValues(refLesson),
      ...(lessonValuesMap[activeLessonId] ?? {}),
    }
    const built = buildReferenceSchematic(refLesson, vals, 440)
    return built?.notes?.length ? built.notes : schematic.notes
  }, [activeLessonId, lessonValuesMap, schematic.notes])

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
    <div className="schematic-full">
      <SchematicSvg schematic={schematic} />
      {notes.length > 0 && (
        <ul className="sch-notes schematic-notes">
          {notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
