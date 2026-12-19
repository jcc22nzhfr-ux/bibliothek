/* Project Zombie Apocalypse - Sprüche der Büro-Figuren im Hauptmenü (nur Text, keine Logik) */
var PZA = PZA || {};
(function (P) {
  'use strict';
  P.Chatter = {
    /* Projektmanager, die hochgehoben werden */
    pm: [
      /* Panik */
      'ICH WILL HIER DOCH NUR ARBEITEN!', 'Was habe ich falsch gemacht?!', 'Das stand NICHT im Projektauftrag!', 'Ich bin Projektmanager, kein Astronaut!',
      'WER HAT DAS FREIGEGEBEN?!', 'Ich möchte das eskalieren!', 'Das ist ein ungeplantes Projektrisiko!', 'HILFE! Mein Lenkungskreis!',
      'Ich brauche sofort ein Change Request!', 'Das war so nicht abgestimmt!',
      /* Sarkasmus */
      'Ah, endlich mal ein Projekt mit Höhenflug.', 'Kannst du mich direkt ins Wochenende tragen?', 'Ist das jetzt agiles Arbeiten?',
      'Super. Noch ein Stakeholder mit Sonderwünschen.', 'Ich nehme das mal als Feedback.', 'Das kommt ins nächste Lessons Learned.',
      'Mein Kalender war heute eigentlich voll.', 'Typisch. Wieder ohne Vorankündigung.', 'Wenigstens bewegt sich hier mal etwas.', 'Ich hatte eigentlich einen Jour fixe.',
      /* Projektmanagement-Wahnsinn */
      'Meine Meilensteine liegen jetzt unter mir!', 'Dafür gibt es keinen Prozess!', 'Das muss erst durch den Lenkungskreis!', 'Ich bin nicht für die Schwerkraft zuständig!',
      'Kann das bitte jemand dokumentieren?', 'Wo ist mein Risikoregister?!', 'Wir brauchen dringend einen Workshop!', 'Das ist definitiv außerhalb des Scopes!',
      'Ich sehe hier Klärungsbedarf.', 'Können wir dazu einen Termin machen?',
      /* Völlig absurd */
      'Ich kündige und werde Scrum Master!', 'Mein Burnout hat gerade Höhenangst.', 'Ich sehe mein Gantt-Diagramm von hier oben!', 'Mein Projektbudget fällt schneller als ich!',
      'Ich bin offiziell ein schwebendes Arbeitspaket.', 'Wenn du mich loslässt, buche ich Überstunden!', 'Das ist kein Flug! Das ist eine Eskalation!', 'Ich verlange eine Gefährdungsbeurteilung!',
      'Meine Work-Life-Balance ist gerade gekippt.', 'Bitte nicht schütteln, ich bin schon agil genug!',
      /* Ergänzungen */
      'Das Thema nehme ich mit in den Parkplatz.', 'Ich setze das auf die Agenda. Von hier oben.', 'Ist die Landung im Budget enthalten?', 'Ich bin kurz offline. Also in der Luft.',
      'Das ist nicht kritisch, das ist nur steil.', 'Ich brauche eine Freigabe für den Abstieg!'
    ],
    /* Die vier Arbeitsplätze von links nach rechts */
    desk: [
      /* 1: Fachlicher Experte */
      [
        'Das haben wir schon immer so gemacht!', 'Fachlich ist das alles ganz einfach.', 'Ich habe da noch 37 Anforderungen.', 'Das ist kein Fehler, das ist ein Fachprozess.',
        'Können wir die Anforderungen nochmal ändern?', 'Das habe ich aber anders verstanden!', 'Ich brauche nur eine kleine Anpassung.', 'Die Ausnahme ist eigentlich unser Standard.',
        'Dafür gibt es bestimmt eine Excel-Datei.', 'Der Fachbereich hat noch eine Idee!', 'Das war in der letzten Version noch anders.', 'Das muss ich kurz mit dem Fachbereich klären.',
        'Eigentlich brauchen wir nur einen Knopf mehr.', 'Das ist doch selbsterklärend!', 'Ich habe das mal kurz aufgeschrieben. Auf 12 Seiten.', 'Das ist ein Sonderfall. Wie alle anderen auch.',
        'Wir machen das seit 1998 so. Wieso ändern?', 'Kann das System nicht einfach mitdenken?', 'Das steht so nicht im Handbuch. Aber im Kopf.', 'Der Prozess ist klar. Nur nicht allen.'
      ],
      /* 2: Technischer Experte / IT-Architekt */
      [
        'Das passt nicht in unsere Architektur!', 'Wer hat diese Schnittstelle genehmigt?', 'Technisch geht alles. Theoretisch.', 'Das ist historisch gewachsen.',
        'Wir brauchen erst eine Architekturentscheidung.', 'Das ist kein Bug, das ist technische Schuld.', 'Ich zeichne dazu mal ein Diagramm.', 'Das muss erst durch den Architektur-Check.',
        'Wer betreibt das später eigentlich?', 'Das ist eine interessante Designentscheidung ...', 'Das skaliert. Bis zum zweiten Nutzer.', 'Dafür bräuchten wir eine Zielarchitektur.',
        'Das Diagramm ist leider schon veraltet.', 'Das ist ein Monolith mit Zukunftsangst.', 'Wir sollten das erst entkoppeln. Alles.', 'Das lösen wir mit einer Abstraktionsschicht.',
        'Ich nenne das jetzt ein Zielbild.', 'Diese Abhängigkeit kenne ich nicht. Das ist schlecht.', 'Das war ein temporärer Workaround. 2016.', 'Bitte keine Schatten-IT auf meinem Schatten-Server.'
      ],
      /* 3: Programmierer */
      [
        'Auf meinem Rechner funktioniert es!', 'Das ist kein Bug. Das ist ein Feature.', 'Nur noch ein kleiner Commit!', 'Wer hat meinen Code angefasst?!',
        'Ich habe nichts geändert. Ehrlich!', 'Das kompiliert bestimmt irgendwann.', 'Bitte nicht deployen! BITTE!', 'Ich debugge seit gestern denselben Fehler.',
        'Das Problem sitzt zwischen Tastatur und Stuhl.', 'Ich brauche Kaffee. Und ein neues Backend.', 'Das war nur ein TODO. Von 2019.', 'Ich kommentiere das später. Versprochen.',
        'Warum funktioniert das? Bitte nichts anfassen!', 'Es sind nur 4000 Zeilen Änderung.', 'Ich habe es einfach mal neu geschrieben.', 'Stack Overflow ist mein Pair Programmer.',
        'Das ist nur eine Zeile. Aber welche?', 'Ich habe die Tests deaktiviert. Dann sind sie grün.', 'Eine Null? Das habe ich nicht kommen sehen.', 'Das Wochenende ist ein Merge-Konflikt.'
      ],
      /* 4: Entwickler / DevOps */
      [
        'Die Pipeline ist schon wieder rot.', 'Wer hat Freitagabend deployed?!', 'In der Testumgebung lief es noch!', 'Das Deployment war erfolgreich. Leider.',
        'Der Server hat einfach aufgegeben.', 'Ich habe nur kurz die Config geändert.', 'Rollback? Welcher Rollback?', 'Das Monitoring sagt, alles ist grün. Komisch.',
        'Wir nennen das jetzt einen Hotfix.', 'Ich habe die Logs gelesen. Jetzt brauche ich Urlaub.', 'Der Container startet. Und stirbt. Im Kreis.', 'Bei mir ist die Produktion nur ein Gefühl.',
        'Das Zertifikat ist gestern abgelaufen. Wie jedes Jahr.', 'Ich habe die Datenbank nur kurz neu gestartet.', 'Wir haben Monitoring. Wir schauen nur nicht hin.', 'Der Alarm klingelt. Das ist neu.',
        'Das war ein Infrastruktur-Feature.', 'Wer hat den Speicherplatz gegessen?', 'Ich habe es auch aus- und wieder eingeschaltet.', 'Der Pager und ich haben eine Beziehung.'
      ]
    ]
  };
})(PZA);
