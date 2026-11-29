/* Forest, snow mountains, Mars and workshop scenery (metres, Z up). */
import * as THREE from 'three';
import { rng, M, canvasTex, mergeParts, mat4, zcyl, zbox, ellipsoid, blob, instanced, terrain, roundTreeGeom, speckleTex, noise2, fbm2, smoothstep, clamp } from './env-util.js';

function pineGeom(h = 9, seed = 1) {
  const R = rng(seed); const parts = [[zcyl(0.2, 0.34, 0, h * 0.3, 8), '#5a3f2a']];
  const n = 6; for (let i = 0; i < n; i++) { const t = i / n; const r = (1 - t) * h * 0.3 + 0.5, hh = h * 0.26; const c = new THREE.Color('#2d6a3e').offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.06 - t * 0.02); parts.push([zcyl(0.02, r, 0, hh, 14), c, mat4(0, 0, h * 0.2 + t * h * 0.7)]); }
  return mergeParts(parts);
}
const mvm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

/* ===================== FOREST ===================== */
export function buildForest(ctx) {
  const R = rng(51), g = new THREE.Group();
  const hgt = (x, y) => { const r = Math.hypot(x, y); return (fbm2(x / 160, y / 160, 4, 5) - 0.5) * 36 * smoothstep(30, 160, r) + (fbm2(x / 30, y / 30, 2, 6) - 0.5) * 1.6; };
  const c1 = new THREE.Color('#4f7d34'), c2 = new THREE.Color('#2f5a28'), c3 = new THREE.Color('#7a6845');
  const tg = terrain(2400, 300, hgt, (c, x, y, h, nz) => { const n = noise2(x / 40, y / 40, 4); c.copy(c1).lerp(c2, n); c.lerp(c3, smoothstep(0.82, 0.7, nz) * 0.8 + smoothstep(0.7, 0.8, noise2(x / 15, y / 15, 9)) * 0.15); c.multiplyScalar(0.92 + noise2(x / 3, y / 3, 2) * 0.16); });
  const ter = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); ter.receiveShadow = true; g.add(ter);
  const clear = 40;
  const place = (geoms, n, rmin, rmax, sc) => geoms.forEach(gg => { const m = []; for (let i = 0; i < n; i++) { const a = R() * 6.28, r = rmin + Math.sqrt(R()) * (rmax - rmin); const x = Math.cos(a) * r, y = Math.sin(a) * r; if (Math.hypot(x, y) < clear) continue; const s = sc[0] + R() * (sc[1] - sc[0]); m.push(mat4(x, y, hgt(x, y) - 0.1, 0, 0, R() * 6.28, s)); } const im = instanced(gg, mvm, m); im.castShadow = true; im.receiveShadow = true; g.add(im); });
  place([pineGeom(10, 1), pineGeom(13, 2), pineGeom(8, 3)], 420, 24, 900, [0.8, 1.5]);
  place([roundTreeGeom(7, 4, '#3f7d34'), roundTreeGeom(6, 5, '#5a8f3a'), roundTreeGeom(8, 6, '#a56a2a')], 220, 24, 800, [0.8, 1.4]);
  const rock = blob(1, 3, 2, 0.7, 0.35); const rm = []; for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = 20 + R() * 500; const x = Math.cos(a) * r, y = Math.sin(a) * r; const s = 0.4 + R() * R() * 2.5; rm.push(mat4(x, y, hgt(x, y) + s * 0.2, R(), R(), R() * 6, s * 1.3, s, s * 0.8)); }
  g.add(instanced(rock, M('#7a7a72', { roughness: 1 }), rm, rm.map(() => new THREE.Color().setHSL(0.1, 0.05, 0.35 + R() * 0.15))));
  const fl = zcyl(0.02, 0.05, 0, 0.5, 4); const fm = []; const fc = []; for (let i = 0; i < 700; i++) { const a = R() * 6.28, r = 12 + R() * 220; const x = Math.cos(a) * r, y = Math.sin(a) * r; fm.push(mat4(x, y, hgt(x, y), 0, 0, 0, 1)); fc.push(new THREE.Color().setHSL([0.0, 0.14, 0.9, 0.78][i % 4], 0.8, i % 4 === 2 ? 0.9 : 0.6)); }
  g.add(instanced(fl, M('#ffffff', { roughness: 1 }), fm, fc));
  /* log cabin */
  const hz = hgt(60, -45); const cab = mergeParts([[zbox(12, 9, 4, 0, 0, 0), '#8a5a35'], [zcyl(0.01, 8, 0, 3.2, 4), '#5a3a28', mat4(0, 0, 4, 0, 0, Math.PI / 4, 1, 0.72, 1)], [zbox(1.8, 0.2, 2.6, 0, -4.55, 0), '#3a261a'], [zbox(2.2, 0.2, 1.4, -3.5, -4.55, 1.2), '#cde7f4'], [zbox(1.2, 1.2, 3, 3.4, 1.5, 4), '#6b6b66']]);
  const cm = new THREE.Mesh(cab, mvm); cm.position.set(60, -45, hz); cm.castShadow = cm.receiveShadow = true; g.add(cm);
  /* pond */
  const pond = new THREE.Mesh(new THREE.CircleGeometry(18, 40), new THREE.MeshStandardMaterial({ color: '#2f6f86', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.9 })); pond.position.set(60, 40, hgt(60, 40) + 0.15); g.add(pond);
  return { group: g, ground: true, fog: { dist: 700 }, exposure: 0.5, groundZ: 0, update() { } };
}

/* ===================== SNOW MOUNTAINS ===================== */
export function buildSnow(ctx) {
  const R = rng(61), g = new THREE.Group();
  const hgt = (x, y) => { const r = Math.hypot(x, y); const ridge = 1 - Math.abs(2 * fbm2(x / 520, y / 520, 5, 3) - 1); return Math.pow(ridge, 2.2) * 420 * smoothstep(120, 700, r) + (fbm2(x / 60, y / 60, 4, 8) - 0.5) * 6 * smoothstep(40, 300, r) + (fbm2(x / 14, y / 14, 2, 9) - 0.5) * 0.5; };
  const snow = new THREE.Color('#f4f8ff'), shade = new THREE.Color('#c9d8ee'), rockC = new THREE.Color('#6d6a70');
  const tg = terrain(3200, 420, hgt, (c, x, y, h, nz) => { c.copy(snow).lerp(shade, noise2(x / 30, y / 30, 2) * 0.6); const rocky = smoothstep(0.84, 0.62, nz) * smoothstep(60, 140, h + 40); c.lerp(rockC, rocky * 0.9); });
  const ter = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); ter.receiveShadow = true; g.add(ter);
  const snowPine = (h, s) => { const R2 = rng(s); const parts = [[zcyl(0.2, 0.3, 0, h * 0.3, 8), '#4a3626']]; for (let i = 0; i < 6; i++) { const t = i / 6; const r = (1 - t) * h * 0.28 + 0.4; parts.push([zcyl(0.02, r, 0, h * 0.26, 14), i % 2 ? '#e9f1fb' : '#2d5a46', mat4(0, 0, h * 0.2 + t * h * 0.7)]); } return mergeParts(parts); };
  [snowPine(9, 1), snowPine(12, 2)].forEach(gg => { const m = []; for (let i = 0; i < 90; i++) { const a = R() * 6.28, r = 30 + R() * 450; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (hgt(x, y) > 70) continue; m.push(mat4(x, y, hgt(x, y) - 0.1, 0, 0, R() * 6, 0.8 + R() * 0.8)); } const im = instanced(gg, mvm, m); im.castShadow = true; g.add(im); });
  /* frozen lake */
  const lake = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: '#a9d4ec', roughness: 0.08, metalness: 0.05 })); lake.position.set(70, -50, hgt(70, -50) + 0.12); g.add(lake);
  /* cabin and igloo */
  const cab = mergeParts([[zbox(10, 8, 3.6, 0, 0, 0), '#9a6a45'], [zcyl(0.01, 7.4, 0, 3, 4), '#f6faff', mat4(0, 0, 3.6, 0, 0, Math.PI / 4, 1, 0.74, 1)], [zbox(1.6, 0.2, 2.4, 0, -4.05, 0), '#3a261a'], [zbox(1.0, 1.0, 2.4, 2.8, 1.2, 3.6), '#6b6b66']]);
  const cm = new THREE.Mesh(cab, mvm); cm.position.set(-30, 10, hgt(-30, 10)); cm.castShadow = cm.receiveShadow = true; g.add(cm);
  const ig = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 14, 0, 6.2832, 0, Math.PI / 2).rotateX(Math.PI / 2), M('#f4f9ff', { roughness: 0.7 })); ig.position.set(20, 25, hgt(20, 25)); g.add(ig);
  /* snowfall */
  const N = 2500, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([(R() - 0.5) * 200, (R() - 0.5) * 200, R() * 80], i * 3);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flakes = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#ffffff', size: 3, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false, fog: false, map: canvasTex(16, 16, (c, w, h) => { const gr = c.createRadialGradient(8, 8, 0, 8, 8, 8); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }) })); flakes.frustumCulled = false; g.add(flakes);
  return { group: g, ground: true, fog: { dist: 1500 }, exposure: 0.55, lighting: null, update(t, dt) { const p = fg.getAttribute('position'); for (let i = 0; i < N; i++) { let z = p.getZ(i) - dt * 6; if (z < 0) z += 80; p.setZ(i, z); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * 0.8); } p.needsUpdate = true; } };
}

/* ===================== MARS ===================== */
export function buildMars(ctx) {
  const R = rng(71), g = new THREE.Group();
  const hgt = (x, y) => { const r = Math.hypot(x, y); const crater = (cx, cy, rad, d) => { const q = Math.hypot(x - cx, y - cy) / rad; return q < 1 ? -d * (1 - q * q) + (q > 0.8 ? (q - 0.8) * d * 1.2 : 0) : (q < 1.35 ? d * 0.35 * (1 - (q - 1) / 0.35) : 0); };
    const ridge = 1 - Math.abs(2 * fbm2(x / 600, y / 600, 4, 3) - 1);
    return (fbm2(x / 90, y / 90, 4, 2) - 0.5) * 16 * smoothstep(40, 200, r) + Math.pow(ridge, 2.6) * 180 * smoothstep(700, 1400, r) + crater(250, 120, 90, 14) + crater(-300, -200, 140, 22) + crater(-120, 380, 60, 9) + (fbm2(x / 8, y / 8, 2, 4) - 0.5) * 0.6; };
  const a = new THREE.Color('#b0583a'), b = new THREE.Color('#8f4530'), cdark = new THREE.Color('#5a3428');
  const tg = terrain(3200, 420, hgt, (c, x, y, h, nz) => { c.copy(a).lerp(b, noise2(x / 70, y / 70, 3)); c.lerp(cdark, smoothstep(0.9, 0.68, nz) * 0.6); c.multiplyScalar(0.9 + noise2(x / 5, y / 5, 1) * 0.2); });
  const ter = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); ter.receiveShadow = true; g.add(ter);
  const rg = [blob(1, 3, 2, 0.7, 0.35), blob(1, 8, 2, 0.6, 0.4)]; rg.forEach(gg => { const m = []; for (let i = 0; i < 90; i++) { const an = R() * 6.28, r = 30 + R() * 700; const x = Math.cos(an) * r, y = Math.sin(an) * r; const s = 0.4 + R() * R() * 4; m.push(mat4(x, y, hgt(x, y) + s * 0.2, R(), R(), R() * 6, s * 1.2, s, s * 0.8)); } const im = instanced(gg, M('#7a4634', { roughness: 1 }), m, m.map(() => new THREE.Color().setHSL(0.04, 0.4, 0.2 + R() * 0.15))); im.castShadow = true; g.add(im); });
  /* base: habitat domes, solar panels, rover, lander */
  const hz = hgt(70, 40);
  const dome = (x, y, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, 6.2832, 0, Math.PI / 2).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#dfe9f0', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55, clearcoat: 1 })); m.position.set(x, y, hz); g.add(m); const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 32).rotateX(Math.PI / 2), M('#e8e8e8')); base.position.set(x, y, hz + 0.3); g.add(base); };
  dome(70, 40, 8); dome(88, 44, 5); dome(56, 46, 6);
  const tube = new THREE.Mesh(zcyl(1.2, 1.2, 0, 1, 12).rotateY(Math.PI / 2), M('#e8e8e8')); tube.scale.set(0.9, 1, 1);
  const panel = mergeParts([[zbox(6, 0.15, 3, 0, 0, 0), '#1c2a55'], [zcyl(0.1, 0.1, 0, 2.4, 6), '#bbbbbb']]);
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(panel, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5 })); m.position.set(40 + i * 7, -50, hz + 0.5); m.rotation.x = -0.7; m.castShadow = true; g.add(m); }
  const rover = new THREE.Group(); { const body = mergeParts([[zbox(3.2, 1.8, 0.9, 0, 0, 0.9), '#e9e9e4'], [zbox(1.4, 1.2, 0.6, 0.5, 0, 1.8), '#cfd3d6'], [zcyl(0.04, 0.04, 0, 1.6, 6), '#444', mat4(-1.2, 0, 1.8)]]); rover.add(new THREE.Mesh(body, mvm)); const wm = new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.9 }); [[-1.2, -1], [0, -1], [1.2, -1], [-1.2, 1], [0, 1], [1.2, 1]].forEach(([x, s]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), wm); w.position.set(x, s * 1.05, 0.5); rover.add(w); }); }
  rover.traverse(o => { o.castShadow = true; }); g.add(rover);
  const lander = mergeParts([[zcyl(1.4, 2, 0.6, 3.4, 10), '#d4d4cc'], [zcyl(2.2, 2.2, 0, 0.6, 10), '#8f8f88'], ...[0, 1, 2, 3].map(i => [zcyl(0.07, 0.07, 0, 3, 5), '#9a9a94', mat4(Math.cos(i * 1.57 + 0.78) * 2.8, Math.sin(i * 1.57 + 0.78) * 2.8, 0, Math.sin(i * 1.57 + 0.78) * 0.5, -Math.cos(i * 1.57 + 0.78) * 0.5, 0)])]);
  const lm = new THREE.Mesh(lander, mvm); lm.position.set(46, -12, hgt(46, -12)); lm.castShadow = true; g.add(lm);
  /* flag */
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), M('#12a150', { side: THREE.DoubleSide })); flag.rotation.x = Math.PI / 2; flag.position.set(-5, -16, hgt(-5, -16) + 6.5); const pole = new THREE.Mesh(zcyl(0.06, 0.06, 0, 7, 6), M('#ddd')); pole.position.set(-6.3, -16, hgt(-6.3, -16)); g.add(flag, pole);
  /* dust devils */
  const dust = []; for (let i = 0; i < 3; i++) { const cone = new THREE.Mesh(zcyl(0.5, 7, 0, 50, 16, true), new THREE.MeshBasicMaterial({ color: '#c68863', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })); cone.userData.o = R() * 6; g.add(cone); dust.push(cone); }
  return { group: g, ground: true, noSky: true, bg: '#c8896a', fog: { dist: 900 }, exposure: 0.62, groundZ: 0,
    lighting: { hemi: ['#f0b890', '#6a3a2a', 0.8], sunColor: '#ffe2c4', sun: 2.8, fill: ['#e0a07c', 0.35] },
    update(t) { rover.position.set(Math.cos(t * 0.05) * 60, Math.sin(t * 0.05) * 50 - 10, 0); rover.position.z = hgt(rover.position.x, rover.position.y) + 0.1; rover.rotation.z = t * 0.05 + Math.PI; dust.forEach((d, i) => { const x = 160 + i * 120 + Math.sin(t * 0.03 + d.userData.o) * 60, y = -120 + i * 150 + Math.cos(t * 0.04 + d.userData.o) * 60; d.position.set(x, y, hgt(x, y)); d.rotation.z = t * 2; }); } };
}

/* ===================== WORKSHOP / LAB ===================== */
export function buildWorkshop(ctx) {
  const g = new THREE.Group(); const W = 80, D = 60, H = 14;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M('#ffffff', { map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9a9ea3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a8e93'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, { repeat: true }), roughness: 0.55 })); fl.material.map.repeat.set(W / 4, D / 4); fl.receiveShadow = true; g.add(fl);
  const wallM = M('#e9e6df', { roughness: 0.95 });
  [[0, D / 2, 0, W, 0.4], [0, -D / 2, 0, W, 0.4], [W / 2, 0, Math.PI / 2, D, 0.4], [-W / 2, 0, Math.PI / 2, D, 0.4]].forEach(([x, y, r, len, t], i) => { const w = new THREE.Mesh(new THREE.BoxGeometry(len, t, H), wallM); w.position.set(x, y, H / 2); w.rotation.z = r; w.receiveShadow = true; if (i === 1) w.visible = false; g.add(w); });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M('#f3f2ee')); ceil.position.z = H; ceil.rotation.x = Math.PI; ceil.visible = false; g.add(ceil);
  /* benches */
  const bench = (x, y, len = 14) => { const m = mergeParts([[zbox(len, 3.6, 0.3, 0, 0, 3), '#b98a5a'], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => [zbox(0.3, 0.3, 3, sx * (len / 2 - 0.4), sy * 1.5, 0), '#4a4f55']), [zbox(len - 0.6, 3.2, 0.2, 0, 0, 0.8), '#6a6f75']]); const mm = new THREE.Mesh(m, mvm); mm.position.set(x, y, 0); mm.castShadow = mm.receiveShadow = true; g.add(mm); };
  [[-26, 20], [0, 22], [26, 20], [-28, -8], [28, -8]].forEach(([x, y]) => bench(x, y));
  /* shelves, board, tools */
  const shelf = mergeParts([[zbox(0.5, 14, 9, 0, 0, 0), '#cfd2d6'], ...[1.5, 3.8, 6.1, 8.2].map((z, i) => [zbox(2.4, 13.6, 0.18, 1.0, 0, z), '#8a8f95']), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => [zbox(1.6, 0.9, 0.9, 1.0, -6 + i * 1.15, 1.7 + (i % 3) * 2.3), ['#d9342b', '#2f6fd1', '#e0a912', '#2f9f55'][i % 4]])]);
  const sm = new THREE.Mesh(shelf, mvm); sm.position.set(-W / 2 + 1.2, 12, 0); sm.castShadow = true; g.add(sm); const sm2 = sm.clone(); sm2.position.y = -2; g.add(sm2);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), M('#ffffff', { roughness: 0.3, map: canvasTex(512, 200, (c, w, h) => { c.fillStyle = '#f7f9fb'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f6fd1'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, 100); c.lineTo(120, 100); c.lineTo(140, 60); c.lineTo(170, 140); c.lineTo(190, 100); c.lineTo(300, 100); c.stroke(); c.fillStyle = '#d9342b'; c.font = 'bold 28px sans-serif'; c.fillText('CEsim Lab', 330, 70); c.fillStyle = '#334'; c.font = '20px sans-serif'; c.fillText('V = I × R', 330, 110); c.fillText('P = V × I', 330, 140); }) })); board.position.set(0, D / 2 - 0.25, 7); board.rotation.x = Math.PI / 2; board.rotation.y = Math.PI; g.add(board);
  /* ceiling lamps */
  const lamps = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(6, 1.2, 0.3), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6d8', emissiveIntensity: 1.4 })); m.position.set(i * 22, j * 16, H - 0.4); g.add(m); lamps.push(m); }
  /* stools */
  const stool = mergeParts([[zcyl(1.1, 1.1, 2.6, 3, 16), '#2f6fd1'], [zcyl(0.15, 0.15, 0, 2.6, 8), '#8a8f95']]); [[-8, 14], [10, 14], [-20, 10]].forEach(([x, y]) => { const s = new THREE.Mesh(stool, mvm); s.position.set(x, y, 0); s.castShadow = true; g.add(s); });
  const pl = new THREE.PointLight('#fff4dc', 220, 60, 1.6); pl.position.set(0, 0, H - 3); g.add(pl);
  return { group: g, ground: true, noSky: true, bg: '#9aa3ad', fog: null, exposure: 0.7, shadowCatcher: false, groundZ: 0, lighting: { hemi: ['#ffffff', '#b8b2a6', 0.9], sunColor: '#fff2dc', sun: 1.2, fill: ['#ffffff', 0.4] }, update() { } };
}
