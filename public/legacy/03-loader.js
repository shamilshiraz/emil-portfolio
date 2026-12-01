/* loader: scattered points fly in, settle into the braille for "emil hassan", then morph into the hero wordmark */
(function () {
  var root = document.documentElement;
  var ov = document.getElementById('loader'), cv = document.getElementById('ldCv'), pct = document.getElementById('ldPct');
  var ctx = cv.getContext('2d');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  root.classList.add('is-loading'); root.classList.remove('pre');

  // Grade 1 braille, dot numbers per letter (1-3 down the left column, 4-6 down the right)
  var DOTS = { e: [1, 5], m: [1, 3, 4], i: [2, 4], l: [1, 2, 3], h: [1, 2, 5], a: [1], s: [2, 3, 4], n: [1, 3, 4, 5] };
  var CELLS = 'emil hassan'.split('');

  // timeline (seconds)
  var D1 = 1.5, HOLD = 0.8, D2 = 1.35, STAG1 = 0.55, STAG2 = 0.6;
  var T_MORPH = D1 + STAG1 + HOLD, T_END = T_MORPH + STAG2 + D2;

  var W = 0, H = 0, DPR = 1, N = 0;
  var sx, sy, bx, by, tx, ty, d1, d2, cu, tw, trx, tryy;        // start / braille / text (normalised start, px for the rest)
  var built = false, live = false;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function outQuart(t) { return 1 - Math.pow(1 - t, 4); }
  function inOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function size() {
    W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  // sample "Emil" and "Hassan" as dots, stored relative to each word's own box so they can follow the words as the page scrolls
  function sampleText(count) {
    var l = document.getElementById('left'), r = document.getElementById('right'), st = document.getElementById('stage');
    var cs = getComputedStyle(l), fs = parseFloat(cs.fontSize), font = cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
    var wl = l.offsetWidth, wr = r.offsetWidth, h = l.offsetHeight, pad = Math.ceil(fs * .2);
    var oL = (st.clientWidth - wl - wr) / 2, oR = oL + wl, oy = (st.clientHeight - h) / 2;
    function grab(text, w) {
      var o = document.createElement('canvas'); o.width = Math.ceil(w) + pad * 2; o.height = Math.ceil(h) + pad * 2;
      var c = o.getContext('2d', { willReadFrequently: true });
      c.font = font; c.fillStyle = '#000'; c.textBaseline = 'middle';
      if ('letterSpacing' in c) c.letterSpacing = (fs * -0.01) + 'px';
      c.fillText(text, pad, pad + h / 2);
      var d = c.getImageData(0, 0, o.width, o.height).data, px = [];
      for (var y = 0; y < o.height; y++) for (var x = 0; x < o.width; x++) if (d[(y * o.width + x) * 4 + 3] > 140) px.push(x - pad, y - pad);
      return px;
    }
    var A = grab('Emil', wl), B = grab('Hassan', wr), out = [];
    var na = Math.round(count * A.length / Math.max(1, A.length + B.length));
    function pick(px, n, word, ox) {
      var m = px.length / 2;
      for (var j = 0; j < n && m; j++) {
        var q = (Math.random() * m | 0) * 2, rx = px[q] + Math.random(), ry = px[q + 1] + Math.random();
        out.push([ox + rx, oy + ry, word, rx, ry]);
      }
    }
    pick(A, na, 0, oL); pick(B, count - na, 1, oR);
    while (out.length < count) out.push([W / 2, H / 2, 0, 0, 0]);
    return out;
  }

  function build() {
    size();
    N = W < 700 ? 3600 : 6200;
    sx = new Float32Array(N); sy = new Float32Array(N);
    bx = new Float32Array(N); by = new Float32Array(N);
    tx = new Float32Array(N); ty = new Float32Array(N);
    d1 = new Float32Array(N); d2 = new Float32Array(N); cu = new Float32Array(N);
    tw = new Uint8Array(N); trx = new Float32Array(N); tryy = new Float32Array(N);

    // braille layout, centred
    var s = Math.min(30, W * .8 / (10 * 2.4 + 1)), pitch = s * 2.4, rad = s * .3;
    var totalW = 10 * pitch + s, ox = (W - totalW) / 2, oy = H / 2 - s;
    var dots = [];
    CELLS.forEach(function (ch, ci) {
      (DOTS[ch] || []).forEach(function (k) {
        var col = k >= 4 ? 1 : 0, row = k >= 4 ? k - 4 : k - 1;
        dots.push([ox + ci * pitch + col * s, oy + row * s]);
      });
    });
    var B = [];
    for (var i = 0; i < N; i++) {
      var dt = dots[i % dots.length], a = rnd(0, 6.283), rr = rad * Math.sqrt(Math.random());
      B.push([dt[0] + Math.cos(a) * rr, dt[1] + Math.sin(a) * rr]);
    }
    var T = sampleText(N);
    // pair braille and text by x so the morph reads as a left-to-right wave, not a scramble
    B.sort(function (p, q) { return p[0] - q[0]; });
    T.sort(function (p, q) { return p[0] - q[0]; });

    for (i = 0; i < N; i++) {
      bx[i] = B[i][0]; by[i] = B[i][1]; tx[i] = T[i][0]; ty[i] = T[i][1]; tw[i] = T[i][2]; trx[i] = T[i][3]; tryy[i] = T[i][4];
      // starts: mostly from the edges (and just outside them), some from anywhere on screen
      var u = Math.random();
      if (u < .62) {
        var e = Math.random() * 4 | 0, o = rnd(-.04, .0);
        if (e === 0) { sx[i] = Math.random(); sy[i] = o; }
        else if (e === 1) { sx[i] = Math.random(); sy[i] = 1 - o; }
        else if (e === 2) { sx[i] = o; sy[i] = Math.random(); }
        else { sx[i] = 1 - o; sy[i] = Math.random(); }
      } else { sx[i] = Math.random(); sy[i] = Math.random(); }
      d1[i] = rnd(0, STAG1);
      d2[i] = (i / N) * STAG2 * .75 + Math.random() * STAG2 * .25;
      cu[i] = rnd(-.28, .28);
    }
    built = true;
  }

  var shown = 0, t0 = 0, finished = false;

  function frame(now) {
    if (finished) return;
    requestAnimationFrame(frame);
    if (!t0) t0 = now;
    var t = reduce ? T_END : (now - t0) / 1000;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    var morphing = t > T_MORPH;
    var sz = 1.9, shim = 0;
    if (morphing) sz = 1.9 - .45 * clamp((t - T_MORPH) / (D2 + STAG2), 0, 1);
    for (var i = 0; i < N; i++) {
      var x, y;
      if (!morphing) {
        var e = outQuart(clamp((t - d1[i]) / D1, 0, 1));
        var ax = sx[i] * W, ay = sy[i] * H, dx = bx[i] - ax, dy = by[i] - ay;
        var k = Math.sin(Math.PI * e) * cu[i];
        x = ax + dx * e - dy * k; y = ay + dy * e + dx * k;
        if (e >= 1) { x += Math.sin(t * 2 + i) * .35; y += Math.cos(t * 2.3 + i * 1.7) * .35; }   // settled: faint shimmer
      } else {
        var m = inOut(clamp((t - T_MORPH - d2[i]) / D2, 0, 1));
        var mx = tx[i] - bx[i], my = ty[i] - by[i];
        var kk = Math.sin(Math.PI * m) * cu[i] * .5;
        x = bx[i] + mx * m - my * kk; y = by[i] + my * m + mx * kk;
      }
      ctx.rect(x - sz / 2, y - sz / 2, sz, sz);
    }
    ctx.fill();

    // counter: follows the timeline but eases toward it, so it never jumps
    var p = clamp(t / T_END, 0, 1), target = 100 * (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
    shown += (target - shown) * (reduce ? 1 : .14);
    var v = Math.min(100, Math.round(shown));
    if (t >= T_END && shown > 99.4) v = 100;
    pct.textContent = v + '%'; ov.setAttribute('aria-valuenow', v);

    if (t >= T_END && v === 100) finish();
  }

  // after the morph the dots stay: they sit on the two words and travel with them as the box opens between them
  function drawLive() {
    if (!live) return;
    ctx.clearRect(0, 0, W, H);
    var l = document.getElementById('left'), r = document.getElementById('right');
    if (l.style.visibility === 'hidden') return;            // page fully open: words are gone
    var lr = l.getBoundingClientRect(), rr = r.getBoundingClientRect(), sz = 1.45;
    ctx.fillStyle = '#000'; ctx.beginPath();
    for (var i = 0; i < N; i++) {
      var rc = tw[i] ? rr : lr;
      ctx.rect(rc.left + trx[i] - sz / 2, rc.top + tryy[i] - sz / 2, sz, sz);
    }
    ctx.fill();
  }

  function finish() {
    finished = true; live = true;
    root.classList.remove('is-loading');
    ov.classList.add('live');
    ov.removeAttribute('role'); ov.setAttribute('aria-hidden', 'true');
    drawLive();
    var tick = function () { requestAnimationFrame(drawLive); };
    addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', tick);
    setTimeout(function () { pct.remove(); }, 600);
    document.dispatchEvent(new Event('loader:done'));
  }

  function start() { build(); requestAnimationFrame(frame); }

  var fontReady = Promise.race([
    document.fonts && document.fonts.load ? document.fonts.load('400 96px "Libre Caslon Text"') : Promise.resolve(),
    new Promise(function (r) { setTimeout(r, 2500); })
  ]).then(function () { return document.fonts && document.fonts.ready ? document.fonts.ready : null; });
  fontReady.then(start, start);

  var rt;
  addEventListener('resize', function () {
    if (!built) return;
    clearTimeout(rt); rt = setTimeout(function () { build(); if (live) drawLive(); }, 120);
  });
})();
