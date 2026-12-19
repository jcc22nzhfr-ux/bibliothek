/* Project Zombie Apocalypse - Ton: Musik, Effekte und Büro-Ambiente.
   Alle Klänge werden live mit Web Audio erzeugt (keine Audiodateien, keine Netzwerkzugriffe). */
var PZA = PZA || {};
(function (P) {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;

  /* ================= Hilfen ================= */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function stageOf(z) { return z < 21 ? 0 : (z < 41 ? 1 : (z < 61 ? 2 : (z < 81 ? 3 : 4))); }

  /* Akkordfolgen je Zombie-Stufe (MIDI-Noten, Grundton zuerst) */
  var PROG = [
    [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]],
    [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 56, 59, 62]],
    [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]],
    [[57, 60, 64], [58, 62, 65], [57, 60, 64], [51, 55, 58]],
    [[57, 58, 60, 64], [58, 61, 65], [54, 57, 60, 63], [52, 56, 59, 62, 65]]
  ];

  /* ================= Klangmaschine ================= */
  function Engine(ctx, offline) {
    var A = {}, sr = ctx.sampleRate;
    var vol = { master: .8, music: .6, sfx: .85, amb: .5 };

    /* Rauschen */
    function mkNoise(brown) {
      var b = ctx.createBuffer(1, sr * 3, sr), d = b.getChannelData(0), i, last = 0;
      for (i = 0; i < d.length; i++) {
        var w = Math.random() * 2 - 1;
        if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else { d[i] = w; }
      }
      return b;
    }
    var noiseB = mkNoise(false), brownB = mkNoise(true);

    /* Sättigungskurve: erzeugt Obertöne, damit Bass und Kick auf kleinen Lautsprechern hörbar bleiben */
    var satCurve = new Float32Array(1024);
    (function () { var i, k = 2.6, n = Math.tanh(k); for (i = 0; i < 1024; i++) { satCurve[i] = Math.tanh(k * (i / 512 - 1)) / n; } })();
    function satNode() { var w = ctx.createWaveShaper(); w.curve = satCurve; w.oversample = '2x'; return w; }
    /* Starke Verzerrung für raue Stimmen */
    var distCurve = new Float32Array(1024);
    (function () { var i, k = 9, n = Math.tanh(k); for (i = 0; i < 1024; i++) { var x = i / 512 - 1; distCurve[i] = Math.tanh(k * x) / n * 0.8 + x * 0.2; } })();
    function distNode() { var w = ctx.createWaveShaper(); w.curve = distCurve; w.oversample = '4x'; return w; }

    /* Türknarren: Haft-Gleit-Effekt als Folge winziger Knackser mit wechselnder Rate */
    function mkCreakBuf(len, seed) {
      var n = Math.floor(sr * len), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = mulberry32(seed), pos = 0;
      while (pos < n) {
        var x = pos / n;
        /* Rate steigt an, schwankt, fällt zum Ende ab: 18 bis 75 Knackser pro Sekunde */
        var rate = 18 + 57 * Math.sin(Math.PI * Math.pow(x, 0.8)) * (0.75 + 0.25 * Math.sin(x * 23 + seed));
        var amp = (0.45 + 0.55 * r()) * Math.min(1, x * 12) * Math.min(1, (1 - x) * 6);
        var cl = Math.floor(sr * 0.0012), k;
        for (k = 0; k < cl && pos + k < n; k++) { d[pos + k] += (r() * 2 - 1) * amp * Math.exp(-k / (cl * 0.25)); }
        pos += Math.max(1, Math.floor(sr / rate * (0.8 + r() * 0.4)));
      }
      return b;
    }
    var creakBufs = [mkCreakBuf(1.5, 11), mkCreakBuf(1.2, 29), mkCreakBuf(1.8, 47)];

    /* Hall: selbst berechnete Impulsantwort (Büroflur), Höhen klingen schneller ab */
    function mkIR() {
      var len = Math.floor(sr * 2.0), pre = Math.floor(sr * 0.012), b = ctx.createBuffer(2, len, sr), c, i;
      for (c = 0; c < 2; c++) {
        var d = b.getChannelData(c), y = 0;
        for (i = pre; i < len; i++) {
          var tt = (i - pre) / (len - pre), env = Math.pow(1 - tt, 2.6), alpha = 0.55 - 0.47 * tt;
          y += ((Math.random() * 2 - 1) - y) * alpha;
          d[i] = y * env * 0.9;
        }
      }
      return b;
    }

    /* Signalweg: Busse -> Master -> Hochpass -> Präsenz -> Kompressor -> Begrenzer */
    var pre = ctx.createGain();
    var master = ctx.createGain(); master.gain.value = vol.master;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110; hp.Q.value = 0.6;
    var pres = ctx.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 2800; pres.gain.value = 2.5; pres.Q.value = 0.8;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3.2; comp.attack.value = 0.008; comp.release.value = 0.22;
    var lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.08;
    pre.connect(master); master.connect(hp); hp.connect(pres); pres.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
    A.analyser = ctx.createAnalyser(); A.analyser.fftSize = 1024; lim.connect(A.analyser);

    var conv = ctx.createConvolver(); conv.buffer = mkIR();
    var revHP = ctx.createBiquadFilter(); revHP.type = 'highpass'; revHP.frequency.value = 250;
    var revRet = ctx.createGain(); revRet.gain.value = 0.75;
    revHP.connect(conv); conv.connect(revRet); revRet.connect(pre);

    function mkBus(send) {
      var g = ctx.createGain(); g.connect(pre);
      var s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(revHP);
      return g;
    }
    var busM = mkBus(0.26), busS = mkBus(0.14), busW = mkBus(0.5), busA = mkBus(0.38);
    function applyVol() {
      var t = ctx.currentTime;
      master.gain.setTargetAtTime(vol.master, t, 0.03);
      busM.gain.setTargetAtTime(vol.music, t, 0.03);
      busS.gain.setTargetAtTime(vol.sfx, t, 0.03);
      busW.gain.setTargetAtTime(vol.sfx, t, 0.03);
      busA.gain.setTargetAtTime(vol.amb, t, 0.03);
    }
    A.setVol = function (k, v) { vol[k] = v; applyVol(); };
    applyVol();

    /* ---------- Bausteine ---------- */
    function panTo(node, p, dest) {
      if (p && ctx.createStereoPanner) { var s = ctx.createStereoPanner(); s.pan.value = clamp(p, -1, 1); node.connect(s); s.connect(dest); } else { node.connect(dest); }
    }

    /* Ton aus 1–n leicht verstimmten Oszillatoren, Filter und Hüllkurve */
    function tone(o) {
      var t = o.t, dur = o.dur, n = o.n || 1, a = o.a == null ? 0.01 : o.a, r = o.r == null ? 0.08 : o.r, i;
      var f = ctx.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.Q.value = o.q || 0.7;
      f.frequency.setValueAtTime(o.lp || 9000, t);
      if (o.lpEnd) { f.frequency.exponentialRampToValueAtTime(o.lpEnd, t + dur); }
      var peak = (o.gain || 0.2) / Math.sqrt(n), sus = (o.sus == null ? 1 : o.sus) * peak;
      var hold = Math.max(t + dur, t + a + (o.d || 0)), end = hold + r;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      if (o.d) { g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + o.d); }
      g.gain.setValueAtTime(Math.max(o.d ? sus : peak, 0.0001), hold);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      var vg = null;
      if (o.vib) {
        var lfo = ctx.createOscillator(); lfo.frequency.value = o.vibRate || 5.5; vg = ctx.createGain(); vg.gain.value = o.vib;
        lfo.connect(vg); lfo.start(t); lfo.stop(end + 0.05);
      }
      for (i = 0; i < n; i++) {
        var os = ctx.createOscillator(); os.type = o.type || 'sine';
        os.frequency.setValueAtTime(o.f, t);
        if (o.glide) { os.frequency.exponentialRampToValueAtTime(o.glide, t + dur); }
        if (n > 1) { os.detune.value = (i / (n - 1) - 0.5) * 2 * (o.det || 8); }
        if (vg) { vg.connect(os.detune); }
        os.connect(f); os.start(t); os.stop(end + 0.05);
      }
      var last = f;
      if (o.sat) { var sn = satNode(), mk = ctx.createGain(); mk.gain.value = o.satGain || 0.8; f.connect(sn); sn.connect(mk); last = mk; }
      last.connect(g);
      panTo(g, o.pan, o.bus || busS);
    }

    /* Rauschstoß mit Filter */
    function nz(o) {
      var t = o.t, dur = o.dur, a = o.a == null ? 0.002 : o.a;
      var s = ctx.createBufferSource(); s.buffer = o.kind === 'brown' ? brownB : noiseB; s.loop = true;
      s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
      var f = ctx.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.Q.value = o.q || 1;
      f.frequency.setValueAtTime(o.f || 2000, t);
      if (o.fEnd) { f.frequency.exponentialRampToValueAtTime(o.fEnd, t + dur); }
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.gain || 0.1, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); panTo(g, o.pan, o.bus || busS);
    }

    /* ---------- Instrumente ---------- */
    function mar(t, f, v, bus, pan) {
      tone({ t: t, f: f, dur: 0.4, a: 0.002, d: 0.38, sus: 0.02, r: 0.05, gain: 0.3 * v, bus: bus, pan: pan });
      tone({ t: t, f: f * 4, dur: 0.12, a: 0.001, d: 0.1, sus: 0.01, r: 0.03, gain: 0.12 * v, bus: bus, pan: pan });
      nz({ t: t, dur: 0.012, f: f * 3, q: 2, gain: 0.05 * v, bus: bus, pan: pan });
    }
    function bell(t, m, v, bus) {
      var f = mtof(m), b = bus || busW;
      tone({ t: t, f: f, dur: 1.6, a: 0.002, d: 1.5, sus: 0.01, r: 0.2, gain: 0.2 * v, bus: b });
      tone({ t: t, f: f * 2.76, dur: 0.8, a: 0.002, d: 0.7, sus: 0.01, r: 0.1, gain: 0.1 * v, bus: b });
      tone({ t: t, f: f * 5.4, dur: 0.3, a: 0.001, d: 0.25, sus: 0.01, r: 0.05, gain: 0.05 * v, bus: b });
    }
    function kick(t, v, bus) {
      tone({ t: t, f: 170, glide: 50, dur: 0.17, a: 0.001, r: 0.05, gain: 0.55 * v, sat: true, bus: bus });
      tone({ t: t, f: 340, glide: 110, dur: 0.07, a: 0.001, r: 0.03, type: 'triangle', gain: 0.2 * v, bus: bus });
      nz({ t: t, dur: 0.012, ft: 'highpass', f: 2200, gain: 0.12 * v, bus: bus });
    }
    function snare(t, v, bus) {
      nz({ t: t, dur: 0.17, f: 1900, q: 0.7, gain: 0.22 * v, bus: bus });
      tone({ t: t, f: 210, glide: 140, dur: 0.09, type: 'triangle', a: 0.001, r: 0.03, gain: 0.16 * v, bus: bus });
      tone({ t: t, f: 330, dur: 0.1, type: 'square', ft: 'bandpass', lp: 900, q: 2, a: 0.001, r: 0.03, gain: 0.07 * v, bus: bus });
    }
    function hat(t, v, bus) { nz({ t: t, dur: 0.04, ft: 'highpass', f: 7500, gain: 0.08 * v, bus: bus, pan: rnd(-0.3, 0.3) }); }
    function clank(t, v, bus, pan) {
      var r = [1, 1.47, 1.98, 2.43, 2.9], i;
      for (i = 0; i < r.length; i++) {
        tone({ t: t + i * 0.002, f: 420 * r[i], type: 'square', ft: 'highpass', lp: 1500, q: 0.5, dur: 0.3, a: 0.001, d: 0.28, sus: 0.01, r: 0.05, gain: 0.045 * v, bus: bus, pan: pan });
      }
      nz({ t: t, dur: 0.1, ft: 'highpass', f: 3000, gain: 0.1 * v, bus: bus, pan: pan });
    }
    function rustle(t, v) {
      var k;
      for (k = 0; k < 5; k++) { nz({ t: t + k * 0.03 + rnd(0, 0.01), dur: 0.035, f: 4200, q: 0.4, gain: rnd(0.05, 0.09) * v }); }
    }

    /* Überzeichnetes Zombie-Stöhnen: Sägezahn durch zwei Formantfilter, Vibrato, Tremolo, Atemrauschen */
    function groan(t, o) {
      var len = o.len, f0 = o.pitch, bus = o.bus || busS, i;
      var contour = o.contour || [[0, 1.12], [0.25, 1.4], [1, 0.7]];
      var osc = ctx.createOscillator(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0 * contour[0][1], t);
      for (i = 1; i < contour.length; i++) { osc.frequency.linearRampToValueAtTime(f0 * contour[i][1], t + len * contour[i][0]); }
      var lfo = ctx.createOscillator(); lfo.frequency.value = rnd(4.8, 5.8);
      var lg = ctx.createGain(); lg.gain.value = f0 * 0.035; lfo.connect(lg); lg.connect(osc.frequency);
      var src = ctx.createGain(); osc.connect(src);
      var ns = ctx.createBufferSource(); ns.buffer = noiseB; ns.loop = true;
      var ng = ctx.createGain(); ng.gain.value = 0.35; ns.connect(ng); ng.connect(src);
      var b1 = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter();
      b1.type = 'bandpass'; b2.type = 'bandpass'; b1.Q.value = 6; b2.Q.value = 8;
      function line(par, pts) {
        par.setValueAtTime(pts[0][1], t);
        for (var k = 1; k < pts.length; k++) { par.linearRampToValueAtTime(pts[k][1], t + len * pts[k][0]); }
      }
      line(b1.frequency, o.f1); line(b2.frequency, o.f2);
      var g1 = ctx.createGain(); g1.gain.value = 5; var g2 = ctx.createGain(); g2.gain.value = 3.5;
      src.connect(b1); b1.connect(g1); src.connect(b2); b2.connect(g2);
      var env = ctx.createGain(), tr = ctx.createGain(); tr.gain.value = 0.72;
      g1.connect(env); g2.connect(env);
      var tl = ctx.createOscillator(); tl.frequency.value = rnd(20, 26); var tg = ctx.createGain(); tg.gain.value = 0.26; tl.connect(tg); tg.connect(tr.gain);
      var vol0 = (o.vol || 0.2);
      env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(vol0, t + 0.1);
      env.gain.setValueAtTime(vol0, t + Math.max(len - 0.3, 0.12)); env.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.12);
      env.connect(tr); panTo(tr, o.pan || 0, bus);
      var end = t + len + 0.2;
      osc.start(t); lfo.start(t); tl.start(t); ns.start(t, Math.random()); osc.stop(end); lfo.stop(end); tl.stop(end); ns.stop(end);
      if (o.hiss) { nz({ t: t + len * o.hiss, dur: 0.28, ft: 'highpass', f: 5500, gain: 0.12 * (o.vol || 0.2) / 0.2, bus: bus, pan: o.pan }); }
    }
    var VOW = {
      moan: { pitch: 125, len: 1.5, f1: [[0, 380], [0.5, 620], [1, 420]], f2: [[0, 800], [0.4, 1050], [1, 700]] },
      grunt: { pitch: 150, len: 0.55, f1: [[0, 520], [1, 420]], f2: [[0, 1000], [1, 900]], contour: [[0, 1.2], [0.3, 1.3], [1, 0.8]] },
      brains: { pitch: 118, len: 1.8, f1: [[0, 300], [0.09, 700], [0.53, 700], [0.7, 320], [0.85, 280]], f2: [[0, 900], [0.09, 1150], [0.53, 1150], [0.7, 2200], [0.85, 1000]], hiss: 0.82, contour: [[0, 1.1], [0.3, 1.35], [0.7, 1.15], [1, 0.8]] },
      scream: { pitch: 400, len: 1.25, f1: [[0, 700], [1, 800]], f2: [[0, 1200], [1, 1450]], contour: [[0, 1], [0.2, 1.6], [1, 1.15]] }
    };
    function vowel(t, kind, vol, pan, bus, pitchMul) {
      if (kind === 'scream') { screamZ(t, vol, pan, bus); return; }
      var v = VOW[kind], o = { pitch: v.pitch * (pitchMul || 1) * rnd(0.95, 1.06), len: v.len, f1: v.f1, f2: v.f2, contour: v.contour, hiss: v.hiss, vol: vol, pan: pan, bus: bus };
      groan(t, o);
    }

    /* Zombie-Schrei: rau und heiser statt gesungen.
       Zwei verstimmte Sägezähne mit unregelmäßigem Tonhöhenzittern, viel Atemrauschen,
       starke Verzerrung, Rasseln (Stimmbandknarren um 40 Hz) und offene „Aaah“-Formanten. */
    function screamZ(t, vol, pan, bus) {
      var len = rnd(1.25, 1.5), b = bus || busS, end = t + len + 0.25, p = rnd(0.92, 1.08), i;
      var src = ctx.createGain();
      var oscs = [], det = [0, 38];
      for (i = 0; i < 2; i++) {
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = det[i];
        o.frequency.setValueAtTime(230 * p, t);
        o.frequency.exponentialRampToValueAtTime(640 * p, t + 0.18);
        o.frequency.linearRampToValueAtTime(560 * p, t + len * 0.55);
        o.frequency.exponentialRampToValueAtTime(260 * p, t + len);
        var og = ctx.createGain(); og.gain.value = i ? 0.5 : 0.7; o.connect(og); og.connect(src);
        oscs.push(o);
      }
      /* unregelmäßiges Zittern statt gleichmäßigem Vibrato */
      var jn = ctx.createBufferSource(); jn.buffer = noiseB; jn.loop = true;
      var jf = ctx.createBiquadFilter(); jf.type = 'lowpass'; jf.frequency.value = 28;
      var jg = ctx.createGain(); jg.gain.value = 600;
      jn.connect(jf); jf.connect(jg); oscs.forEach(function (o) { jg.connect(o.detune); });
      /* Atem und Heiserkeit */
      var ns = ctx.createBufferSource(); ns.buffer = noiseB; ns.loop = true;
      var nf = ctx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 700;
      var ng = ctx.createGain(); ng.gain.value = 0.9; ns.connect(nf); nf.connect(ng); ng.connect(src);
      /* Rasseln */
      var rat = ctx.createGain(); rat.gain.value = 0.55;
      var ro = ctx.createOscillator(); ro.type = 'triangle'; ro.frequency.setValueAtTime(rnd(36, 46), t); ro.frequency.linearRampToValueAtTime(rnd(52, 64), t + len);
      var rg = ctx.createGain(); rg.gain.value = 0.45; ro.connect(rg); rg.connect(rat.gain);
      var pre0 = ctx.createGain(); pre0.gain.value = 2.2;
      var dist = distNode();
      src.connect(rat); rat.connect(pre0); pre0.connect(dist);
      /* Formanten „Aaah“, leicht wandernd */
      var mix = ctx.createGain(), fm = [[850, 3, 1.0], [1300, 4, 0.7], [2700, 5, 0.45]];
      fm.forEach(function (f) {
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = f[1];
        bp.frequency.setValueAtTime(f[0] * 0.85, t); bp.frequency.linearRampToValueAtTime(f[0] * 1.05, t + 0.25); bp.frequency.linearRampToValueAtTime(f[0] * 0.9, t + len);
        var g = ctx.createGain(); g.gain.value = f[2]; dist.connect(bp); bp.connect(g); g.connect(mix);
      });
      var direct = ctx.createGain(); direct.gain.value = 0.12; dist.connect(direct); direct.connect(mix);
      var env = ctx.createGain(), v0 = (vol || 0.2) * 1.1;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(v0, t + 0.05);
      env.gain.setValueAtTime(v0, t + len * 0.6);
      env.gain.exponentialRampToValueAtTime(v0 * 0.45, t + len * 0.85);
      env.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.2);
      mix.connect(env); panTo(env, pan || 0, b);
      oscs.forEach(function (o) { o.start(t); o.stop(end); });
      jn.start(t, Math.random()); jn.stop(end); ns.start(t, Math.random()); ns.stop(end); ro.start(t); ro.stop(end);
    }

    /* ---------- Effekte ---------- */
    function neon(t, v, bus) {
      var k, tt = t;
      for (k = 0; k < 7; k++) {
        tone({ t: tt, f: 120, type: 'sawtooth', ft: 'bandpass', lp: 1500, q: 4, dur: rnd(0.02, 0.06), a: 0.002, r: 0.01, gain: 0.07 * v, bus: bus });
        nz({ t: tt, dur: 0.02, ft: 'highpass', f: 3500, gain: 0.06 * v, bus: bus });
        tt += rnd(0.04, 0.14);
      }
      tone({ t: tt + 0.05, f: 2400, glide: 1800, dur: 0.12, gain: 0.05 * v, bus: bus, a: 0.002, r: 0.1 });
    }
    /* Türknarren: Knackserfolge regt Holzresonanzen an (keine Tonhöhe, kein Blechklang) */
    function creak(t, v, bus, pan) {
      var s = ctx.createBufferSource(), buf = creakBufs[Math.floor(Math.random() * creakBufs.length)];
      s.buffer = buf; s.playbackRate.value = rnd(0.9, 1.12);
      var out = ctx.createGain(); out.gain.value = 0.9 * v;
      var res = [[620, 14, 1.0], [1150, 16, 0.8], [1900, 12, 0.5], [3100, 9, 0.3]], sh = rnd(0.9, 1.1);
      res.forEach(function (r) {
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = r[1];
        bp.frequency.setValueAtTime(r[0] * sh, t); bp.frequency.linearRampToValueAtTime(r[0] * sh * rnd(1.04, 1.12), t + buf.duration);
        var g = ctx.createGain(); g.gain.value = r[2] * 2.2; s.connect(bp); bp.connect(g); g.connect(out);
      });
      var dry = ctx.createBiquadFilter(); dry.type = 'highpass'; dry.frequency.value = 2500;
      var dg = ctx.createGain(); dg.gain.value = 0.25; s.connect(dry); dry.connect(dg); dg.connect(out);
      panTo(out, pan, bus);
      s.start(t); s.stop(t + buf.duration / s.playbackRate.value + 0.05);
      /* Tür schlägt leise an */
      var te = t + buf.duration / s.playbackRate.value;
      tone({ t: te, f: 120, glide: 70, dur: 0.1, a: 0.002, r: 0.06, gain: 0.25 * v, bus: bus, pan: pan, sat: true });
      nz({ t: te, dur: 0.08, ft: 'lowpass', f: 700, gain: 0.15 * v, bus: bus, pan: pan });
    }
    /* Schritte: jeder Tritt anders (Ferse und Ballen, Tonhöhe, Härte, Abstand) */
    function steps(t, v, bus, n, shuffle) {
      var k, p = rnd(-0.7, 0.7), tt = t, dir = rnd(-0.08, 0.08), base = rnd(0.95, 1.05);
      for (k = 0; k < n; k++) {
        var pp = clamp(p + k * dir + (k % 2 ? 0.07 : -0.07), -1, 1), lr = k % 2 ? 1.06 : 0.95;
        var f = rnd(105, 165) * base * lr, g = rnd(0.2, 0.34) * v * (k === n - 1 ? 0.8 : 1), cut = rnd(550, 1150);
        tone({ t: tt, f: f, glide: f * rnd(0.45, 0.6), dur: rnd(0.06, 0.1), a: 0.002, r: 0.03, gain: g, bus: bus, pan: pp, sat: true });
        nz({ t: tt, dur: rnd(0.05, 0.09), ft: 'lowpass', f: cut, gain: g * 0.55, bus: bus, pan: pp });
        if (Math.random() < 0.75) {
          var tb = tt + rnd(0.05, 0.09);
          nz({ t: tb, dur: rnd(0.03, 0.06), ft: 'bandpass', f: rnd(900, 1800), q: 0.8, gain: g * rnd(0.25, 0.45), bus: bus, pan: pp });
        }
        if (Math.random() < 0.3) { nz({ t: tt + rnd(0.1, 0.16), dur: 0.05, ft: 'highpass', f: rnd(3000, 5000), gain: g * 0.12, bus: bus, pan: pp }); }
        if (shuffle) { nz({ t: tt + 0.1, dur: rnd(0.18, 0.32), f: rnd(550, 850), q: 0.6, gain: 0.08 * v, a: 0.05, bus: bus, pan: pp }); }
        tt += (shuffle ? rnd(0.5, 0.85) : rnd(0.42, 0.6)) * (1 + (Math.random() < 0.15 ? rnd(0.15, 0.35) : 0));
      }
    }
    /* Aktenstapel: dumpfe Pappkartons, klatschendes Papier, flatternde Blätter, Ausrutschen */
    function clatter(t, v, bus) {
      var k, tt = t;
      for (k = 0; k < 6; k++) {
        var pp = rnd(-0.6, 0.6), g = rnd(0.55, 1) * v, f = rnd(120, 190);
        tone({ t: tt, f: f, glide: f * 0.6, dur: rnd(0.06, 0.1), a: 0.002, r: 0.05, gain: 0.32 * g, bus: bus, pan: pp, sat: true });
        nz({ t: tt, dur: rnd(0.07, 0.12), ft: 'lowpass', f: rnd(450, 800), gain: 0.3 * g, bus: bus, pan: pp });
        nz({ t: tt + 0.004, dur: rnd(0.04, 0.07), ft: 'bandpass', f: rnd(1400, 2400), q: 0.7, gain: 0.16 * g, bus: bus, pan: pp });
        tt += rnd(0.05, 0.17);
      }
      var tf = t + 0.12, n = Math.floor(rnd(14, 22));
      for (k = 0; k < n; k++) {
        nz({ t: tf, dur: rnd(0.025, 0.06), ft: 'bandpass', f: rnd(2500, 5500), q: rnd(0.5, 1.2), gain: rnd(0.03, 0.08) * v, bus: bus, pan: rnd(-0.8, 0.8) });
        tf += rnd(0.025, 0.075);
      }
      nz({ t: tt + 0.05, dur: 0.55, ft: 'bandpass', f: 1300, fEnd: 650, q: 0.7, gain: 0.07 * v, a: 0.12, bus: bus });
      nz({ t: tf + 0.05, dur: 0.12, ft: 'lowpass', f: 600, gain: 0.15 * v, bus: bus });
    }
    /* Kaffeemaschine: Mahlwerk, Pumpe, Blubbern, Dampf, Tropfen */
    function coffee(t, v, bus) {
      var b = bus || busS, p = rnd(-0.6, 0.6), dg = 2.0, i;
      /* Mahlwerk: knirschendes Rauschen mit Motorbrummen und unregelmäßigen Bohnen-Knacksern */
      var ns = ctx.createBufferSource(); ns.buffer = noiseB; ns.loop = true;
      var nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2200; nf.Q.value = 0.9;
      var am = ctx.createGain(); am.gain.value = 0.6;
      var lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 27; var lg = ctx.createGain(); lg.gain.value = 0.3; lfo.connect(lg); lg.connect(am.gain);
      var gg = ctx.createGain();
      gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(0.12 * v, t + 0.15);
      gg.gain.setValueAtTime(0.12 * v, t + dg - 0.15); gg.gain.exponentialRampToValueAtTime(0.0001, t + dg);
      ns.connect(nf); nf.connect(am); am.connect(gg); panTo(gg, p, b);
      ns.start(t, Math.random()); ns.stop(t + dg + 0.05); lfo.start(t); lfo.stop(t + dg + 0.05);
      tone({ t: t, f: 180, glide: 165, dur: dg - 0.2, type: 'sawtooth', lp: 700, a: 0.15, r: 0.2, gain: 0.08 * v, bus: b, pan: p });
      for (i = 0; i < 26; i++) { nz({ t: t + 0.1 + Math.random() * (dg - 0.3), dur: 0.01, ft: 'highpass', f: rnd(2500, 4500), gain: rnd(0.04, 0.09) * v, bus: b, pan: p }); }
      /* Pumpe: brummendes Vibrieren */
      var tp = t + dg + 0.35, dp = 2.6;
      tone({ t: tp, f: 100, dur: dp, type: 'square', ft: 'bandpass', lp: 420, q: 2, a: 0.08, r: 0.25, gain: 0.1 * v, bus: b, pan: p });
      tone({ t: tp, f: 200, dur: dp, type: 'sawtooth', ft: 'bandpass', lp: 900, q: 3, a: 0.08, r: 0.25, gain: 0.035 * v, bus: b, pan: p });
      /* Blubbern: kleine, aufsteigende Blasen */
      for (i = 0; i < 16; i++) {
        var tb = tp + 0.3 + Math.random() * (dp - 0.2), fb = rnd(350, 900);
        tone({ t: tb, f: fb, glide: fb * rnd(1.5, 2.2), dur: rnd(0.03, 0.06), a: 0.003, r: 0.02, gain: rnd(0.05, 0.1) * v, bus: b, pan: p });
      }
      /* Dampf zum Schluss */
      nz({ t: tp + dp - 0.4, dur: 1.1, ft: 'highpass', f: 4200, gain: 0.07 * v, a: 0.15, bus: b, pan: p });
      /* Tropfen in die Tasse */
      var td = tp + dp + 0.5;
      for (i = 0; i < 3; i++) { var fd = rnd(900, 1400); tone({ t: td + i * rnd(0.35, 0.6), f: fd, glide: fd * 1.6, dur: 0.035, a: 0.002, r: 0.03, gain: 0.08 * v, bus: b, pan: p }); }
    }
    function siren(t, v, bus) {
      var k;
      for (k = 0; k < 2; k++) {
        tone({ t: t + k * 1.6, f: 600, glide: 980, dur: 0.8, type: 'sawtooth', lp: 2800, a: 0.05, r: 0.02, gain: 0.07 * v, bus: bus });
        tone({ t: t + k * 1.6 + 0.8, f: 980, glide: 600, dur: 0.8, type: 'sawtooth', lp: 2800, a: 0.02, r: 0.1, gain: 0.07 * v, bus: bus });
      }
    }
    function typing(t, v, bus) {
      var n = Math.floor(rnd(8, 16)), k, tt = t, p = rnd(-0.7, 0.7);
      for (k = 0; k < n; k++) {
        nz({ t: tt, dur: 0.018, ft: 'highpass', f: 3200, gain: 0.05 * v, bus: bus, pan: p });
        nz({ t: tt, dur: 0.03, ft: 'lowpass', f: 900, gain: 0.04 * v, bus: bus, pan: p });
        tt += rnd(0.05, 0.19);
      }
    }
    /* Bürotelefon: Doppelklingeln (Triller aus zwei Tönen über kleinem Gehäuselautsprecher), zwei- bis dreimal */
    function phone(t, v, bus) {
      var p = rnd(-0.7, 0.7), rings = Math.random() < 0.5 ? 2 : 3, pair = rnd(0.97, 1.03), r, k, b;
      for (r = 0; r < rings; r++) {
        for (b = 0; b < 2; b++) {
          var t0 = t + r * 2.2 + b * 0.55;
          for (k = 0; k < 16; k++) {
            var tk = t0 + k * 0.025;
            tone({ t: tk, f: (k % 2 ? 1250 : 1000) * pair, type: 'square', ft: 'bandpass', lp: 1800, q: 1.2, dur: 0.022, a: 0.002, r: 0.004, gain: 0.05 * v, bus: bus, pan: p });
          }
        }
      }
    }

    var SFX = {
      click: function (t) { tone({ t: t, f: 1500, glide: 700, dur: 0.04, a: 0.002, r: 0.03, gain: 0.14 }); nz({ t: t, dur: 0.02, f: 3500, q: 1.5, gain: 0.09 }); },
      tick: function (t) { nz({ t: t, dur: 0.012, ft: 'highpass', f: 5000, gain: 0.05 }); tone({ t: t, f: 2200, dur: 0.02, a: 0.001, r: 0.01, gain: 0.04 }); },
      wipe: function (t) { nz({ t: t, dur: 0.24, f: 500, fEnd: 3200, q: 0.9, gain: 0.14, a: 0.07 }); },
      card: function (t) { nz({ t: t, dur: 0.09, ft: 'lowpass', f: 900, gain: 0.14 }); rustle(t + 0.02, 1); bell(t + 0.1, 91, 0.35); },
      decA: function (t) { mar(t, mtof(72), 0.7, busS, -0.15); mar(t + 0.07, mtof(79), 0.5, busS, 0.15); tone({ t: t, f: 160, glide: 90, dur: 0.07, gain: 0.2, sat: true }); },
      decB: function (t) { mar(t, mtof(76), 0.7, busS, 0); mar(t + 0.07, mtof(83), 0.5, busS, 0.15); tone({ t: t, f: 180, glide: 100, dur: 0.07, gain: 0.2, sat: true }); },
      decC: function (t) { mar(t, mtof(79), 0.7, busS, 0.15); mar(t + 0.07, mtof(86), 0.5, busS, -0.15); tone({ t: t, f: 200, glide: 110, dur: 0.07, gain: 0.2, sat: true }); },
      up: function (t) { bell(t, 79, 0.5); bell(t + 0.09, 84, 0.5); },
      down: function (t) { mar(t, mtof(72), 0.8, busS, 0); mar(t + 0.11, mtof(65), 0.8, busS, 0); tone({ t: t + 0.11, f: 330, glide: 220, dur: 0.25, type: 'triangle', gain: 0.1, a: 0.01, r: 0.1 }); },
      alarm: function (t) {
        var k;
        for (k = 0; k < 6; k++) { tone({ t: t + k * 0.19, f: k % 2 ? 660 : 880, type: 'square', lp: 2500, dur: 0.13, a: 0.005, r: 0.03, gain: 0.07, bus: busW }); }
      },
      stamp: function (t) {
        tone({ t: t, f: 170, glide: 60, dur: 0.13, a: 0.001, r: 0.05, gain: 0.45, sat: true });
        tone({ t: t, f: 400, glide: 140, dur: 0.06, type: 'triangle', a: 0.001, r: 0.03, gain: 0.18 });
        nz({ t: t, dur: 0.08, f: 1200, q: 0.8, gain: 0.28 });
        nz({ t: t + 0.12, dur: 0.04, ft: 'highpass', f: 2500, gain: 0.1 });
      },
      rumble: function (t) {
        tone({ t: t, f: 90, glide: 58, dur: 1.2, type: 'sawtooth', lp: 650, lpEnd: 220, a: 0.12, r: 0.5, gain: 0.3, sat: true, bus: busW, vib: 18, vibRate: 7 });
        nz({ t: t, dur: 1.3, kind: 'brown', ft: 'bandpass', f: 220, q: 0.8, gain: 0.35, a: 0.2, bus: busW });
        tone({ t: t + 0.7, f: 1800, glide: 1200, dur: 0.3, type: 'triangle', gain: 0.025, a: 0.1, r: 0.2, bus: busW });
      },
      ach: function (t) {
        var m = [84, 88, 91, 96], k;
        for (k = 0; k < m.length; k++) { bell(t + k * 0.085, m[k], 0.5); }
        for (k = 0; k < 8; k++) { tone({ t: t + 0.3 + k * 0.045 + rnd(0, 0.02), f: rnd(3000, 6200), dur: 0.05, a: 0.002, r: 0.04, gain: 0.03, bus: busW, pan: rnd(-0.8, 0.8) }); }
      },
      save: function (t) { nz({ t: t, dur: 0.03, f: 1800, q: 1.2, gain: 0.16 }); tone({ t: t, f: 520, glide: 400, dur: 0.08, gain: 0.11, a: 0.002, r: 0.04 }); },
      error: function (t) { tone({ t: t, f: 330, dur: 0.12, type: 'triangle', gain: 0.17, a: 0.005, r: 0.04 }); tone({ t: t + 0.13, f: 247, dur: 0.2, type: 'triangle', gain: 0.17, a: 0.005, r: 0.08 }); },
      win: function (t) {
        var i, seq = [[67, 0, 0.15], [72, 0.17, 0.15], [76, 0.34, 0.15], [79, 0.51, 0.7]];
        function brass(tt, m, len, g) {
          tone({ t: tt, f: mtof(m), type: 'sawtooth', n: 2, det: 7, lp: 700, lpEnd: 2600, dur: len, a: 0.03, d: 0.1, sus: 0.7, r: 0.25, gain: g, bus: busW });
          tone({ t: tt, f: mtof(m + 12), type: 'square', lp: 2200, dur: len, a: 0.03, r: 0.2, gain: g * 0.18, bus: busW });
        }
        for (i = 0; i < seq.length; i++) { brass(t + seq[i][1], seq[i][0], seq[i][2], 0.22); mar(t + seq[i][1], mtof(seq[i][0] + 12), 0.6, busS, 0); }
        var c = [72, 76, 79, 84];
        for (i = 0; i < c.length; i++) { brass(t + 1.3, c[i], 1.7, 0.16); }
        kick(t + 1.3, 1, busS); snare(t + 1.3, 0.8, busS);
        var b = [84, 88, 91, 96, 100];
        for (i = 0; i < b.length; i++) { bell(t + 1.35 + i * 0.07, b[i], 0.5); }
        for (i = 0; i < 14; i++) { tone({ t: t + 1.6 + i * 0.07 + rnd(0, 0.03), f: rnd(3000, 7000), dur: 0.06, a: 0.002, r: 0.05, gain: 0.025, bus: busW, pan: rnd(-0.9, 0.9) }); }
      },
      lose: function (t) {
        var n = [[58, 0, 0.55], [57, 0.62, 0.55], [56, 1.24, 0.55], [55, 1.86, 1.5]], i;
        for (i = 0; i < n.length; i++) {
          var last = i === n.length - 1, f = mtof(n[i][0] + 12);
          tone({ t: t + n[i][1], f: f, glide: last ? f * 0.82 : 0, type: 'sawtooth', n: 2, det: 6, lp: 450, lpEnd: 1500, q: 2, dur: n[i][2], a: 0.05, r: 0.15, gain: 0.2, vib: last ? 28 : 0, vibRate: 6, bus: busW });
        }
        tone({ t: t, f: mtof(45), glide: mtof(45) * 0.6, type: 'sawtooth', lp: 500, dur: 3.2, a: 0.1, r: 0.6, gain: 0.12, sat: true, bus: busW });
        kick(t + 3.4, 0.9, busS);
      },
      neon: function (t) { neon(t, 1, busS); },
      creak: function (t) { creak(t, 1, busS, 0.2); },
      moan: function (t) { vowel(t, 'moan', 0.22, -0.2, busS); },
      grunt: function (t) { vowel(t, 'grunt', 0.22, 0.2, busS); },
      brains: function (t) { vowel(t, 'brains', 0.24, 0, busS); },
      scream: function (t) { vowel(t, 'scream', 0.2, 0, busW); },
      clatter: function (t) { clatter(t, 1, busS); },
      steps: function (t) { steps(t, 1, busS, 5, false); },
      siren: function (t) { siren(t, 1, busW); },
      typing: function (t) { typing(t, 1.4, busS); },
      phone: function (t) { phone(t, 1, busS); },
      coffee: function (t) { coffee(t, 1, busS); },
      stage2: function (t) { neon(t, 1, busS); SFX.tick(t + 0.9); },
      stage3: function (t) { creak(t, 0.9, busS, -0.3); steps(t + 1.3, 0.8, busS, 3, true); },
      stage4: function (t) { vowel(t, 'moan', 0.2, -0.3, busW); clatter(t + 0.9, 0.9, busS); vowel(t + 1.5, 'grunt', 0.2, 0.4, busS); },
      stage5: function (t) { siren(t, 0.9, busW); vowel(t + 0.2, 'scream', 0.18, -0.3, busW); vowel(t + 1.4, 'brains', 0.22, 0.3, busW); }
    };
    A.names = Object.keys(SFX);
    A.sfx = function (name, t) { if (SFX[name]) { SFX[name](t == null ? ctx.currentTime + 0.03 : t); } };

    /* ---------- Musik ---------- */
    var M = { on: false, mode: 'game', step: 0, nextT: 0, z: 10, zT: 10, bpm: 84, rng: null, out: null, drone: null, timer: null, chord: null };

    function mkDrone(t0, bus) {
      var g = ctx.createGain(); g.gain.value = 0;
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 3;
      var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lf = ctx.createOscillator(), lg = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 110; o2.frequency.value = 155.6; o2.detune.value = 9;
      lf.frequency.value = 0.13; lg.gain.value = 260; lf.connect(lg); lg.connect(f.frequency);
      var sn = satNode(), mk = ctx.createGain(); mk.gain.value = 0.6;
      o1.connect(f); o2.connect(f); f.connect(sn); sn.connect(mk); mk.connect(g); g.connect(bus);
      o1.start(t0); o2.start(t0); lf.start(t0);
      return { g: g, stop: function (t) { o1.stop(t); o2.stop(t); lf.stop(t); } };
    }

    function pad(t, chord, dur, z, bus) {
      var i, n = chord.length, lp = 600 + z * 8, det = 8 + z * 0.3;
      for (i = 0; i < n; i++) {
        tone({ t: t, f: mtof(chord[i]), type: 'sawtooth', n: 3, det: det, lp: lp, dur: dur, a: dur * 0.4, r: 0.9, gain: 0.05, bus: bus, pan: n > 1 ? (i / (n - 1) - 0.5) * 0.8 : 0 });
      }
    }

    function musicInit(mode, z, t0) {
      M.mode = mode; M.step = 0; M.nextT = t0; M.z = z; M.zT = z;
      M.bpm = mode === 'menu' ? 72 : 84 + z * 0.28;
      M.rng = mulberry32(1234567);
      M.out = ctx.createGain(); M.out.connect(busM);
      M.drone = mkDrone(t0, M.out);
    }

    function stepAt(t) {
      var z = M.z, st = stageOf(z), menu = M.mode === 'menu', rng = M.rng, out = M.out;
      var spb = 60 / M.bpm / 4, s = M.step % 16, bar = Math.floor(M.step / 16), ch, i;
      if (s === 0) {
        ch = PROG[menu ? 0 : st][bar % 4]; M.chord = ch;
        pad(t, ch, spb * 16 + 0.3, menu ? 5 : z, out);
        M.drone.g.gain.setTargetAtTime(menu ? 0 : clamp((z - 55) / 30, 0, 1) * 0.16, t, 1.5);
        if ((menu && bar % 2 === 0) || (!menu && st === 0 && rng() < 0.25)) { bell(t + spb * 2, ch[Math.floor(rng() * ch.length)] + 24, 0.35, out); }
        if (!menu && st === 4 && bar % 2 === 1) {
          tone({ t: t + spb * 6, f: 600, glide: 980, dur: 0.9, type: 'sawtooth', lp: 2600, a: 0.05, r: 0.02, gain: 0.04, bus: out });
          tone({ t: t + spb * 6 + 0.9, f: 980, glide: 600, dur: 0.9, type: 'sawtooth', lp: 2600, a: 0.02, r: 0.1, gain: 0.04, bus: out });
        }
      }
      ch = M.chord;
      /* Marimba-Arpeggio, wird mit steigendem Level verstimmt */
      if (s % 2 === 0) {
        var p = menu ? 0.3 : [0.8, 0.7, 0.5, 0.35, 0.3][st], v = menu ? 0.4 : [0.5, 0.5, 0.55, 0.6, 0.6][st];
        if (rng() < p) {
          var pat = [0, 2, 1, 3, 2, 1, 3, 2], n = ch[pat[(s / 2) % 8] % ch.length];
          while (n < 69) { n += 12; } while (n > 88) { n -= 12; }
          var cents = menu ? 0 : (rng() * 2 - 1) * clamp((z - 20) * 0.45, 0, 38);
          var f = mtof(n) * Math.pow(2, cents / 1200), pn = (rng() * 2 - 1) * 0.5;
          mar(t, f, v, out, pn);
          if (!menu && st >= 3 && rng() < 0.2) { mar(t, mtof(n + 1), v * 0.7, out, -pn); }
        }
      }
      /* Büro-Uhr */
      if (!menu && st <= 2 && s % 4 === 0) {
        tone({ t: t, f: s % 8 === 0 ? 1400 : 1000, dur: 0.03, a: 0.001, r: 0.02, gain: 0.05 * (1 - st * 0.3), bus: out, pan: s % 8 === 0 ? -0.3 : 0.3 });
      }
      /* Bass */
      var lb = menu ? 0 : clamp((z - 28) / 22, 0, 1);
      if (lb > 0 && s % 2 === 0 && (s === 0 || s === 6 || s === 10 || rng() < 0.4)) {
        var bn = ch[0] - 12 + ((s === 6 || s === 14) ? 7 : 0);
        while (bn < 38) { bn += 12; }
        tone({ t: t, f: mtof(bn), type: 'sawtooth', n: 2, det: 6, lp: 800, dur: spb * 1.7, a: 0.005, d: 0.15, sus: 0.5, r: 0.05, gain: 0.2 * lb, sat: true, bus: out });
      }
      /* Schlagwerk */
      var lk = menu ? 0 : clamp((z - 36) / 16, 0, 1);
      if (lk > 0 && (s === 0 || s === 8 || (z >= 60 && (s === 4 || s === 12)) || (z >= 85 && s === 10 && rng() < 0.6))) { kick(t, 0.8 * lk, out); }
      if (!menu && z >= 58 && (s === 4 || s === 12)) { snare(t, 0.7 * clamp((z - 58) / 10, 0, 1), out); }
      if (!menu && z >= 78 && (s % 2 === 0 || (z >= 90 && rng() < 0.5))) { hat(t, 0.7, out); }
      if (!menu && st >= 3 && s === 13 && rng() < 0.3) { clank(t, 0.6, out, rnd(-0.6, 0.6)); }
      M.step++;
    }

    A.setLevel = function (z) { M.zT = z; AM.z = z; };
    A.musicStart = function (mode) {
      A.musicStop(true);
      M.on = true; musicInit(mode, M.zT, ctx.currentTime + 0.1);
      M.timer = setInterval(function () {
        var guard = 0;
        while (M.nextT < ctx.currentTime + 0.14 && guard++ < 64) {
          stepAt(M.nextT);
          M.z += clamp(M.zT - M.z, -1.2, 1.2);
          var tb = M.mode === 'menu' ? 72 : 84 + M.z * 0.28;
          M.bpm += (tb - M.bpm) * 0.05;
          M.nextT += 60 / M.bpm / 4;
        }
      }, 25);
    };
    A.musicStop = function (quick) {
      if (M.timer) { clearInterval(M.timer); M.timer = null; }
      if (M.out) {
        var o = M.out, d = M.drone, t = ctx.currentTime, fade = quick ? 0.12 : 0.6;
        o.gain.setTargetAtTime(0, t, fade / 3);
        setTimeout(function () { try { o.disconnect(); d.stop(ctx.currentTime); } catch (e) { /* bereits beendet */ } }, fade * 1000 + 300);
        M.out = null; M.drone = null;
      }
      M.on = false;
    };
    A.musicOn = function () { return M.on; };
    A.musicMode = function () { return M.mode; };
    /* Offline: festes Level, feste Dauer */
    A.musicOffline = function (seconds, z, mode) {
      musicInit(mode, z, 0);
      while (M.nextT < seconds) { stepAt(M.nextT); M.nextT += 60 / M.bpm / 4; }
      M.drone.stop(seconds + 3);
    };

    /* ---------- Ambiente ---------- */
    /* Büro-Ambiente: kein Grundrauschen, nur einzelne Bürogeräusche.
       Tippen am häufigsten, Telefon höchstens alle 15 s, Kaffeemaschine höchstens alle 45 s.
       Mit steigendem Zombie-Level wird es etwas hektischer (kürzere Pausen). */
    var AM = { on: false, z: 10, out: null, timer: null, lastPhone: -99, lastCoffee: -99 };
    function ambEvent(t, z, out) {
      var r = Math.random(), e = 'typing';
      if (r < 0.2 && t - AM.lastPhone > 15) { e = 'phone'; }
      else if (r > 0.88 && t - AM.lastCoffee > 45) { e = 'coffee'; }
      switch (e) {
        case 'phone': AM.lastPhone = t; phone(t, 0.8, out); break;
        case 'coffee': AM.lastCoffee = t; coffee(t, 0.8, out); break;
        default: typing(t, rnd(0.8, 1.2), out);
      }
      return e;
    }
    A.ambStart = function () {
      if (AM.on) { return; }
      AM.on = true; AM.out = ctx.createGain(); AM.out.connect(busA);
      var out = AM.out;
      (function loop() {
        if (!AM.on) { return; }
        var e = ambEvent(ctx.currentTime + 0.05, AM.z, out);
        var pause = e === 'coffee' ? 9000 : (e === 'phone' ? 5500 : rnd(1200, 4000));
        AM.timer = setTimeout(loop, pause * (1.3 - AM.z / 100 * 0.6));
      })();
    };
    A.ambStop = function () {
      AM.on = false; clearTimeout(AM.timer);
      if (AM.out) { var o = AM.out; o.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(function () { try { o.disconnect(); } catch (e) { /* beendet */ } }, 1500); AM.out = null; }
    };
    A.ambOn = function () { return AM.on; };
    A.ambOffline = function (seconds, z) {
      var k, out = ctx.createGain(); out.connect(busA);
      for (k = 0; k < 8; k++) { ambEvent(0.5 + k * seconds / 8, z, out); }
    };
    A.ctx = ctx;
    return A;
  }


  /* ================= Steuerung für das Spiel (P.Audio) ================= */
  var KEY = P.KEY_PREFIX + 'audio_v1';
  var DEF = { on: true, master: 0.8, music: 0.6, sfx: 0.85, amb: 0.5 };
  var cfg = {}, E = null, unlocked = false, screen = null, level = 10, lastStage = null, failed = false;
  var Au = P.Audio = {};

  function loadCfg() {
    var k, raw = null, o = null;
    for (k in DEF) { cfg[k] = DEF[k]; }
    try { raw = window.localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) { return; }
    try { o = JSON.parse(raw); } catch (e2) { return; }
    if (!o || typeof o !== 'object') { return; }
    if (typeof o.on === 'boolean') { cfg.on = o.on; }
    ['master', 'music', 'sfx', 'amb'].forEach(function (n) {
      if (typeof o[n] === 'number' && isFinite(o[n])) { cfg[n] = clamp(o[n], 0, 1); }
    });
  }
  function saveCfg() {
    try { window.localStorage.setItem(KEY, JSON.stringify({ v: 1, on: cfg.on, master: cfg.master, music: cfg.music, sfx: cfg.sfx, amb: cfg.amb })); } catch (e) { /* Speicher gesperrt: Einstellung gilt nur für diese Sitzung */ }
  }
  function applyVol() {
    if (!E) { return; }
    E.setVol('master', cfg.on ? cfg.master : 0);
    E.setVol('music', cfg.music); E.setVol('sfx', cfg.sfx); E.setVol('amb', cfg.amb);
  }
  function create() {
    if (E || !AC || failed) { return E; }
    try { E = Engine(new AC(), false); } catch (e) { failed = true; return null; }
    applyVol();
    return E;
  }
  function ensure() {
    if (!AC || failed || !unlocked) { return null; }
    if (!create()) { return null; }
    if (E.ctx.state === 'suspended' && !document.hidden) { try { E.ctx.resume(); } catch (e3) { /* ignorieren */ } }
    return E;
  }
  /* Musik und Ambiente passend zum Bildschirm */
  function applyScreen() {
    if (!cfg.on || !ensure()) { return; }
    var mode = screen === 'game' ? 'game' : (screen === 'result' ? null : 'menu');
    E.setLevel(mode === 'game' ? level : 10);
    if (!mode) { if (E.musicOn()) { E.musicStop(); } }
    else if (!E.musicOn() || E.musicMode() !== mode) { E.musicStart(mode); }
    if (mode === 'game') { E.ambStart(); } else { E.ambStop(); }
  }
  function stopAll() { if (E) { E.musicStop(); E.ambStop(); } }

  Au.supported = !!AC;
  Au.cfg = function () { return { on: cfg.on, master: cfg.master, music: cfg.music, sfx: cfg.sfx, amb: cfg.amb }; };
  Au.isOn = function () { return cfg.on; };
  Au.setScreen = function (name) {
    screen = name; applyScreen();
  };
  /* Zombie-Level nachführen; beim Aufstieg in eine höhere Stufe ertönt der Stufenwechsel */
  Au.setLevel = function (z, silent) {
    level = clamp(Math.round(z), 0, 100);
    var stg = stageOf(level);
    if (!silent && lastStage !== null && stg > lastStage && stg >= 1) { Au.sfx('stage' + (stg + 1), 0.5); }
    lastStage = stg;
    if (E && screen === 'game') { E.setLevel(level); }
  };
  Au.sfx = function (name, delay) {
    if (!cfg.on || !ensure()) { return; }
    try { E.sfx(name, E.ctx.currentTime + 0.03 + (delay || 0)); } catch (e) { /* ein fehlender Klang darf das Spiel nie stören */ }
  };
  Au.setEnabled = function (on) {
    cfg.on = !!on; saveCfg(); applyVol();
    if (cfg.on) { applyScreen(); } else { stopAll(); }
  };
  Au.toggle = function () { Au.setEnabled(!cfg.on); return cfg.on; };
  Au.setVolume = function (k, v) {
    if (!Object.prototype.hasOwnProperty.call(DEF, k) || k === 'on') { return; }
    cfg[k] = clamp(+v || 0, 0, 1); saveCfg(); applyVol();
  };
  /* nach „Alle Spieldaten löschen“: Standardwerte */
  Au.reset = function () { loadCfg(); applyVol(); if (cfg.on) { applyScreen(); } };

  /* Browser erlauben Ton meist erst nach einer Nutzereingabe */
  var unlockedAt = 0, listeners = [];
  function notify() { listeners.forEach(function (fn) { try { fn(); } catch (e) { /* ignorieren */ } }); }
  function unlock() {
    if (unlocked) { return; }
    unlocked = true; unlockedAt = Date.now();
    document.removeEventListener('pointerdown', unlock, true);
    document.removeEventListener('keydown', unlock, true);
    document.removeEventListener('touchend', unlock, true);
    if (cfg.on) { applyScreen(); }
    notify();
  }
  /* true, solange der Ton an ist, aber noch auf den ersten Klick wartet */
  Au.waiting = function () { return !!AC && !failed && cfg.on && !unlocked; };
  Au.unlockedAt = function () { return unlockedAt; };
  Au.onChange = function (fn) { listeners.push(fn); };
  /* Beim Laden sofort versuchen: Erlaubt der Browser die Wiedergabe schon (Autoplay-Einstellung), startet die Musik ohne Klick */
  function tryAutostart() {
    if (!cfg.on || !create()) { return; }
    var ctx = E.ctx;
    function check() { if (!unlocked && ctx.state === 'running') { unlock(); } }
    check();
    if (!unlocked) {
      try { var p = ctx.resume(); if (p && p.then) { p.then(check, function () { /* bleibt gesperrt bis zum ersten Klick */ }); } } catch (e) { /* ignorieren */ }
    }
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('touchend', unlock, true);
  /* Im Hintergrund pausieren */
  document.addEventListener('visibilitychange', function () {
    if (!E) { return; }
    try { if (document.hidden) { E.ctx.suspend(); } else if (cfg.on) { E.ctx.resume(); } } catch (e) { /* ignorieren */ }
  });

  loadCfg();
  tryAutostart();
})(PZA);
