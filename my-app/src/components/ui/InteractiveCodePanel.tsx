/**
 * InteractiveCodePanel — "TRY IT YOURSELF" Arduino C++ sketch card
 * matching learn-esp32.vercel.app:
 * - Header with Expand, Copy, and bright orange Play / red Stop button
 * - Crisp JetBrains Mono syntax highlighting with 41px left gutter divider
 * - Inline clickable editable parameter values with live slider popover
 * - Slide-up resizable Serial Monitor console with top drag grip
 */

import { type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import type { EditableSketchParam, LessonSceneConfig } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { CheckSvg, ExpandIcon } from './RefIcons.tsx'
import { t } from './i18n.ts'

interface InteractiveCodePanelProps {
  lessonId: string
  sketch: string
  scene: LessonSceneConfig
}

const KEYWORDS = new Set([
  'const', 'int', 'void', 'bool', 'float', 'unsigned', 'long', 'char', 'static', 'for', 'if', 'else', 'return', 'true', 'false',
])
const BUILTINS = new Set([
  'pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogReadResolution', 'delay', 'delayMicroseconds',
  'millis', 'tone', 'noTone', 'touchRead', 'ledcAttach', 'ledcWrite', 'map', 'constrain', 'pulseIn', 'Serial',
  'OUTPUT', 'INPUT', 'INPUT_PULLUP', 'OUTPUT_OPEN_DRAIN', 'HIGH', 'LOW', 'WiFi', 'WebServer', 'BluetoothSerial',
])

function highlightLine(
  line: string,
  editableParams: EditableSketchParam[],
  paramValues: Record<string, number>,
  onEditParam: (param: EditableSketchParam) => void,
): ReactNode[] {
  const commentIdx = line.indexOf('//')
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : ''

  const tokens = codePart.split(/("[^"]*"|\b\w+\b)/g)
  const nodes: ReactNode[] = []

  tokens.forEach((tok, idx) => {
    if (!tok) return
    if (tok.startsWith('"')) {
      nodes.push(<span key={`s-${idx}`} className="str">{tok}</span>)
      return
    }
    const matchingParam = editableParams.find((p) => p.tokenPattern === tok)
    if (matchingParam) {
      const currentVal = paramValues[matchingParam.key] ?? matchingParam.defaultValue
      nodes.push(
        <button
          key={`p-${idx}`}
          type="button"
          className="param inline-param-btn"
          title={`Adjust ${matchingParam.label} (${matchingParam.min}–${matchingParam.max} ${matchingParam.unit})`}
          onClick={() => onEditParam(matchingParam)}
        >
          {currentVal}
        </button>,
      )
      return
    }
    if (KEYWORDS.has(tok)) {
      nodes.push(<span key={`k-${idx}`} className="kw">{tok}</span>)
    } else if (BUILTINS.has(tok)) {
      nodes.push(<span key={`b-${idx}`} className="fn">{tok}</span>)
    } else if (/^\d+(\.\d+)?f?$/.test(tok)) {
      nodes.push(<span key={`n-${idx}`} className="num">{tok}</span>)
    } else {
      nodes.push(<span key={`t-${idx}`} className="id">{tok}</span>)
    }
  })

  if (commentPart) {
    nodes.push(<span key="cmt" className="cm">{commentPart}</span>)
  }
  return nodes
}

export function InteractiveCodePanel({ lessonId, sketch, scene }: InteractiveCodePanelProps) {
  const running = useSimulatorStore((s) => s.running)
  const toggleRunning = useSimulatorStore((s) => s.toggleRunning)
  const setRunning = useSimulatorStore((s) => s.setRunning)
  const sketchParams = useSimulatorStore((s) => s.sketchParams[lessonId] ?? {})
  const setSketchParam = useSimulatorStore((s) => s.setSketchParam)
  const serialLogs = useSimulatorStore((s) => s.serialLogs)
  const clearSerial = useSimulatorStore((s) => s.clearSerial)
  const codeExpanded = useSimulatorStore((s) => s.codeExpanded)
  const infoExpanded = useSimulatorStore((s) => s.infoExpanded)
  const setCodeExpanded = useSimulatorStore((s) => s.setCodeExpanded)
  const language = useSimulatorStore((s) => s.language)

  const [copied, setCopied] = useState(false)
  const [editingParam, setEditingParam] = useState<EditableSketchParam | null>(null)
  const [consoleHeight, setConsoleHeight] = useState(96)
  const [sizingConsole, setSizingConsole] = useState(false)
  const serialEndRef = useRef<HTMLDivElement | null>(null)

  const consoleOpen = running || serialLogs.length > 0

  useEffect(() => {
    const container = serialEndRef.current?.parentElement
    if (container && serialLogs.length > 0) {
      container.scrollTop = container.scrollHeight
    }
  }, [serialLogs.length])

  const lines = sketch.split('\n')

  async function handleCopy() {
    let effectiveSketch = sketch
    for (const p of scene.editableParams) {
      const val = sketchParams[p.key]
      if (val !== undefined && String(val) !== p.tokenPattern) {
        effectiveSketch = effectiveSketch.replace(new RegExp(`\\b${p.tokenPattern}\\b`, 'g'), String(val))
      }
    }
    try {
      await navigator.clipboard.writeText(effectiveSketch)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  function startConsoleResize(e: ReactPointerEvent) {
    e.preventDefault()
    const startY = e.clientY
    const startH = consoleHeight
    setSizingConsole(true)

    const onMove = (ev: PointerEvent) => {
      const next = Math.max(70, Math.min(340, startH + (startY - ev.clientY)))
      setConsoleHeight(next)
    }
    const onUp = () => {
      setSizingConsole(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return (
    <section
      className={`code-card${codeExpanded ? ' is-expanded' : ''}${infoExpanded ? ' is-covered' : ''}${sizingConsole ? ' is-sizing' : ''}`}
      aria-label="Try it yourself"
      data-state={running ? 'running' : 'idle'}
      style={{ ['--console-h' as string]: `${consoleHeight}px` }}
    >
      <header>
        <h2>{t(language, 'Try it yourself')}</h2>
        <div className="code-actions">
          <button
            type="button"
            className="btn-ghost btn-expand"
            aria-label={codeExpanded ? 'Collapse code' : 'Expand code'}
            title={codeExpanded ? 'Collapse code' : 'Expand code'}
            aria-expanded={codeExpanded}
            onClick={() => setCodeExpanded(!codeExpanded)}
          >
            <ExpandIcon expanded={codeExpanded} />
          </button>

          <button
            type="button"
            className={`btn-ghost btn-copy${copied ? ' is-done' : ''}`}
            aria-label="Copy code"
            title={copied ? 'Copied!' : 'Copy code'}
            onClick={handleCopy}
          >
            {copied ? (
              <CheckSvg />
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="8" y="8" width="11.5" height="12.5" rx="1.6" />
                <path d="M15.5 5.2V4.8c0-.9-.7-1.6-1.6-1.6H6.1c-.9 0-1.6.7-1.6 1.6v9.6c0 .9.7 1.6 1.6 1.6h.4" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="btn-run"
            onClick={toggleRunning}
            aria-label={running ? 'Stop sketch' : 'Run sketch'}
            title={running ? 'Stop sketch (Space)' : 'Run sketch (Space)'}
          >
            {running ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" className="fill" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7.5 4.8v14.4L19 12z" className="fill" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <div className="code-wrap">
        {editingParam && (
          <div className="param-popover" role="region" aria-label={`Edit ${editingParam.label}`}>
            <div className="param-popover-row">
              <strong>{editingParam.label}</strong>
              <span>
                {sketchParams[editingParam.key] ?? editingParam.defaultValue} {editingParam.unit}
              </span>
              <button
                type="button"
                className="mini-close-btn"
                onClick={() => setEditingParam(null)}
                aria-label="Close parameter editor"
              >
                ×
              </button>
            </div>
            <input
              type="range"
              min={editingParam.min}
              max={editingParam.max}
              step={editingParam.step}
              value={sketchParams[editingParam.key] ?? editingParam.defaultValue}
              onChange={(e) => setSketchParam(lessonId, editingParam.key, Number(e.target.value))}
            />
          </div>
        )}

        <pre className="code" tabIndex={0}>
          <code>
            {lines.map((line, i) => (
              <span key={i} className="line">
                <span className="ln">{i + 1}</span>
                {highlightLine(line, scene.editableParams, sketchParams, (p) => setEditingParam(p))}
              </span>
            ))}
          </code>
        </pre>

        <div className={`console${consoleOpen ? ' is-open' : ''}`} aria-label="Serial monitor">
          <div
            className="console-grip"
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize serial monitor"
            onPointerDown={startConsoleResize}
          />
          <div className="console-head" onPointerDown={startConsoleResize}>
            <span className="console-dot" />
            <span className="console-title">{t(language, 'Serial monitor')}</span>
            <span className="console-status">{running ? 'Streaming' : 'Stopped'}</span>
            <button
              type="button"
              className="console-clear"
              onClick={(e) => {
                e.stopPropagation()
                clearSerial()
              }}
              disabled={serialLogs.length === 0}
            >
              Clear
            </button>
            <button
              type="button"
              className="console-close"
              aria-label="Close serial monitor"
              onClick={(e) => {
                e.stopPropagation()
                if (running) setRunning(false)
                clearSerial()
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m7 7 10 10M17 7 7 17" />
              </svg>
            </button>
          </div>
          <div className="console-lines serial-body" role="log" aria-live="polite">
            {serialLogs.length === 0 ? (
              <p className="serial-empty">
                {running ? 'Listening on UART0 (115200 baud)...' : 'Press Run to start simulation.'}
              </p>
            ) : (
              serialLogs.map((entry) => (
                <div key={entry.id} className={`serial-line is-${entry.kind}`}>
                  <span className="serial-ts">[{entry.timestamp}]</span>
                  <span>{entry.text}</span>
                </div>
              ))
            )}
            <div ref={serialEndRef} />
          </div>
        </div>
      </div>
    </section>
  )
}
