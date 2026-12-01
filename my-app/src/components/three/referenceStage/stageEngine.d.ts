import type * as THREE from 'three'

export interface StagePartInfo {
  name: string
  desc: string
  key?: string
  lift?: boolean
  big?: boolean
}

export interface StagePickResult {
  group: THREE.Object3D
  info: StagePartInfo
  point: THREE.Vector3
  object: THREE.Object3D
  id: string | null
}

export interface StageSelectPayload {
  id: string | null
  info: StagePartInfo
  group: THREE.Object3D
}

export interface StageHooks {
  toStage: (clientX: number, clientY: number) => { x: number; y: number }
  onFrame?: (stage: BoardStage) => void
  onHover?: (info: StagePartInfo | null, pointer: { x: number; y: number } | null) => void
  onPick?: (pick: StagePickResult | null) => void
  onSelect?: (sel: StageSelectPayload | null) => void
  onParam?: (key: string, value: unknown, meta?: { fromSim?: boolean }) => void
  onInput?: (name: string, pressed: boolean) => void
  onZoom?: () => void
  onPan?: () => void
  sound?: () => boolean
  blockers?: () => Array<{ x0: number; y0: number; x1: number; y1: number; poly?: Array<[number, number]> }>
}

export interface StageControls {
  view: {
    target: THREE.Vector3
    azimuth: number
    elevation: number
    zoom: number
  }
  fit: number
  turn: (dir: -1 | 1, baseAz?: number) => Promise<void>
  zoomBy: (factor: number) => void
  jumpTo: (view: { target?: [number, number, number]; azimuth?: number; elevation?: number; zoom?: number }) => void
  animateTo: (
    view: { target?: [number, number, number] | THREE.Vector3; azimuth?: number; elevation?: number; zoom?: number },
    opts?: { duration?: number },
  ) => Promise<void>
}

export declare class BoardStage {
  canvas: HTMLCanvasElement
  el: HTMLElement
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.OrthographicCamera
  board: THREE.Group
  boardAnchors: Record<string, THREE.Object3D>
  leds: Record<string, THREE.MeshStandardMaterial>
  parts: Map<string, { group: THREE.Group; spec: Record<string, unknown> }>
  controls: StageControls
  view: StageControls['view']
  size: { w: number; h: number; cx: number; cy: number }
  dirty: boolean
  shadowDirty: boolean
  autoRotate: boolean
  lessonId: string
  values: Record<string, unknown>
  inputs: Record<string, boolean>
  selection: { id: string | null; group: THREE.Object3D } | null
  readoutState: { text: string; active?: boolean } | null

  constructor(canvas: HTMLCanvasElement, el: HTMLElement, hooks?: StageHooks)
  resize(w: number, h: number, cx: number, cy: number, dpr: number, fit?: number, frame?: { w: number; h: number } | null): void
  setLesson(lessonRefId: string, opts?: { instant?: boolean; values?: Record<string, unknown> }): Promise<void>
  updateParams(values: Record<string, unknown>): void
  runSketch(
    sim: string,
    opts: {
      out: (line: string) => void
      trace: (info: { text: string; nth: number } | null) => void
    },
  ): Promise<boolean>
  stopSim(): void
  resetView(duration?: number): Promise<void>
  homeView(lessonId?: string, opts?: { own?: boolean }): { target: [number, number, number]; azimuth: number; elevation: number; zoom: number }
  isHome(): boolean
  headingHome(): boolean
  anchor(name: string): THREE.Object3D | null
  project(obj: THREE.Object3D): [number, number]
  projectPoint(point: THREE.Vector3): [number, number]
  select(target: string | THREE.Object3D | null): void
  selectionScreen(near?: { x: number; y: number } | null): [number, number] | null
  focusAnchor(name: string): Promise<void> | null
  focusGroup(group: THREE.Object3D): Promise<void>
  setGrid(visible: boolean): void
  setReducedMotion(reduced: boolean): void
  relabel(): void
  render(): void
  dispose(): void
}

export declare function renderThumbnails(
  elements: Iterable<HTMLImageElement>,
  opts?: {
    renderer: THREE.WebGLRenderer
    environment: THREE.Texture | null
    board?: THREE.Group
    onEach?: (completed: number, total: number) => void
  },
): Promise<void>

export interface CustomThumbSpec {
  key: string
  width?: number
  height?: number
  build: () => {
    group: THREE.Object3D
    az?: number
    el?: number
    pad?: number
    shadow?: [number, number, number]
    dispose?: () => void
  }
}

export declare function renderCustomThumbnails(
  specs: CustomThumbSpec[],
  opts?: {
    renderer?: THREE.WebGLRenderer | null
    environment?: THREE.Texture | null
    onEach?: (key: string, url: string, done: number, total: number) => void
  },
): Promise<Record<string, string>>

export declare function createEsp32Board(renderer?: THREE.WebGLRenderer): {
  root: THREE.Group
  anchors: Record<string, THREE.Object3D>
  leds: Record<string, THREE.MeshStandardMaterial>
}

export declare function createBreadboard(): THREE.Group
export declare function createLed(color?: string, opts?: { height?: number }): THREE.Group
export declare function setLedColor(ledGroup: THREE.Group, color: string): void
export declare function createResistor(
  bands?: [string, string, string, string],
  span?: number,
  opts?: { lift?: number; name?: string },
): THREE.Group
export declare function createBuzzer(): THREE.Group
export declare function createPotentiometer(): THREE.Group
export declare function createUltrasonic(opts?: { withLabel?: boolean }): THREE.Group
export declare function createServo(): THREE.Group
export declare function setServoAngle(servoGroup: THREE.Group, angleDeg: number): void
export declare function createOled(opts?: { big?: boolean }): THREE.Group
export declare function drawOledDistance(oledGroup: THREE.Group, cm: number | null, maxCm?: number): void
export declare function createLcdModule(): THREE.Group
export declare function drawLcdText(lcdGroup: THREE.Group, line1?: string, line2?: string, lit?: boolean): void
export declare function createNeoPixelRing(): THREE.Group
export declare function setNeoPixel(ringGroup: THREE.Group, index: number, color: THREE.Color | string | null, brightness?: number): void
export declare function createDcMotor(): THREE.Group
export declare function createHBridge(): THREE.Group
export declare function createRelay(): THREE.Group
export declare function setRelayState(relayGroup: THREE.Group, active: boolean): void
export declare function createLdr(): THREE.Group
export declare function createKeypad(): THREE.Group
export declare function createSolarPanel(): THREE.Group
export declare function setSolarAngle(panelGroup: THREE.Group, angleDeg: number): void
export declare function setSolarLight(panelGroup: THREE.Group, left: number, right: number, glow: number): void
export declare function createStepperArm(): THREE.Group
export declare function createStepperDriver(): THREE.Group
export declare function createNemaStepper(): THREE.Group
export declare function createWaterPump(): THREE.Group
export declare function setWaterPumpLamp(pumpGroup: THREE.Group, active: boolean): void
export declare function createWaterTank(): THREE.Group
export declare function setWaterTankLevel(tankGroup: THREE.Group, level: number): void
export declare function createFridge(): THREE.Group
export declare function setFridgeDoorAngle(fridgeGroup: THREE.Group, angleDeg: number): void
export declare function createTouchPiano(): THREE.Group
export declare function createPhone(): THREE.Group
export declare function drawPhoneScreen(
  phoneGroup: THREE.Group,
  state: { mode?: string; online?: boolean; lit?: boolean; name?: string; lines?: Array<[string, boolean]> },
): void
export declare function createMoodLamp(): THREE.Group
export declare function setMoodLampRgb(lampGroup: THREE.Group, r: number, g: number, b: number): void
export declare function createTableLamp(): THREE.Group
export declare function createTrafficLight(): THREE.Group
export declare function createRadar(): THREE.Group
export declare function createSafeBox(): THREE.Group
export declare function createLaserModule(): THREE.Group
export declare function setLaserLength(laserGroup: THREE.Group, lenMm: number): void
export declare function createLaserReceiver(): THREE.Group
export declare function setLaserReceiverLit(receiverGroup: THREE.Group, lit: boolean): void
export declare function createButtonPad(): THREE.Group
export declare function createObstacleCar(): THREE.Group
export declare function createObstacleProp(kind?: 'car' | 'box' | 'ball' | 'wall'): THREE.Group
export declare function disposeObject3D(obj: THREE.Object3D): void

export declare const LESSON_VIEWS: Record<string, { target: [number, number, number]; zoom: number; frame?: [number, number, number, number] }>
export declare const THUMB_BUILDERS: Record<string, unknown>
