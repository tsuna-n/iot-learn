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
import {
  LabAo3400MosfetModel,
  LabBattery18650Model,
  LabBuckBoost3v3Model,
  LabCoinVibeMotorModel,
  LabEsp32C3Model,
  LabFsrSensorModel,
  LabRgbLedCaModel,
  LabSchottky1n5819Model,
  LabSlideSwitchModel,
  LabTactileButtonModel,
  LabTp4056Model,
} from './SmartGripLabModels.tsx'
import {
  LabAs5600Model,
  LabCapacitor100nFModel,
  LabCapacitor100uFModel,
  LabEmergencySwitchModel,
  LabHallDetentModel,
  LabI2cHubModel,
  LabLipoBatteryModel,
  LabMpu6050Model,
  LabVbatDividerModel,
} from './GenuFlexLabModels.tsx'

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
    case 'esp32-c3-super-mini':
      return <LabEsp32C3Model {...props} />
    case 'fsr-sensor':
      return <LabFsrSensorModel {...props} />
    case 'rgb-led-ca':
      return <LabRgbLedCaModel {...props} />
    case 'ao3400-mosfet':
      return <LabAo3400MosfetModel {...props} />
    case 'schottky-1n5819':
      return <LabSchottky1n5819Model {...props} />
    case 'coin-vibe-motor':
      return <LabCoinVibeMotorModel {...props} />
    case 'tactile-button':
      return <LabTactileButtonModel {...props} />
    case 'battery-18650':
      return <LabBattery18650Model {...props} />
    case 'tp4056-module':
      return <LabTp4056Model {...props} />
    case 'buck-boost-3v3':
      return <LabBuckBoost3v3Model {...props} />
    case 'slide-switch':
      return <LabSlideSwitchModel {...props} />
    case 'mpu6050-module':
      return <LabMpu6050Model {...props} />
    case 'as5600-module':
      return <LabAs5600Model {...props} />
    case 'capacitor-100uf':
      return <LabCapacitor100uFModel {...props} />
    case 'capacitor-100nf':
      return <LabCapacitor100nFModel {...props} />
    case 'lipo-battery-3v7':
      return <LabLipoBatteryModel {...props} />
    case 'vbat-divider-module':
      return <LabVbatDividerModel {...props} />
    case 'emergency-release-switch':
      return <LabEmergencySwitchModel {...props} />
    case 'hall-detent-sensor':
      return <LabHallDetentModel {...props} />
    case 'i2c-hub-4ch':
      return <LabI2cHubModel {...props} />
    default:
      return (
        <mesh position={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.6, 0.5, 0.6]} />
          <meshStandardMaterial color="#8892a0" roughness={0.65} />
        </mesh>
      )
  }
}
