#!/usr/bin/env node
/**
 * Learn ESP32 — Agent-Friendly Terminal CLI (`pnpm --dir my-app lab <command>`)
 *
 * Connects to the live Learn ESP32 browser app via the localhost HTTP/SSE bridge.
 * Supports concise human-readable output by default AND strict `--json` for agents/scripts.
 */

import fs from 'node:fs'
import { getBridgeStatus, sendBridgeCommand } from './client.mjs'

function printHelp() {
  console.log(`Learn ESP32 Agent CLI (connects to live browser app over 127.0.0.1)

Usage:
  pnpm --dir my-app lab [--url <http://127.0.0.1:5173>] [--json] <command> [args...]

Discovery & Inspection:
  status                         Check Agent Bridge & connected browser tab status
  catalog [query] [--cat <cat>]  List 45 IoT Lab parts with keys, types, and valid pins
  pins <target>                  Show exact valid pin IDs (e.g. esp32-1, led-red, mpu6050, breadboard)
  state [--sketch]               Show current components, wires, GPIO, ERC, and live evaluation

Fast Atomic Circuit Building (Recommended for AI Agents):
  apply <file.json | ->          Build & wire a full circuit atomically from JSON file or stdin

Step-by-Step Free IoT Lab Commands:
  reset [--variant <id>]         Reset to blank ESP32 + Breadboard bench
  template <id>                  Load starter template (traffic-light, alarm-buzzer, servo-indicator, smartgrip-lab, genuflex-lab)
  add <keyOrType> [--ohms N] [--color #hex] [--x N] [--y N] [--z N] [--rot 90]
  move <id> [--x N] [--y N] [--z N] [--dx N] [--dy N] [--dz N] [--rot 90]
  rm <id>                        Remove a component and its wires
  wire <a:pin> <b:pin> [--color #hex]
  unwire <wireId | a:pin b:pin>
  gpio <pin> <LOW|HIGH|BLINK|PWM> [duty]
  run | stop                     Start or stop live circuit power (ERC-protected)
  erc                            Run real-time Electrical Rule Check
  sketch                         Print auto-generated Arduino C++ sketch for current wiring

Lessons & Camera:
  lessons [category]             List all 22 lessons (including SmartGrip & GENU-Flex)
  lesson <lessonId>              Open a lesson (e.g. smartgrip, genu-flex, blink)
  input <0..100>                 Set active lesson interactive input value
  camera <reset|rotateLeft|rotateRight|zoomIn|zoomOut>
`)
}

const BOOLEAN_FLAGS = new Set(['json', 'help', 'sketch', 'no-reset'])

function parseArgv(argv) {
  const positionals = []
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i]
    if (tok === '--') {
      positionals.push(...argv.slice(i + 1))
      break
    }
    if (tok.startsWith('--')) {
      const eq = tok.indexOf('=')
      if (eq > 2) {
        flags[tok.slice(2, eq)] = tok.slice(eq + 1)
      } else {
        const key = tok.slice(2)
        const next = argv[i + 1]
        if (!BOOLEAN_FLAGS.has(key) && next !== undefined && !next.startsWith('--')) {
          flags[key] = next
          i++
        } else {
          flags[key] = true
        }
      }
    } else {
      positionals.push(tok)
    }
  }
  return { positionals, flags }
}

async function readStdinText() {
  const chunks = []
  for await (const chunk of process.stdin) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function output(result, asJson, formatter) {
  if (asJson) {
    console.log(JSON.stringify(result, null, 2))
    return
  }
  if (!result.ok) {
    console.error(`ERROR: ${result.error || 'Command failed'}`)
    if (result.data?.partErrors?.length) {
      for (const e of result.data.partErrors) console.error(`  part[${e.index}]: ${e.error}`)
    }
    if (result.data?.wireErrors?.length) {
      for (const e of result.data.wireErrors) console.error(`  wire[${e.index}]: ${e.error}`)
    }
    return
  }
  if (typeof formatter === 'function') {
    formatter(result.data, result)
  } else {
    console.log(JSON.stringify(result.data, null, 2))
  }
}

async function main() {
  const { positionals, flags } = parseArgv(process.argv.slice(2))
  const cmd = positionals[0]
  const asJson = Boolean(flags.json)
  const url = typeof flags.url === 'string' ? flags.url : undefined

  if (!cmd || cmd === 'help' || flags.help) {
    printHelp()
    process.exit(0)
  }

  if (cmd === 'status') {
    const st = await getBridgeStatus(url)
    if (st.ok && st.connectedClients > 0) {
      const pingRes = await sendBridgeCommand('ping', {}, { url: st.bridgeUrl })
      const combined = { ...st, browser: pingRes.ok ? pingRes.data : null }
      output({ ok: true, data: combined }, asJson, (d) => {
        console.log(`Bridge:  ${d.bridgeUrl} (v${d.bridgeVersion})`)
        console.log(`Tabs:    ${d.connectedClients} connected (${d.clientIds.join(', ')})`)
        if (d.browser) {
          console.log(
            `Session: mode=${d.browser.mode} lesson=${d.browser.activeLessonId} board=${d.browser.boardVariant} parts=${d.browser.componentCount} wires=${d.browser.wireCount} safe=${d.browser.safeToPower}`,
          )
        }
      })
      process.exit(0)
    }
    output(st.ok ? { ok: true, data: st } : st, asJson, (d) => {
      console.log(`Bridge:  ${d.bridgeUrl} (v${d.bridgeVersion})`)
      console.log(`Tabs:    0 connected — open the Learn ESP32 browser tab to receive commands`)
    })
    process.exit(st.ok ? 0 : 1)
  }

  let res
  switch (cmd) {
    case 'catalog': {
      const query = positionals[1] || ''
      const category = typeof flags.cat === 'string' ? flags.cat : typeof flags.category === 'string' ? flags.category : ''
      res = await sendBridgeCommand('lab_catalog', { query, category, includePins: true }, { url })
      output(res, asJson, (d) => {
        console.log(`Found ${d.total} catalog item(s) [board: ${d.boardVariant}]:`)
        for (const it of d.items) {
          console.log(`  ${it.key.padEnd(20)} type=${it.type.padEnd(20)} pins=[${it.pins.join(', ')}]`)
        }
      })
      break
    }

    case 'pins': {
      const target = positionals[1] || 'esp32-1'
      res = await sendBridgeCommand('lab_pins', { target }, { url })
      output(res, asJson, (d) => {
        if (d.definitionId === 'breadboard') {
          console.log(`Breadboard (${d.totalHoles} holes):`, JSON.stringify(d.format))
          return
        }
        console.log(`${d.target} (${d.definitionId}) pins:`)
        for (const p of d.pins) {
          console.log(`  ${p.id.padEnd(10)} ${p.direction.padEnd(14)} ${p.label}`)
        }
      })
      break
    }

    case 'state': {
      res = await sendBridgeCommand('lab_state', { includeSketch: Boolean(flags.sketch) }, { url })
      output(res, asJson, (d) => {
        console.log(`Mode: ${d.mode} | Board: ${d.boardVariant} | Running: ${d.running} | SafeToPower: ${d.erc.safeToPower}`)
        console.log(`Components (${d.components.length}):`)
        for (const c of d.components) {
          console.log(`  ${c.id.padEnd(18)} ${c.type.padEnd(18)} (${c.pos.x}, ${c.pos.y}, ${c.pos.z})`)
        }
        console.log(`Wires (${d.wires.length}):`)
        for (const w of d.wires) {
          console.log(`  ${w.id.padEnd(10)} ${w.from} -> ${w.to} (${w.color})`)
        }
        if (d.erc.faults.length > 0) {
          console.log(`ERC Faults (${d.erc.errorCount} err, ${d.erc.warningCount} warn):`)
          for (const f of d.erc.faults) console.log(`  [${f.severity.toUpperCase()}] ${f.title}: ${f.message}`)
        }
        if (d.sketch) {
          console.log('\n--- Generated Arduino C++ Sketch ---\n' + d.sketch)
        }
      })
      break
    }

    case 'reset': {
      res = await sendBridgeCommand('lab_reset', { boardVariant: flags.variant }, { url })
      output(res, asJson, (d) => console.log(`Reset blank bench [board=${d.boardVariant}, parts=${d.components.length}]`))
      break
    }

    case 'template': {
      res = await sendBridgeCommand('lab_load_template', { templateId: positionals[1] }, { url })
      output(res, asJson, (d) => console.log(`Loaded template: ${d.components.length} parts, ${d.wires.length} wires, safe=${d.erc.safeToPower}`))
      break
    }

    case 'add': {
      const props = {}
      if (flags.ohms !== undefined) props.ohms = Number(flags.ohms)
      if (typeof flags.color === 'string') props.color = flags.color
      res = await sendBridgeCommand(
        'lab_add_part',
        {
          key: positionals[1],
          props,
          x: flags.x !== undefined ? Number(flags.x) : undefined,
          y: flags.y !== undefined ? Number(flags.y) : undefined,
          z: flags.z !== undefined ? Number(flags.z) : undefined,
          rotDeg: flags.rot !== undefined ? Number(flags.rot) : undefined,
        },
        { url },
      )
      output(res, asJson, (d) => console.log(`Added ${d.id} (${d.type}) pins=[${d.pins.join(', ')}]`))
      break
    }

    case 'move': {
      res = await sendBridgeCommand(
        'lab_move_part',
        {
          id: positionals[1],
          x: flags.x !== undefined ? Number(flags.x) : undefined,
          y: flags.y !== undefined ? Number(flags.y) : undefined,
          z: flags.z !== undefined ? Number(flags.z) : undefined,
          dx: flags.dx !== undefined ? Number(flags.dx) : undefined,
          dy: flags.dy !== undefined ? Number(flags.dy) : undefined,
          dz: flags.dz !== undefined ? Number(flags.dz) : undefined,
          rotDeg: flags.rot !== undefined ? Number(flags.rot) : undefined,
        },
        { url },
      )
      output(res, asJson, (d) => console.log(`Moved ${d.id} -> (${d.pos.x}, ${d.pos.y}, ${d.pos.z}) rot=${d.rotDeg}°`))
      break
    }

    case 'rm':
    case 'remove': {
      res = await sendBridgeCommand('lab_remove_part', { id: positionals[1] }, { url })
      output(res, asJson, (d) => console.log(`Removed part. Remaining components: ${d.components.length}`))
      break
    }

    case 'wire': {
      res = await sendBridgeCommand(
        'lab_wire',
        { from: positionals[1], to: positionals[2], color: typeof flags.color === 'string' ? flags.color : undefined },
        { url },
      )
      output(res, asJson, (d) =>
        console.log(
          `Wired ${d.wire?.from} -> ${d.wire?.to} (${d.wire?.id}) | ERC safe=${d.erc.safeToPower} (${d.erc.errorCount} err, ${d.erc.warningCount} warn)`,
        ),
      )
      break
    }

    case 'unwire': {
      const params = positionals[2] ? { from: positionals[1], to: positionals[2] } : { id: positionals[1] }
      res = await sendBridgeCommand('lab_unwire', params, { url })
      output(res, asJson, (d) => console.log(`Removed wire ${d.removedId} | ERC safe=${d.erc.safeToPower}`))
      break
    }

    case 'apply': {
      const src = positionals[1]
      if (!src) {
        console.error('Usage: apply <file.json | ->')
        process.exit(1)
      }
      const rawText = src === '-' ? await readStdinText() : fs.readFileSync(src, 'utf8')
      let spec
      try {
        spec = JSON.parse(rawText)
      } catch (err) {
        console.error(`Invalid JSON spec: ${err instanceof Error ? err.message : String(err)}`)
        process.exit(1)
      }
      if (flags['no-reset']) spec.reset = false
      res = await sendBridgeCommand('lab_build_circuit', spec, { url })
      output(res, asJson, (d) => {
        console.log(
          `Applied circuit: +${d.addedIds.length} parts, +${d.wiresAdded} wires | Running=${d.running} | ERC safe=${d.erc.safeToPower} (${d.erc.errorCount} err, ${d.erc.warningCount} warn)`,
        )
        console.log(`Refs: ${JSON.stringify(d.refs)}`)
        if (d.liveEval.activeComponents.length > 0) {
          console.log(
            `Energized: ${d.liveEval.activeComponents.map((c) => `${c.id}(${Math.round(c.intensity * 100)}%)`).join(', ')}`,
          )
        }
      })
      break
    }

    case 'gpio': {
      res = await sendBridgeCommand(
        'lab_set_gpio',
        {
          pin: positionals[1],
          mode: positionals[2] || 'HIGH',
          pwm: positionals[3] !== undefined ? Number(positionals[3]) : undefined,
        },
        { url },
      )
      output(res, asJson, (d) => console.log(`GPIO updated | status: ${d.liveEval.statusSummary}`))
      break
    }

    case 'run':
    case 'stop': {
      res = await sendBridgeCommand('lab_set_power', { running: cmd === 'run' }, { url })
      output(res, asJson, (d) => console.log(`Power ${d.running ? 'ON' : 'OFF'} | ${d.liveEval.statusSummary}`))
      break
    }

    case 'erc': {
      res = await sendBridgeCommand('lab_check_erc', {}, { url })
      output(res, asJson, (d) => {
        console.log(`ERC: safeToPower=${d.safeToPower} (${d.errorCount} errors, ${d.warningCount} warnings)`)
        for (const f of d.faults) console.log(`  [${f.severity.toUpperCase()}] ${f.title}: ${f.message}`)
      })
      break
    }

    case 'sketch': {
      res = await sendBridgeCommand('lab_get_sketch', {}, { url })
      output(res, asJson, (d) => console.log(d.sketch))
      break
    }

    case 'lessons': {
      res = await sendBridgeCommand('lesson_list', { category: positionals[1] || '' }, { url })
      output(res, asJson, (d) => {
        for (const l of d.lessons) {
          const mark = l.id === d.activeLessonId ? '*' : ' '
          console.log(`${mark} ${String(l.number).padStart(2)}. ${l.id.padEnd(20)} [${l.category}] ${l.title}`)
        }
      })
      break
    }

    case 'lesson': {
      res = await sendBridgeCommand('lesson_open', { lessonId: positionals[1] }, { url })
      output(res, asJson, (d) => console.log(`Opened lesson "${d.activeLessonId}": ${d.title}`))
      break
    }

    case 'input': {
      res = await sendBridgeCommand('lesson_set_input', { input: Number(positionals[1]) }, { url })
      output(res, asJson, (d) => console.log(`Lesson ${d.activeLessonId} input=${d.input}`))
      break
    }

    case 'camera': {
      res = await sendBridgeCommand('camera_control', { action: positionals[1] || 'reset' }, { url })
      output(res, asJson, (d) => console.log(`Camera action: ${d.action}`))
      break
    }

    default:
      console.error(`Unknown command "${cmd}". Run with --help for usage.`)
      process.exit(1)
  }

  process.exit(res?.ok ? 0 : 1)
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
})
