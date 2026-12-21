/* Project Zombie Apocalypse - Spiellogik (ohne Oberfläche) */
var PZA = PZA || {};
(function (P) {
  'use strict';
  var C = P.CONFIG;
  var EV = Object.create(null), SC = Object.create(null);
  P.EVENTS.forEach(function (e) { EV[e.id] = e; });
  P.SCENARIOS.forEach(function (s) { SC[s.id] = s; });
  P.EVENT_BY_ID = EV;
  P.SCENARIO_BY_ID = SC;

  var REASONS = ['progress', 'zombie', 'energy', 'budget', 'trust', 'time'];
  var REASON_TEXT = {
    progress: 'Projektziel erreicht',
    zombie: 'Das Zombie-Level hat 100 erreicht',
    energy: 'Die Teamenergie ist aufgebraucht',
    budget: 'Das Budget ist erschöpft',
    trust: 'Das Stakeholder-Vertrauen ist weg',
    time: 'Die Projektzeit ist abgelaufen'
  };

  function startStats(sc) {
    var s = {};
    P.STATS.forEach(function (k) {
      s[k] = P.clamp((sc.start && sc.start[k] !== undefined) ? sc.start[k] : C.start[k], 0, 100);
    });
    return s;
  }

  /* Projektphase nach Anteil der Laufzeit: a = Start (bis 30 %), b = Mitte (bis 70 %), c = Ende.
     Gilt für 20 und 16 Wochen gleich: 20 Wochen = 1-6 / 7-14 / 15-20, 16 Wochen = 1-5 / 6-11 / 12-16. */
  P.phaseOf = function (week, total) {
    var f = total > 1 ? (week - 1) / (total - 1) : 0;
    return f < 0.3 ? 'a' : (f < 0.7 ? 'b' : 'c');
  };

  function eligible(ev, g) {
    var c = ev.cond, s = g.stats;
    if (c.scen && c.scen.indexOf(g.scenario) < 0) { return false; }
    if (c.ph && c.ph.indexOf(P.phaseOf(g.week, g.weeksTotal)) < 0) { return false; }
    if (c.minWeek && g.week < c.minWeek) { return false; }
    if (c.maxWeek && g.week > c.maxWeek) { return false; }
    if (c.minZ !== undefined && s.zombie < c.minZ) { return false; }
    if (c.maxZ !== undefined && s.zombie > c.maxZ) { return false; }
    if (c.maxB !== undefined && s.budget > c.maxB) { return false; }
    if (c.maxE !== undefined && s.energy > c.maxE) { return false; }
    if (c.maxT !== undefined && s.trust > c.maxT) { return false; }
    if (c.flag) {
      var w = g.flags[c.flag];
      if (w === undefined) { return false; }
      if (c.after && g.week - w < c.after) { return false; }
    }
    if (c.noFlag && g.flags[c.noFlag] !== undefined) { return false; }
    return true;
  }

  function drawEvent(g, retry) {
    var sc = SC[g.scenario];
    var lastEv = g.history.length ? EV[g.history[g.history.length - 1].e] : null;
    var used = {};
    g.used.forEach(function (id) { used[id] = 1; });
    var cands = [], total = 0;
    P.EVENTS.forEach(function (ev) {
      if (!eligible(ev, g)) { return; }
      var follow = !!ev.cond.flag, w = 1;
      if (used[ev.id] && !follow) { return; }
      if (follow) { w = 20 + 30 * Math.max(0, g.week - g.flags[ev.cond.flag] - (ev.cond.after || 0)); }
      else {
        w *= (sc.bias[ev.cat] || 1);
        if (ev.cond.scen) { w *= 4; }
        if (ev.cond.minZ !== undefined) { w *= 1.5; }
        if (lastEv && lastEv.cat === ev.cat) { w *= 0.35; }
      }
      cands.push({ ev: ev, w: w });
      total += w;
    });
    if (!cands.length) {
      if (retry) { g.eventId = 'scope_small'; return; }
      g.used = [];
      return drawEvent(g, true);
    }
    var r = P.rand(g) * total, pick = cands[cands.length - 1].ev;
    for (var i = 0; i < cands.length; i++) {
      r -= cands[i].w;
      if (r <= 0) { pick = cands[i].ev; break; }
    }
    g.eventId = pick.id;
    g.used.push(pick.id);
  }

  function gainMult(g, sc) {
    var m = sc.gain || 1, s = g.stats, G = C.gain;
    if (G.zombieApoc && s.zombie >= G.zombieApoc.from) { m *= G.zombieApoc.mult; }
    else if (s.zombie >= G.zombieHigh.from) { m *= G.zombieHigh.mult; }
    else if (s.zombie >= G.zombieCrisis.from) { m *= G.zombieCrisis.mult; }
    if (s.energy < G.energyLow.below) { m *= G.energyLow.mult; }
    if (s.trust < G.trustLow.below) { m *= G.trustLow.mult; }
    return m;
  }

  function weeklyDrift(g, sc, mult) {
    var d = {};
    P.STATS.forEach(function (k) { d[k] = (C.weekly[k] || 0) + ((sc.weekly && sc.weekly[k]) || 0); });
    var fd = sc.flagDrift || {};
    Object.keys(fd).forEach(function (f) {
      if (g.flags[f] !== undefined) { P.STATS.forEach(function (k) { d[k] += fd[f][k] || 0; }); }
    });
    /* Zombie-Aura: bei hohem Chaos leidet das ganze Projekt zusätzlich */
    (C.aura || []).forEach(function (a) {
      if (g.stats.zombie >= a.from) { P.STATS.forEach(function (k) { d[k] += a[k] || 0; }); }
    });
    if (d.progress > 0) { d.progress = Math.max(1, Math.round(d.progress * mult)); }
    return d;
  }

  function evaluate(g) {
    var s = g.stats;
    if (s.progress >= 100) { return { status: 'won', reason: 'progress' }; }
    if (s.zombie >= 100) { return { status: 'lost', reason: 'zombie' }; }
    if (s.energy <= 0) { return { status: 'lost', reason: 'energy' }; }
    if (s.budget <= 0) { return { status: 'lost', reason: 'budget' }; }
    if (s.trust <= 0) { return { status: 'lost', reason: 'trust' }; }
    if (g.week >= g.weeksTotal) { return { status: 'lost', reason: 'time' }; }
    return null;
  }

  function computeScore(g) {
    var S = C.score, s = g.stats, win = g.status === 'won', sc = SC[g.scenario];
    var parts = [
      { label: 'Fortschritt', v: s.progress * S.progress },
      { label: 'Projekterfolg', v: win ? S.win : 0 },
      { label: 'Restbudget', v: s.budget * S.budget },
      { label: 'Teamenergie', v: s.energy * S.energy },
      { label: 'Vertrauen', v: s.trust * S.trust },
      { label: 'Ruhe (100 minus Zombie-Level)', v: (100 - s.zombie) * S.calm },
      { label: 'Eingesparte Wochen', v: win ? (g.weeksTotal - g.week) * S.weekLeft : 0 }
    ];
    var sum = 0;
    parts.forEach(function (p) { p.v = Math.round(p.v); sum += p.v; });
    var mult = 1 + S.diffBonus * (sc.diff - 1);
    return { parts: parts, mult: Math.round(mult * 100) / 100, total: Math.max(0, Math.round(sum * mult)) };
  }

  /* Erfolge: check(g, profile) wird nach Spielende geprüft */
  P.ACHIEVEMENTS = [
    { id: 'first_win', icon: '🏆', name: 'Wunder der Wissenschaft', desc: 'Ein Projekt erfolgreich abgeschlossen.', check: function (g) { return g.status === 'won'; } },
    { id: 'cool_head', icon: '🧊', name: 'Kühler Kopf', desc: 'Sieg mit Zombie-Level 30 oder weniger.', check: function (g) { return g.status === 'won' && g.stats.zombie <= 30; } },
    { id: 'near_dead', icon: '🧟', name: 'Fast untot', desc: 'Sieg, obwohl das Zombie-Level einmal 80 erreichte.', check: function (g) { return g.status === 'won' && g.peakZombie >= 80; } },
    { id: 'happy_team', icon: '😊', name: 'Teamliebling', desc: 'Sieg mit mindestens 60 Teamenergie.', check: function (g) { return g.status === 'won' && g.stats.energy >= 60; } },
    { id: 'penny', icon: '💶', name: 'Sparfuchs', desc: 'Sieg mit mindestens 40 Restbudget.', check: function (g) { return g.status === 'won' && g.stats.budget >= 40; } },
    { id: 'beloved', icon: '🤝', name: 'Sponsor-Liebling', desc: 'Sieg mit mindestens 85 Vertrauen.', check: function (g) { return g.status === 'won' && g.stats.trust >= 85; } },
    { id: 'speed', icon: '⚡', name: 'Schneller als der Plan', desc: 'Sieg mindestens 3 Wochen vor Projektende.', check: function (g) { return g.status === 'won' && g.week <= g.weeksTotal - 3; } },
    { id: 'clean', icon: '🧼', name: 'Sauber gearbeitet', desc: 'Sieg ohne offene Langzeit-Risiken.', check: function (g) { return g.status === 'won' && Object.keys(g.flags).length === 0; } },
    { id: 'veteran', icon: '🎖️', name: 'Alle Szenarien bezwungen', desc: 'Jedes der fünf Projekte gewonnen.', check: function (g, p) { return Object.keys(p.stats.scenarioWins).length >= P.SCENARIOS.length; } },
    { id: 'first_loss', icon: '💀', name: 'Zombiefutter', desc: 'Das erste Projekt verloren. Das passiert den Besten.', check: function (g) { return g.status === 'lost'; } },
    { id: 'ten_games', icon: '📊', name: 'Berufserfahrung', desc: 'Zehn Projekte gespielt.', check: function (g, p) { return p.stats.games >= 10; } }
  ];

  P.Game = {
    reasonText: function (r) { return REASON_TEXT[r] || ''; },
    event: function (g) { return EV[g.eventId]; },
    scenario: function (id) { return SC[id]; },
    score: computeScore,

    newGame: function (scenarioId) {
      var sc = SC[scenarioId];
      var g = {
        v: 1, runId: P.Sec.uid('r'), scenario: scenarioId, week: 1, weeksTotal: sc.weeks || C.weeks,
        stats: startStats(sc), flags: {}, used: [], history: [], eventId: null,
        rng: (Math.random() * 4294967296) >>> 0, status: 'playing', reason: null,
        decisions: 0, peakZombie: 0, created: Date.now(), updated: Date.now(), result: null
      };
      g.peakZombie = g.stats.zombie;
      drawEvent(g);
      return g;
    },

    /* Setzt eine Entscheidung um. Liefert Detailinformationen für die Anzeige. */
    decide: function (g, idx) {
      if (g.status !== 'playing') { return null; }
      var ev = EV[g.eventId], opt = ev && ev.opts[idx], sc = SC[g.scenario];
      if (!opt) { return null; }
      var before = {}, k;
      P.STATS.forEach(function (s) { before[s] = g.stats[s]; });
      var r1 = P.rand(g), r2 = P.rand(g);
      var mult = gainMult(g, sc), amp = sc.variance || 1;
      var d = {};
      P.STATS.forEach(function (s) { d[s] = opt.fx[s] || 0; });
      if (d.progress !== 0) { d.progress += Math.round((r1 - 0.5) * 2 * amp * 0.9); }
      if (d.zombie !== 0) { d.zombie += Math.round((r2 - 0.5) * 2 * amp * 0.9); }
      if (d.zombie > 0) { d.zombie = Math.round(d.zombie * (C.zombieScale || 1)); }
      if (d.progress > 0) { d.progress = Math.max(1, Math.round(d.progress * mult * (C.progressScale || 1))); }
      var drift = weeklyDrift(g, sc, mult);
      P.STATS.forEach(function (s) {
        var v = before[s] + d[s] + drift[s];
        if (s === 'zombie') {
          if (v >= 100 && before[s] <= C.guard.zombieCeil) { v = 99; }
        } else if (s === 'budget' || s === 'energy' || s === 'trust') {
          if (v <= 0 && before[s] > C.guard.floor) { v = 1; }
        }
        g.stats[s] = Math.round(P.clamp(v, 0, 100));
      });
      /* Langfristige Merkmale */
      if (ev.cond.flag) { delete g.flags[ev.cond.flag]; }
      var newFlags = [];
      opt.flags.forEach(function (f) {
        if (f.charAt(0) === '-') { delete g.flags[f.slice(1)]; }
        else { g.flags[f] = g.week; newFlags.push(f); }
      });
      g.history.push({ w: g.week, e: ev.id, o: idx, d: d });
      if (g.history.length > C.limits.history) { g.history.shift(); }
      g.decisions++;
      if (g.stats.zombie > g.peakZombie) { g.peakZombie = g.stats.zombie; }
      var end = evaluate(g);
      if (end) {
        g.status = end.status; g.reason = end.reason; g.eventId = ev.id;
        g.result = computeScore(g);
      } else {
        g.week++;
        drawEvent(g);
      }
      g.updated = Date.now();
      return { event: ev, option: opt, index: idx, delta: d, drift: drift, newFlags: newFlags, ended: !!end, before: before };
    },

    /* Erwartete Wirkung einer Option (ohne Zufallsstreuung, ohne Wochenroutine) für die Vorschau */
    preview: function (g, opt) {
      var sc = SC[g.scenario], mult = gainMult(g, sc), d = {};
      P.STATS.forEach(function (s) { d[s] = opt.fx[s] || 0; });
      if (d.zombie > 0) { d.zombie = Math.round(d.zombie * (C.zombieScale || 1)); }
      if (d.progress > 0) { d.progress = Math.max(1, Math.round(d.progress * mult * (C.progressScale || 1))); }
      return d;
    },

    /* Erfolge nach Spielende; ändert profile.achievements nicht, sondern liefert neue IDs */
    newAchievements: function (g, profile) {
      var out = [];
      P.ACHIEVEMENTS.forEach(function (a) {
        if (!profile.achievements[a.id] && a.check(g, profile)) { out.push(a.id); }
      });
      return out;
    }
  };
  P.REASONS = REASONS;
})(PZA);
