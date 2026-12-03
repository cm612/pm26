(window.PMWidgets = window.PMWidgets || {})['5.11'] = function (el) {
  // Gaussian smoothing f * g_t -> f in L^1 as t -> 0, for f = box or triangle (closed forms via the normal cdf).
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', orange: '#c4610f', orangeF: '#fbe5cf',
            purple: '#7b2d8e', purpleF: '#eddcf2', grey: '#6b6b6b', greyL: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var W = 640, H = 300;
  var state = { lt: -1, f: 'box' };          // lt = log10 t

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
  function label(x, y, txt, opts, parent) {   // *...* italic runs; _c makes the next character a subscript
    opts = opts || {};
    var size = opts.size || 14, down = false;
    var t = mk('text', { x: x, y: y, 'font-size': size, fill: opts.fill || C.ink,
                         'text-anchor': opts.anchor || 'start' }, parent);
    var parts = txt.split('*');
    for (var i = 0; i < parts.length; i++) {
      var bits = parts[i].split('_');
      for (var j = 0; j < bits.length; j++) {
        var chunk = bits[j];
        if (j > 0 && chunk) {
          var sub = mk('tspan', { dy: 0.3 * size, 'font-size': 0.72 * size }, t);
          if (i % 2 === 1) sub.setAttribute('font-style', 'italic');
          sub.textContent = chunk[0]; chunk = chunk.slice(1); down = true;
        }
        if (!chunk) continue;
        var sp = mk('tspan', down ? { dy: -0.3 * size } : {}, t);
        down = false;
        if (i % 2 === 1) sp.setAttribute('font-style', 'italic');
        sp.textContent = chunk;
      }
    }
    return t;
  }
  // ---- maths
  function erfc(x) {   // Numerical Recipes erfcc, relative error < 1.2e-7
    var z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    var r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
      t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  function Phi(z) { return 0.5 * erfc(-z / Math.SQRT2); }
  function phi(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
  var FUN = {
    box: { name: 'box 1 on [−1, 1]', f: function (x) { return Math.abs(x) <= 1 ? 1 : 0; },
           sm: function (x, s) { return Phi((1 - x) / s) - Phi((-1 - x) / s); }, rate: 'error ∝ √*t*' },
    tri: { name: 'triangle (1 − |x|)⁺', f: function (x) { return Math.max(1 - Math.abs(x), 0); },
           sm: function (x, s) {
             function R(a) { return a * Phi(a / s) + s * phi(a / s); }
             return R(x + 1) - 2 * R(x) + R(x - 1);
           }, rate: 'error ∝ *t*' }
  };
  function l1err(F, t) {
    var s = Math.sqrt(t), L = 1.5 + 12 * s, N = 4000, h = 2 * L / N, acc = 0;
    for (var i = 0; i <= N; i++) {
      var x = -L + i * h, e = Math.abs(F.sm(x, s) - F.f(x));
      acc += (i === 0 || i === N ? 0.5 : 1) * e;
    }
    return acc * h;
  }
  var curves = {};
  function curve(key) {
    if (!curves[key]) {
      var pts = [];
      for (var k = 0; k <= 40; k++) { var lt = -4 + k * 0.1; pts.push([lt, Math.log(l1err(FUN[key], Math.pow(10, lt))) / Math.LN10]); }
      curves[key] = pts;
    }
    return curves[key];
  }

  // ---- layout
  el.innerHTML = '';
  var wrap = html('div', 'font-family:' + FONT + ';color:' + C.ink + ';font-size:15px;line-height:1.4;max-width:' + W + 'px', el);
  var expl = html('div', 'margin-bottom:6px', wrap);
  expl.innerHTML = 'Drag <i>t</i> towards 0: the Gaussian kernel <i>g<sub>t</sub></i> narrows (width &radic;<i>t</i>) and ' +
    '<i>f</i>&lowast;<i>g<sub>t</sub></i> returns to <i>f</i>; the shaded area is &#8214;<i>f</i>&lowast;<i>g<sub>t</sub></i> &minus; <i>f</i>&#8214;<sub>1</sub>.';
  var bar = html('div', 'display:flex;gap:8px;align-items:center;margin-bottom:4px;flex-wrap:wrap', wrap);
  html('span', '', bar, 'f =');
  var btns = {};
  ['box', 'tri'].forEach(function (key) {
    var b = html('button', 'font-family:inherit;font-size:14px;padding:2px 10px;border-radius:6px;cursor:pointer', bar, FUN[key].name);
    b.addEventListener('click', function () { state.f = key; draw(); });
    btns[key] = b;
  });
  var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: 'display:block;background:#fff;font-family:' + FONT }, wrap);
  var row = html('div', 'display:flex;align-items:center;gap:10px;margin-top:4px', wrap);
  html('span', 'font-style:italic;width:16px', row, 't');
  var inp = html('input', 'flex:1', row);
  inp.type = 'range'; inp.min = -4; inp.max = 0; inp.step = 0.01; inp.value = state.lt;
  inp.setAttribute('aria-label', 'log10 t');
  inp.addEventListener('input', function () { state.lt = parseFloat(inp.value); draw(); });
  var out = html('div', 'margin-top:4px;font-size:14px', wrap);

  var M = { l: 14, t: 28, w: 400, h: 170, x0: -3, x1: 3, y0: -0.05, y1: 1.12 };   // main plot
  var K = { l: 14, t: 236, w: 400, h: 40 };                                      // kernel strip
  var E = { l: 478, t: 36, w: 150, h: 200, x0: -4, x1: 0, y0: -4.3, y1: 0.4 };     // log-log error plot
  function X(P, x) { return P.l + (x - P.x0) / (P.x1 - P.x0) * P.w; }
  function Y(P, y) { return P.t + (P.y1 - y) / (P.y1 - P.y0) * P.h; }

  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var F = FUN[state.f], t = Math.pow(10, state.lt), s = Math.sqrt(t), i, n = 900;
    for (var key in btns) {
      btns[key].style.background = key === state.f ? C.blueF : '#fff';
      btns[key].style.border = '1px solid ' + (key === state.f ? C.blue : C.grey);
    }
    // main plot: error area, f, f*g_t
    var xs = [], fv = [], sv = [];
    for (i = 0; i <= n; i++) { var x = M.x0 + (M.x1 - M.x0) * i / n; xs.push(x); fv.push(F.f(x)); sv.push(F.sm(x, s)); }
    var d = '', k;
    for (k = 0; k < xs.length; k++) d += (k ? 'L' : 'M') + X(M, xs[k]).toFixed(1) + ' ' + Y(M, fv[k]).toFixed(1);
    for (k = xs.length - 1; k >= 0; k--) d += 'L' + X(M, xs[k]).toFixed(1) + ' ' + Y(M, sv[k]).toFixed(1);
    mk('path', { d: d + 'Z', fill: C.purpleF }, svg);
    mk('line', { x1: M.l, y1: Y(M, 0), x2: M.l + M.w + 6, y2: Y(M, 0), stroke: C.grey, 'stroke-width': 1.2 }, svg);
    mk('path', { d: 'M' + (M.l + M.w + 12) + ' ' + Y(M, 0) + 'l-8 -3.5v7z', fill: C.grey }, svg);
    label(M.l + M.w + 4, Y(M, 0) + 18, '*x*', { size: 15 }, svg);
    [-1, 1].forEach(function (v) {
      mk('line', { x1: X(M, v), y1: Y(M, 0) - 4, x2: X(M, v), y2: Y(M, 0) + 4, stroke: C.grey }, svg);
      label(X(M, v), Y(M, 0) + 17, v < 0 ? '−1' : '1', { anchor: 'middle', size: 13 }, svg);
    });
    function pl(ys, col, w) {
      var dd = '';
      for (var q = 0; q < xs.length; q++) dd += (q ? 'L' : 'M') + X(M, xs[q]).toFixed(1) + ' ' + Y(M, ys[q]).toFixed(1);
      mk('path', { d: dd, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linejoin': 'round' }, svg);
    }
    pl(fv, C.ink, 2); pl(sv, C.blue, 2.4);
    label(X(M, -2.9), Y(M, 1.0), '*f*', { size: 16 }, svg);
    label(X(M, -2.9), Y(M, 0.82), '*f*∗*g_t*', { size: 16, fill: C.blue }, svg);
    // kernel strip (shape of g_t, peak scaled to the strip)
    label(K.l, K.t - 6, 'kernel *g_t* ', { size: 13, fill: C.orange }, svg);
    label(K.l + 66, K.t - 6, '(peak 1/√(2π*t*) = ' + (1 / Math.sqrt(2 * Math.PI * t)).toFixed(2) + ', drawn to scale in *x* only)', { size: 12, fill: C.grey }, svg);
    var dk = '';
    for (i = 0; i <= 600; i++) {
      var xk = M.x0 + (M.x1 - M.x0) * i / 600;
      dk += (i ? 'L' : 'M') + X(M, xk).toFixed(1) + ' ' + (K.t + K.h - K.h * Math.exp(-xk * xk / (2 * t))).toFixed(1);
    }
    mk('path', { d: dk + 'L' + (M.l + M.w) + ' ' + (K.t + K.h) + 'L' + M.l + ' ' + (K.t + K.h) + 'Z', fill: C.orangeF, stroke: C.orange, 'stroke-width': 1.5 }, svg);
    // log-log error plot
    var pts = curve(state.f), dc = '';
    for (i = 0; i < pts.length; i++) dc += (i ? 'L' : 'M') + X(E, pts[i][0]).toFixed(1) + ' ' + Y(E, pts[i][1]).toFixed(1);
    mk('rect', { x: E.l, y: E.t, width: E.w, height: E.h, fill: '#fff', stroke: C.greyL }, svg);
    for (var g = -4; g <= 0; g++) {
      mk('line', { x1: E.l, y1: Y(E, g), x2: E.l + E.w, y2: Y(E, g), stroke: C.greyL }, svg);
      label(E.l - 4, Y(E, g) + 4, '10' + ['⁻⁴', '⁻³', '⁻²', '⁻¹', '⁰'][g + 4], { anchor: 'end', size: 11, fill: C.grey }, svg);
    }
    for (var gx = -4; gx <= 0; gx += 2)
      label(X(E, gx), E.t + E.h + 15, '10' + ['⁻⁴', '', '⁻²', '', '⁰'][gx + 4], { anchor: 'middle', size: 11, fill: C.grey }, svg);
    mk('path', { d: dc, fill: 'none', stroke: C.purple, 'stroke-width': 2 }, svg);
    var err = l1err(F, t);
    mk('circle', { cx: X(E, state.lt), cy: Y(E, Math.log(err) / Math.LN10), r: 5, fill: C.purple, stroke: '#fff', 'stroke-width': 1.5 }, svg);
    label(E.l + E.w / 2, E.t - 12, '‖*f*∗*g_t* − *f*‖₁ against *t*', { anchor: 'middle', size: 13 }, svg);
    label(E.l + E.w / 2, E.t + E.h + 30, F.rate.replace('error', 'log–log: error'), { anchor: 'middle', size: 12, fill: C.grey }, svg);
    out.innerHTML = '<i>t</i> = ' + t.toPrecision(3) + ' &nbsp;(&radic;<i>t</i> = ' + s.toPrecision(3) + '): &nbsp;' +
      '&#8214;<i>f</i>&lowast;<i>g<sub>t</sub></i> &minus; <i>f</i>&#8214;<sub>1</sub> = <b style="color:' + C.purple + '">' + err.toFixed(4) +
      '</b> &nbsp;<span style="color:' + C.grey + '">(' + (state.f === 'box' ? 'jumps: about 1.60&radic;<i>t</i>' : 'kinks: about 2<i>t</i>') + ')</span>';
  }
  draw();
};
