(window.PMWidgets = window.PMWidgets || {})['7.10'] = function (el) {
  // Birkhoff averages S_n(1_A)(x)/n along several orbits of a measure-preserving map of (0,1].
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', orange: '#c4610f', orangeF: '#fbe5cf', purple: '#7b2d8e',
    green: '#2e7d32', red: '#b3261e', grey: '#6b6b6b', light: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var COLS = [C.blue, C.purple, C.green, C.red, '#5f7fd0'];
  var N = 2000, P = 5, W = 640, H = 340, ALPHA = (Math.sqrt(5) - 1) / 2;
  var state = { map: 'irr', a: 0.2, len: 0.3, orbits: [], shown: 0, raf: null };

  el.innerHTML = '';
  var root = document.createElement('div');
  root.style.cssText = 'font-family:' + FONT + ';color:' + C.ink + ';background:#fff;font-size:15px;line-height:1.4;max-width:' + W + 'px';
  el.appendChild(root);
  var info = document.createElement('div');
  info.innerHTML = 'Time averages <i>S<sub>n</sub></i>(<b>1</b><sub><i>A</i></sub>)(<i>x</i>)/<i>n</i> = fraction of the first <i>n</i> orbit points in <i>A</i>, for 5 starting points <i>x</i>; dashed line: the space average <i>μ</i>(<i>A</i>).';
  info.style.marginBottom = '6px';
  root.appendChild(info);

  var bar = document.createElement('div');
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin-bottom:4px;font-size:14px';
  root.appendChild(bar);
  var sel = document.createElement('select');
  sel.style.cssText = 'font-family:inherit;font-size:14px';
  [['irr', 'rotation by α = (√5−1)/2 (ergodic)'], ['dbl', 'doubling map x ↦ 2x mod 1 (ergodic)'],
    ['rat', 'rotation by 1/4 (not ergodic)']].forEach(function (o) {
    var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op);
  });
  bar.appendChild(sel);
  function slider(label, min, max, val) {
    var wrap = document.createElement('label');
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px';
    var s = document.createElement('input');
    s.type = 'range'; s.min = min; s.max = max; s.step = 0.01; s.value = val; s.style.width = '90px';
    var out = document.createElement('span'); out.style.minWidth = '2.4em';
    wrap.appendChild(document.createTextNode(label)); wrap.appendChild(s); wrap.appendChild(out);
    bar.appendChild(wrap);
    return { input: s, out: out };
  }
  var sA = slider('A = (a, a+ℓ]:  a', 0, 0.95, state.a);
  var sL = slider('ℓ', 0.05, 1, state.len);
  var btn = document.createElement('button');
  btn.textContent = 'New starting points';
  btn.style.cssText = 'font-family:inherit;font-size:14px;padding:2px 8px;cursor:pointer';
  bar.appendChild(btn);

  var cv = document.createElement('canvas');
  var dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.cssText = 'width:100%;max-width:' + W + 'px;height:auto;display:block';
  root.appendChild(cv);
  var ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);

  // ---- orbits: arrays of the points theta^k(x), k = 0..N-1
  function newOrbits() {
    state.orbits = [];
    for (var p = 0; p < P; p++) {
      var xs = new Float64Array(N), k, x;
      if (state.map === 'dbl') {
        // x = 0.b1 b2 b3 ... with i.i.d. fair bits; theta^k(x) = 0.b_{k+1} b_{k+2} ... (53 bits kept exactly)
        var bits = new Uint8Array(N + 60);
        for (k = 0; k < bits.length; k++) bits[k] = Math.random() < 0.5 ? 1 : 0;
        x = 0;
        for (k = 52; k >= 0; k--) x = (x + bits[k]) / 2;
        for (k = 0; k < N; k++) {
          xs[k] = x;
          var y = 2 * x; y -= Math.floor(y);
          x = y + bits[k + 53] * Math.pow(2, -53);
        }
      } else {
        var step = state.map === 'irr' ? ALPHA : 0.25;
        x = Math.random();
        for (k = 0; k < N; k++) { xs[k] = x; x += step; if (x >= 1) x -= 1; }
      }
      state.orbits.push(xs);
    }
  }
  function inA(x) { return x > state.a && x <= state.a + state.len; }

  // ---- plot geometry
  var L = 52, R = 596, T = 96, B = 300;
  function X(n) { return L + (R - L) * Math.log(n) / Math.log(N); }
  function Y(v) { return B - (B - T) * v; }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.font = '13px ' + FONT; ctx.textBaseline = 'middle';
    // strip: the state space (0,1], the set A and the first points of orbit 1
    var s0 = L, s1 = R, sy = 34;
    ctx.fillStyle = C.orangeF; ctx.fillRect(s0 + (s1 - s0) * state.a, sy - 9, (s1 - s0) * state.len, 18);
    ctx.strokeStyle = '#9a9aa2'; ctx.lineWidth = 1; ctx.strokeRect(s0, sy - 9, s1 - s0, 18);
    var m = Math.min(state.shown, 300), o = state.orbits[0];
    for (var k = 0; k < m; k++) {
      ctx.fillStyle = inA(o[k]) ? C.orange : C.blue;
      ctx.fillRect(s0 + (s1 - s0) * o[k] - 0.75, sy - 6, 1.5, 12);
    }
    ctx.fillStyle = C.grey; ctx.textAlign = 'right'; ctx.fillText('0', s0 - 4, sy);
    ctx.textAlign = 'left'; ctx.fillText('1', s1 + 4, sy);
    ctx.fillText('state space (0, 1]: first ' + m + ' points of orbit 1 (blue path)', s0, sy + 20);
    ctx.fillStyle = C.orange; ctx.textAlign = 'center'; ctx.font = 'italic 14px ' + FONT;
    ctx.fillText('A', s0 + (s1 - s0) * (state.a + state.len / 2), sy - 18);
    ctx.font = '13px ' + FONT;
    // axes
    ctx.strokeStyle = C.light; ctx.lineWidth = 1;
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(R, Y(v)); ctx.stroke();
      ctx.fillStyle = C.ink; ctx.textAlign = 'right'; ctx.fillText(String(v), L - 6, Y(v));
    });
    ctx.strokeStyle = '#9a9aa2';
    ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = C.ink;
    [1, 10, 100, 1000].forEach(function (n) {
      ctx.beginPath(); ctx.moveTo(X(n), B); ctx.lineTo(X(n), B + 4); ctx.stroke();
      ctx.fillText(String(n), X(n), B + 14);
    });
    ctx.fillStyle = C.grey; ctx.fillText('n (log scale)', (L + R) / 2, B + 32);
    // space average
    var mu = state.len;
    ctx.strokeStyle = C.orange; ctx.lineWidth = 1.8; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(L, Y(mu)); ctx.lineTo(R, Y(mu)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = C.orange; ctx.textAlign = 'right';
    ctx.fillText('μ(A) = ' + mu.toFixed(2), R, Y(mu) + (mu > 0.85 ? 12 : -10));
    // running averages
    for (var p = 0; p < P; p++) {
      var xs = state.orbits[p], s = 0;
      ctx.strokeStyle = COLS[p]; ctx.lineWidth = 1.5; ctx.beginPath();
      for (var n = 1; n <= state.shown; n++) {
        s += inA(xs[n - 1]) ? 1 : 0;
        if (n === 1) ctx.moveTo(X(1), Y(s)); else ctx.lineTo(X(n), Y(s / n));
      }
      ctx.stroke();
      if (state.map === 'rat' && state.shown === N) {
        // exact limit: fraction of the 4-cycle inside A (an invariant function of x)
        var c = 0;
        for (var j = 0; j < 4; j++) c += inA(xs[j]) ? 1 : 0;
        ctx.fillStyle = COLS[p]; ctx.fillRect(R + 4 + 7 * p, Y(c / 4) - 1.5, 6, 3);
      }
    }
    ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.font = '13px ' + FONT;
    ctx.fillText('fraction of time spent in A', L + 6, T - 8);
    ctx.fillStyle = C.grey; ctx.textAlign = 'right';
    var msg = state.map === 'rat'
      ? 'not ergodic: limits (ticks at right) depend on x'
      : 'ergodic: all paths tend to μ(A)';
    ctx.fillText(msg, R, T - 8);
  }

  function animate() {
    if (state.raf) cancelAnimationFrame(state.raf);
    state.shown = 1;
    function frame() {
      if (!document.body.contains(el)) return;
      state.shown = Math.min(N, Math.ceil(state.shown * 1.09) + 1);
      draw();
      if (state.shown < N) state.raf = requestAnimationFrame(frame); else state.raf = null;
    }
    state.raf = requestAnimationFrame(frame);
  }
  function syncSliders() {
    state.a = +sA.input.value;
    state.len = Math.min(+sL.input.value, 1 - state.a);
    sL.input.value = state.len;
    sA.out.textContent = state.a.toFixed(2);
    sL.out.textContent = state.len.toFixed(2);
  }
  sel.addEventListener('change', function () { state.map = sel.value; newOrbits(); animate(); });
  btn.addEventListener('click', function () { newOrbits(); animate(); });
  [sA.input, sL.input].forEach(function (s) {
    s.addEventListener('input', function () {
      syncSliders();
      if (!state.raf) { state.shown = N; draw(); }
    });
  });
  syncSliders();
  newOrbits();
  state.shown = 1;
  draw();
  animate();
};
