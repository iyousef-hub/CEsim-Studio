/* Desert (bar), space and sea scenery (metres, Z up). */
import * as THREE from 'three';
import { rng, M, canvasTex, mergeParts, mat4, zcyl, zbox, ellipsoid, blob, instanced, terrain, acaciaGeom, camelGeom, palmGeom, speckleTex, noise2, noise3, fbm2, fbm3, smoothstep, clamp, lerp } from './env-util.js';

/* ===================== DESERT ("bar") ===================== */
export function buildDesert(ctx) {
  const R = rng(31), g = new THREE.Group(); const upd = [];
  const hgt = (x, y) => {
    const r = Math.hypot(x, y);
    const warp = fbm2(x / 260, y / 260, 3, 4) * 70;
    const u = (x * 0.82 + y * 0.57 + warp) / 120; let s = u - Math.floor(u);
    const crest = s < 0.72 ? smoothstep(0, 0.72, s) : 1 - smoothstep(0.72, 1, s);
    const amp = 4 + 11 * fbm2(x / 520 + 9, y / 520, 2, 6);
    const dunes = Math.pow(crest, 1.6) * amp * (0.55 + 0.45 * fbm2(x / 90, y / 90, 3, 3));
    const ripple = (noise2(x / 3.2 + y / 11, y / 2.6, 8) - 0.5) * 0.25;
    const ridge = 1 - Math.abs(2 * fbm2(x / 430, y / 430, 4, 2) - 1);
    const mount = Math.pow(ridge, 2.4) * 260 * smoothstep(900, 1500, r) + fbm2(x / 70, y / 70, 3, 7) * 22 * smoothstep(900, 1500, r);
    const mesa = smoothstep(0.62, 0.7, fbm2(x / 300 + 40, y / 300, 3, 11)) * 38 * smoothstep(380, 560, r) * (1 - smoothstep(900, 1300, r));
    return (dunes + ripple) * smoothstep(60, 190, r) + mount + mesa;
  };
  const sand = new THREE.Color('#e2c088'), sand2 = new THREE.Color('#d1a266'), pale = new THREE.Color('#efd9a8'), rockA = new THREE.Color('#8b6a4f'), rockB = new THREE.Color('#b08a62'), gravel = new THREE.Color('#a48c6a');
  const tg = terrain(3200, 400, hgt, (c, x, y, h, nz) => {
    const n = noise2(x / 55, y / 55, 3), f = noise2(x / 6, y / 6, 5);
    c.copy(sand).lerp(sand2, n * 0.8); c.lerp(pale, clamp((h - 6) / 18, 0, 0.6) * f); c.lerp(gravel, smoothstep(0.62, 0.78, noise2(x / 120 + 7, y / 120, 9)) * 0.7);
    if (h > 40 || nz < 0.8) { const band = 0.5 + 0.5 * Math.sin(h * 0.35 + noise2(x / 30, y / 30, 2) * 4); c.copy(rockA).lerp(rockB, band * 0.8 + f * 0.2).lerp(sand2, smoothstep(40, 0, h) * 0.4); }
    c.multiplyScalar(0.94 + f * 0.1);
  });
  const ter = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); ter.receiveShadow = true; ter.position.z = -0.04; g.add(ter);
  /* rocks */
  const rockG = [blob(1, 3, 2, 0.7, 0.35), blob(1, 8, 2, 0.6, 0.4), blob(1, 14, 2, 0.8, 0.3)]; const rockMat = new THREE.MeshStandardMaterial({ color: '#8c6d52', roughness: 1, flatShading: false });
  rockG.forEach((rg, k) => { const m = []; for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = 70 + R() * 700; const x = Math.cos(a) * r, y = Math.sin(a) * r; const s = 0.6 + R() * R() * 5; m.push(mat4(x, y, hgt(x, y) + s * 0.2, R(), R(), R() * 6, s * (1 + R() * 0.6), s, s * 0.8)); } const im = instanced(rg, rockMat, m, m.map(() => new THREE.Color().setHSL(0.07 + R() * 0.03, 0.3, 0.3 + R() * 0.2))); g.add(im); });
  /* trees and shrubs */
  const acG = [acaciaGeom(5.5, 2), acaciaGeom(4.2, 9), acaciaGeom(6.5, 14)]; const acMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  acG.forEach((ag, k) => { const m = []; for (let i = 0; i < 14; i++) { const a = R() * 6.28, r = 55 + R() * 520; const x = Math.cos(a) * r, y = Math.sin(a) * r; m.push(mat4(x, y, hgt(x, y) - 0.1, 0, 0, R() * 6.28, 0.8 + R() * 0.8)); } g.add(instanced(ag, acMat, m)); });
  const palm = palmGeom(9, 3); const pm = []; for (let i = 0; i < 9; i++) { const a = 2.2 + R() * 0.9, r = 90 + R() * 40; const x = Math.cos(a) * r + (R() - 0.5) * 18, y = Math.sin(a) * r; pm.push(mat4(x, y, hgt(x, y), 0, 0, R() * 6, 0.8 + R() * 0.5)); } g.add(instanced(palm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), pm));
  const shrub = blob(1, 5, 2, 0.6, 0.35); const sm = []; for (let i = 0; i < 160; i++) { const a = R() * 6.28, r = 40 + R() * 800; const x = Math.cos(a) * r, y = Math.sin(a) * r; const s = 0.4 + R() * 1.0; sm.push(mat4(x, y, hgt(x, y) + s * 0.1, 0, 0, R() * 6, s * 1.4, s * 1.4, s)); }
  g.add(instanced(shrub, new THREE.MeshStandardMaterial({ roughness: 1 }), sm, sm.map(() => new THREE.Color().setHSL(0.18 + R() * 0.06, 0.25 + R() * 0.2, 0.28 + R() * 0.12))));
  const tuft = zcyl(0.0, 0.07, 0, 0.7, 4); const tm = []; for (let i = 0; i < 500; i++) { const a = R() * 6.28, r = 30 + R() * 500; const x = Math.cos(a) * r, y = Math.sin(a) * r; for (let k = 0; k < 4; k++) tm.push(mat4(x + (R() - 0.5) * 1.2, y + (R() - 0.5) * 1.2, hgt(x, y), (R() - 0.5) * 0.6, (R() - 0.5) * 0.6, R() * 6, 1 + R(), 1 + R(), 0.6 + R() * 0.7)); }
  g.add(instanced(tuft, M('#a89a5a', { roughness: 1 }), tm));
  /* bedouin tent */
  const tent = new THREE.Group(); {
    const hair = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M('#ffffff', { map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#2b241f'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 22) { c.fillStyle = x % 44 ? '#3a2f26' : '#1e1814'; c.fillRect(x, 0, 10, h); } for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(255,255,255,${R() * 0.06})`; c.fillRect(R() * w, R() * h, 1, 1 + R() * 6); } }, { repeat: true }), roughness: 1, side: THREE.DoubleSide }));
    const W = 9, D = 6, H = 3.2;
    const roofA = hair.clone(); roofA.scale.set(W, Math.hypot(D / 2, 0.9) + 0.3, 1); roofA.position.set(0, -D / 4 - 0.2, H - 0.45); roofA.rotation.x = Math.atan2(0.9 + 0.5, D / 2 * 1) * 0.0 + 0.5; roofA.geometry = new THREE.PlaneGeometry(1, 1);
    const roofL = hair.clone(); roofL.scale.set(W, Math.hypot(D / 2, H - 1.6), 1); roofL.position.set(0, -D / 4, (H + 1.6) / 2); roofL.rotation.x = Math.atan2(H - 1.6, D / 2);
    const roofR = hair.clone(); roofR.scale.set(W, Math.hypot(D / 2, H - 0.3), 1); roofR.position.set(0, D / 4, (H + 0.3) / 2); roofR.rotation.x = -Math.atan2(H - 0.3, D / 2);
    const back = hair.clone(); back.scale.set(W, H - 0.1, 1); back.rotation.x = Math.PI / 2; back.position.set(0, D / 2, (H - 0.1) / 2); back.rotation.set(Math.PI / 2, 0, 0);
    const sideL = hair.clone(); sideL.scale.set(D, H, 1); sideL.rotation.set(Math.PI / 2, 0, Math.PI / 2); sideL.position.set(-W / 2, 0, H * 0.5 - 0.2);
    tent.add(roofL, roofR, back, sideL);
    const poles = mergeParts([[zcyl(0.06, 0.06, 0, H + 0.2, 6), '#5a3d22', mat4(-W / 2 + 0.2, 0, 0)], [zcyl(0.06, 0.06, 0, H + 0.2, 6), '#5a3d22', mat4(W / 2 - 0.2, 0, 0)], [zcyl(0.06, 0.06, 0, H + 0.2, 6), '#5a3d22', mat4(0, 0, 0)], [zcyl(0.05, 0.05, 0, 1.7, 6), '#5a3d22', mat4(-W / 2 + 0.2, -D / 2, 0)], [zcyl(0.05, 0.05, 0, 1.7, 6), '#5a3d22', mat4(W / 2 - 0.2, -D / 2, 0)]]);
    tent.add(new THREE.Mesh(poles, new THREE.MeshStandardMaterial({ vertexColors: true })));
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, D - 1), M('#ffffff', { map: canvasTex(256, 192, (c, w, h) => { c.fillStyle = '#8c1c13'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8c27a'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#1e3a5f' : '#e8c27a'; c.beginPath(); c.moveTo(30 + i * 30, h / 2); c.lineTo(45 + i * 30, h / 2 - 22); c.lineTo(60 + i * 30, h / 2); c.lineTo(45 + i * 30, h / 2 + 22); c.fill(); } }), roughness: 1 })); rug.position.set(0, 0, 0.06); tent.add(rug);
    tent.position.set(-34, 36, hgt(-34, 36)); tent.rotation.z = -0.3; g.add(tent);
  }
  /* fire pit */
  const fire = new THREE.Group(); const stones = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; stones.push(mat4(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.15, R(), R(), R(), 0.28, 0.28, 0.22)); } fire.add(instanced(blob(1, 3, 1, 0.8, 0.3), M('#6d645b', { roughness: 1 }), stones));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.5, 10, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0.85, side: THREE.DoubleSide })); flame.position.z = 0.9; fire.add(flame);
  const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 10, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.9, side: THREE.DoubleSide })); flame2.position.z = 0.7; fire.add(flame2);
  fire.position.set(-22, 20, hgt(-22, 20)); g.add(fire);
  upd.push(t => { const f = 1 + 0.18 * Math.sin(t * 17) + 0.1 * Math.sin(t * 31); flame.scale.set(1, 1, f); flame2.scale.set(1, 1, 1 / f * 1.1); flame.rotation.z = t * 2; });
  /* camels */
  const cg = camelGeom(); const cMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); const camels = [];
  [[40, 40, 0.9], [48, 28, 2.4], [55, 46, 0.3], [-60, 60, 1.6]].forEach(([x, y, r]) => { const m = new THREE.Mesh(cg, cMat); m.position.set(x, y, hgt(x, y)); m.rotation.z = r; m.castShadow = false; g.add(m); camels.push(m); });
  upd.push(t => { camels.forEach((c, i) => { c.rotation.y = Math.sin(t * 0.5 + i) * 0.012; }); });
  /* old wooden well-pole / tripod for scale */
  return { group: g, ground: true, groundZ: -0.04, fog: { dist: 4200, warm: true }, exposure: 0.62, update(t, dt, S) { upd.forEach(f => f(t, dt, S)); fire.visible = true; } };
}

/* ===================== SPACE ===================== */
function planetTex(kind, seed) {
  const R = rng(seed);
  return canvasTex(1024, 512, (c, w, h) => {
    const img = c.createImageData(w, h); const d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const lon = x / w * Math.PI * 2, lat = (0.5 - y / h) * Math.PI; const px = Math.cos(lat) * Math.cos(lon), py = Math.cos(lat) * Math.sin(lon), pz = Math.sin(lat);
      let r, gg, b;
      if (kind === 'earth') {
        const e = fbm3(px * 2.2, py * 2.2, pz * 2.2, 6, seed) ;
        const ice = smoothstep(0.82, 0.92, Math.abs(pz));
        if (e > 0.5) { const h2 = (e - 0.5) * 2; const dry = fbm3(px * 3 + 9, py * 3, pz * 3, 3, seed + 4); const lat2 = Math.abs(pz); r = lerp(70, 190, dry * (1 - lat2)) * (1 - h2 * 0.2); gg = lerp(120, 150, 1 - dry * 0.9) * (1 - h2 * 0.1); b = lerp(55, 80, dry); if (h2 > 0.45) { r += 50; gg += 40; b += 35; } }
        else { const depth = (0.5 - e) * 2; r = lerp(25, 6, depth) + 20 * Math.max(0, 0.08 - depth) * 12; gg = lerp(105, 40, depth * 1.2); b = lerp(150, 95, depth); }
        r = lerp(r, 240, ice); gg = lerp(gg, 245, ice); b = lerp(b, 250, ice);
      } else {
        const n = fbm3(px * 4, py * 4, pz * 4, 6, seed); const base = 118 + n * 90; r = base; gg = base * 0.98; b = base * 0.94;
      }
      const i = (y * w + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    if (kind === 'moon') { for (let i = 0; i < 140; i++) { const x = R() * w, y = R() * h, rr = 3 + R() * R() * 34; c.fillStyle = 'rgba(40,40,44,.35)'; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); c.strokeStyle = 'rgba(225,225,228,.4)'; c.lineWidth = Math.max(1, rr * 0.15); c.beginPath(); c.arc(x, y, rr, 0, 7); c.stroke(); } }
  }, { aniso: 8 });
}
function cloudShellTex() { return canvasTex(1024, 512, (c, w, h) => { const img = c.createImageData(w, h); const d = img.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const lon = x / w * Math.PI * 2, lat = (0.5 - y / h) * Math.PI; const px = Math.cos(lat) * Math.cos(lon), py = Math.cos(lat) * Math.sin(lon), pz = Math.sin(lat); const n = fbm3(px * 3.4 + 5, py * 3.4, pz * 3.4, 6, 77); const a = smoothstep(0.5, 0.75, n); const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a * 235; } c.putImageData(img, 0, 0); }, { aniso: 8 }); }
export function buildSpace(ctx) {
  const R = rng(41), g = new THREE.Group(), back = new THREE.Group(); const upd = [];
  /* stars and galaxy band (follow the camera) */
  const dotTex = canvasTex(32, 32, (c, w, h) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const mkStars = (n, size, rad) => { const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, s = Math.sqrt(1 - u * u); pos.set([s * Math.cos(a) * rad, s * Math.sin(a) * rad, u * rad], i * 3); const t = R(); const c = new THREE.Color().setHSL(t < 0.2 ? 0.6 : t < 0.35 ? 0.08 : 0.12, t < 0.35 ? 0.5 : 0.1, 0.75 + R() * 0.25); col.set([c.r, c.g, c.b], i * 3); } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(gg, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false, map: dotTex, alphaTest: 0.02 })); p.frustumCulled = false; p.renderOrder = -20; return p; };
  const stars = [mkStars(5000, 2.4, 800000), mkStars(1100, 4, 790000), mkStars(140, 7, 780000)]; stars.forEach(s => back.add(s));
  const milky = new THREE.Mesh(new THREE.SphereGeometry(770000, 48, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const img = c.getImageData(0, 0, w, h); const d = img.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const lon = x / w * 6.2832, lat = (0.5 - y / h) * Math.PI; const px = Math.cos(lat) * Math.cos(lon), py = Math.cos(lat) * Math.sin(lon), pz = Math.sin(lat); const band = Math.exp(-Math.pow((0.55 * px + 0.3 * py + 0.78 * pz) * 3.2, 2)); const n = fbm3(px * 5, py * 5, pz * 5, 5, 3); const v = band * (0.25 + n * 0.9); const i = (y * w + x) * 4; d[i] = v * 150; d[i + 1] = v * 135; d[i + 2] = v * 175; d[i + 3] = 255; } c.putImageData(img, 0, 0); }) })); milky.renderOrder = -21; back.add(milky);
  /* sun glare */
  const glareTex = canvasTex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,245,1)'); gr.addColorStop(0.08, 'rgba(255,248,220,.95)'); gr.addColorStop(0.25, 'rgba(255,225,160,.35)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glareTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); glare.scale.setScalar(160000); glare.renderOrder = -10; back.add(glare);
  /* Earth, atmosphere, Moon (in the scaled world) */
  const earth = new THREE.Group(); earth.position.set(-3600, 6900, -1800);
  const eMesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 128, 64).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: planetTex('earth', 5), roughness: 0.85, metalness: 0 })); earth.add(eMesh);
  const cl = new THREE.Mesh(new THREE.SphereGeometry(3030, 96, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: cloudShellTex(), transparent: true, roughness: 1, depthWrite: false })); earth.add(cl);
  const atmoMat = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, uniforms: { c: { value: new THREE.Color('#5aa8ff') } }, vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vP = -mv.xyz; gl_Position = projectionMatrix*mv; }', fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vP; void main(){ float i = pow(0.78 - dot(normalize(vN), normalize(vP)) * -1.0 * 0.0 - abs(dot(normalize(vN), normalize(vP))) * 0.0, 1.0); float f = pow(clamp(1.0 + dot(normalize(vN), normalize(vP)) * 1.0, 0.0, 1.0), 2.2); gl_FragColor = vec4(c, 1.0) * f * 1.4; }' });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(3200, 64, 32), atmoMat); earth.add(atmo); g.add(earth);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(520, 64, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: planetTex('moon', 9), roughness: 1 })); moon.position.set(-6500, 4800, -400); g.add(moon);
  /* station pad */
  const padTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#2a3038'; c.fillRect(0, 0, w, h); c.strokeStyle = '#46505c'; c.lineWidth = 2; for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } c.strokeStyle = '#27d3ff'; c.lineWidth = 5; c.strokeRect(24, 24, w - 48, h - 48); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${R() * 0.05})`; c.fillRect(R() * w, R() * h, 30, 2); } }, { aniso: 16 });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.6, 0.8, 6).rotateX(Math.PI / 2), [M('#59636f', { metalness: 0.8, roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: padTex, metalness: 0.6, roughness: 0.45 }), M('#59636f', { metalness: 0.8, roughness: 0.4 })]); pad.position.z = -0.4; pad.rotation.z = Math.PI / 6; pad.receiveShadow = true; g.add(pad);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(11.2, 0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#4be0ff' })); rim.rotation.z = Math.PI / 6; rim.position.z = 0.05; g.add(rim);
  const truss = new THREE.Mesh(mergeParts([[zcyl(1.2, 2.4, -30, -0.8, 12), '#59636f'], [zbox(120, 1.2, 1.2, 0, 0, -12), '#8a949f'], ...[-1, 1].flatMap(s => [[zbox(26, 0.15, 11, s * 52, 0, -17.5), '#17306b'], [zbox(26, 0.3, 0.4, s * 52, 0, -12), '#d6a83a']]) , [zcyl(0.2, 0.2, -12, -2, 6), '#cfd6dd', mat4(0, 0, 0)]]), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.4 })); g.add(truss);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff3b30' })); beacon.position.set(9.4, 0, 0.5); g.add(beacon); upd.push(t => { beacon.visible = (t % 1.2) < 0.6; });
  const dish = new THREE.Group(); dish.add(new THREE.Mesh(new THREE.SphereGeometry(2, 24, 12, 0, 6.283, 0, 1.0).rotateX(0), M('#d8dde2', { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }))); dish.position.set(-6, -4, 2.2); dish.rotation.x = -0.6; g.add(dish);
  /* satellite and asteroids */
  const sat = new THREE.Group(); sat.add(new THREE.Mesh(zbox(2, 2, 2.4, 0, 0, -1.2), M('#c9ae4f', { metalness: 0.9, roughness: 0.3 }))); for (const s of [-1, 1]) sat.add(Object.assign(new THREE.Mesh(zbox(5, 0.1, 2, s * 3.8, 0, -1), M('#1b3d8a', { metalness: 0.5, roughness: 0.3 })), {})); g.add(sat);
  const asts = []; for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 90 + R() * 420; const s = 2 + R() * R() * 26; const m = new THREE.Mesh(blob(s, i * 5, 3, 0.8, 0.38), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.07, 0.12, 0.25 + R() * 0.2), roughness: 1 })); m.position.set(Math.cos(a) * r, Math.sin(a) * r, (R() - 0.3) * 160); m.userData.s = [R() * 0.3, R() * 0.3, R() * 0.3]; g.add(m); asts.push(m); }
  upd.push((t, dt, S) => {
    eMesh.rotation.z = t * 0.01; cl.rotation.z = t * 0.014; moon.rotation.z = t * 0.003;
    const a = t * 0.05; sat.position.set(Math.cos(a) * 70, Math.sin(a) * 70, 45 + Math.sin(a * 2) * 10); sat.rotation.z = a + Math.PI / 2;
    asts.forEach(m => { m.rotation.x += m.userData.s[0] * dt * 0.4; m.rotation.y += m.userData.s[1] * dt * 0.4; m.rotation.z += m.userData.s[2] * dt * 0.4; });
    glare.position.copy(S.dir).multiplyScalar(700000);
    const sunDirE = S.dir.clone(); atmoMat.uniforms.c.value.set('#5aa8ff');
  });
  return { group: g, backdrop: back, ground: false, space: true, fog: null, exposure: 0.9, lighting: { hemi: ['#1b2b4f', '#05060a', 0.35], fill: ['#4a78c8', 0.28], sun: 3.4, sunColor: '#fff6e5' }, update(t, dt, S) { upd.forEach(f => f(t, dt, S)); } };
}

/* ===================== SEA ===================== */
const WAVES = [[0.92, 0.39, 62, 0.55, 1.0], [-0.55, 0.83, 31, 0.28, 1.1], [0.3, -0.95, 17, 0.14, 1.25], [-0.98, -0.2, 9, 0.07, 1.4], [0.7, 0.7, 4.6, 0.03, 1.6]];
export function waveH(x, y, t) { let z = 0; for (const [dx, dy, L, A, sp] of WAVES) { const k = 6.2832 / L, w = Math.sqrt(9.8 * k) * sp; z += A * Math.sin(k * (dx * x + dy * y) - w * t); } return z; }
export function buildSea(ctx) {
  const R = rng(53), g = new THREE.Group(); const upd = [];
  const WL = -3.2;
  const uniforms = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uSunCol: { value: new THREE.Color('#fff4d8') }, uHor: { value: new THREE.Color('#b8d4ea') }, uZen: { value: new THREE.Color('#4f86c6') }, uDeep: { value: new THREE.Color('#05324a') }, uShallow: { value: new THREE.Color('#12708f') }, uFog: { value: 0.00045 }, uWaves: { value: WAVES.map(w => new THREE.Vector4(w[0], w[1], 6.2832 / w[2], w[3])) }, uSpeed: { value: WAVES.map(w => w[4]) } };
  const vs = `uniform float uTime; uniform vec4 uWaves[5]; uniform float uSpeed[5]; varying vec3 vW; varying vec3 vN; varying float vH;
void main(){ vec3 p = position; vec3 d = vec3(0.0); vec2 slope = vec2(0.0); float sy = 0.0; float h = 0.0;
 for(int i=0;i<5;i++){ vec4 w = uWaves[i]; float k = w.z; float om = sqrt(9.8*k)*uSpeed[i]; float ph = k*dot(w.xy, position.xy) - om*uTime; float s = sin(ph), c = cos(ph);
  float q = 0.55 / (k*w.w*5.0 + 0.0001); q = min(q, 1.0)*0.6; d.xy += q*w.w*w.xy*c; h += w.w*s; slope += w.xy*k*w.w*c; sy += q*k*w.w*s; }
 p.xy += d.xy; p.z += h; vH = h; vN = normalize(vec3(-slope.x, -slope.y, 1.0 - sy)); vec4 wp = modelMatrix*vec4(p,1.0); vW = wp.xyz; gl_Position = projectionMatrix*viewMatrix*wp; }`;
  const fs = `uniform float uTime; uniform vec3 uSun, uSunCol, uHor, uZen, uDeep, uShallow; uniform float uFog; varying vec3 vW; varying vec3 vN; varying float vH;
float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }
void main(){ vec3 V = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW);
 vec2 q = vW.xy; float n1 = vn(q*0.35 + vec2(uTime*0.25, uTime*0.12)), n2 = vn(q*0.9 - vec2(uTime*0.3, uTime*0.2)), n3 = vn(q*2.6 + uTime*0.4);
 vec3 N = normalize(vN + vec3((n1-0.5)*0.35 + (n3-0.5)*0.12, (n2-0.5)*0.35 + (n3-0.5)*0.12, 0.0)*(1.0/(1.0+dist*0.004)));
 float cosv = clamp(dot(N, V), 0.0, 1.0); float fr = 0.02 + 0.98*pow(1.0-cosv, 5.0);
 vec3 R = reflect(-V, N); float up = clamp(R.z, 0.0, 1.0); vec3 sky = mix(uHor, uZen, pow(up, 0.45));
 float sp = pow(max(dot(R, uSun), 0.0), 700.0)*9.0 + pow(max(dot(R, uSun), 0.0), 60.0)*0.35; vec3 spec = uSunCol*sp*step(0.0, uSun.z + 0.05);
 float depthMix = clamp(0.5 + vH*0.9 + (n1-0.5)*0.4, 0.0, 1.0); vec3 body = mix(uDeep, uShallow, depthMix);
 float sss = pow(clamp(dot(-V, uSun)*0.5+0.5, 0.0, 1.0), 4.0)*clamp(vH*1.5+0.3, 0.0, 1.0); body += vec3(0.05, 0.28, 0.24)*sss*max(uSun.z, 0.0);
 vec3 col = mix(body, sky, fr) + spec;
 float foam = smoothstep(0.62, 0.95, vH*1.1 + (n2-0.5)*0.5) * smoothstep(0.35, 0.7, n3); col = mix(col, vec3(0.95,0.97,1.0)*(0.35+0.65*max(uSun.z,0.0)), foam*0.65);
 float f = 1.0 - exp(-uFog*uFog*dist*dist); col = mix(col, uHor, clamp(f, 0.0, 1.0));
 gl_FragColor = vec4(col, 1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
  const wmat = new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 420, 420), wmat); water.position.z = WL; water.frustumCulled = false; g.add(water);
  /* deep fine-detail patch close to the pier */
  const water2 = new THREE.Mesh(new THREE.PlaneGeometry(260, 260, 360, 360), wmat); water2.position.z = WL + 0.004; water2.frustumCulled = false; g.add(water2);
  /* pier at the origin */
  const planks = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#8a6a48'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { c.fillStyle = `hsl(${28 + R() * 6},${30 + R() * 10}%,${32 + R() * 12}%)`; c.fillRect(0, y + 1, w, 14); for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(R() * w, y + R() * 14, 20 + R() * 60, 1); } c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect((R() * w) | 0, y, 2, 16); } }, { repeat: true, aniso: 16 }); planks.repeat.set(2, 1.5);
  const deckW = 28, deckD = 22;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, deckD, 0.5), [M('#6f5238'), M('#6f5238'), M('#6f5238'), M('#6f5238'), new THREE.MeshStandardMaterial({ map: planks, roughness: 0.85 }), M('#4a3626')]); deck.position.z = -0.25; deck.receiveShadow = true; g.add(deck);
  const legs = []; for (let x = -deckW / 2 + 1.5; x <= deckW / 2; x += 6.2) for (const y of [-deckD / 2 + 1, deckD / 2 - 1]) legs.push([zcyl(0.28, 0.32, -14, -0.4, 10), '#4f3a28', mat4(x, y, 0)]);
  const post = []; for (let x = -deckW / 2; x <= deckW / 2 + 0.01; x += 3.5) for (const y of [-deckD / 2 + 0.2, deckD / 2 - 0.2]) post.push([zcyl(0.07, 0.07, 0, 1.1, 6), '#d9d2c4', mat4(x, y, 0)]); for (let y = -deckD / 2 + 3.5; y < deckD / 2; y += 3.5) post.push([zcyl(0.07, 0.07, 0, 1.1, 6), '#d9d2c4', mat4(-deckW / 2 + 0.2, y, 0)]);
  const rail = [[zbox(deckW, 0.07, 0.07, 0, -deckD / 2 + 0.2, 1.05), '#d9d2c4'], [zbox(deckW, 0.07, 0.07, 0, deckD / 2 - 0.2, 1.05), '#d9d2c4'], [zbox(0.07, deckD, 0.07, -deckW / 2 + 0.2, 0, 1.05), '#d9d2c4']];
  const boll = []; for (const [x, y] of [[deckW / 2 - 1, -deckD / 2 + 1], [deckW / 2 - 1, deckD / 2 - 1]]) boll.push([zcyl(0.25, 0.3, 0, 0.55, 10), '#2b2f33', mat4(x, y, 0)], [ellipsoid(0.34, 0.34, 0.14, x, y, 0.56, 10, 6), '#2b2f33']);
  g.add(new THREE.Mesh(mergeParts([...legs, ...post, ...rail, ...boll]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })));
  /* island with a lighthouse */
  const isl = new THREE.Group(); const ig = blob(1, 7, 4, 0.2, 0.28); { const p = ig.getAttribute('position'); const cc = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const z = p.getZ(i); const c = new THREE.Color(z < 0.05 ? '#d9c699' : z < 0.35 ? '#6e9a45' : '#7d8b58'); cc.set([c.r, c.g, c.b], i * 3); } ig.setAttribute('color', new THREE.BufferAttribute(cc, 3)); }
  const im = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); im.scale.set(110, 80, 34); im.position.z = WL - 6; isl.add(im);
  const lh = mergeParts([[zcyl(4.6, 3.1, 0, 10, 24), '#f2f2ee'], [zcyl(3.9, 3.0, 10, 17, 24), '#c22b25'], [zcyl(3.0, 2.4, 17, 24, 24), '#f2f2ee'], [zcyl(3.6, 3.6, 24, 24.6, 24), '#3a3f45'], [zcyl(1.8, 1.8, 24.6, 28, 16), '#bfe7ff'], [zcyl(2.6, 0.2, 28, 31.5, 24), '#c22b25']]);
  const lhm = new THREE.Mesh(lh, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); lhm.position.set(10, 6, WL + 11); isl.add(lhm);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff3b0' })); lamp.position.set(10, 6, WL + 11 + 26.4); isl.add(lamp);
  const palm = palmGeom(8, 12); const pm = []; for (let i = 0; i < 6; i++) pm.push(mat4(-30 + R() * 50, -18 + R() * 40, WL + 2 + R() * 3, 0, 0, R() * 6, 0.8 + R() * 0.4)); isl.add(instanced(palm, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), pm));
  isl.position.set(420, 520, 0); g.add(isl);
  /* sailing boat */
  const hull = (() => { const sh = new THREE.Shape(); sh.moveTo(-5.2, 0.4); sh.quadraticCurveTo(-5.4, -0.9, -3, -1.1); sh.lineTo(3.4, -1.0); sh.quadraticCurveTo(6.4, -0.1, 7.4, 1.1); sh.lineTo(-5.2, 1.1); sh.closePath(); const gg = new THREE.ExtrudeGeometry(sh, { depth: 3.0, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 4, curveSegments: 20 }); gg.translate(0, 0, -1.5); gg.rotateX(Math.PI / 2); return gg; })();
  const boat = new THREE.Group(); {
    const parts = [[hull, '#f4f1ea'], [zbox(6.5, 2.2, 0.6, -0.3, 0, 1.0), '#b88a55'], [zbox(2.8, 1.8, 1.0, -1.5, 0, 1.5), '#e9e4d8'], [zcyl(0.1, 0.12, 0, 14, 8), '#cfd3d6', mat4(1.5, 0, 1.2)]];
    boat.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })));
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 12); sh.lineTo(5.2, 0.4); sh.closePath(); const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), M('#fbfbf8', { roughness: 0.9, side: THREE.DoubleSide })); sail.rotation.x = Math.PI / 2; sail.rotation.z = Math.PI / 2; sail.position.set(1.5, 0.05, 2.1); sail.rotation.set(Math.PI / 2, 0, Math.PI / 2); boat.add(sail);
    const sh2 = new THREE.Shape(); sh2.moveTo(0, 0); sh2.lineTo(0, 10); sh2.lineTo(-3.8, 0.3); sh2.closePath(); const jib = new THREE.Mesh(new THREE.ShapeGeometry(sh2), M('#e9684a', { roughness: 0.9, side: THREE.DoubleSide })); jib.rotation.set(Math.PI / 2, 0, Math.PI / 2); jib.position.set(1.3, 0.05, 2.0); boat.add(jib);
  } boat.scale.setScalar(1.3); g.add(boat);
  /* buoys */
  const buoyG = mergeParts([[ellipsoid(0.8, 0.8, 0.8, 0, 0, 0.2, 14, 10), '#d92b2b'], [zcyl(0.4, 0.4, 0.6, 1.0, 12), '#f4f4f0', mat4(0, 0, 0.2)], [zcyl(0.3, 0.05, 0, 2.2, 8), '#d92b2b', mat4(0, 0, 0.9)], [ellipsoid(0.16, 0.16, 0.16, 0, 0, 3.1, 8, 6), '#ffd54a']]); const buoys = [];
  [[60, 90], [-90, 140], [130, -60], [-60, -120]].forEach(([x, y]) => { const m = new THREE.Mesh(buoyG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })); g.add(m); buoys.push([m, x, y]); });
  /* gulls */
  const wingG = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.8, 0.5, 2.2, 0.1); sh.quadraticCurveTo(1.0, -0.3, 0, -0.4); sh.closePath(); return new THREE.ShapeGeometry(sh); })(); const bodyG = ellipsoid(0.7, 0.18, 0.18, 0, 0, 0, 10, 6);
  const gulls = []; for (let i = 0; i < 9; i++) { const grp = new THREE.Group(); grp.add(new THREE.Mesh(bodyG, M('#f6f6f4'))); const w1 = new THREE.Mesh(wingG, M('#f2f2f0', { side: THREE.DoubleSide })), w2 = new THREE.Mesh(wingG, M('#f2f2f0', { side: THREE.DoubleSide })); w1.rotation.set(0, 0, 0); w2.scale.x = -1; const p1 = new THREE.Group(), p2 = new THREE.Group(); w1.rotation.z = -Math.PI / 2; w2.rotation.z = -Math.PI / 2; p1.add(w1); p2.add(w2); p1.rotation.order = p2.rotation.order = 'XYZ'; grp.add(p1, p2); g.add(grp); gulls.push({ grp, p1, p2, r: 30 + R() * 50, h: 14 + R() * 24, a: R() * 6.28, sp: 0.12 + R() * 0.1, ph: R() * 6 }); }
  upd.push((t, dt, S) => {
    uniforms.uTime.value = t; uniforms.uFog.value = 1.1 / (3500 * ctx.k); uniforms.uSun.value.copy(S.dir); uniforms.uSunCol.value.copy(S.cols.sun); uniforms.uHor.value.copy(S.cols.horizon); uniforms.uZen.value.copy(S.cols.zenith);
    const day = clamp(S.el / 30 + 0.35, 0.12, 1); uniforms.uDeep.value.set('#05324a').multiplyScalar(day); uniforms.uShallow.value.set('#12708f').multiplyScalar(day);
    const bx = -80 + Math.cos(t * 0.045) * 170, by = 230 + Math.sin(t * 0.045) * 170; const vx = -Math.sin(t * 0.045), vy = Math.cos(t * 0.045);
    boat.position.set(bx, by, WL + waveH(bx, by, t * 1.0) * 0.9 + 0.5); boat.rotation.z = Math.atan2(vy, vx) - Math.PI / 2 + Math.PI / 2; boat.rotation.x = Math.sin(t * 0.9) * 0.05; boat.rotation.y = Math.sin(t * 0.7 + 1) * 0.04;
    buoys.forEach(([m, x, y], i) => { m.position.set(x, y, WL + waveH(x, y, t) * 0.9 + 0.1); m.rotation.x = Math.sin(t * 1.1 + i) * 0.12; m.rotation.y = Math.cos(t * 0.9 + i) * 0.1; });
    gulls.forEach(o => { o.a += o.sp * dt; const x = Math.cos(o.a) * o.r + 8, y = Math.sin(o.a) * o.r + 6; o.grp.position.set(x, y, o.h + Math.sin(t * 0.7 + o.ph) * 1.5); o.grp.rotation.z = o.a + Math.PI / 2; const f = Math.sin(t * 5 + o.ph) * 0.45; o.p1.rotation.y = f; o.p2.rotation.y = -f; o.grp.rotation.x = 0.1; });
    lamp.material.color.set(S.el < 4 ? '#fff3b0' : '#c9c9c0'); lamp.scale.setScalar(S.el < 4 ? 1.4 : 1);
  });
  return { group: g, ground: false, fog: null, exposure: 0.55, shadowCatcher: true, waterLevel: WL, update(t, dt, S) { upd.forEach(f => f(t, dt, S)); } };
}
