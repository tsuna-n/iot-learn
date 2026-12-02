/**
 * InteractiveCodePanel — "TRY IT YOURSELF" Arduino C++ sketch card
 * matching https://learn-esp32.vercel.app/:
 * - Header with Expand, Copy, and bright orange Play / red Stop button
 * - Crisp JetBrains Mono syntax highlighting with 41px left gutter divider
 * - Inline clickable {{param}} tokens for every reference parameter (range, choice, swatch, toggle)
 * - Live executing line trace highlight (.line.is-running) synced with BoardStage
 * - Slide-up resizable Serial Monitor console with top drag grip
 */

import { type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  type RawRefParam,
  getDefaultLessonValues,
  getRefLesson,
  renderLessonCodePlain,
  renderLessonCodeTemplate,
} from '../../data/referenceLessons.ts'
import { SMARTGRIP_META, SMARTGRIP_SECTIONS, pickLang } from '../../data/smartGripData.ts'
import { GENUFLEX_META, GENUFLEX_STAGES, pickGenuLang } from '../../data/genuFlexData.ts'
import type { LessonSceneConfig } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { CheckSvg, ExpandIcon } from './RefIcons.tsx'
import { t } from './i18n.ts'

interface InteractiveCodePanelProps {
  lessonId: string
  sketch: string
  scene: LessonSceneConfig
}

const KEYWORDS = new Set([
  'void', 'int', 'long', 'const', 'for', 'if', 'else', 'while', 'return', 'unsigned', 'bool',
  'float', 'char', 'byte', 'sizeof', 'String', 'Servo', 'WebServer', 'BluetoothSerial',
  'uint8_t', 'uint16_t', 'uint32_t', 'constexpr', 'esp_now_peer_info_t', 'esp_now_recv_info_t', 'Adafruit_NeoPixel',
  'Adafruit_SSD1306', 'Adafruit_SH1106G', 'Adafruit_MPU6050', 'sensors_event_t', 'Keypad', 'AccelStepper',
  'Wire', 'BLEDevice', 'BLEServer', 'WiFiClientSecure', 'HTTPClient',
  'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'INPUT_PULLDOWN', 'LED_BUILTIN',
  'WL_CONNECTED', 'WIFI_STA', 'SSD1306_SWITCHCAPVCC', 'SSD1306_WHITE', 'SH110X_WHITE',
  'DRIVER', 'PI', 'true', 'false',
])

const BUILTIN_FNS = new Set([
  'pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogReadResolution', 'analogWrite', 'delay', 'delayMicroseconds',
  'millis', 'tone', 'noTone', 'touchRead', 'ledcAttach', 'ledcWrite', 'map', 'constrain', 'max', 'roundf', 'pulseIn', 'Serial',
  'WiFi', 'ledcSetup', 'ledcAttachPin',
])

function highlightTemplateLine(
  line: string,
  params: RawRefParam[],
  values: Record<string, string | number | boolean>,
  onClickParam: (param: RawRefParam) => void,
): ReactNode[] {
  const preproc = /^(\s*)(#\w+)(.*)$/.exec(line)
  if (preproc) {
    return [
      preproc[1],
      <span key="pp-kw" className="kw">{preproc[2]}</span>,
      <span key="pp-str" className="str">{preproc[3]}</span>,
    ]
  }

  // Split around inline {{paramKey}} tokens first, then syntax-highlight text pieces
  const parts = line.split(/(\{\{\w+\}\})/g)
  const nodes: ReactNode[] = []
  let inComment = false

  parts.forEach((part, pIdx) => {
    if (!part) return
    const paramMatch = /^\{\{(\w+)\}\}$/.exec(part)
    if (paramMatch && !inComment) {
      const key = paramMatch[1]
      const param = params.find((p) => p.key === key)
      const val = values[key] ?? param?.value ?? ''
      if (param) {
        nodes.push(
          <button
            key={`param-${pIdx}`}
            type="button"
            className="param inline-param-btn"
            data-param={key}
            title={`Click to change ${param.label}`}
            onClick={() => onClickParam(param)}
          >
            {String(val)}
          </button>,
        )
      } else {
        nodes.push(<span key={`param-raw-${pIdx}`} className="num">{String(val)}</span>)
      }
      return
    }

    if (inComment) {
      nodes.push(<span key={`cm-cont-${pIdx}`} className="cm">{part}</span>)
      return
    }

    const commentIdx = part.indexOf('//')
    const codeSeg = commentIdx >= 0 ? part.slice(0, commentIdx) : part
    const commentSeg = commentIdx >= 0 ? part.slice(commentIdx) : ''
    if (commentIdx >= 0) inComment = true

    const tokenRe = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:0[xX][\dA-Fa-f]+|\d+(?:\.\d+)?)[uUlLfF]*\b|\b[A-Za-z_]\w*\b(?:\s*\()?)/g
    let last = 0
    let m: RegExpExecArray | null
    let tIdx = 0
    while ((m = tokenRe.exec(codeSeg)) !== null) {
      if (m.index > last) {
        nodes.push(codeSeg.slice(last, m.index))
      }
      const tok = m[0]
      const key = `t-${pIdx}-${tIdx++}`
      if (tok.startsWith('"') || tok.startsWith("'")) {
        nodes.push(<span key={key} className="str">{tok}</span>)
      } else if (/^(?:0[xX]|\d)/.test(tok)) {
        nodes.push(<span key={key} className="num">{tok}</span>)
      } else if (tok.endsWith('(')) {
        const fnName = tok.slice(0, -1).trimEnd()
        const tail = tok.slice(fnName.length)
        const cls = KEYWORDS.has(fnName)
          ? 'kw'
          : fnName !== 'setup' && fnName !== 'loop'
            ? 'fn'
            : 'id'
        nodes.push(
          <span key={key}>
            <span className={cls}>{fnName}</span>
            {tail}
          </span>,
        )
      } else if (KEYWORDS.has(tok)) {
        nodes.push(<span key={key} className="kw">{tok}</span>)
      } else if (BUILTIN_FNS.has(tok)) {
        nodes.push(<span key={key} className="fn">{tok}</span>)
      } else {
        nodes.push(<span key={key} className="id">{tok}</span>)
      }
      last = tokenRe.lastIndex
    }
    if (last < codeSeg.length) {
      nodes.push(codeSeg.slice(last))
    }
    if (commentSeg) {
      nodes.push(<span key={`cm-${pIdx}`} className="cm">{commentSeg}</span>)
    }
  })

  return nodes
}

export function InteractiveCodePanel({ lessonId, sketch }: InteractiveCodePanelProps) {
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const running = useSimulatorStore((s) => s.running)
  const toggleRunning = useSimulatorStore((s) => s.toggleRunning)
  const setRunning = useSimulatorStore((s) => s.setRunning)
  const lessonValuesMap = useSimulatorStore((s) => s.lessonValues)
  const setLessonValue = useSimulatorStore((s) => s.setLessonValue)
  const tracedLine = useSimulatorStore((s) => s.tracedLine)
  const serialLogs = useSimulatorStore((s) => s.serialLogs)
  const clearSerial = useSimulatorStore((s) => s.clearSerial)
  const codeExpanded = useSimulatorStore((s) => s.codeExpanded)
  const infoExpanded = useSimulatorStore((s) => s.infoExpanded)
  const setCodeExpanded = useSimulatorStore((s) => s.setCodeExpanded)
  const language = useSimulatorStore((s) => s.language)
  const smartGripCodeMode = useSimulatorStore((s) => s.smartGripCodeMode)
  const setSmartGripCodeMode = useSimulatorStore((s) => s.setSmartGripCodeMode)
  const smartGripSectionIdx = useSimulatorStore((s) => s.smartGripSectionIdx)
  const genuFlexCodeMode = useSimulatorStore((s) => s.genuFlexCodeMode)
  const setGenuFlexCodeMode = useSimulatorStore((s) => s.setGenuFlexCodeMode)
  const genuFlexStageIdx = useSimulatorStore((s) => s.genuFlexStageIdx)

  const isSmartGrip = !sandboxMode && lessonId === 'smartgrip'
  const isGenuFlex = !sandboxMode && lessonId === 'genu-flex'
  const activeSmartGripSection = SMARTGRIP_SECTIONS[smartGripSectionIdx] ?? SMARTGRIP_SECTIONS[0]
  const activeGenuFlexStage = GENUFLEX_STAGES[genuFlexStageIdx] ?? GENUFLEX_STAGES[0]
  const refLesson = useMemo(() => getRefLesson(lessonId), [lessonId])
  const currentValues = useMemo(
    () => ({
      ...getDefaultLessonValues(refLesson),
      ...(lessonValuesMap[lessonId] ?? {}),
    }),
    [refLesson, lessonValuesMap, lessonId],
  )

  const templateSource = useMemo(() => {
    if (sandboxMode) return sketch
    if (isSmartGrip && smartGripCodeMode === 'section') {
      return activeSmartGripSection.arduinoCode
    }
    if (isGenuFlex && genuFlexCodeMode === 'stage') {
      return activeGenuFlexStage.arduinoCode
    }
    return renderLessonCodeTemplate(refLesson, currentValues)
  }, [
    sandboxMode,
    sketch,
    isSmartGrip,
    smartGripCodeMode,
    activeSmartGripSection,
    isGenuFlex,
    genuFlexCodeMode,
    activeGenuFlexStage,
    refLesson,
    currentValues,
  ])

  const lines = useMemo(() => templateSource.split('\n'), [templateSource])

  // Determine which line index is actively traced during live sketch execution
  const activeLineIndex = useMemo(() => {
    if (!tracedLine || sandboxMode) return -1
    const matches: number[] = []
    lines.forEach((line, idx) => {
      const resolved = line.replace(/\{\{(\w+)\}\}/g, (_, k) => String(currentValues[k] ?? ''))
      if (resolved.includes(tracedLine.text)) matches.push(idx)
    })
    if (!matches.length) return -1
    return matches[Math.min(tracedLine.nth ?? 0, matches.length - 1)]
  }, [tracedLine, sandboxMode, lines, currentValues])

  const [copied, setCopied] = useState(false)
  const [editingParamState, setEditingParamState] = useState<{ lessonId: string; param: RawRefParam } | null>(null)
  const [consoleHeight, setConsoleHeight] = useState(96)
  const [sizingConsole, setSizingConsole] = useState(false)
  const serialEndRef = useRef<HTMLDivElement | null>(null)

  const editingParam = editingParamState?.lessonId === lessonId ? editingParamState.param : null
  const setEditingParam = (param: RawRefParam | null) =>
    setEditingParamState(param ? { lessonId, param } : null)

  const consoleOpen = running || serialLogs.length > 0

  useEffect(() => {
    const container = serialEndRef.current?.parentElement
    if (container && serialLogs.length > 0) {
      container.scrollTop = container.scrollHeight
    }
  }, [serialLogs.length])

  async function handleCopy() {
    const effectiveSketch = sandboxMode
      ? sketch
      : isSmartGrip && smartGripCodeMode === 'section'
        ? activeSmartGripSection.arduinoCode
        : isGenuFlex && genuFlexCodeMode === 'stage'
          ? activeGenuFlexStage.arduinoCode
          : renderLessonCodePlain(refLesson, currentValues)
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

  const activeParams = sandboxMode ? [] : refLesson.params ?? []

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
        {isSmartGrip && (
          <div className="sg-code-notice" role="note">
            <span>
              {smartGripCodeMode === 'section'
                ? `${pickLang(activeSmartGripSection.title, language)} · `
                : 'ESP32-C3 Arduino 3.x · '}
              {pickLang(SMARTGRIP_META.simulatorNotice, language)}
            </span>
            {smartGripCodeMode === 'section' && (
              <button
                type="button"
                className="sg-code-mode-btn"
                onClick={() => setSmartGripCodeMode('complete')}
              >
                {language === 'th' ? 'กลับไปโค้ดเต็ม' : 'Full Sketch'}
              </button>
            )}
          </div>
        )}
        {isGenuFlex && (
          <div className="sg-code-notice" role="note">
            <span>
              {genuFlexCodeMode === 'stage'
                ? `${pickGenuLang(activeGenuFlexStage.title, language)} · `
                : 'ESP32-C3 Arduino (115200 baud) · '}
              {pickGenuLang(GENUFLEX_META.simulatorNotice, language)}
            </span>
            {genuFlexCodeMode === 'stage' && (
              <button
                type="button"
                className="sg-code-mode-btn"
                onClick={() => setGenuFlexCodeMode('complete')}
              >
                {language === 'th' ? 'กลับไปโค้ดเต็ม' : 'Full Sketch'}
              </button>
            )}
          </div>
        )}
        {editingParam && (
          <div className="param-popover" role="region" aria-label={`Edit ${editingParam.label}`}>
            <div className="param-popover-row">
              <strong>{editingParam.label}</strong>
              <span>
                {String(currentValues[editingParam.key] ?? editingParam.value)}
                {editingParam.unit ? ` ${editingParam.unit}` : ''}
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
            {editingParam.type === 'range' && (
              <input
                type="range"
                min={editingParam.min ?? 0}
                max={editingParam.max ?? 100}
                step={editingParam.step ?? 1}
                value={Number(currentValues[editingParam.key] ?? editingParam.value)}
                onChange={(e) => setLessonValue(lessonId, editingParam.key, Number(e.target.value))}
              />
            )}
            {editingParam.type === 'choice' && editingParam.options && (
              <div className="choice-chips">
                {editingParam.options.map((opt) => {
                  const active = (currentValues[editingParam.key] ?? editingParam.value) === opt.value
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      className={`choice-chip${active ? ' is-active' : ''}`}
                      onClick={() => setLessonValue(lessonId, editingParam.key, opt.value)}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            )}
            {editingParam.type === 'swatch' && editingParam.options && (
              <div className="led-swatches">
                {editingParam.options.map((opt) => {
                  const active = (currentValues[editingParam.key] ?? editingParam.value) === opt.value
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      className={`swatch-dot${active ? ' is-active' : ''}`}
                      style={{ background: opt.color }}
                      title={opt.label}
                      onClick={() => setLessonValue(lessonId, editingParam.key, opt.value)}
                    />
                  )
                })}
              </div>
            )}
          </div>
        )}

        <pre className="code" tabIndex={0}>
          <code>
            {lines.map((line, i) => (
              <span key={i} className={`line${i === activeLineIndex ? ' is-running' : ''}`}>
                <span className="ln">{i + 1}</span>
                {highlightTemplateLine(line, activeParams, currentValues, (p) => setEditingParam(p))}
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
            <span className="console-title">Serial monitor</span>
            <span className="console-status">{running ? 'Running' : 'Stopped'}</span>
            {serialLogs.length > 0 && (
              <button
                type="button"
                className="console-clear-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  clearSerial()
                }}
              >
                Clear
              </button>
            )}
            <button
              type="button"
              className="console-close"
              aria-label="Stop sketch"
              onClick={(e) => {
                e.stopPropagation()
                setRunning(false)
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
              <p className="serial-empty">Press Run to start simulation and view Serial output.</p>
            ) : (
              serialLogs.map((entry) => (
                <div key={entry.id} className={`serial-line kind-${entry.kind}`}>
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
