/* eslint-disable */
var e=[[`Chip`,`ESP32-D0WD, 2 × Xtensa LX6`],[`Clock speed`,`Up to 240 MHz`],[`Wi-Fi`,`802.11 b/g/n, 2.4 GHz`],[`Bluetooth`,`v4.2 Classic + BLE`],[`Logic level`,`3.3 V (not 5 V tolerant)`],[`Flash / SRAM`,`4 MB / 520 KB`],[`GPIO on headers`,`25 (34–39 input only)`],[`Analog in`,`15 × 12-bit, 0–4095`],[`Touch pins`,`9`],[`Size`,`51 × 28 mm`]],t={key:`color`,part:`led`,label:`Colour`,type:`swatch`,value:`red`,options:[{value:`red`,label:`Red`,color:`#e8392e`},{value:`yellow`,label:`Yellow`,color:`#f2c23a`},{value:`green`,label:`Green`,color:`#3fbf6a`},{value:`blue`,label:`Blue`,color:`#3d7be0`},{value:`white`,label:`White`,color:`#f2efe6`}]},n=[{key:`obstacle`,part:`obstacle`,label:`Obstacle`,type:`choice`,value:`car`,options:[{value:`car`,label:`Car`},{value:`box`,label:`Box`},{value:`ball`,label:`Ball`},{value:`wall`,label:`Wall`}]},{key:`gap`,part:`obstacle`,label:`Distance`,type:`range`,min:5,max:50,step:1,value:30,unit:`cm`},{key:`sweep`,part:`obstacle`,label:`Drive back and forth while running`,type:`toggle`,value:!0}],r=[{rgb:[255,90,0],color:`#f57a1f`,label:`Orange`},{rgb:[0,200,150],color:`#1fbf98`,label:`Teal`},{rgb:[170,0,255],color:`#a43cf0`,label:`Purple`}],i=[262,294,330,349,392,440,494,523],a=[2,2,3,4,4,3,2,1,0,0,1,2,2,-1,1,1,-1],o={home:{ssid:`HomeWiFi`,ip:`192.168.1.42`},maker:{ssid:`MakerSpace`,ip:`10.0.0.17`},hotspot:{ssid:`MyPhone`,ip:`172.20.10.3`}},s={low:25,high:90},c={lamp:`ESP32-Lamp`,night:`Night-Light`,mine:`My-ESP32`},l=e=>({key:`volume`,part:e,label:`Speaker volume`,type:`range`,min:0,max:100,step:5,value:40,unit:`%`}),u=[{id:`board`,title:`Meet the ESP32`,cardTitle:`1. Meet the ESP32`,thumb:`board`,heading:`ESP32 DevKit`,lede:`The ESP32 is a tiny, powerful microcontroller with Wi-Fi and Bluetooth built in. This DevKit puts it on a board with USB-C and two rows of pins, ready for your circuits.`,features:[[`chip`,`Two cores at up to 240 MHz`],[`wifi`,`Wi-Fi and Bluetooth on the same chip`],[`pins`,`Runs on 3.3 V — every pin is 3.3 V, not 5 V`]],pinout:[[`GPIO 0–39`,`Digital I/O`,`Any output pin can do PWM. 34, 35, 36 (VP) and 39 (VN) are inputs only.`,`#2c5f9e`],[`ADC1 · ADC2`,`Analog in`,`12-bit, 0–4095. ADC1 (32–39) still works while Wi-Fi is on.`,`#26a586`],[`T0–T9`,`Touch`,`GPIO 4, 2, 15, 13, 12, 14, 27, 33, 32 sense a fingertip.`,`#8f45b8`],[`3V3`,`Power out`,`3.3 V from the on-board regulator, for sensors and modules.`,`#d64a3a`],[`VIN`,`Power in / out`,`5 V from USB — handy for motors and servos.`,`#f0a53a`],[`GND`,`Ground`,`Every circuit returns here.`,`#2f3547`],[`EN`,`Enable`,`Pull LOW (or press EN) to restart.`,`#8e9094`]],example:[`<code>setup()</code> runs once when the board powers up or you press EN.`,`<code>Serial.begin(115200)</code> opens the serial monitor — ESP32 boards talk at 115200 baud.`,`<code>pinMode(LED, OUTPUT)</code> makes GPIO 2, wired to the blue on-board LED, an output.`,`Press <b>Run</b> to upload: the blue LED flickers, then lights. Click any part to learn what it does.`],specs:e,params:[],code:`const int LED = 2;  // the blue on-board LED

void setup() {
  Serial.begin(115200);
  Serial.println("Hello from the ESP32!");
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(1000);
}`,callouts:[{anchor:`pinsLeft`,icon:`pins`,title:`GPIO Pins`,body:`Inputs, outputs, analog,<br />touch and PWM.`,x:-498,y:-330,w:250,side:`right`,at:50,leg:30,ring:!0},{anchor:`module`,icon:`chip`,title:`ESP32 Module`,body:`Two 240 MHz cores with<br />Wi-Fi and Bluetooth.`,x:-112,y:-350,w:268,side:`bottom`,at:190,leg:30,ring:!0},{anchor:`antenna`,icon:`wifi`,title:`Antenna`,body:`Sends and hears 2.4 GHz<br />Wi-Fi and Bluetooth.`,x:263,y:-301,w:255,side:`left`,at:50,leg:36,ring:!0},{anchor:`usb`,icon:`usbc`,wide:!0,title:`USB-C`,body:`Powers the board and<br />uploads your code.`,x:-498,y:125,w:240,side:`right`,at:50,leg:30,ring:!0},{anchor:`power`,icon:`plug`,title:`3V3 · GND`,body:`Power for circuits:<br />3.3 V, not 5 V.`,x:-198,y:195,w:230,side:`top`,at:150,leg:32,ring:!0},{anchor:`led`,icon:`bulb`,title:`Blue LED`,body:`On GPIO 2, ready for<br />your first sketch.`,x:270,y:183,w:230,side:`left`,at:54,leg:46,ring:!0}],sim:`builtin`},{id:`blink`,title:`Flash two LEDs`,cardTitle:`2. Flash two LEDs`,thumb:`crossing`,heading:`Flash a level crossing`,lede:`Your first circuit: two LEDs that take turns, like the lights at a level crossing. Each has its own pin and resistor; the sketch switches one on and the other off, waits, then swaps them. The board’s blue LED, also on GPIO 2, flashes with the left one.`,features:[[`pin`,`Digital output with <code>digitalWrite()</code>`],[`clock`,`Click a lamp to change the colour and the rate`],[`resistor`,`Click the left resistor to try other values`]],pinout:[[`GPIO 2`,`Resistor → left LED (+)`,`Also drives the blue LED on the board.`,`#f0a53a`],[`GPIO 4`,`Resistor → right LED (+)`,`Always the opposite of GPIO 2.`,`#3d6fc4`],[`GND`,`− rail → both LEDs (−)`,`The short legs return the current to the board.`,`#2f3547`]],example:[`<code>LEFT</code> and <code>RIGHT</code> give the two pins readable names; <code>setup()</code> makes both outputs.`,`<code>loop()</code> lights the left LED and darkens the right one, waits, then does the opposite and waits again: two delays, one flash each.`,`The pins give 3.3 V, so each resistor lets about 6 mA through its LED; both together are still far below what the board can supply.`],specs:[[`LEDs`,`5 mm, 1.8–3.2 V forward`],[`Resistors`,`220 Ω each (red-red-brown)`],[`LED current`,`≈ (3.3 − 2) ÷ 220 ≈ 6 mA each`],[`Pin limit`,`40 mA max, 20 mA is plenty`],[`Real crossings`,`About 1 flash a second per lamp`]],params:[{...t,value:`red`},{key:`rate`,part:`led`,label:`Each lamp lit for`,type:`range`,min:100,max:1500,step:50,value:500,unit:`ms`},{key:`ohms`,part:`resistor`,label:`Resistance`,type:`choice`,value:220,options:[{value:220,label:`220 Ω`,note:`About 6 mA: bright and safe.`},{value:1e3,label:`1 kΩ`,note:`About 1.3 mA: noticeably dimmer.`},{value:1e4,label:`10 kΩ`,note:`About 0.13 mA: barely glowing.`}]}],code:`const int LEFT = 2;   // the board's blue LED too
const int RIGHT = 4;

void setup() {
  pinMode(LEFT, OUTPUT);
  pinMode(RIGHT, OUTPUT);
}

void loop() {
  digitalWrite(LEFT, HIGH);
  digitalWrite(RIGHT, LOW);
  delay({{rate}});
  digitalWrite(LEFT, LOW);
  digitalWrite(RIGHT, HIGH);
  delay({{rate}});
}`,callouts:[{anchor:`part:led-r`,icon:`led`,title:`Two Lamps`,body:`They take turns, never on together.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`pin:G4`,icon:`pin`,title:`GPIO 2 · GPIO 4`,body:`One pin for each lamp.`,x:-162,y:-350,w:250,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`led`,icon:`bulb`,title:`Blue LED`,body:`The board’s own LED is on GPIO 2 too.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:resistor`,icon:`resistor`,wide:!0,title:`Resistors`,body:`One for each LED, to limit its current.`,x:270,y:160,w:238,side:`left`,at:46,leg:40,ring:!0},{anchor:`pin:GND`,icon:`ground`,title:`GND`,body:`To the − rail, shared by both LEDs.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0}],sim:`blink`},{id:`button`,title:`Guard the fridge`,cardTitle:`3. Fridge alarm`,thumb:`fridge`,heading:`Guard the fridge`,lede:`Left the fridge open again? A reed switch is a pair of springy contacts in a glass tube that touch when a magnet comes close. Stick it on top of the fridge with the magnet on the door: shut, the contacts are closed and GPIO 4 reads LOW. Leave the door open too long and the alarm LED comes on.`,features:[[`pin`,`<code>INPUT_PULLUP</code>: no resistor needed`],[`clock`,`<code>millis()</code> times how long it’s been open`],[`button`,`Drag the fridge door open`]],pinout:[[`GPIO 4`,`Column 21 → reed switch`,`Pulled up inside the chip: HIGH as soon as the door opens.`,`#2aa38d`],[`GND`,`− rail → reed switch`,`Door shut, switch closed: GPIO 4 is pulled LOW.`,`#2f3547`],[`GPIO 2`,`220 Ω → red LED`,`The alarm light (the board’s blue LED joins in).`,`#f0a53a`]],example:[`<code>pinMode(DOOR, INPUT_PULLUP)</code> holds GPIO 4 HIGH through a resistor inside the chip, until the closed switch connects it to ground.`,`So a shut door reads LOW and an open one HIGH: <code>open</code> is true the moment the magnet moves away.`,`While the door is shut, <code>shutAt</code> keeps catching up with <code>millis()</code>, the milliseconds since the board started. Once it opens, <code>millis() - shutAt</code> is how long it has been open.`,`Past the limit the alarm comes on, and it goes off again the moment the door shuts.`],specs:[[`Reed switch`,`MC-38, normally open`],[`Magnet range`,`Closes within about 15 mm`],[`Pull-up`,`About 45 kΩ, inside the ESP32`],[`millis()`,`Counts for about 49 days, then starts again from 0`],[`Bounce`,`Reed contacts settle in about 1 ms`]],params:[{key:`open`,part:`door`,label:`Door open by`,type:`range`,min:0,max:90,step:1,value:0,unit:`°`},{key:`grace`,part:`door`,label:`Alarm after`,type:`range`,min:0,max:1e4,step:500,value:3e3,unit:`ms`}],code:`const int DOOR = 4;    // reed switch to GND
const int ALARM = 2;   // red LED, and the blue one
unsigned long shutAt = 0;  // when it was last seen shut

void setup() {
  pinMode(DOOR, INPUT_PULLUP);  // LOW while the door is shut
  pinMode(ALARM, OUTPUT);
}

void loop() {
  bool open = digitalRead(DOOR) == HIGH;
  if (!open) shutAt = millis();
  bool alarm = millis() - shutAt > {{grace}};  // open too long
  digitalWrite(ALARM, alarm);
  delay(20);
}`,callouts:[{anchor:`part:door`,icon:`button`,title:`The Fridge`,body:`Drag its door open; click it to set the alarm delay.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`part:door:reed`,icon:`sensor`,title:`Reed Switch`,body:`The magnet on the door holds it closed while it’s shut.`,x:-162,y:-350,w:262,side:`bottom`,at:200,leg:30,ring:!0},{anchor:`pin:G4`,icon:`pin`,title:`GPIO 4 (input)`,body:`Pulled up inside: HIGH when the door opens.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:led`,icon:`led`,title:`Alarm LED`,body:`Lights when the door’s been open too long.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0}],sim:`button`},{id:`wifi`,title:`Use Wi-Fi`,cardTitle:`4. Use Wi-Fi`,thumb:`wifi`,heading:`Use Wi-Fi`,lede:`The ESP32 can join your Wi-Fi and serve a tiny web page. Open it on your phone and tap the button: the phone asks for <code>/toggle</code>, and the board switches the LED.`,features:[[`wifi`,`Join a network with <code>WiFi.begin()</code>`],[`console`,`A web server in a few lines`],[`phone`,`Tap the phone to send a request`]],pinout:[[`GPIO 2`,`Resistor → LED (+)`,`Switched by the web page.`,`#f0a53a`],[`GND`,`− rail → LED (−)`,`Return path.`,`#2f3547`],[`Antenna`,`Your router`,`No wires: 2.4 GHz radio.`,`#2f78c4`]],example:[`<code>WiFi.begin(SSID, PASS)</code> starts joining the network; the <code>while</code> loop waits until it is connected.`,`<code>WiFi.localIP()</code> is the address the router gave the board — type it into your phone’s browser.`,`<code>server.on("/toggle", …)</code> runs that code whenever a browser asks for <code>/toggle</code>.`,`<code>server.handleClient()</code> in <code>loop()</code> keeps listening for the next request.`],specs:[[`Standard`,`802.11 b/g/n`],[`Band`,`2.4 GHz only (not 5 GHz)`],[`Range`,`≈ 30 m indoors`],[`Web server`,`Port 80, plain HTTP`],[`Power`,`≈ 100–240 mA while sending`]],params:[{key:`network`,part:`phone`,label:`Network`,type:`choice`,value:`home`,options:[{value:`home`,label:`Home`,note:`Your home router.`,code:{ssid:o.home.ssid}},{value:`maker`,label:`Maker space`,note:`A shared network at a club or school.`,code:{ssid:o.maker.ssid}},{value:`hotspot`,label:`Hotspot`,note:`Your phone’s own hotspot.`,code:{ssid:o.hotspot.ssid}}]},t],code:`#include <WiFi.h>
#include <WebServer.h>

const char* SSID = "{{network.ssid}}";
const char* PASS = "your-password";
const int LED = 2;

WebServer server(80);
bool lit = false;

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.println(WiFi.localIP());

  server.on("/toggle", []() {
    lit = !lit;
    digitalWrite(LED, lit);
    server.send(200, "text/plain", lit ? "ON" : "OFF");
  });
  server.begin();
}

void loop() {
  server.handleClient();
}`,callouts:[{anchor:`antenna`,icon:`wifi`,title:`Antenna`,body:`Talks to your router over 2.4 GHz.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:led`,icon:`led`,title:`LED`,body:`Switched from the web page.`,x:-162,y:-350,w:238,side:`bottom`,at:200,leg:30,ring:!0},{anchor:`part:phone`,icon:`phone`,title:`Your Phone`,body:`Tap it: it asks for /toggle.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`module`,icon:`chip`,title:`Web Server`,body:`Runs on the ESP32 itself.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0}],sim:`wifi`},{id:`sound`,title:`Sound a siren`,cardTitle:`5. Sound a siren`,thumb:`siren`,heading:`Sound a siren`,lede:`A passive buzzer clicks every time its pin flips; flip it hundreds of times a second and you hear a note. Sweep that note up and down in a loop and you have a siren — with a red and a blue lamp swapping over on every sweep.`,features:[[`speaker`,`Sweep a pitch with <code>tone(pin, Hz)</code>`],[`console`,`Count with a <code>for</code> loop`],[`clock`,`Click the buzzer to pick the siren and its speed`]],pinout:[[`GPIO 18`,`Buzzer (+)`,`Toggled at the pitch <code>tone()</code> asks for.`,`#f0a53a`],[`GPIO 17`,`Resistor → red LED (+)`,`On for one sweep…`,`#d64a3a`],[`GPIO 16`,`Resistor → blue LED (+)`,`…off for the next.`,`#3d6fc4`],[`GND`,`− rail → buzzer and LEDs (−)`,`One return path for all three.`,`#2f3547`]],example:[`<code>flash()</code> lights one lamp, darkens the other, then flips <code>red</code> so the next call swaps them.`,`The <code>for</code> loop steps the pitch: <code>tone(BUZZER, hz)</code> plays it until the next call, and the <code>delay</code> sets how fast it climbs.`,`Wail sweeps up and back down slowly, yelp climbs fast and jumps back, hi-lo just swaps between two notes.`,`On the ESP32 <code>tone()</code> is made by the LEDC PWM hardware, so the pitch stays steady while the loop waits.`],specs:[[`Buzzer`,`Passive piezo, 12 mm`],[`Sweep`,`600 Hz to 1400 Hz`],[`Hi-lo`,`960 Hz and 770 Hz`],[`LED resistors`,`220 Ω each`],[`Tip`,`An active buzzer only beeps at one pitch`]],params:[{key:`siren`,part:`buzzer`,label:`Siren`,type:`choice`,value:`wail`,options:[{value:`wail`,label:`Wail`,note:`Slowly up, slowly down.`,code:{body:`  flash();
  for (int hz = 600; hz < 1400; hz += 10) {
    tone(BUZZER, hz);
    delay({{step}});
  }
  flash();
  for (int hz = 1400; hz > 600; hz -= 10) {
    tone(BUZZER, hz);
    delay({{step}});
  }`}},{value:`yelp`,label:`Yelp`,note:`A quick climb, over and over.`,code:{body:`  flash();
  for (int hz = 600; hz < 1400; hz += 40) {
    tone(BUZZER, hz);
    delay({{step}});
  }`}},{value:`hilo`,label:`Hi-lo`,note:`Two notes, taking turns.`,code:{body:`  flash();
  tone(BUZZER, 960);
  delay(50 * {{step}});
  flash();
  tone(BUZZER, 770);
  delay(50 * {{step}});`}}]},{key:`step`,part:`buzzer`,label:`Each step lasts`,type:`range`,min:4,max:30,step:1,value:14,unit:`ms`},l(`buzzer`)],code:`const int BUZZER = 18;
const int RED = 17, BLUE = 16;
bool red = true;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(BLUE, OUTPUT);
}

// one lamp on, the other off, then swap for next time
void flash() {
  digitalWrite(RED, red);
  digitalWrite(BLUE, !red);
  red = !red;
}

void loop() {
{{siren.body}}
}`,callouts:[{anchor:`part:buzzer`,icon:`speaker`,title:`Passive Buzzer`,body:`Click it to pick the siren and speed.`,x:-162,y:-350,w:250,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`part:led-blue`,icon:`led`,title:`Red & Blue`,body:`They swap over on every sweep.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`pin:G18`,icon:`pin`,title:`GPIO 18`,body:`<code>tone()</code> sets the pitch it toggles at.`,x:-498,y:130,w:262,side:`top`,at:150,leg:40,ring:!0},{anchor:`module`,icon:`chip`,title:`LEDC Timer`,body:`Hardware PWM holds each pitch steady.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:r-blue`,icon:`resistor`,wide:!0,title:`Resistors`,body:`220 Ω for each lamp.`,x:270,y:160,w:238,side:`left`,at:46,leg:40,ring:!0}],sim:`sound`},{id:`piano`,title:`Build a mini piano`,cardTitle:`6. Mini piano`,thumb:`keys`,heading:`Build a mini piano`,lede:`Eight of the ESP32’s pins can feel a fingertip. Wire each one to a copper key and the board plays a note with <code>tone()</code> when you touch it — no buttons needed.`,features:[[`keys`,`Eight touch keys, one note each: Do to Do`],[`wave`,`<code>touchRead()</code> drops when you touch a pin`],[`play`,`Press the keys, or let it play a tune`]],pinout:[[`GPIO 4 · 2 · 15`,`Do · Re · Mi`,`Touch pins T0, T2 and T3 on the right-hand row.`,`#d64a3a`],[`GPIO 13 · 14`,`Fa · Sol`,`Touch pins T4 and T6.`,`#3fae6a`],[`GPIO 27 · 33 · 32`,`La · Si · Do`,`Touch pins T7, T8 and T9.`,`#8a63c9`],[`GPIO 18`,`Buzzer (+)`,`Plays the note.`,`#f0a53a`],[`GND`,`Buzzer (−) via − rail`,`Return path.`,`#2f3547`]],example:[`Each touch pin measures how much charge it can hold. A fingertip adds a lot, so <code>touchRead()</code> drops from about 70 to about 15.`,`The <code>for</code> loop reads all eight keys; any reading under the threshold counts as touched.`,`Only when the key changes does the sketch start a new note with <code>tone()</code> — or stop with <code>noTone()</code>.`,`Click the keys to change the threshold, or let them play a tune by themselves.`],specs:[[`Touch pins`,`9 on this board (T0, T2–T9)`],[`Untouched`,`≈ 60–75`],[`Touched`,`≈ 10–20`],[`Notes`,`C4 to C5, 262–523 Hz`],[`Tip`,`A strip of foil makes a fine key`]],params:[{key:`threshold`,part:`keys`,label:`Touched below`,type:`range`,min:10,max:70,step:1,value:30,hint:`Touched keys read about 15, untouched about 70.`},{key:`autoplay`,part:`keys`,label:`Play a tune by itself`,type:`toggle`,value:!1},l(`buzzer`)],code:`const int BUZZER = 18;
const int KEYS[] = {4, 2, 15, 13, 14, 27, 33, 32};
const int NOTES[] = {262, 294, 330, 349, 392, 440, 494, 523};
const char* NAMES[] = {"Do", "Re", "Mi", "Fa", "Sol", "La", "Si", "Do"};
int playing = -1;

void setup() {
  Serial.begin(115200);
}

void loop() {
  int key = -1;
  for (int i = 0; i < 8; i++) {
    if (touchRead(KEYS[i]) < {{threshold}}) key = i;  // touched
  }
  if (key != playing) {
    playing = key;
    if (key < 0) {
      noTone(BUZZER);
    } else {
      tone(BUZZER, NOTES[key]);
      Serial.println(NAMES[key]);
    }
  }
  delay(10);
}`,callouts:[{anchor:`part:keys`,icon:`keys`,wide:!0,title:`Touch Keys`,body:`Click and hold a key to play it.`,x:270,y:160,w:238,side:`auto`,ring:!0},{anchor:`part:buzzer`,icon:`speaker`,title:`Passive Buzzer`,body:`<code>tone()</code> plays a note on GPIO 18.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`pin:G13`,icon:`pins`,title:`Touch Pins`,body:`Eight GPIOs that sense a fingertip.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`module`,icon:`chip`,title:`Your Logic`,body:`Under the threshold means touched.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0}],sim:`piano`},{id:`knob`,title:`Fill a ring of LEDs`,cardTitle:`7. Fill a ring`,thumb:`ring`,heading:`Fill a ring of LEDs`,lede:`A potentiometer is a resistor with a slider: turning it moves its OUT pin anywhere from 0 V to 3.3 V, and the ESP32’s 12-bit ADC reads that as 0 to 4095. Here the reading fills a ring of twelve RGB LEDs like a gauge — all of them driven by one data wire.`,features:[[`knob`,`Drag around the knob to turn it`],[`wave`,`<code>analogRead()</code> gives 0–4095`],[`rgb`,`Twelve LEDs, one wire: the NeoPixel library`]],pinout:[[`3V3 · GND`,`Pot VCC · GND via the rails`,`The two ends of the voltage divider.`,`#d64a3a`],[`GPIO 34`,`Column 9 → pot OUT`,`The wiper: 0–3.3 V as you turn. An ADC1 pin.`,`#3fae6a`],[`GPIO 5`,`Ring DIN`,`The colours for all twelve LEDs, one after another.`,`#f0b53a`],[`VIN · GND`,`Ring 5V · GND`,`5 V from USB; at full white the ring can draw 0.7 A.`,`#d64a3a`]],example:[`<code>analogRead(POT)</code> measures the wiper: 0 V is 0, 3.3 V is 4095.`,`<code>map(value, 0, 4095, 0, N)</code> turns the reading into how many LEDs to light, 0 to 12.`,`The <code>for</code> loop gives every LED its colour (or off), then <code>ring.show()</code> sends them all down the data wire at once.`,`Each LED keeps the first colour it receives and passes the rest along, which is how one pin can drive the whole ring.`],specs:[[`Potentiometer`,`10 kΩ linear on a breakout board, 270° travel`],[`ADC`,`12-bit, 0–4095`],[`LED ring`,`12 × WS2812B, 5 V`],[`Current`,`Up to 60 mA per LED at full white`],[`Tip`,`Keep the brightness low when powering it from USB`]],params:[{key:`pot`,part:`pot`,label:`Knob position`,type:`range`,min:0,max:4095,step:1,value:2480},{key:`style`,part:`ring`,label:`Colours`,type:`choice`,value:`gauge`,options:[{value:`gauge`,label:`Gauge`,note:`Green, through yellow, to red.`,code:{color:`ring.Color(i * 20, 255 - i * 20, 0)`}},{value:`blue`,label:`Blue`,note:`Every LED the same.`,code:{color:`ring.Color(0, 90, 255)`}},{value:`rainbow`,label:`Rainbow`,note:`Once round the colour wheel.`,code:{color:`ring.ColorHSV(i * 65536 / N)`}}]},{key:`bright`,part:`ring`,label:`Brightness`,type:`range`,min:10,max:255,step:5,value:60}],code:`#include <Adafruit_NeoPixel.h>

const int POT = 34;   // an ADC1 pin
const int RING = 5;
const int N = 12;
Adafruit_NeoPixel ring(N, RING);

void setup() {
  Serial.begin(115200);
  ring.begin();
  ring.setBrightness({{bright}});
}

void loop() {
  int value = analogRead(POT);          // 0-4095
  int lit = map(value, 0, 4095, 0, N);  // 0-12
  for (int i = 0; i < N; i++) {
    uint32_t c = {{style.color}};
    ring.setPixelColor(i, i < lit ? c : 0);
  }
  ring.show();
  Serial.println(value);
  delay(50);
}`,callouts:[{anchor:`part:pot`,icon:`knob`,title:`Potentiometer`,body:`Drag around the knob to turn it.`,x:-162,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`pin:G34`,icon:`wave`,wide:!0,title:`GPIO 34`,body:`Reads the knob as a<br />number, 0 to 4095.`,x:-498,y:-330,w:240,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:ring`,icon:`rgb`,title:`LED Ring`,body:`Twelve RGB LEDs — click it for colours.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`pin:G5`,icon:`pin`,title:`GPIO 5 · VIN`,body:`One data wire, and 5 V for the ring.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0}],sim:`knob`},{id:`rgb`,title:`Make a mood lamp`,cardTitle:`8. Mood lamp`,thumb:`moodlamp`,heading:`Make a mood lamp`,lede:`An RGB LED is three LEDs — red, green and blue — in one. Put it inside a frosted ball and the whole ball glows in their mix. Three buttons out in front each pick a colour: press one and the lamp switches to it.`,features:[[`button`,`Three buttons, read with <code>INPUT_PULLUP</code>`],[`pwm`,`Any ESP32 pin can do PWM: 0–255 each`],[`rgb`,`Click a button to switch the colour`]],pinout:[[`GPIO 17 · 16 · 4`,`220 Ω → lamp R · G · B`,`How bright each colour is, 0 to 255.`,`#ee7f62`],[`GND`,`− rail → lamp GND`,`The LED’s common leg, shared by all three colours.`,`#2f3547`],[`GPIO 25 · 26 · 27`,`Pad K1 · K2 · K3`,`Each reads LOW while its button is held.`,`#f0b53a`],[`GND (left header)`,`Pad GND`,`The other side of all three buttons.`,`#2f3547`]],example:[`The buttons join GPIO 25, 26 and 27 to ground. <code>INPUT_PULLUP</code> holds each pin HIGH until its button pulls it LOW — no resistors needed.`,`<code>COLOURS</code> holds a red, green and blue value for each button: orange, teal and purple.`,`<code>show(c)</code> writes one colour to the lamp’s three PWM channels: <code>ledcWrite(RED, 255)</code> is full brightness, 0 is off.`,`The lamp keeps the last colour until another button is pressed. The frosted ball blends the three tiny LEDs into one soft glow.`],specs:[[`LED`,`5 mm RGB, common cathode`],[`Resistors`,`3 × 220 Ω`],[`Buttons`,`3 × 12 mm, to GND (internal pull-ups)`],[`Diffuser`,`A 30 mm frosted ball (a ping-pong ball works)`],[`PWM channels`,`16 on the ESP32`]],code:`const int RED = 17, GREEN = 16, BLUE = 4;  // the lamp's LED
const int KEYS[] = {25, 26, 27};           // the buttons, to GND
const int COLOURS[3][3] = {
  {255, 90, 0},   // orange
  {0, 200, 150},  // teal
  {170, 0, 255},  // purple
};

void show(int c) {
  ledcWrite(RED, COLOURS[c][0]);
  ledcWrite(GREEN, COLOURS[c][1]);
  ledcWrite(BLUE, COLOURS[c][2]);
}

void setup() {
  ledcAttach(RED, 5000, 8);
  ledcAttach(GREEN, 5000, 8);
  ledcAttach(BLUE, 5000, 8);
  for (int k : KEYS) pinMode(k, INPUT_PULLUP);
  show(0);
}

void loop() {
  for (int i = 0; i < 3; i++) {
    if (digitalRead(KEYS[i]) == LOW) show(i);
  }
  delay(20);
}`,callouts:[{anchor:`part:rgb`,icon:`rgb`,title:`Mood Lamp`,body:`Glows in the colour of the last button pressed.`,x:280,y:-350,w:248,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`pin:G16`,icon:`pwm`,wide:!0,title:`GPIO 17 · 16 · 4`,body:`One PWM channel for each colour.`,x:-162,y:-350,w:252,side:`bottom`,at:70,leg:30,ring:!0},{anchor:`part:pad`,icon:`button`,title:`Three Buttons`,body:`Click one to switch the colour.`,x:-498,y:-330,w:250,side:`auto`,ring:!0},{anchor:`part:r-green`,icon:`resistor`,wide:!0,title:`3 Resistors`,body:`220 Ω on each colour keeps the current safe.`,x:-200,y:150,w:248,side:`top`,at:200,leg:40,ring:!0}],sim:`rgb`},{id:`light`,title:`Light up in the dark`,cardTitle:`9. Table lamp`,thumb:`tablelamp`,heading:`Light up in the dark`,lede:`A light-dependent resistor (LDR) lets more current through the more light falls on it. On this little board it’s paired with a fixed resistor, so its OUT pin gives a voltage that rises with the light. The ESP32 reads it and switches the table lamp on when the room gets dark, like a night light. Slide the cap over the sensor to make it night.`,features:[[`wave`,`Read brightness with <code>analogRead()</code>`],[`sun`,`Drag the cap over the sensor to make it dark`],[`logic`,`Switch the lamp on below a threshold`]],pinout:[[`3V3 · GND`,`Sensor VCC · GND via the rails`,`Power for the sensor board.`,`#d64a3a`],[`GPIO 34`,`Column 9 → sensor OUT`,`Higher when brighter. An ADC1 pin.`,`#3fae6a`],[`GPIO 2`,`220 Ω → lamp (+)`,`The table lamp’s LED; its other wire goes to the − rail.`,`#f0a53a`]],example:[`On the sensor board the LDR and a 10 kΩ resistor form a voltage divider: more light, lower LDR resistance, higher voltage on OUT.`,`<code>analogRead(SENSOR)</code> turns that voltage into a number from 0 (dark) to 4095 (very bright).`,`Twice a second the sketch compares the reading with the threshold: below it, it’s dark, and the lamp comes on.`,`Slide the cap over the sensor and watch the reading fall in the serial monitor.`],specs:[[`LDR`,`GL5528 photoresistor`],[`In room light`,`≈ 10–20 kΩ`],[`In the dark`,`≈ 1 MΩ`],[`Divider resistor`,`10 kΩ, on the board`],[`Night lights`,`Come on below ≈ 10 lux`]],params:[{key:`cover`,part:`cap`,label:`Cap over the sensor`,type:`range`,min:0,max:100,step:1,value:0,unit:`%`},{key:`threshold`,part:`ldr`,label:`Dark below`,type:`range`,min:200,max:2400,step:50,value:1e3}],code:`const int SENSOR = 34;  // the light sensor's OUT pin
const int LAMP = 2;     // the table lamp's LED

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
}

void loop() {
  int light = analogRead(SENSOR);  // more light = higher
  Serial.println(light);

  if (light < {{threshold}}) {
    digitalWrite(LAMP, HIGH);  // dark: lamp on
  } else {
    digitalWrite(LAMP, LOW);
  }
  delay(500);
}`,callouts:[{anchor:`part:lamp`,icon:`lamp`,title:`Table Lamp`,body:`Comes on when the reading says “dark”.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`part:ldr`,icon:`sun`,title:`Light Sensor`,body:`OUT rises with the light. Click it for the threshold.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0},{anchor:`pin:G34`,icon:`wave`,wide:!0,title:`GPIO 34`,body:`Reads the sensor as a<br />number, 0 to 4095.`,x:-498,y:-330,w:244,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:cap`,icon:`sun`,title:`The Cap`,body:`Drag it over the sensor to make it dark.`,x:270,y:160,w:238,side:`left`,at:46,leg:40,ring:!0}],sim:`light`},{id:`sensor`,title:`Distance meter`,cardTitle:`10. Distance meter`,thumb:`oled`,heading:`Distance meter`,lede:`A pocket tape measure with no tape. The HC-SR04P times an ultrasonic echo, and a little OLED screen on its own stand shows the distance in big digits over a bar that grows as the obstacle moves away. Click the obstacle to swap it, or drag it.`,features:[[`wave`,`Time the echo with <code>pulseIn()</code>: 58 µs per cm`],[`console`,`Draw on a 128 × 64 OLED over two I2C wires`],[`car`,`Swap the obstacle: some echo better than others`]],pinout:[[`3V3`,`VCC · VCC`,`The sensor’s P version and the OLED both run on 3.3 V, from the + rail.`,`#d64a3a`],[`GPIO 5`,`Trig`,`A 10 µs HIGH pulse starts a ping.`,`#f0b53a`],[`GPIO 18`,`Echo`,`Stays HIGH for as long as the sound travels.`,`#3fae6a`],[`GPIO 21`,`Column 22 → OLED SDA`,`I2C data: the picture, a byte at a time.`,`#3d6fc4`],[`GPIO 22`,`Column 21 → OLED SCL`,`I2C clock: one tick per bit.`,`#8a63c9`],[`GND`,`Gnd · GND`,`Common ground, from the − rail.`,`#2f3547`]],example:[`<code>display.begin()</code> starts I2C on GPIO 21 and 22, the ESP32’s defaults, and wakes the SSD1306 at address 0x3C.`,`A 10 µs pulse on <code>TRIG</code> fires a ping; <code>pulseIn()</code> times the echo and gives 0 if none comes back within 30 ms.`,`Dividing by 58 turns microseconds into centimetres: the sound goes there and back.`,`Drawing happens in the ESP32’s memory; <code>display.display()</code> sends the whole 1 KB picture to the screen at once.`],specs:[[`Range`,`2–400 cm`],[`Resolution`,`≈ 3 mm`],[`Screen`,`0.96", 128 × 64, SSD1306`],[`I2C address`,`0x3C`],[`Supply`,`3.3 V for both`]],params:[...n,{key:`full`,part:`oled`,label:`Bar full at`,type:`range`,min:10,max:50,step:5,value:50,unit:`cm`},{key:`interval`,part:`sensor`,label:`Measure every`,type:`range`,min:50,max:1e3,step:50,value:100,unit:`ms`}],code:`#include <Wire.h>
#include <Adafruit_SSD1306.h>

const int TRIG = 5;
const int ECHO = 18;
Adafruit_SSD1306 display(128, 64, &Wire);

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(3);
}

void loop() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long cm = pulseIn(ECHO, HIGH, 30000) / 58;
  Serial.println(cm);

  display.clearDisplay();
  display.setCursor(0, 8);
  if (cm > 0) display.print(cm);
  else display.print("--");
  display.print(" cm");
  int bar = constrain(cm, 0, {{full}}) * 124 / {{full}};
  display.drawRect(0, 46, 128, 14, SSD1306_WHITE);
  display.fillRect(2, 48, bar, 10, SSD1306_WHITE);
  display.display();
  delay({{interval}});
}`,callouts:[{anchor:`part:sensor`,icon:`sensor`,wide:!0,title:`HC-SR04P`,body:`GPIO 5 fires a ping, GPIO 18 times the echo.`,x:-162,y:-350,w:262,side:`bottom`,at:70,leg:30,ring:!0},{anchor:`part:oled`,icon:`console`,title:`OLED Display`,body:`Click it to choose where the bar is full.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`pin:G21`,icon:`pins`,title:`SDA · SCL`,body:`GPIO 21 and 22, the ESP32’s I2C pins.`,x:-498,y:100,w:222,side:`top`,at:150,leg:40,ring:!0},{anchor:`part:obstacle`,icon:`car`,wide:!0,title:`Obstacle`,body:`Click to swap it, drag to move it.`,x:270,y:160,w:238,side:`left`,at:46,leg:40,ring:!0}],sim:`sensor`},{id:`motor`,title:`Drive a wheel`,cardTitle:`11. Drive a wheel`,thumb:`wheel`,heading:`Drive a wheel both ways`,lede:`A pin can’t power a motor, and a single transistor can only turn it one way. A motor driver holds an H-bridge: four switches that can send the current through the motor in either direction — forwards, backwards, at any speed PWM asks for. It’s how robot cars steer.`,features:[[`pwm`,`Speed from 0 to 255 with <code>ledcWrite()</code>`],[`motor`,`Direction from which input gets the PWM`],[`clock`,`Click the wheel to change the speed and timing`]],pinout:[[`GPIO 18`,`Driver A-IA`,`PWM here turns the wheel forwards.`,`#ef8a3a`],[`GPIO 19`,`Driver A-IB`,`PWM here turns it backwards.`,`#3d6fc4`],[`VIN · GND`,`Driver VCC · GND`,`5 V for the motor, from USB.`,`#d64a3a`],[`Motor A`,`Motor + · −`,`The driver switches the current through it either way.`,`#2f3547`]],example:[`<code>ledcAttach()</code> gives each input its own 1 kHz PWM channel, 0 to 255.`,`<code>drive()</code> takes a speed from −255 to 255: positive sends PWM to A-IA with A-IB low, negative the other way round.`,`Zero on both inputs lets the motor stop; never drive both inputs high at once.`,`<code>loop()</code> runs forwards, stops, runs backwards and stops again.`],specs:[[`Motor`,`TT gear motor, 3–6 V, 1:48`],[`Driver`,`L9110S, 2 × 800 mA`],[`Wheel`,`44 mm with a rubber tyre`],[`Speed`,`≈ 200 rpm at 5 V`],[`Tip`,`Robots power the motors from a battery, not USB`]],params:[{key:`speed`,part:`motor`,label:`Speed`,type:`range`,min:60,max:255,step:5,value:200},{key:`run`,part:`motor`,label:`Each way for`,type:`range`,min:600,max:4e3,step:100,value:2e3,unit:`ms`}],code:`const int IA = 18;  // driver A-IA: forwards
const int IB = 19;  // driver A-IB: backwards

void setup() {
  ledcAttach(IA, 1000, 8);  // 1 kHz, 0-255
  ledcAttach(IB, 1000, 8);
}

// speed from -255 (backwards) to 255 (forwards)
void drive(int speed) {
  if (speed >= 0) {
    ledcWrite(IA, speed);
    ledcWrite(IB, 0);
  } else {
    ledcWrite(IA, 0);
    ledcWrite(IB, -speed);
  }
}

void loop() {
  drive({{speed}});
  delay({{run}});
  drive(0);
  delay(500);
  drive(-{{speed}});
  delay({{run}});
  drive(0);
  delay(500);
}`,callouts:[{anchor:`part:driver`,icon:`transistor`,title:`Motor Driver`,body:`An H-bridge turns the motor either way.`,x:-162,y:-350,w:248,side:`bottom`,at:190,leg:30,ring:!0},{anchor:`part:motor`,icon:`motor`,wide:!0,title:`Gear Motor`,body:`Click the wheel to change its speed.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`pin:G18`,icon:`pwm`,wide:!0,title:`GPIO 18 · 19`,body:`Forwards on one, backwards on the other.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`pin:VIN`,icon:`plug`,title:`VIN (5 V)`,body:`Power for the motor, from USB.`,x:-498,y:130,w:236,side:`top`,at:150,leg:40,ring:!0}],sim:`motor`},{id:`servo`,title:`Laser barrier gate`,cardTitle:`12. Barrier gate`,thumb:`barrier`,heading:`Laser barrier gate`,lede:`A red laser shines across the road onto a receiver. When a car drives into the beam, the receiver goes dark and the ESP32 swings a servo’s striped boom up. Once the car has gone through, it lowers it again.`,features:[[`servo`,`Set an angle with <code>boom.write(a)</code>`],[`laser`,`A laser receiver tells you when the beam is cut`],[`clock`,`Wait for the car with a <code>while</code> loop`]],pinout:[[`GPIO 4`,`Receiver OUT`,`HIGH while the laser reaches it, LOW when it’s cut.`,`#3fae6a`],[`3V3 · GND`,`Receiver VCC · GND`,`Power for the receiver.`,`#d64a3a`],[`GPIO 27`,`Servo orange wire`,`Signal: a 0.5–2.4 ms pulse every 20 ms.`,`#f0a53a`],[`VIN · GND`,`Servo red · brown`,`5 V from USB for the motor, and ground.`,`#7a5034`]],example:[`The laser runs on its own coin cells across the road, so no wire has to cross it. It shines straight into the receiver’s little black tube, which keeps other light out.`,`While it sees the laser, the receiver holds OUT <code>HIGH</code>. A car in the beam turns it <code>LOW</code>, and that’s the sketch’s cue.`,`The first <code>for</code> loop writes every angle in turn with a short <code>delay()</code> between, so the boom glides up. Then <code>while</code> waits for as long as the car is still in the beam.`,`Once it has driven out of the beam, the sketch gives it <code>hold</code> more milliseconds to get past the boom, then counts back down to 0°. Stop the car under the boom and you’ll see why real barriers have a second beam right under it.`],specs:[[`Laser`,`KY-008, 650 nm, < 5 mW`],[`Receiver`,`Digital OUT, 3.3–5 V`],[`Servo`,`SG90 micro, 9 g, 0–180°`],[`Supply`,`Servo 4.8–6 V from VIN`],[`Safety`,`Never look into the laser`]],params:[{key:`up`,part:`gate`,label:`Raise to`,type:`range`,min:45,max:90,step:5,value:90,unit:`°`},{key:`step`,part:`gate`,label:`Each degree takes`,type:`range`,min:4,max:30,step:1,value:8,unit:`ms`},{key:`hold`,part:`gate`,label:`Stay up after the car`,type:`range`,min:500,max:4e3,step:250,value:1500,unit:`ms`},{key:`car`,part:`car`,label:`Along the road`,type:`range`,min:0,max:100,step:1,value:0,unit:`%`},{key:`sweep`,part:`car`,label:`Drive cars through while running`,type:`toggle`,value:!0}],code:`#include <ESP32Servo.h>

const int BEAM = 4;     // the laser receiver's OUT
const int SERVO = 27;   // the servo's orange wire
Servo boom;
int cars = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BEAM, INPUT);
  boom.attach(SERVO);
  boom.write(0);                    // down
}

void loop() {
  if (digitalRead(BEAM) == LOW) {   // no laser: a car is in the beam
    cars++;
    Serial.printf("Car %d: up\\n", cars);
    for (int a = 0; a <= {{up}}; a++) {
      boom.write(a);
      delay({{step}});
    }
    while (digitalRead(BEAM) == LOW) {
      delay(10);                    // still in the beam
    }
    delay({{hold}});                  // time to drive under the boom
    for (int a = {{up}}; a >= 0; a--) {
      boom.write(a);
      delay({{step}});
    }
    Serial.println("down");
  }
}`,callouts:[{anchor:`part:laser`,icon:`laser`,title:`Laser`,body:`Shines across the road onto the receiver.`,x:-498,y:150,w:240,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:receiver`,icon:`eye`,wide:!0,title:`Receiver → GPIO 4`,body:`OUT drops LOW when a car cuts the beam.`,x:278,y:-340,w:250,side:`bottom`,at:60,leg:30,ring:!0},{anchor:`part:gate`,icon:`servo`,title:`Barrier Gate`,body:`An SG90 on GPIO 27 lifts the boom. Click it for the timing.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:car`,icon:`car`,title:`Toy Car`,body:`Drag it up the road into the beam.`,x:298,y:160,w:230,side:`left`,at:46,leg:30,ring:!0}],sim:`servo`},{id:`bluetooth`,title:`Talk over Bluetooth`,cardTitle:`13. Talk over<br />Bluetooth`,thumb:`phone`,heading:`Talk over Bluetooth`,lede:`No router needed: the ESP32 can pair with your phone directly. A Bluetooth serial app sends “on” or “off”, and the board reads it just like the serial monitor.`,features:[[`bluetooth`,`Bluetooth Classic with <code>BluetoothSerial</code>`],[`console`,`Read whole lines with <code>readStringUntil()</code>`],[`phone`,`Tap the phone to send a command`]],pinout:[[`GPIO 2`,`Resistor → LED (+)`,`Switched by the messages.`,`#f0a53a`],[`GND`,`− rail → LED (−)`,`Return path.`,`#2f3547`],[`Antenna`,`Your phone`,`Shared with Wi-Fi: 2.4 GHz.`,`#2f78c4`]],example:[`<code>bt.begin("…")</code> switches Bluetooth on and gives the board the name your phone will see.`,`<code>bt.available()</code> says whether a message has arrived; <code>readStringUntil('\\n')</code> reads it up to the end of the line.`,`<code>cmd.trim()</code> removes stray spaces, so <code>"on"</code> really matches.`,`<code>bt.println()</code> answers back — your phone shows it like a chat.`],specs:[[`Bluetooth`,`v4.2 Classic + BLE`],[`Profile`,`Serial Port (SPP)`],[`Range`,`≈ 10 m`],[`Pairing`,`From your phone’s Bluetooth settings`],[`Note`,`Classic needs the original ESP32 (not C3, S3)`]],params:[{key:`name`,part:`phone`,label:`Board name`,type:`choice`,value:`lamp`,options:Object.entries(c).map(([e,t])=>({value:e,label:t,note:`Your phone lists the board as “${t}”.`,code:{text:t}}))},t],code:`#include <BluetoothSerial.h>

BluetoothSerial bt;
const int LED = 2;

void setup() {
  pinMode(LED, OUTPUT);
  bt.begin("{{name.text}}");  // the name your phone sees
}

void loop() {
  if (bt.available()) {
    String cmd = bt.readStringUntil('\\n');
    cmd.trim();
    if (cmd == "on") digitalWrite(LED, HIGH);
    if (cmd == "off") digitalWrite(LED, LOW);
    bt.println("LED " + cmd);
  }
}`,callouts:[{anchor:`antenna`,icon:`bluetooth`,title:`Bluetooth`,body:`The same antenna as Wi-Fi.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:led`,icon:`led`,title:`LED`,body:`Switched by “on” and “off”.`,x:-162,y:-350,w:238,side:`bottom`,at:200,leg:30,ring:!0},{anchor:`part:phone`,icon:`phone`,title:`Your Phone`,body:`Tap it to send a command.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`module`,icon:`console`,title:`Serial Link`,body:`Messages arrive line by line.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0}],sim:`bluetooth`},{id:`espnow`,title:`Board to board`,cardTitle:`14. Board to board`,thumb:`espnow`,heading:`Board to board`,lede:`ESP-NOW lets ESP32 boards message each other directly: no router, no pairing, and a message lands in milliseconds. Both boards run the same sketch, and each BOOT button switches the LED on the other one.`,features:[[`wifi`,`No router: straight from board to board`],[`button`,`Click and hold BOOT on either board`],[`ruler`,`Drag board B away to test the range`]],pinout:[[`GPIO 0`,`BOOT button`,`On the board, pulled up: LOW while pressed.`,`#3d6fc4`],[`GPIO 2`,`Blue LED`,`On the board: shows what the other board sent.`,`#f0a53a`],[`Antenna`,`The other board`,`ESP-NOW uses the 2.4 GHz Wi-Fi radio.`,`#2f78c4`],[`USB-C`,`Power`,`Each board needs its own: a charger or a power bank.`,`#d64a3a`]],example:[`<code>WiFi.mode(WIFI_STA)</code> switches the radio on; ESP-NOW uses it without joining any network.`,`Every ESP32 has its own MAC address, printed at the start. <code>FF:FF:FF:FF:FF:FF</code> means every board in range, so one sketch works on both.`,`A press flips <code>lit</code> and <code>esp_now_send()</code> sends it: one byte (a message can hold up to 250).`,`<code>onReceive()</code> runs on the other board as the message lands: it sets the LED and prints how strong the signal was.`],specs:[[`Range`,`≈ 200 m in the open, less through walls`],[`Message`,`Up to 250 bytes`],[`Delay`,`A few milliseconds`],[`Peers`,`Up to 20 boards`],[`Delivery report`,`Only for messages sent to one address`]],params:[{key:`apart`,part:`boardB`,label:`Distance apart`,type:`range`,min:1,max:300,step:1,value:10,unit:`m`},{key:`auto`,part:`boardB`,label:`Press the buttons for me while running`,type:`toggle`,value:!0}],code:`#include <WiFi.h>
#include <esp_now.h>

// every board in range, so both boards run this same sketch
uint8_t everyone[] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};
const int BUTTON = 0;  // the BOOT button
const int LED = 2;     // the blue LED
bool lit = false;
bool last = false;

// runs whenever a message arrives
void onReceive(const esp_now_recv_info_t* info, const uint8_t* data, int len) {
  digitalWrite(LED, data[0]);
  Serial.printf("Got %d (%d dBm)\\n", data[0], info->rx_ctrl->rssi);
}

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  WiFi.mode(WIFI_STA);  // ESP-NOW uses the Wi-Fi radio
  Serial.println(WiFi.macAddress());

  esp_now_init();
  esp_now_register_recv_cb(onReceive);
  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, everyone, 6);
  esp_now_add_peer(&peer);
}

void loop() {
  bool now = digitalRead(BUTTON) == LOW;  // pressed?
  if (now && !last) {
    lit = !lit;
    esp_now_send(everyone, (uint8_t*)&lit, 1);
    Serial.printf("Sent %d\\n", lit);
    delay(30);  // debounce
  }
  last = now;
}`,callouts:[{anchor:`antenna`,icon:`wifi`,title:`ESP-NOW`,body:`Straight to the other board, no router.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:boardB:led`,icon:`bulb`,title:`Board B’s LED`,body:`Switched by board A’s button.`,x:-162,y:-350,w:250,side:`bottom`,at:200,leg:30,ring:!0},{anchor:`part:boardB`,icon:`chip`,title:`Board B`,body:`Same sketch. Drag it away to test the range.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`bootEdge`,passive:!0,icon:`button`,title:`BOOT · GPIO 0`,body:`Click and hold it to send.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0}],sim:`espnow`},{id:`project`,title:`Smart parking bay`,cardTitle:`15. Smart parking bay`,thumb:`bay`,heading:`Smart parking bay`,lede:`Put it all together. The distance sensor watches a parking bay, a traffic light guides the driver in — green, then yellow, then red to stop — and the bay tells your phone whether it is free or taken, over Wi-Fi. Click the lights to move the thresholds.`,features:[[`sensor`,`Measures the gap as in lesson 10`],[`lights`,`Comparisons choose one of three lights`],[`wifi`,`Serves FREE or TAKEN to your phone`]],pinout:[[`3V3 · GND`,`Sensor power`,`Both go to the rails and are linked to the sensor; the lights share the − rail.`,`#d64a3a`],[`GPIO 5 · 18`,`Trig · Echo`,`Same as lesson 10.`,`#3d6fc4`],[`GPIO 21`,`Red`,`Stop: the car is far enough in.`,`#ee7f62`],[`GPIO 22`,`Yellow`,`Slow down: the car is in the bay.`,`#f0b53a`],[`GPIO 23`,`Green`,`Come on in: the bay is free.`,`#3fae6a`]],example:[`<code>setup()</code> joins the Wi-Fi, as in lesson 4, and answers requests for the page at <code>/</code>.`,`<code>loop()</code> measures the gap as in lesson 10. No echo gives 0, which means nothing is there, so it counts as far away.`,`A comparison like <code>cm &gt; 30</code> is true (1) or false (0): written to a pin it turns that light on or off, and only one can be true at a time.`,`The page tells the phone to reload every 2 s; each time <code>server.handleClient()</code> answers FREE or TAKEN.`],specs:[[`Parts`,`ESP32, HC-SR04P, traffic light module`],[`Wires`,`7 jumpers, 3 links`],[`Taken`,`Car within the green threshold`],[`Update rate`,`≈ 15 times a second`],[`Phone`,`Any browser on the same Wi-Fi`]],params:[{key:`gap`,part:`obstacle`,label:`Distance`,type:`range`,min:5,max:50,step:1,value:40,unit:`cm`},{key:`sweep`,part:`obstacle`,label:`Park and drive off while running`,type:`toggle`,value:!0},{key:`far`,part:`lights`,label:`Green beyond`,type:`range`,min:10,max:50,step:1,value:30,unit:`cm`},{key:`near`,part:`lights`,label:`Red within`,type:`range`,min:3,max:45,step:1,value:15,unit:`cm`}],constrain(e,t){e.near>=e.far&&(t===`near`?e.far=Math.min(50,e.near+1):e.near=Math.max(3,e.far-1))},code:`#include <WiFi.h>
#include <WebServer.h>

const int TRIG = 5, ECHO = 18;
const int RED = 21, YLW = 22, GRN = 23;
WebServer server(80);
long cm = 400;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(RED, OUTPUT);
  pinMode(YLW, OUTPUT);
  pinMode(GRN, OUTPUT);
  WiFi.begin("your-network", "your-password");
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.println(WiFi.localIP());

  server.on("/", []() {
    String bay = cm <= {{far}} ? "TAKEN" : "FREE";
    server.send(200, "text/html",
      "<meta http-equiv='refresh' content='2'><h1>Bay 1: " + bay + "</h1>");
  });
  server.begin();
}

void loop() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  cm = pulseIn(ECHO, HIGH, 30000) / 58;
  if (cm == 0) cm = 400;  // no echo: nothing there

  digitalWrite(GRN, cm > {{far}});
  digitalWrite(YLW, cm > {{near}} && cm <= {{far}});
  digitalWrite(RED, cm <= {{near}});
  server.handleClient();
  delay(60);
}`,callouts:[{anchor:`antenna`,icon:`wifi`,title:`Web Server`,body:`Runs on the ESP32 itself.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:sensor`,icon:`sensor`,wide:!0,title:`Distance Sensor`,body:`Watches the bay, as in lesson 10.`,x:-162,y:-350,w:250,side:`bottom`,at:200,leg:30,ring:!0},{anchor:`part:phone`,icon:`phone`,title:`Your Phone`,body:`Shows the bay: free or taken.`,x:290,y:-350,w:238,side:`bottom`,at:120,leg:30,ring:!0},{anchor:`part:lights`,icon:`lights`,title:`Traffic Light`,body:`Click it to change the thresholds.`,x:270,y:160,w:238,side:`top`,at:30,leg:40,ring:!0},{anchor:`part:obstacle`,icon:`car`,wide:!0,title:`The Car`,body:`Drag it into the bay and out again.`,x:-498,y:130,w:250,side:`right`,at:46,leg:40,ring:!0}],sim:`project`},{id:`pump`,title:`Automatic water pump`,cardTitle:`16. Water pump`,thumb:`tank`,heading:`Automatic water pump`,lede:`A tank that fills itself. A probe in the lid measures the water; at the low mark the ESP32 clicks a relay that runs a mains pump, and at the high mark it stops. Your phone shows the level over Wi-Fi.`,features:[[`sensor`,`Level from an ultrasonic echo, 0–100 %`],[`logic`,`On at the low mark, off at the high mark`],[`phone`,`Check the tank from your phone`]],pinout:[[`3V3 · GND`,`Sensor board 5V · GND`,`A JSN-SR04T v3 runs on 3.3 V too (older ones need 5 V).`,`#d64a3a`],[`GPIO 18 · 19`,`Sensor board Trig · Echo`,`Times the echo off the water. The probe’s own cable runs to the tank.`,`#f0b53a`],[`VIN · GND2`,`Relay VCC · GND`,`5 V for the relay’s coil, from the other header.`,`#d64a3a`],[`GPIO 27`,`Relay IN`,`HIGH switches the pump on.`,`#f0a53a`],[`COM → NO`,`Mains live → pump`,`The relay breaks the live wire; neutral goes straight to the pump.`,`#8a5a3c`]],example:[`<code>readLevel()</code> times the echo down to the water and <code>map()</code>s the distance onto 0–100 %: EMPTY_CM is 0 %, FULL_CM is 100 %. No echo reads as full, so the pump stays off.`,`At the low mark the pump starts; at the high mark it stops. In between it keeps doing what it was doing: that gap (hysteresis) stops it switching on and off every second.`,`<code>digitalWrite(RELAY, pumping)</code> powers the relay’s coil, and its contacts switch the pump’s mains power.`,`The page at <code>/</code> shows the level on your phone and reloads itself every 2 s.`],specs:[[`Relay`,`5 V coil · contacts 10 A, 250 V AC`],[`Pump`,`230 V AC, 370 W (1.6 A)`],[`Level sensor`,`JSN-SR04T, waterproof, 25–450 cm`],[`Relay input`,`On when IN is HIGH (some modules are the other way round)`],[`Safety`,`Mains only inside a closed, earthed box. Practise with a 12 V pump.`]],params:[{key:`level`,part:`tank`,label:`Water in the tank`,type:`range`,min:0,max:100,step:1,value:40,unit:`%`}],code:`#include <WiFi.h>
#include <WebServer.h>

const char* SSID = "HomeWiFi";
const char* PASS = "your-password";
const int TRIG = 18, ECHO = 19;
const int RELAY = 27;      // HIGH = pump on
const int EMPTY_CM = 150;  // sensor to the water, tank empty
const int FULL_CM = 30;    // ...and tank full

WebServer server(80);
int level = 0;             // % full
bool pumping = false;

int readLevel() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long cm = pulseIn(ECHO, HIGH, 30000) / 58;
  return constrain(map(cm, EMPTY_CM, FULL_CM, 0, 100), 0, 100);
}

void page() {
  String html = "<meta http-equiv='refresh' content='2'>";
  html += "<h1>Tank " + String(level) + "%</h1>";
  html += "<meter value='" + String(level) + "' max='100'></meter>";
  html += pumping ? "<p>Pump ON</p>" : "<p>Pump off</p>";
  server.send(200, "text/html", html);
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(RELAY, OUTPUT);
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.println(WiFi.localIP());
  server.on("/", page);
  server.begin();
}

void loop() {
  level = readLevel();
  bool was = pumping;
  if (level <= ${s.low}) pumping = true;    // low: fill it up
  if (level >= ${s.high}) pumping = false;  // full: stop
  if (pumping != was) Serial.printf("%d%%: pump %s\\n", level, pumping ? "ON" : "off");
  digitalWrite(RELAY, pumping);
  server.handleClient();
  delay(200);
}`,callouts:[{anchor:`part:phone`,icon:`phone`,title:`Your Phone`,body:`Shows the level over Wi-Fi.`,x:-498,y:-330,w:236,side:`bottom`,at:117,leg:30,ring:!0},{anchor:`part:probe`,icon:`sensor`,wide:!0,title:`Level Sensor`,body:`Times an echo off the water.`,x:290,y:-350,w:236,side:`bottom`,at:40,leg:30,ring:!0},{anchor:`part:tank`,icon:`ruler`,title:`Low & High Marks`,body:`Pump on at ${s.low} %, off at ${s.high} %.`,x:290,y:210,w:238,side:`top`,at:60,leg:30,ring:!0},{anchor:`part:relay`,icon:`bolt`,title:`Relay`,body:`GPIO 27 switches the pump’s mains.`,x:-498,y:180,w:250,side:`top`,at:230,leg:40,ring:!0},{anchor:`part:pump`,icon:`motor`,title:`Pump · 230 V`,body:`Its fan spins and water flows while it runs.`,x:0,y:-350,w:236,side:`bottom`,at:148,leg:30,ring:!0}],sim:`pump`},{id:`keypad`,title:`Keypad door lock`,cardTitle:`17. Keypad lock`,thumb:`safe`,heading:`Keypad door lock`,lede:`Type the right code and the safe opens. A keypad is a grid of buttons wired in rows and columns: the ESP32 drives one column at a time and listens on the rows, so seven wires read twelve keys. Get the code right and a servo swings its latch away from the handle; get it wrong three times and the buzzer sounds the alarm.`,features:[[`keys`,`Twelve keys on seven wires with the Keypad library`],[`servo`,`A servo latch holds the door shut`],[`logic`,`Collect the code key by key, check it on #`]],pinout:[[`GPIO 4 · 2 · 15`,`Keypad C1 · C2 · C3`,`The columns: driven LOW one at a time.`,`#f0a53a`],[`GPIO 13 · 14 · 27 · 33`,`Keypad R1 – R4`,`The rows, with pull-ups: a pressed key pulls its row LOW while its column is LOW.`,`#2aa38d`],[`GPIO 26`,`Servo orange wire`,`The latch: 0° locked, 90° open.`,`#f0a53a`],[`VIN · GND`,`Servo red · brown`,`5 V from USB for the servo’s motor.`,`#d64a3a`],[`GPIO 18`,`+ leg of the buzzer`,`A click for each key, a buzz for a wrong code.`,`#ef8a3a`]],example:[`Each key joins one row to one column. <code>keypad.getKey()</code> drives the columns LOW in turn and watches the rows: the row that goes LOW with a column names the key.`,`Digits are added to <code>typed</code>. <code>*</code> starts again and <code>#</code> checks it against <code>CODE</code>.`,`The right code turns the latch to 90°, clear of the handle, so the door can open. After a while it turns back to 0° and the safe is locked again.`,`A wrong code gives a low buzz; three wrong in a row give a long alarm, and the count starts again.`],specs:[[`Keypad`,`3 × 4 membrane, 7 pins`],[`Library`,`Keypad, by Mark Stanley and Alexander Brevig`],[`Servo`,`SG90: 0° locked, 90° open`],[`Buzzer`,`Passive piezo, driven with tone()`],[`Tip`,`GPIO 34–39 can’t be keypad pins: they have no pull-ups`]],params:[{key:`code`,part:`keypad`,label:`The code`,type:`choice`,value:`2580`,options:[`2580`,`1234`,`7391`,`0420`].map(e=>({value:e,label:e,code:{text:`"${e}"`}}))},{key:`open`,part:`safe`,label:`Stay open for`,type:`range`,min:2e3,max:8e3,step:500,value:4e3,unit:`ms`}],code:`#include <Keypad.h>
#include <ESP32Servo.h>

const char KEYS[4][3] = {
  {'1', '2', '3'},
  {'4', '5', '6'},
  {'7', '8', '9'},
  {'*', '0', '#'},
};
byte rows[4] = {13, 14, 27, 33};
byte cols[3] = {4, 2, 15};
Keypad keypad(makeKeymap(KEYS), rows, cols, 4, 3);

const String CODE = {{code.text}};
const int BUZZER = 18;
Servo latch;
String typed = "";
int wrong = 0;

void setup() {
  latch.attach(26);
  latch.write(0);  // locked
}

void loop() {
  char key = keypad.getKey();
  if (!key) return;
  tone(BUZZER, 2000, 30);  // a click for each key

  if (key == '*') {
    typed = "";  // start again
  } else if (key != '#') {
    typed += key;
  } else if (typed == CODE) {
    wrong = 0;
    latch.write(90);  // unlock
    delay({{open}});
    latch.write(0);   // and lock again
    typed = "";
  } else {
    wrong++;
    tone(BUZZER, 300, wrong == 3 ? 2000 : 400);
    if (wrong == 3) wrong = 0;  // the alarm, then a fresh start
    typed = "";
  }
}`,callouts:[{anchor:`part:keypad`,icon:`keys`,wide:!0,title:`Keypad`,body:`Click the keys: the code, then #.`,x:270,y:160,w:238,side:`auto`,ring:!0},{anchor:`part:safe:latch`,icon:`servo`,title:`Servo Latch`,body:`Holds the handle shut until the code is right.`,x:-498,y:130,w:250,side:`top`,at:150,leg:40,ring:!0},{anchor:`pin:G13`,icon:`pins`,wide:!0,title:`Rows · Columns`,body:`Seven wires read twelve keys.`,x:-162,y:-350,w:250,side:`bottom`,at:160,leg:30,ring:!0},{anchor:`part:buzzer`,icon:`speaker`,title:`Buzzer`,body:`A click for every key, a buzz when it’s wrong.`,x:290,y:-350,w:238,side:`bottom`,at:40,leg:30,ring:!0}],sim:`keypad`},{id:`solar`,title:`Sun-tracking solar panel`,cardTitle:`18. Solar tracker`,thumb:`solar`,heading:`Sun-tracking solar panel`,lede:`A solar panel makes the most power when it faces the sun, so this one turns to follow it. Two light sensors sit on top, either side of a small divider: facing the light, they read the same; turned away, the divider shades one of them. The ESP32 compares the two and turns the servo a degree towards the brighter side, again and again.`,features:[[`sun`,`Two light sensors and a divider find the light`],[`servo`,`Turn the panel a degree at a time`],[`logic`,`A dead zone stops it jittering`]],pinout:[[`GPIO 15 · 4`,`Sensors L · R`,`More light, a higher reading (0–4095).`,`#3fae6a`],[`3V3 · GND`,`Sensors VCC · GND`,`Power for the light sensors.`,`#d64a3a`],[`GPIO 13`,`Servo orange wire`,`The angle to turn to.`,`#f0a53a`],[`VIN · GND`,`Servo red · brown`,`5 V from USB for the motor, and ground.`,`#7a5034`]],example:[`Each light sensor is a light-dependent resistor with a 10 kΩ resistor: the more light, the higher <code>analogRead()</code> reads, up to 4095.`,`The black divider between them sticks out towards the light. Face the sun and both see it equally; turn away and its shadow falls across one of them.`,`So the sketch only compares the two. Brighter on the right, it turns a degree right; brighter on the left, a degree left. Each step brings the readings closer together: that’s a feedback loop.`,`The two never read exactly the same, so without a dead zone the panel would twitch back and forth for ever. Set <code>DEAD_ZONE</code> to 0 and watch it jitter.`,`GPIO 15 and 4 are on ADC2, the ESP32’s second analog converter, which works as long as Wi-Fi is off. This sketch doesn’t use Wi-Fi.`],specs:[[`Sensors`,`2 × LDR with 10 kΩ`],[`Divider`,`9 mm deep, between them`],[`Servo`,`SG90, turned 30–150°`],[`ADC`,`12 bits: 0–4095`],[`Supply`,`Sensors 3.3 V, servo 5 V`]],params:[{key:`deadband`,part:`tracker`,label:`Dead zone`,type:`range`,min:0,max:600,step:10,value:80},{key:`step`,part:`tracker`,label:`Each step waits`,type:`range`,min:5,max:100,step:5,value:20,unit:`ms`},{key:`sun`,part:`sun`,label:`Across the sky`,type:`range`,min:0,max:100,step:1,value:50,unit:`%`},{key:`sweep`,part:`sun`,label:`Move the sun across while running`,type:`toggle`,value:!0}],code:`#include <ESP32Servo.h>

const int EYE_L = 15;     // the left light sensor
const int EYE_R = 4;      // the right one
const int SERVO = 13;     // the servo's orange wire
const int DEAD_ZONE = {{deadband}};
Servo pan;
int angle = 90;           // straight ahead
unsigned long lastPrint = 0;

void setup() {
  Serial.begin(115200);
  pan.attach(SERVO);
  pan.write(angle);
}

void loop() {
  int left = analogRead(EYE_L);
  int right = analogRead(EYE_R);
  int diff = right - left;          // above 0: brighter on the right

  if (diff > DEAD_ZONE && angle < 150) angle++;   // turn right
  if (diff < -DEAD_ZONE && angle > 30) angle--;   // turn left
  pan.write(angle);

  if (millis() - lastPrint >= 500) {   // twice a second
    lastPrint = millis();
    Serial.printf("L %d  R %d  angle %d\\n", left, right, angle);
  }
  delay({{step}});
}`,callouts:[{anchor:`part:sun`,icon:`sun`,title:`The Sun`,body:`Drag it along its track, east to west.`,x:-498,y:150,w:240,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:tracker:eyes`,icon:`eye`,title:`Light Sensors`,body:`L on GPIO 15, R on GPIO 4. The divider shades one when the panel turns away.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:tracker`,icon:`servo`,title:`Servo · GPIO 13`,body:`Turns the panel. Click it for the dead zone.`,x:288,y:-340,w:240,side:`bottom`,at:60,leg:30,ring:!0},{anchor:`pin:VIN`,icon:`plug`,title:`VIN · GND`,body:`The servo’s 5 V and ground.`,x:300,y:160,w:222,side:`left`,at:46,leg:30,ring:!0}],sim:`solar`},{id:`radar`,title:`Ultrasonic radar`,cardTitle:`19. Radar`,thumb:`radar`,heading:`Ultrasonic radar`,lede:`An HC-SR04P tells you how far away something is, but only straight ahead. Put it on a servo and sweep it from side to side, taking a reading every degree, and you have a radar: the OLED beside it plots each echo where it came from, so the box, the ball and the toy car show up as dots in the right places.`,features:[[`sensor`,`Time an echo with <code>pulseIn()</code>`],[`servo`,`Sweep the sensor a degree at a time`],[`console`,`Plot every reading as a dot on the OLED`]],pinout:[[`GPIO 15 · 4`,`Sensor Trig · Echo`,`A 10 µs pulse out; HIGH for as long as the echo takes.`,`#3fae6a`],[`GPIO 21 · 22`,`OLED SDA · SCL`,`I2C, on the ESP32’s usual pins, through the breadboard.`,`#3d6fc4`],[`3V3 · GND`,`Breadboard rails`,`The sensor and the OLED both take their power from here.`,`#d64a3a`],[`GPIO 13 · VIN · GND`,`Servo orange · red · brown`,`The angle, and 5 V for the motor.`,`#f0a53a`]],example:[`<code>distanceCm()</code> sends a 10 µs pulse on Trig and times how long Echo stays HIGH: sound takes about 58 µs to go a centimetre and back.`,`For every degree from 20° to 160° the sketch turns the servo, gives it a moment, takes a reading and keeps it in <code>seen[]</code>, one slot for each angle.`,`Then it redraws the screen: the radar at the top looking down it, the beam at the angle it’s at, and a dot for every reading closer than <code>RANGE</code>. <code>cos</code> and <code>sin</code> turn an angle and a distance into x and y.`,`After each sweep it prints the nearest thing it saw. The ball reads less steadily than the box: its round surface scatters the sound.`,`The sensor is mounted upside down, so its pins point up and its four wires, kept together like a ribbon, stay clear of the servo however far it turns.`,`The board has only one 3V3 pin, so it goes to the breadboard’s + rail and GND to the − rail: the sensor and the OLED both take their power from there. <code>Wire.begin()</code> puts I2C on GPIO 21 (SDA) and 22 (SCL).`],specs:[[`Sensor`,`HC-SR04P, 3.3 V`],[`Range`,`2–400 cm`],[`Beam`,`About 15° wide`],[`Servo`,`SG90, swept 20–160°`],[`Screen`,`1.3" SH1106 OLED, 128 × 64`]],params:[{key:`range`,part:`oled`,label:`Screen reaches`,type:`range`,min:30,max:60,step:5,value:50,unit:`cm`},{key:`step`,part:`radar`,label:`Each degree takes`,type:`range`,min:5,max:40,step:1,value:12,unit:`ms`},{key:`car`,part:`car`,label:`Along the road`,type:`range`,min:0,max:100,step:1,value:30,unit:`%`},{key:`sweep`,part:`car`,label:`Drive the car to and fro while running`,type:`toggle`,value:!0}],code:`#include <ESP32Servo.h>
#include <Adafruit_SH110X.h>

const int SERVO = 13;     // the servo's orange wire
const int TRIG = 15;
const int ECHO = 4;
const int RANGE = {{range}};       // cm at the edge of the screen
Servo turn;
Adafruit_SH1106G display(128, 64, &Wire);
int seen[181];            // the last reading at each angle (0: none)

int distanceCm() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 25000);   // 0 if no echo
  return us / 58;
}

void look(int a) {
  turn.write(a);
  delay({{step}});
  seen[a] = distanceCm();

  display.clearDisplay();
  display.drawCircle(64, 0, 63, SH110X_WHITE);   // the radar at the top,
  display.drawCircle(64, 0, 31, SH110X_WHITE);   // looking down the screen
  float r = a * PI / 180;
  display.drawLine(64, 0, 64 + 63 * cos(r), 63 * sin(r), SH110X_WHITE);
  for (int i = 20; i <= 160; i++) {
    if (seen[i] > 0 && seen[i] < RANGE) {
      float k = seen[i] * 63.0 / RANGE, b = i * PI / 180;
      display.fillCircle(64 + k * cos(b), k * sin(b), 1, SH110X_WHITE);
    }
  }
  display.display();
}

// after each sweep, the nearest thing it saw
void nearest() {
  int best = -1;
  for (int i = 20; i <= 160; i++) {
    if (seen[i] > 0 && seen[i] < RANGE && (best < 0 || seen[i] < seen[best])) best = i;
  }
  if (best < 0) Serial.println("Nothing in range");
  else Serial.printf("Nearest: %d cm at %d°\\n", seen[best], best);
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  turn.attach(SERVO);
  Wire.begin();                           // SDA 21, SCL 22
  display.begin(0x3C, true);
}

void loop() {
  for (int a = 20; a <= 160; a++) look(a);
  nearest();
  for (int a = 160; a >= 20; a--) look(a);
  nearest();
}`,callouts:[{anchor:`part:radar:sensor`,icon:`sensor`,title:`HC-SR04P`,body:`Upside down on the servo. Trig to GPIO 15, Echo to GPIO 4.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:radar`,icon:`servo`,title:`Servo · GPIO 13`,body:`Sweeps the sensor. Click it for how long each degree takes.`,x:288,y:-340,w:240,side:`bottom`,at:60,leg:30,ring:!0},{anchor:`part:oled`,icon:`console`,title:`Radar Screen`,body:`A 1.3" OLED on I2C (GPIO 21, 22). Every echo is a dot.`,x:292,y:160,w:236,side:`left`,at:46,leg:30,ring:!0},{anchor:`part:car`,icon:`car`,title:`Toy Car`,body:`Drag it along the road and watch its echo move.`,x:-498,y:150,w:240,side:`right`,at:46,leg:30,ring:!0}],sim:`radar`},{id:`stepper`,title:`Pick and place`,cardTitle:`20. Pick and place`,thumb:`stepper`,heading:`Stepper pick-and-place`,lede:`A stepper motor doesn’t just spin: every pulse turns it exactly one step, 200 to a turn. Put it on a lead screw and you have one axis of a CNC machine, accurate to a twenty-fifth of a millimetre. This one carries an electromagnet: press a button and it picks a steel ball off the feeder and drops it in that bin.`,features:[[`motor`,`Count steps with AccelStepper`],[`switch`,`Find home with a limit switch`],[`magnet`,`Pick up and drop with a magnet`]],pinout:[[`GPIO 19 · 18`,`Driver STEP · DIR`,`A pulse on STEP for every step; DIR says which way.`,`#8a63c9`],[`GPIO 22`,`Limit switch`,`Pulled up, so it reads LOW when the carriage is home.`,`#f0a53a`],[`GPIO 23`,`Magnet SIG`,`HIGH switches the magnet on.`,`#f0b53a`],[`GPIO 25 · 26 · 27`,`Buttons 1 · 2 · 3`,`Pulled up; LOW while you hold one.`,`#2aa38d`],[`12 V · 3V3 · GND`,`Driver power`,`12 V on the back rails runs the motor and the magnet; 3.3 V runs the driver’s logic.`,`#d64a3a`]],example:[`The motor turns 1.8° a step, 200 steps a turn, and the lead screw moves the carriage 8 mm a turn: 25 steps for every millimetre. The sketch works in millimetres from home.`,`A stepper can’t tell where it is when it powers up, so <code>home()</code> creeps towards the limit switch until it closes and calls that step 0. From then on it knows exactly where it is by counting.`,`<code>runToNewPosition()</code> moves the way a machine should: it speeds up at <code>setAcceleration()</code>, cruises at <code>setMaxSpeed()</code> and slows down to stop on the very step. Turn the acceleration right down to see the ramps.`,`The A4988 turns each pulse on STEP into the right currents in the motor’s two coils, taking them from the 12 V supply; the ESP32 only sends pulses. The 100 µF capacitor across the supply catches the spikes the coils kick back.`,`The magnet module has its own transistor: SIG HIGH and it pulls the ball up off its seat. The next ball rolls in once the carriage moves on. Click the feeder to put the balls back.`],specs:[[`Motor`,`NEMA 17, 1.8° a step`],[`Lead screw`,`T8, 8 mm a turn: 25 steps a mm`],[`Driver`,`A4988, full steps`],[`Travel`,`106 mm`],[`Supply`,`12 V 2 A adapter`]],params:[{key:`speed`,part:`axis`,label:`Top speed`,type:`range`,min:10,max:60,step:5,value:40,unit:`mm/s`},{key:`accel`,part:`axis`,label:`Speeds up at`,type:`range`,min:20,max:400,step:10,value:150,unit:`mm/s²`},{key:`hold`,part:`axis`,label:`Magnet settles for`,type:`range`,min:100,max:800,step:50,value:300,unit:`ms`},{key:`auto`,part:`pad`,label:`Press the buttons in turn while running`,type:`toggle`,value:!0}],code:`#include <AccelStepper.h>

const int STEP = 19;      // to the driver
const int DIR = 18;
const int HOME = 22;      // the limit switch, to GND
const int MAGNET = 23;    // the magnet module's SIG
const int BUTTONS[] = {25, 26, 27};
const float STEPS_PER_MM = 25;    // 200 steps a turn, 8 mm a turn
const float PICK = 10;            // mm from home
const float BINS[] = {44, 74, 104};
AccelStepper axis(AccelStepper::DRIVER, STEP, DIR);

// Move to mm from home: speed up, cruise, slow down, stop on the step.
void goTo(float mm) {
  axis.runToNewPosition(mm * STEPS_PER_MM);
}

// Creep back until the switch closes: that is step 0.
void home() {
  axis.setSpeed(-20 * STEPS_PER_MM);
  while (digitalRead(HOME) == HIGH) axis.runSpeed();
  axis.setCurrentPosition(0);
  Serial.println("Home");
}

void setup() {
  Serial.begin(115200);
  pinMode(HOME, INPUT_PULLUP);
  pinMode(MAGNET, OUTPUT);
  for (int b : BUTTONS) pinMode(b, INPUT_PULLUP);
  axis.setMaxSpeed({{speed}} * STEPS_PER_MM);        // mm/s
  axis.setAcceleration({{accel}} * STEPS_PER_MM);    // mm/s²
  home();
  goTo(PICK);
}

void loop() {
  for (int i = 0; i < 3; i++) {
    if (digitalRead(BUTTONS[i]) == LOW) {
      digitalWrite(MAGNET, HIGH);    // pick up the ball under it
      delay({{hold}});
      goTo(BINS[i]);
      digitalWrite(MAGNET, LOW);     // and let it go
      delay({{hold}});
      Serial.printf("Ball into bin %d\\n", i + 1);
      goTo(PICK);
    }
  }
}`,callouts:[{anchor:`part:axis:carriage`,icon:`magnet`,title:`Magnet · GPIO 23`,body:`Picks a ball up off the feeder and lets it go over a bin.`,x:-498,y:-330,w:250,side:`right`,at:46,leg:30,ring:!0},{anchor:`part:axis:motor`,icon:`motor`,title:`Stepper · A4988`,body:`STEP on GPIO 19, DIR on 18: 25 steps a millimetre.`,x:288,y:-340,w:240,side:`bottom`,at:60,leg:30,ring:!0},{anchor:`part:axis:switch`,icon:`switch`,title:`Limit Switch`,body:`GPIO 22 reads LOW at home: that is step 0.`,x:292,y:-150,w:236,side:`left`,at:46,leg:30,ring:!0},{anchor:`part:pad`,icon:`button`,title:`Buttons`,body:`GPIO 25, 26, 27. Press one to send a ball to that bin.`,x:-498,y:150,w:240,side:`auto`,ring:!0}],sim:`stepper`}];function d(e){return Object.fromEntries((e.params??[]).map(e=>[e.key,e.value]))}function f(e,t){return p(e,t).replace(/\{\{(\w+)\}\}/g,(e,n)=>String(t[n]??``))}function p(e,t){return e.code.replace(/\{\{(\w+)\.(\w+)\}\}/g,(n,r,i)=>((e.params?.find(e=>e.key===r))?.options?.find(e=>e.value===t[r]))?.code?.[i]??``)}
export {
  u as REFERENCE_LESSONS_RAW,
  d as getDefaultRefValues,
  f as renderPlainRefCode,
  p as renderTemplateRefCode,
};
