#!/usr/bin/env python3
"""Compile every TikZ picture of the notes as a standalone PDF, then SVG."""
import json, os, subprocess, re
from concurrent.futures import ThreadPoolExecutor

U = json.load(open('units.json'))
raw = open('notes.tex', encoding='utf8').read()
pre = raw[:raw.index('\\begin{document}')]
# keep packages / macros; drop page-layout packages
keep = []
for line in pre.split('\n'):
    if re.match(r'\\documentclass', line):
        continue
    if re.search(r'geometry|fancyhdr|hyperref|bookmark|microtype|needspace|enumitem|\\pagestyle|\\fancy|headrulewidth|sectionmark|\\setlength|\\setlist|allowdisplaybreaks|emergencystretch', line):
        continue
    keep.append(line)
PRE = '\\documentclass[11pt,border=6pt]{standalone}\n' + '\n'.join(keep) + '\n\\usepackage{xcolor}\n'
os.makedirs('figs/tikz', exist_ok=True)


def build(f):
    fid = f['id']
    tex = PRE + '\\begin{document}\n' + f['code'] + '\n\\end{document}\n'
    path = 'figs/tikz/%s.tex' % fid
    open(path, 'w').write(tex)
    r = subprocess.run(['pdflatex', '-interaction=nonstopmode', '-halt-on-error',
                        '-output-directory', 'figs/tikz', path],
                       capture_output=True, text=True, timeout=120)
    pdf = 'figs/tikz/%s.pdf' % fid
    if r.returncode != 0 or not os.path.exists(pdf):
        err = [l for l in r.stdout.split('\n') if l.startswith('!')][:3]
        return fid, 'FAIL ' + ' | '.join(err)
    subprocess.run(['pdftocairo', '-svg', pdf, 'figs/tikz/%s.svg' % fid], check=True)
    subprocess.run(['pdftoppm', '-png', '-r', '110', '-singlefile', pdf, 'figs/tikz/%s' % fid], check=True)
    return fid, 'ok'


with ThreadPoolExecutor(8) as ex:
    for fid, st in ex.map(build, U['figures']):
        print(fid, st)
