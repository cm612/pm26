#!/usr/bin/env python3
"""Stage 2: attach prose, proofs and figures to nodes, extract TikZ figures,
compute PDF pages.  Output: units.json, figs/tikz/*.tex, agent input files."""
import json, re, os, sys, warnings
warnings.filterwarnings('ignore')
import fitz

d = json.load(open('nodes.json'))
nodes = {n['id']: n for n in d['nodes']}
order = [n['id'] for n in d['nodes']]
blocks = d['blocks']
chapters = d['chapters']

MAIN = {'definition', 'theorem', 'lemma', 'proposition', 'corollary'}
SMALL = {'remark', 'example', 'exercise'}
PROVABLE = {'theorem', 'lemma', 'proposition', 'corollary'}

# ---------------------------------------------------------------- pages
doc = fitz.open('notes.pdf')
names = doc.resolve_names()
def page_of(name):
    v = names.get(name)
    return v['page'] + 1 if v else None   # 1-based PDF page
for nid, n in nodes.items():
    n['page'] = page_of('theorem.' + nid)
for c in chapters:
    c['page'] = page_of('section.%d' % c['num']) if c['num'] else 1
    for s in c['subsections']:
        s['page'] = page_of('subsection.' + s['num']) if s.get('num') else None
# starred subsection (further topics): find by text search
for c in chapters:
    for s in c['subsections']:
        if s.get('page') is None and s['title']:
            key = re.sub(r'\\[a-zA-Z]+|[{}$]', '', s['title'])[:25]
            for pno in range(len(doc)):
                if key.strip() and key.strip() in doc[pno].get_text():
                    s['page'] = pno + 1
                    break

# ---------------------------------------------------------------- figures
fig_codes = []
def extract_figures(tex):
    """Replace every tikzpicture by \\FIGMARK{k}; strip layout wrappers;
    capture \\caption of figure environments."""
    def rep(m):
        fig_codes.append(dict(code=re.sub(r'\x01\n[ \t]*', '', m.group(0)), caption=None))
        return '\\FIGMARK{%d}' % len(fig_codes)
    tex = re.sub(r'\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}', rep, tex, flags=re.S)
    # captions of figure environments
    def figenv(m):
        inner = m.group(0)
        marks = re.findall(r'\\FIGMARK\{(\d+)\}', inner)
        cap = None
        mm = re.search(r'\\caption\{', inner)
        if mm:
            depth, j = 0, mm.end() - 1
            for k in range(j, len(inner)):
                if inner[k] == '{': depth += 1
                elif inner[k] == '}':
                    depth -= 1
                    if depth == 0:
                        cap = inner[j + 1:k]
                        break
        for mk in marks:
            fig_codes[int(mk) - 1]['caption'] = cap
        return ' '.join('\\FIGMARK{%s}' % mk for mk in marks)
    tex = re.sub(r'\\begin\{figure\}.*?\\end\{figure\}', figenv, tex, flags=re.S)
    return tex

def strip_layout(tex):
    tex = re.sub(r'\\begin\{minipage\}(\[[^\]]*\])?\{[^}]*\}', '', tex)
    tex = tex.replace('\\end{minipage}', '')
    tex = re.sub(r'\\(begin|end)\{center\}', '', tex)
    tex = re.sub(r'\\(centering|hfill|raggedright|medskip|smallskip|bigskip|noindent|par\b|clearpage|newpage)', '\n', tex)
    tex = re.sub(r'\\needspace\{[^}]*\}', '', tex)
    tex = re.sub(r'\x01\n[ \t]*', '', tex)
    tex = tex.replace('\x01', '')
    return tex

# ---------------------------------------------------------------- attach
units = {nid: dict(lead=[], statement=None, proofs=[], after=[]) for nid in order}
chapter_text = {c['num']: [] for c in chapters}
section_text = {}   # sub num -> list of prose (subsections without nodes)
last_main = None
last_node = None
pending = []        # prose waiting for the next node: list of (block index, tex)
cur_sub = None
prose_blocks = []   # for agents: id, tex, default owner
label_to_num = {k: v['ref'] for k, v in d['labels'].items() if v['kind'] == 'node'}

def flush_pending_to(target, where):
    global pending
    for bi, tex in pending:
        if target is None:
            continue
        if where == 'lead':
            units[target]['lead'].append(bi)
        else:
            units[target]['after'].append(bi)
    pending = []

subs_with_nodes = set(n['sub'] for n in d['nodes'])
for i, b in enumerate(blocks):
    t = b['type']
    if t == 'heading':
        # prose pending at the end of a subsection goes to the last node of it
        if pending:
            if cur_sub is not None and cur_sub in subs_with_nodes and last_node and nodes[last_node]['sub'] == cur_sub:
                flush_pending_to(last_node, 'after')
            else:
                # chapter intro or nodeless subsection
                for bi, tex in pending:
                    owner = prose_blocks[bi]
                    if owner['sub'] and owner['sub'] not in subs_with_nodes:
                        section_text.setdefault(owner['sub'], []).append(bi)
                    else:
                        chapter_text[owner['chapter']].append(bi)
                pending = []
        if b['level'] in ('chapter', 'part'):
            cur_sub = None
            last_node = None
        else:
            cur_sub = b['sub'] if b['sub'] else 'S:' + b['title']
            last_node = None
        b['_sub_key'] = cur_sub
        continue
    if t == 'prose':
        bi = len(prose_blocks)
        prose_blocks.append(dict(id='p%d' % bi, tex=b['tex'], chapter=b['chapter'],
                                 sub=cur_sub if cur_sub else None, line=b['line']))
        if cur_sub is None:
            chapter_text[b['chapter']].append(bi)
        else:
            pending.append((bi, b['tex']))
        continue
    if t == 'proof':
        target = None
        opt = b.get('opt') or ''
        mm = re.search(r'\\ref\{([^}]*)\}', opt)
        if mm and mm.group(1) in label_to_num:
            target = label_to_num[mm.group(1)]
        if target is None:
            target = last_main
        # prose between node and its proof belongs to the node (after statement)
        if pending:
            flush_pending_to(target, 'after')
        units[target]['proofs'].append(dict(tex=b['tex'], opt=opt, line=b['line'],
                                            end_line=b['end_line']))
        continue
    if t == 'node':
        nid = b['id']
        if b.get('nested_in'):
            continue
        if pending:
            flush_pending_to(nid, 'lead')
        if nodes[nid]['env'] in PROVABLE:
            last_main = nid
        last_node = nid
        for k in [x for x in order if nodes[x].get('nested_in') == nid]:
            if nodes[k]['env'] in PROVABLE:
                last_main = k
# trailing
if pending:
    flush_pending_to(last_node, 'after')

# nodeless subsections become "text" nodes
text_nodes = []
for c in chapters:
    for s in c['subsections']:
        key = s['num'] if s.get('num') else 'S:' + s['title']
        if key in section_text:
            tid = 't' + (s['num'] or '%d.x' % c['num'])
            text_nodes.append(dict(id=tid, env='text', label='Section', num=None,
                                   name=re.sub(r'\s+', ' ', s['title']), chapter=c['num'],
                                   sub=s.get('num'), sub_title=s['title'], page=s.get('page'),
                                   statement='', bios=[], labels=[], line=s['line'],
                                   prose=section_text[key]))

# ---------------------------------------------------------------- figures per piece
def proc(tex):
    return strip_layout(extract_figures(tex))
for pb in prose_blocks:
    pb['tex'] = proc(pb['tex'])
for nid in order:
    n = nodes[nid]
    n['statement'] = proc(n['statement'])
    for p in units[nid]['proofs']:
        p['tex'] = proc(p['tex'])

os.makedirs('figs/tikz', exist_ok=True)
for k, f in enumerate(fig_codes, 1):
    f['id'] = 'F%d' % k

def figs_in(tex):
    return [int(x) for x in re.findall(r'\\FIGMARK\{(\d+)\}', tex)]

# default figure owner: the unit in which it appears
fig_owner = {}
for nid in order:
    u = units[nid]
    pieces = [nodes[nid]['statement']] + [p['tex'] for p in u['proofs']] + \
             [prose_blocks[bi]['tex'] for bi in u['lead'] + u['after']]
    for tex in pieces:
        for k in figs_in(tex):
            fig_owner[k] = nid
for c in chapters:
    for bi in chapter_text[c['num']]:
        for k in figs_in(prose_blocks[bi]['tex']):
            fig_owner[k] = 'ch%d' % c['num']
for tn in text_nodes:
    for bi in tn['prose']:
        for k in figs_in(prose_blocks[bi]['tex']):
            fig_owner[k] = tn['id']
for k, f in enumerate(fig_codes, 1):
    f['default_owner'] = fig_owner.get(k)

# prose default owner annotation
for nid in order:
    for bi in units[nid]['lead']:
        prose_blocks[bi]['default'] = ('lead', nid)
    for bi in units[nid]['after']:
        prose_blocks[bi]['default'] = ('after', nid)
for c in chapters:
    for bi in chapter_text[c['num']]:
        prose_blocks[bi]['default'] = ('chapter', 'ch%d' % c['num'])
for tn in text_nodes:
    for bi in tn['prose']:
        prose_blocks[bi]['default'] = ('text', tn['id'])

missing = [pb['id'] for pb in prose_blocks if 'default' not in pb]
print('prose blocks', len(prose_blocks), 'unassigned', missing)
print('figures', len(fig_codes), 'owners', {f['id']: f['default_owner'] for f in fig_codes})
print('text nodes', [(t['id'], t['name']) for t in text_nodes])
noproof = [nid for nid in order if nodes[nid]['env'] in PROVABLE and not units[nid]['proofs']]
print('provable without proof:', noproof)

json.dump(dict(chapters=chapters, nodes=[nodes[i] for i in order], units=units,
               prose=prose_blocks, figures=fig_codes, text_nodes=text_nodes,
               chapter_text=chapter_text, labels=d['labels']),
          open('units.json', 'w'), ensure_ascii=False, indent=1)
