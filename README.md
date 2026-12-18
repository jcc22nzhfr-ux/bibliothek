# Bibliothek

Startseite für eigenständige HTML-Spiele. Die Seite besteht nur aus statischen Dateien und braucht weder Server noch Installation.

## Lokal starten

`index.html` per Doppelklick im Browser öffnen. Alle Pfade sind relativ.

## Auf GitHub Pages bereitstellen

1. Den Inhalt dieses Ordners in ein Repository hochladen. `index.html` liegt dabei direkt im Wurzelverzeichnis.
2. Unter *Settings → Pages* bei *Source* **Deploy from a branch** wählen, den Branch `main` und den Ordner `/ (root)` einstellen und speichern.
3. Nach ein bis zwei Minuten ist die Seite unter der angezeigten Adresse erreichbar.

Zum ersten Laden der Seite ist eine Internetverbindung nötig. Danach arbeitet die Bibliothek ohne weitere Netzwerkzugriffe.

## Neues Spiel hinzufügen

1. Den Spielordner nach `games/<spiel-id>/` kopieren. Die Datei `index.html` liegt direkt in diesem Ordner.
2. Optional ein Vorschaubild in `assets/images/` ablegen.
3. In `js/games.js` einen Eintrag in `BIBLIOTHEK_GAMES` ergänzen:

```js
{
  id: "mein-spiel",                  // eindeutig; Buchstaben, Ziffern, Bindestrich
  title: "Mein Spiel",
  description: "Kurzbeschreibung.",
  categories: ["Strategie"],         // Namen aus BIBLIOTHEK_CATEGORIES
  path: "./games/mein-spiel/",       // relativ
  image: "./assets/images/mein-spiel.svg",
  status: "available",
  added: "2026-12-18",               // für die Sortierung "Zuletzt hinzugefügt"
  version: "1.0",                    // optional
  instructions: "Anleitung …"        // optional
}
```

Status: `available` (spielbar), `coming-soon` (in Planung), `development` (in Entwicklung), `maintenance` (vorübergehend nicht verfügbar). Nur `available` lässt sich starten.

Fehlerhafte Einträge werden übersprungen. Die Seite zeigt dazu einen Hinweis an.

## Kategorien anpassen

In `js/games.js` die Liste `BIBLIOTHEK_CATEGORIES` bearbeiten (`id`, `icon`, `description`). Spiele verweisen über den Namen auf eine Kategorie und dürfen mehrere haben.

## Lokale Speicherung

| Schlüssel | Inhalt |
|---|---|
| `bibliothek_favorites_v1` | Liste der Favoriten-IDs |
| `bibliothek_theme_v1` | `dark` oder `light` |
| `bibliothek_recent_v1` | Zuletzt gestartete Spiele (ID und lokaler Zeitstempel) |

Die Bibliothek liest, ändert oder löscht keine anderen Schlüssel. Spiele unter derselben Adresse teilen sich den Browser-Speicher und brauchen eigene, eindeutige Schlüssel. Ist die Speicherung blockiert, bleibt die Bibliothek nutzbar. Ein Hinweis erscheint, und die Werte gelten nur für die aktuelle Sitzung.

Favoriten und Spielstände sind pro Browser und Gerät getrennt.

## Datenschutz

- Keine Netzwerkaufrufe, kein Tracking, keine Analyse, keine Fehlerberichte.
- Keine externen Schriften, Skripte, Bilder oder CDNs.
- Inhalte aus der Konfiguration werden als Text eingefügt.
- Pfade aus der Konfiguration müssen relativ sein.
- Gespeichert werden nur Favoriten, Darstellungsmodus und zuletzt gespielte Spiel-IDs.

## Einschränkungen

- Es gibt kein PNG-Symbol für den Home-Bildschirm von Tablets, nur ein SVG-Favicon.
- Es gibt keinen Service Worker. Ein Offline-Neustart der gehosteten Seite ist daher nicht garantiert.
- Die Rückkehr per Zurück-Taste setzt voraus, dass ein Spiel keine eigene Weiterleitung auslöst.
