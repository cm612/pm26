(window.PMWidgets = window.PMWidgets || {})['7.16'] = function (el) {
  // Strong law of large numbers: running means S_n/n of i.i.d. samples, several independent paths.
  var C = { ink: '#1d1d1f', blue: '#1f4fbf', orange: '#c4610f', purple: '#7b2d8e', green: '#2e7d32',
    red: '#b3261e', grey: '#6b6b6b', light: '#e9e9ee' };
  var FONT = "'Latin Modern Roman','CMU Serif','STIX Two Text','Cambria','Times New Roman',serif";
  var COLS = [C.blue, C.purple, C.green, C.red, '#5f7fd0', '#b07cc0'];
  var N = 10000, P = 6, W = 640, H = 330;
  var LAWS = {
    die: { name: 'fair die {1,…,6}', mean: 3.5, lo: 1, hi: 6, ticks: [1, 2, 3, 4, 5, 6], note: 'finite variance',
      draw: function () { return 1 + Math.floor(6 * Math.random()); } },
    exp: { name: 'exponential, mean 1', mean: 1, lo: 0, hi: 3, ticks: [0, 1, 2, 3], note: 'finite variance',
      draw: function () { return -Math.log(1 - Math.random()); } },
    par: { name: 'Pareto(3/2): mean 3, infinite variance', mean: 3, lo: 1, hi: 7, ticks: [1, 3, 5, 7],
      note: 'E|X| < ∞ but infinite variance: slower, jumpy convergence',
      draw: function () { return Math.pow(1 - Math.random(), -2 / 3); } },
    cau: { name: 'standard Cauchy (no mean)', mean: null, lo: -5, hi: 5, ticks: [-5, -2.5, 0, 2.5, 5],
      note: 'E|X₁| = ∞: no finite limit, as in Proposition 7.18',
      draw: function () { return Math.tan(Math.PI * (Math.random() - 0.5)); } }
  };
  var state = { law: 'die', paths: [], shown: 0, raf: null };

  el.innerHTML = '';
  var root = document.createElement('div');
  root.style.cssText = 'font-family:' + FONT + ';color:' + C.ink + ';background:#fff;font-size:15px;line-height:1.4;max-width:' + W + 'px';
  el.appendChild(root);
  var info = document.createElement('div');
  info.innerHTML = 'Running means <i>S<sub>n</sub></i>/<i>n</i> = (<i>X</i><sub>1</sub> + ⋯ + <i>X<sub>n</sub></i>)/<i>n</i> of i.i.d. samples, six independent paths. The strong law: almost every path converges to <i>ν</i> = <b>E</b><i>X</i><sub>1</sub>.';
  info.style.marginBottom = '6px';
  root.appendChild(info);
  var bar = document.createElement('div');
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin-bottom:4px;font-size:14px';
  root.appendChild(bar);
  var sel = document.createElement('select');
  sel.style.cssText = 'font-family:inherit;font-size:14px';
  Object.keys(LAWS).forEach(function (k) {
    var op = document.createElement('option'); op.value = k; op.textContent = 'law of X₁: ' + LAWS[k].name; sel.appendChild(op);
  });
  bar.appendChild(sel);
  var btn = document.createElement('button');
  btn.textContent = 'Resample';
  btn.style.cssText = 'font-family:inherit;font-size:14px;padding:2px 10px;cursor:pointer';
  bar.appendChild(btn);

  var cv = document.createElement('canvas');
  var dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.cssText = 'width:100%;max-width:' + W + 'px;height:auto;display:block';
  root.appendChild(cv);
  var ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);

  function resample() {
    var law = LAWS[state.law];
    state.paths = [];
    for (var p = 0; p < P; p++) {
      var m = new Float64Array(N), s = 0;
      for (var n = 1; n <= N; n++) { s += law.draw(); m[n - 1] = s / n; }
      state.paths.push(m);
    }
  }

  var L = 52, R = 600, T = 40, B = 280;
  function X(n) { return L + (R - L) * Math.log(n) / Math.log(N); }
  function Y(v) {
    var law = LAWS[state.law];
    var t = (v - law.lo) / (law.hi - law.lo);
    return B - (B - T) * Math.max(-0.02, Math.min(1.02, t));
  }

  function draw() {
    var law = LAWS[state.law];
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.font = '13px ' + FONT; ctx.textBaseline = 'middle';
    // grid and axes
    law.ticks.forEach(function (v) {
      ctx.strokeStyle = C.light; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(R, Y(v)); ctx.stroke();
      ctx.fillStyle = C.ink; ctx.textAlign = 'right';
      ctx.fillText(String(v).replace('-', '−'), L - 6, Y(v));
    });
    ctx.strokeStyle = '#9a9aa2';
    ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = C.ink;
    [1, 10, 100, 1000, 10000].forEach(function (n) {
      ctx.beginPath(); ctx.moveTo(X(n), B); ctx.lineTo(X(n), B + 4); ctx.stroke();
      ctx.fillText(n === 10000 ? '10⁴' : String(n), X(n), B + 14);
    });
    ctx.fillStyle = C.grey; ctx.fillText('n (log scale)', (L + R) / 2, B + 32);
    // the mean
    if (law.mean !== null) {
      ctx.strokeStyle = C.orange; ctx.lineWidth = 1.8; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(L, Y(law.mean)); ctx.lineTo(R, Y(law.mean)); ctx.stroke();
      ctx.setLineDash([]);
    }
    // paths (clipped to the plot)
    ctx.save();
    ctx.beginPath(); ctx.rect(L, T - 4, R - L + 1, B - T + 8); ctx.clip();
    for (var p = 0; p < state.paths.length; p++) {
      var m = state.paths[p];
      ctx.strokeStyle = COLS[p]; ctx.lineWidth = 1.4; ctx.beginPath();
      var last = -1;
      for (var n = 1; n <= state.shown; n++) {
        var x = X(n);
        if (n > 300 && x - last < 0.5 && n < state.shown) continue;   // thin out dense part
        if (n === 1) ctx.moveTo(x, Y(m[0])); else ctx.lineTo(x, Y(m[n - 1]));
        last = x;
      }
      ctx.stroke();
    }
    ctx.restore();
    if (law.mean !== null) {
      var lab = 'ν = ' + law.mean, tw = ctx.measureText(lab).width;
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(R - tw - 6, Y(law.mean) + 4, tw + 6, 16);
      ctx.fillStyle = C.orange; ctx.textAlign = 'right'; ctx.fillText(lab, R - 2, Y(law.mean) + 12);
    }
    ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.font = 'italic 15px ' + FONT;
    ctx.fillText('S', L + 6, T - 14);
    ctx.font = 'italic 11px ' + FONT; ctx.fillText('n', L + 15, T - 10);
    ctx.font = 'italic 15px ' + FONT; ctx.fillText('/n', L + 22, T - 14);
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = law.mean === null ? C.red : C.grey; ctx.textAlign = 'right';
    ctx.fillText(law.note, R, T - 14);
  }

  function animate() {
    if (state.raf) cancelAnimationFrame(state.raf);
    state.shown = 1;
    function frame() {
      if (!document.body.contains(el)) return;
      state.shown = Math.min(N, Math.ceil(state.shown * 1.12) + 1);
      draw();
      if (state.shown < N) state.raf = requestAnimationFrame(frame); else state.raf = null;
    }
    state.raf = requestAnimationFrame(frame);
  }
  sel.addEventListener('change', function () { state.law = sel.value; resample(); animate(); });
  btn.addEventListener('click', function () { resample(); animate(); });
  resample();
  state.shown = 1;
  draw();
  animate();
};
