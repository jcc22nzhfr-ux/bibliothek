/* Project Zombie Apocalypse - Rendering (Canvas 2D): das animierte Projektbüro */
var PZA = PZA || {};
(function (P) {
  'use strict';
  var W = 960, H = 330;
  var cv, ctx, running = false, reduced = false, last = 0, t = 0, dpr = 1;
  var st = { zombie: 10, energy: 100, progress: 0, week: 1, weeks: 20, mode: 'play' };
  var bubble = { text: '', who: 0, until: 0, next: 4 };
  var confetti = [];
  var ZSAY = ['Hirrrn …', 'Status-bericht …', 'Agiiile …', 'Meeting?', 'Budget … Budget …', 'Kaffeeee …'];
  var HSAY = ['Kaffee?', 'Noch ein Meeting?', 'Das war so nicht geplant.', 'Ich bin im Call!', 'Ist das im Scope?', 'Bitte nicht beißen.'];

  function lerp(a, b, k) { return a + (b - a) * k; }
  function mix(c1, c2, k) { return [lerp(c1[0], c2[0], k), lerp(c1[1], c2[1], k), lerp(c1[2], c2[2], k)]; }
  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function ramp(stops, z) {
    for (var i = 0; i < stops.length - 1; i++) {
      if (z <= stops[i + 1][0]) { return mix(stops[i][1], stops[i + 1][1], (z - stops[i][0]) / (stops[i + 1][0] - stops[i][0])); }
    }
    return stops[stops.length - 1][1];
  }
  function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

  var WALL = [[0, [150, 205, 190]], [40, [196, 190, 128]], [70, [124, 86, 100]], [100, [66, 24, 40]]];
  var FLOOR = [[0, [112, 92, 82]], [50, [84, 66, 62]], [100, [40, 28, 34]]];
  var HAIR = ['#4b2e1f', '#222222', '#b5651d', '#7a3b2e', '#d9b34c', '#3a3a5a'];
  var SHIRT = ['#4a90d9', '#e07a3f', '#7b5fc7', '#d94a6a', '#3aa88a', '#c9a227'];
  /* Ab welchem Zombie-Level wird Figur i zum Zombie */
  var TURN = [82, 66, 52, 38, 28, 18];

  function isZombie(i) { return st.zombie > TURN[i]; }

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* Comic-Figur. (x,y) = Fußpunkt der Körpermitte, s = Skalierung */
  function person(i, x, y, s, zombie, ph, walking) {
    var bob = reduced ? 0 : Math.sin(t * (zombie ? 2.2 : 3) + ph) * (zombie ? 2.5 : 1.5);
    var sway = (zombie && !reduced) ? Math.sin(t * 1.6 + ph) * 0.08 : 0;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s, s);
    ctx.rotate(sway);
    var skin = zombie ? '#8fcf6b' : '#f2c9a0', shirt = zombie ? '#6b7a5e' : SHIRT[i % 6];
    ctx.lineWidth = 3; ctx.strokeStyle = '#1a1a1a'; ctx.lineJoin = 'round';
    /* Beine */
    if (walking) {
      var sw = reduced ? 0 : Math.sin(t * 5 + ph) * 5;
      ctx.fillStyle = '#34405a';
      rrect(-12 + sw, -2, 11, 26, 4); ctx.fill(); ctx.stroke();
      rrect(2 - sw, -2, 11, 26, 4); ctx.fill(); ctx.stroke();
    }
    /* Körper */
    ctx.fillStyle = shirt;
    rrect(-17, -48, 34, 50, 9); ctx.fill(); ctx.stroke();
    if (zombie) { /* Risse im Hemd */
      ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(-4, -14); ctx.lineTo(-11, -8); ctx.stroke();
    } else { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-5, -48); ctx.lineTo(0, -38); ctx.lineTo(5, -48); ctx.closePath(); ctx.fill(); }
    /* Arme */
    ctx.fillStyle = skin;
    if (zombie) {
      var aw = reduced ? 0 : Math.sin(t * 2 + ph) * 4;
      rrect(14, -42 + aw, 26, 9, 4); ctx.fill(); ctx.stroke();
      rrect(14, -30 - aw, 24, 9, 4); ctx.fill(); ctx.stroke();
    } else {
      var ty = reduced ? 0 : Math.sin(t * 9 + ph) * 2;
      rrect(-22, -40, 9, 26, 4); ctx.fill(); ctx.stroke();
      rrect(13, -40 + ty, 9, 26, 4); ctx.fill(); ctx.stroke();
    }
    /* Kopf */
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -64, 20, 0, 6.2832); ctx.fill(); ctx.stroke();
    if (zombie) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-8, -66, 6.5, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(8, -64, 4.8, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(-6.5, -65, 2.4, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(7, -63.5, 1.8, 0, 6.2832); ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-9, -53); ctx.lineTo(-4, -56); ctx.lineTo(0, -52); ctx.lineTo(5, -56); ctx.lineTo(9, -53); ctx.stroke();
      ctx.strokeStyle = '#3a6a26'; ctx.beginPath(); ctx.moveTo(-2, -83); ctx.lineTo(6, -77); ctx.stroke();
    } else {
      ctx.fillStyle = HAIR[i % 6];
      ctx.beginPath(); ctx.arc(0, -68, 20, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(-7, -63, 2.4, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(7, -63, 2.4, 0, 6.2832); ctx.fill();
      ctx.lineWidth = 2.5; ctx.beginPath();
      if (st.energy < 30) { ctx.arc(0, -50, 5, Math.PI * 1.15, Math.PI * 1.85); } else { ctx.arc(0, -55, 6, 0.2, Math.PI - 0.2); }
      ctx.stroke();
    }
    ctx.restore();
  }

  function desk(x, y, i, z) {
    var zom = isZombie(i);
    /* Stuhl */
    ctx.fillStyle = '#2f3b4a'; rrect(x - 30, y - 70, 60, 70, 10); ctx.fill();
    person(i, x, y - 4, 1.05, zom, i * 1.7, false);
    /* Tisch */
    ctx.lineWidth = 3; ctx.strokeStyle = '#1a1a1a';
    ctx.fillStyle = '#a87a4f'; rrect(x - 70, y - 22, 140, 20, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7f5a38'; ctx.fillRect(x - 64, y - 2, 10, 38); ctx.fillRect(x + 54, y - 2, 10, 38);
    /* Monitor */
    var flick = !reduced && z > 30 && hash(Math.floor(t * 8) + i * 7) < (z - 30) / 200;
    var screenCol = z >= 61 ? (flick ? '#ffffff' : '#ff4d5e') : (flick ? '#222' : (z >= 31 ? '#ffd24a' : '#6fd3ff'));
    ctx.fillStyle = '#2b2b33'; rrect(x - 26, y - 70, 52, 38, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = screenCol; ctx.fillRect(x - 22, y - 66, 44, 28);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    if (z >= 61) { ctx.font = 'bold 13px Trebuchet MS, Arial'; ctx.textAlign = 'center'; ctx.fillStyle = '#220'; ctx.fillText('ERROR', x, y - 47); }
    else { ctx.fillRect(x - 18, y - 60, 20, 3); ctx.fillRect(x - 18, y - 53, 30, 3); ctx.fillRect(x - 18, y - 46, 24, 3); }
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(x - 5, y - 32, 10, 10);
    /* Aktenstapel */
    var n = Math.floor(z / 14);
    for (var k = 0; k < n && k < 6; k++) {
      ctx.fillStyle = k % 2 ? '#f4efe0' : '#e9e2c9';
      ctx.fillRect(x + 36 - (k % 2) * 3, y - 28 - k * 6, 30, 6); ctx.strokeRect(x + 36 - (k % 2) * 3, y - 28 - k * 6, 30, 6);
    }
    /* Kaffeetasse */
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 62, y - 34, 11, 12); ctx.strokeRect(x - 62, y - 34, 11, 12);
  }

  var token = 0;
  function loop(my) {
    return function frame(ts) {
      if (!running || my !== token) { return; }
      if (ts - last >= 42) { /* ca. 24 Bilder pro Sekunde */
        t += Math.min(0.1, (ts - last) / 1000);
        last = ts;
        draw();
      }
      if (!reduced) { window.requestAnimationFrame(frame); }
    };
  }

  function draw() {
    var z = st.zombie, k = z / 100;
    ctx.setTransform(dpr * cv.width / (W * dpr), 0, 0, dpr * cv.height / (H * dpr), 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 3; ctx.strokeStyle = '#1a1a1a'; ctx.lineJoin = 'round';
    /* Wand und Boden */
    ctx.fillStyle = rgb(ramp(WALL, z)); ctx.fillRect(0, 0, W, 225);
    ctx.fillStyle = rgb(ramp(FLOOR, z)); ctx.fillRect(0, 225, W, H - 225);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 222, W, 5);
    /* Fenster mit Himmel */
    var sky = ctx.createLinearGradient(0, 30, 0, 130);
    sky.addColorStop(0, rgb(ramp([[0, [120, 200, 255]], [50, [235, 170, 110]], [100, [120, 20, 40]]], z)));
    sky.addColorStop(1, rgb(ramp([[0, [210, 240, 255]], [50, [250, 210, 140]], [100, [60, 10, 30]]], z)));
    ctx.fillStyle = sky; ctx.fillRect(40, 30, 150, 100);
    ctx.save(); ctx.beginPath(); ctx.rect(40, 30, 150, 100); ctx.clip();
    if (z > 60) { ctx.beginPath(); ctx.arc(150, 62, 16, 0, 6.2832); ctx.fillStyle = '#f2e6b0'; ctx.fill(); }
    else {
      var cx0 = 40 + (reduced ? 40 : (t * 6) % 190);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(cx0, 60, 14, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(cx0 + 16, 56, 18, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#1a1a1a'; ctx.strokeRect(40, 30, 150, 100); ctx.beginPath(); ctx.moveTo(115, 30); ctx.lineTo(115, 130); ctx.moveTo(40, 80); ctx.lineTo(190, 80); ctx.stroke();
    /* Projektplan-Tafel mit Fortschritt */
    ctx.fillStyle = '#f5f1e4'; rrect(690, 28, 230, 104, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a1a1a'; ctx.font = 'bold 12px Trebuchet MS, Arial'; ctx.textAlign = 'left';
    ctx.fillText('PROJEKTPLAN  Woche ' + st.week + '/' + st.weeks, 700, 46);
    for (var b = 0; b < 3; b++) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(700, 56 + b * 16, 210, 9);
      ctx.fillStyle = ['#4aa3df', '#7bc96f', '#e8a23b'][b];
      ctx.fillRect(700, 56 + b * 16, Math.max(2, 210 * Math.min(100, st.progress) / 100 * (1 - b * 0.12)), 9);
    }
    ctx.fillStyle = '#1a1a1a'; ctx.fillText(st.progress + ' % fertig', 700, 120);
    if (z > 55) { ctx.save(); ctx.translate(868, 100); ctx.rotate(-0.25); ctx.font = 'bold 20px Impact, Arial Black, sans-serif'; ctx.fillStyle = 'rgba(210,40,50,0.85)'; ctx.fillText('?!', 0, 0); ctx.restore(); }
    /* Uhr */
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(330, 60, 24, 0, 6.2832); ctx.fill(); ctx.stroke();
    var ang = reduced ? 1 : t * (z > 60 ? 3 : 0.4);
    ctx.beginPath(); ctx.moveTo(330, 60); ctx.lineTo(330 + Math.sin(ang) * 17, 60 - Math.cos(ang) * 17); ctx.moveTo(330, 60); ctx.lineTo(330 + Math.sin(ang / 12) * 11, 60 - Math.cos(ang / 12) * 11); ctx.stroke();
    /* Warnschild */
    if (z > 20) { ctx.fillStyle = '#f5c518'; ctx.beginPath(); ctx.moveTo(500, 40); ctx.lineTo(530, 90); ctx.lineTo(470, 90); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1a1a1a'; ctx.font = 'bold 26px Trebuchet MS, Arial'; ctx.textAlign = 'center'; ctx.fillText('!', 500, 84); }
    /* Deckenlampen */
    for (var l = 0; l < 4; l++) {
      var on = !(z > 35 && !reduced && hash(Math.floor(t * 6) + l * 13) < (z - 35) / 130);
      ctx.fillStyle = on ? 'rgba(255,248,200,0.95)' : 'rgba(60,60,60,0.9)';
      ctx.fillRect(110 + l * 230, 0, 80, 9);
    }
    /* Arbeitsplätze */
    ctx.strokeStyle = '#1a1a1a';
    for (var d = 0; d < 4; d++) { desk(150 + d * 205, 236, d, z); }
    /* laufende Figuren */
    for (var wk = 4; wk < 6; wk++) {
      var zom = isZombie(wk), speed = zom ? 14 : 30, range = 700, off = wk * 130;
      var pos = reduced ? off + 60 : ((t * speed + off) % (range * 2));
      var xx = pos < range ? pos : range * 2 - pos;
      person(wk, 130 + xx, 306, 0.95, zom, wk * 2.1, true);
    }
    /* Schleichende Zombies im Vordergrund */
    var crowd = Math.max(0, Math.min(7, Math.floor((z - 40) / 9)));
    for (var c = 0; c < crowd; c++) {
      var cx = 60 + hash(c * 3.3) * 840 + (reduced ? 0 : Math.sin(t * 0.8 + c) * 12);
      person(c + 1, cx, 345, 1.1 + hash(c) * 0.25, true, c * 1.3, false);
    }
    /* Schleim */
    if (z >= 81) { ctx.fillStyle = 'rgba(110,200,70,0.55)'; for (var m = 0; m < 6; m++) { ctx.beginPath(); ctx.ellipse(60 + hash(m) * 840, 250 + hash(m + 9) * 70, 26 + hash(m + 3) * 20, 7, 0, 0, 6.2832); ctx.fill(); } }
    /* Sprechblase */
    if (!reduced && t > bubble.next) {
      bubble.who = Math.floor(hash(Math.floor(t)) * 4); bubble.until = t + 3.2; bubble.next = t + 6 + hash(Math.floor(t) + 5) * 5;
      var zz = isZombie(bubble.who); var arr = zz ? ZSAY : HSAY;
      bubble.text = arr[Math.floor(hash(Math.floor(t) + 2) * arr.length)];
    }
    if (bubble.text && t < bubble.until && !reduced) {
      var bx = 150 + bubble.who * 205, by = 100;
      ctx.font = 'bold 13px Trebuchet MS, Arial'; ctx.textAlign = 'center';
      var tw = ctx.measureText(bubble.text).width + 18;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1a1a1a'; rrect(bx - tw / 2, by - 24, tw, 26, 10); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - 5, by + 1); ctx.lineTo(bx, by + 10); ctx.lineTo(bx + 5, by + 1); ctx.fill();
      ctx.fillStyle = '#1a1a1a'; ctx.fillText(bubble.text, bx, by - 6);
    }
    /* Stimmung: Abdunklung, Alarmlicht, Vignette */
    ctx.fillStyle = 'rgba(10,0,20,' + (k * 0.38).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
    if (z >= 61) {
      var pulse = reduced ? 0.12 : 0.1 + 0.1 * Math.sin(t * 4);
      ctx.fillStyle = 'rgba(255,30,50,' + pulse.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      var ax = 480 + (reduced ? 0 : Math.sin(t * 3) * 380);
      ctx.fillStyle = 'rgba(255,60,60,0.9)'; ctx.beginPath(); ctx.arc(ax, 10, 8, 0, 6.2832); ctx.fill();
    }
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.15 + k * 0.45).toFixed(3) + ')');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    /* Endeffekte */
    if (st.mode === 'win') { drawConfetti(); }
    if (st.mode === 'lose') {
      ctx.fillStyle = 'rgba(120,0,10,0.35)'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.06);
      ctx.font = 'bold 64px Impact, Arial Black, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#000';
      ctx.strokeText('GAME OVER', 0, 20); ctx.fillStyle = '#ff4d5e'; ctx.fillText('GAME OVER', 0, 20); ctx.restore();
    }
  }

  function drawConfetti() {
    if (!confetti.length) {
      for (var i = 0; i < 90; i++) { confetti.push({ x: Math.random() * W, y: -Math.random() * H, v: 40 + Math.random() * 90, c: ['#ffd24a', '#7fe34a', '#4aa3df', '#ff5d8f', '#fff'][i % 5], r: Math.random() * 6 }); }
    }
    confetti.forEach(function (p) {
      if (!reduced) { p.y += p.v * 0.045; p.x += Math.sin(p.y / 20 + p.r) * 0.8; if (p.y > H) { p.y = -10; } }
      else { p.y = (p.r * 50) % H; }
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 7, 4);
    });
    ctx.save(); ctx.translate(W / 2, 70); ctx.font = 'bold 54px Impact, Arial Black, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#1a1a1a';
    ctx.strokeText('PROJEKT GERETTET!', 0, 0); ctx.fillStyle = '#7fe34a'; ctx.fillText('PROJEKT GERETTET!', 0, 0); ctx.restore();
  }

  function resize() {
    if (!cv) { return; }
    var rect = cv.getBoundingClientRect(), w = Math.max(240, rect.width || 480);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.round(w * dpr), ph = Math.round(w * dpr * H / W);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    if (running && reduced) { draw(); }
  }

  P.Scene = {
    init: function (canvas) {
      cv = canvas; ctx = cv.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) { running = false; } else if (cv) { P.Scene.start(); }
      });
    },
    set: function (stats, week, weeks, mode) {
      st.zombie = stats.zombie; st.energy = stats.energy; st.progress = stats.progress;
      st.week = week; st.weeks = weeks; st.mode = mode || 'play';
      if (st.mode !== 'win') { confetti = []; }
      if (reduced && running) { draw(); }
    },
    setReduced: function (v) {
      reduced = !!v;
      if (running) { this.start(); }
    },
    start: function () {
      if (!cv) { return; }
      resize();
      running = true;
      token++;
      if (reduced) { draw(); } else { last = 0; window.requestAnimationFrame(loop(token)); }
    },
    stop: function () { running = false; },
    resize: resize
  };
})(PZA);
