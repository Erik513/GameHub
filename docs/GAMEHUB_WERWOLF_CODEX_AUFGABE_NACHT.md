# Aufgabe für Codex: Nachtskript und Dokumentation des variablen Modus

## Angleichung an Stimmenzahlen und letzten Jägerschuss (We-03-71, 23.11.2026)

We-03-71 abgeschlossen: Forschungssimulation verwendet voteCount statt erzwungener Verurteilung bei einem Nominierten. Stimmengewichte und Ja/Nein-Mehrheit stimmen mit der Erzähleransicht überein; alte benannte Stimmen werden nach einer Stimmenzahl-Abstimmung nicht als aktuelle Abstimmende protokolliert. lastShot für den betrunkenen Jäger abgesichert. 84 gezielte Tests und 24 kurze Modellpartien bestanden; keine langen Balance-Läufe.

### Was sich geändert hat

- Die bereits von Claude umgesetzte Stimmenzahl-Logik in stateMachine.ts bleibt erhalten. Ein Nominierter: voteCount zählt Ja-Stimmen, Ausscheiden ab voteNeeded, Ablehnung führt zurück zu day. voteTotal ist dabei die maximal mögliche Ja-Stimmenzahl ohne Eigenstimme; der Nenner für voteNeeded umfasst alle berechtigten gewichteten Stimmen, einschließlich des Nominierten. Stummgeschaltete zählen nicht, ein aktiver Bürgermeister mit doppelter Stimme zählt zweifach. Bei zwei oder drei Nominierten gelten vollständige Stimmenzahlen, relative Mehrheit und die vorhandene Stichwahl.
- Neu in simulationVoting.ts: drawSimulationVoteCounts. Bei einem Nominierten werden Ja/Nein-Entscheidungen der übrigen Wähler simuliert und gewichtet aufsummiert. Bei mehreren Nominierten werden gültige Einzelentscheidungen samt Gewicht zu Stimmenzahlen zusammengefasst. balance.test.ts sendet jetzt voteCount. Die kurze Ablaufprüfung in simulation.test.ts prüft den Einzelkandidaten-Fall zusätzlich mit einer unabhängigen Mehrheits-/Grenzwertberechnung.
- eventChoices.ts bietet für einen Nominierten sowohl Ablehnung als auch Zustimmung per voteCount an. Unmögliche Schwellen über der maximalen Ja-Stimmenzahl werden nicht angeboten. Der bisherige vote-Pfad bleibt ausdrücklich als kompatibler benannter Prüfpfad unverändert; bei nur einem Nominierten unterscheidet er sich weiterhin von der neuen Ja/Nein-Regel. Er darf nicht mehr als Ersatz für die aktuelle Einzelkandidaten-Simulation benutzt werden.
- eventLog.ts sucht den letzten tatsächlichen Abstimmungsvorgang, unabhängig davon, ob er vote oder voteCount war. Bei voteCount bleiben die Namen der Abstimmenden unbekannt (actors: []). Zuvor konnte die Suche eine ältere vote-Abstimmung finden und deren Namen fälschlich übernehmen; die Regression mit benannter erster Runde und gezählter Stichwahl ist behoben.
- lastShot war bereits korrekt implementiert; der Selektor wurde nicht verändert. Ein zusätzlicher Test prüft den betrunkenen Jäger durch drunkHunter, Enthüllung, hunter und Abschluss des Schusses. Er bleibt aus alive entfernt, lastShot bleibt bis zur Entscheidung true und wird danach false. Keine Wiederbelebung und keine Änderung der Siegprüfung.

### Modellannahmen und Grenzen

Für einen einzelnen Nominierten verwendet das Zufallsmodell pro zulässigem Wähler eine faire Ja/Nein-Münze. In Hinweismodellen ist die Ja-Wahrscheinlichkeit Gewicht / (Gewicht + 1), mit Gewicht = 1 + nichtnegativem öffentlichem Verdacht. Die Eigenstimme wird nie zu Ja, die verbleibenden Stimmen werden mit dem vorhandenen Wählergewicht aufsummiert. Das ist eine offengelegte Forschungsheuristik, keine neue Spielregel oder gemessene menschliche Wahrscheinlichkeit. Bei mehreren Kandidaten bleiben die öffentlichen Gewichte aus We-03-70 erhalten. Alte Ergebnisarchive und Punktwerte wurden nicht neu kalibriert oder überschrieben.

### Gezielte Abnahme

84 gezielte Tests in sechs Dateien bestanden; zwei gezielte Modell-Kurzprüfungen mit 24 vollständigen Partien bestanden. Keine langen Simulationsläufe. simulationVoting.ts: 100 % Zeilen / 96,55 % Zweige. Typprüfung, ESLint, Format und Schichtprüfung erfolgreich. Geprüft: Einzelkandidaten-Zustimmung/Ablehnung, gewichtete Stimmen, stummer oder nominierter Bürgermeister, unbekannte Abstimmende nach früherem benanntem Voting und lastShot beim betrunkenen Jäger.

Betroffene Tests: voteCount.test.ts, lastShot.test.ts, simulationVoting.test.ts, advancedRoles.test.ts, narrator.test.ts und narratorGuide.test.ts. Die beiden Tests mit dem Namensanfang smoke-checks in balance.test.ts und simulation.test.ts wurden einzeln ausgewählt; die übrigen langen Tests blieben übersprungen. Vorherige separate Tabu-Formatierung und lokale Visual-Studio-Dateien bleiben unberührt. Umsetzung direkt im aktuellen Branch game/werewolf-ui unter C:/Users/Kosta/source/repos/GameHub.


## Nachprüfung des roten Rollentests (We-03-70, 23.11.2026)

advancedRoles.test.ts enthielt noch die alte Erwartung, dass die Alte Vettel mit silence:null freiwillig verzichten darf. Der gezielte ursprüngliche Prüflauf hatte diese Datei nicht erfasst. Die Erwartung wurde korrigiert: null wird bei vorhandenem Ziel abgewiesen, anschließend wird eine andere erlaubte Person stummgeschaltet. Alle 14 Tests dieser Datei bestehen wieder; Format und ESLint ebenfalls. Keine Produktionslogik geändert. Ergänzend zu den zuvor geprüften 104 Tests sind damit 14 weitere Tests nachgeprüft; die frühere Fehlermeldung ist behoben.


## Umgesetzte Ergänzungen für Codex und Claude (We-03-70, 23.11.2026)

We-03-70 abgeschlossen: Alte Vettel muss bei vorhandenem Ziel stummschalten; null nur noch als Notausgang ohne gültiges Ziel. Forschungsmodell auf 1–3 Nominierte, einzelne gewichtete Stimmzettel und Stichwahlen angepasst; Heilungsmodelle verwenden wolfTarget. 104 gezielte Tests und 24 kurze Modellpartien erfolgreich. Keine langen Balance-Läufe, keine UI- oder Kalibrierungsänderungen.

| Bereich | Aktueller Anschluss |
| --- | --- |
| Alte Vettel | stateMachine.ts weist silence mit target:null zurück, sobald ein gültiges lebendes Ziel existiert. Selbstwahl und Sperre der Vornacht bleiben unverändert. Nur ohne gültiges Ziel bleibt null als technischer Notausgang erlaubt; describeRoleStep kann diesen Fall weiterhin darstellen. Kein neues Einstellungsfeld. |
| Ereignisauswahl | eventChoices.ts bietet silence:null ausschließlich ohne wählbare Person an. Die Erzähleransicht bleibt unverändert. |
| Forschungs-Abstimmung | Neue Datei simulationVoting.ts: drawSimulationNominees und drawSimulationBallots. balance.test.ts nutzt diese Funktionen statt der früheren automatischen Verurteilung eines einzigen Kandidaten. |
| Veraltete Heilungsmodelle | simulation.test.ts und die simulierten Hexen-/Magierentscheidungen in balance.test.ts verwenden wolfTarget. Die im Nachtrag vom 22.11.2026 beschriebenen victim-Prüferwartungen sind damit korrigiert. |
| Schon von Claude umgesetzt | Neue echte Tagesabstimmung, Fragenmodell des Magiers, Rollen-Varianten, Verlauf und Todesreihenfolge wurden erhalten. An diesen produktiven Schnittstellen wurde nichts erneut implementiert. |

### Annahmen des Forschungsmodells

Die Kandidatenanzahl wird gleichverteilt zwischen eins und höchstens drei verschiedenen Personen aus dem zulässigen Verdachtspool gezogen. Der Pool darf öffentliche Verdachtsgewichte enthalten. Jeder berechtigte Wähler zieht einen zulässigen Kandidaten ohne Selbstwahl; Stummgeschaltete sind ausgeschlossen. Ein Kandidat ohne fremde Wahlmöglichkeit gibt keinen Stimmzettel ab. Im Zufallsmodell sind seine Wahlmöglichkeiten gleich wahrscheinlich, in Hinweismodellen proportional zu 1 + öffentlichem Verdachtswert. Die Bürgermeisterstimme zählt weiterhin allein durch die bestehende Spiellogik zweifach. Die simulierte Dorftrottel-Stimme setzt der Erzähler nach derselben Modellstrategie; die frühere Pflicht-Ja-Regel und eine daraus abgeleitete sichere Rollenidentifikation werden nicht verwendet. Historische Statistikfelder für diese Inferenz bleiben als Kompatibilitätsfelder mit null Treffern erhalten.

Die vorhandene Spiel-Logik entscheidet über Stichwahl und Ausscheiden. Bei erneutem Gleichstand geht der Tag weiter; das Forschungsmodell erlaubt höchstens einen weiteren Nominierungsversuch und beendet danach den Tag. Nacht, Nominierungskennung und Stichwahlrunde fließen in die reproduzierbaren Zufallsentscheidungen ein, damit eine Stichwahl nicht zwangsläufig dieselben Stimmen wiederholt. Diese Heuristiken sind Modellannahmen, keine zusätzlichen Spielregeln und keine vollständige Abbildung menschlicher Strategien oder koordinierter Wolfsabsprachen.

### Gezielte Prüfung und Aussagegrenzen

104 gezielte Tests und zwei gezielte Simulations-Kurzprüfungen mit zusammen 24 vollständigen Modellpartien bestanden. Kein Kombinations- oder Balance-Gesamtlauf. Neues Abstimmungsmodell: 100 % Zeilen, Zweige, Funktionen und Anweisungen abgedeckt. Typprüfung, ESLint, Format- und Schichtprüfung erfolgreich. Bestehende Magierführung, Tagesabstimmung und Todesreihenfolge erhalten und mitgeprüft. Keine neue Kalibrierung oder Änderung von Rollenpunkten/Wolfsgrenzen.

Neue Tests: requiredSilence.test.ts und simulationVoting.test.ts. Mitgeprüft: narrator, roleStep, narratorGuide, magician, combinedHealers, deathOrder und deathOrderGame. Die 22 vorhandenen Heiler-Tests sichern zusätzlich ausdrücklich ab, dass der Magier nach Hexenheilung wolfTarget behält und eine wirkungslose weitere Heilung einen Zauber verbraucht. Der bestehende Hammer-Integrationstest wählt jetzt ein tatsächliches Stummschaltungsziel statt freiwillig zu verzichten. Die lange Ablaufprüfung kontrolliert die Menge der Todesansagen unabhängig von ihrer separat in deathOrder geprüften Reihenfolge.

Für spätere schnelle Modellprüfungen nur die beiden Tests mit dem Namensanfang smoke-checks aus balance.test.ts und simulation.test.ts auswählen und WEREWOLF_SIMULATION=1 setzen. Jede dieser Kurzprüfungen spielt zwölf reproduzierbare Partien. Keine vollständigen Forschungsdateien starten, solange der Auftraggeber keinen breiten Lauf verlangt.

Historische Ja/Nein-Balancewerte und das neue Modell sind nicht direkt vergleichbar. Es wurden keine neuen Gewinnwahrscheinlichkeiten abgeleitet, keine Simulationsarchive überschrieben und keine Wolfsempfehlungen oder Rollenwerte neu kalibriert. Vorleseskript und weitere UI-Arbeiten bleiben wie vereinbart separat. Quelländerungen liegen direkt im aktuellen Branch game/werewolf-ui unter C:/Users/Kosta/source/repos/GameHub; der ältere isolierte Logik-Arbeitsordner wurde nicht über diesen neueren Code kopiert.


Stand: 21.11.2026. Auftraggeber: Claude (UI-Anbindung) für den Auftraggeber. Bereich: Logik (`src/business/games/werewolf`).

## Hintergrund

Die Ziehung des variablen Modus wurde geändert (Commit „Variable roles: …“, Datei `variableSetup.ts`):

- Jede einzelne Rolle auf „Darf“ hat dieselbe Chance, im Pool zu landen. Eine Gruppe mit zwei Varianten (Leibwächter/Dorfmatratze, Hexe/Magier dort, wo beide nicht zusammen spielen dürfen) zählt für die Ziehung doppelt und bekommt danach ihre Variante 50/50 (`familyChances`, `pickFamilies`).
- Hexe und Magier zählen als **zwei** Rollen, wo sie zusammen spielen dürfen (siehe `validWerewolfRoles`; ab 14 Spielern mit 4 Wölfen, ab 17 auch mit 5), und als **eine** Rolle, wo sie das nicht dürfen und beide auf „Darf“ stehen (`familiesForWolves`). Beide auf „Muss“ bleibt dort erlaubt, wo die Regeln es zulassen.
- Es sind nicht mehr alle Kombinationen gleich wahrscheinlich, dafür jede einzelne Rolle (soweit rechnerisch möglich; braucht eine Gruppe mehr als 100 %, bekommt sie 100 %).

## Aufgabe 1: Keine Scheinaufrufe für nicht gezogene Rollen

Der Auftraggeber hat entschieden: **Der Erzähler weckt nur Rollen, die tatsächlich im Spiel sind.** Es gibt keine Aufrufe, die nur verschleiern, dass eine Rolle aus dem Pool nicht gezogen wurde.

Betroffen ist `nightScript.ts`:

- `inPool` (Rolle steht in `nightRolePool`, aber niemand hat sie) darf keinen Modus `cover` mehr erzeugen; die Stufe entfällt (`skip`).
- Der Trunkenbold-Aufruf (`drunkCover` über `nightItemPool`) entfällt ebenso, wenn der Trunkenbold nicht im Spiel ist.
- Der Lehrling der Seherin (`possibleApprentice` aus `nightRolePool`) entfällt, wenn er nicht im Spiel ist.
- `cover` bleibt dort richtig, wo die Rolle im Spiel ist, aber verborgen bleibt (Rollen werden nach dem Tod nicht aufgedeckt, verdeckter Trunkenbold).
- Prüfen, ob `nightRolePool`, `nightItemPool` und `nightMayUseHammer` danach noch gebraucht werden; falls nicht, entfernen oder begründen, warum sie bleiben.
- Die Tests in `nightScript.test.ts` und `variableSetup.test.ts` entsprechend anpassen.

Die Weckreihenfolge in der Oberfläche (Fenster „Weckreihenfolge“) sagt schon: „Eine Rolle, die ins Spiel darf, wird nur geweckt, wenn die Ziehung sie genommen hat.“ Der echte Ablauf muss dazu passen.

## Aufgabe 2: Dokumentation an die neue Ziehung anpassen

`docs/GAMEHUB_WERWOLF_VARIABLE_API.md` beschreibt noch gleich wahrscheinliche Teilmengen. Anpassen:

- Ablauf: 1. Wolfszahl aus den gewählten auslosen. 2. Zahl A der Rollen auf „Darf“ gleichverteilt unter den möglichen Zahlen. 3. Genau A Gruppen ziehen, sodass jede einzelne Rolle dieselbe Chance hat; dann je Gruppe die Variante und je Rolle mit mehreren Optionen die Option auslosen. 4. Zusätze auf „Darf“ einzeln mit 50 %. 5. Rest mit Dorfbewohnern auffüllen.
- Beispiele mit Zahlen: Leibwächter, Dorfmatratze, Amor, Hexe mit A = 2 → je Rolle 50 %; mit A = 1 → je 25 %; mit A = 3 → Amor und Hexe sicher, je Wächter 50 %.
- Hinweis zu Hexe/Magier je Wolfszahl.

## Nicht Teil dieser Aufgabe

- Anbindung von „Spiel starten“ an `createVariableWerewolf` und die Anzeige im Spiel (Claude, UI-Plan Schritt 3 / We-01-49).
- Änderungen an der Oberfläche oder an den Übersetzungen.

## Abnahme

- `nightScript`: Für eine nicht gezogene Rolle aus dem Pool gibt es keinen Aufruf.
- Alle bestehenden Tests laufen, `tsc` und `eslint` sind sauber.
- `GAMEHUB_WERWOLF_VARIABLE_API.md` stimmt mit der Ziehung überein.


## Umsetzung der Nacht-Aufgabe (We-03-68, 21.11.2026)

Die Nachtlogik ist umgesetzt und im Werwolf-UI-Arbeitsstand unter C:/Users/Kosta/source/repos/GameHub übernommen. Keine UI-Datei oder Übersetzung wurde geändert. Geänderte Logik: nightScript.ts, stateMachine.ts (nur entfernte Match-Felder), balancedSetup.ts und createVariableWerewolf in variableSetup.ts (keine Pool-Metadaten mehr). Tests: nightScript.test.ts neu, narrator.test.ts und variableSetup.test.ts angepasst. Claudes familiesForWolves/familyChances/pickFamilies bleiben unverändert.

Die neuen Prüfungen decken nicht gezogene Rollen, veraltete gespeicherte Pool-Felder, vorhandene verdeckte Rollen, Trunkenbold, Lehrling, Hammer-Varianten und den echten Phasenablauf ab. Ein Seher-Lehrling wird nicht mehr angekündigt, wenn keiner mitspielt. Vorhandene nightCall-/acknowledgeCall-Schritte bleiben für legitime Tarnaufrufe erhalten.

431 Werwolf-Tests inklusive 100 kompletter Partien und Ziehungsprüfungen bestanden. Nachtmodul 100 % Zeilen/Zweige; geprüfte kritische Logik insgesamt 99,73 % Zeilen / 98,15 % Zweige. Typprüfung im Logik-Arbeitsordner, ESLint, Format und Schichtprüfung erfolgreich. Breiter Testlauf dort: 1.091 Tests; aktueller UI-Arbeitsstand: 1.472 Tests erfolgreich. Lange Forschungs-/Balance-Simulationen ausgenommen. Gesamt-Typprüfung im UI-Arbeitsstand meldet fünf nachweislich vorbestehende UI-Fehler (auch mit ursprünglichen Logikdateien reproduziert); Übergabe enthält Fundstellen. Keine UI-Fehler in dieser Aufgabe verändert.

### Unabhängige Typfehler im aktuellen UI-Arbeitsstand für Claude

Mit einem Compiler-Dateiüberlagerungstest gegen die ursprünglichen Business-Dateien reproduziert; die tatsächlichen UI-Dateien wurden dafür nicht geändert:

- src/presentation/werewolf/VariableRoles.test.tsx:78 – it.each-Zeile mit vier Werten, Callback nur drei Parametern (TS2345).
- src/presentation/werewolf/VariableRoles.tsx:138 – dragging.drag möglicherweise undefined (TS18048).
- src/presentation/werewolf/WerewolfGame.test.tsx:15, :252 und :299 – erforderliche GameScreenProps cardLanguage und onCardLanguageChange fehlen (TS2769).

Die Gesamt-Typprüfung der UI ist deshalb noch nicht grün. Die Logik-Typprüfung und alle 1.472 normalen Tests im UI-Arbeitsstand bestehen. Lange historische Forschungs-/Balance-Läufe wurden nicht erneut gestartet. Es wurde weder committed noch gepusht.

## Bestätigte Regelklarstellungen vom 21.11.2026 (für Codex, Stand der Logik im Branch game/werewolf-ui)

Diese Punkte hat der Auftraggeber im Gespräch geprüft und bestätigt. Sie entsprechen dem aktuellen Code; sie sind hier festgehalten, damit sie bei Änderungen erhalten bleiben (jeweils mit Test, wo vorhanden).

### Reihenfolge der Nacht

Amor, Liebespaar (beide nur Nacht 1), Trunkenbold-Enthüllung (Beginn Nacht 3), Leibwächter oder Dorfmatratze, Werwölfe, Seherin (nach ihrem Tod der Seher-Lehrling), Paranormaler Ermittler, Hexe, Magier, **Bürgermeister mit Hammer (ab Nacht 2)**, Alte Vettel, **Amulett (Behalten oder Weitergeben, letzter Nachtschritt)**, dann die Morgenauflösung. Der Bürgermeister kommt also **nach** Hexe und Magier, nicht davor. Begründung der Reihenfolge der letzten drei: Alle Tötungen (Wölfe, Hexe, Magier, Hammer) stehen beisammen; der Hammer ist nicht heilbar und soll Hexe und Magier nicht bekannt sein; das Amulett steht zuletzt, weil erst nach dem Magier feststeht, ob es einen Angriff abgefangen hat. Die Alte Vettel wirkt nur auf den Tag und beeinflusst keinen Todesfall.

### Zeitpunkt des Todes

- In der Nacht entfernt keine Aktion eine Person aus `alive`; Wolfsopfer, Gift, Todeszauber und Hammer sind nur vorgemerkt. Auch ein vorgemerktes Opfer wacht auf und darf handeln.
- Heilen (Hexe, Magier) ist bis zum Ende des Magier-Schritts möglich. Hammer und Hammer-Strafe sind nie heilbar.
- Alle vorgemerkten Todesfälle (auch Liebeskummer, getroffener Werwolf, Bürgermeister mit Strafe) treten gleichzeitig bei der Morgenauflösung ein; dabei verschwindet das Amulett, wenn sein Träger dabei ist. Der Sieg wird erst nach der vollständigen Auflösung geprüft.
- Ausnahmen: Harter Bursche stirbt erst in der Nacht nach einem wirksamen Angriff (Hammer und Liebeskummer sofort); der Jäger stirbt am Morgen und schießt danach, sein Ziel stirbt sofort; Tagesabstimmungen wirken, wenn der Erzähler das Ergebnis ansagt.

### Alte Vettel

Wählbar ist jede Person, die zu Beginn der Nacht lebte, auch ein vorgemerktes Opfer (sonst ließe sich ablesen, wer stirbt). Sie selbst nur bei „Selbstwahl erlaubt“; nie dieselbe Person wie in der Vornacht; Verzicht ist erlaubt. Stirbt die gewählte Person am Morgen, gibt es am Tag niemanden, der stumm ist; das fällt nicht auf. Die Stummschaltung gilt nur für den einen folgenden Tag.

### Amulett

- Weitergabe an jede Person, die zu Beginn der Nacht lebte (auch vorgemerkte Opfer, auch Werwölfe). Der Träger darf es sich selbst nur lassen, wenn es keinen Angriff abgefangen hat (`mustPass` false).
- Kein rückwirkender Schutz: Alle Angriffe der Nacht sind vor der Weitergabe entschieden. Wird der neue Besitzer am Morgen getötet, weil er vorher getroffen wurde, verschwindet das Amulett mit ihm (Test „does not transfer retroactive protection to an already attacked player“).
- Stirbt der Träger, egal wodurch (Abstimmung, Jägerschuss, Hammer, Liebeskummer), ist das Amulett weg; nur wenn er es im letzten Nachtschritt vorher weitergegeben hat, behält es der neue Träger.

### Wolfsopfer für Hexe und Magier (We-01-54)

Neues Feld `wolfTarget` im Spielzustand: die angegriffene Person, auch wenn das Amulett oder der Leibwächter den Angriff abgefangen hat. Hexe und Magier sehen immer `wolfTarget` und dürfen es heilen (Trank oder Zauber verbraucht, sonst keine Wirkung); `victim` bleibt, wer wirklich stirbt. Ein Angriff auf die abwesende Dorfmatratze geht ins Leere (kein Opfer). Tests: amulet.test.ts und specialRoles.test.ts.

### Bürgermeister mit Hammer und Heilung

Ist der Bürgermeister Wolfsopfer und wird geheilt (Trank verbraucht), handelt er danach normal. Setzt er den Hammer falsch ein, stirbt er trotzdem bei der Morgenauflösung; die Strafe ist nicht heilbar, das Ziel bleibt unberührt. Test: advancedRoles.test.ts („lets the witch heal a mayor who is the wolf victim …“).

### Trunkenbold als Gerber

Die persönliche Siegbedingung des Gerbers gilt schon vor der Enthüllung des Trunkenbolds; stirbt er unenthüllt, gewinnt er für sich (es zählt die wahre Rolle).

### Rollen nach dem Ausscheiden (We-01-53)

Es gibt keine Aufdeck-Einstellung mehr. Ansagen enthalten nur Namen; es werden nur lebende Rollen geweckt (siehe oben und die Umsetzung We-03-68).

### Wolfsempfehlung im variablen Modus (We-01-57)

`recommendVariableWerewolfCount` bewertet weiter nur die Muss-Rollen (so dokumentiert). Die Oberfläche braucht aber eine Empfehlung, die auch die gezogenen Darf-Rollen berücksichtigt (Hinweis des Auftraggebers: bei 20 Spielern und genau elf gezogenen Rollen empfahl sie nur 3 Wölfe). Dafür steht jetzt `recommendWolfCountForSelection` in `variableRecommendation.ts`, nach dem Rechenweg des Auftraggebers: Stärke des Dorfes = Wert der Muss-Rollen (und Muss-Zusätze) + Durchschnittswert aller Rollen auf Darf × mittlere Zahl der gezogenen Rollen (Mittelwert von Mindestens und Höchstens) + halber Wert jedes Zusatzes auf Darf. Die Bewertung der Logik ist additiv (`scoreWerewolfVillage`), deshalb braucht es keine Ziehung. Empfohlen wird die Wolfszahl, bei der `difference` der Muss-Aufstellung plus diese Veränderung dem Betrag nach am kleinsten ist (Gleichstand wie in der Logik: näher an der Standardzahl, dann die kleinere). Nicht berücksichtigt sind Bonuspunkte für Rollenpaare unter den gezogenen Rollen. Wenn Codex die Bewertung in der Logik selbst auf gezogene Rollen ausdehnen will, kann die Funktion durch einen Aufruf ersetzt werden.

### Amulett-Schritt vor der ersten Nacht entfällt (We-01-86, 22.11.2026)

Beschluss des Auftraggebers: Der Amulettträger wird **nicht mehr vor der ersten Nacht geweckt**, er erfährt das Amulett auf seiner Rollenkarte in der Rollenverteilung. Von Claude in der Logik umgesetzt (Bereich `src/business/games/werewolf`), bitte bei künftigen Änderungen beachten:

- Der Zustand `amuletIntro` und das Ereignis `amuletReady` sind entfernt (`stateMachine.ts`). Nach dem letzten `roleSeen` beginnt die Nacht sofort (`startNight`), auch mit Amulett.
- `wakingPlayers` liefert den Träger nur noch im Zustand `amuletPass`. Der Schritt am Nachtende (`amuletPass`, in jeder Nacht, solange ein Träger lebt) bleibt unverändert.
- Angepasst: `amulet.test.ts` (der Träger wird vor der ersten Nacht nicht geweckt), `narrator.test.ts`, `narratorCard.test.ts`; in den langen Simulationen `simulation.test.ts` und `balance.test.ts` wurden die Hilfsfunktionen angepasst (sie kompilieren, sind aber nicht gelaufen, weil sie über zehn Minuten brauchen). **Durch den Auftraggeber am 22.11.2026 eingegrenzt und gezielt geprüft (We-03-69):** Kein voller Balance-/Simulationslauf nötig. Nur den direkten Nachtstart nach der Rollenverteilung und die unveränderte Amulettweitergabe prüfen; acht Tests bestanden (Ergebnis unten).
- Dokumentation angepasst: `GAMEHUB_WERWOLF.md` (Abschnitt Schutzamulett), `GAMEHUB_WERWOLF_HANDOFF.md`, `GAMEHUB_WERWOLF_NARRATOR_API.md`. Gespeicherte Spielstände mit dem Zustand `amuletIntro` können nicht mehr geladen werden (Versionsnummer des gespeicherten Spiels in `narratorGame.ts` bei Bedarf erhöhen).


## Gezielte Abnahme des entfallenen Amulett-Intros (We-03-69, 22.11.2026)

Gezielte Abnahme nach Einschränkung durch den Auftraggeber: 8 Tests bestanden (sechs direkte Nachtstart-Varianten mit Amulett, bestehende Startvergabe und Weitergabe am Nachtende). Typprüfung, ESLint und Formatprüfung erfolgreich. Keine Produktionslogik geändert. Breiter Lauf auf Wunsch des Auftraggebers abgebrochen, Änderungen an balance.test.ts und simulation.test.ts zurückgenommen; keine vollständige Balance-/Simulationsabnahme behauptet.

Der Auftraggeber hat die frühere Aufforderung zum vollständigen Simulationslauf eingeschränkt: Nur die durch den entfernten Benachrichtigungsschritt betroffenen Abläufe prüfen. Der weggefallene Schritt verändert weder Rollenregeln noch Schutzwirkung. Dauerhafte Regressionstests stehen in src/business/games/werewolf/amulet.test.ts: direkter Start mit Wölfen, Amor, Leibwächter oder Dorfmatratze, auch in Kombination mit weiteren Rollen, bestehender Amulettbesitz sowie Übergabe am Nachtende. Die acht gezielten Tests liefen erfolgreich in rund einer Sekunde.

Im anfänglichen breiten Lauf wurden zudem veraltete Heilungs-Prüferwartungen (victim statt wolfTarget) entdeckt. Dieser breite Lauf wurde nicht abgeschlossen und wird ausdrücklich nicht als bestanden ausgegeben. Seine Testdateien sind unverändert wiederhergestellt; diese ältere Forschungshilfe ist kein Bestandteil der vorliegenden gezielten Abnahme. Historische Archive und Rollenbewertungen bleiben unverändert.


## Entscheidende Ergebnisunterschiede für Claude (Nachtrag zu We-03-69, 22.11.2026)

| Punkt | Ergebnis und Konsequenz |
| --- | --- |
| Entferntes Amulett-Intro | Nach dem letzten roleSeen folgt unmittelbar der reguläre erste Nachtschritt. Es wird weder amuletIntro noch amuletReady benötigt. Geprüft mit Wölfen, Amor, Leibwächter und Dorfmatratze als Einstieg. |
| Amulettbesitz und Nachtende | Startbesitz bleibt bestehen; amuletPass ist weiterhin der reguläre letzte Nachtschritt. Der weggefallene Benachrichtigungsschritt ändert keine Schutz- oder Weitergaberegel. |
| Gezielte Prüfung | Acht Tests bestanden: sechs Nachtstart-Varianten und die bestehenden Prüfungen für Startvergabe und Weitergabe am Nachtende. Typprüfung, ESLint und Formatprüfung bestanden. Neue Regressionen stehen ausschließlich in src/business/games/werewolf/amulet.test.ts. |
| Anfängliche Simulationsfehler | Reproduziert bei Sechser-Aufstellungen mit Leibwächter beziehungsweise Amulett: simulation.test.ts erwartete fälschlich eine Ablehnung von Heilung, wenn victim null war. Bei abgewehrtem Angriff ist wolfTarget aber gesetzt; Heilung ist nach bestätigter Regel gültig und verbraucht die Ressource. Das war eine veraltete Prüferwartung, kein durch den Intro-Wegfall nachgewiesener Fehler der Produktionslogik. |
| Abgebrochener Gesamtlauf | Auf ausdrücklichen Wunsch des Auftraggebers gestoppt. Kein erfolgreich abgeschlossener Gesamtlauf und keine neue Balance-Abnahme. Teilweise ausgegebene Modellquoten sind kein belastbarer Vorher-/Nachher-Vergleich. Daraus keine Wolfszahlen, Rollenpunkte oder Gewinnwahrscheinlichkeiten ändern. |

**Bei späteren Arbeiten an den langen Simulationen beachten:** Die kurzzeitig korrigierten Testdateien wurden vollständig auf den Ausgangsstand zurückgesetzt. In simulation.test.ts verwenden die Heilungs-Erwartungen für Hexe und Magier weiterhin victim statt wolfTarget. Auch die simulierten Heilerentscheidungen in balance.test.ts greifen noch auf victim zu und kennen damit den tatsächlichen Schutzstatus, den diese Rollen nach aktueller Regel nicht erfahren sollen. Erst diese Prüferwartungen/Modelle anpassen, bevor ein späterer breiter Lauf interpretiert wird. Das ist unabhängig vom entfallenen Amulett-Intro und wurde in der gezielten Aufgabe nicht umgesetzt.

**Produktionscode:** Durch We-03-69 unverändert. Historische Simulationsarchive und Balance-Kalibrierung ebenfalls unverändert. Die acht erfolgreichen Tests belegen den eingegrenzten Übergang und die geprüfte Amulettweitergabe; sie sind kein Beweis für sämtliche möglichen Spielverläufe.


## Entscheidung zur Alten Vettel und Aufbau der Erzähleransicht (Claude, 22.11.2026)

Für Codex festgehalten, damit die Logik dazu passt. Die Oberfläche liest das aus `src/business/games/werewolf/roleStep.ts`.

- **Alte Vettel: Stummschalten ist Pflicht.** In We-03-70 auch in der Logik abgesichert: target:null wird bei vorhandenem Ziel abgewiesen. Ohne gültiges Ziel bleibt der technische Notausgang erhalten; Selbstwahl und Vornachtsperre gelten unverändert.
- **Die Einstellung der Alten Vettel betrifft nur die Selbstwahl** (`allowSelfSilence`, Varianten `spellcaster:allowed` und `spellcaster:forbidden`), nicht Pflicht oder freiwillig.
- **Freiwillige Rollen** (die Oberfläche zeigt „Verzichten“): Paranormaler Ermittler (solange er nicht benutzt wurde), Bürgermeister mit Hammer (verfügbar), Hexe und Magier (solange etwas einsetzbar ist) und der Jäger, wenn `hunterShot` auf „optional“ steht. Pflicht (kein Verzichten): Seherin, Leibwächter, Dorfmatratze, Amor, Wölfe ab Nacht 2, Amulettträger, Alte Vettel, Jäger bei `hunterShot: "required"`.
- **Ansichten je Rolle:** `describeRoleStep` unterscheidet Fälle derselben Rolle, zum Beispiel Wölfe mit Angriff und Wölfe ohne Angriff in Nacht 1, Seherin (Auswahl und Ergebnis), Ermittler (Auswahl, bereits benutzt, Ergebnis), Hexe und Magier mit und ohne einsetzbare Möglichkeiten, Jäger optional oder Pflicht, Bürgermeister mit und ohne Hammer.
- **Drei Zustände je Fähigkeit** in der Rollenkarte (`unavailable`): nutzbar, `used` (dauerhaft verbraucht) und `blocked` (gerade nicht möglich, zum Beispiel Heilen ohne Opfer der Wölfe). Wer neue Fähigkeiten oder Rollen ergänzt, setzt dort den passenden Grund.
- **Zurück in der Erzähleransicht** geht höchstens eine Rolle weit; in der Rollenverteilung ist es unbegrenzt. Der Erzählerverlauf (jeder Schritt mit seiner Auswahl) wird mit dem Spielstand gespeichert (Feld `trail`); er ist als Grundlage für späteres Log und Ereignisanzeige gedacht.
- **Offen für später:** das Vorleseskript des Erzählers fehlt noch (zweite Runde).

### Entscheidung: Magier nach geheilter Hexe (22.11.2026)

Der Auftraggeber hat entschieden: Der Magier sieht das Wolfsopfer auch dann, wenn die Hexe es in derselben Nacht geheilt hat, und sein Heilzauber bleibt wählbar. Er ist dann verbraucht, ohne dass sich für die Person etwas ändert (wie bei Amulett und Leibwächter). Grund: Niemand soll aus der Anzeige ablesen können, ob eine Heilung oder ein Schutz gewirkt hat (Beschluss vom 21.11.2026, `wolfTarget`). Die Logik verhält sich schon so (`castSpells` prüft nur `wolfTarget`, nicht `victim`); der frühere Satz im Magier-Abschnitt von `GAMEHUB_WERWOLF.md` („eine bereits durch die Hexe geheilte Person steht nicht erneut als Heilziel zur Verfügung“) ist angepasst. Bitte bei künftigen Änderungen an Hexe und Magier beachten und keinen Test schreiben, der das Gegenteil verlangt.


## Neue Tagesabstimmung (von Claude umgesetzt, 22.11.2026) – für Codex festgehalten

Der Auftraggeber hat entschieden, dass **Claude** die Logik der neuen Tagesabstimmung selbst umsetzt (Ausnahme von der Rollenteilung) und alles für Codex notiert wird. Grundlage ist das Originalregelheft (Ultimate Werewolf: Ultimate Edition, Varianten „Secret Ballot“ und „1, 2, 3, Point!“, Mayor, Idiot, Old Hag).

**Regeln (Entscheidungen des Auftraggebers):**

1. Der Erzähler wählt **eins bis drei** verschiedene nominierte lebende Personen und bestätigt. Nominierender und Unterstützer entfallen. Eine stumm gemachte Person kann nominiert werden.
2. **Jeder abstimmende Spieler** (alle Lebenden außer der stumm gemachten Person) gibt **genau eine Stimme** für eine nominierte Person ab, **nie für sich selbst**. Wer nur sich selbst wählen könnte (einzige nominierte Person), hat keinen Stimmzettel. Die Nominierten stimmen mit.
3. **Bürgermeister mit doppelter Stimme:** zählt zweifach; der Erzähler gibt an, **wen er gewählt hat** (normale Zeile mit Gewicht 2, in der Oberfläche als „zählt doppelt“ gekennzeichnet).
4. **Dorftrottel:** entscheidet nicht selbst; der Erzähler trägt seine Stimme ein (Variante a, wie im Original, wo seine Stimme immer als „zum Tod“ gewertet wird). In der Logik ist das ein normaler Stimmzettel; die Oberfläche kennzeichnet ihn („Stimme vom Erzähler gesetzt“). Die frühere Pflichtstimme „Ja“ entfällt.
5. Die meisten Stimmen scheiden aus. **Gleichstand:** einmal neu abstimmen unter den Gleichauf liegenden (`round: 2`), bei erneutem Gleichstand scheidet niemand aus und der Tag geht weiter (der Zustand wird wieder `day`).
6. „Keine Abstimmung“ (`endDay`), der Hammer des Bürgermeisters, Folgen des Ausscheidens (Liebende, Amulett wirkt nicht, Jäger) sind unverändert.

**Geänderte Dateien und Schnittstellen (für Codex):**

- `stateMachine.ts`: Zustand `vote` hat jetzt `candidates` und `round` statt `target`. Ereignis `nominate` = `{ night, nominees }` (statt `target`, `nominator`, `seconder`). Ereignis `vote` = `{ night, nomination, ballots }` (statt `yes` oder `yesVoters`). Neue Funktionen `dayVoters` und `countBallots` ersetzen `dayVotes` (Mehrheit entfällt).
- `selectors.ts`: `validNominators` und `validSeconders` entfernt; `validTargets(state, "nominate", { selected })` prüft bis zu drei Nominierte; `votingPlayers` liefert `{ name, choices, setByNarrator, weight }` (statt `requiredYes`).
- `eventLog.ts`: Die Ursache `vote` führt als Beteiligte die Personen, die für die ausgeschiedene Person gestimmt haben (aus `ballots`).
- `narratorGame.ts`: Gespeicherte Spiele mit einer offenen Abstimmung der alten Art werden übernommen (ein Kandidat, Runde 1); `savedSessionVersion` bleibt 1.
- Neu: `voteTesting.ts` (Hilfen für Tests: `allVoteFor`, `lynchEvents`).
- Angepasste Tests: `advancedRoles`, `amulet`, `drunk`, `specialRoles`, `tanner`, `ruleAdditions`, `stateMachine`, `narrator` (Zufallsspiele über 100 Seeds laufen mit der neuen Abstimmung), `narratorGuide`, `roleStep`, `narratorCard`. Neue Tests für Gleichstand (einmal neu, dann niemand), doppelte Bürgermeisterstimme, stumm gemachte Person, Stimmzettel.
- **Forschungssimulationen:** In We-03-70 auf das neue Abstimmungsmodell umgestellt (simulationVoting.ts): ein bis drei Nominierte, individuelle gültige Stimmzettel, bestehende Stichwahlregel. wolfTarget-Heilungsmodelle korrigiert. Zwei gezielte Kurzprüfungen mit 24 Modellpartien bestanden; lange Sweeps nicht ausgeführt. Alte Ja/Nein-Balancewerte bleiben historische Daten und sind nicht direkt vergleichbar.
- Oberfläche (Claude): Nominierung mit Haken (höchstens drei), danach eine Liste aller abstimmenden Spieler mit einer Taste je nominierter Person, Kennzeichnung „zählt doppelt“ und „Stimme vom Erzähler gesetzt“; Bestätigen erst, wenn alle abgestimmt haben.



## Hinweis für Codex (22.11.2026): Magier im Fragenmodell

Die Führung des Erzählers (`narratorGuide.ts`) fragt den Magier wie die Hexe in zwei Runden: Frage 1 (Heilzauber oder ein Todeszauber), Frage 2 (ein weiterer Todeszauber). Die Spielregeln (`castSpells`, `spellsRemaining`) sind unverändert. Neu in der Auswahl der Führung: `spellPicks` (Personen des ersten Zaubers). Heilen ist nur in der ersten Frage wählbar, weil es pro Nacht nur ein Opfer gibt.


## Hinweis für Codex (23.11.2026): Reihenfolge der Toten

`werewolfAnnouncement` und die Todeseinträge im Ereignisprotokoll nennen mehrere Tote in der Reihenfolge ihres Todes (neue Datei `deathOrder.ts`, genutzt von `stateMachine.ts` und `eventLog.ts`): erst der verzögerte Tod des nicht gerettete Harten Burschen (er stirbt zu Beginn der Nacht, vor jedem möglichen Angriff), dann das Werwolfopfer, das Gift der Hexe, die Zauber des Magiers, der Hammer des Bürgermeisters. Bei zwei Verliebten steht immer die zuerst gestorbene Person vorn und direkt danach die Person, die aus Liebeskummer stirbt. Das erste Todesurteil zählt: Wird der Partner später noch einmal angegriffen (Hexe, Magier), ändert das seine Todeszeit nicht. Gleiche Zeiten behalten die Sitzreihenfolge. Die Spielregeln sind unverändert, nur die Reihenfolge der Ausgabe; fünf bestehende Tests und fünf neue Tests (`deathOrder.test.ts`) sichern es ab.

## Hinweis für Codex (23.11.2026): Jäger mit letztem Schuss (`lastShot`)

Regel (vom Auftraggeber): Der Jäger, der gestorben ist, aber noch über seinen Schuss entscheiden muss, darf in der Oberfläche nicht als tot gelten. Die Spiellogik bleibt unverändert: Der Jäger ist beim Ansagen des Todes schon aus `state.alive` entfernt, der Schuss folgt danach (`status: "hunter"` oder `"drunkHunter"`). Neu in `selectors.ts`: `describePlayers(state)` liefert pro Person das zusätzliche Feld `lastShot` (true nur für den Jäger im Schritt des Schusses, auch beim betrunkenen Jäger); `alive` bleibt false. Die Übersicht „Alle Spieler und Rollen“ zeigt ihn mit dem Schuss-Symbol statt als tot, die Morgen-Ansicht hat die Kategorie „Letzter Schuss“. Wer später eine Anzeige mit Lebenden und Toten baut (zum Beispiel einen Kreis oder ein Protokoll), muss `lastShot` beachten. Test: `lastShot.test.ts`. Falls die Siegprüfung oder die Simulation den Jäger vor seiner Entscheidung als tot zählt, ist das so gewollt und unverändert.

## Hinweis für Codex (23.11.2026): Abstimmung mit Stimmenzahlen (`voteCount`)

Die Erzähleransicht zählt die Abstimmung jetzt pro nominierter Person: Der Erzähler trägt in der oberen Box rechts neben jeder nominierten Person die Stimmenzahl ein und kann erst bestätigen, wenn alle abstimmenden Stimmen zusammengerechnet eingetragen sind (der Bürgermeister mit doppelter Stimme zählt zweifach; die stumme Person stimmt nicht mit). Neu in der Spiellogik (`stateMachine.ts`): das zusätzliche Ereignis `voteCount { night, nomination, counts }` und `voteTotal(state)`. Das alte Ereignis `vote { ballots }` mit einer Stimme je abstimmender Person bleibt unverändert und gültig (Simulation, Tests und Abdeckungsprüfung nutzen es weiter). Prüfung von `voteCount`: jede nominierte Person hat eine nichtnegative ganze Zahl, die Summe ist genau `voteTotal`, niemand stimmt für sich selbst (eine nominierte Person, die abstimmt, kann nicht alle Stimmen haben); Gleichstand und zweite Runde wie bei `vote`. Offen/bewusst: Bei `voteCount` ist nicht bekannt, wer für wen gestimmt hat; im Ereignisprotokoll hat die Ursache „Abstimmung“ dann keine Namen der Abstimmenden. Test: `voteCount.test.ts`.

### Ergänzung (23.11.2026): Eine nominierte Person = Ja/Nein mit Mehrheit (wie in Ultimate Werewolf)

Bei `voteCount` mit **einer** nominierten Person trägt der Erzähler nur die **Ja-Stimmen** ein. Die Person scheidet aus, wenn die Ja-Stimmen **mehr als die Hälfte aller Stimmen** sind (alle Abstimmenden einschließlich der nominierten Person, die stumme Person nicht, der Bürgermeister mit doppelter Stimme zählt zweifach; Schwelle `voteNeeded(state)` = ⌊Gesamt/2⌋ + 1). Die nominierte Person stimmt nicht für ihre eigene Hinrichtung: höchstens `voteTotal(state)` Ja-Stimmen sind möglich. Reichen die Ja-Stimmen nicht (auch 0 Ja-Stimmen ist gültig), bleibt sie im Spiel und der Tag geht weiter (Status `day`, neue Nominierung möglich). Bei zwei oder drei Nominierten bleibt es bei „alle Stimmen eintragen, die meisten gewinnen“, Gleichstand mit Stichwahl, nach zweitem Gleichstand bleiben alle. Das alte Ereignis `vote { ballots }` mit nur einer nominierten Person erzwingt weiter, dass alle für sie stimmen (unverändert, nur noch von Simulation und Tests genutzt). Quelle der Regel: Ultimate Werewolf, Ultimate Edition, Abschnitt „The First Day“ („more than half the players vote to execute“); die Schwelle bezieht sich nach dem Wortlaut auf alle Spieler, das ist eine Annahme. Der Dorftrottel und die doppelte Stimme des Bürgermeisters sind nur Hinweise für den Erzähler.

## Nach dem Ausscheiden geht der Tag weiter (2026-11-23, Claude)

- `announceExile` führt nicht mehr direkt in die Nacht, sondern zurück in den Tag (`next: "day"`); der Erzähler beendet den Tag danach mit `endDay` (oder nominiert erneut). Der Jäger-Schuss nach dem Ausscheiden gehört weiter zum Tag (`inDay` im Zustand `hunter`, Protokoll-Zeitraum `day`).
- Angepasste Tests: drunk, ruleAdditions, stateMachine, tanner. Wenn die Simulation/Forschungsmodelle `announceExile` und danach direkt die Nacht erwarten, muss dazwischen `endDay` stehen.

## Obergrenze pro nominierter Person (2026-11-23, Claude)

- Neu `voteMaximum(state, name)` in `stateMachine.ts`: höchstens alle Stimmen minus die eigene (der nominierte Bürgermeister mit Doppelstimme: minus 2; bei einer nominierten Person die Ja-Stimmen `maxYes`). Der Guide (`setVoteCount`, `setVoteBonus`, Feld `voteMax`) begrenzt die Eingabe damit; `countVotes` prüfte dieselbe Grenze schon vorher. Die zweite Stimme des Bürgermeisters zählt zur Person dazu.

## Gleichstand bei einer nominierten Person (2026-11-23, Claude)

- Bei `voteCount` mit **einer** nominierten Person gilt: genau so viele Ja- wie Nein-Stimmen (Ja = Gesamt/2, nur bei gerader Gesamtzahl; die nominierte Person zählt als Nein) ist ein Gleichstand. Beim ersten Mal wird die Abstimmung wiederholt (`round: 2`, gleiche Nominierung), bei einem zweiten Gleichstand bleibt die Person im Spiel und der Tag geht weiter (Status `day`). Weniger Ja-Stimmen als die Hälfte: wie bisher sofort `day`.
- Neu: `voteTieAt(state)` in `stateMachine.ts` (die Ja-Stimmen, die einen Gleichstand ergeben, sonst null) und das Feld `voteTieAt` im Guide. Test: `voteCount.test.ts`. Simulation/Forschungsmodelle, die bei einer Nominierten nur „angenommen oder abgelehnt“ kennen, müssen den Gleichstand mit einer zweiten Runde berücksichtigen.

### Änderung (2026-11-23): Zählweise bei einer nominierten Person – nur abgegebene Stimmen

- Auf Wunsch des Auftraggebers zählen bei einer nominierten Person nur die **abgegebenen** Stimmen (alle Abstimmenden ohne die nominierte Person; stumme Person nicht, Bürgermeister mit Doppelstimme zweifach). `voteTotal(state)` ist diese Zahl und zugleich das Maximum der Ja-Stimmen (`maxYes`). Mehr Ja als Nein (Schwelle `voteNeeded(state)` = ⌊abgegeben/2⌋ + 1): die Person scheidet aus; genau gleich viele (`voteTieAt(state)` = abgegeben/2, nur bei gerader Zahl): die Abstimmung wird einmal wiederholt, bei erneutem Gleichstand bleibt die Person; sonst bleibt sie. Das ersetzt „mehr als die Hälfte aller Spieler einschließlich der nominierten Person“ und die Gleichstandsregel mit „Gesamt/2“ weiter oben. Simulation/Forschungsmodelle müssen die Schwelle aus `voteNeeded` lesen.

## Tag, Zurücknehmen und Skript-Schritte (2026-11-23, Claude)

- Im Guide gibt es zwei neue Felder: `sleeping` (Tag: die Zusammenfassung wurde angesagt, die letzte Box „alle schließen die Augen“ ist offen) und `votedToday` (Tag nach einer Abstimmung). Das Ereignis `endDay` wird im Guide erst nach dem Haken (`checkScript` am Tag) angenommen; die Spiellogik selbst ist unverändert.
- `undoSelection` am Tag nimmt nach einer Abstimmung die Spiel-Schritte Nominierung, Abstimmung und Ausscheiden zurück (`undoWerewolfSession` mit Bestätigung), damit der Erzähler bei „Jemanden nominieren?“ landet.

## Die Werwölfe müssen angreifen (2026-11-23, Claude)

- `applyEvent` im Zustand `wolves`: `attack` mit `target: null` wird nie mehr angenommen (der Zustand bleibt unverändert; das Spiel endet vorher, bevor kein Opfer mehr übrig ist). Nacht 1 ohne Angriff (Einstellung) läuft unverändert über `wolvesReady`.
- `describeRoleStep`: `skippable` der Werwölfe ist nie wahr; `eventChoices` bietet „niemanden“ nicht mehr an. Simulation und Forschungsmodelle, die einen Angriff auf niemanden würfeln, müssen stattdessen ein Opfer wählen.

## Verbrauchte Fähigkeiten: kein Tarnaufruf mehr (2026-11-23, Claude, vom Auftraggeber freigegeben)

- `nightScript`: Eine lebende Rolle mit Akteuren ist immer `active`, auch wenn die Fähigkeit verbraucht ist (Hexe ohne Tränke, Magier ohne Zauber, Ermittler nach dem Prüfen, Bürgermeister nach dem Hammer). `cover` bleibt nur für einen Trunkenbold, der seine Rolle noch nicht kennt (und die mögliche Seher-Lehrling-Tarnung).
- Die verbrauchten Schritte laufen über die vorhandenen Ereignisse mit „niemand“: `potions` ohne Auswahl, `castSpells` ohne Zauber, `investigate` mit `target: null`, `hammer` mit `target: null`. `investigate` mit Ziel wird nach dem Verbrauch abgelehnt (`investigationUsed`). `describeRoleStep`: `investigatorUsed` und `mayorUnavailable` sind jetzt `choose` mit `skippable`. Simulation und Forschungsmodelle, die bei verbrauchten Rollen `acknowledgeCall` erwarten, müssen stattdessen die Verzichts-Ereignisse senden.

## Angriff auf den verdeckten Trunkenbold-Werwolf (2026-11-24, Claude, Entscheidung des Auftraggebers)

- Zustand `wolves`: Ein `attack` auf einen Spieler mit Rolle `wolf` wird angenommen, wenn dieser Spieler noch der verdeckte Trunkenbold ist (`isMasked`); die anderen Wölfe kennen ihn nicht. Der Angriff läuft wie jeder andere (Schutz, Amulett, Heilung, Tod). Ist er aufgedeckt, bleibt ein Wolf kein erlaubtes Ziel. `GuideNotes.hiddenWolf` nennt ihn für den Hinweis in der Wolfsnacht. Simulation und Forschungsmodelle, die Wolfsziele als „nie ein Wolf“ annehmen, müssen den verdeckten Trunkenbold-Wolf als mögliches Ziel kennen.

## Refactoring der Erzählerlogik (2026-11-24, Claude)

- `narratorGuide.ts` ist aufgeteilt: Typen in `guideTypes.ts`, gespeicherter Verlauf in `guideTrail.ts`, Gewinner in `guideWinners.ts`; `narratorGuide.ts` exportiert sie weiter. Verhalten unverändert.
- Entfernt: das Einzelstimmen-Verfahren des Guides (`setBallot`, `GuideView.ballotRows`, `GuideSelection.ballots`). Die Zustandsmaschine kennt das Ereignis `vote` (Einzelstimmen) weiterhin, nur der Guide erzeugt es nicht mehr; er sendet `voteCount`.
- Neue Felder in `GuideView`: `potionRole` (`witch` | `magician` | null) und `shooter` (Name des schießenden Jägers oder null). `DeathNote.masked`: die gestorbene Person war noch der verdeckte Trunkenbold.

## Zustandsmaschine geteilt (2026-11-24, Claude)

- `stateMachine.ts` ist aufgeteilt: Typen in `stateTypes.ts`, Stimmenzählung in `stateVoting.ts`, Spielerabfragen in `stateQueries.ts`. `stateMachine.ts` exportiert `WerewolfState`, `WerewolfEvent`, `voteTotal`, `voteMaximum`, `voteTieAt`, `voteNeeded` weiter; Importe aus `./stateMachine` ändern sich nicht. `applyEvent` ruft `applyNightEvent` oder `applyDayEvent` auf. Keine Regeländerung.

## Fähigkeiten nach dem Gebrauch (2026-11-24, Claude)

- `GuideView.spellsUsed`: gewirkte Zauber des Magiers in diesem Schritt (Heilzauber plus bestätigte Todeszauber). `CardAbility.consumable`: die Fähigkeit wird durch den Gebrauch verbraucht (Hexe: Heil- und Gifttrank, Magier: Heil- und Todeszauber, Bürgermeister: Hammer, Ermittler: der eine Blick). Keine Regeländerung in der Zustandsmaschine.

## Mitgehender Verliebter in der Zusammenfassung (2026-11-24, Claude)

- `GuideView.exiledByLove`: Namen aus `exiledToday`, deren Todesgründe nur `heartbreak` sind. Keine Regeländerung.

## Zustand der Person für die Übersicht (2026-11-24, Claude)

- `describePlayers` liefert `tone` (`dead`, `wounded`, `attacked`, `saved`, `wolf`, `alive`; Vorrang in dieser Reihenfolge). `attacked`: lebt und ist für den Morgen zum Tod vorgesehen (`victim`, `poisoned`, `spellVictims`, `hammerVictim`) oder ist der Jäger mit dem letzten Schuss. `saved`: der Wolfsangriff der Nacht galt der Person, sie steht aber nicht mehr auf der Liste (Heilung, Schutz, Amulett), nur in einem Nachtschritt. `wounded`: der Harte Bursche mit `toughGuyDiesOn`. Der Livetiker (Sitzkreis) soll dieselbe Ableitung nutzen. Keine Regeländerung.

## Endstand mit jeder Person einmal (2026-11-24, Claude)

- `describeStandings(state)` (`guideWinners.ts`) liefert die Gruppen des Endes (`village` oder `wolves`, `lovers`, `tanner`, `losers`); jede Person steht in genau einer Gruppe (Verliebte und Gerber nicht noch einmal in der Seite). Reihenfolge je Gruppe: Lebende nach Namen, Tote nach `death.id` absteigend (wer zuletzt starb, zuerst). `describeWinners` ist unverändert. Keine Regeländerung.

## Zustände der Erzählerkarte ohne Obergrenze (2026-11-24, Claude)

- `NarratorCard.effects` (`effectsOf` in `narratorCard.ts`) liefert alle gemeinsamen Zustände der Wachen (bis zu acht: `lovers`, `amulet`, `attacked`, `protected`, `guest`, `poisoned`, `silenced`, `drunk`), nicht mehr höchstens drei. Keine Regeländerung.

## Endstand nach Rolle gruppiert (2026-11-24, Claude)

- `describeStandings`: Die Gruppe `lovers` enthält nur noch den Verliebten, der mit seinem Partner gewinnt, aber durch seine Rolle nicht zur Gewinnerseite gehört (beim Wolfssieg mit gemischtem Paar der Nicht-Wolf). Ein verliebter Wolf steht bei den Wölfen. `describeWinners` ist unverändert und liefert weiter beide Verliebte in `lovers`. Keine Regeländerung.

## Variante der Rolle (2026-11-24, Claude)

- `roleVariantOf(role, settings)` (`roleVariant.ts`) liefert die Variante einer Rolle (`wolfOnly`/`anyAttack`, `optional`/`required`, `anyDeath`/`voteOnly`, `doubleVote`/`hammer`, `allowed`/`forbidden`) oder null. `describePlayers` hat das Feld `variant` je Person, `NarratorCard` das optionale Feld `variant`. Keine Regeländerung.

## Tarnaufruf mit Namen (2026-11-24, Claude)

- `NarratorCard.covered`: Namen der lebenden Spieler, die hinter einem Tarnaufruf (`nightCall`) stehen (verdeckter Trunkenbold mit dieser Rolle); `actors` bleibt dabei leer, `effects` zeigt ihre Zustände. Keine Regeländerung.

## Tarnaufruf als Entscheidung (2026-11-24, Claude)

- `describeRoleStep` für `nightCall`: `kind: "choose"`, `skippable: true` (vorher `info`). Der Tarnaufruf wird mit dem Ereignis `acknowledgeCall` verlassen, das der Guide über „Verzichten“ sendet; die Zustandsmaschine ist unverändert.

## Vorschau für die Übersicht (2026-11-24, Claude)

- `GuideView.overviewState`: das Spiel mit der gerade getroffenen Entscheidung (`transitionWerewolf` auf eine Kopie; `state` bleibt unverändert). `describePlayers(state, announce)`: `announce = false` blendet die Morgenansage aus (Opfer bleiben markiert, nicht tot) und behandelt `morning` als Nachtschritt. `CardAbility.consumable` gilt jetzt auch für `bond`, `shot` und `passAmulet`. Keine Regeländerung.

## Ursachen je Person (2026-11-24, Claude)

- `describePlayers`: Feld `causes` (`DeathCause[]`). Bei Toten aus den Quellen des letzten Todeseintrags im Verlauf; bei Markierten und Angesagten ohne Eintrag aus `victim` (Wolfsangriff, im Zustand `exile` Abstimmung), `poisoned`, `spellVictims`, `hammerVictim`; beim verwundeten Harten Burschen zusätzlich `toughGuyWound.cause`. `causesOf(players)` liefert die vorkommenden Ursachen für die Legende. Keine Regeländerung.

## Angesehene Person der Seherin (2026-11-24, Claude, We-01-175)

- Neues Feld `Match.inspectedPlayer: string | null`. Es wird im Ereignis `inspect` auf den Namen der angesehenen Person gesetzt und beim Beginn der nächsten Nacht (zusammen mit `protectedPlayer` und `hostPlayer`) auf `null` zurückgesetzt. Sonst keine Regeländerung. `describePlayers`: neues Feld `inspected`; `CardEffect` kennt `inspected`; `CardAbilitySymbol` `seer` heißt jetzt `inspected`.

## Heiltrank der Hexe (2026-11-24, Claude, We-01-177)

- `CardAbilitySymbol` kennt `healPotion`; die Fähigkeit `heal` der Hexe nutzt es (der Magier bleibt bei `heal`). Keine Regeländerung.

## Geheilte Person (2026-11-24, Claude, We-01-177)

- Neues Feld `Match.healedPlayer: string | null`. Es wird bei den Ereignissen `potions` (Hexe, `heal`) und `castSpells` (Magier, `heal`) auf den Namen von `wolfTarget` gesetzt und beim Beginn der nächsten Nacht (zusammen mit `inspectedPlayer`) auf `null` zurückgesetzt. Sonst keine Regeländerung. `describePlayers`: Feld `healed`; `CardEffect` kennt `healed`.

## Opfer von Hammer und Todeszauber (2026-11-25, Claude, We-01-184)

- `CardEffect` kennt `hammered` (aus `hammerVictim`) und `spellKilled` (aus `spellVictims`); keine Regeländerung, kein neues Spielfeld.

## Doppelte Stimme als Zustand (2026-11-25, Claude, We-01-185)

- `describePlayers`: Feld `twoVotes` (Bürgermeister lebt, Einstellung `doubleVote`, nicht der verdeckte Trunkenbold); `CardEffect` kennt `twoVotes`. Keine Regeländerung, kein neues Spielfeld.

## Merkzeichen von Seherin und Ermittler (2026-11-25, Claude, We-01-186)

- Das Feld `Match.inspectedPlayer` ist ersetzt durch `Match.inspections: Inspection[]` (`{ by, kind: "seer" | "investigator", target }`). Das Ereignis `inspect` hängt `{ by: handelnde Seherin oder Lehrling, kind: "seer", target }` an, das Ereignis `investigate` hängt drei Einträge an (die Zielperson und ihre beiden lebenden Nachbarn, `kind: "investigator"`). Es wird nichts zurückgesetzt: `describePlayers` zeigt `inspected` und `investigated` nur, solange die Person `by` noch lebt (der Seher-Lehrling fängt so neu an). Keine Regeländerung.

## Heilzauber des Magiers (2026-11-25, Claude, We-01-187)

- Neues Feld `Match.spellHealedPlayer: string | null`. Es wird beim Ereignis `castSpells` mit `heal` auf den Namen von `wolfTarget` gesetzt und beim Beginn der nächsten Nacht (zusammen mit `healedPlayer`) zurückgesetzt. `healedPlayer` gehört jetzt nur noch der Hexe (`potions`). `describePlayers`: Feld `spellHealed`; `CardEffect` kennt `spellHealed`. Keine Regeländerung.

## Verzeichnis der Rollen (2026-11-25, Claude, We-01-189, Branch game/werewolf-roles)

- Neu: `src/business/games/werewolf/roles/` mit einer `RoleDefinition` je Rolle (`abilities`, `variant`). `roleVariantOf` (roleVariant.ts) und `abilitiesOfRole`/`variantOfRole` (roleAbilities.ts) lesen daraus. Keine Regeländerung, kein Zustandsfeld. Phase 2 (`narratorCard.ts` aus den Definitionen) und Phase 3 (`roleStep.ts`) sind geplant; bitte vorher melden, falls an diesen Dateien gearbeitet wird.


## Rollenumbau Phase 2 und 3 (2026-11-25, Codex)

Werwolf-Rollenumbau Phase 2 und 3 abgeschlossen. Fähigkeiten und rollenspezifische Effekte der Erzählerkarte sowie die Beschreibungen der Nacht- und Jägerschritte stehen in den Rollendefinitionen. Die bestehenden Abläufe und gespeicherten Rollentabellen sind unverändert. 1.784 Tests im vollständigen Lauf bestanden. Nach der typisierten Zusammenführung der Schritte wurden die 28 betroffenen Tests erneut ausgeführt. Typ-, Lint-, Format- und Schichtprüfung sowie Produktionsbuild erfolgreich.

- We-01-190: narratorCard.ts liest Fähigkeiten und Effekte aus roles/. Gemeinsame Effekte und Anzeigereihenfolge stehen in roles/cardEffects.ts.
- We-01-191: roleStep.ts liest rollenspezifische Schrittbeschreibungen aus roles/. Gemeinsame Schritte für Tarnaufruf, Tagesabstimmung und Amulett werden dort weiterhin zusammengesetzt.
- Die Zustandsmaschine, die Abfolge der Nacht und die zurückgestellten Phasen 4 und 5 sind unverändert.

## Zustände einer Person (2026-11-25, Claude, We-01-194)

- Neu exportiert: `effectsOfPerson(state, person)` in `narratorCard.ts` gibt die Zustände einer Person in der Reihenfolge von `cardEffectsInOrder()` zurück (ohne Doppel). Die Übersicht aller Spieler nutzt sie; die Rollenkarte bleibt bei `effectsOf`. Keine Regeländerung.

## Gerettet durch Schutz (2026-11-25, Claude, We-01-195)

- `CardEffect` kennt `protectedSaved` und `guestSaved` (in `roles/bodyguard.ts` und `roles/nightGuest.ts`, Reihenfolge in `roles/cardEffects.ts`): Schutz beziehungsweise Gastgeber und zugleich `wolfTarget`; `protected` und `guest` gelten nur noch ohne Angriff. Keine Regeländerung, kein neues Feld. Die Absicherungs-Snapshots wurden gezielt für diese beiden Zustände aktualisiert.

## Morgen zählt für die Slots zur Nacht (2026-11-25, Claude, We-01-196)

- `dayStatuses` in `narratorCard.ts` enthält `morning` nicht mehr: Die Effekte der Nacht (`poisoned`, `attacked`, `protected`, `guest`, `protectedSaved`, `guestSaved`) gelten bis zum Ende des Morgens. Keine Regeländerung.

## Nacht der Wahl, Zurücksetzen bei Nachtbeginn (2026-11-25, Claude, We-01-197)

- Neue Felder `Match.protectedNight`, `Match.hostNight`, `Match.silencedNight` (`number | null`): gesetzt bei `protect`, `stayWith` und `silence` (bei `silence` mit Ziel `null` auf `null`). `protectedPlayer`, `hostPlayer` und `silencedPlayer` bleiben wie bisher für die Regel „nicht zweimal hintereinander“ erhalten. Die Anzeige (`describePlayers.silenced`, Effekte `protected`, `protectedSaved`, `guest`, `guestSaved`) gilt nur, wenn die Nacht der Wahl gleich `state.night` ist.
- Fehler behoben: `healedPlayer` und `spellHealedPlayer` wurden nur im Weg ohne Leibwächter und Dorfmatratze zurückgesetzt; jetzt in `startNight`. Keine Regeländerung.

## Legende je Spiel (2026-11-25, Claude, We-01-199)

- Neu in `selectors.ts`: `legendOf(state)` gibt die Hintergründe (`PlayerTone`) und Rahmen (`PlayerFrame`) zurück, die dieses Spiel haben kann. Nur Anzeige, keine Regeländerung.

## Übergabe Rollen-Umbau Phase 5 (2026-11-25, Claude, We-01-193, We-01-200, We-01-201, Branch game/werewolf-roles)

- **5a:** `roles/stateIds.ts` enthält alle Zustände in der Reihenfolge der Slots; `CardEffect` (narratorCard.ts) ist `(typeof stateIds)[number]`. `roles/cardEffects.ts` hat statt `cardEffectsInOrder` jetzt `stateRules` (allgemeine Regeln und die `cardEffects` aller Rollen) und `holdsState(effect, context)` (eine Regel trifft zu). `effectsOf` und `effectsOfPerson` filtern `stateIds` damit. Neuer Zustand: Platz in `stateIds.ts`, Regel unter `cardEffects` der Rolle.
- **5b (nur Präsentation):** Farbe je Zustand in `presentation/werewolf/symbols/stateLook.ts`; die CSS-Regeln `.ww-slot[data-effect=...]` sind entfallen.
- **5c:** Rollen schreiben `abilityList` (Fähigkeit, Zeichen, `consumable`) und `availability(state)` (je Fähigkeit `why` und `count`) statt `cardAbilities` und `abilities`; `defineRole` (roles/define.ts) leitet beides ab. Sonderfälle: `mayor.abilities` (die 2 beim Austeilen) und `apprenticeSeer` (Karte wie die Seherin, beim Austeilen nichts) überschreiben weiter von Hand. Typen `AbilitySpec` und `AbilityAvailability` in roles/types.ts.
- Verhalten gleich: Absicherungs-Snapshots aus Phase 0 unverändert, alle Werwolf-Tests grün, tsc und ESLint grün. Regeln und Zustandsmaschine unberührt. Die gesperrten Dateien (narratorCard.ts, roles/, roleAbilities.ts) sind nach dem Commit wieder frei.

## Befunde 1 bis 4 aus We-03-72 behoben (2026-11-25, Claude, We-01-202)

- `roles/witch.ts`: `poisoned` gilt nur in `magician`, `mayor`, `spellcaster`, `amuletPass` und `morning` (die Schritte nach der Hexe in derselben Nacht).
- Neues Feld `Match.wolfChoice: string | null`: die Person, die die Wölfe in dieser Nacht gewählt haben, gesetzt im Ereignis `attack` vor allen Umleitungen, zurückgesetzt in `startNight`. Nur für die Anzeige (`guest`/`guestSaved` in `roles/nightGuest.ts`), keine Regel liest es. **Bitte in der Ladefunktion aus We-03-73 ergänzen** (fehlend: `null`).
- `selectors.ts`: Die Ursachen angesagter Personen (Morgen, Ausscheiden) kommen aus einem Probe-Übergang `announceMorning` bzw. `announceExile` (Liebeskummer vor der Bestätigung).
- `narratorGuide.ts`: `notes.silenced` nur, wenn `silencedNight === night`.
- `logicAudit.test.ts`: Die vier Tests laufen als normale Tests; Befund 5 (Bürgermeister-Stimmensumme, `stateVoting.ts`) bleibt `it.fails` für Codex.

## Befund 5 und gespeicherte Wolfswahl (2026-11-25, Codex, We-03-74)

Befund 5 ist behoben. Die Doppelstimme wird als unteilbare Stimme gewertet. Beim Laden wird fehlendes wolfChoice aus dem Wolfsangriff derselben Nacht rekonstruiert, sofern dieser protokolliert ist. Ohne Eintrag wird null gesetzt. Details stehen in GAMEHUB_WERWOLF_HANDOFF.md.

## Übergabe Rollen-Umbau Phase 6 (2026-11-25, Claude, We-01-203 bis We-01-206, Branch game/werewolf-roles)

Neue Dateien: `roles/roleIds.ts` (Liste aller Rollen, `specialRoleIds`, abgeleitete Typen), `roles/setup.ts` (Konfiguration aus `setup` der Rollendateien: `specialRoleSetups()`, `setupOf`, `familyOf`, `optionKeyOf`), `roles/night.ts` (`nightSteps()` aus `night` der Rollendateien, `WakeStepId`, `WakeTiming`), Tests `setupTable.test.ts` und `roles/balance.test.ts`. Abgeleitet statt von Hand: `werewolfRoleMinimums` (Getter, Schlüssel jetzt in der Reihenfolge von roleIds), `fixedItems`, `variableEntries`, Familien und Optionsschlüssel in `variableRecommendation.ts` und `variableSetup.ts`, die Reihenfolge in `wakeOrder.ts` und `nightScript.ts` (die Aufrufe je Schritt stehen weiter in `nightScript.ts`). Wichtig: Diese Tabellen dürfen nicht beim Laden einer Datei gelesen werden, sondern nur in Funktionen, sonst greift der Ladekreis Rollendateien → Selektoren → Zustandsmaschine → Konfiguration. Verhalten unverändert. `src/business/games/werewolf/` ist nach dem Commit wieder frei.

## Reihenfolge der Zustände (2026-11-25, Claude, We-01-209)

`roles/stateIds.ts` ist neu geordnet: zuerst die bleibenden Zustände (drunk, amulet, lovers, twoVotes, inspected, investigated), dann die Zustände einer Nacht in der Reihenfolge der Nacht (protected, protectedSaved, guest, guestSaved, attacked, healed, poisoned, spellHealed, spellKilled, hammered, silenced). Der erste Zustand steht rechts; die Übersicht füllt jetzt wie die Karte von rechts. Logik unverändert, nur die Reihenfolge von `effects` und `effectsOfPerson`; angepasst wurden drei Erwartungen in `narratorCard.test.ts` und `PlayerRows.test.tsx` sowie der Snapshot `roleTable`. Ein neuer Zustand bekommt seinen Platz nach dieser Regel.

## Verwundet als Zustand (2026-11-25, Claude, We-01-212)

Neuer Zustand `wounded` in `roles/stateIds.ts` (nach `investigated`, vor den Zuständen einer Nacht), Regel in `roles/toughGuy.ts`: `person.delayedDeathNight !== null`. Damit zeigt auch die Rollenkarte den verwundeten Harten Burschen als Slot. In der Übersicht (Präsentation) werden Todesgründe mit Zustand dauerhaft als Slot gezeigt; an Logik und Todesursachen hat sich nichts geändert.

## Siegreicher Gerber in der Ansicht (2026-11-25, Claude, We-01-214)

`describePlayers` (selectors.ts) hat das neue Feld `wonAsTanner`: `tannerWinner === player.name`, bei einer Verkündung (Morgen, Verbannung) aus derselben Probe-Transition wie die angekündigten Ursachen, also schon vor der Bestätigung. Die Logik von `applyDeaths` ist unverändert.

## legendOf entfernt (2026-11-25, Claude, We-01-219)

`legendOf` (selectors.ts) ist entfernt: Die Legende in der Präsentation (`PlayerLegend`) liest Hintergründe und Rahmen jetzt aus den gezeigten Zeilen. Sonst keine Änderung an der Logik.

## Verwundung in der Vorschau der Verkündung (2026-11-25, Claude, We-01-221)

`describePlayers` (selectors.ts) lässt die Probe-Transition der Verkündung jetzt bei jeder Verkündung laufen (Morgen, Verbannung), nicht nur wenn jemand stirbt, und nimmt daraus neben `tannerWinner` auch `toughGuyDiesOn` und `toughGuyWound`. So ist der überlebende Harte Bursche schon vor der Bestätigung verwundet (Ton wounded, Zustand wounded). Die Zustandsmaschine ist unverändert.

## Tod mit Amulett im Verlauf (2026-11-26, Claude, We-01-233)

Der Todeseintrag (`kind: "death"`, eventLog.ts) hat das neue optionale Feld `diedWithAmulet` (`before.amulet?.holder === player.name`), wie `diedMasked`. `describePlayers` setzt `amulet` jetzt auch für einen Toten mit `diedWithAmulet === true`. Ältere gespeicherte Spiele haben das Feld nicht (dann kein Rahmen), eine Migration ist nicht nötig. Angepasst: die Amulett-Invariante in narrator.test.ts.

## Name des Weiter-Knopfs (2026-11-26, Claude, We-01-239)

`GuideView.nextKind` (guideTypes.ts) hat zwei neue Werte: `endNight` (der Schritt führt in den Morgen) und `endGame` (der Schritt beendet das Spiel). Berechnet in der neuen Funktion `nextKindOf` (narratorGuide.ts): `describeGuide` spielt dafür `continueGuide` auf einer Kopie einen Schritt voraus und prüft zusätzlich die vorhandene Vorschau `previewState`. Reihenfolge: `begin`, `finish`, `endGame`, `endDay` (Tag und Abstimmung), `endNight`, `next`. Die Zustandsmaschine ist unverändert; der Knopf bei `endGame` macht weiter `continueGuide` (nur `finish` beendet die Sitzung). Neue Tests in narratorGuide.test.ts („the name of the button next“). Wer `nextKind` auswertet, muss die beiden neuen Werte kennen.

## Erzähler-Stufe Anfänger/Erfahren (2026-11-26, Claude, We-01-243)

Keine Änderung an der Logik (`src/business` unverändert). Die Stufe „Erfahren“ liegt ganz in der Präsentation: `presentation/werewolf/experiencedFlow.ts` führt nach jeder Eingabe die Aufgaben des Skripts ohne Entscheidung selbst aus (`settleGuide`: offene Box mit Haken → `checkScript` für asleep/discuss/show/touch, sonst `continueGuide`), nie aber einen Schritt, der das Spiel ändert (die Länge von `session.past` muss gleich bleiben; „Weiter“ bleibt beim Erzähler). Ausnahme: die wahre Rolle des Trunkenbolds bleibt eine Aufgabe mit Haken. „Zurück“ (`backToDecision`) geht mit `backGuide` zurück, bis die Stelle nach dem Abarbeiten eine andere ist. Wer die Boxen des Skripts (`scriptOf`, stepText.tsx) oder die Wirkung von `checkScript`/`continueGuide` ändert, sollte die Tests in `experiencedFlow.test.ts` mitlaufen lassen. Die Einstellung wird als `werewolf.narratorLevel` gespeichert (Standard „beginner“).

## Amulett-Skript immer gleich, Antippen des neuen Trägers (2026-11-28, Claude, We-01-250)

- `roleStep.ts`: Der Schritt `amuletPassMust` hat jetzt ebenfalls `skip: { label: "keep", summary: "kept" }` (bleibt `skippable: false`); die Präsentation zeigt „Behalten“ dort ausgegraut. Die Frage („behalten oder weitergeben“) ist in beiden Fällen gleich.
- `narratorGuide.ts`: Im `outro` des Amulett-Trägers setzt `checkScript` den Haken der neuen Skript-Box „neuen Träger berühren“ (`selection.progress` 0 → 1); `canNext` ist im `outro` des Amulett-Trägers erst danach wahr (`amuletTouchOpen`). Die Zustandsmaschine ist unverändert.
- Präsentation: neue Box `touch` nach dem Einschlafen (`amuletTouch` in stepText.tsx), Wortlaut wie bei Amor; bei „Erfahren“ erledigt `experiencedFlow` sie im `outro` selbst. Tests: narratorGuide.test.ts („the holder of the amulet“), NarratorAmulet.test.tsx, amuletAsk.test.ts; NarratorPlaythrough unterscheidet Schritte jetzt auch nach der ersten Skript-Zeile.

## Harter Bursche als verdeckter Trunkenbold (2026-11-29, Claude, We-01-253)

Entscheidung des Auftraggebers (Variante B): Die Zähigkeit des Harten Burschen ist körperlich und wirkt auch, solange er als Trunkenbold seine Rolle noch nicht kennt. `delaysToughGuyAttack` (wounds.ts) prüft den verdeckten Trunkenbold nicht mehr; der Parameter `state` braucht nur noch `settings`. Folge: Der verdeckte Harte Bursche überlebt einen Wolfsangriff (bei „Jeder Angriff“ auch Gift, Todeszauber und Jägerschuss) bis zum Ende der Folgenacht wie jeder Harte Bursche. Test in drunk.test.ts umgestellt („lets a masked tough guy survive …“). Die Aussage „Verdeckte Trunkenbold-Rollen haben weiterhin keine aktive Verteidigungsfähigkeit“ in GAMEHUB_WERWOLF_NARRATOR_API.md gilt für den Harten Burschen nicht mehr. Offen: ob der verdeckte Dorftrottel ebenso behandelt werden soll (heute zählt er bei der Abstimmung wie ein Dorfbewohner).
