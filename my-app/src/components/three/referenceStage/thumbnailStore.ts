/**
 * Reactive 3D Thumbnail Store for both the 20 Lessons Carousel AND the 27-item IoT Lab Catalog.
 * Renders crisp isometric 3D inked PNG thumbnails of every Lesson & Lab IoT hardware model
 * using the exact procedural builders and InkOutlineComposer from stageEngine.js.
 */

import * as THREE from 'three'
import { create } from 'zustand'
import { THUMB_WIDTHS } from '../../../data/referenceConstants.ts'
import { isWebGL2Available } from '../webglSupport.ts'
import {
  type BoardStage,
  type CustomThumbSpec,
  createBuzzer,
  createDcMotor,
  createFridge,
  createHBridge,
  createKeypad,
  createLaserModule,
  createLaserReceiver,
  createLcdModule,
  createLdr,
  createLed,
  createMoodLamp,
  createNemaStepper,
  createNeoPixelRing,
  createOled,
  createPotentiometer,
  createRelay,
  createResistor,
  createServo,
  createSolarPanel,
  createStepperDriver,
  createTouchPiano,
  createUltrasonic,
  createWaterPump,
  drawLcdText,
  drawOledDistance,
  renderCustomThumbnails,
  renderThumbnails,
  setFridgeDoorAngle,
  setLaserLength,
  setLaserReceiverLit,
  setMoodLampRgb,
  setNeoPixel,
  setRelayState,
  setServoAngle,
  setSolarAngle,
  setSolarLight,
  setWaterPumpLamp,
} from './stageEngine.js'

const STAGE_BUILTIN_THUMB_KEYS = Object.keys(THUMB_WIDTHS).filter(
  (k) => k !== 'smartgrip' && k !== 'genuflex',
)
const ALL_THUMB_KEYS = Object.keys(THUMB_WIDTHS)

function buildSmartGripThumb(): CustomThumbSpec {
  return {
    key: 'smartgrip',
    width: THUMB_WIDTHS.smartgrip ?? 92,
    height: 78,
    build() {
      const root = new THREE.Group()
      // Miniature sculpted ergonomic SmartGrip handheld body + 3 EVA finger pads + glowing green RGB cap
      const frontShell = new THREE.Mesh(
        new THREE.CapsuleGeometry(10.5, 22, 8, 16),
        new THREE.MeshStandardMaterial({ color: '#efe7da', roughness: 0.65 }),
      )
      frontShell.position.set(0, 22, 2.5)
      frontShell.scale.set(0.95, 1, 0.58)
      const backShell = new THREE.Mesh(
        new THREE.CapsuleGeometry(10.5, 22, 8, 16),
        new THREE.MeshStandardMaterial({ color: '#2d3b52', roughness: 0.62 }),
      )
      backShell.position.set(0, 22, -2.5)
      backShell.scale.set(0.95, 1, 0.64)

      const rgbCap = new THREE.Mesh(
        new THREE.CapsuleGeometry(2.8, 6.2, 6, 12),
        new THREE.MeshStandardMaterial({
          color: '#22c55e',
          emissive: '#22c55e',
          emissiveIntensity: 0.9,
          roughness: 0.25,
        }),
      )
      rgbCap.position.set(0, 40.5, 1.5)
      rgbCap.rotation.z = Math.PI / 2

      const calBtn = new THREE.Mesh(
        new THREE.CylinderGeometry(2.4, 2.5, 2.4, 16),
        new THREE.MeshStandardMaterial({ color: '#f86b1d', roughness: 0.42 }),
      )
      calBtn.position.set(-7.8, 36.5, 4.5)
      calBtn.rotation.z = 0.55

      const padMat = new THREE.MeshStandardMaterial({ color: '#36465c', roughness: 0.84 })
      const activePadMat = new THREE.MeshStandardMaterial({ color: '#27a689', roughness: 0.8 })
      ;[30, 21.5, 13].forEach((y, i) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(13.5, 5.8, 3.2), i === 1 ? activePadMat : padMat)
        pad.position.set(0, y, 8.6)
        root.add(pad)
      })

      root.add(frontShell, backShell, rgbCap, calBtn)
      return { group: root, az: 28, el: 20, pad: 1.12, shadow: [28, 22, 0] }
    },
  }
}

function buildGenuFlexThumb(): CustomThumbSpec {
  return {
    key: 'genuflex',
    width: THUMB_WIDTHS.genuflex ?? 96,
    height: 78,
    build() {
      const root = new THREE.Group()
      const aluMat = new THREE.MeshStandardMaterial({ color: '#6b829b', metalness: 0.65, roughness: 0.34 })
      const strapMat = new THREE.MeshStandardMaterial({ color: '#243449', roughness: 0.82 })
      const shellMat = new THREE.MeshStandardMaterial({ color: '#efe7da', roughness: 0.64 })

      // Upper thigh strut + strap
      const upperBar = new THREE.Mesh(new THREE.BoxGeometry(24, 3.2, 3.2), aluMat)
      upperBar.position.set(-12, 26, 0)
      const thighStrap = new THREE.Mesh(new THREE.TorusGeometry(6.8, 1.5, 10, 22), strapMat)
      thighStrap.rotation.y = Math.PI / 2
      thighStrap.position.set(-16, 26, -4.5)

      // Lower bent shin strut + strap (~55 deg flexion)
      const lowerGroup = new THREE.Group()
      lowerGroup.position.set(0, 26, 0)
      lowerGroup.rotation.z = -0.98
      const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(22, 3.0, 3.0), aluMat)
      lowerBar.position.set(11, 0, 0)
      const shinStrap = new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.4, 10, 22), strapMat)
      shinStrap.rotation.y = Math.PI / 2
      shinStrap.position.set(14, 0, -4.2)
      const shinImu = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 4.4, 1.8),
        new THREE.MeshStandardMaterial({ color: '#1b5ca8', roughness: 0.45 }),
      )
      shinImu.position.set(14, 0, 2.5)
      lowerGroup.add(lowerBar, shinStrap, shinImu)

      // Knee resistance drum + 12-level orange knob
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 7.6, 4.4, 24),
        new THREE.MeshStandardMaterial({ color: '#1f2d42', metalness: 0.48, roughness: 0.38 }),
      )
      drum.rotation.x = Math.PI / 2
      drum.position.set(0, 26, 1.6)
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(4.4, 4.8, 3.2, 20),
        new THREE.MeshStandardMaterial({ color: '#f86b1d', roughness: 0.42 }),
      )
      knob.rotation.x = Math.PI / 2
      knob.position.set(0, 26, 4.8)

      // Enclosure + glowing cyan OLED screen on thigh
      const enc = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 4.6), shellMat)
      enc.position.set(-12, 30.2, 2.4)
      const oled = new THREE.Mesh(
        new THREE.BoxGeometry(9.6, 4.2, 0.8),
        new THREE.MeshStandardMaterial({ color: '#0b111c', emissive: '#38bdf8', emissiveIntensity: 0.7 }),
      )
      oled.position.set(-12, 30.2, 4.9)

      root.add(upperBar, thighStrap, lowerGroup, drum, knob, enc, oled)
      return { group: root, az: 24, el: 18, pad: 1.12, shadow: [36, 20, 0] }
    },
  }
}

function buildLitLed(hex: string) {
  const g = createLed(hex, { height: 7 })
  const light = g.userData?.light as
    | { lens: THREE.MeshStandardMaterial; glow: THREE.Sprite }
    | undefined
  if (light) {
    light.lens.emissiveIntensity = 1.15
    if (light.glow.material instanceof THREE.SpriteMaterial) {
      light.glow.material.opacity = 0.65
    }
  }
  return { group: g, az: 24, el: 18, pad: 1.14, shadow: [12, 6, 0] as [number, number, number] }
}

function buildResistorThumb(bands: [string, string, string, string]) {
  const g = createResistor(bands, 10.2, { lift: 3.8 })
  return { group: g, az: 22, el: 28, pad: 1.12, shadow: [16, 7, 0] as [number, number, number] }
}

export const LAB_THUMB_SPECS: CustomThumbSpec[] = [
  { key: 'led-red', build: () => buildLitLed('#e8392e') },
  { key: 'led-green', build: () => buildLitLed('#22c55e') },
  { key: 'led-blue', build: () => buildLitLed('#2b7de9') },
  { key: 'led-yellow', build: () => buildLitLed('#f59e0b') },
  {
    key: 'rgb-led',
    build: () => {
      const g = createMoodLamp()
      setMoodLampRgb(g, 170, 0, 255)
      const light = g.userData?.light as
        | { lens: THREE.MeshStandardMaterial; base: THREE.Color; hue: THREE.Color; glow: THREE.Sprite }
        | undefined
      if (light) {
        light.lens.color.copy(light.base).lerp(light.hue, 0.85)
        light.lens.emissiveIntensity = 0.72
        if (light.glow.material instanceof THREE.SpriteMaterial) {
          light.glow.material.opacity = 0.5
        }
      }
      return { group: g, az: 22, el: 20, pad: 1.1, shadow: [42, 24, 0] }
    },
  },
  {
    key: 'neopixel-ring',
    build: () => {
      const g = createNeoPixelRing()
      const c = new THREE.Color()
      for (let i = 0; i < 8; i++) {
        c.setHSL(i / 10, 0.9, 0.55)
        setNeoPixel(g, i, c, 0.9)
      }
      return { group: g, az: 14, el: 12, pad: 1.1, shadow: [36, 8, 0] }
    },
  },
  { key: 'res-220', build: () => buildResistorThumb(['red', 'red', 'brown', 'gold']) },
  { key: 'res-330', build: () => buildResistorThumb(['orange', 'orange', 'brown', 'gold']) },
  { key: 'res-1k', build: () => buildResistorThumb(['brown', 'black', 'red', 'gold']) },
  { key: 'res-10k', build: () => buildResistorThumb(['brown', 'black', 'orange', 'gold']) },
  {
    key: 'ultrasonic',
    build: () => {
      const root = new THREE.Group()
      const g = createUltrasonic({ withLabel: true })
      g.rotation.x = Math.PI / 2
      g.position.y = 15.6
      root.add(g)
      return { group: root, az: 24, el: 18, pad: 1.12, shadow: [44, 18, 0] }
    },
  },
  {
    key: 'potentiometer',
    build: () => {
      const g = createPotentiometer()
      return { group: g, az: 28, el: 32, pad: 1.12, shadow: [28, 28, 0] }
    },
  },
  {
    key: 'ldr',
    build: () => {
      const g = createLdr()
      return { group: g, az: 26, el: 34, pad: 1.14, shadow: [26, 26, 0] }
    },
  },
  {
    key: 'ir-sensor',
    build: () => {
      const root = new THREE.Group()
      const laser = createLaserModule()
      laser.position.set(0, 0, 18)
      setLaserLength(laser, 34)
      const rx = createLaserReceiver()
      rx.position.set(0, 0, -18)
      setLaserReceiverLit(rx, true)
      root.add(laser, rx)
      root.rotation.y = -Math.PI / 3
      return { group: root, az: 22, el: 22, pad: 1.1, shadow: [48, 26, 0] }
    },
  },
  {
    key: 'reed-switch',
    build: () => {
      const g = createFridge()
      setFridgeDoorAngle(g, 55)
      return { group: g, az: 24, el: 18, pad: 1.08, shadow: [48, 40, 6] }
    },
  },
  {
    key: 'keypad',
    build: () => {
      const g = createKeypad()
      return { group: g, az: 16, el: 44, pad: 1.08, shadow: [50, 62, 0] }
    },
  },
  {
    key: 'touch-pad',
    build: () => {
      const g = createTouchPiano()
      const keys = g.userData?.keys as
        | Array<{ tile: THREE.Group; pad?: THREE.MeshStandardMaterial }>
        | undefined
      if (keys?.[2]) {
        keys[2].tile.position.y -= 0.9
        if (keys[2].pad) keys[2].pad.emissiveIntensity = 0.85
      }
      return { group: g, az: 14, el: 40, pad: 1.08, shadow: [76, 32, 0] }
    },
  },
  {
    key: 'oled',
    build: () => {
      const g = createOled({ big: false })
      drawOledDistance(g, 24, 50)
      return { group: g, az: 18, el: 14, pad: 1.1, shadow: [34, 12, 0] }
    },
  },
  {
    key: 'lcd',
    build: () => {
      const g = createLcdModule()
      drawLcdText(g, 'ESP32 LAB READY', 'I2C 0x27 16x2', true)
      return { group: g, az: 18, el: 14, pad: 1.1, shadow: [54, 16, 0] }
    },
  },
  {
    key: 'servo',
    build: () => {
      const g = createServo()
      setServoAngle(g, 45)
      return { group: g, az: 26, el: 22, pad: 1.12, shadow: [34, 18, 0] }
    },
  },
  {
    key: 'buzzer',
    build: () => {
      const g = createBuzzer()
      return { group: g, az: 24, el: 30, pad: 1.16, shadow: [18, 18, 0] }
    },
  },
  {
    key: 'relay',
    build: () => {
      const g = createRelay()
      setRelayState(g, true)
      return { group: g, az: 26, el: 32, pad: 1.1, shadow: [52, 28, 0] }
    },
  },
  {
    key: 'dc-motor',
    build: () => {
      const g = createDcMotor()
      const wheel = g.userData?.wheel as THREE.Object3D | undefined
      if (wheel) wheel.rotation.z = 0.3
      return { group: g, az: 24, el: 18, pad: 1.08, shadow: [66, 38, 4] }
    },
  },
  {
    key: 'h-bridge',
    build: () => {
      const g = createHBridge()
      return { group: g, az: 28, el: 34, pad: 1.12, shadow: [34, 28, 0] }
    },
  },
  {
    key: 'water-pump',
    build: () => {
      const g = createWaterPump()
      setWaterPumpLamp(g, true)
      return { group: g, az: 28, el: 22, pad: 1.08, shadow: [48, 28, 0] }
    },
  },
  {
    key: 'stepper',
    build: () => {
      const root = new THREE.Group()
      const motor = createNemaStepper()
      motor.position.set(4, 0, -4)
      const driver = createStepperDriver()
      driver.position.set(-22, 0, 14)
      root.add(motor, driver)
      return { group: root, az: 30, el: 24, pad: 1.08, shadow: [54, 42, 0] }
    },
  },
  {
    key: 'solar-panel',
    build: () => {
      const g = createSolarPanel()
      setSolarAngle(g, 130)
      setSolarLight(g, 1, 1, 0.9)
      return { group: g, az: 30, el: 18, pad: 1.08, shadow: [44, 48, 8] }
    },
  },
  // SmartGrip & Power Electronics Lab 3D Thumbnails (13 new items)
  {
    key: 'rgb-led-ca',
    build: () => {
      const g = new THREE.Group()
      const silver = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.82, roughness: 0.25 })
      const gold = new THREE.MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.82, roughness: 0.25 })
      const leadSpecs = [
        { x: -3.6, len: 8.5, mat: silver },
        { x: -1.2, len: 11.2, mat: gold }, // Common-Anode longest lead
        { x: 1.2, len: 9.0, mat: silver },
        { x: 3.6, len: 7.8, mat: silver },
      ]
      for (const l of leadSpecs) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, l.len, 8), l.mat)
        leg.position.set(l.x, l.len / 2, 0)
        g.add(leg)
      }
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(4.4, 4.6, 1.4, 24),
        new THREE.MeshStandardMaterial({ color: '#ece7de', roughness: 0.35 }),
      )
      collar.position.y = 9.2
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 3.8, 6.0, 24),
        new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 0.9, roughness: 0.22 }),
      )
      body.position.y = 12.8
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(3.8, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#22c55e', emissiveIntensity: 0.95, roughness: 0.2 }),
      )
      dome.position.y = 15.8
      g.add(collar, body, dome)
      return { group: g, az: 24, el: 18, pad: 1.15, shadow: [14, 10, 0] }
    },
  },
  { key: 'res-100', build: () => buildResistorThumb(['brown', 'black', 'brown', 'gold']) },
  { key: 'res-100k', build: () => buildResistorThumb(['brown', 'black', 'yellow', 'gold']) },
  {
    key: 'schottky-1n5819',
    build: () => {
      const g = new THREE.Group()
      const silver = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.84, roughness: 0.24 })
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.6, 11.5, 22),
        new THREE.MeshStandardMaterial({ color: '#1e2430', roughness: 0.42 }),
      )
      body.rotation.z = Math.PI / 2
      body.position.y = 4.2
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(2.66, 2.66, 2.2, 22),
        new THREE.MeshStandardMaterial({ color: '#dde3eb', metalness: 0.45, roughness: 0.3 }),
      )
      band.rotation.z = Math.PI / 2
      band.position.set(3.2, 4.2, 0)
      const leadL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5.2, 8), silver)
      leadL.rotation.z = Math.PI / 2
      leadL.position.set(-8.2, 4.2, 0)
      const leadR = leadL.clone()
      leadR.position.set(8.2, 4.2, 0)
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.2, 8), silver)
      legL.position.set(-10.6, 2.1, 0)
      const legR = legL.clone()
      legR.position.set(10.6, 2.1, 0)
      g.add(body, band, leadL, leadR, legL, legR)
      return { group: g, az: 24, el: 28, pad: 1.12, shadow: [24, 9, 0] }
    },
  },
  {
    key: 'fsr-sensor',
    build: () => {
      const g = new THREE.Group()
      const film = new THREE.MeshStandardMaterial({ color: '#d0913d', roughness: 0.44 })
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 0.8, 32), film)
      disc.position.y = 0.6
      const active = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 7.2, 0.92, 32),
        new THREE.MeshStandardMaterial({ color: '#332b24', roughness: 0.65 }),
      )
      active.position.y = 0.68
      const traceMat = new THREE.MeshStandardMaterial({ color: '#c99b5b', metalness: 0.4, roughness: 0.4 })
      for (let i = -2; i <= 2; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.25, 0.75), traceMat)
        bar.position.set(0, 1.22, i * 2.1)
        g.add(bar)
      }
      const tail = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.6, 10.5), film)
      tail.position.set(0, 0.5, 11.5)
      const tabMat = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.84, roughness: 0.24 })
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 2.4), tabMat)
      t1.position.set(-1.3, 0.7, 16.5)
      const t2 = t1.clone()
      t2.position.x = 1.3
      g.add(disc, active, tail, t1, t2)
      return { group: g, az: 28, el: 40, pad: 1.12, shadow: [22, 32, 0] }
    },
  },
  {
    key: 'tactile-button',
    build: () => {
      const g = new THREE.Group()
      const silver = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.82, roughness: 0.25 })
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(10.5, 4.4, 10.5),
        new THREE.MeshStandardMaterial({ color: '#252c38', roughness: 0.55 }),
      )
      base.position.y = 2.2
      const top = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.8, 9.8), silver)
      top.position.y = 4.6
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.4, 3.6, 20),
        new THREE.MeshStandardMaterial({ color: '#f86b1d', roughness: 0.4 }),
      )
      cap.position.y = 6.6
      for (const [x, z] of [
        [-6.2, -3.6],
        [6.2, -3.6],
        [-6.2, 3.6],
        [6.2, 3.6],
      ]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 1.4), silver)
        leg.position.set(x, 1.0, z)
        g.add(leg)
      }
      g.add(base, top, cap)
      return { group: g, az: 28, el: 32, pad: 1.16, shadow: [16, 16, 0] }
    },
  },
  {
    key: 'ao3400-mosfet',
    build: () => {
      const g = new THREE.Group()
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(14, 1.6, 14),
        new THREE.MeshStandardMaterial({ color: '#1f5e4d', roughness: 0.52 }),
      )
      pcb.position.y = 0.8
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 1.8, 3.2),
        new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.44 }),
      )
      chip.position.y = 2.5
      const gold = new THREE.MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.84, roughness: 0.24 })
      for (const [x, z] of [
        [-4.8, 4.8],
        [4.8, 4.8],
        [0, -4.8],
      ]) {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.7, 14), gold)
        pad.position.set(x, 1.8, z)
        g.add(pad)
      }
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.9, 1.6),
        new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: '#9333ea', emissiveIntensity: 1.3 }),
      )
      led.position.set(-4.4, 2.0, 0)
      g.add(pcb, chip, led)
      return { group: g, az: 28, el: 36, pad: 1.14, shadow: [18, 18, 0] }
    },
  },
  {
    key: 'coin-vibe-motor',
    build: () => {
      const g = new THREE.Group()
      const foam = new THREE.Mesh(
        new THREE.CylinderGeometry(8.8, 8.8, 1.0, 28),
        new THREE.MeshStandardMaterial({ color: '#2a313e', roughness: 0.85 }),
      )
      foam.position.y = 0.5
      const shell = new THREE.Mesh(
        new THREE.CylinderGeometry(8.5, 8.7, 3.2, 32),
        new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.85, roughness: 0.22 }),
      )
      shell.position.y = 2.6
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 0.5, 18),
        new THREE.MeshStandardMaterial({ color: '#465062', metalness: 0.7, roughness: 0.32 }),
      )
      hub.position.y = 4.35
      const redLead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 6.2, 8),
        new THREE.MeshStandardMaterial({ color: '#dc4a38', roughness: 0.45 }),
      )
      redLead.rotation.x = Math.PI / 2
      redLead.position.set(-2.4, 1.8, 10.6)
      const blueLead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 6.2, 8),
        new THREE.MeshStandardMaterial({ color: '#2d70c4', roughness: 0.45 }),
      )
      blueLead.rotation.x = Math.PI / 2
      blueLead.position.set(2.4, 1.8, 10.6)
      g.add(foam, shell, hub, redLead, blueLead)
      return { group: g, az: 26, el: 34, pad: 1.14, shadow: [20, 24, 0] }
    },
  },
  {
    key: 'esp32-c3-super-mini',
    build: () => {
      const g = new THREE.Group()
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(18, 1.6, 23),
        new THREE.MeshStandardMaterial({ color: '#1c2434', roughness: 0.52 }),
      )
      pcb.position.y = 1.6
      const usb = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 2.6, 5.2),
        new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.84, roughness: 0.24 }),
      )
      usb.position.set(0, 3.6, -9.8)
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(5.8, 1.3, 5.8),
        new THREE.MeshStandardMaterial({ color: '#272f3f', roughness: 0.44 }),
      )
      chip.position.set(0, 2.9, 0)
      const ant = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, 1.4, 2.4),
        new THREE.MeshStandardMaterial({ color: '#c94b38', roughness: 0.45 }),
      )
      ant.position.set(0, 2.9, 9.4)
      const gold = new THREE.MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.84, roughness: 0.24 })
      for (let i = 0; i < 8; i++) {
        const z = -8.8 + i * 2.52
        const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.6, 8), gold)
        pl.position.set(-7.6, 2.6, z)
        const pr = pl.clone()
        pr.position.x = 7.6
        g.add(pl, pr)
      }
      g.add(pcb, usb, chip, ant)
      return { group: g, az: 28, el: 34, pad: 1.12, shadow: [22, 26, 0] }
    },
  },
  {
    key: 'battery-18650',
    build: () => {
      const g = new THREE.Group()
      const holderMat = new THREE.MeshStandardMaterial({ color: '#1f2530', roughness: 0.68 })
      const base = new THREE.Mesh(new THREE.BoxGeometry(36, 2.6, 11.2), holderMat)
      base.position.y = 1.3
      const endL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.6, 10.8), holderMat)
      endL.position.set(-17.4, 5.1, 0)
      const endR = endL.clone()
      endR.position.x = 17.4
      const cell = new THREE.Mesh(
        new THREE.CylinderGeometry(4.8, 4.8, 32.8, 28),
        new THREE.MeshStandardMaterial({ color: '#2587b3', roughness: 0.36, metalness: 0.16 }),
      )
      cell.rotation.z = Math.PI / 2
      cell.position.y = 5.6
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(4.88, 4.88, 3.6, 28),
        new THREE.MeshStandardMaterial({ color: '#e8392e', roughness: 0.42 }),
      )
      collar.rotation.z = Math.PI / 2
      collar.position.set(13.8, 5.6, 0)
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.2, 1.4, 18),
        new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.85, roughness: 0.24 }),
      )
      cap.rotation.z = Math.PI / 2
      cap.position.set(16.9, 5.6, 0)
      g.add(base, endL, endR, cell, collar, cap)
      return { group: g, az: 24, el: 24, pad: 1.1, shadow: [40, 14, 0] }
    },
  },
  {
    key: 'tp4056-module',
    build: () => {
      const g = new THREE.Group()
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(24, 1.6, 17),
        new THREE.MeshStandardMaterial({ color: '#1d4f8c', roughness: 0.52 }),
      )
      pcb.position.y = 0.8
      const usb = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 3.0, 7.2),
        new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.84, roughness: 0.24 }),
      )
      usb.position.set(-10.0, 3.0, 0)
      const icMat = new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.44 })
      const ic1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 4.4), icMat)
      ic1.position.set(-1.2, 2.2, -0.5)
      const ic2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 3.2), icMat)
      ic2.position.set(4.5, 2.1, -3.2)
      const ic3 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.3, 3.4), icMat)
      ic3.position.set(4.5, 2.1, 3.2)
      const ledR = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.8, 1.2),
        new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.2 }),
      )
      ledR.position.set(-4.8, 2.0, -4.6)
      const ledB = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.8, 1.2),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.2 }),
      )
      ledB.position.set(-4.8, 2.0, 4.6)
      g.add(pcb, usb, ic1, ic2, ic3, ledR, ledB)
      return { group: g, az: 26, el: 34, pad: 1.12, shadow: [28, 20, 0] }
    },
  },
  {
    key: 'buck-boost-3v3',
    build: () => {
      const g = new THREE.Group()
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(22, 1.6, 13.5),
        new THREE.MeshStandardMaterial({ color: '#1b6b58', roughness: 0.5 }),
      )
      pcb.position.y = 0.8
      const inductor = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 4.0, 6.2),
        new THREE.MeshStandardMaterial({ color: '#38404d', metalness: 0.35, roughness: 0.48 }),
      )
      inductor.position.set(-1.8, 3.4, 0)
      const ic = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 1.3, 4.0),
        new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.44 }),
      )
      ic.position.set(4.2, 2.1, 0)
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.9, 1.2),
        new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.5 }),
      )
      led.position.set(7.6, 2.0, 0)
      g.add(pcb, inductor, ic, led)
      return { group: g, az: 26, el: 34, pad: 1.12, shadow: [26, 16, 0] }
    },
  },
  {
    key: 'slide-switch',
    build: () => {
      const g = new THREE.Group()
      const silver = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.84, roughness: 0.24 })
      const housing = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 6.8), silver)
      housing.position.y = 3.8
      const knob = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 4.2, 3.4),
        new THREE.MeshStandardMaterial({ color: '#232a36', roughness: 0.48 }),
      )
      knob.position.set(2.6, 8.0, 0)
      for (const x of [-4.4, 0, 4.4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.8, 1.6), silver)
        leg.position.set(x, 1.4, 0)
        g.add(leg)
      }
      g.add(housing, knob)
      return { group: g, az: 26, el: 28, pad: 1.16, shadow: [18, 10, 0] }
    },
  },
  // GENU-Flex IoT Lab 3D isometric thumbnails (5 items)
  { key: 'res-4k7', build: () => buildResistorThumb(['yellow', 'violet', 'red', 'gold']) },
  {
    key: 'mpu6050-module',
    build: () => {
      const g = new THREE.Group()
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(22, 1.6, 16.5),
        new THREE.MeshStandardMaterial({ color: '#1d4f8c', roughness: 0.48 }),
      )
      pcb.position.y = 1.6
      const ic = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.4, 5.6),
        new THREE.MeshStandardMaterial({ color: '#181c26', roughness: 0.42 }),
      )
      ic.position.set(0, 3.0, -1.0)
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.9, 1.2),
        new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.5 }),
      )
      led.position.set(-6.4, 2.8, 1.8)
      const header = new THREE.Mesh(
        new THREE.BoxGeometry(17.5, 1.8, 2.4),
        new THREE.MeshStandardMaterial({ color: '#1f2430', roughness: 0.55 }),
      )
      header.position.set(0, 2.8, 6.4)
      const gold = new THREE.MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.85, roughness: 0.22 })
      for (const x of [-6.8, -3.4, 0, 3.4, 6.8]) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.2, 8), gold)
        pin.position.set(x, 3.8, 6.4)
        g.add(pin)
      }
      g.add(pcb, ic, led, header)
      return { group: g, az: 28, el: 34, pad: 1.12, shadow: [26, 20, 0] }
    },
  },
  {
    key: 'as5600-module',
    build: () => {
      const g = new THREE.Group()
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(21, 1.6, 21),
        new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.44 }),
      )
      pcb.position.y = 1.6
      const ic = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 1.3, 6.0),
        new THREE.MeshStandardMaterial({ color: '#1a202c', roughness: 0.42 }),
      )
      ic.position.set(0, 2.9, -1.0)
      const magN = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 4.2, 2.2, 24, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#dc4a38', metalness: 0.35, roughness: 0.32 }),
      )
      magN.position.set(0, 6.4, -1.0)
      const magS = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 4.2, 2.2, 24, 1, false, Math.PI, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#2d70c4', metalness: 0.35, roughness: 0.32 }),
      )
      magS.position.set(0, 6.4, -1.0)
      const gold = new THREE.MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.85, roughness: 0.22 })
      for (const x of [-6.8, -3.4, 0, 3.4, 6.8]) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.0, 8), gold)
        pin.position.set(x, 3.6, 8.2)
        g.add(pin)
      }
      g.add(pcb, ic, magN, magS)
      return { group: g, az: 28, el: 34, pad: 1.12, shadow: [24, 24, 0] }
    },
  },
  {
    key: 'capacitor-100uf',
    build: () => {
      const g = new THREE.Group()
      const silver = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.85, roughness: 0.22 })
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 5.2, 8), silver)
      l1.position.set(-2.4, 2.6, 0)
      const l2 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 4.4, 8), silver)
      l2.position.set(2.4, 2.2, 0)
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(4.8, 4.8, 11.2, 24),
        new THREE.MeshStandardMaterial({ color: '#17253d', roughness: 0.38, metalness: 0.18 }),
      )
      body.position.y = 10.6
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(4.92, 4.92, 10.2, 12, 1, true, -0.4, 0.8),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.34, side: THREE.DoubleSide }),
      )
      stripe.position.y = 10.6
      const top = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.5, 24), silver)
      top.position.y = 16.3
      g.add(l1, l2, body, stripe, top)
      return { group: g, az: 26, el: 22, pad: 1.14, shadow: [14, 14, 0] }
    },
  },
  {
    key: 'capacitor-100nf',
    build: () => {
      const g = new THREE.Group()
      const silver = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.85, roughness: 0.22 })
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 6.4, 8), silver)
      l1.position.set(-2.4, 3.2, 0)
      const l2 = l1.clone()
      l2.position.x = 2.4
      const disc = new THREE.Mesh(
        new THREE.SphereGeometry(4.4, 20, 16),
        new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.34 }),
      )
      disc.scale.set(1.12, 1, 0.48)
      disc.position.y = 9.4
      g.add(l1, l2, disc)
      return { group: g, az: 24, el: 22, pad: 1.16, shadow: [12, 10, 0] }
    },
  },
]

interface ThumbnailStoreState {
  urls: Record<string, string>
  done: number
  total: number
  ready: boolean
  labUrls: Record<string, string>
  labDone: number
  labTotal: number
  labReady: boolean
  setUrl: (key: string, url: string, done: number, total: number) => void
  markReady: () => void
  setLabUrl: (key: string, url: string, done: number, total: number) => void
  markLabReady: () => void
}

export const useThumbnailStore = create<ThumbnailStoreState>((set) => ({
  urls: {},
  done: 0,
  total: ALL_THUMB_KEYS.length,
  ready: false,
  labUrls: {},
  labDone: 0,
  labTotal: LAB_THUMB_SPECS.length,
  labReady: false,
  setUrl(key, url, done, total) {
    set((state) => ({
      urls: { ...state.urls, [key]: url },
      done,
      total,
    }))
  },
  markReady() {
    set({ ready: true })
  },
  setLabUrl(key, url, done, total) {
    set((state) => ({
      labUrls: { ...state.labUrls, [key]: url },
      labDone: done,
      labTotal: total,
    }))
  },
  markLabReady() {
    set({ labReady: true })
  },
}))

let inflight: Promise<void> | null = null
let labInflight: Promise<void> | null = null

export function ensureLabThumbnails(stage?: BoardStage): Promise<void> {
  if (!isWebGL2Available()) return Promise.resolve()
  const st = useThumbnailStore.getState()
  if (st.labReady && Object.keys(st.labUrls).length >= LAB_THUMB_SPECS.length) {
    return Promise.resolve()
  }
  if (labInflight) return labInflight

  labInflight = (async () => {
    try {
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))])
      }

      const existing = useThumbnailStore.getState().labUrls
      const remaining = LAB_THUMB_SPECS.filter((s) => !existing[s.key])
      if (remaining.length === 0) {
        useThumbnailStore.getState().markLabReady()
        return
      }

      const alreadyCount = LAB_THUMB_SPECS.length - remaining.length
      const canUseStage =
        Boolean(stage?.renderer) &&
        !(stage as unknown as { _disposed?: boolean })?._disposed &&
        !stage!.renderer.getContext()?.isContextLost?.()

      await renderCustomThumbnails(remaining, {
        renderer: canUseStage ? stage!.renderer : null,
        environment: canUseStage ? stage!.scene.environment : null,
        onEach(key, url, done) {
          useThumbnailStore
            .getState()
            .setLabUrl(key, url, alreadyCount + done, LAB_THUMB_SPECS.length)
        },
      })

      if (Object.keys(useThumbnailStore.getState().labUrls).length >= LAB_THUMB_SPECS.length) {
        useThumbnailStore.getState().markLabReady()
      }
    } catch {
      // Retry via clean standalone offscreen renderer if BoardStage disposed mid-batch
      labInflight = null
      if (stage) {
        await ensureLabThumbnails()
      }
    } finally {
      if (!useThumbnailStore.getState().labReady) {
        labInflight = null
      }
    }
  })()

  return labInflight
}

export function ensureStageThumbnails(stage: BoardStage): Promise<void> {
  if (!isWebGL2Available()) return Promise.resolve()
  const st = useThumbnailStore.getState()
  if (st.ready && Object.keys(st.urls).length >= ALL_THUMB_KEYS.length) {
    return Promise.resolve()
  }
  if (inflight) return inflight

  inflight = (async () => {
    try {
      // Wait for Barlow font so silkscreen legends on 3D thumbnails (ESP32, OLED, Piano) render crisply
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))])
      }

      const targets: HTMLImageElement[] = STAGE_BUILTIN_THUMB_KEYS.map((key) => {
        const img = document.createElement('img')
        img.dataset.thumb = key
        const w = THUMB_WIDTHS[key] ?? 96
        Object.defineProperty(img, 'clientWidth', { value: w, configurable: true })
        Object.defineProperty(img, 'clientHeight', { value: 78, configurable: true })
        return img
      })

      await renderThumbnails(targets, {
        renderer: stage.renderer,
        environment: stage.scene.environment,
        board: stage.board,
        onEach(doneCount) {
          const el = targets[doneCount - 1]
          const key = el?.dataset.thumb
          const url = el?.dataset.url
          if (key && url) {
            useThumbnailStore.getState().setUrl(key, url, doneCount, ALL_THUMB_KEYS.length)
          }
        },
      })

      // Render SmartGrip + GENU-Flex custom 3D isometric inked thumbnails matching all other lesson cards
      await renderCustomThumbnails([buildSmartGripThumb(), buildGenuFlexThumb()], {
        renderer: stage.renderer,
        environment: stage.scene.environment,
        onEach(key, url, done) {
          useThumbnailStore
            .getState()
            .setUrl(key, url, STAGE_BUILTIN_THUMB_KEYS.length + done, ALL_THUMB_KEYS.length)
        },
      })
      useThumbnailStore.getState().markReady()
    } catch {
      // Fallback SVGs remain visible if WebGL readPixels is unavailable
      inflight = null
    }
  })()

  return inflight
}
