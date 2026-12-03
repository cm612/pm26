#!/usr/bin/env python3
"""Exact PDF pages of every numbered item, chapter and of the introduction.

Recompiles notes.tex with layout-neutral markers (each marker is a \\write inside a box, or an
\\immediate\\write that typesets nothing), checks that the marked PDF has the same words on the same
lines of every page as notes.pdf, and reads off where things end:
  - the end of each item when it ends in a paragraph,
  - the 'Proof.' label and the QED box of every proof,
  - the end of every \\[...\\] display and of every list and minipage
    (an item that does not end in a paragraph ends with its last marked construct).
A proof separated from its statement by another numbered item is reported separately.

Output: item_spans.json = {pages, items: {id: {start, end, proofPages}}, chapters: {num: {start, end}}}
Run from the build folder (needs pdflatex, PyMuPDF, units.json, nodes.json, notes.tex, notes.pdf)."""
import json, os, re, subprocess, sys
import fitz

WORK = 'recompile'
ENVS = ['definition', 'theorem', 'lemma', 'proposition', 'corollary', 'example', 'exercise', 'remark']

HOOKS = r"""\usepackage{etoolbox}
\makeatletter
\newwrite\pm@out
\immediate\openout\pm@out=\jobname.pmk
\newcounter{pm@k}\newcounter{pm@l}
\gdef\pm@cur{none}
\newcommand{\pm@mark}[1]{\global\advance\c@pm@k\@ne\pdfsavepos\edef\pm@tmp{\noexpand\write\pm@out{\the\c@pm@k\space #1 \noexpand\thepage\space\noexpand\the\noexpand\pdflastypos}}\pm@tmp}
\newcommand{\pm@xmark}[1]{\pdfsavepos\edef\pm@tmp{\noexpand\write\pm@out{X #1 \pm@cur\space\noexpand\thepage\space\noexpand\the\noexpand\pdflastypos}}\pm@tmp}
\newcommand{\pm@endskip}[1]{\global\advance\c@pm@k\@ne\immediate\write\pm@out{\the\c@pm@k\space end-#1 unmarked}}
\let\pm@qedsymbol\qedsymbol
\renewcommand{\qedsymbol}{\pm@mark{qed}\pm@qedsymbol}
\@for\pm@e:=definition,theorem,lemma,proposition,corollary,example,exercise,remark\do{%
  \edef\pm@do{\noexpand\AtEndEnvironment{\pm@e}{\noexpand\ifhmode\noexpand\ifnum\noexpand\lastnodetype=-1 \noexpand\pm@endskip{\pm@e}\noexpand\else\noexpand\unskip\noexpand\hbox{\noexpand\pm@mark{end-\pm@e}}\noexpand\fi\noexpand\else\noexpand\pm@endskip{\pm@e}\noexpand\fi}}\pm@do}
\newcommand{\pm@lmark}[1]{\global\advance\c@pm@l\@ne\ifhmode\ifnum\lastnodetype=-1 \pm@lskip{#1}\else\unskip\hbox{\pm@xmark{#1-\the\c@pm@l}}\fi\else\pm@lskip{#1}\fi}
\newcommand{\pm@lskip}[1]{\immediate\write\pm@out{X #1-\the\c@pm@l\space unmarked}}
\AtEndEnvironment{enumerate}{\pm@lmark{listend}}
\AtEndEnvironment{itemize}{\pm@lmark{listend}}
\AtEndEnvironment{minipage}{\pm@lmark{minipageend}}
\AtEndEnvironment{equation*}{\hbox{\pm@xmark{dispend}}}
\AtEndEnvironment{equation}{\hbox{\pm@xmark{dispend}}}
\expandafter\patchcmd\csname\string\proof\endcsname{\itshape #1}{\itshape\pm@xmark{proofbegin}#1}{}{\errmessage{pdf_spans: cannot patch the proof environment}}
\makeatother
\begin{document}"""


def compile_marked():
    os.makedirs(WORK, exist_ok=True)
    tex = open('notes.tex', encoding='utf8').read()
    assert tex.count('\\begin{document}') == 1
    open(os.path.join(WORK, 'marked.tex'), 'w', encoding='utf8').write(tex.replace('\\begin{document}', HOOKS, 1))
    for _ in range(3):
        subprocess.run(['pdflatex', '-interaction=nonstopmode', '-halt-on-error', 'marked.tex'], cwd=WORK,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    a, b = fitz.open(os.path.join(WORK, 'marked.pdf')), fitz.open('notes.pdf')
    assert len(a) == len(b), 'page count differs from notes.pdf'
    for i in range(len(b)):
        wa = sorted((w[4], round(w[3], 1)) for w in a[i].get_text('words'))
        wb = sorted((w[4], round(w[3], 1)) for w in b[i].get_text('words'))
        assert wa == wb, 'page %d of the marked compile differs from notes.pdf' % (i + 1)
    return len(b)


def body_of(tex):
    body = tex[tex.index('\\begin{document}'):tex.index('\\end{document}')]
    return '\n'.join(re.sub(r'(?<!\\)%.*$', '', l) for l in body.split('\n'))


def spans():
    U = json.load(open('units.json'))
    N = json.load(open('nodes.json'))
    nodes = U['nodes']
    body = body_of(open('notes.tex', encoding='utf8').read())
    main, X = {}, []
    for line in open(os.path.join(WORK, 'marked.pmk')):
        p = line.split()
        if p[0] == 'X':
            X.append(p[1:])
        else:
            main[int(p[0])] = p[1:]
    seq = [main[k] for k in sorted(main)]
    pb = [int(x[2]) for x in X if x[0] == 'proofbegin']
    disp = [int(x[2]) for x in X if x[0] == 'dispend']
    lm = {}
    for x in X:
        if x[0].startswith(('listend-', 'minipageend-')):
            lm[int(x[0].split('-')[1])] = None if x[1] == 'unmarked' else int(x[2])
    pat = re.compile(r'\\(begin|end)\{(' + '|'.join(ENVS + ['proof']) + r')\}|\\end\{(enumerate|itemize|minipage)\}'
                     r'|(?<!\\)\\\]|\\end\{equation\*?\}|\\end\{(align\*?|gather\*?|multline\*?|alignat\*?|flalign\*?)\}')
    stack, node_k, proof_k, end_k, n_disp, n_l = [], 0, 0, 0, 0, 0
    stmt_end, proofs, unsure = {}, {}, []

    def touch(page, what):
        for fr in stack:
            if page is None and fr['last'] is not None:
                fr['last'] = (fr['last'][0], what)
            else:
                fr['last'] = (page, what)

    for m in pat.finditer(body):
        if m.group(0) in ('\\]', '\\end{equation*}', '\\end{equation}'):
            touch(disp[n_disp], 'display'); n_disp += 1; continue
        if m.group(3):
            n_l += 1; touch(lm[n_l], m.group(3)); continue
        if m.group(4):
            touch(None, m.group(4)); continue
        be, e = m.group(1), m.group(2)
        if be == 'begin':
            fr = dict(kind='proof' if e == 'proof' else 'node', ref=(proof_k if e == 'proof' else nodes[node_k]['id']), last=None)
            proof_k += e == 'proof'
            node_k += e != 'proof'
            stack.append(fr)
            continue
        fr = stack.pop()
        mk = seq[end_k]; end_k += 1
        if fr['kind'] == 'proof':
            assert mk[0] == 'qed'
            proofs[fr['ref']] = [pb[fr['ref']], int(mk[1])]
            touch(int(mk[1]), 'proof')
        else:
            assert mk[0] == 'end-' + e, (mk, e)
            if mk[1] != 'unmarked':
                stmt_end[fr['ref']] = int(mk[1])
            else:
                stmt_end[fr['ref']] = fr['last'][0] if fr['last'] else None
                if not fr['last'] or fr['last'][1] not in ('display', 'enumerate', 'itemize', 'minipage'):
                    unsure.append((fr['ref'], fr['last']))
            touch(stmt_end[fr['ref']], 'item')
    assert n_disp == len(disp) and n_l == len(lm) and proof_k == len(pb) == len(proofs) and end_k == len(seq)
    # proofs in reading order -> owning item; a proof is 'deferred' if another numbered item lies in between
    own = sorted((p['line'], nid) for nid, u in U['units'].items() for p in u['proofs'])
    node_line = {b['id']: b['line'] for b in N['blocks'] if b['type'] == 'node'}
    items = {}
    for n in nodes:
        items[n['id']] = dict(start=n['page'], end=stmt_end[n['id']], proofPages=[])
    for k, (line, nid) in enumerate(own):
        deferred = any(node_line[nid] < l < line for l in node_line.values())
        if deferred:
            items[nid]['proofPages'].append(proofs[k])
        else:
            items[nid]['end'] = max(items[nid]['end'], proofs[k][1])
    return items, unsure


def chapter_spans(npages):
    """A chapter ends on the page where the next one starts, unless the next heading opens its page."""
    U = json.load(open('units.json'))
    doc = fitz.open('notes.pdf')
    starts = {c['num']: c['page'] for c in U['chapters']}
    nums = sorted(starts)
    out = {}
    for i, num in enumerate(nums):
        if i + 1 == len(nums):
            out[num] = dict(start=starts[num], end=npages)
            continue
        nxt = nums[i + 1]
        p = doc[starts[nxt] - 1]
        # does the next chapter's heading open its page, i.e. is there no body text above it?
        lines = [(l['bbox'][1], ''.join(s['text'] for s in l['spans']).strip(),
                  max((s['size'] for s in l['spans'] if s['text'].strip()), default=0))
                 for b in p.get_text('dict')['blocks'] for l in b.get('lines', [])]
        head_h = 60   # running head
        y_h = min(y for y, t, sz in lines if t == str(nxt) and sz > 14 and y > head_h)
        opens = not any(t for y, t, sz in lines if head_h < y < y_h - 8)
        out[num] = dict(start=starts[num], end=starts[nxt] - 1 if opens else starts[nxt])
    return out


if __name__ == '__main__':
    npages = compile_marked()
    items, unsure = spans()
    if unsure:
        print('!! items whose end could not be located exactly:', unsure)
    chapters = chapter_spans(npages)
    json.dump(dict(pages=npages, items=items, chapters={str(k): v for k, v in chapters.items()}),
              open('item_spans.json', 'w'), indent=1)
    print('pages:', npages, '| items:', len(items), '| chapters:', chapters)
