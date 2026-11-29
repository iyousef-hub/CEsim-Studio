/* CEsim 8086: a DEBUG command (like DEBUG.EXE of DOS) built on the CEsim 8086 core.
   Commands: A C D E F G H L M N P Q R (also RF) S T U W and ?  All numbers are hexadecimal, as in DEBUG.
   Use:  const d = ASMDEBUG.create(ASM86, opts);  d.prompt()  d.feed(line) -> text to print, d.quit
   BY. YOUSEF A.ALGHAMDI */
(function (root) {
'use strict';
const H = (v, n) => (v >>> 0).toString(16).toUpperCase().padStart(n, '0');
const R16N = ['AX', 'CX', 'DX', 'BX', 'SP', 'BP', 'SI', 'DI'], R8N = ['AL', 'CL', 'DL', 'BL', 'AH', 'CH', 'DH', 'BH'], SEGN = ['ES', 'CS', 'SS', 'DS'];
const FLAGBITS = { OV: [11, 1], NV: [11, 0], DN: [10, 1], UP: [10, 0], EI: [9, 1], DI: [9, 0], NG: [7, 1], PL: [7, 0], ZR: [6, 1], NZ: [6, 0], AC: [4, 1], NA: [4, 0], PE: [2, 1], PO: [2, 0], CY: [0, 1], NC: [0, 0] };
const HELPTXT = ['assemble     A [address]', 'compare      C range address', 'dump         D [range]', 'enter        E address [list]', 'fill         F range list', 'go           G [=address] [addresses]',
  'hex          H value1 value2', 'load         L', 'move         M range address', 'name         N [pathname]', 'proceed      P [=address] [number]', 'quit         Q', 'register     R [register]',
  'search       S range list', 'trace        T [=address] [number]', 'unassemble   U [range]', 'write        W'];

function create(A, opt) {
  opt = opt || {};
  const SEG = opt.seg || 0x0B34;
  const prog = { listing: [], seg: { code: SEG, data: SEG, stack: SEG, psp: SEG, stackSize: 0xFFEE }, exe: false, entry: 0x100 };
  const cpu = new A.CPU(prog);
  cpu.s[0] = cpu.s[1] = cpu.s[2] = cpu.s[3] = SEG; cpu.r[4] = 0xFFEE; cpu.ip = 0x100; cpu.flags = 0x0202;
  const code = new Map();                         // physical address -> instruction
  const srcs = new Map();                         // physical address -> source text typed with A
  const me = { quit: false, cpu, code };
  let fname = '', aNext = 0x100, dNext = 0x100, uNext = 0x100, shown = 0, pend = null, buf = [], initial = null;
  const w = s => buf.push(s);
  const hx = s => { if (!/^[0-9a-fA-F]+$/.test(s)) throw new Error('bad hex'); return parseInt(s, 16); };
  const segIdx = n => ({ ES: 0, CS: 1, SS: 2, DS: 3 })[n.toUpperCase()];
  const pa = (seg, off) => ((seg << 4) + (off & 0xFFFF)) & 0xFFFFF;
  const parseAddr = (s, defSeg) => {
    if (s.includes(':')) { const [a, b] = s.split(':'); const si = segIdx(a); return { seg: si != null ? cpu.s[si] : hx(a), off: hx(b) }; }
    return { seg: defSeg, off: hx(s) };
  };
  const flagStr = () => { const f = cpu.flags, b = n => (f >> n) & 1; return [b(11) ? 'OV' : 'NV', b(10) ? 'DN' : 'UP', b(9) ? 'EI' : 'DI', b(7) ? 'NG' : 'PL', b(6) ? 'ZR' : 'NZ', b(4) ? 'AC' : 'NA', b(2) ? 'PE' : 'PO', b(0) ? 'CY' : 'NC'].join(' '); };

  /* ---- disassembly of an instruction object, DEBUG style ---- */
  const opText = (o, ins) => {
    if (o.k === 'r16') return R16N[o.r];
    if (o.k === 'r8') return R8N[o.r];
    if (o.k === 'sr') return SEGN[o.r];
    if (o.k === 'imm') { if (ins.m === 'int') return o.v === 3 ? '3' : H(o.v & 0xFF, 2); return ins.w === 1 ? H(o.v & 0xFF, 2) : H(o.v & 0xFFFF, 4); }
    if (o.k === 'mem') {
      const parts = []; if (o.base >= 0) parts.push(R16N[o.base]); if (o.index >= 0) parts.push(R16N[o.index]);
      const d = (o.disp << 16) >> 16;
      if (!parts.length) return '[' + H(o.disp, 4) + ']';
      if (d === 0 && !(o.base === 5 && o.index < 0)) return '[' + parts.join('+') + ']';
      if (d >= -128 && d <= 127) return '[' + parts.join('+') + (d < 0 ? '-' + H(-d, 2) : '+' + H(d, 2)) + ']';
      return '[' + parts.join('+') + '+' + H(o.disp, 4) + ']';
    }
    return '?';
  };
  const disasm = ins => {
    let m = ins.m.toUpperCase(); const alias = { JE: 'JZ', JNE: 'JNZ', JNAE: 'JB', JC: 'JB', JAE: 'JNB', JNC: 'JNB' }; m = alias[m] || m;
    const ops = ins.ops || [];
    if (ins.target != null && (/^J/.test(m) || m === 'LOOP' || m === 'CALL')) return m.padEnd(8) + H(ins.target, 4);
    const hasReg = ops.some(o => o.k === 'r16' || o.k === 'r8' || o.k === 'sr');
    const txt = ops.map(o => { let t = opText(o, ins); if (o.k === 'mem' && !hasReg) t = (ins.w === 1 ? 'BYTE PTR ' : 'WORD PTR ') + t; return t; }).join(',');
    return (m.padEnd(8) + txt).trimEnd();
  };
  const insAt = (seg, off) => code.get(pa(seg, off));
  const bytesOf = ins => ins.bytes.map(b => H(b, 2)).join('').padEnd(14);
  const nextInsLine = () => {
    const seg = cpu.s[1], off = cpu.ip, ins = insAt(seg, off), a = `${H(seg, 4)}:${H(off, 4)}`;
    if (ins) return `${a} ${bytesOf(ins)}${disasm(ins)}`;
    const b0 = cpu.mem[pa(seg, off)], b1 = cpu.mem[pa(seg, off + 1)];
    if (b0 === 0 && b1 === 0) return `${a} 0000          ADD     [BX+SI],AL`;
    return `${a} ${H(b0, 2)}${H(b1, 2)}          DB      ${H(b0, 2)}`;
  };
  const regBlock = () => {
    const r = cpu.r, s = cpu.s;
    return [`AX=${H(r[0], 4)}  BX=${H(r[3], 4)}  CX=${H(r[1], 4)}  DX=${H(r[2], 4)}  SP=${H(r[4], 4)}  BP=${H(r[5], 4)}  SI=${H(r[6], 4)}  DI=${H(r[7], 4)}`,
      `DS=${H(s[3], 4)}  ES=${H(s[0], 4)}  SS=${H(s[2], 4)}  CS=${H(s[1], 4)}  IP=${H(cpu.ip, 4)}   ${flagStr()}`, nextInsLine()].join('\n');
  };
  const invalidate = (a, b) => { for (const [p, x] of [...code]) if (p <= b && p + x.bytes.length - 1 >= a) { code.delete(p); srcs.delete(p); } };

  /* ---- assembling ---- */
  const hexify = s => {
    const m = s.match(/^\s*([A-Za-z]+)\s*(.*)$/); if (!m) return s;
    return m[1] + ' ' + m[2].replace(/("[^"]*"|'[^']*')|\b([0-9A-Fa-f]+)\b/g, (all, str, num) => str ? str : (/^[0-9]/.test(num) ? num + 'h' : '0' + num + 'h'));
  };
  const assembleAt = (seg, off, text) => {
    const src = text.replace(/;.*$/, '').trim();
    const r = A.assemble(`org ${H(off, 4)}h\n${hexify(src)}\nnop`);
    const recs = r.listing.filter(x => x.line === 2);
    if (r.errors.some(e => e.line === 2) || !recs.length || !recs[0].bytes.length) return null;
    const rec = recs[0], base = pa(seg, rec.addr);
    rec.bytes.forEach((b, i) => { cpu.mem[(base + i) & 0xFFFFF] = b; });
    invalidate(base, base + rec.bytes.length - 1);
    srcs.delete(base);
    if (rec.ins) { rec.ins.addr = rec.addr; rec.ins.len = rec.bytes.length; code.set(base, rec.ins); srcs.set(base, hexify(src)); }
    return rec;
  };

  /* ---- running ---- */
  const syncMap = () => { prog.seg.code = cpu.s[1]; cpu.map = new Map(); const base = cpu.s[1] << 4; for (const [p, ins] of code) { const o = p - base; if (o >= 0 && o <= 0xFFFF) cpu.map.set(o, ins); } };
  const flushText = () => { const t = cpu.text.slice(shown); shown = cpu.text.length; return t; };
  const stepOne = () => { syncMap(); if (cpu.state === 'done') cpu.state = 'ready'; const r = cpu.step(); if (r === 'error') { cpu.state = 'ready'; return 'error'; } return cpu.state === 'done' ? 'done' : 'ok'; };
  const terminated = () => {
    const t = flushText();
    if (t) { w(t.replace(/\n$/, '')); if (t.endsWith('\n')) w(''); } else w('');
    w('Program terminated normally');
    cpu.state = 'ready'; if (initial) { cpu.ip = initial.ip; cpu.r[4] = initial.sp; } else cpu.ip = 0x100;
  };
  const go = (startOff, bps) => {
    if (startOff != null) cpu.ip = startOff;
    for (let n = 0; n < 5000000; n++) {
      if (bps.includes(cpu.ip)) { const t = flushText(); if (t) w(t); w('\n' + regBlock()); return; }
      const r = stepOne();
      if (r === 'done') { terminated(); return; }
      if (r === 'error') { w('Error: ' + cpu.msg); return; }
    }
    w('Stopped after 5 million instructions');
  };

  /* ---- memory dump ---- */
  const dump = (seg, start, end) => {
    let a = start & ~0xF; const rows = [];
    while (a <= end) {
      const inr = i => a + i >= start && a + i <= end; let line = '', asc = '';
      for (let i = 0; i < 16; i++) {
        if (i === 8) line += inr(7) && inr(8) ? '-' : ' '; else if (i > 0) line += ' ';
        if (!inr(i)) { line += '  '; asc += ' '; continue; }
        const b = cpu.mem[pa(seg, a + i)]; line += H(b, 2); asc += b >= 32 && b < 127 ? String.fromCharCode(b) : '.';
      }
      rows.push(`${H(seg, 4)}:${H(a, 4)}  ${line}  ${asc}`.replace(/\s+$/, ''));
      a += 16; if (a > 0xFFFF) break;
    }
    return rows.join('\n');
  };
  const parseRange = (t, defSeg, defLen) => {
    const a = parseAddr(t[0], defSeg); let end;
    if (t[1] === undefined) end = a.off + defLen - 1; else if (/^[lL]/.test(t[1])) end = a.off + hx(t[1].slice(1)) - 1; else end = hx(t[1].includes(':') ? t[1].split(':')[1] : t[1]);
    return { seg: a.seg, start: a.off, end };
  };
  const parseList = s => {
    const bytes = [], re = /'([^']*)'|"([^"]*)"|(\S+)/g; let m;
    while ((m = re.exec(s))) { if (m[1] !== undefined) for (const c of m[1]) bytes.push(c.charCodeAt(0)); else if (m[2] !== undefined) for (const c of m[2]) bytes.push(c.charCodeAt(0)); else bytes.push(hx(m[3]) & 0xFF); }
    return bytes;
  };

  /* ---- load a program assembled by CEsim (COM or EXE) ---- */
  me.loadProgram = (r, name) => {
    if (!r.exe) Object.assign(r.seg, { code: SEG, data: SEG, stack: SEG, psp: SEG });
    cpu.mem.fill(0); code.clear(); srcs.clear(); shown = 0; cpu.text = ''; cpu.col = 0;
    const base = k => (k === 'code' ? r.seg.code : k === 'data' ? r.seg.data : r.seg.stack) << 4;
    const psp = r.exe ? r.seg.psp : r.seg.code;
    for (const rec of r.listing) {
      if (!rec.bytes.length) continue;
      const b = base(rec.sec) + rec.addr; rec.bytes.forEach((v, i) => { cpu.mem[(b + i) & 0xFFFFF] = v; });
      if (rec.ins && rec.sec === 'code') { const ins = rec.ins; ins.addr = rec.addr; ins.len = rec.bytes.length; code.set(b, ins); if (ins.parts) { let a = rec.addr; for (const p of ins.parts) { p.addr = a; p.len = p.len || 1; code.set(base('code') + a, p); a += p.len; } code.set(b, ins); } }
    }
    cpu.mem[psp << 4] = 0xCD; cpu.mem[(psp << 4) + 1] = 0x20;
    if (r.exe) { cpu.s[0] = cpu.s[3] = r.seg.psp; cpu.s[1] = r.seg.code; cpu.s[2] = r.seg.stack; cpu.r[4] = r.seg.stackSize & 0xFFFF; }
    else { cpu.s[0] = cpu.s[1] = cpu.s[2] = cpu.s[3] = r.seg.code; cpu.r[4] = 0xFFFE; }
    cpu.r.fill(0, 0, 4); cpu.r[4] = cpu.r[4]; cpu.r[5] = cpu.r[6] = cpu.r[7] = 0;
    let size = 0; for (const rec of r.listing) if (rec.sec === 'code') size = Math.max(size, rec.addr + rec.bytes.length);
    cpu.r[1] = r.exe ? size : Math.max(0, size - 0x100); cpu.r[3] = 0;
    cpu.ip = r.entry; cpu.flags = 0x0202; cpu.state = 'ready';
    prog.seg.code = cpu.s[1]; aNext = dNext = 0x100; uNext = cpu.ip; initial = { ip: cpu.ip, sp: cpu.r[4] };
    fname = name || '';
  };

  /* ---- prompt ---- */
  me.prompt = () => {
    if (!pend) return '-';
    if (pend.k === 'a') return `${H(cpu.s[1], 4)}:${H(pend.off, 4)} `;
    if (pend.k === 'e') return `${H(pend.seg, 4)}:${H(pend.off, 4)}  ${H(cpu.mem[pa(pend.seg, pend.off)], 2)}.`;
    if (pend.k === 'r') return ':';
    if (pend.k === 'rf') return flagStr() + '  -';
    return '-';
  };

  /* ---- one input line ---- */
  me.feed = raw => {
    buf = [];
    try { step(raw); } catch (e) { pend = null; w('^ Error'); }
    return buf.join('\n') + (buf.length ? '\n' : '');
  };
  function step(raw) {
    if (pend) {
      const p = pend, ln = raw;
      if (p.k === 'a') {
        if (!ln.trim()) { aNext = p.off; pend = null; return; }
        const rec = assembleAt(cpu.s[1], p.off, ln);
        if (!rec) { w('^ Error'); return; }
        p.off += rec.bytes.length; return;
      }
      if (p.k === 'e') { pend = null; const t = ln.trim(); if (t) { cpu.mem[pa(p.seg, p.off)] = hx(t.split(/\s+/)[0]) & 0xFF; invalidate(pa(p.seg, p.off), pa(p.seg, p.off)); } return; }
      if (p.k === 'r') { pend = null; if (ln.trim()) p.set(hx(ln.trim()) & 0xFFFF); return; }
      if (p.k === 'rf') { pend = null; for (const t of ln.replace(/\s+/g, '').toUpperCase().match(/../g) || []) { const fb = FLAGBITS[t]; if (fb) cpu.sf(fb[0], fb[1]); } return; }
    }
    const line = raw.trim(); if (!line) return;
    const c = line[0].toLowerCase(), rest = line.slice(1).trim();
    switch (c) {
      case 'q': me.quit = true; return;
      case '?': HELPTXT.forEach(x => w(x)); return;
      case 'r': {
        const arg = rest.toLowerCase();
        if (!arg) { w(regBlock()); return; }
        if (arg === 'f') { pend = { k: 'rf' }; return; }
        const up = arg.toUpperCase(); let cur, set;
        if (up === 'IP') { cur = cpu.ip; set = v => { cpu.ip = v; }; }
        else if (R16N.includes(up)) { const i = R16N.indexOf(up); cur = cpu.r[i]; set = v => { cpu.r[i] = v; }; }
        else if (SEGN.includes(up)) { const i = SEGN.indexOf(up); cur = cpu.s[i]; set = v => { cpu.s[i] = v; }; }
        else { w('^ BR Error'); return; }
        w(`${up} ${H(cur, 4)}`); pend = { k: 'r', set }; return;
      }
      case 'e': {
        const m = rest.match(/^(\S+)\s*(.*)$/); if (!m) { w('^ Error'); return; }
        const ad = parseAddr(m[1], cpu.s[3]);
        if (m[2]) { const L = parseList(m[2]); L.forEach((b, i) => { cpu.mem[pa(ad.seg, ad.off + i)] = b; }); invalidate(pa(ad.seg, ad.off), pa(ad.seg, ad.off) + L.length - 1); }
        else pend = { k: 'e', seg: ad.seg, off: ad.off };
        return;
      }
      case 'd': {
        const rg = !rest ? { seg: cpu.s[3], start: dNext, end: dNext + 127 } : parseRange(rest.split(/\s+/), cpu.s[3], 128);
        w(dump(rg.seg, rg.start, Math.min(rg.end, 0xFFFF))); dNext = (rg.end + 1) & 0xFFFF; return;
      }
      case 'f': {
        const m = rest.match(/^(\S+)\s+(\S+)\s+(.*)$/); const a = parseAddr(m[1], cpu.s[3]); const e = hx(m[2].includes(':') ? m[2].split(':')[1] : m[2]); const l = parseList(m[3]); let k = 0;
        for (let o = a.off; o <= e; o++) cpu.mem[pa(a.seg, o)] = l[k++ % l.length]; invalidate(pa(a.seg, a.off), pa(a.seg, e)); return;
      }
      case 's': {
        const m = rest.match(/^(\S+)\s+(\S+)\s+(.*)$/); const a = parseAddr(m[1], cpu.s[3]); const e = hx(m[2]); const l = parseList(m[3]);
        for (let o = a.off; o <= e - l.length + 1; o++) if (l.every((b, i) => cpu.mem[pa(a.seg, o + i)] === b)) w(`${H(a.seg, 4)}:${H(o, 4)}`);
        return;
      }
      case 'c': {
        const t = rest.split(/\s+/); const rg = parseRange(t.slice(0, 2), cpu.s[3], 1); const b = parseAddr(t[2], cpu.s[3]);
        for (let o = rg.start; o <= rg.end; o++) { const x = cpu.mem[pa(rg.seg, o)], y = cpu.mem[pa(b.seg, b.off + o - rg.start)]; if (x !== y) w(`${H(rg.seg, 4)}:${H(o, 4)} ${H(x, 2)} ${H(y, 2)}    ${H(b.seg, 4)}:${H(b.off + o - rg.start, 4)}`); }
        return;
      }
      case 'm': {
        const t = rest.split(/\s+/); const rg = parseRange(t.slice(0, 2), cpu.s[3], 1); const b = parseAddr(t[2], cpu.s[3]); const tmp = [];
        for (let o = rg.start; o <= rg.end; o++) tmp.push(cpu.mem[pa(rg.seg, o)]);
        tmp.forEach((v, i) => { cpu.mem[pa(b.seg, b.off + i)] = v; }); invalidate(pa(b.seg, b.off), pa(b.seg, b.off) + tmp.length - 1); return;
      }
      case 'h': { const t = rest.split(/\s+/); const x = hx(t[0]), y = hx(t[1]); w(`${H((x + y) & 0xFFFF, 4)}  ${H((x - y) & 0xFFFF, 4)}`); return; }
      case 'a': { const off = rest ? parseAddr(rest, cpu.s[1]).off : aNext; pend = { k: 'a', off }; return; }
      case 'u': {
        let start, end;
        if (!rest) { start = uNext; end = start + 0x1F; } else { const rg = parseRange(rest.split(/\s+/), cpu.s[1], 0x20); start = rg.start; end = rg.end; }
        let o = start; const rows = [];
        while (o <= end) {
          const ins = insAt(cpu.s[1], o);
          if (ins) { rows.push(`${H(cpu.s[1], 4)}:${H(o, 4)} ${bytesOf(ins)}${disasm(ins)}`); o += ins.bytes.length; }
          else { const b0 = cpu.mem[pa(cpu.s[1], o)], b1 = cpu.mem[pa(cpu.s[1], o + 1)]; rows.push(`${H(cpu.s[1], 4)}:${H(o, 4)} ${H(b0, 2)}${H(b1, 2)}          ${b0 === 0 && b1 === 0 ? 'ADD     [BX+SI],AL' : 'DB      ' + H(b0, 2)}`); o += 2; }
        }
        w(rows.join('\n')); uNext = o; return;
      }
      case 'g': {
        let st = null; const bps = [];
        for (const t of rest.split(/\s+/).filter(Boolean)) { if (t[0] === '=') st = hx(t.slice(1)); else bps.push(hx(t)); }
        go(st, bps); return;
      }
      case 't': case 'p': {
        let st = null, n = 1;
        for (const t of rest.split(/\s+/).filter(Boolean)) { if (t[0] === '=') st = hx(t.slice(1)); else n = hx(t); }
        if (st != null) cpu.ip = st;
        for (let i = 0; i < n; i++) {
          const ins = insAt(cpu.s[1], cpu.ip);
          const over = c === 'p' && ins && /^(loop|call|int|rep)/.test(ins.rep ? 'rep' : ins.m);
          if (over) { const nxt = cpu.ip + ins.bytes.length; let guard = 0, rr; do { rr = stepOne(); guard++; } while (rr === 'ok' && cpu.ip !== nxt && guard < 1000000); if (rr === 'done') { terminated(); return; } if (rr === 'error') { w('Error: ' + cpu.msg); return; } }
          else { const r = stepOne(); if (r === 'done') { terminated(); return; } if (r === 'error') { w('Error: ' + cpu.msg); return; } }
          const t = flushText(); if (t) w(t);
          w('\n' + regBlock());
        }
        return;
      }
      case 'n': fname = rest; return;
      case 'w': {
        const n = ((cpu.r[3] << 16) | cpu.r[1]) >>> 0; const bytes = [];
        for (let i = 0; i < n; i++) bytes.push(cpu.mem[pa(cpu.s[1], 0x100 + i)]);
        if (!fname) { w('(W)rite error, no destination defined'); return; }
        let src = null; const lines = ['org 100h']; let o = 0x100, okSrc = n > 0;
        while (o < 0x100 + n) { const p = pa(cpu.s[1], o), ins = code.get(p); if (!ins || !srcs.has(p)) { okSrc = false; break; } lines.push(srcs.get(p)); o += ins.bytes.length; }
        if (okSrc && o === 0x100 + n) src = lines.join('\r\n') + '\r\n';
        if (opt.writeFile) { const e = opt.writeFile(fname, bytes, src); if (e) { w(e); return; } }
        w(`Writing ${H(n, 5)} bytes`); return;
      }
      case 'l': {
        if (!fname) { w('(W)rite error, no destination defined'); return; }
        const f = opt.readFile ? opt.readFile(fname) : null;
        if (!f) { w('File not found'); return; }
        if (f.prog) { me.loadProgram(f.prog, fname); return; }
        f.bytes.forEach((b, i) => { cpu.mem[pa(cpu.s[1], 0x100 + i)] = b; });
        invalidate(pa(cpu.s[1], 0x100), pa(cpu.s[1], 0x100) + f.bytes.length);
        for (const [o, x] of f.ins || []) code.set(pa(cpu.s[1], o), x);
        cpu.r[1] = f.bytes.length & 0xFFFF; cpu.r[3] = f.bytes.length >>> 16; return;
      }
      default: w('^ Error');
    }
  }
  return me;
}

/* a whole script at once (used by the tests): every line is echoed with its prompt, like on the screen */
function run(A, lines, opt) {
  const d = create(A, opt); const out = [];
  for (const l of lines) { out.push(d.prompt() + l); const o = d.feed(l); if (o) out.push(o.replace(/\n$/, '')); if (d.quit) break; }
  return out.join('\n') + '\n';
}
const api = { create, run, HELPTXT };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ASMDEBUG = api;
})(typeof window !== 'undefined' ? window : globalThis);
