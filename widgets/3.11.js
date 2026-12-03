(window.PMWidgets = window.PMWidgets || {})['3.11'] = function (el) {
  'use strict';
  // Dominated convergence: compare mu(f_n) with mu(lim f_n) for a dominated sequence and two
  // undominated ones; the envelope sup_{k<=n} f_k shows whether an integrable dominating g exists.
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', purple: '#7b2d8e', green: '#2e7d32',
            greenF: '#dcefdc', red: '#b3261e', grey: '#6b6b6b' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  while (el.firstChild) el.removeChild(el.firstChild);
  el.style.fontFamily = FONT;
  el.style.color = C.ink;

  function mk(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, css, parent, html) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, opt) {
    opt = opt || {};
    var t = mk('text', { x: x, y: y, 'font-size': opt.size || 13, 'text-anchor': opt.anchor || 'middle',
                         fill: opt.fill || C.ink, 'font-family': FONT }, parent);
    if (opt.italic) t.setAttribute('font-style', 'italic');
    t.textContent = s;
    return t;
  }
  function harm(n) { var s = 0; for (var k = 1; k <= n; k++) s += 1 / k; return s; }

  var EX = [
    { name: 'dominated: (1 + <i>x</i>/<i>n</i>)<sup>\u2212<i>n</i></sup>', nmin: 2, xmax: 8, ymax: 1.08,
      xt: [0, 2, 4, 6, 8], yt: [0.5, 1],
      f: function (x, n) { return Math.pow(1 + x / n, -n); },
      lim: function (x) { return Math.exp(-x); },
      env: function (x, n) { return Math.pow(1 + x / 2, -2); },     // sup_{2<=k<=n} f_k = f_2
      I: function (n) { return n / (n - 1); }, Ilim: 1, Ienv: function () { return 2; },
      note: 'Every <i>f<sub>n</sub></i> lies under <i>g</i> = (1 + <i>x</i>/2)<sup>\u22122</sup> with \u03bc(<i>g</i>) = 2 &lt; \u221e: ' +
            'dominated convergence applies and \u03bc(<i>f<sub>n</sub></i>) = <i>n</i>/(<i>n</i>\u22121) \u2192 1 = \u03bc(<i>e</i><sup>\u2212<i>x</i></sup>).' },
    { name: 'concentrating: <i>n</i>\u00b7<b>1</b><sub>(0,1/<i>n</i>)</sub>', nmin: 1, xmax: 1.05, ymax: 12.8,
      xt: [0, 0.5, 1], yt: [2, 4, 6, 8, 10, 12],
      f: function (x, n) { return (x > 0 && x < 1 / n) ? n : 0; },
      lim: function () { return 0; },
      env: function (x, n) { if (x <= 0 || x >= 1) return 0; return Math.min(n, Math.ceil(1 / x) - 1); },
      I: function () { return 1; }, Ilim: 0, Ienv: function (n) { return harm(n); },
      note: 'Each bump has area 1 but <i>f<sub>n</sub></i> \u2192 0 pointwise. The envelope sup<sub><i>k</i>\u2264<i>n</i></sub> <i>f<sub>k</sub></i> has ' +
            '\u03bc = 1 + \u00bd + \u22ef + 1/<i>n</i> \u2192 \u221e, so sup<sub><i>k</i></sub> <i>f<sub>k</sub></i> \u2248 1/<i>x</i> is not integrable: no integrable <i>g</i> dominates, and the conclusion fails.' },
    { name: 'escaping: <b>1</b><sub>(<i>n</i>,<i>n</i>+1)</sub>', nmin: 1, xmax: 14, ymax: 1.35,
      xt: [0, 2, 4, 6, 8, 10, 12, 14], yt: [1],
      f: function (x, n) { return (x > n && x < n + 1) ? 1 : 0; },
      lim: function () { return 0; },
      env: function (x, n) { return (x > 1 && x < n + 1) ? 1 : 0; },
      I: function () { return 1; }, Ilim: 0, Ienv: function (n) { return n; },
      note: 'The unit block slides off to infinity: <i>f<sub>n</sub></i> \u2192 0 everywhere while \u03bc(<i>f<sub>n</sub></i>) = 1. ' +
            'Any dominating function is \u2265 <b>1</b><sub>(1,\u221e)</sub> almost everywhere, which is not integrable.' }
  ];
  var cur = 0, n = 3, NMAX = 12;

  h('div', 'font-size:15px;margin:0 0 6px 0;line-height:1.35', el,
    'Dominated convergence: can we swap limit and integral? Move <i>n</i> and compare \u03bc(<i>f<sub>n</sub></i>) with ' +
    '\u03bc(lim <i>f<sub>n</sub></i>); the dashed envelope sup<sub><i>k</i>\u2264<i>n</i></sub> <i>f<sub>k</sub></i> is the smallest possible dominating function.');
  var bar = h('div', 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:4px;font-size:14px', el);
  var btns = EX.map(function (E, i) {
    var b = h('button', 'font-family:inherit;font-size:13px;padding:3px 7px;border-radius:5px;cursor:pointer;border:1px solid ' + C.blue, bar, E.name);
    b.type = 'button';
    b.addEventListener('click', function () { cur = i; if (n < EX[i].nmin) n = EX[i].nmin; redraw(); });
    return b;
  });
  var row2 = h('div', 'display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:2px', el);
  h('span', '', row2, '<i>n</i> =');
  var slider = h('input', 'width:220px;vertical-align:middle', row2);
  slider.type = 'range'; slider.min = 1; slider.max = NMAX; slider.step = 1; slider.value = n;
  slider.setAttribute('aria-label', 'n');
  var nval = h('b', 'min-width:1.4em;display:inline-block', row2, String(n));
  slider.addEventListener('input', function () { n = Math.max(+slider.value, EX[cur].nmin); redraw(); });

  var W = 640, H = 250;
  var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'img',
                        'aria-label': 'A sequence of functions, its limit and its envelope' }, el);
  svg.style.display = 'block'; svg.style.maxWidth = W + 'px'; svg.style.background = '#fff';
  var readout = h('div', 'font-size:15px;margin-top:4px;line-height:1.45', el);
  var note = h('div', 'font-size:13.5px;color:' + C.grey + ';margin-top:4px;line-height:1.35', el);

  var X0 = 50, X1 = 610, Y0 = 215, Y1 = 14;
  var g = mk('g', {}, svg);

  function path(E, F, a, b, N) {
    var d = '';
    for (var k = 0; k <= N; k++) {
      var x = a + (b - a) * k / N;
      d += (k ? ' L' : 'M') + px(E, x).toFixed(1) + ',' + py(E, F(x)).toFixed(1);
    }
    return d;
  }
  function px(E, x) { return X0 + x * (X1 - X0) / E.xmax; }
  function py(E, y) { return Y0 - Math.min(y, E.ymax) * (Y0 - Y1) / E.ymax; }

  function redraw() {
    var E = EX[cur];
    if (n < E.nmin) n = E.nmin;
    slider.min = E.nmin; slider.value = n; nval.textContent = String(n);
    btns.forEach(function (b, i) {
      b.style.background = i === cur ? C.blue : '#fff';
      b.style.color = i === cur ? '#fff' : C.blue;
    });
    while (g.firstChild) g.removeChild(g.firstChild);
    var N = 900;
    // envelope sup_{k<=n} f_k (filled for the dominated example)
    var envF = function (x) { return E.env(x, n); };
    var stepEnv = cur !== 0;
    var dEnv = 'M' + px(E, 0).toFixed(1) + ',' + Y0;
    for (var k = 0; k < N; k++) {           // drawn as steps so that jumps stay vertical
      var x = E.xmax * (k + 0.5) / N, yy = py(E, envF(x)).toFixed(1);
      dEnv += ' L' + px(E, E.xmax * k / N).toFixed(1) + ',' + yy + ' L' + px(E, E.xmax * (k + 1) / N).toFixed(1) + ',' + yy;
    }
    dEnv += ' L' + px(E, E.xmax).toFixed(1) + ',' + Y0 + ' Z';
    mk('path', { d: dEnv, fill: cur === 0 ? C.greenF : '#fbe9e7', stroke: 'none' }, g);
    // current f_n
    var dF = 'M' + px(E, 0).toFixed(1) + ',' + Y0;
    for (k = 0; k < N; k++) {
      x = E.xmax * (k + 0.5) / N; yy = py(E, E.f(x, n)).toFixed(1);
      dF += ' L' + px(E, E.xmax * k / N).toFixed(1) + ',' + yy + ' L' + px(E, E.xmax * (k + 1) / N).toFixed(1) + ',' + yy;
    }
    dF += ' L' + px(E, E.xmax).toFixed(1) + ',' + Y0 + ' Z';
    mk('path', { d: dF, fill: C.blueF, stroke: C.blue, 'stroke-width': 1.6, 'fill-opacity': 0.85 }, g);
    mk('path', { d: dEnv.replace(/ Z$/, ''), fill: 'none', stroke: cur === 0 ? C.green : C.red,
                 'stroke-width': 1.7, 'stroke-dasharray': '6,4' }, g);
    // limit
    mk('path', { d: path(E, E.lim, 0, E.xmax, 300), fill: 'none', stroke: C.purple, 'stroke-width': 2.6 }, g);
    // axes
    mk('line', { x1: X0, y1: Y0, x2: X1 + 14, y2: Y0, stroke: C.ink, 'stroke-width': 1.2 }, g);
    mk('line', { x1: X0, y1: Y0, x2: X0, y2: Y1 - 4, stroke: C.ink, 'stroke-width': 1.2 }, g);
    txt(g, X1 + 22, Y0 + 4, 'x', { italic: true, size: 15 });
    E.xt.forEach(function (t) {
      mk('line', { x1: px(E, t), y1: Y0, x2: px(E, t), y2: Y0 + 4, stroke: C.ink }, g);
      txt(g, px(E, t), Y0 + 18, String(t));
    });
    E.yt.forEach(function (t) {
      mk('line', { x1: X0 - 4, y1: py(E, t), x2: X0, y2: py(E, t), stroke: C.ink }, g);
      txt(g, X0 - 8, py(E, t) + 4, String(t), { anchor: 'end' });
    });
    // legend
    var lx = X1 - 150, ly = Y1 + 10;
    [[C.blue, 'f\u2099 (current)', ''], [C.purple, 'lim f\u2099', ''],
     [cur === 0 ? C.green : C.red, 'sup over k \u2264 n of f\u2096', '6,4']].forEach(function (L, i) {
      mk('line', { x1: lx, y1: ly + 18 * i, x2: lx + 24, y2: ly + 18 * i, stroke: L[0], 'stroke-width': 2.2,
                   'stroke-dasharray': L[2] || 'none' }, g);
      txt(g, lx + 30, ly + 18 * i + 4, L[1], { anchor: 'start', fill: L[0] });
    });
    var Ienv = E.Ienv(n);
    readout.innerHTML =
      '<span style="color:' + C.blue + '">\u03bc(<i>f</i><sub>' + n + '</sub>) = ' + E.I(n).toFixed(4) + '</span>' +
      ' &nbsp;&nbsp; <span style="color:' + C.purple + '">\u03bc(lim <i>f<sub>n</sub></i>) = ' + E.Ilim + '</span>' +
      ' &nbsp;&nbsp; <span style="color:' + (cur === 0 ? C.green : C.red) + '">\u03bc(sup<sub><i>k</i>\u2264' + n +
      '</sub> <i>f<sub>k</sub></i>) = ' + (Math.round(Ienv * 1e4) / 1e4) + (cur === 0 ? ' &lt; \u221e' : ' \u2192 \u221e') + '</span>';
    note.innerHTML = E.note;
  }
  redraw();
};
