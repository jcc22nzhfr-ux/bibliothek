# 🧟 Project Zombie Apocalypse

**Survive the Project. Defeat the Chaos.**

| Angabe | Wert |
|---|---|
| Spielname | Project Zombie Apocalypse |
| Version | 1.3.0 (Spielstandformat 1), Änderungen siehe `CHANGELOG.md` |
| Ton | Musik und Geräusche, live erzeugt mit Web Audio (`js/audio.js`), keine Audiodateien. 🔊/🔇 in der Kopfleiste, Lautstärken unter „Einstellungen“. |
| Schlüsselpräfix localStorage | `pza_` (Spielstände unter `pza_save_v1`) |
| Einstieg | `index.html` |
| Eigenständige Datei | `project-zombie-apocalypse-offline.html` |
| Sprache | Deutsch |

**Kurzbeschreibung:** Ein humorvolles, rundenbasiertes Survival-Strategiespiel über IT-Projektmanagement. Du leitest ein fiktives IT-Projekt und musst es in 16 bis 20 Spielwochen auf 100 % Fortschritt bringen, bevor Budget, Teamenergie oder Vertrauen aufgebraucht sind oder das Projekt zum Zombie wird. Eine Partie dauert etwa 10 bis 20 Minuten.

## Spielanleitung

1. Beim ersten Start einen **Fantasienamen** eingeben (keine echten Namen).
2. **Neues Spiel** wählen und eines von fünf Projekten aussuchen.
3. Jede Runde ist eine Projektwoche. Eine Ereigniskarte zeigt eine Situation und **drei Entscheidungen** (A, B, C).
4. Jede Entscheidung verändert mehrere Kennzahlen. Danach wirkt die **Wochenroutine**: Budget und Energie sinken, das Chaos wächst.
5. Manche Entscheidungen hinterlassen ein **offenes Risiko** (z. B. „Technische Prüfung übersprungen“). Es wird angezeigt und kann später als Folgeereignis zurückkommen.
6. **Sieg:** Fortschritt erreicht 100 %. **Niederlage:** Zombie-Level 100, Teamenergie 0, Budget 0, Vertrauen 0 oder die Zeit läuft ab.

Bedienung mit Maus, Touch oder Tastatur (Tasten `1` `2` `3` oder `A` `B` `C`, `Enter` für „Weiter“, `Esc` schließt Dialoge).

### Kennzahlen

| Kennzahl | Start | Bereich |
|---|---|---|
| 💰 Budget | 100 | 0–100 |
| 📅 Zeit | 20 Wochen (Go-Live-Szenario 16) | – |
| ⚡ Teamenergie | 100 | 0–100 |
| 🤝 Stakeholder-Vertrauen | 62–72 je Projekt | 0–100 |
| 🧟 Zombie-Level | 10 (Legacy 16) | 0–100 |
| 📈 Projektfortschritt | 0 (KI 8, Go-Live 12) | 0–100 |

### Zombie-Stufen

| Zombie-Level | Zustand | Wirkung |
|---|---|---|
| 0–20 | Alles unter Kontrolle | – |
| 21–40 | Erste Warnzeichen | erste Zombies im Büro |
| 41–60 | Projektkrise | Fortschritt × 0,8 |
| 61–80 | Zombie-Projekt | Fortschritt × 0,55, Teamenergie −2 pro Woche |
| 81–99 | Projektapokalypse | Fortschritt × 0,35, zusätzlich Energie, Vertrauen und Budget sinken |
| 100 | Game Over | – |

Das Büro im Bild verändert sich mit dem Zombie-Level: Farben, flackernde Bildschirme, Aktenstapel, Alarmlicht und immer mehr Zombies.

### Projekte

| Projekt | Schwierigkeit | Besonderheit |
|---|---|---|
| 📄 The Digital Transformation | Leicht | Vertrauen sinkt jede Woche um 1. Viele Team- und Stakeholder-Ereignisse. |
| 🏢 ERP of Doom | Mittel | Zugesagter Zusatzumfang kostet jede Woche 2 Budget. Viele Scope- und Budget-Ereignisse. |
| 🗿 Legacy Never Dies | Schwer | Höheres Startchaos. Eine übersprungene Prüfung erhöht das Zombie-Level jede Woche. |
| 🤖 AI Gone Wild | Sehr schwer | Ergebnisse streuen stärker. Ein akzeptiertes Sicherheitsrisiko lässt das Chaos wachsen. |
| ⏳ The Impossible Go-Live | Extrem | Nur 16 Wochen. Ein beschleunigter Go-live kostet jede Woche Energie. |

Insgesamt gibt es 71 Ereignisse in 8 Kategorien, davon 10 projektspezifische, 3 Zombie-Ereignisse (ab bestimmtem Zombie-Level) und 9 Folgeereignisse für Langzeitfolgen. Innerhalb einer Partie wiederholt sich kein Ereignis.

### Regeln für das Spielende (Reihenfolge)

Nach jeder Entscheidung wird in dieser Reihenfolge geprüft:

1. Fortschritt ≥ 100 → **Sieg** (hat immer Vorrang)
2. Zombie-Level ≥ 100 → Niederlage
3. Teamenergie ≤ 0 → Niederlage
4. Budget ≤ 0 → Niederlage
5. Vertrauen ≤ 0 → Niederlage
6. Letzte Woche erreicht → Niederlage („Zeit abgelaufen“)

**Fairness:** Ein einzelnes Ereignis beendet das Spiel nie schlagartig. Liegt ein Wert vor der Entscheidung noch über 12 (Zombie-Level unter 89), wird er höchstens auf 1 bzw. 99 gesetzt. Kritische Werte blinken rot. Folgeereignisse treten frühestens 1 bis 2 Wochen nach der auslösenden Entscheidung auf, und offene Risiken sind jederzeit sichtbar.

### Gesamtscore

Alle Werte stehen zentral in `js/core.js` unter `CONFIG.score`.

```
Score = ( Fortschritt × 8
        + 400, falls gewonnen
        + Budget × 2 + Teamenergie × 2 + Vertrauen × 2
        + (100 − Zombie-Level) × 3
        + eingesparte Wochen × 20, falls gewonnen )
        × (1 + 0,15 × (Schwierigkeit − 1))
```

Die Bestenliste sortiert nach Punkten, bei Gleichstand nach höherem Fortschritt, dann nach dem älteren Eintrag. Sie kann nach Projekt gefiltert werden und enthält nur lokale Daten.

## Start und Nutzung

### Lokal (ohne Server, ohne Internet)

`project-zombie-apocalypse-offline.html` per Doppelklick im Browser öffnen. Die Datei enthält das komplette Spiel. Auch `index.html` funktioniert per Doppelklick, solange die Ordner `css`, `js` und `icons` daneben liegen.

Hinweis: Spielstände der lokalen Datei liegen im Speicher des Browsers für diese Datei. Wird die Datei verschoben oder umbenannt, sieht der Browser einen anderen Speicherbereich. Dann den Spielstand per Export und Import übertragen.

### Bereitstellung über GitHub Pages

1. Den Inhalt dieses Ordners in ein Repository hochladen.
2. GitHub Pages für das Repository aktivieren.
3. Die Seite einmal mit Internetverbindung öffnen. Oben rechts erscheint nach kurzer Zeit „🟢 Offline bereit“.

Alle Pfade sind relativ. Es gibt keine fest eingetragenen Domains, Benutzernamen oder Repository-Namen. Der Service Worker gilt nur für den eigenen Ordner und verwaltet nur Caches mit dem Präfix `pza-cache-`.

### iPad (Safari) als Web-App

1. Die Seitenadresse in Safari öffnen und warten, bis „🟢 Offline bereit“ erscheint.
2. Teilen-Symbol → **Zum Home-Bildschirm**.
3. Das Spiel startet danach vom Home-Bildschirm im Vollbild und funktioniert offline.

Die installierte Web-App hat auf dem iPad einen eigenen Speicherbereich, getrennt von Safari. Spielstände deshalb bei Bedarf per Export und Import übertragen.

### Offline-Status

| Anzeige | Bedeutung |
|---|---|
| 🟢 Offline bereit | Der Service Worker hat bestätigt, dass alle Spieldateien im Cache liegen. |
| 🟡 Offline-Einrichtung läuft | Die Dateien werden gerade gespeichert. |
| 🔴 Offline noch nicht verfügbar | Kein Service Worker möglich (z. B. kein HTTPS) oder Dateien unvollständig. |
| 🟢 Lokale Datei | Die Datei wurde direkt geöffnet und braucht keinen Cache. |

Browser können zwischengespeicherte Daten bei Platzmangel oder nach langer Nichtnutzung löschen. Unter „Einstellungen“ lässt sich dauerhafter Speicher anfragen. Regelmäßige Exporte sind die sicherste Sicherung.

## Profile, Speichern und Laden

- **Profile:** beliebig viele (technische Grenze 30), jedes mit eigener interner ID, eigenen Spielständen, Statistiken, Erfolgen und Bestenlisten-Einträgen. Gleichnamige Profile bleiben getrennt. Umbenennen und Löschen (mit Sicherheitsabfrage) unter „👥 Profile“.
- **Automatisch gespeichert** wird nach jeder Entscheidung, beim Wechsel ins Hauptmenü, beim Profilwechsel, nach Spielende und beim Schließen der Seite.
- **💾 Spiel speichern** legt einen manuellen Spielstand an (bis zu 8 je Profil, einer je Partie). Eine Erfolgsmeldung erscheint nur, wenn das Speichern nachweislich geklappt hat.
- **📂 Spiel laden** zeigt alle Spielstände mit Spielername, Projekt, Woche, Fortschritt, Zeitpunkt und Status.
- Schlägt das Speichern fehl (Speicher voll oder gesperrt), erscheint oben ein Warnbanner mit „Jetzt exportieren“. Ist der Speicher komplett gesperrt, bleibt das Spiel spielbar.

### JSON-Export und -Import

- **📤 Spielstand exportieren** speichert das aktive Profil als JSON-Datei: Formatversion, Profil-ID, Spielername, Spielstände (Projekt, Kennzahlen, Entscheidungsverlauf, Langzeitfolgen, Zufallszustand), Erfolge, Statistiken und Bestenlisten-Einträge. Falls ein Download blockiert ist: „Einstellungen → Export als Text“.
- **📥 Spielstand importieren** liest eine Datei lokal ein (maximal 1 MB), prüft Format, Version und jeden einzelnen Wert und lehnt Ungültiges ab, ohne vorhandene Daten zu verändern. Gibt es das Profil schon, wählst du zwischen **Zusammenführen** (nur neuere Stände werden übernommen) und **Als Kopie importieren**.
- Geräteübergreifend: Datei exportieren, selbst auf das andere Gerät übertragen (z. B. per AirDrop, Kabel oder Cloud-Ordner deiner Wahl), dort importieren und weiterspielen. Es gibt keine automatische Synchronisierung.

Der gespeicherte Zufallszustand sorgt dafür, dass ein geladener Spielstand bei gleichen Entscheidungen denselben Verlauf nimmt.

## Datenschutz und Informationsschutz

- Alle Inhalte, Projekte, Personen, Systeme und Zahlen sind frei erfunden.
- Einzige Eingabe ist ein Fantasiename (2–20 Zeichen). E-Mail-Adressen und lange Zahlenfolgen werden abgelehnt, Sonderzeichen entfernt.
- Keine Netzwerkaufrufe der Spiellogik, kein Tracking, keine Telemetrie, keine Werbung, keine externen Schriften, Skripte, Bilder oder CDNs. Eine Content-Security-Policy (`connect-src 'none'`) verhindert zusätzlich Datenverbindungen aus der Seite.
- Alle Texte werden als Text ins Dokument geschrieben (kein `innerHTML`, kein `eval`). Importierte Daten werden nie ausgeführt, sondern Wert für Wert geprüft und neu aufgebaut.
- Daten bleiben ausschließlich im Browser des Geräts. „Einstellungen → Alle Spieldaten löschen“ entfernt sie vollständig.

## Dateien

```
index.html                               Einstieg (PWA)
manifest.webmanifest                     Web-App-Manifest
sw.js                                    Service Worker (Offline-Cache, versioniert)
project-zombie-apocalypse-offline.html   Eigenständige Datei
CHANGELOG.md                             Änderungsprotokoll
css/style.css                            Gestaltung, Responsive Layout
js/                                      Spielcode (Regeln, Ereignisse, Speicherung, Oberfläche)
icons/                                   App-Icons
```

## Bekannte Einschränkungen

- Echte Touch-Gesten wurden nicht auf einem Gerät geprüft. Alle Bedienelemente sind normale Schaltflächen ohne Hover-Abhängigkeit.
- Speicherbereiche sind getrennt je Browser, je Herkunft (GitHub Pages, lokale Datei) und je installierter Web-App. Übertragung nur per Export und Import.
- Browser können lokale Daten und den Offline-Cache bei Platzmangel löschen.
