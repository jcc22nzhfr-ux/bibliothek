/* Project Zombie Apocalypse - Oberfläche */
var PZA = PZA || {};
(function (P) {
  'use strict';
  var S = P.Storage, PR = P.Profiles, G = P.Game, C = P.CONFIG;
  var UI = P.UI = {};
  var st = { game: null, profile: null, pending: null, screen: 'home', hud: null, ev: null, ticker: '', lastAch: [], scoreFilter: '' };
  var view, stageEl, scoreFilterScen = '';

  function $(id) { return document.getElementById(id); }
  function clear(el) { while (el.firstChild) { el.removeChild(el.firstChild); } }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag), k;
    if (attrs) {
      for (k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) { continue; }
        var v = attrs[k];
        if (v === null || v === undefined || v === false) { continue; }
        if (k === 'class') { el.className = v; }
        else if (k === 'text') { el.textContent = v; }
        else if (k.slice(0, 2) === 'on') { el.addEventListener(k.slice(2), v); }
        else if (v === true) { el.setAttribute(k, ''); }
        else { el.setAttribute(k, v); }
      }
    }
    if (kids) {
      (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
        if (c === null || c === undefined || c === false) { return; }
        el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return el;
  }
  function btn(label, cls, fn, extra) {
    var a = { type: 'button', class: 'btn' + (cls ? ' ' + cls : ''), onclick: fn };
    if (extra) { for (var k in extra) { a[k] = extra[k]; } }
    return h('button', a, label);
  }
  function reduced() { return document.body.classList.contains('reduce'); }
  function fmtDate(ts) {
    try { return new Date(ts).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
  }
  function sgn(v) { return (v > 0 ? '+' : '') + v; }
  /* Ton: fehlt das Modul, läuft das Spiel stumm weiter */
  function snd(name, delay) { if (P.Audio) { P.Audio.sfx(name, delay); } }

  /* ---------- Hinweise, Dialoge ---------- */
  function toast(msg, err) {
    if (err) { snd('error'); }
    var t = h('div', { class: 'toast' + (err ? ' err' : ''), role: err ? 'alert' : 'status', text: msg });
    $('toasts').appendChild(t);
    setTimeout(function () { if (t.parentNode) { t.parentNode.removeChild(t); } }, err ? 7000 : 3200);
  }
  var modalCancel = null;
  function closeModal() { $('modal').hidden = true; clear($('modalBox')); modalCancel = null; }
  function modal(title, nodes, buttons, onCancel) {
    var box = $('modalBox');
    clear(box);
    box.appendChild(h('h3', { text: title }));
    (nodes || []).forEach(function (n) { box.appendChild(typeof n === 'string' ? h('p', { text: n }) : n); });
    var act = h('div', { class: 'actions' });
    (buttons || []).forEach(function (b) {
      act.appendChild(btn(b.label, b.cls, function () { closeModal(); if (b.fn) { b.fn(); } }));
    });
    box.appendChild(act);
    modalCancel = onCancel || null;
    $('modal').hidden = false;
    snd('wipe');
    var first = act.querySelector('.primary') || act.querySelector('button');
    if (first) { first.focus(); }
  }
  function confirmBox(title, text, okLabel, onOk, danger) {
    modal(title, [text], [{ label: 'Abbrechen' }, { label: okLabel, cls: danger ? 'danger' : 'primary', fn: onOk }]);
  }
  function infoBox(title, text) { modal(title, [text], [{ label: 'OK', cls: 'primary' }]); }
  function askName(title, value, okLabel, onOk) {
    var inp = h('input', { class: 'input', type: 'text', maxlength: String(C.limits.name), value: value || '', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', 'aria-label': 'Fantasiename' });
    var err = h('p', { class: 'muted', text: 'Bitte einen Fantasienamen verwenden, keine echten Namen oder personenbezogenen Angaben.' });
    var box = $('modalBox');
    clear(box);
    box.appendChild(h('h3', { text: title }));
    box.appendChild(inp);
    box.appendChild(err);
    var act = h('div', { class: 'actions' });
    function go() {
      var r = onOk(inp.value);
      if (r && r.error) { err.textContent = r.error; err.style.color = 'var(--bad)'; inp.focus(); return; }
      closeModal();
    }
    act.appendChild(btn('Abbrechen', '', closeModal));
    act.appendChild(btn(okLabel, 'primary', go));
    box.appendChild(act);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    $('modal').hidden = false;
    modalCancel = null;
    inp.focus();
  }
  function showBanner(msg) { if ($('banner').hidden) { snd('error'); } $('bannerText').textContent = msg; $('banner').hidden = false; }
  function hideBanner() { $('banner').hidden = true; }

  /* ---------- Export / Import ---------- */
  function slug(s) { return String(s).replace(/[ÄÖÜäöüß]/g, function (c) { return { 'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue', 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[c]; }).replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 24); }
  function exportJson(pid, saveId) {
    var b = S.makeBundle(pid, saveId);
    if (!b) { toast('Es gibt noch nichts zu exportieren.', true); return null; }
    return { json: JSON.stringify(b, null, 1), name: b.profile.name };
  }
  function doExport(pid, saveId) {
    var ex = exportJson(pid, saveId);
    if (!ex) { return; }
    var fname = 'zombie-projekt-' + slug(ex.name) + '-' + new Date().toISOString().slice(0, 10) + '.json';
    try {
      var blob = new Blob([ex.json], { type: 'application/json' });
      var a = h('a', { href: URL.createObjectURL(blob), download: fname });
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) { a.parentNode.removeChild(a); } }, 4000);
      toast('📤 Export gestartet: ' + fname);
    } catch (e) { showTextExport(ex.json); }
  }
  function showTextExport(json) {
    var ta = h('textarea', { readonly: true, 'aria-label': 'Spielstand als Text' });
    ta.value = json;
    modal('Spielstand als Text', ['Falls der Download blockiert wird: Text kopieren und in einer Datei mit der Endung .json speichern.', ta],
      [{ label: 'Schließen', cls: 'primary' }]);
    ta.focus(); ta.select();
  }
  function exportActive() {
    var p = PR.active();
    if (!p) { toast('Bitte zuerst ein Profil anlegen.', true); return; }
    doExport(p.id, null);
  }
  var fileInput;
  function pickImport() {
    if (!fileInput) {
      fileInput = h('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-hidden': 'true' });
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        if (!f) { return; }
        if (f.size > C.limits.importBytes) { infoBox('Import nicht möglich', 'Die Datei ist zu groß (maximal 1 MB).'); return; }
        var rd = new FileReader();
        rd.onerror = function () { infoBox('Import nicht möglich', 'Die Datei konnte nicht gelesen werden.'); };
        rd.onload = function () {
          var v = S.parseImport(String(rd.result), f.size);
          if (!v.ok) { infoBox('Import abgelehnt', v.error + ' Deine vorhandenen Daten wurden nicht verändert.'); return; }
          confirmImport(v);
        };
        rd.readAsText(f);
      });
      document.body.appendChild(fileInput);
    }
    fileInput.click();
  }
  function confirmImport(v) {
    var c = S.findConflict(v.profile), p = v.profile;
    var lines = [
      'Profil: ' + p.name,
      'Spielstände: ' + p.saves.length + ', Bestenlisten-Einträge: ' + v.highscores.length,
      'Gespielt: ' + p.stats.games + ' Projekte, davon ' + p.stats.wins + ' gewonnen'
    ];
    var info = h('ul', null, lines.map(function (l) { return h('li', { text: l }); }));
    function run(mode) {
      var r = S.importValidated(v, mode);
      if (!r.ok) { infoBox('Import fehlgeschlagen', r.error + ' Deine vorhandenen Daten wurden nicht verändert.'); return; }
      st.game = null; st.pending = null; st.profile = PR.active();
      if (r.saved) { toast('📥 Import erfolgreich: ' + p.name + ' (' + r.added + ' neu, ' + r.updated + ' aktualisiert).'); }
      else { toast('Import erledigt, aber nicht dauerhaft gespeichert. Bitte exportieren.', true); }
      show('home');
    }
    if (c.sameId) {
      modal('Profil existiert bereits', [
        'Ein Profil mit derselben Kennung ist schon vorhanden („' + c.sameId.name + '“).', info,
        'Zusammenführen übernimmt nur neuere Stände und ersetzt nichts Neueres. „Als Kopie“ legt ein zusätzliches Profil an.'
      ], [{ label: 'Abbrechen' }, { label: 'Als Kopie importieren', fn: function () { run('copy'); } }, { label: 'Zusammenführen', cls: 'primary', fn: function () { run('merge'); } }]);
    } else {
      modal('Spielstand importieren?', [info, c.sameName ? 'Ein anderes Profil heißt ebenfalls so. Der Import wird als eigenes, getrenntes Profil angelegt.' : 'Es wird ein neues Profil angelegt.'],
        [{ label: 'Abbrechen' }, { label: 'Importieren', cls: 'primary', fn: function () { run('copy'); } }]);
    }
  }

  /* ---------- Navigation ---------- */
  function applyMotion() {
    var m = S.db.settings.motion, r;
    if (m === 'on') { r = true; }
    else if (m === 'off') { r = false; }
    else { r = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    document.body.classList.toggle('reduce', r);
    P.Scene.setReduced(r);
  }
  function setZl(z) { document.body.setAttribute('data-zl', String(P.zombieLevel(z).idx)); }

  function show(screen) {
    /* laufendes Spiel beim Verlassen sichern */
    if (st.screen === 'game' && screen !== 'game' && st.game && st.profile && st.game.status === 'playing') { PR.upsertAuto(st.profile, st.game); }
    if (screen !== st.screen && (screen === 'settings' || screen === 'load')) { st.from = (st.screen === 'game' && st.game && st.game.status === 'playing') ? 'game' : 'home'; }
    st.screen = screen;
    st.profile = PR.active();
    P.Scene.stop();
    clear(view);
    var holder = $('stageHolder');
    holder.appendChild(stageEl);
    var map = { welcome: renderWelcome, home: renderHome, profiles: renderProfiles, scenarios: renderScenarios, game: renderGame, result: renderResult, load: renderLoad, scores: renderScores, settings: renderSettings, help: renderHelp, achievements: renderAchievements };
    if (screen !== 'game') { setZl(screen === 'result' && st.game ? st.game.stats.zombie : 10); }
    (map[screen] || renderHome)(view);
    if (P.Audio) { P.Audio.setScreen(st.screen === 'game' && !st.game ? 'home' : st.screen); }
    window.scrollTo(0, 0);
    $('btnHome').hidden = (screen === 'home' || screen === 'welcome');
  }
  UI.show = show;

  function backBtn(to) { return btn('◀ Zurück', 'small', function () { show(to || 'home'); }); }
  function head(title, back) {
    return h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:8px' }, [h('h2', { text: title, style: 'margin:0' }), backBtn(back)]);
  }

  /* ---------- Startseite ---------- */
  function hero() {
    return h('div', { class: 'hero' }, [
      h('div', { class: 'logo' }, ['PROJECT ', h('span', { text: 'ZOMBIE' }), ' APOCALYPSE']),
      h('div', { class: 'sub', text: 'Survive the Project. Defeat the Chaos.' })
    ]);
  }
  function showStage(z, msg) {
    stageEl.hidden = false;
    P.Scene.set({ zombie: z, energy: 100, progress: 0 }, 1, C.weeks, 'play');
    $('ticker').textContent = msg || '';
    P.Scene.setInteractive(true); /* nur im Hauptmenü: Figuren anfassen und anklicken */
    P.Scene.start();
  }

  function renderWelcome(v) {
    v.appendChild(hero());
    v.appendChild(stageEl); showStage(12, 'Willkommen im Büro. Bitte nicht die Kollegen füttern.');
    var inp = h('input', { class: 'input', type: 'text', maxlength: String(C.limits.name), autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', placeholder: 'z. B. Captain Chaos', 'aria-label': 'Überlebensname' });
    var err = h('p', { class: 'muted', text: 'Bitte verwende einen Fantasienamen und keine echten Namen oder personenbezogene Angaben.' });
    function go() {
      var r = PR.create(inp.value);
      if (!r.ok) { err.textContent = r.error; err.style.color = 'var(--bad)'; inp.focus(); return; }
      show('home');
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    v.appendChild(h('div', { class: 'panel' }, [
      h('h3', { text: 'Wie lautet dein Überlebensname?' }),
      h('p', { class: 'muted', text: 'Beispiele: Captain Chaos, Zombie Hunter, Lord Deadline, Project Slayer' }),
      inp, err,
      h('div', { class: 'row' }, [btn('🧟 Los geht’s', 'primary', go), btn('📥 Spielstand importieren', '', pickImport)])
    ]));
    if (S.notice) { v.appendChild(h('div', { class: 'panel', text: S.notice })); }
  }

  function renderHome(v) {
    var p = PR.active();
    if (!p) { return renderWelcome(v); }
    v.appendChild(hero());
    v.appendChild(stageEl);
    showStage(14, P.Msg.pickFrom('calm'));
    var auto = PR.autoSave(p), canCont = auto && auto.game.status === 'playing';
    var s = p.stats;
    v.appendChild(h('div', { class: 'panel' }, [
      h('h3', { text: 'Willkommen, ' + p.name + '!' }),
      h('div', { class: 'muted', text: 'Projekte: ' + s.games + '  ·  Gewonnen: ' + s.wins + '  ·  Verloren: ' + s.losses + '  ·  Bestwert: ' + s.bestScore })
    ]));
    if (S.notice) { v.appendChild(h('div', { class: 'panel', text: S.notice })); }
    var items = [];
    if (canCont) {
      var g = auto.game;
      items.push(btn('▶ Spiel fortsetzen (' + P.SCENARIO_BY_ID[g.scenario].title + ', Woche ' + g.week + ')', 'primary', continueGame));
    }
    items.push(btn('🆕 Neues Spiel', canCont ? '' : 'primary', function () { show('scenarios'); }));
    items.push(btn('📂 Spiel laden', '', function () { show('load'); }));
    items.push(btn('👥 Profile', '', function () { show('profiles'); }));
    items.push(btn('🏆 Bestenliste', '', function () { show('scores'); }));
    items.push(btn('🎖️ Erfolge', '', function () { show('achievements'); }));
    items.push(btn('📤 Spielstand exportieren', '', exportActive));
    items.push(btn('📥 Spielstand importieren', '', pickImport));
    items.push(btn('⚙️ Einstellungen', '', function () { show('settings'); }));
    items.push(btn('❓ Spielanleitung', '', function () { show('help'); }));
    v.appendChild(h('div', { class: 'menu' }, items));
  }

  /* ---------- Profile ---------- */
  function renderProfiles(v) {
    v.appendChild(head('Profile', 'home'));
    var list = h('div', { class: 'grid' });
    var act = PR.active();
    PR.list().forEach(function (p) {
      var isAct = act && act.id === p.id;
      list.appendChild(h('div', { class: 'card' }, [
        h('h3', { text: (isAct ? '✅ ' : '') + p.name }),
        h('div', { class: 'muted', text: 'Kennung …' + p.id.slice(-4) + ' · Projekte: ' + p.stats.games + ' · Siege: ' + p.stats.wins + ' · Bestwert: ' + p.stats.bestScore }),
        h('div', { class: 'row', style: 'margin-top:8px' }, [
          btn(isAct ? 'Aktiv' : 'Wählen', isAct ? '' : 'primary small', function () { switchProfile(p.id); }, { disabled: isAct }),
          btn('✏️ Umbenennen', 'small', function () {
            askName('Profil umbenennen', p.name, 'Speichern', function (val) { var r = PR.rename(p.id, val); if (!r.ok) { return r; } toast('Profil umbenannt.'); show('profiles'); });
          }),
          btn('📤', 'small', function () { doExport(p.id, null); }, { 'aria-label': 'Profil exportieren', title: 'Profil exportieren' }),
          btn('🗑️ Löschen', 'small danger', function () {
            confirmBox('Profil löschen?', 'Das Profil „' + p.name + '“ wird mit allen Spielständen, Erfolgen und Bestenlisten-Einträgen unwiderruflich gelöscht. Tipp: Vorher exportieren.', 'Endgültig löschen', function () {
              if (st.game && st.profile && st.profile.id === p.id) { st.game = null; }
              PR.remove(p.id); toast('Profil gelöscht.'); show(PR.list().length ? 'profiles' : 'welcome');
            }, true);
          })
        ])
      ]));
    });
    v.appendChild(list);
    v.appendChild(h('div', { class: 'row', style: 'margin-top:14px' }, [
      btn('➕ Neues Profil', 'primary', function () {
        askName('Neues Profil', '', 'Anlegen', function (val) {
          if (st.game && st.profile && st.game.status === 'playing') { PR.upsertAuto(st.profile, st.game); }
          var r = PR.create(val); if (!r.ok) { return r; }
          st.game = null; st.pending = null; toast('Profil „' + r.profile.name + '“ angelegt.'); show('home');
        });
      }),
      btn('📥 Importieren', '', pickImport)
    ]));
  }
  function switchProfile(id) {
    if (st.game && st.profile && st.game.status === 'playing') { PR.upsertAuto(st.profile, st.game); }
    st.game = null; st.pending = null;
    PR.select(id);
    toast('Profil gewechselt.');
    show('home');
  }

  /* ---------- Projektauswahl ---------- */
  function stars(n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
  function renderScenarios(v) {
    v.appendChild(head('Projekt wählen', 'home'));
    var grid = h('div', { class: 'grid' });
    P.SCENARIOS.forEach(function (sc) {
      var s = {};
      P.STATS.forEach(function (k) { s[k] = sc.start && sc.start[k] !== undefined ? sc.start[k] : C.start[k]; });
      grid.appendChild(h('div', { class: 'card' }, [
        h('h3', { text: sc.icon + ' ' + sc.title }),
        h('div', { class: 'stars', text: stars(sc.diff) + ' ' + sc.diffName }),
        h('p', { text: sc.desc }),
        h('p', { class: 'muted', text: '⚠ ' + sc.challenge }),
        h('div', { class: 'muted', text: 'Start: 💰 ' + s.budget + '  ⚡ ' + s.energy + '  🤝 ' + s.trust + '  🧟 ' + s.zombie + '  📈 ' + s.progress + ' %  ·  ' + (sc.weeks || C.weeks) + ' Wochen' }),
        h('div', { style: 'margin-top:10px' }, [btn('▶ Projekt starten', 'primary', function () { startGame(sc.id); })])
      ]));
    });
    v.appendChild(grid);
  }

  function startGame(id) {
    var p = PR.active();
    if (!p) { show('welcome'); return; }
    var auto = PR.autoSave(p);
    function go() {
      st.game = G.newGame(id); st.pending = null; st.profile = p;
      st.ticker = P.Msg.forState(st.game);
      PR.upsertAuto(p, st.game);
      show('game');
    }
    if (auto && auto.game.status === 'playing') {
      confirmBox('Neues Projekt starten?', 'Dein laufendes Projekt (automatischer Spielstand) wird ersetzt. Manuell gespeicherte Spielstände bleiben erhalten.', 'Neu starten', go);
    } else { go(); }
  }
  function continueGame() {
    var p = PR.active(), auto = p && PR.autoSave(p);
    if (!auto || auto.game.status !== 'playing') { toast('Es gibt kein laufendes Spiel.', true); return; }
    loadGame(p, auto);
  }
  function loadGame(p, save) {
    if (st.game && st.profile && st.game.status === 'playing' && st.profile.id !== p.id) { PR.upsertAuto(st.profile, st.game); }
    if (PR.active() && PR.active().id !== p.id) { PR.select(p.id); }
    st.game = JSON.parse(JSON.stringify(save.game));
    st.pending = null; st.profile = p; st.lastAch = [];
    st.ticker = st.game.status === 'playing' ? P.Msg.forState(st.game) : P.Msg.pickFrom(st.game.status === 'won' ? 'win' : 'lose_' + st.game.reason);
    if (st.game.status === 'playing') { show('game'); } else { show('result'); }
  }

  /* ---------- Spielbildschirm ---------- */
  var ORDER = ['budget', 'energy', 'trust', 'zombie', 'progress'];
  function buildHud() {
    var wrap = h('div', { id: 'hud' });
    st.hud = {};
    var wk = h('div', { class: 'stat' }, [h('div', { class: 'lab', text: '📅 Projektwoche' }), h('div', { class: 'val', id: 'hudWeek' }), h('div', { class: 'lvl', id: 'hudScen' })]);
    wrap.appendChild(wk);
    ORDER.forEach(function (k) {
      var info = P.STAT_INFO[k];
      var val = h('div', { class: 'val', text: '0' }), fill = h('div', { class: 'fill' }), lvl = k === 'zombie' ? h('div', { class: 'lvl' }) : null;
      var tile = h('div', { class: 'stat ' + k, title: info.label }, [h('div', { class: 'lab', text: info.icon + ' ' + info.label }), val, h('div', { class: 'bar' }, fill), lvl]);
      st.hud[k] = { tile: tile, val: val, fill: fill, lvl: lvl, cur: null };
      wrap.appendChild(tile);
    });
    return wrap;
  }
  function setStat(k, to, instant) {
    var ref = st.hud[k], from = ref.cur === null ? to : ref.cur;
    ref.cur = to;
    ref.fill.style.width = to + '%';
    var crit = (k === 'zombie') ? to >= 61 : (k === 'progress' ? false : to < 20);
    ref.tile.classList.toggle('crit', crit);
    if (ref.lvl) { ref.lvl.textContent = P.zombieLevel(to).name; }
    if (instant || reduced() || from === to) { ref.val.textContent = String(to); return; }
    var t0 = null;
    function step(now) {
      if (t0 === null) { t0 = now; }
      var f = Math.min(1, (now - t0) / 600);
      ref.val.textContent = String(Math.round(from + (to - from) * f));
      if (f < 1) { window.requestAnimationFrame(step); }
    }
    window.requestAnimationFrame(step);
  }
  function pop(k, d) {
    if (!d) { return; }
    var good = k === 'zombie' ? d < 0 : d > 0;
    var s = h('span', { class: 'pop ' + (good ? 'good' : 'bad'), text: sgn(d) });
    st.hud[k].tile.appendChild(s);
    setTimeout(function () { if (s.parentNode) { s.parentNode.removeChild(s); } }, 1800);
  }
  function updateHud(instant, delta) {
    var g = st.game;
    ORDER.forEach(function (k) { setStat(k, g.stats[k], instant); });
    if (delta) { ORDER.forEach(function (k) { pop(k, g.stats[k] - delta[k]); }); }
    $('hudWeek').textContent = g.week + ' / ' + g.weeksTotal;
    $('hudScen').textContent = P.SCENARIO_BY_ID[g.scenario].title;
    setZl(g.stats.zombie);
    if (P.Audio) { P.Audio.setLevel(g.stats.zombie, !!instant || g.status !== 'playing'); }
    P.Scene.set(g.stats, g.week, g.weeksTotal, g.status === 'won' ? 'win' : (g.status === 'lost' ? 'lose' : 'play'));
  }

  function chipClass(k, d) { return d === 0 ? 'neutral' : ((k === 'zombie' ? d < 0 : d > 0) ? 'good' : 'bad'); }
  function previewChips(opt) {
    var mode = S.db.settings.preview;
    if (mode === 'none') { return null; }
    var d = G.preview(st.game, opt), box = h('div', { class: 'chips' });
    ['progress', 'budget', 'energy', 'trust', 'zombie'].forEach(function (k) {
      var v = d[k];
      if (!v) { return; }
      var txt;
      if (mode === 'numbers') { txt = P.STAT_INFO[k].icon + ' ' + sgn(v); }
      else {
        var a = Math.abs(v) >= 8 ? 2 : (Math.abs(v) >= 3 ? 1 : 0);
        if (!a) { return; }
        txt = P.STAT_INFO[k].icon + ' ' + (v > 0 ? '▲' : '▼').repeat(a);
      }
      box.appendChild(h('span', { class: 'chip ' + chipClass(k, v), text: txt, title: P.STAT_INFO[k].label }));
    });
    return box.childNodes.length ? box : null;
  }
  function deltaChips(d) {
    var box = h('div', { class: 'chips' });
    ['progress', 'budget', 'energy', 'trust', 'zombie'].forEach(function (k) {
      if (d[k]) { box.appendChild(h('span', { class: 'chip ' + chipClass(k, d[k]), text: P.STAT_INFO[k].icon + ' ' + P.STAT_INFO[k].label + ' ' + sgn(d[k]) })); }
    });
    if (!box.childNodes.length) { box.appendChild(h('span', { class: 'chip neutral', text: 'Keine Veränderung' })); }
    return box;
  }

  function renderEventArea() {
    var box = st.ev, g = st.game;
    clear(box);
    if (st.pending) {
      var r = st.pending;
      var card = h('div', { class: 'eventcard result' }, [
        h('span', { class: 'cat', text: 'Deine Entscheidung' }),
        h('h3', { text: r.event.title }),
        h('div', { class: 'res-title', text: '➜ ' + r.option.label }),
        h('div', { class: 'quote', text: '„' + r.option.res + '“' }),
        h('div', { class: 'sect', text: 'Auswirkungen der Entscheidung' }), deltaChips(r.delta)
      ]);
      var dr = r.drift, any = ORDER.some(function (k) { return dr[k]; });
      if (any) { card.appendChild(h('div', { class: 'sect', text: 'Wochenroutine (Betrieb, Müdigkeit, wachsendes Chaos)' })); card.appendChild(deltaChips(dr)); }
      if (r.newFlags.length) { card.appendChild(h('div', { class: 'sect', text: '⏳ Das wird dich später einholen … (siehe „Offene Risiken“).' })); }
      var last = g.status !== 'playing';
      card.appendChild(h('div', { style: 'margin-top:12px' }, [btn(last ? '🏁 Ergebnis ansehen ▶' : 'Weiter zur nächsten Woche ▶', 'primary', function () { nextStep(); }, { id: 'btnNext' })]));
      box.appendChild(card);
      var nb = card.querySelector('#btnNext'); if (nb) { setTimeout(function () { nb.focus(); }, 0); }
      return;
    }
    var ev = G.event(g), cat = P.CATEGORIES[ev.cat];
    snd(ev.cond && ev.cond.flag ? 'rumble' : 'card');
    var opts = h('div', { class: 'opts' });
    ev.opts.forEach(function (o, i) {
      var b = h('button', { type: 'button', class: 'opt', onclick: function () { choose(i); } }, [
        h('span', { class: 'k', text: 'ABC'.charAt(i) }), h('span', { class: 'lbl', text: o.label }), previewChips(o)
      ]);
      opts.appendChild(b);
    });
    box.appendChild(h('div', { class: 'eventcard' }, [
      h('span', { class: 'cat', text: cat.icon + ' ' + cat.name + ' · Woche ' + g.week }),
      h('h3', { text: ev.title }), h('div', { class: 'txt', text: ev.text }), opts
    ]));
    renderRisks(box);
  }
  function renderRisks(box) {
    var keys = Object.keys(st.game.flags);
    if (!keys.length) { return; }
    var wrap = h('div', { class: 'risks' }, [h('span', { class: 'muted', text: '⏳ Offene Risiken:' })]);
    keys.forEach(function (k) { wrap.appendChild(h('span', { class: 'risk', text: Object.prototype.hasOwnProperty.call(P.FLAGS, k) ? P.FLAGS[k] : k })); });
    box.appendChild(wrap);
  }

  function renderHistory() {
    var ul = $('history'), g = st.game;
    if (!ul) { return; }
    clear(ul);
    if (!g.history.length) { ul.appendChild(h('li', { class: 'muted', text: 'Noch keine Entscheidungen. Der Spaß beginnt gleich.' })); return; }
    g.history.slice().reverse().forEach(function (e) {
      var ev = P.EVENT_BY_ID[e.e];
      if (!ev) { return; }
      var bits = ORDER.filter(function (k) { return e.d[k]; }).map(function (k) { return P.STAT_INFO[k].icon + sgn(e.d[k]); }).join(' ');
      ul.appendChild(h('li', { text: 'Woche ' + e.w + ': ' + ev.title + ' ➜ ' + ev.opts[e.o].label + '  (' + bits + ')' }));
    });
  }

  function renderGame(v) {
    var g = st.game;
    if (!g) { show('home'); return; }
    v.appendChild(buildHud());
    var layout = h('div', { id: 'gameLayout' });
    var stageBox = h('div', { class: 'g-stage' }, stageEl);
    st.ev = h('div', { class: 'g-event' });
    var hist = h('details', { class: 'panel g-hist', open: true }, [h('summary', { text: '📜 Ereignisverlauf' }), h('ol', { id: 'history' })]);
    var bar = h('div', { class: 'g-bar' }, h('div', { id: 'bottombar' }, [
      btn('💾 Spiel speichern', '', manualSave), btn('📂 Spiel laden', '', function () { show('load'); }),
      btn('📤 Exportieren', '', exportActive), btn('🏠 Hauptmenü', '', function () { show('home'); }),
      btn('⚙️ Einstellungen', '', function () { show('settings'); }),
      UI.hasLibrary ? h('a', { class: 'btn', href: '../../', text: '📚 Bibliothek', onclick: function () { if (st.game && st.profile && st.game.status === 'playing') { PR.upsertAuto(st.profile, st.game); } } }) : null
    ]));
    layout.appendChild(stageBox); layout.appendChild(st.ev); layout.appendChild(hist); layout.appendChild(bar);
    v.appendChild(layout);
    stageEl.hidden = false;
    $('ticker').textContent = st.ticker || P.Msg.forState(g);
    updateHud(true);
    renderEventArea();
    renderHistory();
    P.Scene.start();
  }

  function choose(i) {
    var g = st.game, p = st.profile;
    if (!g || st.pending || g.status !== 'playing') { return; }
    var before = {};
    P.STATS.forEach(function (k) { before[k] = g.stats[k]; });
    var r = G.decide(g, i);
    if (!r) { return; }
    st.pending = r;
    st.lastAch = [];
    if (g.status === 'playing') { PR.upsertAuto(p, g); }
    else { st.lastAch = PR.finishGame(p, g); }
    playDecision(i, before, g.stats, r.newFlags.length > 0);
    var newWeekMsg = P.Msg.forState(g);
    st.ticker = g.status === 'playing' ? newWeekMsg : P.Msg.pickFrom(g.status === 'won' ? 'win' : 'lose_' + g.reason);
    $('ticker').textContent = st.ticker;
    updateHud(false, before);
    renderEventArea();
    renderHistory();
    if (!S.available || S.lastError) { /* Warnhinweis erscheint über onSaveResult */ }
  }
  /* Klangfolge nach einer Entscheidung: Bestätigung, Tendenz, ggf. neues Risiko oder Warnung */
  function isCrit(k, v) { return k === 'zombie' ? v >= 61 : (k === 'progress' ? false : v < 20); }
  function playDecision(i, before, after, newRisk) {
    snd(['decA', 'decB', 'decC'][i] || 'decA');
    var good = 0, bad = 0, crit = false;
    ORDER.forEach(function (k) {
      var d = after[k] - before[k];
      if (d) { if (k === 'zombie' ? d < 0 : d > 0) { good++; } else { bad++; } }
      if (isCrit(k, after[k]) && !isCrit(k, before[k])) { crit = true; }
    });
    if (good || bad) { snd(good >= bad ? 'up' : 'down', 0.3); }
    if (newRisk) { snd('stamp', 0.75); }
    if (crit && st.game.status === 'playing') { snd('alarm', 1.1); }
  }
  function nextStep() {
    st.pending = null;
    if (st.game.status !== 'playing') {
      snd(st.game.status === 'won' ? 'win' : 'lose');
      if (st.lastAch.length) { snd('ach', st.game.status === 'won' ? 3.6 : 4.2); }
      show('result'); return;
    }
    renderEventArea();
    window.scrollTo(0, 0);
  }

  function manualSave() {
    var p = st.profile, g = st.game;
    if (!p || !g) { return; }
    var r = PR.saveManual(p, g);
    if (!r.ok) { toast(r.error, true); return; }
    if (r.saved) { snd('save'); toast('💾 Spielstand gespeichert (Woche ' + g.week + ').'); }
    else { offerExport('Der Spielstand konnte nicht im Browser gespeichert werden.'); }
  }
  function offerExport(reason) {
    modal('Speichern nicht möglich', [reason + ' Du kannst deinen Fortschritt jetzt als JSON-Datei sichern.'],
      [{ label: 'Später' }, { label: '📤 Jetzt exportieren', cls: 'primary', fn: exportActive }]);
  }

  /* ---------- Ergebnis ---------- */
  function renderResult(v) {
    var g = st.game, p = st.profile;
    if (!g || g.status === 'playing') { show('home'); return; }
    var win = g.status === 'won', sc = P.SCENARIO_BY_ID[g.scenario];
    v.appendChild(h('div', { class: 'panel result-head' }, [
      h('div', { class: 'big ' + (win ? 'win' : 'lose'), text: win ? '🏆 Projekt gerettet!' : '💀 Projekt gescheitert' }),
      h('div', { text: G.reasonText(g.reason) }),
      h('p', { class: 'quote', text: '„' + (st.ticker && st.ticker.length ? st.ticker : P.Msg.pickFrom(win ? 'win' : 'lose_' + g.reason)) + '“' })
    ]));
    v.appendChild(stageEl); stageEl.hidden = false;
    P.Scene.set(g.stats, g.week, g.weeksTotal, win ? 'win' : 'lose'); P.Scene.start();
    var rows = [
      ['Spieler', p ? p.name : ''], ['Projekt', sc.title], ['Ergebnis', win ? 'Erfolg' : 'Misserfolg'],
      ['Projektfortschritt', g.stats.progress + ' %'], ['Verbleibendes Budget', g.stats.budget], ['Teamenergie', g.stats.energy],
      ['Stakeholder-Vertrauen', g.stats.trust], ['Zombie-Level', g.stats.zombie + ' (' + P.zombieLevel(g.stats.zombie).name + ')'],
      ['Entscheidungen', g.decisions], ['Projektwoche', g.week + ' von ' + g.weeksTotal]
    ];
    var t1 = h('table', null, rows.map(function (r) { return h('tr', null, [h('th', { text: r[0] }), h('td', { text: String(r[1]) })]); }));
    var res = g.result || G.score(g);
    var t2 = h('table', null, res.parts.map(function (r) { return h('tr', null, [h('th', { text: r.label }), h('td', { text: sgn(r.v) })]); }));
    t2.appendChild(h('tr', null, [h('th', { text: 'Schwierigkeitsfaktor' }), h('td', { text: '× ' + res.mult })]));
    v.appendChild(h('div', { class: 'grid', style: 'margin-top:14px' }, [
      h('div', { class: 'panel' }, [h('h3', { text: 'Ergebnis' }), t1]),
      h('div', { class: 'panel' }, [h('h3', { text: 'Gesamtscore' }), h('div', { class: 'score', text: String(res.total) }), t2])
    ]));
    if (st.lastAch.length) {
      var ach = h('div', { class: 'panel' }, [h('h3', { text: '🎖️ Neue Erfolge' })]);
      st.lastAch.forEach(function (id) {
        P.ACHIEVEMENTS.forEach(function (a) { if (a.id === id) { ach.appendChild(h('div', { class: 'ach' }, [h('span', { class: 'ic', text: a.icon }), h('div', null, [h('b', { text: a.name }), h('div', { class: 'muted', text: a.desc })])])); } });
      });
      v.appendChild(ach);
    }
    v.appendChild(h('div', { class: 'row' }, [
      btn('🔁 Nochmal: ' + sc.title, 'primary', function () { startGame(g.scenario); }),
      btn('🆕 Anderes Projekt', '', function () { show('scenarios'); }),
      btn('🏆 Bestenliste', '', function () { scoreFilterScen = g.scenario; show('scores'); }),
      btn('📤 Exportieren', '', exportActive),
      btn('🏠 Hauptmenü', '', function () { show('home'); })
    ]));
  }

  /* ---------- Spiel laden ---------- */
  function statusTag(g) {
    return h('span', { class: 'tag ' + (g.status === 'won' ? 'win' : (g.status === 'lost' ? 'lose' : 'play')), text: g.status === 'won' ? 'Gewonnen' : (g.status === 'lost' ? 'Verloren' : 'Läuft') });
  }
  function renderLoad(v) {
    v.appendChild(head('📂 Spiel laden', st.from || 'home'));
    var all = PR.allSaves();
    if (!all.length) { v.appendChild(h('div', { class: 'panel', text: 'Noch keine Spielstände vorhanden. Starte ein neues Spiel oder importiere eine Datei.' })); v.appendChild(btn('📥 Spielstand importieren', '', pickImport)); return; }
    var list = h('div', { class: 'savelist' });
    all.forEach(function (x) {
      var g = x.save.game, sc = P.SCENARIO_BY_ID[g.scenario];
      list.appendChild(h('div', { class: 'card save' }, [
        h('div', { class: 'info' }, [
          h('div', null, [statusTag(g), h('span', { class: 'tag', text: x.save.kind === 'auto' ? 'Automatisch' : 'Manuell' }), h('b', { text: x.profile.name })]),
          h('div', { text: sc.title + ' · Woche ' + g.week + '/' + g.weeksTotal + ' · Fortschritt ' + g.stats.progress + ' %' }),
          h('div', { class: 'muted', text: 'Gespeichert: ' + fmtDate(x.save.savedAt) })
        ]),
        h('div', { class: 'row' }, [
          btn(g.status === 'playing' ? '▶ Laden' : '👁 Ansehen', 'primary small', function () { loadGame(x.profile, x.save); }),
          btn('📤', 'small', function () { doExport(x.profile.id, x.save.id); }, { 'aria-label': 'Exportieren', title: 'Diesen Spielstand exportieren' }),
          btn('🗑️', 'small danger', function () {
            confirmBox('Spielstand löschen?', 'Dieser Spielstand wird unwiderruflich gelöscht.', 'Löschen', function () { PR.removeSave(x.profile, x.save.id); show('load'); }, true);
          }, { 'aria-label': 'Löschen', title: 'Löschen' })
        ])
      ]));
    });
    v.appendChild(list);
    v.appendChild(h('div', { class: 'row', style: 'margin-top:12px' }, [btn('📥 Spielstand importieren', '', pickImport)]));
  }

  /* ---------- Bestenliste ---------- */
  function renderScores(v) {
    v.appendChild(head('🏆 Bestenliste', 'home'));
    var sel = h('select', { class: 'input', 'aria-label': 'Projekt filtern', style: 'max-width:340px' }, [h('option', { value: '', text: 'Alle Projekte' })]);
    P.SCENARIOS.forEach(function (sc) { sel.appendChild(h('option', { value: sc.id, text: sc.title })); });
    sel.value = scoreFilterScen;
    sel.addEventListener('change', function () { scoreFilterScen = sel.value; show('scores'); });
    v.appendChild(h('div', { class: 'panel' }, [h('div', { class: 'row' }, [h('label', { text: 'Projekt: ' }), sel]),
      h('div', { class: 'muted', text: 'Sortierung: Punkte absteigend, bei Gleichstand höherer Fortschritt, dann der ältere Eintrag. Nur lokale Daten dieses Browsers.' })]));
    var list = PR.scores(scoreFilterScen, null).slice(0, 25);
    if (!list.length) { v.appendChild(h('div', { class: 'panel', text: 'Noch keine Einträge. Schließe ein Projekt ab, um die Liste zu füllen.' })); return; }
    var act = PR.active();
    var tb = h('table', null, [h('tr', null, ['#', 'Spieler', 'Projekt', 'Punkte', 'Ergebnis', 'Woche', 'Datum'].map(function (t) { return h('th', { text: t }); }))]);
    list.forEach(function (e, i) {
      tb.appendChild(h('tr', { class: act && act.id === e.pid ? 'me' : '' }, [
        h('td', { text: String(i + 1) }), h('td', { text: e.name }), h('td', { text: P.SCENARIO_BY_ID[e.scen].title }), h('td', { text: String(e.score) }),
        h('td', { text: e.win ? '🏆 Erfolg' : '💀 ' + e.prog + ' %' }), h('td', { text: String(e.week) }), h('td', { text: fmtDate(e.date) })
      ]));
    });
    v.appendChild(h('div', { class: 'panel tablewrap' }, tb));
  }

  function renderAchievements(v) {
    v.appendChild(head('🎖️ Erfolge', 'home'));
    var p = PR.active();
    var box = h('div', { class: 'panel' });
    P.ACHIEVEMENTS.forEach(function (a) {
      var got = p && p.achievements[a.id];
      box.appendChild(h('div', { class: 'ach' + (got ? '' : ' off') }, [h('span', { class: 'ic', text: got ? a.icon : '🔒' }), h('div', null, [h('b', { text: a.name }), h('div', { class: 'muted', text: a.desc + (got ? ' · erreicht am ' + fmtDate(got) : '') })])]));
    });
    v.appendChild(box);
  }

  /* ---------- Einstellungen ---------- */
  function select(label, key, options) {
    var sel = h('select', { class: 'input', 'aria-label': label }, options.map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
    sel.value = S.db.settings[key];
    sel.addEventListener('change', function () { S.db.settings[key] = sel.value; S.save(); applyMotion(); toast('Einstellung gespeichert.'); });
    return h('label', { class: 'field' }, [label, sel]);
  }
  /* ---------- Ton ---------- */
  function updateSoundBtn() {
    var b = $('btnSound'), on = P.Audio && P.Audio.isOn();
    if (!b) { return; }
    if (!P.Audio || !P.Audio.supported) { b.hidden = true; return; }
    var wait = P.Audio.waiting();
    b.textContent = wait ? '🔊 Klick für Ton' : (on ? '🔊' : '🔇');
    b.classList.toggle('hint', wait);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', wait ? 'Ton starten' : (on ? 'Ton ausschalten' : 'Ton einschalten'));
    b.title = wait ? 'Der Browser startet Ton erst nach einem Klick' : (on ? 'Ton ausschalten' : 'Ton einschalten');
    var cb = $('sndOn'); if (cb) { cb.checked = !!on; }
  }
  function soundPanel() {
    var A = P.Audio;
    if (!A || !A.supported) { return h('div', { class: 'panel' }, [h('h3', { text: '🔊 Ton' }), h('p', { class: 'muted', text: 'Dieser Browser unterstützt keine Tonausgabe. Das Spiel läuft ohne Ton.' })]); }
    var c = A.cfg();
    var cb = h('input', { type: 'checkbox', id: 'sndOn' }); cb.checked = c.on;
    cb.addEventListener('change', function () { A.setEnabled(cb.checked); updateSoundBtn(); if (cb.checked) { snd('click'); } });
    function slider(label, key) {
      var r = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(c[key] * 100)), 'aria-label': label });
      var out = h('span', { class: 'muted', text: r.value + ' %' });
      r.addEventListener('input', function () { out.textContent = r.value + ' %'; A.setVolume(key, +r.value / 100); });
      if (key === 'sfx') { r.addEventListener('change', function () { snd('decB'); }); }
      return h('label', { class: 'field' }, [h('span', null, [label + ' ', out]), r]);
    }
    return h('div', { class: 'panel' }, [
      h('h3', { text: '🔊 Ton' }),
      h('label', { class: 'row', style: 'gap:8px' }, [cb, 'Musik und Geräusche an']),
      h('div', { class: 'grid' }, [slider('Gesamt', 'master'), slider('Musik', 'music'), slider('Effekte', 'sfx'), slider('Büro-Geräusche', 'amb')]),
      h('div', { class: 'row', style: 'margin-top:8px' }, [btn('🧟 Testton', 'small', function () { snd('brains'); })]),
      h('p', { class: 'muted', text: 'Alle Klänge entstehen live im Browser, es werden keine Dateien geladen. Der Ton startet nach dem ersten Klick oder Tastendruck. Auf dem iPad kann der Stummschalter oder der Lautlos-Modus den Ton unterdrücken. Wichtige Ereignisse sind immer auch sichtbar, das Spiel funktioniert auch ohne Ton.' })
    ]);
  }

  function renderSettings(v) {
    v.appendChild(head('⚙️ Einstellungen', st.from || 'home'));
    var off = h('div', { class: 'panel' }, [h('h3', { text: 'Offline-Status' }), h('div', { class: 'badge', id: 'offBadge2', text: P.PWA.text }), h('p', { class: 'muted', id: 'offDetail', text: P.PWA.detail })]);
    var offBtns = h('div', { class: 'row' });
    if (location.protocol !== 'file:') {
      offBtns.appendChild(btn('🔄 Status prüfen', 'small', function () { P.PWA.check(); }));
      offBtns.appendChild(btn('⬇️ Nach Update suchen', 'small', function () { if (!P.PWA.update()) { toast('Update-Suche nicht möglich.', true); } }));
    }
    off.appendChild(offBtns);
    var store = h('div', { class: 'panel' }, [h('h3', { text: 'Speicher' }),
      h('p', { text: S.available ? '✅ Browser-Speicher verfügbar. Spielstände liegen nur in diesem Browser auf diesem Gerät.' : '⚠️ Browser-Speicher gesperrt. Das Spiel läuft, speichert aber nicht dauerhaft. Bitte regelmäßig exportieren.' }),
      h('p', { class: 'muted', id: 'estimate', text: '' })]);
    if (navigator.storage && navigator.storage.persist) {
      store.appendChild(btn('🔒 Dauerhaften Speicher anfragen', 'small', function () {
        navigator.storage.persist().then(function (ok) { toast(ok ? 'Der Browser schützt die Daten jetzt vor automatischem Löschen.' : 'Der Browser hat die Anfrage nicht bewilligt.', !ok); });
      }));
    }
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(function (e) { var el = $('estimate'); if (el && e && e.usage !== undefined) { el.textContent = 'Belegt: ca. ' + Math.round(e.usage / 1024) + ' KB.'; } });
    }
    var data = h('div', { class: 'panel' }, [h('h3', { text: 'Daten' }), h('div', { class: 'row' }, [
      btn('📤 Aktives Profil exportieren', '', exportActive), btn('📥 Importieren', '', pickImport),
      btn('📝 Export als Text', 'small', function () { var p = PR.active(); if (!p) { return; } var ex = exportJson(p.id, null); if (ex) { showTextExport(ex.json); } }),
      btn('🗑️ Alle Spieldaten löschen', 'danger', function () {
        confirmBox('Alle Daten löschen?', 'Alle Profile, Spielstände, Erfolge und Bestenlisten dieses Spiels werden aus diesem Browser gelöscht. Andere Anwendungen sind nicht betroffen. Tipp: Vorher exportieren.', 'Alles löschen', function () {
          S.wipeAll(); st.game = null; st.profile = null; st.pending = null;
          if (P.Audio) { P.Audio.reset(); updateSoundBtn(); }
          toast('Alle Spieldaten wurden gelöscht.'); show('welcome');
        }, true);
      })
    ])]);
    v.appendChild(h('div', { class: 'grid' }, [
      h('div', { class: 'panel' }, [h('h3', { text: 'Anzeige' }),
        select('Vorschau der Auswirkungen', 'preview', [['trend', 'Tendenz (▲ ▼)'], ['numbers', 'Genaue Zahlen (einfacher)'], ['none', 'Keine Vorschau (schwerer)']]),
        select('Animationen', 'motion', [['auto', 'Automatisch (Systemeinstellung)'], ['on', 'Reduziert'], ['off', 'Volle Animation']])]),
      off, store
    ]));
    v.appendChild(soundPanel());
    v.appendChild(data);
    v.appendChild(h('div', { class: 'panel muted', text: P.NAME + ' · Version ' + P.VERSION + ' · Spielstandformat ' + P.FORMAT_VERSION + ' · Alle Daten bleiben lokal. Es werden keine Daten übertragen.' }));
  }

  function renderHelp(v) {
    v.appendChild(head('❓ Spielanleitung', 'home'));
    var lines = [
      ['Ziel', 'Bringe dein IT-Projekt auf 100 % Fortschritt, bevor die Wochen ablaufen und bevor es zum Zombie-Projekt wird.'],
      ['Ablauf', 'Jede Runde ist eine Projektwoche. Du bekommst ein Ereignis mit drei Optionen. Jede Entscheidung verändert mehrere Kennzahlen. Danach läuft die Wochenroutine: Budget und Energie sinken, das Chaos wächst.'],
      ['Kennzahlen', '💰 Budget, ⚡ Teamenergie, 🤝 Vertrauen und 🧟 Zombie-Level liegen zwischen 0 und 100. 📈 Fortschritt muss 100 erreichen.'],
      ['Zombie-Level', 'Je höher das Chaos, desto langsamer der Fortschritt. Ab 61 leidet zusätzlich die Teamenergie, ab 81 auch Vertrauen und Budget. Bei 100 ist das Spiel verloren.'],
      ['Niederlage', 'Zombie-Level 100, Teamenergie 0, Budget 0, Vertrauen 0 oder Zeit abgelaufen. Ein einzelnes Ereignis wirft dich nie sofort aus dem Spiel: Du bekommst vorher eine Warnung.'],
      ['Sieg', 'Wird der Fortschritt 100 erreicht, zählt das immer zuerst als Erfolg, auch wenn in derselben Woche andere Werte kritisch sind.'],
      ['Langzeitfolgen', 'Manche Entscheidungen (z. B. Prüfung überspringen) hinterlassen ein offenes Risiko. Es wird unter dem Ereignis angezeigt und kann später zurückkommen.'],
      ['Strategie', 'Schnell ist selten billig. Wer nur auf Fortschritt drückt, landet im Chaos. Wer nur vorsichtig ist, verpasst den Termin.'],
      ['Bedienung', 'Maus, Touch oder Tastatur (Tasten 1, 2, 3 wählen die Optionen A, B, C; Enter geht weiter).'],
      ['Ton', 'Musik und Geräusche passen sich dem Zombie-Level an. 🔊 oben schaltet den Ton an oder aus, die Lautstärken stellst du unter „Einstellungen“ ein. Auf dem iPad den Stummschalter beachten.'],
      ['Speichern', 'Nach jeder Entscheidung wird automatisch gespeichert. Zusätzlich gibt es manuelle Spielstände, Export und Import als JSON-Datei.']
    ];
    if (P.Help) { P.Help.render(v, h, reduced()); }
    v.appendChild(h('details', { class: 'panel hlp-rules', open: true }, [h('summary', { text: '📖 Alle Regeln im Überblick' })].concat(lines.map(function (l) { return h('p', null, [h('b', { text: l[0] + ': ' }), l[1]]); }))));
  }

  /* ---------- Start ---------- */
  function onKey(e) {
    if (e.key === 'Escape' && !$('modal').hidden) { var c = modalCancel; closeModal(); if (c) { c(); } return; }
    if (!$('modal').hidden || st.screen !== 'game' || st.pending || !st.game) { return; }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) { return; }
    var n = { '1': 0, '2': 1, '3': 2, a: 0, b: 1, c: 2 }[e.key.toLowerCase()];
    if (n !== undefined) { choose(n); }
  }

  /* Bibliothek nur anbieten, wenn das Spiel in ihrer Ordnerstruktur liegt (…/games/<spiel>/) */
  function inLibrary() {
    var parts = decodeURIComponent(location.pathname).split('/');
    if (/\.html?$/i.test(parts[parts.length - 1]) || parts[parts.length - 1] === '') { parts.pop(); }
    return parts.length >= 2 && parts[parts.length - 2].toLowerCase() === 'games';
  }
  UI.hasLibrary = inLibrary();

  UI.init = function () {
    view = $('view'); stageEl = $('stage');
    if (!UI.hasLibrary) { $('libLink').hidden = true; }
    S.init();
    S.onSaveResult = function (ok) {
      if (!ok) { showBanner(S.lastError || 'Speichern nicht möglich.'); } else { hideBanner(); }
    };
    P.Scene.init($('scene'));
    applyMotion();
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq.addEventListener) { mq.addEventListener('change', applyMotion); }
    }
    $('btnHome').addEventListener('click', function () { show('home'); });
    $('btnSound').addEventListener('click', function () {
      if (!P.Audio) { return; }
      /* Hat genau dieser Klick den Ton erst freigeschaltet, nicht gleich wieder ausschalten */
      if (Date.now() - P.Audio.unlockedAt() < 800) { updateSoundBtn(); return; }
      P.Audio.toggle(); updateSoundBtn(); snd('click');
    });
    if (P.Audio && P.Audio.onChange) { P.Audio.onChange(updateSoundBtn); }
    updateSoundBtn();
    /* Klick-Geräusch für normale Schaltflächen (Entscheidungen haben eigene Klänge) */
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.btn') : null;
      if (t && t.id !== 'btnSound' && !t.disabled) { snd('click'); }
    }, true);
    $('bannerExport').addEventListener('click', exportActive);
    $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) { var c = modalCancel; closeModal(); if (c) { c(); } } });
    document.addEventListener('keydown', onKey);
    P.PWA.onChange(function (w) {
      $('offBadge').textContent = w.text || '';
      $('offBadge').title = w.detail || '';
      var b2 = $('offBadge2'), d2 = $('offDetail');
      if (b2) { b2.textContent = w.text; }
      if (d2) { d2.textContent = w.detail; }
    });
    P.PWA.init();
    if (!S.available) { showBanner(S.lastError); }
    window.addEventListener('beforeunload', function () { if (st.game && st.profile && st.game.status === 'playing' && !st.pending) { PR.upsertAuto(st.profile, st.game); } });
    st.profile = PR.active();
    show(st.profile ? 'home' : 'welcome');
  };

  UI.init();
})(PZA);
