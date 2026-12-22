/* goBILDA parts (8 mm grid system) and the FTC StarterBot, drawn for the 3D tool.
   Local frame of every part: mm, z up, origin at the centre of the footprint, base at z = 0 (the tool re-centres anyway).
   Sizes follow goBILDA's published numbers (8 mm hole grid, 48 mm channel width, 24 mm per channel hole,
   Yellow Jacket 36 mm can, 8 mm REX shafts); small details (screw heads, chamfers) are simplified. */
import * as THREE from 'three';

const MAT = {};
const mat = (c, metal = 0.1, rough = 0.6, extra) => { const k = c + metal + rough + (extra ? JSON.stringify(extra) : ''); return MAT[k] || (MAT[k] = new THREE.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, ...(extra || {}) })); };
const ALU = '#c9cdd3', BLK = '#1d1d20', YEL = '#f0b400', STEEL = '#aeb4bc';
const D2R = Math.PI / 180;

/* ---------- helpers ---------- */
const mesh = (geo, color, opt = {}) => new THREE.Mesh(geo, mat(color, opt.metal ?? 0.1, opt.rough ?? 0.6, opt.extra));
function put(parent, obj, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { obj.position.set(x, y, z); obj.rotation.set(rx * D2R, ry * D2R, rz * D2R, 'XYZ'); parent.add(obj); return obj; }
const box = (w, d, h, c, o) => { const m = mesh(new THREE.BoxGeometry(w, d, h), c, o); const g = new THREE.Group(); m.position.z = h / 2; g.add(m); return g; };
const cyl = (r, h, c, o, seg = 40) => { const m = mesh(new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2), c, o); const g = new THREE.Group(); m.position.z = h / 2; g.add(m); return g; };
const cone = (r1, r2, h, c, o) => { const m = mesh(new THREE.CylinderGeometry(r2, r1, h, 40).rotateX(Math.PI / 2), c, o); const g = new THREE.Group(); m.position.z = h / 2; g.add(m); return g; };
const tube = (ro, ri, h, c, o) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, 6.2832, false); const hl = new THREE.Path(); hl.absarc(0, 0, ri, 0, 6.2832, true); s.holes.push(hl); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }), c, o); const g = new THREE.Group(); g.add(m); return g; };
/* flat plate in XY (z 0..t), centred in x/y, with round holes */
function plate(w, d, t, holes, c, o) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
  for (const [x, y, r] of holes) { const h = new THREE.Path(); h.absarc(x, y, r, 0, 6.2832, true); s.holes.push(h); }
  const g = new THREE.Group(); g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 10 }), c, o)); return g;
}
/* 8 mm grid of M4 holes (cells = n × m) with the optional 14 mm bearing holes every 3rd cell */
function grid(nx, ny, r = 2.1, big = false) {
  const H = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = (i - (nx - 1) / 2) * 8, y = (j - (ny - 1) / 2) * 8; if (big && i % 3 === 1 && j % 3 === 1) H.push([x, y, 7]); else H.push([x, y, r]); }
  return H;
}
function gearShape(T, ro, rr, bore = 4) {
  const s = new THREE.Shape(); const n = T * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; const k = i % 4; const r = (k === 0 || k === 1) ? ro : rr; const a2 = a; const x = Math.cos(a2) * r, y = Math.sin(a2) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
  const h = new THREE.Path(); h.absarc(0, 0, bore, 0, 6.2832, true); s.holes.push(h); return s;
}

/* ---------- parts (axis of rotating parts = z) ---------- */
export function uChannel(n, low) {
  const L = 24 * n + 24, W = 48, t = 3, h = low ? 24 : 36, g = new THREE.Group();
  const nx = Math.round(L / 8), hw = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < 6; j++) { const x = (i - (nx - 1) / 2) * 8, y = (j - 2.5) * 8; hw.push(i % 3 === 1 && (j === 1 || j === 4) ? [x, y, 7] : [x, y, 2.1]); }
  put(g, plate(L, W, t, hw, ALU, { metal: 0.7, rough: 0.35 }), 0, 0, 0);
  const fhh = h - t, fh = [];
  for (let i = 0; i < nx; i++) for (let y = 4; y < fhh - 2; y += 8) fh.push([(i - (nx - 1) / 2) * 8, y - fhh / 2, 2.1]);
  for (const sg of [1, -1]) put(g, plate(L, fhh, t, fh, ALU, { metal: 0.7, rough: 0.35 }), 0, sg > 0 ? W / 2 : -W / 2 + t, t + fhh / 2, 90, 0, 0);
  g.userData.size = [L, W, h]; return g;
}
export function gridplate(nx, ny) { const g = new THREE.Group(); put(g, plate(nx * 8, ny * 8, 3.2, grid(nx, ny, 2.1, false), '#9aa3ad', { metal: 0.05, rough: 0.35, extra: { transparent: true, opacity: 0.82 } })); return g; }
export function yellowJacket(ratio) {
  const g = new THREE.Group(); const gl = ratio > 40 ? 52 : ratio > 5 ? 40 : 10;
  put(g, cyl(18.5, gl, '#b6a24a', { metal: 0.5, rough: 0.4 }), 0, 0, -gl);                  /* gearbox */
  put(g, cyl(18, 62, STEEL, { metal: 0.6, rough: 0.35 }), 0, 0, -gl - 62);                  /* motor can */
  put(g, cyl(17.5, 6, BLK), 0, 0, -gl - 68);                                                  /* encoder cap */
  put(g, cyl(3.5, 8, '#2a2a2a'), 0, 0, -gl - 76);
  put(g, box(34, 34, 2, '#d9a400', { metal: 0.5 }), 0, 0, -2);                                /* goBILDA-pattern face */
  put(g, cyl(7, 3, '#8f949b', { metal: 0.7 }), 0, 0, 0);
  put(g, cyl(4, 24, '#d6dae0', { metal: 0.8, rough: 0.25 }), 0, 0, 0);                        /* 8 mm REX output shaft */
  for (const sx of [-8, 8]) for (const sy of [-8, 8]) put(g, cyl(2, 1, '#222'), sx, sy, 0);
  const wire = box(3, 3, 60, '#d11'); put(wire, cyl(0.1, 0.1, '#000'), 0, 0, 0); put(g, wire, 0, 14, -gl - 70, 0, 90, 0);
  return g;
}
export function servo2000() {
  const g = new THREE.Group();
  put(g, box(40.2, 20.2, 36, '#222428'), 0, 0, 0);
  put(g, box(54, 20.2, 2.6, '#222428'), 0, 0, 26);
  put(g, cyl(5, 4, '#e6b800', { metal: 0.6 }), 10, 0, 36);
  put(g, cyl(10, 2.5, '#c9cdd3', { metal: 0.7 }), 10, 0, 38);
  put(g, box(18, 18, 0.3, '#e6b800'), -8, 0, 36);
  put(g, box(4, 6, 8, '#111'), -22, 0, 4);
  return g;
}
export function servoBlock() {
  const g = new THREE.Group();
  put(g, box(48, 32, 4, BLK), 0, 0, 0); put(g, box(48, 4, 40, BLK), 0, 14, 0); put(g, box(48, 4, 40, BLK), 0, -14, 0);
  put(g, tube(14, 8, 6, STEEL, { metal: 0.7 }), 10, 0, 40);
  put(g, box(6, 32, 40, BLK), -21, 0, 0);
  return g;
}
export function blockMount(quad) {
  const g = new THREE.Group(); const w = quad ? 48 : 48, d = quad ? 48 : 24;
  put(g, box(w, d, 4, BLK), 0, 0, 0); put(g, box(w, 4, 24, BLK), 0, d / 2 - 2, 0); put(g, box(4, d, 24, BLK), w / 2 - 2, 0, 0);
  if (quad) put(g, box(w, 4, 24, BLK), 0, -d / 2 + 2, 0);
  put(g, tube(10, 7, 4, STEEL, { metal: 0.7 }), 0, 0, 4);
  return g;
}
export function hub(hyper) { const g = new THREE.Group(); const r = hyper ? 17 : 14, l = hyper ? 14 : 10; put(g, tube(r, 4, l, '#aeb4bc', { metal: 0.8, rough: 0.3 })); put(g, tube(r - 2, r - 5, 1.2, BLK), 0, 0, l); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; put(g, cyl(1.5, 1.5, '#222'), Math.cos(a) * (r - 3.5), Math.sin(a) * (r - 3.5), l); } return g; }
const wheelTire = (R, w, tread, c) => { const g = new THREE.Group(); put(g, cyl(R, w, c, { rough: 0.9 }, 64)); if (tread) for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832; put(g, box(2.6, 4, w - 4, '#0b0b0c'), Math.cos(a) * R, Math.sin(a) * R, 2, 0, 0, a / D2R); } return g; };
export function hogback() { const g = new THREE.Group(); put(g, wheelTire(48, 32, true, '#161618')); put(g, tube(41, 6, 0.6, '#2a2c31', { rough: 0.5 }), 0, 0, 32.1); put(g, tube(41, 40, 0.7, YEL), 0, 0, 32.2); put(g, tube(41, 6, 0.6, '#2a2c31'), 0, 0, -0.7); put(g, tube(13, 4, 6, STEEL, { metal: 0.7 }), 0, 0, -6); return g; }
export function omniWheel() { const g = new THREE.Group(); put(g, tube(34, 8, 3, '#26282c'), 0, 0, 5); put(g, tube(34, 8, 3, '#26282c'), 0, 0, 24); put(g, tube(36, 33, 1, YEL), 0, 0, 27); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; const w = new THREE.Group(); const r = mesh(new THREE.CylinderGeometry(7.5, 7.5, 26, 18), '#18181a', { rough: 0.9 }); w.add(r); put(g, w, Math.cos(a) * 41.5, Math.sin(a) * 41.5, 16, 0, 0, a / D2R); } put(g, tube(13, 4, 6, STEEL, { metal: 0.7 }), 0, 0, 0); return g; }
export function geckoWheel(D) { const R = D / 2, w = D > 60 ? 20 : 16; const g = new THREE.Group(); put(g, wheelTire(R, w, false, '#1a1a1c')); put(g, tube(R - 6, 4, 0.8, '#2a2c30'), 0, 0, w + 0.1); put(g, tube(R - 5, R - 7, 0.9, YEL), 0, 0, w + 0.2); put(g, tube(R - 6, 4, 0.8, '#2a2c30'), 0, 0, -0.9); return g; }
export function intakeRoller() { const g = new THREE.Group(); put(g, tube(19, 4, 12, '#202226', { rough: 0.9 })); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; put(g, box(2.4, 5, 12, '#111214'), Math.cos(a) * 19.5, Math.sin(a) * 19.5, 0, 0, 0, a / D2R); } return g; }
export function shaft(L) { const g = new THREE.Group(); put(g, cyl(4, L, '#d6dae0', { metal: 0.85, rough: 0.25 }, 24), 0, 0, -L / 2); return g; }
export function gear(T) { const pd = T * 0.794, g = new THREE.Group(); const m = mesh(new THREE.ExtrudeGeometry(gearShape(T, pd / 2 + 0.8, pd / 2 - 0.9), { depth: 8, bevelEnabled: false }), '#b7bcc3', { metal: 0.75, rough: 0.35 }); g.add(m); if (T > 40) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; } } return g; }
export function sprocket() { const g = new THREE.Group(); const m = mesh(new THREE.ExtrudeGeometry(gearShape(10, 13.6, 11, 4), { depth: 6, bevelEnabled: false }), '#a5abb3', { metal: 0.75, rough: 0.35 }); g.add(m); return g; }
export function chainLoop(links = 46, pitch = 8, sprR = 12.9) {
  const g = new THREE.Group(); const len = links * pitch; const d = (len - Math.PI * 2 * sprR) / 2;   /* centre distance */
  const o = new THREE.Shape(), i = new THREE.Path(); const ro = sprR + 3, ri = sprR - 1.5;
  const stad = (p, r, dir) => { p.absarc(0, 0, r, Math.PI / 2, 3 * Math.PI / 2, false); p.absarc(d, 0, r, -Math.PI / 2, Math.PI / 2, false); };
  o.absarc(0, 0, ro, Math.PI / 2, 3 * Math.PI / 2, false); o.absarc(d, 0, ro, -Math.PI / 2, Math.PI / 2, false); o.closePath();
  i.absarc(0, 0, ri, Math.PI / 2, 3 * Math.PI / 2, false); i.absarc(d, 0, ri, -Math.PI / 2, Math.PI / 2, false); i.closePath(); o.holes.push(i);
  g.add(mesh(new THREE.ExtrudeGeometry(o, { depth: 6, bevelEnabled: false, curveSegments: 24 }), '#2b2d31', { rough: 0.7 })); g.userData.dist = d; return g;
}
export function bearing() { const g = new THREE.Group(); put(g, tube(11, 4, 6, STEEL, { metal: 0.8 })); put(g, tube(13.5, 4, 1.2, STEEL, { metal: 0.8 }), 0, 0, 6); return g; }
export function collar() { const g = new THREE.Group(); put(g, tube(10, 4, 8, BLK, { metal: 0.3 })); return g; }
export function standoff(len, r = 3) { const g = new THREE.Group(); put(g, cyl(r, len, '#c0c5cc', { metal: 0.8 }, 6)); return g; }
export function battery() { const g = new THREE.Group(); put(g, box(140, 44, 24, '#2f6fd6')); put(g, box(142, 46, 4, BLK), 0, 0, 10); put(g, box(40, 20, 1, '#fff'), -20, 0, 24); put(g, box(10, 22, 8, '#d11'), 76, 0, 8); return g; }
export function batteryMount() { const g = new THREE.Group(); put(g, box(150, 56, 3, BLK)); put(g, box(150, 3, 40, BLK), 0, 26.5, 0); put(g, box(150, 3, 40, BLK), 0, -26.5, 0); put(g, box(3, 56, 40, BLK), -73.5, 0, 0); put(g, box(3, 56, 40, BLK), 73.5, 0, 0); put(g, box(12, 62, 3, '#e8761a'), 0, 0, 40); return g; }
export function bearingPlate() { const g = new THREE.Group(); put(g, plate(96, 48, 3, [...grid(12, 6, 2.1), ], '#2a2c30', { metal: 0.2 }), 0, 0, 0); put(g, tube(11, 4, 6, STEEL, { metal: 0.8 }), 0, 0, 3); return g; }
export function zipTie() { const g = new THREE.Group(); put(g, box(100, 2.4, 1, '#f1f1ee')); put(g, box(6, 5, 4, '#f1f1ee'), 40, 0, 0); return g; }

/* ---------- library table: name -> { w, d, note, build } ---------- */
export const GB = {};
const reg = (name, w, d, note, build) => { GB['goBILDA ' + name] = { w, d, note, build }; };
for (const n of [1, 2, 3, 5, 8, 10, 15]) reg(`U-Channel 1120 (${n} hole)`, 24 * n + 24, 48, `${24 * n + 24} × 48 × 36 mm, 8 mm hole grid`, () => uChannel(n, false));
for (const n of [1, 3, 5, 10]) reg(`Low U-Channel 1121 (${n} hole)`, 24 * n + 24, 48, `${24 * n + 24} × 48 × 24 mm, low-side`, () => uChannel(n, true));
for (const [a, b] of [[5, 12], [5, 7], [5, 11], [5, 19], [11, 33], [11, 9], [11, 35], [22, 27]]) reg(`Gridplate ${a}x${b}`, a * 8, b * 8, `Polycarbonate ${a * 8} × ${b * 8} × 3.2 mm, ${a}x${b} grid`, () => gridplate(a, b));
reg('Yellow Jacket 19.2:1', 37, 37, '5203 series, 36 mm can, 8 mm REX shaft 24 mm, 312 RPM', () => yellowJacket(19.2));
reg('Yellow Jacket 50.9:1', 37, 37, '5203 series, 117 RPM', () => yellowJacket(50.9));
reg('Yellow Jacket 1:1', 37, 37, '5203 series, direct drive, 6000 RPM', () => yellowJacket(1));
reg('Servo 2000 Dual Mode', 54, 20, '25-tooth spline servo, 40 × 20 mm body', servo2000);
reg('Compact ServoBlock', 48, 32, 'Black plastic block with 8 mm REX bearing', servoBlock);
reg('Quad Block Mount', 48, 48, 'Quad block mount, goBILDA pattern', () => blockMount(true));
reg('Dual Block Mount', 48, 24, 'Dual block mount', () => blockMount(false));
reg('Hyper Hub', 34, 34, '8 mm REX hub for wheels', () => hub(true));
reg('Sonic Hub', 28, 28, '8 mm REX hub', () => hub(false));
reg('Hogback Wheel 96 mm', 96, 96, '96 × 32 mm mecanum-free tread wheel', hogback);
reg('Omni Wheel 96 mm', 96, 96, '96 mm omni wheel, 12 rollers', omniWheel);
reg('Gecko Wheel 48 mm', 48, 48, '48 mm compliant wheel', () => geckoWheel(48));
reg('Gecko Wheel 72 mm', 72, 72, '72 mm compliant wheel', () => geckoWheel(72));
reg('Intake Roller', 38, 38, 'Intake roller 38 mm', intakeRoller);
for (const L of [80, 240, 264]) reg(`REX Shaft ${L} mm`, 8, 8, `8 mm REX shaft, ${L} mm`, () => shaft(L));
for (const T of [20, 30, 100]) reg(`Gear ${T}T`, +(T * 0.794 + 1.6).toFixed(1), +(T * 0.794 + 1.6).toFixed(1), `${T}-tooth 8 mm REX gear`, () => gear(T));
reg('Sprocket 10T', 27, 27, '10-tooth sprocket for plastic chain', sprocket);
reg('Chain loop 46 links', 183, 33, 'Plastic chain, 46 links (centre distance 143 mm)', () => chainLoop());
reg('REX Bearing', 27, 27, 'Flanged 8 mm REX bearing', bearing);
reg('Collar', 20, 20, '8 mm collar', collar);
reg('Standoff 43 mm', 8, 8, 'Round standoff 43 mm', () => standoff(43));
reg('Battery 12 V', 142, 46, '12 V battery pack', battery);
reg('Battery Mount', 150, 62, 'Battery mount with strap', batteryMount);
reg('Drop-center Bearing Plate', 96, 48, 'Drop-center bearing plate', bearingPlate);
reg('Zip tie', 100, 5, 'Cable tie', zipTie);

/* ---------- assembled StarterBot (x forward, y left, z up, wheels on z = 0) ---------- */
export function starterBot() {
  const G = new THREE.Group();
  const P = (obj, x, y, z, rx, ry, rz) => put(G, obj, x, y, z, rx, ry, rz);
  const RY = 150;                                   /* rail web centre */
  /* side rails: 15-hole channels, web outward, flanges inward */
  P(uChannel(15, false), 0, RY, 48, 90, 0, 0); P(uChannel(15, false), 0, -RY, 48, -90, 0, 0);
  /* front and rear cross channels */
  P(uChannel(10, true), -178, 0, 36, 0, -90, 90); P(uChannel(8, false), 150, 0, 24, 0, 0, 90);
  /* battery mount + battery between the rails */
  P(batteryMount(), -90, 0, 24); P(battery(), -90, 0, 27);
  /* drive: wheels (omni at rear, hogback in the middle and front), chains, gears and motors */
  const ax = [-143, 0, 143];
  for (const s of [1, -1]) {
    ax.forEach((x, i) => {
      const wy = s * 192;
      const shaftG = shaft(110); P(shaftG, x, s * 160, 48, 90, 0, 0);
      P(i === 0 ? omniWheel() : hogback(), x, wy + (s > 0 ? -16 : 16), 48, s > 0 ? -90 : 90, 0, 0);
      P(hub(true), x, wy + (s > 0 ? -22 : 22), 48, s > 0 ? -90 : 90, 0, 0);
      P(bearing(), x, s * 152, 48, s > 0 ? -90 : 90, 0, 0);
      P(sprocket(), x, s * 154, 48, s > 0 ? -90 : 90, 0, 0);
    });
    for (const c of [-143, 0]) { const ch = chainLoop(); P(ch, c, s * 158, 48, s > 0 ? -90 : 90, 0, 0); }
    P(gear(100), 0, s * 164, 48, s > 0 ? -90 : 90, 0, 0);
    P(yellowJacket(19.2), 0, s * 150, 95.6, s > 0 ? -90 : 90, 0, 0);
    P(gear(20), 0, s * 164, 95.6, s > 0 ? -90 : 90, 0, 0);
  }
  /* front: gecko bank, intake rollers, speed servos with 72 mm gecko wheels */
  P(shaft(240), 118, 0, 62, 90, 0, 0); for (let i = 0; i < 7; i++) P(geckoWheel(48), 118, -96 + i * 32 - 8, 62, 90, 0, 0);
  P(shaft(264), 172, 0, 36, 90, 0, 0); for (let i = 0; i < 16; i++) P(intakeRoller(), 172, -120 + i * 16 - 6, 36, 90, 0, 0);
  P(gear(100), 118, 114, 62, 90, 0, 0); P(gear(20), 118, 114, 109.6, 90, 0, 0); P(yellowJacket(50.9), 118, 122, 109.6, 90, 0, 0);
  for (const s of [1, -1]) { P(servoBlock(), 208, s * 150, 28, 0, 0, 0); P(servo2000(), 208, s * 150, 70, 0, 0, 0); P(geckoWheel(72), 208, s * 190, 36, s > 0 ? -90 : 90, 0, 0); }
  /* uprights: 10-hole channels standing, with 5-hole low cross-members, motor + wheel, windmill servo */
  for (const s of [1, -1]) P(uChannel(10, false), -50, s * 64, 72, 0, -90, 0);
  P(uChannel(5, true), -60, 0, 300, 0, 0, 90); P(uChannel(2, false), -40, 0, 190, 0, 0, 90);
  P(yellowJacket(1), -50 + 20, 64 + 36, 250, 90, 0, 0); P(hogback(), -50 + 20, 64 + 36 - 30, 250, 90, 0, 0);
  P(servo2000(), -100, 0, 300, 0, 0, 0); P(blockMount(true), -100, 0, 336);
  /* gridplate panels and the large top plate */
  for (const s of [1, -1]) { P(gridplate(11, 33), -50, s * 96, 72 + 132, 90, 0, 0); P(gridplate(5, 12), 40, s * 100, 90, 90, 0, 0); }
  P(gridplate(11, 35), -134, 0, 72 + 140, 90, 0, 0); P(gridplate(22, 27), -50, 0, 342, 0, 0, 90);
  return G;
}
reg('FTC StarterBot (assembled)', 440, 440, 'goBILDA FTC StarterBot, 6-wheel drive, intake and scoring tower (assembled)', starterBot);
