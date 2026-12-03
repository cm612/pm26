/* Probability & Measure — interactive notes.  Plain JS, no build step. */
(function () {
  'use strict';
  const D = window.PM;
  const X = window.PMX || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = new Map(D.nodes.map(n => [n.id, n]));
  const order = D.order.filter(id => byId.has(id));
  const posInOrder = new Map(order.map((id, i) => [id, i]));
  const chapters = new Map(D.chapters.map(c => [c.num, c]));
  const children = new Map();          // main id -> [small ids]
  const usedBy = new Map();            // id -> [{id, why}]
  D.nodes.forEach(n => {
    if (n.parent) { if (!children.has(n.parent)) children.set(n.parent, []); children.get(n.parent).push(n.id); }
    (n.deps || []).forEach(d => { if (!usedBy.has(d.id)) usedBy.set(d.id, []); usedBy.get(d.id).push({ id: n.id, why: d.why }); });
  });
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('pm26.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pm26.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  const visited = new Set(LS.get('visited', []));
  const state = { current: null, tab: 'graph', layout: 'map', cy: null, cyP: null, peopleScale: LS.get('peopleScale', 1) };

  /* ------------------------------------------------------------ helpers */
  const KIND_LABEL = { definition: 'Definition', major: 'Major result', minor: 'Result', remark: 'Remark', example: 'Example', exercise: 'Exercise', text: 'Section', intro: 'Introduction' };
  function nodeTitle(n, withName = true) {
    if (n.kind === 'intro') return 'Goals and overview of the course';
    const base = n.num ? `${n.label} ${n.num}` : n.label;
    return withName && n.name ? `${base} (${plain(n.name)})` : base;
  }
  // HTML -> text, with inline TeX turned into Unicode (for titles, tooltips, the location bar)
  function plain(html) { const t = document.createElement('div'); t.innerHTML = html || ''; return texPlain(t.textContent.replace(/\s+/g, ' ').trim()); }
  function chapterTitlePlain(c) { return c ? (c.plain || plain(c.title)) : ''; }
  function subOf(n) { const c = chapters.get(n.chapter); return c && n.sub ? c.subsections.find(s => s.num === n.sub) : null; }
  // pages of an item in the PDF: from its heading to the end of the statement or of the proof that follows it;
  // a proof printed after other items is given separately.  'of' appends the total number of pages.
  function pageText(n, of) {
    if (!n || !n.page) return '';
    const range = (a, b) => (b && b > a ? `pp. ${a}–${b}` : `p. ${a}`);
    const proofs = (n.proofPages || []).map(([a, b]) => 'proof ' + range(a, b)).join(', ');
    return `PDF ${range(n.page, n.pageEnd)}${of ? ` of ${of}` : ''}${proofs ? ' · ' + proofs : ''}`;
  }
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  let mjReady = null;
  function mathjaxReady() {
    if (mjReady) return mjReady;
    mjReady = new Promise(res => {
      const tick = () => (window.MathJax && MathJax.startup && MathJax.startup.promise) ? MathJax.startup.promise.then(res) : setTimeout(tick, 60);
      tick();
    });
    return mjReady;
  }
  function typeset(el) {
    if (!el) return Promise.resolve();
    return mathjaxReady().then(() => {
      try { MathJax.typesetClear([el]); } catch (e) { /* first time */ }
      return MathJax.typesetPromise([el]).catch(err => console.warn('MathJax', err));
    });
  }
  const TEXMAP = [[/\\[()\[\]]/g, ''], [/\\mathbb\s*\{?R\}?/g, 'ℝ'], [/\\mathbb\s*\{?N\}?/g, 'ℕ'], [/\\mathbb\s*\{?Z\}?/g, 'ℤ'], [/\\mathbb\s*\{?Q\}?/g, 'ℚ'], [/\\mathbb\s*\{?C\}?/g, 'ℂ'], [/\\mathbb\s*\{?P\}?/g, 'ℙ'], [/\\mathbb\s*\{?E\}?/g, '𝔼'],
    [/\\sigma(?![a-zA-Z])/g, 'σ'], [/\\pi(?![a-zA-Z])/g, 'π'], [/\\lambda(?![a-zA-Z])/g, 'λ'], [/\\mu(?![a-zA-Z])/g, 'μ'], [/\\nu(?![a-zA-Z])/g, 'ν'], [/\\theta(?![a-zA-Z])/g, 'θ'], [/\\varphi(?![a-zA-Z])|\\phi(?![a-zA-Z])/g, 'φ'], [/\\omega(?![a-zA-Z])/g, 'ω'], [/\\Omega(?![a-zA-Z])/g, 'Ω'], [/\\varepsilon(?![a-zA-Z])|\\epsilon(?![a-zA-Z])/g, 'ε'], [/\\delta(?![a-zA-Z])/g, 'δ'],
    [/\\infty(?![a-zA-Z])/g, '∞'], [/\\to(?![a-zA-Z])/g, '→'], [/\\in(?![a-zA-Z])/g, '∈'], [/\\le(q)?(?![a-zA-Z])/g, '≤'], [/\\ge(q)?(?![a-zA-Z])/g, '≥'], [/\\langle(?![a-zA-Z])/g, '⟨'], [/\\rangle(?![a-zA-Z])/g, '⟩'], [/\\times(?![a-zA-Z])/g, '×'], [/\\cdot(?![a-zA-Z])/g, '·'], [/\\ell(?![a-zA-Z])/g, 'ℓ'],
    [/\^\{?2\}?/g, '²'], [/\^\{?p\}?/g, 'ᵖ'], [/\^\{?1\}?/g, '¹'], [/\^\{?n\}?/g, 'ⁿ'], [/\^\{?d\}?/g, 'ᵈ'], [/_\{?n\}?/g, 'ₙ'], [/\\[{}]/g, ''], [/\\[a-zA-Z]+/g, s => s.slice(1)], [/[{}$]/g, '']];
  function texPlain(s) { let t = String(s || ''); TEXMAP.forEach(([a, b]) => { t = t.replace(a, b); }); return t; }
  function normalize(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[σς]/g, 'sigma').replace(/π/g, 'pi').replace(/λ/g, 'lambda').replace(/μ/g, 'mu'); }

  /* ------------------------------------------------------------ theme */
  // theme: 'light' | 'dark' chosen with the moon button, or null = follow the system setting (half-disc button)
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme(t) {
    if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
    const dark = t ? t === 'dark' : sysDark.matches;
    const auto = $('#themeAutoBtn'), moon = $('#themeBtn');
    auto.setAttribute('aria-pressed', String(!t));
    auto.title = t ? 'Follow the system light/dark setting' : `Following the system setting (now ${dark ? 'dark' : 'light'})`;
    moon.setAttribute('aria-pressed', String(t === 'dark'));
    moon.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    if (state.cy) state.cy.style(graphStyle());
    if (state.cyP) state.cyP.style(prereqStyle());
  }
  $('#themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') || (sysDark.matches ? 'dark' : 'light');
    const nxt = cur === 'dark' ? 'light' : 'dark';
    LS.set('theme', nxt); applyTheme(nxt);
  });
  $('#themeAutoBtn').addEventListener('click', () => { LS.set('theme', null); applyTheme(null); });
  const onSystemChange = () => { if (!document.documentElement.getAttribute('data-theme')) applyTheme(null); };
  if (sysDark.addEventListener) sysDark.addEventListener('change', onSystemChange); else sysDark.addListener(onSystemChange);
  applyTheme(LS.get('theme', null));

  /* ------------------------------------------------------------ tabs */
  const rendered = {};
  function showTab(tab, push = true) {
    state.tab = tab;
    $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + tab));
    if (tab !== 'graph' && tab !== 'prereq') hidePanel(false);
    if (tab === 'graph' && state.current) showPanel();
    if (!rendered[tab]) {
      rendered[tab] = true;
      if (tab === 'prereq') renderPrereq();
      if (tab === 'index') renderIndex();
      if (tab === 'people') renderPeople();
      if (tab === 'revisions') renderRevisions();
    }
    if (tab === 'graph' && state.cy) requestAnimationFrame(() => state.cy.resize());
    if (tab === 'prereq' && state.cyP) requestAnimationFrame(() => { state.cyP.resize(); });
    if (push && tab !== 'graph') setHash('tab=' + tab);
    if (push && tab === 'graph') setHash(state.current ? hashFor(state.current) : '');
  }
  $$('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('#homeBtn').addEventListener('click', () => { showTab('graph'); if (state.cy) state.cy.animate({ fit: { eles: state.cy.elements(':visible'), padding: 40 } }, { duration: 450 }); });

  /* ------------------------------------------------------------ hash routing */
  function hashFor(id) { return id.startsWith('ch') ? 'c=' + id.slice(2) : 'n=' + id; }
  let ignoreHash = false;
  function setHash(h) {
    const want = h ? '#' + h : ' ';
    if (('#' + h) === location.hash || (!h && !location.hash)) return;
    ignoreHash = true;
    history.pushState(null, '', h ? '#' + h : location.pathname + location.search);
    setTimeout(() => { ignoreHash = false; }, 0);
    return want;
  }
  function routeFromHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return false;
    const m = h.match(/^(n|c|tab)=(.+)$/);
    if (!m) return false;
    if (m[1] === 'n' && byId.has(m[2])) { showTab('graph', false); openItem(m[2], { push: false, center: true }); return true; }
    if (m[1] === 'c') { showTab('graph', false); openItem('ch' + m[2], { push: false, center: true }); return true; }
    if (m[1] === 'tab') { showTab(m[2], false); return true; }
    return false;
  }
  window.addEventListener('popstate', () => { if (!ignoreHash) routeFromHash(); });
  window.addEventListener('hashchange', () => { if (!ignoreHash) routeFromHash(); });

  /* ------------------------------------------------------------ where-am-I bar */
  function updateWhere(id) {
    const chapEl = $('#whereChap'), pageEl = $('#wherePage');
    if (!id) { chapEl.textContent = 'Start reading: pick a node'; pageEl.textContent = ''; $('#progressBar').style.width = '0'; return; }
    let page, label;
    if (id.startsWith('ch')) {
      const c = chapters.get(+id.slice(2));
      page = c.page; label = c.num ? `Chapter ${c.num} · ${chapterTitlePlain(c)}` : 'Introduction';
      pageEl.textContent = `PDF pp. ${c.page}–${c.pageEnd} of ${D.meta.pages}`;
    } else {
      const n = byId.get(id); const c = chapters.get(n.chapter); const s = subOf(n);
      page = n.page;
      label = n.chapter ? `Ch. ${n.chapter} ${chapterTitlePlain(c)}${s && s.num ? ' › §' + s.num + ' ' + (s.plain || plain(s.title)) : ''}` : 'Introduction';
      pageEl.textContent = `${nodeTitle(n, false)} · ${pageText(n, D.meta.pages)}`;
    }
    chapEl.textContent = label;
    $('#whereText').title = label;
    $('#progressBar').style.width = (100 * (page || 0) / D.meta.pages).toFixed(1) + '%';
    const link = $('#pdfLink');
    link.href = D.meta.vle + (page ? '#page=' + page : '');
    link.title = `Lecture notes (PDF) on Moodle — opens at page ${page || 1} when your browser supports it (Raven login required)`;
  }
  function step(delta) {
    let i;
    if (!state.current) i = delta > 0 ? -1 : order.length;
    else if (state.current.startsWith('ch')) {
      const num = +state.current.slice(2);
      i = order.findIndex(id => byId.get(id).chapter === num) - (delta > 0 ? 1 : 0);
    } else i = posInOrder.get(state.current);
    const j = Math.min(order.length - 1, Math.max(0, i + delta));
    if (state.tab !== 'graph') showTab('graph', false);
    openItem(order[j], { center: true });
  }
  $('#prevBtn').addEventListener('click', () => step(-1));
  $('#nextBtn').addEventListener('click', () => step(1));
  $('#panelPrev').addEventListener('click', () => step(-1));
  $('#panelNext').addEventListener('click', () => step(1));

  /* ------------------------------------------------------------ panel */
  const panel = $('#panel'), body = $('#panelBody');
  function showPanel() { if (panel.hidden) { panel.hidden = false; if (state.cy) requestAnimationFrame(() => state.cy.resize()); } }
  function hidePanel(clear = true) {
    panel.hidden = true;
    if (state.cy) requestAnimationFrame(() => state.cy.resize());
    if (clear) { state.current = null; clearHighlight(); setHash(''); updateWhere(null); }
  }
  $('#panelClose').addEventListener('click', () => hidePanel(true));
  // resize handle
  (function () {
    const h = $('#panelResize'); let x0 = 0, w0 = 0, on = false;
    h.addEventListener('pointerdown', e => { on = true; x0 = e.clientX; w0 = panel.getBoundingClientRect().width; h.setPointerCapture(e.pointerId); });
    h.addEventListener('pointermove', e => { if (!on) return; const w = Math.max(360, Math.min(window.innerWidth * 0.78, w0 + (x0 - e.clientX))); document.documentElement.style.setProperty('--panel-w', w + 'px'); if (state.cy) state.cy.resize(); });
    h.addEventListener('pointerup', () => { on = false; LS.set('panelW', document.documentElement.style.getPropertyValue('--panel-w')); });
    const saved = LS.get('panelW', null); if (saved) document.documentElement.style.setProperty('--panel-w', saved);
  })();

  function chip(id, cls = '', why = '') {
    const n = byId.get(id); if (!n) return '';
    const kind = n.kind === 'definition' ? ' def' : '';
    return `<button class="chip ${cls}${kind}" data-node="${esc(id)}" type="button" title="${esc(nodeTitle(n))}"><span class="cid">${esc(n.num || '')}</span>${esc(n.short || nodeTitle(n))}${why ? `<span class="why">${esc(why)}</span>` : ''}</button>`;
  }
  function proseHtml(ids) { return (ids || []).map(pid => D.prose[pid] || '').join('\n'); }
  function chapterRecall(n) {
    const c = chapters.get(n.chapter); const s = subOf(n);
    if (!c) return '';
    const head = c.num ? `Chapter ${c.num} · ${c.title}` : 'Introduction';
    return `<div class="chapter-recall"><span class="cr-chap">${head}</span>${s ? ` › §${esc(s.num)} ${s.title}` : ''} · <span class="page-tag">${pageText(n)}</span>
      ${c.blurb ? `<span class="cr-desc">${c.blurb}</span>` : ''}
      <button class="lnk" data-chapter="${c.num}" type="button">Open the chapter overview</button></div>`;
  }
  function figureBlock(n) {
    const figs = n.figs || [];
    if (!figs.length && !n.widget) return '';
    const parts = [];
    figs.forEach((f, i) => {
      parts.push(`<div class="fig-src"><span>${f.source === 'notes' ? 'Figure from the lecture notes' : 'Added illustration'}</span><button class="fig-expand" type="button" data-expand="${i}" title="Fill the screen and zoom">⤢ Full screen</button></div>
        <div class="fig-card" data-fig="${esc(f.id)}" data-expand="${i}" title="Click to view full screen"><img src="${esc(f.src)}" alt="${esc(plain(f.caption) || 'Illustration for ' + nodeTitle(n))}" loading="lazy"></div>
        ${f.caption ? `<div class="fig-caption">${f.caption}</div>` : ''}`);
    });
    if (n.widget) parts.push(`<div class="fig-src">Interactive</div><div class="widget-card" data-widget="${esc(n.widget)}" data-wid="${esc(n.id)}"></div>`);
    const meta = [figs.length ? figs.length + (figs.length > 1 ? ' pictures' : ' picture') : '', n.widget ? 'interactive' : ''].filter(Boolean).join(' · ');
    return `<details class="fold visual" ${LS.get('openVisual', false) ? 'open' : ''}><summary>Visual intuition<span class="sum-meta">${meta}</span></summary><div class="fold-body">${parts.join('')}</div></details>`;
  }
  function revisionLinks(id) {
    const R = X.revisions; if (!R) return '';
    const sheetQs = [], exams = [];
    ((R.example_sheets && R.example_sheets.sheets) || []).forEach(sh => (sh.questions || []).forEach(q => { if ((q.nodes || []).includes(id)) sheetQs.push(`<a href="${esc(sh.url)}" target="_blank" rel="noopener">Sheet ${esc(sh.sheet)} Q${esc(q.q)}</a>`); }));
    (R.exams || []).forEach(e => {
      const parts = (e.parts || []).filter(p => (p.nodes || []).includes(id)).map(p => p.part);
      if (parts.length) exams.push(`<a href="${esc(e.url)}" target="_blank" rel="noopener">${e.year} P${e.paper} Q${esc(e.label)}${parts.length && parts[0] ? ' ' + esc(parts.join('')) : ''}</a>`);
    });
    if (!sheetQs.length && !exams.length) return '';
    return `<div class="sec-label">Practise this</div><div class="rev-links">${sheetQs.length ? '<b>Example sheets:</b> ' + sheetQs.join(' · ') + '<br>' : ''}${exams.length ? '<b>Tripos 2017–2026:</b> ' + exams.join(' · ') : ''}</div>`;
  }
  function pager(id) {
    const i = posInOrder.has(id) ? posInOrder.get(id) : -1;
    const p = i > 0 ? byId.get(order[i - 1]) : null, q = i >= 0 && i < order.length - 1 ? byId.get(order[i + 1]) : null;
    return `<div class="pager">${p ? `<button type="button" data-node="${esc(p.id)}"><small>‹ Previous in the notes</small>${esc(nodeTitle(p))}</button>` : '<span></span>'}${q ? `<button type="button" data-node="${esc(q.id)}"><small>Next in the notes ›</small>${esc(nodeTitle(q))}</button>` : '<span></span>'}</div>`;
  }

  function renderNode(id) {
    const n = byId.get(id);
    const kind = n.kind;
    if (kind === 'intro') return renderIntro();
    const stmtLabel = `${nodeTitle(n, false)}${n.name ? ' (' + n.name + ')' : ''}.`;
    const smalls = (children.get(id) || []).map(cid => byId.get(cid));
    const deps = n.deps || [];
    const ub = (usedBy.get(id) || []).filter(u => byId.get(u.id) && byId.get(u.id).parent !== id);
    let h = '';
    const tagName = n.name && /^(example sheet|non-examinable)/i.test(plain(n.name));
    h += `<div class="node-head"><span class="badge ${kind}">${KIND_LABEL[kind] || kind}</span><h2 class="node-title"><span class="num">${esc(nodeTitle(n, false))}</span>${n.name && !tagName ? ' ' + n.name : (n.short ? ' ' + esc(n.short) : '')}${tagName ? ` <span class="tag">${esc(plain(n.name))}</span>` : ''}</h2></div>`;
    h += chapterRecall(n);
    if (n.summary) h += `<div class="gist"><b>In a nutshell.</b> ${n.summary}</div>`;
    if (n.lead && n.lead.length) h += `<div class="context-label">In the notes, just before</div><div class="context">${proseHtml(n.lead)}</div>`;
    h += `<div class="statement ${n.env}"><span class="stmt-label">${stmtLabel}</span>${n.statement}</div>`;
    (n.proofs || []).forEach((p, k) => {
      h += `<details class="fold proof"><summary>${p.title && p.title !== 'Proof' ? p.title : 'Proof'}<span class="sum-meta">${n.proofs.length > 1 ? 'part ' + (k + 1) + ' · ' : ''}click to unfold</span></summary><div class="fold-body">${p.html}</div></details>`;
    });
    if (!(n.proofs || []).length && ['theorem', 'lemma', 'proposition', 'corollary'].includes(n.env)) h += `<p class="page-tag">No separate proof is given in the notes for this statement${n.noproof ? ' (' + esc(n.noproof) + ')' : ''}.</p>`;
    h += figureBlock(n);
    if (n.after && n.after.length) h += `<div class="context-label">In the notes, just after</div><div class="context">${proseHtml(n.after)}</div>`;
    if (smalls.length) {
      h += `<div class="sec-label">Remarks, examples &amp; exercises attached</div><div class="small-cards">` + smalls.map(s => `<div class="small-card" data-node="${esc(s.id)}"><div class="sc-head"><span class="dot" style="background:var(--${s.kind})"></span>${esc(nodeTitle(s))}</div>${s.summary ? `<div class="sc-sum">${s.summary}</div>` : ''}</div>`).join('') + '</div>';
    }
    if (n.parent && byId.has(n.parent)) h += `<div class="sec-label">Attached to</div><div class="chips">${chip(n.parent)}</div>`;
    if (deps.length) h += `<div class="sec-label">Builds on — ${deps.length} direct prerequisite${deps.length > 1 ? 's' : ''}</div><div class="chips">${deps.map(d => chip(d.id, 'in', d.why)).join('')}</div>`;
    if (ub.length) h += `<div class="sec-label">Used by — ${ub.length} later item${ub.length > 1 ? 's' : ''}</div><div class="chips">${ub.map(u => chip(u.id, 'out', u.why)).join('')}</div>`;
    if (deps.length || ub.length) h += `<div class="chips"><button class="chip" type="button" data-chain="up">Highlight the whole prerequisite chain</button><button class="chip" type="button" data-chain="down">Highlight everything that depends on it</button></div>`;
    h += revisionLinks(id);
    h += pager(id);
    return h;
  }
  function renderIntro() {
    const c = chapters.get(0);
    let h = `<div class="node-head"><span class="badge chapter">Introduction</span><h2 class="node-title">Goals and overview of the course</h2></div>`;
    h += `<div class="chapter-recall"><span class="cr-chap">Probability and Measure</span> · ${esc(D.meta.subtitle)} · <span class="page-tag">PDF pp. ${c.page}–${c.pageEnd}</span></div>`;
    h += proseHtml(c.intro);
    h += `<div class="sec-label">Chapters</div><div class="chips">${D.chapters.filter(x => x.num).map(x => `<button class="chip" type="button" data-chapter="${x.num}"><span class="cid">${x.num}</span>${esc(chapterTitlePlain(x))}</button>`).join('')}</div>`;
    h += pager('intro');
    return h;
  }
  function renderChapter(num) {
    const c = chapters.get(num);
    if (!num) return renderIntro();
    let h = `<div class="node-head"><span class="badge chapter">Chapter ${num}</span><h2 class="node-title">${c.title}</h2></div>`;
    h += `<div class="chapter-recall"><span class="cr-chap">Chapter ${num} of ${D.chapters.length - 1}</span> · <span class="page-tag">PDF pp. ${c.page}–${c.pageEnd}</span></div>`;
    if (c.overview) h += `<div class="gist"><b>Overview.</b> ${c.overview}</div>`;
    if (c.intro && c.intro.length) h += `<div class="context-label">Opening of the chapter</div><div class="context">${proseHtml(c.intro)}</div>`;
    const pc = X.prereqs && X.prereqs.chapters && X.prereqs.chapters[String(num)];
    if (pc && pc.summary) h += `<div class="sec-label">Background from earlier courses</div><p style="font-size:15px">${esc(pc.summary)} <button class="lnk" type="button" data-tab="prereq">Graph of prerequisites →</button></p>`;
    h += `<div class="sec-label">Contents</div>`;
    c.subsections.forEach(s => {
      const items = D.nodes.filter(n => n.chapter === num && n.sub === s.num && !n.parent && n.kind !== 'intro');
      const small = D.nodes.filter(n => n.chapter === num && n.sub === s.num && n.parent);
      h += `<div class="toc-sec"><h4>${s.num ? '§' + esc(s.num) + ' ' : ''}${s.title} <span class="page-tag">p. ${s.page || ''}</span></h4><div class="chips">${items.map(n => chip(n.id)).join('')}${small.length ? `<span class="page-tag" style="align-self:center">+ ${small.length} remark${small.length > 1 ? 's' : ''}/example${small.length > 1 ? 's' : ''}</span>` : ''}</div></div>`;
    });
    h += `<div class="chips"><button class="chip" type="button" data-tab="revisions" data-revch="${num}">Revision questions for this chapter →</button></div>`;
    const first = order.find(id => byId.get(id).chapter === num);
    if (first) h += `<div class="pager"><span></span><button type="button" data-node="${esc(first)}"><small>Start reading ›</small>${esc(nodeTitle(byId.get(first)))}</button></div>`;
    return h;
  }

  function openItem(id, opts = {}) {
    if (!id) return;
    const isChap = id.startsWith('ch');
    if (!isChap && !byId.has(id)) return;
    state.current = id;
    if (state.tab !== 'graph' && state.tab !== 'prereq') showTab('graph', false);
    body.innerHTML = isChap ? renderChapter(+id.slice(2)) : renderNode(id);
    // nested items (e.g. a theorem stated inside a remark)
    $$('.nested', body).forEach(el => {
      const nn = byId.get(el.dataset.node); if (!nn) return;
      el.innerHTML = `<div class="nested-box"><span class="stmt-label">${esc(nodeTitle(nn, false))}${nn.name ? ' (' + nn.name + ')' : ''}.</span> ${nn.statement}<button class="lnk" type="button" data-node="${esc(nn.id)}">open ${esc(nodeTitle(nn, false))} →</button></div>`;
    });
    const crumbs = isChap ? `<b>${id === 'ch0' ? 'Introduction' : 'Chapter ' + id.slice(2)}</b>` : (() => {
      const n = byId.get(id); const c = chapters.get(n.chapter);
      return `${n.chapter ? `<button class="lnk" type="button" data-chapter="${n.chapter}">Chapter ${n.chapter}</button> › ` : ''}<b>${esc(nodeTitle(n, false))}</b> · ${pageText(n)}`;
    })();
    $('#panelCrumbs').innerHTML = crumbs;
    showPanel();
    body.scrollTop = 0;
    typeset(body).then(() => { $$('details.fold[open]', body).forEach(prepareDetails); });
    $$('details.fold', body).forEach(d => d.addEventListener('toggle', () => { if (d.open) prepareDetails(d); if (d.classList.contains('visual')) LS.set('openVisual', d.open); }));
    if (!isChap) { visited.add(id); LS.set('visited', Array.from(visited)); }
    LS.set('last', id);
    updateWhere(id);
    highlight(id, opts.center);
    if (opts.push !== false) setHash(hashFor(id));
  }
  function prepareDetails(d) {
    if (d.dataset.ready) return; d.dataset.ready = '1';
    const w = $('.widget-card', d);
    if (w) loadWidget(w.dataset.widget, w.dataset.wid, w);
  }
  const widgetLoads = {};
  function loadWidget(src, wid, el) {
    const run = () => { try { const f = (window.PMWidgets || {})[wid]; if (f) { el.innerHTML = ''; f(el); typeset(el); } else el.textContent = 'Widget unavailable.'; } catch (e) { console.error(e); el.textContent = 'Widget error: ' + e.message; } };
    if (window.PMWidgets && window.PMWidgets[wid]) return run();
    if (!widgetLoads[src]) widgetLoads[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    widgetLoads[src].then(run, () => { el.textContent = 'Could not load the interactive widget.'; });
  }

  // delegated clicks inside panel, chapter pages, lists…
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-node],[data-chapter],[data-tab],[data-chain],[data-expand],.figchip,a.xref');
    if (!t) return;
    if (t.matches('a.xref') && t.dataset.node) { e.preventDefault(); openItem(t.dataset.node, { center: true }); return; }
    if (t.matches('a.xref') && t.dataset.chapter) { e.preventDefault(); openItem('ch' + t.dataset.chapter, { center: true }); return; }
    if (t.dataset.expand != null) { const n = byId.get(state.current); if (n) openZoom(n, +t.dataset.expand); return; }
    if (t.classList.contains('figchip')) {
      const d = $('details.visual', body); if (d) { d.open = true; prepareDetails(d); d.scrollIntoView({ behavior: 'smooth', block: 'start' }); const card = $(`.fig-card[data-fig="${t.dataset.fig}"]`, d); if (card) card.animate([{ outline: '3px solid #1f4fbf' }, { outline: '3px solid transparent' }], { duration: 1400 }); }
      return;
    }
    if (t.dataset.chain) { chainHighlight(state.current, t.dataset.chain); return; }
    if (t.dataset.tab && !t.classList.contains('tab')) { showTab(t.dataset.tab); if (t.dataset.revch) setTimeout(() => { const el = document.getElementById('rev-ch' + t.dataset.revch); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 80); return; }
    if (t.dataset.node && !t.closest('#tabs')) { e.preventDefault(); if (state.tab !== 'graph') showTab('graph', false); openItem(t.dataset.node, { center: true }); return; }
    if (t.dataset.chapter) { e.preventDefault(); if (state.tab !== 'graph') showTab('graph', false); openItem('ch' + t.dataset.chapter, { center: true }); }
  });
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea')) { if (e.key === 'Escape') e.target.blur(); return; }
    if (!$('#zoom').hidden) { if (e.key === 'Escape') closeZoom(); return; }
    if (e.key === 'ArrowRight' && !e.metaKey && !e.ctrlKey) { step(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' && !e.metaKey && !e.ctrlKey) { step(-1); e.preventDefault(); }
    else if (e.key === 'Escape') hidePanel(true);
    else if (e.key === '/') { if (state.tab !== 'graph') showTab('graph'); $('#search').focus(); e.preventDefault(); }
  });

  /* ------------------------------------------------------------ graph */
  function graphStyle() {
    const v = n => cssVar(n);
    const dark = document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
    const edge = dark ? 'rgba(200,200,215,0.30)' : 'rgba(55,65,95,0.28)';
    return [
      { selector: 'node', style: { 'font-family': 'Inter, system-ui, sans-serif', 'label': 'data(label)', 'text-wrap': 'wrap', 'text-max-width': 150, 'font-size': 12, 'text-valign': 'center', 'text-halign': 'center', 'min-zoomed-font-size': 6, 'transition-property': 'opacity, underlay-opacity', 'transition-duration': '180ms' } },
      { selector: 'node.main', style: { 'shape': 'round-rectangle', 'width': 168, 'height': 56, 'border-width': 1.5, 'padding': 4 } },
      { selector: 'node.definition', style: { 'background-color': v('--def-fill'), 'border-color': v('--def'), 'color': dark ? '#d8f0da' : '#1b4d1e' } },
      { selector: 'node.major', style: { 'background-color': v('--major'), 'border-color': v('--major'), 'color': '#ffffff', 'font-weight': 600, 'width': 178, 'height': 62, 'font-size': 12.5 } },
      { selector: 'node.minor', style: { 'background-color': v('--minor-fill'), 'border-color': v('--major'), 'color': dark ? '#dbe5ff' : '#173c8f' } },
      { selector: 'node.text', style: { 'background-color': v('--bg2'), 'border-color': v('--muted'), 'color': v('--ink'), 'border-style': 'dashed' } },
      { selector: 'node.intro', style: { 'shape': 'round-rectangle', 'width': 190, 'height': 70, 'background-color': v('--ink'), 'color': v('--bg'), 'font-weight': 600, 'font-size': 14 } },
      { selector: 'node.small', style: { 'shape': 'ellipse', 'width': 17, 'height': 17, 'font-size': 9.5, 'text-valign': 'bottom', 'text-margin-y': 2, 'color': v('--ink2'), 'border-width': 0, 'min-zoomed-font-size': 9 } },
      { selector: 'node.remark', style: { 'background-color': v('--remark') } },
      { selector: 'node.example', style: { 'background-color': v('--example') } },
      { selector: 'node.exercise', style: { 'background-color': v('--exercise'), 'shape': 'round-diamond', 'width': 19, 'height': 19 } },
      { selector: 'node.band', style: { 'shape': 'round-rectangle', 'background-color': v('--card'), 'background-opacity': dark ? 0.55 : 0.75, 'border-width': 1, 'border-color': v('--line2'), 'label': 'data(label)', 'text-valign': 'top', 'text-halign': 'center', 'text-margin-y': 22, 'font-size': 13, 'font-weight': 600, 'color': v('--muted'), 'text-max-width': 600, 'events': 'no', 'z-index': 0, 'width': 'data(w)', 'height': 'data(h)', 'corner-radius': 14 } },
      { selector: 'node.chap', style: { 'shape': 'round-rectangle', 'background-color': v('--ink'), 'color': v('--bg'), 'width': 'data(w)', 'height': 58, 'font-size': 20, 'font-family': 'Georgia, serif', 'font-weight': 600, 'text-max-width': 640, 'z-index': 1 } },
      { selector: 'edge', style: { 'width': 1.5, 'line-color': edge, 'target-arrow-color': edge, 'target-arrow-shape': 'triangle', 'arrow-scale': 0.75, 'curve-style': 'bezier', 'control-point-step-size': 30, 'opacity': 1, 'transition-property': 'opacity, line-color, width', 'transition-duration': '180ms' } },
      { selector: 'edge.attach', style: { 'line-style': 'dashed', 'line-dash-pattern': [3, 3], 'target-arrow-shape': 'none', 'width': 1, 'curve-style': 'straight' } },
      { selector: '.faded', style: { 'opacity': 0.13 } },
      { selector: 'edge.edge-off', style: { 'display': 'none' } },
      { selector: 'edge.hl-in', style: { 'line-color': v('--in'), 'target-arrow-color': v('--in'), 'width': 2.6, 'opacity': 1, 'z-index': 9, 'display': 'element' } },
      { selector: 'edge.hl-out', style: { 'line-color': v('--out'), 'target-arrow-color': v('--out'), 'width': 2.6, 'opacity': 1, 'z-index': 9, 'display': 'element' } },
      { selector: 'node.visited', style: { 'underlay-color': '#f2b632', 'underlay-opacity': 0.28, 'underlay-padding': 4, 'underlay-shape': 'round-rectangle' } },
      { selector: 'node.small.visited', style: { 'underlay-shape': 'ellipse' } },
      { selector: 'node.sel', style: { 'underlay-color': v('--accent'), 'underlay-opacity': 0.42, 'underlay-padding': 10, 'z-index': 20 } },
      { selector: 'node.hit', style: { 'underlay-color': '#f2b632', 'underlay-opacity': 0.75, 'underlay-padding': 9 } }
    ];
  }
  function graphLabel(n) {
    if (n.kind === 'intro') return 'Goals & overview';
    if (['remark', 'example', 'exercise'].includes(n.kind)) return n.num;
    return `${n.num} · ${n.short || nodeTitle(n, false)}`;
  }
  function buildGraph() {
    const els = [];
    (D.layout.bands || []).forEach(b => els.push({ group: 'nodes', data: { id: 'band-' + b.id, label: b.label, w: b.w, h: b.h }, position: { x: b.x, y: b.y }, classes: 'band', selectable: false, grabbable: false }));
    (D.layout.chapters || []).forEach(c => els.push({ group: 'nodes', data: { id: 'ch' + c.num, label: c.label, w: c.w }, position: { x: c.x, y: c.y }, classes: 'chap', grabbable: false }));
    D.nodes.forEach(n => {
      const small = ['remark', 'example', 'exercise'].includes(n.kind);
      els.push({ group: 'nodes', data: { id: n.id, label: graphLabel(n) }, position: { x: n.x, y: n.y }, classes: [small ? 'small' : 'main', n.kind, visited.has(n.id) ? 'visited' : ''].join(' ') });
    });
    D.nodes.forEach(n => {
      (n.deps || []).forEach(d => { if (byId.has(d.id) && d.id !== n.id) els.push({ group: 'edges', data: { id: 'e:' + d.id + '>' + n.id, source: d.id, target: n.id }, classes: 'dep' }); });
      if (n.parent && byId.has(n.parent) && !(n.deps || []).some(d => d.id === n.parent)) els.push({ group: 'edges', data: { id: 'a:' + n.parent + '>' + n.id, source: n.parent, target: n.id }, classes: 'attach' });
    });
    const cy = cytoscape({ container: $('#cy'), elements: els, style: graphStyle(), layout: { name: 'preset' }, minZoom: 0.05, maxZoom: 3.5, boxSelectionEnabled: false, autoungrabify: false });
    state.cy = cy;
    touchpadLikeTimeline(cy, $('#cy'));
    state.mapPos = {};
    cy.nodes().forEach(nd => { state.mapPos[nd.id()] = Object.assign({}, nd.position()); });
    cy.on('tap', 'node.main, node.small, node.intro', e => openItem(e.target.id(), { center: false }));
    cy.on('tap', 'node.chap', e => openItem(e.target.id(), { center: false }));
    cy.on('tap', e => { if (e.target === cy) clearHighlight(); });
    const tip = $('#tooltip');
    cy.on('mouseover', 'node.main, node.small, node.intro, node.chap', e => {
      const id = e.target.id();
      let html;
      if (id.startsWith('ch')) { const c = chapters.get(+id.slice(2)); html = `<b>${esc(c.num ? 'Chapter ' + c.num + ': ' + chapterTitlePlain(c) : 'Introduction')}</b>Click for the chapter overview`; }
      else { const n = byId.get(id); html = `<b>${esc(nodeTitle(n))}</b>${esc(n.short && n.name !== n.short ? n.short + ' · ' : '')}${pageText(n)}${visited.has(id) ? ' · visited' : ''}`; }
      tip.innerHTML = html; tip.hidden = false;
      $('#cy').style.cursor = 'pointer';
    });
    cy.on('mousemove', e => { if (!tip.hidden && e.originalEvent) { tip.style.left = (e.originalEvent.clientX + 14) + 'px'; tip.style.top = (e.originalEvent.clientY + 14) + 'px'; } });
    cy.on('mouseout', 'node', () => { tip.hidden = true; $('#cy').style.cursor = ''; });
    cy.on('viewport', () => { tip.hidden = true; });
    cy.ready(() => {
      // start on the introduction and Chapter 1 at a readable zoom; "Fit" shows everything
      const start = cy.nodes().filter(n => { const d = byId.get(n.id()); return (d && d.chapter <= 1) || n.id() === 'ch0' || n.id() === 'ch1' || n.id().startsWith('band-1.'); });
      const bb = start.boundingBox();
      const z = Math.min(0.9, (cy.width() - 40) / Math.max(1, bb.w));
      cy.zoom(z); cy.pan({ x: 20 - bb.x1 * z, y: 64 - bb.y1 * z });
      if (!routeFromHash()) {
        const last = LS.get('last', null);
        if (last && (byId.has(last) || last.startsWith('ch'))) resumeToast(last);
      }
    });
    // chapter strip
    const strip = $('#chapterStrip');
    strip.innerHTML = D.chapters.map(c => `<button type="button" data-goto="${c.num}" title="${esc(chapterTitlePlain(c))}">${c.num ? c.num + ' ' + esc(c.short) : 'Intro'}</button>`).join('');
    strip.addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (!b) return; gotoChapter(+b.dataset.goto); });
  }
  function gotoChapter(num) {
    const cy = state.cy;
    const eles = cy.nodes().filter(n => { const d = byId.get(n.id()); return (d && d.chapter === num) || n.id() === 'ch' + num || (n.hasClass('band') && n.id().startsWith('band-' + num + '.')); });
    cy.animate({ fit: { eles: eles.filter(':visible'), padding: 30 } }, { duration: 500 });
    $$('#chapterStrip button').forEach(b => b.classList.toggle('on', +b.dataset.goto === num));
  }
  function clearHighlight() {
    const cy = state.cy; if (!cy) return;
    cy.batch(() => { cy.elements().removeClass('faded hl-in hl-out sel hit'); applyEdgeVisibility(); });
  }
  function applyEdgeVisibility() {
    const cy = state.cy; const all = $('#showAllEdges').checked;
    cy.edges().forEach(e => e.toggleClass('edge-off', !all && !e.hasClass('hl-in') && !e.hasClass('hl-out')));
  }
  function highlight(id, center) {
    const cy = state.cy; if (!cy) return;
    const node = cy.getElementById(id);
    if (!node || node.empty()) return;
    cy.batch(() => {
      cy.elements().removeClass('faded hl-in hl-out sel hit');
      node.addClass('sel');
      if (!id.startsWith('ch')) {
        const ins = node.incomers('edge'), outs = node.outgoers('edge');
        ins.addClass('hl-in'); outs.addClass('hl-out');
        const keep = node.union(ins).union(outs).union(ins.sources()).union(outs.targets());
        cy.elements().not(keep).not('.band, .chap').addClass('faded');
        node.addClass('visited');
      }
      applyEdgeVisibility();
    });
    if (center) {
      const z = Math.max(cy.zoom(), 0.75);
      requestAnimationFrame(() => cy.animate({ zoom: z, center: { eles: node } }, { duration: 420 }));
    } else {
      // keep the node visible after the panel resized the canvas
      requestAnimationFrame(() => {
        const bb = node.renderedBoundingBox(); const w = cy.width(), h = cy.height();
        if (bb.x1 < 0 || bb.x2 > w || bb.y1 < 0 || bb.y2 > h) cy.animate({ center: { eles: node } }, { duration: 300 });
      });
    }
  }
  function chainHighlight(id, dir) {
    const cy = state.cy; if (!cy || !id) return;
    const node = cy.getElementById(id);
    const set = dir === 'up' ? node.predecessors() : node.successors();
    cy.batch(() => {
      cy.elements().removeClass('faded hl-in hl-out hit');
      set.edges().addClass(dir === 'up' ? 'hl-in' : 'hl-out');
      cy.elements().not(set).not(node).not('.band, .chap').addClass('faded');
      applyEdgeVisibility();
    });
    if (state.tab !== 'graph') showTab('graph', false);
    cy.animate({ fit: { eles: set.union(node), padding: 40 } }, { duration: 500 });
  }
  function setLayout(name) {
    const cy = state.cy; state.layout = name;
    $$('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.layout === name));
    const deco = cy.nodes('.band, .chap');
    if (name === 'map') {
      deco.style('display', 'element');
      cy.nodes().not(deco).forEach(n => { if (state.mapPos[n.id()]) n.position(state.mapPos[n.id()]); });
      cy.layout({ name: 'preset', positions: nd => state.mapPos[nd.id()], fit: true, padding: 30, animate: false }).run();
      $('#chapterStrip').style.display = '';
    } else {
      deco.style('display', 'none');
      const mains = cy.nodes('.main, .intro');
      const eles = mains.union(mains.edgesWith(mains));
      const lay = eles.layout({ name: 'dagre', rankDir: 'TB', nodeSep: 22, rankSep: 90, edgeSep: 8, ranker: 'network-simplex', fit: false, animate: false });
      lay.one('layoutstop', () => {
        const kids = {};
        cy.nodes('.small').forEach(s => { const p = (byId.get(s.id()) || {}).parent; if (p) (kids[p] = kids[p] || []).push(s); });
        Object.entries(kids).forEach(([p, arr]) => { const pp = cy.getElementById(p).position(); arr.forEach((s, k) => s.position({ x: pp.x + 100 + 22 * Math.floor(k / 4), y: pp.y - 30 + 20 * (k % 4) })); });
        cy.animate({ fit: { eles: cy.elements(':visible').not(deco), padding: 30 } }, { duration: 400 });
      });
      lay.run();
      $('#chapterStrip').style.display = 'none';
    }
  }
  $$('.seg-btn').forEach(b => b.addEventListener('click', () => setLayout(b.dataset.layout)));
  $('.legend-title').addEventListener('click', () => { const lg = $('#legend'); lg.classList.toggle('collapsed'); LS.set('legendCollapsed', lg.classList.contains('collapsed')); });
  if (LS.get('legendCollapsed', false)) $('#legend').classList.add('collapsed');
  $('#fitBtn').addEventListener('click', () => state.cy.animate({ fit: { eles: state.cy.elements(':visible'), padding: 30 } }, { duration: 400 }));
  $('#showSmall').addEventListener('change', e => { state.cy.nodes('.small').style('display', e.target.checked ? 'element' : 'none'); if (state.layout === 'layers') setLayout('layers'); });
  $('#showAllEdges').addEventListener('change', () => applyEdgeVisibility());

  function resumeToast(last) {
    const n = last.startsWith('ch') ? null : byId.get(last);
    const label = n ? nodeTitle(n) : (last === 'ch0' ? 'Introduction' : 'Chapter ' + last.slice(2));
    const t = document.createElement('div');
    t.className = 'tooltip'; t.style.cssText = 'pointer-events:auto;left:auto;right:18px;bottom:70px;top:auto;position:fixed;font-size:13.5px;padding:10px 12px;display:flex;gap:10px;align-items:center';
    t.innerHTML = `<span>Continue reading at <b style="display:inline">${esc(label)}</b>?</span><button class="tool-btn" style="box-shadow:none" type="button">Resume</button><button class="tool-btn" style="box-shadow:none" type="button">✕</button>`;
    document.body.appendChild(t);
    const [go, x] = $$('button', t);
    go.addEventListener('click', () => { t.remove(); openItem(last, { center: true }); });
    x.addEventListener('click', () => t.remove());
    setTimeout(() => t.remove(), 14000);
  }

  /* ------------------------------------------------------------ search */
  const searchIndex = D.nodes.map(n => ({ id: n.id, hay: normalize([n.id, n.num, n.label, plain(n.name), n.short, plain(n.summary), (n.terms || []).join(' ')].join(' ')), title: normalize(plain(n.name) + ' ' + (n.short || '')) }));
  function doSearch(q) {
    const box = $('#searchResults');
    const s = normalize(q.trim());
    if (!s) { box.hidden = true; return []; }
    const words = s.split(/\s+/);
    const res = [];
    searchIndex.forEach(e => {
      let score = 0;
      if (e.id === s) score += 100;
      if (e.title.startsWith(s)) score += 40;
      if (e.title.includes(s)) score += 20;
      if (words.every(w => e.hay.includes(w))) score += 10; else return;
      const n = byId.get(e.id); if (n.kind === 'major') score += 3; if (n.kind === 'definition') score += 2;
      res.push([score, e.id]);
    });
    res.sort((a, b) => b[0] - a[0] || posInOrder.get(a[1]) - posInOrder.get(b[1]));
    const top = res.slice(0, 14).map(r => r[1]);
    box.innerHTML = top.length ? top.map((id, i) => { const n = byId.get(id); return `<button type="button" data-search="${esc(id)}" class="${i === 0 ? 'kbd' : ''}"><span class="sr-id">${esc(nodeTitle(n, false))}</span>${esc(n.short || plain(n.name))}<span class="sr-ctx">Chapter ${n.chapter} · ${pageText(n)}</span></button>`; }).join('') : '<div style="padding:10px 12px;color:var(--muted);font-size:13px">No match</div>';
    box.hidden = false;
    state.cy.batch(() => { state.cy.nodes().removeClass('hit'); top.forEach(id => state.cy.getElementById(id).addClass('hit')); });
    return top;
  }
  $('#search').addEventListener('input', e => doSearch(e.target.value));
  $('#search').addEventListener('keydown', e => { if (e.key === 'Enter') { const top = doSearch(e.target.value); if (top[0]) { openItem(top[0], { center: true }); $('#searchResults').hidden = true; e.target.blur(); } } });
  $('#searchResults').addEventListener('click', e => { const b = e.target.closest('[data-search]'); if (b) { openItem(b.dataset.search, { center: true }); $('#searchResults').hidden = true; } });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) $('#searchResults').hidden = true; });

  /* ------------------------------------------------------------ zoom overlay */
  const zoom = { s: 1, x: 0, y: 0, w: 0, h: 0 };
  function openZoom(n, i) {
    const f = n.figs[i]; if (!f) return;
    $('#zoomTitle').textContent = nodeTitle(n) + (f.source === 'notes' ? ' — figure from the notes' : ' — added illustration');
    const inner = $('#zoomInner');
    inner.innerHTML = `<img src="${esc(f.src)}" alt="">`;
    $('#zoomCaption').innerHTML = f.caption || '';
    $('#zoom').hidden = false;
    const img = $('img', inner);
    const go = () => { zoom.w = img.naturalWidth || 800; zoom.h = img.naturalHeight || 500; inner.style.width = zoom.w + 'px'; inner.style.height = zoom.h + 'px'; fitZoom(); };
    if (img.complete) go(); else img.onload = go;
    typeset($('#zoomCaption'));
  }
  function fitZoom() {
    const st = $('#zoomStage').getBoundingClientRect();
    const pad = 28; const W = zoom.w + 28, H = zoom.h + 28;
    zoom.s = Math.min((st.width - pad) / W, (st.height - pad) / H);
    zoom.x = (st.width - W * zoom.s) / 2; zoom.y = (st.height - H * zoom.s) / 2; applyZoom();
  }
  function applyZoom() { $('#zoomInner').style.transform = `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s})`; }
  function zoomAt(f, cx, cy) { const ns = Math.max(0.1, Math.min(12, zoom.s * f)); zoom.x = cx - (cx - zoom.x) * ns / zoom.s; zoom.y = cy - (cy - zoom.y) * ns / zoom.s; zoom.s = ns; applyZoom(); }
  function closeZoom() { $('#zoom').hidden = true; $('#zoomInner').innerHTML = ''; }
  (function () {
    const st = $('#zoomStage'); const pts = new Map(); let last = null, pinch = null;
    st.addEventListener('wheel', e => { e.preventDefault(); const r = st.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = { x: e.clientX, y: e.clientY }; if (pts.size === 2) { const [a, b] = Array.from(pts.values()); pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
    st.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch) { const [a, b] = Array.from(pts.values()); const d = Math.hypot(a.x - b.x, a.y - b.y); const r = st.getBoundingClientRect(); zoomAt(d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch = d; return; }
      if (pts.size === 1 && last) { zoom.x += e.clientX - last.x; zoom.y += e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; applyZoom(); }
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; last = pts.size ? Array.from(pts.values())[0] : null; };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('dblclick', e => { const r = st.getBoundingClientRect(); zoomAt(1.8, e.clientX - r.left, e.clientY - r.top); });
    $('#zoomIn').addEventListener('click', () => { const r = st.getBoundingClientRect(); zoomAt(1.4, r.width / 2, r.height / 2); });
    $('#zoomOut').addEventListener('click', () => { const r = st.getBoundingClientRect(); zoomAt(1 / 1.4, r.width / 2, r.height / 2); });
    $('#zoomReset').addEventListener('click', fitZoom);
    $('#zoomClose').addEventListener('click', closeZoom);
    window.addEventListener('resize', () => { if (!$('#zoom').hidden) fitZoom(); });
  })();

  /* ------------------------------------------------------------ index */
  function renderIndex() {
    const list = $('#indexList');
    const items = (D.index || []).slice().sort((a, b) => a.sort.localeCompare(b.sort, 'en', { sensitivity: 'base' }));
    const groups = new Map();
    items.forEach(it => { let L = (it.sort[0] || '#').toUpperCase(); if (!/[A-Z]/.test(L)) L = '#'; if (!groups.has(L)) groups.set(L, []); groups.get(L).push(it); });
    let h = '';
    groups.forEach((arr, L) => {
      h += `<h3 id="ix-${L}">${L}</h3>` + arr.map(it => { const n = byId.get(it.node); return `<div class="ix" data-sort="${esc(normalize(it.sort + ' ' + plain(it.term)))}"><button type="button" data-node="${esc(it.node)}">${it.term}</button><span class="dots"></span><span class="loc">${n ? esc(nodeTitle(n, false)) + ' · p. ' + n.page : ''}</span></div>`; }).join('');
    });
    list.innerHTML = h || '<p>No index terms.</p>';
    $('#indexLetters').innerHTML = Array.from(groups.keys()).map(L => `<a href="#ix-${L}" data-letter="${L}">${L}</a>`).join('');
    $('#indexLetters').addEventListener('click', e => { const a = e.target.closest('[data-letter]'); if (!a) return; e.preventDefault(); const t = document.getElementById('ix-' + a.dataset.letter); if (t) t.scrollIntoView({ behavior: 'smooth' }); });
    $('#indexFilter').addEventListener('input', e => {
      const q = normalize(e.target.value.trim());
      $$('.ix', list).forEach(r => { r.hidden = q && !r.dataset.sort.includes(q); });
      $$('h3', list).forEach(hd => { let el = hd.nextElementSibling, any = false; while (el && el.tagName !== 'H3') { if (!el.hidden) any = true; el = el.nextElementSibling; } hd.hidden = !any; });
    });
    typeset(list);
  }

  /* ------------------------------------------------------------ mathematicians */
  function renderPeople() {
    const P = (X.people || []).slice();
    if (!P.length) { $('#timeline').innerHTML = '<p style="padding:20px">Data not available.</p>'; return; }
    drawTimeline();
    dragScroll($('#timelineWrap'), $('#view-people .view-scroll'));
    const cites = X.citations || {};
    $('#peopleList').innerHTML = P.slice().sort((a, b) => (a.birth || 0) - (b.birth || 0)).map(p => `
      <div class="person" id="person-${esc(p.id)}">
        ${portrait(p)}
        <div><h4><a href="${esc(p.wikipedia)}" target="_blank" rel="noopener">${esc(p.name)}</a></h4>
        <div class="meta">${esc(years(p))}${p.born_in ? ' · b. ' + esc(p.born_in) : ''}${p.worked_in && p.worked_in !== p.born_in ? ' · work: ' + esc(p.worked_in) : ''}</div>
        <div class="kf">${esc(p.known_for || '')}</div>
        <div class="chips">${(cites[p.id] || []).slice(0, 8).map(id => chip(id)).join('')}</div></div>
      </div>`).join('');
    wirePortraitFallbacks($('#peopleList'));
    $('#peopleZoomIn').onclick = () => zoomTimeline(state.peopleScale * 1.25);
    $('#peopleZoomOut').onclick = () => zoomTimeline(state.peopleScale / 1.25);
    pinchZoom($('#timelineWrap'));
    $('#peopleFilter').oninput = e => {
      const q = normalize(e.target.value.trim());
      $$('.tl-card').forEach(c => { const hit = q && normalize(c.dataset.name).includes(q); c.classList.toggle('dim', !!q && !hit); c.classList.toggle('hl', !!hit); });
      const first = q && $$('.tl-card').find(c => normalize(c.dataset.name).includes(q));
      if (first) first.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    };
  }
  // Circular Wikipedia/Wikimedia portraits.  If a page has no portrait (or an image fails),
  // keep the round card but show a neutral silhouette rather than falling back to initials.
  function portrait(p) {
    const missing = !p.image;
    const title = missing ? `${p.name}: no portrait is currently available on Wikipedia` : `${p.name} — portrait from Wikipedia / Wikimedia Commons`;
    return `<div class="ph portrait${missing ? ' no-portrait' : ''}" title="${esc(title)}">
      <svg class="portrait-placeholder" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="17" r="9"></circle><path d="M8 43c1.5-10 7.5-15 16-15s14.5 5 16 15"></path></svg>
      ${missing ? '' : `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer" draggable="false">`}
    </div>`;
  }
  function wirePortraitFallbacks(root) {
    if (!root) return;
    $$('img', root).forEach(img => img.addEventListener('error', () => {
      const ph = img.closest('.ph');
      if (ph) ph.classList.add('no-portrait');
      img.remove();
    }, { once: true }));
  }
  // hold the left mouse button and drag to scroll: horizontally inside el, vertically in the page (vScroller)
  function dragScroll(el, vScroller) {
    if (!el || el.dataset.drag) return; el.dataset.drag = '1';
    let st = null, moved = false, suppressUntil = 0;
    el.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      st = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: vScroller ? vScroller.scrollTop : 0, id: e.pointerId };
      moved = false;
    });
    el.addEventListener('pointermove', e => {
      if (!st || e.pointerId !== st.id) return;
      if (!(e.buttons & 1)) { st = null; el.classList.remove('dragging'); return; }
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!moved) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        moved = true; el.classList.add('dragging');
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      }
      el.scrollLeft = st.l - dx;
      if (vScroller) vScroller.scrollTop = st.t - dy;
    });
    const end = e => {
      if (!st || e.pointerId !== st.id) return;
      if (moved) suppressUntil = performance.now() + 120;   // the click that ends a drag must not open a link
      st = null; moved = false; el.classList.remove('dragging');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('click', e => { if (performance.now() < suppressUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('dragstart', e => e.preventDefault());
  }
  // Kinetic glide after a two-finger scroll: when the wheel events stop, keep moving at the speed of the
  // last ~100 ms and slow down exponentially.  Where the system already sends momentum events (macOS) they
  // arrive as more wheel events and the glide only starts once they have died down, so it adds next to nothing.
  // A mouse wheel (steady notches of equal size, or line/page units) gets no glide.  apply(dx, dy) moves the view.
  function wheelInertia(apply) {
    let hist = [], timer = 0, raf = 0;
    const stop = () => { clearTimeout(timer); timer = 0; if (raf) cancelAnimationFrame(raf); raf = 0; };
    function glide() {
      timer = 0;
      const h = hist; hist = [];
      if (h.length < 3) return;
      const notch = h.every(x => x[3]) || (h.every(x => x[1] === 0) && h.every(x => Math.abs(x[2]) >= 50 && Math.abs(x[2]) === Math.abs(h[0][2])));
      if (notch) return;
      const dt = h[h.length - 1][0] - h[0][0];
      if (dt <= 0) return;
      let vx = h.slice(1).reduce((a, x) => a + x[1], 0) / dt, vy = h.slice(1).reduce((a, x) => a + x[2], 0) / dt;   // px per ms
      const cap = 6, sp = Math.hypot(vx, vy);
      if (sp > cap) { vx *= cap / sp; vy *= cap / sp; }
      let last = performance.now();
      const step = now => {
        const d = Math.min(now - last, 50); last = now;
        apply(vx * d, vy * d);
        const f = Math.exp(-d / 325); vx *= f; vy *= f;
        raf = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(step) : 0;
      };
      raf = requestAnimationFrame(step);
    }
    return {
      // a scroll step the view has just taken (dx, dy in px)
      feed(e, dx, dy) {
        stop();
        const t = performance.now();
        hist = hist.filter(x => t - x[0] < 100);
        hist.push([t, dx, dy, e.deltaMode !== 0]);
        timer = setTimeout(glide, 45);
      },
      stop() { stop(); hist = []; },
    };
  }
  // Graphs respond to the touchpad like the timeline: two-finger scrolling moves the view, pinching zooms.
  // A pinch arrives as a wheel event with ctrlKey (Chrome, Firefox, Edge) and is left to Cytoscape's zoom;
  // Safari sends gesture events instead.  Ctrl/⌘ + mouse wheel zooms too.
  function touchpadLikeTimeline(cy, el) {
    let gesture = false, g0 = 1;
    // Scroll steps are applied once per frame and eased over ~25 ms, as the browser does for its own scrolling:
    // touchpad events do not arrive in step with the screen (two in one frame, none in the next, bursts when a
    // gesture starts), and moving the graph by each raw step makes the motion judder.
    const pend = { x: 0, y: 0 }; let loop = 0, lastT = 0;
    const frame = t => {
      const dt = Math.min(Math.max(t - lastT, 1), 50); lastT = t;
      const a = 1 - Math.exp(-dt / 25);
      let sx = pend.x * a, sy = pend.y * a;
      if (Math.abs(pend.x - sx) < 0.2 && Math.abs(pend.y - sy) < 0.2) { sx = pend.x; sy = pend.y; }
      pend.x -= sx; pend.y -= sy;
      if (sx || sy) cy.panBy({ x: -sx, y: -sy });
      loop = (pend.x || pend.y) ? requestAnimationFrame(frame) : 0;
    };
    const smoothPan = (dx, dy) => { pend.x += dx; pend.y += dy; if (!loop) { lastT = performance.now(); loop = requestAnimationFrame(frame); } };
    const settle = () => { if (loop) cancelAnimationFrame(loop); loop = 0; if (pend.x || pend.y) cy.panBy({ x: -pend.x, y: -pend.y }); pend.x = pend.y = 0; };
    const kin = wheelInertia((dx, dy) => cy.panBy({ x: -dx, y: -dy }));
    ['pointerdown', 'gesturestart'].forEach(t => el.addEventListener(t, () => { kin.stop(); settle(); }, true));
    // listen on the parent in the capture phase, so this runs before Cytoscape's own wheel listener
    el.parentElement.addEventListener('wheel', e => {
      if (!el.contains(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && !gesture) { kin.stop(); settle(); return; }   // pinch → Cytoscape zooms around the pointer
      e.preventDefault(); e.stopImmediatePropagation();
      if (gesture) return;                                   // Safari pinch is handled by the gesture events
      const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
      let dx = e.deltaX * k, dy = e.deltaY * k;
      if (e.shiftKey && !dx) { dx = dy; dy = 0; }            // Shift + mouse wheel scrolls sideways
      smoothPan(dx, dy);
      kin.feed(e, dx, dy);
    }, { capture: true, passive: false });
    const at = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    el.addEventListener('gesturestart', e => { e.preventDefault(); gesture = true; g0 = cy.zoom(); });
    el.addEventListener('gesturechange', e => {
      e.preventDefault();
      const z = Math.min(cy.maxZoom(), Math.max(cy.minZoom(), g0 * e.scale));
      cy.zoom({ level: z, renderedPosition: at(e) });
    });
    el.addEventListener('gestureend', e => { e.preventDefault(); setTimeout(() => { gesture = false; }, 60); });
  }
  // timeline zoom: buttons, touchpad pinch (ctrl+wheel in Chrome/Firefox/Edge, gesture events in Safari), ctrl/⌘ + mouse wheel
  const TL_MIN = 0.35, TL_MAX = 3;
  let tlFrame = 0, tlAnchor = null, tlSave = 0;
  function zoomTimeline(scale, anchorX) {
    state.peopleScale = Math.min(TL_MAX, Math.max(TL_MIN, scale));
    tlAnchor = anchorX == null ? null : anchorX;
    if (!tlFrame) tlFrame = requestAnimationFrame(() => { tlFrame = 0; drawTimeline(tlAnchor); });
    clearTimeout(tlSave); tlSave = setTimeout(() => LS.set('peopleScale', state.peopleScale), 300);
  }
  function pinchZoom(el) {
    if (!el || el.dataset.pinch) return; el.dataset.pinch = '1';
    const ax = e => e.clientX - el.getBoundingClientRect().left;
    // plain scrolling is the browser's own (sideways in the timeline, up/down in the page); add the glide after it
    const vs = $('#view-people .view-scroll');
    const kin = wheelInertia((dx, dy) => { el.scrollLeft += dx; if (vs) vs.scrollTop += dy; });
    ['pointerdown', 'gesturestart'].forEach(t => el.addEventListener(t, () => kin.stop(), true));
    el.addEventListener('wheel', e => {
      if (!e.ctrlKey && !e.metaKey) {
        const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
        let dx = e.deltaX * k, dy = e.deltaY * k;
        if (e.shiftKey && !dx) { dx = dy; dy = 0; }
        kin.feed(e, dx, dy);
        return;
      }
      kin.stop();
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomTimeline(state.peopleScale * Math.pow(2, -Math.max(-50, Math.min(50, d)) * 0.005), ax(e));
    }, { passive: false });
    let g0 = 1;
    el.addEventListener('gesturestart', e => { e.preventDefault(); g0 = state.peopleScale; });
    el.addEventListener('gesturechange', e => { e.preventDefault(); zoomTimeline(g0 * e.scale, ax(e)); });
    el.addEventListener('gestureend', e => e.preventDefault());
  }
  function years(p) { const b = p.birth < 0 ? `c. ${-p.birth} BCE` : (p.approx ? 'c. ' : '') + p.birth; const d = p.death == null ? '' : (p.death < 0 ? `c. ${-p.death} BCE` : p.death); return p.death == null ? `born ${b}` : `${b}–${d}`; }
  function drawTimeline(anchorX) {
    const P = (X.people || []).filter(p => p.birth != null).slice().sort((a, b) => a.birth - b.birth);
    const tl = $('#timeline');
    const S = state.peopleScale;
    // broken axis: antiquity segment then 1580–2000
    const ancient = P.filter(p => p.birth < 1000);
    const Y0 = 1580, Y1 = 2000, pxY = 13 * S, left = ancient.length ? 190 : 50;
    const xOf = y => y < 1000 ? 70 : left + (y - Y0) * pxY;
    const width = left + (Y1 - Y0) * pxY + 90;
    const k = Math.max(0.72, Math.min(1, S / 0.6));   // cards shrink a little when zoomed far out
    const cardW = 112 * k, cardH = 100 * k, laneGap = 8 * k;
    const lanes = { up: [], down: [] };
    const placed = [];
    P.forEach((p, i) => {
      const x = xOf(p.birth);
      // choose the side/lane with the lowest index that is free
      let best = null;
      for (let lane = 0; lane < 40 && !best; lane++) {
        for (const side of (i % 2 ? ['down', 'up'] : ['up', 'down'])) {
          const L = lanes[side][lane] || -1e9;
          if (x - cardW / 2 >= L + 6) { best = { side, lane }; break; }
        }
      }
      if (!best) best = { side: 'up', lane: 40 };
      lanes[best.side][best.lane] = x + cardW / 2;
      placed.push({ p, x, ...best });
    });
    const nUp = Math.max(1, ...placed.filter(q => q.side === 'up').map(q => q.lane + 1));
    const nDown = Math.max(1, ...placed.filter(q => q.side === 'down').map(q => q.lane + 1));
    const axisY = 30 + nUp * (cardH + laneGap) + 20;
    const height = axisY + 50 + nDown * (cardH + laneGap) + 20;
    let h = `<div class="tl-axis" style="top:${axisY}px;width:${width}px"></div>`;
    if (ancient.length) {
      h += `<div class="tl-tick major" style="left:${xOf(ancient[0].birth)}px;top:${axisY - 6}px;height:14px"><span>${-ancient[0].birth} BCE</span></div>`;
      h += `<div class="tl-break" style="left:${left - 70}px;top:${axisY - 14}px">⫽</div>`;
    }
    for (let y = Y0; y <= Y1; y += 10) {
      const major = y % 50 === 0;
      if (!major && S < 0.9 && y % 25) continue;
      h += `<div class="tl-tick ${major ? 'major' : ''}" style="left:${xOf(y)}px;top:${axisY - (major ? 8 : 4)}px;height:${major ? 16 : 8}px">${major || S >= 1.2 ? `<span>${y}</span>` : ''}</div>`;
    }
    placed.forEach(q => {
      const { p, x } = q;
      const top = q.side === 'up' ? axisY - 20 - (q.lane + 1) * (cardH + laneGap) : axisY + 30 + q.lane * (cardH + laneGap);
      const linkTop = q.side === 'up' ? top + 60 * k : axisY;
      const linkH = q.side === 'up' ? axisY - (top + 60 * k) : top - axisY + 2;
      h += `<div class="tl-link" style="left:${x}px;top:${linkTop}px;height:${linkH}px"></div>`;
      if (p.death != null && p.birth >= 1000) h += `<div class="tl-life" style="left:${x}px;top:${axisY}px;width:${Math.max(4, xOf(p.death) - x)}px" title="${esc(years(p))}"></div>`;
      h += `<div class="tl-dot" style="left:${x}px;top:${axisY}px" title="${esc(p.name)} born ${esc(years(p))}"></div>`;
      h += `<div class="tl-card" data-name="${esc(p.name)}" style="left:${x - 56}px;top:${top}px${k < 1 ? `;transform:scale(${k.toFixed(3)});transform-origin:50% 0` : ''}">
        ${portrait(p)}
        <a class="nm" href="${esc(p.wikipedia)}" target="_blank" rel="noopener" draggable="false">${esc(p.name)}</a><div class="yr">${esc(years(p))}</div></div>`;
    });
    const w = $('#timelineWrap');
    // keep the year under the pointer (or at the centre of the view) fixed when zooming
    const ax = anchorX == null ? w.clientWidth / 2 : anchorX;
    const centreYear = w.dataset.scrolled && tl.dataset.y0 ? (+tl.dataset.y0 + (w.scrollLeft + ax - +tl.dataset.left) / +tl.dataset.px) : null;
    tl.style.width = width + 'px'; tl.style.height = height + 'px';
    tl.dataset.y0 = Y0; tl.dataset.left = left; tl.dataset.px = pxY;
    tl.innerHTML = h;
    wirePortraitFallbacks(tl);
    if (!w.dataset.scrolled) { w.dataset.scrolled = '1'; w.scrollLeft = Math.max(0, xOf(1850) - w.clientWidth / 2); }
    else if (centreYear != null) w.scrollLeft = Math.max(0, xOf(centreYear) - ax);
  }

  /* ------------------------------------------------------------ prerequisites */
  function prereqStyle() {
    const v = n => cssVar(n);
    return [
      { selector: 'node', style: { 'label': 'data(label)', 'font-family': 'Inter, system-ui, sans-serif', 'text-wrap': 'wrap', 'text-valign': 'center', 'text-halign': 'center', 'font-size': 12, 'color': v('--ink') } },
      { selector: 'node.course', style: { 'shape': 'round-rectangle', 'width': 190, 'height': 48, 'text-max-width': 176, 'font-weight': 600, 'border-width': 2 } },
      { selector: 'node.IA', style: { 'background-color': '#fde6cf', 'border-color': '#c4610f', 'color': '#5d2c05' } },
      { selector: 'node.IB', style: { 'background-color': '#f0dcf4', 'border-color': '#7b2d8e', 'color': '#3e1149' } },
      { selector: 'node.notion', style: { 'shape': 'round-rectangle', 'width': 250, 'height': 30, 'text-max-width': 238, 'font-size': 11, 'background-color': v('--card'), 'border-width': 1, 'border-color': v('--line2') } },
      { selector: 'node.pmch', style: { 'shape': 'round-rectangle', 'width': 230, 'height': 54, 'text-max-width': 214, 'font-size': 14, 'font-weight': 600, 'background-color': v('--major'), 'color': '#fff' } },
      { selector: 'edge', style: { 'width': 1.2, 'curve-style': 'bezier', 'line-color': 'rgba(120,120,140,.35)', 'target-arrow-shape': 'triangle', 'target-arrow-color': 'rgba(120,120,140,.5)', 'arrow-scale': .7 } },
      { selector: 'edge.own', style: { 'line-style': 'dotted', 'target-arrow-shape': 'none' } },
      { selector: 'edge.agg', style: { 'width': 'data(w)', 'label': 'data(k)', 'font-size': 10, 'color': v('--muted'), 'text-background-color': v('--card'), 'text-background-opacity': 1, 'text-background-padding': 2, 'line-color': 'rgba(110,110,135,.32)', 'target-arrow-color': 'rgba(110,110,135,.5)' } },
      { selector: '.faded', style: { 'opacity': .12 } },
      { selector: 'edge.hl', style: { 'line-color': v('--accent'), 'target-arrow-color': v('--accent'), 'width': 2.4 } },
      { selector: 'node.hl', style: { 'underlay-color': v('--accent'), 'underlay-opacity': .16, 'underlay-padding': 5 } }
    ];
  }
  function renderPrereq() {
    const PR = X.prereqs;
    if (!PR) { $('#prereqIntro').textContent = 'Prerequisite data not available.'; return; }
    const src = PR.source || {};
    $('#prereqIntro').innerHTML = `Which earlier Tripos courses — and which specific notions and results in them — each chapter relies on, according to the Faculty's <a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.title || 'schedules')}</a>${src.year ? ' (' + esc(src.year) + ')' : ''}. The schedule's only official prerequisite is <b>Part IB Analysis II</b> (essential); the other links record where the notes use material named in earlier schedules. Click a course, a notion or a chapter.`;
    const courses = (PR.courses || []).slice().sort((a, b) => (a.part > b.part ? 1 : a.part < b.part ? -1 : 0));
    const chs = D.chapters.filter(c => c.num);
    const els = [];
    // compact layout: courses (left) -> chapters (right), aggregated edges; notions appear on demand
    const CX = 0, NX = 360, PX = 760, CG = 54;
    courses.forEach((c, i) => {
      els.push({ data: { id: c.id, label: `${c.part} · ${c.title}`, kind: 'course' }, position: { x: CX, y: i * CG }, classes: 'course ' + c.part });
      (c.notions || []).forEach(nt => {
        els.push({ data: { id: nt.id, label: texPlain(nt.name), kind: 'notion', course: c.id }, position: { x: NX, y: i * CG }, classes: 'notion' });
        els.push({ data: { id: c.id + '>' + nt.id, source: c.id, target: nt.id }, classes: 'own fine' });
        (nt.chapters || []).forEach(ch => { if (chapters.has(+ch)) els.push({ data: { id: nt.id + '>pm' + ch, source: nt.id, target: 'pm' + ch }, classes: 'fine' }); });
      });
      const counts = {};
      (c.notions || []).forEach(nt => (nt.chapters || []).forEach(ch => { counts[ch] = (counts[ch] || 0) + 1; }));
      Object.entries(counts).forEach(([ch, k]) => { if (chapters.has(+ch)) els.push({ data: { id: c.id + '=>pm' + ch, source: c.id, target: 'pm' + ch, w: 0.8 + 0.9 * k, k: k }, classes: 'agg' }); });
    });
    const H = (courses.length - 1) * CG;
    chs.forEach((c, i) => els.push({ data: { id: 'pm' + c.num, label: `Chapter ${c.num}\n${chapterTitlePlain(c)}`, kind: 'chapter' }, position: { x: PX, y: (i + 0.5) * H / chs.length - CG / 4 }, classes: 'pmch' }));
    const cy = cytoscape({ container: $('#cyPrereq'), elements: els, style: prereqStyle(), layout: { name: 'preset' }, minZoom: 0.1, maxZoom: 3, autoungrabify: true });
    state.cyP = cy;
    touchpadLikeTimeline(cy, $('#cyPrereq'));
    const compactView = () => cy.batch(() => {
      cy.elements().removeClass('faded hl');
      cy.nodes('.notion').style('display', 'none'); cy.edges('.fine').style('display', 'none'); cy.edges('.agg').style('display', 'element');
    });
    const showNotions = (notionEles) => {
      // place the given notions in a column between their course(s) and the chapters
      const arr = notionEles.toArray();
      const ys = arr.map(n => cy.getElementById(n.data('course')).position('y'));
      const mid = ys.reduce((a, b) => a + b, 0) / Math.max(1, ys.length);
      const gap = 40, top = Math.max(-40, Math.min(H + 40 - (arr.length - 1) * gap, mid - (arr.length - 1) * gap / 2));
      arr.forEach((n, i) => { n.position({ x: NX, y: top + i * gap }); n.style('display', 'element'); });
      notionEles.connectedEdges('.fine').style('display', 'element');
    };
    cy.ready(() => { compactView(); cy.fit(cy.elements(':visible'), 24); });
    const wrap = $('#prereqGraphWrap');
    const detail = document.createElement('div'); detail.className = 'pr-detail'; detail.hidden = true; wrap.appendChild(detail);
    const tools = document.createElement('div'); tools.className = 'pr-tools';
    tools.innerHTML = '<button class="tool-btn" type="button" data-pr="all">Show every notion</button><button class="tool-btn" type="button" data-pr="compact">Courses → chapters</button>';
    wrap.appendChild(tools);
    tools.addEventListener('click', e => {
      const b = e.target.closest('[data-pr]'); if (!b) return;
      detail.hidden = true;
      if (b.dataset.pr === 'compact') { compactView(); cy.animate({ fit: { eles: cy.elements(':visible'), padding: 24 } }, { duration: 350 }); return; }
      cy.batch(() => {
        cy.elements().removeClass('faded hl'); cy.edges('.agg').style('display', 'none');
        let yy = 0; courses.forEach(c => (c.notions || []).forEach(nt => { cy.getElementById(nt.id).position({ x: NX, y: yy }).style('display', 'element'); yy += 30; }));
        const k = (yy - 30) / Math.max(1, H);
        courses.forEach((c, i) => { const ns = (c.notions || []).map(nt => cy.getElementById(nt.id).position('y')); cy.getElementById(c.id).position({ x: CX, y: ns.length ? (ns[0] + ns[ns.length - 1]) / 2 : i * CG * k }); });
        chs.forEach((c, i) => cy.getElementById('pm' + c.num).position({ x: PX, y: (i + 0.5) * (yy - 30) / chs.length }));
        cy.edges('.fine').style('display', 'element');
      });
      cy.animate({ fit: { eles: cy.elements(':visible'), padding: 20 } }, { duration: 350 });
    });
    const resetCompactPositions = () => { courses.forEach((c, i) => cy.getElementById(c.id).position({ x: CX, y: i * CG })); chs.forEach((c, i) => cy.getElementById('pm' + c.num).position({ x: PX, y: (i + 0.5) * H / chs.length - CG / 4 })); };
    const notionById = new Map(); courses.forEach(c => (c.notions || []).forEach(nt => notionById.set(nt.id, { nt, c })));
    cy.on('tap', 'node', e => {
      const n = e.target; const kind = n.data('kind');
      const fullMode = cy.edges('.agg').filter(x => x.style('display') !== 'none').empty() && cy.nodes('.notion').filter(x => x.style('display') !== 'none').size() > 30;
      let hood;
      cy.batch(() => {
        if (!fullMode) { resetCompactPositions(); compactView(); }
        if (kind === 'course') {
          const nts = n.outgoers('node.notion');
          if (!fullMode) { showNotions(nts); n.connectedEdges('.agg').style('display', 'none'); }
          hood = n.union(nts).union(nts.connectedEdges('.fine')).union(nts.outgoers('node'));
        } else if (kind === 'notion') {
          if (!fullMode) { const c = cy.getElementById(n.data('course')); showNotions(c.outgoers('node.notion')); c.connectedEdges('.agg').style('display', 'none'); }
          hood = n.union(n.connectedEdges('.fine')).union(n.outgoers('node')).union(n.incomers('node'));
        } else {
          const nts = n.incomers('node.notion');
          if (!fullMode) { showNotions(nts); n.connectedEdges('.agg').style('display', 'none'); }
          hood = n.union(nts).union(nts.edgesTo(n)).union(nts.incomers('edge')).union(nts.incomers('node'));
        }
        cy.elements().not(hood).addClass('faded'); hood.addClass('hl');
      });
      cy.animate({ fit: { eles: cy.elements(':visible'), padding: 24 } }, { duration: 300 });
      let h = '<button class="x" type="button" aria-label="close">✕</button>';
      if (kind === 'course') {
        const c = courses.find(x => x.id === n.id());
        h += `<h4>Part ${esc(c.part)} · ${esc(c.title)}</h4><div class="page-tag">${esc(c.term || '')}${c.lectures ? ' · ' + c.lectures + ' lectures' : ''}${c.dependency_table === 'E' ? ' · <b>essential</b> (official prerequisite)' : ''}${c.page ? ` · <a href="${esc(c.link || (src.url + '#page=' + c.page))}" target="_blank" rel="noopener">schedule, printed p. ${c.printed_page || c.page}</a>` : ''}</div>${c.note ? `<p>${esc(c.note)}</p>` : ''}<ul>` + (c.notions || []).map(nt => `<li><b>${esc(nt.name)}</b> → ch. ${(nt.chapters || []).join(', ')}</li>`).join('') + '</ul>';
      } else if (kind === 'notion') {
        const { nt, c } = notionById.get(n.id());
        h += `<h4>${esc(nt.name)}</h4><div class="page-tag">from Part ${esc(c.part)} ${esc(c.title)}${c.page ? ` · <a href="${esc(c.link || (src.url + '#page=' + c.page))}" target="_blank" rel="noopener">schedule, printed p. ${c.printed_page || c.page}</a>` : ''}</div><p><i>Schedule:</i> ${esc(nt.schedule || '')}</p><p>${esc(nt.why || '')}</p><div>Used in chapter${(nt.chapters || []).length > 1 ? 's' : ''} ${(nt.chapters || []).join(', ')}</div><div class="chips">${(nt.nodes || []).map(id => chip(id)).join('')}</div>`;
      } else {
        const num = +n.id().slice(2); const pc = (PR.chapters || {})[String(num)] || {};
        h += `<h4>Chapter ${num} · ${esc(chapterTitlePlain(chapters.get(num)))}</h4><p>${esc(pc.summary || '')}</p><div class="chips"><button class="chip" type="button" data-chapter="${num}">Open the chapter in the graph</button></div>`;
      }
      detail.innerHTML = h; detail.hidden = false; typeset(detail);
      $('.x', detail).onclick = () => { detail.hidden = true; resetCompactPositions(); compactView(); cy.animate({ fit: { eles: cy.elements(':visible'), padding: 24 } }, { duration: 300 }); };
    });
    cy.on('tap', e => { if (e.target === cy) { detail.hidden = true; if (!cy.edges('.agg').filter(x => x.style('display') !== 'none').empty()) { resetCompactPositions(); compactView(); } else cy.elements().removeClass('faded hl'); } });
    // list view
    let L = '';
    chs.forEach(c => {
      const pc = (PR.chapters || {})[String(c.num)] || {};
      L += `<div class="pr-chapter"><h3>Chapter ${c.num} · ${c.title}</h3><div class="pr-sum">${esc(pc.summary || '')}</div>`;
      courses.forEach(co => {
        const nts = (co.notions || []).filter(nt => (nt.chapters || []).map(Number).includes(c.num));
        if (!nts.length) return;
        L += `<div class="pr-course"><span class="part ${esc(co.part)}">${esc(co.part)}</span>${esc(co.title)}${co.dependency_table === 'E' ? ' <span class="page-tag">· essential (official)</span>' : ''}${co.page ? ` <a class="page-tag" href="${esc(co.link || (src.url + '#page=' + co.page))}" target="_blank" rel="noopener">schedule p. ${co.printed_page || co.page}</a>` : ''}</div>`;
        nts.forEach(nt => { L += `<div class="pr-notion"><b>${esc(nt.name)}</b> — ${esc(nt.why || nt.schedule || '')} ${(nt.nodes || []).filter(id => byId.has(id) && byId.get(id).chapter === c.num).map(id => chip(id)).join('')}</div>`; });
      });
      L += '</div>';
    });
    $('#prereqList').innerHTML = L;
    typeset($('#prereqList'));
  }

  /* ------------------------------------------------------------ revisions */
  function renderRevisions() {
    const R = X.revisions || {};
    const ES = R.example_sheets || {};
    const sheets = ES.sheets || [];
    const exams = R.exams || [];
    const chs = D.chapters.filter(c => c.num);
    const goTo = key => { const t = document.getElementById(key === 'sheets' ? 'rev-sheets' : 'rev-ch' + key); if (t) t.scrollIntoView({ behavior: 'smooth' }); };
    $('#revChapters').innerHTML = (sheets.length ? '<a href="#rev-sheets" data-rev="sheets">The four sheets</a>' : '') + chs.map(c => `<a href="#rev-ch${c.num}" data-rev="${c.num}">${c.num} · ${esc(c.short)}</a>`).join('');
    $('#revChapters').addEventListener('click', e => { const a = e.target.closest('[data-rev]'); if (!a) return; e.preventDefault(); goTo(a.dataset.rev); });
    const qLabel = q => /^\d/.test(q.q) ? 'Q' + q.q : 'Additional exercise';
    const sheetLink = (sh, q) => `<a href="${esc(sh.url)}" target="_blank" rel="noopener" title="${esc(sh.title)} (opens the course page)">Sheet ${esc(sh.sheet)} · ${esc(qLabel(q))}</a>`;
    const chipsFor = (ids, num) => { const ok = (ids || []).filter(id => byId.has(id)); return [...ok.filter(id => byId.get(id).chapter === num), ...ok.filter(id => byId.get(id).chapter !== num)].map(id => chip(id)).join(''); };
    let h = '';
    if (sheets.length) {
      h += `<section class="rev-overview" id="rev-sheets"><h2>Example sheets ${esc(ES.year || '')}</h2>
        <p class="rev-src">${ES.lecturer ? esc(ES.lecturer) + ' · ' : ''}the four sheets are on the <a href="${esc(ES.source)}" target="_blank" rel="noopener">DPMMS course page</a>. ${esc(ES.note || '')} Each question is listed below under every chapter it uses, first under its main chapter.</p><div class="sheet-grid">`;
      sheets.forEach(sh => {
        const qs = sh.questions || [];
        const nums = qs.filter(q => /^\d/.test(q.q)).map(q => q.q);
        const extra = qs.length - nums.length;
        const byCh = {}; qs.forEach(q => { byCh[q.primary_chapter] = (byCh[q.primary_chapter] || 0) + 1; });
        h += `<div class="sheet-card"><a class="sheet-title" href="${esc(sh.url)}" target="_blank" rel="noopener">${esc(sh.title)} ↗</a>
          <div class="sheet-range">${qs.length} questions · ${nums.length ? 'Q' + esc(nums[0]) + '–' + esc(nums[nums.length - 1]) : ''}${extra ? ' + an additional exercise' : ''}</div>
          <div class="sheet-chs">${Object.keys(byCh).map(Number).sort((x, y) => x - y).map(c => `<button type="button" class="chq" data-rev-go="${c}" title="${byCh[c]} question${byCh[c] > 1 ? 's' : ''} mainly on chapter ${c}: ${esc(chapterTitlePlain(chapters.get(c)))}"><span>Ch. ${c}</span><b>${byCh[c]}</b></button>`).join('')}</div></div>`;
      });
      h += '</div></section>';
    }
    chs.forEach(c => {
      h += `<section class="rev-chapter" id="rev-ch${c.num}"><h2>Chapter ${c.num} · ${c.title}</h2>`;
      const qs = [];
      sheets.forEach(sh => (sh.questions || []).forEach(q => { if ((q.chapters || []).map(Number).includes(c.num)) qs.push({ sh, q }); }));
      const main = qs.filter(x => +x.q.primary_chapter === c.num), also = qs.filter(x => +x.q.primary_chapter !== c.num);
      h += `<h3>Example sheets ${esc(ES.year ? ES.year.split(' ')[0] : '')} <span class="cnt">· ${main.length} mainly on this chapter${also.length ? `, ${also.length} also using it` : ''}</span></h3>`;
      if (qs.length) {
        h += '<table class="exam-table sheet-table"><thead><tr><th>Question</th><th>Topic</th><th>Items of the notes used</th></tr></thead><tbody>';
        [...main, ...also].forEach(({ sh, q }) => {
          const isMain = +q.primary_chapter === c.num;
          h += `<tr class="${isMain ? '' : 'also'}"><td class="yr">${sheetLink(sh, q)}${isMain ? '' : `<div class="prim">mainly ch. ${esc(q.primary_chapter)}</div>`}${q.starred ? `<div class="star-note">★ ${esc(q.star_note || 'starred')}</div>` : ''}</td><td class="topic">${esc(q.topic || '')}</td><td><div class="chips">${chipsFor(q.nodes, c.num)}</div></td></tr>`;
        });
        h += '</tbody></table>';
      } else h += '<p class="note-src">No example-sheet question on this chapter.</p>';
      const ex = exams.filter(e => (e.chapters || []).map(Number).includes(c.num)).sort((a, b) => (b.primary_chapter === c.num) - (a.primary_chapter === c.num) || b.year - a.year || a.paper - b.paper);
      const exMain = ex.filter(e => e.primary_chapter === c.num).length;
      h += `<h3>Tripos questions 2017–2026 <span class="cnt">· ${exMain} mainly on this chapter${ex.length - exMain ? `, ${ex.length - exMain} also using it` : ''}</span></h3>`;
      if (ex.length) {
        h += '<table class="exam-table"><thead><tr><th>Paper</th><th>Topic</th><th>Relevant parts</th><th>Items</th></tr></thead><tbody>';
        ex.forEach(e => {
          const parts = (e.parts || []).filter(p => +p.chapter === c.num);
          const nodes = Array.from(new Set(parts.flatMap(p => p.nodes || []))).filter(id => byId.has(id));
          const isMain = e.primary_chapter === c.num;
          h += `<tr class="${isMain ? '' : 'also'}"><td class="yr"><a href="${esc(e.url)}" target="_blank" rel="noopener">${e.year} · Paper ${e.paper} · Q${esc(e.label)}</a>${isMain ? '' : `<div class="prim">mainly ch. ${esc(e.primary_chapter)}</div>`}</td><td>${esc(e.title || '')}</td><td class="parts">${parts.map(p => `<b>${esc(p.part)}</b> ${esc(p.what || '')}`).join('<br>') || '—'}</td><td><div class="chips">${nodes.slice(0, 6).map(id => chip(id)).join('')}</div></td></tr>`;
        });
        h += '</tbody></table>';
      } else h += '<p class="note-src">No Tripos question of 2017–2026 uses this chapter.</p>';
      h += '</section>';
    });
    h += `<p class="note-src rev-foot">Tripos papers: <a href="https://www.maths.cam.ac.uk/undergrad/pastpapers/past-ia-ib-and-ii-examination-papers" target="_blank" rel="noopener">Faculty past papers</a>. Example sheets: <a href="${esc(ES.source || 'https://www.dpmms.cam.ac.uk/study/II/Probability%2BMeasure/')}" target="_blank" rel="noopener">DPMMS course page</a>.</p>`;
    const body = $('#revisionsBody');
    body.innerHTML = h;
    body.addEventListener('click', e => { const b = e.target.closest('[data-rev-go]'); if (b) goTo(b.dataset.revGo); });
    typeset(body);
  }

  /* ------------------------------------------------------------ boot */
  function boot() {
    if (!window.cytoscape) { setTimeout(boot, 50); return; }
    if (window.cytoscapeDagre) { try { cytoscape.use(window.cytoscapeDagre); } catch (e) { /* already registered */ } }
    updateWhere(null);
    buildGraph();
    window.PMApp = { openItem, showTab, state, setLayout };
  }
  boot();
})();
