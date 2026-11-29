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
    check(pg, '3d environments', errs); pg.close(); b.close()
print('\nFAILED: ' + ', '.join(fails) if fails else '\nAll tools opened without script errors.')
sys.exit(1 if fails else 0)
