(window.PMWidgets = window.PMWidgets || {})['2.17'] = function (el) {
  // Quantile construction: omega ~ Unif(0,1) is mapped to X(omega) = inf{x : omega <= F(x)}, which has cdf F.
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', orange: '#c4610f', orangeF: '#fbe5cf', purple: '#7b2d8e',
            green: '#2e7d32', grey: '#6b6b6b', greyL: '#e9e9ee' };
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
  function txt(parent, x, y, s, size, color, anchor, italic) {
    var t = mk('text', { x: x, y: y, 'font-size': size || 14, fill: color || C.ink, 'text-anchor': anchor || 'start', 'font-family': FONT }, parent);
    if (italic) t.setAttribute('font-style', 'italic');
    t.textContent = s;
    return t;
  }
  var LAWS = [
    { name: 'Exp(1)', lo: -0.5, hi: 5,
      F: function (x) { return x < 0 ? 0 : 1 - Math.exp(-x); },
      Q: function (u) { return -Math.log(1 - u); },
      pieces: function () { var p = [[-0.5, 0], [0, 0]]; for (var i = 1; i <= 100; i++) { var x = 5 * i / 100; p.push([x, 1 - Math.exp(-x)]); } return [p]; },
      jumps: [] },
    { name: 'atom, gap, uniform', lo: -0.5, hi: 3.5,
      F: function (x) { return x < 0.5 ? 0 : (x < 1.5 ? 0.3 : Math.min(1, 0.3 + 0.7 * (x - 1.5))); },
      Q: function (u) { return u <= 0.3 ? 0.5 : 1.5 + (u - 0.3) / 0.7; },
      pieces: function () { return [[[-0.5, 0], [0.5, 0]], [[0.5, 0.3], [1.5, 0.3], [2.5, 1], [3.5, 1]]]; },
      jumps: [[0.5, 0, 0.3]] },
    { name: 'fair die', lo: 0, hi: 7,
      F: function (x) { return Math.max(0, Math.min(6, Math.floor(x))) / 6; },
      Q: function (u) { return Math.max(1, Math.ceil(6 * u - 1e-12)); },
      pieces: function () { var p = [[[0, 0], [1, 0]]]; for (var k = 1; k <= 6; k++) p.push([[k, k / 6], [k + 1, k / 6]]); return p; },
      jumps: [[1, 0, 1 / 6], [2, 1 / 6, 2 / 6], [3, 2 / 6, 3 / 6], [4, 3 / 6, 4 / 6], [5, 4 / 6, 5 / 6], [6, 5 / 6, 1]] }
  ];
  var law = LAWS[0], samples = [];

  var intro = document.createElement('div');
  intro.style.cssText = 'font-size:15px;margin:2px 0 8px 0;line-height:1.35';
  intro.innerHTML = 'Pick <i>\u03C9</i> \u2208 (0,1) on the vertical axis, go right until the graph of <i>F</i> is reached, ' +
    'then down: that is <i>X</i>(<i>\u03C9</i>) = inf{<i>x</i> : <i>\u03C9</i> \u2264 <i>F</i>(<i>x</i>)}. Since <i>X</i>(<i>\u03C9</i>) \u2264 <i>x</i> ' +
    'exactly when <i>\u03C9</i> \u2264 <i>F</i>(<i>x</i>), uniform draws of <i>\u03C9</i> give a variable with cdf <i>F</i>: draw some and compare.';
  el.appendChild(intro);
  var ctr = document.createElement('div');
  ctr.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;font-size:15px;margin-bottom:6px';
  el.appendChild(ctr);
  var lawBtns = LAWS.map(function (L, i) {
    var bt = document.createElement('button');
    bt.textContent = L.name;
    bt.style.cssText = 'font:inherit;font-size:14px;padding:3px 9px;border-radius:6px;cursor:pointer;border:1px solid ' + C.blue;
    bt.onclick = function () { law = LAWS[i]; samples = []; render(); };
    ctr.appendChild(bt);
    return bt;
  });
  var lab = document.createElement('label');
  lab.style.cssText = 'display:flex;align-items:center;gap:6px';
  lab.innerHTML = '<i>\u03C9</i> =';
  var sw = document.createElement('input');
  sw.type = 'range'; sw.min = 0.001; sw.max = 0.999; sw.step = 0.001; sw.value = 0.62; sw.style.width = '150px';
  lab.appendChild(sw);
  var swv = document.createElement('span'); swv.style.minWidth = '42px'; lab.appendChild(swv);
  ctr.appendChild(lab);
  function button(label, fn) {
    var bt = document.createElement('button');
    bt.textContent = label;
    bt.style.cssText = 'font:inherit;font-size:14px;padding:3px 9px;border-radius:6px;cursor:pointer;border:1px solid ' + C.orange + ';background:#fff;color:' + C.orange;
    bt.onclick = fn; ctr.appendChild(bt);
  }
  button('draw 200 \u03C9\u2019s', function () { for (var i = 0; i < 200; i++) samples.push(Math.random()); render(); });
  button('clear', function () { samples = []; render(); });

  var W = 640, H = 318, x0 = 46, x1 = 606, yT = 22, yB = 238;
  var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: 'display:block;max-width:' + W + 'px' });
  el.appendChild(svg);
  var g = mk('g', {}, svg);

  function render() {
    if (!document.body.contains(el)) return;
    lawBtns.forEach(function (bt, i) { var on = LAWS[i] === law; bt.style.background = on ? C.blue : '#fff'; bt.style.color = on ? '#fff' : C.blue; });
    var w = +sw.value; swv.textContent = w.toFixed(3);
    while (g.firstChild) g.removeChild(g.firstChild);
    var X = function (v) { return x0 + (v - law.lo) / (law.hi - law.lo) * (x1 - x0); };
    var Y = function (v) { return yB - v * (yB - yT); };
    var xa = X(Math.max(law.lo, 0));
    mk('line', { x1: x0, y1: yB, x2: x1 + 8, y2: yB, stroke: C.ink, 'stroke-width': 1.3 }, g);
    mk('line', { x1: xa, y1: yB + 4, x2: xa, y2: yT - 10, stroke: C.ink, 'stroke-width': 1.3 }, g);
    txt(g, xa - 13, Y(1) + 5, '1', 13, C.ink, 'end');
    txt(g, x1 + 14, yB + 5, 'x', 15, C.ink, 'start', true);
    for (var t = Math.ceil(law.lo); t <= law.hi; t++) {
      mk('line', { x1: X(t), y1: yB, x2: X(t), y2: yB + 4, stroke: C.ink }, g);
      txt(g, X(t), yB + 18, String(t), 12, C.grey, 'middle');
    }
    // empirical cdf of X(omega_i)
    if (samples.length) {
      var xs = samples.map(law.Q).sort(function (a, b) { return a - b; }), n = xs.length;
      var d = 'M' + X(law.lo) + ' ' + Y(0), D = 0;
      xs.forEach(function (v, i) { d += 'L' + X(v) + ' ' + Y(i / n) + 'L' + X(v) + ' ' + Y((i + 1) / n);
        if (i === 0 || xs[i - 1] !== v) D = Math.max(D, Math.abs(i / n - law.F(v - 1e-9)));
        if (i === n - 1 || xs[i + 1] !== v) D = Math.max(D, Math.abs((i + 1) / n - law.F(v))); });
      d += 'L' + X(law.hi) + ' ' + Y(1);
      mk('path', { d: d, stroke: C.orange, 'stroke-width': 2, fill: 'none', opacity: 0.85 }, g);
      samples.forEach(function (u) {
        mk('line', { x1: xa - 9, y1: Y(u), x2: xa - 3, y2: Y(u), stroke: C.purple, opacity: 0.35 }, g);
        mk('line', { x1: X(law.Q(u)), y1: yB + 24, x2: X(law.Q(u)), y2: yB + 31, stroke: C.orange, opacity: 0.35 }, g);
      });
      txt(g, x1, yB + 74, n + ' draws:  empirical cdf (orange) vs F (blue),  sup |difference| = ' + D.toFixed(3), 13.5, C.orange, 'end');
    }
    // the cdf F
    law.pieces().forEach(function (p) {
      mk('path', { d: 'M' + p.map(function (q) { return X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join('L'),
        stroke: C.blue, 'stroke-width': 2.6, fill: 'none' }, g);
    });
    law.jumps.forEach(function (j) {
      mk('line', { x1: X(j[0]), y1: Y(j[1]), x2: X(j[0]), y2: Y(j[2]), stroke: C.blue, 'stroke-dasharray': '3 3' }, g);
      mk('circle', { cx: X(j[0]), cy: Y(j[1]), r: 3.5, fill: '#fff', stroke: C.blue, 'stroke-width': 1.5 }, g);
      mk('circle', { cx: X(j[0]), cy: Y(j[2]), r: 4, fill: C.blue }, g);
    });
    txt(g, X(law.hi) - 4, Y(1) - 8, 'F', 16, C.blue, 'end', true);
    // the path omega -> X(omega)
    var q = law.Q(w);
    mk('line', { x1: xa, y1: Y(w), x2: X(q), y2: Y(w), stroke: C.purple, 'stroke-width': 1.8 }, g);
    mk('line', { x1: X(q), y1: Y(w), x2: X(q), y2: yB, stroke: C.purple, 'stroke-width': 1.8, 'stroke-dasharray': '5 3' }, g);
    mk('circle', { cx: xa, cy: Y(w), r: 4.5, fill: C.purple }, g);
    mk('circle', { cx: X(q), cy: yB, r: 4.5, fill: C.purple }, g);
    txt(g, xa - 12, Y(w) + 5, '\u03C9', 15, C.purple, 'end', true);
    txt(g, X(q) + 6, yB - 8, 'X(\u03C9) = ' + (Math.abs(q - Math.round(q)) < 1e-9 ? q.toFixed(0) : q.toFixed(3)), 14, C.purple, 'start');
    var inJump = law.jumps.some(function (j) { return w > j[1] && w <= j[2]; });
    txt(g, x0, yB + 54, inJump ? '\u03C9 falls in a jump of F: an atom of X' : '', 13.5, C.purple, 'start');
  }
  sw.addEventListener('input', render);
  render();
};
