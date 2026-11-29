/* CEsim 3D 1.43: print view, holders and cases for any part, helper structures, views video, drawing sheet. */
import * as THREE from 'three';
const V3 = (...a) => new THREE.Vector3(...a);

export function initTools2(A) {
  const $ = s => document.querySelector(s); const { toast, dialog3 } = A;
  const isElec = o => o.elec === true || (o.kind === 'board' && o.elec !== false);
  let printMode = false;
  function applyPrintMode() { for (const o of A.objs()) { const r = A.roots.get(o.id); if (r) r.visible = !(printMode && isElec(o)); } const b = $('#b-print'); if (b) b.classList.toggle('on', printMode); }
  function setPrintMode(on) { printMode = on; applyPrintMode(); A.refreshSel && A.refreshSel(); toast(on ? 'Print view: electronic parts are hidden and are not exported.' : 'Electronic parts are shown again.'); }
  const printableBox = (all) => { const bb = new THREE.Box3(); const list = A.objs().filter(o => !o.hole && (all || !(printMode && isElec(o))) && A.roots.get(o.id)); list.forEach(o => bb.union(A.bboxOf(o))); return bb.isEmpty() ? null : bb; };
  const mainBody = () => { let best = null, bv = -1; for (const o of A.objs()) { if (isElec(o) || o.hole || o.holderOf || o.helper) continue; const s = o.size || [1, 1, 1]; const v = s[0] * s[1] * s[2]; if (v > bv) { bv = v; best = o; } } return best; };
  const styleFor = id => { let t = null; if (id === 'auto') t = mainBody(); else if (id && id !== 'none') t = A.objs().find(x => x.id === id); return t ? { color: t.color, mat: t.mat } : { color: '#5a6b82', mat: null }; };
  const matchOpts = skip => [['auto', 'The main body'], ...A.objs().filter(x => !isElec(x) && !x.hole && x.id !== skip).map(x => [x.id, x.name]), ['none', 'Default colour']];
  function addMesh(name, geo, st, extra) {
    const s = A.storeMeshGeom(geo); const o = Object.assign({ id: A.uidGen(), kind: 'group', name, color: st.color, hole: false, pos: [s.center.x, s.center.y, s.center.z], rot: [0, 0, 0], size: s.natural.slice(), natural: s.natural, geom: s.geom, exportable: true }, extra || {}); if (st.mat) o.mat = st.mat; A.objs().push(o); return o;
  }

  /* ---------- holder / case for any part ---------- */
  function holderFrame(o) {
    const root = A.roots.get(o.id); root.updateMatrixWorld(true);
    if (o.kind === 'board') {
      const info = A.BOARDS[o.params.model]; const inner = root.userData.scaler.children[0]; inner.updateMatrixWorld(true); const M = inner.matrixWorld.clone(); const inv = M.clone().invert(); const boxes = [];
      inner.traverse(m => { if (m.isMesh && !m.isInstancedMesh) boxes.push(new THREE.Box3().setFromObject(m).applyMatrix4(inv)); });
      return { M, W: info.w, D: info.d, H: 0, boxes, holes: info.holes || [], hr: info.hr || 1.5, board: true };
    }
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); root.matrixWorld.decompose(p, q, s);
    const M0 = new THREE.Matrix4().compose(p, q, V3(1, 1, 1)); const inv0 = M0.clone().invert(); const bb = new THREE.Box3(); const v = new THREE.Vector3();
    root.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.geometry) { const pa = m.geometry.getAttribute('position'); const step = Math.max(1, Math.floor(pa.count / 20000)); for (let i = 0; i < pa.count; i += step) { v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv0); bb.expandByPoint(v); } } });
    const sz = bb.getSize(new THREE.Vector3()); const M = M0.clone().multiply(new THREE.Matrix4().makeTranslation(bb.min.x, bb.min.y, bb.min.z));
    return { M, W: sz.x, D: sz.y, H: sz.z, boxes: [new THREE.Box3(V3(0, 0, 0), sz.clone())], holes: [], hr: 1.5, board: false };
  }
  function openHolder() {
    const s = A.selected(); const o = s.find(isElec) || s[0]; if (!o) { toast('Select a board or any part first, then press Holder.'); return; }
    const F = holderFrame(o); const b = F.board;
    dialog3('Holder for ' + o.name, [
      { k: 'style', l: 'Holder type', type: 'select', opts: [['case', 'Full case (covers the part, with lid)'], ['tray', 'Tray with grip clips'], ['frame', 'Open frame (light, grips the edges)']], v: 'case' },
      { k: 't', l: 'Wall (mm)', v: 2, step: 0.2 }, { k: 'c', l: 'Clearance (mm)', v: b ? 1 : 0.4, step: 0.1 }, { k: 'f', l: 'Floor (mm)', v: 2, step: 0.2 },
      { k: 's', l: 'Standoff height (mm)', v: b ? 3 : 0, step: 0.5 }, { k: 'top', l: 'Space above the part (mm)', v: 3, step: 0.5 }, { k: 'r', l: 'Corner radius (mm)', v: 3, step: 0.5 },
      { k: 'wh', l: 'Tray wall height (mm)', v: Math.round(b ? 6 : Math.max(4, F.H * 0.6)), step: 0.5 },
      { k: 'cut', l: 'Openings where connectors are', type: 'check', v: b },
      { k: 'nx', l: 'Opening on the −X side', type: 'check', v: false }, { k: 'px', l: 'Opening on the +X side', type: 'check', v: false }, { k: 'ny', l: 'Opening on the −Y side', type: 'check', v: false }, { k: 'py', l: 'Opening on the +Y side', type: 'check', v: false },
      { k: 'tp', l: 'Window in the lid', type: 'check', v: false }, { k: 'lid', l: 'Make a matching lid', type: 'check', v: true },
      { k: 'match', l: 'Colour and material from', type: 'select', opts: matchOpts(o.id), v: 'auto' },
      { k: 'pm', l: 'Hide electronics (print the holder only)', type: 'check', v: false }],
      v => { try { buildHolder(o, F, v); } catch (e) { console.error(e); toast('Could not build the holder: ' + e.message, true); } },
      'Built to the real size of the part. The tray and frame grip it with small lips on the sides that have no ports; the case covers it completely.');
  }
  function buildHolder(o, F, v) {
    const { W, D, M } = F; let top = F.board ? 0 : F.H; const cuts = []; const hit = { px: false, nx: false, py: false, ny: false }; const g = 0.6, out = v.t + v.c + 2;
    let minX = 0, maxX = W, minY = 0, maxY = D;
    if (F.board) for (const bb of F.boxes) {
      top = Math.max(top, bb.max.z);
      if (v.cut) { if (bb.min.x < -0.2) { cuts.push(A.boxG(-out - v.c, bb.min.y - g, bb.min.z - g, 0.5, bb.max.y + g, bb.max.z + g)); hit.nx = true; } if (bb.max.x > W + 0.2) { cuts.push(A.boxG(W - 0.5, bb.min.y - g, bb.min.z - g, W + out + v.c, bb.max.y + g, bb.max.z + g)); hit.px = true; } if (bb.min.y < -0.2) { cuts.push(A.boxG(bb.min.x - g, -out - v.c, bb.min.z - g, bb.max.x + g, 0.5, bb.max.z + g)); hit.ny = true; } if (bb.max.y > D + 0.2) { cuts.push(A.boxG(bb.min.x - g, D - 0.5, bb.min.z - g, bb.max.x + g, D + out + v.c, bb.max.z + g)); hit.py = true; } }
      minX = Math.min(minX, Math.max(bb.min.x, -1.5)); maxX = Math.max(maxX, Math.min(bb.max.x, W + 1.5)); minY = Math.min(minY, Math.max(bb.min.y, -1.5)); maxY = Math.max(maxY, Math.min(bb.max.y, D + 1.5));
    }
    const zc0 = 0.3, zc1 = top + 0.5, fy = (maxY - minY), fx = (maxX - minX);
    if (v.nx) { cuts.push(A.boxG(minX - out - v.c, minY + fy * 0.12, zc0, minX + 0.5, maxY - fy * 0.12, zc1)); hit.nx = true; }
    if (v.px) { cuts.push(A.boxG(maxX - 0.5, minY + fy * 0.12, zc0, maxX + out + v.c, maxY - fy * 0.12, zc1)); hit.px = true; }
    if (v.ny) { cuts.push(A.boxG(minX + fx * 0.12, minY - out - v.c, zc0, maxX - fx * 0.12, minY + 0.5, zc1)); hit.ny = true; }
    if (v.py) { cuts.push(A.boxG(minX + fx * 0.12, maxY - 0.5, zc0, maxX - fx * 0.12, maxY + out + v.c, zc1)); hit.py = true; }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, iw = fx + 2 * v.c, id = fy + 2 * v.c, ow = iw + 2 * v.t, od = id + 2 * v.t;
    const z0 = -(v.f + v.s); const full = v.style === 'case'; const H = full ? v.f + v.s + top + v.top : v.f + v.s + v.wh;
    const outer = A.rbox(ow, od, H, v.r).translate(cx, cy, z0); const cav = A.rbox(iw, id, H, Math.max(0.5, v.r - v.t)).translate(cx, cy, z0 + v.f);
    const adds = (F.holes || []).map(([x, y]) => A.cylG(x, y, z0 + v.f - 0.01, 0, Math.max(2.4, F.hr + 1.2))); const screw = (F.holes || []).map(([x, y]) => A.cylG(x, y, z0 + 0.8, 0.5, F.hr * 0.75));
    const holes = [cav].concat(cuts);
    if (!full) {
      const ztop = z0 + H, lipL = 1.4, lipH = 1.8, lx = Math.min(40, iw * 0.45), ly = Math.min(40, id * 0.45);
      if (!hit.px) adds.push(A.boxG(maxX + v.c - lipL, cy - ly / 2, ztop - lipH, maxX + v.c + 0.3, cy + ly / 2, ztop));
      if (!hit.nx) adds.push(A.boxG(minX - v.c - 0.3, cy - ly / 2, ztop - lipH, minX - v.c + lipL, cy + ly / 2, ztop));
      if (!hit.py) adds.push(A.boxG(cx - lx / 2, maxY + v.c - lipL, ztop - lipH, cx + lx / 2, maxY + v.c + 0.3, ztop));
      if (!hit.ny) adds.push(A.boxG(cx - lx / 2, minY - v.c - 0.3, ztop - lipH, cx + lx / 2, minY - v.c + lipL, ztop));
      if (adds.length === (F.holes || []).length) adds.push(A.boxG(maxX + v.c - lipL, cy - ly / 2, ztop - lipH, maxX + v.c + 0.3, cy + ly / 2, ztop), A.boxG(minX - v.c - 0.3, cy - ly / 2, ztop - lipH, minX - v.c + lipL, cy + ly / 2, ztop));
      if (v.style === 'frame') {
        if (iw > 24 && id > 24) holes.push(A.rbox(iw - 14, id - 14, v.f + 4, 2).translate(cx, cy, z0 - 1));
        const zw0 = z0 + v.f + 2, zw1 = ztop - lipH - 1.2; if (zw1 > zw0 + 1) { holes.push(A.boxG(cx - fx * 0.28, minY - out - v.c, zw0, cx + fx * 0.28, minY + 0.5, zw1), A.boxG(cx - fx * 0.28, maxY - 0.5, zw0, cx + fx * 0.28, maxY + out + v.c, zw1), A.boxG(minX - out - v.c, cy - fy * 0.28, zw0, minX + 0.5, cy + fy * 0.28, zw1), A.boxG(maxX - 0.5, cy - fy * 0.28, zw0, maxX + out + v.c, cy + fy * 0.28, zw1)); }
      }
    }
    const geo = A.evalCSG([outer], holes, adds, screw); geo.applyMatrix4(M);
    A.pushUndo(); const st = styleFor(v.match); const nm = { case: 'Case', tray: 'Tray', frame: 'Frame' }[v.style] + ' for ' + o.name;
    const enc = addMesh(nm, geo, st, { holderOf: o.id }); const made = [enc.id];
    if (full && v.lid) {
      const lip = 3, cl = 0.3; const win = v.tp ? [A.rbox(iw * 0.6, id * 0.6, v.t + lip + 2, 2).translate(0, 0, -1)] : [];
      const lg = A.evalCSG([A.rbox(ow, od, v.t, v.r), A.rbox(iw - 2 * cl, id - 2 * cl, v.t + lip, Math.max(0.5, v.r - v.t))], [A.rbox(iw - 2 * cl - 3.2, id - 2 * cl - 3.2, lip + 2, 0.5).translate(0, 0, v.t)].concat(win));
      const lid = addMesh('Lid for ' + o.name, lg, st, { holderOf: o.id }); lid.pos = [enc.pos[0] + enc.natural[0] + 12, enc.pos[1], 0]; made.push(lid.id);
    }
    if (v.pm) { printMode = true; }
    A.rebuildAll(); applyPrintMode(); A.setSel(made); A.fitView(A.objs().filter(x => made.includes(x.id) || x.id === o.id));
    toast(`${nm}: ${ow.toFixed(1)} × ${od.toFixed(1)} × ${H.toFixed(1)} mm. Same colour as the main body.`);
  }

  /* ---------- helper structures ---------- */
  function refBox() { const s = A.selected(); const bb = new THREE.Box3(); (s.length ? s : A.objs().filter(o => !o.hole)).forEach(o => A.roots.get(o.id) && bb.union(A.bboxOf(o))); if (bb.isEmpty()) bb.set(V3(-30, -20, 0), V3(30, 20, 10)); return bb; }
  function openHelper() {
    dialog3('Add a helper structure', [
      { k: 'type', l: 'Helper', type: 'select', opts: [['plate', 'Base plate under the selection'], ['posts', 'Standoff posts at the corners'], ['ears', 'Mounting ears with screw holes'], ['rails', 'Two guide rails'], ['ribs', 'Support ribs'], ['wall', 'Support wall / divider'], ['clip', 'Cable clip']], v: 'plate' },
      { k: 't', l: 'Thickness / height (mm)', v: 3, step: 0.5 }, { k: 'm', l: 'Margin around (mm)', v: 6, step: 1 }, { k: 'hole', l: 'Screw hole diameter (mm)', v: 3.2, step: 0.1 },
      { k: 'lift', l: 'Lift the selection on top of it', type: 'check', v: true }, { k: 'match', l: 'Colour and material from', type: 'select', opts: matchOpts(null), v: 'auto' }],
      v => { try { buildHelper(v); } catch (e) { console.error(e); toast('Could not build it: ' + e.message, true); } },
      'Builds a ready part next to or under what you selected. With nothing selected it uses everything on the plate.');
  }
  function buildHelper(v) {
    const bb = refBox(), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), t = v.t, m = v.m, hd = v.hole; const z = bb.min.z; let geo, name, lift = 0; const sel = A.selected();
    const cyl = (x, y, z1, z2, r) => A.cylG(x, y, z1, z2, r);
    if (v.type === 'plate') { const w = sz.x + 2 * m, d = sz.y + 2 * m; geo = A.evalCSG([A.rbox(w, d, t, 3).translate(c.x, c.y, z)], [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(c.x + a * (w / 2 - 4), c.y + b * (d / 2 - 4), z - 1, z + t + 1, hd / 2))); name = 'Base plate'; lift = t; }
    else if (v.type === 'posts') { const pts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [c.x + a * Math.max(sz.x / 2 - 3, 3), c.y + b * Math.max(sz.y / 2 - 3, 3)]); geo = A.evalCSG(pts.map(([x, y]) => cyl(x, y, z, z + t, hd / 2 + 1.8)), pts.map(([x, y]) => cyl(x, y, z + 0.8, z + t + 1, hd * 0.4))); name = 'Standoff posts'; lift = t; }
    else if (v.type === 'ears') { const L = 14, e = (side) => A.rbox(L, L, Math.max(2, t * 0.7), 3).translate(c.x + side * (sz.x / 2 + L / 2 - 1), c.y, z); geo = A.evalCSG([e(-1), e(1)], [-1, 1].map(s => cyl(c.x + s * (sz.x / 2 + L / 2 - 1), c.y, z - 1, z + t + 1, hd / 2))); name = 'Mounting ears'; }
    else if (v.type === 'rails') { const h = Math.max(t, sz.z * 0.5); geo = A.evalCSG([A.boxG(bb.min.x, bb.min.y - m / 2 - 1.5, z, bb.max.x, bb.min.y - m / 2 + 1.5, z + h), A.boxG(bb.min.x, bb.max.y + m / 2 - 1.5, z, bb.max.x, bb.max.y + m / 2 + 1.5, z + h)]); name = 'Guide rails'; }
    else if (v.type === 'ribs') { const n = 3, parts = []; for (let i = 0; i < n; i++) { const f = (i + 1) / (n + 1); parts.push(A.boxG(bb.min.x, bb.min.y + sz.y * f - 0.8, z, bb.max.x, bb.min.y + sz.y * f + 0.8, z + t), A.boxG(bb.min.x + sz.x * f - 0.8, bb.min.y, z, bb.min.x + sz.x * f + 0.8, bb.max.y, z + t)); } geo = A.evalCSG(parts); name = 'Support ribs'; lift = t; }
    else if (v.type === 'wall') { geo = A.evalCSG([A.boxG(bb.min.x - m, bb.max.y + 1, z, bb.max.x + m, bb.max.y + 1 + Math.max(2, t * 0.6), z + Math.max(sz.z, t) )]); name = 'Support wall'; }
    else { const x = c.x, y = bb.min.y - 12; geo = A.evalCSG([A.rbox(14, 14, 2, 3).translate(x, y, z), A.cylG(x, y, z, z + 9, 6.2)], [A.cylG(x, y, z + 2, z + 10, 4.2), A.boxG(x - 1.4, y + 2, z + 4.5, x + 1.4, y + 8, z + 10), cyl(x, y, z - 1, z + 3, 0.0001 + hd / 2)].slice(0, 2)); name = 'Cable clip'; }
    A.pushUndo(); const st = styleFor(v.match); const o = addMesh(name, geo, st, { helper: true });
    if (v.lift && lift > 0) { sel.forEach(s => { s.pos[2] += lift; A.roots.get(s.id) && A.applyObj(A.roots.get(s.id), s); }); }
    A.rebuildAll(); applyPrintMode(); A.setSel([o.id]); toast(name + ' added' + (v.lift && lift > 0 && sel.length ? ' and the selection was lifted onto it.' : '.'));
  }

  /* ---------- video of the views ---------- */
  const DIRS = { front: [0, -1, 0], right: [1, 0, 0], back: [0, 1, 0], left: [-1, 0, 0], top: [0, 0, 1], bottom: [0, 0, -1], iso: [1, -1, 0.9] };
  const UPS = { top: [0, 1, 0], bottom: [0, 1, 0] };
  const NAMES = { front: 'FRONT', right: 'RIGHT', back: 'BACK', left: 'LEFT', top: 'TOP', bottom: 'BOTTOM', iso: '3D VIEW' };
  function openViews() {
    dialog3('Record the views as a video', [
      { k: 'start', l: 'Start from', type: 'select', opts: [['front', 'Front'], ['right', 'Right'], ['back', 'Back'], ['left', 'Left'], ['top', 'Top'], ['bottom', 'Bottom'], ['iso', '3D corner view']], v: 'front' },
      { k: 'front', l: 'Front', type: 'check', v: true }, { k: 'right', l: 'Right', type: 'check', v: true }, { k: 'back', l: 'Back', type: 'check', v: true }, { k: 'left', l: 'Left', type: 'check', v: true }, { k: 'top', l: 'Top', type: 'check', v: true }, { k: 'bottom', l: 'Bottom', type: 'check', v: false }, { k: 'iso', l: '3D corner view', type: 'check', v: true },
      { k: 'hold', l: 'Seconds on each view', v: 2, step: 0.5 }, { k: 'flat', l: 'Flat technical look (no perspective)', type: 'check', v: true }, { k: 'label', l: 'Write the view name on the video', type: 'check', v: true }, { k: 'hide', l: 'Hide electronics', type: 'check', v: printMode }],
      v => recordViews(v), 'It turns the camera to each side of what you drew and records a short clip. Press Esc to stop early.');
  }
  let recording = false;
  async function recordViews(v) {
    if (recording) return; if (!window.MediaRecorder) { toast('This window cannot record video.', true); return; }
    const bb = printableBox(!v.hide && !printMode) || printableBox(true); if (!bb) { toast('Draw something first.', true); return; }
    const order = ['front', 'right', 'back', 'left', 'top', 'bottom', 'iso']; let list = order.filter(k => v[k] || k === v.start); const i0 = list.indexOf(v.start); list = list.slice(i0).concat(list.slice(0, i0));
    const { camera, controls, renderer, scene } = A; const saved = { pos: camera.position.clone(), tgt: controls.target.clone(), up: camera.up.clone(), fov: camera.fov, en: controls.enabled, pm: printMode };
    const hide = [...A.selBoxes.values()]; const hv = hide.map(h => h.visible); hide.forEach(h => h.visible = false); const th = A.tc.getHelper && A.tc.getHelper(); const thv = th ? th.visible : null; if (th) th.visible = false;
    if (v.hide) { printMode = true; applyPrintMode(); }
    const ctr = bb.getCenter(new THREE.Vector3()), rad = bb.getSize(new THREE.Vector3()).length() / 2 || 50; const fov = v.flat ? 12 : 40; camera.fov = fov; camera.updateProjectionMatrix();
    const dist = rad * 1.25 / Math.tan(THREE.MathUtils.degToRad(fov / 2)); controls.enabled = false; controls.target.copy(ctr);
    const cv = renderer.domElement; const comp = document.createElement('canvas'); comp.width = cv.width; comp.height = cv.height; const c2 = comp.getContext('2d');
    const mime = ['video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || ''; const rec = new MediaRecorder(comp.captureStream(30), mime ? { mimeType: mime, videoBitsPerSecond: 9e6 } : {}); const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise(r => rec.onstop = r); let stop = false; const onKey = e => { if (e.key === 'Escape') stop = true; }; window.addEventListener('keydown', onKey); recording = true;
    const pose = k => ({ d: V3(...DIRS[k]).normalize(), u: V3(...(UPS[k] || [0, 0, 1])) });
    const trans = 1.0, hold = Math.max(0.5, +v.hold || 2); const total = list.length * (trans + hold);
    let from = { d: camera.position.clone().sub(controls.target).normalize(), u: camera.up.clone() }; rec.start(); const t0 = performance.now();
    toast('Recording… ' + Math.round(total) + ' s. Esc to stop.');
    await new Promise(res => { const tick = () => { const t = (performance.now() - t0) / 1000; if (stop || t >= total) return res(); const idx = Math.min(list.length - 1, Math.floor(t / (trans + hold))), lt = t - idx * (trans + hold); const k = list[idx]; const to = pose(k); const prev = idx === 0 ? from : pose(list[idx - 1]); const e = Math.min(1, lt / trans); const s = e * e * (3 - 2 * e);
      const qa = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), prev.d), qb = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), to.d); const dir = V3(0, 0, 1).applyQuaternion(qa.slerp(qb, s)); const up = prev.u.clone().lerp(to.u, s);
      if (Math.abs(dir.z) > 0.97) up.set(0, dir.z > 0 ? 1 : 1, 0); camera.up.copy(up.lengthSq() ? up.normalize() : V3(0, 0, 1)); camera.position.copy(ctr).add(dir.multiplyScalar(dist)); camera.lookAt(ctr); camera.updateMatrixWorld();
      renderer.render(scene, camera); c2.drawImage(cv, 0, 0, comp.width, comp.height);
      if (v.label) { const f = Math.round(comp.height / 28); c2.font = `600 ${f}px "IBM Plex Sans",sans-serif`; c2.fillStyle = 'rgba(20,28,40,.75)'; const tx = (e >= 1 || idx === 0 && lt > 0.3) ? NAMES[k] : ''; if (tx) { c2.fillText(tx, f, comp.height - f); c2.font = `${Math.round(f * 0.6)}px "IBM Plex Sans",sans-serif`; c2.fillText(A.docName(), f, comp.height - f * 2.2); } }
      requestAnimationFrame(tick); }; tick(); });
    rec.stop(); await done; window.removeEventListener('keydown', onKey); recording = false;
    camera.position.copy(saved.pos); camera.up.copy(saved.up); camera.fov = saved.fov; camera.updateProjectionMatrix(); controls.target.copy(saved.tgt); controls.enabled = saved.en; controls.update(); hide.forEach((h, i) => h.visible = hv[i]); if (th) th.visible = thv; printMode = saved.pm; applyPrintMode();
    const blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' }); const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm'; A.download(A.docName().replace(/[^\w.-]+/g, '_') + '_views.' + ext, await blob.arrayBuffer(), blob.type); toast('Saved the video (' + ext.toUpperCase() + ').');
  }

  /* ---------- drawing sheet for printing ---------- */
  function openSheet() {
    dialog3('Drawing sheet for printing', [
      { k: 'page', l: 'Paper', type: 'select', opts: [['297x210', 'A4 landscape'], ['420x297', 'A3 landscape'], ['210x297', 'A4 portrait'], ['279x216', 'Letter landscape']], v: '297x210' },
      { k: 'scale', l: 'Scale', type: 'select', opts: [['auto', 'Best fit'], ['1', '1 : 1 (real size)'], ['0.5', '1 : 2'], ['0.2', '1 : 5'], ['0.1', '1 : 10'], ['2', '2 : 1'], ['5', '5 : 1']], v: 'auto' },
      { k: 'six', l: 'All six sides (not only front, right, top)', type: 'check', v: false }, { k: 'iso', l: 'Add a 3D view', type: 'check', v: true },
      { k: 'dims', l: 'Dimension lines in mm', type: 'check', v: true }, { k: 'hide', l: 'Hide electronics', type: 'check', v: printMode }],
      v => buildSheet(v).catch(e => { console.error(e); toast('Could not make the sheet: ' + e.message, true); }), 'Exact views from the front, right, top and more with real sizes. Print it or save it as SVG / PNG. At 1 : 1 a printed length equals the real length.');
  }
  function renderView(k, bb, ppm, hideElec) {
    const dir = V3(...DIRS[k]).normalize(), upv = V3(...(UPS[k] || [0, 0, 1])).normalize(); const f = dir.clone().negate(); const right = new THREE.Vector3().crossVectors(f, upv).normalize(), up = new THREE.Vector3().crossVectors(right, f).normalize();
    const c = bb.getCenter(new THREE.Vector3()); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const p = V3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).sub(c); const a = p.dot(right), b = p.dot(up); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    const w = x1 - x0, h = y1 - y0, pad = Math.max(w, h) * 0.02 + 0.5; const pw = Math.min(3200, Math.ceil((w + 2 * pad) * ppm)), ph = Math.min(3200, Math.ceil((h + 2 * pad) * ppm));
    const cam = new THREE.OrthographicCamera(x0 - pad, x1 + pad, y1 + pad, y0 - pad, 0.1, 20000); cam.up.copy(upv); cam.position.copy(c).add(dir.clone().multiplyScalar(5000)); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const ts = new THREE.Scene(); ts.background = new THREE.Color('#ffffff'); ts.add(A.objGroup); ts.add(new THREE.HemisphereLight(0xffffff, 0xb8bcc4, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 2.4); dl.position.copy(c).add(dir.clone().multiplyScalar(500)).add(V3(150, -120, 300)); ts.add(dl); ts.add(new THREE.AmbientLight(0xffffff, 0.5));
    const rr = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rr.setPixelRatio(1); rr.setSize(pw, ph, false); rr.toneMapping = THREE.NoToneMapping; rr.shadowMap.enabled = false;
    const vis = []; for (const o of A.objs()) { const r = A.roots.get(o.id); if (r) { vis.push([r, r.visible]); if (hideElec && isElec(o)) r.visible = false; } }
    rr.render(ts, cam); const url = rr.domElement.toDataURL('image/png'); rr.dispose(); rr.forceContextLoss && rr.forceContextLoss(); vis.forEach(([r, b]) => r.visible = b); A.scene.add(A.objGroup);
    return { url, w, h, pw: w + 2 * pad, ph: h + 2 * pad, pad };
  }
  const STD = [50, 20, 10, 5, 4, 2, 1, 0.5, 0.4, 0.25, 0.2, 0.1, 0.05, 0.04, 0.02, 0.01];
  async function buildSheet(v) {
    const [PW, PH] = v.page.split('x').map(Number); const bb = printableBox(!v.hide && !printMode) || printableBox(true); if (!bb) { toast('Draw something first.', true); return; }
    const hideElec = v.hide || printMode; const bb2 = hideElec ? (printableBox(false) || bb) : bb; const sz = bb2.getSize(new THREE.Vector3());
    let list = v.six ? ['front', 'right', 'back', 'left', 'top', 'bottom'] : ['front', 'right', 'top']; if (v.iso) list.push('iso');
    const cols = v.six ? 3 : 2, rows = Math.ceil(list.length / cols); const mar = 10, tb = 26; const cw = (PW - 2 * mar) / cols, ch = (PH - 2 * mar - tb) / rows, dm = v.dims ? 12 : 3;
    const ext = k => { const d = V3(...DIRS[k]).normalize(), u = V3(...(UPS[k] || [0, 0, 1])), r = new THREE.Vector3().crossVectors(d.clone().negate(), u).normalize(), up = new THREE.Vector3().crossVectors(r, d.clone().negate()).normalize(); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let i = 0; i < 8; i++) { const p = V3(i & 1 ? sz.x : 0, i & 2 ? sz.y : 0, i & 4 ? sz.z : 0); const a = p.dot(r), b = p.dot(up); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } return [a1 - a0, b1 - b0]; };
    let sc; if (v.scale === 'auto') { const fits = Math.min(...list.map(k => { const [w, h] = ext(k); return Math.min((cw - 2 * dm) / w, (ch - 2 * dm) / h); })); sc = STD.find(s => s <= fits) || 0.01; } else sc = +v.scale;
    const ppm = Math.min(14, Math.max(2, sc * 11.8));
    let body = '', n = 0; const rowsDone = [];
    for (let i = 0; i < list.length; i++) {
      const k = list[i]; const r = renderView(k, bb2, ppm, hideElec); const col = i % cols, row = Math.floor(i / cols); const w = r.pw * sc, h = r.ph * sc; const x = mar + col * cw + (cw - w) / 2, y = mar + row * ch + (ch - h) / 2 - (v.dims ? 2 : 0);
      body += `<image x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" href="${r.url}"/>`;
      const vw = r.w * sc, vh = r.h * sc, ix = x + r.pad * sc, iy = y + r.pad * sc;
      body += `<text x="${(mar + col * cw + 2).toFixed(1)}" y="${(mar + row * ch + 5).toFixed(1)}" font-size="3.6" font-weight="700" fill="#1b2230">${NAMES[k]}${k === 'iso' ? '' : ''}</text>`;
      if (v.dims && k !== 'iso') {
        const A_ = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1b2230" stroke-width=".25" marker-start="url(#ar)" marker-end="url(#ar)"/>`; const dy = iy + vh + 5, dx = ix + vw + 5;
        body += `<g stroke="#1b2230" stroke-width=".2"><line x1="${ix}" y1="${iy + vh}" x2="${ix}" y2="${dy + 1.5}"/><line x1="${ix + vw}" y1="${iy + vh}" x2="${ix + vw}" y2="${dy + 1.5}"/><line x1="${ix + vw}" y1="${iy}" x2="${dx + 1.5}" y2="${iy}"/><line x1="${ix + vw}" y1="${iy + vh}" x2="${dx + 1.5}" y2="${iy + vh}"/></g>`
          + A_(ix, dy, ix + vw, dy) + `<text x="${(ix + vw / 2).toFixed(2)}" y="${(dy - 1).toFixed(2)}" font-size="3" text-anchor="middle" fill="#1b2230">${r.w.toFixed(1)}</text>`
          + A_(dx, iy, dx, iy + vh) + `<text transform="translate(${(dx - 1).toFixed(2)} ${(iy + vh / 2).toFixed(2)}) rotate(-90)" font-size="3" text-anchor="middle" fill="#1b2230">${r.h.toFixed(1)}</text>`;
      }
    }
    const sTxt = sc >= 1 ? `${sc} : 1` : `1 : ${Math.round(1 / sc)}`; const date = new Date().toISOString().slice(0, 10); const bx = PW - mar - 110, by = PH - mar - tb + 2;
    const title = `<rect x="${bx}" y="${by}" width="110" height="${tb - 4}" fill="#fff" stroke="#1b2230" stroke-width=".4"/><line x1="${bx}" y1="${by + 9}" x2="${bx + 110}" y2="${by + 9}" stroke="#1b2230" stroke-width=".25"/><line x1="${bx + 60}" y1="${by + 9}" x2="${bx + 60}" y2="${by + tb - 4}" stroke="#1b2230" stroke-width=".25"/>`
      + `<text x="${bx + 3}" y="${by + 6.2}" font-size="4.6" font-weight="700" fill="#1b2230">${esc(A.docName())}</text><text x="${bx + 3}" y="${by + 15}" font-size="3" fill="#1b2230">Scale ${sTxt}</text><text x="${bx + 3}" y="${by + 19.5}" font-size="3" fill="#1b2230">Units: millimetres</text><text x="${bx + 63}" y="${by + 15}" font-size="3" fill="#1b2230">Size ${sz.x.toFixed(1)} × ${sz.y.toFixed(1)} × ${sz.z.toFixed(1)} mm</text><text x="${bx + 63}" y="${by + 19.5}" font-size="3" fill="#1b2230">${date} · CEsim Studio</text>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" width="${PW}mm" height="${PH}mm" font-family="IBM Plex Sans,Arial,sans-serif"><defs><marker id="ar" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6 z" fill="#1b2230"/></marker></defs><rect width="${PW}" height="${PH}" fill="#fff"/><rect x="${mar / 2}" y="${mar / 2}" width="${PW - mar}" height="${PH - mar}" fill="none" stroke="#1b2230" stroke-width=".5"/>${body}${title}</svg>`;
    showSheet(svg, PW, PH, A.docName().replace(/[^\w.-]+/g, '_'));
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function showSheet(svg, PW, PH, base) {
    let o = $('#sheet3'); if (o) o.remove(); o = document.createElement('div'); o.id = 'sheet3';
    o.innerHTML = `<style>#sheet3{position:fixed;inset:0;z-index:90;background:#6b7280;display:flex;flex-direction:column}#sheet3 .bar{display:flex;gap:8px;padding:8px 12px;background:#1b2230;align-items:center;color:#fff;font:13px sans-serif}#sheet3 .bar button{padding:6px 12px;border-radius:5px;border:0;cursor:pointer;font:600 13px sans-serif}#sheet3 .pg{flex:1;overflow:auto;padding:16px;display:flex;justify-content:center}#sheet3 .pg>div{background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.4);width:min(100%,${PW * 4}px);height:fit-content}#sheet3 svg{display:block;width:100%;height:auto}@media print{@page{size:${PW}mm ${PH}mm;margin:0}body>*:not(#sheet3){display:none!important}#sheet3{position:static;background:#fff}#sheet3 .bar{display:none}#sheet3 .pg{padding:0;overflow:visible;display:block}#sheet3 .pg>div{width:${PW}mm;box-shadow:none}#sheet3 svg{width:${PW}mm;height:${PH}mm}}</style><div class="bar"><b>Drawing sheet</b><span style="flex:1"></span><button id="sh-print" style="background:#ea580c;color:#fff">Print / save as PDF</button><button id="sh-svg">Save SVG</button><button id="sh-png">Save PNG</button><button id="sh-x">Close</button></div><div class="pg"><div>${svg}</div></div>`;
    document.body.appendChild(o);
    $('#sh-x').onclick = () => o.remove(); $('#sh-print').onclick = () => window.print(); $('#sh-svg').onclick = () => A.download(base + '_sheet.svg', svg, 'image/svg+xml');
    $('#sh-png').onclick = () => { const img = new Image(); img.onload = () => { const cv = document.createElement('canvas'); cv.width = Math.round(PW * 11.81); cv.height = Math.round(PH * 11.81); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); A.saveUrl(base + '_sheet.png', cv.toDataURL('image/png')); }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); };
    window.__sheetSvg = svg;
  }

  /* ---------- DXF of the three views ---------- */
  function toDXF(sc) {
    const lines = []; const bb = new THREE.Box3().setFromObject(sc); const sz = bb.getSize(new THREE.Vector3()); const gap = Math.max(10, Math.max(sz.x, sz.y, sz.z) * 0.15);
    const L = (lay, x1, y1, x2, y2) => lines.push(`0\nLINE\n8\n${lay}\n10\n${x1.toFixed(4)}\n20\n${y1.toFixed(4)}\n30\n0\n11\n${x2.toFixed(4)}\n21\n${y2.toFixed(4)}\n31\n0`);
    sc.updateMatrixWorld(true); sc.traverse(m => { if (!m.isMesh) return; const eg = new THREE.EdgesGeometry(m.geometry, 25); const pa = eg.getAttribute('position'); const p = new THREE.Vector3(), q = new THREE.Vector3();
      for (let i = 0; i < pa.count; i += 2) { p.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld).sub(bb.min); q.fromBufferAttribute(pa, i + 1).applyMatrix4(m.matrixWorld).sub(bb.min);
        L('FRONT', p.x, p.z, q.x, q.z); L('TOP', p.x, p.y + sz.z + gap, q.x, q.y + sz.z + gap); L('RIGHT', p.y + sz.x + gap, p.z, q.y + sz.x + gap, q.z); } eg.dispose(); });
    return `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n${lines.join('\n')}\n0\nENDSEC\n0\nEOF\n`;
  }
  return { isElec, applyPrintMode, setPrintMode, getPrint: () => printMode, openHolder, openHelper, openViews, openSheet, toDXF, buildSheet, recordViews };
}
