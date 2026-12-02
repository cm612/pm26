#!/usr/bin/env python3
"""Headless smoke test of the interactive site.
usage: python3 tools/test_site.py [shots_dir] [--all-nodes] [--node ID ...] [--tab NAME ...]"""
import sys, os, json, time
from playwright.sync_api import sync_playwright

SITE = 'file:///home/claude/pm26/interactive/index.html'
args = sys.argv[1:]
out = args[0] if args and not args[0].startswith('--') else '/tmp/claude-0/-home-claude/ee7e0f5b-7922-5603-a6fd-57e7e22df24e/scratchpad/shots'
os.makedirs(out, exist_ok=True)
all_nodes = '--all-nodes' in args
nodes = [a for i, a in enumerate(args) if i > 0 and args[i - 1] == '--node']
tabs = [a for i, a in enumerate(args) if i > 0 and args[i - 1] == '--tab']
dark = '--dark' in args
W = 1500 if '--narrow' not in args else 420
H = 920 if '--narrow' not in args else 860

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, color_scheme='dark' if dark else 'light')
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append('console.%s: %s' % (m.type, m.text)) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: %s' % e))
    pg.goto(SITE)
    pg.wait_for_function('window.PMApp && window.PMApp.state.cy', timeout=30000)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=out + '/graph.png')
    pg.evaluate("() => MathJax.startup.promise")
    def check_panel(nid):
        pg.evaluate("id => window.PMApp.openItem(id, {center:true})", nid)
        pg.wait_for_timeout(250)
        pg.evaluate("() => MathJax.startup.promise")
        # open all folds and typeset
        pg.evaluate("""() => { document.querySelectorAll('#panelBody details').forEach(d => d.open = true); return MathJax.typesetPromise([document.querySelector('#panelBody')]); }""")
        pg.wait_for_timeout(400)
        bad = pg.evaluate("""() => Array.from(document.querySelectorAll('#panelBody mjx-merror, #panelBody [data-mjx-error]')).map(e => (e.getAttribute('data-mjx-error')||e.textContent).slice(0,120))""")
        imgs = pg.evaluate("""() => Array.from(document.querySelectorAll('#panelBody img')).filter(i => i.complete && i.naturalWidth === 0).map(i => i.src)""")
        raw = pg.evaluate("""() => { const t = document.querySelector('#panelBody').cloneNode(true); t.querySelectorAll('mjx-container, script, .widget-card').forEach(e => e.remove()); const s = t.textContent; const m = s.match(/\\\\[a-zA-Z]+|\\$[^$]{1,40}\\$/g); return m ? m.slice(0,8) : []; }""")
        return bad, imgs, raw
    report = {}
    targets = nodes or []
    if all_nodes:
        targets = pg.evaluate("() => window.PM.order")
    for nid in targets:
        bad, imgs, raw = check_panel(nid)
        if bad or imgs or raw:
            report[nid] = dict(mjx_errors=bad, broken_images=imgs, raw_tex=raw)
        if not all_nodes:
            pg.screenshot(path=out + '/node_%s.png' % nid)
            pg.locator('#panel').screenshot(path=out + '/panel_%s.png' % nid)
    for t in tabs:
        pg.evaluate("t => window.PMApp.showTab(t)", t)
        pg.wait_for_timeout(1500)
        pg.evaluate("() => MathJax.startup.promise")
        pg.wait_for_timeout(500)
        pg.screenshot(path=out + '/tab_%s.png' % t, full_page=False)
        bad = pg.evaluate("""() => Array.from(document.querySelectorAll('.view.active mjx-merror')).map(e => e.textContent.slice(0,100))""")
        if bad:
            report['tab:' + t] = bad
    print(json.dumps(report, indent=1, ensure_ascii=False)[:6000])
    print('console/page errors:', len(errs))
    for e in errs[:30]:
        print('  ', e[:300])
    b.close()
