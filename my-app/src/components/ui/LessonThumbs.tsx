/**
 * LessonThumbs — Bold navy-ink illustrated 2D/isometric thumbnails for all 20 lessons
 * visually matching the lesson carousel cards on learn-esp32.vercel.app.
 */

const INK = '#0f2239'

export function LessonThumb({
  simulation,
  className = 'lesson-thumb',
}: {
  simulation: string
  className?: string
}) {
  return (
    <svg className={className} viewBox="0 0 96 76" aria-hidden="true">
      {simulation === 'board' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="16,44 58,20 82,34 40,58" fill="#1e2d3d" />
          <polygon points="16,44 40,58 40,63 16,49" fill="#111b26" />
          <polygon points="40,58 82,34 82,39 40,63" fill="#2c3e52" />
          <polygon points="46,27 62,18 76,26 60,35" fill="#d9dfe6" />
          <rect x="23" y="42" width="11" height="8" rx="1.5" transform="rotate(-30 28 46)" fill="#e2e8f0" />
          <circle cx="38" cy="48" r="3" fill="#38bdf8" stroke={INK} strokeWidth="1.5" />
          <path d="M24 53l2 4M31 57l2 4M38 61l2 4M51 54l2 4M58 50l2 4M65 46l2 4" stroke="#eab308" strokeWidth="2.2" />
        </g>
      )}

      {simulation === 'blink' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M27 48v20M36 48v16M58 48v20M67 48v16" strokeWidth="2.6" />
          <ellipse cx="31.5" cy="46" rx="12" ry="4" fill="#ef4444" />
          <path d="M21 45V25a10.5 10.5 0 0 1 21 0v20z" fill="#ef4444" />
          <path d="M25.5 26c0-4 2.5-7 6-7" fill="none" stroke="#fecaca" strokeWidth="2.4" />
          <ellipse cx="62.5" cy="46" rx="12" ry="4" fill="#ef4444" />
          <path d="M52 45V25a10.5 10.5 0 0 1 21 0v20z" fill="#f87171" />
          <path d="M56.5 26c0-4 2.5-7 6-7" fill="none" stroke="#fee2e2" strokeWidth="2.4" />
        </g>
      )}

      {simulation === 'switch' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="34,12 66,18 66,64 34,58" fill="#dbe4ee" />
          <polygon points="34,12 66,18 66,64 34,58" fill="#eef4fa" />
          <path d="M36 30l28 5M36 45l28 5" stroke="#94a3b8" strokeWidth="1.8" />
          <rect x="44" y="21" width="9" height="9" rx="1" fill="#f59e0b" />
          <rect x="47" y="36" width="11" height="9" rx="1" fill="#60a5fa" />
          <polygon points="34,12 16,20 16,66 34,58" fill="#cbd5e1" />
          <line x1="21" y1="32" x2="21" y2="48" strokeWidth="2.6" />
          <rect x="40" y="9" width="12" height="5" rx="2" fill="#f86b1d" />
        </g>
      )}

      {simulation === 'wifi' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 32a44 44 0 0 1 64 0l-6 7a35 35 0 0 0-52 0z" fill="#38bdf8" />
          <path d="M26 43a29 29 0 0 1 44 0l-6 7a20 20 0 0 0-32 0z" fill="#0ea5e9" />
          <path d="M36 53a16 16 0 0 1 24 0l-6 6a8 8 0 0 0-12 0z" fill="#2563eb" />
          <circle cx="48" cy="64" r="5" fill="#1d4ed8" />
        </g>
      )}

      {simulation === 'buzzer' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 44v19M27 44v16M68 44v19M74 44v16" strokeWidth="2.3" />
          <path d="M16 44V28a8 8 0 0 1 16 0v16z" fill="#ef4444" />
          <path d="M63 44V28a8 8 0 0 1 16 0v16z" fill="#3b82f6" />
          <ellipse cx="48" cy="54" rx="17" ry="10" fill="#1e293b" />
          <rect x="31" y="37" width="34" height="17" fill="#334155" />
          <ellipse cx="48" cy="37" rx="17" ry="10" fill="#475569" />
          <ellipse cx="48" cy="37" rx="5.5" ry="3.2" fill="#0f172a" />
        </g>
      )}

      {simulation === 'touch' && (
        <g stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="10,46 22,22 86,34 74,58" fill="#1e293b" />
          <polygon points="10,46 74,58 74,63 10,51" fill="#0f172a" />
          {[
            { x: 18, c: '#ef4444' },
            { x: 27, c: '#f97316' },
            { x: 36, c: '#eab308' },
            { x: 45, c: '#22c55e' },
            { x: 54, c: '#38bdf8' },
            { x: 63, c: '#a855f7' },
          ].map((k, i) => (
            <polygon
              key={i}
              points={`${k.x},${43 + i * 1.6} ${k.x + 7},${30 + i * 1.6} ${k.x + 14},${31.5 + i * 1.6} ${k.x + 7},${44.5 + i * 1.6}`}
              fill={k.c}
            />
          ))}
        </g>
      )}

      {simulation === 'ring' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="38" r="26" fill="#1e293b" />
          <circle cx="48" cy="38" r="14" fill="#fffbf6" />
          {['#ef4444', '#f97316', '#facc15', '#22c55e', '#14b8a6', '#38bdf8', '#6366f1', '#ec4899'].map((c, i) => {
            const a = (i / 8) * Math.PI * 2 - Math.PI / 2
            return (
              <circle
                key={i}
                cx={48 + Math.cos(a) * 20}
                cy={38 + Math.sin(a) * 20}
                r="3.6"
                fill={c}
                stroke={INK}
                strokeWidth="1.4"
              />
            )
          })}
        </g>
      )}

      {simulation === 'rgb' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="33" y="54" width="30" height="10" rx="3" fill="#475569" />
          <circle cx="48" cy="34" r="22" fill="#fde68a" />
          <circle cx="42" cy="30" r="11" fill="#fb7185" fillOpacity="0.45" stroke="none" />
          <circle cx="55" cy="35" r="11" fill="#60a5fa" fillOpacity="0.45" stroke="none" />
          <circle cx="48" cy="34" r="22" fill="none" stroke={INK} strokeWidth="2.2" />
          <path d="M36 25c2-5 7-8 12-8" fill="none" stroke="#ffffff" strokeWidth="2.5" />
        </g>
      )}

      {simulation === 'light' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 62h24M36 62V44l-8-14 14-10" fill="none" strokeWidth="3" />
          <polygon points="40,14 60,10 66,26 46,30" fill="#f86b1d" />
          <path d="M56 32l4 8M65 29l6 6M48 34l1 8" stroke="#f59e0b" strokeWidth="2.2" />
          <circle cx="64" cy="54" r="9" fill="#fef3c7" />
          <path d="M58 54h3l2-4 2 8 2-4h3" fill="none" stroke="#d97706" strokeWidth="1.8" />
        </g>
      )}

      {simulation === 'distance' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="18" width="44" height="24" rx="4" fill="#2563eb" />
          <circle cx="26" cy="30" r="8" fill="#e2e8f0" />
          <circle cx="46" cy="30" r="8" fill="#e2e8f0" />
          <circle cx="26" cy="30" r="3" fill="#475569" />
          <circle cx="46" cy="30" r="3" fill="#475569" />
          <rect x="52" y="38" width="32" height="24" rx="3" fill="#1e293b" />
          <rect x="56" y="42" width="24" height="16" rx="1.5" fill="#0ea5e9" />
          <path d="M60 52h16M60 47h9" stroke="#e0f2fe" strokeWidth="2" />
        </g>
      )}

      {simulation === 'motor' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="28" width="34" height="20" rx="4" fill="#facc15" />
          <circle cx="62" cy="38" r="20" fill="#334155" />
          <circle cx="62" cy="38" r="11" fill="#fbbf24" />
          <circle cx="62" cy="38" r="4" fill="#1e293b" />
          <path d="M62 27v5M62 44v5M51 38h5M68 38h5" stroke={INK} strokeWidth="2" />
        </g>
      )}

      {simulation === 'gate' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="34" width="18" height="28" rx="3" fill="#2563eb" />
          <circle cx="25" cy="40" r="5" fill="#f8fafc" />
          <polygon points="24,36 78,16 81,23 27,43" fill="#ffffff" />
          <path d="M38 31l3 7M51 26l3 7M64 21l3 7" stroke="#ef4444" strokeWidth="5" />
          <line x1="16" y1="62" x2="82" y2="62" stroke="#94a3b8" strokeWidth="2.2" />
        </g>
      )}

      {simulation === 'bluetooth' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="26" y="10" width="44" height="56" rx="7" fill="#f8fafc" />
          <rect x="31" y="17" width="34" height="40" rx="2" fill="#dbeafe" />
          <path d="M43 29l12 12-6 6V23l6 6-12 12" fill="none" stroke="#2563eb" strokeWidth="2.6" />
          <line x1="44" y1="61" x2="52" y2="61" strokeWidth="2.2" />
        </g>
      )}

      {simulation === 'espnow' && (
        <g stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="10" y="30" width="24" height="32" rx="3" fill="#1e293b" />
          <rect x="14" y="35" width="16" height="12" rx="1" fill="#cbd5e1" />
          <rect x="62" y="30" width="24" height="32" rx="3" fill="#1e293b" />
          <rect x="66" y="35" width="16" height="12" rx="1" fill="#cbd5e1" />
          <path d="M36 28c8-10 16-10 24 0" fill="none" stroke="#f86b1d" strokeWidth="2.5" strokeDasharray="4 3" />
          <circle cx="48" cy="20" r="3.5" fill="#f86b1d" stroke="none" />
        </g>
      )}

      {simulation === 'parking' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="64" y="12" width="18" height="42" rx="4" fill="#334155" />
          <circle cx="73" cy="21" r="4" fill="#ef4444" />
          <circle cx="73" cy="33" r="4" fill="#facc15" />
          <circle cx="73" cy="45" r="4" fill="#22c55e" />
          <path d="M12 52v-8l6-2 7-10h18l8 10 6 2v8z" fill="#f86b1d" />
          <circle cx="23" cy="54" r="5" fill="#1e293b" />
          <circle cx="47" cy="54" r="5" fill="#1e293b" />
        </g>
      )}

      {simulation === 'pump' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="18" y="20" width="38" height="44" rx="4" fill="#e0f2fe" />
          <path d="M20 40c8-4 14 4 22 0s10-2 12 0v22H20z" fill="#38bdf8" stroke="none" />
          <rect x="18" y="20" width="38" height="44" rx="4" fill="none" />
          <path d="M56 32h14v22" fill="none" stroke="#0284c7" strokeWidth="3.2" />
          <rect x="62" y="48" width="18" height="16" rx="3" fill="#475569" />
          <path d="M37 26c0 0 5 6 5 9a5 5 0 0 1-10 0c0-3 5-9 5-9z" fill="#0ea5e9" />
        </g>
      )}

      {simulation === 'keypad' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="18" y="12" width="60" height="52" rx="6" fill="#475569" />
          <rect x="25" y="18" width="46" height="40" rx="3" fill="#e2e8f0" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={30 + c * 13}
                y={22 + r * 11}
                width="9"
                height="8"
                rx="1.5"
                fill={r === 2 && c === 2 ? '#22c55e' : '#ffffff'}
                strokeWidth="1.5"
              />
            )),
          )}
        </g>
      )}

      {simulation === 'solar' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="72" cy="18" r="9" fill="#fbbf24" />
          <polygon points="14,48 30,22 68,28 52,54" fill="#1d4ed8" />
          <path d="M22 35l38 6M32 23l-16 25M48 25l-16 25" stroke="#93c5fd" strokeWidth="1.6" />
          <path d="M40 53v12M28 65h24" strokeWidth="2.6" />
        </g>
      )}

      {simulation === 'radar' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 58a34 34 0 0 1 68 0z" fill="#0f2239" />
          <path d="M26 58a22 22 0 0 1 44 0M38 58a10 10 0 0 1 20 0" fill="none" stroke="#27a689" strokeWidth="1.8" />
          <line x1="48" y1="58" x2="68" y2="32" stroke="#4ade80" strokeWidth="2.6" />
          <circle cx="63" cy="39" r="3.5" fill="#f86b1d" stroke="none" />
        </g>
      )}

      {simulation === 'robot' && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="54" width="32" height="10" rx="3" fill="#475569" />
          <path d="M36 54V38l18-16 18 10" fill="none" stroke="#f86b1d" strokeWidth="6" />
          <path d="M36 54V38l18-16 18 10" fill="none" stroke={INK} strokeWidth="2" />
          <circle cx="36" cy="38" r="5" fill="#fbbf24" />
          <circle cx="54" cy="22" r="5" fill="#fbbf24" />
          <path d="M72 32l6 8M72 32l-4 9" strokeWidth="2.5" />
          <circle cx="72" cy="48" r="5" fill="#27a689" />
        </g>
      )}

      {simulation === 'smartgrip' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          {/* Ergonomic handheld SmartGrip shell */}
          <rect x="30" y="12" width="32" height="54" rx="12" fill="#efe7da" />
          <path d="M54 14c5 2 8 8 8 15v20c0 8-3 13-8 15" fill="#2d3b52" />
          {/* Top RGB glowing diffuser lens */}
          <rect x="39" y="8" width="14" height="6" rx="3" fill="#22c55e" />
          {/* 3 Contoured EVA finger pads over FSR sensors */}
          <rect x="26" y="21" width="18" height="9" rx="4" fill="#36465c" />
          <rect x="25" y="34" width="19" height="9" rx="4" fill="#27a689" />
          <rect x="26" y="47" width="18" height="9" rx="4" fill="#36465c" />
          {/* Calibration orange button */}
          <circle cx="34" cy="15" r="3" fill="#f86b1d" />
          {/* Haptic vibration arcs */}
          <path d="M68 28c4 4 4 14 0 18M74 24c6 6 6 20 0 26" fill="none" stroke="#f86b1d" strokeWidth="2.2" />
        </g>
      )}

      {simulation === 'genu-flex' && (
        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          {/* Upper thigh strut + strap */}
          <rect x="12" y="21" width="38" height="10" rx="4" fill="#6b829b" />
          <rect x="17" y="15" width="9" height="22" rx="3" fill="#243449" />
          {/* 3D enclosure + cyan OLED screen */}
          <rect x="27" y="13" width="22" height="14" rx="3" fill="#efe7da" />
          <rect x="30" y="16" width="16" height="8" rx="1.5" fill="#0ea5e9" />
          {/* Lower shin strut bent at ~65 deg + Shin MPU6050 */}
          <path d="M51 28 L66 64 L57 67 L42 32 Z" fill="#6b829b" />
          <rect x="53" y="45" width="12" height="9" rx="2" fill="#1d63b8" />
          {/* Rotary knee hinge drum + 12-level orange knob */}
          <circle cx="48" cy="28" r="11" fill="#243449" />
          <circle cx="48" cy="28" r="6" fill="#f86b1d" />
          {/* Flexion arc indicator */}
          <path d="M64 26 A18 18 0 0 1 70 46" fill="none" stroke="#27a689" strokeWidth="2.2" strokeDasharray="3 2" />
        </g>
      )}

      {simulation === 'genu-flex-v1' && (
        <g stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {/* Athletic shorts cuff at top */}
          <path d="M33 7 H55 L54 19 H34 Z" fill="#2b3d54" />
          {/* Stylized human thigh + slightly flexed lower leg silhouette */}
          <path d="M35 19 H53 L52 40 L37 40 Z" fill="#e5ccb3" />
          <path d="M37 40 L51 40 L44 63 L33 61 Z" fill="#e5ccb3" />
          {/* Rehab sneaker */}
          <path d="M32 60 L45 62 L56 66 C58 67 58 70 55 70 L31 69 Z" fill="#3a4d66" />
          <path d="M31 68 H56" stroke="#f3eee4" strokeWidth="2.2" />
          {/* 4 Neoprene straps (2 thigh + 2 shin) */}
          <rect x="32" y="21" width="24" height="4.5" rx="2" fill="#223044" />
          <rect x="33" y="31" width="22" height="4.5" rx="2" fill="#223044" />
          <rect x="34" y="47" width="17" height="4" rx="2" fill="#223044" />
          <rect x="32" y="54" width="16" height="4" rx="2" fill="#223044" />
          {/* Lateral aluminum brace upright */}
          <path d="M49 18 L51 39 L43 59" fill="none" stroke="#788da4" strokeWidth="4" />
          <path d="M49 18 L51 39 L43 59" fill="none" stroke={INK} strokeWidth="1.6" />
          {/* Lateral Thigh IoT Pod + Cyan OLED 0x3C */}
          <rect x="46" y="16" width="19" height="17" rx="3" fill="#f2eadc" />
          <rect x="49" y="20" width="13" height="8" rx="1.5" fill="#0ea5e9" />
          {/* Red Emergency Release lever on front-upper knee hinge */}
          <path d="M56 32 L68 27" stroke="#ef4444" strokeWidth="3.2" />
          <circle cx="68" cy="27" r="2.8" fill="#ef4444" />
          {/* Polycentric Knee Hinge + 12-level Orange Knob */}
          <circle cx="49" cy="40" r="8.5" fill="#1e2b3d" />
          <circle cx="49" cy="40" r="4.5" fill="#f86b1d" />
          {/* Live Green Knee Angle Protractor Arc */}
          <path d="M63 39 A15 15 0 0 1 56 54" fill="none" stroke="#27a689" strokeWidth="2.3" strokeDasharray="3 2" />
          <circle cx="60" cy="48" r="2.2" fill="#27a689" stroke="none" />
        </g>
      )}
    </svg>
  )
}
