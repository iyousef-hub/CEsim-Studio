/* CEsim 3D virtual environments: sky with clouds you control, town, farm, desert ("bar"),
   space and sea. The user's models stay at the origin (mm); the scenery is built in metres and
   scaled by "Scenery size" (mm per metre) so a small model sits sensibly inside a real-size world. */
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { rng, canvasTex, smoothstep, clamp, lerp } from './env-util.js';
import { buildTown, buildFarm } from './env-scenes-a.js';
import { buildDesert, buildSpace, buildSea } from './env-scenes-b.js';
import { buildForest, buildSnow, buildMars, buildWorkshop } from './env-scenes-c.js';

export const ENV_TYPES = [
  ['plate', 'Plate', '🧊', 'Workplane (default)'], ['sky', 'Sky', '☁️', 'Sky and clouds'], ['town', 'Town', '🏙️', 'Town with a mosque, roads and cars'],
  ['farm', 'Farm', '🌾', 'Farm with fields, barn and animals'], ['desert', 'Desert (بر)', '🏜️', 'Open desert with dunes, camels and a tent'], ['space', 'Space', '🌌', 'Space station, Earth, Moon'], ['sea', 'Sea', '🌊', 'Sea with waves, pier, boat and lighthouse'],
  ['forest', 'Forest', '🌲', 'Pine and leaf forest with a cabin and pond'], ['snow', 'Snow', '🏔️', 'Snow mountains, frozen lake, falling snow'], ['mars', 'Mars', '🪐', 'Mars base with domes, rover and dust'], ['workshop', 'Workshop', '🔬', 'Electronics lab with benches and shelves']
];
const VIEWS = { plate: [[170, -230, 190], [0, 0, 0]], sky: [[260, -400, 90], [0, 0, 260]], town: [[420, -620, 330], [0, 0, 60]], farm: [[420, -620, 300], [0, 0, 50]], desert: [[420, -620, 260], [0, 0, 40]], space: [[300, -440, 230], [0, 0, 10]], sea: [[330, -480, 170], [0, 0, 10]], forest: [[650, -950, 480], [0, 0, 20]], snow: [[750, -1050, 480], [0, 0, 20]], mars: [[650, -950, 420], [0, 0, 20]], workshop: [[420, -640, 330], [0, 0, 20]] };
const DEF_ALT = { sky: 40, town: 260, farm: 300, desert: 320, sea: 220, space: 100, plate: 80, forest: 250, snow: 250, mars: 250, workshop: 250 };
const DEF_SCALE = { sky: 8, town: 25, farm: 25, desert: 25, sea: 25, space: 25, plate: 25, forest: 25, snow: 25, mars: 25, workshop: 12 };
export const ENV_DEFAULT = () => ({ type: 'plate', time: 15.5, scale: 25, run: false, keepGrid: false, shadows: true, exposure: 1, clouds: { on: true, amount: 28, size: 100, height: 80, thick: 55, density: 75, wind: 20, dir: 60, spread: 100, seed: 7, items: null, edit: false } });

function skyCols(el) {
  const C = h => new THREE.Color(h); const day = smoothstep(-6, 22, el); const dusk = smoothstep(-9, 3, el) * (1 - smoothstep(3, 24, el));
  const zenith = C('#030612').lerp(C('#3b78cf'), day).lerp(C('#2a3f86'), dusk * 0.6);
  const horizon = C('#0a1226').lerp(C('#c4dcf0'), day).lerp(C('#f2a46c'), dusk * 0.85);
  const sunC = C('#ff7a2e').lerp(C('#fff3dc'), smoothstep(0, 28, el));
  return { zenith, horizon, sun: sunC, day, dusk };
}

export function initEnvironment(ctx) {
  const { scene, camera, renderer, controls, hemi, sun, sun2, sunDefault, roomEnv, getWP, toast, wrap, fitShadow, applyBg, gridGroup, onChange } = ctx;
  const $ = s => document.querySelector(s);
  let state = ENV_DEFAULT(); try { const s = JSON.parse(localStorage.getItem('cesim3d.env') || 'null'); if (s && s.type) state = Object.assign(ENV_DEFAULT(), s, { clouds: Object.assign(ENV_DEFAULT().clouds, s.clouds || {}), run: false }); } catch (e) { }
  state.clouds.edit = false;
  const world = new THREE.Group(); world.name = 'env-world'; scene.add(world);
  const backdrop = new THREE.Group(); scene.add(backdrop);
  const sky = new Sky(); sky.scale.setScalar(450000); sky.material.uniforms.up.value.set(0, 0, 1); sky.visible = false; scene.add(sky);
  const envSky = new Sky(); envSky.scale.setScalar(450000); envSky.material.uniforms.up.value.set(0, 0, 1); const envScene = new THREE.Scene(); envScene.add(envSky);
  const pm = new THREE.PMREMGenerator(renderer); let envRT = null, envTimer = 0;
  const S = { dir: new THREE.Vector3(0, -0.5, 0.8), el: 40, cols: skyCols(40) };
  let built = null, T = 0, clock = performance.now();

  /* ---------------- sun, sky and lights ---------------- */
  function sunFromTime(t) { const el = 75 * Math.sin((t - 6) / 12 * Math.PI); const phi = (t - 6) / 12 * Math.PI; const e = THREE.MathUtils.degToRad(el); return { el, dir: new THREE.Vector3(Math.cos(phi) * Math.cos(e), -Math.sin(phi) * Math.cos(e), Math.sin(e)).normalize() }; }
  function applySun() {
    const { el, dir } = sunFromTime(state.time); S.el = el; S.dir.copy(dir); S.cols = skyCols(el);
    const u = sky.material.uniforms; u.sunPosition.value.copy(dir); envSky.material.uniforms.sunPosition.value.copy(dir);
    const c = S.cols; const cov = state.clouds.on ? state.clouds.amount / 100 : 0; const T_ = 2 + cov * 6;
    [u, envSky.material.uniforms].forEach(x => { x.turbidity.value = T_; x.rayleigh.value = 1.6 + c.day * 2.4 - c.dusk * 0.5; x.mieCoefficient.value = 0.003 + c.dusk * 0.009; x.mieDirectionalG.value = 0.75; });
    const L = built && built.lighting;
    if (state.type === 'plate') {
      hemi.color.set(0xffffff); hemi.groundColor.set(0x8899aa); hemi.intensity = 0.9; sun.color.set(0xffffff); sun.intensity = 2.0; sun2.intensity = 0.45;
      sun.position.copy(sun.target.position).add(sunDefault); sun.castShadow = state.shadows;
    } else if (L) {
      hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sunColor); sun.intensity = L.sun; sun2.color.set(L.fill[0]); sun2.intensity = L.fill[1];
      sun2.position.set(-dir.x, -dir.y, 0.3).multiplyScalar(300); sun.position.copy(sun.target.position).add(dir); sun.castShadow = state.shadows;
    } else {
      const isDay = el > -3; const k = smoothstep(-3, 14, el);
      hemi.color.copy(c.zenith).lerp(new THREE.Color('#ffffff'), 0.25); hemi.groundColor.copy(c.horizon).multiplyScalar(0.55); hemi.intensity = 0.55 + 0.7 * c.day;
      if (isDay) { sun.color.copy(c.sun); sun.intensity = 0.15 + 3.0 * k; sun.position.copy(sun.target.position).add(dir); } else { sun.color.set('#9db4ff'); sun.intensity = 0.6; sun.position.copy(sun.target.position).add(new THREE.Vector3(-dir.x, -dir.y, Math.max(0.35, -dir.z))); }
      sun2.color.copy(c.horizon); sun2.intensity = 0.15 + 0.3 * c.day; sun2.position.set(-dir.x, -dir.y, 0.25).multiplyScalar(300);
      sun.castShadow = state.shadows;
    }
    if (state.type !== 'plate') {
      const fogc = c.horizon.clone(); if (built && built.space) { scene.fog = null; scene.background = new THREE.Color('#000000'); }
      else if (built && built.noSky) { const bg = new THREE.Color(built.bg).multiplyScalar(0.25 + 0.75 * c.day); scene.background = bg; scene.fog = built.fog ? new THREE.FogExp2(bg.clone(), 2 / (built.fog.dist * state.scale)) : null; }
      else { scene.background = fogc.clone(); if (built && built.fog) { scene.fog = new THREE.FogExp2(fogc.clone().lerp(built.fog.warm ? new THREE.Color('#e9c9a0') : fogc, 0.4), 2 / (built.fog.dist * state.scale)); } else scene.fog = null; }
    }
    renderer.toneMappingExposure = (state.type === 'plate' ? 1.0 : (built ? built.exposure : 0.4)) * state.exposure;
    fitShadow(); clearTimeout(envTimer); if (state.type !== 'plate' && !(built && (built.space || built.noSky))) envTimer = setTimeout(bakeEnv, 250);
    updateCloudColors();
  }
  function bakeEnv() {
    try { if (envRT) envRT.dispose(); envRT = pm.fromScene(envScene, 0, 1, 2e6); scene.environment = envRT.texture; scene.environmentIntensity = 0.5 + 0.3 * S.cols.day; } catch (e) { }
  }

  /* ---------------- clouds ---------------- */
  const cloudRoot = new THREE.Group(); scene.add(cloudRoot);
  const texVariants = [0, 1, 2, 3].map(v => { const R = rng(100 + v * 17); return canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 62, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r * 0.78, rr = 16 + R() * 34; const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.62)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.4)'); gr.addColorStop(0.9, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); } const g2 = c.createRadialGradient(128, 128, 0, 128, 128, 126); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.78, 'rgba(0,0,0,0.95)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-in'; c.fillStyle = g2; c.fillRect(0, 0, w, h); }, { aniso: 4 }); });
  const LV = 6; const cloudMats = []; texVariants.forEach((t, v) => { for (let l = 0; l < LV; l++) cloudMats.push(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false, color: 0xffffff, opacity: 0.8 })); });
  const matFor = (v, l) => cloudMats[v * LV + l];
  function updateCloudColors() {
    const c = S.cols; const lit = new THREE.Color('#ffffff').lerp(c.sun, 0.35 * (1 - c.day) + 0.12).multiplyScalar(0.35 + 0.65 * smoothstep(-8, 8, S.el) + 0.0);
    const shade = new THREE.Color('#aebbd1').lerp(c.horizon, 0.2 + 0.3 * c.dusk).multiplyScalar(0.1 + 0.9 * c.day);
    const op = clamp(state.clouds.density / 100, 0.1, 1) * 0.85;
    for (let v = 0; v < 4; v++) for (let l = 0; l < LV; l++) { const m = matFor(v, l); m.color.copy(shade).lerp(lit, l / (LV - 1)); m.opacity = op; }
    if (built && (built.space || built.noSky)) cloudRoot.visible = false; else cloudRoot.visible = state.clouds.on && state.type !== 'plate';
  }
  let clouds = []; const cs = () => state.clouds; const K = () => state.scale;
  function newItem(R) { const C = cs(); const sky_ = state.type === 'sky'; const rad = 700 * C.spread / 100 * (sky_ ? 0.6 : 1); const a = R() * 6.2832, r = (sky_ ? 170 + Math.max(60, rad - 170) * Math.sqrt(R()) : Math.sqrt(R()) * rad); const zs = sky_ ? Math.max(30, Math.abs(C.height) * 1.2) : 30; return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: C.height + (R() - 0.5) * zs, s: (0.55 + R() * 0.9), seed: (R() * 1e6) | 0 }; }
  function makeCloud(it) {
    const C = cs(); const R = rng(it.seed); const g = new THREE.Group(); const base = 130 * C.size / 100 * it.s; const hgt = base * (0.1 + 0.26 * C.thick / 100); const n = Math.round(22 + C.thick / 100 * 26);
    const lobes = 2 + ((R() * 3) | 0); const lc = []; for (let i = 0; i < lobes; i++) lc.push([(R() - 0.5) * base * 0.8, (R() - 0.5) * base * 0.35, 0.5 + R() * 0.6]);
    for (let i = 0; i < n; i++) {
      const L = lc[(R() * lobes) | 0]; const a = R() * 6.28, rr = Math.sqrt(R()) * base * 0.32 * L[2]; const x = L[0] + Math.cos(a) * rr, y = L[1] + Math.sin(a) * rr * 0.6;
      const dome = Math.max(0, 1 - Math.pow(Math.hypot(x - L[0], (y - L[1]) / 0.6) / (base * 0.34 * L[2]), 2)); const z = dome * hgt * 1.7 * L[2] * (0.55 + 0.45 * R());
      const up = z / (hgt * 1.7 * L[2] + 1e-6); const lv = clamp(Math.round((0.38 + up * 0.62 + (R() - 0.5) * 0.2) * (LV - 1)), 0, LV - 1);
      const sp = new THREE.Sprite(matFor((R() * 4) | 0, lv)); const sz = base * (0.13 + R() * 0.15) * (0.75 + 0.5 * dome + 0.2 * L[2]); sp.scale.set(sz * 1.35, sz, 1); sp.position.set(x, y, z); sp.renderOrder = 5; g.add(sp);
    }
    g.userData.item = it; g.userData.radius = base * 0.6; return g;
  }
  function placeCloud(g) { const it = g.userData.item; g.position.set(it.x * K(), it.y * K(), it.z * K()); g.scale.setScalar(K()); }
  function rebuildClouds(reseed) {
    cloudRoot.clear(); clouds = []; const C = cs();
    if (!C.items || reseed) { const R = rng(C.seed + (reseed ? (Math.random() * 1e5) | 0 : 0)); C.items = []; for (let i = 0; i < Math.round(C.amount * 0.9); i++) C.items.push(newItem(R)); }
    C.items.forEach(it => { const g = makeCloud(it); placeCloud(g); cloudRoot.add(g); clouds.push(g); });
    updateCloudColors();
  }
  function setCloudCount() { const C = cs(); const want = Math.round(C.amount * 0.9); if (!C.items) return rebuildClouds(); const R = rng((Math.random() * 1e6) | 0); while (C.items.length < want) C.items.push(newItem(R)); while (C.items.length > want) C.items.pop(); rebuildClouds(); }
  function driftClouds(dt) {
    const C = cs(); if (!C.on || !clouds.length || C.wind <= 0) return; const sp = C.wind / 100 * 18 * (state.type === 'sky' ? 0.6 : 1); const a = THREE.MathUtils.degToRad(C.dir); const vx = Math.cos(a) * sp * dt, vy = Math.sin(a) * sp * dt; const rad = 700 * C.spread / 100 * (state.type === 'sky' ? 0.6 : 1);
    clouds.forEach(g => { const it = g.userData.item; if (g.userData.drag) return; it.x += vx; it.y += vy; const r = Math.hypot(it.x, it.y); if (r > rad * 1.15) { it.x -= vx * (2 * rad * 1.1) / Math.max(1e-6, Math.hypot(vx, vy)) * 0 ; const k = -(rad * 1.1) / r; it.x *= k; it.y *= k; } placeCloud(g); });
  }
  /* click the sky to add, drag to move, Shift/Alt-click to remove */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let dragCloud = null;
  function setRay(ev) { const R = renderer.domElement.getBoundingClientRect(); ndc.set((ev.clientX - R.left) / R.width * 2 - 1, -(ev.clientY - R.top) / R.height * 2 + 1); ray.setFromCamera(ndc, camera); }
  function pickCloud() { let best = null, bd = 1e12; clouds.forEach(g => { const c = g.position.clone().add(new THREE.Vector3(0, 0, g.userData.radius * 0.1 * K())); const s = new THREE.Sphere(c, g.userData.radius * K()); const p = new THREE.Vector3(); if (ray.ray.intersectSphere(s, p)) { const d = p.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = g; } } }); return best; }
  function planeAt(z) { const p = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), p) ? p : null; }
  renderer.domElement.addEventListener('pointerdown', ev => {
    if (!cs().edit || state.type === 'plate' || ev.button !== 0) return; ev.stopImmediatePropagation(); ev.preventDefault(); setRay(ev);
    const hit = pickCloud();
    if (hit && (ev.shiftKey || ev.altKey)) { const i = cs().items.indexOf(hit.userData.item); if (i >= 0) cs().items.splice(i, 1); cs().amount = Math.round(cs().items.length / 0.9); syncUI(); rebuildClouds(); save(); return; }
    if (hit) { hit.userData.drag = true; dragCloud = { g: hit }; renderer.domElement.setPointerCapture(ev.pointerId); return; }
    const p = planeAt(cs().height * K()); if (!p) { toast('Look up at the sky to place a cloud.'); return; }
    const R = rng((Math.random() * 1e6) | 0); const it = { x: p.x / K(), y: p.y / K(), z: cs().height, s: 0.7 + R() * 0.7, seed: (R() * 1e6) | 0 }; cs().items.push(it); cs().amount = Math.round(cs().items.length / 0.9); syncUI(); const g = makeCloud(it); placeCloud(g); cloudRoot.add(g); clouds.push(g); save();
  }, true);
  renderer.domElement.addEventListener('pointermove', ev => { if (!dragCloud) return; ev.stopImmediatePropagation(); setRay(ev); const it = dragCloud.g.userData.item; const p = planeAt(it.z * K()); if (p) { it.x = p.x / K(); it.y = p.y / K(); placeCloud(dragCloud.g); } }, true);
  renderer.domElement.addEventListener('pointerup', ev => { if (dragCloud) { dragCloud.g.userData.drag = false; dragCloud = null; save(); } }, true);

  /* ---------------- build / switch ---------------- */
  const BUILD = { town: buildTown, farm: buildFarm, desert: buildDesert, space: buildSpace, sea: buildSea, forest: buildForest, snow: buildSnow, mars: buildMars, workshop: buildWorkshop };
  function disposeGroup(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map) x.map.dispose(); if (x.emissiveMap) x.emissiveMap.dispose(); x.dispose(); }); }); }
  function clearWorld() { [world, backdrop].forEach(g => { disposeGroup(g); g.clear(); }); built = null; }
  function apply(first) {
    clearWorld(); const type = state.type; const plate = type === 'plate';
    gridGroup().visible = plate || state.keepGrid; sky.visible = !plate && type !== 'space' && type !== 'mars' && type !== 'workshop';
    if (!plate) {
      world.scale.setScalar(state.scale);
      if (BUILD[type]) { built = BUILD[type]({ k: state.scale }); world.position.z = -(built.groundZ || 0) * state.scale; world.add(built.group); if (built.backdrop) backdrop.add(built.backdrop); }
      camera.far = 1.5e6; controls.maxDistance = 400000; const ground = !!(built && built.ground);
      controls.maxPolarAngle = ground ? Math.PI / 2 - 0.02 : Math.PI;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; scene.environmentIntensity = 0.6;
      if (built && built.space) { sky.visible = false; scene.environment = ctx.spaceEnv || roomEnv; scene.environmentIntensity = 0.18; }
      else if (built && built.noSky) { sky.visible = false; scene.environment = roomEnv; scene.environmentIntensity = 0.5; }
    } else {
      camera.far = 20000; camera.near = 0.5; controls.maxDistance = Infinity; controls.maxPolarAngle = Math.PI; renderer.toneMapping = THREE.NeutralToneMapping; scene.fog = null; scene.environment = roomEnv; scene.environmentIntensity = 0.55; applyBg();
    }
    camera.updateProjectionMatrix(); rebuildClouds(); applySun(); if (!first) onChange && onChange();
  }
  function setType(t, keepSettings) {
    if (!ENV_TYPES.some(x => x[0] === t)) t = 'plate'; const was = state.type; state.type = t;
    if (!keepSettings && t !== was) { state.scale = DEF_SCALE[t]; if (t !== 'plate') { state.clouds.height = DEF_ALT[t]; state.clouds.items = null; if (t === 'sky') { state.clouds.amount = Math.max(state.clouds.amount, 36); } } }
    apply(); if (!keepSettings && t !== was) { const V = VIEWS[t]; if (V) { camera.position.set(...V[0]); controls.target.set(...V[1]); controls.update(); } } syncUI(); save();
  }
  function save() { try { localStorage.setItem('cesim3d.env', JSON.stringify(Object.assign({}, state, { run: false }))); } catch (e) { } onChange && onChange(); }

  /* ---------------- frame update ---------------- */
  let acc = 0;
  function update() {
    const now = performance.now(); const dt = Math.min(0.1, (now - clock) / 1000); clock = now; T += dt;
    if (state.type === 'plate') return;
    if (state.run) { state.time = (state.time + dt * 0.25) % 24; acc += dt; if (acc > 0.12) { acc = 0; applySun(); const el = $('#env-time'); if (el) { el.value = state.time; $('#env-time-l').textContent = fmtT(state.time); } } }
    sky.position.copy(camera.position); backdrop.position.copy(camera.position);
    const d = camera.position.distanceTo(controls.target); const near = clamp(d / 350, 0.5, 60); if (Math.abs(camera.near - near) > near * 0.2) { camera.near = near; camera.updateProjectionMatrix(); }
    if (built) built.update(T, dt, S);
    driftClouds(dt);
  }

  /* ---------------- panel ---------------- */
  const fmtT = h => { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0'); };
  const css = document.createElement('style'); css.textContent = `
#envp{position:absolute;right:300px;top:52px;width:340px;max-height:calc(100% - 70px);overflow:auto;display:none;background:#fff;border:1px solid var(--line);border-radius:8px;box-shadow:0 14px 36px rgba(20,30,50,.22);padding:12px;z-index:31;font-size:12.5px;user-select:none}
#envp h4{margin:10px 0 6px;font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--dim);font-weight:600}
#envp .chips{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#envp .chip{height:54px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:11px var(--font);color:var(--dim);padding:0}
#envp .chip span{font-size:19px;line-height:1}#envp .chip.on{border-color:var(--accent);background:#fff3ea;color:var(--text);box-shadow:0 0 0 1px var(--accent) inset}#envp .chip:hover{border-color:var(--accent)}
#envp .rw{display:grid;grid-template-columns:104px 1fr 44px;align-items:center;gap:6px;margin:3px 0}#envp .rw label{color:var(--dim)}#envp .rw output{font:11px var(--mono);text-align:right;color:var(--text)}
#envp input[type=range]{width:100%;accent-color:var(--accent)}#envp .btns{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}#envp .btn.on{background:var(--accent);color:#fff;border-color:var(--accent)}
#envp .chk{display:flex;align-items:center;gap:6px;margin:4px 0;color:var(--text)}#envp .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}`;
  document.head.appendChild(css);
  const panel = document.createElement('div'); panel.id = 'envp'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Environment'); wrap.appendChild(panel);
  const R2 = (id, label, min, max, step) => `<div class="rw"><label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}"><output id="${id}-o"></output></div>`;
  panel.innerHTML = `<div class="hd"><b style="font-size:14px">Environment</b><button class="btn" id="env-close">Close</button></div>
<div class="chips">${ENV_TYPES.map(([k, n, ic, tip]) => `<button class="chip" data-env="${k}" title="${tip}"><span>${ic}</span>${n}</button>`).join('')}</div>
<div id="env-opts"><h4>Sun and light</h4>
${R2('env-time', 'Time of day', 0, 24, 0.05)}<div class="btns"><button class="btn" data-t="6.2">Dawn</button><button class="btn" data-t="12">Noon</button><button class="btn" data-t="17.7">Sunset</button><button class="btn" data-t="23">Night</button><label class="chk" style="margin:0 0 0 auto"><input type="checkbox" id="env-run"> Run time</label></div>
${R2('env-scale', 'Scenery size', 2, 120, 1)}${R2('env-exp', 'Brightness', 40, 180, 1)}
<label class="chk"><input type="checkbox" id="env-shadow"> Soft shadows</label><label class="chk" id="env-gridrow"><input type="checkbox" id="env-grid"> Show the workplane grid</label>
<div id="env-cl"><h4>Clouds</h4><label class="chk"><input type="checkbox" id="env-con"> Show clouds</label>
${R2('env-cam', 'Amount', 0, 80, 1)}${R2('env-csize', 'Size', 30, 300, 1)}${R2('env-ch', 'Height (m)', -200, 900, 5)}${R2('env-cth', 'Thickness', 5, 100, 1)}${R2('env-cd', 'Density', 10, 100, 1)}${R2('env-cw', 'Wind speed', 0, 100, 1)}${R2('env-cdir', 'Wind direction', 0, 359, 1)}${R2('env-csp', 'Spread', 20, 300, 1)}
<div class="btns"><button class="btn" id="env-cedit">Edit clouds…</button><button class="btn" id="env-cnew">New random clouds</button><button class="btn" id="env-cclr">Clear</button></div>
<div class="muted" style="margin-top:6px">Edit mode: click the sky to add a cloud, drag a cloud to move it, Shift-click a cloud to remove it.</div></div></div>
<div class="btns" style="margin-top:10px"><button class="btn" id="env-reset">Reset environment</button></div>`;
  const q = s => panel.querySelector(s);
  const bind = (id, get, set, fmt = v => v) => { const el = q('#' + id), o = q('#' + id + '-o'); el.oninput = () => { set(+el.value); o.textContent = fmt(+el.value); }; el.onchange = () => save(); el._sync = () => { el.value = get(); o.textContent = fmt(+el.value); }; };
  const C = () => state.clouds;
  bind('env-time', () => state.time, v => { state.time = v; applySun(); }, fmtT);
  bind('env-scale', () => state.scale, v => { state.scale = v; world.scale.setScalar(v); world.position.z = -((built && built.groundZ) || 0) * v; clouds.forEach(placeCloud); applySun(); }, v => v + ' mm/m');
  bind('env-exp', () => Math.round(state.exposure * 100), v => { state.exposure = v / 100; applySun(); }, v => v + '%');
  bind('env-cam', () => C().amount, v => { C().amount = v; clearTimeout(bind.t); bind.t = setTimeout(setCloudCount, 120); });
  bind('env-csize', () => C().size, v => { C().size = v; clearTimeout(bind.t2); bind.t2 = setTimeout(() => rebuildClouds(), 120); }, v => v + '%');
  bind('env-ch', () => C().height, v => { const d = v - C().height; C().height = v; (C().items || []).forEach(it => it.z += d); clouds.forEach(placeCloud); });
  bind('env-cth', () => C().thick, v => { C().thick = v; clearTimeout(bind.t3); bind.t3 = setTimeout(() => rebuildClouds(), 120); }, v => v + '%');
  bind('env-cd', () => C().density, v => { C().density = v; updateCloudColors(); }, v => v + '%');
  bind('env-cw', () => C().wind, v => { C().wind = v; }, v => v + '%');
  bind('env-cdir', () => C().dir, v => { C().dir = v; }, v => v + '°');
  bind('env-csp', () => C().spread, v => { C().spread = v; clearTimeout(bind.t4); bind.t4 = setTimeout(() => { C().items = null; rebuildClouds(); }, 160); }, v => v + '%');
  const chk = (id, get, set) => { const el = q('#' + id); el.onchange = () => { set(el.checked); save(); }; el._sync = () => { el.checked = !!get(); }; };
  chk('env-run', () => state.run, v => { state.run = v; });
  chk('env-shadow', () => state.shadows, v => { state.shadows = v; sun.castShadow = v; });
  chk('env-grid', () => state.keepGrid, v => { state.keepGrid = v; gridGroup().visible = v || state.type === 'plate'; });
  chk('env-con', () => C().on, v => { C().on = v; updateCloudColors(); });
  panel.querySelectorAll('[data-env]').forEach(b => b.onclick = () => setType(b.dataset.env));
  panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { state.time = +b.dataset.t; applySun(); syncUI(); save(); });
  q('#env-close').onclick = () => { setEdit(false); panel.style.display = 'none'; };
  function setEdit(on) { C().edit = on; q('#env-cedit').classList.toggle('on', on); q('#env-cedit').textContent = on ? 'Editing… (click to stop)' : 'Edit clouds…'; const h = $('#hint'); if (h) h.textContent = on ? 'Cloud edit: click the sky to add · drag to move · Shift-click to remove' : ''; renderer.domElement.style.cursor = on ? 'crosshair' : ''; }
  q('#env-cedit').onclick = () => setEdit(!C().edit);
  q('#env-cnew').onclick = () => { rebuildClouds(true); save(); };
  q('#env-cclr').onclick = () => { C().items = []; C().amount = 0; rebuildClouds(); syncUI(); save(); };
  q('#env-reset').onclick = () => { state = ENV_DEFAULT(); apply(); syncUI(); save(); };
  function syncUI() {
    panel.querySelectorAll('[data-env]').forEach(b => b.classList.toggle('on', b.dataset.env === state.type));
    panel.querySelectorAll('input[type=range],input[type=checkbox]').forEach(el => el._sync && el._sync());
    const none = state.type === 'plate', space = state.type === 'space' || state.type === 'mars' || state.type === 'workshop'; q('#env-opts').style.display = none ? 'none' : ''; q('#env-cl').style.display = space ? 'none' : ''; q('#env-gridrow').style.display = none ? 'none' : '';
  }
  syncUI();
  const api = {
    open() { panel.style.display = 'block'; syncUI(); }, close() { panel.style.display = 'none'; }, toggle() { panel.style.display === 'block' ? api.close() : api.open(); },
    set(s) { if (!s || !s.type) { state = ENV_DEFAULT(); } else state = Object.assign(ENV_DEFAULT(), s, { clouds: Object.assign(ENV_DEFAULT().clouds, s.clouds || {}), run: false }); state.clouds.edit = false; apply(); syncUI(); },
    get() { return JSON.parse(JSON.stringify(Object.assign({}, state, { run: false }))); }, setType, update, state: () => state, isActive: () => state.type !== 'plate', time: t => { state.time = t; applySun(); syncUI(); }, cloudCount: () => clouds.length, S
  };
  apply(true);
  return api;
}
