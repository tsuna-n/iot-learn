/**
 * Component3D — Master 3D Hardware Component Dispatcher for Free IoT Lab & Scene3D
 * Every IoT hardware component renders the exact procedural 3D model from the Lessons
 * (src/components/three/referenceStage/stageEngine.js) via LessonHardwareModels.tsx.
 */

import {
  LessonBreadboardModel,
  LessonBuzzerModel,
  LessonDcMotorModel,
  LessonEsp32Model,
  LessonHBridgeModel,
  LessonIrSensorModel,
  LessonKeypadModel,
  LessonLcdModel,
  LessonLdrModel,
  LessonLedModel,
  type LessonModelProps,
  LessonNeoPixelRingModel,
  LessonObstacleModel,
  LessonOledModel,
  LessonPhoneModel,
  LessonPlantPotModel,
  LessonPotentiometerModel,
  LessonReedSwitchModel,
  LessonRelayModel,
  LessonResistorModel,
  LessonRgbLedModel,
  LessonRobotArmModel,
  LessonServoModel,
  LessonSolarPanelModel,
  LessonStepperModel,
  LessonTouchPadModel,
  LessonUltrasonicModel,
  LessonWaterPumpModel,
} from './LessonHardwareModels.tsx'

export type ModelRenderProps = LessonModelProps

export function Component3D(props: ModelRenderProps) {
  switch (props.instance.definitionId) {
    case 'esp32':
      return <LessonEsp32Model {...props} />
    case 'breadboard':
      return <LessonBreadboardModel {...props} />
    case 'led':
      return <LessonLedModel {...props} />
    case 'rgb-led':
      return <LessonRgbLedModel {...props} />
    case 'resistor':
      return <LessonResistorModel {...props} />
    case 'potentiometer':
      return <LessonPotentiometerModel {...props} />
    case 'ldr':
      return <LessonLdrModel {...props} />
    case 'ultrasonic':
      return <LessonUltrasonicModel {...props} />
    case 'oled':
      return <LessonOledModel {...props} />
    case 'lcd':
      return <LessonLcdModel {...props} />
    case 'servo':
      return <LessonServoModel {...props} />
    case 'stepper':
      return <LessonStepperModel {...props} />
    case 'dc-motor':
      return <LessonDcMotorModel {...props} />
    case 'h-bridge':
      return <LessonHBridgeModel {...props} />
    case 'ir-sensor':
      return <LessonIrSensorModel {...props} />
    case 'relay':
      return <LessonRelayModel {...props} />
    case 'water-pump':
      return <LessonWaterPumpModel {...props} />
    case 'keypad':
      return <LessonKeypadModel {...props} />
    case 'solar-panel':
      return <LessonSolarPanelModel {...props} />
    case 'buzzer':
      return <LessonBuzzerModel {...props} />
    case 'reed-switch':
      return <LessonReedSwitchModel {...props} />
    case 'neopixel-ring':
      return <LessonNeoPixelRingModel {...props} />
    case 'touch-pad':
      return <LessonTouchPadModel {...props} />
    case 'phone':
      return <LessonPhoneModel {...props} />
    case 'robot-arm':
      return <LessonRobotArmModel {...props} />
    case 'plant-pot':
      return <LessonPlantPotModel {...props} />
    case 'obstacle':
      return <LessonObstacleModel {...props} />
    default:
      return (
        <mesh position={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.6, 0.5, 0.6]} />
          <meshStandardMaterial color="#8892a0" roughness={0.65} />
        </mesh>
      )
  }
}
