#!/usr/bin/env python3
"""Stage 3: LaTeX -> HTML (pandoc + MathJax) for every piece of content.
Output: content.json"""
import json, re, subprocess, hashlib, os
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup, NavigableString

U = json.load(open('units.json'))
RAW = open('notes.tex', encoding='utf8').read()
labels = U['labels']

# ------------------------------------------------------------ xcolor -> hex
BASE = {'red': (1, 0, 0), 'green': (0, 1, 0), 'blue': (0, 0, 1), 'black': (0, 0, 0),
        'white': (1, 1, 1), 'orange': (1, .5, 0), 'violet': (.5, 0, .5),
        'purple': (.75, 0, .25), 'gray': (.5, .5, .5), 'cyan': (0, 1, 1),
        'magenta': (1, 0, 1), 'yellow': (1, 1, 0), 'brown': (.75, .5, .25),
        'teal': (0, .5, .5), 'olive': (.5, .5, 0), 'lime': (.75, 1, 0), 'pink': (1, .75, .75)}


def xcolor(spec):
    parts = spec.split('!')
    try:
        col = BASE[parts[0]]
        i = 1
        while i < len(parts):
            p = float(parts[i]) / 100
            other = BASE[parts[i + 1]] if i + 1 < len(parts) else BASE['white']
            col = tuple(p * a + (1 - p) * b for a, b in zip(col, other))
            i += 2
        return '#%02x%02x%02x' % tuple(int(round(255 * c)) for c in col)
    except Exception:
        return {'orbitgreen': '#2e7d32', 'orbitred': '#b3261e'}.get(spec, '#1f4fbf')


# ------------------------------------------------------------ macros
MACROS = [(r'\\R(?![a-zA-Z])', r'\\mathbb{R}'), (r'\\N(?![a-zA-Z])', r'\\mathbb{N}'),
          (r'\\Z(?![a-zA-Z])', r'\\mathbb{Z}'), (r'\\Q(?![a-zA-Z])', r'\\mathbb{Q}'),
          (r'\\C(?![a-zA-Z])', r'\\mathbb{C}'), (r'\\E(?![a-zA-Z])', r'\\mathbb{E}'),
          (r'\\P(?![a-zA-Z])', r'\\mathbb{P}'), (r'\\1(?![0-9])', r'\\mathbf{1}'),
          (r'\\eps(?![a-zA-Z])', r'\\varepsilon'), (r'\\B(?![a-zA-Z])', r'\\mathcal{B}'),
          (r'\\F(?![a-zA-Z])', r'\\mathcal{F}'), (r'\\dd(?![a-zA-Z])', r'\\,\\mathrm{d}'),
          (r'\\Var(?![a-zA-Z])', r'\\operatorname{Var}'), (r'\\Cov(?![a-zA-Z])', r'\\operatorname{Cov}'),
          (r'\\supp(?![a-zA-Z])', r'\\operatorname{supp}'), (r'\\sgn(?![a-zA-Z])', r'\\operatorname{sgn}'),
          (r'\\esssup(?![a-zA-Z])', r'\\operatorname*{ess\\,sup}')]


def expand_macros(s):
    for a, b in MACROS:
        s = re.sub(a, b, s)
    return s


# ------------------------------------------------------------ labels
def item_label_number(lab):
    """Number of the enumerate item carrying \\label{lab}: count the items of the enclosing
    enumerate, ignoring commented-out lines and items of nested lists."""
    i = RAW.find('\\label{%s}' % lab)
    seg = RAW[:i]
    seg = '\n'.join(re.sub(r'(?<!\\)%.*$', '', l) for l in seg.split('\n'))
    depth, count = 0, 0
    for m in reversed(list(re.finditer(r'\\begin\{enumerate\}|\\end\{enumerate\}|\\item\b', seg))):
        t = m.group(0)
        if t.startswith('\\end'):
            depth += 1
        elif t.startswith('\\begin'):
            if depth == 0:
                break
            depth -= 1
        elif depth == 0:
            count += 1
    return str(count)


def resolve_ref(lab):
    if lab in labels:
        v = labels[lab]
        if v['kind'] == 'node':
            return '\\href{#n=%s}{%s}' % (v['ref'], v['ref'])
        if v['kind'] == 'equation':
            return '(%s)' % v['ref']
        if v['kind'] == 'section':
            return '\\href{#c=%s}{%s}' % (v['ref'], v['ref'])
    if lab.startswith('item:'):
        return item_label_number(lab)
    return '??'


# ------------------------------------------------------------ footnotes
def read_group(s, i):
    """s[i]=='{' -> (content, end)"""
    depth = 0
    for j in range(i, len(s)):
        c = s[j]
        if c == '\\':
            continue
        if c == '{' and (j == 0 or s[j - 1] != '\\'):
            depth += 1
        elif c == '}' and (j == 0 or s[j - 1] != '\\'):
            depth -= 1
            if depth == 0:
                return s[i + 1:j], j + 1
    raise ValueError('unbalanced')


BIO = re.compile(r'^\s*(\\label\{[^}]*\})?\s*\\href\{https?://en\.wikipedia\.org/wiki/[^}]*\}\{[^{}]*\}\s*\((?:[^()]|\([^()]*\))*\)\s*;?[^{}\\]*$', re.S)


def process_footnotes(s):
    # \footnotetext[..]{..}: always biographical in these notes -> drop
    out = []
    i = 0
    while True:
        m = re.search(r'\\footnotetext\s*(\[[^\]]*\])?\s*\{|\\footnote\s*\{', s[i:])
        if not m:
            out.append(s[i:])
            break
        st = i + m.start()
        brace = i + m.end() - 1
        content, end = read_group(s, brace)
        out.append(s[i:st])
        if m.group(0).startswith('\\footnotetext'):
            pass
        else:
            if BIO.match(content):
                pass  # biographical footnote -> name becomes a link instead
            else:
                out.append('\\footnote{' + content + '}')
        i = end
    s = ''.join(out)
    s = re.sub(r'\\protect\s*\\footnotemark(\{\})?|\\footnotemark(\[[^\]]*\])?(\{\})?|\\footref\{[^}]*\}', '', s)
    return s


# ------------------------------------------------------------ preprocessing
eq_counter = [0]


def preprocess(s):
    s = s.replace('\x01', '')
    s = process_footnotes(s)
    s = re.sub(r'\\texorpdfstring\{((?:[^{}]|\{[^{}]*\})*)\}\{[^{}]*\}', r'\1', s)
    s = re.sub(r'\\eqref\{([^}]*)\}', lambda m: resolve_ref(m.group(1)), s)
    s = re.sub(r'\\ref\{([^}]*)\}', lambda m: resolve_ref(m.group(1)), s)
    s = re.sub(r'\\textcolor\{([^}]*)\}', lambda m: '\\textcolor{%s}' % xcolor(m.group(1)), s)
    s = re.sub(r'\\color\{([^}]*)\}', lambda m: '\\color{%s}' % xcolor(m.group(1)), s)
    s = re.sub(r'\\FIGMARK\{(\d+)\}', r'\n\nFIGMARKF\1ENDMARK\n\n', s)
    s = re.sub(r'\\NESTEDNODE\{([^}]*)\}', r'\n\nNESTEDNODE\1ENDMARK\n\n', s)
    s = re.sub(r'\\(allowbreak|nobreak|qedhere|protect)\b', '', s)
    s = re.sub(r'\\vspace\*?\{[^}]*\}|\\hspace\*?\{[^}]*\}', ' ', s)
    s = expand_macros(s)
    return s


def number_equations(s):
    def rep(m):
        body = m.group(1)
        eq_counter[0] += 1
        body = re.sub(r'\\label\{[^}]*\}', '', body)
        return '\\[' + body + '\\tag{%d}\\]' % eq_counter[0]
    return re.sub(r'\\begin\{equation\}(.*?)\\end\{equation\}', rep, s, flags=re.S)


# ------------------------------------------------------------ pandoc
CACHE = 'pandoc_cache'
os.makedirs(CACHE, exist_ok=True)


def pandoc(tex):
    h = hashlib.sha1(tex.encode()).hexdigest()
    p = os.path.join(CACHE, h + '.html')
    if os.path.exists(p):
        return open(p).read()
    r = subprocess.run(['pandoc', '-f', 'latex', '-t', 'html', '--mathjax', '--wrap=none'],
                       input=tex, capture_output=True, text=True)
    if r.returncode != 0:
        print('PANDOC ERROR', r.stderr[:300], tex[:200])
        out = '<p class="convert-error">[conversion error]</p>'
    else:
        out = r.stdout
    open(p, 'w').write(out)
    return out


def postprocess(html, key, inline=False):
    soup = BeautifulSoup(html, 'html.parser')
    # unique footnote ids
    for a in soup.find_all('a'):
        href = a.get('href', '')
        if href.startswith('#fn'):
            a['href'] = '#' + key + '-' + href[1:]
        if a.get('id', '').startswith('fnref'):
            a['id'] = key + '-' + a['id']
        if href.startswith('#n='):
            a['class'] = ['xref']
            a['data-node'] = href[3:]
            a['href'] = '#' + href[1:]
        elif href.startswith('#c='):
            a['class'] = ['xref']
            a['data-chapter'] = href[3:]
        elif href.startswith('http'):
            a['target'] = '_blank'
            a['rel'] = 'noopener'
    for li in soup.find_all('li'):
        if li.get('id', '').startswith('fn'):
            li['id'] = key + '-' + li['id']
    for aside in soup.find_all('aside'):
        aside['id'] = key + '-footnotes'
    # placeholders
    for p in soup.find_all(['p', 'span']):
        t = p.get_text()
        m = re.fullmatch(r'\s*FIGMARK(F\d+)ENDMARK\s*', t)
        if m and p.name == 'p':
            new = soup.new_tag('button', attrs={'class': 'figchip', 'data-fig': m.group(1), 'type': 'button'})
            new.string = 'Figure — open in “Visual intuition”'
            p.replace_with(new)
            continue
        m = re.fullmatch(r'\s*NESTEDNODE([\d.]+)ENDMARK\s*', t)
        if m and p.name == 'p':
            new = soup.new_tag('div', attrs={'class': 'nested', 'data-node': m.group(1)})
            p.replace_with(new)
    out = str(soup)
    out = re.sub(r'FIGMARK(F\d+)ENDMARK', r'<button class="figchip" data-fig="\1" type="button">Figure — open in “Visual intuition”</button>', out)
    if inline:
        out = re.sub(r'^\s*<p>(.*)</p>\s*$', r'\1', out, flags=re.S)
    return out.strip()


def convert(key, tex, inline=False, equations=True):
    t = preprocess(tex)
    if equations:
        t = number_equations(t)
    return postprocess(pandoc(t), key, inline)


# ------------------------------------------------------------ jobs (keep reading order for equation numbers)
jobs = []   # (key, tex, inline)
nodes = U['nodes']
units = U['units']
prose = U['prose']
order_items = []
# reconstruct global reading order using line numbers
for pb in prose:
    order_items.append((pb['line'], 'prose', pb['id'], pb['tex']))
for n in nodes:
    order_items.append((n['line'], 'stmt', n['id'], n['statement']))
    for k, p in enumerate(units[n['id']]['proofs']):
        order_items.append((p['line'], 'proof', '%s#%d' % (n['id'], k), p['tex']))
order_items.sort(key=lambda x: (x[0], x[1] != 'prose'))
# equations are numbered in reading order: number them sequentially now
texs = {}
for line, kind, key, tex in order_items:
    texs[(kind, key)] = number_equations(preprocess(tex))

def run(item):
    (kind, key), t = item
    return (kind, key), postprocess(pandoc(t), re.sub(r'[^A-Za-z0-9]', '_', kind + key))

with ThreadPoolExecutor(12) as ex:
    results = dict(ex.map(run, texs.items()))

def inline(key, tex):
    return postprocess(pandoc(preprocess(tex)), key, inline=True)

content = dict(nodes={}, prose={}, chapters=[], figures={})
for n in nodes:
    nid = n['id']
    c = dict(statement=results[('stmt', nid)], proofs=[])
    c['name'] = inline('name' + nid, n['name']) if n.get('name') else ''
    for k, p in enumerate(units[nid]['proofs']):
        title = 'Proof'
        if p.get('opt'):
            title = inline('pt%s%d' % (nid, k), p['opt'])
        c['proofs'].append(dict(title=title, html=results[('proof', '%s#%d' % (nid, k))]))
    content['nodes'][nid] = c
for pb in prose:
    content['prose'][pb['id']] = results[('prose', pb['id'])]
for ch in U['chapters']:
    cc = dict(num=ch['num'], title=inline('ch%d' % ch['num'], ch['title']) if ch['num'] else 'Introduction',
              page=ch.get('page'), subsections=[])
    if ch['num'] == 0:
        cc['parts'] = ch.get('parts', [])
    for s in ch['subsections']:
        cc['subsections'].append(dict(num=s.get('num'), title=inline('s%s' % s.get('num'), s['title']), page=s.get('page')))
    content['chapters'].append(cc)
for f in U['figures']:
    content['figures'][f['id']] = dict(caption=inline('cap' + f['id'], f['caption']) if f.get('caption') else '')
json.dump(content, open('content.json', 'w'), ensure_ascii=False, indent=1)
print('equations numbered:', len(re.findall(r'\\tag\{', json.dumps(content))))
errs = [k for k, v in content['nodes'].items() if 'convert-error' in json.dumps(v)]
print('errors:', errs)
