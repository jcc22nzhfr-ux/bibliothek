/*
 * Bibliothek – Anwendungslogik.
 * Reines Browser-JavaScript ohne Abhängigkeiten, keine Netzwerkzugriffe.
 * Gespeichert werden nur: Favoriten, Darstellungsmodus, zuletzt gespielte Spiele.
 */
(function () {
  'use strict';

  var KEYS = {
    favorites: 'bibliothek_favorites_v1',
    theme: 'bibliothek_theme_v1',
    recent: 'bibliothek_recent_v1'
  };
  var PLACEHOLDER = './assets/images/placeholder.svg';
  var RECENT_MAX = 6;

  var STATUS = {
    'available':   { label: 'Verfügbar',      cls: 'status-ok',    hint: '' },
    'coming-soon': { label: 'In Planung',     cls: 'status-soon',  hint: 'In Planung – dieses Spiel kann noch nicht gestartet werden.' },
    'development': { label: 'In Entwicklung', cls: 'status-dev',   hint: 'In Entwicklung – dieses Spiel ist noch nicht spielbar.' },
    'maintenance': { label: 'Wartung',        cls: 'status-maint', hint: 'Vorübergehend nicht verfügbar.' }
  };

  /* ---------- Hilfsfunktionen ---------- */

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text !== undefined && text !== null) { node.textContent = text; }
    return node;
  }

  // Relative Pfade zulassen; Schemata (javascript:, http:, data: …) und absolute Pfade ablehnen.
  function isSafeRelative(p) {
    return typeof p === 'string' && p.trim() !== '' &&
      !/^[a-z][a-z0-9+.\-]*:/i.test(p.trim()) &&
      !/^[\\\/]/.test(p.trim());
  }

  /* ---------- Lokale Speicherung (mit Rückfall auf Arbeitsspeicher) ---------- */

  var storageOk = true;
  var memory = {};

  function storeGet(key) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null && memory[key] !== undefined ? memory[key] : v;
    } catch (e) {
      storageOk = false;
      return memory[key] !== undefined ? memory[key] : null;
    }
  }

  function storeSet(key, value) {
    memory[key] = value;
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      storageOk = false;
    }
    renderNotices();
  }

  function readJson(key, fallback) {
    var raw = storeGet(key);
    if (!raw) { return fallback; }
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }

  /* ---------- Konfiguration prüfen ---------- */

  var problems = [];

  function loadCategories() {
    var src = typeof BIBLIOTHEK_CATEGORIES !== 'undefined' && Array.isArray(BIBLIOTHEK_CATEGORIES) ? BIBLIOTHEK_CATEGORIES : [];
    var out = [];
    src.forEach(function (c, i) {
      if (c && typeof c.id === 'string' && c.id.trim()) {
        out.push({ id: c.id.trim(), icon: typeof c.icon === 'string' ? c.icon : '', description: typeof c.description === 'string' ? c.description : '' });
      } else {
        problems.push('Kategorie ' + (i + 1) + ' hat keinen gültigen Namen und wurde übersprungen.');
      }
    });
    return out;
  }

  function normalizeGame(raw, index, seen) {
    var n = index + 1;
    if (!raw || typeof raw !== 'object') {
      problems.push('Spiel-Eintrag ' + n + ' ist ungültig und wurde übersprungen.');
      return null;
    }
    var id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!/^[a-z0-9][a-z0-9\-]*$/i.test(id)) {
      problems.push('Spiel-Eintrag ' + n + ' hat keine gültige ID und wurde übersprungen.');
      return null;
    }
    if (seen[id]) {
      problems.push('Die ID „' + id + '“ kommt mehrfach vor; der doppelte Eintrag wurde übersprungen.');
      return null;
    }
    var title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) {
      problems.push('Spiel „' + id + '“ hat keinen Titel und wurde übersprungen.');
      return null;
    }
    seen[id] = true;

    var status = raw.status;
    if (!STATUS.hasOwnProperty(status)) {
      problems.push('Spiel „' + id + '“ hat einen unbekannten Status und gilt als nicht verfügbar.');
      status = 'maintenance';
    }
    var path = isSafeRelative(raw.path) ? raw.path.trim() : '';
    if (status === 'available' && !path) {
      problems.push('Spiel „' + id + '“ hat keinen gültigen relativen Pfad und ist daher nicht startbar.');
      status = 'maintenance';
    }
    var image = isSafeRelative(raw.image) ? raw.image.trim() : PLACEHOLDER;
    var added = typeof raw.added === 'string' ? Date.parse(raw.added) : NaN;

    return {
      id: id,
      title: title,
      description: typeof raw.description === 'string' ? raw.description : '',
      categories: Array.isArray(raw.categories) ? raw.categories.filter(function (c) { return typeof c === 'string'; }) : [],
      path: path,
      image: image,
      status: status,
      added: isNaN(added) ? 0 : added,
      addedText: typeof raw.added === 'string' && !isNaN(added) ? raw.added : '',
      version: typeof raw.version === 'string' ? raw.version : '',
      instructions: typeof raw.instructions === 'string' ? raw.instructions : ''
    };
  }

  function loadGames() {
    var src = typeof BIBLIOTHEK_GAMES !== 'undefined' ? BIBLIOTHEK_GAMES : null;
    if (!Array.isArray(src)) {
      problems.push('Die Spieleliste (js/games.js) fehlt oder ist fehlerhaft.');
      return [];
    }
    var seen = {};
    var out = [];
    src.forEach(function (raw, i) {
      var g = normalizeGame(raw, i, seen);
      if (g) { out.push(g); }
    });
    return out;
  }

  var categories = loadCategories();
  var games = loadGames();
  var byId = {};
  games.forEach(function (g) { byId[g.id] = g; });

  /* ---------- Zustand ---------- */

  var state = { query: '', category: 'all', status: 'all', sort: 'alpha', favOnly: false };
  var favorites = (function () {
    var list = readJson(KEYS.favorites, []);
    var set = {};
    if (Array.isArray(list)) {
      list.forEach(function (id) { if (typeof id === 'string') { set[id] = true; } });
    }
    return set;
  })();

  function saveFavorites() {
    storeSet(KEYS.favorites, JSON.stringify(Object.keys(favorites)));
  }

  function toggleFavorite(id) {
    if (favorites[id]) { delete favorites[id]; } else { favorites[id] = true; }
    saveFavorites();
    render();
  }

  function getRecent() {
    var list = readJson(KEYS.recent, []);
    if (!Array.isArray(list)) { return []; }
    return list.filter(function (r) { return r && typeof r.id === 'string' && byId[r.id] && byId[r.id].status === 'available'; })
      .slice(0, RECENT_MAX);
  }

  function recordPlay(id) {
    var list = readJson(KEYS.recent, []);
    if (!Array.isArray(list)) { list = []; }
    list = list.filter(function (r) { return r && r.id !== id; });
    list.unshift({ id: id, t: new Date().toISOString() });
    storeSet(KEYS.recent, JSON.stringify(list.slice(0, 12)));
  }

  /* ---------- Darstellungsmodus ---------- */

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var btn = $('theme-toggle');
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    btn.setAttribute('aria-label', theme === 'dark' ? 'Zum hellen Modus wechseln' : 'Zum dunklen Modus wechseln');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) { meta.setAttribute('content', theme === 'dark' ? '#16181d' : '#f1f3f8'); }
  }

  function initTheme() {
    var stored = storeGet(KEYS.theme);
    applyTheme(stored === 'light' ? 'light' : 'dark');
    $('theme-toggle').addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      storeSet(KEYS.theme, next);
    });
  }

  /* ---------- Hinweise ---------- */

  function renderNotices() {
    var box = $('notices');
    box.textContent = '';
    if (!storageOk) {
      box.appendChild(el('p', 'notice', 'Dein Browser erlaubt keine dauerhafte Speicherung. Favoriten und Einstellungen gelten nur, bis du die Seite schließt.'));
    }
    if (problems.length) {
      var n = el('div', 'notice');
      n.appendChild(el('strong', null, 'Hinweis zur Konfiguration (js/games.js):'));
      var ul = el('ul');
      problems.forEach(function (p) { ul.appendChild(el('li', null, p)); });
      n.appendChild(ul);
      box.appendChild(n);
    }
  }

  /* ---------- Filtern und Sortieren ---------- */

  function categoryIndex(name) {
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].id === name) { return i; }
    }
    return 999;
  }

  function matches(g) {
    if (state.category !== 'all' && g.categories.indexOf(state.category) === -1) { return false; }
    if (state.status !== 'all' && g.status !== state.status) { return false; }
    if (state.favOnly && !favorites[g.id]) { return false; }
    var q = state.query.trim().toLocaleLowerCase('de');
    if (q) {
      var hay = (g.title + ' ' + g.description + ' ' + g.categories.join(' ')).toLocaleLowerCase('de');
      var terms = q.split(/\s+/);
      for (var i = 0; i < terms.length; i++) {
        if (hay.indexOf(terms[i]) === -1) { return false; }
      }
    }
    return true;
  }

  function byTitle(a, b) { return a.title.localeCompare(b.title, 'de'); }

  function sorted(list) {
    var out = list.slice();
    if (state.sort === 'newest') {
      out.sort(function (a, b) { return (b.added - a.added) || byTitle(a, b); });
    } else if (state.sort === 'category') {
      var first = function (g) { return g.categories.length ? categoryIndex(g.categories[0]) : 1000; };
      out.sort(function (a, b) { return (first(a) - first(b)) || byTitle(a, b); });
    } else {
      out.sort(byTitle);
    }
    return out;
  }

  /* ---------- Darstellung ---------- */

  function makeImage(g, cls) {
    var img = el('img', cls);
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', function () {
      img.onerror = null;
      if (img.getAttribute('src') !== PLACEHOLDER) { img.src = PLACEHOLDER; }
    });
    img.src = g.image;
    return img;
  }

  function statusBadge(g) {
    return el('span', 'badge status ' + STATUS[g.status].cls, STATUS[g.status].label);
  }

  function playControl(g) {
    if (g.status === 'available') {
      var a = el('a', 'btn btn-primary', '▶ Spielen');
      a.href = g.path;
      a.addEventListener('click', function () { recordPlay(g.id); });
      return a;
    }
    var b = el('button', 'btn', STATUS[g.status].label);
    b.type = 'button';
    b.disabled = true;
    return b;
  }

  function favButton(g) {
    var on = !!favorites[g.id];
    var b = el('button', 'fav-btn', on ? '♥' : '♡');
    b.type = 'button';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', 'Favorit: ' + g.title);
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleFavorite(g.id);
    });
    return b;
  }

  function buildCard(g, delay) {
    var card = el('article', 'card');
    card.style.animationDelay = Math.min(delay, 10) * 40 + 'ms';

    var media = el('button', 'card-media');
    media.type = 'button';
    media.setAttribute('aria-label', 'Details zu ' + g.title);
    media.appendChild(makeImage(g));
    media.addEventListener('click', function () { openModal(g, media); });
    var wrap = el('div');
    wrap.style.position = 'relative';
    wrap.appendChild(media);
    wrap.appendChild(favButton(g));
    card.appendChild(wrap);

    var body = el('div', 'card-body');
    body.appendChild(el('h3', 'card-title', g.title));

    var badges = el('div', 'badges');
    badges.appendChild(statusBadge(g));
    g.categories.forEach(function (c) { badges.appendChild(el('span', 'badge', c)); });
    body.appendChild(badges);

    if (g.description) { body.appendChild(el('p', 'card-desc', g.description)); }
    if (g.status !== 'available') { body.appendChild(el('p', 'card-hint', STATUS[g.status].hint)); }

    var actions = el('div', 'card-actions');
    actions.appendChild(playControl(g));
    var info = el('button', 'btn btn-info', 'Info');
    info.type = 'button';
    info.setAttribute('aria-label', 'Informationen zu ' + g.title);
    info.addEventListener('click', function () { openModal(g, info); });
    actions.appendChild(info);
    body.appendChild(actions);

    card.appendChild(body);
    return card;
  }

  function renderChips() {
    var bar = $('category-bar');
    bar.textContent = '';
    var all = [{ id: 'all', icon: '🎮', label: 'Alle Spiele', description: 'Gesamte Bibliothek' }]
      .concat(categories.map(function (c) { return { id: c.id, icon: c.icon, label: c.id, description: c.description }; }));
    all.forEach(function (c) {
      var b = el('button', 'chip', (c.icon ? c.icon + ' ' : '') + c.label);
      b.type = 'button';
      b.title = c.description;
      b.setAttribute('aria-pressed', state.category === c.id ? 'true' : 'false');
      b.addEventListener('click', function () { state.category = c.id; renderChips(); render(); });
      bar.appendChild(b);
    });
  }

  function renderRecent() {
    var section = $('recent-section');
    var list = $('recent-list');
    list.textContent = '';
    var recent = getRecent();
    section.hidden = recent.length === 0;
    recent.forEach(function (r) {
      var g = byId[r.id];
      var li = el('li');
      var a = el('a', 'recent-item');
      a.href = g.path;
      a.addEventListener('click', function () { recordPlay(g.id); });
      a.appendChild(makeImage(g));
      var text = el('div');
      text.appendChild(el('strong', null, g.title));
      var d = new Date(r.t);
      if (!isNaN(d.getTime())) { text.appendChild(el('span', null, d.toLocaleDateString('de-DE'))); }
      a.appendChild(text);
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function renderEmpty(totalMatches) {
    var box = $('empty-state');
    box.textContent = '';
    if (totalMatches > 0) { box.hidden = true; return; }
    box.hidden = false;
    if (games.length === 0) {
      box.appendChild(el('div', 'empty-icon', '🎮'));
      box.appendChild(el('h3', null, 'Noch keine Spiele vorhanden'));
      box.appendChild(el('p', null, 'Das nächste Abenteuer wartet bereits.'));
    } else {
      box.appendChild(el('div', 'empty-icon', '🔍'));
      box.appendChild(el('h3', null, 'Keine passenden Spiele'));
      box.appendChild(el('p', null, 'Passe Suche oder Filter an, um Spiele zu sehen.'));
      var reset = el('button', 'btn', 'Filter zurücksetzen');
      reset.type = 'button';
      reset.addEventListener('click', resetFilters);
      box.appendChild(reset);
    }
  }

  function render() {
    var grid = $('game-grid');
    grid.textContent = '';
    var list = sorted(games.filter(matches));
    list.forEach(function (g, i) { grid.appendChild(buildCard(g, i)); });
    $('result-count').textContent = games.length === 0 ? '' :
      list.length + (list.length === 1 ? ' Spiel' : ' Spiele') + (list.length !== games.length ? ' von ' + games.length : '');
    renderEmpty(list.length);
    renderRecent();
    var fb = $('fav-filter');
    fb.setAttribute('aria-pressed', state.favOnly ? 'true' : 'false');
  }

  function resetFilters() {
    state.query = ''; state.category = 'all'; state.status = 'all'; state.favOnly = false;
    $('search').value = '';
    $('status-filter').value = 'all';
    renderChips();
    render();
  }

  /* ---------- Detailansicht ---------- */

  var modalOpener = null;

  function openModal(g, opener) {
    modalOpener = opener || null;
    var content = $('modal-content');
    content.textContent = '';

    var media = el('div', 'modal-media');
    media.appendChild(makeImage(g));
    content.appendChild(media);

    var body = el('div', 'modal-body');
    body.appendChild(el('h2', null, g.title));
    $('modal').querySelector('.modal-box').setAttribute('aria-labelledby', 'modal-title');
    body.firstChild.id = 'modal-title';

    if (g.description) { body.appendChild(el('p', null, g.description)); }

    var dl = el('dl');
    function row(label, value) {
      if (!value) { return; }
      dl.appendChild(el('dt', null, label));
      dl.appendChild(el('dd', null, value));
    }
    row('Status', STATUS[g.status].label);
    row('Kategorie', g.categories.join(', '));
    row('Version', g.version);
    row('Hinzugefügt', g.addedText ? new Date(g.added).toLocaleDateString('de-DE') : '');
    body.appendChild(dl);

    if (g.instructions) {
      body.appendChild(el('h3', null, 'Spielanleitung'));
      body.appendChild(el('p', 'instructions', g.instructions));
    }
    if (g.status !== 'available') { body.appendChild(el('p', 'card-hint', STATUS[g.status].hint)); }

    var actions = el('div', 'card-actions');
    actions.appendChild(playControl(g));
    var fav = el('button', 'btn', favorites[g.id] ? '♥ Favorit entfernen' : '♡ Als Favorit merken');
    fav.type = 'button';
    fav.addEventListener('click', function () {
      toggleFavorite(g.id);
      fav.textContent = favorites[g.id] ? '♥ Favorit entfernen' : '♡ Als Favorit merken';
    });
    actions.appendChild(fav);
    body.appendChild(actions);

    content.appendChild(body);
    $('modal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('modal').querySelector('.modal-box').focus();
  }

  function closeModal() {
    $('modal').hidden = true;
    document.body.style.overflow = '';
    if (modalOpener && document.body.contains(modalOpener)) { modalOpener.focus(); }
    modalOpener = null;
  }

  function trapFocus(ev) {
    var box = $('modal').querySelector('.modal-box');
    var items = box.querySelectorAll('a[href], button:not([disabled])');
    if (!items.length) { return; }
    var first = items[0];
    var last = items[items.length - 1];
    if (ev.shiftKey && (document.activeElement === first || document.activeElement === box)) {
      ev.preventDefault(); last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault(); first.focus();
    }
  }

  /* ---------- Start ---------- */

  function init() {
    initTheme();
    renderNotices();
    renderChips();

    $('search').addEventListener('input', function (e) { state.query = e.target.value; render(); });
    $('status-filter').addEventListener('change', function (e) { state.status = e.target.value; render(); });
    $('sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
    $('fav-filter').addEventListener('click', function () { state.favOnly = !state.favOnly; render(); });

    $('modal').addEventListener('click', function (e) {
      if (e.target && e.target.getAttribute && e.target.getAttribute('data-close')) { closeModal(); }
    });
    document.addEventListener('keydown', function (e) {
      if ($('modal').hidden) { return; }
      if (e.key === 'Escape') { closeModal(); }
      else if (e.key === 'Tab') { trapFocus(e); }
    });

    // Rückkehr per Zurück-Taste (Seiten-Cache): Zustand aktualisieren.
    window.addEventListener('pageshow', function (e) { if (e.persisted) { render(); } });

    render();
  }

  init();
})();
