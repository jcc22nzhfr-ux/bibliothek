/* Klang-Engine (Web Audio): synthetisierte Effekte in mehreren Stilen mit Hall und Kompressor.
   Schnittstelle: CCSound.create(ctx, master) -> { styles, play(style, name, arg) } */
(function (root) {
  'use strict';

  var STYLES = [
    { id: 'glamour', label: '✨ Glamour (Glocken & Hall)' },
    { id: 'orchester', label: '🎺 Fanfare (Blech & Pauke)' },
    { id: 'magisch', label: '🔮 Magisch (Harfe & Glitzer)' },
    { id: 'arcade', label: '🕹️ Arcade (Retro-Spiel)' }
  ];

  var N = { C4: 261.63, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.7, E6: 1318.5, G6: 1568, A6: 1760, C7: 2093, D7: 2349.3 };
  var SPARK = [N.C6, N.D6, N.E6, N.G6, N.A6, N.C7, N.D7];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pickOf(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function create(ctx, master) {
    // ---- Hall (erzeugte Impulsantwort) ----
    var wetIn = ctx.createGain(), conv = ctx.createConvolver(), wetOut = ctx.createGain();
    var irLen = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = ir.getChannelData(ch);
      for (var i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6);
    }
    conv.buffer = ir; wetOut.gain.value = 0.55;
    wetIn.connect(conv); conv.connect(wetOut); wetOut.connect(master);

    // ---- Rauschpuffer ----
    var nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nbuf.getChannelData(0);
    for (var k = 0; k < nd.length; k++) nd[k] = Math.random() * 2 - 1;

    function route(node, send, pan) {
      if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(p); node = p; }
      node.connect(master);
      if (send > 0) { var s = ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(wetIn); }
    }
    function env(g, t, a, dur, peak) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    // Oszillator: { type, f, f2, t, dur, g, a, cut, q, det, send }
    function osc(o) {
      var os = ctx.createOscillator(), g = ctx.createGain(), last = os;
      os.type = o.type || 'sine';
      os.frequency.setValueAtTime(o.f, o.t);
      if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, o.t + o.dur);
      if (o.det) os.detune.value = o.det;
      if (o.cut) {
        var fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.cut; fl.Q.value = o.q || 0.7;
        if (o.cut2) fl.frequency.exponentialRampToValueAtTime(o.cut2, o.t + o.dur);
        last.connect(fl); last = fl;
      }
      env(g, o.t, o.a || 0.01, o.dur, o.g);
      last.connect(g); route(g, o.send || 0, o.pan);
      os.start(o.t); os.stop(o.t + o.dur + 0.05);
    }
    // Rauschen: { type, f, f2, t, dur, g, a, q, send }
    function noise(o) {
      var src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = nbuf; src.loop = true;
      fl.type = o.type || 'lowpass'; fl.frequency.setValueAtTime(o.f, o.t); fl.Q.value = o.q || 0.7;
      if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, o.t + o.dur);
      env(g, o.t, o.a || 0.003, o.dur, o.g);
      src.connect(fl); fl.connect(g); route(g, o.send || 0, o.pan);
      src.start(o.t, Math.random() * 1.5); src.stop(o.t + o.dur + 0.05);
    }
    // Glocke: inharmonische Teiltöne
    function bell(f, t, dur, g, send) {
      var P = [[1, 1], [2.01, 0.45], [2.76, 0.3], [4.07, 0.16], [5.4, 0.1]];
      for (var j = 0; j < P.length; j++) osc({ f: f * P[j][0], t: t, dur: dur / (1 + j * 0.55), g: g * P[j][1], a: 0.004, send: send == null ? 0.5 : send });
    }
    // Harfenzupfton
    function pluck(f, t, dur, g) {
      osc({ type: 'triangle', f: f, t: t, dur: dur, g: g, a: 0.004, cut: 5000, cut2: 600, send: 0.55 });
      osc({ type: 'sine', f: f * 2, t: t, dur: dur * 0.6, g: g * 0.35, a: 0.004, send: 0.55 });
    }
    // Blechbläser: zwei leicht verstimmte Sägezähne mit öffnendem Filter
    function brass(f, t, dur, g) {
      osc({ type: 'sawtooth', f: f, t: t, dur: dur, g: g, a: 0.06, cut: 700, cut2: 2600, q: 1.2, det: -6, send: 0.3 });
      osc({ type: 'sawtooth', f: f, t: t, dur: dur, g: g, a: 0.06, cut: 700, cut2: 2600, q: 1.2, det: 7, send: 0.3 });
    }
    function timpani(t, g, f) {
      osc({ f: f || 110, f2: (f || 110) * 0.45, t: t, dur: 0.7, g: g, a: 0.004, send: 0.3 });
      noise({ type: 'lowpass', f: 600, t: t, dur: 0.09, g: g * 0.5, send: 0.2 });
    }
    function crackle(t0, span, n, g) {
      for (var j = 0; j < n; j++) noise({ type: 'highpass', f: rnd(3500, 7500), t: t0 + Math.random() * span, dur: rnd(0.012, 0.03), g: g * rnd(0.4, 1), a: 0.001, send: 0.25 });
    }

    // ---- Stile ----
    // Alle Effekte sind mehrschichtig: Anschlag, Körper, Hall, Stereoverteilung und leichte Zufallsvariation.
    var ST = {};
    var PENT = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
    function rpan(w) { return rnd(-w, w); }
    function chord(ms, t, dur, g) { ms.forEach(function (m) { horn(m, t, dur, g); }); }
    // Harfe: gezupfte Saite mit Oktavton und kurzem Anschlagsgeräusch
    function harp(m, t, dur, g, pan) {
      var f = hz(m), v = g * vel();
      osc({ type: 'triangle', f: f, t: t, dur: dur, g: v, a: 0.003, cut: 4500, cut2: 500, send: 0.55, pan: pan });
      osc({ f: f * 2, t: t, dur: dur * 0.5, g: v * 0.3, a: 0.003, send: 0.55, pan: pan });
      noise({ type: 'bandpass', f: Math.min(8000, f * 3), t: t, dur: 0.015, g: v * 0.2, a: 0.001, q: 2, pan: pan });
    }
    // Chiptune-Stimme: zwei leicht verstimmte Rechteckwellen mit Echo auf der Gegenseite
    function chip(m, t, dur, g, pan) {
      var f = hz(m);
      osc({ type: 'square', f: f, t: t, dur: dur, g: g, a: 0.003, cut: 5200, pan: pan, det: -4 });
      osc({ type: 'square', f: f, t: t, dur: dur, g: g * 0.6, a: 0.003, cut: 3000, pan: pan, det: 5 });
      osc({ type: 'square', f: f, t: t + 0.15, dur: dur, g: g * 0.3, a: 0.003, cut: 2600, pan: -(pan || 0.3) });
    }

    // ===== Glamour: Celesta, Glocken, Hall =====
    ST.glamour = {
      fanfare: function (t) {
        var run = [72, 76, 79, 84, 79, 84, 88, 91], i, c = t + 0.9;
        for (i = 0; i < run.length; i++) {
          var last = i === run.length - 1, tt = t + i * 0.11 + rnd(0, 0.008);
          bell(hz(run[i]), tt, last ? 2.4 : 0.8, 0.15 * vel(), 0.55);
          celesta(run[i] + 12, tt, last ? 1.6 : 0.5, 0.06, -0.6 + i * 0.17);
        }
        [60, 67, 72, 76, 79].forEach(function (m, k) { celesta(m, c + k * 0.025, 3, 0.1, (k - 2) * 0.3); });
        pad([48, 55, 60, 64, 67], c - 0.15, 3.2, 0.06);
        osc({ f: hz(36), t: c, dur: 2.2, g: 0.12, a: 0.03, send: 0.3 });
        for (i = 0; i < 6; i++) sleigh(c + i * 0.08, 0.09 - i * 0.01, i % 2 ? 0.5 : -0.5);
        var tw = c + 0.3;
        for (i = 0; i < 10; i++) { tw += rnd(0.1, 0.2); celesta(pickOf(PENT), tw, 1.0, 0.05, rpan(0.8)); }
      },
      bang: function (t, sc) {
        var g = 0.5 * Math.min(1.3, sc), p = rpan(0.5), i;
        osc({ f: 150, f2: 30, t: t, dur: 0.55, g: g, a: 0.003, send: 0.3 });
        noise({ type: 'lowpass', f: rnd(2200, 3600), f2: 260, t: t, dur: 0.6, g: g * 0.85, send: 0.45, pan: p });
        noise({ type: 'highpass', f: 4000, t: t, dur: 0.1, g: g * 0.4, a: 0.001, pan: p });
        noise({ type: 'lowpass', f: 900, f2: 200, t: t + 0.2, dur: 0.7, g: g * 0.25, a: 0.05, send: 0.7, pan: -p });
        crackle(t + 0.12, 1.0, 9, 0.2);
        var n = 3 + ((Math.random() * 3) | 0);
        for (i = 0; i < n; i++) celesta(pickOf(PENT), t + 0.12 + i * rnd(0.07, 0.14), 1.1, 0.05, rpan(0.8));
      },
      pop: function (t, p) {
        noise({ type: 'highpass', f: 1600, t: t, dur: 0.06, g: 0.55, a: 0.001, pan: rpan(0.4) });
        noise({ type: 'bandpass', f: 3200 * p, t: t, dur: 0.03, g: 0.3, a: 0.001, q: 1.2 });
        osc({ f: 260 * p, f2: 70 * p, t: t, dur: 0.14, g: 0.5, a: 0.002 });
        celesta(pickOf(PENT), t + 0.025, 0.9, 0.09, rpan(0.6));
        celesta(pickOf(PENT) - 12, t + 0.06, 0.7, 0.05, rpan(0.6));
      },
      chime: function (t) {
        celesta(81, t, 1.4, 0.16, -0.2);
        celesta(88, t + 0.13, 1.8, 0.16, 0.2);
        bell(hz(93), t + 0.26, 1.6, 0.08, 0.7);
        pad([57, 64, 69], t, 1.8, 0.04);
        sleigh(t + 0.26, 0.07, 0);
      }
    };

    // ===== Fanfare: Blech, Pauke, Becken =====
    ST.orchester = {
      fanfare: function (t) {
        var i, c = t + 0.72;
        timpani(t, 0.55, 98); timpani(t + 0.22, 0.45, 98); timpani(t + 0.44, 0.5, 110);
        chord([60, 64, 67, 72], t, 0.2, 0.06);
        chord([60, 64, 67, 72], t + 0.22, 0.2, 0.06);
        chord([65, 69, 72, 77], t + 0.44, 0.2, 0.06);
        chord([48, 55, 60, 64, 67, 72, 76], c, 2.0, 0.055);
        for (i = 0; i < 8; i++) timpani(c + i * 0.07, 0.15 + i * 0.04, 98);
        timpani(c + 0.56, 0.7, 98);
        noise({ type: 'highpass', f: 6000, t: c, dur: 2.2, g: 0.1, a: 0.5, send: 0.4 });
        [84, 88, 91, 96].forEach(function (m, k) { celesta(m, c + 0.1 + k * 0.06, 2, 0.06, (k - 1.5) * 0.4); });
      },
      bang: function (t, sc) {
        var g = 0.6 * Math.min(1.3, sc), p = rpan(0.4);
        timpani(t, g, 80);
        osc({ f: 70, f2: 28, t: t, dur: 0.7, g: g * 0.8, a: 0.003, send: 0.35 });
        noise({ type: 'lowpass', f: 2400, f2: 250, t: t, dur: 0.6, g: g * 0.7, send: 0.5, pan: p });
        noise({ type: 'highpass', f: 5500, t: t + 0.02, dur: 1.3, g: 0.15, a: 0.004, send: 0.4, pan: -p });
        noise({ type: 'bandpass', f: 9000, t: t + 0.02, dur: 0.9, g: 0.06, a: 0.004, q: 2, send: 0.4 });
        chord([55, 62, 67], t + 0.04, 0.4, 0.03);
        crackle(t + 0.2, 0.7, 6, 0.14);
      },
      pop: function (t, p) {
        noise({ type: 'bandpass', f: 1800 * p, t: t, dur: 0.09, g: 0.55, a: 0.001, q: 0.5, pan: rpan(0.4) });
        noise({ type: 'highpass', f: 6000, t: t, dur: 0.04, g: 0.2, a: 0.001 });
        osc({ type: 'triangle', f: 230 * p, f2: 110 * p, t: t, dur: 0.12, g: 0.45, a: 0.002, send: 0.2 });
        osc({ f: 1100 * p, t: t, dur: 0.05, g: 0.15, a: 0.001 });
        timpani(t + 0.01, 0.1, 160 * p);
      },
      chime: function (t) {
        horn(67, t, 0.25, 0.07); horn(55, t, 0.25, 0.05);
        chord([60, 64, 72, 76], t + 0.2, 0.9, 0.05);
        celesta(84, t + 0.22, 1.4, 0.08, 0.3);
        timpani(t + 0.2, 0.25, 98);
      }
    };

    // ===== Magisch: Harfe, Glitzer, Schimmern =====
    ST.magisch = {
      fanfare: function (t) {
        var sc = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96], i, c = t + 0.95;
        for (i = 0; i < sc.length; i++) harp(sc[i], t + i * 0.055, 1.6, 0.16, -0.7 + i * 0.093);
        noise({ type: 'bandpass', f: 500, f2: 6000, t: t, dur: 0.9, g: 0.1, a: 0.3, q: 1.2, send: 0.6 });
        [72, 79, 84, 88, 91].forEach(function (m, k) { celesta(m, c + k * 0.03, 3, 0.1, (k - 2) * 0.35); });
        pad([60, 67, 76, 79], c - 0.2, 3.4, 0.06);
        for (i = 0; i < 12; i++) celesta(PENT[PENT.length - 1 - (i % PENT.length)], c + 0.2 + i * 0.075, 1.0, 0.05, rpan(0.8));
      },
      bang: function (t, sc) {
        var g = 0.4 * Math.min(1.3, sc), i;
        osc({ f: 110, f2: 40, t: t, dur: 0.45, g: g, a: 0.004, send: 0.5 });
        noise({ type: 'bandpass', f: 800, f2: 5000, t: t, dur: 0.4, g: g * 0.5, q: 0.9, send: 0.6, pan: rpan(0.5) });
        for (i = 0; i < 5; i++) harp(PENT[PENT.length - 1 - ((Math.random() * 6) | 0)], t + 0.04 + i * rnd(0.05, 0.1), 1.0, 0.09, rpan(0.8));
        bell(hz(pickOf(PENT) + 12), t + 0.1, 1.0, 0.05, 0.8);
        crackle(t + 0.1, 1, 7, 0.12);
      },
      pop: function (t, p) {
        osc({ f: 380 * p, f2: 1500 * p, t: t, dur: 0.09, g: 0.45, a: 0.002, pan: rpan(0.3) });
        noise({ type: 'highpass', f: 3000, t: t + 0.05, dur: 0.05, g: 0.3, a: 0.001 });
        var s = (Math.random() * 4) | 0;
        for (var i = 0; i < 3; i++) harp(PENT[s + i * 2 > 10 ? 10 : s + i * 2] + 12, t + 0.05 + i * 0.06, 0.8, 0.1, rpan(0.7));
      },
      chime: function (t) {
        [81, 88, 93, 100].forEach(function (m, k) { harp(m, t + k * 0.09, 1.4, 0.16, -0.4 + k * 0.27); });
        celesta(105, t + 0.3, 1.6, 0.06, 0.4);
        pad([69, 76, 81], t, 2, 0.04);
      }
    };

    // ===== Arcade: Chiptune =====
    ST.arcade = {
      fanfare: function (t) {
        var mel = [[72, 0], [76, 0.08], [79, 0.16], [84, 0.24], [79, 0.32], [84, 0.4], [88, 0.48]], i;
        mel.forEach(function (x, k) { chip(x[0], t + x[1], k === mel.length - 1 ? 0.9 : 0.075, 0.1, -0.3 + k * 0.1); });
        osc({ type: 'triangle', f: hz(48), t: t, dur: 0.5, g: 0.2, a: 0.005 });
        osc({ type: 'triangle', f: hz(55), t: t + 0.48, dur: 1.0, g: 0.2, a: 0.005 });
        for (i = 0; i < 8; i++) noise({ type: 'highpass', f: 7000, t: t + i * 0.08, dur: 0.03, g: 0.08, a: 0.001, pan: i % 2 ? 0.4 : -0.4 });
        chip(96, t + 0.56, 0.5, 0.05, 0.5);
      },
      bang: function (t, sc) {
        var g = 0.4 * Math.min(1.3, sc), p = rpan(0.5), i;
        osc({ type: 'square', f: 700, f2: 40, t: t, dur: 0.5, g: g * 0.45, a: 0.002, cut: 3000, pan: p });
        osc({ type: 'triangle', f: 90, f2: 28, t: t, dur: 0.5, g: g * 0.8, a: 0.002 });
        noise({ type: 'lowpass', f: 5000, f2: 150, t: t, dur: 0.65, g: g, send: 0.1, pan: -p });
        for (i = 0; i < 4; i++) osc({ type: 'square', f: hz(pickOf(PENT)), t: t + 0.1 + i * 0.06, dur: 0.07, g: 0.06, a: 0.003, pan: rpan(0.7) });
      },
      pop: function (t, p) {
        osc({ type: 'square', f: 1800 * p, f2: 300 * p, t: t, dur: 0.08, g: 0.2, a: 0.001, pan: rpan(0.4) });
        osc({ type: 'square', f: 600 * p, f2: 2400 * p, t: t + 0.07, dur: 0.07, g: 0.14, a: 0.001 });
        noise({ type: 'highpass', f: 2500, t: t, dur: 0.06, g: 0.3, a: 0.001 });
      },
      chime: function (t) { chip(83, t, 0.07, 0.12, 0); chip(88, t + 0.07, 0.4, 0.12, 0); }
    };

    // ================= Weihnachts-Jingles (stilunabhängig) =================
    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    function vel() { return rnd(0.88, 1.1); }

    // Celesta: Grundton + Oktaven mit Anschlagsklick, leicht verstimmt und im Stereobild verteilt
    function celesta(m, t, dur, g, pan) {
      var f = hz(m), det = rnd(-4, 4), v = g * vel();
      osc({ f: f, t: t, dur: dur, g: v, a: 0.003, send: 0.5, pan: pan, det: det });
      osc({ f: f * 2, t: t, dur: dur * 0.55, g: v * 0.32, a: 0.002, send: 0.5, pan: pan, det: det });
      osc({ f: f * 4.01, t: t, dur: dur * 0.22, g: v * 0.14, a: 0.001, send: 0.5, pan: pan });
      noise({ type: 'bandpass', f: Math.min(9000, f * 4), t: t, dur: 0.02, g: v * 0.25, a: 0.001, q: 2, pan: pan, send: 0.3 });
    }
    // Spieluhr: dünne Metallzunge, kurze Teiltöne
    function musicBox(m, t, dur, g, pan) {
      var f = hz(m), v = g * vel();
      osc({ f: f, t: t, dur: dur, g: v, a: 0.002, send: 0.55, pan: pan });
      osc({ f: f * 2.76, t: t, dur: dur * 0.3, g: v * 0.2, a: 0.001, send: 0.55, pan: pan });
      osc({ f: f * 5.4, t: t, dur: dur * 0.12, g: v * 0.08, a: 0.001, send: 0.55, pan: pan });
    }
    // Schlittenglöckchen: mehrere hell klingelnde Schellen, leicht versetzt
    function sleigh(t, g, pan) {
      var fs = [4300, 5600, 7200, 9000];
      for (var i = 0; i < fs.length; i++) {
        var tt = t + i * 0.011 + rnd(0, 0.006);
        noise({ type: 'bandpass', f: fs[i] * rnd(0.97, 1.03), t: tt, dur: 0.09 + i * 0.015, g: g * 0.7, a: 0.001, q: 9, pan: pan, send: 0.3 });
        osc({ f: rnd(5200, 7800), t: tt, dur: 0.22, g: g * 0.12, a: 0.001, pan: pan, send: 0.4 });
      }
    }
    function pizz(m, t, g) { osc({ type: 'triangle', f: hz(m), t: t, dur: 0.4, g: g, a: 0.004, cut: 900, cut2: 200, send: 0.2 }); }
    function pad(ms, t, dur, g) {
      ms.forEach(function (m, i) {
        osc({ f: hz(m), t: t, dur: dur, g: g, a: dur * 0.35, send: 0.7, pan: (i % 2 ? 0.3 : -0.3) });
        osc({ type: 'triangle', f: hz(m), t: t, dur: dur, g: g * 0.5, a: dur * 0.35, det: 7, send: 0.7 });
      });
    }
    function horn(m, t, dur, g) {
      var f = hz(m);
      osc({ type: 'sawtooth', f: f, t: t, dur: dur, g: g, a: 0.05, cut: 500, cut2: 2200, q: 1.1, det: -5, send: 0.35 });
      osc({ type: 'sawtooth', f: f, t: t, dur: dur, g: g, a: 0.05, cut: 500, cut2: 2200, q: 1.1, det: 6, send: 0.35 });
    }

    var JING = {};

    // Jingle Bells (Refrain-Anfang): Glockenspiel, Zupfbass, Akkorde und durchlaufende Schlittenglöckchen
    JING.schlitten = function (t) {
      var b = 0.24, i;
      var mel = [[76, 0, 1], [76, 1, 1], [76, 2, 2], [76, 4, 1], [76, 5, 1], [76, 6, 2], [76, 8, 1], [79, 9, 1], [72, 10, 1.5], [74, 11.5, 0.5], [76, 12, 4]];
      mel.forEach(function (x) {
        celesta(x[0], t + x[1] * b, x[2] * b + 0.9, 0.2, 0.15);
        celesta(x[0] - 12, t + x[1] * b, x[2] * b + 0.5, 0.07, -0.15);
      });
      [[0, 48], [2, 55], [4, 48], [6, 55], [8, 43], [10, 50], [12, 48], [14, 55]].forEach(function (x) { pizz(x[1], t + x[0] * b, 0.22); });
      pad([60, 64, 67], t, 4 * b, 0.05); pad([59, 62, 67], t + 8 * b, 4 * b, 0.05); pad([60, 64, 67, 72], t + 12 * b, 4.5 * b, 0.055);
      for (i = 0; i < 32; i++) sleigh(t + i * b / 2, i % 2 === 0 ? 0.11 : 0.06, i % 4 < 2 ? -0.4 : 0.4);
      sleigh(t + 16 * b, 0.12, 0);
    };

    // Stille Nacht: Spieluhr mit gebrochenem Begleitakkord und weichem Hall
    JING.spieluhr = function (t) {
      var e = 0.22;
      var mel = [[67, 0, 1.5], [69, 1.5, 0.5], [67, 2, 1], [64, 3, 3], [67, 6, 1.5], [69, 7.5, 0.5], [67, 8, 1], [64, 9, 3],
        [74, 12, 2], [74, 14, 1], [71, 15, 3], [72, 18, 2], [72, 20, 1], [67, 21, 3]];
      mel.forEach(function (x) { musicBox(x[0], t + x[1] * e, x[2] * e + 1.4, 0.2, 0.1); });
      var arp = { c: [48, 52, 55, 52, 55, 52], g: [43, 47, 50, 47, 50, 47] };
      ['c', 'c', 'g', 'c'].forEach(function (k, bar) {
        arp[k].forEach(function (m, j) { musicBox(m, t + (bar * 6 + j) * e, 1.0, 0.07, -0.3); });
      });
      pad([48, 55, 64], t, 12 * e, 0.05); pad([43, 50, 59], t + 12 * e, 6 * e, 0.045); pad([48, 55, 64], t + 18 * e, 8 * e, 0.05);
      [72, 76, 79, 84].forEach(function (m, i) { musicBox(m, t + 24 * e + i * 0.13, 2.6, 0.14, i % 2 ? 0.4 : -0.4); });
    };

    // We Wish You a Merry Christmas: festliche Blechbläser, Pauke und Glöckchen
    JING.festlich = function (t) {
      var b = 0.25, i;
      var mel = [[67, 0, 1], [72, 1, 1], [72, 2, 0.5], [74, 2.5, 0.5], [72, 3, 0.5], [71, 3.5, 0.5], [69, 4, 1], [69, 5, 1], [69, 6, 1],
        [74, 7, 1], [74, 8, 0.5], [76, 8.5, 0.5], [74, 9, 0.5], [72, 9.5, 0.5], [71, 10, 1], [67, 11, 1], [72, 12, 3]];
      mel.forEach(function (x) {
        horn(x[0], t + x[1] * b, x[2] * b * 0.95 + 0.1, 0.07);
        horn(x[0] - 12, t + x[1] * b, x[2] * b * 0.95 + 0.1, 0.035);
      });
      [0, 1, 4, 7, 10, 12].forEach(function (x) { timpani(t + x * b, x === 12 ? 0.5 : 0.28, x === 12 ? 130 : 98); });
      for (i = 0; i < 15; i++) sleigh(t + i * b, 0.07, i % 2 ? 0.4 : -0.4);
      [72, 76, 79, 84].forEach(function (m, k) { celesta(m + 12, t + 12 * b + k * 0.07, 2.2, 0.1, k % 2 ? 0.5 : -0.5); });
      pad([48, 55, 60, 64], t + 12 * b, 3, 0.06);
    };

    // Glitzerschnee: aufsteigender Funkelklang, Cmaj9-Akkord, Schimmern und Nachglitzern
    JING.glitzer = function (t) {
      var up = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96], i;
      up.forEach(function (m, k) { celesta(m, t + k * 0.075, 1.3, 0.15, -0.6 + k * 0.12); });
      var c = t + 0.95;
      [72, 76, 79, 83, 86].forEach(function (m, k) { celesta(m, c + k * 0.03, 2.8, 0.13, (k - 2) * 0.3); });
      pad([48, 60, 64, 67, 71], c - 0.2, 3.4, 0.07);
      for (i = 0; i < 7; i++) sleigh(c + i * 0.09, 0.08 - i * 0.008, i % 2 ? 0.5 : -0.5);
      var pent = [84, 86, 88, 91, 93, 96], tw = c + 0.4;
      for (i = 0; i < 12; i++) { tw += rnd(0.12, 0.26); celesta(pickOf(pent), tw, 1.0, 0.06, rnd(-0.8, 0.8)); }
    };

    var lastPop = 0, jingleUntil = 0;
    // Hörbare Dauer der Jingles in Sekunden (inkl. Ausklang)
    var JING_LEN = { schlitten: 4.8, spieluhr: 8, festlich: 6, glitzer: 5.2 };
    return {
      styles: STYLES,
      play: function (style, name, arg) {
        if (name === 'jingle') {
          // Läuft noch ein Jingle, wird nicht neu gestartet (arg === true erzwingt den Start, z. B. Vorschau)
          if (arg !== true && ctx.currentTime < jingleUntil) return;
          var key = JING[style] ? style : 'schlitten';
          jingleUntil = ctx.currentTime + (JING_LEN[key] || 6);
          JING[key](ctx.currentTime + 0.03);
          return;
        }
        var s = ST[style] || ST.glamour, fn = s[name];
        if (!fn) return;
        var t = ctx.currentTime + 0.02;
        if (name === 'pop') {
          // Beim Ballon-Platzen leicht variierte Tonhöhe, kurze Sperre gegen Überlagerung
          if (t - lastPop < 0.03) return;
          lastPop = t;
          fn(t, arg || rnd(0.8, 1.35));
        } else fn(t, arg || 1);
      }
    };
  }

  root.CCSound = { create: create, styles: STYLES, jingles: [
    { id: 'schlitten', label: '🛷 Schlittenfahrt (Jingle Bells)' },
    { id: 'spieluhr', label: '🎼 Spieluhr (Stille Nacht)' },
    { id: 'festlich', label: '🎺 Festlich (We Wish You a Merry Christmas)' },
    { id: 'glitzer', label: '❄️ Glitzerschnee (Zauberklang)' }
  ] };
})(window);
