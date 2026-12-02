(window.PMWidgets = window.PMWidgets || {})['2.22'] = function (el) {
  // Three sequences on Omega = [0,1] with Lebesgue measure (the examples pictured before Theorem 2.22).
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', orange: '#c4610f', orangeF: '#fbe5cf',
            purple: '#7b2d8e', green: '#2e7d32', red: '#b3261e', grey: '#6b6b6b', greyL: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  el.innerHTML = '';
  el.style.fontFamily = FONT;
  el.style.color = C.ink;

  function mk(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  // text with a little math markup: inside $...$ letters are italic, _x / _{..} subscripts, ^x / ^{..} superscripts, \one = bold 1
  function rich(parent, x, y, s, size, color, anchor) {
    size = size || 14;
    var t = mk('text', { x: x, y: y, 'font-size': size, fill: color || C.ink, 'text-anchor': anchor || 'start', 'font-family': FONT }, parent);
    var cur = 0;
    function put(str, it, off, fs, bold) {
      var sp = mk('tspan', {}, t);
      if (off - cur) sp.setAttribute('dy', (off - cur).toFixed(2));
      cur = off;
      if (fs !== size) sp.setAttribute('font-size', fs.toFixed(1));
      if (it) sp.setAttribute('font-style', 'italic');
      if (bold) sp.setAttribute('font-weight', 'bold');
      sp.textContent = str;
    }
    function math(m, off, fs) {
      var i = 0;
      function grp() {
        if (m[i] !== '{') return m[i++];
        var d = 1, j = i + 1;
        while (d) { if (m[j] === '{') d++; else if (m[j] === '}') d--; j++; }
        var g = m.slice(i + 1, j - 1); i = j; return g;
      }
      while (i < m.length) {
        var c = m[i];
        if (m.substr(i, 4) === '\\one') { put('1', false, off, fs, true); i += 4; }
        else if (c === '_') { i++; math(grp(), off + 0.28 * fs, 0.72 * fs); }
        else if (c === '^') { i++; math(grp(), off - 0.38 * fs, 0.72 * fs); }
        else { put(c === '-' ? '\u2212' : c, /[A-Za-z\u03B1-\u03C9]/.test(c), off, fs); i++; }
      }
    }
    s.split('$').forEach(function (part, k) {
      if (k % 2 === 0) { if (part) put(part, false, 0, size); } else math(part, 0, size);
    });
    if (cur) mk('tspan', { dy: (-cur).toFixed(2) }, t).textContent = '';
    return t;
  }

  var intro = document.createElement('div');
  intro.style.cssText = 'font-size:15px;margin:2px 0 8px 0;line-height:1.35';
  intro.innerHTML = 'Three sequences on \u03A9 = [0,1] with length as probability. Move <i>n</i> to see each ' +
    '<i>X<sub>n</sub></i> (left) and its bad set {|<i>X<sub>n</sub></i> \u2212 <i>X</i>| &gt; \u00BD} (red); move ' +
    '<i>\u03C9</i> to follow one sample path <i>X</i><sub>1</sub>(\u03C9), \u2026, <i>X<sub>n</sub></i>(\u03C9) (middle).';
  el.appendChild(intro);

  var ctr = document.createElement('div');
  ctr.style.cssText = 'display:flex;flex-wrap:wrap;gap:18px;align-items:center;font-size:15px;margin-bottom:6px';
  function slider(label, min, max, step, val) {
    var w = document.createElement('label');
    w.style.cssText = 'display:flex;align-items:center;gap:6px';
    var s = document.createElement('span'); s.innerHTML = label; w.appendChild(s);
    var r = document.createElement('input');
    r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = val; r.style.width = '170px';
    w.appendChild(r);
    var v = document.createElement('span'); v.style.minWidth = '46px'; w.appendChild(v);
    ctr.appendChild(w);
    return { input: r, out: v };
  }
  var sn = slider('<i>n</i> =', 1, 64, 1, 6);
  var sw = slider('<i>\u03C9</i> =', 0, 0.999, 0.001, 0.68);
  el.appendChild(ctr);

  var W = 640, RH = 110, H = 3 * RH + 30;
  var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: 'display:block;max-width:' + W + 'px' });
  el.appendChild(svg);
  var g = mk('g', {}, svg);

  function tw(n, w) { var k = Math.floor(Math.log2(n)), j = n - Math.pow(2, k), h = Math.pow(2, -k);
    return (j * h <= w && w < (j + 1) * h) ? 1 : 0; }
  var EX = [
    { name: '(a) shrinking bump $X_n = \\one_{[0,1/n)}$, $X = 0$', X: function (n, w) { return w < 1 / n ? 1 : 0; },
      L: function () { return 0; }, p: function (n) { return 1 / n; },
      verdict: '$X_n(\u03C9) \u2192 0$ for every $\u03C9$ > 0: a.s. and in probability' },
    { name: '(b) typewriter $X_{2^k+j} = \\one_{[j2^{-k},(j+1)2^{-k})}$, $X = 0$', X: tw, L: function () { return 0; },
      p: function (n) { return Math.pow(2, -Math.floor(Math.log2(n))); },
      verdict: 'in probability, yet $X_n(\u03C9)$ hits 1 once per level $k$: no a.s. limit' },
    { name: '(c) swapped uniform $X_n = \u03C9$ or $1-\u03C9$, $X = \u03C9$', X: function (n, w) { return n % 2 === 0 ? w : 1 - w; },
      L: function (w) { return w; }, p: function (n) { return n % 2 === 0 ? 0 : 0.5; },
      verdict: 'every $X_n$ is Unif(0,1): in distribution, not in probability' }
  ];

  function render() {
    if (!document.body.contains(el)) return;
    var n = +sn.input.value, w = +sw.input.value;
    sn.out.textContent = n; sw.out.textContent = w.toFixed(3);
    while (g.firstChild) g.removeChild(g.firstChild);
    rich(g, 100, 14, 'the function $X_n$ on [0,1]', 13, C.grey, 'middle');
    rich(g, 345, 14, 'sample path $X_1(\u03C9)$, \u2026, $X_n(\u03C9)$', 13, C.grey, 'middle');
    rich(g, 568, 14, '\u2119(|$X_n - X$| > \u00BD)', 13, C.grey, 'middle');
    EX.forEach(function (ex, r) {
      var y0 = 24 + r * RH, ph = 56, top = y0 + 22, bot = top + ph;
      rich(g, 4, y0 + 11, ex.name, 13.5, C.purple);
      var x0 = 14, x1 = 186;
      var X = function (v) { return x0 + v * (x1 - x0); }, Y = function (v) { return bot - v * ph; };
      mk('rect', { x: x0, y: top, width: x1 - x0, height: ph, fill: '#fafafc', stroke: C.greyL }, g);
      var N = 400, d = '';
      for (var i = 0; i <= N; i++) {
        var s = i / N, v = ex.X(n, Math.min(s, 0.99999));
        d += (i ? 'L' : 'M') + X(s).toFixed(1) + ' ' + Y(v).toFixed(1);
        if (i < N && Math.abs(ex.X(n, (i + 0.5) / N) - ex.L((i + 0.5) / N)) > 0.5)
          mk('rect', { x: X(s) - 0.2, y: bot + 2, width: (x1 - x0) / N + 0.4, height: 5, fill: C.red }, g);
      }
      if (r === 2) mk('path', { d: 'M' + X(0) + ' ' + Y(0) + 'L' + X(1) + ' ' + Y(1), stroke: C.green, 'stroke-dasharray': '4 3', fill: 'none' }, g);
      mk('path', { d: d, stroke: C.blue, 'stroke-width': 2, fill: 'none' }, g);
      mk('line', { x1: X(w), y1: top - 3, x2: X(w), y2: bot + 8, stroke: C.orange, 'stroke-dasharray': '3 3' }, g);
      // middle: the sample path k -> X_k(omega)
      var m0 = 214, m1 = 476, M = Math.max(n, 8);
      var MX = function (k) { return m0 + (k - 0.5) / M * (m1 - m0); };
      mk('rect', { x: m0, y: top, width: m1 - m0, height: ph, fill: '#fafafc', stroke: C.greyL }, g);
      var lim = ex.L(w);
      mk('line', { x1: m0, y1: Y(lim), x2: m1, y2: Y(lim), stroke: C.green, 'stroke-dasharray': '5 3' }, g);
      for (var k = 1; k <= n; k++) {
        var val = ex.X(k, w);
        mk('circle', { cx: MX(k), cy: Y(val), r: n > 40 ? 2.2 : 3, fill: Math.abs(val - lim) > 0.5 ? C.red : C.orange }, g);
      }
      rich(g, m1 + 4, Y(lim) + 4, '$X$(\u03C9)', 12, C.green);
      // right: probability of the bad set
      var p = ex.p(n), b0 = 518, b1 = 618;
      mk('rect', { x: b0, y: top + 16, width: b1 - b0, height: 14, fill: C.greyL }, g);
      mk('rect', { x: b0, y: top + 16, width: p * (b1 - b0), height: 14, fill: C.red }, g);
      rich(g, (b0 + b1) / 2, top + 50, p.toFixed(3), 14, C.red, 'middle');
      rich(g, 214, bot + 22, ex.verdict, 13, C.ink);
    });
  }
  sn.input.addEventListener('input', render);
  sw.input.addEventListener('input', render);
  render();
};
