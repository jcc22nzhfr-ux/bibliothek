/* Project Zombie Apocalypse - Spielerprofile, Spielstände, Bestenliste */
var PZA = PZA || {};
(function (P) {
  'use strict';
  var S = P.Storage, L = P.CONFIG.limits;

  function db() { return S.db; }

  P.Profiles = {
    list: function () { return db().profiles; },
    get: function (id) {
      var r = null;
      db().profiles.forEach(function (p) { if (p.id === id) { r = p; } });
      return r;
    },
    active: function () { return this.get(db().activeProfile); },

    select: function (id) {
      if (!this.get(id)) { return false; }
      db().activeProfile = id;
      S.save();
      return true;
    },

    create: function (rawName) {
      var nm = P.Sec.cleanName(rawName);
      if (!nm.ok) { return nm; }
      if (db().profiles.length >= L.profiles) { return { ok: false, error: 'Es sind höchstens ' + L.profiles + ' Profile möglich. Bitte ein Profil löschen.' }; }
      var now = Date.now();
      var p = {
        id: P.Sec.uid('p'), name: nm.value, created: now, updated: now,
        stats: { games: 0, wins: 0, losses: 0, bestScore: 0, decisions: 0, scenarioWins: {} },
        achievements: {}, saves: []
      };
      db().profiles.push(p);
      db().activeProfile = p.id;
      S.save();
      return { ok: true, profile: p };
    },

    rename: function (id, rawName) {
      var p = this.get(id), nm = P.Sec.cleanName(rawName);
      if (!p) { return { ok: false, error: 'Profil nicht gefunden.' }; }
      if (!nm.ok) { return nm; }
      p.name = nm.value;
      p.updated = Date.now();
      db().highscores.forEach(function (h) { if (h.pid === id) { h.name = nm.value; } });
      S.save();
      return { ok: true, profile: p };
    },

    /* Löscht Profil samt Spielständen, Statistik und Bestenlisten-Einträgen */
    remove: function (id) {
      var d = db(), n = d.profiles.length;
      d.profiles = d.profiles.filter(function (p) { return p.id !== id; });
      d.highscores = d.highscores.filter(function (h) { return h.pid !== id; });
      if (d.activeProfile === id) { d.activeProfile = d.profiles.length ? d.profiles[0].id : null; }
      S.save();
      return d.profiles.length < n;
    },

    autoSave: function (p) {
      var r = null;
      p.saves.forEach(function (s) { if (s.kind === 'auto') { r = s; } });
      return r;
    },
    manualSaves: function (p) { return p.saves.filter(function (s) { return s.kind === 'manual'; }); },

    /* Autospeicherung des laufenden Spiels (ein Platz je Profil) */
    upsertAuto: function (p, g) {
      var a = this.autoSave(p), snap = JSON.parse(JSON.stringify(g));
      if (a) { a.game = snap; a.savedAt = Date.now(); }
      else { p.saves.push({ id: P.Sec.uid('s'), kind: 'auto', savedAt: Date.now(), game: snap }); }
      p.updated = Date.now();
      return S.save();
    },

    /* Manueller Spielstand: je Spiellauf ein Platz, damit wiederholtes Speichern nichts zumüllt */
    saveManual: function (p, g) {
      var mine = null, snap = JSON.parse(JSON.stringify(g));
      this.manualSaves(p).forEach(function (s) { if (s.game.runId === g.runId) { mine = s; } });
      if (mine) { mine.game = snap; mine.savedAt = Date.now(); }
      else {
        if (this.manualSaves(p).length >= L.manualSaves) {
          return { ok: false, error: 'Es sind höchstens ' + L.manualSaves + ' manuelle Spielstände je Profil möglich. Bitte unter „Spiel laden“ einen löschen.' };
        }
        p.saves.push({ id: P.Sec.uid('s'), kind: 'manual', savedAt: Date.now(), game: snap });
      }
      p.updated = Date.now();
      return { ok: true, saved: S.save() };
    },

    removeSave: function (p, saveId) {
      p.saves = p.saves.filter(function (s) { return s.id !== saveId; });
      return S.save();
    },

    /* Alle Spielstände aller Profile, neueste zuerst */
    allSaves: function () {
      var out = [];
      db().profiles.forEach(function (p) {
        p.saves.forEach(function (s) { out.push({ profile: p, save: s }); });
      });
      out.sort(function (a, b) { return b.save.savedAt - a.save.savedAt; });
      return out;
    },

    /* Spielende: Statistik, Erfolge, Bestenliste, Autospeicherung. Liefert neue Erfolge. */
    finishGame: function (p, g) {
      var st = p.stats;
      st.games++;
      st.decisions += g.decisions;
      if (g.status === 'won') {
        st.wins++;
        st.scenarioWins[g.scenario] = (st.scenarioWins[g.scenario] || 0) + 1;
      } else { st.losses++; }
      if (g.result.total > st.bestScore) { st.bestScore = g.result.total; }
      var fresh = P.Game.newAchievements(g, p);
      fresh.forEach(function (id) { p.achievements[id] = Date.now(); });
      db().highscores.push({
        id: P.Sec.uid('h'), pid: p.id, name: p.name, scen: g.scenario, score: g.result.total,
        win: g.status === 'won', week: g.week, prog: g.stats.progress, date: Date.now()
      });
      S.trimScores();
      this.upsertAuto(p, g);
      return fresh;
    },

    /* Bestenliste: Punkte absteigend, dann Fortschritt, dann älterer Eintrag zuerst */
    scores: function (scen, pid) {
      var l = db().highscores.filter(function (h) { return (!scen || h.scen === scen) && (!pid || h.pid === pid); });
      l.sort(function (a, b) { return b.score - a.score || b.prog - a.prog || a.date - b.date; });
      return l;
    }
  };
})(PZA);
