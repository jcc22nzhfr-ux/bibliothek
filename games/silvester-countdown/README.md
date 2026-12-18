# 🎆 Countdown to Chaos!

Countdown-App im Querformat: fester Uhrzeiten-Countdown, Rakete, steigende Spannung und Mitternachtsfeuerwerk.
Reines HTML, CSS und JavaScript, keine Server, keine Fremdbibliotheken, vollständig offlinefähig (PWA).

Dateien: `index.html`, `style.css`, `logic.js`, `fx.js`, `sound.js`, `app.js`, `sw.js`, `manifest.webmanifest`, `reset.html`, drei PNG-Symbole.

## Veröffentlichen mit GitHub Pages

Den Inhalt dieses Ordners in ein Repository hochladen, GitHub Pages aktivieren, Seite einmal mit Internet öffnen, bis „Offline bereit“ erscheint.

## Bedienung

- „🎉 PARTY STARTEN!“ antippen, das schaltet den Ton frei.
- Ereignisse mit Uhrzeit und Titel in ⚙️ Einstellungen verwalten. Alles wird automatisch auf dem Gerät gespeichert.
- Ereignisse von 00:00 bis 05:59 Uhr zählen zum 1. Januar, alle anderen zum eingestellten Veranstaltungsdatum.
- Der Demo-Modus zeigt alle Phasen und das Feuerwerk, ohne echte Ereignisse oder Einstellungen zu ändern.
- Einstellungen lassen sich unter „Sichern & Offline“ exportieren und wieder importieren.

## Datenschutz

Alle Daten bleiben auf dem Gerät (localStorage). Die App ruft keine externen Adressen auf und überträgt nichts.

## Bekannte Einschränkungen

- Kein Hintergrundbetrieb: Ist die App nicht sichtbar, wird nichts ausgelöst. Ereignisse, die länger als 90 Sekunden zurückliegen, werden beim Zurückkehren stumm als erledigt markiert.
- Der Browser kann Website-Daten bei Nichtnutzung löschen. Einstellungen lassen sich per Export sichern.
