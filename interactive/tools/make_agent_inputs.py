#!/usr/bin/env python3
import json, re, os
U = json.load(open('units.json'))
nodes = {n['id']: n for n in U['nodes']}
order = [n['id'] for n in U['nodes']]
prose = U['prose']
units = U['units']
figs = {f['id']: f for f in U['figures']}
os.makedirs('agents/in', exist_ok=True)
os.makedirs('agents/out', exist_ok=True)
os.makedirs('figs/new', exist_ok=True)
os.makedirs('widgets', exist_ok=True)

def clean(s):
    s = re.sub(r'\\FIGMARK\{(\d+)\}', lambda m: '[[FIGURE F%s]]' % m.group(1), s)
    s = re.sub(r'\\NESTEDNODE\{([^}]*)\}', r'[[NESTED ITEM \1 — see its own entry]]', s)
    s = re.sub(r'\x01', '', s)
    return s.strip()

def oneline(s, n=260):
    s = re.sub(r'\s+', ' ', clean(s))
    return s if len(s) <= n else s[:n] + ' …'

def nm(n):
    return (' (' + re.sub(r'\\footnotemark\{\}|\\footref\{[^}]*\}', '', n['name']) + ')') if n.get('name') else ''

# ---- global catalog
lines = ['# Catalog of all numbered items (reading order)', '',
         'Format: `id` · type (name) · chapter/section · PDF page — first words of the statement (LaTeX).', '']
cur = None
for c in U['chapters']:
    if c['num'] == 0:
        continue
    lines.append('\n## Chapter %d — %s (PDF p. %s)\n' % (c['num'], re.sub(r'\\texorpdfstring\{[^}]*\}\{([^}]*)\}', r'\1', c['title']), c['page']))
    for s in c['subsections']:
        lines.append('\n### %s %s\n' % (s.get('num') or '', s['title']))
        for nid in order:
            n = nodes[nid]
            key = n['sub']
            if n['chapter'] == c['num'] and ((s.get('num') and key == s['num']) or (not s.get('num') and key is None and n['line'] >= s['line'])):
                lines.append('- `%s` · %s%s · §%s · p.%s — %s' % (nid, n['env'], nm(n), n['sub'] or c['num'], n['page'], oneline(n['statement'])))
open('agents/catalog.md', 'w').write('\n'.join(lines) + '\n')

# ---- per chapter detail files
for c in U['chapters']:
    num = c['num']
    out = []
    out.append('# Chapter %d — %s : full content in reading order\n' % (num, c['title']))
    out.append('Prose blocks are labelled `p<k>` with their DEFAULT attachment (lead = shown before the item, after = shown after the item). Figures are `[[FIGURE F<k>]]`; their compiled pictures are at /home/claude/build/figs/tikz/F<k>.png (view them with the Read tool).\n')
    ct = U['chapter_text'][str(num)] if str(num) in U['chapter_text'] else U['chapter_text'].get(num, [])
    if ct:
        out.append('\n## Chapter introduction (shown on the chapter card)\n')
        for bi in ct:
            out.append('### prose %s (default: chapter intro)\n```latex\n%s\n```\n' % (prose[bi]['id'], clean(prose[bi]['tex'])))
    for s in c['subsections']:
        out.append('\n## Section %s %s (PDF p. %s)\n' % (s.get('num') or '(unnumbered)', s['title'], s.get('page')))
        for nid in order:
            n = nodes[nid]
            if n['chapter'] != num:
                continue
            if not ((s.get('num') and n['sub'] == s['num']) or (not s.get('num') and n['sub'] is None)):
                continue
            u = units[nid]
            for bi in u['lead']:
                out.append('### prose %s (default: lead of %s)\n```latex\n%s\n```\n' % (prose[bi]['id'], nid, clean(prose[bi]['tex'])))
            nest = (' — nested inside %s' % n['nested_in']) if n.get('nested_in') else ''
            out.append('### ITEM %s — %s%s (PDF p. %s, tex line %s)%s\n```latex\n%s\n```\n' % (nid, n['label'], nm(n), n['page'], n['line'], nest, clean(n['statement'])))
            for p in u['proofs']:
                out.append('#### proof of %s%s\n```latex\n%s\n```\n' % (nid, (' [' + p['opt'] + ']') if p['opt'] else '', clean(p['tex'])))
            for bi in u['after']:
                out.append('### prose %s (default: after %s)\n```latex\n%s\n```\n' % (prose[bi]['id'], nid, clean(prose[bi]['tex'])))
    fl = [f for f in U['figures'] if f['default_owner'] and (f['default_owner'] == 'ch%d' % num or (f['default_owner'] in nodes and nodes[f['default_owner']]['chapter'] == num))]
    out.append('\n## Existing figures in this chapter\n')
    for f in fl:
        out.append('- %s: default owner %s; picture /home/claude/build/figs/tikz/%s.png; caption: %s' % (f['id'], f['default_owner'], f['id'], f['caption']))
    open('agents/in/ch%d.md' % num, 'w').write('\n'.join(out) + '\n')
    print(num, len('\n'.join(out)))
