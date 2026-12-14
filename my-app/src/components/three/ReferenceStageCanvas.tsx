/**
 * ReferenceStageCanvas — Hosts the exact procedural Three.js IoT Hardware Stage
 * (BoardStage) matching https://learn-esp32.vercel.app/ for all 20 lessons:
 * - Exact ESP32-WROOM-32 DevKit V1, Breadboard, LEDs, Resistors, Wires, and all 20 lesson IoT models
 * - Two-Pass Depth+Normal Ink Outline Post-Process (#141a2c) + RoomEnvironment + Soft VSM Shadows + Radial Grid
 * - Animated part entry/exit, hover lift, orange double selection ring, direct 3D drag/press interactions
 * - Exact peripheral callout cards + angled dashed SVG leader lines + hotspots + free-camera tags + 3D readout
 * - Floating Part Inspector popover (LED color swatches, resistor choices, range sliders, toggles)
 * - Auto-triggers 3D isometric thumbnail generation for all 20 bottom Lessons cards
 */

import { type MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type * as THREE from 'three'
import {
  type RawRefCallout,
  type RawRefParam,
  getDefaultLessonValues,
  getRefLesson,
} from '../../data/referenceLessons.ts'
import { type StagePartItem, useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { FeatureIconSvg, type FeatureIconName } from '../ui/RefIcons.tsx'
import { renderRichText } from '../ui/RichText.tsx'
import { WebGLUnavailable } from './WebGLBoundary.tsx'
import { isWebGL2Available } from './webglSupport.ts'
import { setStageAudioMuted } from './referenceStage/audio.ts'
import { BoardStage, type StagePartInfo } from './referenceStage/stageEngine.js'
import { ensureStageThumbnails } from './referenceStage/thumbnailStore.ts'

const CALLOUT_COLORS = ['#f86b1d', '#eeb12e', '#8f45b8', '#2f78c4', '#e0463c', '#26a586']
const HOME_OFFSET_X = 10
const HOME_OFFSET_Y = 70
const RAD_TO_DEG = 180 / Math.PI

interface HoverTipState {
  name: string
  desc: string
  x: number
  y: number
}

function getCardExitPoint(
  side: string,
  at: number,
  ring: boolean,
  rect: { x: number; y: number; w: number; h: number },
  scale: number,
): [number, number] {
  const offset = at * scale
  switch (side) {
    case 'top':
      return [rect.x + offset, rect.y]
    case 'left':
      return [rect.x - (ring ? 0 : 1), rect.y + offset]
    case 'right':
      return [rect.x + rect.w + (ring ? 0 : 1), rect.y + offset]
    default:
      return [rect.x + offset, rect.y + rect.h]
  }
}

function getElbowPoint(
  callout: RawRefCallout,
  side: string,
  start: [number, number],
  anchor: [number, number],
  scale: number,
): [number, number] {
  const leg = (callout.leg ?? 30) * scale
  if (callout.approach === 'above') {
    return [anchor[0], anchor[1] - leg]
  }
  switch (side) {
    case 'top':
      return [start[0], start[1] - leg]
    case 'left':
      return [start[0] - leg, start[1]]
    case 'right':
      return [start[0] + leg, start[1]]
    default:
      return [start[0], start[1] + leg]
  }
}

function autoRouteSide(
  rect: { x: number; y: number; w: number; h: number },
  target: [number, number],
  scale: number,
): { side: 'left' | 'right' | 'top' | 'bottom'; at: number } {
  const dx = (target[0] - (rect.x + rect.w / 2)) / Math.max(1, rect.w / 2)
  const dy = (target[1] - (rect.y + rect.h / 2)) / Math.max(1, rect.h / 2)
  const pad = 26 * scale
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
  if (Math.abs(dx) > Math.abs(dy)) {
    const side = dx > 0 ? 'right' : 'left'
    const at = clamp(target[1] - rect.y, pad, Math.max(pad, rect.h - pad)) / scale
    return { side, at }
  }
  const side = dy > 0 ? 'bottom' : 'top'
  const at = clamp(target[0] - rect.x, pad, Math.max(pad, rect.w - pad)) / scale
  return { side, at }
}

function collectStageParts(stage: BoardStage): StagePartItem[] {
  const seen = new Set<string>()
  const list: StagePartItem[] = []

  // Scene parts first (breadboard, LEDs, resistors, sensors, props)
  for (const [id, entry] of stage.parts.entries()) {
    const info = entry.group.userData?.part as StagePartInfo | undefined
    if (!info?.name || entry.group.userData?.wire) continue
    const dedupeKey = `part:${id}`
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)
    list.push({ id, name: info.name, desc: info.desc ?? '', key: info.key })
  }

  // Board subcomponents (ESP32-WROOM-32, USB-C port, EN/BOOT buttons, regulator, CP2102, LEDs, headers)
  stage.board.traverse((obj) => {
    const info = obj.userData?.part as StagePartInfo | undefined
    if (!info?.name || !info.key || info.key === 'board') return
    const dedupeKey = `board:${info.key}`
    if (seen.has(dedupeKey)) return
    seen.add(dedupeKey)
    list.push({ id: `board:${info.key}`, name: info.name, desc: info.desc ?? '', key: info.key })
  })

  return list
}

export function ReferenceStageCanvas({
  compassNeedleRef,
}: {
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
}) {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const lessonValuesMap = useSimulatorStore((s) => s.lessonValues)
  const setLessonValue = useSimulatorStore((s) => s.setLessonValue)
  const running = useSimulatorStore((s) => s.running)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const showGrid = useSimulatorStore((s) => s.showGrid)
  const autoRotate = useSimulatorStore((s) => s.autoRotate)
  const reducedMotion = useSimulatorStore((s) => s.reducedMotion)
  const audioEnabled = useSimulatorStore((s) => s.audioEnabled)
  const cameraCommand = useSimulatorStore((s) => s.cameraCommand)
  const stageAction = useSimulatorStore((s) => s.stageAction)
  const selectedStagePart = useSimulatorStore((s) => s.selectedStagePart)
  const setStageParts = useSimulatorStore((s) => s.setStageParts)
  const setSelectedStagePart = useSimulatorStore((s) => s.setSelectedStagePart)
  const setTracedLine = useSimulatorStore((s) => s.setTracedLine)
  const appendSerialLog = useSimulatorStore((s) => s.appendSerialLog)
  const activeParamPopover = useSimulatorStore((s) => s.activeParamPopover)
  const setActiveParamPopover = useSimulatorStore((s) => s.setActiveParamPopover)

  const refLesson = useMemo(() => getRefLesson(activeLessonId), [activeLessonId])
  const currentValues = useMemo(
    () => ({
      ...getDefaultLessonValues(refLesson),
      ...(lessonValuesMap[activeLessonId] ?? {}),
    }),
    [refLesson, lessonValuesMap, activeLessonId],
  )

  const rootRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rigRef = useRef<HTMLDivElement | null>(null)
  const leadersRef = useRef<SVGSVGElement | null>(null)
  const tagsRef = useRef<HTMLDivElement | null>(null)
  const readoutRef = useRef<HTMLDivElement | null>(null)
  const inspPathRef = useRef<SVGPathElement | null>(null)
  const inspDotRef = useRef<SVGCircleElement | null>(null)
  const inspectorRef = useRef<HTMLDivElement | null>(null)

  const stageRef = useRef<BoardStage | null>(null)
  const originRef = useRef<{ x: number; y: number; scale: number; narrow: boolean }>({
    x: 540,
    y: 440,
    scale: 1,
    narrow: false,
  })
  const calloutElsRef = useRef<{
    cards: Map<number, HTMLElement>
    paths: Map<number, SVGPathElement>
    dots: Map<number, SVGGElement>
    vias: Map<number, SVGGElement>
    tags: Map<number, HTMLButtonElement>
    groups: Map<number, SVGGElement>
  }>({
    cards: new Map(),
    paths: new Map(),
    dots: new Map(),
    vias: new Map(),
    tags: new Map(),
    groups: new Map(),
  })

  const [webglError, setWebglError] = useState<string | null>(null)
  const [hoverTip, setHoverTip] = useState<HoverTipState | null>(null)
  const [hoveredCalloutIdx, setHoveredCalloutIdx] = useState<number | null>(null)
  const [isFreeView, setIsFreeView] = useState(false)
  const isFreeRef = useRef(false)
  const refLessonRef = useRef(refLesson)
  const activeLessonIdRef = useRef(activeLessonId)
  const valuesRef = useRef(currentValues)
  const lastCamSeqRef = useRef(cameraCommand.seq)
  const lastStageActionSeqRef = useRef(stageAction.seq)

  useEffect(() => {
    refLessonRef.current = refLesson
    activeLessonIdRef.current = activeLessonId
    valuesRef.current = currentValues
  }, [refLesson, activeLessonId, currentValues])

  const syncFrame = useCallback((stage: BoardStage) => {
    const lesson = refLessonRef.current
    const { x: ox, y: oy, scale, narrow } = originRef.current
    const { w, h } = stage.size
    const free = !stage.isHome() || Boolean(stage.selection) || narrow
    if (free !== isFreeRef.current) {
      isFreeRef.current = free
      setIsFreeView(free)
    }

    // Update compass needle in viewbar
    if (compassNeedleRef?.current) {
      const deg = (stage.view.azimuth - (36 * Math.PI) / 180) * RAD_TO_DEG
      compassNeedleRef.current.style.transform = `rotate(${deg.toFixed(1)}deg)`
    }

    const els = calloutElsRef.current
    const rootEl = rootRef.current
    // Measure visible floating .schematic-card so bottom-right callouts shift cleanly above it (zero overlap)
    let avoidRect: { x: number; y: number; w: number; h: number } | null = null
    if (rootEl) {
      const schEl = rootEl.parentElement?.querySelector('.schematic-card') as HTMLElement | null
      if (schEl) {
        const rRoot = rootEl.getBoundingClientRect()
        const rSch = schEl.getBoundingClientRect()
        const sx = rRoot.width ? rootEl.offsetWidth / rRoot.width : 1
        const sy = rRoot.height ? rootEl.offsetHeight / rRoot.height : 1
        avoidRect = {
          x: (rSch.left - rRoot.left) * sx,
          y: (rSch.top - rRoot.top) * sy,
          w: rSch.width * sx,
          h: rSch.height * sy,
        }
      }
    }

    const overlaps = (
      a: { x: number; y: number; w: number; h: number },
      b: { x: number; y: number; w: number; h: number },
      pad = 12,
    ) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad

    lesson.callouts.forEach((c, idx) => {
      const card = els.cards.get(idx)
      const pathEl = els.paths.get(idx)
      const dotEl = els.dots.get(idx)
      const viaEl = els.vias.get(idx)
      const tagEl = els.tags.get(idx)
      const gEl = els.groups.get(idx)
      if (!card || !pathEl || !dotEl || !gEl) return

      const anchorObj = stage.anchor(c.anchor)
      if (!anchorObj) {
        gEl.style.display = 'none'
        if (tagEl) tagEl.style.display = 'none'
        return
      }
      gEl.style.display = ''
      const pt = stage.project(anchorObj)
      const viaObj = c.via ? stage.anchor(c.via) : null
      const viaPt = viaObj ? stage.project(viaObj) : null

      const cw = (card.offsetWidth || c.w) * scale
      const ch = (card.offsetHeight || 82) * scale
      let cardY = c.y
      let shifted = false
      const baseRect = {
        x: ox + c.x * scale,
        y: oy + cardY * scale,
        w: cw,
        h: ch,
      }
      if (avoidRect && overlaps(baseRect, avoidRect, 12)) {
        const liftedScreenY = avoidRect.y - 12 - ch
        if (liftedScreenY >= 16) {
          cardY = (liftedScreenY - oy) / scale
          shifted = true
        }
      }
      card.style.setProperty('--y', `${cardY.toFixed(1)}px`)

      const rect = {
        x: ox + c.x * scale,
        y: oy + cardY * scale,
        w: cw,
        h: ch,
      }

      let side = c.side ?? 'bottom'
      let at = c.at ?? 40
      if (side === 'auto' || shifted) {
        const routed = autoRouteSide(rect, viaPt ?? pt, scale)
        side = routed.side
        at = routed.at
        card.dataset.side = side
        card.style.setProperty('--at', `${Math.round(at)}px`)
      } else {
        card.dataset.side = side
        card.style.setProperty('--at', `${at}px`)
      }

      const start = getCardExitPoint(side, at, Boolean(c.ring), rect, scale)
      let d: string
      if (viaPt) {
        d = `M${start[0].toFixed(1)} ${start[1].toFixed(1)} L${viaPt[0].toFixed(1)} ${viaPt[1].toFixed(1)} L${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`
        if (viaEl) viaEl.setAttribute('transform', `translate(${viaPt[0].toFixed(1)} ${viaPt[1].toFixed(1)})`)
      } else {
        const elbow = getElbowPoint(c, side, start, pt, scale)
        d = `M${start[0].toFixed(1)} ${start[1].toFixed(1)} L${elbow[0].toFixed(1)} ${elbow[1].toFixed(1)} L${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`
      }
      pathEl.setAttribute('d', d)
      dotEl.setAttribute('transform', `translate(${pt[0].toFixed(1)} ${pt[1].toFixed(1)})`)

      const inBounds = pt[0] > 0 && pt[1] > 0 && pt[0] < w && pt[1] < h
      dotEl.style.display = inBounds ? '' : 'none'
      if (tagEl) {
        tagEl.style.display = inBounds ? '' : 'none'
        const tx = Math.max(8, Math.min(w - 140, pt[0] + 13))
        const ty = Math.max(8, Math.min(h - 32, pt[1] - 13))
        tagEl.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`
      }
    })

    // 3D Floating Readout pill (e.g. distance cm / solar angle / radar)
    const readout = readoutRef.current
    if (readout) {
      const rs = stage.readoutState as { position?: THREE.Vector3; text?: string } | null
      if (rs?.position && rs.text) {
        const [rx, ry] = stage.projectPoint(rs.position)
        if (readout.textContent !== rs.text) readout.textContent = rs.text
        readout.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px) translate(-50%, -50%)`
        readout.classList.add('is-on')
      } else {
        readout.classList.remove('is-on')
      }
    }

    // Selected Part Inspector pointer line
    const inspEl = inspectorRef.current
    const inspPath = inspPathRef.current
    const inspDot = inspDotRef.current
    if (inspEl && inspPath && inspDot) {
      const selPt = stage.selectionScreen()
      if (selPt && stage.selection) {
        const ix = inspEl.offsetLeft + inspEl.offsetWidth / 2
        const sx = inspEl.offsetLeft + (selPt[0] > ix ? inspEl.offsetWidth : 0)
        const sy = Math.max(inspEl.offsetTop + 18, Math.min(inspEl.offsetTop + inspEl.offsetHeight - 18, selPt[1]))
        const mx = sx + (selPt[0] > ix ? 24 : -24)
        inspPath.setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)} L${mx.toFixed(1)} ${sy.toFixed(1)} L${selPt[0].toFixed(1)} ${selPt[1].toFixed(1)}`)
        inspDot.setAttribute('cx', selPt[0].toFixed(1))
        inspDot.setAttribute('cy', selPt[1].toFixed(1))
        inspDot.style.display = ''
      } else {
        inspPath.setAttribute('d', '')
        inspDot.style.display = 'none'
      }
    }
  }, [compassNeedleRef])

  // Initialize BoardStage once
  useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    if (!canvas || !root) return

    const toStage = (clientX: number, clientY: number) => {
      const rect = root.getBoundingClientRect()
      const sx = rect.width ? root.offsetWidth / rect.width : 1
      const sy = rect.height ? root.offsetHeight / rect.height : 1
      return {
        x: (clientX - rect.left) * sx,
        y: (clientY - rect.top) * sy,
      }
    }

    let stage: BoardStage
    try {
      stage = new BoardStage(canvas, root, {
        toStage,
        onFrame: (st) => syncFrame(st),
        onHover: (info, pointer) => {
          if (!info || !pointer) {
            setHoverTip(null)
            return
          }
          const pt = toStage(pointer.x, pointer.y)
          setHoverTip({ name: info.name, desc: info.desc ?? '', x: pt.x, y: pt.y })
        },
        onSelect: (sel) => {
          if (!sel) {
            setSelectedStagePart(null)
            return
          }
          setSelectedStagePart({
            id: sel.id ?? (sel.info.key ? `board:${sel.info.key}` : 'board'),
            name: sel.info.name,
            desc: sel.info.desc ?? '',
            key: sel.info.key,
          })
          setActiveParamPopover(null)
        },
        onParam: (key, value) => {
          useSimulatorStore
            .getState()
            .setLessonValue(activeLessonIdRef.current, key, value as string | number | boolean)
        },
        sound: () => useSimulatorStore.getState().audioEnabled,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL initialization error'
      queueMicrotask(() => setWebglError(msg))
      return
    }

    stageRef.current = stage
    stage.setGrid(useSimulatorStore.getState().showGrid)
    stage.autoRotate = useSimulatorStore.getState().autoRotate
    stage.setReducedMotion(useSimulatorStore.getState().reducedMotion)
    setStageAudioMuted(!useSimulatorStore.getState().audioEnabled)

    const doResize = () => {
      const w = root.offsetWidth
      const h = root.offsetHeight
      if (!w || !h) return
      const compact = document.documentElement.classList.contains('compact')
      const fit = Math.min(1, w / 1090, h / 800)
      const narrow = compact || fit < 0.85
      const leftPad = compact ? 0 : 12
      const topPad = compact ? 12 : 96
      const frame = narrow ? { w: Math.max(240, w - leftPad - 28), h: Math.max(200, h - topPad - 70) } : null
      const cx = narrow ? leftPad + (w - leftPad) / 2 : w / 2 + HOME_OFFSET_X * fit
      const cy = narrow ? topPad + (h - topPad - 58) / 2 : h / 2 + HOME_OFFSET_Y * fit

      originRef.current = { x: cx, y: cy, scale: fit, narrow }
      if (rigRef.current) {
        rigRef.current.style.left = `${cx}px`
        rigRef.current.style.top = `${cy}px`
        rigRef.current.style.transform = fit < 1 ? `scale(${fit})` : ''
      }

      const wasHome = stage.isHome()
      const rect = root.getBoundingClientRect()
      const artScale = rect.width ? rect.width / w : 1
      const dpr = Math.min(2, Math.max(1.5, (window.devicePixelRatio || 1) * artScale))
      stage.resize(w, h, cx, cy, dpr, fit, frame)
      if (wasHome) {
        stage.controls.jumpTo(stage.homeView())
      }
      syncFrame(stage)
    }

    doResize()
    const initLesson = refLessonRef.current
    stage.setLesson(initLesson.refId, { instant: true, values: valuesRef.current }).then(() => {
      setStageParts(collectStageParts(stage))
      syncFrame(stage)
      // Render all 20 isometric 3D thumbnails for the bottom Lessons strip
      void ensureStageThumbnails(stage)
    })

    const ro = new ResizeObserver(() => doResize())
    ro.observe(root)
    window.addEventListener('resize', doResize)

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', doResize)
      stage.dispose()
      stageRef.current = null
    }
  }, [syncFrame, setStageParts, setSelectedStagePart, setActiveParamPopover])

  // Switch active lesson smoothly when activeLessonId changes
  const prevLessonRef = useRef<string>(refLesson.refId)
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    if (prevLessonRef.current === refLesson.refId) return
    prevLessonRef.current = refLesson.refId

    stage.setLesson(refLesson.refId, { instant: false, values: valuesRef.current }).then(() => {
      setStageParts(collectStageParts(stage))
      syncFrame(stage)
    })
    // Also update parts list promptly after build
    const timer = window.setTimeout(() => {
      if (stageRef.current) setStageParts(collectStageParts(stageRef.current))
    }, 60)
    return () => window.clearTimeout(timer)
  }, [refLesson.refId, setStageParts, syncFrame])

  // Push updated lesson parameters (color, rate, ohms, obstacle, gap, volume, etc.) to 3D stage
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    if (stage.lessonId !== refLesson.refId) return
    stage.updateParams(currentValues)
  }, [currentValues, refLesson.refId])

  // Sync Run / Stop sketch with BoardStage simulation engine
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    if (running) {
      let cancelled = false
      void stage.runSketch(refLesson.sim, {
        out: (line) => {
          if (!cancelled) appendSerialLog(line, 'data')
        },
        trace: (info) => {
          if (!cancelled) setTracedLine(info)
        },
      })
      return () => {
        cancelled = true
        stage.stopSim()
        setTracedLine(null)
      }
    } else {
      stage.stopSim()
      setTracedLine(null)
    }
  }, [running, refLesson.sim, appendSerialLog, setTracedLine])

  // Sync grid, autoRotate, reducedMotion, audio settings, and schematic visibility (re-layout callouts)
  const showSchematicMini = useSimulatorStore((s) => s.showSchematicMini)
  const explodedWiringOpen = useSimulatorStore((s) => s.explodedWiringOpen)
  const explodeBasePosRef = useRef<Map<string, { x: number; y: number; z: number }>>(new Map())
  const wasExplodedRef = useRef(false)

  useEffect(() => {
    if (stageRef.current) syncFrame(stageRef.current)
  }, [showSchematicMini, syncFrame])

  // Clear saved home positions whenever the active lesson switches
  useEffect(() => {
    explodeBasePosRef.current.clear()
    wasExplodedRef.current = false
  }, [refLesson.refId])

  // Smoothly separate / explode all 3D lesson hardware parts so students can inspect detailed wiring
  useEffect(() => {
    if (!explodedWiringOpen && !wasExplodedRef.current) return
    const stage = stageRef.current
    if (!stage) return
    const entries = Array.from(stage.parts.entries()).filter(([, e]) => Boolean(e?.group))
    if (entries.length === 0) return

    wasExplodedRef.current = explodedWiringOpen

    // Snapshot original assembled positions once per lesson before first explode
    if (explodedWiringOpen && explodeBasePosRef.current.size === 0) {
      for (const [id, entry] of entries) {
        const p = entry.group.position
        explodeBasePosRef.current.set(id, { x: p.x, y: p.y, z: p.z })
      }
    }

    const targets = new Map<string, { x: number; y: number; z: number }>()
    let cx = 0
    let cz = 0
    for (const [id] of entries) {
      const base = explodeBasePosRef.current.get(id)
      if (!base) continue
      cx += base.x
      cz += base.z
    }
    cx /= Math.max(1, entries.length)
    cz /= Math.max(1, entries.length)

    entries.forEach(([id, entry], idx) => {
      const base = explodeBasePosRef.current.get(id)
      if (!base) return
      if (!explodedWiringOpen) {
        targets.set(id, { ...base })
        return
      }
      const isWire = Boolean(entry.group.userData?.wire)
      const isBoard = id.includes('breadboard') || id === 'bb'
      const dx = base.x - cx
      const dz = base.z - cz
      const len = Math.hypot(dx, dz) || 1
      if (isBoard) {
        targets.set(id, { x: base.x, y: base.y, z: base.z })
      } else if (isWire) {
        // Lift jumper wires gently above components so routing path is effortless to trace
        targets.set(id, { x: base.x + (dx / len) * 6, y: base.y + 18, z: base.z + (dz / len) * 6 })
      } else {
        const angle = (idx / Math.max(1, entries.length)) * Math.PI * 2
        const ox = Math.abs(dx) < 4 && Math.abs(dz) < 4 ? Math.cos(angle) * 20 : (dx / len) * 24
        const oz = Math.abs(dx) < 4 && Math.abs(dz) < 4 ? Math.sin(angle) * 20 : (dz / len) * 24
        const oy = 12 + (idx % 3) * 8
        targets.set(id, { x: base.x + ox, y: base.y + oy, z: base.z + oz })
      }
    })

    let rafId = 0
    let step = 0
    const totalSteps = 18
    const animateExplode = () => {
      step += 1
      const alpha = step >= totalSteps ? 1 : 0.24
      for (const [id, entry] of entries) {
        const dst = targets.get(id)
        if (!dst) continue
        entry.group.position.x += (dst.x - entry.group.position.x) * alpha
        entry.group.position.y += (dst.y - entry.group.position.y) * alpha
        entry.group.position.z += (dst.z - entry.group.position.z) * alpha
      }
      stage.dirty = true
      stage.shadowDirty = true
      if (step < totalSteps) {
        rafId = window.requestAnimationFrame(animateExplode)
      }
    }
    rafId = window.requestAnimationFrame(animateExplode)
    return () => window.cancelAnimationFrame(rafId)
  }, [explodedWiringOpen, refLesson.refId])

  useEffect(() => {
    stageRef.current?.setGrid(showGrid)
  }, [showGrid])

  useEffect(() => {
    if (stageRef.current) stageRef.current.autoRotate = autoRotate
  }, [autoRotate])

  useEffect(() => {
    stageRef.current?.setReducedMotion(reducedMotion)
  }, [reducedMotion])

  useEffect(() => {
    setStageAudioMuted(!audioEnabled)
  }, [audioEnabled])

  // Sync camera toolbar commands (rotateLeft, rotateRight, zoomIn, zoomOut, reset)
  useEffect(() => {
    if (cameraCommand.seq === lastCamSeqRef.current) return
    lastCamSeqRef.current = cameraCommand.seq
    const stage = stageRef.current
    if (!stage) return
    switch (cameraCommand.type) {
      case 'rotateLeft':
        void stage.controls.turn(-1)
        break
      case 'rotateRight':
        void stage.controls.turn(1)
        break
      case 'zoomIn':
        stage.controls.zoomBy(1.3)
        break
      case 'zoomOut':
        stage.controls.zoomBy(1 / 1.3)
        break
      case 'reset':
        void stage.resetView()
        break
    }
  }, [cameraCommand])

  // Sync external focus/select actions (from Components drawer or Pinout/Code click)
  useEffect(() => {
    if (stageAction.seq === lastStageActionSeqRef.current) return
    lastStageActionSeqRef.current = stageAction.seq
    const stage = stageRef.current
    if (!stage) return

    if (stageAction.kind === 'clearSelect') {
      stage.select(null)
      return
    }
    if (stageAction.kind === 'focusAnchor' && stageAction.target) {
      if (stageAction.target.startsWith('part:')) {
        const partId = stageAction.target.slice(5)
        if (stage.parts.has(partId)) {
          stage.select(partId)
          const grp = stage.parts.get(partId)?.group
          if (grp) void stage.focusGroup(grp)
          return
        }
      }
      stage.focusAnchor(stageAction.target)
      return
    }
    if ((stageAction.kind === 'focusPart' || stageAction.kind === 'selectPart') && stageAction.target) {
      const targetId = stageAction.target
      if (targetId.startsWith('board:')) {
        const key = targetId.slice(6)
        let found: THREE.Object3D | null = null
        stage.board.traverse((obj) => {
          if (!found && obj.userData?.part?.key === key) found = obj
        })
        if (found) {
          stage.select(found)
          if (stageAction.kind === 'focusPart') void stage.focusGroup(found)
        }
        return
      }
      const entry = stage.parts.get(targetId)
      if (entry) {
        stage.select(targetId)
        if (stageAction.kind === 'focusPart') void stage.focusGroup(entry.group)
      }
    }
  }, [stageAction])

  // Determine active inspector params for selected 3D part OR clicked code parameter
  const inspectorParams: RawRefParam[] = useMemo(() => {
    const all = refLesson.params ?? []
    if (activeParamPopover) {
      const match = all.find((p) => p.key === activeParamPopover)
      if (match) {
        // Show all params for the same part so e.g. clicking rate also lets user tweak color, or just matching part
        return match.part ? all.filter((p) => p.part === match.part) : [match]
      }
    }
    if (!selectedStagePart) return []
    const partId = selectedStagePart.id ?? ''
    const partKey = selectedStagePart.key ?? ''
    return all.filter((p) => {
      if (!p.part) return false
      return (
        partId === p.part ||
        partId.startsWith(`${p.part}-`) ||
        partKey === p.part ||
        (p.part === 'led' && (partId.startsWith('led') || partKey === 'LED')) ||
        (p.part === 'resistor' && partId.startsWith('res'))
      )
    })
  }, [refLesson.params, selectedStagePart, activeParamPopover])

  const showInspector = Boolean(selectedStagePart || activeParamPopover)
  const inspectorTitle = selectedStagePart?.name ?? inspectorParams[0]?.label ?? 'Component'
  const inspectorDesc = selectedStagePart?.desc ?? ''

  const handleCalloutFocus = (c: RawRefCallout) => {
    const stage = stageRef.current
    if (!stage) return
    if (c.anchor.startsWith('part:')) {
      const id = c.anchor.slice(5)
      if (stage.parts.has(id)) {
        stage.select(id)
        const grp = stage.parts.get(id)?.group
        if (grp) void stage.focusGroup(grp)
        return
      }
    }
    stage.focusAnchor(c.anchor)
  }

  if (webglError || !isWebGL2Available()) {
    return (
      <WebGLUnavailable message={webglError}>
        Inspect the Schematic, Pinout, and Try It Yourself panels to continue.
      </WebGLUnavailable>
    )
  }

  return (
    <div ref={rootRef} className="ref-stage-root" role="region" aria-label="Interactive 3D ESP32 stage">
      <canvas id="board-canvas" ref={canvasRef} />

      {/* Dashed SVG leader lines + pulsing anchor dots pointing from callouts to exact 3D anchors */}
      <svg
        ref={leadersRef}
        className={`leaders${isFreeView ? ' is-free' : ''}${!showLabels ? ' is-off' : ''}`}
        aria-hidden="true"
      >
        {showLabels &&
          refLesson.callouts.map((c, idx) => {
            const color = CALLOUT_COLORS[idx % CALLOUT_COLORS.length]
            const isHot = hoveredCalloutIdx === idx
            return (
              <g
                key={`${refLesson.refId}-leader-${idx}`}
                ref={(el) => {
                  if (el) calloutElsRef.current.groups.set(idx, el)
                  else calloutElsRef.current.groups.delete(idx)
                }}
                className={`leader${isHot ? ' is-hot' : ''}`}
                style={{ ['--c' as string]: color }}
              >
                <path
                  ref={(el) => {
                    if (el) calloutElsRef.current.paths.set(idx, el)
                    else calloutElsRef.current.paths.delete(idx)
                  }}
                />
                {c.via && (
                  <g
                    className="hotspot is-passive"
                    ref={(el) => {
                      if (el) calloutElsRef.current.vias.set(idx, el)
                      else calloutElsRef.current.vias.delete(idx)
                    }}
                  >
                    <circle className="dot-halo" r="7.2" />
                    <circle className="dot-anchor" r="6" />
                  </g>
                )}
                <g
                  className={`hotspot${c.anchor.startsWith('part:') ? ' is-passive' : ''}`}
                  ref={(el) => {
                    if (el) calloutElsRef.current.dots.set(idx, el)
                    else calloutElsRef.current.dots.delete(idx)
                  }}
                  onClick={() => handleCalloutFocus(c)}
                  onPointerEnter={() => setHoveredCalloutIdx(idx)}
                  onPointerLeave={() => setHoveredCalloutIdx((p) => (p === idx ? null : p))}
                >
                  <circle className="dot-hit" r="13.6" />
                  <circle className="dot-halo" r="7.6" />
                  <circle className="dot-anchor" r="6.4" />
                </g>
              </g>
            )
          })}
      </svg>

      {/* Inspector SVG leader line */}
      <svg className="insp-lines" aria-hidden="true">
        <path ref={inspPathRef} />
        <circle ref={inspDotRef} r="5.5" style={{ display: 'none' }} />
      </svg>

      {/* Peripheral Callout Cards (exact reference .rig coordinate space) */}
      {showLabels && (
        <div
          ref={rigRef}
          className={`rig callout-overlay-layer${isFreeView ? ' is-free' : ''}`}
          aria-label="3D component callouts"
        >
          {refLesson.callouts.map((c, idx) => {
            const color = CALLOUT_COLORS[idx % CALLOUT_COLORS.length]
            return (
              <article
                key={`${refLesson.refId}-callout-${idx}`}
                ref={(el) => {
                  if (el) calloutElsRef.current.cards.set(idx, el)
                  else calloutElsRef.current.cards.delete(idx)
                }}
                tabIndex={0}
                className={`callout${c.ring ? ' has-dot' : ''}`}
                data-side={c.side === 'auto' ? 'bottom' : c.side}
                style={{
                  ['--x' as string]: `${c.x}px`,
                  ['--y' as string]: `${c.y}px`,
                  ['--w' as string]: `${c.w}px`,
                  ['--at' as string]: `${c.at ?? 40}px`,
                  ['--c' as string]: color,
                }}
                onClick={() => handleCalloutFocus(c)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleCalloutFocus(c)
                  }
                }}
                onPointerEnter={() => setHoveredCalloutIdx(idx)}
                onPointerLeave={() => setHoveredCalloutIdx((p) => (p === idx ? null : p))}
              >
                <FeatureIconSvg
                  name={(c.icon as FeatureIconName) || 'chip'}
                  className={`callout-icon${c.wide ? ' wide' : ''}`}
                />
                <div>
                  <h3>{c.title}</h3>
                  <p>{renderRichText(c.body)}</p>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Compact floating tags shown when panned/zoomed/selected + 3D readout */}
      <div
        ref={tagsRef}
        className={`tags${isFreeView ? ' is-free' : ''}${!showLabels ? ' is-off' : ''}`}
      >
        {showLabels &&
          refLesson.callouts.map((c, idx) => {
            const color = CALLOUT_COLORS[idx % CALLOUT_COLORS.length]
            return (
              <button
                key={`${refLesson.refId}-tag-${idx}`}
                ref={(el) => {
                  if (el) calloutElsRef.current.tags.set(idx, el)
                  else calloutElsRef.current.tags.delete(idx)
                }}
                type="button"
                className="tag"
                style={{ ['--c' as string]: color }}
                onClick={() => handleCalloutFocus(c)}
                onPointerEnter={() => setHoveredCalloutIdx(idx)}
                onPointerLeave={() => setHoveredCalloutIdx((p) => (p === idx ? null : p))}
              >
                <span>{c.title}</span>
              </button>
            )
          })}
        <div ref={readoutRef} className="readout" aria-live="polite" />
      </div>

      {/* Subtle Hover Part Tooltip */}
      {hoverTip && !showInspector && (
        <div
          className="stage-hover-tip"
          style={{
            left: `${Math.min(Math.max(16, hoverTip.x + 16), 760)}px`,
            top: `${Math.max(16, hoverTip.y - 12)}px`,
          }}
        >
          <strong>{hoverTip.name}</strong>
          {hoverTip.desc && <span>{hoverTip.desc}</span>}
        </div>
      )}

      {/* Selected Part / Live Parameter Inspector Popover */}
      {showInspector && (
        <aside
          ref={inspectorRef}
          className="inspector is-on selected-part-pill"
          role="region"
          aria-label={inspectorTitle}
        >
          <div className="insp-head">
            <h3>{inspectorTitle}</h3>
            <button
              type="button"
              className="mini-close-btn"
              aria-label="Close part inspector"
              onClick={() => {
                stageRef.current?.select(null)
                setSelectedStagePart(null)
                setActiveParamPopover(null)
              }}
            >
              ×
            </button>
          </div>
          {inspectorDesc && <p className="insp-desc">{inspectorDesc}</p>}

          {inspectorParams.length > 0 && (
            <div className="insp-controls">
              {inspectorParams.map((param) => {
                const val = currentValues[param.key] ?? param.value
                if (param.type === 'swatch' && param.options) {
                  return (
                    <div key={param.key} className="insp-row">
                      <span className="insp-label">{param.label}</span>
                      <div className="led-swatches" role="radiogroup" aria-label={param.label}>
                        {param.options.map((opt) => {
                          const active = opt.value === val
                          return (
                            <button
                              key={String(opt.value)}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              title={opt.label}
                              className={`swatch-dot${active ? ' is-active' : ''}`}
                              style={{ background: opt.color }}
                              onClick={() => setLessonValue(activeLessonId, param.key, opt.value)}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )
                }

                if (param.type === 'choice' && param.options) {
                  const activeOpt = param.options.find((o) => o.value === val)
                  return (
                    <div key={param.key} className="insp-row">
                      <span className="insp-label">{param.label}</span>
                      <div className="choice-chips">
                        {param.options.map((opt) => {
                          const active = opt.value === val
                          return (
                            <button
                              key={String(opt.value)}
                              type="button"
                              className={`choice-chip${active ? ' is-active' : ''}`}
                              onClick={() => setLessonValue(activeLessonId, param.key, opt.value)}
                            >
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                      {activeOpt?.note && <p className="insp-note">{activeOpt.note}</p>}
                    </div>
                  )
                }

                if (param.type === 'range') {
                  return (
                    <div key={param.key} className="insp-row">
                      <div className="insp-range-head">
                        <span className="insp-label">{param.label}</span>
                        <span className="insp-val">
                          {String(val)}
                          {param.unit ? ` ${param.unit}` : ''}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={param.min ?? 0}
                        max={param.max ?? 100}
                        step={param.step ?? 1}
                        value={Number(val)}
                        onChange={(e) => setLessonValue(activeLessonId, param.key, Number(e.target.value))}
                      />
                    </div>
                  )
                }

                if (param.type === 'toggle') {
                  return (
                    <label key={param.key} className="insp-toggle">
                      <span className="insp-label">{param.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) => setLessonValue(activeLessonId, param.key, e.target.checked)}
                      />
                    </label>
                  )
                }

                return null
              })}
            </div>
          )}
        </aside>
      )}
    </div>
  )
}
