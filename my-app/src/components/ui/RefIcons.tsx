/**
 * RefIcons — Exact crisp stroke SVG icons matching learn-esp32.vercel.app
 * Includes brand Wi-Fi wave logo, sidebar nav icons, desert & cactus art,
 * progress book icon, callout/feature icons, and action/viewbar icons.
 */

export type SideNavIconName =
  | 'home'
  | 'lessons'
  | 'parts'
  | 'lab'
  | 'reference'
  | 'settings'
  | 'language'
  | 'tutor'

export type FeatureIconName =
  | 'usb'
  | 'chip'
  | 'pins'
  | 'bolt'
  | 'plug'
  | 'wave'
  | 'led'
  | 'resistor'
  | 'pin'
  | 'ground'
  | 'bulb'
  | 'sensor'
  | 'motor'
  | 'transistor'
  | 'car'
  | 'logic'
  | 'lights'
  | 'pwm'
  | 'console'
  | 'ruler'
  | 'clock'
  | 'gear'
  | 'button'
  | 'knob'
  | 'speaker'
  | 'servo'
  | 'rgb'
  | 'lamp'
  | 'laser'
  | 'eye'
  | 'magnet'
  | 'switch'
  | 'sun'
  | 'wifi'
  | 'usbc'
  | 'phone'
  | 'keys'
  | 'bluetooth'

export function BrandLogoSvg({ className = 'brand-logo' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 88 70" aria-hidden="true">
      <g>
        <path
          className="waves"
          d="M32.5 48.9a16 16 0 0 1 23 0M22.4 39.2a30 30 0 0 1 43.2 0M12.4 29.4a44 44 0 0 1 63.2 0"
        />
        <circle className="dot" cx="44" cy="60" r="6" />
      </g>
    </svg>
  )
}

export function SideNavIcon({ name }: { name: SideNavIconName }) {
  switch (name) {
    case 'home':
      return (
        <svg viewBox="0 0 32 32" className="fill" aria-hidden="true">
          <path d="M16 4.2 3.6 15.1c-.7.6-.3 1.7.6 1.7H6v9.4c0 1 .8 1.8 1.8 1.8h5.4v-7.3h5.6V28h5.4c1 0 1.8-.8 1.8-1.8v-9.4h1.8c.9 0 1.3-1.1.6-1.7z" />
        </svg>
      )
    case 'lessons':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 9.2C13.4 7.3 9.6 6.6 5 6.8v17.6c4.6-.2 8.4.5 11 2.4 2.6-1.9 6.4-2.6 11-2.4V6.8c-4.6-.2-8.4.5-11 2.4zM16 9.2v17.6" />
          <path d="M3 9.4v17.4c5-.4 9.6.2 13 2.2 3.4-2 8-2.6 13-2.2V9.4" />
        </svg>
      )
    case 'parts':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <rect x="8.5" y="8.5" width="15" height="15" rx="1.6" />
          <rect x="12.2" y="12.2" width="7.6" height="7.6" rx=".8" />
          <path d="M14.6 14.4v3.2h3M12.5 4v4.5M16 4v4.5M19.5 4v4.5M12.5 23.5V28M16 23.5V28M19.5 23.5V28M4 12.5h4.5M4 16h4.5M4 19.5h4.5M23.5 12.5H28M23.5 16H28M23.5 19.5H28" />
        </svg>
      )
    case 'lab':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M12 5h8M13.5 5v6.8L7.2 22.8A3 3 0 0 0 9.8 27h12.4a3 3 0 0 0 2.6-4.2l-6.3-11V5" />
          <path d="M10.2 19.5h11.6" />
          <circle cx="14.5" cy="23" r="1.1" />
          <circle cx="18.2" cy="22" r="0.9" />
        </svg>
      )
    case 'reference':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M8.5 3.8h10.2l6 6v17a1.5 1.5 0 0 1-1.5 1.5H8.5A1.5 1.5 0 0 1 7 26.8V5.3a1.5 1.5 0 0 1 1.5-1.5z" />
          <path d="M18.5 4v6h6M11.2 15.5h9.6M11.2 19.4h9.6M11.2 23.3h6.4" />
        </svg>
      )
    case 'settings':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M18.1 4.3h-4.2l-.7 3.3a9.2 9.2 0 0 0-2.5 1.4l-3.2-1.1-2.1 3.6 2.5 2.2a9.4 9.4 0 0 0 0 2.9l-2.5 2.2 2.1 3.6 3.2-1.1c.8.6 1.6 1.1 2.5 1.4l.7 3.3h4.2l.7-3.3c.9-.3 1.7-.8 2.5-1.4l3.2 1.1 2.1-3.6-2.5-2.2a9.4 9.4 0 0 0 0-2.9l2.5-2.2-2.1-3.6-3.2 1.1a9.2 9.2 0 0 0-2.5-1.4z" />
          <circle cx="16" cy="16" r="4.2" />
        </svg>
      )
    case 'language':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="16" r="11.5" />
          <path d="M4.5 16h23M6.2 10h19.6M6.2 22h19.6M16 4.5c-3.3 3.1-5 7-5 11.5s1.7 8.4 5 11.5c3.3-3.1 5-7 5-11.5s-1.7-8.4-5-11.5z" />
        </svg>
      )
    case 'tutor':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 5l2.4 6.6L25 14l-6.6 2.4L16 23l-2.4-6.6L7 14l6.6-2.4z" />
          <path d="M24 21l1 2.6 2.6 1-2.6 1L24 28l-1-2.4-2.6-1 2.6-1z" />
        </svg>
      )
  }
}

export function SideDesertSvg() {
  return (
    <svg className="side-desert" viewBox="0 0 104 220" aria-hidden="true">
      <clipPath id="desert-clip">
        <path d="M10 0h94v210H34q-24 0-24-24z" />
      </clipPath>
      <g clipPath="url(#desert-clip)">
        <path className="hill" d="M56 150c10-24 38-28 48-12v72H56z" />
        <path
          className="cactus"
          d="M80 76v122M84.5 140h3.5a5 5 0 0 0 5-5v-16M75.5 157H73a5 5 0 0 1-5-5v-11"
        />
        <path className="cactus-shade" d="M82.6 82v112" />
        <path className="sand" d="M10 194c30-17 66-14 94 4v12H10z" />
      </g>
    </svg>
  )
}

export function ExpandIcon({ expanded = false }: { expanded?: boolean }) {
  return expanded ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 3v5H3M21 8h-5V3M16 21v-5h5M3 16h5v5" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
      <circle cx="12" cy="12" r="1.3" className="fill" />
    </svg>
  )
}

export function CheckSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}

export function FeatureIconSvg({
  name,
  className,
}: {
  name: FeatureIconName
  className?: string
}) {
  switch (name) {
    case 'usb':
      return (
        <svg viewBox="0 0 32 52" className={className} aria-hidden="true">
          <path d="M10.5 3.5h11v15h-11z" />
          <path d="M13.6 7.5v3.4M18.4 7.5v3.4" />
          <path d="M7 18.5h18v10.8c0 2.6-2.1 4.7-4.7 4.7h-8.6C9.1 34 7 31.9 7 29.3z" />
          <path d="M14 34v5h4v-5M16 39v10" />
        </svg>
      )
    case 'pins':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M5 34.5h30M7.5 34.5v-6h25v6" />
          <path d="M12 28.5V8.5c0-1.4 1-2.5 2.2-2.5s2.3 1.1 2.3 2.5v20M23.5 28.5v-20c0-1.4 1-2.5 2.3-2.5s2.2 1.1 2.2 2.5v20" />
        </svg>
      )
    case 'bolt':
      return (
        <svg viewBox="0 0 40 46" className={className} aria-hidden="true">
          <path d="M24.5 3 9.5 25.5h10L15.5 43 31 19.5H21z" />
        </svg>
      )
    case 'plug':
      return (
        <svg viewBox="0 0 40 46" className={className} aria-hidden="true">
          <path d="M14 4v9M26 4v9" />
          <path d="M9 13h22v6.5c0 6.1-4.9 11-11 11s-11-4.9-11-11z" />
          <path d="M20 30.5v6c0 2.5-2 4.5-4.5 4.5" />
        </svg>
      )
    case 'wave':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <path d="M2.5 23h6l4.5-11 6.5 19 6-25 5.5 21 3.5-7.5 2.5 3.5h5" />
        </svg>
      )
    case 'led':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M13.5 23v-8.5a6.5 6.5 0 0 1 13 0V23" />
          <path d="M10.5 23h19" />
          <path d="M16.5 23v13M23.5 23v9" />
          <path d="M20 2.5v3.2M7.5 7.5l2.3 2.3M32.5 7.5l-2.3 2.3" />
        </svg>
      )
    case 'resistor':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <path d="M2 20h8M34 20h8" />
          <rect x="10" y="13.5" width="24" height="13" rx="5.5" />
          <path d="M16.5 13.8v12.4M21.5 13.8v12.4M28 13.8v12.4" />
        </svg>
      )
    case 'pin':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="12.5" y="21" width="15" height="13" rx="1.5" />
          <path d="M20 21V4M16.5 27.5h7" />
        </svg>
      )
    case 'ground':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 4v15M7 19h26M12 25.5h16M16.5 32h7" />
        </svg>
      )
    case 'bulb':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 9.5a8 8 0 0 0-4.8 14.4c.8.6 1.3 1.6 1.3 2.6v1h7v-1c0-1 .5-2 1.3-2.6A8 8 0 0 0 20 9.5zM16.8 31h6.4M17.8 34h4.4" />
          <path d="M20 2.5v3M8.8 7l2 2M31.2 7l-2 2M4.5 17.5h3M32.5 17.5h3" />
        </svg>
      )
    case 'sensor':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <rect x="2.5" y="9" width="39" height="22" rx="3" />
          <circle cx="13" cy="20" r="6.5" />
          <circle cx="31" cy="20" r="6.5" />
          <circle cx="13" cy="20" r="2.2" className="fill" />
          <circle cx="31" cy="20" r="2.2" className="fill" />
        </svg>
      )
    case 'motor':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <rect x="4" y="10" width="23" height="20" rx="4" />
          <path d="M27 14h4.5v12H27M31.5 20H41M10 10V6.5M20 10V6.5M9 20h12" />
        </svg>
      )
    case 'transistor':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="21" cy="20" r="13" />
          <path d="M4 20h11M15 11v18M19 13v14M19 15h8V6M19 25h8v9M24 20l-4 0" />
        </svg>
      )
    case 'car':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <path d="M3.5 27v-5.5l5-1.2 5.5-7.3h13.5l6.2 7.3 5.8 1.2V27z" />
          <circle cx="12.5" cy="28" r="4" className="fill" />
          <circle cx="31.5" cy="28" r="4" className="fill" />
          <path d="M15.5 20.3h17" />
        </svg>
      )
    case 'lights':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="12.5" y="3" width="15" height="34" rx="4" />
          <circle cx="20" cy="11" r="3" />
          <circle cx="20" cy="20" r="3" />
          <circle cx="20" cy="29" r="3" className="fill" />
        </svg>
      )
    case 'pwm':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <path d="M2.5 29h5V11h6v18h4V11h10v18h4V11h10" />
        </svg>
      )
    case 'console':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4.5" y="7.5" width="31" height="25" rx="3" />
          <path d="m11 15.5 5 4.5-5 4.5M19.5 25.5h9" />
        </svg>
      )
    case 'ruler':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <rect x="3" y="13" width="38" height="14" rx="2" />
          <path d="M9 13v5M15 13v7M21 13v5M27 13v7M33 13v5" />
        </svg>
      )
    case 'clock':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="21" r="14" />
          <path d="M20 12.5V21l6 4M16 3.5h8" />
        </svg>
      )
    case 'button':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="15" width="28" height="15" rx="2.5" />
          <path d="M13 15v-3.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V15M11 30v5M29 30v5M20 2.5v3.5" />
        </svg>
      )
    case 'knob':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="22" r="11" />
          <path d="M20 22l-5.5-7M6.5 32.5a16 16 0 0 1 0-21M33.5 11.5a16 16 0 0 1 0 21" />
        </svg>
      )
    case 'speaker':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M6 15.5h6.5L21 8v24l-8.5-7.5H6z" />
          <path d="M26.5 14.5a7.5 7.5 0 0 1 0 11M30.5 10a13.5 13.5 0 0 1 0 20" />
        </svg>
      )
    case 'servo':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <rect x="4.5" y="15" width="26" height="18" rx="2" />
          <path d="M2 21h35" />
          <circle cx="23" cy="15" r="4" />
          <path d="M23 15 37 5.5" />
          <circle cx="37" cy="5.5" r="1.8" className="fill" />
        </svg>
      )
    case 'rgb':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="15" cy="15" r="9" />
          <circle cx="25" cy="15" r="9" />
          <circle cx="20" cy="24" r="9" />
        </svg>
      )
    case 'lamp':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M11 36.5h14M18 36.5V24l-6-9 9-7" />
          <path d="m19 6.5 9.5-3.5 4 10-11 2.5z" />
          <path d="M27 16.5 29.5 22M33 14.5l3 4" />
        </svg>
      )
    case 'laser':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <rect x="3.5" y="13.5" width="14" height="13" rx="2" />
          <path d="M17.5 16.5h4v7h-4M8 26.5v5M13 26.5v5M21.5 20h15" />
          <circle cx="39" cy="20" r="2.4" className="fill" />
        </svg>
      )
    case 'magnet':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M8.5 5.5h8v14a3.5 3.5 0 0 0 7 0v-14h8v14a11.5 11.5 0 0 1-23 0z" />
          <path d="M8.5 12h8M23.5 12h8M15 37l2-3M20 38v-3.5M25 37l-2-3" />
        </svg>
      )
    case 'switch':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <rect x="5" y="17" width="26" height="14" rx="2" />
          <path d="M27 17 38 8.5" />
          <circle cx="38.5" cy="8" r="2.5" />
          <path d="M11 31v5M18 31v5M25 31v5" />
        </svg>
      )
    case 'sun':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="7" />
          <path d="M20 3.5v5M20 31.5v5M3.5 20h5M31.5 20h5M8.3 8.3l3.5 3.5M28.2 28.2l3.5 3.5M8.3 31.7l3.5-3.5M28.2 11.8l3.5-3.5" />
        </svg>
      )
    case 'wifi':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M7 16.5a18.5 18.5 0 0 1 26 0M11.8 21.6a11.6 11.6 0 0 1 16.4 0M16.6 26.6a4.8 4.8 0 0 1 6.8 0" />
          <circle cx="20" cy="31.6" r="2.2" className="fill" />
        </svg>
      )
    case 'usbc':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <rect x="4" y="13" width="36" height="14" rx="7" />
          <rect x="11" y="18.5" width="22" height="3" rx="1.5" className="fill" />
        </svg>
      )
    case 'phone':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="11" y="3.5" width="18" height="33" rx="3.5" />
          <path d="M17 7.5h6M18.5 32.5h3" />
        </svg>
      )
    case 'keys':
      return (
        <svg viewBox="0 0 44 40" className={className} aria-hidden="true">
          <rect x="3.5" y="9" width="37" height="22" rx="2" />
          <path d="M12.75 9v22M22 9v22M31.25 9v22" />
          <path d="M10.5 9v11h4.5V9M28.5 9v11h4.5V9" className="fill" />
        </svg>
      )
    case 'bluetooth':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="m12 13 15 13.5-7 6.5V7l7 6.5L12 27" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="9.5" y="9.5" width="21" height="21" rx="2" />
          <rect x="14" y="14" width="12" height="12" rx="1" className="fill" />
          <path d="M14.5 4v5.5M20 4v5.5M25.5 4v5.5M14.5 30.5V36M20 30.5V36M25.5 30.5V36M4 14.5h5.5M4 20h5.5M4 25.5h5.5M30.5 14.5H36M30.5 20H36M30.5 25.5H36" />
        </svg>
      )
  }
}
