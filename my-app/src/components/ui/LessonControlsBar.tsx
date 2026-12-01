/**
 * LessonControlsBar — Sleek warm parchment floating bench controls synchronized with the 3D scene
 * and single authoritative Zustand simulator store.
 * Includes optional Web Audio API tone output for Piezo Siren & Touch Piano.
 */

import { useEffect, useRef } from 'react'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

interface LessonData {
  id: string
  title: string
  simulation: string
  inputLabel?: string
  goal: string
}

export function LessonControlsBar({ lesson }: { lesson: LessonData }) {
  const running = useSimulatorStore((s) => s.running)
  const elapsed = useSimulatorStore((s) => s.elapsed)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const setInput = useSimulatorStore((s) => s.setInput)
  const setLessonValue = useSimulatorStore((s) => s.setLessonValue)
  const pressKeypadDigit = useSimulatorStore((s) => s.pressKeypadDigit)
  const clearKeypad = useSimulatorStore((s) => s.clearKeypad)
  const toggleRunning = useSimulatorStore((s) => s.toggleRunning)
  const audioEnabled = useSimulatorStore((s) => s.audioEnabled)

  const syncStageValue = (val: number) => {
    setInput(val)
    switch (lesson.simulation) {
      case 'switch':
        setLessonValue(lesson.id, 'open', val >= 50 ? 75 : 0)
        break
      case 'ring':
        setLessonValue(lesson.id, 'pot', Math.round((val / 100) * 4095))
        break
      case 'light':
        setLessonValue(lesson.id, 'cover', Math.round(100 - val))
        break
      case 'distance':
      case 'parking':
        setLessonValue(lesson.id, 'sweep', false)
        setLessonValue(lesson.id, 'gap', Math.round(5 + ((100 - val) / 100) * 45))
        break
      case 'pump':
        setLessonValue(lesson.id, 'level', Math.round(val))
        break
      case 'solar':
        setLessonValue(lesson.id, 'sweep', false)
        setLessonValue(lesson.id, 'sun', Math.round(val))
        break
      case 'radar':
        setLessonValue(lesson.id, 'sweep', false)
        setLessonValue(lesson.id, 'car', Math.round(val))
        break
      case 'gate':
        setLessonValue(lesson.id, 'sweep', false)
        setLessonValue(lesson.id, 'car', val >= 50 ? 50 : 0)
        break
      case 'motor':
        setLessonValue(lesson.id, 'speed', Math.round(60 + (val / 100) * 195))
        break
      case 'buzzer':
        setLessonValue(lesson.id, 'volume', Math.round(val))
        break
      default:
        break
    }
  }

  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  useEffect(() => {
    const shouldPlay =
      audioEnabled &&
      running &&
      ((lesson.simulation === 'buzzer' && snapshot.frequency) ||
        (lesson.simulation === 'touch' && snapshot.active && snapshot.frequency))

    if (!shouldPlay) {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.02)
      }
      return
    }

    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx()
      const ctx = audioCtxRef.current
      if (ctx.state === 'suspended') void ctx.resume()
      if (!oscRef.current) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'square'
        gain.gain.value = 0
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        oscRef.current = osc
        gainRef.current = gain
      }
      if (snapshot.frequency && oscRef.current && gainRef.current) {
        oscRef.current.frequency.setTargetAtTime(snapshot.frequency, ctx.currentTime, 0.02)
        gainRef.current.gain.setTargetAtTime(0.035, ctx.currentTime, 0.02)
      }
    } catch {
      // Ignore Web Audio restrictions in headless browsers
    }
  }, [audioEnabled, running, lesson.simulation, snapshot.active, snapshot.frequency])

  useEffect(() => {
    return () => {
      try {
        oscRef.current?.stop()
        void audioCtxRef.current?.close()
      } catch {
        // ignore cleanup errors
      }
    }
  }, [])

  const isKeypad = lesson.simulation === 'keypad'
  const isTouch = lesson.simulation === 'touch'
  const isSwitch = ['switch', 'gate', 'wifi', 'bluetooth', 'espnow'].includes(lesson.simulation)
  const needsInput = Boolean(lesson.inputLabel)
  const toggleOn = snapshot.input >= 50
  const labelId = `bench-ctrl-${lesson.id}`

  return (
    <div
      className={`bench-controls-strip${!needsInput && !running ? ' is-idle-compact' : ''}`}
      role="region"
      aria-label="Interactive bench controls"
    >
      <div className="bench-telemetry">
        <span className={`telemetry-dot${running ? ' is-live' : ''}`} />
        <span className="telemetry-mode">{running ? 'RUNNING' : 'IDLE'}</span>
        <strong className="telemetry-status" aria-live="polite">{snapshot.status}</strong>
        <span className="telemetry-time">{(elapsed / 1000).toFixed(1)}s</span>
      </div>

      {needsInput && (
        <div className="bench-input-row">
          <div className="bench-input-head">
            <label htmlFor={labelId}>{lesson.inputLabel}</label>
            <output>
              {isKeypad
                ? `${snapshot.code.length}/4`
                : isTouch
                  ? snapshot.active
                    ? `${snapshot.frequency} Hz`
                    : 'Tap pad'
                  : isSwitch
                    ? toggleOn
                      ? 'ACTIVE'
                      : 'INACTIVE'
                    : `${Math.round(snapshot.input)}%`}
            </output>
          </div>

          {isKeypad ? (
            <div className="bench-keys" role="group" aria-labelledby={labelId}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={!running || snapshot.active || snapshot.code.length >= 4}
                  onClick={() => pressKeypadDigit(d)}
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                className="key-clear"
                disabled={!running || !snapshot.code}
                onClick={clearKeypad}
              >
                Clear
              </button>
            </div>
          ) : isTouch ? (
            <div className="bench-keys touch-pads" role="group" aria-labelledby={labelId}>
              {[
                { note: 1, name: 'C4', hz: 262 },
                { note: 2, name: 'D4', hz: 294 },
                { note: 3, name: 'E4', hz: 330 },
                { note: 4, name: 'F4', hz: 349 },
              ].map((pad) => (
                <button
                  key={pad.note}
                  type="button"
                  aria-pressed={snapshot.note === pad.note && snapshot.active}
                  disabled={!running}
                  onClick={() => setInput(snapshot.note === pad.note ? 0 : pad.note)}
                >
                  <strong>{pad.name}</strong>
                  <small>{pad.hz} Hz</small>
                </button>
              ))}
              <button
                type="button"
                className="key-clear"
                disabled={!running || !snapshot.active}
                onClick={() => setInput(0)}
              >
                Release
              </button>
            </div>
          ) : isSwitch ? (
            <div className="bench-switch-row">
              <button
                id={labelId}
                type="button"
                className={`bench-toggle-btn${toggleOn ? ' is-on' : ''}`}
                aria-pressed={toggleOn}
                onClick={() => {
                  if (!running) toggleRunning()
                  syncStageValue(toggleOn ? 0 : 100)
                }}
              >
                <span className="toggle-pill"><i /></span>
                <span>{lesson.inputLabel}: {toggleOn ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          ) : (
            <input
              id={labelId}
              className="bench-range"
              type="range"
              min={0}
              max={100}
              value={snapshot.input}
              aria-label={lesson.inputLabel}
              onChange={(e) => syncStageValue(Number(e.target.value))}
            />
          )}
        </div>
      )}
    </div>
  )
}
