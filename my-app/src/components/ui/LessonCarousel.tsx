/**
 * LessonCarousel — Bottom horizontal scrollable 20-lesson carousel
 * with custom crisp geometric badges, completion indicators, and Earlier/More navigation.
 */

import { useEffect, useRef } from 'react'
import { lessons } from '../../lessons.js'
import { LESSON_SCENE_MAP } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

function LessonEmblem({ simulation }: { simulation: string }) {
  const accents: Record<string, string> = {
    board: '#2d70c4',
    blink: '#dc4a38',
    switch: '#389861',
    wifi: '#e8621a',
    buzzer: '#825bc4',
    touch: '#d99626',
    ring: '#22c55e',
    rgb: '#9333ea',
    light: '#eab308',
    distance: '#0284c7',
    motor: '#ea580c',
    gate: '#dc2626',
    bluetooth: '#2563eb',
    espnow: '#ea580c',
    parking: '#16a34a',
    pump: '#0ea5e9',
    keypad: '#475569',
    solar: '#1d4ed8',
    radar: '#15803d',
    robot: '#d97706',
  }
  const color = accents[simulation] ?? '#e8621a'
  return (
    <svg className="carousel-emblem" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="3" y="3" width="34" height="34" rx="9" fill="#f7f2e8" stroke="#ded5c5" strokeWidth="1.5" />
      {simulation === 'blink' ? (
        <>
          <circle cx="14" cy="18" r="5" fill="#ef4444" stroke="#1e2d3d" strokeWidth="1.4" />
          <circle cx="26" cy="18" r="5" fill="#22c55e" stroke="#1e2d3d" strokeWidth="1.4" />
          <path d="M14 23v7M26 23v7" stroke="#1e2d3d" strokeWidth="1.8" />
        </>
      ) : simulation === 'wifi' || simulation === 'espnow' ? (
        <>
          <path d="M10 18a14 14 0 0 1 20 0" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 23a8 8 0 0 1 12 0" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="20" cy="28" r="2.5" fill="#1e2d3d" />
        </>
      ) : simulation === 'ring' ? (
        <circle cx="20" cy="20" r="10" fill="none" stroke={color} strokeWidth="4" strokeDasharray="4 3" />
      ) : simulation === 'switch' ? (
        <>
          <rect x="11" y="9" width="16" height="22" rx="2" fill="#fffdf9" stroke="#1e2d3d" strokeWidth="1.8" />
          <line x1="22" y1="15" x2="22" y2="23" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="11" y="11" width="18" height="18" rx="4" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="1.8" />
          <circle cx="20" cy="20" r="4.5" fill={color} />
        </>
      )}
    </svg>
  )
}

export function LessonCarousel() {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const completedIds = useSimulatorStore((s) => s.completedIds)
  const selectLesson = useSimulatorStore((s) => s.selectLesson)
  const toggleComplete = useSimulatorStore((s) => s.toggleComplete)
  const trackRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = trackRef.current?.querySelector(`[data-lesson-id="${activeLessonId}"]`)
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    }
  }, [activeLessonId])

  function scrollByCards(direction: -1 | 1) {
    trackRef.current?.scrollBy({ left: direction * 520, behavior: 'smooth' })
  }

  return (
    <section className="lesson-carousel-bar" aria-label="Lessons">
      <div className="carousel-header-row">
        <h2>LESSONS</h2>
        <span className="carousel-sub">{completedIds.length} / {lessons.length} COMPLETED</span>
      </div>
      <div className="carousel-shell">
        <button
          type="button"
          className="carousel-arrow"
          onClick={() => scrollByCards(-1)}
          aria-label="Earlier lessons"
        >
          ‹
        </button>

        <div className="carousel-track" ref={trackRef} role="group" aria-label="All 20 ESP32 lessons">
          {lessons.map((lesson, idx) => {
            const scene = LESSON_SCENE_MAP.get(lesson.id)
            const isActive = lesson.id === activeLessonId
            const isDone = completedIds.includes(lesson.id)
            return (
              <div
                key={lesson.id}
                data-lesson-id={lesson.id}
                className={`carousel-card${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
              >
                <button
                  type="button"
                  className="carousel-card-main"
                  aria-label={`Lesson ${idx + 1}: ${scene?.referenceTitle ?? lesson.title}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => selectLesson(lesson.id)}
                >
                  <LessonEmblem simulation={lesson.simulation} />
                  <span className="carousel-card-text">
                    <strong>{idx + 1}. {(scene?.shortTitle ?? lesson.title).toUpperCase()}</strong>
                    <small>{lesson.category}</small>
                  </span>
                </button>
                <button
                  type="button"
                  className={`carousel-check${isDone ? ' is-done' : ''}`}
                  title={isDone ? 'Completed (click to toggle)' : 'Mark lesson complete'}
                  aria-label={isDone ? `Unmark ${lesson.title} complete` : `Mark ${lesson.title} complete`}
                  onClick={() => toggleComplete(lesson.id)}
                >
                  {isDone ? '✓' : ''}
                </button>
              </div>
            )
          })}
        </div>

        <button
          type="button"
          className="carousel-arrow"
          onClick={() => scrollByCards(1)}
          aria-label="More lessons"
        >
          ›
        </button>
      </div>
    </section>
  )
}
