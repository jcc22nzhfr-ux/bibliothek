/* Project Zombie Apocalypse - Szenarien, Ereignisse, Meldungen (alles frei erfunden) */
var PZA = PZA || {};
(function (P) {
  'use strict';

  P.CATEGORIES = {
    scope: { name: 'Anforderungen & Scope Creep', icon: '📝' },
    budget: { name: 'Budget & Finanzierung', icon: '💰' },
    time: { name: 'Termine & Meilensteine', icon: '⏰' },
    stake: { name: 'Stakeholder & Entscheidungen', icon: '🕴️' },
    tech: { name: 'Technik & Entwicklung', icon: '🛠️' },
    team: { name: 'Team & Ressourcen', icon: '👥' },
    sec: { name: 'Security & Qualität', icon: '🛡️' },
    live: { name: 'Go-live & Betrieb', icon: '🚀' }
  };

  /* Langfristige Merkmale (sichtbar als "Offene Risiken") */
  P.FLAGS = {
    technicalReviewSkipped: 'Technische Prüfung übersprungen',
    stakeholderEscalated: 'Stakeholder eskaliert',
    teamOverloaded: 'Team überlastet',
    securityRiskAccepted: 'Sicherheitsrisiko akzeptiert',
    goLiveAccelerated: 'Go-live beschleunigt',
    scopeAccepted: 'Zusatzumfang zugesagt',
    testsSkipped: 'Tests verschoben'
  };

  /* Szenarien. Eigene Regeln: start (Ausgangswerte), weekly (Wochenroutine),
     gain (Fortschrittsfaktor), variance (Zufallsstreuung), bias (Ereignisgewichte),
     flagDrift (Zusatzwirkung pro Woche, solange ein Merkmal aktiv ist). */
  P.SCENARIOS = [
    {
      id: 'digital', title: 'The Digital Transformation', icon: '📄', diff: 1, diffName: 'Leicht',
      desc: 'Der Aktenordner „Original“ soll digital werden. Die Belegschaft liebt Papier und hat dafür Argumente.',
      challenge: 'Veränderungsmüdigkeit: Das Vertrauen sinkt jede Woche leicht. Viele Team- und Stakeholder-Ereignisse.',
      start: { trust: 72 }, weekly: { trust: -1 }, gain: 1.0, variance: 1, weeks: 20,
      bias: { team: 1.6, stake: 1.5, live: 1.2 }, flagDrift: {}
    },
    {
      id: 'erp', title: 'ERP of Doom', icon: '🏢', diff: 2, diffName: 'Mittel',
      desc: 'Ein neues ERP-System soll alles können. Wirklich alles. Die Wunschliste ist bereits länger als das Handbuch.',
      challenge: 'Scope-Sumpf: Zugesagter Zusatzumfang kostet jede Woche zusätzlich Budget. Viele Anforderungs- und Budget-Ereignisse.',
      start: { trust: 66 }, weekly: {}, gain: 1.0, variance: 1, weeks: 20,
      bias: { scope: 2.0, budget: 1.6 }, flagDrift: { scopeAccepted: { budget: -2 } }
    },
    {
      id: 'legacy', title: 'Legacy Never Dies', icon: '🗿', diff: 3, diffName: 'Schwer',
      desc: 'Eine uralte Anwendung muss modernisiert werden. Niemand kennt sie. Sie kennt jeden.',
      challenge: 'Altlasten: Das Chaos startet höher, und eine übersprungene technische Prüfung heizt es jede Woche an.',
      start: { zombie: 16, trust: 70 }, weekly: { zombie: 0 }, gain: 1.0, variance: 1, weeks: 20,
      bias: { tech: 2.0, sec: 1.4 }, flagDrift: { technicalReviewSkipped: { zombie: 1 } }
    },
    {
      id: 'ai', title: 'AI Gone Wild', icon: '🤖', diff: 4, diffName: 'Sehr schwer',
      desc: 'Eine neue KI-Anwendung soll entwickelt werden. Sie hat bereits eigene Ideen zum Projektplan.',
      challenge: 'Wilde Ausschläge: Ergebnisse streuen stärker. Ein akzeptiertes Sicherheitsrisiko lässt das Chaos wöchentlich wachsen.',
      start: { progress: 8, trust: 72 }, weekly: {}, gain: 1.0, variance: 3, weeks: 20,
      bias: { sec: 2.0, tech: 1.5 }, flagDrift: { securityRiskAccepted: { zombie: 2 } }
    },
    {
      id: 'golive', title: 'The Impossible Go-Live', icon: '⏳', diff: 5, diffName: 'Extrem',
      desc: 'Die Pressemitteilung ist raus, das Datum steht, die Software ist es nicht. Viel Erfolg.',
      challenge: 'Nur 16 Wochen, dafür 12 % Vorsprung. Ein beschleunigter Go-live kostet jede Woche Teamenergie.',
      start: { progress: 12, trust: 66 }, weekly: {}, gain: 1.0, variance: 2, weeks: 16,
      bias: { live: 2.0, time: 1.8 }, flagDrift: { goLiveAccelerated: { energy: -2 } }
    }
  ];

  P.EVENTS = [];

  function fx(s) {
    var o = {}, m, re = /([bezpt])(-?\d+)/g;
    while ((m = re.exec(s))) { o[P.SHORT[m[1]]] = parseInt(m[2], 10); }
    return o;
  }
  /* E(id, Kategorie, Titel, Text, [[Label, Ergebnis, 'b-5 e-2 z3 p6', Merkmale], ...], Bedingung) */
  function E(id, cat, title, text, opts, cond) {
    P.EVENTS.push({
      id: id, cat: cat, title: title, text: text, cond: cond || {},
      opts: opts.map(function (o) {
        var f = o[3] ? (typeof o[3] === 'string' ? [o[3]] : o[3]) : [];
        return { label: o[0], res: o[1], fx: fx(o[2]), flags: f };
      })
    });
  }

  /* ---------- Anforderungen & Scope Creep ---------- */
  E('scope_small', 'scope', 'Die kleine Zusatzanforderung',
    '„Das ist wirklich nur eine Kleinigkeit“, sagt der Fachbereich. Es ist die dritte Kleinigkeit diese Woche. Sie hat 14 Unterpunkte.', [
      ['Einfach einbauen', 'Das Team baut es nachts ein. Im Protokoll taucht es nie auf.', 'p6 e-6 z4 b-1', 'scopeAccepted'],
      ['Change Request verlangen', 'Das Formular existiert. Das Ausfüllen dauert länger als die Umsetzung.', 'p3 t-4 z-2 b-2'],
      ['Auf Phase 2 verschieben', 'Phase 2 ist ein sehr schöner, sehr ferner Ort.', 'p4 t-2 z1 e1']
    ]);
  E('scope_hallway', 'scope', 'Das Feature aus dem Flur',
    'Ein Abteilungsleiter hat auf dem Weg zur Kaffeemaschine ein „kleines Dashboard“ erfunden. Mündlich zugesagt. Von dir. Angeblich.', [
      ['Zusagen, um Ruhe zu haben', 'Es herrscht Ruhe. Die Ruhe vor dem Backlog.', 'p2 t7 z5 b-3', 'scopeAccepted'],
      ['Aufwand schätzen und offenlegen', 'Die Zahl ist hoch. Das Dashboard wird plötzlich weniger dringend.', 'p4 t2 b-4 z-1'],
      ['Freundlich ablehnen', 'Der Abteilungsleiter lächelt höflich. Das Lächeln hat einen Haftungsausschluss.', 'p5 t-6 z-3 e2']
    ]);
  E('scope_wishlist', 'scope', 'Die Wunschliste mit 112 Punkten',
    'Der Workshop war ein voller Erfolg: Alle haben Wünsche. Niemand hat Prioritäten.', [
      ['Alles in den Backlog', 'Der Backlog hat jetzt eine eigene Postleitzahl.', 'p3 z6 t4 e-3'],
      ['Priorisierungs-Workshop', 'Zwei Stunden später sind alle Punkte „hoch“. Immerhin einvernehmlich.', 'p5 t3 e-4 b-4 z-4'],
      ['Top 5 festlegen, Rest streichen', 'Mutig. Die Streichliste wird zum meistgelesenen Dokument der Firma.', 'p7 t-6 z-1 b-1']
    ]);
  E('scope_prio1', 'scope', 'Alles ist Priorität 1',
    'Sieben Anforderungen sind „absolut kritisch“. Die achte ist „noch kritischer“.', [
      ['Alle sieben starten', 'Sieben Baustellen, ein Team. Mathematik ist auch nur eine Meinung.', 'p7 e-8 z6 b-3', 'teamOverloaded'],
      ['Eskalieren, damit jemand priorisiert', 'Die Eskalation ist raus. Eine Antwort ist unterwegs. Irgendwann.', 'p2 t-3 z-1 e1', 'stakeholderEscalated'],
      ['Zwei wählen, Rest offen parken', 'Transparenz hat ihren Preis, aber auch einen Nutzen.', 'p5 t-2 e-2 z-2']
    ]);
  E('scope_workshop', 'scope', 'Der Workshop der Wahrheit',
    'Ein Whiteboard, 23 Haftnotizen und die Erkenntnis, dass „Prozess“ für jeden etwas anderes bedeutet.', [
      ['Alles vollständig dokumentieren', 'Das Protokoll ist 40 Seiten lang. Es wird gelesen. Von einer Person. Ein Mal.', 'p3 b-4 e-3 z-4 t2'],
      ['Nur die Kernpunkte festhalten', 'Kurz, klar, leicht lückenhaft. Wie ein guter Plan.', 'p5 b-2'],
      ['Abkürzen und einfach bauen', 'Bauen ist schneller als verstehen. Zumindest anfangs.', 'p7 z4 t-3 e-2']
    ]);
  E('scope_pivot', 'scope', 'Die strategische Neuausrichtung',
    'Montag, 8:03 Uhr: „Wir denken das Projekt jetzt komplett neu.“ Es ist 8:04 Uhr.', [
      ['Neuausrichtung mitgehen', 'Der Sponsor strahlt. Das Team studiert Fluchtwege.', 'p1 z5 t6 b-5'],
      ['Auswirkungen beziffern', 'Die Zahlen sind unbequem, aber überzeugend.', 'p3 t-2 b-3 z-3'],
      ['Teilweise übernehmen', 'Ein Kompromiss, bei dem alle ein bisschen unzufrieden sind. Das ist Diplomatie.', 'p5 t1 z2 e-3']
    ]);
  E('scope_bill', 'scope', 'Die Rechnung für das kleine Extra',
    'Die „Kleinigkeiten“ haben ein Eigenleben entwickelt. Sie sind gewachsen. Sie haben Abhängigkeiten. Eine hat einen Newsletter.', [
      ['Zusätzliches Personal organisieren', 'Hilfe naht, mit Einarbeitungsbedarf und Tagessatz.', 'b-9 p5 z-2 e3'],
      ['Alles offenlegen und neu planen', 'Ehrlichkeit tut weh, aber zuverlässig.', 't-4 z-4 p3 e-2'],
      ['Durchziehen', 'Das Team zieht. Die Frage ist nur, wie lange noch.', 'p6 e-7 z6', 'teamOverloaded']
    ], { flag: 'scopeAccepted', after: 2 });

  /* ---------- Budget & Finanzierung ---------- */
  E('bud_cut', 'budget', 'Die überraschende Budgetkürzung',
    '„Gute Nachrichten! Das Budget wurde reduziert. Der Leistungsumfang bleibt natürlich unverändert.“', [
      ['Schlucken und weitermachen', 'Das Budget schrumpft. Die Erwartungen leisten Widerstand.', 'b-10 p4 z2 t3'],
      ['Umfang verhandeln', 'Verhandelt wird hart, aber höflich. Und lange.', 'b-4 t-4 p2 z-3'],
      ['Ressourcen kürzen, Tempo halten', 'Weniger Leute, gleiche Arbeit. Das Rezept klingt gesünder, als es ist.', 'b-6 e-8 p6 z3']
    ]);
  E('bud_license', 'budget', 'Die Lizenz, die niemand bestellt hat',
    'Eine Rechnung über 400 „Premium-Seats“ ist eingetroffen. Niemand hat sie bestellt, außer dem Bestellsystem.', [
      ['Zahlen', 'Bezahlt. Die Lizenzen liegen jetzt ungenutzt im Schrank. Digital.', 'b-10 t1 z-1 p1'],
      ['Reklamieren', 'Das Reklamationsformular braucht ein Reklamationsformular.', 'b-3 e-4 z1'],
      ['Premium-Funktionen nutzbar machen', 'Plötzlich hat das Projekt Features, die keiner angefordert hat.', 'b-4 p5 z3 e-3']
    ]);
  E('bud_consult', 'budget', 'Berater mit 140 Folien',
    'Eine externe Beratung bietet Hilfe an. Die Folien sind schön. Der Tagessatz auch.', [
      ['Beraten lassen', 'Die Folien zeigen deine Lage. In Pastellfarben.', 'b-10 p5 z-5 t3'],
      ['Selbst herausfinden', 'Das Team tüftelt. Ohne Folien, aber mit Tatendrang.', 'b-1 p3 e-5 z2'],
      ['Nur einen Workshop-Tag buchen', 'Ein Tag, ein Flipchart, drei brauchbare Erkenntnisse.', 'b-4 p4 z-2 t1']
    ]);
  E('bud_overtime', 'budget', 'Die Überstundenabrechnung',
    'Das Team hat 380 Überstunden gesammelt. Es möchte sie „irgendwie“ verbucht sehen.', [
      ['Vergüten', 'Die Kostenstelle weint, das Team lächelt.', 'b-9 e8 t1 z-2'],
      ['Freizeitausgleich später zusagen', '„Später“ wird zum festen Bestandteil des Wortschatzes.', 'b-1 e3 z3 t-2'],
      ['Ignorieren', 'Das Team kommuniziert nur noch per Abwesenheitsnotiz.', 'e-8 z5 p3', 'teamOverloaded']
    ]);
  E('bud_freeze', 'budget', 'Der Ausgabenstopp',
    'Bis auf Weiteres sind alle Ausgaben gestoppt. „Bis auf Weiteres“ ist ein Zeitraum.', [
      ['Sonderfreigabe erkämpfen', 'Nach 14 Mails und einem Anruf gibt es eine Freigabe. Unter Vorbehalt.', 'b-2 t-4 e-4 p4 z1'],
      ['Mit Bordmitteln arbeiten', 'Es wird improvisiert. Mit Büroklammern und gutem Willen.', 'p2 z3 e-2'],
      ['Kostenstelle der Nachbarabteilung nutzen', 'Technisch möglich, moralisch interessant.', 'b6 t-6 z3 p3']
    ]);
  E('bud_bonus', 'budget', 'Restmittel aus dem Vorjahr',
    'Im Jahresabschluss tauchen unverplante Mittel auf. Alle Abteilungen haben plötzlich dringende Projekte.', [
      ['Ins Projekt stecken', 'Ein seltener Moment: Das Geld landet dort, wo es gebraucht wird.', 'b12 p3 t-1 z-2'],
      ['Für Notfälle zurücklegen', 'Ein Polster. Ein sehr beruhigendes Wort.', 'b7 t2 p1 z-1'],
      ['Neue Ausstattung für das Team', 'Die neuen Stühle sind höhenverstellbar. Die Stimmung ebenfalls.', 'b3 e9 p2 z-2']
    ], { maxB: 70 });

  /* ---------- Termine & Meilensteine ---------- */
  E('time_deadline', 'time', 'Der Stichtag, der nicht verschiebbar ist',
    'Der Termin ist fix. Das war er letzte Woche auch, bis er sich verschoben hat. Diesmal wirklich.', [
      ['Überstunden anordnen', 'Das Team liefert. Die Gesichter liefern auch: Ausdruck „tapfer“.', 'p8 e-9 z4 b-2', 'teamOverloaded'],
      ['Umfang reduzieren', 'Weniger Funktionen, mehr Realität.', 'p4 t-4 z-3 e-1'],
      ['Puffer verhandeln', 'Mit Charme und einer Excel-Tabelle werden zwei Tage freigekämpft.', 'p3 t-2 b-3 z-1 e2']
    ]);
  E('time_traffic', 'time', 'Die Ampel leuchtet gelb',
    'Der Statusbericht ist gelb. Der Lenkungskreis mag nur Grün. Jemand schlägt „Orange“ vor.', [
      ['Auf Grün schönen', 'Die Ampel ist grün. Das Projekt ist es weniger.', 't5 z6 p2'],
      ['Ehrlich gelb melden', 'Ehrlichkeit, überraschend in diesem Raum.', 't-3 z-3 p3 e1'],
      ['Gegenmaßnahmen mitliefern', 'Gelb mit Plan wirkt fast wie Grün.', 't3 z-1 p4 b-3 e-2']
    ]);
  E('time_holiday', 'time', 'Die Sommerpause beginnt',
    'Drei Schlüsselpersonen haben „nur kurz“ Urlaub. Gleichzeitig. Natürlich.', [
      ['Urlaub streichen', 'Der Urlaub ist gestrichen. Die Motivation gleich mit.', 'p7 e-9 z5', 'teamOverloaded'],
      ['Vertretung organisieren', 'Die Vertretung kennt das Projekt nur aus Erzählungen.', 'p3 b-5 z-2 e1'],
      ['Zeitplan anpassen', 'Der Zeitplan atmet auf. Der Sponsor eher nicht.', 'p1 t-4 e5']
    ], { minWeek: 4 });
  E('time_estimate', 'time', 'Die Schätzung: „ungefähr zwei Tage“',
    'Die Aufgabe wurde auf zwei Tage geschätzt. Das war, bevor jemand sie sich angesehen hat.', [
      ['Schätzung beibehalten', 'Optimismus ist auch eine Methode.', 'p5 z5 t2 e-4'],
      ['Neu schätzen', 'Neue Schätzung: elf Tage. Die Stimmung sinkt, der Realitätssinn steigt.', 'p3 t-3 z-3 e-1'],
      ['Aufgabe zerlegen, Teile liefern', 'Teilergebnisse sind das Pflaster der Planungswelt.', 'p5 z-1 b-3 e-2 t1']
    ]);
  E('time_dependency', 'time', 'Die Abhängigkeit zum anderen Projekt',
    'Euer Zeitplan hängt von einem Projekt ab, dessen Zeitplan von eurem abhängt. Philosophisch interessant.', [
      ['Abstimmungsrunde einberufen', 'Beide Projekte versprechen, bald zu liefern. Voneinander.', 'p2 e-3 z-2 t2'],
      ['Eigene Zwischenlösung bauen', 'Zwei Wochen Arbeit, die niemand eingeplant hat. Aber sie läuft.', 'p6 b-5 z2 e-3'],
      ['Auf die Lieferung warten', 'Warten ist keine Strategie, aber sehr entspannend.', 'p0 e4 z4 t-2']
    ]);
  E('time_parallel', 'time', 'Können wir das parallel machen?',
    'Zwei Arbeitspakete, die logisch aufeinander aufbauen. „Das geht doch bestimmt parallel“, sagt jemand ohne Arbeitspaket.', [
      ['Parallelisieren', 'Zwei Teams bauen gleichzeitig. Die Schnittstelle merkt man später.', 'p8 z6 e-6 b-2'],
      ['Sauber nacheinander', 'Langsam, aber stabil. Das neue Lieblingswort des Projekts.', 'p3 z-2 e-1'],
      ['Teilweise parallel mit Puffern', 'Der Plan ist ein Kompromiss mit Pfeilen.', 'p5 z1 b-3 e-3']
    ]);

  /* ---------- Stakeholder & Entscheidungen ---------- */
  E('stake_meeting', 'stake', 'Das Meeting, das ein Meeting erzeugte',
    '„Nach drei Stunden intensiver Diskussion wurde beschlossen, einen weiteren Termin zur Vorbereitung der eigentlichen Entscheidung zu vereinbaren.“', [
      ['Weiteres Meeting akzeptieren', 'Drei Stunden Meeting. Zwei neue Termine. Null Entscheidungen. Produktivität erfolgreich simuliert.', 'p0 e-3 z3 t2'],
      ['Entscheidung schriftlich einfordern', 'Die Mail ist höflich und unmissverständlich. Das macht sie gefährlich.', 'p3 t-2 z-1'],
      ['Entscheidung selbst vorbereiten', 'Eine Vorlage, zwei Optionen, eine Empfehlung. Das fällt auf.', 'p5 e-3 z-2 t3 b-1']
    ]);
  E('stake_missing', 'stake', 'Der verschwundene Entscheider',
    'Die Freigabe liegt bei einer einzigen Person. Diese ist auf Dienstreise, im Urlaub oder ein Gerücht.', [
      ['Warten', 'Warten ist auch eine Aktivität. Wenn man es laut genug sagt.', 'p0 e3 z4 t-1'],
      ['Stellvertreter suchen', 'Der Stellvertreter ist selbst nicht ganz sicher, ob er der Stellvertreter ist.', 'p4 t-2 z1 e-2'],
      ['Auf eigenes Risiko entscheiden', 'Mut wird belohnt. Oder dokumentiert.', 'p7 t-5 z3']
    ]);
  E('stake_steering', 'stake', 'Der Lenkungskreis des Grauens',
    'Vierzehn Personen, zwei Stunden, ein Tagesordnungspunkt: „Sonstiges“.', [
      ['Bunte Folien vorbereiten', 'Es gibt Applaus für das Layout. Inhaltlich bleibt es nett.', 't6 e-5 z2 p1'],
      ['Klare Entscheidungsvorlage', 'Drei Seiten, eine Frage, ein Beschluss. Fast schon verdächtig.', 't2 p5 z-3 e-3'],
      ['Sponsor einschalten', 'Der Sponsor schaltet sich ein. Das Gespräch wird interessant.', 't-3 p4 z-1', 'stakeholderEscalated']
    ]);
  E('stake_presentation', 'stake', 'Die Präsentation ohne Entscheidung',
    'Die Präsentation war großartig. Das Ergebnis: „Wir denken darüber nach.“', [
      ['Nachhaken', 'Du bekommst einen Termin für ein Gespräch über einen Termin.', 't-2 p3 z-1'],
      ['Annahme dokumentieren und loslegen', '„Keine Antwort ist auch eine Antwort“, steht im Protokoll.', 'p5 t-1 z3 e-1'],
      ['Zweite Präsentation anbieten', 'Mit neuen Folien. Und denselben Fragen.', 'p1 t4 e-4 z2']
    ]);
  E('stake_expect', 'stake', 'Die Erwartungen wechseln',
    'Letzte Woche wollte der Fachbereich „schnell“. Diese Woche „perfekt“. Nächste Woche vermutlich „billig“.', [
      ['Schnell liefern', 'Schnell geliefert. Die Anwender stellen Fragen. Viele.', 'p6 z4 t2 b-1'],
      ['Qualität liefern', 'Perfekt ist teuer, aber stabil.', 'p3 z-4 t1 b-4 e-3'],
      ['Das magische Dreieck erklären', 'Du zeichnest ein Dreieck. Alle nicken. Niemand versteht.', 'p3 t-2 z-1 e1']
    ]);
  E('stake_cc', 'stake', 'Die E-Mail mit 47 Personen in Kopie',
    'Eine harmlose Frage, 47 Personen in CC, 31 „Antwort an alle“.', [
      ['Alle antworten lassen', 'Das Postfach ist voll. Die Fragen auch.', 't3 e-4 z3'],
      ['Zum Telefon greifen', 'Zwei Minuten Gespräch ersetzen 31 Mails. Revolutionär.', 't1 p3 e-1 z-2'],
      ['Verteiler stilllegen', 'Es kehrt Ruhe ein. Und leichter Groll.', 't-5 p2 z-3 e3']
    ]);
  E('stake_sponsor', 'stake', 'Der Sponsor wechselt',
    'Der neue Sponsor kennt das Projekt vom Hörensagen und hat bereits Ideen.', [
      ['Ausführliches Onboarding', 'Er hört zu. Dann hat er mehr Ideen.', 't5 e-3 p1'],
      ['Kurzes Briefing', 'Zehn Minuten, drei Folien, ein Kaffee.', 't2 p3 b-1 z1'],
      ['Ergebnisse sprechen lassen', 'Selbstbewusst. Oder leichtsinnig. Je nach Ergebnis.', 't-5 p5 z2']
    ]);
  E('stake_escalation', 'stake', 'Der Anruf von ganz oben',
    'Die Eskalation hat gewirkt. Jetzt ruft jemand von ganz oben an. Mit Fragen. Mit vielen.', [
      ['Offen Rede und Antwort stehen', 'Ehrlichkeit wirkt überraschend gut. Die Fragen werden leiser.', 't4 e-4 z-4 p2'],
      ['Schuld auf den Lieferanten schieben', 'Der Lieferant sieht das anders. Laut.', 't-8 z3 p3'],
      ['Aktionsplan vorlegen', 'Ein Plan mit Terminen und Verantwortlichen. Selten, wertvoll.', 't3 b-4 p4 z-2 e-3']
    ], { flag: 'stakeholderEscalated', after: 1 });
  E('stake_praise', 'stake', 'Ein Lob',
    'Jemand aus dem Fachbereich hat sich bedankt. Schriftlich. Bitte nicht weitersagen, es könnte sich herumsprechen.', [
      ['Im Team feiern', 'Es gibt Kuchen. Er verschwindet in acht Minuten.', 'e8 t2 z-3'],
      ['Lob sichtbar machen', 'Das Lob hängt im Intranet. Der Sponsor liest es zweimal.', 't7 e2 z-1'],
      ['Gleich nach Budget fragen', 'Ein mutiger Moment. Ein halber Erfolg.', 'b5 t-2 p2']
    ], { minWeek: 3 });

  /* ---------- Technik & Entwicklung ---------- */
  E('tech_interface', 'tech', 'Die Schnittstelle aus der Hölle',
    'Das Nachbarsystem liefert Daten im Format „ungefähr CSV“. Manchmal als Fax.', [
      ['Adapter bauen', 'Der Adapter funktioniert. Er ist nur sehr persönlich.', 'p5 b-3 e-4'],
      ['Beim Hersteller anfragen', 'Das Ticket erhält Nummer 4711 und ein Eigenleben.', 'p2 e2 z3 b-2'],
      ['Manuell abgleichen', 'Drei Praktikanten, ein Tisch, viele Haftnotizen.', 'p4 e-6 z4']
    ]);
  E('tech_doc2008', 'tech', 'Die Dokumentation von 2008',
    'Die einzige Dokumentation stammt von 2008, hat 600 Seiten und beschreibt ein System, das so nie existierte.', [
      ['Komplett lesen', 'Seite 412 enthält einen Kochtipp. Der Rest ist ähnlich hilfreich.', 'p2 e-5 z-4 b-1'],
      ['Den dienstältesten Entwickler fragen', 'Er schaut lange in die Ferne und beginnt zu erzählen.', 'p5 e-2 z-1 b-2'],
      ['Neu dokumentieren', 'Neue Doku, neue Fehler. Aber wenigstens eigene.', 'p4 b-5 z-5 e-4']
    ]);
  E('tech_prod', 'tech', 'Das Produktionsproblem',
    'Die übersprungene technische Prüfung meldet sich zurück. Sie hat Freunde mitgebracht.', [
      ['Hotfix am offenen Herzen', 'Es wird live gepatcht. Der Puls im Team ist auch live.', 'p2 e-7 z5 t-2'],
      ['Rollback und sauber nachbessern', 'Ein Schritt zurück, zwei nach vorn. Die Rechnung kommt sofort.', 'p-3 b-6 z-4 e-2'],
      ['Ehrlich kommunizieren, Task Force bilden', 'Die Task Force trifft sich täglich. Dazu gibt es Kekse.', 't2 b-4 e-4 z-2 p3']
    ], { flag: 'technicalReviewSkipped', after: 2 });
  E('tech_review', 'tech', 'Die technische Prüfung',
    'Der Architekt bietet eine Prüfung an. Sie kostet eine Woche und findet garantiert etwas.', [
      ['Gründlich prüfen lassen', 'Es werden 31 Probleme gefunden. Gute Nachrichten: Jetzt sind sie bekannt.', 'p1 b-3 e-2 z-6 t1'],
      ['Kurz-Check', 'Ein Blick drauf, ein Nicken, eine Randnotiz.', 'p3 b-1 z-2'],
      ['Überspringen', 'Weniger Prüfung, mehr Fortschritt. Das Universum notiert sich das.', 'p7 z2', 'technicalReviewSkipped']
    ], { minWeek: 2, maxWeek: 14 });
  E('tech_untouchable', 'tech', 'Der Code, den niemand anfassen will',
    'Ein Modul trägt den Kommentar: „nicht anfassen, funktioniert nur zufällig“.', [
      ['Drumherum bauen', 'Der Code bekommt einen Sicherheitsabstand.', 'p5 z3 e-2'],
      ['Neu schreiben', 'Mutig und teuer. Aber danach versteht man es.', 'p2 b-5 z-4 e-5'],
      ['Wrapper bauen und hoffen', 'Der Wrapper hält. Wahrscheinlich.', 'p4 b-2 e-1']
    ]);
  E('tech_arch', 'tech', 'Der Architektur-Glaubenskrieg',
    'Zwei Teams streiten, ob Microservices oder Monolith. Bei einer Entscheidung droht Frieden.', [
      ['Machtwort sprechen', 'Das Machtwort hallt. Zwei Leute schmollen.', 'p6 t-1 e-2 z2'],
      ['Prototyp-Wettbewerb', 'Zwei Prototypen, ein Gewinner, ein beleidigtes Team.', 'p3 b-4 e-4 z-3'],
      ['Kompromiss: ein Modul-Monolith', 'Beide Seiten sind nur halb zufrieden. Perfekt.', 'p4 e-1 z-1 t1']
    ]);
  E('tech_data', 'tech', 'Die Datenmigration',
    '12 Millionen Datensätze. 3 Millionen heißen „Test“, 2 Millionen „Test2“. Einer heißt „Mustermann Testperson“.', [
      ['Vor der Migration bereinigen', 'Bereinigt. Man findet Dinge. Zum Beispiel Wahrheiten.', 'p3 e-4 z-4 b-3'],
      ['Alles migrieren', 'Alles ist drin. Auch das Ungewollte.', 'p7 z5 e-1'],
      ['Nur aktive Daten übernehmen', 'Ein Schnitt. Elegant und etwas riskant.', 'p5 z1 b-2 t-2']
    ]);
  E('tech_patch', 'tech', 'Der Hersteller-Patch',
    'Der Hersteller veröffentlicht einen Patch: drei Fehler behoben, vier neue eingeführt. Unter „Verbesserungen“.', [
      ['Sofort einspielen', 'Eingespielt. Der Bildschirm blinkt jetzt rhythmisch.', 'p4 z4 e-2'],
      ['Erst in der Testumgebung prüfen', 'Eine Woche Test, zwei Überraschungen.', 'p3 b-2 z-2 e-3'],
      ['Version einfrieren', 'Stabil, aber alt. Wie ein guter Käse.', 'p2 z1 e2']
    ]);

  /* ---------- Team & Ressourcen ---------- */
  E('team_vacation', 'team', 'Der Entwickler im Urlaub',
    'Die einzige Person, die das Deployment versteht, sitzt am Strand. Handy: aus Prinzip aus.', [
      ['Anrufen', 'Die Hilfe kommt, begleitet von Meeresrauschen.', 'p5 e-3 z2 t-1'],
      ['Wissen aus dem Wiki rekonstruieren', 'Das Wiki enthält zwei Seiten und ein Rezept für Spaghetti.', 'p3 e-5 z-2'],
      ['Auf die Rückkehr warten', 'Die Zeit vergeht. Entspannt, aber ungenutzt.', 'e4 z3']
    ]);
  E('team_overload', 'team', 'Die Krankmeldungswelle',
    'Das Team hat sich über Wochen verausgabt. Nun melden sich die Ersten krank. Der Kaffee ist übrigens auch alle.', [
      ['Pause erzwingen', 'Eine Woche Ruhe. Das Projekt hält kurz die Luft an.', 'e12 z3 t-2 p0'],
      ['Aushilfen holen', 'Zwei Aushilfen. Sie finden den Drucker, nicht das Ziel.', 'b-8 e5 p3 z-1'],
      ['Durchhalteparole', 'Eine Parole, ein Poster, ein müder Applaus.', 'p4 e-8 z7 t-1']
    ], { flag: 'teamOverloaded', after: 2 });
  E('team_conflict', 'team', 'Zwei Teams, ein Whiteboard',
    'Zwei Teams haben dasselbe Whiteboard beschriftet. Beide mit permanentem Marker.', [
      ['Moderiertes Gespräch', 'Es wird geredet. Es wird gelacht. Es wird fotografiert.', 'p2 e-3 z-4'],
      ['Verantwortung klar zuteilen', 'Zuständigkeiten sind geklärt. Das Whiteboard bleibt trotzdem schwarz.', 'p4 z-2 e-2 t-1'],
      ['Aussitzen', 'Der Konflikt zieht sich zurück, nur um stärker zurückzukehren.', 'p2 z4 e2']
    ]);
  E('team_newbie', 'team', 'Die neue Kollegin ohne Einarbeitung',
    'Eine neue Kollegin startet. Laptop: kommt. Zugänge: „in zwei Wochen“. Motivation: sehr hoch.', [
      ['Patenschaft einrichten', 'Die Patin arbeitet sie ein. Und verliert zwei Stunden Arbeitszeit.', 'p2 e-3 z-2 b-1'],
      ['Selbst einarbeiten lassen', 'Sie liest sich ein, notiert sich Fragen und entdeckt zwei Fehler.', 'p3 e-1 z2'],
      ['Sofort in die kritische Aufgabe', 'Sprung ins kalte Wasser. Mit Rettungsring aus Haftnotizen.', 'p6 z4 e-3']
    ]);
  E('team_event', 'team', 'Das Teamevent',
    'Zur Wahl stehen Escape Room und Bowling. Der Escape Room heißt „Zombie-Büro“. Zu realistisch?', [
      ['Escape Room buchen', 'Das Team schafft den Raum in 41 Minuten. Das Projekt ist schwieriger.', 'e9 b-4 z-3'],
      ['Pizza im Büro', 'Es gibt Pizza. Die Stimmung steigt. Die Kisten stapeln sich.', 'e5 b-2 z-1'],
      ['Absagen, Zeit sparen', 'Das Team versteht es. Auf seine Art.', 'p4 e-5 z2']
    ]);
  E('team_hero', 'team', 'Der Held, der nachts committet',
    'Ein Entwickler arbeitet nachts durch und liefert Wunder. Und Commit-Nachrichten wie „asdf“.', [
      ['Feiern', 'Der Held strahlt. Die Kollegen fragen sich, ob sie auch nachts müssen.', 'p6 e-3 z4 t2'],
      ['Ruhezeiten durchsetzen', 'Der Held schläft. Das Projekt auch ein bisschen.', 'p2 e5 z-2'],
      ['Code-Reviews einführen', 'Reviews finden: asdf, asdf2, asdf_final.', 'p4 b-2 e-2 z-3']
    ]);
  E('team_quit', 'team', 'Die Kündigung der Schlüsselperson',
    'Die leitende Entwicklerin kündigt. Ihre Dokumentation ist ein Ordner namens „Neu (7)“.', [
      ['Gegenangebot machen', 'Sie bleibt. Mit einem breiten Lächeln und einer Gehaltsliste.', 'b-7 e2 p2 z-1'],
      ['Wissenstransfer organisieren', 'Zwei Wochen Übergabe. Und viel Kaffee.', 'p2 e-4 z-3 b-2'],
      ['Ersatz suchen', 'Die Stellenausschreibung verlangt 12 Jahre Erfahrung in 5 Jahre alter Technik.', 'p-2 b-3 z3 e-3 t-1']
    ], { minWeek: 5 });

  /* ---------- Security & Qualität ---------- */
  E('sec_pentest', 'sec', 'Der Pentest-Bericht',
    '87 Seiten. Die Zusammenfassung auf Seite 1: „Interessant.“', [
      ['Alle kritischen Befunde beheben', 'Das Team flickt. Es wird sicherer, aber auch etwas müder.', 'p1 b-5 e-4 z-6'],
      ['Nur das Dringendste beheben', 'Die dringenden Lücken sind zu. Die anderen sind in „Phase 2“.', 'p4 b-2 z-2'],
      ['Risiko akzeptieren', 'Das Risiko wird unterschrieben. Mit sehr kleiner Schrift.', 'p6 z2 t1', 'securityRiskAccepted']
    ]);
  E('sec_vuln', 'sec', 'Die Sicherheitslücke',
    'Die akzeptierte Sicherheitslücke wurde entdeckt. Von jemandem, der nicht zum Projekt gehört. Er hat Fragen.', [
      ['Sofort patchen', 'Ein Notfall-Patch am Abend. Mit Pizza.', 'p-2 b-5 e-5 z-3'],
      ['Still und leise beheben', 'Es hat niemand gemerkt. Es wussten nur alle.', 'p1 t-5 z2 e-3'],
      ['Offen kommunizieren', 'Transparenz ist unangenehm, aber wirkungsvoll.', 't-6 z-5 p2 b-3']
    ], { flag: 'securityRiskAccepted', after: 2 });
  E('sec_testplan', 'sec', 'Das vergessene Testkonzept',
    'Beim Aufräumen taucht ein Testkonzept auf. Laut Plan hätte es vor acht Wochen fertig sein sollen.', [
      ['Jetzt gründlich testen', 'Es werden 140 Fehler gefunden. Der Optimismus sinkt, die Qualität steigt.', 'p2 b-4 e-4 z-5'],
      ['Stichproben ziehen', 'Fünf Stichproben, ein Fund, ein Seufzer.', 'p4 z-1 e-1 b-1'],
      ['Im Livebetrieb testen', 'Die Anwender sind das neue Testteam. Sie wurden nicht gefragt.', 'p7 z5 t-2', 'testsSkipped']
    ]);
  E('sec_bug', 'sec', 'Der Fehler, der nur freitags auftritt',
    'Ein Fehler zeigt sich ausschließlich freitags nach 16 Uhr. Er hat offenbar Feierabend-Pläne.', [
      ['Bis Freitag beobachten', 'Freitag, 16:01 Uhr: Er ist da. Das Team auch.', 'p1 e-2 z-2'],
      ['Notlösung einbauen', 'Der Workaround hat einen Workaround.', 'p3 z3'],
      ['Task Force einsetzen', 'Die Task Force löst es. Und feiert. Und schreibt ein Protokoll.', 'p2 b-5 e-4 z-4']
    ], { flag: 'testsSkipped', after: 2 });
  E('sec_privacy', 'sec', 'Die Datenschutzfrage',
    'Wer darf welche Daten sehen? Laut Konzept: „alle, aber nur theoretisch“.', [
      ['Rollenkonzept einführen', 'Rollen sind definiert. Plötzlich gibt es nur noch Administratoren.', 'p2 b-3 e-3 z-4'],
      ['Minimalrechte pragmatisch setzen', 'Pragmatisch und gut genug.', 'p4 z-1 e-1'],
      ['Später klären', '„Später“ ist ein Ort, an dem viele Dinge landen.', 'p6 z4 t1', 'securityRiskAccepted']
    ]);
  E('sec_password', 'sec', 'Das Passwort im Wiki',
    'Im Wiki steht der Admin-Zugang: „Passwort123!“. Daneben ein Kommentar von 2016: „Bitte ändern.“', [
      ['Rotieren und Tresor einführen', 'Das Passwort ist jetzt sicher. Und wird sofort auf einen Zettel geschrieben.', 'p1 b-2 e-2 z-4'],
      ['Nur das Passwort ändern', 'Neues Passwort: „Passwort124!“. Fortschritt.', 'p3 z-1'],
      ['Wiki-Seite löschen', 'Die Seite ist weg. Die Gewohnheit bleibt.', 'p3 z1 e-1']
    ]);
  E('sec_audit', 'sec', 'Die Revision kündigt sich an',
    'Die Revision schickt einen Fragebogen mit 214 Fragen. Frage 1: „Gibt es eine Dokumentation?“', [
      ['Alles sauber nacharbeiten', 'Es dauert, aber danach steht das Projekt erstaunlich gut da.', 'e-6 z-5 t4 b-3'],
      ['Einen schönen Bericht schreiben', 'Es ist ein sehr schöner Bericht. Er beschreibt ein anderes Projekt.', 'p3 z3 t2 e-3'],
      ['Auf nächstes Quartal vertagen', 'Das nächste Quartal beginnt mit einem Seufzer.', 'p5 t-5 z2']
    ], { minWeek: 5 });

  /* ---------- Go-live & Betrieb ---------- */
  E('live_friday', 'live', 'Der Go-live am Freitag',
    'Der Go-live ist für Freitag, 17:30 Uhr, angesetzt. Was könnte schon schiefgehen? (Alles, ab 17:31 Uhr.)', [
      ['Vorziehen!', 'Auf Donnerstag vorgezogen. Das Team ist mutig. Oder müde.', 'p9 z6 e-5 t3', 'goLiveAccelerated'],
      ['Auf Dienstag verschieben', 'Vernunft hat einen Termin im Kalender. Zum Glück.', 'p3 t-3 z-3 e2'],
      ['Freitag mit Bereitschaftsplan', 'Der Plan enthält Namen, Handynummern und Pizza-Gutscheine.', 'p6 b-4 e-4']
    ], { minWeek: 6 });
  E('live_hyper', 'live', 'Die Hypercare-Hölle',
    'Der beschleunigte Start sorgt für Anwenderanfragen im Minutentakt. Eine lautet: „Wo ist der Button?“ Es gibt keinen Button.', [
      ['Rund um die Uhr Support', 'Das Team hilft, teils schlafend. Die Anwender sind dankbar. Fast.', 'e-8 z-3 t3 b-3 p3'],
      ['Bekannte Fehler veröffentlichen', 'Die Liste ist lang. Wenigstens ist sie ehrlich.', 't-3 z-2 p3 e-2'],
      ['Support auf Werktage begrenzen', 'Am Wochenende arbeitet nur der Anrufbeantworter.', 'e2 z5 t-5 p2']
    ], { flag: 'goLiveAccelerated', after: 1 });
  E('live_training', 'live', 'Die Schulung, die keiner bucht',
    'Die Schulung ist freiwillig und beginnt um 7:30 Uhr. Anmeldungen: zwei. Eine davon bist du.', [
      ['Verpflichtend machen', 'Die Teilnahme ist hoch. Die Begeisterung eher mäßig.', 't-3 p5 z-3 e-2'],
      ['Kurze Lernvideos erstellen', 'Fünf Videos à drei Minuten. Sie werden sogar angesehen.', 'p3 b-3 z-2'],
      ['Lernen im Echtbetrieb', 'Learning by Doing. Und Weinen by Support.', 'p6 z4 t-1']
    ], { minWeek: 8 });
  E('live_rollback', 'live', 'Der Rollback-Plan',
    'Im Betriebskonzept steht: „Rollback: siehe Rollback-Plan“. Der Rollback-Plan: leer.', [
      ['Plan erstellen und testen', 'Der Plan funktioniert. Nur vergisst ihn niemand mehr.', 'p1 e-4 z-5 b-2'],
      ['Nur das Backup prüfen', 'Das Backup ist vorhanden. Eine Wohltat.', 'p3 z-2 b-1'],
      ['Auf Zuversicht setzen', 'Zuversicht ist kein Plan, aber sie kostet nichts.', 'p6 z4 t2']
    ], { minWeek: 8 });
  E('live_hotline', 'live', 'Die Support-Hotline ohne Hotline',
    'Anwender sollen bei Problemen die Hotline anrufen. Sie wurde nie eingerichtet. Die Nummer klingelt im Lager.', [
      ['Hotline aufbauen', 'Es gibt jetzt eine Hotline. Mit Warteschleifenmusik.', 'b-6 p2 z-3 e-2 t3'],
      ['Ticket-Formular einführen', 'Ein Formular. Zwei Pflichtfelder. 14 Dropdowns.', 'b-1 p3 e-1'],
      ['Die eigene Handynummer geben', 'Das Handy klingelt. Immer. Auch nachts.', 't5 e-8 z2 p3']
    ], { minWeek: 8 });
  E('live_cutover', 'live', 'Das Cutover-Wochenende',
    'Samstag, 2 Uhr nachts: 40 Personen in einem Call. „Hört mich jemand?“ „Du bist stumm.“', [
      ['Alles in einem Rutsch', 'Es klappt. Nach 19 Stunden, drei Notfällen und einer Pizza.', 'p9 e-9 z5 b-2'],
      ['Phasenweise umstellen', 'Schritt für Schritt. Nicht aufregend, aber gesund.', 'p5 b-4 e-3 z-2'],
      ['Probelauf einschieben', 'Der Probelauf zeigt Fehler. Genau dafür ist er da.', 'p2 b-3 e-2 z-6 t2']
    ], { minWeek: 10 });
  E('live_users', 'live', 'Die Anwender mögen es nicht',
    'Feedback: „Das alte System war besser.“ Das alte System wird gerade abgeschaltet.', [
      ['Feedback aufnehmen, nachbessern', 'Zuhören hilft. Die Anwender sind überrascht.', 'p3 b-3 e-3 z-2 t3'],
      ['Change-Kampagne starten', 'Poster, Tassen, Aufkleber. Die Tassen sind der Hit.', 't4 b-4 p2 z-3'],
      ['Auf Gewöhnung hoffen', 'Gewöhnung dauert. Hoffnung ist günstiger.', 'p5 t-4 z3']
    ], { minWeek: 9 });
  E('live_handbook', 'live', 'Das Betriebshandbuch',
    'Der Betrieb fordert ein Handbuch. Aktueller Stand: „TODO“.', [
      ['Handbuch schreiben', 'Es wird geschrieben und sogar gelesen. Selten, aber schön.', 'p2 e-4 z-4'],
      ['Handbuch als Video aufnehmen', 'Ein Video, 40 Minuten, ein Husten bei Minute 12.', 'p3 b-2 z-2'],
      ['Wiki-Seite mit Fragezeichen', '„Wie funktioniert das System? ??“ steht dort. Kurz und ehrlich.', 'p5 z3 t-1']
    ], { minWeek: 8 });

  /* ---------- Szenario-Ereignisse ---------- */
  E('erp_custom', 'scope', 'Das Customizing-Monster',
    'Das Standard-ERP kann „fast“ alles. Die Fachabteilung braucht exakt die Prozesse, bei denen es „fast“ ist.', [
      ['Individuell anpassen', 'Alles wird angepasst. Updates werden ab jetzt Abenteuer.', 'p6 b-6 z4'],
      ['Prozess an den Standard anpassen', 'Der Prozess ändert sich. Die Menschen weniger.', 'p4 t-5 z-3 e-1'],
      ['Kompromiss aushandeln', 'Zwei Anpassungen, drei Zugeständnisse, vier Kekse.', 'p5 b-3 t-1 e-3']
    ], { scen: ['erp'] });
  E('erp_process', 'stake', 'Der Prozess, den es nie gab',
    'Die Dokumentation beschreibt Prozesse. Die Fachabteilung lebt völlig andere. Beide behaupten, im Recht zu sein.', [
      ['Ist-Analyse vor Ort', 'Du siehst zwei Zettelkästen, einen Fax-Eingang und ein Wunder.', 'p3 e-3 z-4 b-2'],
      ['Soll-Prozess verordnen', 'Der Prozess ist verordnet. Die Realität ist noch nicht informiert.', 'p6 t-5 z3'],
      ['Pilotbereich starten', 'Ein kleiner Bereich beginnt. Er hat sofort Verbesserungsvorschläge.', 'p4 b-3 z-1 t2']
    ], { scen: ['erp'] });
  E('leg_cobol', 'tech', 'Der letzte, der den Code versteht',
    'Der einzige Mitarbeiter, der das Altsystem versteht, geht in sechs Wochen in den Ruhestand. Er hat bereits einen Countdown.', [
      ['Wissen jetzt sichern', 'Er erzählt. Du schreibst mit. Es wird ein Epos.', 'p2 e-4 z-5 b-2'],
      ['Verlängerung anbieten', 'Er sagt: „Nur wenn ich Freitag frei habe.“', 'b-6 p4 z-2 e2'],
      ['Reverse Engineering', 'Das Team liest Code wie Hieroglyphen. Und wird fündig.', 'p5 e-7 z4']
    ], { scen: ['legacy'] });
  E('leg_batch', 'tech', 'Der Nachtlauf, der nie endet',
    'Ein Batch-Job läuft seit 1997. Niemand weiß, was er tut. Wenn man ihn stoppt, bricht etwas. Niemand weiß, was.', [
      ['Beobachten und dokumentieren', 'Er schreibt jede Nacht eine Datei namens „ok.txt“. Mehr nicht.', 'p2 z-3 e-2'],
      ['Abschalten und schauen', 'Am Morgen: Rote Lichter. Und eine Mail aus der Buchhaltung.', 'p6 z5 t-3'],
      ['Kopieren statt anfassen', 'Der Job läuft jetzt doppelt. Doppelt hält besser, oder?', 'p4 b-3 e-2']
    ], { scen: ['legacy'] });
  E('digi_paper', 'team', 'Der Aktenordner will nicht sterben',
    'Die Digitalisierung ist beschlossen. Der Aktenordner „Original“ steht unbeeindruckt im Schrank.', [
      ['Scan-Offensive starten', 'Drei Wochen scannen. Der Ordner lächelt.', 'p4 b-4 e-3 z-2'],
      ['Papier parallel dulden', 'Zwei Welten, doppelter Aufwand, glückliche Menschen.', 'p3 t3 z3'],
      ['Papier verbieten', 'Der Ordner wird in die Ecke gestellt. Er wirkt beleidigt.', 'p6 t-6 z1 e-1']
    ], { scen: ['digital'] });
  E('digi_scan', 'tech', 'Der Scanner-Stau',
    'Der einzige Scanner der Abteilung ist 12 Jahre alt, hat einen Namen und weigert sich bei Querformat.', [
      ['Neuen Scanner kaufen', 'Der neue Scanner ist schnell. Der alte schaut aus der Ecke zu.', 'b-5 p4 e2 z-2'],
      ['Dienstleister beauftragen', 'Der Dienstleister scannt alles. Schnell, gründlich, teuer.', 'b-8 p6 e3 z-1'],
      ['Mit Handyfotos arbeiten', 'Die Qualität ist … künstlerisch.', 'p5 z4 t-2 e-2']
    ], { scen: ['digital'] });
  E('ai_halluc', 'tech', 'Die KI erfindet Meetings',
    'Die Assistenz-KI hat ein Meeting mit dem Sponsor zusammengefasst. Es hat nie stattgefunden. Das Protokoll ist überzeugend.', [
      ['Ergebnisse manuell prüfen', 'Jedes Ergebnis wird geprüft. Es hat Folgen für den Zeitplan.', 'p2 e-5 z-4'],
      ['Leitplanken einbauen', 'Die KI hält sich ab sofort an Regeln. Meistens.', 'p4 b-4 z-3 e-2'],
      ['Als Feature verkaufen', 'Das Marketing nennt es „kreative Protokollierung“.', 'p6 z6 t2']
    ], { scen: ['ai'] });
  E('ai_data', 'sec', 'Trainingsdaten aus dubiosen Quellen',
    'Die Trainingsdaten liegen in einem Ordner namens „Misc_final_FINAL_neu“. Niemand weiß, wer ihn angelegt hat.', [
      ['Daten bereinigen und prüfen', 'Jede Datei wird geprüft. Man findet Dinge. Ein Rezept. Ein Gedicht.', 'p2 b-4 e-4 z-5'],
      ['Stichproben prüfen', 'Es wird stichprobenartig geprüft. Das Ergebnis sieht stichprobenartig gut aus.', 'p4 z-1 e-2'],
      ['Trotzdem trainieren', 'Die KI lernt. Hoffentlich das Richtige.', 'p7 z6 t-2', 'securityRiskAccepted']
    ], { scen: ['ai'] });
  E('imp_date', 'time', 'Das Datum steht schon in der Pressemitteilung',
    'Die Pressemitteilung ist raus. Das Datum: nächste Woche. Das Produkt: noch nicht existent.', [
      ['Notfallplan: Minimalversion', 'Eine abgespeckte Version. Sie hat einen Startbutton. Immerhin.', 'p7 e-6 z3 t2', 'goLiveAccelerated'],
      ['Datum verschieben, Gesicht verlieren', 'Das Gesicht ist weg. Die Vernunft ist da.', 't-8 z-3 e2 p2'],
      ['Feature-Freeze und Fokus', 'Alle Nebenwünsche werden eingefroren. Es wird kalt, aber klar.', 'p5 e-4 b-2']
    ], { scen: ['golive'] });
  E('imp_skip', 'sec', 'Testphase? Welche Testphase?',
    'Der Plan sah vier Wochen Test vor. Sie wurden „zur Optimierung“ in „Test (parallel)“ umbenannt.', [
      ['Test durchsetzen', 'Die Testphase ist wieder da. Sie wirkt erstaunt.', 'p2 t-4 z-4 e-2'],
      ['Risikobasierter Mini-Test', 'Die kritischen Pfade werden getestet. Der Rest betet.', 'p4 z-1 e-2 b-1'],
      ['Ungetestet live gehen', 'Es geht live. Es läuft. Irgendwie. Zumindest eine Weile.', 'p8 z6 t1', ['technicalReviewSkipped', 'testsSkipped']]
    ], { scen: ['golive'] });

  /* ---------- Zombie-Ereignisse (hängen vom Chaos-Grad ab) ---------- */
  E('zom_elevator', 'team', 'Ein Zombie im Aufzug',
    'Im Aufzug steht ein Kollege, der seit Tagen „nur kurz“ im Büro ist. Er stöhnt: „Stat-us-be-richt …“', [
      ['Mit Kaffee besänftigen', 'Er trinkt den Kaffee und murmelt „Danke“. Ein menschlicher Moment.', 'b-1 e3 z-4'],
      ['Ignorieren', 'Der Aufzug öffnet sich. Er geht. Der Statusbericht bleibt.', 'p3 z3 e-2'],
      ['Zum Statusmeeting einladen', 'Er kommt. Er bleibt. Er hat Hunger.', 'p2 z5 t-2']
    ], { minZ: 40 });
  E('zom_papers', 'time', 'Die Aktenstapel-Lawine',
    'Ein Aktenstapel ist umgefallen. Er hat dabei einen zweiten mitgenommen. Aus dem Haufen ragt eine Hand. Mit Kaffeetasse.', [
      ['Aufräumaktion starten', 'Zwei Stunden aufräumen. Man findet das verloren geglaubte Testkonzept.', 'e-4 z-6 b-1'],
      ['Neue Regale bestellen', 'Die Regale kommen in sechs Wochen. Die Hoffnung früher.', 'b-4 z-3 p1'],
      ['Stapel als Raumteiler nutzen', 'Kreativität! Der Raum wirkt plötzlich strukturiert. Vom Chaos.', 'p3 z3 e2']
    ], { minZ: 50 });
  E('zom_crisis', 'stake', 'Das Krisenteam im Keller',
    'Es wird ein Krisenteam gefordert. Es tagt im Keller. Neben dem Server und dem letzten Rest Kaffee.', [
      ['Krisenteam gründen', 'Fünf Menschen, ein Plan und eine Thermoskanne. Das hilft.', 'b-5 z-9 e-4 p1'],
      ['Aussitzen', 'Das Chaos wartet nicht, aber es hat Geduld.', 'p3 z4 e1'],
      ['Externe Unterstützung holen', 'Die Unterstützung ist teuer und effizient. Vorerst.', 'b-8 z-6 e3 p2']
    ], { minZ: 60 });

  /* ---------- Humorvolle Meldungen ---------- */
  var M = {
    calm: ['Das Büro riecht nach frischem Kaffee und unrealistischen Zeitplänen.', 'Alles im grünen Bereich. Das ist verdächtig.', 'Das Team lächelt. Noch.', 'Die Statusampel ist grün. Niemand traut ihr.'],
    warn: ['Im Flur steht ein Aktenstapel, der gestern noch nicht da war.', 'Jemand hat „nur kurz“ ein Meeting angesetzt. Es läuft noch.', 'Die ersten Kollegen starren aufmerksam auf leere Bildschirme.', 'Die Kaffeemaschine meldet einen Fehler. Sie ist nicht allein.'],
    crisis: ['Das Whiteboard sagt nur noch „HILFE“. Jemand hat es in „Hilfestellung“ umgedeutet.', 'Das Projekt hat jetzt einen Notfallkontakt. Er ist im Urlaub.', 'Im Flur liegt ein Zombie-Handbuch. Es wurde von der Revision freigegeben.', 'Drei Statusberichte, vier Wahrheiten. Das ist ein neuer Rekord.'],
    zombie: ['Das Projekt lebt noch. Technisch gesehen.', 'Die Kollegen bewegen sich langsam und sprechen in Stichpunkten. Das ist normal. Vermutlich.', 'Die Teeküche ist jetzt ein Sperrgebiet. Es riecht nach Gehirnschmalz.', 'Im Meeting nickt jeder. Selbst der Zombie in der letzten Reihe.'],
    apoc: ['Die Notausgänge sind mit Aktenstapeln versperrt. Die Zombies erledigen derzeit Statusberichte.', 'Der Projektplan brennt. Zum Glück ist er nur ein PDF.', 'Aus dem Serverraum kommt Gestöhn. Entweder die Server oder die Admins.', 'Überall Alarmlicht. Das Team nennt es „Projektstimmung“.'],
    lowEnergy: ['Dein Team kommuniziert inzwischen ausschließlich über automatische Abwesenheitsnotizen.', 'Das Team schläft im Stehen. Es sieht beinahe produktiv aus.', 'Der Kaffeeautomat bittet um eine Pause. Er wurde abgelehnt.'],
    lowBudget: ['Das Budget ist so knapp, dass selbst der Kaffeeautomat nach Rabatt fragt.', 'Die Kostenstelle schickt dir Genesungswünsche.', 'Büroklammern werden ab sofort einzeln freigegeben.'],
    lowTrust: ['Der Sponsor antwortet nur noch mit „Danke für die Info.“ Das ist kein gutes Zeichen.', 'Dein Vertrauensvorsprung ist aufgebraucht. Sogar der Kredit.', 'In Meetings wird dein Name nur noch geflüstert.'],
    almostDone: ['Das Ziel ist in Sicht. Ein Wunder? Eher ein Projektplan, der ausnahmsweise stimmt.', 'Noch ein paar Prozent. Das Team riecht den Feierabend.'],
    win: ['Unglaublich! Ein IT-Projekt wurde tatsächlich abgeschlossen. Die Wissenschaft steht vor einem Rätsel.', 'Go-live gelungen. Der Rollback-Plan ist enttäuscht.', 'Das Projekt ist fertig. Die Zombies bekommen Urlaub.'],
    lose_zombie: ['Das Projekt ist nun offiziell ein Zombie. Es nimmt weiter an Meetings teil.', 'Die Apokalypse ist da. Der Lenkungskreis tagt trotzdem pünktlich.'],
    lose_energy: ['Das Team ist erschöpft. Die automatischen Abwesenheitsnotizen sind das Einzige, was noch läuft.'],
    lose_budget: ['Das Budget ist verbraucht. Der Leistungsumfang bleibt natürlich unverändert.'],
    lose_trust: ['Der Sponsor hat das Vertrauen verloren. Und die Telefonnummer.'],
    lose_time: ['Die Zeit ist um. Der Plan wird in „Phase 2“ umbenannt. Es ist keine Phase 2 geplant.']
  };
  var last = '';
  P.Msg = {
    pools: M,
    pickFrom: function (key) {
      var a = M[key] || M.calm, r = a[Math.floor(Math.random() * a.length)], n = 0;
      while (r === last && a.length > 1 && n++ < 6) { r = a[Math.floor(Math.random() * a.length)]; }
      last = r;
      return r;
    },
    /* Passt die Meldung zum Spielzustand */
    forState: function (g) {
      var s = g.stats, lv = P.zombieLevel(s.zombie).idx, roll = Math.random();
      if (s.energy < 25 && roll < 0.6) { return this.pickFrom('lowEnergy'); }
      if (s.budget < 20 && roll < 0.6) { return this.pickFrom('lowBudget'); }
      if (s.trust < 25 && roll < 0.6) { return this.pickFrom('lowTrust'); }
      if (s.progress >= 80 && roll < 0.6) { return this.pickFrom('almostDone'); }
      return this.pickFrom(['calm', 'warn', 'crisis', 'zombie', 'apoc', 'apoc'][lv]);
    }
  };
})(PZA);
