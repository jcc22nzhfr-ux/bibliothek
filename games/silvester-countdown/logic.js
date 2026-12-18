/* Countdown-Logik: reine Funktionen ohne DOM, unabhängig von Animationen. */
(function (root) {
  'use strict';

  var TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
  var DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  var ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
  var NIGHT_END = 6; // 00:00 bis 05:59 gehört zum Folgetag
  var MAX_EVENTS = 200;

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function isTime(s) { return typeof s === 'string' && TIME_RE.test(s); }

  function parseDate(s) {
    var m = typeof s === 'string' ? DATE_RE.exec(s) : null;
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return { y: y, m: mo, d: d };
  }

  // Heutiges Datum (in der Nacht bis 05:59 Uhr noch der Vortag, weil 00:00-05:59 zum Folgetag zählt)
  function defaultDate(now) {
    var n = new Date(now);
    if (n.getHours() < NIGHT_END) n = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
    return n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate());
  }

  var DEF_TITLE = 'Countdown to Chaos!', DEF_ICON = '🎆';
  var DEF_FIN_BIG = '🎊 FROHES NEUES JAHR! 🎊', DEF_FIN_SMALL = 'Die Party war ein riesiger Knaller – danke fürs Mitfeiern! 🥳';
  function textIn(v, max, def, allowEmpty) {
    if (typeof v !== 'string') return def;
    var t = v.trim();
    if (!t && !allowEmpty) return def;
    return t.length <= max ? t : def;
  }

  // Zeitstempel eines Ereignisses (lokale Zeit); 00:00-05:59 -> Folgetag
  function eventTime(dateStr, time) {
    var d = parseDate(dateStr);
    var h = +time.slice(0, 2), mi = +time.slice(3, 5);
    var extra = h < NIGHT_END ? 1 : 0;
    return new Date(d.y, d.m - 1, d.d + extra, h, mi, 0, 0).getTime();
  }

  function hhmm(ts) { var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  function genId() {
    return 'e' + Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36);
  }

  function intIn(v, lo, hi, def) { return (typeof v === 'number' && isFinite(v) && Math.round(v) >= lo && Math.round(v) <= hi) ? Math.round(v) : def; }

  function defaults(now) {
    return {
      v: 1,
      date: defaultDate(now),
      dateAuto: true,
      showTitle: true, showNext: true, showUpcoming: true,
      title: DEF_TITLE, iconL: DEF_ICON, iconR: DEF_ICON,
      finBig: DEF_FIN_BIG, finSmall: DEF_FIN_SMALL,
      start: '18:00',
      volume: 0.7,
      sound: true,
      style: 'glamour',
      jingle: 'schlitten', eggCount: 5,
      eggSecs: 7,
      egg: true,
      reduced: false,
      events: [
        { id: 'standard-1900', time: '19:00', title: 'Das erste Spiel beginnt!', icon: '⭐' },
        { id: 'standard-2000', time: '20:00', title: 'Zeit für die nächste Runde!', icon: '⭐' },
        { id: 'standard-2300', time: '23:00', title: 'Das große Finale!', icon: '⭐' },
        { id: 'standard-0000', time: '00:00', title: 'FROHES NEUES JAHR!', icon: '🌙' }
      ]
    };
  }

  function sortedEvents(s) {
    return s.events.map(function (e) {
      return { id: e.id, time: e.time, title: e.title, icon: e.icon || '⭐', ts: eventTime(s.date, e.time) };
    }).sort(function (a, b) { return a.ts - b.ts || (a.id < b.id ? -1 : 1); });
  }

  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  // Berechnet nächstes Ereignis und Fortschritt anhand der echten Zeit
  function compute(s, now) {
    var evs = sortedEvents(s);
    var startTs = eventTime(s.date, s.start);
    var idx = -1;
    for (var i = 0; i < evs.length; i++) { if (evs[i].ts > now) { idx = i; break; } }
    var res = { events: evs, next: null, prevTs: startTs, progress: 0 };
    if (idx < 0) return res;
    res.next = evs[idx];
    res.prevTs = idx > 0 ? evs[idx - 1].ts : startTs;
    var span = res.next.ts - res.prevTs;
    res.progress = span > 0 ? clamp01((now - res.prevTs) / span) : 0;
    return res;
  }

  // Phase 1..6, ab Mitternacht 7 – nur abhängig von Veranstaltungsdatum und Uhrzeit
  function phaseFor(s, now) {
    var d = parseDate(s.date);
    var at = function (h, m, extra) { return new Date(d.y, d.m - 1, d.d + (extra || 0), h, m, 0, 0).getTime(); };
    if (now >= at(0, 0, 1)) return 7;
    if (now >= at(23, 55)) return 6;
    if (now >= at(23, 0)) return 5;
    if (now >= at(22, 0)) return 4;
    if (now >= at(21, 0)) return 3;
    if (now >= at(20, 0)) return 2;
    return 1;
  }

  function firedKey(s, ev) { return s.date + '|' + ev.id + '|' + ev.time; }

  // Fällige, noch nicht ausgelöste Ereignisse (jedes Ereignis nur einmal)
  function dueEvents(s, now, fired) {
    return sortedEvents(s).filter(function (e) {
      return e.ts <= now && !fired[firedKey(s, e)];
    });
  }

  function formatCountdown(ms) {
    var t = Math.max(0, Math.ceil(ms / 1000));
    var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
    return pad(h) + ':' + pad(m) + ':' + pad(sec);
  }

  function fail(msg) { return { ok: false, error: msg }; }

  function validateEvent(e) {
    if (!e || typeof e !== 'object') return 'Ungültiges Ereignis.';
    if (typeof e.id !== 'string' || !ID_RE.test(e.id)) return 'Ungültige Ereignis-ID.';
    if (!isTime(e.time)) return 'Ungültige Uhrzeit: ' + String(e.time).slice(0, 10);
    if (typeof e.title !== 'string' || !e.title.trim()) return 'Leerer Titel.';
    if (e.title.trim().length > 80) return 'Titel zu lang (max. 80 Zeichen).';
    if (e.icon !== undefined && (typeof e.icon !== 'string' || e.icon.length > 8)) return 'Symbol zu lang (max. 8 Zeichen).';
    return null;
  }

  function validateSettings(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return fail('Keine gültige Einstellungsdatei.');
    if (o.v !== 1) return fail('Unbekannte Version der Einstellungen.');
    if (!parseDate(o.date)) return fail('Ungültiges Veranstaltungsdatum.');
    if (!isTime(o.start)) return fail('Ungültiger Veranstaltungsbeginn.');
    if (typeof o.volume !== 'number' || !isFinite(o.volume) || o.volume < 0 || o.volume > 1) return fail('Ungültige Lautstärke.');
    if (typeof o.sound !== 'boolean' || typeof o.reduced !== 'boolean') return fail('Ungültige Schalter.');
    if (!Array.isArray(o.events) || o.events.length > MAX_EVENTS) return fail('Ungültige Ereignisliste.');
    var seen = {}, out = [];
    for (var i = 0; i < o.events.length; i++) {
      var e = o.events[i];
      var err = validateEvent(e);
      if (err) return fail(err);
      if (seen[e.id]) return fail('Doppelte Ereignis-ID: ' + e.id);
      seen[e.id] = 1;
      out.push({ id: e.id, time: e.time, title: e.title.trim(), icon: textIn(e.icon, 8, e.id === 'standard-0000' ? '🌙' : '⭐', false) });
    }
    return {
      ok: true,
      data: { v: 1, date: o.date, dateAuto: o.dateAuto !== false, showTitle: o.showTitle !== false, showNext: o.showNext !== false, showUpcoming: o.showUpcoming !== false, title: textIn(o.title, 40, DEF_TITLE, false), iconL: textIn(o.iconL, 8, DEF_ICON, true), iconR: textIn(o.iconR, 8, DEF_ICON, true), finBig: textIn(o.finBig, 60, DEF_FIN_BIG, false), finSmall: textIn(o.finSmall, 120, DEF_FIN_SMALL, false), start: o.start, volume: o.volume, sound: o.sound, style: (typeof o.style === 'string' && /^[a-z]{1,20}$/.test(o.style)) ? o.style : 'glamour', jingle: (typeof o.jingle === 'string' && /^[a-z]{1,20}$/.test(o.jingle)) ? o.jingle : 'schlitten', eggCount: intIn(o.eggCount, 1, 50, 5), eggSecs: intIn(o.eggSecs, 2, 60, 7), egg: o.egg !== false, reduced: o.reduced, events: out }
    };
  }

  var api = {
    isTime: isTime, parseDate: parseDate, defaultDate: defaultDate, eventTime: eventTime,
    hhmm: hhmm, genId: genId, defaults: defaults, sortedEvents: sortedEvents, compute: compute,
    phaseFor: phaseFor, firedKey: firedKey, dueEvents: dueEvents, formatCountdown: formatCountdown,
    validateEvent: validateEvent, validateSettings: validateSettings
  };
  root.CCLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
