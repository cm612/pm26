(window.PMWidgets = window.PMWidgets || {})['6.9'] = function (el) {
  // Central limit theorem: exact law and characteristic function of Z_n = (S_n - n m)/(sigma sqrt n).
  var C = {ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', orange: '#c4610f', purple: '#7b2d8e',
           grey: '#6b6b6b', greyL: '#e9e9ee'};
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var NS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 70, 100, 150, 200, 300];
  var state = {law: 'expo', p: 0.2, ni: 4};
  var LAWS = {
    unif: {label: 'Uniform[0, 1]', m: function () { return 0.5; }, v: function () { return 1 / 12; },
      phi: function (u) { var s = Math.abs(u) < 1e-9 ? 1 : Math.sin(u / 2) / (u / 2); return [s * Math.cos(u / 2), s * Math.sin(u / 2)]; }},
    expo: {label: 'Exponential(1)', m: function () { return 1; }, v: function () { return 1; },
      phi: function (u) { var d = 1 + u * u; return [1 / d, u / d]; }},
    bern: {label: 'Bernoulli(p)', step: function (p) { return [1 - p, p]; },
      m: function (p) { return p; }, v: function (p) { return p * (1 - p); },
      phi: function (u, p) { return [1 - p + p * Math.cos(u), p * Math.sin(u)]; }},
    die: {label: 'fair die {1,…,6}', step: function () { return [0, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6]; },
      m: function () { return 3.5; }, v: function () { return 35 / 12; },
      phi: function (u) { var re = 0, im = 0; for (var k = 1; k <= 6; k++) { re += Math.cos(k * u); im += Math.sin(k * u); } return [re / 6, im / 6]; }}
  };
  function Phi(x) {  // standard normal cdf (Abramowitz-Stegun 7.1.26, error < 1.5e-7)
    var z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z);
    var e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
    return x >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e);
  }
  var gauss = function (z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); };

  // ---------- DOM
  el.innerHTML = '';
  var root = document.createElement('div');
  root.style.cssText = 'font-family:' + FONT + ';color:' + C.ink + ';font-size:15px;line-height:1.35';
  root.innerHTML =
    '<div style="margin-bottom:6px">Standardised sum <i>Z<sub>n</sub></i> = (<i>S<sub>n</sub></i> − <i>nm</i>)/(<i>σ</i>√<i>n</i>) of <i>n</i> i.i.d. summands ' +
    '(<i>m</i> = E<i>X</i><sub>1</sub>, <i>σ</i>² = var <i>X</i><sub>1</sub>): its exact law (left) and characteristic function (right) approach ' +
    '<span style="color:' + C.purple + '">N(0, 1)</span> and <span style="color:' + C.purple + '"><i>e</i><sup>−<i>t</i>²/2</sup></span>.</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;margin-bottom:4px">' +
    '<label>summand law <select data-k="law" style="font:inherit;font-size:14px"></select></label>' +
    '<label data-k="pbox"><i>p</i> = <input data-k="p" type="range" min="0.05" max="0.95" step="0.05" style="width:110px;vertical-align:middle"> <span data-k="pv"></span></label>' +
    '<label><i>n</i> = <input data-k="n" type="range" min="0" max="' + (NS.length - 1) + '" step="1" style="width:170px;vertical-align:middle"> <b data-k="nv"></b></label></div>';
  var q = function (k) { return root.querySelector('[data-k="' + k + '"]'); };
  var sel = q('law');
  Object.keys(LAWS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LAWS[k].label; sel.appendChild(o); });
  sel.value = state.law; q('p').value = state.p; q('n').value = state.ni;
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 640 262'); svg.style.cssText = 'width:100%;height:auto;display:block';
  root.appendChild(svg);
  var readout = document.createElement('div');
  readout.style.cssText = 'font-size:14px;color:' + C.grey + ';margin-top:2px';
  root.appendChild(readout);
  el.appendChild(root);

  // ---------- computations
  function lawOfZ(L, n, p) {
    var m = L.m(p), s = Math.sqrt(L.v(p)), out = {};
    if (L.step) {  // lattice law: exact pmf of S_n by repeated convolution
      var st = L.step(p), pmf = [1];
      for (var j = 0; j < n; j++) {
        var nx = new Array(pmf.length + st.length - 1).fill(0);
        for (var a = 0; a < pmf.length; a++) if (pmf[a] > 0) for (var b = 0; b < st.length; b++) nx[a + b] += pmf[a] * st[b];
        pmf = nx;
      }
      out.h = 1 / (s * Math.sqrt(n));
      out.atoms = pmf.map(function (pk, k) { return [(k - n * m) / (s * Math.sqrt(n)), pk]; });
      var F = 0, d = 0;
      out.atoms.forEach(function (a) { var P = Phi(a[0]); d = Math.max(d, Math.abs(F - P)); F += a[1]; d = Math.max(d, Math.abs(F - P)); });
      out.kd = d;
      return out;
    }
    var lo = -7, hi = 7, dz = 0.02, zs = [], fs = [];
    if (L === LAWS.expo) {
      lo = Math.max(lo, -Math.sqrt(n));
      var lf = 0; for (var k = 2; k < n; k++) lf += Math.log(k);
      var dens = function (z) { var x = n + z * Math.sqrt(n); return x <= 0 ? 0 : Math.sqrt(n) * Math.exp((n - 1) * Math.log(x) - x - lf); };
    } else if (n <= 2) {
      var c = n === 1 ? Math.sqrt(3) : Math.sqrt(6);
      lo = -c; hi = c;
      dens = n === 1 ? function () { return 1 / (2 * Math.sqrt(3)); } : function (z) { return Math.max(0, 1 - Math.abs(z) / c) / c; };
    } else {   // Fourier inversion of the real, even characteristic function sinc(t*sqrt(3/n))^n
      lo = Math.max(lo, -Math.sqrt(3 * n)); hi = -lo;
      var T = 60, dt = 0.04, ts = [], gs = [], r = Math.sqrt(3 / n);
      for (var t = 0; t <= T + 1e-9; t += dt) { var x = t * r; ts.push(t); gs.push(Math.pow(x < 1e-9 ? 1 : Math.sin(x) / x, n) * (t === 0 ? 0.5 : 1)); }
      dens = function (z) { var acc = 0; for (var i = 0; i < ts.length; i++) acc += gs[i] * Math.cos(ts[i] * z); return Math.max(0, acc * dt / Math.PI); };
    }
    for (var z = lo; z <= hi + 1e-9; z += dz) { zs.push(z); fs.push(dens(z)); }
    var Fc = 0, dd = 0;
    for (var i = 1; i < zs.length; i++) { Fc += 0.5 * (fs[i] + fs[i - 1]) * dz; dd = Math.max(dd, Math.abs(Fc - Phi(zs[i]))); }
    out.zs = zs; out.fs = fs; out.kd = Math.max(dd, Phi(lo));
    if (L === LAWS.expo && n === 1) { out.zs.unshift(lo); out.fs.unshift(0); }   // jump at z = -1
    if (L === LAWS.unif && n === 1) { out.zs = [lo, lo].concat(out.zs, [hi, hi]); out.fs = [0].concat(out.fs.slice(0, 1), out.fs, out.fs.slice(-1), [0]); }
    return out;
  }
  function cfOfZ(L, n, p, t) {
    var m = L.m(p), s = Math.sqrt(L.v(p)), u = t / (s * Math.sqrt(n));
    var c = L.phi(u, p), r = Math.hypot(c[0], c[1]), th = Math.atan2(c[1], c[0]);
    var R = Math.pow(r, n), A = n * th - t * m * Math.sqrt(n) / s;
    return [R * Math.cos(A), R * Math.sin(A)];
  }

  // ---------- drawing helpers
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-family="' + FONT + '" font-size="' + (o.size || 14) +
      '" text-anchor="' + (o.anchor || 'middle') + '" fill="' + (o.fill || C.ink) + '">' + s + '</text>';
  }
  function axes(x0, y0, w, h, xmin, xmax, ymin, ymax) {
    return {X: function (x) { return x0 + (x - xmin) / (xmax - xmin) * w; },
            Y: function (y) { return y0 + h - (y - ymin) / (ymax - ymin) * h; }, x0: x0, y0: y0, w: w, h: h};
  }
  function path(A, xs, ys, col, w, extra) {
    var d = '';
    for (var i = 0; i < xs.length; i++) d += (i ? 'L' : 'M') + A.X(xs[i]).toFixed(1) + ' ' + A.Y(ys[i]).toFixed(1);
    return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="round"' + (extra || '') + '/>';
  }
  var it = function (s) { return '<tspan font-style="italic">' + s + '</tspan>'; };
  var sub = function (s) { return '<tspan font-size="10" dy="4">' + s + '</tspan><tspan dy="-4"> </tspan>'; };

  function draw() {
    var L = LAWS[state.law], n = NS[state.ni], p = state.p;
    q('pbox').style.display = state.law === 'bern' ? '' : 'none';
    q('pv').textContent = p.toFixed(2); q('nv').textContent = n;
    var Z = lawOfZ(L, n, p), g = '', i, zz = [], gg = [];
    var ymax = 0.45;
    if (Z.atoms) Z.atoms.forEach(function (a) { if (Math.abs(a[0]) < 4.2) ymax = Math.max(ymax, 1.08 * a[1] / Z.h); });
    else Z.fs.forEach(function (f, k) { if (Math.abs(Z.zs[k]) < 4.2) ymax = Math.max(ymax, 1.08 * f); });
    ymax = Math.min(ymax, 1.15);
    var A = axes(30, 36, 270, 178, -4.2, 4.2, 0, ymax);
    g += T(165, 18, '<tspan fill="' + C.blue + '">law of ' + it('Z') + sub(it('n')) + '</tspan> and <tspan fill="' + C.purple + '">N(0, 1) density</tspan>');
    if (Z.atoms) {
      Z.atoms.forEach(function (a) {
        var x0 = Math.max(-4.2, a[0] - Z.h / 2), x1 = Math.min(4.2, a[0] + Z.h / 2), y = Math.min(a[1] / Z.h, ymax);
        if (x1 <= x0 || a[1] < 1e-7) return;
        g += '<rect x="' + A.X(x0).toFixed(1) + '" y="' + A.Y(y).toFixed(1) + '" width="' + (A.X(x1) - A.X(x0)).toFixed(1) +
          '" height="' + (A.Y(0) - A.Y(y)).toFixed(1) + '" fill="' + C.blueF + '" stroke="' + C.blue + '" stroke-width="0.8"/>';
      });
    } else {
      var xs = [], ys = [];
      for (i = 0; i < Z.zs.length; i++) if (Z.zs[i] >= -4.2 && Z.zs[i] <= 4.2) { xs.push(Z.zs[i]); ys.push(Math.min(Z.fs[i], ymax)); }
      g += path(A, [xs[0]].concat(xs, [xs[xs.length - 1]]), [0].concat(ys, [0]), 'none', 0, ' fill="' + C.blueF + '"').replace('fill="none" ', '');
      g += path(A, xs, ys, C.blue, 1.8);
    }
    for (i = 0; i <= 168; i++) { zz.push(-4.2 + i * 0.05); gg.push(gauss(zz[i])); }
    g += path(A, zz, gg, C.purple, 2.2);
    g += '<line x1="' + A.X(-4.2) + '" y1="' + A.Y(0) + '" x2="' + A.X(4.2) + '" y2="' + A.Y(0) + '" stroke="' + C.ink + '"/>';
    [-3, -2, -1, 0, 1, 2, 3].forEach(function (v) { g += T(A.X(v), A.Y(0) + 17, v < 0 ? '−' + (-v) : '' + v, {size: 13}); });
    g += T(A.X(4.2), A.Y(0) + 17, it('z'), {size: 14});
    // characteristic function
    var B = axes(352, 36, 270, 178, -6, 6, -1.05, 1.05), ts = [], re = [], im = [], ga = [];
    for (i = 0; i <= 300; i++) { var t = -6 + i * 0.04, c = cfOfZ(L, n, p, t); ts.push(t); re.push(c[0]); im.push(c[1]); ga.push(Math.exp(-t * t / 2)); }
    g += T(487, 18, it('φ') + sub(it('Z') + '<tspan font-size="8" dy="2">n</tspan><tspan dy="-2"></tspan>') + '(' + it('t') + '): <tspan fill="' + C.blue +
      '">real part</tspan>, <tspan fill="' + C.orange + '">imaginary part</tspan>, <tspan fill="' + C.purple + '">' + it('e') + '<tspan font-size="10" dy="-6">−t²/2</tspan></tspan>');
    g += '<line x1="' + B.X(-6) + '" y1="' + B.Y(0) + '" x2="' + B.X(6) + '" y2="' + B.Y(0) + '" stroke="' + C.ink + '"/>';
    g += '<line x1="' + B.X(0) + '" y1="' + B.Y(-1.05) + '" x2="' + B.X(0) + '" y2="' + B.Y(1.05) + '" stroke="' + C.greyL + '"/>';
    g += path(B, ts, ga, C.purple, 3, ' stroke-opacity="0.75"');
    g += path(B, ts, im, C.orange, 1.6, ' stroke-dasharray="5 3"');
    g += path(B, ts, re, C.blue, 1.8);
    [-6, -3, 0, 3, 6].forEach(function (v) { g += T(B.X(v), B.Y(-1.05) + 16, v < 0 ? '−' + (-v) : '' + v, {size: 13}); });
    g += T(B.X(6) + 8, B.Y(0) + 4, it('t'), {size: 14});
    g += T(B.X(-6) - 4, B.Y(1) + 4, '1', {size: 13, anchor: 'end'}) + T(B.X(-6) - 4, B.Y(-1) + 4, '−1', {size: 13, anchor: 'end'});
    svg.innerHTML = g;
    readout.innerHTML = 'Kolmogorov distance sup<sub><i>z</i></sub> |P(<i>Z<sub>n</sub></i> ≤ <i>z</i>) − Φ(<i>z</i>)| = ' + Z.kd.toFixed(4) +
      ' &nbsp;(for comparison 1/√<i>n</i> = ' + (1 / Math.sqrt(n)).toFixed(4) + ')' +
      (L.step ? '. Lattice law: the bars are the atoms of <i>Z<sub>n</sub></i> spread over their spacing.' : '.');
  }
  sel.addEventListener('change', function () { state.law = sel.value; draw(); });
  q('p').addEventListener('input', function (e) { state.p = parseFloat(e.target.value); draw(); });
  q('n').addEventListener('input', function (e) { state.ni = parseInt(e.target.value, 10); draw(); });
  draw();
};
