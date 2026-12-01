/**
 * Reactive 3D Thumbnail Store for both the 20 Lessons Carousel AND the 27-item IoT Lab Catalog.
 * Renders crisp isometric 3D inked PNG thumbnails of every Lesson & Lab IoT hardware model
 * using the exact procedural builders and InkOutlineComposer from stageEngine.js.
 */

import * as THREE from 'three'
import { create } from 'zustand'
import { THUMB_WIDTHS } from '../../../data/referenceConstants.ts'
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

const ALL_THUMB_KEYS = Object.keys(THUMB_WIDTHS)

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

      const targets: HTMLImageElement[] = ALL_THUMB_KEYS.map((key) => {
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
        onEach(doneCount, totalCount) {
          const el = targets[doneCount - 1]
          const key = el?.dataset.thumb
          const url = el?.dataset.url
          if (key && url) {
            useThumbnailStore.getState().setUrl(key, url, doneCount, totalCount)
          }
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
