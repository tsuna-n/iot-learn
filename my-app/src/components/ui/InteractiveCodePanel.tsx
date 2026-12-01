/**
 * InteractiveCodePanel — "TRY IT YOURSELF" Arduino C++ sketch viewer with:
 * - Syntax highlighting & line numbers
 * - Inline clickable editable parameter values that live-update the simulation
 * - Copy code, Run / Stop orange button, Reset button
 * - Integrated live Serial Monitor (115200 baud)
 */

import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { EditableSketchParam, LessonSceneConfig } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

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
  // Split comment first
  const commentIdx = line.indexOf('//')
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : ''

  const tokens = codePart.split(/("[^"]*"|\b\w+\b)/g)
  const nodes: ReactNode[] = []

  tokens.forEach((tok, idx) => {
    if (!tok) return
    if (tok.startsWith('"')) {
      nodes.push(<span key={`s-${idx}`} className="tok-str">{tok}</span>)
      return
    }
    const matchingParam = editableParams.find((p) => p.tokenPattern === tok)
    if (matchingParam) {
      const currentVal = paramValues[matchingParam.key] ?? matchingParam.defaultValue
      nodes.push(
        <button
          key={`p-${idx}`}
          type="button"
          className="inline-param-btn"
          title={`Adjust ${matchingParam.label} (${matchingParam.min}–${matchingParam.max} ${matchingParam.unit})`}
          onClick={() => onEditParam(matchingParam)}
        >
          {currentVal}
        </button>,
      )
      return
    }
    if (KEYWORDS.has(tok)) {
      nodes.push(<span key={`k-${idx}`} className="tok-kw">{tok}</span>)
    } else if (BUILTINS.has(tok)) {
      nodes.push(<span key={`b-${idx}`} className="tok-fn">{tok}</span>)
    } else if (/^\d+(\.\d+)?f?$/.test(tok)) {
      nodes.push(<span key={`n-${idx}`} className="tok-num">{tok}</span>)
    } else {
      nodes.push(<span key={`t-${idx}`}>{tok}</span>)
    }
  })

  if (commentPart) {
    nodes.push(<span key="cmt" className="tok-cmt">{commentPart}</span>)
  }
  return nodes
}

export function InteractiveCodePanel({ lessonId, sketch, scene }: InteractiveCodePanelProps) {
  const running = useSimulatorStore((s) => s.running)
  const toggleRunning = useSimulatorStore((s) => s.toggleRunning)
  const resetLesson = useSimulatorStore((s) => s.resetLesson)
  const sketchParams = useSimulatorStore((s) => s.sketchParams[lessonId] ?? {})
  const setSketchParam = useSimulatorStore((s) => s.setSketchParam)
  const serialLogs = useSimulatorStore((s) => s.serialLogs)
  const clearSerial = useSimulatorStore((s) => s.clearSerial)
  const baudRate = useSimulatorStore((s) => s.baudRate)

  const [copied, setCopied] = useState(false)
  const [editingParam, setEditingParam] = useState<EditableSketchParam | null>(null)
  const serialEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    serialEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' })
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

  return (
    <section className="code-studio-card" aria-label="Try it yourself">
      <div className="code-studio-head">
        <div>
          <h2>TRY IT YOURSELF</h2>
          {scene.editableParams.length > 0 && (
            <span className="editable-hint">Click highlighted numbers to tune live</span>
          )}
        </div>
        <div className="code-studio-actions">
          <button type="button" className="studio-icon-btn" onClick={handleCopy} aria-label="Copy code" title="Copy Arduino sketch">
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" className="studio-icon-btn" onClick={resetLesson} aria-label="Reset simulation" title="Reset lesson">
            Reset
          </button>
          <button
            type="button"
            className={`studio-run-btn${running ? ' is-running' : ''}`}
            onClick={toggleRunning}
            aria-label={running ? 'Stop sketch' : 'Run sketch'}
          >
            {running ? '■ Stop' : '▶ Run'}
          </button>
        </div>
      </div>

      {editingParam && (
        <div className="param-popover" role="region" aria-label={`Edit ${editingParam.label}`}>
          <div className="param-popover-row">
            <strong>{editingParam.label}</strong>
            <span>
              {sketchParams[editingParam.key] ?? editingParam.defaultValue} {editingParam.unit}
            </span>
            <button type="button" className="mini-close-btn" onClick={() => setEditingParam(null)} aria-label="Close parameter editor">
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

      <div className="code-listing" tabIndex={0}>
        <code>
          {lines.map((line, i) => (
            <div key={i} className="code-line">
              <span className="code-ln">{i + 1}</span>
              <span className="code-src">
                {highlightLine(line, scene.editableParams, sketchParams, (p) => setEditingParam(p))}
              </span>
            </div>
          ))}
        </code>
      </div>

      <div className="serial-monitor" aria-label="Serial monitor">
        <div className="serial-head">
          <div className="serial-title">
            <span className={`serial-dot${running ? ' is-live' : ''}`} />
            <span>SERIAL MONITOR</span>
            <span className="serial-baud">{baudRate} baud</span>
          </div>
          <div className="serial-controls">
            <span className="serial-state">{running ? 'Streaming' : 'Stopped'}</span>
            <button type="button" className="serial-clear-btn" onClick={clearSerial} disabled={serialLogs.length === 0}>
              Clear
            </button>
          </div>
        </div>
        <div className="serial-body" role="log" aria-live="polite">
          {serialLogs.length === 0 ? (
            <p className="serial-empty">
              {running ? 'Listening on virtual UART0…' : 'Press Run to start behavioral simulation and view Serial output.'}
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
    </section>
  )
}
