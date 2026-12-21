# Changelog: Project Zombie Apocalypse

Maßgebliche Versionsquellen: `P.VERSION` in `js/core.js` und `VERSION` in `sw.js`. Beide müssen gleich sein. Die Versionsnummer in `README.md` wird mitgeführt.

Format: neueste Version oben. Versionsschema `Major.Minor.Patch`:
- Major: Spielstandformat ändert sich oder Spielprinzip ändert sich grundlegend.
- Minor: neue Funktionen oder Inhalte.
- Patch: Fehlerkorrekturen und kleine Anpassungen.

## So wird gepflegt

Bei jeder Änderung:
1. Eintrag unter „Unveröffentlicht“ ergänzen (Neu, Geändert, Behoben).
2. Zur Veröffentlichung: Version in `js/core.js` und `sw.js` gleich erhöhen, `README.md` anpassen, Offline-Datei neu bauen.
3. Abschnitt „Unveröffentlicht“ unter der neuen Versionsnummer mit Datum einfügen.

## Unveröffentlicht

- (noch keine Einträge)

## 1.4.0 (21.12.2026)

- Neu: 90 weitere Ereignisse (jetzt 161). Je Projekt 15 neue Ereignisse mit Bezug zu Titel und Thema (Aktenordner, ERP-Wunschliste, Altsystem, KI, Go-live-Termin) und 15 neue allgemeine Ereignisse für Projektstart, Projektmitte und Projektende (`js/events.js`).
- Neu: Projektphasen. Ereignisse können über `cond.ph` (`a` Start, `b` Mitte, `c` Ende) an einen Abschnitt der Laufzeit gebunden werden (`P.phaseOf` in `js/game.js`). Start: Auftrag, Kick-off, Team, Risiken. Ende: Restpunkte, Abnahme, Übergabe, Lessons Learned. Die bisherigen Ereignisse wurden den Phasen zugeordnet.
- Geändert: Projektspezifische Ereignisse werden stärker bevorzugt (Gewicht 4 statt 2,5), damit sich die Projekte weniger überschneiden.

## 1.3.0 (19.12.2026)

- Neu: Animierte Spielanleitung mit Bildern aus dem Spiel (`js/help.js`). Rundgang in sechs Schritten (Ziel, Ereignis, Entscheiden, Folgen, Zombie-Level, Ende) mit Autoplay, Vor/Zurück und Pause, die fünf Kennzahlen als Kacheln und eine Galerie des Büros bei fünf Zombie-Stufen.
- Neu: `P.Scene.snapshot` in `js/render.js` zeichnet das Büro auf eine eigene Zeichenfläche, ohne die Hauptszene zu beeinflussen.
- Geändert: Die bisherigen Regeltexte stehen weiter in der Spielanleitung (aufklappbar unter „Alle Regeln im Überblick“).
- Bei „Animationen: Reduziert“ laufen Rundgang und Büro-Bilder nicht automatisch, die Bilder bleiben als Standbild sichtbar.

## 1.2.0

- Versionsnummer in `README.md` an `js/core.js`, `sw.js` und die Offline-Datei angeglichen (vorher 1.1.1).
- Inhaltliche Änderungen gegenüber 1.1.1: nicht dokumentiert.

## 1.1.1

- Inhaltliche Änderungen: nicht dokumentiert. Stand laut früherer `README.md`.
