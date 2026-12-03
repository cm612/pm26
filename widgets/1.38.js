(window.PMWidgets = window.PMWidgets || {})['1.38'] = function (el) {
  // Borel\u2013Cantelli in action: independent events A_n with P(A_n) = n^(-alpha), n = 1..10^5.
  // The same uniforms U_n are kept while alpha moves (A_n = {U_n < n^-alpha}), so events thin out monotonically.
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', orange: '#c4610f', purple: '#7b2d8e', green: '#2e7d32',
            red: '#b3261e', grey: '#6b6b6b', light: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var NS = 'http://www.w3.org/2000/svg', NMAX = 100000, PATHS = 6, AMIN = 0.5;
  var PCOL = [C.blue, C.orange, C.green, C.purple, C.red, C.grey];
  var W = 640, H = 404, L = 64, R = 616;
  var alpha = 1, samples = [];

  function mk(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  // SVG text from pieces: [string, 'i' italic | 's' italic subscript | 'S' upright subscript | '' roman]
  function stext(attrs, pieces) {
    var t = mk('text', attrs, svg), shifted = false;
    pieces.forEach(function (p) {
      var a = {};
      if (p[1] === 'i' || p[1] === 's') a['font-style'] = 'italic';
      if (p[1] === 's' || p[1] === 'S') { a.dy = 4; a['font-size'] = 0.72 * attrs['font-size']; shifted = true; }
      else if (shifted) { a.dy = -4; shifted = false; }
      mk('tspan', a, t, p[0]);
    });
    return t;
  }
  function html(tag, css, parent, inner) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (inner != null) e.innerHTML = inner;
    if (parent) parent.appendChild(e);
    return e;
  }
  function resample() {            // keep only n with U_n < n^-AMIN: a superset of the events for every alpha >= AMIN
    samples = [];
    for (var j = 0; j < PATHS; j++) {
      var ns = [], us = [];
      for (var n = 1; n <= NMAX; n++) {
        var u = Math.random();
        if (u < Math.pow(n, -AMIN)) { ns.push(n); us.push(u); }
      }
      samples.push({ n: ns, u: us });
    }
  }
  function events(j) {
    var s = samples[j], out = [];
    for (var i = 0; i < s.n.length; i++) if (s.u[i] < Math.pow(s.n[i], -alpha)) out.push(s.n[i]);
    return out;
  }
  var X = function (n) { return L + (R - L) * Math.log(n) / Math.log(NMAX); };

  // ---------- DOM
  el.innerHTML = '';
  el.style.fontFamily = FONT;
  el.style.color = C.ink;
  html('div', 'font-size:15px;line-height:1.4;margin:0 0 8px 0', el,
    'Independent events with P(<i>A<sub>n</sub></i>) = <i>n</i><sup>\u2212<i>\u03b1</i></sup>, ' +
    '<i>n</i> \u2264 10<sup>5</sup>. Each row is one outcome <i>\u03c9</i>; a tick at <i>n</i> means ' +
    '<i>\u03c9</i> \u2208 <i>A<sub>n</sub></i> (log scale). The series \u03a3 P(<i>A<sub>n</sub></i>) ' +
    'diverges exactly when <i>\u03b1</i> \u2264 1.');
  var ctr = html('div', 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:15px;margin-bottom:4px', el);
  var lab = html('span', 'min-width:78px', ctr, '');
  var slider = html('input', 'flex:1 1 160px;accent-color:' + C.blue, ctr);
  slider.type = 'range'; slider.min = AMIN; slider.max = 2; slider.step = 0.05; slider.value = alpha;
  slider.setAttribute('aria-label', 'exponent alpha');
  function button(txt, fn) {
    var b = html('button', 'font:inherit;font-size:14px;padding:2px 10px;border:1px solid ' + C.grey +
      ';border-radius:6px;background:#fff;color:' + C.ink + ';cursor:pointer', ctr, txt);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  button('<i>\u03b1</i> = 1 &nbsp;(1/<i>n</i>)', function () { alpha = 1; slider.value = 1; draw(); });
  button('<i>\u03b1</i> = 2 &nbsp;(1/<i>n</i><sup>2</sup>)', function () { alpha = 2; slider.value = 2; draw(); });
  button('resample', function () { resample(); draw(); });
  var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'img',
    'aria-label': 'simulated occurrences of the events and their running counts',
    'font-family': FONT, style: 'display:block;background:#fff' }, el);
  var status = html('div', 'font-size:15px;line-height:1.4;margin-top:4px;min-height:42px', el, '');
  slider.addEventListener('input', function () { alpha = parseFloat(slider.value); draw(); });

  function axisX(y) {
    mk('line', { x1: L, y1: y, x2: R, y2: y, stroke: C.ink, 'stroke-width': 1 }, svg);
    for (var e = 0; e <= 5; e++) {
      var x = X(Math.pow(10, e));
      mk('line', { x1: x, y1: y, x2: x, y2: y + 4, stroke: C.ink, 'stroke-width': 1 }, svg);
      var t = mk('text', { x: x, y: y + 17, 'font-size': 12, 'text-anchor': 'middle', fill: C.grey }, svg,
        e === 0 ? '1' : '10');
      if (e > 1) mk('tspan', { dy: -5, 'font-size': 9 }, t, String(e));
    }
    stext({ x: R + 10, y: y + 4, 'font-size': 14, fill: C.ink }, [['n', 'i']]);
  }
  function niceStep(v) {
    var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), m = v / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }
  function fmt(v) { return v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2); }

  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    lab.innerHTML = '<i>\u03b1</i> = ' + alpha.toFixed(2);
    // ---- top panel: raster of occurrences
    var top = 22, rowH = 20, ev = [], j, i;
    stext({ x: L, y: 14, 'font-size': 14, fill: C.purple },
      [['which events ', ''], ['A', 'i'], ['n', 's'], [' occur, for 6 independent samples ', ''], ['\u03c9', 'i']]);
    for (j = 0; j < PATHS; j++) {
      ev.push(events(j));
      var y = top + j * rowH;
      mk('rect', { x: L, y: y + 3, width: R - L, height: rowH - 6, fill: '#f4f4f7' }, svg);
      stext({ x: L - 14, y: y + rowH - 7, 'font-size': 14, 'text-anchor': 'end', fill: PCOL[j] },
        [['\u03c9', 'i'], [String(j + 1), 'S']]);
      var d = '';
      for (i = 0; i < ev[j].length; i++) {
        var x = X(ev[j][i]).toFixed(1);
        d += 'M' + x + ',' + (y + 2) + 'V' + (y + rowH - 2);
      }
      if (d) mk('path', { d: d, stroke: PCOL[j], 'stroke-width': 1.4 }, svg);
    }
    axisX(top + PATHS * rowH + 2);
    // ---- bottom panel: running counts vs expected count
    var b0 = 202, b1 = 372, exp = [], s = 0, n, next = 1;
    for (n = 1; n <= NMAX; n++) {
      s += Math.pow(n, -alpha);
      if (n >= next || n === NMAX) { exp.push([n, s]); next = Math.max(n + 1, Math.round(n * 1.06)); }
    }
    var ymax = s;
    for (j = 0; j < PATHS; j++) ymax = Math.max(ymax, ev[j].length);
    var step = niceStep(ymax / 4);
    ymax = Math.max(step * Math.ceil(ymax * 1.05 / step), step);
    var Y = function (v) { return b1 - (b1 - b0) * v / ymax; };
    stext({ x: L, y: b0 - 12, 'font-size': 14, fill: C.purple },
      [['running count #{', ''], ['m', 'i'], [' \u2264 ', ''], ['n', 'i'], [' : ', ''], ['\u03c9', 'i'],
       [' \u2208 ', ''], ['A', 'i'], ['m', 's'], ['}   (dashed: its mean \u03a3 P(', ''], ['A', 'i'], ['m', 's'], ['))', '']]);
    mk('line', { x1: L, y1: b0, x2: L, y2: b1, stroke: C.ink, 'stroke-width': 1 }, svg);
    for (var v = 0; v <= ymax + 1e-9; v += step) {
      var yy = Y(v);
      mk('line', { x1: L, y1: yy, x2: R, y2: yy, stroke: C.light, 'stroke-width': 1 }, svg);
      mk('text', { x: L - 6, y: yy + 4, 'font-size': 12, 'text-anchor': 'end', fill: C.grey }, svg,
        String(Math.round(v * 100) / 100));
    }
    axisX(b1);
    for (j = 0; j < PATHS; j++) {
      var pts = [L + ',' + Y(0)], c = 0;
      for (i = 0; i < ev[j].length; i++) {
        var xx = X(ev[j][i]).toFixed(1);
        pts.push(xx + ',' + Y(c).toFixed(1)); c++; pts.push(xx + ',' + Y(c).toFixed(1));
      }
      pts.push(R + ',' + Y(c).toFixed(1));
      mk('polyline', { points: pts.join(' '), fill: 'none', stroke: PCOL[j], 'stroke-width': 1.5,
        'stroke-opacity': 0.85 }, svg);
    }
    mk('polyline', { points: exp.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' '),
      fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '6 4' }, svg);
    // ---- status line
    var late = 0;
    for (j = 0; j < PATHS; j++) if (ev[j].length && ev[j][ev[j].length - 1] > 1000) late++;
    var msg;
    if (alpha <= 1) {
      msg = '\u03a3 P(<i>A<sub>n</sub></i>) = \u221e (the first 10<sup>5</sup> terms already add up to ' + fmt(s) +
        '): by the second lemma, P(<i>A<sub>n</sub></i> i.o.) = 1, and the counts grow without bound';
      status.style.color = C.blue;
    } else {
      var zeta = s + Math.pow(NMAX, 1 - alpha) / (alpha - 1);
      msg = '\u03a3 P(<i>A<sub>n</sub></i>) \u2248 ' + fmt(zeta) + ' &lt; \u221e: by the first lemma, ' +
        'P(<i>A<sub>n</sub></i> i.o.) = 0, and every count levels off';
      status.style.color = C.orange;
    }
    status.innerHTML = msg + '. Samples with an event after <i>n</i> = 1000: ' + late + ' of ' + PATHS + '.';
  }

  resample();
  draw();
};
