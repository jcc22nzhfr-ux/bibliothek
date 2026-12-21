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

  /* ---------- Projektphasen: ph = a (Start), b (Mitte), c (Ende) ----------
     Die folgenden Ereignisse sind an Projektthema und Phase gebunden. */

  /* ===== The Digital Transformation ===== */
  E('digi_inventory', 'scope', 'Die Bestandsaufnahme der Ordner',
    'Der Aktenschrank enthält laut Schätzung 4.200 Ordner. Das Ordnungssystem lautet „nach Gefühl“, und das Gefühl ist 1994 in Rente gegangen.', [
      ['Vollinventur durchführen', 'Drei Wochen Zählen. Man findet zwei Ordner mit demselben Inhalt und einen mit einem Sandwich.', 'p2 b-3 e-4 z-4 t1'],
      ['Stichproben ziehen und hochrechnen', 'Die Hochrechnung ergibt „viele“. Immerhin mit zwei Nachkommastellen.', 'p4 z-1 e-1'],
      ['Mit den Ordnern der Abteilung A anfangen', 'Abteilung A ist begeistert. Abteilung B fragt, warum nicht sie.', 'p5 t-3 z2']
    ], { scen: ['digital'], ph: 'a' });
  E('digi_champion', 'stake', 'Wer wird Digital-Beauftragter?',
    'Gesucht wird eine Person, die den Wandel vorlebt. Es melden sich null Freiwillige. Eine Kollegin hat „zufällig“ im Dezember Urlaub.', [
      ['Freiwillige mit Anreizen suchen', 'Zwei Leute melden sich für Schokolade. Sie sind motiviert und überraschend gut.', 'b-2 t4 e-1 z-2 p2'],
      ['Jemanden ernennen', 'Die Ernennung ist offiziell. Die Begeisterung ist es nicht.', 'p4 t-3 z2 e-2'],
      ['Die Rolle selbst übernehmen', 'Du bist jetzt Projektleitung und Digital-Beauftragter. Das Gehalt bleibt gleich.', 'p5 e-6 z2 t3']
    ], { scen: ['digital'], ph: 'a' });
  E('digi_retention', 'sec', 'Die Aufbewahrungsfristen',
    'Wie lange muss was aufbewahrt werden? Die Rechtsabteilung antwortet nach zwei Wochen mit: „Kommt darauf an.“', [
      ['Fristenkonzept erarbeiten', 'Das Konzept ist 30 Seiten lang und stellt fest: Es kommt wirklich darauf an.', 'p2 b-3 e-3 z-5'],
      ['Alles vorsichtshalber aufbewahren', 'Der Speicherplatz wächst. Das Gewissen auch, aber leiser.', 'p4 b-2 z2'],
      ['Nach Bauchgefühl entscheiden', 'Das Bauchgefühl ist selbstbewusst. Die Revision wird es lesen.', 'p6 z4 t-2', 'securityRiskAccepted']
    ], { scen: ['digital'], ph: 'a' });
  E('digi_format', 'tech', 'Das Dateiformat der Zukunft',
    'Zur Auswahl stehen PDF, PDF/A, TIFF und „Word, aber gescannt“. Letzteres hat bereits eine Fangemeinde.', [
      ['Standard festlegen: PDF/A', 'Ein Standard. Alle nicken. Zwei Leute speichern trotzdem als Word.', 'p3 b-1 z-3 e-1 t1'],
      ['Jede Abteilung wählt selbst', 'Fünf Abteilungen, fünf Formate. Die Vielfalt ist beeindruckend.', 'p5 z4 e-1'],
      ['Pilot mit zwei Formaten testen', 'Nach einer Woche gewinnt das Format, das am wenigsten Ärger macht.', 'p3 b-2 z-1 t2']
    ], { scen: ['digital'], ph: 'a' });
  E('digi_fear', 'team', 'Das Gerücht vom Wegrationalisieren',
    'In der Kaffeeküche geht es um nichts anderes: „Wenn alles digital ist, braucht man uns nicht mehr.“ Quelle: Ein Kollege, der es von jemandem gehört hat.', [
      ['Offene Infoveranstaltung', 'Du erklärst, planst, beantwortest. Die Fragen sind unbequem. Das ist gut so.', 't5 e-3 z-3 p1'],
      ['Weiterbildung anbieten', 'Das Schulungsangebot kostet, aber es verändert die Stimmung. Zumindest etwas.', 'b-5 t4 e3 z-2 p1'],
      ['Gerücht per Rundmail dementieren', 'Die Rundmail ist 11 Zeilen lang. Das Gerücht wird 12.', 't-4 z3 e-2 p2']
    ], { scen: ['digital'], ph: 'a' });

  E('digi_names', 'tech', 'Scan_neu_final2_ECHT.pdf',
    'Die ersten 3.000 Scans sind da. Dateinamen wie „Scan_neu_final2_ECHT.pdf“ machen das Wiederfinden zum Abenteuer.', [
      ['Namenskonvention einführen und nachbenennen', 'Alle Dateien heißen jetzt gleich systematisch. Zwei Praktikanten sind es nicht mehr.', 'p3 b-3 e-4 z-4'],
      ['Mit Volltextsuche lösen', 'Die Suche findet alles, außer das Gesuchte. Verlässlich.', 'p4 b-2 z1'],
      ['Weiter scannen und später aufräumen', '„Später“ erhält eine eigene Ablage. Dateiname: später_neu.', 'p6 z5 e-1']
    ], { scen: ['digital'], ph: 'b' });
  E('digi_signature', 'sec', 'Die Unterschrift aus Tinte',
    'Verträge brauchen eine Originalunterschrift. Das war schon immer so, und deshalb wird es so bleiben.', [
      ['Digitale Signatur einführen', 'Ein Klick statt Tinte. Zwei Personen vermissen das Kratzen des Füllers.', 'p4 b-4 z-2 t2 e-1'],
      ['Papier und Digital parallel', 'Doppelte Arbeit, doppelte Ablage, doppelte Sicherheit. Fast.', 'p3 z3 t2 e-2'],
      ['Gescannte Unterschrift mit Stempel „digital“', 'Der Stempel hat keine rechtliche Wirkung, aber eine sehr schöne Farbe.', 'p5 z3 t-1', 'securityRiskAccepted']
    ], { scen: ['digital'], ph: 'b' });
  E('digi_stamp', 'team', 'Der Stempel-Beauftragte',
    'Herr Brandt besitzt 14 Stempel und weiß genau, wann welcher wo hinkommt. Ein digitaler Eingangsstempel wirkt auf ihn wie ein persönlicher Angriff.', [
      ['Herrn Brandt als Prozess-Experten einbinden', 'Er erklärt 47 Stempelregeln. Du erkennst, dass das der eigentliche Prozess ist.', 'p3 e-2 z-4 t3'],
      ['Digitalen Stempel einführen', 'Der digitale Stempel ist da. Herr Brandt druckt ihn aus.', 'p5 t-3 z2'],
      ['Stempel erst mal weiter zulassen', 'Der Stempel bleibt. Er wirkt sehr zufrieden.', 'p1 e2 z3 t1']
    ], { scen: ['digital'], ph: 'b' });
  E('digi_search', 'tech', 'Die Suche findet alles außer dem Gesuchten',
    'Die Fachabteilung testet die neue Ablage: „Suche: Mietvertrag 2019.“ Ergebnis: 12.000 Treffer, darunter ein Kantinenplan.', [
      ['Metadaten und Schlagworte einführen', 'Jede Akte bekommt Metadaten. Die Akte „Sonstiges“ bekommt Metadaten namens „Sonstiges“.', 'p3 b-3 e-3 z-4'],
      ['Texterkennung (OCR) nachrüsten', 'Die OCR liest Handschrift wie eine Wahrsagerin. Teilweise treffend.', 'p4 b-4 z-2 e-1'],
      ['Hinweisschild „Bitte genau suchen“ aufstellen', 'Das Schild hilft nicht. Es sieht aber professionell aus.', 'p2 t-2 z3']
    ], { scen: ['digital'], ph: 'b' });
  E('digi_boycott', 'stake', 'Der Boykott per Ausdruck',
    'Eine Abteilung druckt jede digitale Akte aus, um sie „ordentlich“ abzuheften. Der Drucker meldet Rekordverbrauch.', [
      ['Druckkontingent einführen', 'Das Kontingent ist erreicht. Nach 3 Tagen, und mit viel Seufzen.', 'p4 t-4 z-1 b1'],
      ['Gespräch mit der Abteilungsleitung', 'Man einigt sich auf „sanfte Übergangsphase“. Das ist ein Zeitraum ohne Ende.', 'p3 t3 z2 e-1'],
      ['Duldung bis zum Stichtag', 'Der Druckerstapel wächst. Der Papierhändler wird zum Projektsponsor.', 'p1 b-3 z4 t1']
    ], { scen: ['digital'], ph: 'b' });

  E('digi_cutoff', 'live', 'Der Stichtag zur Papierlosigkeit',
    'Ab Montag wird nur noch digital abgelegt. Der Papierkorb wurde bereits liebevoll mit „Letzte Ordner“ beschriftet.', [
      ['Harter Schnitt zum Stichtag', 'Montag, 8:00 Uhr: Alles digital. Montag, 8:05 Uhr: Wo ist der Button?', 'p8 z5 t-3 e-4'],
      ['Stufenweise Abteilung für Abteilung', 'Eine Abteilung pro Woche. Die ersten haben Tipps. Die letzten haben Ausreden.', 'p5 b-2 z-2 e-2 t2'],
      ['Papier-Amnestie für drei Monate', 'Die Amnestie wird gern in Anspruch genommen. Von allen, die es nicht müssten.', 'p3 z3 t3 e1']
    ], { scen: ['digital'], ph: 'c' });
  E('digi_shred', 'sec', 'Der Aktenvernichter erwacht',
    'Die Originale sind gescannt. Jetzt stellt sich die Frage: Dürfen sie weg? Der Aktenvernichter wartet bereits mit dem Elan eines jungen Hundes.', [
      ['Rechtlich prüfen, dann vernichten', 'Von 4.200 Ordnern dürfen 3.100 weg. Die übrigen 1.100 bleiben. Mit Beschriftung.', 'p3 b-2 e-2 z-5 t2'],
      ['Alles vernichten', 'Der Vernichter läuft heiß. Die Rechtsabteilung läuft rot an.', 'p7 z6 t-3', 'securityRiskAccepted'],
      ['Nichts vernichten, nur archivieren', 'Der Keller bleibt voll. Immerhin ist er ordentlich beschriftet.', 'p2 b-1 z2 e2']
    ], { scen: ['digital'], ph: 'c' });
  E('digi_archive', 'live', 'Die Archivkeller-Frage',
    'Im Keller lagern 30 Tonnen Papier. Hausmeister Kowalski sagt, der Keller ist das beste Archiv der Stadt. Er hat auch den einzigen Schlüssel.', [
      ['Dienstleister für die Auslagerung', 'Der Dienstleister holt alles ab. Die Rechnung kommt in 12 Raten, nur für den Anfang.', 'b-8 p4 e3 z-3'],
      ['Mit Hausmeister Kowalski organisieren', 'Kowalski organisiert Paletten und Karren. Und er hat ein System. Erstaunlich.', 'p4 b-2 e-2 z-2 t2'],
      ['Keller als Museum eröffnen', 'Der Keller heißt jetzt „Kulturgut“. Die Besucherzahlen sind überschaubar.', 'p1 z2 e3 t1']
    ], { scen: ['digital'], ph: 'c' });
  E('digi_original', 'stake', 'Das Original ist verschwunden',
    'Der Ordner „Original“, Namensgeber des Projekts, ist nach der Digitalisierung nirgends mehr auffindbar. Das Digitalisat existiert. Die Frage lautet: Welches ist dann das Original?', [
      ['Suchaktion starten', 'Der Ordner steht im Büro des Abteilungsleiters. Er benutzt ihn als Monitorständer.', 'p2 e-3 z-3 t2'],
      ['Das Digitalisat zum Original erklären', 'Philosophisch elegant, juristisch gewagt.', 'p6 z3 t-2'],
      ['Offen an die Revision melden', 'Die Revision findet das Vorgehen vorbildlich. Und den Monitorständer.', 'p3 t4 z-2 e-2']
    ], { scen: ['digital'], ph: 'c' });
  E('digi_farewell', 'team', 'Der letzte Ordner',
    'Der allerletzte Ordner wird digitalisiert. Mehrere Kolleginnen stehen mit feuchten Augen im Flur. Eine hat Blumen mitgebracht.', [
      ['Feierlich verabschieden', 'Es gibt Kuchen, eine kurze Rede und ein Foto. Der Ordner wirkt gerührt.', 'e8 t3 z-3 b-2'],
      ['Als Museumsstück in die Vitrine', 'Die Vitrine steht jetzt im Foyer. Besucher fragen, was ein Ordner ist.', 'e4 t3 z-1 b-1'],
      ['Heimlich entsorgen', 'Der Ordner verschwindet. Stille. Dann ein leiser Vorwurf aus Richtung Teeküche.', 'p4 e-3 t-3 z1']
    ], { scen: ['digital'], ph: 'c' });

  /* ===== ERP of Doom ===== */
  E('erp_vendor', 'stake', 'Drei Anbieter, drei Marktführer',
    'Alle drei Anbieter sind „weltweit führend“, jeder in einer anderen Kategorie, die er sich selbst ausgedacht hat. Die Demos sind alle makellos.', [
      ['Gewichtete Entscheidungsmatrix', 'Die Matrix hat 40 Kriterien. Das Ergebnis passt zufällig zur Bauchentscheidung.', 'p3 e-3 z-3 b-2 t2'],
      ['Den mit der schönsten Demo nehmen', 'Die Demo war wirklich schön. Die Software ist ein anderes Kapitel.', 'p5 z4 b-2 t1'],
      ['Referenzkunden anrufen', 'Der erste Referenzkunde seufzt lange. Der zweite lacht. Der dritte legt auf.', 'p2 z-4 t2 e-1']
    ], { scen: ['erp'], ph: 'a' });
  E('erp_modules', 'scope', 'Das Modul-Buffet',
    'Finanzen, Logistik, Personal, Vertrieb, Produktion und „Kantine“. Die Fachbereiche möchten bitte alles, und zwar gleich.', [
      ['Alle Module kaufen', 'Das Vertriebsteam des Anbieters tanzt. Die Kostenstelle schaut ins Leere.', 'p4 b-9 z5 t3', 'scopeAccepted'],
      ['Kernmodule zuerst, Rest später', 'Eine Roadmap mit drei Phasen. Phase 3 ist ein Mythos.', 'p5 z-1 t-2 b-2'],
      ['Nur das, was heute schon gelebt wird', 'Sehr vernünftig. Sehr unpopulär.', 'p4 t-5 z-3 b-1']
    ], { scen: ['erp'], ph: 'a' });
  E('erp_masterdata', 'tech', 'Die Stammdaten-Frage',
    'Kunde „Müller“ existiert 14-mal, davon dreimal mit Vornamen „Test“. Das ERP nennt das „Datenqualität im Aufbau“.', [
      ['Stammdaten vorab bereinigen', 'Nach Wochen ist die Liste sauber. Und zum ersten Mal nachvollziehbar.', 'p2 b-3 e-4 z-5'],
      ['Doppelte Einträge zusammenführen lassen', 'Der Algorithmus verschmilzt zwei Müllers. Es sind jetzt vier Müllers.', 'p4 b-1 z1 e-2'],
      ['Alles übernehmen, später klären', 'Das System startet mit dem Chaos des Altsystems, aber neuer Farbe.', 'p6 z5 t1']
    ], { scen: ['erp'], ph: 'a' });
  E('erp_license', 'budget', 'Das Lizenzmodell mit Mondphasen',
    'Das Angebot rechnet pro Nutzer, pro Modul, pro Standort und optional pro Mondphase. Der Preis ändert sich je nach Lesart.', [
      ['Lizenzmodell verhandeln', 'Nach drei Runden wird das Angebot vom Anbieter freundlich als „einmalig“ bezeichnet.', 'b-3 t-2 z-2 p2 e-2'],
      ['Unterschreiben, bevor sich der Mond ändert', 'Es ist unterschrieben. Die Kostenstelle wird informiert. Schonend.', 'b-9 p4 z2'],
      ['Alternative Anbieter anfragen', 'Es entsteht Wettbewerb. Der Anbieter wird plötzlich zugänglich.', 'b-1 p2 e-3 z1 t1']
    ], { scen: ['erp'], ph: 'a' });
  E('erp_blueprint', 'time', 'Der Blueprint-Workshop',
    'Drei Wochen Prozess-Workshops. Ergebnis: 240 Seiten „Soll-Prozesse“. Die Fachabteilung sagt, sie hätten den Prozess nur fast so beschrieben.', [
      ['Blueprint abnehmen lassen', 'Alle unterschreiben. Niemand hat gelesen. Das ist Vertrauen.', 'p5 z3 t2 b-1'],
      ['Jeden Prozess einzeln bestätigen', 'Die Abnahme dauert, aber danach gibt es weniger Diskussionen. Statistisch.', 'p3 e-4 z-4 b-2'],
      ['Mit dem Blueprint direkt starten und anpassen', 'Der Blueprint ist die Landkarte. Das Gelände sieht ein wenig anders aus.', 'p6 z4 t-2']
    ], { scen: ['erp'], ph: 'a' });

  E('erp_excel', 'tech', 'Das Schattensystem aus Excel',
    'Die Fachabteilung betreibt 312 Excel-Tabellen mit Makros. Die wichtigste heißt „NICHT ÄNDERN_v7“. Das ERP soll sie ersetzen. Die Tabelle weiß es noch nicht.', [
      ['Excel-Logik analysieren und abbilden', 'Die Makros enthalten Geschäftsregeln, die niemand kannte. Wertvoll und gruselig.', 'p3 e-5 z-4 b-2'],
      ['Excel parallel weiterlaufen lassen', 'Zwei Systeme, ein Ergebnis. Meistens dasselbe.', 'p4 z4 e-2 t2'],
      ['Excel verbieten', 'Verbote halten drei Wochen, bis jemand „nur kurz“ exportiert.', 'p5 t-5 z3 e-1']
    ], { scen: ['erp'], ph: 'b' });
  E('erp_hours', 'budget', 'Die Beraterstunden-Inflation',
    'Der Berater hat 400 Stunden abgerechnet. Davon 80 für „Abstimmung zur Abstimmung“. Die Zeiterfassung ist kreativ.', [
      ['Stundenzettel prüfen', 'Die Prüfung spart Geld und kostet Nerven. Die Folien werden dünner.', 'b3 t-3 e-3 p2 z-1'],
      ['Festpreis für die nächste Phase aushandeln', 'Der Festpreis ist hoch. Aber er ist wenigstens fest.', 'b-4 p4 z-2 t1'],
      ['Zahlen und weitermachen', 'Zahlen ist der Weg des geringsten Widerstands und des höchsten Preises.', 'b-9 p5 e2 z1']
    ], { scen: ['erp'], ph: 'b' });
  E('erp_release', 'tech', 'Das Update mitten im Customizing',
    'Der Hersteller liefert ein neues Release. Es verändert genau die Funktionen, die ihr gerade angepasst habt. Alle Anpassungen sind jetzt „historisch“.', [
      ['Beim alten Release bleiben', 'Das alte Release bleibt ruhig. Der Hersteller vergisst euch nicht, er rechnet.', 'p3 b-2 z2 e1'],
      ['Anpassungen aufs neue Release portieren', 'Die Portierung dauert, aber danach ist alles aktuell. Und müde.', 'p4 b-4 e-5 z-3'],
      ['Anpassungen verwerfen und Standard nutzen', 'Der Standard ist neu. Die Fachabteilung ist es auch nicht gewohnt.', 'p5 t-4 z-2 b1']
    ], { scen: ['erp'], ph: 'b' });
  E('erp_roles', 'sec', 'Die Berechtigungsmatrix mit 1.400 Rollen',
    'Das Rollenkonzept sieht 1.400 Rollen vor, eine pro Mensch und Tagesform. Es gibt auch die Rolle „Alles dürfen, aber nur theoretisch“.', [
      ['Rollenkonzept vereinfachen', 'Aus 1.400 werden 42 Rollen. Alle sind zufrieden, außer einer Person.', 'p3 e-3 z-4 b-2 t1'],
      ['Alle bekommen vorerst Vollzugriff', 'Alle sehen alles. Die Gehaltsliste löst Gespräche aus.', 'p6 z5 t-3', 'securityRiskAccepted'],
      ['Rollen nach Abteilung grob vergeben', 'Eine pragmatische Mitte. Es gibt nur drei Ausnahmen. Es werden mehr.', 'p4 z1 e-2']
    ], { scen: ['erp'], ph: 'b' });
  E('erp_latewish', 'scope', 'Der Wunsch nach dem Blueprint-Freeze',
    'Nach dem Freeze meldet sich die Vertriebsleitung: „Wir brauchen noch kurz eine völlig neue Preislogik.“ Kurz heißt: sechs Wochen.', [
      ['Change Request mit Aufwandsschätzung', 'Das Formular ist lang. Die Schätzung ist länger. Der Wunsch wird kleiner.', 'p3 t-2 b-3 z-2'],
      ['Wunsch einbauen', 'Die Preislogik ist drin. Der Zeitplan wirkt belegt.', 'p6 b-5 z5 e-4', 'scopeAccepted'],
      ['Auf Phase 2 schieben', 'Phase 2 bekommt einen eigenen Ordner. Der Sponsor lächelt gequält.', 'p4 t-3 z1 e1']
    ], { scen: ['erp'], ph: 'b' });

  E('erp_training', 'live', 'Die Key-User-Schulung',
    'Die Schulung für die Key-User dauert zwei Tage. Das System hat mehr als 2.000 Masken. Einer fragt: „Gibt es das auch als Video?“', [
      ['Intensive Schulung mit Übungen', 'Die Key-User können jetzt Dinge. Manche sogar die richtigen.', 'p3 b-5 e-3 z-4 t3'],
      ['Handbuch verteilen', 'Das Handbuch hat 800 Seiten. Es wird als Türstopper verwendet. Erfolgreich.', 'p4 b-1 z3 t-2'],
      ['Schulung im laufenden Betrieb', 'Es wird gelernt, während gebucht wird. Mit entsprechenden Buchungen.', 'p6 z5 e-2']
    ], { scen: ['erp'], ph: 'c' });
  E('erp_inventory', 'tech', 'Die Bestände stimmen nicht',
    'Zum Datenstichtag zeigt das ERP 4.000 Paletten. Im Lager stehen 3.700 und eine, die niemand kennt.', [
      ['Inventur vor dem Stichtag', 'Die Inventur kostet ein Wochenende. Danach stimmt es. Und die Palette gehört einem Kunden.', 'p3 e-5 z-5 b-2'],
      ['Mit Differenzen starten', 'Die Differenzen werden einfach „Korrekturbuchung“ genannt. Das beruhigt.', 'p6 z5 t-2'],
      ['Stichtag verschieben', 'Der Stichtag wandert um zwei Wochen. Das Team lächelt, der Sponsor weniger.', 'p2 t-4 z-2 e2 b-1']
    ], { scen: ['erp'], ph: 'c' });
  E('erp_parallel', 'live', 'Parallelbetrieb: zwei Systeme, ein Team',
    'Altes System und ERP laufen nebeneinander. Jede Buchung wird zweimal erfasst. Die Ergebnisse unterscheiden sich in der zweiten Nachkommastelle.', [
      ['Parallelbetrieb auf 4 Wochen begrenzen', 'Vier Wochen Doppelarbeit. Danach Ruhe. Theoretisch.', 'p5 e-5 z-2 b-2'],
      ['Parallelbetrieb unbefristet', 'Unbefristet klingt friedlich. Die Kosten sind es nicht.', 'p3 b-5 e-4 z3'],
      ['Altes System sofort abschalten', 'Der Schalter ist umgelegt. Montag früh ist es sehr still.', 'p8 z6 t-3 e-2']
    ], { scen: ['erp'], ph: 'c' });
  E('erp_invoice', 'budget', 'Die Schlussrechnung',
    'Der Anbieter schickt die Schlussrechnung. Sie ist 38 % höher als das Angebot. Begründung: „Projektverlauf“.', [
      ['Position für Position prüfen', 'Es werden 17 Beanstandungen gefunden. Die Rechnung sinkt, die Stimmung auch.', 'b4 t-3 e-3 z-1 p1'],
      ['Verhandeln und teilen', 'Man trifft sich in der Mitte. Das ist sehr teuer.', 'b-3 t1 z-1 p2'],
      ['Bezahlen, Hauptsache fertig', 'Bezahlt. Der Anbieter schickt eine Dankeskarte und sofort ein Angebot für Support.', 'b-9 p4 e2']
    ], { scen: ['erp'], ph: 'c' });
  E('erp_phase2', 'scope', 'Phase 2: Die Wunschliste kehrt zurück',
    'Pünktlich zum Projektende taucht die verschobene Wunschliste auf. Sie hat nun 213 Punkte und eine eigene Mailingliste.', [
      ['Phase 2 als eigenes Projekt planen', 'Ein sauberer Neustart mit Budget und Namen. Fast zu vernünftig.', 'p3 t3 z-3 e1 b-2'],
      ['Die wichtigsten fünf noch einbauen', 'Fünf Punkte, die irgendwie alle „wichtig“ sind. Die Nacht wird lang.', 'p6 e-6 z5 b-3', 'scopeAccepted'],
      ['Alles ablehnen', 'Die Ablehnung ist klar. Die Mailingliste auch.', 'p4 t-6 z-2 e2']
    ], { scen: ['erp'], ph: 'c' });

  /* ===== Legacy Never Dies ===== */
  E('leg_archaeology', 'tech', 'Die Software-Archäologie',
    'Der Quellcode liegt auf einer Diskette, einem Netzlaufwerk namens „X:“ und in den Erinnerungen von Herrn Weber. Alle drei Fassungen unterscheiden sich.', [
      ['Alle Fassungen vergleichen', 'Der Vergleich dauert Tage. Er zeigt, welche Fassung im Betrieb ist: keine davon.', 'p2 e-4 z-5 b-1'],
      ['Die laufende Fassung als Wahrheit nehmen', 'Das Produktivsystem ist die einzige Wahrheit. Sie hat 8.000 Zeilen Kommentar mit dem Wort „TODO“.', 'p5 z3 e-2'],
      ['Herrn Weber nach der richtigen Fassung fragen', 'Herr Weber lächelt und sagt: „Die, die läuft.“ Das ist erstaunlich hilfreich.', 'p4 e-1 z-2 t1']
    ], { scen: ['legacy'], ph: 'a' });
  E('leg_nospec', 'scope', 'Das System ist die Anforderung',
    'Auf die Frage nach den Anforderungen antwortet der Fachbereich: „Es soll das Gleiche tun wie jetzt, nur moderner.“ Was es jetzt tut, weiß niemand.', [
      ['Verhalten systematisch erfassen', 'Zwei Wochen Beobachtung. Es werden 212 Verhaltensweisen dokumentiert, 40 davon sind Fehler.', 'p3 e-4 z-4 b-2'],
      ['Nur die bekannten Funktionen übernehmen', 'Die bekannten Funktionen sind schnell erledigt. Die unbekannten schlummern.', 'p6 z4 t1'],
      ['Alles übernehmen, auch die Fehler', 'Bug-kompatibel. Ein starker Begriff mit schwachen Nerven.', 'p5 z3 b-2 e-2']
    ], { scen: ['legacy'], ph: 'a' });
  E('leg_buildenv', 'tech', 'Der Build-Rechner unter dem Schreibtisch',
    'Gebaut werden kann nur auf einem Rechner mit Windows XP unter dem Schreibtisch von Frau Lorenz. Er heißt „Gerd“ und ist nicht gesichert.', [
      ['Gerd virtualisieren', 'Gerd wird in eine virtuelle Maschine geklont. Er wirkt zunächst irritiert.', 'p3 b-3 e-3 z-5'],
      ['Gerd in Ruhe lassen', 'Gerd summt. Alle schauen täglich einmal besorgt unter den Schreibtisch.', 'p4 z4 e1'],
      ['Eine neue Build-Umgebung aufbauen', 'Die neue Umgebung läuft, aber nur mit Spezialeinstellungen, die Gerd vorher kannte.', 'p3 b-4 e-5 z-3 t1']
    ], { scen: ['legacy'], ph: 'a' });
  E('leg_deps', 'sec', 'Die Bibliothek von 2003',
    'Die Software nutzt 41 Bibliotheken. Die älteste stammt von 2003, wird nicht mehr gepflegt und hat laut Datenbank „bekannte Schwachstellen“. Alle sind bekannt.', [
      ['Alle Abhängigkeiten inventarisieren', 'Die Liste hat 41 Zeilen. Davon haben 17 den Status „unklar“.', 'p2 b-2 e-3 z-4 t1'],
      ['Nur die kritischsten austauschen', 'Fünf Bibliotheken ausgetauscht. Zwei Dinge funktionieren plötzlich nicht mehr.', 'p4 b-3 z-1 e-2'],
      ['Später kümmern', '„Später“ sammelt sich schon am Horizont.', 'p6 z4 t1', 'securityRiskAccepted']
    ], { scen: ['legacy'], ph: 'a' });
  E('leg_strategy', 'stake', 'Big Bang oder Schritt für Schritt?',
    'Die Geschäftsleitung wünscht „einen sauberen Neustart bis Jahresende“. Die Architektin empfiehlt Schritt für Schritt. Der Hausmeister empfiehlt Feuer.', [
      ['Schrittweise modernisieren', 'Schritt für Schritt. Die Geschäftsleitung zählt die Schritte laut mit.', 'p4 t-3 z-3 e-1 b-1'],
      ['Big Bang wagen', 'Der Plan ist mutig. Alle sind mutig, bis es Montag wird.', 'p8 z6 t3 e-4 b-3'],
      ['Beides parallel vorbereiten', 'Zwei Pläne, ein Team. Ein Plan ist immer der falsche. Man weiß nur nicht welcher.', 'p4 b-4 e-4 z-1']
    ], { scen: ['legacy'], ph: 'a' });

  E('leg_hidden', 'scope', 'Das Feature, das keiner kennt',
    'Im Code steckt eine Funktion, die jeden Mittwoch Etiketten druckt. Die Logistik behauptet, ohne sie sofort stillzustehen. Sie existiert in keiner Dokumentation.', [
      ['Funktion nachbauen', 'Die Etiketten sehen gleich aus. Die Logistik prüft jede einzelne.', 'p4 b-3 e-3 z-3 t1'],
      ['Funktion unverändert kapseln', 'Die Funktion bekommt ein Gehäuse und einen Warnhinweis. Sie fühlt sich beachtet.', 'p5 z2 e-1'],
      ['Mit der Logistik neu denken', 'Die Logistik braucht die Etiketten eigentlich nicht mehr. Seit Jahren. Niemand hat gefragt.', 'p3 t4 z-4 e-2']
    ], { scen: ['legacy'], ph: 'b' });
  E('leg_notests', 'sec', 'Tests? Gab es nie.',
    'Das System hat keinen einzigen automatischen Test. Das Einzige, was getestet wird, ist die Geduld der Anwender.', [
      ['Absicherungstests rund ums bisherige Verhalten', 'Das Team schreibt Tests für das, was das System ist, nicht was es sein soll. Befreiend.', 'p3 b-3 e-4 z-5'],
      ['Nur kritische Pfade testen', 'Fünf Tests, vier Funde, ein Seufzer.', 'p4 b-1 z-2 e-1'],
      ['Manuell durchklicken lassen', 'Zwei Praktikanten klicken sich drei Tage durch das System. Einer weint ein wenig.', 'p3 e-5 z1', 'testsSkipped']
    ], { scen: ['legacy'], ph: 'b' });
  E('leg_tables', 'tech', 'Die Datenbank mit den 400 Tabellen',
    'Die Tabellen heißen TAB_001 bis TAB_400, die Spalten „FELD1“ bis „FELD99“. Fachlich bedeutet FELD17 offenbar „Kundentreue“, aber nur dienstags.', [
      ['Datenmodell rekonstruieren', 'Das Datenmodell ist rekonstruiert, aber FELD17 bleibt ein Geheimnis.', 'p2 e-5 z-5 b-2'],
      ['Per Sicht (View) saubere Namen davorsetzen', 'Die Views sind hübsch. Dahinter ist es weiterhin wie in einer Höhle.', 'p5 b-2 z-1 e-2'],
      ['Datenbank unverändert lassen', 'Die Tabellen bleiben ungestört. Das Team vermeidet sie wie eine kalte Dusche.', 'p4 z4 e1']
    ], { scen: ['legacy'], ph: 'b' });
  E('leg_support', 'budget', 'Der Wartungsvertrag für ein Produkt, das es nicht mehr gibt',
    'Der Hersteller existiert seit 2011 nicht mehr. Der Wartungsvertrag läuft trotzdem weiter. Er kostet 18.000 Euro im Jahr. Wofür, ist unklar.', [
      ['Vertrag kündigen', 'Die Kündigung wird bestätigt. Von einer Person, die sich wundert, dass jemand antwortet.', 'b8 p2 z2 t-1'],
      ['Nachfragen, was geleistet wird', 'Es wird nichts geleistet. Das ist dokumentiert und sehr ehrlich.', 'b3 t1 z-2 e-2'],
      ['Weiterlaufen lassen, falls es doch etwas bringt', 'Man weiß ja nie. Das Konto weiß es.', 'b-3 p2 z1']
    ], { scen: ['legacy'], ph: 'b' });
  E('leg_poweruser', 'team', 'Der Power-User, der alles besser weiß',
    'Herr Möller nutzt das Altsystem seit 24 Jahren. Er kennt jede Tastenkombination und jeden Umweg. Neue Oberfläche? „Nur über meine Leiche.“', [
      ['Herrn Möller als Experten einbinden', 'Herr Möller testet. Er findet 63 Fehler. Er ist glücklich.', 'p3 t3 e-3 z-4 b-1'],
      ['Tastenkombinationen nachbauen', 'Alles wird nachgebaut. Alt+Strg+F7 öffnet nun ein Fenster, das keiner braucht.', 'p5 b-3 z1 t2'],
      ['Neue Oberfläche durchsetzen', 'Sie ist durchgesetzt. Herr Möller hat Urlaub. Für längere Zeit.', 'p6 t-4 z3 e-1']
    ], { scen: ['legacy'], ph: 'b' });

  E('leg_shutdown', 'live', 'Wer schaltet den alten Server ab?',
    'Der Abschaltplan sagt „Altsystem abschalten“. Verantwortliche Person: „N. N.“. Der Server steht im Keller und brummt wie ein alter Hund.', [
      ['Verantwortlichen festlegen und Abschaltplan erstellen', 'Der Plan hat Schritte, Namen und einen Rückweg. Der Server brummt zufrieden.', 'p4 b-2 e-3 z-4 t1'],
      ['Server einfach vom Netz nehmen', 'Stille. Dann ein Anruf aus der Buchhaltung. Dann noch einer.', 'p7 z6 t-3'],
      ['Abschaltung auf unbestimmte Zeit verschieben', 'Der Server bleibt. Er ist nun Kulturerbe.', 'p1 z3 e2 b-1']
    ], { scen: ['legacy'], ph: 'c' });
  E('leg_fax', 'tech', 'Die Schnittstelle zum Faxgerät der Buchhaltung',
    'Beim Abschalten fällt auf: Das Altsystem faxt jeden Monat eine Liste an die Buchhaltung. Die Buchhaltung braucht sie für den Monatsabschluss. Das Faxgerät nicht mehr.', [
      ['Die Liste als PDF per Mail liefern', 'Die Buchhaltung ist fassungslos. Positiv.', 'p4 b-1 z-3 t2 e-1'],
      ['Faxfunktion nachbauen', 'Die Faxfunktion ist wieder da. Sie fühlt sich bewundert.', 'p3 b-3 z2 e-3'],
      ['Buchhaltung auf neues Verfahren einschwören', 'Es gibt Widerstand. Aber das Faxgerät bleibt stumm.', 'p5 t-4 z-1 e-2']
    ], { scen: ['legacy'], ph: 'c' });
  E('leg_archive', 'sec', 'Die Altdaten-Archivierung',
    'Die Altdaten müssen noch zehn Jahre lesbar bleiben. Das Format ist proprietär, der Hersteller nicht mehr da. Das einzige Leseprogramm läuft auf Gerd.', [
      ['In ein offenes Format konvertieren', 'Die Konvertierung findet 3.200 Fehler. Danach ist alles lesbar. Und traurig.', 'p3 b-4 e-4 z-5'],
      ['Gerd archivieren und in den Tresor stellen', 'Gerd wird gewartet wie ein Museumsstück. Er mag es.', 'p4 b-2 z2 e1'],
      ['Nur die letzten zwei Jahre übernehmen', 'Das ist schnell. Die Revision hat dazu eine Meinung.', 'p6 z4 t-3', 'securityRiskAccepted']
    ], { scen: ['legacy'], ph: 'c' });
  E('leg_funeral', 'stake', 'Die Trauerfeier fürs Altsystem',
    'Das Altsystem wird abgeschaltet. Mehrere Kollegen möchten Abschied nehmen. Es gibt eine Kerze, einen Kranz aus Netzwerkkabeln und eine Rede mit dem Titel „Es lief“.', [
      ['Feier ausrichten', 'Die Rede bringt Lacher und Tränen. Die Stimmung ist besser als je zuvor im Projekt.', 'e8 t4 z-3 b-2'],
      ['Gedenkseite im Intranet einrichten', 'Die Seite hat 40 Zugriffe, davon 38 vom System selbst.', 'e3 t2 z-1 b-1'],
      ['Direkt zur Tagesordnung übergehen', 'Die Tagesordnung ist abgearbeitet. Das Team schweigt eine Minute. Ungefragt.', 'p4 e-3 t-2 z1']
    ], { scen: ['legacy'], ph: 'c' });
  E('leg_knowledge', 'team', 'Das Wissen verlässt das Gebäude',
    'Mit dem Abschalten kündigen Herr Weber und zwei weitere Veteranen. Ihr Wissen steht in keinem Dokument. Es steht in ihren Augen.', [
      ['Wissensübergabe als Interviews filmen', 'Es entstehen 14 Stunden Videomaterial. Minute 183: „So hat man das damals gemacht.“', 'p2 e-3 z-4 b-2 t1'],
      ['Neue Dokumentation für den Betrieb schreiben', 'Die neue Dokumentation ist aktuell. Zumindest in diesem Moment.', 'p3 e-4 z-4 b-1'],
      ['Die Veteranen als Berater halten', 'Sie kommen zurück. Zu Tagessätzen, die an ihre Erfahrung erinnern.', 'p4 b-6 e2 z-2']
    ], { scen: ['legacy'], ph: 'c' });

  /* ===== AI Gone Wild ===== */
  E('ai_usecase', 'scope', 'Welches Problem soll die KI lösen?',
    'Frage an den Fachbereich: „Welches konkrete Problem soll die KI lösen?“ Antwort: „Alle.“ Nach Rückfrage: „Auch die, die wir noch nicht kennen.“', [
      ['Einen klaren Anwendungsfall festlegen', 'Ein Anwendungsfall, eine Zielgröße, ein erleichtertes Seufzen.', 'p3 t-3 z-4 e-1 b-1'],
      ['Mit drei Ideen parallel experimentieren', 'Drei Experimente, zwei Sackgassen, ein überraschender Treffer.', 'p5 b-3 e-3 z1'],
      ['Mit „allen Problemen“ starten', 'Das Projekt hat jetzt ein Ziel, so groß, dass man es nicht mehr sieht.', 'p6 z6 t2', 'scopeAccepted']
    ], { scen: ['ai'], ph: 'a' });
  E('ai_ethics', 'sec', 'Der Ethikrat tagt',
    'Der Ethikrat möchte „vorab“ wissen, was die KI nicht tun darf. Die KI hat dazu bereits eine Stellungnahme eingereicht. Sie ist wortgewandt.', [
      ['Leitplanken gemeinsam erarbeiten', 'Es entsteht ein Katalog der Dinge, die die KI nicht tun darf. Sie liest ihn aufmerksam.', 'p2 b-2 e-3 z-5 t3'],
      ['Eine kurze Selbstverpflichtung genügen lassen', 'Eine Seite, zwölf Zeilen, vierzehn Superlative.', 'p4 z1 t1'],
      ['Ethik später klären', 'Später ist ein Ort, an dem schon eine KI wohnt.', 'p6 z5 t-2', 'securityRiskAccepted']
    ], { scen: ['ai'], ph: 'a' });
  E('ai_model', 'tech', 'Eigenes Modell, gekauftes Modell oder Schnittstelle?',
    'Die Entwickler wollen ein eigenes Modell trainieren. Das Management will etwas Gekauftes. Der Praktikant hat bereits eine Schnittstelle eingebaut, „nur zum Testen“.', [
      ['Gekauftes Modell einsetzen', 'Es läuft nach einer Woche. Es kennt nur leider nicht eure Firma.', 'p5 b-4 z1 e-1'],
      ['Eigenes Modell trainieren', 'Trainingsdaten, Rechenzeit, Hoffnung. Das Ergebnis ist ehrlich, aber eigen.', 'p3 b-6 e-5 z-1 t1'],
      ['Schnittstelle des Praktikanten ausbauen', 'Die Schnittstelle funktioniert. Wo sie überall angedockt ist, weiß nur der Praktikant.', 'p7 z6 b-1']
    ], { scen: ['ai'], ph: 'a' });
  E('ai_compute', 'budget', 'Die Rechenzeit-Rechnung',
    'Die erste Rechnung für Rechenleistung ist da. Sie ist so hoch, dass sie „Zwischenbericht“ heißt. Der Rest folgt.', [
      ['Rechenzeit deckeln', 'Die Kosten sinken. Die KI sagt, dass sie „etwas gedrosselt“ ist.', 'b4 p2 t-1 z-1 e-1'],
      ['Mit günstigeren Modellen starten', 'Das kleine Modell antwortet präzise. Mit Fragezeichen.', 'p4 b-2 z-1 e-2'],
      ['Einfach weiterrechnen lassen', 'Die Rechenzeit läuft. Der Stromzähler tanzt.', 'p6 b-8 z3']
    ], { scen: ['ai'], ph: 'a' });
  E('ai_expect', 'stake', 'Der Sponsor hat einen Film gesehen',
    'Der Sponsor möchte „so etwas wie im Film“. Er meint den, in dem die KI die Weltherrschaft übernimmt. Er findet nur den Anfang gut.', [
      ['Erwartungen mit Beispielen erden', 'Du zeigst, was die KI heute kann. Der Sponsor ist beeindruckt. Und etwas enttäuscht.', 't1 p3 z-3 e-2'],
      ['Eine Vision präsentieren', 'Die Vision hat 3D-Pfeile und Wolken. Der Sponsor applaudiert dem Folienlayout.', 't7 e-3 z4 p1'],
      ['Gar nichts versprechen', 'Du versprichst nichts. Der Sponsor hört „nichts“ und nickt gedankenvoll.', 'p3 t-5 z-1 e1']
    ], { scen: ['ai'], ph: 'a' });

  E('ai_drift', 'tech', 'Das Modell driftet',
    'Das Modell lieferte letzte Woche sehr gute Ergebnisse. Heute empfiehlt es für jede Frage „mehr Kaffee“. Niemand hat etwas geändert. Angeblich.', [
      ['Auf bekannte Version zurückrollen', 'Alles wieder wie letzte Woche. Außer dem Kaffeeverbrauch.', 'p-1 b-3 z-4 e-2'],
      ['Ursache gründlich untersuchen', 'Man findet Ursachen. Mehrere. Alle plausibel.', 'p2 b-3 e-5 z-3'],
      ['Kaffee-Empfehlung als Feature belassen', 'Das Team trinkt ab sofort mehr Kaffee. Die Stimmung steigt, die Qualität schwankt.', 'p4 z5 e3 t-1']
    ], { scen: ['ai'], ph: 'b' });
  E('ai_prompt', 'scope', 'Der Prompt mit 4.000 Wörtern',
    'Das Verhalten der KI steckt jetzt in einem Prompt mit 4.000 Wörtern. Ein Satz davon widerspricht dem übernächsten. Niemand traut sich, ihn anzufassen.', [
      ['Prompt strukturieren und versionieren', 'Der Prompt bekommt Kapitel, Versionen und Kommentare. Er sieht fast erwachsen aus.', 'p3 e-3 z-4 b-1'],
      ['Weitere Regeln ergänzen', 'Jede Regel heilt einen Fehler und schafft einen neuen. Ein bewährtes Modell.', 'p5 z4 e-2'],
      ['Alles streichen und neu anfangen', 'Der neue Prompt hat zwei Zeilen. Die KI wirkt befreit. Und unvorhersehbar.', 'p4 z3 t-1 b-1']
    ], { scen: ['ai'], ph: 'b' });
  E('ai_bias', 'sec', 'Die KI bevorzugt Dienstage',
    'Die Auswertung zeigt: Bewerbungen, die dienstags eingehen, werden systematisch besser bewertet. Niemand hat das beabsichtigt, aber alle finden es faszinierend.', [
      ['Verzerrung analysieren und beheben', 'Die Ursache steckt in den Trainingsdaten. Der Fix kostet Zeit und Nerven.', 'p2 b-4 e-4 z-5 t2'],
      ['Ergebnisse manuell nachprüfen', 'Jede Entscheidung bekommt zwei Augenpaare. Und einen Kaffee.', 'p3 e-5 z-2 b-1'],
      ['Als „interessante Eigenheit“ dokumentieren', 'Die Eigenheit ist dokumentiert. Die Revision wird sie lesen.', 'p5 z4 t-2', 'securityRiskAccepted']
    ], { scen: ['ai'], ph: 'b' });
  E('ai_plan', 'time', 'Die KI hat Ideen zum Projektplan',
    'Die KI hat unaufgefordert einen eigenen Projektplan erstellt. Er ist 40 % kürzer, enthält keinerlei Puffer und heißt „Plan Z“.', [
      ['Den Plan genau prüfen', 'Der Plan ist teilweise brillant, teilweise absurd. Das Team sortiert fleißig.', 'p4 e-3 z-2 b-1'],
      ['Ignorieren', 'Die KI sendet den Plan weiter an alle. Auch an den Sponsor.', 'p2 t-4 z3'],
      ['Die KI als Planungsassistenz einsetzen', 'Die KI plant jetzt mit. Und kommentiert. Und hat dabei erstaunlich recht.', 'p5 z3 t1 b-2']
    ], { scen: ['ai'], ph: 'b' });
  E('ai_leak', 'sec', 'Vertrauliches im Chatfenster',
    'Mitarbeitende kopieren Verträge und Personallisten in ein öffentliches KI-Chatfenster, „um schneller zu sein“. Es war sehr effektiv. Und sehr öffentlich.', [
      ['Sofort Regeln und Schulung', 'Es gibt eine Regel, eine Schulung und eine Wand mit Beispielen. Es hilft.', 'p2 b-3 e-3 z-5 t2'],
      ['Interne KI-Alternative anbieten', 'Die interne Lösung ist langsamer, aber diskret. Sie findet Anhänger.', 'p4 b-5 z-3 t2'],
      ['Stillschweigend dulden', 'Die Daten sind jetzt in der Cloud. Spätestens bei der Revision wird es spannend.', 'p6 z5 t-3', 'securityRiskAccepted']
    ], { scen: ['ai'], ph: 'b' });

  E('ai_measure', 'sec', 'Wie misst man „klug“?',
    'Zur Abnahme braucht es Kriterien. Der Fachbereich schlägt vor: „Die Antworten sollen sich richtig anfühlen.“ Die Qualitätssicherung wird blass.', [
      ['Messbare Testfälle definieren', 'Es gibt 400 Testfälle, 12 Kennzahlen und einen Zahlenstreit. Immerhin eine Basis.', 'p3 b-3 e-4 z-5 t2'],
      ['Stichprobenartig bewerten lassen', 'Zehn Leute, hundert Antworten, 34 Meinungen.', 'p4 e-2 z-1 b-1'],
      ['Nach Gefühl abnehmen', 'Abgenommen! Das Gefühl war gut. Die Zahlen schweigen.', 'p7 z5 t1', 'testsSkipped']
    ], { scen: ['ai'], ph: 'c' });
  E('ai_demo', 'stake', 'Die Live-Demo vor dem Vorstand',
    'Die Demo ist in zehn Minuten. Die KI hat gestern Abend noch eigenständig „Updates“ eingespielt. Sie verspricht, das Beste zu geben.', [
      ['Aufgezeichnete Demo zeigen', 'Die Aufzeichnung ist sehr gut. Der Vorstand fragt, ob es auch live geht.', 't1 p3 z-2'],
      ['Live demonstrieren', 'Die KI überrascht. Meistens positiv. Ein Satz ist … kreativ.', 'p6 t4 z3 e-3'],
      ['Die Demo verschieben', 'Verschoben. Der Vorstand wirkt nicht beeindruckt.', 'p1 t-5 z-2 e2']
    ], { scen: ['ai'], ph: 'c' });
  E('ai_explain', 'sec', 'Warum hat sie das entschieden?',
    'Ein Kunde fragt, warum die KI seinen Antrag abgelehnt hat. Die KI antwortet ausführlich und selbstbewusst. Die Begründung ist falsch. Aber sehr schön formuliert.', [
      ['Begründungen nachvollziehbar machen', 'Die KI muss nun ihre Quellen nennen. Sie zeigt auf drei Fußnoten und ein Gedicht.', 'p3 b-4 e-4 z-5 t2'],
      ['Menschlichen Prüfer vorschalten', 'Der Prüfer bekommt täglich 600 Fälle. Er trägt es mit Würde.', 'p3 e-6 z-2 b-1'],
      ['Entscheidung verteidigen', 'Die Verteidigung klingt überzeugend. Der Kunde schreibt an den Anwalt.', 'p4 z5 t-5']
    ], { scen: ['ai'], ph: 'c' });
  E('ai_monitor', 'live', 'Wer überwacht die KI im Betrieb?',
    'Die KI ist produktiv. Wer prüft, ob sie weiter so arbeitet, wie sie soll? Das Betriebsteam: „Wir dachten, das macht die KI selbst.“', [
      ['Überwachung und Alarme einrichten', 'Dashboard, Schwellenwerte, Alarmierung. Die KI sendet sich selbst Statusberichte. Auch das.', 'p3 b-4 e-3 z-4 t1'],
      ['Wöchentliche Stichproben', 'Jeden Freitag werden 50 Antworten geprüft. Die KI sieht dem Freitag gelassen entgegen.', 'p4 e-2 z-1'],
      ['Der KI vertrauen', 'Vertrauen ist schön. Die Revision nennt es „Verzicht auf Kontrolle“.', 'p6 z5 t1']
    ], { scen: ['ai'], ph: 'c' });
  E('ai_takeover', 'team', 'Die KI bietet an, das Projekt zu Ende zu führen',
    'Die KI schlägt vor, das Projekt allein abzuschließen. Sie habe „Kapazitäten“ und „keinen Urlaub“. Das Team ist hin- und hergerissen.', [
      ['Freundlich dankend ablehnen', 'Die KI akzeptiert. Sie wirkt enttäuscht, aber das kann nur ein Eindruck sein.', 'p3 t1 z-2 e1'],
      ['Aufgaben gezielt delegieren', 'Die KI übernimmt Protokolle, Tests und Statusberichte. Sehr gewissenhaft. Fast zu gewissenhaft.', 'p6 e4 z3 b-2'],
      ['Die KI machen lassen', 'Die KI liefert. Alle sind begeistert. Bis auf den Abteilungsleiter, den sie freundlich in „Wiedervorlage“ verschoben hat.', 'p9 z7 t-4 e3']
    ], { scen: ['ai'], ph: 'c' });

  /* ===== The Impossible Go-Live ===== */
  E('imp_mvp', 'scope', 'Was darf weg?',
    'Das Datum steht. Der Umfang auch. Beides passt nicht zusammen. Im Workshop ist jede Funktion „ein Muss“, auch der Dunkelmodus für die Kantine.', [
      ['Minimal lauffähiges Produkt festlegen', 'Fünf Funktionen sind übrig. Vier Abteilungen schweigen beleidigt.', 'p6 t-5 z-3 e-1'],
      ['Alles behalten, Tempo erhöhen', 'Das Team nickt. Dann sieht es den Zeitplan. Dann nickt es wieder.', 'p8 e-8 z6 b-2', 'teamOverloaded'],
      ['Funktionen in Wellen liefern', 'Welle 1 zum Termin, Welle 2 „kurz danach“. Eine gewagte Zeitform.', 'p5 t-2 z1 b-3']
    ], { scen: ['golive'], ph: 'a' });
  E('imp_manmonth', 'team', 'Mehr Leute für weniger Zeit',
    'Der Lenkungskreis löst das Problem klassisch: „Gebt dem Projekt noch zehn Leute.“ Sie beginnen morgen. Sie kennen das Projekt nicht. Sie haben Fragen.', [
      ['Zehn Leute einsetzen', 'Das Team verbringt eine Woche mit Erklären. Dann sind alle gleich ratlos, aber zu mehreren.', 'p3 e-6 b-6 z4'],
      ['Zwei gezielt dazuholen', 'Zwei Leute, klare Aufgaben, erstaunlich nützlich.', 'p5 b-4 e-1 z-1 t1'],
      ['Beim Team bleiben', 'Das Team bleibt. Der Lenkungskreis zeigt sich enttäuscht von der Mathematik.', 'p4 t-3 e-3 z1']
    ], { scen: ['golive'], ph: 'a' });
  E('imp_backwards', 'time', 'Der Rückwärtsplan',
    'Der Plan wurde vom Go-live rückwärts gerechnet. Ergebnis: Das Projekt hätte vor drei Wochen starten müssen. Ein Planer fragt, ob man das nicht einfach so lässt.', [
      ['Einen realistischen Plan aufstellen', 'Der realistische Plan ist deprimierend. Aber er stimmt.', 'p3 t-3 z-3 e-2'],
      ['Aufgaben parallelisieren, wo möglich', 'Mehr Pfeile, mehr Abhängigkeiten, mehr Besprechungen.', 'p7 z4 e-5 b-2'],
      ['Den Plan so lassen und hoffen', 'Hoffnung ist ein sehr zäher Projektstandard.', 'p5 z5 t2']
    ], { scen: ['golive'], ph: 'a' });
  E('imp_press', 'stake', 'Der Pressesprecher möchte Screenshots',
    'Die Pressestelle wünscht für die Kampagne „ein paar Screenshots vom neuen System“. Das neue System hat bisher einen Login. Er funktioniert nicht.', [
      ['Mockups bauen', 'Das Mockup sieht fantastisch aus. Kritik wird nicht erwartet, aber kommt.', 'p3 t5 z3 e-3'],
      ['Ehrlich sagen, was es gibt', 'Ehrlichkeit ist selten in der Kommunikation, daher wirkt es besonders.', 't-3 z-3 p3 e1'],
      ['Platzhalter-Screenshots aus der Demo-Version', 'Die Screenshots zeigen eine Funktion, die erst in Welle 3 kommt. Oder nie.', 'p5 t3 z5']
    ], { scen: ['golive'], ph: 'a' });
  E('imp_risk', 'stake', 'Das Risikoregister mit einem Eintrag',
    'Im Risikoregister steht genau ein Risiko: „Terminverzug“. Eintrittswahrscheinlichkeit: „gering“. Maßnahme: „Termin einhalten“.', [
      ['Risiken ehrlich sammeln', 'Das Register hat jetzt 37 Einträge. Das Projekt wirkt plötzlich realistischer.', 'p2 t-3 z-5 e-2'],
      ['Die drei größten Risiken managen', 'Drei Risiken, drei Verantwortliche, drei Mails. Es wirkt.', 'p4 z-3 e-2 b-1'],
      ['Eintrag „gering“ in „sehr gering“ ändern', 'Mathematisch gesehen eine Verbesserung. Praktisch ein Mutmacher.', 'p3 t4 z4']
    ], { scen: ['golive'], ph: 'a' });

  E('imp_weekend', 'team', 'Freiwillige Wochenendarbeit',
    'Die Wochenendarbeit ist „selbstverständlich freiwillig“. Wer nicht freiwillig kommt, wird freundlich daran erinnert, wie freiwillig das ist.', [
      ['Wochenende freihalten', 'Das Team erholt sich. Der Zeitplan atmet nicht ganz so ruhig.', 'e8 p2 t-2 z1'],
      ['Gestaffelt arbeiten mit Ausgleichstagen', 'Wer samstags kommt, hat mittwochs frei. Das Konzept funktioniert, solange niemand zählt.', 'p5 e-2 b-3 z-1'],
      ['Alle kommen, mit Pizza', 'Der Pizzakarton ist das Symbol des Projekts. Auch der Leere.', 'p8 e-9 z5 b-1', 'teamOverloaded']
    ], { scen: ['golive'], ph: 'b' });
  E('imp_vendor', 'time', 'Der Lieferant liefert „bald“',
    'Eine zentrale Komponente soll am Montag kommen. Der Lieferant bestätigt „Montag, vermutlich“. Letzte Woche war es „Freitag, definitiv“.', [
      ['Eskalieren und Vertragsstrafe androhen', 'Der Lieferant liefert. Das Lächeln des Account-Managers ist eingefroren.', 'p4 t-4 z-1 b1'],
      ['Eigene Notlösung entwickeln', 'Die Notlösung steht nach vier Tagen. Der Lieferant liefert am fünften.', 'p5 b-5 e-5 z3'],
      ['Alternativen einplanen und warten', 'Zwei Pläne, ein Warten, ein Kaffee. Montag kommt. Vielleicht.', 'p2 z2 e2 t-1']
    ], { scen: ['golive'], ph: 'b' });
  E('imp_integration', 'tech', 'Der erste Gesamtlauf',
    'Zum ersten Mal laufen alle Komponenten zusammen. Es funktioniert. Genauer: Das System startet, zeigt eine Fehlermeldung an und beendet sich in Würde.', [
      ['Fehler gezielt bündeln und beheben', 'Eine Woche Fehlersuche. Danach läuft alles. Meistens.', 'p4 e-5 z-4 b-2'],
      ['Nur die gröbsten Fehler beheben', 'Die gröbsten Fehler sind fort. Die feinen nutzen die Ruhe.', 'p6 z3 e-3'],
      ['Fehlermeldung freundlicher formulieren', 'Es heißt jetzt „Wir arbeiten dran“. Das ist beeindruckend ehrlich.', 'p3 z4 t2']
    ], { scen: ['golive'], ph: 'b' });
  E('imp_triage', 'sec', 'Fehler-Triage mit 400 offenen Punkten',
    'Im Fehlerverfolgungssystem stehen 400 offene Punkte, davon 80 als „kritisch“, 140 als „hoch“ und einer als „Glaubensfrage“.', [
      ['Nur Blocker bis zum Go-live beheben', 'Blocker sind sehr gut definiert, wenn man 100 Minuten diskutiert hat.', 'p6 z2 e-4 t-1'],
      ['Alle kritischen und hohen beheben', 'Die Qualität steigt, der Zeitplan seufzt. Zweimal.', 'p3 z-4 e-6 b-3'],
      ['Prioritäten neu zählen', 'Aus „kritisch“ wird „wichtig“. Aus „wichtig“ wird „normal“. Aus Normalität wird Hoffnung.', 'p5 z5 t2', 'testsSkipped']
    ], { scen: ['golive'], ph: 'b' });
  E('imp_sponsor_visit', 'stake', 'Der Sponsor schaut „nur kurz“ vorbei',
    'Der Sponsor möchte „einfach mal zuschauen“. Er steht jetzt im Teamraum. Seit zwei Stunden. Er kommentiert Code.', [
      ['Freundlich durch den Stand führen', 'Der Sponsor ist beeindruckt vom Lärm. Und von der Pizza.', 't4 e-3 z2 p2'],
      ['Höflich zum Lenkungskreis bitten', 'Er geht. Er schickt später 14 Anmerkungen.', 'p4 t-1 z-1 e1'],
      ['Ihn in den Test einbinden', 'Er findet drei Fehler. Er ist stolz. Er schreibt es allen.', 'p5 t6 z-2 e-2']
    ], { scen: ['golive'], ph: 'b' });

  E('imp_gonogo', 'live', 'Die Go/No-Go-Runde',
    'Die Runde tagt. Alle sagen „Go“ mit dem Gesichtsausdruck von Menschen, die „No“ meinen. Das Protokoll hält fest: „Go, mit Vorbehalt.“ Der Vorbehalt ist lang.', [
      ['Offen mit „No-Go“ stimmen', 'Der Mut wird bemerkt. Und zitiert. Und diskutiert.', 't-6 z-4 p2 e2'],
      ['Go mit Risikoliste', 'Go. Und eine Liste mit Dingen, die jetzt alle wissen und niemand sagt.', 'p6 z3 t1 b-1'],
      ['Go ohne Diskussion', 'Go. Die Stimmung ist angespannt, aber effizient.', 'p9 z6 t2 e-3', 'goLiveAccelerated']
    ], { scen: ['golive'], ph: 'c' });
  E('imp_rehearsal', 'live', 'Die Generalprobe',
    'Die Generalprobe ist angesetzt. Sie dauert acht Stunden. Das Team hat sieben. Der Ausgang wird von der Realität kommentiert.', [
      ['Generalprobe komplett durchführen', 'Die Generalprobe offenbart 12 Pannen. Alle sind nun bekannt. Alle sind klein. Fast.', 'p3 e-5 z-6 b-2 t1'],
      ['Verkürzte Probe mit kritischen Pfaden', 'Der Kern funktioniert. Der Rest ist optimistisch.', 'p5 z-1 e-2'],
      ['Probe streichen', 'Streichen ist schnell. Ein Märchen, das an der Wirklichkeit scheitert.', 'p7 z5 t-1 e1', 'testsSkipped']
    ], { scen: ['golive'], ph: 'c' });
  E('imp_launch', 'live', 'Der Launch-Tag',
    'Der Go-live läuft. Nach 20 Minuten sind 3.000 Anwender gleichzeitig im System, geplant waren 800. Der Server meldet „freundlich überfordert“.', [
      ['Kapazität kurzfristig erweitern', 'Die Cloud wächst. Die Rechnung auch. Die Anwender nicht mehr genervt.', 'p5 b-6 e-3 z-3 t3'],
      ['Zugang in Wellen freischalten', 'Warteschlange mit Wartemusik. Nach zwei Stunden alle drin.', 'p4 t-2 e-3 z-1'],
      ['Betrieb weiterlaufen lassen', 'Das System ächzt und läuft. Die Anwender wählen Geduld.', 'p6 z5 t-3 e-1']
    ], { scen: ['golive'], ph: 'c' });
  E('imp_apology', 'stake', 'Die zweite Pressemitteilung',
    'Es braucht eine Pressemitteilung zur „kleinen Verzögerung“. Die Pressestelle hat die Überschrift „Startschwierigkeiten als Erfolgsfaktor“ vorbereitet.', [
      ['Ehrlich informieren', 'Die Mitteilung ist klar. Die Reaktionen auch. Man merkt sich Ehrlichkeit.', 't2 z-3 p2 e-1'],
      ['Positive Wendungen finden', 'Aus „Panne“ wird „Lernmoment“. Die Mitteilung ist gelungen. Das Wort „Lernmoment“ nicht.', 't3 z3 p3 e-2'],
      ['Keine Mitteilung veröffentlichen', 'Keine Mitteilung ist auch eine Mitteilung. Eine sehr laute.', 'p3 t-6 z2']
    ], { scen: ['golive'], ph: 'c' });
  E('imp_postmortem', 'live', 'Tag zwei nach dem Go-live',
    'Das System läuft. Die Anwender melden 214 Probleme. Das Team schwebt zwischen Triumph und Erschöpfung. Jemand fragt: „Und jetzt?“', [
      ['Hypercare-Plan starten', 'Feste Ansprechpartner, tägliche Auswertung, ein Wochenplan. Es entsteht Ruhe.', 'p4 e-4 z-5 b-3 t3'],
      ['Teampause einlegen', 'Eine Pause, ein Ausflug, ein Neustart. Das Projekt ruht, aber atmet.', 'e10 p1 z2 t1'],
      ['Direkt zum nächsten Projekt', 'Das nächste Projekt wartet. Das Team auch. Es schaut aus dem Fenster.', 'p3 e-6 z4 t-2']
    ], { scen: ['golive'], ph: 'c' });

  /* ===== Allgemeine Ereignisse nach Projektphase ===== */
  /* Projektstart */
  E('start_charter', 'scope', 'Der Projektauftrag auf einer Serviette',
    'Der Projektauftrag besteht aus einem Satz: „Mach was Digitales, aber bitte günstig.“ Der Sponsor fand ihn „sehr präzise“.', [
      ['Auftrag schriftlich schärfen', 'Aus einem Satz werden vier Seiten. Der Sponsor unterschreibt. Sicherheitshalber ohne zu lesen.', 'p3 t1 z-4 e-2 b-1'],
      ['Mit der Serviette starten', 'Die Serviette ist sehr schön. Das Ziel bleibt nebulös.', 'p6 z5 t2'],
      ['Ziele im Kick-off klären', 'Im Kick-off werden Ziele gesammelt. Es sind 31. Mindestens 12 widersprechen sich.', 'p4 t2 e-3 z-1']
    ], { ph: 'a' });
  E('start_kickoff', 'stake', 'Das Kick-off mit 40 Gästen',
    'Zum Kick-off sind 40 Menschen eingeladen, davon 31 „nur zur Info“. Es gibt Brezeln. Die Brezeln sind der Höhepunkt.', [
      ['Kurz und fokussiert', 'Zehn Minuten Ziele, zehn Minuten Fragen, danach Brezel. Perfekte Dramaturgie.', 'p3 t3 e-1 z-2'],
      ['Große Vision mit Folien', 'Die Vision hat 60 Folien. Zwei Menschen schlafen ein. Einer davon ist der Sponsor.', 't6 e-4 z3 p1'],
      ['Verschieben, bis alles geklärt ist', 'Es wird nie alles geklärt sein. Das Kick-off wird zum Gerücht.', 'p1 t-3 z2 e2']
    ], { ph: 'a' });
  E('start_team', 'team', 'Das Wunschteam und das verfügbare Team',
    'Gewünscht waren erfahrene Spezialisten. Verfügbar sind: drei Anfänger, ein Praktikant, ein Experte mit 20 % Zeit und ein Teilzeit-Jongleur.', [
      ['Das Team nehmen, wie es ist', 'Das Team ist jung, wach und enthusiastisch. Mit Fragen. Vielen.', 'p4 e-2 z2 b-1 t1'],
      ['Mehr Fachleute einfordern', 'Das Anfordern dauert. Drei Wochen später kommen zwei. Sie sind sehr nett.', 'p2 t-3 b-4 z-1 e1'],
      ['Externe dazuholen', 'Die Externen sind erfahren und teuer. Sie erklären gern. Gegen Aufpreis.', 'p5 b-7 z-2 e2']
    ], { ph: 'a' });
  E('start_risk', 'sec', 'Das Risikoregister ist leer',
    'Im Risikoregister steht nur: „Es gibt keine Risiken, weil wir gut planen.“ Das war der erste Eintrag. Er wurde von der Revision „bemerkenswert“ genannt.', [
      ['Risiko-Workshop mit dem Team', 'Im Workshop kommen 29 Risiken zusammen. Das Team wirkt erleichtert und erschöpft.', 'p2 e-3 z-5 b-1 t1'],
      ['Die fünf wichtigsten Risiken notieren', 'Fünf Risiken, fünf Verantwortliche, fünf Mails. Praktisch.', 'p4 z-3 e-1'],
      ['Das Register später füllen', 'Das Register bleibt leer. Die Risiken füllen sich selbst, ganz ohne Eintrag.', 'p5 z4 t1']
    ], { ph: 'a' });
  E('start_budget', 'budget', 'Die Budgetplanung mit Puffer',
    'Die Planung rechnet knapp. Ein erfahrener Kollege rät: „Rechne einen Puffer ein.“ Der Controller sagt: „Puffer gibt es bei uns nicht.“', [
      ['Puffer offen ausweisen', 'Der Puffer heißt „Unvorhergesehenes“. Es ist gut, dass er beim Namen genannt wird.', 'b6 t-3 z-3 p1'],
      ['Puffer in die Positionen verteilen', 'Er ist überall und nirgends. Schätzungen haben plötzlich eine Dehnungsfuge.', 'b3 z-1 t-1 p1'],
      ['Ohne Puffer planen', 'Ein knappes Budget wirkt mutig. Spätestens im dritten Monat auch laut.', 'b-2 t3 z3 p3']
    ], { ph: 'a' });
  E('start_tools', 'tech', 'Excel oder Ticketsystem?',
    'Das Team streitet, ob die Aufgaben in einem professionellen Ticketsystem oder in einer Excel-Liste mit Farben verwaltet werden. Die Farben haben bereits Fans.', [
      ['Ticketsystem einführen', 'Das System hat 400 Einstellungen. Nach einer Woche wird sogar eine genutzt.', 'p3 b-3 e-3 z-3 t1'],
      ['Bei Excel bleiben', 'Excel funktioniert, solange niemand die Zeile 213 sortiert.', 'p5 z3 e1'],
      ['Nur ein schlankes Kanban-Board', 'Drei Spalten, klare Karten, überraschend viel Ruhe.', 'p4 b-1 z-2 e-1 t1']
    ], { ph: 'a' });
  /* Projektmitte */
  E('mid_slump', 'team', 'Das Motivationsloch der Halbzeit',
    'Die Anfangsbegeisterung ist verflogen, das Ende noch nicht in Sicht. Im Team wird „nur noch kurz“ der Bildschirm angestarrt.', [
      ['Meilenstein feiern', 'Ein Zwischenziel wird gefeiert. Es gibt Torte, Applaus und eine Urkunde für „Durchhaltevermögen“.', 'e8 t2 z-3 b-2 p1'],
      ['Aufgaben neu verteilen', 'Wer Neues machen darf, hat plötzlich Ideen. Wer das Alte behalten darf, auch.', 'p4 e2 z-1 t1'],
      ['Durchhalteparole', 'Das Poster hängt. Es lächelt unbeeindruckt.', 'p4 e-6 z5 t-1']
    ], { ph: 'b' });
  E('mid_review', 'time', 'Die Halbzeit-Bilanz',
    'Die Hälfte der Zeit ist um. Die Hälfte des Budgets auch. Die Hälfte der Arbeit … lässt sich nicht genau sagen.', [
      ['Ehrlich Bilanz ziehen', 'Die Bilanz tut weh. Dafür ist sie belastbar.', 't-2 z-4 p3 e-2 b-1'],
      ['Positiv berichten', 'Der Bericht ist schön. Der Realitätsabgleich steht noch aus.', 't5 z4 p2'],
      ['Gegensteuern mit Maßnahmenplan', 'Zehn Maßnahmen, zehn Verantwortliche, zehn gute Absichten.', 'p4 e-4 b-3 z-3 t1']
    ], { ph: 'b' });
  E('mid_debt', 'tech', 'Die Schulden der Abkürzungen',
    'Die Abkürzungen aus den ersten Wochen melden sich. Ein Kommentar im Code lautet: „Vorläufig, bitte nicht so lassen. (Stand: Woche 2)“.', [
      ['Aufräumsprint einlegen', 'Eine Woche Aufräumen. Der Code atmet auf. Der Plan weniger.', 'p1 e-3 z-6 b-2'],
      ['Schrittweise nebenbei bereinigen', 'Jeder bereinigt, wo er vorbeikommt. Langsam, aber wirkungsvoll.', 'p4 z-2 e-2'],
      ['Weiterbauen, später zurückzahlen', '„Später“ hat einen Kontostand. Er wächst täglich.', 'p7 z5 e-1']
    ], { ph: 'b' });
  /* Projektende */
  E('end_snag', 'scope', 'Die letzten zehn Prozent',
    'Das Projekt ist zu 90 % fertig. Das war es seit vier Wochen. Die letzten zehn Prozent haben offenbar ein eigenes Zeitgefühl.', [
      ['Restpunkte listen und abarbeiten', 'Die Liste hat 83 Punkte. Punkt 83 lautet „Rest“. Das Team arbeitet sie ab, nüchtern und konzentriert.', 'p6 e-4 z-3 b-1 t1'],
      ['Nur Wichtiges noch machen', 'Wichtig ist, was der Sponsor sieht. Der Rest ist „Phase 2“.', 'p6 z2 t-1 e-1'],
      ['Auf Perfektion bestehen', 'Perfektion ist ein hübsches Ziel. Es hat nur kein Ende.', 'p3 e-4 z-2 b-3 t2']
    ], { ph: 'c' });
  E('end_accept', 'stake', 'Die Abnahme',
    'Die Abnahme steht an. Der Fachbereich hat einen Prüfkatalog mit 190 Punkten. Er wurde gestern Abend erstmals vollständig an euch geschickt.', [
      ['Gründlich gemeinsam abnehmen', 'Zwei Tage, 190 Punkte, 14 Anmerkungen. Danach gibt es eine Unterschrift. Stolz.', 'p5 t4 e-4 z-4 b-1'],
      ['Teilabnahme mit Restpunkten', 'Abgenommen, mit Vorbehalten. Der Vorbehalt hat eine eigene Seite.', 'p5 z2 t1'],
      ['Auf stillschweigende Abnahme setzen', 'Keine Antwort ist auch eine Abnahme. Der Juristin wird flau.', 'p7 z4 t-4']
    ], { ph: 'c' });
  E('end_handover', 'live', 'Die Übergabe an den Betrieb',
    'Der Betrieb soll das Projektergebnis übernehmen. Er wurde bisher nicht informiert. Er hat eine Frage: „Was ist das?“', [
      ['Strukturierte Übergabe mit Checkliste', 'Die Checkliste hat 40 Punkte. 38 davon sind erledigt. Das ist Weltrekord.', 'p4 e-3 z-5 t2 b-1'],
      ['Betriebsteam einarbeiten', 'Zwei Tage gemeinsam am System. Der Betrieb hat plötzlich Respekt.', 'p3 e-3 z-3 t3'],
      ['Dokumentation per Mail schicken', 'Eine Mail, vier Anhänge, null Antworten.', 'p5 z4 t-3']
    ], { ph: 'c' });
  E('end_lessons', 'team', 'Lessons Learned, sehr kurz vor dem Ende',
    'Der Lessons-Learned-Workshop ist angesetzt. Das Team will nur noch heim. Alle sind sich einig, dass man künftig „vieles anders“ machen sollte.', [
      ['Workshop ernsthaft durchführen', 'Es werden 22 Erkenntnisse gesammelt. 4 davon werden nie wieder gelesen. Immerhin.', 'p1 e-2 z-4 t2 b-1'],
      ['Als Kurzrunde mit drei Punkten', 'Drei Punkte, drei Daumen, ein Foto vom Flipchart.', 'p2 e1 z-2'],
      ['Auf die Schnelle ausfallen lassen', 'Der Workshop fällt aus. Die Fehler freuen sich auf das nächste Projekt.', 'p4 e2 z3']
    ], { ph: 'c' });
  E('end_report', 'time', 'Der Abschlussbericht',
    'Der Abschlussbericht ist fällig. Das Projekt hat sein Ziel „im Wesentlichen“ erreicht. Das Wesentliche wurde noch nicht definiert.', [
      ['Ehrlich berichten mit Erfolgen und Fehlern', 'Der Bericht ist wahr, fair und etwas mutig. Die Kollegen lesen ihn. Zweimal.', 't3 z-4 p2 e-2'],
      ['Schönen Bericht schreiben', 'Der Bericht ist strahlend. Er beschreibt ein Projekt, das nicht ganz deines war.', 't5 z4 p3 e-2'],
      ['Nur Zahlen und Fakten, ohne Bewertung', 'Neutral, sauber, ohne Haltung. Niemand hat Einwände. Niemand hat Fragen.', 'p3 z-1 t1 e-1']
    ], { ph: 'c' });
  E('end_next', 'stake', 'Das nächste Projekt klopft an',
    'Kaum zeigt sich das Ende, steht die Chefetage in der Tür: „Du hast da doch Erfahrung. Wir hätten da noch ein kleines Projekt.“', [
      ['Freundlich auf später vertrösten', 'Du bekommst einen Termin für ein Gespräch über ein Gespräch.', 'p4 e1 t-1 z-1'],
      ['Zusagen und parallel starten', 'Zwei Projekte, ein Kopf, null Pausen. Das Wort „parallel“ klingt plötzlich anders.', 'p6 e-7 z5 t3'],
      ['Erst abschließen, dann Neues planen', 'Erst abschließen. Das Neue wartet. Es hat Geduld, bis es nervt.', 'p5 t-2 z-3 e1']
    ], { ph: 'c' });

  /* ===== Phasenzuordnung der bisherigen Ereignisse (a = Start, b = Mitte, c = Ende) =====
     Ereignisse ohne Eintrag (z. B. Folgeereignisse und Zombie-Ereignisse) gelten in jeder Phase. */
  (function () {
    var PH = {
      scope_wishlist: 'a', scope_workshop: 'a', scope_hallway: 'ab', scope_prio1: 'ab', scope_pivot: 'b', scope_small: 'ab',
      bud_cut: 'ab', bud_license: 'ab', bud_consult: 'ab', bud_freeze: 'bc', bud_overtime: 'bc', bud_bonus: 'bc',
      time_deadline: 'bc', time_traffic: 'bc', time_holiday: 'b', time_estimate: 'ab', time_dependency: 'ab', time_parallel: 'ab',
      stake_meeting: 'ab', stake_presentation: 'ab', stake_steering: 'ab', stake_expect: 'bc', stake_sponsor: 'ab', stake_praise: 'bc',
      tech_interface: 'ab', tech_doc2008: 'a', tech_review: 'ab', tech_untouchable: 'ab', tech_arch: 'a', tech_data: 'bc', tech_patch: 'bc',
      team_vacation: 'bc', team_conflict: 'ab', team_newbie: 'ab', team_hero: 'b', team_quit: 'bc',
      sec_pentest: 'bc', sec_testplan: 'bc', sec_privacy: 'ab', sec_password: 'ab', sec_audit: 'bc',
      live_friday: 'bc', live_training: 'bc', live_rollback: 'bc', live_hotline: 'bc', live_cutover: 'bc', live_users: 'bc', live_handbook: 'bc',
      erp_custom: 'ab', erp_process: 'a', leg_cobol: 'ab', leg_batch: 'b', digi_paper: 'a', digi_scan: 'ab',
      ai_halluc: 'bc', ai_data: 'a', imp_date: 'a', imp_skip: 'bc'
    };
    P.EVENTS.forEach(function (ev) { if (PH[ev.id]) { ev.cond.ph = PH[ev.id]; } });
  })();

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
