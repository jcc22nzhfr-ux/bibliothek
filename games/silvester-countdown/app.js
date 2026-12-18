/* Oberfläche, Ereignissteuerung, Ton, Einstellungen, Demo, Offline-Prüfung. */
(function () {
  'use strict';
  var L = window.CCLogic, FX = window.CCFx;

  var APP_VERSION = 'v25';   // bei jeder Änderung zusammen mit sw.js und index.html (?v=) erhöhen
  var LS_SET = 'cc.settings.v1', LS_FIRED = 'cc.fired.v1';
  var ASSETS = ['./', 'index.html', 'style.css', 'logic.js', 'fx.js', 'sound.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
  var LIVE_WINDOW = 90000;   // Nur Ereignisse, die höchstens 90 s zurückliegen, werden noch gefeiert
  var CELEB_MS = 10000;      // Titel mindestens 10 s sichtbar
  var SHOW_MS = 40000;       // Mitternachtsfeuerwerk (mind. 30 s)
  var DEMO_TEXT = { '1': 'Vor 20:00 Uhr', '2': 'ab 20:00 Uhr', '3': 'ab 21:00 Uhr', '4': 'ab 22:00 Uhr', '5': 'ab 23:00 Uhr', '6': 'ab 23:55 Uhr', 'mid': 'Mitternachtsfeuerwerk' };

  function $(id) { return document.getElementById(id); }

  // ---------- Speicher ----------
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function loadSettings() {
    var now = Date.now();
    var s = null;
    try {
      var raw = lsGet(LS_SET);
      if (raw) { var r = L.validateSettings(JSON.parse(raw)); if (r.ok) s = r.data; }
    } catch (e) { /* defekte Daten ignorieren */ }
    if (!s) return L.defaults(now);
    // Automatisches Datum: immer der heutige Tag
    if (s.dateAuto) s.date = L.defaultDate(now);
    return s;
  }
  function loadFired() { try { var o = JSON.parse(lsGet(LS_FIRED) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }

  var S = loadSettings();
  var fired = loadFired();
  var celeb = null;          // { text, until, time }
  var demo = null;           // { kind, t0 }
  var midnightShown = {};
  var cache = {};

  function saveSettings() { lsSet(LS_SET, JSON.stringify(S)); }
  function saveFired() { lsSet(LS_FIRED, JSON.stringify(fired)); }

  // ---------- Ton (Web Audio) ----------
  var Aud = {
    ctx: null, master: null,
    init: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        var comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 20; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
        this.master.connect(comp); comp.connect(this.ctx.destination);
        this.engine = window.CCSound.create(this.ctx, this.master);
      }
      this.setVol();
      var c = this.ctx;
      if (c.resume) c.resume();
      // Safari/iPadOS: stiller Puffer innerhalb der Benutzeraktion entsperrt die Wiedergabe
      try { var b = c.createBuffer(1, 1, 22050), src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.start(0); } catch (e) { /* egal */ }
    },
    setVol: function () { if (this.master) this.master.gain.value = Math.pow(S.volume, 1.5); },
    active: function () { return !!(S.sound && this.ctx && this.ctx.state === 'running' && S.volume > 0); },
    tone: function (f, t0, dur, type, g) {
      var c = this.ctx, o = c.createOscillator(), a = c.createGain();
      o.type = type; o.frequency.value = f;
      a.gain.setValueAtTime(0.0001, t0);
      a.gain.exponentialRampToValueAtTime(g, t0 + 0.02);
      a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(a); a.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.05);
    },
    play: function (name, arg) {
      if (!this.active() || !this.engine) return;
      this.engine.play(S.style, name, arg);
    },
    fanfare: function () { this.play('fanfare'); },
    bang: function (sc) { this.play('bang', sc || 1); },
    pop: function () { this.play('pop'); },
    chime: function () { this.play('chime'); },
    jingle: function (force) { if (this.active() && this.engine) this.engine.play(S.jingle, 'jingle', force === true); }
  };
  FX.onBang(function (sc) { Aud.bang(sc); });

  // ---------- Bildschirm wach halten ----------
  var wake = null, wakeOk = null;
  function requestWake() {
    if (!('wakeLock' in navigator)) { wakeOk = false; updateWarns(); return; }
    navigator.wakeLock.request('screen').then(function (l) {
      wake = l; wakeOk = true;
      l.addEventListener('release', function () { wake = null; wakeOk = false; updateWarns(); });
      updateWarns();
    }).catch(function () { wakeOk = false; updateWarns(); });
  }

  // ---------- Hilfsfunktionen UI ----------
  function setText(key, node, val) { if (cache[key] !== val) { cache[key] = val; node.textContent = val; } }
  function setCls(key, node, cls, on) { if (cache[key] !== on) { cache[key] = on; node.classList.toggle(cls, on); } }
  var toastTimer = 0;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }
  function el(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) for (var k in props) { if (k === 'text') e.textContent = props[k]; else e[k] = props[k]; }
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }

  // ---------- Dekoration ----------
  (function buildDeco() {
    var cols = ['#ff2d95', '#00e5ff', '#ffe600', '#7cff4d', '#ff7a00', '#b04dff'];
    var b = $('balloons');
    for (var i = 0; i < 8; i++) {
      var d = el('div', { className: 'balloon' });
      d.style.left = (4 + i * 12 + Math.random() * 6) + '%';
      d.style.setProperty('--c', cols[i % cols.length]);
      d.style.setProperty('--dur', (22 + Math.random() * 14) + 's');
      d.style.setProperty('--delay', (-Math.random() * 30) + 's');
      b.appendChild(d);
    }
    // Zusätzliche Ballons und fliegende Symbole: nur im Abschluss-Partybildschirm sichtbar
    for (var m = 0; m < 22; m++) {
      var x = el('div', { className: 'balloon extra' });
      var sz = 5 + Math.random() * 7;
      x.style.left = (Math.random() * 96) + '%';
      x.style.width = sz + 'vh'; x.style.height = (sz * 1.22) + 'vh';
      x.style.setProperty('--c', cols[m % cols.length]);
      x.style.setProperty('--dur', (9 + Math.random() * 9) + 's');
      x.style.setProperty('--delay', (-Math.random() * 16) + 's');
      b.appendChild(x);
    }
    var sym = ['🎈', '🎉', '🎊', '🥳', '🚀', '✨', '🎆', '🎇', '⭐', '🪅'];
    for (var n = 0; n < 16; n++) {
      var f = el('div', { className: 'flyer', text: sym[n % sym.length] });
      var back = n % 2 === 1;
      f.style.top = (5 + Math.random() * 80) + 'vh';
      f.style.fontSize = (5 + Math.random() * 6) + 'vh';
      f.style.setProperty('--t', (7 + Math.random() * 8) + 's');
      f.style.setProperty('--t2', (1.2 + Math.random() * 1.8) + 's');
      f.style.setProperty('--d', (-Math.random() * 12) + 's');
      f.style.animationName = (back ? 'flyXr' : 'flyX') + ', bobY';
      b.appendChild(f);
    }
    var l = $('lights');
    for (var j = 0; j < 14; j++) {
      var u = el('div', { className: 'bulb' });
      u.style.left = (3 + j * 7.1) + '%';
      u.style.setProperty('--c', cols[j % cols.length]);
      u.style.setProperty('--delay', (-j * 0.17) + 's');
      l.appendChild(u);
    }
  })();

  // Einen Ballon platzen lassen (Antippen oder Wischen); zählt für das Easteregg
  function popBalloonEl(b) {
    if (!b || b.classList.contains('popped')) return;
    var r = b.getBoundingClientRect();
    var col = b.style.getPropertyValue('--c') || '#ff2d95';
    FX.popBalloon(r.left + r.width / 2, r.top + r.height / 2, col.trim());
    Aud.pop();
    if (b.classList.contains('burst')) {
      // Feier-Ballons kommen nicht wieder, sobald sie geplatzt sind
      if (b.parentNode) b.parentNode.removeChild(b);
    } else {
      b.classList.add('popped');
      setTimeout(function () { b.classList.remove('popped'); }, 6000);
    }
    if (!S.egg || Santa.active()) return;   // Easteregg aus oder Weihnachtsmann fliegt: Ballons zählen nicht
    popCount++;
    if (popCount >= S.eggCount) { popCount = 0; Santa.start(); }
  }
  // Fliegende Party-Symbole (Abschlussbildschirm): platzen mit anderem Effekt (Konfetti und Sternenregen), gleicher Ton wie Ballons
  function popFlyerEl(f) {
    if (!f || f.classList.contains('popped')) return;
    var r = f.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    FX.confetti(x, y, 45);
    FX.sparks(x, y, 40);
    Aud.pop();
    f.classList.add('popped');
    setTimeout(function () { f.classList.remove('popped'); }, 6000);
  }
  function popAnyEl(n) { if (n.classList.contains('flyer')) popFlyerEl(n); else popBalloonEl(n); }
  $('balloons').addEventListener('pointerdown', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.balloon, .flyer') : null;
    if (!b) return;
    e.preventDefault();
    popAnyEl(b);
  });

  // ---------- Wischen: Maustaste bzw. Finger gedrückt halten und umherfahren ----------
  // Hinterlässt einen leuchtenden Regenbogen-Schweif mit Funken und lässt Ballons platzen (den Weihnachtsmann nicht).
  var Swipe = (function () {
    var cv = $('trail'), cx = cv.getContext('2d');
    var pts = [], parts = [], down = false, pid = null, raf = 0, hue = 0, last = null, cur = null;
    var TRAIL_MS = 650;
    function resize() {
      var d = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(window.innerWidth * d); cv.height = Math.round(window.innerHeight * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
    }
    resize(); window.addEventListener('resize', resize);
    function ignore(t) {
      return !t || !t.closest || !!t.closest('.modal, #startOverlay, #santa, #demoBar, #celebrate, #finale, button, input, select, textarea, label, a, #trackWrap.draggable');
    }
    function popAt(x, y) {
      var bs = document.querySelectorAll('.balloon, .flyer');
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i];
        if (b.classList.contains('popped')) continue;
        var r = b.getBoundingClientRect();
        if (r.width === 0) continue;
        var dx = (x - (r.left + r.width / 2)) / (r.width / 2 + 10), dy = (y - (r.top + r.height / 2)) / (r.height / 2 + 10);
        if (dx * dx + dy * dy <= 1) popAnyEl(b);
      }
    }
    function add(x, y, now) {
      pts.push({ x: x, y: y, t: now, h: hue });
      hue = (hue + 9) % 360;
      if (!S.reduced) for (var k = 0; k < 2; k++) {
        var a = Math.random() * 6.283, v = 30 + Math.random() * 90;
        parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: now, life: 500 + Math.random() * 500, h: hue + Math.random() * 60, s: 2 + Math.random() * 3 });
      }
      if (pts.length > 400) pts.splice(0, pts.length - 400);
    }
    function move(x, y) {
      var now = performance.now();
      if (last) {
        // Zwischenpunkte, damit schnelle Wischer keine Ballons überspringen
        var dx = x - last.x, dy = y - last.y, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 14));
        for (var i = 1; i <= n; i++) { var px = last.x + dx * i / n, py = last.y + dy * i / n; popAt(px, py); if (i === n || i % 2 === 0) add(px, py, now); }
      } else { popAt(x, y); add(x, y, now); }
      last = { x: x, y: y }; cur = last;
      if (!raf) raf = requestAnimationFrame(draw);
    }
    function draw(ts) {
      raf = 0;
      var now = performance.now(), w = window.innerWidth, h = window.innerHeight, i;
      cx.clearRect(0, 0, w, h);
      while (pts.length && now - pts[0].t > TRAIL_MS) pts.shift();
      cx.globalCompositeOperation = 'lighter';
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      for (i = 1; i < pts.length; i++) {
        var p0 = pts[i - 1], p1 = pts[i], age = (now - p1.t) / TRAIL_MS, k = Math.max(0, 1 - age);
        if (Math.abs(p1.x - p0.x) + Math.abs(p1.y - p0.y) > 120) continue;
        cx.strokeStyle = 'hsla(' + p1.h + ',100%,60%,' + (0.5 * k).toFixed(3) + ')'; cx.lineWidth = 8 + 30 * k;
        cx.beginPath(); cx.moveTo(p0.x, p0.y); cx.lineTo(p1.x, p1.y); cx.stroke();
        cx.strokeStyle = 'rgba(255,255,255,' + (0.9 * k).toFixed(3) + ')'; cx.lineWidth = 2 + 6 * k;
        cx.beginPath(); cx.moveTo(p0.x, p0.y); cx.lineTo(p1.x, p1.y); cx.stroke();
      }
      for (i = parts.length - 1; i >= 0; i--) {
        var q = parts[i], a2 = (now - q.t) / q.life;
        if (a2 >= 1) { parts.splice(i, 1); continue; }
        var el2 = (now - q.t) / 1000, qx = q.x + q.vx * el2, qy = q.y + q.vy * el2 + 60 * el2 * el2;
        cx.fillStyle = 'hsla(' + q.h + ',100%,70%,' + (1 - a2).toFixed(3) + ')';
        cx.beginPath(); cx.arc(qx, qy, q.s * (1 - a2 * 0.6), 0, 6.283); cx.fill();
      }
      // Leuchtende Kugel am Finger/Mauszeiger, solange gedrückt
      if (down && cur) {
        var pulse = 1 + 0.25 * Math.sin(now / 90), g = cx.createRadialGradient(cur.x, cur.y, 0, cur.x, cur.y, 38 * pulse);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'hsla(' + hue + ',100%,60%,.6)'); g.addColorStop(1, 'hsla(' + hue + ',100%,60%,0)');
        cx.fillStyle = g; cx.beginPath(); cx.arc(cur.x, cur.y, 38 * pulse, 0, 6.283); cx.fill();
      }
      cx.globalCompositeOperation = 'source-over';
      if (down || pts.length || parts.length) raf = requestAnimationFrame(draw);
    }
    window.addEventListener('pointerdown', function (e) {
      if (down || ignore(e.target)) return;
      down = true; pid = e.pointerId; last = null; move(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== pid) return;
      move(e.clientX, e.clientY);
    });
    function up(e) { if (down && e.pointerId === pid) { down = false; pid = null; last = null; cur = null; } }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return { active: function () { return down; } };
  })();
  // ---------- Easteregg: Weihnachtsmann auf der Rakete ----------
  var popCount = 0;
  var Santa = (function () {
    var node = $('santa'), bubble = node.querySelector('.s-bubble'), rocketSpan = node.querySelector('.s-rocket');
    var st = null, raf = 0, bubbleTimer = 0;
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function size() { return { w: window.innerWidth, h: window.innerHeight }; }
    function half() { return node.offsetWidth / 2; }
    function wayInside(s) { return { x: rnd(s.w * 0.12, s.w * 0.88), y: rnd(s.h * 0.15, s.h * 0.85) }; }
    function wayOutside(s) {
      var m = half() * 2.2, side = (Math.random() * 4) | 0;
      if (side === 0) return { x: -m, y: rnd(0, s.h) };
      if (side === 1) return { x: s.w + m, y: rnd(0, s.h) };
      if (side === 2) return { x: rnd(0, s.w), y: -m };
      return { x: rnd(0, s.w), y: s.h + m };
    }
    function isOutside(s, x, y) { var m = half() * 1.05; return x < -m || x > s.w + m || y < -m || y > s.h + m; }
    function isInside(s, x, y) { return x > 0 && x < s.w && y > 0 && y < s.h; }

    function start() {
      if (st) return;
      var s = size(), p = wayOutside(s), t = wayInside(s);
      // Start knapp außerhalb des Randes, Flugrichtung zeigt direkt ins Bild
      st = { x: p.x, y: p.y, ang: Math.atan2(t.y - p.y, t.x - p.x), wp: t, spd: Math.min(s.w, s.h) * 0.85,
        phase: 'in', t: 0, last: 0, wob: rnd(0, 6.28) };
      node.hidden = false;
      place();
      raf = requestAnimationFrame(loop);
      greet();   // Sound und Sprechblase direkt beim Erscheinen
    }
    function greet() {
      Aud.jingle();
      bubble.hidden = false;
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(function () { bubble.hidden = true; }, 3000);
    }
    function place() {
      node.style.transform = 'translate(' + st.x.toFixed(1) + 'px,' + st.y.toFixed(1) + 'px)';
      rocketSpan.style.setProperty('--rot', (st.ang + Math.PI / 4).toFixed(3) + 'rad');
    }
    function loop(ts) {
      if (!st) return;
      var dt = st.last ? Math.min(0.05, (ts - st.last) / 1000) : 0.016; st.last = ts;
      var s = size();
      st.wob += dt * 5;
      var want = Math.atan2(st.wp.y - st.y, st.wp.x - st.x);
      var diff = Math.atan2(Math.sin(want - st.ang), Math.cos(want - st.ang));
      var maxTurn = (st.phase === 'out' ? 3 : 2.6) * dt;
      st.ang += Math.max(-maxTurn, Math.min(maxTurn, diff)) + (st.phase === 'fly' ? Math.sin(st.wob) * 0.8 * dt : 0);
      st.x += Math.cos(st.ang) * st.spd * dt; st.y += Math.sin(st.ang) * st.spd * dt;
      var dx = st.wp.x - st.x, dy = st.wp.y - st.y;
      if (st.phase === 'in' && isInside(s, st.x, st.y)) { st.phase = 'fly'; st.t = 0; }
      if (st.phase === 'fly') {
        st.t += dt;
        if (dx * dx + dy * dy < 120 * 120) st.wp = wayInside(s);
        // Wände meiden: bei Annäherung an den Rand zur Mitte lenken
        if (st.x < 0 || st.x > s.w || st.y < 0 || st.y > s.h) st.wp = { x: s.w / 2 + rnd(-s.w * 0.2, s.w * 0.2), y: s.h / 2 + rnd(-s.h * 0.2, s.h * 0.2) };
        if (st.t >= S.eggSecs) { st.phase = 'out'; st.wp = wayOutside(s); }
      }
      FX.sparks(st.x - Math.cos(st.ang) * half() * 0.6, st.y - Math.sin(st.ang) * half() * 0.6, 1);
      if (st.phase === 'out' && isOutside(s, st.x, st.y)) { stop(); return; }
      place();
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      st = null; cancelAnimationFrame(raf); node.hidden = true;
      bubble.hidden = true; clearTimeout(bubbleTimer);
    }
    function hit() {
      if (!st) return;
      greet();
      FX.popBalloon(st.x, st.y, '#e0102a');
      hitRings(st.x, st.y);
    }
    // Trefferkreise: drei sich ausbreitende Ringe an der Trefferstelle
    function hitRings(x, y) {
      var cols = ['#ffe600', '#ff2d95', '#00e5ff'];
      cols.forEach(function (c, i) {
        var r = el('div', { className: 'hit-ring' });
        r.style.left = x + 'px'; r.style.top = y + 'px';
        r.style.setProperty('--c', c);
        r.style.animationDelay = (i * 0.12) + 's';
        document.body.appendChild(r);
        setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 1100 + i * 120);
      });
    }
    node.addEventListener('pointerdown', function (e) { e.preventDefault(); hit(); });
    return { start: start, active: function () { return !!st; } };
  })();

  // ---------- Ereignis-Auslösung ----------
  function trigger(ev, now) {
    var mid = ev.time === '00:00';
    celeb = { text: mid ? '🎆 ' + ev.title + ' 🎆' : '🎉 ' + ev.title + ' 🎉', until: Infinity, time: ev.time };   // bleibt, bis angetippt
    Aud.fanfare();
    FX.bigConfetti();
    if (!mid) stepCelebration();   // Zwischenziel: viele Ballons und Farbblitz
    if (mid) { midnightShown[L.firedKey(S, ev)] = 1; FX.startShow(SHOW_MS); }
  }

  function handleDue(now) {
    var due = L.dueEvents(S, now, fired);
    if (due.length) {
      var live = null;
      due.forEach(function (e) { fired[L.firedKey(S, e)] = 1; if (now - e.ts <= LIVE_WINDOW) live = e; });
      if (!demo) saveFired();
      if (live) trigger(live, now);
    }
    // Mitternacht: Feuerwerk auch nach Neuladen innerhalb der Show-Zeit fortsetzen
    L.sortedEvents(S).forEach(function (e) {
      var k = L.firedKey(S, e), age = now - e.ts;
      if (!demo && e.time === '00:00' && age >= 0 && age < SHOW_MS && !midnightShown[k]) {
        midnightShown[k] = 1;
        celeb = { text: '🎆 FROHES NEUES JAHR! 🎆', until: e.ts + SHOW_MS, time: e.time };
        FX.startShow(SHOW_MS - age);
      }
    });
  }

  // ---------- View-Modelle ----------
  function nextList(evs, now, skip) {
    return evs.filter(function (e) { return e.ts > now; }).slice(skip, skip + 3);
  }

  // Rakete fliegt gleichmäßig (linear): Abstand zum Ziel entspricht der Restzeit, Stationen liegen nach Uhrzeit.
  // Zitter- und Funkeneffekt: ab der Hälfte der Strecke zwischen zwei Stationen, dann exponentiell stärker bis zum Ziel (0..1).
  var EFFECT_K = 4;
  function effectCurve(t) { return t <= 0.5 ? 0 : (Math.exp(EFFECT_K * (t - 0.5) * 2) - 1) / (Math.exp(EFFECT_K) - 1); }
  function realVM(now) {
    var c = L.compute(S, now);
    var cel = celeb && Date.now() < celeb.until ? celeb : null;
    if (!cel) celeb = null;
    var vm = { phase: L.phaseFor(S, now), title: '', remaining: 0, progress: 0, celeb: null, finale: false, empty: false, from: '', to: '', list: [] };
    if (c.next) {
      vm.title = c.next.title; vm.remaining = c.next.ts - now; vm.progress = c.progress;
      vm.from = L.hhmm(c.prevTs); vm.to = c.next.time;
    } else if (!c.events.length) vm.empty = true;
    else if (!cel) vm.finale = true;
    vm.list = nextList(c.events, now, 1);
    if (cel) { vm.celeb = cel.text; if (!c.next) { vm.afterLast = true; vm.progress = 1; vm.from = ''; vm.to = cel.time; } }
    vm.nearMs = vm.remaining;
    vm.intensity = c.next ? effectCurve(c.progress) : 0;
    // Eine Zeitleiste: Beginn bis letztes Ereignis (Mitternacht), Stationen = Ereignisse
    var startTs = L.eventTime(S.date, S.start), lastTs = c.events.length ? c.events[c.events.length - 1].ts : startTs;
    var span0 = Math.max(1, lastTs - startTs), fr = function (ts) { return Math.max(0, Math.min(1, (ts - startTs) / span0)); };
    if (lastTs <= startTs || !c.next) vm.progress = 1;
    else { var f0 = fr(c.prevTs), f1 = fr(c.next.ts); vm.progress = f0 + c.progress * (f1 - f0); }
    vm.stations = c.events; vm.startTs = startTs; vm.lastTs = lastTs;
    vm.final = !c.next || c.next === c.events[c.events.length - 1];   // letztes Ereignis = Endziel
    return vm;
  }

  // Demo: virtuelle Uhrzeit läuft in Echtzeit (1:1) ab dem gewählten Startpunkt; die Rakete lässt sich verschieben.
  function advanceDemo(real) {
    var dt = Math.min(2000, Math.max(0, real - demo.last)); demo.last = real;
    if (demo.drag) return;
    demo.vt += dt;
  }
  // ---------- Rendern ----------
  var stage = $('stage'), rocketEl = $('rocket');
  // Stationen auf der Zeitleiste: Symbol über der Leiste, Uhrzeit darunter (Position nach Uhrzeit)
  function renderStations(vm, now) {
    var evs = vm.stations || [];
    var span = vm.lastTs - vm.startTs, nextId = '', i;
    for (i = 0; i < evs.length; i++) if (evs[i].ts > now) { nextId = evs[i].id; break; }
    var key = S.start + '|' + vm.startTs + '|' + nextId + '|' + evs.map(function (e) { return e.id + e.time + e.icon + (e.ts <= now ? 'd' : 'f'); }).join(',');
    if (cache.stations === key) return;
    cache.stations = key;
    var box = $('stations'); box.textContent = '';
    function add(cls, left, icon, time) {
      var s = el('div', { className: 'station ' + cls }, [el('span', { className: 's-dot' }), el('span', { className: 's-ic', text: icon }), el('span', { className: 's-tm', text: time })]);
      s.style.left = (left * 100).toFixed(2) + '%';
      box.appendChild(s);
    }
    add('start', 0, '🚩', S.start);
    evs.forEach(function (e, idx) {
      var pos = span > 0 ? Math.max(0, Math.min(1, (e.ts - vm.startTs) / span)) : 1;
      var cls = e.ts <= now ? 'done' : (e.id === nextId ? 'next' : 'future');
      if (idx === evs.length - 1) cls += ' final';
      add(cls, pos, e.icon || '⭐', e.time);
    });
  }
  function render(vm, now) {
    if (cache.phase !== vm.phase) {
      cache.phase = vm.phase;
      document.body.classList.remove('phase-1', 'phase-2', 'phase-3', 'phase-4', 'phase-5', 'phase-6', 'phase-7');
      document.body.classList.add('phase-' + vm.phase);
      FX.setPhase(vm.phase);
    }
    var near = !vm.finale && !vm.empty && vm.nearMs <= (vm.final ? 180000 : 90000) && vm.nearMs >= 0;   // Endziel: längerer, stärkerer Anflug
    setCls('c-celebrating', stage, 'celebrating', !!vm.celeb);
    setCls('c-finale', stage, 'finale', vm.finale);
    setCls('c-empty', stage, 'empty', vm.empty);
    // Abschluss: endloses Feuerwerk, Ballons und Party-Symbole
    if (cache.party !== vm.finale) {
      cache.party = vm.finale;
      document.body.classList.toggle('party', vm.finale);
      if (vm.finale) FX.startShow(Infinity, true); else FX.stopShow();
    }
    setCls('c-near', document.body, 'near', near);
    // Zittern, Funken und Leuchten der Rakete nehmen ab der Streckenhälfte exponentiell zu
    var qi = Math.round((vm.intensity || 0) * 50) / 50, ik = qi + (vm.final ? 'f' : 's');
    if (cache.inten !== ik) {
      cache.inten = ik;
      rocketEl.style.setProperty('--i', qi);
      rocketEl.style.setProperty('--shk', (0.5 - 0.43 * qi).toFixed(3) + 's');
      rocketEl.style.setProperty('--amp', ((0.08 + 0.8 * qi) * (vm.final ? 1.5 : 1)).toFixed(2) + 'vh');
    }
    setCls('c-shake', rocketEl, 'shaking', qi > 0);
    setCls('c-fnear', document.body, 'final-near', near && !!vm.final);
    setCls('c-after', stage, 'afterlast', !!vm.afterLast);
    if (!vm.finale) finaleOff = false;
    setCls('c-finoff', stage, 'fin-off', finaleOff && vm.finale);
    setText('title', $('evTitle'), vm.empty ? 'Noch keine Ereignisse – tippe auf ⚙️' : vm.title);
    setText('cd', $('countdown'), L.formatCountdown(vm.remaining));
    setText('celeb', $('celebrate'), vm.celeb || '');
    var pct = (Math.max(0, Math.min(1, vm.progress)) * 100).toFixed(2) + '%';
    if (cache.pct !== pct) { cache.pct = pct; rocketEl.style.left = pct; $('done').style.width = pct; }
    renderStations(vm, now);
    var key = vm.list.map(function (e) { return e.id + e.time + e.title; }).join('|');
    if (cache.list !== key) {
      cache.list = key;
      var nu = $('nextUp'); nu.textContent = '';
      if (vm.list.length) {
        nu.appendChild(el('span', { className: 'lead', text: 'Danach:' }));
        vm.list.forEach(function (e) { nu.appendChild(el('span', { className: 'pill', text: e.time + '  ' + e.title })); });
      }
    }
    var d = new Date(now), p = function (n) { return n < 10 ? '0' + n : '' + n; };
    setText('clock', $('clock'), p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()));
    // Raketenfunken an der aktuellen Raketenposition
    if (vm.finale || vm.empty) FX.setEmitter(null);
    else {
      var r = rocketEl.getBoundingClientRect();
      FX.setEmitter(r.left - r.width * 0 - 4, r.top, 18 + vm.phase * 4 + (vm.intensity || 0) * (vm.final ? 180 : 120));
    }
  }

  var lastCelebKey = '';
  function tick() {
    var now = Date.now();
    var vm, shown = now;
    if (demo) {
      advanceDemo(now);
      shown = demo.vt;
      handleDue(shown); vm = realVM(shown);
    } else {
      if (S.dateAuto) {
        var dd = L.defaultDate(now);
        if (dd !== S.date) { S.date = dd; saveSettings(); cache.list = null; if (!$('settings').hidden) $('setDate').value = dd; }
      }
      handleDue(now); vm = realVM(now);
    }
    render(vm, shown);
    updateWarns();
    // Rakete erreicht Ziel: Konfetti-Explosion am Ziel
    var ck = vm.celeb ? vm.celeb : '';
    if (ck && ck !== lastCelebKey) {
      var g = rocketEl.getBoundingClientRect();
      FX.confetti(g.left + g.width / 2, g.top + g.height / 2, 80);
      FX.sparks(g.left + g.width / 2, g.top + g.height / 2, 60);
    }
    lastCelebKey = ck;
  }

  // Abschlusstext lässt sich wegtippen; danach laufen nur Hintergrund, Ballons und Symbole weiter
  var finaleOff = false;
  $('finale').addEventListener('pointerdown', function (e) { e.preventDefault(); finaleOff = true; tick(); });

  // Feier-Text bleibt stehen, bis er angeklickt bzw. angetippt wird
  $('celebrate').addEventListener('pointerdown', function (e) { e.preventDefault(); celeb = null; tick(); });

  // ---------- Warnungen ----------
  function updateWarns() {
    var snd = $('warnSound');
    var needAudio = !(Aud.ctx && Aud.ctx.state === 'running') || !S.sound || S.volume === 0;
    if (needAudio) {
      var txt = !S.sound ? '🔇 Ton ist aus' : S.volume === 0 ? '🔇 Lautstärke ist 0' : '🔇 Ton nicht aktiv – tippen!';
      setText('warnSoundTxt', snd, txt);
    }
    if (cache.warnSoundHidden !== !needAudio) { cache.warnSoundHidden = !needAudio; snd.hidden = !needAudio; }
    var ww = $('warnWake'), show = wakeOk === false;
    if (cache.warnWake !== show) { cache.warnWake = show; ww.hidden = !show; }
    var ws = $('wakeStatus');
    if (ws) ws.textContent = wakeOk ? '✅ Bildschirm bleibt wach (Wake Lock aktiv).' : (wakeOk === false ? '⚠️ Bildschirm-Wachhalten nicht verfügbar. Bitte in den iPad-Einstellungen die Auto-Sperre auf „Nie“ stellen.' : 'Bildschirm-Wachhalten wird nach „Party starten“ aktiviert.');
  }

  // ---------- Demo ----------
  function startDemo(kind) {
    var saved = demo ? demo.saved : { fired: fired, celeb: celeb, midnightShown: midnightShown };
    FX.clear(); cache.pct = null; cache.phase = null;
    cache.party = false; document.body.classList.remove('party');
    var clockOf = { '1': S.start, '2': '20:00', '3': '21:00', '4': '22:00', '5': '23:00', '6': '23:55', 'mid': '00:00' };
    var vt = L.eventTime(S.date, clockOf[kind]);
    if (kind === 'mid') vt -= 4000;
    fired = {}; celeb = null; midnightShown = {};
    // Ereignisse vor dem Startpunkt gelten als erledigt
    L.sortedEvents(S).forEach(function (e) { if (e.ts <= vt) fired[L.firedKey(S, e)] = 1; });
    demo = { kind: kind, vt: vt, last: Date.now(), drag: false, saved: saved };
    $('trackWrap').classList.add('draggable');
    $('demoBar').hidden = false;
    $('demoLabel').textContent = '🎭 DEMO: ' + DEMO_TEXT[kind] + ' – Echtzeit, Rakete verschieben ✋';
    closeSettings();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    tick();
  }
  // Demo: Rakete per Finger/Maus verschieben, die virtuelle Uhrzeit folgt der Position
  (function dragRocket() {
    var wrap = $('trackWrap'), lane = wrap.querySelector('.lane');
    function setFromEvent(e) {
      var evs = L.sortedEvents(S);
      if (!evs.length) return;
      var startTs = L.eventTime(S.date, S.start), lastTs = evs[evs.length - 1].ts;
      var r = lane.getBoundingClientRect();
      var p = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width));
      var span = Math.max(1, lastTs - startTs), pts = [startTs].concat(evs.map(function (x) { return x.ts; }));
      demo.vt = lastTs - 1;
      for (var i = 0; i < pts.length - 1; i++) {
        var f0 = Math.max(0, Math.min(1, (pts[i] - startTs) / span)), f1 = Math.max(0, Math.min(1, (pts[i + 1] - startTs) / span));
        if (f1 <= f0) continue;
        if (p >= f0 && p < f1) { demo.vt = pts[i] + ((p - f0) / (f1 - f0)) * (pts[i + 1] - pts[i]); break; }
      }
      // Beim Ziehen gelten Ereignisse davor als erledigt, spätere lösen beim Erreichen wieder aus
      evs.forEach(function (ev) { var k = L.firedKey(S, ev); if (ev.ts <= demo.vt) fired[k] = 1; else delete fired[k]; });
      tick();
    }    wrap.addEventListener('pointerdown', function (e) {
      if (!demo) return;
      demo.drag = true; rocketEl.classList.add('dragging'); $('done').classList.add('dragging');
      try { wrap.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
      e.preventDefault(); setFromEvent(e);
    });
    wrap.addEventListener('pointermove', function (e) { if (demo && demo.drag) { e.preventDefault(); setFromEvent(e); } });
    function stop() {
      if (demo) { demo.drag = false; demo.last = Date.now(); }
      rocketEl.classList.remove('dragging'); $('done').classList.remove('dragging');
    }
    wrap.addEventListener('pointerup', stop);
    wrap.addEventListener('pointercancel', stop);
  })();
  function endDemo() {
    var sv = demo && demo.saved;
    demo = null; FX.clear(); cache.pct = null; cache.phase = null;
    if (sv) { fired = sv.fired; celeb = sv.celeb; midnightShown = sv.midnightShown; }
    cache.party = null; document.body.classList.remove('party');
    $('trackWrap').classList.remove('draggable');
    $('demoBar').hidden = true;
    tick();
  }
  // ---------- Einstellungen ----------
  function openSettings() { fillSettings(); $('settings').hidden = false; checkOffline(); }
  function closeSettings() { $('settings').hidden = true; }

  function fillSettings() {
    $('setDate').value = S.date; $('setDateAuto').checked = S.dateAuto; $('setStart').value = S.start;
    $('setShowNext').checked = S.showNext; $('setShowUpcoming').checked = S.showUpcoming; $('setShowTitle').checked = S.showTitle; $('setTitle').value = S.title; $('setIconL').value = S.iconL; $('setIconR').value = S.iconR;
    $('setFinBig').value = S.finBig; $('setFinSmall').value = S.finSmall;
    $('setSound').checked = S.sound; $('setVol').value = S.volume; $('setReduced').checked = S.reduced; $('setStyle').value = S.style;
    $('setEgg').checked = S.egg; $('setJingle').value = S.jingle; $('setEggCount').value = S.eggCount; $('setEggSecs').value = S.eggSecs;
    renderEvents(); updateWarns();
  }

  function renderEvents() {
    var box = $('evList'); box.textContent = '';
    var evs = L.sortedEvents(S);
    if (!evs.length) box.appendChild(el('p', { className: 'hint', text: 'Keine Ereignisse. Füge unten eines hinzu.' }));
    evs.forEach(function (e) {
      var ti = el('input', { type: 'time', value: e.time });
      var ic = el('input', { type: 'text', value: e.icon || '⭐', maxLength: 8, className: 'ev-icon', title: 'Symbol auf der Zeitleiste' });
      var tt = el('input', { type: 'text', value: e.title, maxLength: 80 });
      var del = el('button', { className: 'del', text: '🗑️', title: 'Löschen' });
      ti.addEventListener('change', function () { editEvent(e.id, { time: ti.value }); });
      ic.addEventListener('change', function () { editEvent(e.id, { icon: ic.value }); });
      tt.addEventListener('change', function () { editEvent(e.id, { title: tt.value }); });
      del.addEventListener('click', function () {
        if (!window.confirm('Ereignis „' + e.title + '“ löschen?')) return;
        S.events = S.events.filter(function (x) { return x.id !== e.id; });
        afterEdit('Ereignis gelöscht.');
      });
      box.appendChild(el('div', { className: 'ev-row' }, [ti, ic, tt, del]));
    });
  }

  function afterEdit(msg) { saveSettings(); renderEvents(); cache.list = null; tick(); if (msg) toast(msg); }

  function editEvent(id, patch) {
    var ev = S.events.filter(function (x) { return x.id === id; })[0];
    if (!ev) return;
    var next = { id: ev.id, time: patch.time != null ? patch.time : ev.time, title: patch.title != null ? patch.title.trim() : ev.title, icon: patch.icon != null ? (patch.icon.trim() || '⭐') : (ev.icon || '⭐') };
    var err = L.validateEvent(next);
    if (err) { toast('⚠️ ' + err); renderEvents(); return; }
    ev.time = next.time; ev.title = next.title; ev.icon = next.icon;
    afterEdit('Gespeichert ✔');
  }

  $('btnAdd').addEventListener('click', function () {
    var ne = { id: L.genId(), time: $('newTime').value, title: $('newTitle').value.trim(), icon: ($('newIcon').value.trim() || '⭐') };
    var err = L.validateEvent(ne);
    if (err) { toast('⚠️ ' + err); return; }
    if (S.events.length >= 200) { toast('⚠️ Zu viele Ereignisse.'); return; }
    S.events.push(ne); $('newTitle').value = ''; $('newIcon').value = '⭐';
    afterEdit('Ereignis hinzugefügt ✔');
  });

  $('setDate').addEventListener('change', function () {
    if (!L.parseDate($('setDate').value)) { toast('⚠️ Ungültiges Datum.'); $('setDate').value = S.date; return; }
    S.date = $('setDate').value; S.dateAuto = false; $('setDateAuto').checked = false;
    saveSettings(); renderEvents(); tick(); toast('Gespeichert ✔');
  });
  $('setDateAuto').addEventListener('change', function () {
    S.dateAuto = $('setDateAuto').checked;
    if (S.dateAuto) S.date = L.defaultDate(Date.now());
    $('setDate').value = S.date; saveSettings(); renderEvents(); tick(); toast('Gespeichert ✔');
  });

  // Titel und Symbole
  function applyBranding() {
    $('logoText').textContent = (S.iconL ? S.iconL + ' ' : '') + S.title + (S.iconR ? ' ' + S.iconR : '');
    $('startTitle').textContent = S.title;
    document.body.classList.toggle('hide-next', !S.showNext);
    document.body.classList.toggle('hide-upcoming', !S.showUpcoming);
    $('logoText').style.visibility = S.showTitle ? '' : 'hidden';   // Platz bleibt erhalten, damit die Chips rechts bleiben
    document.title = S.title;
    $('finBig').textContent = S.finBig;
    $('finSmall').textContent = S.finSmall;
  }
  [['setFinBig', 'finBig', 60], ['setFinSmall', 'finSmall', 120]].forEach(function (p) {
    $(p[0]).addEventListener('change', function () {
      var v = $(p[0]).value.trim();
      if (!v || v.length > p[2]) { toast('⚠️ Text: 1 bis ' + p[2] + ' Zeichen.'); $(p[0]).value = S[p[1]]; return; }
      S[p[1]] = v; saveSettings(); applyBranding(); toast('Gespeichert ✔');
    });
  });
  $('setShowNext').addEventListener('change', function () { S.showNext = $('setShowNext').checked; saveSettings(); applyBranding(); toast('Gespeichert ✔'); });
  $('setShowUpcoming').addEventListener('change', function () { S.showUpcoming = $('setShowUpcoming').checked; saveSettings(); applyBranding(); toast('Gespeichert ✔'); });
  $('setShowTitle').addEventListener('change', function () { S.showTitle = $('setShowTitle').checked; saveSettings(); applyBranding(); toast('Gespeichert ✔'); });
  $('setTitle').addEventListener('change', function () {
    var v = $('setTitle').value.trim();
    if (!v || v.length > 40) { toast('⚠️ Titel: 1 bis 40 Zeichen.'); $('setShowNext').checked = S.showNext; $('setShowUpcoming').checked = S.showUpcoming; $('setShowTitle').checked = S.showTitle; $('setTitle').value = S.title; return; }
    S.title = v; saveSettings(); applyBranding(); toast('Gespeichert ✔');
  });
  [['setIconL', 'iconL'], ['setIconR', 'iconR']].forEach(function (p) {
    $(p[0]).addEventListener('change', function () {
      var v = $(p[0]).value.trim();
      if (v.length > 8) { toast('⚠️ Symbol: höchstens 8 Zeichen.'); $(p[0]).value = S[p[1]]; return; }
      S[p[1]] = v; saveSettings(); applyBranding(); toast('Gespeichert ✔');
    });
  });
  $('setStart').addEventListener('change', function () {
    if (!L.isTime($('setStart').value)) { toast('⚠️ Ungültige Uhrzeit.'); $('setStart').value = S.start; return; }
    S.start = $('setStart').value; saveSettings(); tick(); toast('Gespeichert ✔');
  });
  $('setSound').addEventListener('change', function () { S.sound = $('setSound').checked; saveSettings(); if (S.sound) Aud.init(); updateWarns(); });
  $('setVol').addEventListener('input', function () { S.volume = parseFloat($('setVol').value); Aud.setVol(); });
  $('setVol').addEventListener('change', function () { saveSettings(); updateWarns(); });
  $('setReduced').addEventListener('change', function () { S.reduced = $('setReduced').checked; saveSettings(); applyReduced(); });
  $('btnTestSound').addEventListener('click', function () {
    Aud.init();
    setTimeout(function () {
      if (!Aud.active()) toast('🔇 Kein Ton: Ton aktivieren, Lautstärke erhöhen, Stumm-Schalter prüfen.');
      else {
        Aud.fanfare();
        setTimeout(function () { Aud.bang(1); }, 1800);
        setTimeout(function () { Aud.pop(); }, 3200);
        setTimeout(function () { Aud.pop(); }, 3500);
      }
    }, 80);
  });
  // Einzelne Soundeffekte anhören
  Array.prototype.forEach.call(document.querySelectorAll('[data-fx]'), function (b) {
    b.addEventListener('click', function () {
      var name = b.getAttribute('data-fx');
      Aud.init();
      setTimeout(function () {
        if (!Aud.active()) toast('🔇 Kein Ton: Ton aktivieren, Lautstärke erhöhen, Stumm-Schalter prüfen.');
        else Aud.play(name);
      }, 80);
    });
  });
  (function fillStyles() {
    var sel = $('setStyle');
    window.CCSound.styles.forEach(function (st) { sel.appendChild(el('option', { value: st.id, text: st.label })); });
  })();
  function bindEgg(id, key, lo, hi) {
    $(id).addEventListener('change', function () {
      var v = Math.round(parseFloat($(id).value));
      if (!isFinite(v) || v < lo || v > hi) { toast('⚠️ Bitte einen Wert von ' + lo + ' bis ' + hi + ' eingeben.'); $(id).value = S[key]; return; }
      S[key] = v; $(id).value = v; saveSettings(); toast('Gespeichert ✔');
    });
  }
  window.CCSound.jingles.forEach(function (j) { $('setJingle').appendChild(el('option', { value: j.id, text: j.label })); });
  $('setJingle').addEventListener('change', function () {
    S.jingle = $('setJingle').value; saveSettings();
    Aud.init();
    setTimeout(function () { if (Aud.active()) Aud.jingle(true); else toast('🔇 Kein Ton: Ton aktivieren, Lautstärke erhöhen.'); }, 80);
  });
  $('setEgg').addEventListener('change', function () { S.egg = $('setEgg').checked; popCount = 0; saveSettings(); toast('Gespeichert ✔'); });
  bindEgg('setEggCount', 'eggCount', 1, 50);
  bindEgg('setEggSecs', 'eggSecs', 2, 60);
  $('btnEggTest').addEventListener('click', function () { closeSettings(); Aud.init(); Santa.start(); });
  $('setStyle').addEventListener('change', function () {
    S.style = $('setStyle').value; saveSettings();
    Aud.init();
    setTimeout(function () { if (Aud.active()) { Aud.fanfare(); setTimeout(function () { Aud.bang(1); }, 1800); } }, 80);
  });

  // Zwischenziel erreicht: viele Ballons und 10 Sekunden schneller Farbwechsel im Hintergrund
  var FLASH_MS = 10000, FLASH_STEP_MS = 250, flashTimer = 0, flashLast = '';
  var FLASH_COLS = ['#ff2d95', '#00e5ff', '#ffe600', '#7cff4d', '#ff7a00', '#b04dff', '#ff1e1e', '#1e5bff'];
  function stopFlash() {
    clearInterval(flashTimer); flashTimer = 0;
    document.body.classList.remove('flash');
    $('bg').style.background = '';
  }
  function stepCelebration() {
    if (S.reduced) return;   // bei „Animationen reduzieren“ kein Blinken
    var bg = $('bg'), end = Date.now() + FLASH_MS;
    stopFlash();
    document.body.classList.add('flash');
    flashTimer = setInterval(function () {
      if (Date.now() >= end) { stopFlash(); return; }
      var c; do { c = FLASH_COLS[(Math.random() * FLASH_COLS.length) | 0]; } while (c === flashLast);
      flashLast = c; bg.style.background = c;
    }, FLASH_STEP_MS);
    // Ganz viele Ballons, die nach dem Aufsteigen wieder entfernt werden
    var box = $('balloons');
    for (var i = 0; i < 45; i++) {
      var d = el('div', { className: 'balloon burst' }), sz = 6 + Math.random() * 6;
      d.style.left = (Math.random() * 94) + '%';
      d.style.width = sz + 'vh'; d.style.height = (sz * 1.22) + 'vh';
      d.style.setProperty('--c', FLASH_COLS[i % FLASH_COLS.length]);
      d.style.setProperty('--dur', (5 + Math.random() * 3) + 's');
      d.style.setProperty('--delay', (Math.random() * 3.5) + 's');
      // Jeder Ballon fliegt einmal nach oben hinaus und wird dann entfernt
      d.addEventListener('animationend', function () { if (this.parentNode) this.parentNode.removeChild(this); });
      box.appendChild(d);
    }
  }  function applyReduced() {
    document.body.classList.toggle('reduced', S.reduced);
    FX.setReduced(S.reduced);
  }

  // Export / Import
  $('btnExport').addEventListener('click', function () {
    var json = JSON.stringify(S, null, 2);
    $('jsonBox').value = json;
    try {
      var url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      var a = el('a', { href: url, download: 'countdown-einstellungen.json' });
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } catch (e) { /* Textfeld bleibt als Alternative */ }
    toast('Export erstellt (auch im Textfeld kopierbar).');
  });
  function importText(text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { toast('⚠️ Kein gültiges JSON.'); return; }
    var r = L.validateSettings(obj);
    if (!r.ok) { toast('⚠️ Import abgelehnt: ' + r.error); return; }
    S = r.data; if (S.dateAuto) S.date = L.defaultDate(Date.now());
    saveSettings(); Aud.setVol(); applyReduced(); applyBranding(); fillSettings(); cache.list = null; tick();
    toast('Import erfolgreich ✔');
  }
  $('btnImport').addEventListener('click', function () { importText($('jsonBox').value); });
  $('fileImport').addEventListener('change', function (ev) {
    var f = ev.target.files && ev.target.files[0];
    if (!f) return;
    if (f.size > 200000) { toast('⚠️ Datei zu groß.'); return; }
    var rd = new FileReader();
    rd.onload = function () { $('jsonBox').value = String(rd.result); importText(String(rd.result)); };
    rd.readAsText(f);
    ev.target.value = '';
  });
  $('btnReset').addEventListener('click', function () {
    if (!window.confirm('Alle Einstellungen und Ereignisse zurücksetzen?')) return;
    S = L.defaults(Date.now()); fired = {}; midnightShown = {}; celeb = null;
    saveSettings(); saveFired(); Aud.setVol(); applyReduced(); applyBranding(); fillSettings(); cache.list = null; tick();
    toast('Zurückgesetzt ♻️');
  });

  // Demo-Knöpfe
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo]'), function (b) {
    b.addEventListener('click', function () { startDemo(b.getAttribute('data-demo')); });
  });
  $('btnDemoEnd').addEventListener('click', endDemo);

  // ---------- Offline-Prüfung ----------
  function checkOffline() {
    var st = $('offlineStatus');
    if (!('serviceWorker' in navigator) || !window.caches) { st.textContent = '⚠️ Dieser Browser unterstützt keinen Offline-Modus.'; return; }
    st.textContent = 'Prüfe…';
    Promise.all(ASSETS.map(function (u) { return caches.match(u, { ignoreSearch: true }).then(function (r) { return r ? null : u; }); }))
      .then(function (miss) {
        miss = miss.filter(Boolean);
        var ctrl = !!navigator.serviceWorker.controller;
        if (!miss.length && ctrl) st.textContent = '✅ Vollständig offline verfügbar (' + ASSETS.length + ' von ' + ASSETS.length + ' Dateien gespeichert).';
        else if (!miss.length) st.textContent = '🟡 Alle Dateien gespeichert. Seite einmal neu laden, damit der Offline-Modus aktiv wird.';
        else st.textContent = '⚠️ Noch nicht offline nutzbar: ' + (ASSETS.length - miss.length) + ' von ' + ASSETS.length + ' Dateien gespeichert. Bitte mit Internet öffnen und kurz warten.';
      }).catch(function () { st.textContent = '⚠️ Offline-Status konnte nicht geprüft werden.'; });
  }
  $('btnOfflineCheck').addEventListener('click', checkOffline);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      // sw.js nie aus dem Browser-Cache holen und bei jedem Start nach einer neuen Version fragen
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        try { reg.update(); } catch (e) { /* egal */ }
        setTimeout(checkOffline, 1500);
      }).catch(function () { /* z. B. file:// */ });
      // Übernimmt eine neue Version die Seite, einmal neu laden, damit sofort der neue Stand sichtbar ist
      var hadCtrl = !!navigator.serviceWorker.controller, reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadCtrl || reloaded) return;
        reloaded = true;
        window.location.reload();
      });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
    });
  }

  // ---------- Start / Bedienung ----------
  function startParty(withSound) {
    if (withSound) { Aud.init(); setTimeout(function () { Aud.chime(); }, 100); }
    requestWake();
    $('startOverlay').hidden = true;
    FX.bigConfetti();
  }
  $('btnStart').addEventListener('click', function () { startParty(true); });
  $('btnStartMute').addEventListener('click', function () { startParty(false); });
  $('btnSettings').addEventListener('click', openSettings);
  $('btnCloseSettings').addEventListener('click', closeSettings);
  $('warnSound').addEventListener('click', function () {
    if (!S.sound) { S.sound = true; saveSettings(); }
    if (S.volume === 0) { S.volume = 0.7; saveSettings(); }
    Aud.init(); setTimeout(function () { Aud.chime(); updateWarns(); }, 100);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      if (Aud.ctx && Aud.ctx.state !== 'running' && Aud.ctx.resume) Aud.ctx.resume();
      if (!wake && $('startOverlay').hidden) requestWake();
      tick();
    }
  });
  window.addEventListener('pageshow', tick);
  window.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------- Start ----------
  $('appVersion').textContent = 'App-Version: ' + APP_VERSION;
  applyReduced(); applyBranding();
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches && !lsGet(LS_SET)) { S.reduced = true; applyReduced(); }
  FX.init($('fx'));
  tick();
  setInterval(tick, 250);   // unabhängig von der Bildwiederholrate
})();
