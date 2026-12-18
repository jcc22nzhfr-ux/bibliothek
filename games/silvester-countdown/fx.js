/* Canvas-Effekte: Sterne, Konfetti, Funken, Feuerwerk. Unabhängig von der Countdown-Logik. */
(function (root) {
  'use strict';

  var cv, cx, W = 0, H = 0, dpr = 1;
  var P = [];            // Partikel
  var R = [];            // aufsteigende Raketen
  var stars = [];
  var phase = 1, reduced = false, capScale = 1, avg = 16, last = 0, T = 0;
  var show = null;       // { end, next, rain }
  var emitter = null;    // { x, y, rate, acc }
  var bangCb = null, fwAcc = 0, ambAcc = 0, bangAt = 0;
  var COLORS = ['#ff2d95', '#00e5ff', '#ffe600', '#7cff4d', '#ff7a00', '#b04dff', '#ffffff', '#4d7cff'];
  // Phase: [Konfetti/s, Mini-Feuerwerke/s, Sterne]
  var RATES = { 1: [2, 0, 30], 2: [5, 0, 45], 3: [8, 0, 65], 4: [10, 0.2, 80], 5: [16, 0.5, 100], 6: [26, 1.2, 130], 7: [14, 0.35, 100] };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick() { return COLORS[(Math.random() * COLORS.length) | 0]; }
  function cap() { return (reduced ? 300 : 900) * capScale; }
  function room(n) { return P.length + n <= cap(); }

  function makeStars() {
    stars = [];
    for (var i = 0; i < 160; i++) {
      stars.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(1, 2.8), ph: rnd(0, 6.28), sp: rnd(1, 4) });
    }
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    makeStars();
  }

  function confettiPiece(x, y, vx, vy, g, life) {
    P.push({ t: 'c', x: x, y: y, vx: vx, vy: vy, g: g, life: life, max: life, col: pick(),
      w: rnd(6, 12), h: rnd(4, 8), rot: rnd(0, 6.28), vr: rnd(-6, 6), ph: rnd(0, 6.28), drag: 0.99 });
  }

  function spark(x, y, vx, vy, life, col, size, g) {
    P.push({ t: 's', x: x, y: y, px: x, py: y, vx: vx, vy: vy, g: g, life: life, max: life, col: col, size: size, drag: 0.985 });
  }

  function glitter(x, y) {
    P.push({ t: 'g', x: x, y: y, vx: rnd(-15, 15), vy: rnd(60, 150), g: 0, life: rnd(2, 4), max: 3, col: '#ffd54a', size: rnd(1.5, 3), ph: rnd(0, 6.28), drag: 1 });
  }

  function confetti(x, y, n) {
    n = Math.round(n * (reduced ? 0.5 : 1));
    for (var i = 0; i < n && room(1); i++) {
      var a = rnd(0, 6.28), s = rnd(120, 520);
      confettiPiece(x, y, Math.cos(a) * s, Math.sin(a) * s - 150, 420, rnd(2.5, 4.5));
    }
  }

  function bigConfetti() {
    var n = reduced ? 50 : 130;
    for (var i = 0; i < n && room(1); i++) {
      var left = i % 2 === 0;
      confettiPiece(left ? 0 : W, H * 0.85, (left ? 1 : -1) * rnd(150, 650), -rnd(500, 1000) * (H / 800), 520, rnd(3, 5.5));
    }
  }

  // Ballon platzt: buntes Konfetti (Ballonfarbe + Mix), Funken und kurzer Glitzer
  function popBalloon(x, y, col) {
    var n = reduced ? 20 : 44, i, a, s;
    for (i = 0; i < n && room(1); i++) {
      a = rnd(0, 6.28); s = rnd(100, 460);
      confettiPiece(x, y, Math.cos(a) * s, Math.sin(a) * s - 120, 380, rnd(1.8, 3.2));
      if (i % 2 === 0) P[P.length - 1].col = col;
    }
    for (i = 0; i < (reduced ? 12 : 28) && room(1); i++) {
      a = rnd(0, 6.28); s = rnd(120, 380);
      spark(x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.35, 0.8), i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? col : pick()), 2.4, 160);
    }
    if (!reduced) for (i = 0; i < 6 && room(1); i++) glitter(x + rnd(-30, 30), y + rnd(-30, 30));
  }

  function sparks(x, y, n) {
    for (var i = 0; i < n && room(1); i++) {
      var a = rnd(0, 6.28), s = rnd(60, 260);
      spark(x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.4, 0.9), pick(), 2, 120);
    }
  }

  function burst(x, y, shape, col, sc) {
    var n = shape === 'willow' ? 70 : 64;
    n = Math.round(n * (reduced ? 0.55 : 1) * Math.min(1, capScale + 0.2));
    if (!room(n)) n = Math.max(0, cap() - P.length);
    var v = rnd(180, 300) * sc, col2 = pick();
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.2832, sp = v, vx, vy;
      if (shape === 'sphere') { a = rnd(0, 6.2832); sp = v * Math.sqrt(Math.random()); vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; }
      else if (shape === 'star') { sp = v * (0.35 + 0.65 * Math.abs(Math.cos(2.5 * a))); vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; }
      else if (shape === 'heart') {
        vx = 16 * Math.pow(Math.sin(a), 3) * (v / 17);
        vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * (v / 17);
      } else if (shape === 'willow') { a = rnd(0, 6.2832); sp = v * 0.6 * Math.sqrt(Math.random()); vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; }
      else { vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; }
      var willow = shape === 'willow';
      spark(x, y, vx, vy, willow ? rnd(1.6, 2.4) : rnd(0.9, 1.6), willow ? '#ffcf40' : (i % 3 === 0 ? col2 : col), willow ? 1.8 : 2.4, willow ? 110 : 150);
    }
    if (!reduced && room(8)) for (var k = 0; k < 8; k++) glitter(x + rnd(-40, 40), y + rnd(-20, 20));
    if (show && !show.silent && bangCb && T - bangAt > 0.12) { bangAt = T; bangCb(sc); }
  }

  var SHAPES = ['ring', 'sphere', 'star', 'heart', 'willow', 'sphere'];

  function launch(sc, shapeIn) {
    if (R.length > 14) return;
    var x = rnd(W * 0.08, W * 0.92);
    R.push({
      x: x, y: H + 10, vx: rnd(-30, 30), vy: -rnd(520, 760) * (H / 800),
      ty: rnd(H * 0.12, H * 0.5), col: pick(), shape: shapeIn || SHAPES[(Math.random() * SHAPES.length) | 0], sc: sc || 1
    });
  }

  // silent: kein Knall-Ton (für das endlose Abschlussfeuerwerk)
  function startShow(ms, silent) { show = { end: T + ms / 1000, next: 0, rain: 0, silent: !!silent }; }
  function stopShow() { show = null; }
  function clear() { P.length = 0; R.length = 0; show = null; }

  function update(dt) {
    var rates = RATES[phase] || RATES[1];
    var mult = reduced ? 0.5 : 1;
    // Ambiente: Konfetti von oben
    if (!show) {
      ambAcc += rates[0] * mult * dt;
      while (ambAcc >= 1) { ambAcc -= 1; if (room(1)) confettiPiece(rnd(0, W), -12, rnd(-30, 30), rnd(70, 150) * (1 + phase * 0.08), 0, 14); }
      fwAcc += rates[1] * mult * dt;
      if (fwAcc >= 1) { fwAcc = 0; launch(0.6); }
    } else {
      if (T > show.end) { show = null; }
      else {
        show.next -= dt;
        if (show.next <= 0) { var k = 1 + ((Math.random() * 3) | 0); for (var i = 0; i < k; i++) launch(rnd(0.9, 1.5)); show.next = rnd(0.12, 0.38) / (reduced ? 0.6 : 1); }
        show.rain -= dt;
        if (show.rain <= 0) {
          show.rain = rnd(0.5, 1);
          var g = reduced ? 6 : 16;
          for (var j = 0; j < g && room(1); j++) { if (j % 2) glitter(rnd(0, W), -8); else confettiPiece(rnd(0, W), -12, rnd(-40, 40), rnd(120, 260), 60, 12); }
        }
      }
    }
    // Funken der Rakete
    if (emitter) {
      emitter.acc += emitter.rate * mult * dt;
      while (emitter.acc >= 1) {
        emitter.acc -= 1;
        if (room(1)) spark(emitter.x + rnd(-4, 4), emitter.y + rnd(-6, 6), -rnd(40, 160), rnd(-50, 50), rnd(0.4, 0.9), Math.random() < 0.5 ? '#ffd54a' : pick(), 2.4, 60);
      }
    }
    // aufsteigende Raketen
    for (var r = R.length - 1; r >= 0; r--) {
      var o = R[r];
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (room(1) && Math.random() < 0.7) spark(o.x, o.y, rnd(-20, 20), rnd(20, 60), rnd(0.3, 0.6), '#ffe9a8', 1.6, 0);
      if (o.y <= o.ty) { burst(o.x, o.y, o.shape, o.col, o.sc); R.splice(r, 1); }
    }
    // Partikel
    for (var p = P.length - 1; p >= 0; p--) {
      var q = P[p];
      q.life -= dt;
      if (q.life <= 0) { P[p] = P[P.length - 1]; P.pop(); continue; }
      var d = Math.pow(q.drag, dt * 60);
      q.vx *= d; q.vy = q.vy * d + q.g * dt;
      if (q.t === 's') { q.px = q.x; q.py = q.y; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.t === 'c') { q.rot += q.vr * dt; q.x += Math.sin(T * 3 + q.ph) * 18 * dt; if (q.y > H + 30) { P[p] = P[P.length - 1]; P.pop(); } }
      else if (q.t === 'g' && q.y > H + 10) { P[p] = P[P.length - 1]; P.pop(); }
    }
  }

  function draw() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    var ns = Math.round(((RATES[phase] || RATES[1])[2]) * (reduced ? 0.5 : 1));
    cx.fillStyle = '#fff';
    for (var i = 0; i < ns && i < stars.length; i++) {
      var s = stars[i];
      cx.globalAlpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(T * s.sp * (1 + phase * 0.15) + s.ph));
      cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.2832); cx.fill();
    }
    var p, q, c, sn;
    cx.globalAlpha = 1;
    for (p = 0; p < P.length; p++) {
      q = P[p];
      if (q.t !== 'c') continue;
      c = Math.cos(q.rot) * dpr; sn = Math.sin(q.rot) * dpr;
      cx.setTransform(c, sn, -sn, c, q.x * dpr, q.y * dpr);
      cx.globalAlpha = Math.min(1, q.life / 1.2);
      cx.fillStyle = q.col;
      cx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
    }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.globalCompositeOperation = 'lighter';
    cx.lineCap = 'round';
    for (p = 0; p < P.length; p++) {
      q = P[p];
      if (q.t === 's') {
        cx.globalAlpha = Math.max(0, q.life / q.max);
        cx.strokeStyle = q.col; cx.lineWidth = q.size;
        cx.beginPath(); cx.moveTo(q.px, q.py); cx.lineTo(q.x, q.y); cx.stroke();
      } else if (q.t === 'g') {
        cx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(T * 9 + q.ph));
        cx.fillStyle = q.col;
        cx.fillRect(q.x, q.y, q.size, q.size);
      }
    }
    cx.globalCompositeOperation = 'source-over';
    cx.globalAlpha = 1;
  }

  function frame(ts) {
    root.requestAnimationFrame(frame);
    if (!last) last = ts;
    var ms = ts - last; last = ts;
    var dt = Math.min(0.05, ms / 1000);
    avg = avg * 0.95 + Math.min(ms, 100) * 0.05;
    if (avg > 26) capScale = Math.max(0.35, capScale - 0.01);
    else if (avg < 19) capScale = Math.min(1, capScale + 0.004);
    T += dt;
    update(dt);
    draw();
  }

  function init(canvas) {
    cv = canvas; cx = cv.getContext('2d');
    resize();
    root.addEventListener('resize', resize);
    root.addEventListener('orientationchange', function () { setTimeout(resize, 200); });
    root.requestAnimationFrame(frame);
  }

  root.CCFx = {
    init: init,
    setPhase: function (p) { phase = p; },
    setReduced: function (b) { reduced = !!b; },
    setEmitter: function (x, y, rate) { emitter = x == null ? null : { x: x, y: y, rate: rate, acc: emitter ? emitter.acc : 0 }; },
    confetti: confetti, bigConfetti: bigConfetti, sparks: sparks, popBalloon: popBalloon,
    startShow: startShow, stopShow: stopShow, clear: clear,
    launch: launch, onBang: function (fn) { bangCb = fn; },
    isShowing: function () { return !!show; },
    size: function () { return { w: W, h: H }; }
  };
})(window);
