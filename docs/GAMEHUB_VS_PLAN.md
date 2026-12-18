# GameHub – Plan: Erzähler ohne Stimmenzahl, Pantomime und „VS“

Stand: 2026-12-18. Reiner Planungsentwurf, nichts davon ist umgesetzt. Alle Zahlen sind Startwerte, die vor dem Bauen in einer Simulation geprüft werden. Aufgaben-IDs werden erst nach deiner Freigabe in `GAMEHUB_STATUS.json` angelegt.

## 1. Werwolf: Erfahrener Erzähler ohne Stimmenzahl

**Heute:** In der Abstimmung trägt der Erzähler je Kandidat die Stimmenzahl ein, und `countVotes` prüft sie streng (Summe, Bürgermeister mit Doppelstimme, kein Selbstvotum). Das ist für Anfänger richtig, für Erfahrene Schreibarbeit.

**Neu (nur Stufe „Erfahren“):**

- Ein Kandidat: zwei große Knöpfe „Ja, scheidet aus“ und „Nein, bleibt“, dazu „Gleichstand, nochmal“.
- Mehrere Kandidaten: ein Tipp auf den Namen, der gewonnen hat, dazu „Gleichstand“. Bei Gleichstand gilt die vorhandene Regel (Stichwahl beziehungsweise niemand).
- Stufe „Anfänger“ bleibt unverändert, damit die Stimmen weiter geprüft werden.

**Umsetzung:** neues Ereignis `voteOutcome` (Sieger, Ablehnung oder Gleichstand) neben `voteCount`. Die Spielregeln danach (Ausscheiden, Amulett, Jäger, Verliebte) laufen unverändert weiter, weil sie nur das Ergebnis brauchen. Der Spielverlauf vermerkt „ohne Stimmenzahl“. Die Zahlenprüfung entfällt dort bewusst: Wer sie nicht eingibt, kann sie auch nicht falsch eingeben.

**Aufwand:** klein bis mittel (Logik, Erzählerführung, Texte de/en, Tests, Simulation darf `voteOutcome` nutzen).

**Frage:** Soll der Bürgermeister-Gleichstand weiter erst eine Stimmenzahl verlangen? Vorschlag: nein, der Erzähler wählt einfach den Sieger.

## 2. Tabu: Pantomime

**Idee:** Gleiches Spielprinzip wie Tabu, aber die erklärende Person darf **nicht sprechen und keine Laute machen**; sie stellt den Begriff dar. Es gibt keine verbotenen Wörter.

**Zwei Wege, Empfehlung A:**

- **A (empfohlen): Einstellung „Erklärart“ in Tabu** mit „Sprechen (Tabu)“ und „Pantomime“. Alle Modi (Klassisch, Auf Zeit, Gegen die Zeit) und Stechen funktionieren sofort, Teams, Punkte, Korrektur und Karten sind schon da. Die Karte zeigt nur den Begriff, ohne verbotene Wörter.
- B: eigenes Spiel „Pantomime“ im Katalog. Mehr Aufwand, weil Teamlogik und Modi doppelt gebaut würden.

**Karten:** Alle vorhandenen Begriffe lassen sich darstellen (Schwierigkeit bleibt). Dazu ein eigener Pantomime-Pool: Tätigkeiten („Zähne putzen“), Berufe, Tiere, Filmszenen, Emotionen, Sportarten. Nicht darstellbare Begriffe (zum Beispiel „Zufall“) werden im Pantomime-Pool markiert und übersprungen. Zweisprachig, mit demselben Prüfwerkzeug für den Pool wie bei Tabu.

**Regeln auf der Karte:** kurzer Hinweis „Nicht sprechen“, dazu optional „Zeigen auf Gegenstände erlaubt: ja/nein“ als Einstellung.

**Für VS:** Pantomime muss als einzelne Runde eines Teams spielbar sein (Abschnitt 3.4).

## 3. VS – Teams gegen Teams mit vielen Minispielen

### 3.1 Grundidee

Zwei bis sechs Teams (auch Duos) spielen eine Folge kurzer Minispiele gegeneinander. Ein Spielplan wählt die Minispiele (zufällig oder nach Auswahl), der Rahmen führt Konto beziehungsweise Punkte, zeigt Zwischenstände und endet mit einem Finale. Ein Spiel dauert etwa 30 bis 45 Minuten bei sechs bis acht Minispielen. Alles läuft lokal an einem Gerät, später kann das LAN-Spiel dazukommen.

### 3.2 Punktesystem – drei Bausteine

Ich schlage **ein** System mit zwei Schaltern vor, damit man kurz („nur Punkte“) oder mit der Show-Idee („Konto“) spielen kann.

**Baustein 1: Preisgeld je Minispiel (Konto)**

- Jedes Team startet mit **1.000 €** (frei erfundene Spielwährung).
- Jedes Minispiel hat einen **Topf**: 500 € in den ersten Spielen, dann steigend (Spiel 3 und 4: 750 €, ab Spiel 5: 1.000 €, Finale ausgenommen). So bleibt es spannend, weil spätere Spiele mehr wert sind (wie bei „Schlag den Raab“).
- Der Topf wird nach Abschneiden verteilt: bei Sieg-gegen-Niederlage 100 % an den Sieger, bei Punktspielen nach Anteil der erzielten Punkte, bei Gleichstand geteilt.

**Baustein 2: Einsatz vor dem Spiel (optional, einmal je Team und Runde)**

- Vor einem Minispiel darf jedes Team bis zu **30 % seines Kontos** auf den eigenen Sieg setzen. Gewinnt es, bekommt es den Einsatz zusätzlich aus der Bank; verliert es, ist der Einsatz weg. Die Bank ist unbegrenzt, das Spiel bleibt also nicht an die Summe der Mitspieler gebunden.
- Mindestens 0 €, kein Zwang. Ein Team mit weniger als 200 € darf ganz setzen („Notfall-Einsatz“), damit keiner aus dem Spiel fällt.
- **Joker:** je Team einmal „Doppelter Topf“ und einmal „Spiel wählen“. Das führende Team kann den Joker nicht gegen das letzte einsetzen (Aufholhilfe).

**Baustein 3: Finale (nach „Wer weiß denn sowas?“)**

- Vor dem Finale sehen alle Teams die Kontostände. Das Team mit dem geringsten Konto wählt aus zwei Kategorien.
- Jedes Team setzt geheim einen beliebigen Betrag bis zu seinem ganzen Konto. Dann kommt **eine** Finalfrage (Schätzfrage mit Antwort-Intervall, siehe 3.4 Nr. 6, oder eine Wissensfrage mit vier Antworten).
- Richtig: Einsatz wird verdoppelt (Konto = Konto + Einsatz). Falsch: Einsatz verloren. Bei einer Intervallfrage zählt der Treffer in der Mitte doppelt, am Rand einfach.
- **Es gewinnt das höchste Konto.** Ein Team mit mindestens der Hälfte des Führenden kann noch gewinnen, das hält die Spannung bis zum Schluss.

**Schalter „Nur Punkte“:** Spielt man ohne Geld, gibt es je Minispiel 1, 2, 3 … Punkte (steigend wie der Topf), das Finale zählt doppelt. Gleiche Reihenfolge, gleiche Logik, nur ohne Einsatz.

**Warum so:** Das Konto belohnt Sieger deutlich, der Einsatz erlaubt Risiko, der steigende Topf und das Finale sorgen dafür, dass kein Team uneinholbar wegläuft. Prüfen mit Simulation: Wie oft gewinnt der Führende nach der Hälfte? Zielwert etwa 55 bis 65 %.

### 3.3 Weitere Ideen aus Fernsehsendungen

| Sendung | Was wir übernehmen können |
| --- | --- |
| Schlag den Raab | Spiele werden mit jeder Runde mehr wert; erreicht ein Team eine Punktegrenze, endet das Spiel. |
| Wer weiß denn sowas? | Bluff und Bank: Ein Team darf vor der Antwort auf eine Wissensfrage ein „Ich weiß es“ oder „Ich bluffe“ ansagen; Einsatz auf das eigene Wissen. |
| Geh aufs Ganze | Risiko-Entscheidung: nehmen oder tauschen (Tür mit Gewinn, Tür mit Niete). Passt zu „Split or Steal“. |
| Familien-Duell | Umfrageantworten („die häufigste Antwort der Menge“); passt zu „Gleiches Wort“. |
| Wer wird Millionär | Stufenleiter und Joker; passt zum Finale. |
| 1, 2 oder 3 | Kleine Entscheidung durch Standort/Antwortfeld; als Quizspiel mit drei Antworten. |

### 3.4 Minispiele

Jedes Minispiel ist ein Baustein mit gleicher Schnittstelle: Teams rein, **Ergebnis je Team** raus (Sieger oder Punkte), dazu Regeltext und Dauer. Die vorhandenen Spiele werden nicht umgebaut, sondern über einen schmalen Adapter für eine Runde je Team genutzt.

1. **Gleiches Wort** – Kategorie wird angezeigt („Farbe“, „Tier mit F“, „Obst“), beide Personen eines Teams sagen auf „3, 2, 1“ gleichzeitig ein Wort. Gleich: 1 Punkt. Mehrere Runden, schwierigere Kategorien später. Die App bietet Kategorien, ein Knopf „gleich / nicht gleich“, und verhindert zu offensichtliche Kategorien durch eine Schwierigkeit.
2. **Split or Steal** – Jedes Team wählt geheim *Teilen* oder *Stehlen*. Beide teilen: Topf geteilt. Einer stiehlt: bekommt alles. Beide stehlen: beide nichts. Geheimwahl wie bei der Imposter-Abstimmung (Gerät reihum). Vor der Wahl 30 Sekunden Verhandeln erlaubt.
3. **Tabu** – Pro Team eine Runde (Standard 60 Sekunden), Punkte = richtige Karten. Aus dem Modus „Auf Zeit“ beziehungsweise „Klassisch“ abgeleitet.
4. **Wortbombe** – Alle Teams in einem Kreis; reihum nennt ein Team (die Teammitglieder wechseln sich ab) ein Wort zur Aufgabe. Das Team, bei dem die Bombe platzt, verliert die Runde. Dauer nach der Zahl der Teams eine bis drei Runden.
5. **Pantomime** – wie Abschnitt 2, eine Runde je Team, Punkte = erkannte Begriffe.
6. **Weitere Minispiele** (Vorschläge, Auswahl später):
   - **Schätzfrage über die Gruppe:** „Wie viele von uns haben schon einmal …?“ Die Antwort steht gar nicht im Spiel, sondern in der Gruppe, deshalb kann sie nie auswendig bekannt sein. Teams geben eine Zahl ab, die Gruppe zählt nach (Hand heben). Wer am nächsten liegt, gewinnt.
   - **Schätzfrage mit weltweit bekannter Größe**, aber mit **Zufallszahlen:** „Wie viele Tage sind es von heute bis zum 24. Dezember?“, „Wie viele Sekunden hat eine Woche?“. Antwort wird berechnet, nicht gespeichert, also keine Wiederholung der Antwort.
   - **Reihenfolge:** Vier Dinge nach Größe, Alter oder Geschwindigkeit ordnen (bekannt für jeden: Elefant, Katze, Maus, Giraffe).
   - **Wortkette gegen die Uhr:** Wort mit dem letzten Buchstaben des vorherigen, abwechselnd zwischen Teams.
   - **Zwei Wahrheiten, eine Lüge:** Ein Team erzählt über sich, das andere rät. Kein Wissen nötig, jedes Mal neu.
   - **Reaktion:** Beide Teams drücken so schnell wie möglich, wenn das Signal kommt; mit „Fehlstart“.
   - **Zeichnen und raten** auf Papier (Spiel läuft, App stoppt die Zeit und vergibt Punkte).
   - **Wissensfrage mit vier Antworten** aus einem Pool, den jeder kennt (Allgemeinwissen), mit Kategorie-Auswahl.

### 3.5 Technik und Umfang

- **Neues Spiel „VS“** im Katalog, eigener Branch `game/vs` (Regel „ein Branch je Spiel“), Business-Logik ohne Browser, Oberfläche nur mit `game-kit`-Bausteinen (Teamaufstellung, Ergebnisseite, Geheimwahl, Spielleiste, Regeln).
- **Business:** `vs/` mit Spielplan, Konto, Einsatz, Topf, Finale, Auswertung. Minispiel-Schnittstelle `Minigame` (Konfiguration, Zustand, Ereignisse, Ergebnis je Team). Zufall wird eingespeist (wie überall).
- **Adapter** für Tabu, Pantomime, Wortbombe: kleine Fabriken, die eine Runde je Team liefern; die bestehenden Zustandsmaschinen bleiben unverändert.
- **Texte:** alles in Deutsch und Englisch, Kartensprache getrennt von der Oberfläche. Kein Server, keine Kosten, Spiel bleibt ohne Internet spielbar.
- **Tests:** Punktesystem als reine Funktionen mit Randfällen (Gleichstand, Konto 0, Notfall-Einsatz), Simulation mit zufälligen Teams zur Balance, Oberflächentests, Übersetzungsprüfung. Zielwerte für Abdeckung wie in `AGENTS.md`.

### 3.6 Reihenfolge

1. **Vs-01 Entwurf prüfen:** Punktesystem als Zahlenmodell, Simulation, Zielwerte (kein Oberflächencode).
2. **Vs-02 Rahmen:** Teamaufstellung, Spielplan, Konto, Zwischenstände, Ergebnis; zwei einfache Minispiele (Gleiches Wort, Split or Steal).
3. **Vs-03 Bestehende Spiele als Minispiele:** Tabu, Wortbombe, Pantomime (nach Abschnitt 2).
4. **Vs-04 Einsatz, Joker, Finale.**
5. **Vs-05 Weitere Minispiele** nach deiner Auswahl.
6. **Vs-06 LAN-Modus** (später, gleiche Vorgaben wie bei Werwolf: Host-Gerät, keine Kosten).

Zuerst Abschnitte 1 und 2 (klein, bringen sofort Nutzen), VS danach in Etappen.

## 4. Offene Entscheidungen für dich

1. **Pantomime:** Weg A (Einstellung in Tabu) oder B (eigenes Spiel)? Empfehlung A.
2. **Punktesystem:** Konto mit Einsatz als Hauptmodus und „Nur Punkte“ als Schalter, so wie oben? Oder nur eines von beiden?
3. **Teams:** 2 bis 6 Teams, auch Duos mit festen Paaren, oder zuerst nur 2 bis 4?
4. **Auswahl der Minispiele:** zufällig mit Wiederholungssperre, vom führenden Team oder vom letzten Team gewählt (Aufholhilfe) oder vom Erzähler?
5. **Dauer:** Ziel 30 bis 45 Minuten, eine Runde kürzer wählbar?
6. **Finale:** Intervall-Schätzfrage (neu, Zufallsfragen ohne Auswendigwissen) oder Wissensfrage mit vier Antworten?
7. **Währung:** Euro-Beträge oder neutrale „Punkte-Münzen“?
8. **Minispiele für Nr. 6:** Welche der Vorschläge möchtest du zuerst?
