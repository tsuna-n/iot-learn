/**
 * LessonCarousel — Bottom horizontal scrollable 20-lesson strip matching
 * https://learn-esp32.vercel.app/:
 * - Real 3D-rendered isometric IoT hardware thumbnails (via BoardStage + InkOutlineComposer)
 * - Exact per-lesson card widths (--w) and thumbnail widths (--tw)
 * - Exact uppercase Barlow Semi Condensed cardTitle (with line-break support)
 * - Wheel & drag scrolling, round prev/next chevron arrows, and circular check badges
 */

import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react'
import { REFERENCE_LESSONS } from '../../data/referenceLessons.ts'
import { SMARTGRIP_META, pickLang } from '../../data/smartGripData.ts'
import { GENUFLEX_META, pickGenuLang } from '../../data/genuFlexData.ts'
import { GENUFLEX_V1_META } from '../../data/genuFlexV1Data.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useThumbnailStore } from '../three/referenceStage/thumbnailStore.ts'
import { LessonThumb } from './LessonThumbs.tsx'
import { CheckSvg } from './RefIcons.tsx'
import { renderRichText, stripHtmlTags } from './RichText.tsx'
import { t } from './i18n.ts'

export function LessonCarousel() {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const completedIds = useSimulatorStore((s) => s.completedIds)
  const selectLesson = useSimulatorStore((s) => s.selectLesson)
  const toggleComplete = useSimulatorStore((s) => s.toggleComplete)
  const language = useSimulatorStore((s) => s.language)
  const thumbUrls = useThumbnailStore((s) => s.urls)

  const trackRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const draggedRef = useRef(false)
  const [dragging, setDragging] = useState(false)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(true)

  const syncScrollFlags = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    setCanLeft(el.scrollLeft > 4)
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    syncScrollFlags()
    const el = trackRef.current
    if (!el) return
    const onWheel = (ev: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return
      const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY
      if (!delta) return
      ev.preventDefault()
      el.scrollLeft += ev.deltaMode === 1 ? delta * 16 : delta
    }
    el.addEventListener('scroll', syncScrollFlags, { passive: true })
    el.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('resize', syncScrollFlags)
    return () => {
      el.removeEventListener('scroll', syncScrollFlags)
      el.removeEventListener('wheel', onWheel)
      window.removeEventListener('resize', syncScrollFlags)
    }
  }, [syncScrollFlags])

  useEffect(() => {
    const track = trackRef.current
    const el = track?.querySelector(`[data-lesson-id="${activeLessonId}"]`)
    if (track && el instanceof HTMLElement) {
      const targetLeft = el.offsetLeft - (track.clientWidth - el.clientWidth) / 2
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
    }
    const timer = window.setTimeout(syncScrollFlags, 220)
    return () => window.clearTimeout(timer)
  }, [activeLessonId, syncScrollFlags])

  function scrollByCards(direction: -1 | 1) {
    const el = trackRef.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.7, behavior: 'smooth' })
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const el = trackRef.current
    if (!el) return
    dragRef.current = { x: e.clientX, left: el.scrollLeft, moved: false }
    draggedRef.current = false

    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current
      if (!d || !trackRef.current) return
      const scale = trackRef.current.getBoundingClientRect().width / Math.max(1, trackRef.current.offsetWidth)
      const dx = (ev.clientX - d.x) / (scale || 1)
      if (!d.moved && Math.abs(dx) > 5) {
        d.moved = true
        setDragging(true)
      }
      if (d.moved) {
        trackRef.current.scrollLeft = d.left - dx
      }
    }
    const onUp = () => {
      if (dragRef.current?.moved) {
        draggedRef.current = true
        window.setTimeout(() => {
          draggedRef.current = false
        }, 0)
      }
      dragRef.current = null
      setDragging(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <section
      className={`lessons can-scroll${canLeft ? ' can-left' : ''}${canRight ? ' can-right' : ''}`}
      aria-label="Lessons"
    >
      <div className="lessons-head">
        <h2>{t(language, 'Lessons')}</h2>
        <span className="carousel-sub">
          {completedIds.length} / {REFERENCE_LESSONS.length}
        </span>
      </div>

      <button
        type="button"
        className="lesson-step prev"
        disabled={!canLeft}
        onClick={() => scrollByCards(-1)}
        aria-label="Earlier lessons"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 5.5-6.5 6.5 6.5 6.5" />
        </svg>
      </button>

      <div
        className={`lesson-list${dragging ? ' is-dragging' : ''}`}
        id="lesson-list"
        ref={trackRef}
        role="group"
        aria-label="Lessons"
        onPointerDown={handlePointerDown}
      >
        {REFERENCE_LESSONS.map((refLesson) => {
          const isActive = refLesson.lessonId === activeLessonId
          const isDone = completedIds.includes(refLesson.lessonId)
          const renderedUrl = thumbUrls[refLesson.thumb]
          const displayTitle =
            refLesson.lessonId === 'smartgrip'
              ? pickLang(SMARTGRIP_META.title, language)
              : refLesson.lessonId === 'genu-flex'
                ? pickGenuLang(GENUFLEX_META.title, language)
                : refLesson.lessonId === 'genu-flex-v1'
                  ? pickGenuLang(GENUFLEX_V1_META.title, language)
                  : refLesson.title
          const displayCardTitle =
            refLesson.lessonId === 'smartgrip'
              ? pickLang(SMARTGRIP_META.cardTitle, language)
              : refLesson.lessonId === 'genu-flex'
                ? pickGenuLang(GENUFLEX_META.cardTitle, language)
                : refLesson.lessonId === 'genu-flex-v1'
                  ? pickGenuLang(GENUFLEX_V1_META.cardTitle, language)
                  : refLesson.cardTitle
          const plainTitle = stripHtmlTags(displayTitle)

          return (
            <div
              key={refLesson.lessonId}
              data-lesson-id={refLesson.lessonId}
              data-id={refLesson.refId}
              className={`lesson carousel-card${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
              style={{
                ['--w' as string]: String(refLesson.cardWidth),
                ['--tw' as string]: String(refLesson.thumbWidth),
              }}
            >
              <button
                type="button"
                className="carousel-card-main"
                aria-label={`Lesson ${refLesson.number}: ${plainTitle}`}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => {
                  if (!draggedRef.current) selectLesson(refLesson.lessonId)
                }}
              >
                {renderedUrl ? (
                  <img
                    className="lesson-thumb is-ready"
                    data-thumb={refLesson.thumb}
                    src={renderedUrl}
                    alt=""
                    draggable={false}
                  />
                ) : (
                  <LessonThumb simulation={refLesson.legacySim} className="lesson-thumb is-ready" />
                )}
                <span className="lesson-title">{renderRichText(displayCardTitle)}</span>
              </button>
              <button
                type="button"
                className={`lesson-done carousel-check${isDone ? ' is-done' : ''}`}
                title={isDone ? 'Completed (click to toggle)' : 'Mark lesson complete'}
                aria-label={isDone ? `Unmark ${plainTitle} complete` : `Mark ${plainTitle} complete`}
                onClick={(e) => {
                  e.stopPropagation()
                  toggleComplete(refLesson.lessonId)
                }}
              >
                <CheckSvg />
              </button>
            </div>
          )
        })}
      </div>

      <button
        type="button"
        className="lesson-step next"
        disabled={!canRight}
        onClick={() => scrollByCards(1)}
        aria-label="More lessons"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 5.5 6.5 6.5L9 18.5" />
        </svg>
      </button>
    </section>
  )
}
