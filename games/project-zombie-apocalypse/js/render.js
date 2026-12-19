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
  /* fx (optional, nur Hauptmenü): up = Arme hoch, mood 0 erschrocken / 1 genervt, look = Aufblicken 0..1,
     tilt = Kopfneigung, sq = Stauchung beim Aufprall */
  function person(i, x, y, s, zombie, ph, walking, fx) {
    var up = !!(fx && fx.up), look = fx ? (fx.look || 0) : 0;
    var bob = (reduced || up) ? 0 : Math.sin(t * (zombie ? 2.2 : 3) + ph) * (zombie ? 2.5 : 1.5);
    var sway = (zombie && !reduced && !up) ? Math.sin(t * 1.6 + ph) * 0.08 : 0;
    ctx.save();
    ctx.translate(x, y + bob);
    if (fx && fx.sq) { ctx.scale(s * (1 + fx.sq * 0.6), s * (1 - fx.sq)); } else { ctx.scale(s, s); }
    ctx.rotate(sway);
    var skin = zombie ? '#8fcf6b' : '#f2c9a0', shirt = zombie ? '#6b7a5e' : SHIRT[i % 6];
    ctx.lineWidth = 3; ctx.strokeStyle = '#1a1a1a'; ctx.lineJoin = 'round';
    /* Beine */
    if (walking && up) { /* Beine baumeln in der Luft */
      var dg = reduced ? 0 : Math.sin(t * 7 + ph) * 0.28;
      ctx.fillStyle = '#34405a';
      ctx.save(); ctx.translate(-6.5, -2); ctx.rotate(dg); rrect(-5.5, 0, 11, 26, 4); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(7.5, -2); ctx.rotate(-dg * 0.8); rrect(-5.5, 0, 11, 26, 4); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (walking) {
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
    if (up) { /* Arme schießen nach oben */
      var wave = reduced ? 0 : Math.sin(t * 10 + ph) * 0.1;
      ctx.save(); ctx.translate(-17, -40); ctx.rotate(-0.3 + wave); rrect(-5, -46, 10, 48, 4); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(17, -40); ctx.rotate(0.3 - wave); rrect(-5, -46, 10, 48, 4); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (zombie) {
      var aw = reduced ? 0 : Math.sin(t * 2 + ph) * 4;
      rrect(14, -42 + aw, 26, 9, 4); ctx.fill(); ctx.stroke();
      rrect(14, -30 - aw, 24, 9, 4); ctx.fill(); ctx.stroke();
    } else {
      var ty = reduced ? 0 : Math.sin(t * 9 + ph) * 2;
      rrect(-22, -40, 9, 26, 4); ctx.fill(); ctx.stroke();
      rrect(13, -40 + ty, 9, 26, 4); ctx.fill(); ctx.stroke();
    }
    /* Kopf */
    var wide = up || look > 0.05, mood = fx ? (fx.mood || 0) : 0, dir = (fx && fx.tilt < 0) ? -1 : 1;
    ctx.save();
    if (fx && fx.tilt) { ctx.translate(0, -46); ctx.rotate(fx.tilt); ctx.translate(0, 46); }
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -64, 20, 0, 6.2832); ctx.fill(); ctx.stroke();
    if (zombie) {
      var zk = up ? 1.2 : 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-8, -66, 6.5 * zk, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(8, -64, 4.8 * zk, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(-6.5 + dir * look * 1.5, -65 - look * 2, 2.4, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(7 + dir * look * 1.5, -63.5 - look * 2, 1.8, 0, 6.2832); ctx.fill();
      ctx.lineWidth = 2.5;
      if (up) { ctx.fillStyle = '#4a1016'; ctx.beginPath(); ctx.ellipse(0, -52, 6, 7, 0, 0, 6.2832); ctx.fill(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(-9, -53); ctx.lineTo(-4, -56); ctx.lineTo(0, -52); ctx.lineTo(5, -56); ctx.lineTo(9, -53); ctx.stroke(); }
      ctx.strokeStyle = '#3a6a26'; ctx.beginPath(); ctx.moveTo(-2, -83); ctx.lineTo(6, -77); ctx.stroke();
    } else {
      ctx.fillStyle = HAIR[i % 6];
      ctx.beginPath(); ctx.arc(0, -68, 20, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); ctx.stroke();
      if (wide) { /* große Augen: erschrocken oder aufblickend */
        var er = up ? 5.8 : 4.6, jit = (reduced || !up) ? 0 : Math.sin(t * 25 + ph) * 0.7;
        ctx.lineWidth = 2; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-7, -63, er, 0, 6.2832); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(7, -63, er, 0, 6.2832); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.arc(-7 + dir * look * 1.6 + jit, -63 - look * 2.2, 2, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.arc(7 + dir * look * 1.6 + jit, -63 - look * 2.2, 2, 0, 6.2832); ctx.fill();
        if ((up && mood === 1) || (!up && look > 0.05)) { /* genervte Lider */
          ctx.lineWidth = 2.5; ctx.beginPath();
          ctx.moveTo(-12.5, -68); ctx.lineTo(-2, -64.5); ctx.moveTo(12.5, -68); ctx.lineTo(2, -64.5); ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.arc(-7, -63, 2.4, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.arc(7, -63, 2.4, 0, 6.2832); ctx.fill();
      }
      ctx.lineWidth = 2.5; ctx.beginPath();
      if (up && mood === 0) { ctx.fillStyle = '#7a1a2a'; ctx.ellipse(0, -51, 5, 6.5, 0, 0, 6.2832); ctx.fill(); }
      else if (up || st.energy < 30) { ctx.arc(0, -50, 5, Math.PI * 1.15, Math.PI * 1.85); }
      else if (look > 0.05) { ctx.moveTo(-5, -53); ctx.lineTo(5, -53); }
      else { ctx.arc(0, -55, 6, 0.2, Math.PI - 0.2); }
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function desk(x, y, i, z) {
    var zom = isZombie(i);
    /* Stuhl */
    ctx.fillStyle = '#2f3b4a'; rrect(x - 30, y - 70, 60, 70, 10); ctx.fill();
    person(i, x, y - 4, 1.05, zom, i * 1.7, false, deskFx(i));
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

  /* ---------- Interaktion im Hauptmenü ----------
     Projektmanager (Figuren 4 und 5) lassen sich greifen, Arbeitsplätze (0 bis 3) reagieren auf Klick.
     Der Zustand liegt je Figur in einem eigenen Objekt und wird nur über die Bildschirm-Schleife
     (Zeitschritt dt) fortgeschrieben. Es gibt keine setTimeout-Timer, die doppelt laufen könnten. */
  var TXT = P.Chatter || { pm: ['Hilfe!'], desk: [['Hm?'], ['Hm?'], ['Hm?'], ['Hm?']] };
  var interactive = false, loopOn = false, dt = 0, cssW = 960;
  var GROUND = 306, XMIN = 130, RANGE = 700, LOOP = RANGE * 2, REACT = 1.1;
  var pms = [], desks = [], pointers = {}, lastRects = [];

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function pickText(arr, lastText) {
    var s = lastText, n = 0;
    while (s === lastText && n++ < 20) { s = arr[Math.floor(Math.random() * arr.length)]; }
    return s;
  }
  function walkPos(p) {
    var pos = (p.clk + p.off + (reduced ? 60 : 0)) % LOOP;
    p.x = XMIN + (pos < RANGE ? pos : LOOP - pos); p.y = GROUND;
  }
  function newPm(wk) {
    var p = { wk: wk, off: wk * 130, clk: 0, state: 'walk', x: 0, y: GROUND, vy: 0, gx: 0, gy: 0, pid: null, up: false, mood: 0, sq: 0, bounces: 0, phase: '', timer: 0, text: '', last: '', age: 0, dur: 1 };
    walkPos(p);
    return p;
  }
  function newDesk(d) { return { d: d, text: '', last: '', age: 0, dur: 1, rt: 99, rdir: 1 }; }
  function resetInteraction() {
    pms = [newPm(4), newPm(5)];
    desks = [newDesk(0), newDesk(1), newDesk(2), newDesk(3)];
    pointers = {};
    if (cv) { cv.style.cursor = ''; }
  }
  function releasePm(p) {
    if (p.state !== 'held') { return; }
    p.state = 'fall'; p.pid = null;
    p.text = ''; p.phase = ''; p.timer = 0; /* Sprechblase sofort weg, keine Timer mehr */
    p.vy = p.y > GROUND - 4 ? -200 : 0; p.bounces = 0;
    if (cv) { cv.style.cursor = ''; }
  }
  function dropAll() {
    var i, k;
    for (i = 0; i < pms.length; i++) { releasePm(pms[i]); }
    for (k in pointers) { if (Object.prototype.hasOwnProperty.call(pointers, k)) { try { cv.releasePointerCapture(+k); } catch (e) { /* egal */ } } }
    pointers = {};
  }
  function isBusy() {
    if (!interactive) { return false; }
    var i;
    for (i = 0; i < pms.length; i++) { if (pms[i].state !== 'walk' || pms[i].sq > 0) { return true; } }
    for (i = 0; i < desks.length; i++) { if (desks[i].text || desks[i].rt < REACT) { return true; } }
    return false;
  }
  function kick() {
    if (running && !loopOn) { loopOn = true; window.requestAnimationFrame(loop(token)); }
  }

  /* Zeitschritt: Zustände und Sprechblasen-Steuerung */
  function update(d) {
    if (!interactive) { return; }
    var i, p, dk, v;
    for (i = 0; i < pms.length; i++) {
      p = pms[i];
      if (p.sq > 0) { p.sq = Math.max(0, p.sq - d * 0.9); }
      if (p.state === 'walk') {
        if (!reduced) { p.clk = (p.clk + d * (isZombie(p.wk) ? 14 : 30)) % LOOP; }
        walkPos(p);
      } else if (p.state === 'held') {
        if (p.text) { p.age += d; }
        p.timer -= d;
        if (p.timer <= 0) {
          if (p.text) { p.text = ''; p.phase = 'pause'; p.timer = rnd(0.5, 2); }
          else { p.text = pickText(TXT.pm, p.last); p.last = p.text; p.phase = 'show'; p.age = 0; p.dur = rnd(2.5, 4); p.timer = p.dur; }
        }
      } else if (p.state === 'fall') {
        p.vy += 2200 * d; p.y += p.vy * d;
        p.x += (clamp(p.x, XMIN, XMIN + RANGE) - p.x) * Math.min(1, d * 10);
        if (p.y >= GROUND) {
          v = p.vy; p.y = GROUND; p.up = false; p.mood = 0; /* Arme runter, freundliches Gesicht */
          if (v > 220 && p.bounces < 2) { p.sq = Math.max(p.sq, Math.min(0.2, v / 5000)); p.vy = -v * 0.32; p.bounces++; }
          else {
            p.vy = 0; p.state = 'walk';
            p.clk = ((p.x - XMIN - p.off - (reduced ? 60 : 0)) % LOOP + LOOP) % LOOP;
          }
        }
      }
    }
    for (i = 0; i < desks.length; i++) {
      dk = desks[i];
      if (dk.rt < REACT) { dk.rt += d; }
      if (dk.text) { dk.age += d; if (dk.age >= dk.dur) { dk.text = ''; } }
    }
  }

  function pmFx(p) { return (p.up || p.sq > 0) ? { up: p.up, mood: p.mood, sq: p.sq } : null; }
  function deskFx(i) {
    if (!interactive || desks[i].rt >= REACT) { return null; }
    var k = Math.sin(Math.PI * desks[i].rt / REACT);
    return { look: k, tilt: 0.16 * k * desks[i].rdir };
  }
  function drawPm(p) {
    if (p.y < GROUND - 2) { /* Schatten am Boden */
      var hh = clamp((GROUND - p.y) / 200, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.28 - hh * 0.12).toFixed(2) + ')';
      ctx.beginPath(); ctx.ellipse(p.x, GROUND + 24, 26 - hh * 8, 5, 0, 0, 6.2832); ctx.fill();
    }
    person(p.wk, p.x, p.y, 0.95, isZombie(p.wk), p.wk * 2.1, true, pmFx(p));
  }

  /* Sprechblasen: umbrechen, platzieren (ohne gegenseitige Überdeckung), zeichnen */
  function wrapText(txt, maxW) {
    var words = txt.split(' '), lines = [], cur = '', i, tst;
    for (i = 0; i < words.length; i++) {
      tst = cur ? cur + ' ' + words[i] : words[i];
      if (cur && ctx.measureText(tst).width > maxW) { lines.push(cur); cur = words[i]; } else { cur = tst; }
    }
    if (cur) { lines.push(cur); }
    return lines;
  }
  function overlaps(a, b) { return a.x < b.x + b.w + 4 && a.x + a.w + 4 > b.x && a.y < b.y + b.h + 4 && a.y + a.h + 4 > b.y; }
  function fits(r, placed) {
    if (r.y < 4 || r.y + r.h > H - 4) { return false; }
    for (var i = 0; i < placed.length; i++) { if (overlaps(r, placed[i])) { return false; } }
    return true;
  }
  function placeBubble(it, w, h, placed) {
    var lvl, j, r, xs = [0], st2 = w * 0.25, top;
    for (j = 1; j <= 8; j++) { xs.push(-j * st2, j * st2); }
    /* 1. oberhalb der Figur, bei Bedarf seitlich versetzt und in höheren Reihen */
    for (lvl = 0; lvl < 4; lvl++) {
      top = it.ay - 12 - h - lvl * (h + 6);
      if (top < 4 && lvl > 0) { break; }
      for (j = 0; j < xs.length; j++) {
        r = { x: clamp(it.ax - w / 2 + xs[j], 4, W - w - 4), y: Math.max(4, top), w: w, h: h, tx: it.ax, ty: it.ay };
        if (fits(r, placed)) { return r; }
      }
    }
    /* 2. nur hochgehobene Figuren: seitlich neben den Kopf (z. B. Figur ganz oben) */
    if (it.side) {
      for (j = 0; j < 2; j++) {
        var sd = j ? -1 : 1;
        r = { x: clamp(it.ax + sd * 36 - (sd < 0 ? w : 0), 4, W - w - 4), y: clamp(it.ay + 4, 4, H - h - 4), w: w, h: h, tx: it.ax + sd * 22, ty: it.ay + 26 };
        if (fits(r, placed)) { return r; }
      }
    }
    /* 3. Notlösung: direkt über der Figur, auch wenn es eng wird */
    return { x: clamp(it.ax - w / 2, 4, W - w - 4), y: clamp(it.ay - 12 - h, 4, H - h - 4), w: w, h: h, tx: it.ax, ty: it.ay };
  }
  /* part 'tail': nur die Spitze (wird zuerst für alle Blasen gezeichnet, liegt dadurch hinter allen Blasen);
     part 'body': Blase, Ansatz der eigenen Spitze und Text */
  function drawBubble(r, lines, fs, alpha, part) {
    var rad = Math.min(14, r.h / 2.2), tx = r.tx, ty = r.ty, bx, by, i;
    /* Spitze: Basis auf dem nächstgelegenen Rand, Spitze zeigt auf die Figur */
    var b1x, b1y, b2x, b2y, nx = 0, ny = 0;
    if (ty > r.y + r.h) { bx = clamp(tx, r.x + rad + 8, r.x + r.w - rad - 8); b1x = bx - 7; b2x = bx + 7; b1y = b2y = r.y + r.h; ny = 1; }
    else if (tx < r.x) { by = clamp(ty, r.y + rad + 8, r.y + r.h - rad - 8); b1y = by - 7; b2y = by + 7; b1x = b2x = r.x; nx = -1; }
    else if (tx > r.x + r.w) { by = clamp(ty, r.y + rad + 8, r.y + r.h - rad - 8); b1y = by - 7; b2y = by + 7; b1x = b2x = r.x + r.w; nx = 1; }
    else { bx = clamp(tx, r.x + rad + 8, r.x + r.w - rad - 8); b1x = bx - 7; b2x = bx + 7; b1y = b2y = r.y; ny = -1; }
    ctx.save();
    ctx.globalAlpha = alpha; ctx.lineJoin = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = '#1a1a1a'; ctx.fillStyle = '#fff';
    if (part === 'tail') {
      ctx.beginPath(); ctx.moveTo(b1x - nx * 3, b1y - ny * 3); ctx.lineTo(tx, ty); ctx.lineTo(b2x - nx * 3, b2y - ny * 3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b1x, b1y); ctx.lineTo(tx, ty); ctx.lineTo(b2x, b2y); ctx.stroke();
      ctx.restore(); return;
    }
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    rrect(r.x, r.y, r.w, r.h, rad); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.stroke();
    /* Ansatz der eigenen Spitze: Rand an dieser Stelle öffnen */
    var len = Math.sqrt((tx - (b1x + b2x) / 2) * (tx - (b1x + b2x) / 2) + (ty - (b1y + b2y) / 2) * (ty - (b1y + b2y) / 2)) || 1, k = Math.min(1, 6 / len);
    var c1x = b1x + (tx - b1x) * k, c1y = b1y + (ty - b1y) * k, c2x = b2x + (tx - b2x) * k, c2y = b2y + (ty - b2y) * k;
    ctx.beginPath(); ctx.moveTo(b1x - nx * 3, b1y - ny * 3); ctx.lineTo(c1x, c1y); ctx.lineTo(c2x, c2y); ctx.lineTo(b2x - nx * 3, b2y - ny * 3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(b1x, b1y); ctx.lineTo(c1x, c1y); ctx.moveTo(b2x, b2y); ctx.lineTo(c2x, c2y); ctx.stroke();
    ctx.fillStyle = '#1a1a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (i = 0; i < lines.length; i++) { ctx.fillText(lines[i], r.x + r.w / 2, r.y + fs * 0.55 + fs * 1.2 * (i + 0.5) - fs * 0.05); }
    ctx.restore();
  }
  function chatterActive() {
    var i;
    if (!interactive) { return false; }
    for (i = 0; i < pms.length; i++) { if (pms[i].text) { return true; } }
    for (i = 0; i < desks.length; i++) { if (desks[i].text) { return true; } }
    return false;
  }
  function drawChatter() {
    if (!chatterActive()) { return; }
    var items = [], placed = [], i, p, dk, it, fs, maxW, lines, w, h, r, a, j, mw;
    /* zuerst die festen Arbeitsplätze (ruhige Position), dann die beweglichen Projektmanager */
    for (i = 0; i < desks.length; i++) {
      dk = desks[i];
      if (dk.text) { items.push({ text: dk.text, ax: 150 + i * 205, ay: 138, age: dk.age, dur: dk.dur }); }
    }
    for (i = 0; i < pms.length; i++) {
      p = pms[i];
      if (p.state === 'held' && p.text) { items.push({ text: p.text, ax: p.x, ay: p.y - 88, age: p.age, dur: p.dur, side: true }); }
    }
    /* Schrift so wählen, dass sie auf dem Bildschirm etwa 15 px groß ist (iPad hochkant) */
    fs = clamp(15 * W / Math.max(240, cssW), 13, 30);
    maxW = Math.min(300, W * 0.36);
    ctx.font = 'bold ' + Math.round(fs) + 'px Trebuchet MS, Arial';
    for (i = 0; i < items.length; i++) {
      it = items[i];
      lines = wrapText(it.text, maxW);
      mw = 0; for (j = 0; j < lines.length; j++) { mw = Math.max(mw, ctx.measureText(lines[j]).width); }
      w = mw + fs * 1.5; h = lines.length * fs * 1.2 + fs * 1.1;
      r = placeBubble(it, w, h, placed);
      placed.push(r); lastRects = placed;
      a = reduced ? 1 : Math.min(1, it.age / 0.15, Math.max(0, (it.dur - it.age) / 0.25));
      it.r = r; it.lines = lines; it.a = Math.max(0, a);
    }
    for (i = 0; i < items.length; i++) { drawBubble(items[i].r, items[i].lines, fs, items[i].a, 'tail'); }
    for (i = 0; i < items.length; i++) { drawBubble(items[i].r, items[i].lines, fs, items[i].a, 'body'); }
  }

  /* Eingabe: Pointer Events (Maus, Finger, Stift) */
  function toLogical(e) {
    var r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / (r.width || W), y: (e.clientY - r.top) * H / (r.height || H) };
  }
  function hitPm(p, x, y) { return Math.abs(x - p.x) <= 34 && y >= p.y - 94 && y <= p.y + 28; }
  function hitDesk(d, x, y) { return Math.abs(x - (150 + d * 205)) <= 44 && y >= 135 && y <= 240; }
  function onDown(e) {
    if (!interactive || (e.pointerType === 'mouse' && e.button !== 0) || pointers[e.pointerId]) { return; }
    var q = toLogical(e), k, p;
    for (k = pms.length - 1; k >= 0; k--) {
      p = pms[k];
      if (p.state !== 'held' && hitPm(p, q.x, q.y)) {
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (x) { /* nicht kritisch */ }
        p.state = 'held'; p.pid = e.pointerId; p.gx = q.x - p.x; p.gy = q.y - p.y;
        p.up = true; p.mood = Math.random() < 0.5 ? 0 : 1; p.sq = 0; p.vy = 0; p.bounces = 0;
        p.phase = 'wait'; p.timer = rnd(0.3, 0.8); p.text = ''; p.age = 0;
        pointers[e.pointerId] = p;
        cv.style.cursor = 'grabbing';
        kick(); return;
      }
    }
    for (k = 0; k < desks.length; k++) {
      if (hitDesk(k, q.x, q.y)) {
        e.preventDefault();
        if (!desks[k].text) { /* solange eine Sprechblase sichtbar ist, werden Klicks ignoriert */
          desks[k].text = pickText(TXT.desk[k], desks[k].last); desks[k].last = desks[k].text;
          desks[k].age = 0; desks[k].dur = rnd(3, 5); desks[k].rt = 0; desks[k].rdir = -desks[k].rdir;
          kick();
        }
        return;
      }
    }
  }
  function onMove(e) {
    if (!interactive) { return; }
    var p = pointers[e.pointerId], q = toLogical(e), k;
    if (p) {
      e.preventDefault();
      p.x = clamp(q.x - p.gx, 30, W - 30); p.y = clamp(q.y - p.gy, 120, GROUND);
      kick();
    } else if (e.pointerType === 'mouse') {
      var c = '';
      for (k = 0; k < pms.length; k++) { if (hitPm(pms[k], q.x, q.y)) { c = 'grab'; } }
      if (!c) { for (k = 0; k < desks.length; k++) { if (hitDesk(k, q.x, q.y)) { c = 'pointer'; } } }
      cv.style.cursor = c;
    }
  }
  function onUp(e) {
    var p = pointers[e.pointerId];
    if (!p) { return; }
    delete pointers[e.pointerId];
    try { cv.releasePointerCapture(e.pointerId); } catch (x) { /* schon frei */ }
    releasePm(p);
    kick();
  }

  var token = 0;
  function loop(my) {
    return function frame(ts) {
      if (!running || my !== token) { if (my === token) { loopOn = false; } return; }
      var busy = isBusy();
      if (busy || ts - last >= 42) { /* ca. 24 Bilder pro Sekunde, beim Ziehen volle Bildrate */
        dt = Math.min(0.1, (ts - last) / 1000);
        t += dt;
        last = ts;
        update(dt);
        draw();
      }
      if (!reduced || isBusy()) { window.requestAnimationFrame(frame); } else { loopOn = false; }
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
    var lifted = [];
    for (var wk = 4; wk < 6; wk++) {
      if (interactive) { /* Hauptmenü: Zustand der greifbaren Figur */
        if (pms[wk - 4].state === 'walk') { drawPm(pms[wk - 4]); } else { lifted.push(pms[wk - 4]); }
        continue;
      }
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
    /* gegriffene bzw. fallende Projektmanager liegen vor allen anderen Figuren */
    for (var lf = 0; lf < lifted.length; lf++) { drawPm(lifted[lf]); }
    /* Sprechblase */
    if (!reduced && t > bubble.next) {
      bubble.who = Math.floor(hash(Math.floor(t)) * 4); bubble.until = t + 3.2; bubble.next = t + 6 + hash(Math.floor(t) + 5) * 5;
      var zz = isZombie(bubble.who); var arr = zz ? ZSAY : HSAY;
      bubble.text = arr[Math.floor(hash(Math.floor(t) + 2) * arr.length)];
    }
    if (bubble.text && t < bubble.until && !reduced && !chatterActive()) {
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
    /* Sprechblasen der Figuren (nur Hauptmenü), über der Stimmung für gute Lesbarkeit */
    drawChatter();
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
    cssW = w;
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
        if (document.hidden) { dropAll(); running = false; } else if (cv) { P.Scene.start(); }
      });
      resetInteraction();
      if (window.PointerEvent) {
        cv.addEventListener('pointerdown', onDown);
        cv.addEventListener('pointermove', onMove);
        cv.addEventListener('pointerup', onUp);
        cv.addEventListener('pointercancel', onUp);
        cv.addEventListener('lostpointercapture', onUp);
        cv.addEventListener('contextmenu', function (e) { if (interactive) { e.preventDefault(); } });
      }
    },
    /* Nur lesend, für den automatischen Test (tools/pointertest.js) */
    state: function () { return { interactive: interactive, pms: pms, desks: desks, rects: lastRects, pointers: Object.keys(pointers).length }; },
    /* Hauptmenü: Figuren anfassbar machen (in Spiel und Ergebnis aus) */
    setInteractive: function (v) {
      v = !!v;
      if (!cv || v === interactive) { return; }
      interactive = v;
      resetInteraction();
      cv.classList.toggle('pz-int', v);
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
      loopOn = false;
      if (reduced) { draw(); } else { last = 0; loopOn = true; window.requestAnimationFrame(loop(token)); }
    },
    stop: function () {
      running = false;
      if (interactive) { dropAll(); this.setInteractive(false); } /* beendet alle Haltezustände und Sprechblasen */
    },
    resize: resize,
    /* Zeichnet das Büro einmal auf eine fremde Zeichenfläche (Spielanleitung), ohne den Zustand der Hauptszene zu verändern.
       time fehlt: ruhiges Standbild. time (Sekunden) gesetzt: bewegtes Bild zu diesem Zeitpunkt. */
    snapshot: function (canvas, stats, week, weeks, mode, time) {
      var sv = { cv: cv, ctx: ctx, dpr: dpr, st: st, reduced: reduced, interactive: interactive, t: t, bubble: bubble, confetti: confetti };
      try {
        cv = canvas; ctx = canvas.getContext('2d'); dpr = 1;
        st = { zombie: stats.zombie, energy: stats.energy === undefined ? 100 : stats.energy, progress: stats.progress, week: week, weeks: weeks, mode: mode || 'play' };
        reduced = time === undefined; interactive = false; t = time || 0;
        bubble = { text: '', who: 0, until: 0, next: 1e9 };
        confetti = snapConfetti;
        draw();
        snapConfetti = confetti;
      } finally {
        cv = sv.cv; ctx = sv.ctx; dpr = sv.dpr; st = sv.st; reduced = sv.reduced; interactive = sv.interactive; t = sv.t; bubble = sv.bubble; confetti = sv.confetti;
      }
    }
  };
  var snapConfetti = [];
})(PZA);
