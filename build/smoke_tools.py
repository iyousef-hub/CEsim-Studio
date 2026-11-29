#!/usr/bin/env python3
"""Smoke test for CEsim Studio: opens every tool page in headless Chrome and fails on any script error,
then drives the 3D tool through every virtual environment. Usage: python3 build/smoke_tools.py
Needs: pip install playwright, and Chrome at /usr/bin/google-chrome (or set CHROME)."""
import os, sys, glob, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
ARGS = ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--ignore-gpu-blocklist']
IGNORE = ('GL Driver', 'GPU stall', 'favicon', 'Autofill', 'ERR_FILE_NOT_FOUND', 'Failed to load resource')
fails = []

def check(page, name, errs):
    bad = [e for e in errs if not any(i in e for i in IGNORE)]
    print(('FAIL ' if bad else 'ok   ') + name + ('  -> ' + bad[0][:200] if bad else ''))
    if bad: fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=ARGS)
    for f in sorted(glob.glob(os.path.join(ROOT, 'app', '*.html'))):
        name = os.path.basename(f); errs = []
        pg = b.new_page(viewport={'width': 1280, 'height': 800})
        pg.on('pageerror', lambda e, errs=errs: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m, errs=errs: errs.append(m.text) if m.type == 'error' else None)
        pg.goto('file://' + f + ('?blank=1' if name == '3d.html' else ''))
        pg.wait_for_timeout(2500)
        check(pg, name, errs); pg.close()
    # 3D environments
    errs = []; pg = b.new_page(viewport={'width': 1280, 'height': 800})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + os.path.join(ROOT, 'app', '3d.html') + '?blank=1'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{['box','capsule','gear','spring','stairs','arch','heart','star','dome','elbow','lbracket','cross','arrow','octa','icosa','dodeca','triprism'].forEach(k=>CE3D.addPrimitive(k,{free:true}))}")
    n = pg.evaluate("()=>CE3D.objs().length"); assert n >= 17, n
    for t in ['sky', 'town', 'farm', 'desert', 'space', 'sea', 'forest', 'snow', 'mars', 'workshop', 'plate']:
        pg.evaluate("t=>CE3D.env().setType(t)", t); pg.wait_for_timeout(1800)
        got = pg.evaluate("()=>CE3D.env().get().type"); assert got == t, (got, t)
    pg.evaluate("()=>{const e=CE3D.env(); e.setType('sky'); const s=e.get(); s.clouds.amount=40; s.clouds.wind=60; s.time=7; e.set(s)}"); pg.wait_for_timeout(800)
    cc = pg.evaluate("()=>CE3D.env().cloudCount()"); assert cc > 10, cc
    saved = pg.evaluate("()=>JSON.stringify(CE3D.env().get())"); pg.evaluate("t=>CE3D.env().setType(t)", 'plate')
    pg.evaluate("j=>CE3D.env().set(JSON.parse(j))", saved); assert pg.evaluate("()=>CE3D.env().get().type") == 'sky'
    check(pg, '3d environments', errs); pg.close()
    # 3D tools: import with units, holder, helper, print view, exports, drawing sheet, views video
    errs = []; pg = b.new_page(viewport={'width': 1400, 'height': 850}, accept_downloads=True)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + os.path.join(ROOT, 'app', '3d.html') + '?blank=1'); pg.wait_for_timeout(1500)
    def ok(vals=None):
        pg.evaluate("v=>{const d=document.querySelector('#dlg3'); for(const [k,x] of Object.entries(v||{})){const e=d.querySelector('#d3-'+k); if(e.type==='checkbox') e.checked=x; else e.value=x;} d.querySelector('#d3ok').click();}", vals or {})
        pg.wait_for_timeout(900)
    stl = "solid t\n" + "".join("facet normal 0 0 0\nouter loop\nvertex %s\nvertex %s\nvertex %s\nendloop\nendfacet\n" % t for t in [("0 0 0","0.05 0 0","0 0.03 0"),("0.05 0 0","0.05 0.03 0","0 0.03 0"),("0 0 0","0 0 0.01","0.05 0 0"),("0.05 0 0","0 0 0.01","0.05 0 0.01"),("0 0 0","0 0.03 0","0 0 0.01"),("0 0.03 0","0 0.03 0.01","0 0 0.01"),("0 0.03 0","0.05 0.03 0","0 0.03 0.01"),("0.05 0.03 0","0.05 0.03 0.01","0 0.03 0.01"),("0.05 0 0","0.05 0 0.01","0.05 0.03 0"),("0.05 0.03 0","0.05 0 0.01","0.05 0.03 0.01"),("0 0 0.01","0 0.03 0.01","0.05 0 0.01"),("0.05 0 0.01","0 0.03 0.01","0.05 0.03 0.01")]) + "endsolid"
    pg.evaluate("t=>CE3D.openFile('esp_module.stl', t)", stl); pg.wait_for_timeout(500)
    ok({'u': '1000', 'elec': True}); o = pg.evaluate("()=>CE3D.objsList().map(o=>({n:o.name,e:o.elec,s:o.size}))")[0]
    assert o['e'] and abs(o['s'][0] - 50) < 0.5, o
    pg.evaluate("()=>CE3D.selectOnly(CE3D.objsList()[0].id)")
    pg.click('#b-enc'); pg.wait_for_timeout(300); ok({'style': 'tray', 'px': True})
    names = pg.evaluate("()=>CE3D.objsList().map(o=>o.name)"); assert any(n.startswith('Tray') for n in names), names
    pg.click('#b-helper'); pg.wait_for_timeout(200); ok({'type': 'ears'})
    pg.click('#b-print'); pg.wait_for_timeout(300)
    assert pg.evaluate("()=>CE3D.t2().getPrint()")
    for fmt in ['stl', 'obj', 'ply', 'gltf', 'dxf', 'zip', '3mf', 'glb']:
        with pg.expect_download() as d:
            pg.evaluate("()=>document.querySelector('#b-export').click()"); pg.wait_for_timeout(200)
            pg.evaluate("f=>{const d=document.querySelector('#dlg3'); d.querySelector('#d3-fmt').value=f; d.querySelector('#d3ok').click();}", fmt)
        assert d.value.suggested_filename.split('.')[-1] in (fmt, 'zip'), (fmt, d.value.suggested_filename)
    pg.click('#b-sheet'); pg.wait_for_timeout(200); ok({'six': True}); pg.wait_for_timeout(4000)
    assert pg.evaluate("()=>document.querySelectorAll('#sheet3 image').length") >= 6; pg.click('#sh-x')
    pg.click('#b-views'); pg.wait_for_timeout(200)
    with pg.expect_download(timeout=60000) as d:
        ok({'hold': 0.5})
    assert d.value.suggested_filename.endswith(('.mp4', '.webm'))
    check(pg, '3d tools (import, holder, helper, print view, export, sheet, video)', errs); pg.close(); b.close()
print('\nFAILED: ' + ', '.join(fails) if fails else '\nAll tools opened without script errors.')
sys.exit(1 if fails else 0)
