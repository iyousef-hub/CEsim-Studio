/* Helpers for the virtual environments: seeded random numbers, smooth noise,
   canvas textures and a few geometry builders. Scenery is built in metres. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash2 = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const hash3 = (x, y, z, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1103515245) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export function noise2(x, y, s = 1) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, xf), lerp(c, d, xf), yf);
}
export function noise3(x, y, z, s = 1) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const L = (dz) => lerp(lerp(hash3(xi, yi, zi + dz, s), hash3(xi + 1, yi, zi + dz, s), xf), lerp(hash3(xi, yi + 1, zi + dz, s), hash3(xi + 1, yi + 1, zi + dz, s), xf), yf);
  return lerp(L(0), L(1), zf);
}
export function fbm2(x, y, oct = 5, s = 1) { let a = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { t += a * noise2(x * f, y * f, s + i * 17); f *= 2.03; a *= 0.5; } return t; }
export function fbm3(x, y, z, oct = 5, s = 1) { let a = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { t += a * noise3(x * f, y * f, z * f, s + i * 17); f *= 2.03; a *= 0.5; } return t; }

export function canvasTex(w, h, draw, { repeat = false, aniso = 8, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  return t;
}
export const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0 }, o));

/* paint a geometry with one colour (vertex colours) so many parts can merge into one draw call */
export function colorGeom(g, color) {
  const c = new THREE.Color(color); const n = g.getAttribute('position').count; const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
/* build a merged geometry from [geometry, colour, matrix?] parts */
export function mergeParts(parts) {
  const gs = parts.map(([g, col, m]) => { let x = g.index ? g.toNonIndexed() : g.clone(); if (m) x.applyMatrix4(m); if (!x.getAttribute('uv')) x.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(x.getAttribute('position').count * 2), 2)); for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) x.deleteAttribute(k); colorGeom(x, col); return x; });
  return mergeGeometries(gs, false);
}
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
/* cylinder/cone along Z from z0 to z1 */
export function zcyl(r0, r1, z0, z1, seg = 24, open = false) { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, seg, 1, open).rotateX(Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2); return g; }
export function zbox(w, d, h, x = 0, y = 0, z = 0) { const g = new THREE.BoxGeometry(w, d, h); g.translate(x, y, z + h / 2); return g; }
export function ellipsoid(rx, ry, rz, x = 0, y = 0, z = 0, ws = 24, hs = 16) { const g = new THREE.SphereGeometry(1, ws, hs); g.scale(rx, ry, rz); g.translate(x, y, z); return g; }
/* a lumpy blob (rocks, bushes, tree crowns) */
export function blob(r, seed, detail = 3, squash = 1, lump = 0.25) {
  let g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4 * r); const p = g.getAttribute('position'); const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = noise3(v.x / r * 1.7 + seed, v.y / r * 1.7, v.z / r * 1.7, seed | 0) * 0.75 + noise3(v.x / r * 4.1 + seed, v.y / r * 4.1, v.z / r * 4.1, seed + 5) * 0.25; const f = 1 + (n - 0.5) * 2 * lump; p.setXYZ(i, v.x * f, v.y * f, v.z * f * squash); }
  g.computeVertexNormals(); return g;
}
export function instanced(geom, mat, mats, colors) {
  const im = new THREE.InstancedMesh(geom, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  if (colors) colors.forEach((c, i) => im.setColorAt(i, new THREE.Color(c)));
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; return im;
}
/* a displaced terrain (Z up). height(x,y) in metres, color(x,y,h,nz) -> THREE.Color */
export function terrain(size, seg, height, color) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); const p = g.getAttribute('position'); const n = p.count;
  const col = new Float32Array(n * 3); const hs = new Float32Array(n);
  for (let i = 0; i < n; i++) { hs[i] = height(p.getX(i), p.getY(i)); p.setZ(i, hs[i]); }
  g.computeVertexNormals(); const nr = g.getAttribute('normal'); const c = new THREE.Color();
  for (let i = 0; i < n; i++) { color(c, p.getX(i), p.getY(i), hs[i], nr.getZ(i)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
export const lerpColor = (out, a, b, t) => out.copy(a).lerp(b, clamp(t, 0, 1));

/* ---------- shared scenery pieces ---------- */
export function palmGeom(h = 9, seed = 1) {
  const R = rng(seed); const parts = [];
  /* bent trunk made of tapered rings */
  const seg = 12; const tr = new THREE.CylinderGeometry(0.26, 0.42, h, 10, seg, true).rotateX(Math.PI / 2); const p = tr.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const f = (p.getZ(i) + h / 2) / h; p.setXYZ(i, p.getX(i) + 0.9 * f * f * (h / 9), p.getY(i), f * h); }
  tr.computeVertexNormals(); parts.push([tr, '#7a5a3a']);
  const cx = 0.9 * (h / 9); const L = 4.4;
  for (let i = 0; i < 15; i++) {
    const a = i / 15 * Math.PI * 2 + R() * 0.3, len = L * (0.8 + R() * 0.35), droop = 1.4 + R() * 1.4, N = 8;
    const pos = [], idx = [], nx = Math.cos(a), ny = Math.sin(a), px = -ny, py = nx;
    for (let j = 0; j <= N; j++) {
      const t = j / N; const out = len * t; const z = h + 0.5 * Math.sin(Math.min(t * 1.6, 1) * Math.PI * 0.6) - droop * t * t; const w = 0.62 * Math.sin(Math.PI * (0.12 + 0.88 * (1 - t))) * (t < 0.08 ? 0.5 : 1);
      const bx = cx + nx * out, by = ny * out;
      pos.push(bx + px * w, by + py * w, z - 0.12 * w, bx - px * w, by - py * w, z - 0.12 * w);
      if (j < N) { const o = j * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    parts.push([fg, new THREE.Color().setHSL(0.27 + R() * 0.04, 0.5, 0.2 + R() * 0.09)]);
  }
  parts.push([ellipsoid(0.45, 0.45, 0.4, cx, 0, h - 0.1, 10, 8), '#8a6a3c']);
  return mergeParts(parts);
}
export function roundTreeGeom(h = 6, seed = 1, leaf = '#3f7d34') {
  const R = rng(seed);
  const parts = [[zcyl(0.18, 0.3, 0, h * 0.55, 8), '#6b4a2f']];
  const lc = new THREE.Color(leaf);
  for (let i = 0; i < 6; i++) { const a = R() * 6.28, r = R() * h * 0.22; const c = lc.clone().offsetHSL((R() - 0.5) * 0.04, 0, (R() - 0.5) * 0.12); parts.push([blob(h * (0.26 + R() * 0.1), seed + i * 3, 3, 0.85, 0.22), c, mat4(Math.cos(a) * r, Math.sin(a) * r, h * (0.62 + R() * 0.25))]); }
  return mergeParts(parts);
}
export function acaciaGeom(h = 5, seed = 1) {
  const R = rng(seed); const parts = [];
  const tr = zcyl(0.12, 0.26, 0, h * 0.8, 7); parts.push([tr, '#5c4430']);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + R(); parts.push([zcyl(0.08, 0.14, 0, h * 0.5, 6), '#5c4430', mat4(0, 0, h * 0.55, Math.sin(a) * 0.9, -Math.cos(a) * 0.9, 0)]); }
  const lc = new THREE.Color('#6f8a3e');
  for (let i = 0; i < 7; i++) { const a = R() * 6.28, r = R() * h * 0.5; parts.push([blob(h * (0.28 + R() * 0.12), seed + i, 3, 0.32, 0.25), lc.clone().offsetHSL((R() - 0.5) * 0.05, -0.1, (R() - 0.5) * 0.1), mat4(Math.cos(a) * r, Math.sin(a) * r, h * (0.82 + R() * 0.12))]); }
  return mergeParts(parts);
}
export function camelGeom() {
  const c = '#b88a55', d = '#9a7040'; const parts = [];
  parts.push([ellipsoid(1.7, 0.62, 0.7, 0, 0, 2.15), c]);
  parts.push([ellipsoid(0.5, 0.45, 0.55, -0.35, 0, 2.95), d]);                       // hump
  parts.push([zcyl(0.2, 0.3, 0, 1.9, 8), c, mat4(1.45, 0, 2.2, 0, -0.55, 0)]);        // neck
  parts.push([ellipsoid(0.5, 0.26, 0.28, 2.55, 0, 3.55), c]);                         // head
  parts.push([ellipsoid(0.2, 0.2, 0.2, 2.95, 0, 3.4), d]);                            // muzzle
  for (const [x, y] of [[-1.05, -0.32], [-1.05, 0.32], [1.05, -0.32], [1.05, 0.32]]) { parts.push([zcyl(0.1, 0.17, 0, 1.75, 8), d, mat4(x, y, 0.05)]); parts.push([ellipsoid(0.17, 0.17, 0.1, x, y, 0.08, 8, 6), '#6d5030']); }
  parts.push([zcyl(0.03, 0.08, 0, 1.0, 5), d, mat4(-1.75, 0, 2.2, 0, 0.5, 0)]);        // tail
  return mergeParts(parts);
}
/* window facade texture: tile = 4 columns x 4 floors */
export function facadeTex(wall, glass, lit = false, seed = 1) {
  const R = rng(seed);
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = lit ? '#000' : wall; c.fillRect(0, 0, w, h);
    if (!lit) { for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(0,0,0,${R() * 0.045})`; c.fillRect(R() * w, R() * h, 2 + R() * 6, 2 + R() * 6); } }
    for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) {
      const x = q * 64 + 12, y = r * 64 + 14, ww = 40, hh = 34;
      if (lit) { if (R() < 0.5) { c.fillStyle = R() < 0.8 ? '#ffd58a' : '#bcd8ff'; c.fillRect(x, y, ww, hh); } }
      else {
        c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x - 3, y - 3, ww + 6, hh + 6);
        const gr = c.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, glass); gr.addColorStop(1, '#1d2b3a'); c.fillStyle = gr; c.fillRect(x, y, ww, hh);
        c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x + ww * 0.5, y); c.lineTo(x + ww * 0.7, y); c.lineTo(x + ww * 0.2, y + hh); c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 3, y + hh + 3, ww + 6, 3);
      }
    }
  }, { repeat: true, aniso: 16 });
}
export function speckleTex(base, spots, n = 5000, size = 512, rep = 1, seed = 3) {
  const R = rng(seed);
  const t = canvasTex(size, size, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { c.fillStyle = spots[(R() * spots.length) | 0] + Math.floor(R() * 40 + 8).toString(16).padStart(2, '0'); const s = 1 + R() * 4; c.fillRect(R() * w, R() * h, s, s); } }, { repeat: true, aniso: 16 });
  t.repeat.set(rep, rep); return t;
}
