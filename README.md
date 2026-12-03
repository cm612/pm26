# pm26
Probability and Measure M26

## Interactive notes

**[Open the interactive notes →](https://cm612.github.io/pm26/)** — an interactive version of the Part II *Probability and Measure* lecture notes (Cambridge, Michaelmas 2026, Clément Mouhot), served by GitHub Pages from the root of this repository. The old address <https://cm612.github.io/pm26/interactive/> redirects there, keeping any `#n=…` link to an item.

In numbers: 163 numbered items of the notes (48 definitions, 61 results, 54 remarks/examples/exercises) linked by 644 curated dependency edges; all 58 proofs, 92 prose blocks and 31 TikZ figures of the notes; 124 added illustrations (every definition and result has at least one picture) and 14 interactive widgets; an index of 356 named objects; 49 mathematicians; 16 earlier courses with 73 prerequisite notions; the 60 questions of the 2026–27 example sheets and the 40 Tripos questions of 2017–2026 mapped to chapters, sections and items.

- **Dependency graph** of every definition, theorem, lemma, proposition and corollary of the notes (pan, zoom, search, two layouts: chapter map or layered by dependency). Colours: definitions (green), major results (dark blue), smaller propositions/lemmas/corollaries (light blue); remarks, examples and exercises are small satellite nodes attached to the item they elaborate.
- Clicking a node opens the **content column**: chapter and section recalled, the pages of the item in the PDF, the statement, the proof in a folded block, a folded **Visual intuition** block (the notes' TikZ figures plus added illustrations and a few interactive widgets; every picture expands to full screen with zoom), the text of the notes around the item, its prerequisites and the later items that use it, and the example-sheet/Tripos questions that practise it. Mathematicians' names link to Wikipedia (new tab).
- The **top bar** tracks where the reader is (chapter, section, item, PDF page, progress through the 75 pages; ← / → walk through the notes in order) and links to the notes on Moodle and to the lecture videos on Panopto.
- **Graph of prerequisites**: Part IA/IB courses → the specific notions and results from their schedules → the chapters that use them.
- **Index** of every named object, linking to its first appearance.
- **Mathematicians**: timeline of the 49 people cited in the compiled notes, each card linked to the year of birth (drag the timeline to move along it); names open Wikipedia.
- **Revisions**: per chapter, the questions of the 2026–27 example sheets and the 2017–2026 Tripos questions (with links to the papers).

Everything (all items, proofs, prose, footnotes and figures of the notes) is reachable from the graph: prose between items is shown with the item it introduces or follows, chapter openings on the chapter cards.

## Files

- `index.html`, `assets/` — the app (plain HTML/CSS/JS, no build step).
- `data/notes.js` — the notes' content (converted from LaTeX with pandoc; maths rendered by MathJax) and the graph; `data/extras.js` — prerequisites, mathematicians and revision data.
- `figs/notes/` — the notes' TikZ pictures compiled to SVG; `figs/new/` — added illustrations; `widgets/` — interactive widgets.
- `vendor/` — MathJax 3, Cytoscape.js and cytoscape-dagre (MIT/Apache licences included).
- `tools/` — the scripts that regenerate `data/` from the LaTeX source (see `tools/README.md`).
- `interactive/index.html` — redirect from the former address.

## Publishing

GitHub Pages serves the repository root (*Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`*); `.nojekyll` makes it publish the files as they are.
