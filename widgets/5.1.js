(window.PMWidgets = window.PMWidgets || {})['5.1'] = function (el) {
  // Fourier transform of the box f = 1_[-a,a]:  f^(u) = int f(x) cos(ux) dx = 2 sin(au)/u.
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', orange: '#c4610f', orangeF: '#fbe5cf',
            purple: '#7b2d8e', grey: '#6b6b6b', greyL: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var W = 640, H = 270;
  var state = { a: 1, u: 2 };

  function mk(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function html(tag, style, parent, text) {
    var e = document.createElement(tag);
    if (style) e.setAttribute('style', style);
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  var HAT = '<span style="position:relative;display:inline-block;font-style:italic">f<span style="position:absolute;left:0.2em;' +
    'top:-0.06em;width:0.22em;height:0.22em;border-left:0.06em solid currentColor;border-top:0.06em solid currentColor;' +
    'transform:rotate(45deg)"></span></span>';

  el.innerHTML = '';
  var wrap = html('div', 'font-family:' + FONT + ';color:' + C.ink + ';font-size:15px;line-height:1.4;max-width:' + W + 'px', el);
  var expl = html('div', 'margin-bottom:6px', wrap);
  expl.innerHTML = '<i>' + HAT + '</i>(<i>u</i>) is the signed area under <i>f</i>(<i>x</i>)&thinsp;cos(<i>ux</i>) ' +
    '(blue counts +, orange &minus;). Move <i>u</i> to scan the transform; move <i>a</i>: a narrow box has a wide transform.';
  var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: 'display:block;background:#fff;font-family:' + FONT }, wrap);

  // panel geometry
  var PL = { l: 18, t: 34, w: 280, h: 190, x0: -4, x1: 4, y0: -1.15, y1: 1.15 };
  var PR = { l: 345, t: 34, w: 280, h: 190, x0: -15, x1: 15, y0: -1.6, y1: 6.4 };
  function X(P, x) { return P.l + (x - P.x0) / (P.x1 - P.x0) * P.w; }
  function Y(P, y) { return P.t + (P.y1 - y) / (P.y1 - P.y0) * P.h; }
  function pathOf(P, xs, ys) {
    var d = '';
    for (var i = 0; i < xs.length; i++) d += (i ? 'L' : 'M') + X(P, xs[i]).toFixed(1) + ' ' + Y(P, ys[i]).toFixed(1);
    return d;
  }
  function label(x, y, txt, opts, parent) {   // *...* marks italic runs
    opts = opts || {};
    var t = mk('text', { x: x, y: y, 'font-size': opts.size || 14, fill: opts.fill || C.ink,
                         'text-anchor': opts.anchor || 'start' }, parent || svg);
    var parts = txt.split('*');
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      var s = mk('tspan', {}, t);
      if ((i % 2 === 1) !== !!opts.italic) s.setAttribute('font-style', 'italic');
      s.textContent = parts[i];
    }
    return t;
  }
  function axis(P, lab) {
    var g = mk('g', {}, svg);
    mk('line', { x1: P.l, y1: Y(P, 0), x2: P.l + P.w + 6, y2: Y(P, 0), stroke: C.grey, 'stroke-width': 1.2 }, g);
    mk('path', { d: 'M' + (P.l + P.w + 12) + ' ' + Y(P, 0) + 'l-8 -3.5v7z', fill: C.grey }, g);
    label(P.l + P.w + 4, Y(P, 0) + 18, lab, { italic: true, size: 15 }, g);
  }
  // static parts
  axis(PL, 'x'); axis(PR, 'u');
  mk('line', { x1: X(PR, 0), y1: PR.t, x2: X(PR, 0), y2: PR.t + PR.h, stroke: C.grey, 'stroke-width': 1.2 }, svg);
  label(PL.l + PL.w / 2, 18, 'box *f* = 1 on [−*a*, *a*],  wave cos(*ux*)', { anchor: 'middle', size: 14 });
  label(PR.l + PR.w / 2, 18, 'transform  2 sin(*au*)/*u*', { anchor: 'middle', size: 14, fill: C.purple });
  var dyn = mk('g', {}, svg);

  function draw() {
    var a = state.a, u = state.u, i, n = 500;
    while (dyn.firstChild) dyn.removeChild(dyn.firstChild);
    // --- left: signed lobes of f(x) cos(ux) on [-a, a]
    var xs = [], ys = [];
    for (i = 0; i <= n; i++) { var x = -a + 2 * a * i / n; xs.push(x); ys.push(Math.cos(u * x)); }
    var seg = [[xs[0], 0], [xs[0], ys[0]]];
    function flush(sign) {
      var d = '';
      for (var k = 0; k < seg.length; k++) d += (k ? 'L' : 'M') + X(PL, seg[k][0]).toFixed(1) + ' ' + Y(PL, seg[k][1]).toFixed(1);
      mk('path', { d: d + 'Z', fill: sign > 0 ? C.blueF : C.orangeF }, dyn);
    }
    for (i = 1; i <= n; i++) {
      if ((ys[i - 1] > 0) !== (ys[i] > 0)) {
        var xr = xs[i - 1] + (xs[i] - xs[i - 1]) * ys[i - 1] / (ys[i - 1] - ys[i]);
        seg.push([xr, 0]); flush(ys[i - 1] > 0 ? 1 : -1); seg = [[xr, 0]];
      }
      seg.push([xs[i], ys[i]]);
    }
    seg.push([xs[n], 0]); flush(ys[n - 1] > 0 ? 1 : -1);
    var wx = [], wy = [];
    for (i = 0; i <= 800; i++) { var xx = PL.x0 + (PL.x1 - PL.x0) * i / 800; wx.push(xx); wy.push(Math.cos(u * xx)); }
    mk('path', { d: pathOf(PL, wx, wy), fill: 'none', stroke: C.grey, 'stroke-width': 1, 'stroke-dasharray': '3 3' }, dyn);
    mk('path', { d: pathOf(PL, xs, ys), fill: 'none', stroke: C.ink, 'stroke-width': 1.2 }, dyn);
    var am = Math.min(a, PL.x1);
    mk('path', { d: 'M' + X(PL, PL.x0) + ' ' + Y(PL, 0) + 'L' + X(PL, -am) + ' ' + Y(PL, 0) + 'L' + X(PL, -am) + ' ' + Y(PL, 1) +
      'L' + X(PL, am) + ' ' + Y(PL, 1) + 'L' + X(PL, am) + ' ' + Y(PL, 0) + 'L' + X(PL, PL.x1) + ' ' + Y(PL, 0),
      fill: 'none', stroke: C.ink, 'stroke-width': 2 }, dyn);
    label(X(PL, -am), PL.t + PL.h + 14, '−*a*', { anchor: 'middle', fill: C.grey }, dyn);
    label(X(PL, am), PL.t + PL.h + 14, '*a*', { anchor: 'middle', fill: C.grey }, dyn);
    // --- right: the transform and the current point
    var us = [], fs = [];
    for (i = 0; i <= 1200; i++) {
      var v = PR.x0 + (PR.x1 - PR.x0) * i / 1200;
      us.push(v); fs.push(Math.abs(v) < 1e-9 ? 2 * a : 2 * Math.sin(a * v) / v);
    }
    mk('path', { d: pathOf(PR, us, fs), fill: 'none', stroke: C.purple, 'stroke-width': 2.2 }, dyn);
    var val = Math.abs(u) < 1e-9 ? 2 * a : 2 * Math.sin(a * u) / u;
    var col = val >= 0 ? C.blue : C.orange;
    mk('line', { x1: X(PR, u), y1: Y(PR, 0), x2: X(PR, u), y2: Y(PR, val), stroke: col, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, dyn);
    mk('circle', { cx: X(PR, u), cy: Y(PR, val), r: 5, fill: col, stroke: '#fff', 'stroke-width': 1.5 }, dyn);
    var z = Math.PI / a;
    if (z < PR.x1) {
      mk('line', { x1: X(PR, z), y1: Y(PR, 0) - 4, x2: X(PR, z), y2: Y(PR, 0) + 4, stroke: C.grey }, dyn);
      var zl = label(X(PR, z) + 4, Y(PR, 0) + 18, 'π/*a*', { size: 13, fill: C.grey }, dyn);
      zl.setAttribute('stroke', '#fff'); zl.setAttribute('stroke-width', 3); zl.setAttribute('paint-order', 'stroke');
    }
    // --- readout
    function num(v, d) { return v.toFixed(d).replace('-', '&minus;'); }
    out.innerHTML = '<i>a</i> = ' + a.toFixed(2) + ', &nbsp;<i>u</i> = ' + num(u, 2) +
      ': &nbsp;<i>' + HAT + '</i>(<i>u</i>) = 2&thinsp;sin(<i>au</i>)/<i>u</i> = <b style="color:' + col + '">' + num(val, 3) +
      '</b>. &nbsp;Peak 2<i>a</i> = ' + (2 * a).toFixed(2) + ', first zero at &pi;/<i>a</i> = ' + z.toFixed(2) +
      '.<br><span style="color:' + C.grey + '">Plancherel: &#8214;<i>' + HAT + '</i>&#8214;&#8322;&sup2; = 4&pi;<i>a</i> = ' + (4 * Math.PI * a).toFixed(2) +
      ' = 2&pi; &times; &#8214;<i>f</i>&#8214;&#8322;&sup2; (= 2&pi; &times; ' + (2 * a).toFixed(2) + ').</span>';
  }

  function slider(name, min, max, step, key) {
    var row = html('div', 'display:flex;align-items:center;gap:10px;margin-top:4px', wrap);
    var lab = html('span', 'width:24px;font-style:italic', row, name);
    var inp = html('input', 'flex:1', row);
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = state[key];
    inp.setAttribute('aria-label', name);
    inp.addEventListener('input', function () { state[key] = parseFloat(inp.value); draw(); });
    return inp;
  }
  slider('a', 0.2, 3, 0.01, 'a');
  slider('u', -15, 15, 0.01, 'u');
  var out = html('div', 'margin-top:6px;font-size:14px', wrap);
  draw();
};
