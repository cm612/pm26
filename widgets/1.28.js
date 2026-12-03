(window.PMWidgets = window.PMWidgets || {})['1.28'] = function (el) {
  // Lebesgue measure of a disc squeezed between unions of dyadic squares (sets of the ring of boxes).
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', orange: '#c4610f', orangeF: '#fbe5cf',
            purple: '#7b2d8e', grey: '#6b6b6b', light: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var NS = 'http://www.w3.org/2000/svg';
  var CX = 1.03, CY = 0.97, R = 0.8, KMIN = 1, KMAX = 7, SIDE = 2;   // disc inside the square [0,2)^2
  var AREA = Math.PI * R * R, k = 3;

  function html(tag, css, parent, inner) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (inner != null) e.innerHTML = inner;
    if (parent) parent.appendChild(e);
    return e;
  }
  function mk(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  // classify the dyadic squares of side h = 2^-k: inside the disc, or meeting it
  function count(kk) {
    var h = Math.pow(2, -kk), n = Math.round(SIDE / h), inside = 0, meet = 0, cells = [];
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      var x0 = i * h, y0 = j * h, x1 = x0 + h, y1 = y0 + h;
      var nx = Math.max(x0, Math.min(CX, x1)) - CX, ny = Math.max(y0, Math.min(CY, y1)) - CY;
      if (nx * nx + ny * ny >= R * R) continue;                       // does not meet the open disc
      var fx = Math.max(Math.abs(x0 - CX), Math.abs(x1 - CX)), fy = Math.max(Math.abs(y0 - CY), Math.abs(y1 - CY));
      var ins = fx * fx + fy * fy <= R * R;                            // whole closed square inside
      meet++; if (ins) inside++;
      cells.push([x0, y0, ins]);
    }
    return { h: h, inner: inside * h * h, outer: meet * h * h, cells: cells, nIn: inside, nMeet: meet };
  }
  var stats = [];
  for (var kk = KMIN; kk <= KMAX; kk++) stats[kk] = count(kk);

  // ---------- DOM
  el.innerHTML = '';
  el.style.fontFamily = FONT;
  el.style.color = C.ink;
  html('div', 'font-size:15px;line-height:1.4;margin-bottom:8px', el,
    'A disc of radius 0.8 and dyadic squares of side 2<sup>\u2212<i>k</i></sup>: the squares inside it ' +
    '(<span style="color:' + C.blue + '">blue</span>) and those meeting it (blue and <span style="color:' +
    C.orange + '">orange</span>) are finite unions of boxes, so by monotonicity their areas squeeze ' +
    '<i>\u03bc</i>(disc) = <i>\u03c0r</i><sup>2</sup>.');
  var ctr = html('div', 'display:flex;align-items:center;gap:10px;font-size:15px;margin-bottom:6px', el);
  var lab = html('span', 'min-width:150px', ctr, '');
  var slider = html('input', 'flex:1 1 200px;accent-color:' + C.purple, ctr);
  slider.type = 'range'; slider.min = KMIN; slider.max = KMAX; slider.step = 1; slider.value = k;
  slider.setAttribute('aria-label', 'grid level k');
  var row = html('div', 'display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start', el);
  var PX = 300, dpr = Math.max(1, window.devicePixelRatio || 1);
  var cv = html('canvas', 'width:' + PX + 'px;height:' + PX + 'px;border:1px solid ' + C.light, row);
  cv.width = Math.round(PX * dpr); cv.height = Math.round(PX * dpr);
  cv.setAttribute('aria-label', 'dyadic squares covering the disc');
  var ctx = cv.getContext('2d');
  var svg = mk('svg', { viewBox: '0 0 310 300', width: '310', height: '300', 'font-family': FONT,
    style: 'display:block;max-width:100%' }, row);
  var info = html('div', 'font-size:15px;line-height:1.45;margin-top:6px', el, '');
  slider.addEventListener('input', function () { k = parseInt(slider.value, 10); draw(); });

  function drawGrid() {
    var s = stats[k], sc = PX / SIDE;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, PX, PX);
    var hp = s.h * sc;
    s.cells.forEach(function (c) {
      ctx.fillStyle = c[2] ? C.blueF : C.orangeF;
      ctx.fillRect(c[0] * sc, PX - (c[1] * sc + hp), hp, hp);
    });
    if (k <= 5) {
      ctx.strokeStyle = 'rgba(107,107,107,0.45)'; ctx.lineWidth = 0.6;
      s.cells.forEach(function (c) { ctx.strokeRect(c[0] * sc, PX - (c[1] * sc + hp), hp, hp); });
    }
    ctx.beginPath(); ctx.arc(CX * sc, PX - CY * sc, R * sc, 0, 2 * Math.PI);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.stroke();
  }
  function drawChart() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var L = 46, Rr = 296, T = 24, B = 250, ymax = 4;
    var X = function (q) { return L + (Rr - L) * (q - KMIN) / (KMAX - KMIN); };
    var Y = function (v) { return B - (B - T) * v / ymax; };
    mk('text', { x: L, y: 14, 'font-size': 14, fill: C.purple }, svg, 'areas of the two unions of squares');
    for (var v = 0; v <= ymax; v++) {
      mk('line', { x1: L, y1: Y(v), x2: Rr, y2: Y(v), stroke: C.light }, svg);
      mk('text', { x: L - 6, y: Y(v) + 4, 'font-size': 12, 'text-anchor': 'end', fill: C.grey }, svg, String(v));
    }
    mk('line', { x1: L, y1: B, x2: Rr, y2: B, stroke: C.ink }, svg);
    mk('line', { x1: L, y1: T, x2: L, y2: B, stroke: C.ink }, svg);
    for (var q = KMIN; q <= KMAX; q++) {
      mk('text', { x: X(q), y: B + 17, 'font-size': 12, 'text-anchor': 'middle', fill: C.grey }, svg, String(q));
    }
    var t = mk('text', { x: (L + Rr) / 2, y: B + 36, 'font-size': 14, 'text-anchor': 'middle', fill: C.ink }, svg, 'grid level ');
    mk('tspan', { 'font-style': 'italic' }, t, 'k');
    mk('line', { x1: L, y1: Y(AREA), x2: Rr, y2: Y(AREA), stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, svg);
    var tt = mk('text', { x: L + 8, y: Y(AREA) - 7, 'font-size': 13, fill: C.ink }, svg, '');
    mk('tspan', { 'font-style': 'italic' }, tt, '\u03c0r');
    mk('tspan', { dy: -5, 'font-size': 9 }, tt, '2');
    mk('tspan', { dy: 5 }, tt, ' \u2248 2.011');
    [['outer', C.orange], ['inner', C.blue]].forEach(function (p) {
      var pts = [];
      for (var q = KMIN; q <= KMAX; q++) pts.push(X(q).toFixed(1) + ',' + Y(stats[q][p[0]]).toFixed(1));
      mk('polyline', { points: pts.join(' '), fill: 'none', stroke: p[1], 'stroke-width': 1.8 }, svg);
      for (q = KMIN; q <= KMAX; q++) {
        mk('circle', { cx: X(q), cy: Y(stats[q][p[0]]), r: q === k ? 5.5 : 3, fill: q === k ? p[1] : '#fff',
          stroke: p[1], 'stroke-width': 1.6 }, svg);
      }
    });
  }
  function draw() {
    var s = stats[k];
    lab.innerHTML = 'level <i>k</i> = ' + k + ' &nbsp;(side 1/' + Math.pow(2, k) + ')';
    drawGrid();
    drawChart();
    info.innerHTML = '<span style="color:' + C.blue + '">inner: ' + s.nIn + ' squares, area ' + s.inner.toFixed(4) +
      '</span> &nbsp;\u2264&nbsp; <i>\u03c0r</i><sup>2</sup> = ' + AREA.toFixed(4) + ' &nbsp;\u2264&nbsp; ' +
      '<span style="color:' + C.orange + '">outer: ' + s.nMeet + ' squares, area ' + s.outer.toFixed(4) + '</span>.' +
      ' The gap ' + (s.outer - s.inner).toFixed(4) + ' comes from the squares along the circle and halves ' +
      'roughly with each level.';
  }
  draw();
};
