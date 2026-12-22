# CEsim Studio — full knowledge (version 1.41.0, 29 Nov 2026)

Owner: Yousef A. Alghamdi (GitHub `iyousef-hub`, repo `iyousef-hub/CEsim-Studio`). Students' engineering simulator for
computer-engineering students (Taif University). Electron desktop app, 16 tools, each in its own window, one launcher.

## Architecture

- `app/main.js` — Electron main process. Studio window 1180×780; each tool is a `BrowserWindow` 1440×900 (min 900×600),
  `nativeTheme.themeSource='light'`, background `#f3f5f8`. `TOOL_FILE` maps tool id → html, `EXT_TOOL` maps file extension →
  tool (so double-clicking `.cebb`, `.cepcb`, `.msk`, `.s`, `.hex`… opens the right tool). Custom protocol `cesim://app/…`
  serves the app's own files (the DOS machine loads WebAssembly through it). IPC handlers `cesim-open-tool`, `cesim-open-dialog`,
  `cesim-open-path`, `cesim-recent` (30 recent files in userData/recent.json), `cesim-save`, `cesim-write`, `cesim-save-bin`,
  `cesim-ollama` (Circuit from image talks to a local Ollama), `cesim-capture`, `cesim-pdf`, `cesim-pdf-html`.
  `preload.js` exposes `window.cesimNative`. Pages receive files through `window.cesimOpenText(name,text,path)` and
  `window.cesimOpenBinary(name,b64)`.
- Every tool is plain HTML + JS (no framework): `circuit.html` (~500 KB, the biggest), `bb.html`, `pcb.html`, `vlsi.html`,
  `logic.html`, `bool.html`, `arch.html`, `hdl.html`, `asm.html`, `ino.html`, `diagram.html`, `soft.html`, `3d.html`,
  `system.html`, plus `studio.html` (launcher). Cores: `bb-core.js` (breadboard MNA simulator), `ino-core.js` (Arduino
  interpreter), `system-core.js`, `parts-extra.js`, `parts-lib.js`, `ms14.js` + `ms14-templates.js` (.ms14 import/export),
  `vlsi-core.js`, `pcb-core.js`, `hdl-core.js`, `arch-core.js`, `asm-core.js` + `asm-debug.js` + `asm-dos.js`, `logic.js`, `boolmin.js`,
  `diagram.js` + `diagram-shapes*.js`, `soft-core.js`, `py-core.js`, `circuit-import.js` (.asc/.kicad_sch import).
- The 3D tool is bundled: source in `src3d/` (three.js, three-bvh-csg) → `app/lib/3d.bundle.js`, built with
  `npm run build:3d` (run from the repo root). The bundle is committed. It imports `parts-extra.js`, so any new part with an
  `m3d` model needs a rebuild.
- Fonts IBM Plex in `app/fonts`. Licences in README ("Third-party software").

## The launcher (studio.html)

Light UI. Left column: logo + "CEsim Studio / Version x" ; nav list **All tools (16) · Circuits (5) · Digital and
architecture (3) · Programming (3) · Drawing and 3D (3) · Hardware and PCB (2)** with counts; at the bottom the list of
openable extensions, an **About** button and **Theme and colors**. Top: search box ("Search tools and recent files") and
**Open file…**. Main area: grouped tiles (icon, name, "New" badge, one-line description, file formats in mono). Recent files
below. Splash screen with version + "BY. YOUSEF". 5 themes and 8 accent colours plus a custom colour; default accent
orange. Brand: logo "Trace" (C and E drawn as circuit traces with nodes, cream `#FFF7ED` on orange `#EA580C`, nodes `#1C1917`),
`assets/logo.svg` and `logo-small.svg` (≤48 px), `python3 build/make-icons.py` makes every icon (PNG, ICO, ICNS, Store
tiles). UI accent `#c2410c` (white text passes contrast), dark themes `#fb923c`.

## Tools (id → what / files)

- **circuit** — schematic capture + live simulation, instruments (multimeter, scope, function generator, probes, Bode
  plotter XBP, IV analyzer, DC sweep, Monte Carlo, logic analyzer/word generator), huge parts library, 144 example circuits,
  assignments with auto-check, lab reports (Word/PDF), teacher faults, quizzes, "explain me" mode, current animation, video
  recording, My parts (verified), export PNG/JPG/WebP/SVG/PDF, BOM, CSV, SPICE, `.ms14`, `.asc`, `.kicad_sch`; opens `.cesim`
  `.cir` `.ms14` `.asc` `.kicad_sch`. Schematic file `{format:'CEsim',version:2,name,sheet:{w,h},sysblocks,meta,cnt,comps,wires}`;
  sheet size is per document (capped 6000×4000).
- **codecircuit** — text/SPICE netlist with live preview; **imgcircuit** — photo → circuit via local Ollama vision model.
- **breadboard** (`.cebb`) — real-looking breadboard, live MNA simulation (LEDs glow/burn, hole voltages), Arduino Uno /
  Nano / Mega, ESP32 / Pico / Raspberry Pi boards, sensors, motors (DC motor model `DCM` with rpm), servos, drone physics,
  Serial monitor, video recording, opens as schematic or PCB. Wire = `{a,b,color,m:[waypoints]}`; a wire with waypoints is
  drawn straight. **Wire ends meeting in the air do not connect** — junctions must sit on a hole or part leg (part
  `junction`, a solder dot). Models: BTS7960 H-bridge (needs R_EN & L_EN >2 V, duty from the PWM pins), buck 5 V/6 V
  converters (stiff 5/6 V source when input > V+1), JGB37-520, MG996R.
- **pcb** (`.cepcb`, Gerber RS-274X + Excellon zip), **vlsi** (`.cevlsi`, `.MSK` Microwind, `.sch`, GDSII, CIF, SPICE;
  λ grid, n-well/diffusion/poly/3 metals, DRC, extraction, truth table, cross-section), **logic** (`.cedig`, `.circ`),
  **bool** (truth table, K-map, SOP/POS, FSM designer), **arch** (MIPS & RISC-V RV32IM, single-cycle datapath + 5-stage
  pipeline), **hdl** (Verilog 4-state simulator, VCD), **asm** (8086 + DOS machine via js-dos), **arduino** (`.ino`,
  interpreter supports Serial, Wire, pulseIn, millis, analogWrite, ESP32Servo.h, MPU6050.h, Adafruit_MLX90640; not Serial2),
  **diagram** (`.cediag` `.drawio` `.mmd`, 367 shapes in 21 groups, neural-network framework), **software** (`.cesoft`: all
  UML, ER notations, DFD, C4, BPMN, SQL and code generation), **d3** (`.ce3d` `.stl` `.obj` `.3mf` `.glb`).
- **system** (`.cesys`) — System model: pick a board (Uno, Nano, Mega, Leonardo, Micro, Pro Mini, Nano Every, ESP32,
  ESP32-S3, Pico, Pico W, Pico 2) and parts (Computers: Pi 5 + Camera Module 3; Sensors; Motors and outputs; Communication;
  Drone; Power; Logic gates). `autoMap` joins every pin (power/ground, I2C, analog, PWM for servos/ESCs, ESC→motor,
  drivers→motors, flight controller→ESCs and receiver, camera→VTX, battery/PDB/fuse box feeds, bucks feed board/Pi/servo).
  Every link editable; sketch generated. **Open in** Breadboard (≥8 modules → "harness" layout: modules in one row,
  one straight lane per net, junction parts at bus taps, ESP32 below, colours GND black / 3V3 orange / power red),
  Circuit (≥10 parts → 6-column grid with headings and a sheet that grows), Diagram, 3D, Arduino, VLSI.
  A board is always required (a drone project uses an Arduino Nano as the 5 V/GND stand-in for the flight controller regulator).
  `.cesys` = `{format:'CEsimSystem',version:1,name,board,parts,map,user,code,codeEdited}`.
- Diagram file `{format:'CEsimDiagram',version:1,name,pages:[{id,name,items}],cur}`; shapes `{id,k:'shape',t,x,y,w,h,rot,text,st}`
  (types terminator, process, decision, io, predefined, ellipse, round, heading, text); edges
  `{id,k:'edge',s:{id,p}|{x,y},e:…,text,st:{stroke,sw,dash,arrowS,arrowE,route:'ortho',fc,fs,rounded}}`, ports 0 N, 1 E, 2 S, 3 W.
- 3D file `{format:'CEsim3D',version:1,name,objs:[{id,kind,name,color,hole,pos,rot,size,natural,params}],measures}`;
  mm, z up; kinds box/cylinder/sphere/cone/pyramid/torus/ring/wedge/hexprism/roundbox/text/board/mesh/group; cylinder axis is z
  (rotate to lie flat); boards use `params.model` = a board/part name and are centred on their footprint.
- Parts catalog ≈ 600 real parts (Passive, Discretes, ICs, sensors, drone, motors, power). Rover and drone parts added in 1.41.0.

## Build and release

- Version strings (all must change together): `package.json`, `app/package.json`, `app/main.js` (About + `applicationVersion`),
  `app/studio.html` (sidebar, splash, `VERSION`), `app/circuit.html` splash, `app/pcb-core.js` (Gerber attribute),
  `build/windows/installer.nsi` (`VER` and `VIProductVersion x.y.z.0`). Rewrite `build/RELEASE_NOTES.md` (what is new + the
  4-system download table + first-launch notes), update README.
- Workflows: `.github/workflows/release.yml` (mac arm64 on macos-latest, mac Intel x64, Windows NSIS installer + portable
  zip, Linux AppImage + deb; also a `store-msix` artifact for the Microsoft Store — uploaded by hand in Partner Center),
  `store.yml`, `pages.yml` (web version; Pages must be set to "GitHub Actions" in repo settings — still not enabled).
  Release is created by pushing a `v<version>` tag or Actions → Release → Run workflow (it creates the tag).
- Files: `CEsim-Studio-<v>-arm64.dmg`, `-Intel-x64.dmg`, `-Windows-x64-Setup.exe`, `-Windows-x64-Portable.zip`,
  `-Linux-x86_64.AppImage`, `-Linux-amd64.deb`. macOS builds are ad-hoc signed, not notarized.
- Status: 1.41.0 released 29 Nov 2026 (all four builds passed). Microsoft Store has 1.40.0 in certification; 1.41.0 not
  submitted. Leftover branches `brand-orange-logo`, `notes-for-claude`, `intel-mac-build` still need deleting by the owner.

## Working from the sandbox (what works)

- Clone is in `/home/claude/cesim-studio`. `git config user.name IYOUSEFHUB; user.email 279624446+iyousef-hub@users.noreply.github.com`.
- Pushing branches works; tag pushes, force pushes and branch deletes are blocked. Use `gh api` for PRs
  (`repos/iyousef-hub/cesim-studio/pulls`), squash merge with explicit `commit_title`/`commit_message` (no trailers), and
  `gh api -X POST repos/iyousef-hub/cesim-studio/actions/workflows/release.yml/dispatches -f ref=main`.
- Delivery to the owner's Mac: `device_commit_files` (stagedPath under /mnt/user-data/outputs, ≤25 MB) into
  `/Users/youssef/Downloads/…`; for the DMG use `device_bash` in `$HOME/mnt/Downloads` and `curl -L` the release asset.
- Checking UI: Playwright + `/usr/bin/google-chrome` with `--allow-file-access-from-files` (add
  `--use-gl=swiftshader --enable-unsafe-swiftshader` for the 3D tool); open `app/<tool>.html?blank=1`, load files by
  `set_input_files` on the right `input[type=file]`, then screenshot. Headless Node can `require('app/system-core.js')`
  after `require('app/bb-core.js')` to build `.cesys` projects (`newProject`, `addPart`, `autoMap`, `toBreadboard`,
  `toCircuit`, `toDiagram`, `to3D`).

## History of work (so you know what exists)

Brand and orange UI (1.40.0), Microwind VLSI lab help (Labs 5 and 6: inverter, NAND3; Vout not showing → needs VDD/VSS,
visible node, correct time scale), field rover project (Pi 5 + ESP32 + 3× BTS7960 + 4× JGB37 + telescopic mast; files
`Field_Rover.*` in Downloads/CEsim Rover) and the 1.41.0 release, and a surveillance-quadcopter project (files in
Downloads/CEsim Drone). Weapon-guidance/intercept designs were declined; the detection-and-alert version was made.

## 1.42.0 additions

- **3D rendering** (`src3d/src3d.js`): PCF soft shadows, RoomEnvironment lighting, physical materials (`MATERIALS`), edge outlines
  (`showEdges`), creased normals, 38 shapes. **Environments** live in `src3d/env.js` (panel, sun, clouds, state, saved in
  the project as `env` and in localStorage `cesim3d.env`) and the builders `env-scenes-a.js` (town, farm), `-b.js` (desert,
  space, sea), `-c.js` (forest, snow, mars, workshop); helpers in `env-util.js`. A builder returns
  `{group, ground, fog, exposure, update(t,dt,S), noSky?, bg?, lighting?}`; scenery is in metres, scaled by "Scenery size".
  `window.CE3D.env()` exposes the API for tests. Add a world: new builder, entry in `ENV_TYPES`, `VIEWS`, `DEF_ALT`, `DEF_SCALE`, `BUILD`.
- **Part knowledge** (`app/parts-info.js`, `PINFO`): what / use / best partners / tips / typical errors per part (hand-written
  `SPECIFIC` entries plus family `RULES`), and `WARN` text per simulator warning kind. Shown in Breadboard's Details panel and
  Problems list; `circuitChecks()` in `bb.html` does the extra checks.
- **Breadboard**: 36 more modules in `parts-extra.js` (BBX), board art in `bb-art.js` `breadboard()`, view fits on load.
- **Test**: `python3 build/smoke_tools.py` (Playwright + system Chrome) opens all tools and every 3D environment.

## 1.43.0 additions

- `src3d/tools2.js` (`initTools2(A)`, wired in `src3d.js` as `T2`): print view (`elec` flag, `isElec`), `openHolder`/`buildHolder`
  (case, tray, frame for boards and any part; colour from the main body), `openHelper` (plate, posts, ears, rails, ribs, wall, clip),
  `openViews` (MediaRecorder video of all sides), `openSheet` (orthographic renders + dimensions + title block, print/SVG/PNG), `toDXF`.
  Import dialog `importGeometryObject` -> `finishImport` (units, scale, up axis, electronic flag); loaders STL/OBJ/3MF/GLB/glTF/PLY.
- Breadboard wire shape: `WSHAPE` (localStorage `cesim.bb.wshape`), per wire `w.shape`, `wirePathD`/`autoMid` in `bb.html`.
- Diagram connector `lp` (label position), `dbl` (double line), `nobg`.
- Software design (`soft.html`) was not changed in 1.43.0.
- 1.48.0: DC motor PI example (`build/make-dcpi.js` writes the System example into `app/system-examples.js` next to CareWatch) and the `jgaenc` Hall encoder part (not simulated).
- 1.47.0: goBILDA parts library for the 3D tool (`src3d/gobilda.js`: `GB` table of parts, each a builder returning a THREE group; registered in `BOARDS` under group goBILDA; `buildBoard` checks `GB` first) and `FTC StarterBot (assembled)` built by `starterBot()` (x forward, y left, z up).
- 1.46.0: CareWatch example. `build/make-carewatch.js` (run `node build/make-carewatch.js outDir`) writes `CareWatch.cesys`, `CareWatch.ce3d` and `app/system-examples.js` (the System model Examples list, `window.SYS_EXAMPLES`). New board `xiaoc3` (`addXiao()` in `bb-core.js`; BAT- leg is also a ground leg). New parts in `parts-extra.js` (icm42688, max30102f, btnok, ledres, slidesw, bleant, wristcase, wristlid, wriststrap, rpi5, aihat2, elpcam, pi5cooler, pi5psu, usbssd, microsd, camarm, `lipo:1s800`) with their 3D builders as `case` entries in `build3dExtra` (`src3d/src3d.js`) and library entries in `BOARDS`; the System model `M3D` map now sends `pi5` to the real `Raspberry Pi 5` model. A `.ce3d` file with a `pack` key is re-packed on open: leave `pack` out to keep positions.
- 1.45.1: `loadProgram` puts a COM program in the default DEBUG segment (0B34).
- 1.45.0: DEBUG command in the 8086 DOS prompt: `app/asm-debug.js` (`ASMDEBUG.create(ASM86, {readFile,writeFile})`, `feed(line)` returns the screen text, `prompt()`, `loadProgram(r,name)`); `asm-dos.js` has `startDebug`/`dbgLine`, the `dbg` input mode (also pasted multi-line scripts) and `C:\LABS` (LAB05..LAB16_6 from `ASM_EXAMPLES` entries named `Lab ...`). `A` remembers the typed source so `W` saves a runnable .COM.
- 1.44.0: Breadboard wire types/width: `WTYPES`, `w.type`, `w.width`, toolbar #wireType/#wireWidth (localStorage cesim.bb.wtype/wwidth).
