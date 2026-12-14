/**
 * Lightweight Arduino / ESP32 C++ Sketch Interpreter for Free IoT Lab
 * Parses user-edited setup() / loop() sketches into a deterministic timed execution plan
 * so edits to pins, delays, PWM values, Servo angles, tones, for-loops, and Serial.println
 * immediately drive the live 3D circuit and Serial Monitor.
 */

import type { SandboxGpioMode } from './sandboxRuntime.ts'

export interface SandboxPinDrive {
  high: boolean
  intensity: number // 0..1
  duty: number // 0..100
  mode: SandboxGpioMode
  frequency?: number
  angle?: number
}

export interface SketchDiagnostic {
  line: number
  severity: 'error' | 'warning'
  message: string
}

export interface SketchSerialEvent {
  offsetMs: number
  line: number
  text: string
}

export interface SketchTimelineFrame {
  startMs: number
  endMs: number
  line: number
  pins: Record<string, SandboxPinDrive>
}

export interface ParsedSandboxSketch {
  ok: boolean
  baudRate: number
  diagnostics: SketchDiagnostic[]
  usedPins: string[]
  initialPins: Record<string, SandboxPinDrive>
  setupSerial: SketchSerialEvent[]
  loopFrames: SketchTimelineFrame[]
  loopSerial: SketchSerialEvent[]
  loopDurationMs: number
}

export interface SketchRuntimeFrame {
  pins: Record<string, SandboxPinDrive>
  activeLine: number
  loopIteration: number
  cycleOffsetMs: number
}

interface RawStatement {
  text: string
  line: number
  kind: 'stmt' | 'for' | 'if'
  header?: string
  body?: RawStatement[]
  elseBody?: RawStatement[]
}

const MAX_TIMELINE_STEPS = 480
const MAX_FOR_ITERATIONS = 96
const MAX_LOOP_CYCLE_PASSES = 6

/**
 * Strip comments while keeping exact newlines and string literals intact,
 * and report unclosed strings or mismatched delimiters.
 */
function stripCommentsAndValidate(source: string): {
  cleaned: string
  diagnostics: SketchDiagnostic[]
} {
  const diagnostics: SketchDiagnostic[] = []
  let out = ''
  let line = 1
  let i = 0
  const len = source.length
  const braceStack: number[] = []
  const parenStack: number[] = []

  while (i < len) {
    const ch = source[i]
    const next = source[i + 1]

    // Line comment
    if (ch === '/' && next === '/') {
      i += 2
      while (i < len && source[i] !== '\n') i++
      continue
    }

    // Block comment
    if (ch === '/' && next === '*') {
      const startLine = line
      i += 2
      let closed = false
      while (i < len) {
        if (source[i] === '*' && source[i + 1] === '/') {
          i += 2
          closed = true
          break
        }
        if (source[i] === '\n') {
          out += '\n'
          line++
        }
        i++
      }
      if (!closed) {
        diagnostics.push({
          line: startLine,
          severity: 'error',
          message: 'Unclosed block comment (/* ... */)',
        })
      }
      continue
    }

    // String or char literal
    if (ch === '"' || ch === "'") {
      const quote = ch
      const startLine = line
      out += ch
      i++
      let closed = false
      while (i < len) {
        const c = source[i]
        if (c === '\\' && i + 1 < len) {
          out += c + source[i + 1]
          if (source[i + 1] === '\n') line++
          i += 2
          continue
        }
        if (c === '\n') {
          break
        }
        out += c
        i++
        if (c === quote) {
          closed = true
          break
        }
      }
      if (!closed) {
        diagnostics.push({
          line: startLine,
          severity: 'error',
          message: quote === '"' ? 'Unclosed string literal (")' : "Unclosed character literal (')",
        })
      }
      continue
    }

    if (ch === '\n') line++
    if (ch === '{') braceStack.push(line)
    else if (ch === '}') {
      if (braceStack.length === 0) {
        diagnostics.push({ line, severity: 'error', message: 'Unexpected closing brace "}"' })
      } else {
        braceStack.pop()
      }
    } else if (ch === '(') parenStack.push(line)
    else if (ch === ')') {
      if (parenStack.length === 0) {
        diagnostics.push({ line, severity: 'error', message: 'Unexpected closing parenthesis ")"' })
      } else {
        parenStack.pop()
      }
    }

    out += ch
    i++
  }

  if (braceStack.length > 0) {
    diagnostics.push({
      line: braceStack[braceStack.length - 1],
      severity: 'error',
      message: 'Unclosed opening brace "{"',
    })
  }
  if (parenStack.length > 0) {
    diagnostics.push({
      line: parenStack[parenStack.length - 1],
      severity: 'error',
      message: 'Unclosed opening parenthesis "("',
    })
  }

  return { cleaned: out, diagnostics }
}

function lineNumberAt(text: string, index: number): number {
  let line = 1
  for (let i = 0; i < index && i < text.length; i++) {
    if (text[i] === '\n') line++
  }
  return line
}

function findMatchingDelim(text: string, openIndex: number, openCh: string, closeCh: string): number {
  let depth = 0
  let inQuote: string | null = null
  for (let i = openIndex; i < text.length; i++) {
    const c = text[i]
    if (inQuote) {
      if (c === '\\') {
        i++
        continue
      }
      if (c === inQuote) inQuote = null
      continue
    }
    if (c === '"' || c === "'") {
      inQuote = c
      continue
    }
    if (c === openCh) depth++
    else if (c === closeCh) {
      depth--
      if (depth === 0) return i
    }
  }
  return -1
}

function splitTopLevel(expr: string, sep: string): string[] {
  const parts: string[] = []
  let depthParen = 0
  let depthBracket = 0
  let depthBrace = 0
  let inQuote: string | null = null
  let start = 0
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i]
    if (inQuote) {
      if (c === '\\') {
        i++
        continue
      }
      if (c === inQuote) inQuote = null
      continue
    }
    if (c === '"' || c === "'") {
      inQuote = c
      continue
    }
    if (c === '(') depthParen++
    else if (c === ')') depthParen--
    else if (c === '[') depthBracket++
    else if (c === ']') depthBracket--
    else if (c === '{') depthBrace++
    else if (c === '}') depthBrace--
    else if (
      depthParen === 0 &&
      depthBracket === 0 &&
      depthBrace === 0 &&
      expr.slice(i, i + sep.length) === sep
    ) {
      parts.push(expr.slice(start, i).trim())
      start = i + sep.length
      i += sep.length - 1
    }
  }
  parts.push(expr.slice(start).trim())
  return parts
}

function findFunctionBody(
  cleaned: string,
  fnName: 'setup' | 'loop',
): { body: string; bodyStartIndex: number; headerLine: number } | null {
  const re = new RegExp(`\\bvoid\\s+${fnName}\\s*\\(\\s*(?:void)?\\s*\\)\\s*\\{`, 'g')
  const match = re.exec(cleaned)
  if (!match) return null
  const openBraceIdx = match.index + match[0].length - 1
  const closeBraceIdx = findMatchingDelim(cleaned, openBraceIdx, '{', '}')
  if (closeBraceIdx < 0) return null
  return {
    body: cleaned.slice(openBraceIdx + 1, closeBraceIdx),
    bodyStartIndex: openBraceIdx + 1,
    headerLine: lineNumberAt(cleaned, match.index),
  }
}

function parseBlockStatements(body: string, baseLine: number): RawStatement[] {
  const stmts: RawStatement[] = []
  let i = 0
  const len = body.length

  const skipWs = () => {
    while (i < len && /\s/.test(body[i])) i++
  }

  const readSingleOrBlock = (): RawStatement[] => {
    skipWs()
    if (i >= len) return []
    if (body[i] === '{') {
      const close = findMatchingDelim(body, i, '{', '}')
      if (close < 0) {
        i = len
        return []
      }
      const innerStartLine = baseLine + lineNumberAt(body, i + 1) - 1
      const inner = body.slice(i + 1, close)
      i = close + 1
      return parseBlockStatements(inner, innerStartLine)
    }
    const start = i
    const startLine = baseLine + lineNumberAt(body, start) - 1
    let inQuote: string | null = null
    let depth = 0
    while (i < len) {
      const c = body[i]
      if (inQuote) {
        if (c === '\\') {
          i += 2
          continue
        }
        if (c === inQuote) inQuote = null
        i++
        continue
      }
      if (c === '"' || c === "'") {
        inQuote = c
        i++
        continue
      }
      if (c === '(') depth++
      else if (c === ')') depth--
      else if (c === ';' && depth === 0) {
        const text = body.slice(start, i).trim()
        i++
        return text ? [{ kind: 'stmt', text, line: startLine }] : []
      }
      i++
    }
    const rem = body.slice(start).trim()
    return rem ? [{ kind: 'stmt', text: rem, line: startLine }] : []
  }

  while (i < len) {
    skipWs()
    if (i >= len) break
    if (body[i] === ';') {
      i++
      continue
    }

    const startLine = baseLine + lineNumberAt(body, i) - 1

    // for (...) { ... }
    if (body.slice(i).startsWith('for') && /^for\s*\(/.test(body.slice(i))) {
      const openParen = body.indexOf('(', i)
      const closeParen = findMatchingDelim(body, openParen, '(', ')')
      if (closeParen < 0) break
      const header = body.slice(openParen + 1, closeParen).trim()
      i = closeParen + 1
      const loopBody = readSingleOrBlock()
      stmts.push({ kind: 'for', text: `for (${header})`, header, body: loopBody, line: startLine })
      continue
    }

    // if (...) { ... } [else { ... }]
    if (body.slice(i).startsWith('if') && /^if\s*\(/.test(body.slice(i))) {
      const openParen = body.indexOf('(', i)
      const closeParen = findMatchingDelim(body, openParen, '(', ')')
      if (closeParen < 0) break
      const header = body.slice(openParen + 1, closeParen).trim()
      i = closeParen + 1
      const thenBody = readSingleOrBlock()
      skipWs()
      let elseBody: RawStatement[] | undefined
      if (/^else\b/.test(body.slice(i))) {
        i += 4
        elseBody = readSingleOrBlock()
      }
      stmts.push({ kind: 'if', text: `if (${header})`, header, body: thenBody, elseBody, line: startLine })
      continue
    }

    // Standalone nested block
    if (body[i] === '{') {
      const nested = readSingleOrBlock()
      stmts.push(...nested)
      continue
    }

    // Regular statement up to ';'
    const start = i
    let inQuote: string | null = null
    let depthParen = 0
    while (i < len) {
      const c = body[i]
      if (inQuote) {
        if (c === '\\') {
          i += 2
          continue
        }
        if (c === inQuote) inQuote = null
        i++
        continue
      }
      if (c === '"' || c === "'") {
        inQuote = c
        i++
        continue
      }
      if (c === '(') depthParen++
      else if (c === ')') depthParen--
      else if (c === ';' && depthParen === 0) {
        const text = body.slice(start, i).trim()
        i++
        if (text) stmts.push({ kind: 'stmt', text, line: startLine })
        break
      }
      i++
    }
    if (i >= len && start < len) {
      const rem = body.slice(start).trim()
      if (rem) stmts.push({ kind: 'stmt', text: rem, line: startLine })
    }
  }

  return stmts
}

type EvalEnv = Record<string, number>

/**
 * Safe recursive-descent arithmetic / logical expression evaluator (no eval / new Function).
 */
function evaluateNumericExpr(rawExpr: string, env: EvalEnv): number | null {
  const src = rawExpr.trim()
  if (!src) return null

  type Tok = { kind: 'num'; val: number } | { kind: 'id'; val: string } | { kind: 'op'; val: string }
  const tokens: Tok[] = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (/\s/.test(c)) {
      i++
      continue
    }
    const two = src.slice(i, i + 2)
    if (['<=', '>=', '==', '!=', '&&', '||'].includes(two)) {
      tokens.push({ kind: 'op', val: two })
      i += 2
      continue
    }
    if ('+-*/%()?:!<>'.includes(c)) {
      tokens.push({ kind: 'op', val: c })
      i++
      continue
    }
    if (/[0-9.]/.test(c)) {
      let j = i
      if (src.slice(i, i + 2).toLowerCase() === '0x') {
        j += 2
        while (j < src.length && /[0-9a-fA-F]/.test(src[j])) j++
        const num = parseInt(src.slice(i, j), 16)
        while (j < src.length && /[uUlLfF]/.test(src[j])) j++
        tokens.push({ kind: 'num', val: num })
      } else {
        while (j < src.length && /[0-9.]/.test(src[j])) j++
        const num = Number(src.slice(i, j))
        while (j < src.length && /[uUlLfF]/.test(src[j])) j++
        if (!Number.isFinite(num)) return null
        tokens.push({ kind: 'num', val: num })
      }
      i = j
      continue
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++
      const id = src.slice(i, j)
      tokens.push({ kind: 'id', val: id })
      i = j
      continue
    }
    return null
  }

  let pos = 0
  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]

  const parseTernary = (): number | null => {
    const cond = parseOr()
    if (cond === null) return null
    if (peek()?.kind === 'op' && peek()?.val === '?') {
      consume()
      const a = parseTernary()
      if (a === null || peek()?.kind !== 'op' || peek()?.val !== ':') return null
      consume()
      const b = parseTernary()
      if (b === null) return null
      return cond !== 0 ? a : b
    }
    return cond
  }

  const parseOr = (): number | null => {
    let left = parseAnd()
    if (left === null) return null
    while (peek()?.kind === 'op' && peek()?.val === '||') {
      consume()
      const right = parseAnd()
      if (right === null) return null
      left = left !== 0 || right !== 0 ? 1 : 0
    }
    return left
  }

  const parseAnd = (): number | null => {
    let left = parseEquality()
    if (left === null) return null
    while (peek()?.kind === 'op' && peek()?.val === '&&') {
      consume()
      const right = parseEquality()
      if (right === null) return null
      left = left !== 0 && right !== 0 ? 1 : 0
    }
    return left
  }

  const parseEquality = (): number | null => {
    let left = parseRel()
    if (left === null) return null
    while (peek()?.kind === 'op' && (peek()?.val === '==' || peek()?.val === '!=')) {
      const op = consume().val
      const right = parseRel()
      if (right === null) return null
      left = op === '==' ? (left === right ? 1 : 0) : left !== right ? 1 : 0
    }
    return left
  }

  const parseRel = (): number | null => {
    let left = parseAdd()
    if (left === null) return null
    while (peek()?.kind === 'op' && ['<', '<=', '>', '>='].includes(String(peek()?.val))) {
      const op = consume().val
      const right = parseAdd()
      if (right === null) return null
      if (op === '<') left = left < right ? 1 : 0
      else if (op === '<=') left = left <= right ? 1 : 0
      else if (op === '>') left = left > right ? 1 : 0
      else left = left >= right ? 1 : 0
    }
    return left
  }

  const parseAdd = (): number | null => {
    let left = parseMul()
    if (left === null) return null
    while (peek()?.kind === 'op' && (peek()?.val === '+' || peek()?.val === '-')) {
      const op = consume().val
      const right = parseMul()
      if (right === null) return null
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  const parseMul = (): number | null => {
    let left = parseUnary()
    if (left === null) return null
    while (peek()?.kind === 'op' && (peek()?.val === '*' || peek()?.val === '/' || peek()?.val === '%')) {
      const op = consume().val
      const right = parseUnary()
      if (right === null) return null
      if (op === '*') left = left * right
      else if (op === '/') left = right === 0 ? 0 : left / right
      else left = right === 0 ? 0 : left % right
    }
    return left
  }

  const parseUnary = (): number | null => {
    if (peek()?.kind === 'op' && (peek()?.val === '+' || peek()?.val === '-' || peek()?.val === '!')) {
      const op = consume().val
      const val = parseUnary()
      if (val === null) return null
      if (op === '-') return -val
      if (op === '!') return val === 0 ? 1 : 0
      return val
    }
    return parsePrimary()
  }

  const parsePrimary = (): number | null => {
    const t = peek()
    if (!t) return null
    if (t.kind === 'num') {
      consume()
      return t.val
    }
    if (t.kind === 'id') {
      consume()
      if (t.val in env) return env[t.val]
      // Built-in GPIO alias like D18 or IO18
      const pinAlias = /^(?:GPIO|IO|D)(\d+)$/i.exec(t.val)
      if (pinAlias) return Number(pinAlias[1])
      return null
    }
    if (t.kind === 'op' && t.val === '(') {
      consume()
      const inner = parseTernary()
      if (inner === null || peek()?.kind !== 'op' || peek()?.val !== ')') return null
      consume()
      return inner
    }
    return null
  }

  const res = parseTernary()
  if (res === null || pos !== tokens.length || !Number.isFinite(res)) return null
  return res
}

function unescapeStringLiteral(lit: string): string {
  return lit
    .slice(1, -1)
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, '\\')
}

function formatSerialArg(argRaw: string, env: EvalEnv, precision?: number): string {
  const s = argRaw.trim()
  if (!s) return ''
  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    return unescapeStringLiteral(s)
  }
  if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
    return unescapeStringLiteral(s)
  }
  const n = evaluateNumericExpr(s, env)
  if (n !== null) {
    if (typeof precision === 'number' && Number.isFinite(precision) && precision >= 0 && precision <= 6) {
      return n.toFixed(precision)
    }
    return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)))
  }
  return s
}

function clonePins(pins: Record<string, SandboxPinDrive>): Record<string, SandboxPinDrive> {
  const next: Record<string, SandboxPinDrive> = {}
  for (const [k, v] of Object.entries(pins)) {
    next[k] = { ...v }
  }
  return next
}

function resolvePinNumber(expr: string, env: EvalEnv): string | null {
  const n = evaluateNumericExpr(expr, env)
  if (n === null) return null
  const rounded = Math.round(n)
  if (rounded < 0 || rounded > 48) return null
  return String(rounded)
}

interface ExecContext {
  env: EvalEnv
  pins: Record<string, SandboxPinDrive>
  usedPins: Set<string>
  servoPins: Map<string, string>
  ledcChannelPins: Map<number, string>
  baudRate: number
  currentMs: number
  serialBuffer: string
  serialEvents: SketchSerialEvent[]
  frames: SketchTimelineFrame[]
  stepCount: number
  recordTimeline: boolean
  lastActionLine: number
}

function flushSerial(ctx: ExecContext, line: number, forceNewline: boolean) {
  if (forceNewline) {
    ctx.serialEvents.push({
      offsetMs: ctx.currentMs,
      line,
      text: ctx.serialBuffer,
    })
    ctx.serialBuffer = ''
  }
}

function applyAssignmentOrDecl(text: string, env: EvalEnv): boolean {
  // Variable declaration: [const|constexpr] [unsigned] <type> name = expr
  const declRe =
    /^(?:static\s+|const\s+|constexpr\s+)*(?:unsigned\s+)?(?:int|long|short|byte|char|float|double|bool|auto|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t)\s+([A-Za-z_]\w*)\s*=\s*(.+)$/
  const dm = declRe.exec(text)
  if (dm) {
    const val = evaluateNumericExpr(dm[2], env)
    if (val !== null) env[dm[1]] = val
    return true
  }

  // Uninitialized declaration: int x;
  const uninitRe =
    /^(?:static\s+)?(?:unsigned\s+)?(?:int|long|short|byte|char|float|double|bool|uint8_t|uint16_t|uint32_t)\s+([A-Za-z_]\w*)$/
  const um = uninitRe.exec(text)
  if (um) {
    if (!(um[1] in env)) env[um[1]] = 0
    return true
  }

  // Increment / decrement: i++, ++i, i--, --i
  const incRe = /^(?:(\+\+|--)([A-Za-z_]\w*)|([A-Za-z_]\w*)(\+\+|--))$/
  const im = incRe.exec(text)
  if (im) {
    const op = im[1] || im[4]
    const name = im[2] || im[3]
    const cur = env[name] ?? 0
    env[name] = op === '++' ? cur + 1 : cur - 1
    return true
  }

  // Compound assignment: x += expr, x -= expr, x *= expr, x /= expr
  const compRe = /^([A-Za-z_]\w*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/
  const cm = compRe.exec(text)
  if (cm) {
    const name = cm[1]
    const op = cm[2]
    const rhs = evaluateNumericExpr(cm[3], env)
    if (rhs !== null) {
      const cur = env[name] ?? 0
      if (op === '+=') env[name] = cur + rhs
      else if (op === '-=') env[name] = cur - rhs
      else if (op === '*=') env[name] = cur * rhs
      else if (op === '/=') env[name] = rhs === 0 ? 0 : cur / rhs
    }
    return true
  }

  // Simple assignment: x = expr
  const assignRe = /^([A-Za-z_]\w*)\s*=\s*(.+)$/
  const am = assignRe.exec(text)
  if (am) {
    const rhs = evaluateNumericExpr(am[2], env)
    if (rhs !== null) env[am[1]] = rhs
    return true
  }

  return false
}

function executeStatements(stmts: RawStatement[], ctx: ExecContext) {
  for (const stmt of stmts) {
    if (ctx.stepCount >= MAX_TIMELINE_STEPS) return

    if (stmt.kind === 'for' && stmt.header && stmt.body) {
      const parts = splitTopLevel(stmt.header, ';')
      if (parts.length === 3) {
        const [init, cond, step] = parts
        if (init) applyAssignmentOrDecl(init, ctx.env)
        let iter = 0
        while (iter < MAX_FOR_ITERATIONS && ctx.stepCount < MAX_TIMELINE_STEPS) {
          if (cond) {
            const condVal = evaluateNumericExpr(cond, ctx.env)
            if (condVal === null || condVal === 0) break
          }
          executeStatements(stmt.body, ctx)
          if (step) applyAssignmentOrDecl(step, ctx.env)
          iter++
        }
      }
      continue
    }

    if (stmt.kind === 'if' && stmt.header && stmt.body) {
      const condVal = evaluateNumericExpr(stmt.header, ctx.env)
      if (condVal !== null && condVal !== 0) {
        executeStatements(stmt.body, ctx)
      } else if (stmt.elseBody) {
        executeStatements(stmt.elseBody, ctx)
      }
      continue
    }

    const text = stmt.text.trim()
    if (!text) continue

    // Function / method call: [obj.]fn(args)
    const callMatch = /^(?:([A-Za-z_]\w*)\s*\.\s*)?([A-Za-z_]\w*)\s*\(([\s\S]*)\)$/.exec(text)
    if (callMatch) {
      const obj = callMatch[1]
      const fn = callMatch[2]
      const args = callMatch[3].trim() ? splitTopLevel(callMatch[3], ',') : []

      if (!obj) {
        if (fn === 'pinMode' && args.length >= 2) {
          const pin = resolvePinNumber(args[0], ctx.env)
          if (pin) {
            ctx.usedPins.add(pin)
            if (!ctx.pins[pin]) {
              ctx.pins[pin] = { high: false, intensity: 0, duty: 0, mode: 'LOW' }
            }
          }
          ctx.lastActionLine = stmt.line
          continue
        }

        if (fn === 'digitalWrite' && args.length >= 2) {
          const pin = resolvePinNumber(args[0], ctx.env)
          const val = evaluateNumericExpr(args[1], ctx.env)
          if (pin && val !== null) {
            const high = val !== 0
            ctx.usedPins.add(pin)
            ctx.pins[pin] = {
              high,
              intensity: high ? 1 : 0,
              duty: high ? 100 : 0,
              mode: high ? 'HIGH' : 'LOW',
            }
            ctx.lastActionLine = stmt.line
          }
          continue
        }

        if ((fn === 'analogWrite' || fn === 'ledcWrite') && args.length >= 2) {
          const rawTarget = evaluateNumericExpr(args[0], ctx.env)
          const rawVal = evaluateNumericExpr(args[1], ctx.env)
          if (rawTarget !== null && rawVal !== null) {
            const targetInt = Math.round(rawTarget)
            const pin =
              fn === 'ledcWrite' && ctx.ledcChannelPins.has(targetInt)
                ? ctx.ledcChannelPins.get(targetInt)!
                : targetInt >= 0 && targetInt <= 48
                  ? String(targetInt)
                  : null
            if (pin) {
              const clamped = Math.max(0, Math.min(255, rawVal))
              const intensity = clamped / 255
              const duty = Math.round(intensity * 100)
              ctx.usedPins.add(pin)
              ctx.pins[pin] = {
                high: clamped > 0,
                intensity,
                duty,
                mode: 'PWM',
              }
              ctx.lastActionLine = stmt.line
            }
          }
          continue
        }

        if (fn === 'ledcAttachPin' && args.length >= 2) {
          const pin = resolvePinNumber(args[0], ctx.env)
          const ch = evaluateNumericExpr(args[1], ctx.env)
          if (pin && ch !== null) {
            ctx.usedPins.add(pin)
            ctx.ledcChannelPins.set(Math.round(ch), pin)
          }
          continue
        }

        if (fn === 'ledcAttach' && args.length >= 1) {
          const pin = resolvePinNumber(args[0], ctx.env)
          if (pin) ctx.usedPins.add(pin)
          continue
        }

        if (fn === 'tone' && args.length >= 2) {
          const pin = resolvePinNumber(args[0], ctx.env)
          const freq = evaluateNumericExpr(args[1], ctx.env)
          if (pin && freq !== null) {
            const safeFreq = Math.max(50, Math.min(8000, Math.round(freq)))
            ctx.usedPins.add(pin)
            ctx.pins[pin] = {
              high: true,
              intensity: 1,
              duty: 50,
              mode: 'PWM',
              frequency: safeFreq,
            }
            ctx.lastActionLine = stmt.line
          }
          continue
        }

        if (fn === 'noTone' && args.length >= 1) {
          const pin = resolvePinNumber(args[0], ctx.env)
          if (pin) {
            ctx.usedPins.add(pin)
            ctx.pins[pin] = {
              high: false,
              intensity: 0,
              duty: 0,
              mode: 'LOW',
              frequency: 0,
            }
            ctx.lastActionLine = stmt.line
          }
          continue
        }

        if (fn === 'delay' && args.length >= 1) {
          const ms = evaluateNumericExpr(args[0], ctx.env)
          if (ms !== null && ms > 0) {
            const clampedMs = Math.max(10, Math.min(30000, Math.round(ms)))
            if (ctx.recordTimeline) {
              ctx.frames.push({
                startMs: ctx.currentMs,
                endMs: ctx.currentMs + clampedMs,
                line: stmt.line,
                pins: clonePins(ctx.pins),
              })
              ctx.stepCount++
            }
            ctx.currentMs += clampedMs
          }
          continue
        }

        if (fn === 'delayMicroseconds' && args.length >= 1) {
          const us = evaluateNumericExpr(args[0], ctx.env)
          if (us !== null && us > 0) {
            const ms = Math.max(1, Math.min(1000, us / 1000))
            if (ctx.recordTimeline) {
              ctx.frames.push({
                startMs: ctx.currentMs,
                endMs: ctx.currentMs + ms,
                line: stmt.line,
                pins: clonePins(ctx.pins),
              })
              ctx.stepCount++
            }
            ctx.currentMs += ms
          }
          continue
        }
      } else if (obj === 'Serial') {
        if (fn === 'begin' && args.length >= 1) {
          const baud = evaluateNumericExpr(args[0], ctx.env)
          if (baud !== null && baud > 0) ctx.baudRate = Math.round(baud)
          continue
        }
        if (fn === 'print' || fn === 'println') {
          const prec = args.length >= 2 ? (evaluateNumericExpr(args[1], ctx.env) ?? undefined) : undefined
          if (args.length >= 1) {
            ctx.serialBuffer += formatSerialArg(args[0], ctx.env, prec)
          }
          if (fn === 'println') {
            flushSerial(ctx, stmt.line, true)
          }
          ctx.lastActionLine = stmt.line
          continue
        }
      } else {
        // Servo object methods: myServo.attach(13), myServo.write(90)
        if (fn === 'attach' && args.length >= 1) {
          const pin = resolvePinNumber(args[0], ctx.env)
          if (pin) {
            ctx.servoPins.set(obj, pin)
            ctx.usedPins.add(pin)
          }
          continue
        }
        if (fn === 'write' && args.length >= 1 && ctx.servoPins.has(obj)) {
          const angleVal = evaluateNumericExpr(args[0], ctx.env)
          const pin = ctx.servoPins.get(obj)!
          if (angleVal !== null) {
            const angle = Math.max(0, Math.min(180, Math.round(angleVal)))
            const intensity = angle / 180
            ctx.usedPins.add(pin)
            ctx.pins[pin] = {
              high: angle > 0,
              intensity,
              duty: Math.round(intensity * 100),
              mode: 'PWM',
              angle,
            }
            ctx.lastActionLine = stmt.line
          }
          continue
        }
      }
    }

    // Fallback: variable declaration or assignment
    applyAssignmentOrDecl(text, ctx.env)
  }
}

export function parseSandboxSketch(source: string): ParsedSandboxSketch {
  const { cleaned, diagnostics } = stripCommentsAndValidate(source)
  const hasErrors = diagnostics.some((d) => d.severity === 'error')

  const baseEnv: EvalEnv = {
    HIGH: 1,
    LOW: 0,
    true: 1,
    false: 0,
    TRUE: 1,
    FALSE: 0,
    LED_BUILTIN: 2,
    OUTPUT: 1,
    INPUT: 0,
    INPUT_PULLUP: 2,
    INPUT_PULLDOWN: 3,
  }

  if (hasErrors) {
    return {
      ok: false,
      baudRate: 115200,
      diagnostics,
      usedPins: [],
      initialPins: {},
      setupSerial: [],
      loopFrames: [],
      loopSerial: [],
      loopDurationMs: 200,
    }
  }

  // Extract global #define macros
  for (const rawLine of cleaned.split('\n')) {
    const defMatch = /^\s*#define\s+([A-Za-z_]\w*)\s+(.+?)\s*$/.exec(rawLine)
    if (defMatch) {
      const val = evaluateNumericExpr(defMatch[2], baseEnv)
      if (val !== null) baseEnv[defMatch[1]] = val
    }
  }

  // Locate setup() and loop()
  const setupFn = findFunctionBody(cleaned, 'setup')
  const loopFn = findFunctionBody(cleaned, 'loop')

  // Extract global declarations outside function bodies
  const topLevelRegions: string[] = []
  let cursor = 0
  const fnRe = /\bvoid\s+\w+\s*\([^)]*\)\s*\{/g
  let fm: RegExpExecArray | null
  while ((fm = fnRe.exec(cleaned)) !== null) {
    topLevelRegions.push(cleaned.slice(cursor, fm.index))
    const open = fm.index + fm[0].length - 1
    const close = findMatchingDelim(cleaned, open, '{', '}')
    if (close < 0) break
    cursor = close + 1
    fnRe.lastIndex = cursor
  }
  topLevelRegions.push(cleaned.slice(cursor))

  const globalVarNames = new Set<string>()
  const globalRegionText = topLevelRegions.join('\n')
  for (const part of globalRegionText.split(';')) {
    const trimmed = part.replace(/^\s*#.*$/gm, '').trim()
    if (!trimmed) continue
    const beforeKeys = new Set(Object.keys(baseEnv))
    if (applyAssignmentOrDecl(trimmed, baseEnv)) {
      for (const k of Object.keys(baseEnv)) {
        if (!beforeKeys.has(k)) globalVarNames.add(k)
      }
    }
  }

  if (!setupFn && !loopFn) {
    diagnostics.push({
      line: 1,
      severity: 'warning',
      message: 'ไม่พบ void setup() หรือ void loop() ในโค้ด',
    })
  }

  const ctx: ExecContext = {
    env: { ...baseEnv },
    pins: {},
    usedPins: new Set(),
    servoPins: new Map(),
    ledcChannelPins: new Map(),
    baudRate: 115200,
    currentMs: 0,
    serialBuffer: '',
    serialEvents: [],
    frames: [],
    stepCount: 0,
    recordTimeline: false,
    lastActionLine: setupFn?.headerLine ?? 1,
  }

  // Run setup()
  if (setupFn) {
    const setupStartLine = lineNumberAt(cleaned, setupFn.bodyStartIndex)
    const setupStmts = parseBlockStatements(setupFn.body, setupStartLine)
    executeStatements(setupStmts, ctx)
    if (ctx.serialBuffer.length > 0) {
      flushSerial(ctx, ctx.lastActionLine, true)
    }
  }

  const initialPins = clonePins(ctx.pins)
  const setupSerial = [...ctx.serialEvents]

  // Compile loop() into a repeatable timeline
  ctx.currentMs = 0
  ctx.serialBuffer = ''
  ctx.serialEvents = []
  ctx.frames = []
  ctx.stepCount = 0
  ctx.recordTimeline = true

  if (loopFn) {
    const loopStartLine = lineNumberAt(cleaned, loopFn.bodyStartIndex)
    const loopStmts = parseBlockStatements(loopFn.body, loopStartLine)

    const snapshotGlobals = () =>
      JSON.stringify(
        Array.from(globalVarNames)
          .sort()
          .map((k) => [k, ctx.env[k]]),
      )

    const initialGlobalSig = snapshotGlobals()
    const seenSigs = new Set<string>([initialGlobalSig])

    for (let pass = 0; pass < MAX_LOOP_CYCLE_PASSES; pass++) {
      const startMsBefore = ctx.currentMs
      const framesBefore = ctx.frames.length
      executeStatements(loopStmts, ctx)
      if (ctx.serialBuffer.length > 0) {
        flushSerial(ctx, ctx.lastActionLine, true)
      }
      // If loop() had no delay() calls, still emit a single steady frame
      if (ctx.frames.length === framesBefore) {
        const steadyDuration = 200
        ctx.frames.push({
          startMs: startMsBefore,
          endMs: startMsBefore + steadyDuration,
          line: ctx.lastActionLine || loopFn.headerLine,
          pins: clonePins(ctx.pins),
        })
        ctx.currentMs = startMsBefore + steadyDuration
      }
      const nextSig = snapshotGlobals()
      if (seenSigs.has(nextSig) || ctx.stepCount >= MAX_TIMELINE_STEPS) {
        break
      }
      seenSigs.add(nextSig)
    }
  } else {
    ctx.frames.push({
      startMs: 0,
      endMs: 200,
      line: setupFn?.headerLine ?? 1,
      pins: clonePins(initialPins),
    })
    ctx.currentMs = 200
  }

  const loopDurationMs = Math.max(20, ctx.currentMs)
  const usedPins = Array.from(ctx.usedPins).sort((a, b) => Number(a) - Number(b))

  return {
    ok: true,
    baudRate: ctx.baudRate,
    diagnostics,
    usedPins,
    initialPins,
    setupSerial,
    loopFrames: ctx.frames,
    loopSerial: ctx.serialEvents,
    loopDurationMs,
  }
}

export function evaluateParsedSketch(
  parsed: ParsedSandboxSketch,
  elapsedMs: number,
): SketchRuntimeFrame {
  if (!parsed.ok || parsed.loopFrames.length === 0) {
    return {
      pins: parsed.initialPins,
      activeLine: -1,
      loopIteration: 0,
      cycleOffsetMs: 0,
    }
  }

  const safeElapsed = Math.max(0, elapsedMs)
  const duration = Math.max(20, parsed.loopDurationMs)
  const loopIteration = Math.floor(safeElapsed / duration)
  const cycleOffsetMs = safeElapsed % duration

  for (const frame of parsed.loopFrames) {
    if (cycleOffsetMs >= frame.startMs && cycleOffsetMs < frame.endMs) {
      return {
        pins: frame.pins,
        activeLine: frame.line,
        loopIteration,
        cycleOffsetMs,
      }
    }
  }

  const last = parsed.loopFrames[parsed.loopFrames.length - 1]
  return {
    pins: last.pins,
    activeLine: last.line,
    loopIteration,
    cycleOffsetMs,
  }
}

/**
 * Collect any Serial.println events that fired between prevElapsedMs (exclusive) and nextElapsedMs (inclusive).
 */
export function collectLoopSerialBetween(
  parsed: ParsedSandboxSketch,
  prevElapsedMs: number,
  nextElapsedMs: number,
): SketchSerialEvent[] {
  if (!parsed.ok || parsed.loopSerial.length === 0 || nextElapsedMs <= prevElapsedMs) {
    return []
  }

  const duration = Math.max(20, parsed.loopDurationMs)
  const startIter = Math.max(0, Math.floor(prevElapsedMs / duration))
  const endIter = Math.min(startIter + 4, Math.floor(nextElapsedMs / duration))
  const fired: SketchSerialEvent[] = []

  for (let iter = startIter; iter <= endIter; iter++) {
    const iterBase = iter * duration
    for (const ev of parsed.loopSerial) {
      const absMs = iterBase + ev.offsetMs
      if (absMs > prevElapsedMs && absMs <= nextElapsedMs) {
        fired.push(ev)
      }
    }
  }

  return fired.slice(0, 8)
}
