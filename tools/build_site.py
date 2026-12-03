#!/usr/bin/env python3
"""Stage 4: merge parsed content + agent outputs into the site data files.
Writes  /home/claude/pm26/data/notes.js  and  data/extras.js,
and copies figures into figs/ (site root = repository root)."""
import json, re, os, shutil, glob, html as htmlmod
from bs4 import BeautifulSoup, NavigableString

SITE = os.environ.get('PM_SITE', '/home/claude/pm26')   # PM_SITE=<dir> writes to a staging copy
U = json.load(open('units.json'))
C = json.load(open('content.json'))
nodes_raw = {n['id']: n for n in U['nodes']}
order = [n['id'] for n in U['nodes']]
units = U['units']
prose = {p['id']: p for p in U['prose']}
prose_ids = [p['id'] for p in U['prose']]

KIND = {'definition': 'definition', 'theorem': 'major', 'lemma': 'minor', 'proposition': 'minor',
        'corollary': 'minor', 'remark': 'remark', 'example': 'example', 'exercise': 'exercise'}
SMALL = {'remark', 'example', 'exercise'}
MAIN_ENVS = {'definition', 'theorem', 'lemma', 'proposition', 'corollary'}

# ------------------------------------------------------------------ agent outputs
agent = {}
prose_over = {}
fig_over = {}
issues = []
for f in sorted(glob.glob('agents/out/ch*.json')):
    try:
        a = json.load(open(f))
    except Exception as e:
        print('!! cannot read', f, e)
        continue
    agent.update(a.get('nodes', {}))
    prose_over.update(a.get('prose', {}) or {})
    fig_over.update(a.get('figures', {}) or {})
    issues += [(f, i) for i in a.get('issues', [])]
print('agent entries:', len(agent))


def load_json(p, default=None):
    try:
        return json.load(open(p))
    except Exception:
        return default


people = load_json('agents/mathematicians.json', [])
_raw = open('notes.tex', encoding='utf8').read()
_body = _raw[:_raw.index('\\end{document}')]
_body = '\n'.join(re.sub(r'(?<!\\)%.*$', '', l) for l in _body.split('\n'))
_body_plain = _body.replace('\\"o', 'ö').replace("\\'e", 'é').replace("\\'E", 'É')
_dropped = [p['name'] for p in people if not any(t in _body_plain for t in (p.get('link_tokens') or []) + [p['name'].split()[-1]])]
people = [p for p in people if p['name'] not in _dropped]
print('people not in the compiled notes (dropped):', _dropped)
# exact PDF pages (pdf_spans.py): start/end of every item, proofs printed away from their statement,
# start/end of every chapter (0 = introduction), number of pages
SP = json.load(open('item_spans.json'))
NOTES_PDF = 'https://www.vle.cam.ac.uk/pluginfile.php/29077242/mod_resource/content/1/Notes-2026-complete.pdf'
prereqs = load_json('agents/prereqs.json', None)
revisions = load_json('agents/revisions.json', None)

# ------------------------------------------------------------------ macros for agent LaTeX
sys_macros = [(r'\\1(?![0-9])', r'\\mathbf{1}')]
def fix_tex(s):
    if not s:
        return s
    for a, b in sys_macros:
        s = re.sub(a, b, s)
    return s

def esc_keep_math(s):
    """Escape HTML in an agent string but keep $...$ for MathJax."""
    if not s:
        return ''
    return htmlmod.escape(fix_tex(s), quote=False)

# ------------------------------------------------------------------ prose attachment with overrides
lead = {nid: list(units[nid]['lead']) for nid in order}
after = {nid: list(units[nid]['after']) for nid in order}
chapter_text = {int(k): list(v) for k, v in U['chapter_text'].items()}
idx_owner = {}
for nid in order:
    for bi in lead[nid]:
        idx_owner[bi] = ('lead', nid)
    for bi in after[nid]:
        idx_owner[bi] = ('after', nid)
for ch, lst in chapter_text.items():
    for bi in lst:
        idx_owner[bi] = ('chapter', ch)
for pid, target in prose_over.items():
    if pid not in prose:
        continue
    bi = prose_ids.index(pid)
    old = idx_owner.get(bi)
    if old is None:
        continue
    # remove from old
    if old[0] == 'lead':
        lead[old[1]].remove(bi)
    elif old[0] == 'after':
        after[old[1]].remove(bi)
    else:
        chapter_text[old[1]].remove(bi)
    if target == 'chapter':
        ch = prose[pid]['chapter']
        chapter_text.setdefault(ch, []).append(bi)
        chapter_text[ch].sort()
    else:
        kind, tid = target.split(':', 1)
        if tid not in lead:
            print('!! prose override to unknown node', pid, target)
            continue
        (lead if kind == 'lead' else after)[tid].append(bi)
        (lead if kind == 'lead' else after)[tid].sort()

# ------------------------------------------------------------------ figures
os.makedirs(SITE + '/figs/notes', exist_ok=True)
os.makedirs(SITE + '/figs/new', exist_ok=True)
os.makedirs(SITE + '/widgets', exist_ok=True)
fig_owner = {}
for f in U['figures']:
    owner = fig_over.get(f['id'], f['default_owner'])
    fig_owner[f['id']] = owner
    shutil.copy('figs/tikz/%s.svg' % f['id'], SITE + '/figs/notes/%s.svg' % f['id'])


def ensure_svg_size(path):
    s = open(path, encoding='utf8').read()
    m = re.search(r'<svg\b[^>]*>', s)
    if not m:
        return False
    tag = m.group(0)
    vb = re.search(r'viewBox="\s*([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)\s*"', tag)
    if vb and not re.search(r'\swidth=', tag):
        w, h = float(vb.group(3)), float(vb.group(4))
        tag2 = tag[:-1] + ' width="%g" height="%g">' % (w, h)
        s = s.replace(tag, tag2, 1)
        open(path, 'w', encoding='utf8').write(s)
    return True


# ------------------------------------------------------------------ mathematician linking
tokens = []  # (regex, person)
for p in people:
    toks = p.get('link_tokens') or [p['name'].split()[-1]]
    for t in toks:
        tokens.append((t, p))
tokens.sort(key=lambda x: -len(x[0]))
if tokens:
    big = re.compile(r'(?<![\w\-])(' + '|'.join(re.escape(t) for t, _ in tokens) + r')(?=(?:[\'’]s)?(?![\w]))')
else:
    big = None
tok2p = {t: p for t, p in tokens}
citations = {}


def link_people(html, nid=None):
    if not big or not html:
        return html
    soup = BeautifulSoup(html, 'html.parser')
    linked_here = set()
    # explicit Wikipedia links already present (e.g. inside a kept footnote) count as citations
    for a in soup.find_all('a', href=True):
        for p in people:
            if nid and a['href'].split('#')[0] == p['wikipedia'] or (nid and p['wikipedia'].split('/wiki/')[-1].split('_(')[0] in a['href'] and 'wikipedia' in a['href']):
                lst = citations.setdefault(p['id'], [])
                if nid not in lst:
                    lst.append(nid)
    for tn in list(soup.find_all(string=True)):
        if not big.search(str(tn)):
            continue
        par = tn.parent
        skip = False
        while par is not None:
            if par.name in ('a', 'code', 'button') or (par.get('class') and any(c in ('math',) for c in par.get('class'))):
                skip = True
                break
            par = par.parent
        if skip:
            continue
        s = str(tn)
        if not big.search(s):
            continue
        parts = []
        last = 0
        for m in big.finditer(s):
            p = tok2p[m.group(1)]
            if p['id'] in linked_here:
                continue
            linked_here.add(p['id'])
            parts.append(htmlmod.escape(s[last:m.start()], quote=False))
            title = '%s (%s) — Wikipedia' % (p['name'], yrs(p))
            parts.append('<a class="mlink" href="%s" target="_blank" rel="noopener" title="%s">%s</a>' % (
                htmlmod.escape(p['wikipedia']), htmlmod.escape(title), htmlmod.escape(m.group(1), quote=False)))
            last = m.end()
            if nid:
                lst = citations.setdefault(p['id'], [])
                if nid not in lst:
                    lst.append(nid)
        parts.append(htmlmod.escape(s[last:], quote=False))
        tn.replace_with(BeautifulSoup(''.join(parts), 'html.parser'))
    return str(soup)


def yrs(p):
    b = p.get('birth')
    d = p.get('death')
    bs = ('c. %d BCE' % -b) if b is not None and b < 0 else str(b)
    if d is None:
        return 'born ' + bs
    ds = ('c. %d BCE' % -d) if d < 0 else str(d)
    return bs + '–' + ds


# ------------------------------------------------------------------ chapters
chapters = []
chap_pages = {c['num']: c.get('page') for c in U['chapters']}
nums = sorted(chap_pages)
intro_prose_html = ' '.join(C['prose'][prose_ids[bi]] for bi in chapter_text.get(0, []))
soup_intro = BeautifulSoup(intro_prose_html, 'html.parser')
overview = {}
for li in soup_intro.find_all('li'):
    t = li.get_text()
    m = re.match(r'\s*Chapter (\d+)\.', t)
    if m:
        inner = li.decode_contents()
        inner = re.sub(r'^\s*<p>|</p>\s*$', '', inner.strip())
        overview[int(m.group(1))] = inner
def plain_title(h):
    t = BeautifulSoup(h or '', 'html.parser').get_text()
    rep = [(r'\\\(L\^p\\\)', 'Lᵖ'), (r'\\\(L\^2\\\)', 'L²'), (r'\\\(L\^1\(\\mathbb\{P\}\)\\\)', 'L¹(ℙ)'), (r'\\\(L\^1\\\)', 'L¹')]
    for a, b in rep:
        t = re.sub(a, b, t)
    t = re.sub(r'\\[()]', '', t)
    return re.sub(r'\s+', ' ', t).strip()


SHORT = {0: 'Introduction', 1: 'Measures', 2: 'Measurable functions', 3: 'Integration', 4: 'Lᵖ spaces',
         5: 'Fourier', 6: 'Limit theorems', 7: 'Ergodic theory'}
for c in C['chapters']:
    num = c['num']
    cs = SP['chapters'][str(num)]
    assert cs['start'] == (c['page'] or 1), (num, cs, c['page'])
    page_end = cs['end']
    ov = overview.get(num, '')
    blurb = ''
    if ov:
        txt = BeautifulSoup(ov, 'html.parser')
        b = txt.find('strong')
        if b:
            b.decompose()
        blurb = str(txt).strip()
        # first sentence only
        m = re.match(r'(.+?\.)(\s|$)', BeautifulSoup(blurb, 'html.parser').get_text().strip())
    subs = list(c['subsections'])
    if num and any(n['chapter'] == num and n['sub'] is None for n in U['nodes']):
        subs.insert(0, dict(num=None, title='Opening of the chapter', page=c['page']))
    for sub in subs:
        sub['plain'] = plain_title(sub['title'])
    chapters.append(dict(num=num, title=c['title'], plain=plain_title(c['title']) if num else 'Introduction', short=SHORT.get(num, ''), page=c['page'] or 1,
                         pageEnd=page_end, subsections=subs,
                         overview=link_people(ov) if ov else '', blurb='',
                         intro=[prose_ids[bi] for bi in chapter_text.get(num, [])]))
# short blurbs (first sentence of the overview, without the bold title)
for ch in chapters:
    if ch['overview']:
        s = BeautifulSoup(ch['overview'], 'html.parser')
        st = s.find('strong')
        if st:
            st.decompose()
        text_html = str(s).strip()
        # cut at the end of the first sentence (outside math)
        plain = s.get_text()
        m = re.search(r'\.\s', plain)
        # first sentence (split outside tags)
        cut = re.search(r'(?<!i\.e)(?<!e\.g)\.(\s)(?![^<]*>)', text_html)
        ch['blurb'] = text_html[:cut.start() + 1] if cut else text_html

# ------------------------------------------------------------------ nodes
def node_kind(nid):
    n = nodes_raw[nid]
    k = KIND[n['env']]
    a = agent.get(nid, {})
    if n['env'] in ('lemma', 'proposition', 'corollary', 'theorem'):
        if 'major' in a and a['major'] is not None:
            k = 'major' if a['major'] else 'minor'
    return k


def fallback_parent(nid):
    n = nodes_raw[nid]
    if n.get('nested_in'):
        p = n['nested_in']
        return p if nodes_raw[p]['env'] in MAIN_ENVS else fallback_parent(p)
    i = order.index(nid)
    for j in range(i - 1, -1, -1):
        if nodes_raw[order[j]]['env'] in MAIN_ENVS:
            return order[j]
    return None


def tidy(html):
    """A \\label alone at the start of a statement becomes an empty paragraph: keep only the anchor."""
    return re.sub(r'<p>(<span id="[^"]+" label="[^"]+"></span>)</p>\s*', r'\1', html or '')


def xref_deps(nid):
    deps = []
    htmls = [C['nodes'][nid]['statement']] + [p['html'] for p in C['nodes'][nid]['proofs']]
    for h in htmls:
        for m in re.finditer(r'data-node="([^"]+)"', h):
            t = m.group(1)
            if t != nid and t in nodes_raw and t not in [d['id'] for d in deps]:
                deps.append(dict(id=t, why='cited explicitly'))
    return deps


out_nodes = []
index_terms = []
for nid in order:
    n = nodes_raw[nid]
    a = agent.get(nid, {})
    kind = node_kind(nid)
    cn = C['nodes'][nid]
    small = n['env'] in SMALL
    parent = None
    if small:
        parent = a.get('parent') or fallback_parent(nid)
        if parent not in nodes_raw or nodes_raw[parent]['env'] not in MAIN_ENVS:
            parent = fallback_parent(nid)
    deps = []
    seen = set()
    for d in (a.get('deps') or xref_deps(nid)):
        did = d.get('id') if isinstance(d, dict) else d
        if did in nodes_raw and did != nid and did not in seen:
            seen.add(did)
            deps.append(dict(id=did, why=(d.get('why', '') if isinstance(d, dict) else '')))
    figs = []
    for f in U['figures']:
        if fig_owner.get(f['id']) == nid:
            cap = C['figures'][f['id']]['caption']
            figs.append(dict(id=f['id'], src='figs/notes/%s.svg' % f['id'], source='notes',
                             caption=cap or ''))
    newfig = a.get('figure')
    if newfig and os.path.exists(newfig):
        dst = SITE + '/figs/new/%s.svg' % nid
        shutil.copy(newfig, dst)
        ensure_svg_size(dst)
        figs.append(dict(id='N' + nid, src='figs/new/%s.svg' % nid, source='new',
                         caption=esc_keep_math(a.get('figure_caption', ''))))
    widget = None
    if a.get('widget') and os.path.exists(a['widget']):
        dst = SITE + '/widgets/%s.js' % nid
        shutil.copy(a['widget'], dst)
        widget = 'widgets/%s.js' % nid
    sp = SP['items'][nid]
    assert sp['start'] == n['page'], (nid, sp, n['page'])
    page_end = sp['end']          # end of the statement, or of a proof that follows it
    name_html = cn['name']
    terms = []
    for t in a.get('index_terms', []) or []:
        if isinstance(t, str):
            t = dict(term=t, sort=t)
        term = t.get('term', '').strip()
        if not term:
            continue
        sort = t.get('sort') or re.sub(r'[$\\{}]', '', term)
        index_terms.append(dict(term=esc_keep_math(term), sort=sort.strip(), node=nid))
        terms.append(re.sub(r'[$\\{}]', '', term))
    out_nodes.append(dict(
        id=nid, num=n['num'], env=n['env'], label=n['label'], kind=kind,
        name=link_people(name_html, nid) if name_html else '',
        short=a.get('short') or (BeautifulSoup(name_html, 'html.parser').get_text() if name_html else ''),
        summary=esc_keep_math(a.get('summary', '')),
        chapter=n['chapter'], sub=n['sub'], page=n['page'], pageEnd=page_end, proofPages=sp['proofPages'],
        lead=[prose_ids[bi] for bi in lead[nid]], after=[prose_ids[bi] for bi in after[nid]],
        statement=link_people(tidy(cn['statement']), nid),
        proofs=[dict(title=p['title'], html=link_people(tidy(p['html']), nid)) for p in cn['proofs']],
        figs=figs, widget=widget, deps=deps, parent=parent, nestedIn=n.get('nested_in'),
        terms=terms,
        noproof=('not proved in the notes' if not cn['proofs'] and n['env'] in ('theorem', 'lemma', 'proposition', 'corollary') else '')))

# prose html with people links (citations attributed to the owning node)
prose_html = {}
owner_of = {}
for nd in out_nodes:
    for pid in nd['lead'] + nd['after']:
        owner_of[pid] = nd['id']
for pid in prose_ids:
    prose_html[pid] = link_people(C['prose'][pid], owner_of.get(pid))
# drop blocks that are empty once converted (e.g. whitespace left by commented-out material)
empty = set(pid for pid, h in prose_html.items()
            if not BeautifulSoup(h, 'html.parser').get_text().strip() and 'figchip' not in h)
for nd in out_nodes:
    nd['lead'] = [p for p in nd['lead'] if p not in empty]
    nd['after'] = [p for p in nd['after'] if p not in empty]
for ch in chapters:
    ch['intro'] = [p for p in ch['intro'] if p not in empty]
print('empty prose blocks dropped:', sorted(empty))

# intro node
intro_node = dict(id='intro', num='', env='intro', label='Introduction', kind='intro', name='',
                  short='Goals & overview', summary='', chapter=0, sub=None, page=1, pageEnd=SP['chapters']['0']['end'], proofPages=[],
                  lead=[], after=[], statement='', proofs=[], figs=[], widget=None, deps=[], parent=None,
                  nestedIn=None, terms=[])
out_nodes.insert(0, intro_node)

# ------------------------------------------------------------------ index (first appearance wins)
pos = {nid: i for i, nid in enumerate(order)}
best = {}
for t in index_terms:
    key = re.sub(r'\s+', ' ', t['sort'].lower()).strip()
    if key not in best or pos[t['node']] < pos[best[key]['node']]:
        best[key] = t
index = sorted(best.values(), key=lambda t: t['sort'].lower())
if not index:
    # fallback: names of definitions and named results
    for nd in out_nodes:
        if nd['name'] and nd['kind'] != 'intro':
            txt = BeautifulSoup(nd['name'], 'html.parser').get_text()
            index.append(dict(term=nd['name'], sort=txt, node=nd['id']))

# ------------------------------------------------------------------ layout (chapter map)
CELL_W, CELL_H, COLS = 232, 116, 3
COLW = COLS * CELL_W + 110
HEAD_H = 50
bands = []
chap_layout = []
byid = {nd['id']: nd for nd in out_nodes}
for ci, ch in enumerate(chapters):
    x0 = ci * COLW
    if ci == 0:  # narrow introduction column just left of chapter 1
        x0 = COLW - (COLS * CELL_W + 20) / 2 - 230
    y = 0
    chap_layout.append(dict(num=ch['num'], x=x0, y=y, w=(COLS * CELL_W + 20) if ci else 300,
                            label=('Chapter %d · %s' % (ch['num'], ch['plain'])) if ch['num'] else 'Introduction'))
    y += 64
    if ch['num'] == 0:
        intro_node['x'], intro_node['y'] = x0, y + 70
        continue
    for s in ch['subsections']:
        mains = [nd for nd in out_nodes if nd['chapter'] == ch['num'] and nd['sub'] == s['num']
                 and nd['kind'] not in ('remark', 'example', 'exercise', 'intro')]
        if not mains:
            continue
        rows = (len(mains) + COLS - 1) // COLS
        top = y
        for k, nd in enumerate(mains):
            r, cidx = divmod(k, COLS)
            nd['x'] = x0 + (cidx - (COLS - 1) / 2) * CELL_W - 18
            nd['y'] = top + HEAD_H + r * CELL_H + CELL_H / 2
        h = HEAD_H + rows * CELL_H + 6
        title = s.get('plain') or plain_title(s['title'])
        bands.append(dict(id='%s' % (s['num'] or '%d.0' % ch['num']), label=('§%s  %s' % (s['num'], title)) if s['num'] else title,
                          x=x0, y=top + h / 2, w=COLS * CELL_W + 20, h=h))
        y = top + h + 22
# small nodes around their parent
kids = {}
orphans = {}
for nd in out_nodes:
    if nd['kind'] in ('remark', 'example', 'exercise'):
        par = byid.get(nd['parent'])
        if par is not None and par['chapter'] != nd['chapter']:
            orphans.setdefault((nd['chapter'], nd['sub']), []).append(nd)
            continue
        kids.setdefault(nd['parent'], []).append(nd)
# small items attached to an item of another chapter: top-right corner of their own section band
for (chn, subn), lst in orphans.items():
    band = next((b for b in bands if b['id'] == (subn or '%d.0' % chn)), None)
    if not band:
        continue
    for k, nd in enumerate(lst):
        nd['x'] = band['x'] + band['w'] / 2 - 26 - k * 24
        nd['y'] = band['y'] - band['h'] / 2 + 24
for pid, lst in kids.items():
    p = byid.get(pid)
    if not p or 'x' not in p:
        continue
    for k, nd in enumerate(lst):
        col, row = divmod(k, 5)
        nd['x'] = p['x'] + 104 + col * 22
        nd['y'] = p['y'] - 40 + row * 20
for nd in out_nodes:
    if 'x' not in nd:
        print('!! no position for', nd['id'])
        nd['x'], nd['y'] = 0, -200

# ------------------------------------------------------------------ write
meta = dict(pages=SP['pages'], vle=NOTES_PDF,
            title='Probability and Measure', subtitle='Part II · Michaelmas 2026 · Lecturer: Clément Mouhot')
data = dict(meta=meta, chapters=chapters, nodes=out_nodes, prose=prose_html,
            order=['intro'] + order, index=index, layout=dict(bands=bands, chapters=chap_layout))
os.makedirs(SITE + '/data', exist_ok=True)
with open(SITE + '/data/notes.js', 'w', encoding='utf8') as f:
    f.write('/* generated by build_site.py — do not edit by hand */\nwindow.PM = ')
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
# people: keep only those with a cite or all
for p in people:
    p['cited'] = citations.get(p['id'], [])
# Preserve image/image_page metadata: the People tab uses Wikipedia/Wikimedia portraits.
extras = dict(people=people, citations=citations, prereqs=prereqs, revisions=revisions)
with open(SITE + '/data/extras.js', 'w', encoding='utf8') as f:
    f.write('/* generated by build_site.py — do not edit by hand */\nwindow.PMX = ')
    json.dump(extras, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')

# ------------------------------------------------------------------ report
nfig_new = sum(1 for nd in out_nodes for f in nd['figs'] if f['source'] == 'new')
nfig_notes = sum(1 for nd in out_nodes for f in nd['figs'] if f['source'] == 'notes')
results_without = [nd['id'] for nd in out_nodes if nd['env'] in ('theorem', 'lemma', 'proposition', 'corollary') and not nd['figs'] and not nd['widget']]
defs_without = [nd['id'] for nd in out_nodes if nd['env'] == 'definition' and not nd['figs'] and not nd['widget']]
print('nodes', len(out_nodes), 'edges', sum(len(nd['deps']) for nd in out_nodes))
print('figures: notes', nfig_notes, 'new', nfig_new, '| widgets', sum(1 for nd in out_nodes if nd['widget']))
print('results without picture:', results_without)
print('definitions without picture:', len(defs_without), defs_without)
print('index terms:', len(index), '| people:', len(people), '| citations:', sum(len(v) for v in citations.values()))
# coverage check: every prose block and every proof is used exactly once
used = [pid for nd in out_nodes for pid in nd['lead'] + nd['after']] + [pid for ch in chapters for pid in ch['intro']]
missing = set(prose_ids) - set(used) - empty
dup = set(p for p in used if used.count(p) > 1)
print('prose blocks:', len(prose_ids), 'missing:', sorted(missing), 'duplicated:', sorted(dup))
print('proofs attached:', sum(len(nd['proofs']) for nd in out_nodes))
sz = os.path.getsize(SITE + '/data/notes.js')
print('notes.js size: %.0f KB' % (sz / 1024))
for f, i in issues[:50]:
    print('ISSUE', f, '|', i)
