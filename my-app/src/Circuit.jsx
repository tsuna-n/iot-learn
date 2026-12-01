import { useState } from 'react'
import { getSimulation } from './simulation.js'
import './Circuit.css'

const leds = (state) => state.leds ?? [false, false]

function Board({ state, kind }) {
  const lit = leds(state)
  const motorAngle = state.motorAngle ?? 0
  const ringCount = Math.max(0, Math.min(12, state.level ?? 0))
  const ringDots = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2
    return { x: 714 + Math.cos(angle) * 43, y: 234 + Math.sin(angle) * 43 }
  })
  const pinRows = Array.from({ length: 14 }, (_, i) => 182 + i * 17)
  const breadRows = Array.from({ length: 10 }, (_, i) => 147 + i * 23)
  const showActuator = ['motor', 'robot', 'solar', 'gate'].includes(kind)

  return (
    <svg className="circuit-svg" viewBox="0 0 920 560" role="img" aria-labelledby="circuit-art-title circuit-art-desc">
      <title id="circuit-art-title">ESP32 interactive breadboard circuit</title>
      <desc id="circuit-art-desc">A detailed ESP32 development board wired to a breadboard with lesson-specific sensors and glowing outputs.</desc>
      <defs>
        <linearGradient id="boardFace" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#25695c"/><stop offset="1" stopColor="#174b45"/></linearGradient>
        <linearGradient id="breadFace" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#f8f5eb"/><stop offset="1" stopColor="#e8e2d3"/></linearGradient>
        <linearGradient id="metal" x1="0" x2="1"><stop stopColor="#89939a"/><stop offset=".5" stopColor="#e0e2df"/><stop offset="1" stopColor="#707980"/></linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect x="0" y="0" width="920" height="560" rx="22" fill="#202a2b"/>
      <path d="M18 61H902" stroke="#3b4847"/>
      <circle cx="38" cy="31" r="5" fill="#ef7862"/><circle cx="56" cy="31" r="5" fill="#e8b54c"/><circle cx="74" cy="31" r="5" fill="#62bd8d"/>
      <text x="102" y="37" fill="#d3d6c9" fontSize="12" fontFamily="monospace" letterSpacing="1.8">ESP32 // LIVE BREADBOARD</text>
      <text x="866" y="37" textAnchor="end" fill={state.running ? '#83e1a8' : '#93a09a'} fontSize="11" fontFamily="monospace">{state.running ? '● RUNNING' : '○ PAUSED'}</text>

      {/* Custom hand-drawn jumper routes */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M292 193 C326 115 380 112 431 158 L431 208" stroke="#f07858" strokeWidth="5"/>
        <path d="M292 224 C335 145 388 144 448 180 L448 208" stroke="#e9bd55" strokeWidth="5"/>
        <path d="M292 255 C344 175 398 174 465 201 L465 208" stroke="#5fadd2" strokeWidth="5"/>
        <path d="M292 286 C349 207 409 209 482 222 L482 208" stroke="#9b82d0" strokeWidth="5"/>
        <path d="M292 317 C354 248 421 242 499 243 L499 208" stroke="#62bd8d" strokeWidth="5"/>
        <path d="M292 348 C362 291 438 278 516 264 L516 208" stroke="#eb805e" strokeWidth="5"/>
        <path d="M292 379 C366 325 444 315 533 285 L533 208" stroke="#d1d2bd" strokeWidth="4"/>
      </g>

      {/* ESP32 development board */}
      <rect x="75" y="123" width="235" height="343" rx="15" fill="#101817" opacity=".45" transform="translate(4 6)"/>
      <rect x="72" y="119" width="235" height="343" rx="15" fill="url(#boardFace)" stroke="#57a28b" strokeWidth="2"/>
      <rect x="151" y="119" width="78" height="40" rx="3" fill="url(#metal)" stroke="#b4b9b4"/>
      <rect x="173" y="128" width="35" height="21" rx="3" fill="#263036"/>
      <path d="M185 133v11m11-11v11" stroke="#aeb3ae" strokeWidth="2"/>
      <text x="190" y="177" textAnchor="middle" fill="#c4d9c9" fontSize="10" fontFamily="monospace">ESP32-WROOM-32</text>
      <rect x="132" y="195" width="115" height="118" rx="7" fill="#182126" stroke="#67716f"/>
      <rect x="144" y="207" width="91" height="92" rx="3" fill="#68726f"/>
      <path d="M148 213h83M148 220h83M148 227h83M148 234h83M148 241h83M148 248h83M148 255h83M148 262h83M148 269h83M148 276h83M148 283h83M148 290h83" stroke="#818985" strokeWidth="2"/>
      <text x="190" y="337" textAnchor="middle" fill="#f0ead9" fontSize="13" fontWeight="700" fontFamily="monospace">ESP32</text>
      <text x="190" y="354" textAnchor="middle" fill="#a8c6b5" fontSize="9" fontFamily="monospace">DUAL CORE · 240 MHz</text>
      <rect x="97" y="376" width="58" height="28" rx="4" fill="#263633" stroke="#7ca391"/>
      <text x="126" y="394" textAnchor="middle" fill="#c9d7c5" fontSize="8" fontFamily="monospace">BOOT</text>
      <rect x="226" y="376" width="58" height="28" rx="4" fill="#263633" stroke="#7ca391"/>
      <text x="255" y="394" textAnchor="middle" fill="#c9d7c5" fontSize="8" fontFamily="monospace">EN / RST</text>
      {pinRows.map((y, i) => <g key={`pins-${i}`}>
        <rect x="69" y={y} width="13" height="8" rx="2" fill="#c9b56e"/><rect x="297" y={y} width="13" height="8" rx="2" fill="#c9b56e"/>
        <text x="88" y={y + 7} fill="#d3dfcf" fontSize="7" fontFamily="monospace">{['3V3','EN','VP','VN','34','35','32','33','25','26','27','14','12','GND'][i]}</text>
        <text x="289" y={y + 7} textAnchor="end" fill="#d3dfcf" fontSize="7" fontFamily="monospace">{['GND','23','22','TX0','RX0','21','GND','19','18','5','17','16','4','0'][i]}</text>
      </g>)}
      <circle cx="262" cy="167" r="7" fill={state.running ? '#54f39a' : '#355148'} filter={state.running ? 'url(#glow)' : undefined}/>
      <text x="274" y="170" fill="#b4c6b7" fontSize="7" fontFamily="monospace">PWR</text>

      {/* Breadboard */}
      <rect x="402" y="103" width="461" height="316" rx="15" fill="url(#breadFace)" stroke="#c8c0b0" strokeWidth="2"/>
      <text x="422" y="128" fill="#7d827a" fontSize="9" fontFamily="monospace" letterSpacing="1.4">SOLDERLESS BREADBOARD</text>
      <path d="M422 153H843M422 389H843" stroke="#dfd6c6" strokeDasharray="2 3"/>
      <path d="M432 164V376" stroke="#df7262" strokeWidth="2"/><path d="M842 164V376" stroke="#668fd1" strokeWidth="2"/>
      {breadRows.map((y, ri) => <g key={`row-${ri}`}>
        <text x="414" y={y + 3} fill="#9b978d" fontSize="7" fontFamily="monospace">{ri + 1}</text>
        {Array.from({ length: 26 }, (_, ci) => {
          const x = 449 + ci * 15
          if (ci === 13) return <path key={`gap-${ri}`} d={`M${x - 5} ${y - 8}V${y + 8}`} stroke="#d2c8b7" strokeWidth="2"/>
          return <circle key={`hole-${ri}-${ci}`} cx={x} cy={y} r="2.1" fill="#aaa497"/>
        })}
      </g>)}
      <text x="437" y="178" fill="#d46c60" fontSize="8" fontFamily="monospace">+</text><text x="437" y="202" fill="#5680bd" fontSize="8" fontFamily="monospace">−</text>
      <text x="437" y="224" fill="#d46c60" fontSize="8" fontFamily="monospace">+</text><text x="437" y="247" fill="#5680bd" fontSize="8" fontFamily="monospace">−</text>

      {/* Active lesson hardware module */}
      {['distance','parking','radar'].includes(kind) ? <g>
        <rect x="746" y="191" width="75" height="67" rx="8" fill="#315d58" stroke="#568980" strokeWidth="2"/>
        <circle cx="767" cy="219" r="16" fill="#9aa7a0" stroke="#d9ddd4" strokeWidth="3"/><circle cx="801" cy="219" r="16" fill="#9aa7a0" stroke="#d9ddd4" strokeWidth="3"/>
        <circle cx="767" cy="219" r="10" fill="#253437"/><circle cx="801" cy="219" r="10" fill="#253437"/>
        <text x="784" y="273" textAnchor="middle" fill="#d5e0d5" fontSize="8" fontFamily="monospace">HC-SR04</text>
        <path d={`M744 282 Q${744 - Math.max(8, state.distance / 2)} 231 744 181`} fill="none" stroke={state.detected ? '#ef9269' : '#65b4d1'} strokeDasharray="4 5" strokeWidth="2" opacity=".85"/>
        <rect x={state.detected ? 675 : 649} y="309" width="47" height="27" rx="7" fill="#d6a77f" stroke="#855f47"/>
        <circle cx={state.detected ? 687 : 661} cy="317" r="3" fill="#775343"/><circle cx={state.detected ? 715 : 689} cy="317" r="3" fill="#775343"/>
        <text x="674" y="350" fill="#6a6c64" fontSize="8" fontFamily="monospace">TARGET</text>
      </g> : null}
      {kind === 'ring' ? <g>
        <circle cx="714" cy="234" r="54" fill="#253137" stroke="#6d7d77" strokeWidth="3"/>
        {ringDots.map((p, i) => <circle key={`ring-${i}`} cx={p.x} cy={p.y} r="7" fill={i < ringCount && state.running ? `hsl(${Math.round(145 - i * 11)} 85% 58%)` : '#59615c'} filter={i < ringCount && state.running ? 'url(#glow)' : undefined}/>) }
        <circle cx="714" cy="234" r="22" fill="#ede8dc"/><text x="714" y="237" textAnchor="middle" fill="#52615a" fontSize="8" fontFamily="monospace">NEO</text>
      </g> : null}
      {kind === 'rgb' ? <g><circle cx="714" cy="235" r="30" fill={state.running ? state.color : '#53605b'} stroke="#fff2d7" strokeWidth="4" filter={state.running ? 'url(#glow)' : undefined}/><text x="714" y="284" textAnchor="middle" fill="#72786e" fontSize="9" fontFamily="monospace">RGB LED</text></g> : null}
      {kind === 'buzzer' ? <g><circle cx="713" cy="233" r="31" fill="#343f40" stroke="#b3a98c" strokeWidth="3"/><circle cx="713" cy="233" r="20" fill="#171f20"/><circle cx="713" cy="233" r="5" fill="#aaa48d"/>{state.running && [0,1,2].map((i) => <path key={`wave-${i}`} d={`M${750+i*8} ${215-i*5} Q${771+i*10} 233 ${750+i*8} ${251+i*5}`} fill="none" stroke="#e8c664" strokeWidth="2" opacity={.8-i*.15}/>)}<text x="713" y="284" textAnchor="middle" fill="#72786e" fontSize="9" fontFamily="monospace">PIEZO</text></g> : null}
      {kind === 'touch' ? <g><rect x="679" y="203" width="69" height="57" rx="15" fill={state.active && state.running ? '#d2b46d' : '#a38c5b'} stroke="#e1d1a0" strokeWidth="3"/><text x="713" y="232" textAnchor="middle" fill="#fff5da" fontSize="12" fontFamily="monospace">{state.active ? `${state.frequency} Hz` : 'TOUCH'}</text><text x="713" y="247" textAnchor="middle" fill="#fff5da" fontSize="8" fontFamily="monospace">GPIO {['', 4, 13, 14, 32][state.note] || '4 / 13 / 14 / 32'}</text></g> : null}
      {kind === 'keypad' ? <g><rect x="663" y="186" width="105" height="124" rx="9" fill="#34464a" stroke="#60787a" strokeWidth="2"/>{Array.from({length:12},(_,i)=><g key={`key-${i}`}><rect x={678+(i%3)*25} y={198+Math.floor(i/3)*25} width="17" height="16" rx="3" fill="#cad1bd"/><text x={686.5+(i%3)*25} y={210+Math.floor(i/3)*25} textAnchor="middle" fill="#34464a" fontSize="9" fontFamily="monospace">{'123456789*0#'[i]}</text></g>)}<rect x="676" y="303" width="80" height="20" rx="3" fill="#273234"/><text x="716" y="317" textAnchor="middle" fill="#a8d8b0" fontSize="9" fontFamily="monospace">{state.active ? 'UNLOCKED' : state.code || '____'}</text></g> : null}
      {kind === 'pump' ? <g><path d="M682 252v-28q0-9 10-9h32q10 0 10 9v28" fill="#67948a" stroke="#416d65" strokeWidth="3"/><path d="M698 214v-32h20v32" fill="#bd8c6c"/><path d="M707 181q-14-15 0-26 15 11 0 26" fill="#6bad78"/><path d={state.active && state.running ? 'M707 258v27' : 'M707 258v8'} stroke="#58acd0" strokeWidth="4" strokeDasharray="4 4"/><text x="707" y="301" textAnchor="middle" fill="#72786e" fontSize="8" fontFamily="monospace">MOISTURE</text></g> : null}

      {/* Output cluster */}
      <g>
        <rect x="442" y="292" width="131" height="74" rx="7" fill="#d5cebd" stroke="#b9b19f"/>
        <text x="507" y="308" textAnchor="middle" fill="#78776e" fontSize="8" fontFamily="monospace">GPIO OUTPUTS</text>
        <path d="M469 329h15m31 0h15" stroke="#8e8879" strokeWidth="3"/>
        <rect x="475" y="322" width="21" height="14" rx="4" fill="#d7b67c" stroke="#997d4f"/>
        <path d="M474 325v8m3-8v8m3-8v8m3-8v8m3-8v8m3-8v8" stroke="#987e51" strokeWidth="1"/>
        {[0,1].map((i) => <g key={`led-${i}`}>
          <path d={`M${529+i*24} 329h8`} stroke="#73796f" strokeWidth="3"/>
          <circle cx={546+i*24} cy="329" r="9" fill={state.running && lit[i] ? (i ? '#71e29b' : '#ff685b') : '#565c54'} stroke={i ? '#528666' : '#ad6152'} strokeWidth="2" filter={state.running && lit[i] ? 'url(#glow)' : undefined}/>
          <path d={`M${542+i*24} 337v12m8-12v12`} stroke="#96917f" strokeWidth="2"/>
        </g>)}
        <text x="545" y="359" textAnchor="middle" fill="#77776d" fontSize="7" fontFamily="monospace">RED · GREEN</text>
      </g>

      {/* Actuator illustration */}
      {showActuator ? <g>
        {kind === 'motor' ? <g transform={`rotate(${motorAngle} 785 337)`}><circle cx="785" cy="337" r="24" fill="#344248" stroke="#b6c4bf" strokeWidth="4"/><circle cx="785" cy="337" r="6" fill="#d8bb71"/><path d="M785 313v-17m21 41h18m-39 23v17m-21-40h-18" stroke="#d5b76e" strokeWidth="7" strokeLinecap="round"/></g> : <g transform={`rotate(${(state.angle ?? 0) - 90} 777 323)`}><rect x="763" y="314" width="29" height="20" rx="8" fill="#758487" stroke="#c3c9bd" strokeWidth="2"/><path d="M777 324L741 291" stroke="#cfb66c" strokeWidth="8" strokeLinecap="round"/><circle cx="741" cy="291" r="10" fill="#566a6a" stroke="#d2c17c" strokeWidth="3"/><path d="M741 291l-18-14m18 14 18-14" stroke="#d8d1ad" strokeWidth="4" strokeLinecap="round"/></g>}
        <text x="784" y="385" textAnchor="middle" fill="#72786e" fontSize="8" fontFamily="monospace">{kind === 'motor' ? 'DC MOTOR' : kind === 'gate' ? `GATE ${state.angle}°` : `SERVO ${state.angle}°`}</text>
      </g> : null}
      <rect x="582" y="306" width="27" height="20" rx="4" fill="#242e30" stroke="#86958c"/><text x="595" y="320" textAnchor="middle" fill="#d4c779" fontSize="7" fontFamily="monospace">R1</text>
      <text x="417" y="447" fill="#87978e" fontSize="9" fontFamily="monospace">GPIO18</text><text x="496" y="447" fill="#87978e" fontSize="9" fontFamily="monospace">330Ω</text>
      <text x="588" y="447" fill="#87978e" fontSize="9" fontFamily="monospace">GND</text>
      <text x="842" y="447" textAnchor="end" fill="#87978e" fontSize="9" fontFamily="monospace">3V3  ·  5V</text>
      <text x="72" y="505" fill="#e5d8bd" fontSize="10" fontFamily="monospace">USB-C</text>
      <text x="848" y="505" textAnchor="end" fill="#829087" fontSize="10" fontFamily="monospace">SIMULATION · NOT A CIRCUIT SOLVER</text>
    </svg>
  )
}

export default function Circuit({ lesson, running, elapsed, input, setInput }) {
  const [keypadCode, setKeypadCode] = useState('')
  const activeCode = input === 0 ? '' : keypadCode
  const state = getSimulation(lesson, running, elapsed, input, { code: activeCode })
  const isKeypad = lesson.simulation === 'keypad'
  const isTouch = lesson.simulation === 'touch'
  const isSwitch = ['switch', 'gate', 'wifi', 'bluetooth', 'espnow'].includes(lesson.simulation)
  const toggleValue = Number(input) >= 50
  const needsInput = Boolean(lesson.inputLabel)
  const labelId = `sensor-${lesson.id}`

  return (
    <section className="circuit-panel" aria-label="Interactive circuit simulation">
      <div className="circuit-stage"><Board state={state} kind={lesson.simulation}/></div>
      <div className="circuit-readout" aria-live="polite">
        <span className={`readout-indicator ${running ? 'is-live' : ''}`} aria-hidden="true" />
        <span className="readout-label">{running ? 'LIVE TELEMETRY' : 'SIMULATOR READY'}</span>
        <strong>{state.status}</strong>
        <span className="readout-time">{(Math.max(0, elapsed) / 1000).toFixed(1)}s</span>
      </div>
      {needsInput && <div className="circuit-control">
        <div className="control-heading"><label id={labelId}>{lesson.inputLabel}</label><output>{isKeypad ? `${state.code.length}/4` : isTouch ? (state.active ? `${state.frequency} Hz` : 'Ready') : `${Math.round(state.input)}%`}</output></div>
        {isKeypad ? <div className="lesson-keys" role="group" aria-labelledby={labelId}>
          {[1, 2, 3, 4].map((digit) => <button key={digit} type="button" aria-label={`Key ${digit}`} disabled={!running || state.active || activeCode.length >= 4} onClick={() => { setKeypadCode(`${input === 0 ? '' : keypadCode}${digit}`.slice(0, 4)); setInput(digit) }}>{digit}</button>)}
          <button type="button" className="key-clear" disabled={!running || !state.code} onClick={() => { setKeypadCode(''); setInput(0) }}>Clear</button>
        </div> : isTouch ? <div className="lesson-keys touch-keys" role="group" aria-labelledby={labelId}>
          {[1, 2, 3, 4].map((note) => <button key={note} type="button" aria-label={`Play touch piano note ${note}, ${[262, 294, 330, 349][note - 1]} hertz`} aria-pressed={state.note === note && state.active} disabled={!running} onClick={() => setInput(state.note === note ? 0 : note)}><span>Pad {note}</span><small>{[262, 294, 330, 349][note - 1]} Hz</small></button>)}
          <button type="button" className="key-clear" disabled={!running || !state.active} onClick={() => setInput(0)}>Release</button>
        </div> : isSwitch ? <button className={`circuit-toggle ${toggleValue ? 'is-on' : ''}`} id={labelId} type="button" aria-pressed={toggleValue} onClick={() => setInput(toggleValue ? 0 : 100)} disabled={!running}>
          <span className="toggle-track"><span /></span><span>{lesson.inputLabel}: {toggleValue ? 'active' : 'inactive'}</span>
        </button> : <input id={labelId} type="range" min="0" max="100" value={state.input} aria-label={lesson.inputLabel} onChange={(event) => setInput(Number(event.target.value))} disabled={!running} style={{ '--range-progress': `${state.input}%` }}/ >}
        {!isKeypad && !isTouch && <div className="control-hint"><span>{isSwitch ? 'OFF' : '0'}</span><span>{isSwitch ? 'ON' : '100'}</span></div>}
      </div>}
      <p className="circuit-goal"><span>LEARNING TARGET</span>{lesson.goal}</p>
    </section>
  )
}
