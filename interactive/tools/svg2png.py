#!/usr/bin/env python3
"""Render SVG files (or a JS widget) to PNG with headless Chrome so you can look at them.
Usage:  python3 tools/svg2png.py file1.svg [file2.svg ...]      -> writes file1.png next to each
        python3 tools/svg2png.py --widget widgets/3.12.js 3.12  -> writes widgets/3.12.png and prints JS console errors
"""
import sys, os, pathlib
from playwright.sync_api import sync_playwright

def main():
    args = sys.argv[1:]
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 760, 'height': 600}, device_scale_factor=1.5)
        errors = []
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        if args and args[0] == '--widget':
            js, wid = args[1], args[2]
            code = pathlib.Path(js).read_text()
            pg.set_content('<html><body style="margin:0;background:#fff;font-family:serif">'
                           '<div id="w" style="width:700px;padding:10px"></div></body></html>')
            pg.add_script_tag(content=code)
            pg.evaluate("id => { const f = (window.PMWidgets||{})[id]; if (!f) throw new Error('PMWidgets[' + id + '] not defined'); f(document.getElementById('w')); }", wid)
            pg.wait_for_timeout(1500)
            out = os.path.splitext(js)[0] + '.png'
            pg.locator('#w').screenshot(path=out)
            print('wrote', out, '| console errors:', errors or 'none')
        else:
            for f in args:
                svg = pathlib.Path(f).read_text()
                pg.set_content('<html><body style="margin:0;background:#fff">'
                               '<div id="c" style="display:inline-block;width:700px">' + svg +
                               '</div><style>#c svg{width:100%;height:auto;display:block}</style></body></html>')
                pg.wait_for_timeout(100)
                out = os.path.splitext(f)[0] + '.png'
                pg.locator('#c').screenshot(path=out)
                print('wrote', out, '| errors:', errors or 'none')
                errors.clear()
        b.close()

main()
