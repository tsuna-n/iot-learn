import { useEffect, useMemo, useState } from 'react'
import { lessons } from './lessons.js'
import Circuit from './Circuit.jsx'
import Tutor from './Tutor.jsx'
import './App.css'

const progressKey = 'esp32-workspace-completed-v1'

function readCompleted() {
  try {
    const stored = JSON.parse(localStorage.getItem(progressKey) || '[]')
    return Array.isArray(stored) ? stored.filter((id) => lessons.some((lesson) => lesson.id === id)) : []
  } catch { return [] }
}

function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function Icon({ name }) {
  const paths = {
    play: <path d="m8 5 11 7-11 7z" />,
    pause: <><path d="M8 5h3v14H8z" /><path d="M15 5h3v14h-3z" /></>,
    reset: <><path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" /><path d="M3 3v5h5" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" /><path d="M4 5.5v15M8 7h8" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    check: <path d="m5 12 4 4L19 6" />,
    bolt: <path d="m13 2-3 8h7l-6 12 2-9H6z" />,
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function App() {
  const [activeId, setActiveId] = useState(lessons[0]?.id)
  const [completed, setCompleted] = useState(readCompleted)
  const [startedAt, setStartedAt] = useState(null)
  const running = startedAt !== null
  const [elapsed, setElapsed] = useState(0)
  const [input, setInput] = useState(0)
  const [activeTab, setActiveTab] = useState('wiring')
  const [category, setCategory] = useState('All lessons')
  const lesson = lessons.find((item) => item.id === activeId) || lessons[0]
  const categories = useMemo(() => ['All lessons', ...new Set(lessons.map((item) => item.category))], [])
  const visibleLessons = category === 'All lessons' ? lessons : lessons.filter((item) => item.category === category)
  const currentIndex = lessons.findIndex((item) => item.id === lesson.id)

  useEffect(() => {
    if (startedAt === null) return undefined
    const timer = window.setInterval(() => setElapsed(performance.now() - startedAt), 100)
    return () => window.clearInterval(timer)
  }, [startedAt])

  useEffect(() => {
    try { localStorage.setItem(progressKey, JSON.stringify(completed)) } catch { /* Progress stays usable if storage is unavailable. */ }
  }, [completed])

  function toggleRunning() {
    const now = performance.now()
    if (startedAt === null) {
      setStartedAt(now - elapsed)
    } else {
      setElapsed(now - startedAt)
      setStartedAt(null)
    }
  }

  function chooseLesson(nextLesson) {
    setActiveId(nextLesson.id)
    setStartedAt(null)
    setElapsed(0)
    setInput(nextLesson.initialInput ?? 0)
    setActiveTab('wiring')
  }

  function resetLesson() {
    setStartedAt(null)
    setElapsed(0)
    setInput(lesson.initialInput ?? 0)
  }

  function markComplete() {
    setCompleted((previous) => previous.includes(lesson.id) ? previous : [...previous, lesson.id])
  }

  return (
    <div className="workspace-shell">
      <header className="topbar">
        <a className="brand" href="#workspace" aria-label="Circuit School home">
          <span className="brand-mark"><Icon name="bolt" /></span>
          <span>CIRCUIT<span className="brand-light"> SCHOOL</span></span>
        </a>
        <div className="topbar-center"><span className="live-dot" /> INTERACTIVE LAB <span className="topbar-divider">/</span> ESP32</div>
        <div className="profile-chip"><span className="avatar">S</span><span>My workspace</span></div>
      </header>

      <div className="workspace-layout" id="workspace">
        <aside className="lesson-sidebar" aria-label="Lesson navigation">
          <div className="sidebar-heading"><div><span className="eyebrow">YOUR CURRICULUM</span><h2>Learning path</h2></div><span className="lesson-count">{String(lessons.length).padStart(2, '0')}</span></div>
          <label className="select-wrap" htmlFor="category-filter"><span className="sr-only">Filter lessons by category</span>
            <select id="category-filter" value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select>
          </label>
          <nav className="lesson-list">
            {visibleLessons.map((item) => {
              const index = lessons.findIndex((entry) => entry.id === item.id)
              const isActive = item.id === lesson.id
              const isDone = completed.includes(item.id)
              return <button key={item.id} className={`lesson-nav-item${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`} type="button" onClick={() => chooseLesson(item)} aria-current={isActive ? 'step' : undefined}>
                <span className="lesson-step">{isDone ? <Icon name="check" /> : String(index + 1).padStart(2, '0')}</span>
                <span className="lesson-nav-copy"><span className="lesson-nav-title">{item.title}</span><span className="lesson-nav-category">{item.category}</span></span>
                {isActive && <span className="nav-chevron"><Icon name="chevron" /></span>}
              </button>
            })}
          </nav>
          <div className="progress-card"><div className="progress-card-top"><span>PATH PROGRESS</span><strong>{completed.length}/{lessons.length}</strong></div><div className="progress-track"><span style={{ width: `${(completed.length / lessons.length) * 100}%` }} /></div><p>{completed.length === lessons.length ? 'Every lesson complete. Brilliant work.' : 'Small experiments. Big ideas.'}</p></div>
        </aside>

        <main className="lesson-main">
          <div className="breadcrumb"><span>LEARNING PATH</span><Icon name="chevron" /><span>{lesson.category.toUpperCase()}</span><span className="breadcrumb-spacer" /><span className="lesson-index">LESSON {String(currentIndex + 1).padStart(2, '0')} <span>/ {String(lessons.length).padStart(2, '0')}</span></span></div>
          <section className="lesson-intro"><div className="lesson-intro-copy"><span className="lesson-kicker"><span className="kicker-line" />{lesson.category}</span><h1>{lesson.title}</h1><p>{lesson.summary}</p></div><div className="lesson-badge"><span className="badge-icon"><Icon name="bolt" /></span><span>HANDS-ON<br /><strong>SIMULATION</strong></span></div></section>
          <section className="simulator-panel" aria-label="Interactive circuit simulator">
            <div className="simulator-header"><div className="simulator-title"><span className="panel-dot" /><div><h2>Live simulator</h2><span>ESP32 DEV MODULE · VIRTUAL BENCH</span></div></div><div className="simulator-tools"><span className={`run-status${running ? ' is-running' : ''}`}><i />{running ? 'RUNNING' : 'PAUSED'}</span><span className="sim-divider" /><span className="timer-readout" aria-label={`Elapsed time ${formatTime(elapsed)}`}>{formatTime(elapsed)}</span><button type="button" className="icon-button reset-button" onClick={resetLesson} aria-label="Reset simulation"><Icon name="reset" /></button><button type="button" className={`run-button${running ? ' pause-button' : ''}`} onClick={toggleRunning}><Icon name={running ? 'pause' : 'play'} />{running ? 'Pause' : 'Run lesson'}</button></div></div>
            <div className="circuit-stage"><Circuit lesson={lesson} running={running} elapsed={elapsed} input={input} setInput={setInput} /></div>
          </section>

          <div className="details-grid">
            <section className="lesson-details card-surface"><div className="section-heading"><div><span className="eyebrow">GET SET UP</span><h2>Build the circuit</h2></div><span className="parts-count">{lesson.parts.length} PARTS</span></div><div className="parts-list">{lesson.parts.map((part) => <span className="part-chip" key={part}><span className="part-check"><Icon name="check" /></span>{part}</span>)}</div><div className="detail-tabs" role="tablist" aria-label="Lesson reference"><button type="button" role="tab" aria-selected={activeTab === 'wiring'} className={activeTab === 'wiring' ? 'selected' : ''} onClick={() => setActiveTab('wiring')}>Wiring guide</button><button type="button" role="tab" aria-selected={activeTab === 'sketch'} className={activeTab === 'sketch' ? 'selected' : ''} onClick={() => setActiveTab('sketch')}>Arduino sketch</button></div>
              {activeTab === 'wiring' ? <div className="wiring-content" role="tabpanel"><ol className="wiring-list">{lesson.wiring.map((step, index) => <li key={`${index}-${step}`}><span>{String(index + 1).padStart(2, '0')}</span><p>{step}</p></li>)}</ol><div className="goal-note"><span className="goal-icon"><Icon name="bolt" /></span><p><strong>YOUR CHALLENGE</strong>{lesson.goal}</p></div></div> : <div className="code-content" role="tabpanel"><div className="code-toolbar"><span><i /> <i /> <i /></span><span>sketch.ino</span><span>ARDUINO C++</span></div><pre><code>{lesson.sketch}</code></pre></div>}
            </section>
            <div className="side-column"><section className="completion-card"><div className="completion-icon"><Icon name="check" /></div><div><span className="eyebrow">ONE STEP AT A TIME</span><h2>{completed.includes(lesson.id) ? 'Lesson complete' : 'Finished experimenting?'}</h2><p>{completed.includes(lesson.id) ? 'Your progress is saved on this device.' : 'Mark this lesson done and keep your momentum.'}</p></div><button type="button" onClick={markComplete} disabled={completed.includes(lesson.id)} aria-label={completed.includes(lesson.id) ? 'Lesson completed' : 'Mark lesson complete'}><Icon name="check" />{completed.includes(lesson.id) ? 'Completed' : 'Mark complete'}</button></section><Tutor key={lesson.id} lesson={lesson} /></div>
          </div>
          <footer className="lesson-footer"><span>LEARN BY MAKING. ONE CIRCUIT AT A TIME.</span><div><button type="button" disabled={currentIndex === 0} onClick={() => chooseLesson(lessons[currentIndex - 1])}>← Previous</button><button type="button" disabled={currentIndex === lessons.length - 1} onClick={() => chooseLesson(lessons[currentIndex + 1])}>Next lesson <Icon name="chevron" /></button></div></footer>
        </main>
      </div>
    </div>
  )
}

export default App
