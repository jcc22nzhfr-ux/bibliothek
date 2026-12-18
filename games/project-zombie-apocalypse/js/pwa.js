/* Project Zombie Apocalypse - Offline-Einrichtung (Service Worker) und Statusanzeige */
var PZA = PZA || {};
(function (P) {
  'use strict';
  var listeners = [];
  var W = P.PWA = {
    status: 'none', text: '', detail: '', reg: null,
    onChange: function (fn) { listeners.push(fn); fn(W); },
    set: function (status, text, detail) {
      W.status = status; W.text = text; W.detail = detail || '';
      listeners.forEach(function (fn) { fn(W); });
    },
    init: function () {
      if (location.protocol === 'file:') {
        W.set('local', '🟢 Lokale Datei', 'Diese Version läuft direkt aus der Datei und braucht keine Internetverbindung.');
        return;
      }
      if (!('serviceWorker' in navigator) || !window.caches) {
        W.set('none', '🔴 Offline noch nicht verfügbar', 'Dieser Browser oder diese Verbindung (nur HTTPS) unterstützt keine Offline-Einrichtung.');
        return;
      }
      W.set('setup', '🟡 Offline-Einrichtung läuft', 'Die Spieldateien werden lokal gespeichert.');
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        W.reg = reg;
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) { return; }
          W.set('setup', '🟡 Offline-Einrichtung läuft', 'Eine neue Version wird gespeichert.');
          nw.addEventListener('statechange', function () { if (nw.state === 'activated') { W.check(); } });
        });
        return navigator.serviceWorker.ready;
      }).then(function () { W.check(); }).catch(function () {
        W.set('none', '🔴 Offline noch nicht verfügbar', 'Die Offline-Einrichtung konnte nicht gestartet werden (z. B. kein HTTPS).');
      });
    },
    /* Fragt den Service Worker, ob alle Dateien im Cache liegen */
    check: function () {
      if (W.status === 'local') { return; }
      var reg = W.reg;
      var sw = reg && (reg.active || reg.waiting || reg.installing);
      if (!sw) { W.set('none', '🔴 Offline noch nicht verfügbar', 'Der Service Worker ist noch nicht aktiv.'); return; }
      var done = false, ch = new MessageChannel();
      var timer = setTimeout(function () {
        if (!done) { done = true; W.set('none', '🔴 Offline noch nicht verfügbar', 'Keine Antwort vom Service Worker.'); }
      }, 5000);
      ch.port1.onmessage = function (ev) {
        if (done) { return; }
        done = true; clearTimeout(timer);
        if (ev.data && ev.data.ready) {
          W.set('ready', '🟢 Offline bereit', 'Alle Spieldateien sind lokal gespeichert (Version ' + ev.data.version + '). Der Browser kann gespeicherte Daten bei Platzmangel trotzdem entfernen.');
        } else {
          W.set('none', '🔴 Offline noch nicht verfügbar', 'Die Dateien sind nicht vollständig gespeichert. Bitte die Seite mit Internetverbindung neu laden.');
        }
      };
      try { sw.postMessage({ type: 'STATUS' }, [ch.port2]); } catch (e) { clearTimeout(timer); done = true; W.set('none', '🔴 Offline noch nicht verfügbar', 'Statusabfrage nicht möglich.'); }
    },
    /* Nach neuer Version suchen (ausdrücklich vom Nutzer ausgelöst) */
    update: function () {
      if (!W.reg) { return false; }
      W.set('setup', '🟡 Offline-Einrichtung läuft', 'Es wird nach einer neuen Version gesucht.');
      W.reg.update().then(function () { setTimeout(function () { W.check(); }, 1500); }).catch(function () { W.check(); });
      return true;
    }
  };
})(PZA);
