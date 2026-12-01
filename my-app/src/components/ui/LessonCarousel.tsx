/**
 * LessonCarousel — Bottom horizontal scrollable 20-lesson strip
 * matching learn-esp32.vercel.app: bold illustrated thumbnails, uppercase Barlow Semi Condensed titles,
 * round prev/next chevron arrows with edge fade mask, and circular completion check badges.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { lessons } from '../../lessons.js'
import { LESSON_SCENE_MAP } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { LessonThumb } from './LessonThumbs.tsx'
import { CheckSvg } from './RefIcons.tsx'
import { t } from './i18n.ts'

export function LessonCarousel() {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const completedIds = useSimulatorStore((s) => s.completedIds)
  const selectLesson = useSimulatorStore((s) => s.selectLesson)
  const toggleComplete = useSimulatorStore((s) => s.toggleComplete)
  const language = useSimulatorStore((s) => s.language)

  const trackRef = useRef<HTMLDivElement | null>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(true)

  const syncScrollFlags = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    setCanLeft(el.scrollLeft > 8)
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
  }, [])

  useEffect(() => {
    syncScrollFlags()
    const el = trackRef.current
    if (!el) return
    el.addEventListener('scroll', syncScrollFlags, { passive: true })
    window.addEventListener('resize', syncScrollFlags)
    return () => {
      el.removeEventListener('scroll', syncScrollFlags)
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
    trackRef.current?.scrollBy({ left: direction * 520, behavior: 'smooth' })
  }

  return (
    <section
      className={`lessons can-scroll${canLeft ? ' can-left' : ''}${canRight ? ' can-right' : ''}`}
      aria-label="Lessons"
    >
      <div className="lessons-head">
        <h2>{t(language, 'Lessons')}</h2>
        <span className="carousel-sub">
          {completedIds.length} / {lessons.length} COMPLETED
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
          <path d="M14.5 6 8.5 12l6 6" />
        </svg>
      </button>

      <div className="lesson-list" id="lesson-list" ref={trackRef} role="group" aria-label="All 20 ESP32 lessons">
        {lessons.map((lesson, idx) => {
          const scene = LESSON_SCENE_MAP.get(lesson.id)
          const isActive = lesson.id === activeLessonId
          const isDone = completedIds.includes(lesson.id)
          return (
            <div
              key={lesson.id}
              data-lesson-id={lesson.id}
              className={`lesson carousel-card${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
            >
              <button
                type="button"
                className="carousel-card-main"
                aria-label={`Lesson ${idx + 1}: ${scene?.referenceTitle ?? lesson.title}`}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => selectLesson(lesson.id)}
              >
                <LessonThumb simulation={lesson.simulation} className="lesson-thumb" />
                <span className="lesson-title">
                  {idx + 1}. {(scene?.shortTitle ?? lesson.title).toUpperCase()}
                </span>
              </button>
              <button
                type="button"
                className={`lesson-done carousel-check${isDone ? ' is-done' : ''}`}
                title={isDone ? 'Completed (click to toggle)' : 'Mark lesson complete'}
                aria-label={isDone ? `Unmark ${lesson.title} complete` : `Mark ${lesson.title} complete`}
                onClick={() => toggleComplete(lesson.id)}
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
          <path d="M9.5 6 15.5 12l-6 6" />
        </svg>
      </button>
    </section>
  )
}
