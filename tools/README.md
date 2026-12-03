# Regenerating the interactive notes

The page is generated from the LaTeX source of the notes. To rebuild after editing the notes, put `notes.tex` and `notes.pdf` (the compiled notes) in a working folder together with these scripts, then run, in order:

```bash
pip install pymupdf beautifulsoup4        # plus pandoc, pdflatex (TeX Live with TikZ), poppler-utils
python3 parse.py           # split the notes into chapters, numbered items, proofs, prose blocks
python3 assemble.py        # attach prose/proofs/figures to items, read PDF pages from hyperref anchors
python3 figs.py            # compile every TikZ picture standalone -> SVG
python3 convert.py         # LaTeX -> HTML (pandoc, MathJax-ready), cross-references, equation numbers
python3 pdf_spans.py       # exact PDF pages: where every item, proof and chapter ends (see below)
python3 make_sheets.py     # (re)write the example-sheet block of build-data/revisions.json
python3 build_site.py      # merge with the curated data below and write ../data/notes.js, ../data/extras.js
```

Curated data used by `build_site.py` (kept in `build-data/`):

- `out/ch1.json … ch7.json` — per chapter: dependency edges with reasons, node labels and one-line summaries, major/minor classification, the item each remark/example/exercise is attached to, index terms, captions of the added illustrations (whose SVGs are in `../figs/new/`).
- `mathematicians.json` — the people cited in the notes (Wikipedia links, years, places, what they are known for).
- `prereqs.json` — prerequisites from the Faculty schedules (Part IA/IB courses → notions → chapters).
- `revisions.json` — the questions of the 2026–27 example sheets (written by `make_sheets.py`) and the 2017–2026 Tripos questions, mapped to chapters, sections and items.

`pdf_spans.py` recompiles `notes.tex` with markers that cannot move anything on the page (each one is written from inside a box), checks that every page of that compile has the same words on the same lines as `notes.pdf`, and records the page where each item's statement ends, where each proof starts and ends, and where each chapter ends. An item's page range runs from its heading to the end of its statement or of the proof that follows it; a proof printed after other items (e.g. Theorems 5.3 and 5.5) is listed separately. The link to the PDF is `NOTES_PDF` in `build_site.py`.

`build_site.py` writes to the repository by default; `PM_SITE=<folder> python3 build_site.py` writes to another folder instead. Note that it rebuilds `data/extras.js` from `build-data/mathematicians.json`, so any field added by hand to `data/extras.js` (such as portrait links) must also be in that file to survive a rebuild.

Item numbers are the ones printed in the PDF (shared counter per chapter), so the curated files stay valid as long as the numbering does not change; after a renumbering, update the ids in these files. `test_site.py` renders every item in headless Chrome and reports MathJax errors, missing pictures and leftover raw LaTeX.
