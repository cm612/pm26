#!/usr/bin/env python3
"""Stage 1: segment the LaTeX notes into chapters, subsections, numbered
environments (nodes), proofs, prose blocks and figures.

Output: nodes.json  (structure + raw TeX of every piece, in reading order)
"""
import json, re, sys

SRC = 'notes.tex'
THMS = ['definition', 'theorem', 'lemma', 'proposition', 'corollary',
        'example', 'exercise', 'remark']
NAME = {'definition': 'Definition', 'theorem': 'Theorem', 'lemma': 'Lemma',
        'proposition': 'Proposition', 'corollary': 'Corollary',
        'example': 'Example', 'exercise': 'Exercise', 'remark': 'Remark'}


def strip_comments(text):
    out = []
    for line in text.split('\n'):
        # remove % comments not preceded by a backslash
        m = re.search(r'(?<!\\)%', line)
        if m:
            line = line[:m.start()]
            out.append(line)
            out.append('\x00')  # marks a removed comment (keeps line count)
        else:
            out.append(line)
    # join; a comment-terminated line glues to the next one in TeX
    res = []
    i = 0
    while i < len(out):
        if i + 1 < len(out) and out[i + 1] == '\x00':
            res.append(out[i] + '\x01')  # \x01 = "line ended in comment"
            i += 2
        else:
            res.append(out[i])
            i += 1
    return '\n'.join(res)


def match_brace(s, i, open_='{', close='}'):
    """s[i] == open_. return index after the matching close."""
    assert s[i] == open_, (s[i:i + 30])
    depth = 0
    j = i
    while j < len(s):
        c = s[j]
        if c == '\\':
            j += 2
            continue
        if c == open_:
            depth += 1
        elif c == close:
            depth -= 1
            if depth == 0:
                return j + 1
        elif open_ == '[' and c == '{':
            j = match_brace(s, j) - 1
        j += 1
    raise ValueError('unbalanced at %d' % i)


def read_opt(s, i):
    """If s[i:] starts (after spaces) with [..], return (content, newpos)."""
    j = i
    while j < len(s) and s[j] in ' \t':
        j += 1
    if j < len(s) and s[j] == '[':
        k = match_brace(s, j, '[', ']')
        return s[j + 1:k - 1], k
    return None, i


def read_arg(s, i):
    j = i
    while j < len(s) and s[j] in ' \t\n':
        j += 1
    if s[j] != '{':
        raise ValueError('expected { at %d: %r' % (j, s[j:j + 40]))
    k = match_brace(s, j)
    return s[j + 1:k - 1], k


def find_env_end(s, env, start):
    """start: index just after \\begin{env}. Returns (body_end, after_end)."""
    pat = re.compile(r'\\(begin|end)\{' + re.escape(env) + r'\}')
    depth = 1
    for m in pat.finditer(s, start):
        if m.group(1) == 'begin':
            depth += 1
        else:
            depth -= 1
            if depth == 0:
                return m.start(), m.end()
    raise ValueError('no end for ' + env)


def main():
    raw = open(SRC, encoding='utf8').read()
    b = raw.index('\\begin{document}') + len('\\begin{document}')
    e = raw.index('\\end{document}')
    line_offset = raw[:b].count('\n')
    body = raw[b:e]
    # keep a version with comments stripped but same line structure for line numbers
    clean = strip_comments(body)

    def lineno(pos):
        return line_offset + clean[:pos].count('\n') + 1

    tok = re.compile(r'\\(section|subsection)(\*?)|\\begin\{(' +
                     '|'.join(THMS + ['proof']) + r')\}')
    pos = 0
    items = []   # ordered: heading / env / proof / prose
    while True:
        m = tok.search(clean, pos)
        if not m:
            items.append(('prose', clean[pos:], pos))
            break
        if m.start() > pos:
            items.append(('prose', clean[pos:m.start()], pos))
        if m.group(1):
            kind = m.group(1)
            star = m.group(2) == '*'
            short, j = read_opt(clean, m.end())
            title, j = read_arg(clean, j)
            # swallow an immediately following \footnotetext{...} (mathematician bios)
            extra = ''
            mm = re.match(r'\s*\\footnotetext', clean[j:])
            if mm:
                k = j + mm.end()
                _, k = read_opt(clean, k)
                ft, k = read_arg(clean, k)
                extra = ft
                j = k
            mm = re.match(r'\s*\\label\{([^}]*)\}', clean[j:])
            label = None
            if mm:
                label = mm.group(1)
                j += mm.end()
            items.append(('heading', dict(level=kind, star=star, title=title,
                                          short=short, label=label,
                                          footnote=extra), m.start()))
            pos = j
        else:
            env = m.group(3)
            opt, j = read_opt(clean, m.end())
            body_end, after = find_env_end(clean, env, j)
            items.append(('env', dict(env=env, opt=opt,
                                      body=clean[j:body_end],
                                      line=lineno(m.start()),
                                      end_line=lineno(after)), m.start()))
            pos = after

    # walk items, assign numbering and structure
    chapters = []
    chap = None
    sub = None
    sec_counter = 0
    thm_counter = 0
    sub_counter = 0
    nodes = []
    blocks = []  # reading order: {'type': 'prose'|'node'|'proof'|'heading', ...}
    labels = {}
    for kind, data, p in items:
        if kind == 'heading':
            if data['level'] == 'section':
                if data['star']:
                    chap = dict(num=0 if not chapters or chapters[-1]['num'] == 0 else None,
                                title=data['title'], star=True)
                    # starred sections at the start = introduction (chapter 0)
                    if chapters and chapters[-1]['num'] == 0:
                        chap = chapters[-1]
                        chap['parts'].append(data['title'])
                    else:
                        chap = dict(num=0, title='Introduction', parts=[data['title']],
                                    subsections=[], line=lineno(p))
                        chapters.append(chap)
                    sub = None
                    blocks.append(dict(type='heading', level='part', title=data['title'],
                                       chapter=0, line=lineno(p)))
                    continue
                sec_counter += 1
                thm_counter = 0
                sub_counter = 0
                chap = dict(num=sec_counter, title=data['title'], short=data['short'],
                            subsections=[], line=lineno(p), label=data['label'])
                chapters.append(chap)
                sub = None
                if data['label']:
                    labels[data['label']] = dict(kind='section', ref=str(sec_counter))
                blocks.append(dict(type='heading', level='chapter', chapter=sec_counter,
                                   title=data['title'], line=lineno(p)))
            else:
                if data['star']:
                    sub = dict(num=None, title=data['title'], line=lineno(p), star=True)
                else:
                    sub_counter += 1
                    sub = dict(num='%d.%d' % (sec_counter, sub_counter),
                               title=data['title'], short=data['short'], line=lineno(p))
                chap['subsections'].append(sub)
                blocks.append(dict(type='heading', level='subsection', chapter=chap['num'],
                                   sub=sub['num'], title=data['title'], line=lineno(p),
                                   footnote=data['footnote']))
        elif kind == 'prose':
            if data.strip():
                blocks.append(dict(type='prose', tex=data, chapter=chap['num'] if chap else 0,
                                   sub=sub['num'] if sub else None, line=lineno(p)))
        else:
            env = data['env']
            if env == 'proof':
                blocks.append(dict(type='proof', tex=data['body'], opt=data['opt'],
                                   chapter=chap['num'], sub=sub['num'] if sub else None,
                                   line=data['line'], end_line=data['end_line']))
                continue
            thm_counter += 1
            num = '%d.%d' % (sec_counter, thm_counter)
            body = data['body']
            # nested theorem-like environments (e.g. a theorem stated inside a remark)
            nested = []
            nest_pat = re.compile(r'\\begin\{(' + '|'.join(THMS) + r')\}')
            while True:
                mm = nest_pat.search(body)
                if not mm:
                    break
                nenv = mm.group(1)
                nopt, j2 = read_opt(body, mm.end())
                nbe, naft = find_env_end(body, nenv, j2)
                nested.append((nenv, nopt, body[j2:nbe]))
                body = body[:mm.start()] + '\\NESTEDNODE{%d}' % len(nested) + body[naft:]
            def make_node(num, env, opt, body, parent=None):
                # pull a \footnotetext right at the start (bio of a name in the optional arg)
                fts = []
                while True:
                    mm = re.match(r'\s*\\footnotetext', body)
                    if not mm:
                        break
                    k = mm.end()
                    _, k = read_opt(body, k)
                    ft, k = read_arg(body, k)
                    fts.append(ft)
                    body = body[k:]
                labs = re.findall(r'\\label\{([^}]*)\}', body)
                for lab in labs:
                    if lab.startswith('item:'):
                        continue
                    labels[lab] = dict(kind='node', ref=num)
                node = dict(id=num, num=num, env=env, label=NAME[env], name=opt,
                            chapter=chap['num'], sub=sub['num'] if sub else None,
                            sub_title=sub['title'] if sub else None,
                            statement=body, bios=fts, labels=labs,
                            line=data['line'], end_line=data['end_line'],
                            nested_in=parent)
                nodes.append(node)
                blocks.append(dict(type='node', id=num, chapter=chap['num'],
                                   sub=sub['num'] if sub else None, line=data['line'],
                                   nested_in=parent))
                return node
            parent_num = num
            nested_nums = []
            for (nenv, nopt, nbody) in nested:
                thm_counter += 1
                nested_nums.append('%d.%d' % (sec_counter, thm_counter))
            for k, nn in enumerate(nested_nums):
                body = body.replace('\\NESTEDNODE{%d}' % (k + 1), '\\NESTEDNODE{%s}' % nn)
            make_node(parent_num, env, data['opt'], body)
            for (nenv, nopt, nbody), nn in zip(nested, nested_nums):
                make_node(nn, nenv, nopt, nbody, parent=parent_num)

    # equation labels: global equation counter in order of appearance
    eqn = 0
    for m in re.finditer(r'\\begin\{equation\}(.*?)\\end\{equation\}', clean, re.S):
        eqn += 1
        mm = re.search(r'\\label\{([^}]*)\}', m.group(1))
        if mm:
            labels[mm.group(1)] = dict(kind='equation', ref=str(eqn))

    json.dump(dict(chapters=chapters, nodes=nodes, blocks=blocks, labels=labels),
              open('nodes.json', 'w'), ensure_ascii=False, indent=1)
    from collections import Counter
    print('chapters', [(c['num'], c['title'], len(c['subsections'])) for c in chapters])
    print('nodes', len(nodes), Counter(n['env'] for n in nodes))
    print('blocks', Counter(b['type'] for b in blocks))
    print('labels', len(labels))


if __name__ == '__main__':
    main()
