(window.PMWidgets = window.PMWidgets || {})['3.4'] = function (el) {
  'use strict';
  // Monotone convergence: dyadic simple approximations f_n = min(2^-n floor(2^n f), n) increase to f,
  // and their integrals increase to the integral of f.
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', orange: '#c4610f', purple: '#7b2d8e',
            grey: '#6b6b6b', greyL: '#e9e9ee' };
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
    var t = mk('text', { x: x, y: y, 'font-size': opt.size || 14, 'text-anchor': opt.anchor || 'middle',
                         fill: opt.fill || C.ink, 'font-family': FONT }, parent);
    if (opt.italic) t.setAttribute('font-style', 'italic');
    t.textContent = s;
    return t;
  }

  var FUNCS = [
    { label: '<i>f</i> = <i>x</i><sup>\u22121/2</sup> (unbounded)', ymax: 8.6, total: 2, yt: [1, 2, 4, 6, 8], lab: [0.03, 6.2, 'start'],
      f: function (x) { return 1 / Math.sqrt(x); },
      integral: function (n) {           // layer cake: sum_j 2^-n mu(f >= j 2^-n), mu(f >= y) = min(1, 1/y^2)
        var p = Math.pow(2, n), q = Math.pow(4, n), s = 0;
        for (var j = 1; j <= n * p; j++) s += Math.min(1, q / (j * j));
        return s / p;
      } },
    { label: '<i>f</i> = 1 + <i>x</i> + 0.6 sin 4\u03c0<i>x</i> (bounded)', ymax: 2.9, total: 1.5, yt: [1, 2], lab: [0.62, 2.38, 'middle'],
      f: function (x) { return 1 + x + 0.6 * Math.sin(4 * Math.PI * x); },
      integral: function (n) {           // fine midpoint rule on the step function
        var N = 20000, p = Math.pow(2, n), s = 0;
        for (var k = 0; k < N; k++) s += Math.min(n, Math.floor(p * this.f((k + 0.5) / N)) / p);
        return s / N;
      } }
  ];
  var cur = 0, n = 2, NMAX = 8;

  h('div', 'font-size:15px;margin:0 0 6px 0;line-height:1.35', el,
    'The dyadic simple functions <i>f<sub>n</sub></i> = min(2<sup>\u2212<i>n</i></sup>\u230a2<sup><i>n</i></sup><i>f</i>\u230b, <i>n</i>) ' +
    'increase to <i>f</i>; by monotone convergence their integrals (shaded areas) increase to \u03bc(<i>f</i>).');
  var bar = h('div', 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:4px;font-size:14px', el);
  var btns = FUNCS.map(function (F, i) {
    var b = h('button', 'font-family:inherit;font-size:13px;padding:3px 8px;border-radius:5px;cursor:pointer;border:1px solid ' + C.blue, bar, F.label);
    b.type = 'button';
    b.addEventListener('click', function () { cur = i; redraw(true); });
    return b;
  });
  var lab = h('span', 'margin-left:4px', bar, '<i>n</i> =');
  var slider = h('input', 'width:120px;vertical-align:middle', bar);
  slider.type = 'range'; slider.min = 1; slider.max = NMAX; slider.step = 1; slider.value = n;
  slider.setAttribute('aria-label', 'n');
  var nval = h('b', 'min-width:1.2em;display:inline-block', bar, String(n));
  slider.addEventListener('input', function () { n = +slider.value; redraw(false); });

  var W = 640, H = 290;
  var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'img',
                        'aria-label': 'Dyadic approximations of f and their integrals' }, el);
  svg.style.display = 'block'; svg.style.maxWidth = W + 'px'; svg.style.background = '#fff';
  var readout = h('div', 'font-size:15px;margin-top:4px;min-height:1.4em', el);

  // main plot geometry
  var X0 = 55, X1 = 395, Y0 = 250, Y1 = 22;
  // inset geometry
  var I0 = 455, I1 = 612, J0 = 250, J1 = 40;
  var gStatic = mk('g', {}, svg), gLevels = mk('g', {}, svg), gArea = mk('g', {}, svg),
      gCurve = mk('g', {}, svg), gInset = mk('g', {}, svg);

  function px(x) { return X0 + x * (X1 - X0); }
  function py(y, F) { return Y0 - y * (Y0 - Y1) / F.ymax; }
  function fn(F, x, m) { var p = Math.pow(2, m); return Math.min(m, Math.floor(p * F.f(x)) / p); }
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }

  function drawStatic(F) {
    clear(gStatic); clear(gCurve);
    mk('line', { x1: X0, y1: Y0, x2: X1 + 14, y2: Y0, stroke: C.ink, 'stroke-width': 1.2 }, gStatic);
    mk('line', { x1: X0, y1: Y0, x2: X0, y2: Y1 - 6, stroke: C.ink, 'stroke-width': 1.2 }, gStatic);
    txt(gStatic, X1 + 22, Y0 + 5, 'x', { italic: true, size: 15 });
    txt(gStatic, X0, Y0 + 18, '0', { size: 13 });
    txt(gStatic, X1, Y0 + 18, '1', { size: 13 });
    F.yt.forEach(function (t) {
      mk('line', { x1: X0 - 4, y1: py(t, F), x2: X0, y2: py(t, F), stroke: C.ink }, gStatic);
      txt(gStatic, X0 - 8, py(t, F) + 4, String(t), { size: 13, anchor: 'end' });
    });
    var d = '', first = true;
    for (var k = 0; k <= 700; k++) {
      var x = 0.0005 + 0.9995 * k / 700, y = F.f(x);
      if (y > F.ymax) continue;
      d += (first ? 'M' : 'L') + px(x).toFixed(1) + ',' + py(y, F).toFixed(1);
      first = false;
    }
    mk('path', { d: d, fill: 'none', stroke: C.ink, 'stroke-width': 2 }, gCurve);
    txt(gCurve, px(F.lab[0]) + (F.lab[2] === 'start' ? 12 : 0), py(F.lab[1], F), 'f', { italic: true, size: 16, anchor: F.lab[2] });
    // inset axes
    mk('line', { x1: I0, y1: J0, x2: I1, y2: J0, stroke: C.ink, 'stroke-width': 1.1 }, gStatic);
    mk('line', { x1: I0, y1: J0, x2: I0, y2: J1 - 8, stroke: C.ink, 'stroke-width': 1.1 }, gStatic);
    var ty = J0 - F.total * (J0 - J1) / (1.12 * F.total);
    mk('line', { x1: I0, y1: ty, x2: I1, y2: ty, stroke: C.ink, 'stroke-dasharray': '5,4' }, gStatic);
    txt(gStatic, I1, ty - 7, '\u03bc(f) = ' + F.total, { size: 13, anchor: 'end' });
    for (var m = 1; m <= NMAX; m++) txt(gStatic, ix(m), J0 + 17, String(m), { size: 12 });
    txt(gStatic, I1 + 6, J0 + 4, 'n', { italic: true, size: 14, anchor: 'start' });
    txt(gStatic, (I0 + I1) / 2, J1 - 18, 'integrals \u03bc(f\u2099)', { size: 13, fill: C.blue });
  }
  function ix(m) { return I0 + (m - 0.4) * (I1 - I0) / (NMAX + 0.2); }
  function iy(v, F) { return J0 - v * (J0 - J1) / (1.12 * F.total); }

  function redraw(full) {
    var F = FUNCS[cur];
    btns.forEach(function (b, i) {
      b.style.background = i === cur ? C.blue : '#fff';
      b.style.color = i === cur ? '#fff' : C.blue;
    });
    if (full) drawStatic(F);
    nval.textContent = String(n);
    clear(gLevels); clear(gArea); clear(gInset);
    if (n <= 3) {                         // the dyadic levels j/2^n
      var p = Math.pow(2, n);
      for (var j = 1; j <= n * p && j / p <= F.ymax; j++)
        mk('line', { x1: X0, y1: py(j / p, F), x2: X1, y2: py(j / p, F), stroke: C.grey,
                     'stroke-width': 0.6, 'stroke-dasharray': '2,3' }, gLevels);
    }
    var N = 680, d = 'M' + X0 + ',' + Y0;
    for (var k = 0; k < N; k++) {
      var y = py(fn(F, (k + 0.5) / N, n), F);
      d += ' L' + px(k / N).toFixed(2) + ',' + y.toFixed(1) + ' L' + px((k + 1) / N).toFixed(2) + ',' + y.toFixed(1);
    }
    d += ' L' + X1 + ',' + Y0 + ' Z';
    mk('path', { d: d, fill: C.blueF, stroke: C.blue, 'stroke-width': 1.1 }, gArea);
    var vals = [];
    for (var m = 1; m <= n; m++) vals.push(F.integral(m));
    var pl = vals.map(function (v, i) { return ix(i + 1).toFixed(1) + ',' + iy(v, F).toFixed(1); }).join(' ');
    mk('polyline', { points: pl, fill: 'none', stroke: C.blue, 'stroke-opacity': 0.5 }, gInset);
    vals.forEach(function (v, i) {
      mk('circle', { cx: ix(i + 1), cy: iy(v, F), r: i === n - 1 ? 5 : 3.5, fill: C.blue }, gInset);
    });
    var v = vals[n - 1];
    readout.innerHTML = '<span style="color:' + C.blue + '">\u03bc(<i>f</i><sub>' + n + '</sub>) = ' + v.toFixed(4) +
      '</span> &nbsp;\u2264&nbsp; \u03bc(<i>f</i>) = ' + F.total +
      ' &nbsp; <span style="color:' + C.grey + '">(gap ' + (F.total - v).toFixed(4) + ')</span>';
  }
  redraw(true);
};
