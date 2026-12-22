#!/usr/bin/env node
/* Makes the DC motor PI speed-control example (Control Engineering project): System model (.cesys), breadboard, circuit
   and app/system-examples.js (together with the CareWatch example). Usage: node build/make-dcpi.js [outDir] */
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'app');
const BB = require(path.join(A, 'bb-core.js')); require(path.join(A, 'parts-extra.js'));
const S = require(path.join(A, 'system-core.js'));
const out = process.argv[2] || path.join(__dirname, '..', 'dist-examples');
fs.mkdirSync(out, { recursive: true });
const pr = S.newProject('DC motor PI speed control', 'uno');
const mk = (key, label) => { S.addPart(pr, key); const p = pr.parts[pr.parts.length - 1]; if (label) p.label = label; return p; };
const link = (a, i, to) => S.setLink(pr, a.id + ':' + i, to);
const B = leg => 'B:' + leg, P = (p, i) => 'P:' + p.id + ':' + i;
const ps = mk('supply', 'Bench supply 12 V (current limit 1-2 A)');
const dr = mk('l298n', 'Motor driver L298N');
const mo = mk('motor:jga25', 'JGA25-370 gear motor 12 V');
const en = mk('jgaenc', 'Hall encoder (on the motor shaft)');
/* Uno legs: D0..D13 = 0..13, A0..A5 = 14..19, 5V 20, 3.3V 21, GND 22 */
/* L298N pins: 0 ENA 1 IN1 2 IN2 3 IN3 4 IN4 5 ENB 6 +12V 7 GND 8 +5V 9 OUT1 10 OUT2 11 OUT3 12 OUT4 */
link(ps, 0, P(dr, 6)); link(ps, 1, P(dr, 7));
link(dr, 7, B(22));                        /* common ground with the Arduino */
link(dr, 0, B(5)); link(dr, 1, B(7)); link(dr, 2, B(8));    /* D5 PWM -> ENA, D7 -> IN1, D8 -> IN2 */
link(dr, 9, P(mo, 0)); link(dr, 10, P(mo, 1));
link(en, 0, B(20)); link(en, 1, B(22)); link(en, 2, B(2)); link(en, 3, B(3));  /* encoder A -> D2, B -> D3 */
pr.code = `// PI speed control of a DC motor (Control Engineering project). Uno + L298N + JGA25-370 with Hall encoder.
// D5 = PWM (ENA), D7 = IN1, D8 = IN2 (one direction only), D2/D3 = encoder A/B.
const int ENA = 5, IN1 = 7, IN2 = 8, ENC_A = 2, ENC_B = 3;
const float N = 44.0;               // encoder ticks per output-shaft turn: measure/check your motor (CPR x gear ratio)
const float Ts = 0.02;              // sample time, 20 ms
volatile long ticks = 0;
float Kp = 0.002, Ki = 0.01;        // from pole placement: Kp = (2*zeta*wn*tau - 1)/K, Ki = tau*wn^2/K (use YOUR K and tau)
float ref = 100.0;                  // reference speed in rpm
float I = 0, d0 = 0;                // integrator and duty offset (duty is 0..1)

void onA() { ticks += (digitalRead(ENC_A) == digitalRead(ENC_B)) ? 1 : -1; }

void setup() {
  Serial.begin(115200);
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENC_A, INPUT_PULLUP); pinMode(ENC_B, INPUT_PULLUP);
  digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW);
  attachInterrupt(digitalPinToInterrupt(ENC_A), onA, CHANGE);
}

void loop() {
  static unsigned long t0 = millis();
  static long last = 0;
  if (millis() - t0 >= (unsigned long)(Ts * 1000)) {
    t0 += (unsigned long)(Ts * 1000);
    noInterrupts(); long n = ticks; interrupts();
    float rpm = 60.0 * (n - last) / (N * Ts);   // speed in rpm
    last = n;
    float e = ref - rpm;
    float Istar = I + Ki * Ts * e;
    float d = d0 + Kp * e + Istar;
    if (d > 1.0) { d = 1.0; if (e < 0) I = Istar; }           // conditional integration (anti-windup)
    else if (d < 0.0) { d = 0.0; if (e > 0) I = Istar; }
    else I = Istar;
    analogWrite(ENA, (int)(d * 255));
    Serial.print(millis()); Serial.print(','); Serial.print(ref); Serial.print(','); Serial.print(rpm); Serial.print(','); Serial.println(d);
    if (Serial.available() && Serial.read() == 's') { ref = 0; I = 0; analogWrite(ENA, 0); }   // serial 's' = stop
  }
}
`;
pr.codeEdited = true;
fs.writeFileSync(path.join(out, 'DC-motor-PI.cesys'), JSON.stringify(pr, null, 1));
const bbk = S.toBreadboard(pr), ci = S.toCircuit(pr), dg = S.toDiagram(pr);
for (const d of [bbk, ci]) for (const p of d.parts || d.comps || []) if (p.type === 'supply') (p.props = p.props || {}).volts = 12;
fs.writeFileSync(path.join(out, 'DC-motor-PI-breadboard.json'), JSON.stringify(bbk, null, 1));
fs.writeFileSync(path.join(out, 'DC-motor-PI-circuit.json'), JSON.stringify(ci, null, 1));
console.log('parts', pr.parts.length, 'breadboard parts', bbk.parts.length, 'wires', (bbk.wires || []).length, 'circuit comps', (ci.comps || []).length);
const ex = [];
try { const t = fs.readFileSync(path.join(A, 'system-examples.js'), 'utf8'); ex.push(...JSON.parse(t.slice(t.indexOf('[')).trim().replace(/;$/, ''))); } catch (e) { console.error(e.message); }
const i = ex.findIndex(x => x.id === 'dcpi'); const rec = { id: 'dcpi', name: 'DC motor PI speed control (Uno + L298N + encoder)', project: pr };
if (i >= 0) ex[i] = rec; else ex.push(rec);
fs.writeFileSync(path.join(A, 'system-examples.js'), '/* examples of the System model tool (made by build/make-carewatch.js and build/make-dcpi.js) */\nwindow.SYS_EXAMPLES = ' + JSON.stringify(ex) + ';\n');
