#!/usr/bin/env node
/* Makes the CareWatch example: the System model (.cesys), the 3D scene (.ce3d) and app/system-examples.js.
   CareWatch = Taif University capstone, elderly fall detection (camera unit + wristband, late fusion).
   Usage: node build/make-carewatch.js [outDir] */
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'app');
const BB = require(path.join(A, 'bb-core.js')); require(path.join(A, 'parts-extra.js'));
const S = require(path.join(A, 'system-core.js'));
const out = process.argv[2] || path.join(__dirname, '..', 'dist-examples');
fs.mkdirSync(out, { recursive: true });

/* ---------------- System model ---------------- */
const pr = S.newProject('CareWatch - elderly fall detection', 'xiaoc3');
const mk = (key, label) => { S.addPart(pr, key); const p = pr.parts[pr.parts.length - 1]; if (label) p.label = label; return p; };
const k = (p, i) => p.id + ':' + i;
const link = (a, i, to) => S.setLink(pr, k(a, i), to);
const B = leg => 'B:' + leg;
const P = (p, i) => 'P:' + k(p, i);
/* XIAO ESP32-C3 legs: 0 D0 1 D1 2 D2 3 D3 4 D4 5 D5 6 D6 7 BAT- 8 5V 9 GND 10 3V3 11 D10 12 D9 13 D8 14 D7 15 BAT+ */
const hr = mk('max30102f', 'Heart rate and SpO2 (MAX30102)');
const imu = mk('icm42688', 'IMU ICM-42688-P');
const btn = mk('btnok', 'I am OK button');
const led = mk('ledres', 'Status LED + 330 ohm');
const sw = mk('slidesw', 'ON/OFF switch');
const bat = mk('lipo:1s800', 'LiPo 3.7 V 800 mAh');
const ant = mk('bleant', 'BLE antenna');
const cs = mk('wristcase', 'Wristband enclosure (3D printed)');
const ld = mk('wristlid', 'Lid with sensor window');
const st = mk('wriststrap', 'Wrist strap');
const pi = mk('rpi5', 'Raspberry Pi 5 (16 GB)');
const hat = mk('aihat2', 'AI HAT+ 2 (Hailo-10H)');
const cam = mk('elpcam', 'ELP USB 3.0 camera (IMX678)');
const cool = mk('pi5cooler', 'Active Cooler');
const psu = mk('pi5psu', 'Official USB-C power supply');
const ssd = mk('usbssd', 'External USB 3 SSD (optional)');
const sd = mk('microsd', 'microSD card');
const brk = mk('camarm', 'Camera wall bracket');

/* wristband: I2C (D4 SDA = GPIO6, D5 SCL = GPIO7), 3V3, GND */
link(hr, 0, B(10)); link(hr, 1, B(9)); link(hr, 2, B(4)); link(hr, 3, B(5));
link(imu, 0, B(10)); link(imu, 1, B(9)); link(imu, 2, B(4)); link(imu, 3, B(5));
link(btn, 0, B(3)); link(btn, 1, B(9));            /* D3 = GPIO5, internal pull-up */
link(led, 0, B(2)); link(led, 1, B(9));            /* D2 = GPIO4 */
link(bat, 0, P(sw, 1));                            /* battery + goes through the ON/OFF switch */
link(sw, 0, B(15));                                /* switch -> BAT+ pad */
link(bat, 1, B(7));                                /* BAT- pad */
/* camera unit */
link(psu, 0, P(pi, 2)); link(psu, 1, P(pi, 1));
link(cam, 0, P(pi, 3)); link(cam, 1, P(pi, 1));
link(ssd, 0, P(pi, 4)); link(ssd, 1, P(pi, 1));
link(hat, 0, P(pi, 5)); link(hat, 1, P(pi, 0)); link(hat, 2, P(pi, 1));
link(cool, 0, P(pi, 6));
link(sd, 0, P(pi, 7));
pr.code = `// CareWatch wristband (XIAO ESP32-C3): reads MAX30102 + ICM-42688-P over I2C and sends BLE packets to the Raspberry Pi 5.
// SDA = D4 (GPIO 6), SCL = D5 (GPIO 7), "I am OK" button = D3 (GPIO 5, pull-up), status LED = D2 (GPIO 4).
#include <Wire.h>
const int BTN = D3, LED = D2;
void setup() {
  Serial.begin(115200);
  Wire.begin();                 // SDA = D4, SCL = D5
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}
void loop() {
  bool ok = digitalRead(BTN) == LOW;   // pressed = "I am OK" (cancels a pending alert)
  digitalWrite(LED, ok ? HIGH : LOW);
  // here: read the IMU, a = sqrt(ax^2 + ay^2 + az^2), compare with Ath inside the window W,
  // read heart rate (urgency only), send the packet over BLE to the Raspberry Pi 5
  delay(20);
}
`;
pr.codeEdited = true;
fs.writeFileSync(path.join(out, 'CareWatch.cesys'), JSON.stringify(pr, null, 1));

/* check: every conversion must run */
const bbk = S.toBreadboard(pr), dg = S.toDiagram(pr), ci = S.toCircuit(pr);
console.log('cesys parts', pr.parts.length, 'breadboard parts', bbk.parts.length, 'diagram items', (dg.items || dg.objs || []).length, 'circuit comps', ci.comps.length);

/* ---------------- 3D scene ---------------- */
const objs = []; let n = 0;
const uid = () => 'o' + (++n) + Math.random().toString(36).slice(2, 5);
const board = (name, model, pos, rot, color) => objs.push({ id: uid(), kind: 'board', name, color: color || '#0b7fa3', hole: false, pos, rot: rot || [0, 0, 0], size: null, natural: null, params: { model }, exportable: false });
const box = (name, color, pos, size, rot) => objs.push({ id: uid(), kind: 'box', name, color, hole: false, pos, rot: rot || [0, 0, 0], size, params: {}, exportable: true });
const text = (name, t, pos, h, color) => objs.push({ id: uid(), kind: 'text', name, color: color || '#1b2230', hole: false, pos, rot: [0, 0, 0], size: [h * t.length * 0.62, h, 1.5], params: { text: t, font: 'sans' }, exportable: true });

/* floor plate */
box('Table', '#e8ecf2', [0, 0, -7.5], [520, 330, 2]);
/* camera unit, centre (-130, 0). Pi 5 85 x 56, origin at the lower left corner of the board */
const PX = -130, PY = 0;
board('Raspberry Pi 5 (16 GB)', 'Raspberry Pi 5', [PX, PY, 0]);
board('Raspberry Pi Active Cooler', 'Raspberry Pi Active Cooler', [PX - 10, PY + 0.5, 1.4]);
board('Raspberry Pi AI HAT+ 2 (Hailo-10H)', 'Raspberry Pi AI HAT+ 2', [PX - 10, PY, 18]);
board('microSD card', 'microSD card', [PX - 46, PY, -0.5]);
board('Raspberry Pi USB-C power supply', 'Raspberry Pi USB-C power supply', [PX - 20, PY - 110, 0], [0, 0, 90]);
box('USB-C cable (5.1 V)', '#f1f2f4', [PX - 30, PY - 62, 1.6], [4, 64, 3]);
board('External USB 3 SSD', 'USB 3 SSD (external)', [PX + 105, PY - 6, 0], [0, 0, 180]);
box('USB 3 cable (SSD)', '#1d1d1d', [PX + 56, PY - 6, 1.6], [26, 4, 3]);
board('Camera wall bracket', 'Camera wall bracket', [PX + 5, PY + 120, 0]);
board('ELP USB 3.0 camera (IMX678)', 'ELP USB 3.0 camera (IMX678)', [PX + 5, PY + 120, 62.2], [-35, 0, 0]);
box('USB 3.0 cable (camera, along the table)', '#1a1a1a', [PX + 40, PY + 88, 1.6], [70, 4, 3]);
box('USB 3.0 cable (camera, to the Pi)', '#1a1a1a', [PX + 71, PY + 40, 1.6], [4, 100, 3]);

/* wristband, exploded view (skin side down), centre (95, 30) */
const WX = 95, WY = 30;
board('Wristband lid (sensor window)', 'Wristband lid (sensor window)', [WX, WY, 0]);
board('MAX30102 Fermion V2.0 (sensor faces the skin)', 'DFRobot Fermion MAX30102 V2.0', [WX, WY, 18], [180, 0, 0]);
board('LiPo 1S 800 mAh', 'LiPo 1S 800 mAh', [WX, WY - 6, 30]);
board('XIAO ESP32-C3', 'XIAO ESP32-C3', [WX - 9, WY + 7, 52]);
board('ICM-42688-P six-axis IMU', 'ICM-42688-P six-axis IMU', [WX + 12, WY + 7, 52]);
board('BLE antenna (u.FL)', 'BLE antenna (u.FL)', [WX - 4, WY - 14, 52]);
board('"I am OK" button', 'Push button (I am OK)', [WX + 34, WY + 3, 52], [0, 90, 0]);
board('Status LED + resistor', 'Status LED 3 mm with resistor', [WX + 34, WY + 14, 52], [0, 90, 0]);
board('ON/OFF slide switch', 'Slide switch (ON/OFF)', [WX - 34, WY, 52], [0, -90, 0]);
board('Wristband enclosure (3D printed)', 'Wristband enclosure (3D printed)', [WX, WY, 120], [180, 0, 0]);
text('Label exploded', 'Wristband (exploded)', [WX, WY - 45, -5.4], 9);
/* wristband, assembled, centre (200, 30) */
const AX = 200, AY = 30;
board('Wrist strap', 'Wrist strap', [AX, AY, -4.5], [0, 0, 90]);
board('Wristband lid (assembled)', 'Wristband lid (sensor window)', [AX, AY, 0]);
board('Wristband enclosure (assembled)', 'Wristband enclosure (3D printed)', [AX, AY, 24.4], [180, 0, 0]);
board('"I am OK" button (assembled)', 'Push button (I am OK)', [AX + 24, AY + 3, 10], [0, 90, 0]);
board('Status LED (assembled)', 'Status LED 3 mm with resistor', [AX + 24, AY + 14, 10], [0, 90, 0]);
text('Label assembled', 'Wristband', [AX, AY - 45, -5.4], 9);
text('Label camera unit', 'Camera unit', [PX, PY - 150, -5.4], 10);

fs.writeFileSync(path.join(out, 'CareWatch.ce3d'), JSON.stringify({ format: 'CEsim3D', version: 1, name: 'CareWatch', objs, measures: [] }, null, 1));

/* the example list of the System model tool */
fs.writeFileSync(path.join(A, 'system-examples.js'), '/* examples of the System model tool (made by build/make-carewatch.js) */\nwindow.SYS_EXAMPLES = ' + JSON.stringify([{ id: 'carewatch', name: 'CareWatch - elderly fall detection (camera unit + wristband)', project: pr }]) + ';\n');
console.log('wrote', out);
