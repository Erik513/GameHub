# Werwolf – technischer Einstieg für Claude Code

## Rollenumbau auf game/werewolf-roles (25.11.2026)

Phasen 0 bis 3 sind umgesetzt. Die zuletzt abgeschlossenen Aufgaben sind We-01-190 (Rollenkarte) und We-01-191 (Erzählschritte).

- Für rollenspezifische Kartenfähigkeiten, Effekte und Schrittbeschreibungen in der jeweiligen Datei unter src/business/games/werewolf/roles/ beginnen. Die Felder heißen cardAbilities, cardEffects und steps.
- describeNarratorCard in narratorCard.ts setzt die Karte zusammen. roles/cardEffects.ts definiert die Reihenfolge und gemeinsame Effekte. describeRoleStep in roleStep.ts ergänzt gemeinsame Schritte wie Tarnaufruf, Amulett und Abstimmung.
- Spielregeln und Nachtreihenfolge laufen weiterhin über die bisherigen Dateien. Die Oberfläche verwendet dieselben Rückgabestrukturen. Bei einem weiteren Umbau sind die Rollentabellen in Business und Presentation sowie narratorCard.test.ts und roleStep.test.ts die ersten Vergleichstests.
- Phase 4 (Mindestspielerzahlen und Rollenoptionen) und Phase 5 (Spielerzustände zentral ableiten) sind zurückgestellt. Der [Umbauplan](GAMEHUB_WERWOLF_ROLLEN_UMBAU_PLAN.md) beschreibt ihren Umfang.

Die vollständige Suite lief mit 1.784 bestandenen Tests durch. Die 28 gezielten Tests bestanden erneut nach den letzten Anpassungen.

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


Beschluss des Auftraggebers vom 21.11.2026 (We-01-54): Hexe und Magier sehen immer die angegriffene Person als Wolfsopfer, auch wenn das Amulett oder der Leibwächter den Angriff abgefangen hat. Der Zustand hat dafür das Feld `wolfTarget` (die angegriffene Person) neben `victim` (wer wirklich stirbt); Heilen prüft `wolfTarget`. Ein Angriff auf die abwesende Dorfmatratze geht weiter ins Leere (kein Opfer). Die frühere Aussage, sie sähen nach einem abgefangenen Angriff kein Opfer, ist ersetzt.

Beschluss des Auftraggebers vom 21.11.2026 (We-01-53): Die Einstellung „Rollen nach dem Ausscheiden“ (Aufdecken oder Geheim) entfällt. Das Spiel nennt nie die Rolle einer ausgeschiedenen Person (Ansagen enthalten nur Namen; `werewolfAnnouncement` liefert `{ name }`). Der Erzähler weckt nur Rollen, die noch leben; es gibt keine Tarnaufrufe für Tote mehr. Erhalten bleiben die Aufrufe für lebende Rollen mit verbrauchter Fähigkeit (Hexe ohne Tränke, Magier ohne Zauber, Bürgermeister nach dem Hammer) und für einen noch nicht enthüllten Trunkenbold. Wer am Tag ausscheidet, darf seine Rolle aufdecken, muss es aber nicht; das regeln die Spieler selbst, die App verlangt nichts. Die Gruppe leitet aus den Aufrufen der Nacht ab, wer fehlt. Der Jäger verrät sich durch seinen Schuss; das ist gewollt. Ältere Aussagen zu offener oder geheimer Aufdeckung und zu Tarnaufrufen für Ausgeschiedene sind damit ersetzt. Gespeicherte Entwürfe mit dem alten Feld werden weiter gelesen, das Feld wird ignoriert.

Aktueller Nachtablauf (We-03-68, 21.11.2026): Nicht gezogene Pool-Rollen und Zusätze werden übersprungen. Tarnaufrufe gelten nur für tatsächlich vorhandene verdeckte Rollen beziehungsweise verbrauchte Fähigkeiten. nightRolePool, nightItemPool und nightMayUseHammer sind entfernt. Änderungen sind im Logik-Arbeitsordner und gezielt im Werwolf-UI-Arbeitsstand übernommen. Die gewichtete variable Ziehung und Zahlenbeispiele stehen in [GAMEHUB_WERWOLF_VARIABLE_API.md](GAMEHUB_WERWOLF_VARIABLE_API.md); ältere widersprechende Tarn-/Gewichtungsaussagen sind ersetzt.

Aktueller variabler Modus (We-03-67, 20.11.2026): Die Wünsche 1–7 aus dem Abschnitt „Variable Rollen“ sind logisch implementiert. Muss-/Darf-Pools, Variantenmengen, ausgewählte Wolfszahlen und unabhängige 50-%-Zusätze ersetzen itemRange und die Wolfsberechnung nach Ziehung. Aktuelle Signaturen, Wahrscheinlichkeiten und UI-Metadaten: [GAMEHUB_WERWOLF_VARIABLE_API.md](GAMEHUB_WERWOLF_VARIABLE_API.md). Ältere gegenteilige Abschnitte sind historische Beschlussstände. Die Bedienoberfläche ist umgesetzt (We-01-32); die Ziehung beim Spielstart folgt mit We-01-52.

Aktueller Beschlussstand der zweiten Regelrunde (We-03-66, 20.11.2026): Amulett schützt nur gegen nächtlichen Wolfsangriff, Gift und Todeszauber. Kein Schutz bei Hammer, Abstimmung oder Jägerschuss. Liebeskummer allein löst keine Weitergabepflicht aus. Verliebte entscheiden frei; ein verdeckter Trunkenbold-Wolf wird weiterhin erst in Nacht drei enthüllt. Implementiert und geprüft; aktuelle Anbindung in GAMEHUB_WERWOLF_NARRATOR_API.md.

Neue Rollenregeln vom 20.11.2026 sind in We-03-65 implementiert und geprüft. Aktuelle Optionen und Amulett-Zeitfolge siehe GAMEHUB_WERWOLF_NARRATOR_API.md. Oberflächenanbindung erfolgt gesondert in We-01-48; keine UI-Dateien in diesem Logikschritt geändert.

Aktueller Logikstand vom 20.11.2026: Hammer-Neuordnung, Zielkatalog, Tarnskript, Ereignisprotokoll, Spielerprojektion und Rücknahme sind implementiert. Verbindlicher Anschluss für Claude: [Erzähler-API](GAMEHUB_WERWOLF_NARRATOR_API.md). Ältere Planungs-/Prüfabschnitte beschreiben ihren damaligen Stand. Browser-Speicherung, Navigation und UI bleiben gesonderte Integrationsarbeit.

Stand: 19.11.2026. Zusammen mit [UI-Spezifikation](GAMEHUB_WERWOLF_UI.md) und [Spielregeln](GAMEHUB_WERWOLF.md) lesen. Bestätigte Vorgaben, Entwürfe und offene Entscheidungen bleiben unterscheidbar. Keine neue UI aus dieser Datei ableiten.

## Richtiger Arbeitsstand

Die geprüfte Werwolf-Logik liegt im Arbeitsordner **`C:/Users/Kosta/Documents/Codex/2026-11-09/p/work/gamehub-branches/werwolf`**, Branch **`game/werwolf`**. Der Werwolf-Arbeitsstand wird lokal auf game/werwolf versioniert. Vor Übertragung git status prüfen; ein lokaler Commit ist nicht automatisch auf GitHub veröffentlicht. Neuere UI-Integrationen dieses Checkouts bleiben erhalten.

`C:/Users/Kosta/source/repos/GameHub` enthält parallel weiterentwickelte gemeinsame Oberfläche/Tabu. Dort sowie unter `work/dashboard` liegen aktualisierte Entwicklungsübersichten und Übergabedokumente, dadurch ist die neue Werwolf-Logik dort **nicht automatisch integriert**. Neuere gemeinsame Komponenten nicht durch ältere Dateien des Werwolf-Arbeitsordners ersetzen.

Zuerst `AGENTS.md`, `GAMEHUB_UI_RULES.md`, `GAMEHUB_NEW_GAME_GUIDE.md` und die drei Werwolf-Dokumente lesen. Quellcode/Kommentare Englisch, Entwicklung für den Auftraggeber Deutsch, sichtbare App-Texte Deutsch/Englisch über Übersetzungen.

## Wegweiser zu vorhandener Logik

Alle Pfade relativ zum oben genannten Werwolf-Arbeitsordner.

| Datei | Aufgabe / öffentliche Einstiege |
| --- | --- |
| `src/business/games/werewolf/configuration.ts` | `werewolfPlayerLimits`, `werewolfRoleMinimums`, `availableWerewolfRoles`, `availableWerewolfCounts`, `standardWerewolfCount`, `validWerewolfRoles`; Typen `WerewolfSettings`, `WerewolfSpecialRole`. Minima und Kombinationen hieraus lesen. `validWerewolfRoles` allein prüft nicht alle Item-/Variantenfreigaben. |
| `src/business/games/werewolf/fixedSetup.ts` | **Fester UI-Modus:** `resolveFixedWerewolfLineup(players, roles, settings)` für Vorschau/Validierung ohne Zufall; `createFixedWerewolf(playersText, narrator, random, roles, settings)` zum einmaligen Start. Ungültig → `null`. |
| `src/business/games/werewolf/automaticSetup.ts` | `resolveAutomaticWerewolfLineup` für automatische Empfehlung; `hasFeasibleAutomaticWerewolfLineup` prüft reine Machbarkeit über erlaubte Wolfszahlen. Kein Rendering und kein heimlicher Austausch der festen Auswahl. |
| `src/business/games/werewolf/variableSetup.ts` | **Variabler UI-Modus:** `analyzeVariableWerewolfSelection` ohne Zufall; `createVariableWerewolf` zum Start. `drawVariableWerewolfLineup` als niedrigerer Einstieg. Ergebnisse sind `{ok:true,...}` oder `{ok:false,reason}`. |
| `src/business/games/werewolf/balancedSetup.ts` | Ältere automatische Einstiege `createBalancedWerewolf`, `createRandomWerewolf`; übernehmen keine manuelle Wolfszahl. `createResolvedWerewolf` setzt die empfohlene Zahl. `createCheckedWerewolf` ist gemeinsamer interner Startbaustein mit Zufallsprüfung, **kein vollständiger UI-Konfigurationsvalidator**. |
| `src/business/games/werewolf/stateMachine.ts` | `WerewolfState`, `WerewolfEvent`, `transitionWerewolf`, `currentWerewolfRole`, `werewolfDrunkReveal`, `wakingPlayers`, `werewolfAnnouncement`, `getWerewolfWinner`. Reine Spiellogik, keine React-/Datenbank-Abhängigkeit. |
| `src/business/games/werewolf/lineupBalance.ts`, `balanceCalibration.json` | Punkte/Empfehlungsmodell; zusätzlich Forschungsfunktionen mit teilweise weiteren Wolfszahlen. Für den normalen UI-Start die festen/variablen Einstiege verwenden. Modellbewertung ist keine gemessene menschliche Gewinnwahrscheinlichkeit. |
| `src/business/shared/players.ts` | `parsePlayers`: Namen trimmen, Groß-/Kleinschreibung bei Dubletten ignorieren; Trenner Komma/Semikolon/Zeilenumbruch. Reihenfolge bleibt Sitzreihenfolge. |
| `src/presentation/game-kit/PlayerRosterContext.ts`, `PlayersSetup.tsx` | Vorhandene gemeinsame Spielerverwaltung wiederverwenden. Neueren Stand im Hauptprojekt beachten; die alphabetische Anzeige der Spielerauswahl ist keine Sitzordnung. |
| `src/app/gameCatalog.ts`, `src/presentation/taboo/tabooModule.tsx` | Bestehende Katalog-/Integrationsbeispiele; aktuelles Hauptprojekt und Spiele-Leitfaden vor Integration prüfen. Noch keine fertige Werwolf-Oberfläche/Modulregistrierung in diesem Arbeitsstand voraussetzen. |

## Konfiguration mit der Oberfläche verbinden

**Feste Rollen:** Spielerzahl ohne Erzähler, ausgewählte optionale Rollen und Partieoptionen an `resolveFixedWerewolfLineup` geben. Rückgabe enthält `settings.wolfCount` als tatsächlich gewählte Zahl und davon unabhängig `balance.recommendedWolfCount`. Fehlt die Auswahl, gilt zunächst `standardWerewolfCount`. Ein Wechsel der Empfehlung ersetzt keine gültige Auswahl. Rolle/Item/Platzkonflikt liefert `null`; keine stille Korrektur durchführen. Welche Bedienung einen Konflikt löst, bleibt gemäß UI-Spezifikation offen.

Nur wenn `availableWerewolfCounts(players)` mehrere Werte hat, den empfohlenen Zahlenbutton mit Rand und „empfohlen“ darunter kennzeichnen. Für 6/9/10/13 gibt es nur einen Wert. Freischaltgruppen im Raster aus den Mindestspielerzahlen ableiten. Die Pflichtseherin und automatische Auffüllung mit Dorfbewohnern sind bereits im Spieleinstieg enthalten. Anzahl Dorfbewohner = Spieler − gewählte Wölfe − 1 Seherin − optionale Rollenkarten; Amulett/Trunkenbold belegen keinen weiteren Platz.

**Variabel:** VariableWerewolfSelection besitzt requiredRoles, requiredItems, rolePool, roleOptions, roleRange (nur Darf-Familien), itemPool und wolfCounts. itemRange entfällt. analyzeVariableWerewolfSelection liefert Grenzen/Sperren, recommendVariableWerewolfCount bewertet nur Muss-Einträge. createVariableWerewolf zieht die Wolfszahl und Rollen/Varianten ohne Fairness-Korrektur; optionale Zusätze je 50 %. Start ausschließlich privat und einmalig. Vollständige Migration siehe GAMEHUB_WERWOLF_VARIABLE_API.md.

**Namen/Sitzordnung:** Erzähler aus der Teilnehmerauswahl abtrennen und als eigenen String übergeben. Die verbleibenden 6–20 Namen in bestätigter Sitzfolge als `playersText` übergeben. Nie die alphabetische Auswahlansicht als neue Sitzfolge übernehmen. Der Erzähler ist weder Rollenempfänger noch Nachbar für den Ermittler. Namen dienen der gegenwärtigen Logik als Identitäten; während der Partie nicht umbenennen oder sortieren.

## Laufende Partie verdrahten

Genau einen privaten `WerewolfState` als laufende Partie halten. Ereignisse an `transitionWerewolf(state,event)` übergeben und den zurückgegebenen Zustand verwenden. Ungültige/veraltete Aktionen lassen den ursprünglichen Zustand unverändert. Aktionsereignisse benötigen die **aktuelle `night`**, Abstimmungen zusätzlich die aktuelle `nomination`. Keine eigenen Opfer-/Siegberechnungen in React, keine direkten Zustandsmutationen und kein manuelles Hochzählen von Nächten.

Die zentrale Erzähleransicht rendert den aktuellen `status`; die folgenden Einträge sind Inhalte derselben Ansicht, keine Pflicht zu einzelnen Seiten. „Weiter“ muss die jeweils erlaubte Fachaktion auslösen, es existiert kein generischer `next`-Befehl.

| Zustand | Anzeige / einzureichendes Ereignis |
| --- | --- |
| `roles` | `currentWerewolfRole(state)` nur der angezeigten Person zeigen; nach tatsächlicher Betrachtung `roleSeen` mit `player`. Gehaltene Hochziehkarte gemäß UI-Vorgabe separat gestalten. |
| `amuletPass` | Übergabe `passAmulet` mit `target`. `mustPass` beachten. Eine Mitteilung zu Beginn (`amuletIntro`, `amuletReady`) gibt es seit dem 22.11.2026 nicht mehr; der Träger sieht das Amulett auf seiner Rollenkarte. |
| `cupid` / `lovers` | Zwei gültige Namen durch `bond` mit `players:[a,b]`; Kennenlernen durch `loversReady` abschließen. |
| `drunkReveal` / `drunkHunter` | `werewolfDrunkReveal(state)` privat anzeigen; Bestätigung `drunkReady`. Bei `drunkHunter` anschließend den echten Jägerschritt abwarten. |
| `mayor` | `hammer` mit `target` oder `null` für Nichtgebrauch. Kein zusätzliches doppeltes Stimmrecht in Hammer-Variante. |
| `bodyguard` / `nightGuest` | `protect` beziehungsweise `stayWith` mit `target`. Frühere Schutzperson und Selbstwahlregeln nicht umgehen. |
| `wolves` | Angriff `attack` mit `target`; eine Kennenlernphase ohne Angriff per `wolvesReady` fortsetzen. `null` nur dort einsetzen, wo der Fachablauf dies zulässt. |
| `seer` / `vision` | `inspect` mit `target`; Ergebnis `isWolf` privat zeigen, dann `closeVision`. |
| `investigator` / `investigation` | `investigate` mit `target` oder Verzicht `null`; Ergebnis `isWolfNearby` privat zeigen, dann `closeInvestigation`. Einmalfähigkeit, keine nächtlich unbegrenzte Untersuchung. |
| `witch` | Aktuelles `victim` und vorhandene `potions` beachten; `potions` mit `heal:boolean`, `poison:string|null`. |
| `magician` | `castSpells` mit `heal:boolean`, `kill:string[]`; begrenzte `spellsRemaining`. Nicht selbst aus `victim` einen zweiten heilbaren Fall erfinden. |
| `spellcaster` | `silence` mit `target` oder `null`; Selbstwahloption und nicht zweimal direkt dieselbe Person beachten. |
| `morning` | `werewolfAnnouncement(state)` für Namen/zulässige öffentliche Rollen nutzen; per `announceMorning` auflösen. Es können Jäger-/Trunkenbold-Zwischenschritte folgen. |
| `day` | `nominate` mit `nominees` (eins bis drei Personen); oder `endDay` ohne Abstimmung. |
| `vote` | `vote` mit aktueller `nomination` und `ballots` (Wähler zu gewählter Person, vollständig, nie für sich selbst). Bürgermeister mit doppelter Stimme zählt zweifach, der Dorftrottel wird vom Erzähler gesetzt; Gleichstand: einmal `round: 2`. |
| `exile` | `werewolfAnnouncement(state)` beachten; `announceExile` führt die Auflösung durch. Amulett kann den Tod verhindern. |
| `hunter` | `shot` mit `target`; `null` nur bei freiwilligem Schuss. Folgeopfer und anschließenden Zustand von der Logik übernehmen. |
| `finished` | Gewinneransicht öffnen. `winner` ist `village` oder `wolves`; `tannerWinner` gegebenenfalls zusätzlich berücksichtigen. |

Die Union `WerewolfEvent` ist die verbindliche Parameterdefinition. Die Tabelle ersetzt keine Zielvalidierung; manche Schritte erlauben bestimmte Null-/Verzichtsaktionen nur unter Bedingungen. Der Zielkatalog ist nun in selectors.ts implementiert: validTargets, validNominators, validSeconders und votingPlayers. Keine Regeln in React nachbauen.

`wakingPlayers(state)` liefert die tatsächlich handelnden Rollenpersonen. nightScript überspringt nicht gezogene Rollen und Zusätze; vorhandene verdeckte/tote Rollen bei geheimer Aufdeckung sowie verbrauchte Fähigkeiten behalten Tarnaufrufe. Pool-Metadaten wurden in We-03-68 entfernt. Anzeige verwendet active/cover/skip; nightCall nur mit acknowledgeCall bestätigen.

## Zustandsdaten für Kreis, Übersichten und Ergebnis

| Anzeige | Vorhandene Grundlage / Grenze |
| --- | --- |
| Spieler, Rolle, lebend/tot | `players`, `alive`; tote Person gehört weiterhin zu `players`. Tatsächliche Rolle ist geheim, `currentWerewolfRole` berücksichtigt Trunkenbold bei privater Rollenverteilung. |
| Liebespaar | `lovers`; keine eigene vorgezogene Spielendeprüfung ergänzen. Sieg richtet sich weiterhin nach den tatsächlichen Seiten. |
| Ressourcen / Effekte | `potions`, `spellsRemaining`, `hammerUsed`, `investigationUsed`, `silencedPlayer`, `protectedPlayer`, `hostPlayer`. Nicht jeder Wert ist während jeder Phase gleichbedeutend mit einem aktiven Effekt. |
| Amulett / Trunkenbold | `amulet:{holder,mustPass}|null`, `drunk:{player,revealed}|null`. Grünrahmen bei Tod als Trunkenbold und der Sonderfall Jäger benötigen noch eine abgestimmte historische Darstellung. |
| Verzögerter Tod | `toughGuyDiesOn` plus tatsächlicher Harter-Bursche-Spieler. Todeszeitpunkt von der Zustandsmaschine bestimmen lassen. |
| Angriff / Opfer | Phasenabhängig `victim`, `poisoned`, `spellVictims`, `nightDeaths`; daraus lässt sich nicht ohne zusätzliche Festlegung jede gewünschte rote Markierung vor/nach Rettung rekonstruieren. |
| Öffentliche Bekanntgabe | `werewolfAnnouncement` respektiert `settings.revealRoles`. Die vollständige private Rollenliste niemals als öffentliche Bekanntgabe verwenden. `shotDeaths` ist kein dauerhafter Ereignisverlauf und nicht bei jedem Rendern erneut als neue Meldung behandeln. |
| Gewinner | Nur bei `status === "finished"` auf `winner` zugreifen. Wolfsgleichstand beendet die Partie zugunsten der Wölfe. Ein siegreicher Gerber ist zusätzlich in `tannerWinner` festgehalten; sein Ausscheiden beendet nicht selbst die gesamte Partie. |
| Todesursache + handelnde Person | Historische Fakten sind jetzt in state.history mit Aktions-, Verletzungs- und Todesdatensätzen einschließlich Ursachen/handelnden Personen vorhanden. describePlayers liefert den Todeseintrag pro Person. Vollständige Verlaufsoberfläche weiterhin zuletzt. |

**Gewinneransicht ist erforderlich (`We-01-30`). Ihre Gestaltung plant der Auftraggeber erst am Ende mit Claude Code.** Jetzt keine Anordnung, Zusatzbuttons oder Layoutvorgaben erfinden. Der vorhandene Endzustand ist ihr technischer Anschluss; eine Rollenauflösung nach Spielende ist nicht allein durch die private Datenverfügbarkeit freigegeben.

## Schichten, Daten und noch offene Entscheidungen

Es gibt für Werwolf aktuell keine benötigte separate Datenbank für einzelne Züge. Die Business-Funktionen erzeugen und verändern einen privaten In-Memory-Partiezustand. Gemeinsame gespeicherte Spieler über bestehende Schnittstellen verwenden. Keine neue Parallelverwaltung, externe Partiedatenbank oder Multiplayer-Synchronisierung ergänzen. Lokales Fortsetzen auf dem Erzählergerät ist inzwischen beschlossen; seine UI-/Speicheranbindung übernimmt Claude.

Bestätigte Entscheidungen sind im neueren Claude-Plan festgehalten: Rücknahme per Zustandsstapel, Abbruch nach Rückfrage mit erhaltener Vorbereitung, lokale Fortsetzung auf dem Erzählergerät und Tarnaufrufe je Rollenaufdeckung. Die reinen Logikschnittstellen für Rücknahme, Tarnung und Anzeige sind fertig; UI-Bedienung und lokale Speicheranbindung werden von Claude umgesetzt. Offen bleiben insbesondere konkrete Symbol-/Farbprioritäten und variable Bedienungsdetails. Vollständige Verlaufsoberfläche ausdrücklich zuletzt.

## Prüfung und Abnahme

Am 19.11.2026: **253 gezielte Tests bestanden**, geprüfte Business-Module **99,54 % Zeilen / 97,48 % Zweige**; neuer fester Einstieg **100 % Zeilen/Zweige**. TypeScript, ESLint der geänderten Dateien und Business-Schichtprüfung erfolgreich. Forschungs-/Massensimulationsläufe wurden hierfür nicht wiederholt.

```powershell
node node_modules/vitest/vitest.mjs run --configLoader runner --coverage --coverage.include='src/business/games/werewolf/{stateMachine,configuration,lineupBalance,balancedSetup,automaticSetup,variableSetup,fixedSetup}.ts' --coverage.reportsDirectory=coverage/ui-handoff src/business/games/werewolf --exclude '**/balance.test.ts' --exclude '**/simulation.test.ts'
node node_modules/typescript/bin/tsc -b --pretty false
node scripts/check-business-boundaries.mjs
node scripts/sync-dashboard.mjs --check
```

Neue UI in Deutsch/Englisch, auf kleinen und großen Displays, mit Sichtschutz und zustandsbewahrenden Ansichtswechseln prüfen. Massensimulationen nicht bei jedem UI-Schritt neu starten; Archive/Audit unter `docs/simulations` verwenden. Die Entwicklungs-HTML muss die aktuellen Werwolf-Aufgaben einschließlich tatsächlich offener UI-Arbeit zeigen; Hauptprojekt und gemeinsame Dashboard-Kopie gezielt mitpflegen und andere Spiele bewahren.


## Hammer-Änderung vom 20.11.2026 – implementiert

Der Bürgermeister mit Hammer erwacht nach dem Magier und vor dem Spellcaster. Er kennt keine laufenden Nachtopfer und darf jede Person wählen, die zu Beginn der Nacht lebte, außer sich selbst. Auch ein bereits als Nachtopfer bestimmter Bürgermeister darf handeln. Ein Werwolf wird vom Hammer getroffen, selbst wenn bereits andere tödliche Angriffe gegen ihn vorliegen; jede Person stirbt nur einmal. Das Amulett schützt nicht vor dem Hammer, auch keinen getroffenen Werwolf. Bei Wahl eines Nichtwerwolfs stirbt der Bürgermeister durch die Fehlentscheidung, die Zielperson bleibt vom Hammer unberührt. Die Fehlentscheidungsstrafe wird nicht vom Amulett abgewehrt; ein verbundener Liebespartner stirbt mit. Todesfälle durch Hammer, Fehlentscheidung und dadurch ausgelöste Partnertode sind nicht heilbar. Bereits ausgeführte Nachtaktionen bleiben wirksam; gemeinsame Auflösung und Bekanntgabe am Morgen.

We-03-63 ist seit 20.11.2026 implementiert: Hammer nach Magier, Zielmenge vom Nachtbeginn, gemeinsame Todesauflösung und Überschneidungen geprüft. Magierheilung wurde nicht erweitert. Ziele, Tarnskript, Protokoll und Rücknahme siehe GAMEHUB_WERWOLF_NARRATOR_API.md.


### Bestätigter Zeitpunkt des Amulettschutzes

Präzisierung des Auftraggebers zum Amulett (aktuelle zweite Regelrunde): Entscheidend ist der Besitzer im Moment eines nächtlichen Wolfsangriffs, Gifts oder Todeszaubers. Eine frühere Abwehr bleibt nach der Weitergabe wirksam; neue Besitzer werden nicht rückwirkend gerettet. Hammer, Tagesabstimmung und jeder Jägerschuss umgehen das Amulett unabhängig vom Besitzer. Liebeskummer und bereits ausgelöste Verwundungen werden ebenfalls nicht abgewehrt. Nur ein tatsächlich abgewehrter Nachtangriff erzwingt die Weitergabe; bei Liebeskummer bleibt Behalten oder Weitergeben freiwillig.


## Umsetzung der Nacht-Aufgabe (We-03-68, 21.11.2026)

Die Nachtlogik ist umgesetzt und im Werwolf-UI-Arbeitsstand unter C:/Users/Kosta/source/repos/GameHub übernommen. Keine UI-Datei oder Übersetzung wurde geändert. Geänderte Logik: nightScript.ts, stateMachine.ts (nur entfernte Match-Felder), balancedSetup.ts und createVariableWerewolf in variableSetup.ts (keine Pool-Metadaten mehr). Tests: nightScript.test.ts neu, narrator.test.ts und variableSetup.test.ts angepasst. Claudes familiesForWolves/familyChances/pickFamilies bleiben unverändert.

Die neuen Prüfungen decken nicht gezogene Rollen, veraltete gespeicherte Pool-Felder, vorhandene verdeckte Rollen, Trunkenbold, Lehrling, Hammer-Varianten und den echten Phasenablauf ab. Ein Seher-Lehrling wird nicht mehr angekündigt, wenn keiner mitspielt. Vorhandene nightCall-/acknowledgeCall-Schritte bleiben für legitime Tarnaufrufe erhalten.

431 Werwolf-Tests inklusive 100 kompletter Partien und Ziehungsprüfungen bestanden. Nachtmodul 100 % Zeilen/Zweige; geprüfte kritische Logik insgesamt 99,73 % Zeilen / 98,15 % Zweige. Typprüfung im Logik-Arbeitsordner, ESLint, Format und Schichtprüfung erfolgreich. Breiter Testlauf dort: 1.091 Tests; aktueller UI-Arbeitsstand: 1.472 Tests erfolgreich. Lange Forschungs-/Balance-Simulationen ausgenommen. Gesamt-Typprüfung im UI-Arbeitsstand meldet fünf nachweislich vorbestehende UI-Fehler (auch mit ursprünglichen Logikdateien reproduziert); Übergabe enthält Fundstellen. Keine UI-Fehler in dieser Aufgabe verändert.

### Unabhängige Typfehler im aktuellen UI-Arbeitsstand für Claude

Mit einem Compiler-Dateiüberlagerungstest gegen die ursprünglichen Business-Dateien reproduziert; die tatsächlichen UI-Dateien wurden dafür nicht geändert:

- src/presentation/werewolf/VariableRoles.test.tsx:78 – it.each-Zeile mit vier Werten, Callback nur drei Parametern (TS2345).
- src/presentation/werewolf/VariableRoles.tsx:138 – dragging.drag möglicherweise undefined (TS18048).
- src/presentation/werewolf/WerewolfGame.test.tsx:15, :252 und :299 – erforderliche GameScreenProps cardLanguage und onCardLanguageChange fehlen (TS2769).

Die fünf Typfehler sind am 21.11.2026 behoben; die Gesamt-Typprüfung (`tsc -b`) ist wieder grün. Die Logik-Typprüfung und alle 1.472 normalen Tests im UI-Arbeitsstand bestehen. Lange historische Forschungs-/Balance-Läufe wurden nicht erneut gestartet. Es wurde weder committed noch gepusht.
## Logikprüfung vor dem ersten Push (We-03-72, 25.11.2026)

Branch: game/werewolf-ui. Geprüft wurden Zustandsmaschine, Abstimmung, Rollenabfragen, Nacht-Skript, Schrittbeschreibungen, Rollendefinitionen, Karten- und Übersichtsselektoren sowie Erzählerführung einschließlich Rücksprung, Stimmen und Ende. Basis sind die Änderungen ab „Ursachen je Person“. Phase 4 (Rollenkonfiguration) ist laut Umbauplan zurückgestellt. Phase 5b liegt in der Oberfläche und war nur an der Schnittstelle relevant.

| Befund | Auswirkung und Fundstelle |
| --- | --- |
| Altes Giftsymbol in der neuen Nacht | Der Statuswechsel übernimmt die letzte Auswahl per Spread. roles/witch.ts liest das alte Feld poisoned auch im neuen Nachtstatus. Der Slot erscheint in Nacht 2 noch vor der Wahl der Wölfe. |
| Dorfmatratze rettet den Gastgeber, aber sein Slot meldet es nicht | Die Zustandsmaschine setzt wolfTarget auf die Dorfmatratze, die den Angriff übernimmt. Der Slot guestSaved vergleicht wolfTarget mit dem Gastgeber und erhält so nie den Treffer im normalen Umleitungsfall. Für die Korrektur die ursprüngliche Wolfswahl und das Ziel für die Heilrollen getrennt auswerten. |
| Liebeskummer fehlt in der Spielerübersicht am Morgen | Der Guide zeigt Liebeskummer bereits in der Todesvorschau. selectors.ts setzt dieselbe Person auf tot, liefert ihre Ursache aber erst nach Bestätigung aus dem Protokoll. Vorher fehlt sie in der Übersicht. Derselbe Projektionspfad für die nächtliche Hammerfehlwahl und das verzögerte Sterben des Harten Burschen sollte beim Fix mit geprüft werden. |
| Der Guide meldet am Beginn der nächsten Nacht alte Stille | selectors.ts prüft silencedNight, narratorGuide.ts prüft nur den Namen. Die Alt-Wahl muss als Einschränkung der Alten Vettel gespeichert bleiben. |
| Stimmensummen können eine unmögliche Bürgermeisterstimme enthalten | stateVoting.ts prüft Summe und Maximum, akzeptiert aber 2:1:1 mit dem Bürgermeister als einzigem Empfänger von mindestens zwei Stimmen, obwohl er seine Doppelstimme nur gemeinsam und nur an wen anders abgeben darf. Die Guide-Auswahl der Bonusstimme fängt den Beispielfall ab. Der öffentliche Reducer-Pfad voteCount lässt ihn zu. |

Alle fünf Befunde sind in logicAudit.test.ts reproduziert und beim normalen Lauf als erwartete Fehlschläge markiert. Bei direkter Ausführung als normale Tests scheiterten alle fünf an der jeweiligen fachlichen Erwartung. Vor der Prüfung bestanden 599 Werwolf-Logiktests. In dieser Prüfung wurden weder Spielregeln noch Produktionslogik noch Absicherungs-Snapshots bearbeitet. Die Korrekturen sind offen.

Weitere Prüfrisiken: Die Zustandsmaschine und der Guide haben getrennte Eintrittspunkte für Spielaktionen. vote mit Stimmzetteln bildet bei einer einzelnen Nominierung keine Nein-Stimmen ab, während der aktuelle Guide voteCount mit Ja-Stimmen nutzt. Eine Zusammenführung erfordert eine Entscheidung über alte Aufrufer und Simulationen. Die historische Balance-Simulation gehört nicht zur Freigabeprüfung. Die Geschäftslogik für den Magier-Fragenablauf wurde nicht geändert (Abstimmung mit Claude über We-01-136).

## Spielstände ab Format 2 (We-03-73, 25.11.2026)

Branch: game/werewolf-ui. narratorGame.ts akzeptiert Format 1 und 2 und schreibt Format 2. Fehlende inspections beginnen leer. healedPlayer, spellHealedPlayer, protectedNight, hostNight und silencedNight erhalten bei fehlenden Werten null. Bereits gespeicherte neue Werte bleiben erhalten; das alte inspectedPlayer wird entfernt. Alte Marken ohne vollständige Zuordnung werden nicht rekonstruiert. Die alten Zielnamen für Leibwächter, Dorfmatratze und Alte Vettel bleiben für das Spiel erhalten.

Die Migration gilt für den aktuellen Zustand, alle Rücksprungstände und die Fortsetzung eines Tarnaufrufs. Beim JSON-Laden stellt sie Spielerreferenzen je Zustand aus der bestehenden Sitzliste wieder her. Andernfalls geht etwa der Gerber-Sieg beim Fortsetzen unmittelbar vor dem Bekanntgeben seines Ausschlusses verloren, weil das gespeicherte Opfer von der Person in alive eine getrennte Objektkopie ist. Der Spielablauf und die Regel für den Gerber selbst wurden nicht geändert.

narratorGame.test.ts lädt ein gespeichertes Spiel der Version 1, setzt einen Tarnaufruf fort, spielt über den Morgen zum Tag, prüft erneut Zurück und lädt die Erzähler-Haltepunkte. Weitere Tests sichern vorhandene Felder aus Version 1 und den Gerber-Sieg nach Neuladen. Bestehende Aufrufer von parseSavedWerewolfSession, serializeWerewolfSession und savedTrailOf bleiben kompatibel. In useWerewolfSession.ts kann Claude bei Gelegenheit den Kommentar zur Versionsbehandlung aktualisieren. Für die Migration ist keine UI-Anpassung erforderlich.

Prüfstand: Breiter Lauf mit 1.797 bestandenen Tests und fünf erwarteten Fehlschlägen aus We-03-72. Danach gezielter Lauf nach dem zusätzlichen Erhaltungstest mit 13 bestandenen Tests und denselben fünf erwarteten Fehlschlägen. Die Abdeckungsschwellen sind erfüllt (gesamt 97,45 % Zeilen und 92,65 % Zweige). Typprüfung, ESLint und Formatprüfung der geänderten Dateien sowie Schichtprüfung bestanden. Die historischen Forschungsmessungen wurden nicht wiederholt.

Hinweis für Claude zu We-01-136: NarratorMagician.test.tsx und NarratorPlaythrough.test.tsx bestanden, meldeten aber in der Magieransicht doppelte React-Schlüssel (killKilled). Die Meldung betrifft die Darstellung mehrerer Todeszauber und wurde im Rahmen dieses Logikauftrags nicht bearbeitet.

## Bürgermeister-Stimmensummen und alte Wolfswahl (We-03-74, 25.11.2026)

Branch: game/werewolf-ui. Befund 5 aus We-03-72 und die Nacharbeit an We-03-73 sind erledigt.

- stateVoting.ts prüft bei mehreren Nominierten, ob die Doppelstimme als ein Stimmzettel vollständig an dieselbe zulässige Person gehen kann und ob die restlichen Einzelstimmen danach ohne Selbstwahl verteilbar sind. Ist der Bürgermeister bei einer einzelnen Nominierung der einzige Stimmberechtigte, sind nur null oder zwei Ja-Stimmen möglich. Stumme oder verdeckte Bürgermeister erhalten wie bisher keine Doppelstimme.
- narratorGuide.ts prüft bei mehreren Nominierten zusätzlich die ausgewählte Zuordnung der Doppelstimme. Die Struktur von voteCount und die Protokollierung der Stimmen ändern sich nicht. Die Oberfläche braucht dafür keine Anpassung. Ungültige Summen lassen sich über das vorhandene canContinue nicht bestätigen.
- narratorGame.ts übernimmt ein vorhandenes wolfChoice, auch explizites null. Fehlt das Feld, stellt der Loader die ursprüngliche Wahl aus dem jüngsten protokollierten Wolfsangriff derselben Nacht wieder her. Ohne passenden Eintrag bleibt der Wert null. Das Heilziel wolfTarget kann bei der Dorfmatratze eine andere Person sein und wird nicht zur Ableitung verwendet. Die Wiederherstellung gilt auch für Rücksprungstände und Fortsetzungen von Tarnaufrufen. Speicherformat 2 bleibt gültig.
- logicAudit.test.ts führt jetzt alle fünf Befunde als normale Regressionstests aus. Der Bürgermeister-Test deckt auch die gültige Gegenprobe, den letzten Stimmberechtigten und die falsche Zuordnung im Guide ab. narratorGame.test.ts prüft einen alten Spielstand beim umgeleiteten Wolfsangriff, Zurück und Nachtbeginn.
- Breiter Abdeckungslauf mit 1.809 bestandenen Tests (97,46 % Zeilen und 92,68 % Zweige). Nach Umstellung der Protokollsuche auf die vom TypeScript-Projekt unterstützten Sprachmittel bestanden 33 gezielte Tests, Typprüfung, ESLint, Format- und Schichtprüfung. Oberfläche und Absicherungs-Snapshots waren kein Teil der Änderung.

## 2026-12-24 Konfiguration kompakter (We-01-256, Al-08-22, Branch `gamehub/werewolf-settings`)

- Oberfläche: `CoreBlock` sind drei Zeilen; feste Rollen als Raster (`ww-list`), Rollen mit Varianten über beide Spalten; `ConfigSettings` (neu) hält Erzähler und Töne, `GeneralSettings` liefert `AttackChoice` und `NarratorChoice`. Spielregeln bleiben gleich.
- Schnittstelle: `werewolfSounds.ts` mit `WerewolfSoundsContext` (`ambience`, `roles`, `signals`), gespeichert unter `werewolf.sounds`. Ausgewertet wird er in `useNarratorCues`; diese Änderung liegt bei der Sound-Sitzung und ist in diesem Commit nicht enthalten.
- Gemeinsam: Gruppen aus Knopf und Aufliegendem tragen `kit-press`.
- Prüfungen: tsc, ESLint, Oberflächen- und i18n-Tests (801), Browser-Tests (68 grün, 40 übersprungen).

## 2026-12-24 Rollenverteilung und wahre Rolle (We-01-257, We-01-258, Branch `gamehub/word-lists`)

- `ReadyBox` zeigt nur noch Titel und Hinweis. Der Satz `guide.day.villageSleeps` bleibt am Ende des Tages; für die erste Nacht kommt er in die Nacht-Szene (Sound-Sitzung).
- `ww-truerole` hat keinen eigenen Kasten mehr, nur den abgedunkelten Hintergrund; die Karte ist höchstens telefonbreit.
- Spielregeln bleiben gleich.

## 2026-12-24 Konfiguration in Boxen (We-01-259, Branch `gamehub/word-lists`)

- `CoreBlock` bekommt `modeChoice` als erste Zeile; `FixedRoles` und `VariableRoles` haben kein `modeSwitch` mehr.
- Feste Rollen: Zusätze und Rollen je in `ww-rolebox`, die letzte Box füllt die Höhe. Zeilenabstand über `--ww-row-gap`.
- Die Kompaktregeln für niedrige PC-Fenster entfallen; die Rollenliste scrollt dort. Spielregeln bleiben gleich.

## 2026-12-24 Abstimmung beim fortgeschrittenen Erzähler (We-01-260, Branch `gamehub/word-lists`)

- Nur Oberfläche, die Spiellogik bleibt gleich: `VoteInput.tsx` zeigt die Nominierten in denselben Zeilen wie mit Zahlen, `NarratorView.tsx` übergibt die Stimmentabelle auch hier und zeigt „Noch kein Ergebnis“.
- `VoteProps.result.question` ist optional und fehlt bei einer Person; der Schlüssel `resultQuestionSingle` ist entfernt, `resultNone` neu.

## 2026-12-24 Ergebniszeile der Abstimmung (We-01-261, Branch `gamehub/word-lists`)

- Nur `werewolf-vote.css`: Die Zeile mit den drei Ergebnissen hat keine feste Höhe mehr. Verhalten bleibt gleich.

## 2026-12-24 Farbige Kästchen bei den Toten (We-01-262, Branch `gamehub/word-lists`)

- `GuidePlainBox.tsx`, `GuideSummary.tsx`, `werewolf-morning.css`: Amulett und Gerber-Pokal nutzen die Zustandsfarben aus `stateLook`. Fähigkeiten (Symbol mit Kreis) bleiben ohne Farbe. Verhalten bleibt gleich.

## 2026-12-25 Zurück nur eine Rolle (We-01-263, Branch `gamehub/word-lists`)

- `takeBackResult` und `undoDayVote` in `narratorGuide.ts` entfernten beziehungsweise verschoben die Schritte mit der Marke `returned`. Beide nutzen jetzt `rewound`: unbekannt gewordene Schritte fallen weg, die Marke bleibt am wieder offenen Schritt.
- Keine Schnittstellen- oder Oberflächenänderung. Während einer laufenden Abstimmung ist „Zurück“ weiterhin immer möglich (Abbruch).
- Ein bereits gespeichertes Spiel, das die Marke verloren hat, bekommt sie beim nächsten Zurücksprung neu.

## 2026-12-25 Zurück überall eine Seite (We-01-264, Branch `gamehub/word-lists`)

- `backIsBlocked` in `guideBack.ts` gilt jetzt auch für die Rollenverteilung und den Startschritt (Vorgabe des Auftraggebers, ersetzt das freie Zurück aus der Verteilung). Die eben angesprungene Seite trägt `returned` und sperrt „Zurück“.
- Ausnahme wie bisher: Eine laufende Abstimmung lässt sich immer abbrechen.
- Keine Schnittstellenänderung; der Zurück-Knopf wird nur öfter ausgegraut.

## 2026-12-25 Gleichstand, Legende, Abstimmungsabbruch (We-01-265 bis -267, Branch `gamehub/word-lists`)

- `canLead` (stateVoting.ts) prüft, ob die genannten Personen mit allen Stimmen gemeinsam vorn liegen können; `outcomeVote` weist sonst ab, `GuideView.voteLeaderChoices` sperrt die Knöpfe (`VoteInput`, `result.disabled`).
- `useWholeGridRows` misst neu, wenn ein Nachbarelement der Liste (Legende) seine Höhe ändert. Nicht im Browser angesehen.
- `backGuide`: Der Abbruch einer Abstimmung setzt keine Marke `returned`.
- Die Stumm-Anzeige war richtig: Sie erscheint nur bei lebenden Personen.

## 2026-12-25 Trunkenbold beim erfahrenen Erzähler (We-01-268, Branch `gamehub/word-lists`)

- `isAutomaticBox` (experiencedFlow.ts) nahm beim `drunkReveal` alle Kästen aus. Jetzt bleibt nur „wahre Rolle zeigen“ eine Aufgabe; Wecken geschieht von selbst.

## 2026-12-25 Feste Karte beim Trunkenbold (We-01-269, Branch `gamehub/word-lists`)

- `DealCard` übergibt bei `open` kein `onToggle` mehr an `RevealCard`; damit entfallen Drehung und Kartenton.

## 2026-12-25 Kreuz gehört zur Karte (We-01-270, Branch `gamehub/word-lists`)

- `TrueRoleWindow` fasst Kreuz und Karte in `.ww-truerole__card` zusammen; gedrückt wird der ganze Kasten kleiner, nicht nur die Karte.

## 2026-12-25 Augen gehen mit dem Grabstein (We-01-271, Branch `gamehub/word-lists`)

- `describePlayers` (selectors.ts) zählt Markierungen nicht mehr, deren Urheber gerade als tot angesagt ist. Gilt auch für den Ermittler.

## 2026-12-25 Endbildschirm: Legende weiter unten (We-01-272, Branch `gamehub/word-lists`)

- `werewolf-narrator.css`: Der Ergebniskasten hat beim Werwolf-Ende keinen Zeilenabstand und der „Zurück“-Knopf keinen oberen Rand mehr. Nur Darstellung.

## 2026-12-25 Spiel beenden im Einstellungsfenster (Al-08-32, Branch `gamehub/word-lists`, alle Spiele)

- `game-kit/GameBar.tsx` zeigt keinen Beenden-Knopf mehr; `onEnd` geht an `GameSettingsButton`, das den `EndGameButton` (ohne `compact`) in seinem Fenster zeigt. Das Zahnrad erscheint, sobald `onEnd`, `onRules` oder Ton vorhanden ist.
- Neue Spiele übergeben nur `onEnd` an die Leiste beziehungsweise melden sich über `useGameChrome` an. Spiellogik unverändert.
- Prüfungen: TypeScript, ESLint, Prettier, Oberflächen- und Übersetzungstests.

## 2026-12-25 Spieler nacheinander eingeben (Al-08-33, Branch `gamehub/word-lists`, alle Spiele)

- `game-kit/PlayerAdder.tsx` und das Namensformular in `game-kit/PlayerRosterButton.tsx` setzen nach dem Hinzufügen den Fokus zurück ins Feld. Nur Oberfläche.

## 2026-12-26 Zusammenfassung mit eingekreisten Symbolen (We-01-273, Branch `gamehub/word-lists`)

- `werewolf/GuideSummary.tsx`: Gerber-Sieg und behaltenes Amulett nutzen `WerewolfSymbol` mit `ring`. Übersicht und Morgenkasten behalten die farbigen Zustandsfelder. Nur Darstellung.

## 2026-12-26 Ursache der Wunde beim Harten Burschen (We-01-274, Branch `gamehub/word-lists`)

- Neu `causesOfDeath(sources)` in `business/games/werewolf/eventLog.ts`: nimmt bei einem Tod durch Verwundung auch `attackCause` mit. `selectors.ts` (Übersicht) und `narratorGuide.ts` (Morgenkasten) nutzen es; die Ursachenliste kann dadurch zwei Einträge haben (zum Beispiel `witchPoison`, `toughGuy`). Regeln und gespeicherte Spielstände unverändert.

## 2026-12-26 Protokoll des letzten Spiels (We-01-275, Branch `gamehub/word-lists`)

- Neu `business/games/werewolf/gameArchive.ts`: `archiveWerewolfGame(state)` liefert Spieler mit Rolle, Sieger (oder null) und `history`; null, solange nur Rollen angesehen wurden.
- `presentation/werewolf/useWerewolfSession.ts` schreibt das vor `end` und vor einem neuen `start` unter `werewolf.lastGame` (localStorage `gamehub.settings.werewolf.lastGame`).
- Noch keine Anzeige in der App. Nachsehen in der Browser-Konsole: `JSON.parse(localStorage.getItem("gamehub.settings.werewolf.lastGame"))`.

## 2026-12-26 Trennlinie der Spielleiste (Al-08-34, Branch `gamehub/word-lists`, alle Spiele)

- `styles/kit-setup.css`: Jede `.kit-game-bar`, auch die innerhalb eines Spielbildschirms, hat die Linie über die ganze Fensterbreite (`::before`) und die Höhe der App-Kopfzeile. Die eigene Linie in `kit-desktop.css` entfällt. Nur Darstellung.

## 2026-12-26 Trennlinie so breit wie der Inhalt (Al-08-35, Branch `gamehub/word-lists`, alle Spiele)

- Löst die durchgehende Linie aus Al-08-34 ab. `styles/global.css`: eine gemeinsame `::after`-Regel für `.site-header` und `.kit-game-bar` übernimmt das seitliche Padding der Leiste und malt nur den Inhaltsbereich. Höhe der Spielleiste bleibt. Nur Darstellung.
