/*
 * Zentrale Konfiguration der Bibliothek.
 * Neue Spiele: einen Eintrag in BIBLIOTHEK_GAMES ergänzen (siehe README.md).
 *
 * Felder je Spiel:
 *   id            eindeutig, nur Buchstaben, Ziffern und Bindestrich
 *   title         Anzeigename
 *   description   Kurzbeschreibung
 *   categories    Liste von Kategorie-Namen aus BIBLIOTHEK_CATEGORIES
 *   path          relativer Pfad zum Spielordner, z. B. "./games/mein-spiel/"
 *   image         relativer Pfad zum Vorschaubild (optional)
 *   status        "available" | "coming-soon" | "development" | "maintenance"
 *   added         Datum "JJJJ-MM-TT" (für die Sortierung "Zuletzt hinzugefügt")
 *   version       Versionsangabe (optional)
 *   instructions  Spielanleitung (optional)
 */

var BIBLIOTHEK_CATEGORIES = [
  { id: "Strategie",   icon: "🧠", description: "Strategie- und Entscheidungsspiele" },
  { id: "Simulation",  icon: "🏗️", description: "Aufbau- und Simulationsspiele" },
  { id: "Fun & Chaos", icon: "😂", description: "Humorvolle Spiele" },
  { id: "Rätsel",      icon: "🧩", description: "Quiz- und Denkspiele" },
  { id: "Experimente", icon: "🚀", description: "Experimentelle Anwendungen" }
];

var BIBLIOTHEK_GAMES = [
  {
    id: "project-zombie",
    title: "Project Zombie Apocalypse",
    description: "Humorvolles, rundenbasiertes IT-Projektmanagement-Survival-Spiel. Du führst ein fiktives Projekt in 16 bis 20 Wochen auf 100 % Fortschritt, bevor Budget, Energie oder Vertrauen leer sind oder das Projekt zum Zombie wird.",
    categories: ["Strategie", "Simulation", "Fun & Chaos"],
    path: "./games/project-zombie-apocalypse/",
    image: "./assets/images/project-zombie.svg",
    status: "available",
    added: "2026-12-18",
    version: "1.2.0",
    instructions: "Ziel ist, das Projekt auf 100 % Fortschritt zu bringen.\nDu gibst einen Fantasienamen ein, wählst eines von fünf Projekten und entscheidest jede Woche bei einer Ereigniskarte zwischen drei Optionen (A, B, C), die Budget, Teamenergie, Vertrauen, Zombie-Level und Fortschritt verändern.\nGesteuert wird per Maus, Touch oder Tastatur (1/2/3 oder A/B/C, Enter, Esc).\nSieg: Fortschritt 100 %. Niederlage: Zombie-Level 100, Teamenergie 0, Budget 0, Vertrauen 0 oder Zeit abgelaufen."
  },
  {
    id: "it-landscape",
    title: "Build Your IT Landscape",
    description: "Erschaffe deine eigene IT-Landschaft: Systeme planen, verbinden und sicher betreiben.",
    categories: ["Strategie", "Simulation"],
    path: "./games/it-landscape/",
    image: "./assets/images/it-landscape.svg",
    status: "coming-soon",
    added: "2026-12-17",
    version: "",
    instructions: ""
  },
  {
    id: "silvester-countdown",
    title: "Silvester Countdown",
    description: "Der Jahreswechsel steht vor der Tür. Zähle mit, bevor es Mitternacht schlägt.",
    categories: ["Fun & Chaos"],
    path: "./games/silvester-countdown/",
    image: "./assets/images/silvester-countdown.svg",
    status: "available",
    added: "2026-12-18",
    version: "",
    instructions: ""
  }
];
