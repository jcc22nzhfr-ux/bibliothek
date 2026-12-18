/* Project Zombie Apocalypse - Speicherung (localStorage), Validierung, Export/Import */
var PZA = PZA || {};
(function (P) {
  'use strict';
  var S = P.Storage = {};
  var ls = null;
  S.available = false;
  S.lastError = '';
  S.notice = '';
  S.db = null;
  S.onSaveResult = null;

  function emptyDb() {
    return {
      format: 'pza-db', formatVersion: P.FORMAT_VERSION, activeProfile: null,
      settings: { preview: 'trend', motion: 'auto' }, profiles: [], highscores: []
    };
  }

  function probe() {
    try {
      ls = window.localStorage;
      var k = P.KEY_PREFIX + 'probe_v1';
      ls.setItem(k, '1');
      var ok = ls.getItem(k) === '1';
      ls.removeItem(k);
      return ok;
    } catch (e) { return false; }
  }

  /* ---------- Validierung (Whitelist-Kopie, keine fremden Eigenschaften) ---------- */
  function bad(msg) { return { ok: false, error: msg }; }
  var STAT_NAMES = P.STATS;

  S.validateGame = function (g) {
    if (!P.isObj(g)) { return bad('Spielstand ist kein Objekt.'); }
    if (typeof g.v === 'number' && g.v > 1) { return bad('Der Spielstand stammt aus einer neueren Version des Spiels.'); }
    if (g.v !== 1) { return bad('Unbekannte Spielstandversion.'); }
    var sc = P.SCENARIO_BY_ID[g.scenario];
    if (!sc) { return bad('Unbekanntes Projekt.'); }
    if (!P.Sec.isId(g.runId)) { return bad('Ungültige Spiel-ID.'); }
    if (!P.isInt(g.weeksTotal, 5, 40)) { return bad('Ungültige Projektdauer.'); }
    if (!P.isInt(g.week, 1, g.weeksTotal)) { return bad('Ungültige Projektwoche.'); }
    if (!P.isObj(g.stats)) { return bad('Kennzahlen fehlen.'); }
    var out = { v: 1, runId: g.runId, scenario: g.scenario, week: g.week, weeksTotal: g.weeksTotal, stats: {}, flags: {}, used: [], history: [] };
    for (var i = 0; i < STAT_NAMES.length; i++) {
      var k = STAT_NAMES[i];
      if (!P.isNum(g.stats[k], 0, 100)) { return bad('Kennzahl ungültig: ' + k); }
      out.stats[k] = Math.round(g.stats[k]);
    }
    if (!P.isObj(g.flags)) { return bad('Langzeitfolgen ungültig.'); }
    var fk = Object.keys(g.flags);
    if (fk.length > 30) { return bad('Zu viele Langzeitfolgen.'); }
    for (i = 0; i < fk.length; i++) {
      if (!P.Sec.isKey(fk[i]) || !Object.prototype.hasOwnProperty.call(P.FLAGS, fk[i]) || !P.isInt(g.flags[fk[i]], 0, 99)) { return bad('Langzeitfolge ungültig.'); }
      out.flags[fk[i]] = g.flags[fk[i]];
    }
    if (!Array.isArray(g.used) || g.used.length > 400) { return bad('Ereignisliste ungültig.'); }
    for (i = 0; i < g.used.length; i++) {
      if (!P.EVENT_BY_ID[g.used[i]]) { return bad('Unbekanntes Ereignis im Spielstand.'); }
      out.used.push(g.used[i]);
    }
    if (!Array.isArray(g.history) || g.history.length > 100) { return bad('Verlauf ungültig.'); }
    for (i = 0; i < g.history.length; i++) {
      var h = g.history[i];
      if (!P.isObj(h) || !P.isInt(h.w, 1, 40) || !P.EVENT_BY_ID[h.e] || !P.isInt(h.o, 0, 2) || !P.isObj(h.d)) { return bad('Verlaufseintrag ungültig.'); }
      var d = {};
      for (var j = 0; j < STAT_NAMES.length; j++) {
        var sv = h.d[STAT_NAMES[j]];
        if (!P.isNum(sv, -100, 100)) { return bad('Verlaufswert ungültig.'); }
        d[STAT_NAMES[j]] = Math.round(sv);
      }
      out.history.push({ w: h.w, e: h.e, o: h.o, d: d });
    }
    if (g.status !== 'playing' && g.status !== 'won' && g.status !== 'lost') { return bad('Spielstatus ungültig.'); }
    out.status = g.status;
    if (g.reason !== null && P.REASONS.indexOf(g.reason) < 0) { return bad('Endgrund ungültig.'); }
    out.reason = g.reason;
    if (g.status === 'playing' && !P.EVENT_BY_ID[g.eventId]) { return bad('Aktuelles Ereignis unbekannt.'); }
    out.eventId = P.EVENT_BY_ID[g.eventId] ? g.eventId : null;
    if (!P.isInt(g.rng, 0, 4294967295)) { return bad('Zufallszustand ungültig.'); }
    out.rng = g.rng;
    if (!P.isInt(g.decisions, 0, 1000)) { return bad('Entscheidungszahl ungültig.'); }
    out.decisions = g.decisions;
    if (!P.isNum(g.peakZombie, 0, 100)) { return bad('Zombie-Spitzenwert ungültig.'); }
    out.peakZombie = Math.round(g.peakZombie);
    if (!P.isNum(g.created, 0, 4102444800000) || !P.isNum(g.updated, 0, 4102444800000)) { return bad('Zeitangabe ungültig.'); }
    out.created = g.created; out.updated = g.updated;
    out.result = null;
    if (g.result !== null && g.result !== undefined) {
      var r = g.result;
      if (!P.isObj(r) || !P.isInt(r.total, 0, 100000) || !Array.isArray(r.parts) || r.parts.length > 12 || !P.isNum(r.mult, 0, 10)) { return bad('Ergebnis ungültig.'); }
      var parts = [];
      for (i = 0; i < r.parts.length; i++) {
        if (!P.isObj(r.parts[i]) || typeof r.parts[i].label !== 'string' || !P.isNum(r.parts[i].v, -100000, 100000)) { return bad('Ergebnisteil ungültig.'); }
        parts.push({ label: P.Sec.cleanText(r.parts[i].label, 60), v: Math.round(r.parts[i].v) });
      }
      out.result = { total: r.total, mult: r.mult, parts: parts };
    }
    if (g.status !== 'playing' && !out.result) { out.result = P.Game.score(out); }
    return { ok: true, game: out };
  };

  function validStats(st) {
    var o = { games: 0, wins: 0, losses: 0, bestScore: 0, decisions: 0, scenarioWins: {} };
    if (!P.isObj(st)) { return o; }
    ['games', 'wins', 'losses', 'bestScore', 'decisions'].forEach(function (k) {
      if (P.isInt(st[k], 0, 10000000)) { o[k] = st[k]; }
    });
    if (P.isObj(st.scenarioWins)) {
      Object.keys(st.scenarioWins).forEach(function (k) {
        if (P.SCENARIO_BY_ID[k] && P.isInt(st.scenarioWins[k], 0, 100000)) { o.scenarioWins[k] = st.scenarioWins[k]; }
      });
    }
    return o;
  }

  S.validateProfile = function (p) {
    if (!P.isObj(p)) { return bad('Profil ist kein Objekt.'); }
    if (!P.Sec.isId(p.id)) { return bad('Ungültige Profil-ID.'); }
    var nm = P.Sec.cleanName(p.name);
    if (!nm.ok) { return bad('Profilname ungültig.'); }
    if (!P.isNum(p.created, 0, 4102444800000)) { return bad('Zeitangabe ungültig.'); }
    var out = { id: p.id, name: nm.value, created: p.created, updated: P.isNum(p.updated, 0, 4102444800000) ? p.updated : p.created, stats: validStats(p.stats), achievements: {}, saves: [] };
    var ids = {};
    if (P.isObj(p.achievements)) {
      P.ACHIEVEMENTS.forEach(function (a) {
        if (P.isNum(p.achievements[a.id], 0, 4102444800000)) { out.achievements[a.id] = p.achievements[a.id]; }
      });
    }
    if (!Array.isArray(p.saves) || p.saves.length > P.CONFIG.limits.manualSaves + 1) { return bad('Zu viele Spielstände im Profil.'); }
    for (var i = 0; i < p.saves.length; i++) {
      var s = p.saves[i];
      if (!P.isObj(s) || !P.Sec.isId(s.id) || (s.kind !== 'auto' && s.kind !== 'manual') || !P.isNum(s.savedAt, 0, 4102444800000)) { return bad('Spielstand-Eintrag ungültig.'); }
      if (ids[s.id]) { return bad('Doppelte Spielstand-ID.'); }
      ids[s.id] = 1;
      var vg = S.validateGame(s.game);
      if (!vg.ok) { return bad('Spielstand ungültig: ' + vg.error); }
      out.saves.push({ id: s.id, kind: s.kind, savedAt: s.savedAt, game: vg.game });
    }
    return { ok: true, profile: out };
  };

  function validScores(list, onlyPid) {
    var out = [];
    if (!Array.isArray(list) || list.length > P.CONFIG.limits.highscores + 50) { return null; }
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      if (!P.isObj(h) || !P.Sec.isId(h.id) || !P.Sec.isId(h.pid) || !P.SCENARIO_BY_ID[h.scen] || !P.isInt(h.score, 0, 100000) || typeof h.win !== 'boolean' ||
          !P.isInt(h.week, 1, 40) || !P.isInt(h.prog, 0, 100) || !P.isNum(h.date, 0, 4102444800000)) { return null; }
      if (onlyPid && h.pid !== onlyPid) { return null; }
      var nm = P.Sec.cleanName(h.name);
      if (!nm.ok) { return null; }
      out.push({ id: h.id, pid: h.pid, name: nm.value, scen: h.scen, score: h.score, win: h.win, week: h.week, prog: h.prog, date: h.date });
    }
    return out;
  }

  S.validateDb = function (d) {
    if (!P.isObj(d) || d.format !== 'pza-db') { return bad('Kein gültiger Datenbestand.'); }
    if (typeof d.formatVersion === 'number' && d.formatVersion > P.FORMAT_VERSION) { return bad('Daten stammen aus einer neueren Version.'); }
    if (d.formatVersion !== 1) { return bad('Unbekannte Formatversion.'); }
    var db = emptyDb();
    if (!Array.isArray(d.profiles) || d.profiles.length > P.CONFIG.limits.profiles) { return bad('Profilliste ungültig.'); }
    var seen = {};
    for (var i = 0; i < d.profiles.length; i++) {
      var v = S.validateProfile(d.profiles[i]);
      if (!v.ok) { return v; }
      if (seen[v.profile.id]) { return bad('Doppelte Profil-ID.'); }
      seen[v.profile.id] = 1;
      db.profiles.push(v.profile);
    }
    var hs = validScores(d.highscores, null);
    if (!hs) { return bad('Bestenliste ungültig.'); }
    db.highscores = hs.filter(function (h) { return seen[h.pid]; });
    db.activeProfile = (typeof d.activeProfile === 'string' && seen[d.activeProfile]) ? d.activeProfile : null;
    if (P.isObj(d.settings)) {
      if (['trend', 'numbers', 'none'].indexOf(d.settings.preview) >= 0) { db.settings.preview = d.settings.preview; }
      if (['auto', 'on', 'off'].indexOf(d.settings.motion) >= 0) { db.settings.motion = d.settings.motion; }
    }
    return { ok: true, db: db };
  };

  S.validateBundle = function (b) {
    if (!P.isObj(b) || b.format !== 'PZA-EXPORT') { return bad('Das ist keine Spielstand-Datei von Project Zombie Apocalypse.'); }
    if (typeof b.formatVersion === 'number' && b.formatVersion > P.FORMAT_VERSION) { return bad('Die Datei stammt aus einer neueren Version des Spiels. Bitte das Spiel aktualisieren.'); }
    if (b.formatVersion !== 1) { return bad('Unbekannte Formatversion.'); }
    var vp = S.validateProfile(b.profile);
    if (!vp.ok) { return vp; }
    var hs = validScores(b.highscores === undefined ? [] : b.highscores, vp.profile.id);
    if (!hs) { return bad('Bestenlisten-Einträge ungültig.'); }
    return { ok: true, profile: vp.profile, highscores: hs };
  };

  /* ---------- Laden / Speichern ---------- */
  S.init = function () {
    S.available = probe();
    S.db = emptyDb();
    S.notice = '';
    if (!S.available) {
      S.lastError = 'Der Browser-Speicher ist gesperrt. Das Spiel läuft, speichert aber nur bis zum Schließen der Seite. Bitte regelmäßig exportieren.';
      return;
    }
    var raw = null;
    try { raw = ls.getItem(P.DB_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var v = S.validateDb(JSON.parse(raw));
        if (!v.ok) { throw new Error(v.error); }
        S.db = v.db;
      } catch (e2) {
        S.notice = 'Die gespeicherten Daten waren beschädigt und wurden nicht geladen. Eine Kopie bleibt im Browser erhalten.';
        try { ls.setItem(P.KEY_PREFIX + 'broken_backup_v1', raw); } catch (e3) { /* ignorieren */ }
      }
    }
  };

  S.save = function () {
    var ok = false, json;
    try {
      json = JSON.stringify(S.db);
      if (!S.available) { throw new Error('na'); }
      ls.setItem(P.DB_KEY, json);
      ok = ls.getItem(P.DB_KEY) === json;
      if (!ok) { throw new Error('verify'); }
      S.lastError = '';
    } catch (e) {
      ok = false;
      if (S.available) { S.lastError = 'Speichern nicht möglich (Speicher voll oder gesperrt). Bitte jetzt den Spielstand exportieren.'; }
    }
    if (S.onSaveResult) { S.onSaveResult(ok); }
    return ok;
  };

  /* Löscht ausschließlich eigene Schlüssel (Präfix pza_) */
  S.wipeAll = function () {
    var keys = [];
    try {
      for (var i = 0; i < ls.length; i++) {
        var k = ls.key(i);
        if (k && k.indexOf(P.KEY_PREFIX) === 0) { keys.push(k); }
      }
      keys.forEach(function (k) { ls.removeItem(k); });
    } catch (e) { /* ignorieren */ }
    S.db = emptyDb();
  };

  /* ---------- Export / Import ---------- */
  S.makeBundle = function (profileId, saveId) {
    var p = null;
    S.db.profiles.forEach(function (x) { if (x.id === profileId) { p = x; } });
    if (!p) { return null; }
    var copy = JSON.parse(JSON.stringify(p));
    if (saveId) { copy.saves = copy.saves.filter(function (s) { return s.id === saveId; }); }
    return {
      format: 'PZA-EXPORT', formatVersion: P.FORMAT_VERSION, appVersion: P.VERSION, exportedAt: new Date().toISOString(),
      profile: copy,
      highscores: S.db.highscores.filter(function (h) { return h.pid === profileId; })
    };
  };

  S.findConflict = function (profile) {
    var r = { sameId: null, sameName: null };
    S.db.profiles.forEach(function (p) {
      if (p.id === profile.id) { r.sameId = p; }
      else if (p.name.toLowerCase() === profile.name.toLowerCase()) { r.sameName = p; }
    });
    return r;
  };

  /* mode: 'merge' (gleiche ID zusammenführen) | 'copy' (als neues Profil) */
  S.importValidated = function (v, mode) {
    var prof = v.profile, hs = v.highscores, added = 0, updated = 0;
    var existing = S.findConflict(prof).sameId;
    var snapshot = JSON.stringify(S.db);
    try {
      if (existing && mode === 'merge') {
        prof.saves.forEach(function (s) {
          var cur = null;
          existing.saves.forEach(function (x) { if (x.id === s.id) { cur = x; } });
          if (cur) {
            if (s.savedAt > cur.savedAt) { cur.game = s.game; cur.savedAt = s.savedAt; updated++; }
          } else if (s.kind === 'auto' && existing.saves.some(function (x) { return x.kind === 'auto'; })) {
            var ca = existing.saves.filter(function (x) { return x.kind === 'auto'; })[0];
            if (s.savedAt > ca.savedAt) { ca.game = s.game; ca.savedAt = s.savedAt; updated++; }
          } else if (existing.saves.length < P.CONFIG.limits.manualSaves + 1) {
            existing.saves.push(s); added++;
          }
        });
        /* Statistik: größere Werte übernehmen */
        ['games', 'wins', 'losses', 'bestScore', 'decisions'].forEach(function (k) { existing.stats[k] = Math.max(existing.stats[k], prof.stats[k]); });
        Object.keys(prof.stats.scenarioWins).forEach(function (k) { existing.stats.scenarioWins[k] = Math.max(existing.stats.scenarioWins[k] || 0, prof.stats.scenarioWins[k]); });
        Object.keys(prof.achievements).forEach(function (k) { if (!existing.achievements[k]) { existing.achievements[k] = prof.achievements[k]; } });
        var have = {};
        S.db.highscores.forEach(function (h) { have[h.id] = 1; });
        hs.forEach(function (h) { if (!have[h.id]) { S.db.highscores.push(h); } });
        existing.updated = Date.now();
        S.db.activeProfile = existing.id;
      } else {
        if (S.db.profiles.length >= P.CONFIG.limits.profiles) { throw new Error('Maximale Profilanzahl erreicht.'); }
        if (existing) {
          prof.id = P.Sec.uid('p');
          hs = hs.map(function (h) { h.pid = prof.id; h.id = P.Sec.uid('h'); return h; });
        }
        S.db.profiles.push(prof);
        hs.forEach(function (h) { S.db.highscores.push(h); });
        added = prof.saves.length;
        S.db.activeProfile = prof.id;
      }
      trimScores();
    } catch (e) {
      S.db = JSON.parse(snapshot);
      return { ok: false, error: e.message || 'Import fehlgeschlagen.' };
    }
    var saved = S.save();
    return { ok: true, saved: saved, added: added, updated: updated };
  };

  function trimScores() {
    S.db.highscores.sort(function (a, b) { return b.score - a.score || a.date - b.date; });
    if (S.db.highscores.length > P.CONFIG.limits.highscores) { S.db.highscores.length = P.CONFIG.limits.highscores; }
  }
  S.trimScores = trimScores;

  /* Liest den Text einer Importdatei, prüft Größe und Struktur. Führt nichts aus. */
  S.parseImport = function (text, size) {
    if (size > P.CONFIG.limits.importBytes) { return bad('Die Datei ist zu groß (maximal 1 MB).'); }
    if (typeof text !== 'string' || text.length > P.CONFIG.limits.importBytes) { return bad('Die Datei ist zu groß (maximal 1 MB).'); }
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { return bad('Die Datei enthält kein gültiges JSON.'); }
    return S.validateBundle(parsed);
  };
})(PZA);
