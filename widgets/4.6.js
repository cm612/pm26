(window.PMWidgets = window.PMWidgets || {})['4.6'] = function (el) {
  // Hölder's inequality in R^2 (counting measure): dual unit balls B_p, B_q and the supporting line.
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', blueF: '#dde6fb', orange: '#c4610f', purple: '#7b2d8e',
            green: '#2e7d32', grey: '#6b6b6b', greyL: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  el.innerHTML = '';
  function mk(tag, css, html) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function sv(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }
  var root = mk('div', 'font-family:' + FONT + ';color:' + C.ink + ';font-size:15px;line-height:1.4');
  el.appendChild(root);
  root.appendChild(mk('div', 'margin-bottom:6px',
    'Unit balls <span style="color:' + C.blue + '">B<sub><i>p</i></sub></span> and ' +
    '<span style="color:' + C.orange + '">B<sub><i>q</i></sub></span> of ℝ² (1/<i>p</i> + 1/<i>q</i> = 1). ' +
    'For <i>x</i> on the sphere of ‖·‖<sub><i>p</i></sub>, its dual <i>y</i> has ‖<i>y</i>‖<sub><i>q</i></sub> = 1 = ⟨<i>x</i>, <i>y</i>⟩, ' +
    'and the <span style="color:' + C.green + '">line ⟨<i>z</i>, <i>y</i>⟩ = 1</span> supports B<sub><i>p</i></sub> at <i>x</i>: ' +
    'that is Hölder. Drag the <span style="color:' + C.purple + '">purple point <i>z</i></span>.'));
  var row = mk('div', 'display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start');
  root.appendChild(row);
  var S = 340, R = 1.35, sc = S / (2 * R);
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + S + ' ' + S);
  svg.style.cssText = 'width:340px;max-width:100%;height:auto;display:block;touch-action:none;background:#fff;cursor:crosshair';
  row.appendChild(svg);
  var info = mk('div', 'flex:1;min-width:230px;padding-top:4px');
  row.appendChild(info);
  var ctr = mk('div', 'margin-top:6px');
  root.appendChild(ctr);
  function slider(min, max, step, val) {
    var wrap = mk('label', 'display:flex;align-items:center;gap:10px;margin:3px 0');
    var span = mk('span', 'min-width:200px');
    var inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    inp.style.flex = '1';
    wrap.appendChild(span); wrap.appendChild(inp); ctr.appendChild(wrap);
    return { inp: inp, span: span };
  }
  var sT = slider(0, 1, 0.01, 0.75);   // t = 1/q = 1 - 1/p
  var sA = slider(0, 360, 1, 35);      // angle of x
  var X = function (u) { return S / 2 + u * sc; };
  var Y = function (v) { return S / 2 - v * sc; };
  // static axes
  sv('line', { x1: X(-R), y1: Y(0), x2: X(R), y2: Y(0), stroke: C.grey, 'stroke-width': 1 });
  sv('line', { x1: X(0), y1: Y(-R), x2: X(0), y2: Y(R), stroke: C.grey, 'stroke-width': 1 });
  [-1, 1].forEach(function (v) {
    sv('line', { x1: X(v), y1: Y(0) - 4, x2: X(v), y2: Y(0) + 4, stroke: C.grey });
    sv('line', { x1: X(0) - 4, y1: Y(v), x2: X(0) + 4, y2: Y(v), stroke: C.grey });
  });
  var t1 = sv('text', { x: X(1) + 4, y: Y(0) + 16, fill: C.grey, 'font-size': 13 }); t1.textContent = '1';
  var a1 = sv('text', { x: X(R) - 4, y: Y(0) - 6, fill: C.grey, 'font-size': 14, 'text-anchor': 'end', 'font-style': 'italic' });
  a1.textContent = 'x₁';
  var a2 = sv('text', { x: X(0) + 6, y: Y(R) + 14, fill: C.grey, 'font-size': 14, 'font-style': 'italic' });
  a2.textContent = 'x₂';
  var pathP = sv('path', { fill: C.blueF, 'fill-opacity': 0.55, stroke: C.blue, 'stroke-width': 2.2 });
  var pathQ = sv('path', { fill: 'none', stroke: C.orange, 'stroke-width': 2.2 });
  var lineG = sv('line', { stroke: C.green, 'stroke-width': 2.2 });
  var segZ = sv('line', { stroke: C.purple, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' });
  var arrX = sv('path', { stroke: C.blue, 'stroke-width': 2, fill: C.blue });
  var arrY = sv('path', { stroke: C.orange, 'stroke-width': 2, fill: C.orange });
  var dotX = sv('circle', { r: 4.5, fill: C.blue });
  var dotZ = sv('circle', { r: 7, fill: C.purple, stroke: '#fff', 'stroke-width': 1.5 });
  var labX = sv('text', { fill: C.blue, 'font-size': 17, 'font-style': 'italic' }); labX.textContent = 'x';
  var labY = sv('text', { fill: C.orange, 'font-size': 17, 'font-style': 'italic' }); labY.textContent = 'y';
  var labZ = sv('text', { fill: C.purple, 'font-size': 17, 'font-style': 'italic' }); labZ.textContent = 'z';
  var z = [0.45, -0.85];

  function norm(v, p) {
    if (p === Infinity) return Math.max(Math.abs(v[0]), Math.abs(v[1]));
    return Math.pow(Math.pow(Math.abs(v[0]), p) + Math.pow(Math.abs(v[1]), p), 1 / p);
  }
  function ballPath(p) {
    var d = '';
    for (var k = 0; k <= 720; k++) {
      var a = 2 * Math.PI * k / 720, c = Math.cos(a), s = Math.sin(a), r = 1 / norm([c, s], p);
      d += (k ? 'L' : 'M') + X(r * c).toFixed(1) + ',' + Y(r * s).toFixed(1);
    }
    return d + 'Z';
  }
  function sgn(u) { return u > 1e-12 ? 1 : (u < -1e-12 ? -1 : 0); }
  function dual(x, p) {                      // y with ||y||_q = 1 and <x,y> = ||x||_p = 1
    if (p === 1) return [sgn(x[0]), sgn(x[1])];
    if (p === Infinity) {
      var a0 = Math.abs(x[0]), a1 = Math.abs(x[1]);
      if (Math.abs(a0 - a1) < 1e-9) return [sgn(x[0]) / 2, sgn(x[1]) / 2];
      return a0 > a1 ? [sgn(x[0]), 0] : [0, sgn(x[1])];
    }
    return [sgn(x[0]) * Math.pow(Math.abs(x[0]), p - 1), sgn(x[1]) * Math.pow(Math.abs(x[1]), p - 1)];
  }
  function clipLine(P0, d) {                 // the line P0 + s d, clipped to the square [-R,R]^2
    var lo = -1e3, hi = 1e3;
    for (var i = 0; i < 2; i++) {
      if (Math.abs(d[i]) < 1e-12) { if (Math.abs(P0[i]) > R) return null; continue; }
      var a = (-R - P0[i]) / d[i], b = (R - P0[i]) / d[i];
      if (a > b) { var t = a; a = b; b = t; }
      lo = Math.max(lo, a); hi = Math.min(hi, b);
    }
    return lo < hi ? [[P0[0] + lo * d[0], P0[1] + lo * d[1]], [P0[0] + hi * d[0], P0[1] + hi * d[1]]] : null;
  }
  function arrowPath(v) {                    // arrow from the origin to v (data coordinates)
    var x2 = X(v[0]), y2 = Y(v[1]), dx = x2 - X(0), dy = y2 - Y(0), n = Math.hypot(dx, dy) || 1;
    var ux = dx / n, uy = dy / n, h = 9, bx = x2 - h * ux, by = y2 - h * uy;
    return 'M' + X(0) + ',' + Y(0) + 'L' + bx.toFixed(1) + ',' + by.toFixed(1) +
      'M' + x2.toFixed(1) + ',' + y2.toFixed(1) + 'L' + (bx - 0.42 * h * uy).toFixed(1) + ',' + (by + 0.42 * h * ux).toFixed(1) +
      'L' + (bx + 0.42 * h * uy).toFixed(1) + ',' + (by - 0.42 * h * ux).toFixed(1) + 'Z';
  }
  function f3(v) { return (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3).replace('-', '−'); }
  function fp(p) { return p === Infinity ? '∞' : (Math.abs(p - Math.round(p)) < 1e-9 ? String(Math.round(p)) : p.toFixed(2)); }
  function draw() {
    var t = +sT.inp.value, p = t >= 1 ? Infinity : 1 / (1 - t), q = t <= 0 ? Infinity : 1 / t;
    var th = (+sA.inp.value) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), r = 1 / norm([c, s], p);
    var x = [r * c, r * s], y = dual(x, p);
    sT.span.innerHTML = '<i>p</i> = ' + fp(p) + ', <i>q</i> = ' + fp(q) + ' (1/<i>q</i> = ' + t.toFixed(2) + ')';
    sA.span.innerHTML = 'direction of <i>x</i>: ' + sA.inp.value + '°';
    pathP.setAttribute('d', ballPath(p));
    pathQ.setAttribute('d', ballPath(q));
    var ny = Math.hypot(y[0], y[1]), seg = clipLine(x, [-y[1] / ny, y[0] / ny]);
    if (seg) {
      lineG.setAttribute('x1', X(seg[0][0])); lineG.setAttribute('y1', Y(seg[0][1]));
      lineG.setAttribute('x2', X(seg[1][0])); lineG.setAttribute('y2', Y(seg[1][1]));
    }
    arrX.setAttribute('d', arrowPath(x));
    arrY.setAttribute('d', arrowPath(y));
    dotX.setAttribute('cx', X(x[0])); dotX.setAttribute('cy', Y(x[1]));
    dotZ.setAttribute('cx', X(z[0])); dotZ.setAttribute('cy', Y(z[1]));
    segZ.setAttribute('x1', X(0)); segZ.setAttribute('y1', Y(0));
    segZ.setAttribute('x2', X(z[0])); segZ.setAttribute('y2', Y(z[1]));
    labX.setAttribute('x', X(x[0] * 1.12) - 4); labX.setAttribute('y', Y(x[1] * 1.12) + 5);
    labY.setAttribute('x', X(y[0] * 0.55) + 6); labY.setAttribute('y', Y(y[1] * 0.55) + 16);
    labZ.setAttribute('x', X(z[0]) + 10); labZ.setAttribute('y', Y(z[1]) - 8);
    var nzp = norm(z, p), nyq = norm(y, q), ixy = x[0] * y[0] + x[1] * y[1], izy = z[0] * y[0] + z[1] * y[1];
    info.innerHTML =
      '<div style="color:' + C.blue + '"><i>x</i> = (' + f3(x[0]) + ', ' + f3(x[1]) + '), ‖<i>x</i>‖<sub><i>p</i></sub> = ' + f3(norm(x, p)) + '</div>' +
      '<div style="color:' + C.orange + '"><i>y</i> = (' + f3(y[0]) + ', ' + f3(y[1]) + '), ‖<i>y</i>‖<sub><i>q</i></sub> = ' + f3(nyq) + '</div>' +
      '<div style="margin-bottom:8px">⟨<i>x</i>, <i>y</i>⟩ = ' + f3(ixy) + ' = ‖<i>x</i>‖<sub><i>p</i></sub>‖<i>y</i>‖<sub><i>q</i></sub>: equality</div>' +
      '<div style="color:' + C.purple + '"><i>z</i> = (' + f3(z[0]) + ', ' + f3(z[1]) + '), ‖<i>z</i>‖<sub><i>p</i></sub> = ' + f3(nzp) + '</div>' +
      '<div style="color:' + C.purple + '">⟨<i>z</i>, <i>y</i>⟩ = ' + f3(izy) + ' ≤ ‖<i>z</i>‖<sub><i>p</i></sub>‖<i>y</i>‖<sub><i>q</i></sub> = ' + f3(nzp * nyq) + '</div>' +
      '<div style="color:' + C.green + ';margin-top:8px">every <i>z</i> in B<sub><i>p</i></sub> lies on the side ⟨<i>z</i>, <i>y</i>⟩ ≤ 1 of the green line</div>' +
      '<div style="color:' + C.grey + ';margin-top:8px;font-size:14px">' +
      (p === 1 || p === Infinity ? 'at <i>p</i> = 1 or ∞ the ball has corners: the supporting line at a corner is not unique.'
        : '<i>y<sub>i</sub></i> = sgn(<i>x<sub>i</sub></i>)|<i>x<sub>i</sub></i>|<sup><i>p</i>−1</sup>, so ‖<i>y</i>‖<sub><i>q</i></sub><sup><i>q</i></sup> = Σ|<i>x<sub>i</sub></i>|<sup><i>p</i></sup> = 1.') + '</div>';
  }
  var drag = false;
  function clamp(u) { return Math.max(-R, Math.min(R, u)); }
  function setZ(ev) {
    var rc = svg.getBoundingClientRect();
    var px = (ev.clientX - rc.left) * S / rc.width, py = (ev.clientY - rc.top) * S / rc.height;
    z = [clamp((px - S / 2) / sc), clamp((S / 2 - py) / sc)];
    draw();
  }
  svg.addEventListener('pointerdown', function (e) {
    drag = true;
    try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    setZ(e); e.preventDefault();
  });
  svg.addEventListener('pointermove', function (e) { if (drag) setZ(e); });
  svg.addEventListener('pointerup', function () { drag = false; });
  svg.addEventListener('pointercancel', function () { drag = false; });
  sT.inp.addEventListener('input', draw);
  sA.inp.addEventListener('input', draw);
  draw();
};
