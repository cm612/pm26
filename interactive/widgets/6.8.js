(window.PMWidgets = window.PMWidgets || {})['6.8'] = function (el) {
  // Paths of S_n/n: almost-sure convergence under a fourth-moment bound, failure for Cauchy summands.
  var C = {ink: '#1d1d1f', blue: '#1f4fbf', orange: '#c4610f', purple: '#7b2d8e', green: '#2e7d32',
           greenF: '#dcefdc', red: '#b3261e', grey: '#6b6b6b', greyL: '#e9e9ee'};
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var N = 5000, EPS = 0.1, YM = 1.6, COLS = [C.blue, C.orange, C.purple, C.green, C.red, C.grey];
  var LAWS = {
    mixed: {label: '±1 for odd n, Uniform[−√3, √3] for even n',
      draw: function (n) { return n % 2 ? (Math.random() < 0.5 ? -1 : 1) : (2 * Math.random() - 1) * Math.sqrt(3); }},
    rad: {label: 'Rademacher ±1', draw: function () { return Math.random() < 0.5 ? -1 : 1; }},
    expo: {label: 'Exponential(1) − 1', draw: function () { return -Math.log(1 - Math.random()) - 1; }},
    cauchy: {label: 'Cauchy (no mean: hypotheses fail)', draw: function () { return Math.tan(Math.PI * (Math.random() - 0.5)); }}
  };
  var law = 'mixed', uid = 'pm68clip' + Math.floor(Math.random() * 1e9);
  el.innerHTML = '';
  var root = document.createElement('div');
  root.style.cssText = 'font-family:' + FONT + ';color:' + C.ink + ';font-size:15px;line-height:1.35';
  root.innerHTML = '<div style="margin-bottom:6px">Six independent paths of <i>S<sub>n</sub></i>/<i>n</i> for centred summands. ' +
    'Under a uniform bound on E<i>X<sub>n</sub></i><sup>4</sup> every path eventually stays in the band ±0.1 (almost sure convergence); ' +
    'Cauchy summands have no mean and the averages never settle.</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;margin-bottom:4px">' +
    '<label>summands <select data-k="law" style="font:inherit;font-size:14px"></select></label>' +
    '<button data-k="go" style="font:inherit;font-size:14px;padding:1px 10px">resample</button></div>';
  var sel = root.querySelector('[data-k=law]');
  Object.keys(LAWS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LAWS[k].label; sel.appendChild(o); });
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 640 260'); svg.style.cssText = 'width:100%;height:auto;display:block';
  root.appendChild(svg);
  var readout = document.createElement('div');
  readout.style.cssText = 'font-size:14px;color:' + C.grey + ';margin-top:2px';
  root.appendChild(readout);
  el.appendChild(root);

  var x0 = 52, y0 = 14, w = 548, h = 206, LMAX = Math.log10(N);
  var X = function (n) { return x0 + Math.log10(n) / LMAX * w; };
  var Y = function (v) { return y0 + h / 2 - v / YM * h / 2; };
  var idx = [];
  for (var j = 0; j <= 420; j++) { var n = Math.round(Math.pow(N, j / 420)); if (!idx.length || n > idx[idx.length - 1]) idx.push(n); }
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-family="' + FONT + '" font-size="' + (o.size || 13.5) +
      '" text-anchor="' + (o.anchor || 'middle') + '" fill="' + (o.fill || C.ink) + '">' + s + '</text>';
  }
  function draw() {
    var L = LAWS[law], g = '', outside = 0, k, m;
    g += '<defs><clipPath id="' + uid + '"><rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + h + '"/></clipPath></defs>';
    g += '<rect x="' + x0 + '" y="' + Y(EPS).toFixed(1) + '" width="' + w + '" height="' + (Y(-EPS) - Y(EPS)).toFixed(1) + '" fill="' + C.greenF + '"/>';
    g += '<line x1="' + x0 + '" y1="' + Y(0) + '" x2="' + (x0 + w) + '" y2="' + Y(0) + '" stroke="' + C.ink + '" stroke-width="0.8"/>';
    for (k = 0; k < COLS.length; k++) {
      var s = 0, d = '', p = 0;
      for (m = 1; m <= N; m++) {
        s += L.draw(m);
        if (m === idx[p]) { d += (p ? 'L' : 'M') + X(m).toFixed(1) + ' ' + Y(s / m).toFixed(1); p++; }
      }
      if (Math.abs(s / N) > EPS) outside++;
      g += '<path d="' + d + '" fill="none" stroke="' + COLS[k] + '" stroke-width="1.2" stroke-linejoin="round" clip-path="url(#' + uid + ')"/>';
    }
    g += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + C.grey + '" stroke-width="0.8"/>';
    [1, 10, 100, 1000].forEach(function (v) { g += T(X(v), y0 + h + 17, '' + v); });
    g += T(x0 + w + 14, y0 + h + 17, '<tspan font-style="italic">n</tspan>', {size: 15});
    [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].forEach(function (v) { g += T(x0 - 6, Y(v) + 4, (v < 0 ? '−' : '') + Math.abs(v), {anchor: 'end'}); });
    g += T(x0 + w + 4, Y(0) + 4, '±0.1', {anchor: 'start', fill: C.green});
    g += T(x0 + w / 2, y0 + h + 36, 'log scale in <tspan font-style="italic">n</tspan>, up to <tspan font-style="italic">n</tspan> = 5000', {fill: C.grey});
    svg.innerHTML = g;
    readout.innerHTML = 'At <i>n</i> = 5000, ' + outside + ' of ' + COLS.length + ' paths lie outside the band |<i>S<sub>n</sub></i>/<i>n</i>| ≤ 0.1.' +
      (law === 'cauchy' ? ' For Cauchy summands <i>S<sub>n</sub></i>/<i>n</i> is again standard Cauchy for every <i>n</i>, so P(|<i>S<sub>n</sub></i>/<i>n</i>| > 0.1) ≈ 0.94 never decreases.' : '');
  }
  sel.addEventListener('change', function () { law = sel.value; draw(); });
  root.querySelector('[data-k=go]').addEventListener('click', draw);
  draw();
};
