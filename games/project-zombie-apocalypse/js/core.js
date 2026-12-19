/* Project Zombie Apocalypse - Kern: Konfiguration, Zufall, Validierungshilfen */
var PZA = PZA || {};
(function (P) {
  'use strict';

  P.NAME = 'Project Zombie Apocalypse';
  P.VERSION = '1.2.0';
  P.FORMAT_VERSION = 1;
  P.KEY_PREFIX = 'pza_';
  P.DB_KEY = 'pza_save_v1';

  P.STATS = ['budget', 'energy', 'trust', 'zombie', 'progress'];
  P.SHORT = { b: 'budget', e: 'energy', t: 'trust', z: 'zombie', p: 'progress' };
  P.STAT_INFO = {
    budget: { icon: '💰', label: 'Budget' },
    energy: { icon: '⚡', label: 'Teamenergie' },
    trust: { icon: '🤝', label: 'Vertrauen' },
    zombie: { icon: '🧟', label: 'Zombie-Level' },
    progress: { icon: '📈', label: 'Fortschritt' }
  };

  /* Zentrale Spielregeln. Alle Balance-Werte stehen hier. */
  P.CONFIG = {
    weeks: 20,
    /* Faktoren auf positive Fortschritts- und Zombie-Werte aus Ereignissen */
    progressScale: 1.2,
    zombieScale: 2.0,
    start: { budget: 100, energy: 100, trust: 70, zombie: 10, progress: 0 },
    /* Wochenroutine: wirkt jede Woche zusätzlich zur Entscheidung */
    weekly: { budget: -2, energy: -2, trust: 0, zombie: 2, progress: 1 },
    /* Bremsen für Fortschrittsgewinne bei Chaos, Erschöpfung, fehlendem Vertrauen */
    gain: {
      zombieCrisis: { from: 41, mult: 0.8 },
      zombieHigh: { from: 61, mult: 0.55 },
      zombieApoc: { from: 81, mult: 0.35 },
      energyLow: { below: 25, mult: 0.8 },
      trustLow: { below: 25, mult: 0.85 }
    },
    /* Zombie-Aura: Zusatzwirkung pro Woche bei hohem Zombie-Level */
    aura: [
      { from: 61, energy: -2 },
      { from: 81, energy: -2, trust: -2, budget: -1 }
    ],
    /* Gnadenfrist: ein einzelnes Ereignis löst keine Sofortniederlage aus */
    guard: { floor: 12, zombieCeil: 88 },
    /* Score = Summe der Teile, danach mal Schwierigkeitsfaktor */
    score: { progress: 8, win: 400, budget: 2, energy: 2, trust: 2, calm: 3, weekLeft: 20, diffBonus: 0.15 },
    limits: { name: 20, importBytes: 1000000, manualSaves: 8, history: 40, highscores: 300, profiles: 30 }
  };

  P.LEVELS = [
    { min: 0, name: 'Alles unter Kontrolle', idx: 0 },
    { min: 21, name: 'Erste Warnzeichen', idx: 1 },
    { min: 41, name: 'Projektkrise', idx: 2 },
    { min: 61, name: 'Zombie-Projekt', idx: 3 },
    { min: 81, name: 'Projektapokalypse', idx: 4 },
    { min: 100, name: 'Game Over', idx: 5 }
  ];
  P.zombieLevel = function (z) {
    var r = P.LEVELS[0];
    for (var i = 0; i < P.LEVELS.length; i++) { if (z >= P.LEVELS[i].min) { r = P.LEVELS[i]; } }
    return r;
  };

  P.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
  P.isObj = function (o) { return o !== null && typeof o === 'object' && !Array.isArray(o); };
  P.isInt = function (v, lo, hi) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= lo && v <= hi; };
  P.isNum = function (v, lo, hi) { return typeof v === 'number' && isFinite(v) && v >= lo && v <= hi; };

  /* Reproduzierbarer Zufall (mulberry32). Der Zustand liegt im Spielstand (g.rng). */
  P.rand = function (g) {
    g.rng = (g.rng + 0x6D2B79F5) >>> 0;
    var t = g.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  var nameRe;
  try { nameRe = new RegExp('[^\\p{L}\\p{N} _.\'!\\-]', 'gu'); } catch (e) { nameRe = /[^A-Za-z0-9ÄÖÜäöüß _.'!\-]/g; }

  P.Sec = {
    uid: function (prefix) {
      var r = '';
      for (var i = 0; i < 3; i++) { r += Math.floor(Math.random() * 1679616).toString(36); }
      return (prefix || 'x') + Date.now().toString(36) + r;
    },
    isId: function (s) { return typeof s === 'string' && /^[A-Za-z0-9_-]{4,48}$/.test(s); },
    isKey: function (s) { return typeof s === 'string' && /^[A-Za-z][A-Za-z0-9]{0,31}$/.test(s); },
    /* Bereinigt einen Fantasienamen. Liefert {ok, value} oder {ok:false, error}. */
    cleanName: function (raw) {
      if (typeof raw !== 'string') { return { ok: false, error: 'Bitte einen Namen eingeben.' }; }
      var s = raw.normalize ? raw.normalize('NFC') : raw;
      s = s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\ufeff]/g, ' ');
      s = s.replace(/\s+/g, ' ').trim();
      if (s.indexOf('@') >= 0) { return { ok: false, error: 'Bitte keine E-Mail-Adresse eingeben, sondern einen Fantasienamen.' }; }
      s = s.replace(nameRe, '').replace(/\s+/g, ' ').trim();
      if (/\d{5,}/.test(s)) { return { ok: false, error: 'Bitte keine langen Zahlenfolgen verwenden (z. B. Nummern).' }; }
      if (s.length > P.CONFIG.limits.name) { s = s.slice(0, P.CONFIG.limits.name).trim(); }
      if (s.length < 2) { return { ok: false, error: 'Der Name braucht mindestens 2 Zeichen (Buchstaben oder Ziffern).' }; }
      return { ok: true, value: s };
    },
    cleanText: function (s, max) {
      if (typeof s !== 'string') { return ''; }
      return s.replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\ufeff]/g, ' ').slice(0, max || 80);
    }
  };
})(PZA);
