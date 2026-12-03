(window.PMWidgets = window.PMWidgets || {})['4.25'] = function (el) {
  // Tail criterion for uniform integrability: X_n = n 1_(0,1/n) (not UI) versus Y_n = n 1_(0,1/n^2) (UI).
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', orange: '#c4610f', orangeF: '#fbe5cf',
            red: '#b3261e', grey: '#6b6b6b', greyL: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var N = 30, KMAX = 25;
  el.innerHTML = '';
  function mk(tag, css, html) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function sv(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }
  function tx(x, y, s, attrs, parent) {
    var a = { x: x, y: y, 'font-size': 14, fill: C.ink };
    for (var k in attrs) a[k] = attrs[k];
    var e = sv('text', a, parent);
    e.textContent = s;
    return e;
  }
  function rich(x, y, parts, attrs) {
    var e = tx(x, y, '', attrs), cur = 0;
    parts.forEach(function (pt) {
      var t = document.createElementNS(NS, 'tspan'), st = pt[1] || '';
      var off = st.indexOf('sub') >= 0 ? 4 : (st === 'sup' ? -6 : 0);
      if (off !== cur) { t.setAttribute('dy', off - cur); cur = off; }
      if (st.indexOf('i') === 0) t.setAttribute('font-style', 'italic');
      if (off) t.setAttribute('font-size', 11);
      t.textContent = pt[0];
      e.appendChild(t);
    });
    return e;
  }
  var root = mk('div', 'font-family:' + FONT + ';color:' + C.ink + ';font-size:15px;line-height:1.4');
  el.appendChild(root);
  root.appendChild(mk('div', 'margin-bottom:6px',
    'Two families on (0, 1) with Lebesgue measure; one bar per member <i>n</i> = 1, …, ' + N + '. ' +
    'Bar height = E|<i>X</i>|; coloured = the tail E[|<i>X</i>|<b>1</b><sub>{|<i>X</i>| &gt; <i>K</i>}</sub>] ' +
    '(a member taking only the values 0 and <i>n</i> is entirely tail when <i>n</i> &gt; <i>K</i>). ' +
    'Uniformly integrable ⇔ the largest tail → 0 as <i>K</i> → ∞.'));
  var W = 640, H = 372;
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.style.cssText = 'width:100%;height:auto;display:block;background:#fff';
  root.appendChild(svg);
  var ctr = mk('div', 'margin-top:4px');
  root.appendChild(ctr);
  function slider(min, max, step, val) {
    var wrap = mk('label', 'display:flex;align-items:center;gap:10px;margin:3px 0');
    var span = mk('span', 'min-width:150px');
    var inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    inp.style.flex = '1';
    wrap.appendChild(span); wrap.appendChild(inp); ctr.appendChild(wrap);
    return { inp: inp, span: span };
  }
  var sK = slider(0, KMAX, 0.1, 6.5);
  var sN = slider(1, N, 1, 10);
  var out = mk('div', 'margin-top:4px;font-size:14px');
  root.appendChild(out);

  // two bar panels
  var top = 52, hb = 140, panels = [
    { x0: 40, fam: 'X', col: C.orange, colF: C.orange, h: function (n) { return 1; },
      title: [['𝒳: '], ['X', 'i'], ['n', 'isub'], [' = '], ['n', 'i'], [' 1'], ['(0, 1/n)', 'sub'], [',  E|'], ['X', 'i'], ['n', 'isub'], ['| = 1']] },
    { x0: 350, fam: 'Y', col: C.blue, colF: C.blue, h: function (n) { return 1 / n; },
      title: [['𝒴: '], ['Y', 'i'], ['n', 'isub'], [' = '], ['n', 'i'], [' 1'], ['(0, 1/n²)', 'sub'], [',  E|'], ['Y', 'i'], ['n', 'isub'], ['| = 1/'], ['n', 'i']] }
  ];
  var bw = 270 / N;
  panels.forEach(function (P) {
    P.g = sv('g', {});
    sv('line', { x1: P.x0, y1: top + hb, x2: P.x0 + 272, y2: top + hb, stroke: C.ink, 'stroke-width': 1.2 });
    sv('line', { x1: P.x0, y1: top + hb, x2: P.x0, y2: top - 6, stroke: C.ink, 'stroke-width': 1.2 });
    sv('line', { x1: P.x0 - 4, y1: top, x2: P.x0 + 4, y2: top, stroke: C.ink });
    tx(P.x0 - 8, top + 5, '1', { 'text-anchor': 'end' });
    tx(P.x0 - 8, top + hb + 5, '0', { 'text-anchor': 'end' });
    rich(P.x0 + 136, 22, P.title, { 'text-anchor': 'middle', 'font-size': 15, fill: P.col });
    [1, 10, 20, 30].forEach(function (n) {
      tx(P.x0 + (n - 0.5) * bw, top + hb + 16, String(n), { 'text-anchor': 'middle', 'font-size': 12, fill: C.grey });
    });
    rich(P.x0 + 272, top + hb + 30, [['member '], ['n', 'i']], { 'text-anchor': 'end', 'font-size': 13, fill: C.grey });
    P.bars = [];
    for (var n = 1; n <= N; n++) {
      var h = hb * P.h(n);
      P.bars.push(sv('rect', { x: P.x0 + (n - 1) * bw + 1, y: top + hb - h, width: bw - 2, height: Math.max(h, 0.8) }, P.g));
    }
    P.kline = sv('line', { stroke: C.red, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' });
    P.sup = tx(P.x0 + 136, 42, '', { 'text-anchor': 'middle', 'font-size': 14, fill: P.col });
  });

  // bottom plot: K -> sup of tails
  var bx0 = 40, bx1 = 610, by0 = 342, bh = 78;
  var KX = function (K) { return bx0 + (bx1 - bx0) * K / KMAX; };
  var VY = function (v) { return by0 - bh * v; };
  sv('line', { x1: bx0, y1: by0, x2: bx1 + 8, y2: by0, stroke: C.ink, 'stroke-width': 1.2 });
  sv('line', { x1: bx0, y1: by0, x2: bx0, y2: by0 - bh - 8, stroke: C.ink, 'stroke-width': 1.2 });
  tx(bx0 - 8, VY(1) + 5, '1', { 'text-anchor': 'end' });
  tx(bx0 - 8, by0 + 5, '0', { 'text-anchor': 'end' });
  tx(bx1 + 10, by0 + 5, 'K', { 'font-style': 'italic', 'font-size': 15 });
  tx(bx0 + 6, by0 - bh - 4, 'largest tail', { 'font-size': 13, fill: C.grey });
  [0, 5, 10, 15, 20, 25].forEach(function (K) {
    sv('line', { x1: KX(K), y1: by0, x2: KX(K), y2: by0 + 4, stroke: C.ink });
    if (K) tx(KX(K), by0 + 18, String(K), { 'text-anchor': 'middle', 'font-size': 12, fill: C.grey });
  });
  sv('line', { x1: KX(0), y1: VY(1), x2: KX(KMAX), y2: VY(1), stroke: C.orange, 'stroke-width': 2.4 });
  var d = '';
  for (var k = 0; k < KMAX; k++) {
    d += (k ? 'L' : 'M') + KX(k).toFixed(1) + ',' + VY(1 / (k + 1)).toFixed(1) + 'L' + KX(k + 1).toFixed(1) + ',' + VY(1 / (k + 1)).toFixed(1);
  }
  sv('path', { d: d, fill: 'none', stroke: C.blue, 'stroke-width': 2.4 });
  tx(KX(KMAX) - 4, VY(1) - 7, 'sup of tails over 𝒳: always 1 (not UI)', { 'text-anchor': 'end', fill: C.orange });
  tx(KX(KMAX) - 4, VY(1 / 26) - 8, 'sup over 𝒴: 1/(⌊K⌋ + 1) → 0 (UI)', { 'text-anchor': 'end', fill: C.blue });
  var kmark = sv('line', { y1: by0, y2: by0 - bh - 6, stroke: C.red, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' });
  var dotX = sv('circle', { r: 4.5, fill: C.orange });
  var dotY = sv('circle', { r: 4.5, fill: C.blue });

  function draw() {
    var K = +sK.inp.value, sel = +sN.inp.value;
    sK.span.innerHTML = 'level <i>K</i> = ' + K.toFixed(1);
    sN.span.innerHTML = 'highlight member <i>n</i> = ' + sel;
    panels.forEach(function (P) {
      for (var n = 1; n <= N; n++) {
        var tail = n > K, r = P.bars[n - 1];
        r.setAttribute('fill', tail ? P.colF : C.greyL);
        r.setAttribute('fill-opacity', tail ? 0.85 : 1);
        r.setAttribute('stroke', n === sel ? C.ink : (tail ? P.col : C.grey));
        r.setAttribute('stroke-width', n === sel ? 2 : 0.6);
      }
      var xk = P.x0 + Math.min(K, N) * bw;
      P.kline.setAttribute('x1', xk); P.kline.setAttribute('x2', xk);
      P.kline.setAttribute('y1', top - 6); P.kline.setAttribute('y2', top + hb);
    });
    var supY = 1 / (Math.floor(K) + 1);
    panels[0].sup.textContent = 'largest tail = 1';
    panels[1].sup.textContent = 'largest tail = 1/' + (Math.floor(K) + 1) + ' ≈ ' + supY.toFixed(3);
    kmark.setAttribute('x1', KX(K)); kmark.setAttribute('x2', KX(K));
    dotX.setAttribute('cx', KX(K)); dotX.setAttribute('cy', VY(1));
    dotY.setAttribute('cx', KX(K)); dotY.setAttribute('cy', VY(supY));
    var tX = sel > K ? 1 : 0, tY = sel > K ? 1 / sel : 0;
    out.innerHTML = 'member <i>n</i> = ' + sel + ': ' +
      '<span style="color:' + C.orange + '">tail of <i>X<sub>n</sub></i> = ' + tX + '</span>, ' +
      '<span style="color:' + C.blue + '">tail of <i>Y<sub>n</sub></i> = ' + (tY ? '1/' + sel + ' ≈ ' + tY.toFixed(3) : '0') + '</span>' +
      ' (nonzero exactly when <i>n</i> &gt; <i>K</i>). Bounded in L¹ is not enough: the tails of 𝒳 never shrink.';
  }
  sK.inp.addEventListener('input', draw);
  sN.inp.addEventListener('input', draw);
  draw();
};
