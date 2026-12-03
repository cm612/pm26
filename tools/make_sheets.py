#!/usr/bin/env python3
"""Example sheets 2026-27 (Michaelmas 2026, C. Mouhot) mapped to the notes.
Writes the 'example_sheets' block of agents/revisions.json (exam data kept)."""
import json, re, sys

COURSE = 'https://www.dpmms.cam.ac.uk/study/II/Probability%2BMeasure/'
SHEET_URLS = {1: COURSE, 2: COURSE, 3: COURSE, 4: COURSE}   # replaced below if direct links are known
if len(sys.argv) > 1:
    SHEET_URLS.update({int(k): v for k, v in json.loads(sys.argv[1]).items()})

# (question, topic, chapters (main first), items, extra sections, starred note)
S = {
1: [
 ('1.1', 'Intersections and unions of σ-algebras', [1], ['1.1', '1.7', '1.8'], [], ''),
 ('1.2', 'Three generating families of the Borel σ-algebra of ℝ', [1], ['1.22', '1.7', '1.24'], [], ''),
 ('1.3', 'Consequences of countable additivity on a ring', [1], ['1.14', '1.13', '1.9'], [], ''),
 ('1.4', 'A π-system that is a d-system is a σ-algebra', [1], ['1.17', '1.16', '1.18'], [], ''),
 ('1.5', 'Countable additivity via continuity at ∅', [1], ['1.13', '1.15', '1.24'], [], ''),
 ('1.6', 'Measures of \\(\\liminf\\) and \\(\\limsup\\) of sets', [1], ['1.36', '1.4', '1.14'], [], ''),
 ('1.7', 'Independent events and their σ-algebras', [1], ['1.33', '1.34', '1.35'], [], ''),
 ('1.8', 'Borel sets approximated by finite unions of intervals', [1], ['1.24', '1.18', '1.10', '1.23'], [], ''),
 ('1.9', 'Completion of a measure; \\(\\mu^*\\)-measurable sets', [1], ['1.27', '1.15', '1.20'], [], ''),
 ('2.1', 'Operations preserving measurability; the convergence set', [2], ['2.2', '2.20', '2.1'], [], ''),
 ('2.2', 'The image measure is a measure', [2], ['2.6', '2.5'], [], ''),
 ('2.3', 'Independence from the joint distribution function', [2, 1], ['2.14', '2.13', '1.35'], [], ''),
 ('2.4', 'Zero mean, yet averages tend to −1 almost surely', [1, 2], ['1.37', '2.18', '2.19'], [], ''),
 ('2.5', 'Zeta law: Euler product, square-free numbers, gcd', [1, 2], ['1.33', '1.34', '1.4', '2.12'], [], ''),
 ('2.6', 'Independent \\(N(0,1)\\) variables: \\(\\limsup_n X_n/\\sqrt{2\\log n} = 1\\) a.s.', [1, 2], ['1.37', '1.38', '2.27'], [], ''),
 ('2.7', 'Cantor set and Cantor distribution function', [2, 1], ['2.9', '2.12', '1.25'], [], ''),
 ('Records', 'Records of i.i.d. uniforms (additional exercise)', [1, 2], ['1.38', '1.33', '2.17'], [], ''),
],
2: [
 ('3.1', 'The integral of a simple function is well defined', [3], ['3.1'], [], ''),
 ('3.2', 'Bounded continuous functions determine a finite measure', [3, 6], ['6.1', '3.4', '1.19'], [], ''),
 ('3.3', 'Vanishing integrals on a π-system force \\(f = 0\\) a.e.', [3, 1], ['3.9', '3.11', '1.18'], [], ''),
 ('3.4', '\\(\\mathbb{E}X = \\sum_{n\\ge 1}\\mathbb{P}(X \\ge n)\\) for integer \\(X \\ge 0\\); averages when \\(\\mathbb{E}|Y_1| = \\infty\\)', [3, 1, 7], ['3.5', '1.38', '7.18'], [], ''),
 ('3.5', 'Integrability of \\(x^{-\\alpha}\\) near \\(0\\) and near \\(\\infty\\)', [3], ['3.4', '3.15', '3.3'], [], ''),
 ('3.6', '\\(\\sin x / x\\): improper integral but not Lebesgue integrable', [3], ['3.3', '3.13'], [], ''),
 ('3.7', 'Two limits by dominated convergence', [3], ['3.11', '3.15'], [], ''),
 ('3.8', 'Integration by parts on ℝ', [3], ['3.11', '3.15'], [], ''),
 ('3.9', 'Integrating against an image measure', [3, 2], ['3.16', '2.5', '3.4'], [], ''),
 ('3.10', 'Moments from the moment generating function', [3], ['3.14', '3.11', '3.5'], [], ''),
 ('3.11', 'Independence ⇔ the joint density factorises', [3], ['3.28', '3.17', '3.9', '3.26'], [], ''),
 ('3.12', 'Polar integration in \\(\\mathbb{R}^2\\) and the Gaussian integral', [3], ['3.26', '3.23', '2.4', '3.17'], [], ''),
 ('3.13', 'Rejection sampling', [3, 2], ['3.16', '3.28', '3.26', '2.13'], [], ''),
],
3: [
 ('4.1', 'Scheffé: a.e. plus norm convergence gives \\(L^1\\) convergence', [3, 4], ['3.10', '4.1'], [], ''),
 ('4.2', 'Tail formula for \\(\\mathbb{E}|X|^p\\); tail decay and moments', [4, 3], ['4.2', '3.26', '4.1'], [], ''),
 ('4.3', 'A short proof of the Cauchy–Schwarz inequality', [4], ['4.6', '4.13'], [], ''),
 ('4.4', 'Products of independent integrable variables', [3], ['3.28', '3.4', '3.8'], [], ''),
 ('4.5', 'Step and continuous functions are dense in \\(L^p(\\mathbb{R})\\)', [4, 5], ['4.11', '4.10', '1.24', '5.11'], [], ''),
 ('4.6', 'Maxima of identically distributed \\(L^2\\) variables', [4, 2, 3], ['4.2', '3.11', '2.19'], [], ''),
 ('5.1', 'Projections onto an increasing sequence of closed subspaces', [4], ['4.15', '4.13', '4.10'], [], ''),
 ('5.2', 'Covariance matrices are non-negative definite', [4, 6], ['4.16', '6.5', '6.6'], [], ''),
 ('6.1', 'Uniformly integrable, a.s. convergent, yet \\(\\mathbb{E}\\sup_n|X_n| = \\infty\\)', [4], ['4.22', '4.26', '4.24', '3.11'], [], ''),
 ('6.2', '\\(\\mathbb{E}\\max_{k\\le n}|X_k| = o(\\sqrt{n})\\) for identically distributed \\(L^2\\) variables', [4], ['4.23', '4.26', '4.22'], [], ''),
 ('7.1', 'Complex-valued integrals: invariance and \\(\\left|\\int f\\right| \\le \\int |f|\\)', [5, 1], ['5.1', '1.26', '2.5'], [], ''),
 ('7.2', 'The transform of a finite measure is bounded and continuous', [5, 3], ['5.6', '3.11'], [], ''),
 ('7.3', 'Which laws have an integrable characteristic function', [5, 6], ['5.6', '5.9', '5.3', '6.4'], [], ''),
 ('7.4', 'Moments and derivatives of \\(\\hat\\mu\\) at \\(0\\)', [5, 3], ['5.6', '3.14'], [], ''),
 ('7.5', 'Mollification: \\(f * \\psi\\) is smooth with compact support', [5, 3], ['5.8', '3.14'], [], ''),
 ('7.6', 'Riemann–Lebesgue lemma; the transform of \\(L^1\\) is not all of \\(C_0\\)', [5, 4], ['5.2', '5.1', '4.11'], [], 'part (iii) starred'),
 ('7.7', '\\(L^2\\)-derivatives and a Sobolev inequality', [5], ['5.5', '5.3', '5.12'], [], ''),
],
4: [
 ('7.8', 'Weak convergence ⇔ convergence in distribution', [6, 2], ['6.3', '6.2', '2.21', '2.26'], [], ''),
 ('7.9', 'Smooth compactly supported test functions suffice', [6], ['6.3', '6.2'], [], ''),
 ('8.1', 'Standardising a Gaussian vector; Gaussian regression', [6, 4], ['6.6', '6.5', '4.16', '4.15'], [], ''),
 ('8.2', 'Sample mean and sample variance of Gaussians', [6], ['6.6', '6.5', '6.4'], [], ''),
 ('9.1', 'The invariant σ-algebra and invariant functions', [7], ['7.5', '7.4'], [], ''),
 ('9.2', 'Under an ergodic map, invariant functions are a.e. constant', [7], ['7.7', '7.6'], [], ''),
 ('9.3', 'The doubling map: measure preserving and ergodic', [7, 2], ['7.8', '7.3', '7.9', '2.29', '2.15', '7.11'], [], ''),
 ('9.4', 'Circle rotations: ergodic exactly when \\(a\\) is irrational', [7, 5], ['7.8', '7.6', '7.11', '5.1'], [], ''),
 ('9.5', 'Ergodic theorems for stationary sequences', [7], ['7.9', '7.10', '7.13', '7.15'], [], ''),
 ('10.1', 'Strong law for products of neighbouring terms', [6], ['6.8'], [], ''),
 ('10.2', 'Cauchy law: characteristic function, averages stay Cauchy', [5, 7], ['5.3', '5.6', '7.18', '7.19'], [], ''),
 ('10.3', 'The Laplace transform determines a bounded continuous \\(f\\)', [3, 6], ['3.14', '5.8', '6.8', '4.20'], [], ''),
 ('10.4', 'Uniform law on the sphere and Gaussian limits', [6], ['6.5', '6.6', '6.8', '6.2', '6.11'], [], ''),
]}

TOPIC_FIX = {}

def main():
    js = open(SITE_DATA).read()
    d = json.loads(js[js.index('=') + 1:].rstrip().rstrip(';'))
    by = {n['id']: n for n in d['nodes']}
    sheets = []
    for k in (1, 2, 3, 4):
        qs = []
        for (q, topic, chs, nodes, extra, star) in S[k]:
            for nid in nodes:
                assert nid in by, (k, q, nid)
            secs = []
            for nid in nodes:
                if by[nid]['chapter'] not in chs:
                    continue
                sub = by[nid]['sub'] or str(by[nid]['chapter'])
                if sub not in secs:
                    secs.append(sub)
            for c in chs:   # every listed chapter is exercised by at least one listed item
                assert any(by[nid]['chapter'] == c for nid in nodes), (k, q, c)
            allch = list(chs)
            assert len(re.findall(r'\w+', re.sub(r'\\\(.*?\\\)', 'M', topic))) <= 12, topic
            qs.append(dict(q=q, topic=topic, chapters=allch, primary_chapter=chs[0], sections=secs,
                           nodes=nodes, starred=bool(star), star_note=star))
        sheets.append(dict(sheet=k, title='Example Sheet %d' % k, url=SHEET_URLS[k], questions=qs))
    R = json.load(open('agents/revisions.json'))
    R['example_sheets'] = dict(
        source=COURSE, year='2026–27 (Michaelmas 2026)', lecturer='Clément Mouhot',
        note='Question numbers as printed on the sheets (e.g. Sheet 3 has questions 4.1–7.7). '
             'They match the cross-references in the notes (Example Sheet 3, Exercise 7.6; Sheet 4, Exercises 7.8–7.9, …).',
        sheets=sheets)
    R['notes'] = re.sub(r'EXAMPLE SHEETS\..*?(?=TRIPOS|$)', '', R.get('notes', ''), flags=re.S).strip()
    json.dump(R, open('agents/revisions.json', 'w'), ensure_ascii=False, indent=1)
    from collections import Counter
    cnt = Counter(c for sh in sheets for q in sh['questions'] for c in q['chapters'])
    main = Counter(q['primary_chapter'] for sh in sheets for q in sh['questions'])
    print('questions:', sum(len(sh['questions']) for sh in sheets), '| per chapter (any):', dict(sorted(cnt.items())),
          '| main:', dict(sorted(main.items())))


SITE_DATA = '/home/claude/pm26/data/notes.js'
if __name__ == '__main__':
    main()
