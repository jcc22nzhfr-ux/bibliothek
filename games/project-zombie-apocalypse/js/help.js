/* Project Zombie Apocalypse - animierte Spielanleitung (Rundgang mit Bildern aus dem Spiel) */
var PZA = PZA || {};
(function (P) {
  'use strict';
  var Help = P.Help = {};
  var h, RM = false;
  var STEP_MS = 10000;

  function alive(node) { return !!node && document.body.contains(node); }
  function sgn(v) { return (v > 0 ? '+' : '') + v; }

  /* Büro-Zeichenfläche. Bild kommt direkt aus der Spielszene (P.Scene.snapshot).
     opts: w, state(sek) → {zombie, progress, week, energy}, mode, animate, onFrame(state) */
  function scene(opts) {
    var w = opts.w || 800, hh = Math.round(w * 330 / 960);
    var cv = h('canvas', { class: 'hlp-scene', width: String(w), height: String(hh), role: 'img', 'aria-label': opts.label || 'Das Projektbüro aus dem Spiel' });
    var t0 = Date.now();
    function draw() {
      var sec = RM ? 5 : (Date.now() - t0) / 1000, s = opts.state ? opts.state(sec) : { zombie: 10, progress: 0, week: 1 };
      if (P.Scene && P.Scene.snapshot) { P.Scene.snapshot(cv, s, s.week || 7, 20, opts.mode || 'play', opts.animate && !RM ? sec : undefined); }
      if (opts.onFrame) { opts.onFrame(s); }
    }
    function tick() {
      if (!alive(cv)) { return; }
      if (!document.hidden) { draw(); }
      setTimeout(tick, 60);
    }
    draw();
    if (opts.animate && !RM) { setTimeout(tick, 60); }
    return cv;
  }

  /* Kennzahl-Kachel wie im Spiel (gleiche CSS-Klassen) */
  function tile(k, from, to, extra) {
    var info = P.STAT_INFO[k];
    var val = h('div', { class: 'val', text: String(from) });
    var kids = [h('div', { class: 'lab', text: info.icon + ' ' + info.label }), val,
      h('div', { class: 'bar' }, h('div', { class: 'fill', style: '--from:' + from + '%;--to:' + to + '%' }))];
    if (k === 'zombie') { kids.push(h('div', { class: 'lvl', text: P.zombieLevel(to).name })); }
    if (extra) { kids.push(extra); }
    return { node: h('div', { class: 'stat ' + k, title: info.label }, kids), val: val };
  }
  function tween(el, from, to, delay, ms, timers) {
    if (from === to) { return; }
    var t0 = Date.now() + delay;
    var iv = setInterval(function () {
      if (!alive(el)) { clearInterval(iv); return; }
      var f = Math.min(1, Math.max(0, (Date.now() - t0) / ms));
      el.textContent = String(Math.round(from + (to - from) * f));
      if (f >= 1) { clearInterval(iv); }
    }, 40);
    timers.push(iv);
  }
  function chip(txt, cls) { return h('span', { class: 'chip ' + cls, text: txt }); }
  function pin(n) { return h('span', { class: 'hlp-pin', style: '--i:' + n, text: String(n) }); }

  /* Beispiel-Ereigniskarte (gleiches Aussehen wie im Spiel) */
  function sampleCard(withPins, withCursor) {
    function opt(i, label, chips, extraCls) {
      var kids = [h('span', { class: 'k', text: 'ABC'.charAt(i) }), h('span', { class: 'lbl', text: label }), h('div', { class: 'chips' }, chips)];
      if (extraCls && withCursor) { kids.push(h('span', { class: 'hlp-cursor', 'aria-hidden': 'true', text: '👆' })); }
      return h('div', { class: 'opt hlp-opt' + (extraCls ? ' ' + extraCls : '') }, kids);
    }
    var cat = h('span', { class: 'cat hlp-pinwrap' }, ['👥 Kunde · Woche 4', withPins ? pin(1) : null]);
    var title = h('h3', { class: 'hlp-pinwrap', text: 'Der Kunde hat „nur kurz“ noch eine Idee' });
    var txt = h('div', { class: 'txt', text: 'Kurz vor dem Meilenstein will der Kunde ein zusätzliches Dashboard. „Dauert ja nicht lange.“' });
    if (withPins) { title.appendChild(pin(2)); }
    var opts = h('div', { class: 'opts hlp-pinwrap' }, [
      opt(0, 'Alles sofort umsetzen', [chip('📈 ▲▲', 'good'), chip('⚡ ▼', 'bad'), chip('🧟 ▲', 'bad')]),
      opt(1, 'Als Change Request aufnehmen', [chip('🤝 ▲', 'good'), chip('💰 ▼', 'bad'), chip('📈 ▲', 'good')], 'hlp-target'),
      opt(2, 'Freundlich ablehnen', [chip('🤝 ▼', 'bad'), chip('🧟 ▼', 'good')])
    ]);
    if (withPins) { opts.appendChild(pin(3)); }
    return h('div', { class: 'eventcard hlp-card' }, [cat, title, txt, opts]);
  }
  function legend(items) {
    return h('ol', { class: 'hlp-legend' }, items.map(function (t, i) {
      var li = h('li', { style: '--i:' + (i + 1) }, [h('span', { class: 'hlp-pin static', text: String(i + 1) }), ' ' + t]);
      return li;
    }));
  }

  /* ---------- Schritte ---------- */
  function stepGoal() {
    var wrap = h('div', { class: 'hlp-view' });
    var badge = h('div', { class: 'hlp-badge', text: '🎯 Ziel: 100 % Fortschritt' });
    wrap.appendChild(h('div', { class: 'hlp-sceneBox' }, [scene({
      animate: true, label: 'Das Projektbüro: der Projektplan an der Wand füllt sich mit Fortschritt',
      state: function (s) {
        var p = Math.min(100, Math.floor((s % 9) / 8 * 100));
        return { zombie: 10, progress: p, week: 1 + Math.floor(p / 100 * 19) };
      }
    }), badge]));
    return { node: wrap, timers: [] };
  }

  function stepEvent() {
    return { node: h('div', { class: 'hlp-view' }, [sampleCard(true, false), legend([
      'Kategorie und aktuelle Projektwoche.',
      'Titel und Situation aus dem Projektalltag.',
      'Drei Optionen. Die Pfeile zeigen die Tendenz: Grün hilft dir, Rot schadet dir. (Genaue Zahlen oder keine Vorschau stellst du unter „Einstellungen“ ein.)'
    ])]), timers: [] };
  }

  function stepDecide() {
    var keys = h('div', { class: 'hlp-keys', 'aria-hidden': 'true' }, [
      h('span', { class: 'muted', text: 'Per Tastatur:' }),
      h('span', { class: 'key', text: '1' }), h('span', { class: 'key hit', text: '2' }), h('span', { class: 'key', text: '3' }),
      h('span', { class: 'muted', text: 'oder A, B, C' })
    ]);
    return { node: h('div', { class: 'hlp-view' }, [sampleCard(false, true), keys]), timers: [] };
  }

  function stepResult() {
    var timers = [];
    var before = { budget: 70, energy: 62, trust: 55, zombie: 24, progress: 18 };
    var dec = { progress: 12, budget: -8, energy: -4, trust: 6, zombie: 3 };
    var drift = { progress: 0, budget: -2, energy: -3, trust: 0, zombie: 2 };
    var order = ['budget', 'energy', 'trust', 'zombie', 'progress'];
    var hud = h('div', { class: 'hlp-hud' });
    order.forEach(function (k) {
      var d = dec[k] + drift[k], to = before[k] + d, good = k === 'zombie' ? d < 0 : d > 0;
      var t = tile(k, before[k], to, h('span', { class: 'pop ' + (good ? 'good' : 'bad'), text: sgn(d) }));
      tween(t.val, before[k], to, 600, 1400, timers);
      hud.appendChild(t.node);
    });
    function chips(d) {
      var box = h('div', { class: 'chips' });
      ['progress', 'budget', 'energy', 'trust', 'zombie'].forEach(function (k) {
        if (!d[k]) { return; }
        var good = k === 'zombie' ? d[k] < 0 : d[k] > 0;
        box.appendChild(chip(P.STAT_INFO[k].icon + ' ' + P.STAT_INFO[k].label + ' ' + sgn(d[k]), good ? 'good' : 'bad'));
      });
      return box;
    }
    var card = h('div', { class: 'eventcard result hlp-card' }, [
      h('span', { class: 'cat', text: 'Deine Entscheidung' }),
      h('div', { class: 'res-title', text: '➜ Als Change Request aufnehmen' }),
      h('div', { class: 'quote', text: '„Der Kunde ist begeistert, dass jemand zuhört. Die Planung eher nicht.“' }),
      h('div', { class: 'sect', text: 'Auswirkungen der Entscheidung' }), chips(dec),
      h('div', { class: 'sect', text: 'Wochenroutine (Betrieb, Müdigkeit, wachsendes Chaos)' }), chips(drift),
      h('div', { class: 'risks' }, [h('span', { class: 'muted', text: '⏳ Offene Risiken:' }), h('span', { class: 'risk', text: 'Kunde erwartet noch mehr' })])
    ]);
    return { node: h('div', { class: 'hlp-view' }, [hud, card]), timers: timers };
  }

  function stepZombie() {
    var z = tile('zombie', 0, 0);
    var fill = z.node.querySelector('.fill'), lvl = z.node.querySelector('.lvl');
    fill.style.animation = 'none'; fill.style.transition = 'none';
    var chips = P.LEVELS.map(function (l) { return h('span', { class: 'hlp-lv', text: l.min + '+ ' + l.name }); });
    var last = -1;
    var cv = scene({
      animate: true, label: 'Das Projektbüro verändert sich mit steigendem Zombie-Level: Mitarbeitende werden zu Zombies, das Licht wird rot',
      state: function (s) { return { zombie: Math.round(50 * (1 - Math.cos(2 * Math.PI * s / 18))), progress: 40, week: 9 }; },
      onFrame: function (s) {
        fill.style.width = s.zombie + '%';
        z.val.textContent = String(s.zombie);
        var lv = P.zombieLevel(s.zombie);
        lvl.textContent = lv.name;
        z.node.classList.toggle('crit', s.zombie >= 61);
        if (lv.idx !== last) { last = lv.idx; chips.forEach(function (c, i) { c.classList.toggle('on', i === lv.idx); }); }
      }
    });
    return { node: h('div', { class: 'hlp-view' }, [cv, h('div', { class: 'hlp-zrow' }, [z.node, h('div', { class: 'hlp-levels' }, chips)])]), timers: [] };
  }

  function stepEnd() {
    var win = scene({ w: 480, animate: true, mode: 'win', label: 'Sieg: Konfetti im Büro', state: function () { return { zombie: 16, progress: 100, week: 17 }; } });
    var lose = scene({ w: 480, animate: true, mode: 'lose', label: 'Niederlage: Game Over im verzombten Büro', state: function () { return { zombie: 100, progress: 62, week: 14 }; } });
    var reasons = ['🧟 Zombie-Level 100', '⚡ Teamenergie 0', '💰 Budget 0', '🤝 Vertrauen 0', '⏰ Zeit abgelaufen'];
    return { node: h('div', { class: 'hlp-view hlp-two' }, [
      h('figure', { class: 'hlp-fig win' }, [win, h('figcaption', null, [h('b', { text: '🏆 Sieg' }), ' Fortschritt erreicht 100 %. Das zählt immer zuerst, auch wenn andere Werte kritisch sind.'])]),
      h('figure', { class: 'hlp-fig lose' }, [lose, h('figcaption', null, [h('b', { text: '💀 Niederlage' }), ' Eine dieser Bedingungen tritt ein:', h('div', { class: 'chips' }, reasons.map(function (r) { return chip(r, 'bad'); }))])])
    ]), timers: [] };
  }

  var STEPS = [
    { icon: '🎯', short: 'Ziel', title: 'Bringe das Projekt ins Ziel', text: 'Du leitest ein IT-Projekt über 16 bis 20 Spielwochen. Der Fortschritt muss 100 % erreichen, bevor die Zeit abläuft oder das Chaos das Projekt zum Zombie macht. Den Stand siehst du auf dem Projektplan an der Bürowand.', build: stepGoal },
    { icon: '📰', short: 'Ereignis', title: 'Jede Woche ein neues Ereignis', text: 'Jede Runde ist eine Projektwoche. Du bekommst eine Situation aus dem Projektalltag mit drei Handlungsmöglichkeiten.', build: stepEvent },
    { icon: '👆', short: 'Entscheiden', title: 'Triff deine Entscheidung', text: 'Tippe oder klicke eine Option an, oder drücke die Taste 1, 2 oder 3. Schnell ist selten billig: Jede Entscheidung verändert mehrere Kennzahlen gleichzeitig.', build: stepDecide },
    { icon: '📊', short: 'Folgen', title: 'Die Folgen siehst du sofort', text: 'Die Kacheln zeigen die neuen Werte. Danach läuft die Wochenroutine: Budget und Energie sinken, das Chaos wächst. Manche Entscheidungen hinterlassen ein offenes Risiko, das später zurückkommen kann.', build: stepResult },
    { icon: '🧟', short: 'Zombie-Level', title: 'Das Chaos wächst sichtbar', text: 'Je höher das Zombie-Level, desto langsamer der Fortschritt. Das Büro zeigt es dir: Lampen flackern, Kollegen werden zu Zombies, ab 61 leuchtet der Alarm. Ab 61 leidet zusätzlich die Teamenergie, ab 81 auch Vertrauen und Budget.', build: stepZombie },
    { icon: '🏁', short: 'Ende', title: 'Sieg oder Niederlage', text: 'Ein einzelnes Ereignis wirft dich nie sofort aus dem Spiel: Du bekommst vorher eine Warnung. Nach dem Ende siehst du Punkte und Erfolge.', build: stepEnd }
  ];

  /* ---------- Rundgang ---------- */
  function tour(reducedMotion) {
    var cur = 0, playing = !reducedMotion, timers = [], stepTimer = null;
    var stage = h('div', { class: 'hlp-stage', 'aria-live': 'polite' });
    var capTitle = h('h3'), capText = h('p', { class: 'hlp-text' });
    var timerBar = h('div', { class: 'hlp-timer', style: '--dur:' + STEP_MS + 'ms' }, h('i'));
    var tabs = STEPS.map(function (s, i) {
      return h('button', { type: 'button', class: 'hlp-step', role: 'tab', onclick: function () { playing = false; go(i); } }, [h('span', { text: s.icon }), ' ' + (i + 1) + '. ' + s.short]);
    });
    var bPrev = h('button', { type: 'button', class: 'btn small', onclick: function () { playing = false; go((cur + STEPS.length - 1) % STEPS.length); } }, '◀ Zurück');
    var bPlay = h('button', { type: 'button', class: 'btn small primary', onclick: function () { playing = !playing; go(cur); } });
    var bNext = h('button', { type: 'button', class: 'btn small', onclick: function () { playing = false; go((cur + 1) % STEPS.length); } }, 'Weiter ▶');
    var count = h('span', { class: 'muted hlp-count' });
    var root = h('section', { class: 'panel hlp-tour', 'aria-label': 'Animierte Spielanleitung' }, [
      h('div', { class: 'hlp-steps', role: 'tablist' }, tabs), stage,
      h('div', { class: 'hlp-caption' }, [capTitle, capText]),
      h('div', { class: 'hlp-ctl' }, [bPrev, bPlay, bNext, timerBar, count])
    ]);
    function clearTimers() {
      timers.forEach(function (t) { clearInterval(t); });
      timers = [];
      if (stepTimer) { clearTimeout(stepTimer); stepTimer = null; }
    }
    function go(i) {
      clearTimers();
      cur = i;
      var s = STEPS[i], built = s.build();
      while (stage.firstChild) { stage.removeChild(stage.firstChild); }
      stage.appendChild(built.node);
      timers = built.timers || [];
      capTitle.textContent = s.icon + ' ' + s.title;
      capText.textContent = s.text;
      count.textContent = (i + 1) + ' / ' + STEPS.length;
      tabs.forEach(function (b, n) { b.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
      bPlay.textContent = playing ? '⏸ Anhalten' : '▶ Abspielen';
      /* Zeitbalken neu starten */
      timerBar.classList.toggle('paused', !playing);
      var bar = timerBar.firstChild, fresh = bar.cloneNode(false);
      timerBar.replaceChild(fresh, bar);
      if (playing) {
        stepTimer = setTimeout(function () {
          if (!alive(root)) { clearTimers(); return; }
          go((cur + 1) % STEPS.length);
        }, STEP_MS);
      }
    }
    go(0);
    return root;
  }

  /* ---------- Kennzahlen und Büro-Galerie ---------- */
  function statCards() {
    var info = [
      ['budget', 70, 'Sinkt jede Woche. Bei 0 ist das Projekt pleite.'],
      ['energy', 62, 'Dein Team wird müde. Bei 0 ist niemand mehr arbeitsfähig.'],
      ['trust', 55, 'Kunden und Führung vertrauen dir. Bei 0 wirst du abgelöst.'],
      ['zombie', 24, 'Das Chaos im Projekt. Bei 100 ist das Spiel verloren.'],
      ['progress', 60, 'Dein Ziel: 100 erreichen.']
    ];
    return h('div', { class: 'hlp-stats' }, info.map(function (x) {
      var t = tile(x[0], 0, x[1]);
      t.val.textContent = String(x[1]);
      return h('div', { class: 'card hlp-statcard' }, [t.node, h('p', { class: 'muted', text: x[2] })]);
    }));
  }

  function gallery() {
    var levels = [
      [5, 'Hell und ruhig. Alle arbeiten, der Projektplan füllt sich.'],
      [30, 'Warnschild an der Wand, ein Kollege wird komisch.'],
      [50, 'Lampen flackern, die ersten Zombies schleichen durchs Büro.'],
      [70, 'Alarmlicht, Chaos an der Projekttafel, Zombies überall.'],
      [90, 'Blutroter Himmel und Schleim auf dem Boden. Fast verloren.']
    ];
    return h('div', { class: 'hlp-gal' }, levels.map(function (l) {
      var cv = scene({ w: 480, label: 'Büro bei Zombie-Level ' + l[0], state: function () { return { zombie: l[0], progress: 40, week: 9 }; } });
      return h('figure', { class: 'hlp-fig' }, [cv, h('figcaption', null, [h('b', { text: P.zombieLevel(l[0]).name }), h('span', { class: 'muted', text: ' (Level ' + l[0] + ')' }), h('div', { text: l[1] })])]);
    }));
  }

  Help.render = function (v, hFn, reducedMotion) {
    h = hFn; RM = !!reducedMotion;
    v.appendChild(tour(!!reducedMotion));
    v.appendChild(h('div', { class: 'panel' }, [h('h3', { text: '📊 Die fünf Kennzahlen' }), statCards()]));
    v.appendChild(h('div', { class: 'panel' }, [h('h3', { text: '🏢 So verändert sich dein Büro' }), gallery()]));
  };
})(PZA);
