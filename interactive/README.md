# Probability and Measure — interactive notes

An interactive version of the Part II *Probability and Measure* lecture notes (Cambridge, Michaelmas 2026, Clément Mouhot).

**Open the page:** <https://cm612.github.io/pm26/interactive/> (GitHub Pages — see "Publishing" below if the link is not live yet).
Without Pages, the same files can be previewed at <https://raw.githack.com/cm612/pm26/main/interactive/index.html>.

## What is in it

In numbers: 163 numbered items of the notes (48 definitions, 61 results, 54 remarks/examples/exercises) linked by 639 curated dependency edges; all 58 proofs, 92 prose blocks and 31 TikZ figures of the notes; 124 added illustrations (every definition and result has at least one picture) and 14 interactive widgets; an index of 356 named objects; 49 mathematicians; 16 earlier courses with 73 prerequisite notions; 53 example-sheet questions and 40 Tripos questions (2017–2026) mapped to chapters, sections and items.

- **Dependency graph** of every definition, theorem, lemma, proposition and corollary of the notes (pan, zoom, search, two layouts: chapter map or layered by dependency). Colours: definitions (green), major results (dark blue), smaller propositions/lemmas/corollaries (light blue); remarks, examples and exercises are small satellite nodes attached to the item they elaborate.
- Clicking a node opens the **content column**: chapter and section recalled, PDF page, the statement, the proof in a folded block, a folded **Visual intuition** block (the notes' TikZ figures plus added illustrations and a few interactive widgets; every picture expands to full screen with zoom), the text of the notes around the item, its prerequisites and the later items that use it, and the example-sheet/Tripos questions that practise it. Mathematicians' names link to Wikipedia (new tab).
- The **top bar** tracks where the reader is (chapter, section, item, PDF page, progress through the 75 pages; ← / → walk through the notes in order) and links to the notes on Moodle.
- **Graph of prerequisites**: Part IA/IB courses → the specific notions and results from their schedules → the chapters that use them.
- **Index** of every named object, linking to its first appearance.
- **Mathematicians**: timeline of the 49 people cited in the compiled notes, with Wikimedia Commons portraits (where one exists) linked to their year of birth.
- **Revisions**: per chapter, the example-sheet questions and the 2017–2026 Tripos questions (with links to the papers), followed by statistics on what has been examined.

Everything (all items, proofs, prose, footnotes and figures of the notes) is reachable from the graph: prose between items is shown with the item it introduces or follows, chapter openings on the chapter cards.

## Files

- `index.html`, `assets/` — the app (plain HTML/CSS/JS, no build step).
- `data/notes.js` — the notes' content (converted from LaTeX with pandoc; maths rendered by MathJax) and the graph; `data/extras.js` — prerequisites, mathematicians, revision data and statistics.
- `figs/notes/` — the notes' TikZ pictures compiled to SVG; `figs/new/` — added illustrations; `widgets/` — interactive widgets.
- `vendor/` — MathJax 3, Cytoscape.js and cytoscape-dagre (MIT/Apache licences included).
- `tools/` — the scripts that regenerate `data/` from the LaTeX source (see `tools/README.md`).

## Publishing

The repository is public; to serve the page, enable GitHub Pages once: *Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save*. After a minute the page is live at <https://cm612.github.io/pm26/interactive/>.
