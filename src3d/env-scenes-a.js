/* Town and farm scenery (metres, Z up, origin = where the user's models sit). */
import * as THREE from 'three';
import { rng, M, canvasTex, mergeParts, mat4, zcyl, zbox, ellipsoid, blob, instanced, terrain, palmGeom, roundTreeGeom, facadeTex, speckleTex, noise2, fbm2, smoothstep, clamp, lerp } from './env-util.js';

const P = 70, ROAD = 12, B = P - ROAD;

function wallGeom(w, d, h, x, y, z0) {
  const b = new THREE.BoxGeometry(w, d, h).toNonIndexed(); const pos = b.getAttribute('position'), uv = b.getAttribute('uv'), nor = b.getAttribute('normal');
  const n = 24; const pp = new Float32Array(n * 3), uu = new Float32Array(n * 2), nn = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pp[i * 3] = pos.getX(i) + x; pp[i * 3 + 1] = pos.getY(i) + y; pp[i * 3 + 2] = pos.getZ(i) + h / 2 + z0;
    nn[i * 3] = nor.getX(i); nn[i * 3 + 1] = nor.getY(i); nn[i * 3 + 2] = nor.getZ(i);
    const face = Math.floor(i / 6); const span = face < 2 ? d : w;
    uu[i * 2] = uv.getX(i) * span / 12; uu[i * 2 + 1] = uv.getY(i) * h / 12;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uu, 2)); return g;
}

export function buildTown(ctx) {
  const R = rng(11), g = new THREE.Group(); const upd = [];
  /* ground */
  const gt = speckleTex('#bfae8c', ['#a89774', '#d2c4a4', '#9c8c6c'], 6000, 512, 220);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), M('#ffffff', { map: gt, roughness: 1 })); ground.position.z = -0.02; ground.receiveShadow = true; g.add(ground);
  /* roads: instanced segments + intersections */
  const roadTex = canvasTex(512, 128, (c, w, h) => {
    c.fillStyle = '#3a3d42'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${R() < 0.5 ? 255 : 0},${R() < 0.5 ? 255 : 0},${R() < 0.5 ? 255 : 0},${R() * 0.05})`; c.fillRect(R() * w, R() * h, 2, 2); }
    c.fillStyle = '#e8e4d0'; c.fillRect(0, 6, w, 3); c.fillRect(0, h - 9, w, 3);
    c.fillStyle = '#f2c230'; for (let x = 20; x < w; x += 128) c.fillRect(x, h / 2 - 2, 64, 4);
  }, { aniso: 16 });
  const segG = new THREE.PlaneGeometry(B, ROAD); const interG = new THREE.PlaneGeometry(ROAD, ROAD);
  const roadM = M('#ffffff', { map: roadTex, roughness: 0.92 }); const interM = M('#3a3d42', { roughness: 0.95 });
  const hs = [], vs = [], is = [];
  for (let j = -7; j <= 6; j++) for (let i = -6; i <= 6; i++) hs.push(mat4(i * P, (j + 0.5) * P, 0.03));
  for (let i = -7; i <= 6; i++) for (let j = -6; j <= 6; j++) vs.push(mat4((i + 0.5) * P, j * P, 0.03, 0, 0, Math.PI / 2));
  for (let i = -7; i <= 6; i++) for (let j = -7; j <= 6; j++) is.push(mat4((i + 0.5) * P, (j + 0.5) * P, 0.031));
  [[segG, roadM, hs], [segG, roadM, vs], [interG, interM, is]].forEach(([gg, mm, ar]) => { const im = instanced(gg, mm, ar); g.add(im); });
  /* sidewalks (blocks) */
  const swM = M('#bdb8ae', { roughness: 0.9 }); const sws = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (i || j) sws.push(mat4(i * P, j * P, 0.08, 0, 0, 0, B + 2, B + 2, 0.16));
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), swM, sws));
  /* central plaza */
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(B + 4, B + 4, 0.24), M('#d9d3c6', { map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d9d3c6'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(80,70,50,.35)'; c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } c.strokeStyle = 'rgba(160,110,60,.5)'; c.lineWidth = 6; c.strokeRect(32, 32, w - 64, h - 64); }, { aniso: 16 }), roughness: 0.75 }));
  plaza.position.z = 0.12; plaza.receiveShadow = true; g.add(plaza);
  /* buildings, merged per facade variant */
  const VARS = [['#e9ddc4', '#5d7186'], ['#f4f0e6', '#4c6178'], ['#d8c2a0', '#52687d'], ['#cfd4d8', '#3e5870'], ['#c98f6b', '#46596b'], ['#9db7c9', '#2f4a62']];
  const body = VARS.map(() => []), roofs = [];
  const tanks = [], cars = [];
  const lots = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    if (!i && !j) continue; if (i === 1 && !j) continue; /* mosque block */
    const d = Math.hypot(i, j);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const cx = i * P + (a - 0.5) * (B / 2), cy = j * P + (b - 0.5) * (B / 2); const lw = B / 2 - 4;
      if (R() < 0.1) { lots.push([cx, cy]); continue; }
      let h, v, w = lw - R() * 6, dd = lw - R() * 6;
      if (d < 3.2 && R() < 0.55) { h = 3 * Math.round((24 + R() * 48) / 3); v = R() < 0.6 ? 5 : 3; w = lw - 2; dd = lw - 2; }
      else if (d < 5.5) { h = 3 * Math.round((9 + R() * 14) / 3); v = (R() * 5) | 0; }
      else { h = 3 * Math.round((3 + R() * 6) / 3); v = (R() * 5) | 0; w = lw - 5 - R() * 4; dd = lw - 5 - R() * 4; }
      body[v].push(wallGeom(w, dd, h, cx + (R() - 0.5) * 2, cy + (R() - 0.5) * 2, 0.16));
      const x0 = cx, y0 = cy;
      roofs.push([zbox(w + 0.5, dd + 0.5, 0.4, x0, y0, h + 0.16), '#8c8880']);
      roofs.push([zbox(w + 0.6, 0.3, 0.9, x0, y0 + dd / 2 + 0.1, h + 0.16), '#d8d2c4'], [zbox(w + 0.6, 0.3, 0.9, x0, y0 - dd / 2 - 0.1, h + 0.16), '#d8d2c4'], [zbox(0.3, dd, 0.9, x0 + w / 2 + 0.1, y0, h + 0.16), '#d8d2c4'], [zbox(0.3, dd, 0.9, x0 - w / 2 - 0.1, y0, h + 0.16), '#d8d2c4']);
      if (R() < 0.7) roofs.push([zcyl(0.9, 0.9, 0, 1.6, 12), '#cfd3d6', mat4(x0 + (R() - 0.5) * w * 0.5, y0 + (R() - 0.5) * dd * 0.5, h + 0.56)]);
      if (R() < 0.7) roofs.push([zbox(1.8, 1.2, 1.1, x0 + (R() - 0.5) * w * 0.6, y0 + (R() - 0.5) * dd * 0.6, h + 0.56), '#aab0b4']);
    }
  }
  import_merge(g, body, VARS, roofs, upd);
  /* parks in empty lots */
  const treeG = roundTreeGeom(6.5, 5, '#4a8a3a'); const palmG = palmGeom(9.5, 4);
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); const palmMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const treeM = [], palmM = [];
  lots.forEach(([x, y]) => { for (let k = 0; k < 3; k++) treeM.push(mat4(x + (R() - 0.5) * 18, y + (R() - 0.5) * 18, 0.16, 0, 0, R() * 6, 0.8 + R() * 0.7)); });
  for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) { palmM.push(mat4(k * 17 + (R() - 0.5) * 2, s * 36, 0.2, 0, 0, R() * 6.28, 0.9 + R() * 0.3)); }
  for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) { if (Math.abs(k) < 2) continue; palmM.push(mat4(s * 36, k * 17, 0.2, 0, 0, R() * 6.28, 0.9 + R() * 0.3)); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) treeM.push(mat4(s * 20, t * 22, 0.24, 0, 0, R() * 6, 1));
  /* palms along the main roads */
  for (let k = -6; k <= 6; k++) { if (k === 0) continue; palmM.push(mat4(k * P + 18, -ROAD / 2 - 2.2 + 0 * P, 0.2, 0, 0, R() * 6, 1)); palmM.push(mat4(-ROAD / 2 - 2.2 + 0 * P - 0.5 + 6, k * P + 18, 0.2, 0, 0, R() * 6, 1)); }
  g.add(instanced(treeG, treeMat, treeM)); g.add(instanced(palmG, palmMat, palmM));
  g.children.slice(-2).forEach(m => { m.castShadow = false; });
  /* street lamps */
  const lamp = mergeParts([[zcyl(0.1, 0.14, 0, 8, 8), '#4a4f55'], [zbox(2.4, 0.16, 0.16, 1.1, 0, 7.9), '#4a4f55'], [zbox(0.9, 0.5, 0.2, 2.3, 0, 7.82), '#30343a']]);
  const lm = [], bulbs = [];
  for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) { if (k === 0) continue; lm.push(mat4(k * P + 12, s * (ROAD / 2 + 0.2) + 0, 0.2, 0, 0, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5)); bulbs.push([k * P + 12 + 0, s * (ROAD / 2 - 2)]); }
  const lampIM = instanced(lamp, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 }), lm); g.add(lampIM);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#d9d9d0' }); const bulbIM = instanced(new THREE.SphereGeometry(0.28, 10, 8), bulbMat, bulbs.map(([x, y]) => mat4(x, y, 7.7))); g.add(bulbIM);
  /* mosque (block 1,0) */
  g.add(mosque(P, 0));
  /* cars */
  const carG = mergeParts([[zbox(4.4, 1.85, 0.75, 0, 0, 0.35), '#ffffff'], [zbox(2.4, 1.6, 0.62, -0.2, 0, 1.0), '#27323d'], [zcyl(0.36, 0.36, -0.3, 0.3, 14), '#16181b', mat4(1.4, 0.95, 0.36, Math.PI / 2)], [zcyl(0.36, 0.36, -0.3, 0.3, 14), '#16181b', mat4(1.4, -0.95, 0.36, Math.PI / 2)], [zcyl(0.36, 0.36, -0.3, 0.3, 14), '#16181b', mat4(-1.4, 0.95, 0.36, Math.PI / 2)], [zcyl(0.36, 0.36, -0.3, 0.3, 14), '#16181b', mat4(-1.4, -0.95, 0.36, Math.PI / 2)]]);
  const CC = ['#f2f2f2', '#d8d8dc', '#1f2937', '#b91c1c', '#1d4ed8', '#f5f5f4', '#6b7280', '#facc15', '#0f766e'];
  const moving = []; for (let n = 0; n < 46; n++) { const horiz = R() < 0.5; const lane = (R() < 0.5 ? -1 : 1) * 3; const rc = ((R() * 12 - 6) | 0) + 0.5; moving.push({ horiz, lane, rc, pos: (R() - 0.5) * 12 * P, sp: (6 + R() * 8) * (lane > 0 ? 1 : -1), col: CC[(R() * CC.length) | 0] }); }
  const carIM = instanced(carG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.45 }), moving.map(() => new THREE.Matrix4()), moving.map(c => c.col)); g.add(carIM);
  const tmp = new THREE.Matrix4();
  const stepCars = (dt) => { moving.forEach((c, i) => { c.pos += c.sp * dt; if (c.pos > 6.5 * P) c.pos = -6.5 * P; if (c.pos < -6.5 * P) c.pos = 6.5 * P; const along = c.pos, across = c.rc * P + c.lane * 0.8; tmp.copy(c.horiz ? mat4(along, across, 0.16, 0, 0, c.sp > 0 ? 0 : Math.PI) : mat4(across, along, 0.16, 0, 0, c.sp > 0 ? Math.PI / 2 : -Math.PI / 2)); carIM.setMatrixAt(i, tmp); }); carIM.instanceMatrix.needsUpdate = true; };
  stepCars(0);
  upd.push((t, dt, S) => { stepCars(dt); const night = S.el < 2; bulbMat.color.set(night ? '#ffe9a8' : '#d9d9d0'); });
  return { group: g, ground: true, groundZ: 0.24, fog: { dist: 4200 }, exposure: 0.62, update(t, dt, S) { upd.forEach(f => f(t, dt, S)); } };
}
function import_merge(g, body, VARS, roofs, upd) {
  body.forEach((arr, v) => {
    if (!arr.length) return;
    const geo = mergeBufs(arr); const tex = facadeTex(VARS[v][0], VARS[v][1], false, v + 3), lit = facadeTex(VARS[v][0], VARS[v][1], true, v + 9);
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: lit, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, roughness: 0.7, metalness: 0.05 });
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); upd.push((t, dt, S) => { mat.emissiveIntensity = S.el < 4 ? clamp((4 - S.el) / 8, 0, 1) * 1.6 : 0; });
  });
  const rg = mergeParts(roofs); const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); rm.receiveShadow = true; g.add(rm);
}
function mergeBufs(arr) {
  let n = 0; arr.forEach(a => n += a.getAttribute('position').count);
  const pp = new Float32Array(n * 3), nn = new Float32Array(n * 3), uu = new Float32Array(n * 2); let o = 0;
  arr.forEach(a => { pp.set(a.getAttribute('position').array, o * 3); nn.set(a.getAttribute('normal').array, o * 3); uu.set(a.getAttribute('uv').array, o * 2); o += a.getAttribute('position').count; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uu, 2)); return g;
}
function mosque(cx, cy) {
  const g = new THREE.Group(); const white = '#f4efe4', gold = '#d6a83a', green = '#2f7a5b', dome = '#e9e4d6';
  const parts = [];
  parts.push([zbox(34, 34, 0.5, 0, 0, 0.16), '#cfc8b8']);
  parts.push([zbox(26, 26, 11, 0, 0, 0.66), white]);
  parts.push([zbox(28, 28, 0.8, 0, 0, 11.6), '#d8d0bc']);
  /* arches (dark recesses) */
  for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) { parts.push([zbox(2.6, 0.3, 6, k * 5, s * 13.1, 1.2), '#7d6a4f']); parts.push([zbox(0.3, 2.6, 6, s * 13.1, k * 5, 1.2), '#7d6a4f']); parts.push([ellipsoid(1.3, 0.2, 1.3, k * 5, s * 13.1, 7.2, 14, 8), '#7d6a4f']); parts.push([ellipsoid(0.2, 1.3, 1.3, s * 13.1, k * 5, 7.2, 14, 8), '#7d6a4f']); }
  /* main dome on a drum */
  parts.push([zcyl(7.4, 7.4, 12.4, 15.2, 40), '#efe9da']);
  const d1 = new THREE.SphereGeometry(8.2, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, 15.1); d1.scale(1, 1, 1.1); parts.push([d1, dome]);
  parts.push([zcyl(0.2, 0.2, 0, 2.2, 8), gold, mat4(0, 0, 24.5)]); parts.push([ellipsoid(0.55, 0.55, 0.55, 0, 0, 24.9, 12, 8), gold]);
  for (const [x, y] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { const dd = new THREE.SphereGeometry(3.3, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(x, y, 12.3); parts.push([dd, dome]); parts.push([ellipsoid(0.3, 0.3, 0.3, x, y, 15.8, 8, 6), gold]); }
  /* minarets */
  for (const [x, y] of [[-17, -17], [17, 17]]) {
    parts.push([zbox(3.2, 3.2, 1, x, y, 0.66), '#d9d2c0']);
    parts.push([zcyl(1.5, 1.4, 1.6, 22, 24), white, mat4(x, y, 0)]);
    parts.push([zcyl(2.3, 2.3, 22, 23.1, 24), '#d8d0bc', mat4(x, y, 0)]); parts.push([zcyl(1.3, 1.3, 23.1, 27, 24), white, mat4(x, y, 0)]);
    parts.push([zcyl(1.6, 0.0, 27, 32.5, 24), green, mat4(x, y, 0)]); parts.push([zcyl(0.08, 0.08, 32.5, 35, 6), gold, mat4(x, y, 0)]);
    for (let w = 0; w < 4; w++) { const a = w * Math.PI / 2; parts.push([zbox(0.5, 0.05, 1.6, x + Math.cos(a) * 1.45, y + Math.sin(a) * 1.45, 24.2), '#1d2b3a', mat4(0, 0, 0)]); }
  }
  const m = new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.08 })); m.position.set(cx, cy, 0); m.receiveShadow = true; g.add(m); return g;
}

/* ===================== FARM ===================== */
export function buildFarm(ctx) {
  const R = rng(23), g = new THREE.Group(); const upd = [];
  const hgt = (x, y) => { const r = Math.hypot(x, y); return fbm2(x / 150, y / 150, 4, 5) * 26 * smoothstep(260, 620, r) + fbm2(x / 40, y / 40, 3, 9) * 0.5 * smoothstep(120, 300, r) + 70 * smoothstep(900, 1500, r) * fbm2(x / 380 + 3, y / 380, 3, 2); };
  const gc = new THREE.Color('#5f9a3f'), gc2 = new THREE.Color('#7aae4b'), dark = new THREE.Color('#3f7a35'), rock = new THREE.Color('#8b8f7e');
  const tg = terrain(3200, 280, hgt, (c, x, y, h, nz) => { const n = noise2(x / 14, y / 14, 3); c.copy(gc).lerp(gc2, n); c.lerp(dark, clamp((h - 6) / 40, 0, 0.8)); if (nz < 0.8) c.lerp(rock, (0.8 - nz) * 2); });
  const ter = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); ter.receiveShadow = true; ter.position.z = -0.05; g.add(ter);
  /* fields */
  const fieldTex = (a, b, kind) => canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = a; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { c.fillStyle = b; c.fillRect(x, 0, 8, h); }
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${kind === 'plow' ? '40,25,15' : '255,255,200'},${R() * 0.12})`; c.fillRect(R() * w, R() * h, 1 + R() * 3, 2 + R() * 6); }
    if (kind === 'sun') { for (let i = 0; i < 160; i++) { c.fillStyle = '#f4c20d'; c.beginPath(); c.arc(R() * w, R() * h, 4 + R() * 3, 0, 7); c.fill(); c.fillStyle = '#5a3a14'; c.beginPath(); c.arc(c.canvas.width * 0 + R() * w, R() * h, 2, 0, 7); c.fill(); } }
  }, { repeat: true, aniso: 16 });
  const kinds = [['#d8b44a', '#c79c33', 'wheat'], ['#4c9a3a', '#3b8530', 'crop'], ['#6a4a30', '#563a24', 'plow'], ['#7cb342', '#68a02f', 'crop'], ['#8aa83c', '#6e8e28', 'sun'], ['#cdb04a', '#b99b34', 'wheat']];
  const spots = [[-95, 70, 80, 90, 0.1], [-95, -60, 80, 90, 0.1], [95, 80, 90, 80, 0], [100, -60, 80, 100, 0.2], [-10, 150, 130, 70, 0], [-20, -150, 130, 70, 0.05]];
  spots.forEach(([x, y, w, d, rot], i) => { const [a, b, k] = kinds[i]; const t = fieldTex(a, b, k); t.repeat.set(w / 14, d / 14); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M('#ffffff', { map: t, roughness: 1 })); m.position.set(x, y, 0.06 + i * 0.002); m.rotation.z = rot; m.receiveShadow = true; g.add(m); });
  /* yard pad + dirt road */
  const dirt = speckleTex('#9b8062', ['#7a634a', '#b79d7c'], 3000, 256, 4);
  const pad = new THREE.Mesh(new THREE.CircleGeometry(16, 48), M('#ffffff', { map: dirt, roughness: 1 })); pad.position.z = 0.08; pad.receiveShadow = true; g.add(pad);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(900, 7), M('#ffffff', { map: dirt, roughness: 1 })); road.position.set(0, 44, 0.07); road.receiveShadow = true; road.material.map = dirt.clone(); road.material.map.repeat.set(60, 1); g.add(road);
  /* barn */
  const barn = (() => { const parts = []; const W = 18, D = 28, H = 7;
    parts.push([zbox(W, D, H, 0, 0, 0), '#a8322b']);
    const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, 1.5); sh.lineTo(0, 6.2); sh.lineTo(-W / 2, 1.5); sh.closePath();
    const gab = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, D / 2, H); parts.push([gab, '#a8322b']);
    const roofL = new THREE.BoxGeometry(W / 1.9 + 0.8, D + 1.2, 0.35); roofL.rotateY(Math.atan2(4.7, W / 2)); roofL.translate(-W / 4 - 0.1, 0, H + 3.9); parts.push([roofL, '#4b4e55']);
    const roofR = new THREE.BoxGeometry(W / 1.9 + 0.8, D + 1.2, 0.35); roofR.rotateY(-Math.atan2(4.7, W / 2)); roofR.translate(W / 4 + 0.1, 0, H + 3.9); parts.push([roofR, '#4b4e55']);
    parts.push([zbox(7, 0.3, 5.2, 0, -D / 2 - 0.05, 0), '#efe9dc']); parts.push([zbox(0.5, 0.35, 5.4, 0, -D / 2 - 0.1, 0), '#a8322b']);
    for (const s of [-1, 1]) { const r = new THREE.BoxGeometry(0.4, 0.3, 7.4); r.rotateY(Math.PI / 2 * 0); parts.push([zbox(0.4, 0.35, 5.6, s * 2.4, -D / 2 - 0.12, 0), '#efe9dc']); }
    parts.push([zbox(0.3, 0.3, 5.5, 0, -D / 2 - 0.15, 0), '#efe9dc', mat4(0, 0, 0, 0, 0, 0)]);
    return new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); })();
  barn.position.set(-42, 30, 0.08); barn.rotation.z = 0.2; barn.receiveShadow = true; g.add(barn);
  /* silos */
  const silo = mergeParts([[zcyl(3.6, 3.6, 0, 15, 32), '#c9ced3'], [zcyl(3.7, 3.7, 3, 3.4, 32), '#a5abb1'], [zcyl(3.7, 3.7, 7, 7.4, 32), '#a5abb1'], [zcyl(3.7, 3.7, 11, 11.4, 32), '#a5abb1'], [new THREE.SphereGeometry(3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, 15), '#b94a3a'], [zcyl(0.3, 0.3, 18.6, 19.6, 8), '#8a8f95']]);
  [[-24, 42, 1], [-31, 47, 0.8]].forEach(([x, y, s]) => { const m = new THREE.Mesh(silo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.55 })); m.position.set(x, y, 0.08); m.scale.setScalar(s); g.add(m); });
  /* farmhouse */
  const house = (() => { const parts = [[zbox(12, 9, 5, 0, 0, 0), '#f3eee2']]; const sh = new THREE.Shape(); sh.moveTo(-6.4, 0); sh.lineTo(6.4, 0); sh.lineTo(0, 3.6); sh.closePath();
    const rf = new THREE.ExtrudeGeometry(sh, { depth: 10.4, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 5.2, 5); parts.push([rf, '#8a3b2c']);
    parts.push([zbox(1.2, 0.2, 2.2, 0, -4.55, 0), '#5a3a22']); for (const x of [-3.5, 3.5]) parts.push([zbox(1.6, 0.2, 1.4, x, -4.55, 1.6), '#2d3f55']); parts.push([zbox(1.4, 1.4, 4, 3.5, 1.5, 5.5), '#a4a095']);
    return new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); })();
  house.position.set(-4, 46, 0.08); g.add(house);
  /* trees + fences */
  const treeG = roundTreeGeom(7, 8, '#3f8a34'); const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); const tm = [];
  for (let i = 0; i < 90; i++) { const a = R() * 6.28, r = 60 + R() * 380; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (Math.abs(x) < 130 && Math.abs(y) < 250 && R() < 0.8) continue; tm.push(mat4(x, y, hgt(x, y) - 0.05, 0, 0, R() * 6, 0.8 + R() * 0.9)); }
  for (let i = -8; i <= 8; i += 2) tm.push(mat4(i * 14, 54, 0.1, 0, 0, R() * 6, 0.9 + R() * 0.4));
  g.add(instanced(treeG, treeMat, tm));
  const posts = [], rails = [];
  const fence = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / 4); const a = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i <= n; i++) posts.push(mat4(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 0.08)); for (const z of [0.5, 1.0]) rails.push(mat4((x0 + x1) / 2, (y0 + y1) / 2, 0.08 + z, 0, 0, a, L, 0.08, 0.12)); };
  spots.forEach(([x, y, w, d, rot]) => { const c = Math.cos(rot), s = Math.sin(rot); const pts = [[-w / 2 - 2, -d / 2 - 2], [w / 2 + 2, -d / 2 - 2], [w / 2 + 2, d / 2 + 2], [-w / 2 - 2, d / 2 + 2]].map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]); for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; fence(a[0], a[1], b[0], b[1]); } });
  g.add(instanced(zcyl(0.1, 0.1, 0, 1.3, 6), M('#7a5a3a'), posts)); g.add(instanced(new THREE.BoxGeometry(1, 1, 1), M('#9a7650'), rails));
  /* pond */
  const pond = new THREE.Mesh(new THREE.CircleGeometry(20, 56), new THREE.MeshPhysicalMaterial({ color: '#2f6f8e', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.92, clearcoat: 1 })); pond.scale.set(1.4, 1, 1); pond.position.set(30, -28, 0.09); g.add(pond);
  const edge = new THREE.Mesh(new THREE.RingGeometry(19.6, 22.4, 56), M('#8f7a58')); edge.scale.set(1.4, 1, 1); edge.position.set(30, -28, 0.085); g.add(edge);
  /* hay bales + tractor + animals */
  const bale = zcyl(0.9, 0.9, 0, 1.3, 20); const bm = []; for (let i = 0; i < 14; i++) { const x = 95 + R() * 70 - 35, y = -60 + R() * 80 - 40; bm.push(mat4(x, y, 0.95, Math.PI / 2, 0, R() * 3, 1)); } g.add(instanced(bale, M('#d9b54a', { roughness: 1 }), bm));
  const tractor = (() => { const parts = [[zbox(4.2, 1.8, 1.2, 0, 0, 0.7), '#2e7d32'], [zbox(1.6, 1.7, 1.4, -0.5, 0, 1.9), '#2e7d32'], [zbox(1.7, 1.8, 0.1, -0.5, 0, 3.3), '#222'], [zbox(1.4, 1.6, 1.0, -0.6, 0, 2.0), '#bcd9ea'], [zcyl(0.08, 0.08, 0, 1.6, 8), '#333', mat4(1.6, 0.4, 1.9)]]; for (const [x, y, r] of [[-1.5, 1.2, 0.95], [-1.5, -1.2, 0.95], [1.5, 0.95, 0.55], [1.5, -0.95, 0.55]]) { parts.push([zcyl(r, r, -0.3, 0.3, 24), '#1a1a1a', mat4(x, y, r, Math.PI / 2)]); parts.push([zcyl(r * 0.55, r * 0.55, -0.32, 0.32, 16), '#d9a21b', mat4(x, y, r, Math.PI / 2)]); } return new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 })); })();
  tractor.position.set(24, 18, 0.08); tractor.rotation.z = 0.6; g.add(tractor);
  const cow = mergeParts([[ellipsoid(1.1, 0.5, 0.55, 0, 0, 1.2), '#f2f0ea'], [ellipsoid(0.35, 0.3, 0.3, 1.25, 0, 1.45), '#f2f0ea'], [ellipsoid(0.4, 0.2, 0.25, -0.2, 0.34, 1.35), '#2a2a2a'], [ellipsoid(0.3, 0.2, 0.25, 0.5, -0.34, 1.1), '#2a2a2a'], [zcyl(0.07, 0.09, 0, 0.9, 6), '#e5e1d8', mat4(0.6, 0.25, 0)], [zcyl(0.07, 0.09, 0, 0.9, 6), '#e5e1d8', mat4(0.6, -0.25, 0)], [zcyl(0.07, 0.09, 0, 0.9, 6), '#e5e1d8', mat4(-0.6, 0.25, 0)], [zcyl(0.07, 0.09, 0, 0.9, 6), '#e5e1d8', mat4(-0.6, -0.25, 0)]]);
  const sheep = mergeParts([[ellipsoid(0.55, 0.38, 0.4, 0, 0, 0.75, 14, 10), '#f4f2ec'], [ellipsoid(0.2, 0.16, 0.18, 0.6, 0, 0.88), '#2c2a28'], ...[[0.25, 0.18], [0.25, -0.18], [-0.25, 0.18], [-0.25, -0.18]].map(([x, y]) => [zcyl(0.04, 0.05, 0, 0.5, 5), '#2c2a28', mat4(x, y, 0)])]);
  const cm = [], sm = []; for (let i = 0; i < 9; i++) cm.push(mat4(60 + R() * 70, 20 - R() * 30 + 10, 0.1, 0, 0, R() * 6.28)); for (let i = 0; i < 16; i++) sm.push(mat4(-120 + R() * 60, -20 - R() * 50, 0.1, 0, 0, R() * 6.28));
  const cI = instanced(cow, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), cm), sI = instanced(sheep, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), sm); g.add(cI, sI);
  /* windmill */
  const mill = new THREE.Group(); const tower = new THREE.Mesh(mergeParts([[zcyl(1.4, 0.7, 0, 22, 8), '#e9e4d8'], [zcyl(0.9, 0.9, 22, 23.4, 8), '#4b4e55']]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); mill.add(tower);
  const rotor = new THREE.Group(); rotor.position.set(0, -1.3, 23);
  for (let b = 0; b < 4; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 8.6), M('#f1f1ee')); bl.position.set(0, 0, 4.6); const arm = new THREE.Group(); arm.rotation.y = b * Math.PI / 2; arm.add(bl); rotor.add(arm); }
  rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), M('#4b4e55'))); mill.add(rotor); mill.position.set(140, 160, 0.1); g.add(mill);
  upd.push((t) => { rotor.rotation.y = t * 0.5; cI.rotation.z = 0; });
  return { group: g, ground: true, groundZ: 0.08, fog: { dist: 5200 }, exposure: 0.62, update(t, dt, S) { upd.forEach(f => f(t, dt, S)); } };
}
