/**
 * Core type definitions for the ESP32 Learning Simulator
 * Component Registry, Circuit Graph, and Scene Composer types
 */

// ============================================================================
// 3D Vector & Transform Types
// ============================================================================

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Euler {
  x: number;
  y: number;
  z: number;
}

export interface Transform {
  position: Vector3;
  rotation: Euler;
  scale: Vector3;
}

// ============================================================================
// Component Terminal / Pin Types
// ============================================================================

export type PinDirection = 'input' | 'output' | 'bidirectional' | 'power' | 'ground';

export interface PinDefinition {
  id: string;
  label: string;
  direction: PinDirection;
  position: Vector3; // Relative to component origin
  metadata?: Record<string, unknown>;
}

export interface TerminalConnection {
  componentId: string;
  pinId: string;
}

// ============================================================================
// Component Definition Types
// ============================================================================

export type ComponentCategory =
  | 'microcontroller'
  | 'breadboard'
  | 'passive'
  | 'led'
  | 'sensor'
  | 'actuator'
  | 'display'
  | 'wireless'
  | 'power'
  | 'connector';

export interface ComponentModel {
  type: 'procedural' | 'gltf';
  path?: string; // For GLTF models
  generator?: string; // For procedural: name of generator function
  materials?: Record<string, MaterialDefinition>;
}

export interface MaterialDefinition {
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  metalness?: number;
  roughness?: number;
  transparent?: boolean;
  opacity?: number;
}

export interface ComponentDefinition {
  id: string; // Unique type ID: 'esp32-devkit', 'led-5mm', 'resistor-220', etc.
  name: string; // Human-readable: 'ESP32 DevKit', '5mm LED', '220Ω Resistor'
  category: ComponentCategory;
  description: string;
  pins: PinDefinition[];
  model: ComponentModel;
  boundingBox: {
    min: Vector3;
    max: Vector3;
  };
  defaultProperties?: Record<string, unknown>;
  tags: string[];
}

// ============================================================================
// Component Instance Types (placed in a scene)
// ============================================================================

export interface ComponentInstance {
  id: string; // Unique instance ID: 'esp32-1', 'led-3', etc.
  definitionId: string; // References ComponentDefinition.id
  transform: Transform;
  properties: Record<string, unknown>; // Instance-specific overrides
  simulationState?: Record<string, unknown>; // Runtime simulation data
}

// ============================================================================
// Wire / Connection Types
// ============================================================================

export interface WireSegment {
  from: TerminalConnection;
  to: TerminalConnection;
  color?: string;
  waypoints?: Vector3[]; // Optional intermediate points for routing
  style?: 'straight' | 'curved' | 'orthogonal';
}

export interface WireBundle {
  id: string;
  segments: WireSegment[];
  color: string;
  label?: string;
}

// ============================================================================
// Circuit Graph Types
// ============================================================================

export interface CircuitGraph {
  components: Map<string, ComponentInstance>;
  wires: WireBundle[];
  nets: NetDefinition[];
}

export interface NetDefinition {
  id: string;
  name: string; // e.g., 'GPIO18_NET', 'GND', '3V3'
  connections: TerminalConnection[];
  type: 'signal' | 'power' | 'ground' | 'communication';
  voltage?: number;
}

// ============================================================================
// Scene Definition Types
// ============================================================================

export interface SceneDefinition {
  id: string; // Lesson ID: 'blink', 'button', 'wifi', etc.
  name: string; // Human-readable: 'Flash two LEDs', 'Guard the fridge'
  description: string;
  components: ComponentInstance[];
  wires: WireBundle[];
  camera: CameraPreset;
  environment: EnvironmentPreset;
  annotations: SceneAnnotation[];
  simulationKind: string; // Maps to simulation.js kinds
}

export interface CameraPreset {
  position: Vector3;
  target: Vector3;
  zoom: number;
  isOrthographic: boolean;
}

export interface EnvironmentPreset {
  backgroundColor: string;
  groundPlane: boolean;
  gridSize?: number;
  gridColor?: string;
  lighting: LightingPreset;
}

export interface LightingPreset {
  ambient: { color: string; intensity: number };
  directional: { color: string; intensity: number; position: Vector3 }[];
}

export interface SceneAnnotation {
  id: string;
  targetComponentId?: string;
  targetPosition?: Vector3;
  label: string;
  description?: string;
  type: 'info' | 'pin' | 'component' | 'measurement';
}

// ============================================================================
// Simulation State Types (bridges to existing simulation.js)
// ============================================================================

export interface SimulationState {
  kind: string;
  running: boolean;
  elapsed: number;
  input: number;
  // Dynamic fields per lesson kind
  [key: string]: unknown;
}

export interface ComponentSimulationMapping {
  componentDefinitionId: string;
  simulationKind: string;
  stateMapping: (simState: SimulationState) => Record<string, unknown>;
  animationMapping?: (simState: SimulationState, deltaTime: number) => void;
}

// ============================================================================
// Registry Types
// ============================================================================

export interface ComponentRegistry {
  definitions: Map<string, ComponentDefinition>;
  get(id: string): ComponentDefinition | undefined;
  getByCategory(category: ComponentCategory): ComponentDefinition[];
  register(def: ComponentDefinition): void;
  unregister(id: string): void;
}

export interface SceneRegistry {
  scenes: Map<string, SceneDefinition>;
  get(id: string): SceneDefinition | undefined;
  register(scene: SceneDefinition): void;
}

// ============================================================================
// Schematic Generation Types
// ============================================================================

export interface SchematicSymbol {
  type: 'component' | 'wire' | 'junction' | 'label' | 'net';
  componentId?: string;
  definitionId?: string;
  position: Vector2;
  rotation: number;
  pins: SchematicPin[];
  boundingBox: { min: Vector2; max: Vector2 };
}

export interface SchematicPin {
  id: string;
  label: string;
  position: Vector2; // Relative to symbol origin
  direction: 'left' | 'right' | 'top' | 'bottom';
  netId?: string;
}

export interface SchematicWire {
  id: string;
  from: { symbolId: string; pinId: string };
  to: { symbolId: string; pinId: string };
  path: Vector2[];
  netId: string;
}

export interface SchematicLayout {
  symbols: SchematicSymbol[];
  wires: SchematicWire[];
  bounds: { min: Vector2; max: Vector2 };
}

export interface Vector2 {
  x: number;
  y: number;
}

// ============================================================================
// Pinout Table Types
// ============================================================================

export interface PinoutRow {
  pin: string; // e.g., 'GPIO 2', 'GND', '3V3'
  connectsTo: string; // e.g., 'Resistor → LED (+)'
  function: string; // e.g., 'Drives the blue LED on the board'
  componentInstanceId?: string;
  componentPinId?: string;
}

// ============================================================================
// Code Editor Types
// ============================================================================

export interface EditableLiteral {
  id: string;
  line: number;
  column: number;
  value: string; // Current value as string
  type: 'number' | 'string' | 'boolean';
  min?: number;
  max?: number;
  step?: number;
  unit?: string; // e.g., 'ms', 'Hz', 'cm'
  description?: string;
}

export interface SketchMetadata {
  language: 'cpp' | 'c';
  editableLiterals: EditableLiteral[];
  serialPatterns: SerialPattern[];
}

export interface SerialPattern {
  pattern: RegExp;
  generator: (simState: SimulationState, elapsed: number) => string[];
}

// ============================================================================
// Serial Monitor Types
// ============================================================================

export interface SerialMessage {
  timestamp: number;
  type: 'output' | 'input' | 'system';
  content: string;
  level?: 'info' | 'warn' | 'error';
}

export interface SerialMonitorState {
  messages: SerialMessage[];
  isRunning: boolean;
  baudRate: number;
  filter?: string;
}

// ============================================================================
// Store Types (Zustand)
// ============================================================================

export interface AppStore {
  // Lesson state
  activeLessonId: string;
  completedLessons: string[];
  lessonProgress: Record<string, number>;

  // 3D View state
  camera: {
    position: Vector3;
    target: Vector3;
    zoom: number;
    isOrthographic: boolean;
  };
  selectedComponentId: string | null;
  hoveredComponentId: string | null;

  // UI state
  activeTab: 'overview' | 'pinout' | 'example' | 'specifications';
  sidebarOpen: boolean;
  componentsPanelOpen: boolean;

  // Simulation state
  simulationRunning: boolean;
  simulationElapsed: number;
  simulationInput: number;
  simulationState: SimulationState | null;

  // Code editor state
  sketchCode: string;
  editableLiterals: EditableLiteral[];
  serialMonitor: SerialMonitorState;

  // Actions
  setActiveLesson: (id: string) => void;
  toggleLessonComplete: (id: string) => void;
  setCamera: (camera: Partial<AppStore['camera']>) => void;
  setSelectedComponent: (id: string | null) => void;
  setHoveredComponent: (id: string | null) => void;
  setActiveTab: (tab: AppStore['activeTab']) => void;
  toggleSidebar: () => void;
  toggleComponentsPanel: () => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  setSimulationInput: (value: number) => void;
  updateSimulationState: (state: SimulationState) => void;
  setSketchCode: (code: string) => void;
  updateEditableLiteral: (id: string, value: string) => void;
  addSerialMessage: (msg: SerialMessage) => void;
  clearSerialMessages: () => void;
  setSerialRunning: (running: boolean) => void;
}