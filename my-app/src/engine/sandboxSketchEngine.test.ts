import test from 'node:test'
import assert from 'node:assert/strict'
import {
  collectLoopSerialBetween,
  evaluateParsedSketch,
  parseSandboxSketch,
} from './sandboxSketchEngine.ts'
import { SANDBOX_TEMPLATES, evaluateSandboxCircuit } from './sandboxRuntime.ts'
import { useSandboxStore } from '../store/useSandboxStore.ts'

test('parses blink sketch with custom delay and drives 3D LEDs at the edited cadence', () => {
  const code = `
#define RED_PIN 18
const int GREEN_PIN = 21;

void setup() {
  Serial.begin(115200);
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  Serial.println("Blink ready!");
}

void loop() {
  digitalWrite(RED_PIN, HIGH);
  digitalWrite(GREEN_PIN, LOW);
  delay(200);
  digitalWrite(RED_PIN, LOW);
  digitalWrite(GREEN_PIN, HIGH);
  delay(300);
}
`
  const parsed = parseSandboxSketch(code)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.baudRate, 115200)
  assert.equal(parsed.loopDurationMs, 500)
  assert.equal(parsed.setupSerial.length, 1)
  assert.equal(parsed.setupSerial[0].text, 'Blink ready!')

  const tpl = SANDBOX_TEMPLATES.find((t) => t.id === 'traffic-light')!

  // t = 100ms -> first phase: IO18 HIGH, IO21 LOW, IO19 untouched (LOW)
  const frameA = evaluateParsedSketch(parsed, 100)
  assert.equal(frameA.pins['18'].high, true)
  assert.equal(frameA.pins['21'].high, false)
  assert.ok(frameA.activeLine > 0)

  const evalA = evaluateSandboxCircuit(tpl.components, tpl.wires, {}, {}, 100, true, true, frameA.pins)
  assert.equal(evalA.componentStates['led-1'].energized, true)
  assert.equal(evalA.componentStates['led-2'].energized, false)
  assert.equal(evalA.componentStates['led-3'].energized, false)

  // t = 350ms -> second phase: IO18 LOW, IO21 HIGH
  const frameB = evaluateParsedSketch(parsed, 350)
  assert.equal(frameB.pins['18'].high, false)
  assert.equal(frameB.pins['21'].high, true)

  const evalB = evaluateSandboxCircuit(tpl.components, tpl.wires, {}, {}, 350, true, true, frameB.pins)
  assert.equal(evalB.componentStates['led-1'].energized, false)
  assert.equal(evalB.componentStates['led-3'].energized, true)
})

test('supports PWM for-loops, Servo.write angles, and tone() frequencies on Lab circuits', () => {
  const servoCode = `
#include <ESP32Servo.h>
Servo gate;

void setup() {
  gate.attach(13);
  pinMode(18, OUTPUT);
}

void loop() {
  for (int i = 0; i <= 180; i += 90) {
    gate.write(i);
    analogWrite(18, i);
    delay(100);
  }
}
`
  const parsed = parseSandboxSketch(servoCode)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.loopDurationMs, 300)

  const servoTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'servo-indicator')!
  const midFrame = evaluateParsedSketch(parsed, 150) // i = 90
  assert.equal(midFrame.pins['13'].angle, 90)
  const midEval = evaluateSandboxCircuit(servoTpl.components, servoTpl.wires, {}, {}, 150, true, true, midFrame.pins)
  assert.equal(midEval.componentStates['servo-1'].angle, 90)
  assert.equal(midEval.activeAngle, 90)

  const endFrame = evaluateParsedSketch(parsed, 250) // i = 180
  const endEval = evaluateSandboxCircuit(servoTpl.components, servoTpl.wires, {}, {}, 250, true, true, endFrame.pins)
  assert.equal(endEval.componentStates['servo-1'].angle, 180)
  assert.ok(endEval.componentStates['led-1'].intensity > 0.65)

  // Tone on alarm buzzer template
  const buzzerCode = `
void setup() {
  pinMode(25, OUTPUT);
}
void loop() {
  tone(25, 880);
  delay(250);
  noTone(25);
  delay(250);
}
`
  const parsedTone = parseSandboxSketch(buzzerCode)
  assert.equal(parsedTone.ok, true)
  const alarmTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'alarm-buzzer')!
  const onFrame = evaluateParsedSketch(parsedTone, 50)
  const onEval = evaluateSandboxCircuit(alarmTpl.components, alarmTpl.wires, {}, {}, 50, true, true, onFrame.pins)
  assert.equal(onEval.componentStates['buzzer-1'].energized, true)
  assert.equal(onEval.componentStates['buzzer-1'].frequency, 880)

  const offFrame = evaluateParsedSketch(parsedTone, 300)
  const offEval = evaluateSandboxCircuit(alarmTpl.components, alarmTpl.wires, {}, {}, 300, true, true, offFrame.pins)
  assert.equal(offEval.componentStates['buzzer-1'].energized, false)
})

test('supports global toggle variables across loop() passes and collects timed Serial.println events', () => {
  const code = `
bool ledState = false;
void setup() {
  Serial.begin(115200);
}
void loop() {
  ledState = !ledState;
  digitalWrite(18, ledState);
  Serial.print("LED=");
  Serial.println(ledState);
  delay(300);
}
`
  const parsed = parseSandboxSketch(code)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.loopDurationMs, 600)

  assert.equal(evaluateParsedSketch(parsed, 50).pins['18'].high, true)
  assert.equal(evaluateParsedSketch(parsed, 350).pins['18'].high, false)

  const logsFirst = collectLoopSerialBetween(parsed, -1, 100)
  assert.equal(logsFirst.length, 1)
  assert.equal(logsFirst[0].text, 'LED=1')

  const logsSecond = collectLoopSerialBetween(parsed, 250, 350)
  assert.equal(logsSecond.length, 1)
  assert.equal(logsSecond[0].text, 'LED=0')
})

test('reports clear syntax diagnostics on unclosed braces or strings without crashing', () => {
  const badBraces = `void loop() {\n  digitalWrite(18, HIGH);\n`
  const res1 = parseSandboxSketch(badBraces)
  assert.equal(res1.ok, false)
  assert.ok(res1.diagnostics.some((d) => d.severity === 'error' && d.line === 1))

  const badString = `void setup() {\n  Serial.println("oops);\n}\nvoid loop() {}`
  const res2 = parseSandboxSketch(badString)
  assert.equal(res2.ok, false)
  assert.ok(res2.diagnostics.some((d) => d.severity === 'error' && d.line === 2))
})

test('sandbox store manages custom sketch edits, GPIO mode fallback, and reset cleanly', () => {
  const store = useSandboxStore.getState()
  store.loadTemplate('traffic-light', 'esp32-wroom-32')
  assert.equal(useSandboxStore.getState().customSketch, null)
  assert.equal(useSandboxStore.getState().useCustomSketch, false)

  const custom = `void setup() { pinMode(18, OUTPUT); }\nvoid loop() { digitalWrite(18, HIGH); delay(100); }`
  useSandboxStore.getState().setCustomSketch(custom)
  assert.equal(useSandboxStore.getState().customSketch, custom)
  assert.equal(useSandboxStore.getState().useCustomSketch, true)
  assert.equal(useSandboxStore.getState().parsedCustomSketch?.ok, true)

  // Clicking a GUI GPIO button switches to GUI mode without destroying the user's edited code
  useSandboxStore.getState().setGpioMode('18', 'LOW')
  assert.equal(useSandboxStore.getState().useCustomSketch, false)
  assert.equal(useSandboxStore.getState().customSketch, custom)

  // User can switch right back to their edited code or reset to circuit sync
  useSandboxStore.getState().setUseCustomSketch(true)
  assert.equal(useSandboxStore.getState().useCustomSketch, true)

  useSandboxStore.getState().resetCustomSketch()
  assert.equal(useSandboxStore.getState().customSketch, null)
  assert.equal(useSandboxStore.getState().useCustomSketch, false)
})
