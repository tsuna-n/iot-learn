const servo = `void setServo(int pin, int angle) {
  int pulse = map(constrain(angle, 0, 180), 0, 180, 1000, 2000);
  ledcWrite(pin, pulse * 16384UL / 20000);
}`

const sonar = `const int TRIG = 26, ECHO = 27;

float distanceCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 30000);
  return us ? us / 58.0f : -1.0f;
}`

export const lessons = [
  {
    id: 'meet-esp32', title: 'Meet the ESP32', category: 'Getting started', simulation: 'board',
    summary: 'Tour the chip, the USB connector and the GPIO headers. Then send your first message to the Serial Monitor.',
    goal: 'Run the sketch and watch for a serial heartbeat every second.',
    parts: ['ESP32 Dev Module (classic ESP32)', 'USB data cable'],
    wiring: ['Connect the USB data cable to your computer.', 'Select ESP32 Dev Module and the board’s serial port. Set the Serial Monitor to 115200 baud.'],
    sketch: `void setup() {
  Serial.begin(115200);
  Serial.println("Hello from ESP32!");
}

void loop() {
  Serial.printf("Uptime: %lu ms\\n", millis());
  delay(1000);
}`,
  },
  {
    id: 'flash-two-leds', title: 'Flash two LEDs', category: 'Digital outputs', simulation: 'blink',
    summary: 'Build an alternating signal with two LEDs and learn how a digital output controls current.',
    goal: 'Run the sketch. Only one LED should be on at any time.',
    parts: ['2 LEDs', '2 × 330 Ω resistors', 'Breadboard', 'Jumper wires'],
    wiring: ['GPIO18 → 330 Ω → red LED anode.', 'GPIO19 → 330 Ω → green LED anode.', 'Connect each LED cathode to GND.'],
    sketch: `const int RED = 18;
const int GREEN = 19;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(GREEN, OUTPUT);
}

void loop() {
  digitalWrite(RED, HIGH);
  digitalWrite(GREEN, LOW);
  delay(500);
  digitalWrite(RED, LOW);
  digitalWrite(GREEN, HIGH);
  delay(500);
}`,
  },
  {
    id: 'fridge-alarm', title: 'Fridge door alarm', category: 'Digital inputs', simulation: 'switch', initialInput: 0, inputLabel: 'Door open',
    summary: 'A magnet and a reed switch tell the board when a door opens. An internal pull-up holds the input steady when the switch is open.',
    goal: 'Open and close the simulated door. Explain why an open switch reads HIGH.',
    parts: ['Normally open reed switch', 'Magnet', 'LED', '330 Ω resistor'],
    wiring: ['Connect the reed switch between GPIO23 and GND. The nearby magnet closes it when the door shuts.', 'GPIO18 → 330 Ω → LED anode. LED cathode → GND.'],
    sketch: `const int DOOR = 23, ALERT = 18;

void setup() {
  pinMode(DOOR, INPUT_PULLUP);
  pinMode(ALERT, OUTPUT);
}

void loop() {
  digitalWrite(ALERT, digitalRead(DOOR));
  delay(20);
}`,
  },
  {
    id: 'wifi-switch', title: 'Control an LED over Wi-Fi', category: 'Wireless', simulation: 'wifi', initialInput: 0, inputLabel: 'Remote LED',
    summary: 'Let the ESP32 create a local Wi-Fi network. A tiny web page flips an LED without a cable to the controller.',
    goal: 'Run the lab and use the remote switch. On hardware, join ESP32-Lab and visit the printed address.',
    parts: ['ESP32 board', 'LED', '330 Ω resistor', 'Wi-Fi device'],
    wiring: ['GPIO18 → 330 Ω → LED anode. LED cathode → GND.', 'The demo creates an isolated access point. Change the example passphrase on hardware.'],
    sketch: `#include <WiFi.h>
#include <WebServer.h>

const int LED = 18;
WebServer server(80);

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  WiFi.softAP("ESP32-Lab", "change-me-1234");
  Serial.println(WiFi.softAPIP());
  server.on("/", HTTP_GET, [] {
    server.send(200, "text/html",
      "<form action='/toggle' method='post'><button>Toggle LED</button></form>");
  });
  server.on("/toggle", HTTP_POST, [] {
    digitalWrite(LED, !digitalRead(LED));
    server.sendHeader("Location", "/");
    server.send(303, "text/plain", "");
  });
  server.begin();
}

void loop() {
  server.handleClient();
}`,
  },
  {
    id: 'piezo-siren', title: 'Sweep a piezo siren', category: 'Pulse and sound', simulation: 'buzzer', initialInput: 45, inputLabel: 'Pitch',
    summary: 'Switching a passive piezo quickly makes a tone. Raising the rate makes the pitch climb.',
    goal: 'Compare low and high pitch, then change the sweep increments in the hardware sketch.',
    parts: ['Passive piezo disc', '220 Ω resistor'],
    wiring: ['GPIO25 → 220 Ω → low-current piezo disc → GND.', 'Use a suitable transistor driver for a buzzer module that draws more current than a GPIO can supply.'],
    sketch: `const int PIEZO = 25;

void setup() {
  pinMode(PIEZO, OUTPUT);
}

void loop() {
  for (int hz = 400; hz <= 1600; hz += 20) {
    tone(PIEZO, hz);
    delay(18);
  }
  noTone(PIEZO);
  delay(300);
}`,
  },
  {
    id: 'touch-piano', title: 'Build a touch piano', category: 'Capacitive inputs', simulation: 'touch', initialInput: 0, inputLabel: 'Touch key',
    summary: 'Four copper pads change capacitance under your fingertip. The board reads each pad and plays a note.',
    goal: 'Play several keys, then compare touchRead readings on your own board to choose a threshold.',
    parts: ['4 copper pads', 'Passive piezo disc', '220 Ω resistor'],
    wiring: ['Connect separate pads to GPIO4, GPIO13, GPIO14 and GPIO32.', 'GPIO25 → 220 Ω → passive piezo → GND. Keep the pad leads short.'],
    sketch: `const int keys[] = {4, 13, 14, 32};
const int pitch[] = {262, 294, 330, 349};
const int PIEZO = 25;

void setup() {
  pinMode(PIEZO, OUTPUT);
}

void loop() {
  int note = -1;
  for (int i = 0; i < 4; ++i) {
    if (touchRead(keys[i]) < 30) {
      note = i;
      break;
    }
  }
  if (note >= 0) tone(PIEZO, pitch[note]);
  else noTone(PIEZO);
  delay(25);
}`,
  },
  {
    id: 'led-ring-gauge', title: 'Fill an LED ring', category: 'Analog inputs', simulation: 'ring', initialInput: 50, inputLabel: 'Potentiometer',
    summary: 'Turn a knob to change an analog reading, then map that reading to a count of illuminated pixels.',
    goal: 'Sweep the potentiometer from minimum to maximum and watch the ring fill.',
    parts: ['10 kΩ potentiometer', '12-pixel WS2812 ring', '5 V supply and 74AHCT125 level shifter'],
    wiring: ['Potentiometer outer terminals → 3V3 and GND. Wiper → GPIO34.', 'GPIO18 → non-inverting 3.3 V-to-5 V logic shifter → ring data in. Power the ring from 5 V and join all grounds.'],
    sketch: `#include <esp32-hal-rmt.h>

const int POT = 34;
const int DATA = 18;
const int PIXELS = 12;
rmt_data_t frame[PIXELS * 24];
bool ready;

void setup() {
  analogReadResolution(12);
  // One tick is 0.1 microseconds. Send all pixels in one frame.
  ready = rmtInit(DATA, RMT_TX_MODE, RMT_MEM_NUM_BLOCKS_1, 10000000);
}

void loop() {
  if (!ready) { delay(1000); return; }
  int lit = map(analogRead(POT), 0, 3900, 0, PIXELS);
  int i = 0;
  for (int pixel = 0; pixel < PIXELS; ++pixel) {
    const int grb[] = {22, 12, 4};
    for (int channel : grb) {
      for (int bit = 7; bit >= 0; --bit) {
        bool one = pixel < lit && (channel & (1 << bit));
        frame[i].level0 = 1;
        frame[i].duration0 = one ? 8 : 4;
        frame[i].level1 = 0;
        frame[i++].duration1 = one ? 4 : 8;
      }
    }
  }
  rmtWrite(DATA, frame, PIXELS * 24, 50);
  delay(80);
}`,
  },
  {
    id: 'rgb-mood-lamp', title: 'Mix an RGB mood lamp', category: 'Pulse and sound', simulation: 'rgb', initialInput: 40, inputLabel: 'Color blend',
    summary: 'Three PWM outputs change the brightness of three LED channels. The diffuser mixes them into one color.',
    goal: 'Move through the color blend and identify which channels contribute to each shade.',
    parts: ['Common-cathode RGB LED', '3 × 330 Ω resistors', '10 kΩ potentiometer'],
    wiring: ['Connect the red, green, and blue anodes via their own resistors to GPIO18, GPIO19 and GPIO21. Common cathode → GND.', 'Potentiometer outer terminals → 3V3 and GND. Wiper → GPIO34.'],
    sketch: `const int R = 18, G = 19, B = 21;

void setup() {
  ledcAttach(R, 5000, 8);
  ledcAttach(G, 5000, 8);
  ledcAttach(B, 5000, 8);
}

void loop() {
  int color = analogRead(34) / 16;
  ledcWrite(R, color);
  ledcWrite(G, 64);
  ledcWrite(B, 255 - color);
  delay(30);
}`,
  },
  {
    id: 'night-light', title: 'Make a night light', category: 'Analog inputs', simulation: 'light', initialInput: 80, inputLabel: 'Room light',
    summary: 'A photoresistor and a fixed resistor produce a voltage the board can measure. The LED turns on below a brightness threshold.',
    goal: 'Dim the room and find the point where the LED turns on.',
    parts: ['Photoresistor', '10 kΩ resistor', 'LED', '330 Ω resistor'],
    wiring: ['Make a divider: 3V3 → photoresistor → GPIO34 junction → 10 kΩ resistor → GND.', 'GPIO18 → 330 Ω → LED anode. LED cathode → GND.'],
    sketch: `const int LDR = 34, LED = 18;
const int DARK = 1500;

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
}

void loop() {
  int light = analogRead(LDR);
  digitalWrite(LED, light < DARK);
  Serial.println(light);
  delay(100);
}`,
  },
  {
    id: 'distance-meter', title: 'Measure distance', category: 'Sensors', simulation: 'distance', initialInput: 55, inputLabel: 'Obstacle distance',
    summary: 'Measure how long an ultrasonic pulse takes to make a round trip and convert the timing to distance.',
    goal: 'Move the obstacle closer and compare distance readings. An echo timeout is not a zero distance.',
    parts: ['3.3 V-compatible ultrasonic module', 'Jumper wires'],
    wiring: ['GPIO26 → TRIG and GPIO27 ← ECHO. Connect module power and ground according to its datasheet.', 'Do not feed a 5 V ECHO signal directly into the ESP32. Use a suitable divider or level shifter if needed.'],
    sketch: `${sonar}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void loop() {
  float cm = distanceCm();
  if (cm < 0) Serial.println("No echo");
  else Serial.printf("%.1f cm\\n", cm);
  delay(100);
}`,
  },
  {
    id: 'motor-wheel', title: 'Drive a motor wheel', category: 'Motion', simulation: 'motor', initialInput: 65, inputLabel: 'Throttle',
    summary: 'An H-bridge supplies the current a motor needs. PWM changes its speed without powering it from a GPIO.',
    goal: 'Increase the throttle and compare the wheel speed.',
    parts: ['Small DC motor', '3.3 V-compatible H-bridge board', 'Potentiometer', 'Motor supply'],
    wiring: ['GPIO18 → bridge PWM input. GPIO19 → direction input A. GPIO21 → direction input B.', 'GPIO34 reads a potentiometer wired between 3V3 and GND.', 'Connect the motor to the H-bridge outputs. Use a suitable motor supply and common ground. Follow the driver’s enable and standby wiring.'],
    sketch: `const int PWM = 18, A = 19, B = 21;

void setup() {
  pinMode(A, OUTPUT);
  pinMode(B, OUTPUT);
  digitalWrite(A, HIGH);
  digitalWrite(B, LOW);
  ledcAttach(PWM, 2000, 8);
}

void loop() {
  ledcWrite(PWM, analogRead(34) / 16);
  delay(30);
}`,
  },
  {
    id: 'beam-barrier', title: 'Build a beam barrier', category: 'Motion', simulation: 'gate', initialInput: 0, inputLabel: 'Beam blocked',
    summary: 'A break-beam detector raises a miniature barrier when an object interrupts its light beam.',
    goal: 'Interrupt the beam to raise the gate, then clear it to lower the gate.',
    parts: ['Low-voltage IR break-beam sensor', 'Micro servo', 'Servo supply'],
    wiring: ['Connect a receiver with a 3.3 V-safe, active-low blocked output to GPIO23.', 'GPIO18 → servo signal. Power the servo externally and connect the grounds together. Use an IR LED module, not a laser.'],
    sketch: `${servo}

void setup() {
  pinMode(23, INPUT_PULLUP);
  ledcAttach(18, 50, 14);
}

void loop() {
  setServo(18, digitalRead(23) == LOW ? 90 : 0);
  delay(40);
}`,
  },
  {
    id: 'bluetooth-switch', title: 'Talk over Bluetooth', category: 'Wireless', simulation: 'bluetooth', initialInput: 0, inputLabel: 'Remote LED',
    summary: 'Send a character from a paired terminal to control an LED without a Wi-Fi network.',
    goal: 'With a connected terminal, send 1 and 0 and watch the output change.',
    parts: ['Classic ESP32 board with Bluetooth SPP', 'Bluetooth SPP terminal', 'LED and 330 Ω resistor'],
    wiring: ['GPIO18 → 330 Ω → LED anode. LED cathode → GND.', 'Pair a terminal that supports Bluetooth Classic SPP. The sample does not target ESP32-C3/S3 or BLE-only terminals.'],
    sketch: `#include <BluetoothSerial.h>

BluetoothSerial terminal;

void setup() {
  pinMode(18, OUTPUT);
  terminal.begin("ESP32-Lab");
}

void loop() {
  if (terminal.available()) {
    int command = terminal.read();
    if (command == '1') digitalWrite(18, HIGH);
    if (command == '0') digitalWrite(18, LOW);
  }
  delay(10);
}`,
  },
  {
    id: 'espnow-pair', title: 'Send board-to-board messages', category: 'Wireless', simulation: 'espnow', initialInput: 0, inputLabel: 'Send packet',
    summary: 'Two nearby ESP32 boards can exchange small messages over ESP-NOW without connecting to an access point.',
    goal: 'Send a packet. Inspect the simulated receiver status, or count packets in the Serial Monitor on the second board.',
    parts: ['2 ESP32 boards', '2 USB data cables'],
    wiring: ['No GPIO wiring is needed. Upload the same sketch to both boards and open each Serial Monitor.', 'This example broadcasts demo bytes without encryption. Do not send private data using this sample.'],
    sketch: `#include <WiFi.h>
#include <esp_now.h>
#include <atomic>

const uint8_t broadcast[] = {255, 255, 255, 255, 255, 255};
std::atomic<bool> received{false};

void receive(const esp_now_recv_info_t *, const uint8_t *, int size) {
  if (size == 1) received.store(true);
}

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  if (esp_now_init() != ESP_OK) return;
  esp_now_register_recv_cb(receive);
  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, broadcast, sizeof(broadcast));
  peer.ifidx = WIFI_IF_STA;
  esp_now_add_peer(&peer);
}

void loop() {
  const uint8_t ping = 1;
  esp_now_send(broadcast, &ping, sizeof(ping));
  if (received.exchange(false)) Serial.println("Packet received");
  delay(750);
}`,
  },
  {
    id: 'parking-bay', title: 'Show parking availability', category: 'Sensors', simulation: 'parking', initialInput: 76, inputLabel: 'Car distance',
    summary: 'An ultrasonic sensor detects a vehicle and two LEDs show whether the parking bay is occupied.',
    goal: 'Move the car into the bay. Check that red means occupied and green means clear.',
    parts: ['3.3 V-compatible ultrasonic module', 'Red and green LEDs', '2 × 330 Ω resistors'],
    wiring: ['GPIO26 → TRIG; GPIO27 ← 3.3 V-safe ECHO. Connect the sensor ground to GND.', 'GPIO18 → 330 Ω → red LED; GPIO19 → 330 Ω → green LED. Connect the cathodes to GND.'],
    sketch: `${sonar}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(18, OUTPUT);
  pinMode(19, OUTPUT);
}

void loop() {
  float cm = distanceCm();
  bool known = cm > 0;
  digitalWrite(18, known && cm < 30);
  digitalWrite(19, known && cm >= 30);
  delay(100);
}`,
  },
  {
    id: 'automatic-pump', title: 'Water a plant automatically', category: 'Control loops', simulation: 'pump', initialInput: 70, inputLabel: 'Soil moisture',
    summary: 'Estimate soil moisture and drive a low-voltage pump. Two thresholds keep the pump from flickering near the boundary.',
    goal: 'Dry the soil until the pump starts, then add moisture until it stops.',
    parts: ['3.3 V-safe capacitive moisture sensor', 'Low-voltage DC pump', 'Logic-level MOSFET driver with flyback protection'],
    wiring: ['Sensor analog output → GPIO34, no higher than 3.3 V. Connect the sensor ground.', 'GPIO18 → driver input. Power the pump from a suitable low-voltage supply and join grounds. Do not power it from the ESP32.'],
    sketch: `bool pumping = false;

void setup() {
  pinMode(18, OUTPUT);
}

void loop() {
  // Calibrate your sensor. This example assumes dry soil reads higher.
  int reading = analogRead(34);
  if (reading > 2800) pumping = true;
  if (reading < 2100) pumping = false;
  digitalWrite(18, pumping);
  delay(200);
}`,
  },
  {
    id: 'keypad-lock', title: 'Open a model lock with a keypad', category: 'Digital inputs', simulation: 'keypad', initialInput: 0, inputLabel: 'Keypad',
    summary: 'Scan a row and column matrix to identify pressed keys. The model lock opens when the last four numbers match.',
    goal: 'Try 1, 2, 3, 4. This tabletop demo is not a secure access controller.',
    parts: ['4×3 matrix keypad', 'Micro servo', 'Servo power supply'],
    wiring: ['Keypad rows R1–R4 → GPIO13, GPIO14, GPIO18, GPIO19. Columns C1–C3 → GPIO21, GPIO22, GPIO23.', 'GPIO25 → servo signal. Use external servo power and join grounds.'],
    sketch: `${servo}

const int rows[] = {13, 14, 18, 19};
const int cols[] = {21, 22, 23};
const char keys[4][4] = {"123", "456", "789", "*0#"};

char readKey() {
  for (int r = 0; r < 4; ++r) {
    pinMode(rows[r], OUTPUT_OPEN_DRAIN);
    digitalWrite(rows[r], LOW);
    delayMicroseconds(5);
    for (int c = 0; c < 3; ++c) {
      if (digitalRead(cols[c]) == LOW) {
        digitalWrite(rows[r], HIGH);
        return keys[r][c];
      }
    }
    digitalWrite(rows[r], HIGH);
  }
  return 0;
}

void setup() {
  for (int pin : cols) pinMode(pin, INPUT_PULLUP);
  ledcAttach(25, 50, 14);
  setServo(25, 0);
}

void loop() {
  static char previous = 0;
  static int code = 0;
  char key = readKey();
  if (key && key != previous) {
    if (key >= '0' && key <= '9') code = (code * 10 + key - '0') % 10000;
    else code = 0;
    if (code == 1234) {
      setServo(25, 90);
      delay(1200);
      setServo(25, 0);
      code = 0;
    }
  }
  previous = key;
  delay(40);
}`,
  },
  {
    id: 'solar-tracker', title: 'Follow the light', category: 'Control loops', simulation: 'solar', initialInput: 50, inputLabel: 'Sun position',
    summary: 'Compare light levels on each side of a divider and turn a servo toward the brighter side.',
    goal: 'Sweep the light position. Find the center zone where the panel does not move.',
    parts: ['2 photoresistors', '2 × 10 kΩ resistors', 'Micro servo', 'Small model panel'],
    wiring: ['For each side, connect a photoresistor to 3V3 and a 10 kΩ resistor to GND. The midpoint of each divider goes to GPIO34 or GPIO35.', 'GPIO18 → servo signal. Power the servo externally and connect the grounds together.'],
    sketch: `${servo}

int angle = 90;

void setup() {
  ledcAttach(18, 50, 14);
}

void loop() {
  int difference = analogRead(34) - analogRead(35);
  if (difference > 150) angle += 2;
  if (difference < -150) angle -= 2;
  angle = constrain(angle, 10, 170);
  setServo(18, angle);
  delay(60);
}`,
  },
  {
    id: 'ultrasonic-radar', title: 'Sweep an ultrasonic scanner', category: 'Sensors', simulation: 'radar', initialInput: 62, inputLabel: 'Target angle',
    summary: 'A servo sweeps an ultrasonic sensor. Pair each distance measurement with the angle where it was collected.',
    goal: 'Move the target angle and run a sweep to see when the target is detected.',
    parts: ['3.3 V-compatible ultrasonic module', 'Micro servo', 'Servo supply'],
    wiring: ['GPIO26 → TRIG; GPIO27 ← 3.3 V-safe ECHO. Connect sensor ground.', 'GPIO18 → servo signal. Use separate servo power with a shared ground.'],
    sketch: `${sonar}

${servo}

int angle = 20, step = 5;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  ledcAttach(18, 50, 14);
}

void loop() {
  setServo(18, angle);
  delay(90);
  Serial.printf("%d,%.1f\\n", angle, distanceCm());
  if (angle == 160 || angle == 20) step = angle == 20 ? 5 : -5;
  angle += step;
}`,
  },
  {
    id: 'pick-and-place', title: 'Pick and place with a robot arm', category: 'Motion', simulation: 'robot', initialInput: 0, inputLabel: 'Arm position',
    summary: 'Sequence a base servo and a gripper. Opening, moving, and closing at the right time is what makes this a robot routine.',
    goal: 'Watch the arm move to the object, close the gripper, and release at the destination.',
    parts: ['2 micro servos', 'Small model arm with gripper', 'Servo power supply'],
    wiring: ['GPIO18 → base servo signal; GPIO19 → gripper servo signal.', 'Use a suitable external supply for both servos and join grounds. Set safe mechanical limits before attaching linkages.'],
    sketch: `${servo}

const int BASE = 18, GRIP = 19;

void setup() {
  ledcAttach(BASE, 50, 14);
  ledcAttach(GRIP, 50, 14);
}

void loop() {
  setServo(GRIP, 70);
  setServo(BASE, 40);
  delay(600);
  setServo(GRIP, 35);
  delay(350);
  setServo(BASE, 125);
  delay(600);
  setServo(GRIP, 70);
  delay(600);
}`,
  },
]
