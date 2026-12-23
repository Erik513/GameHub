# GameHub – Imposter

## Aktueller Stand nach Fehlerbehebung am 23.11.2026

Imposter: Ungültige Abstimmungsmodi, Hinweiseinstellungen und Zufallswerte erzeugen keine Partie mehr. Dauerhafte Tests decken erfolgreichen letzten Rateversuch, geheimen Frühgleichstand und erfolgreiche Stichwahl ab. Die öffentlichen Schnittstellen bleiben erhalten; ungültige Konfiguration liefert null.

11 Tests bestanden; TypeScript und ESLint erfolgreich; Coverage der Zustandsmaschine: 100 % Zeilen und Zweige.

Die darunter aufgeführten Prüfberichte beschreiben den damaligen Fundstand; maßgeblich für die behobenen Punkte ist dieser aktuelle Abschnitt. Umsetzung: `C:/Users/Kosta/Documents/Codex/2026-11-09/p/work/gamehub-branches/imposter` auf `game/imposter`.


## Einrichtung

- Die Gruppe spielt lokal an einem Handy. Für die erste Version sind mindestens drei Personen und ein zufällig ausgewählter Imposter vorgesehen.
- **Abstimmung:** gleichzeitig am Tisch zeigen oder geheim am Handy abstimmen.
- **Imposter-Hilfswort:** an oder aus. Ist es aktiv, sieht nur der Imposter ein separates Hilfswort zum gesuchten Begriff. Beispiel für einen Kartenentwurf: **Kino** mit dem Hilfswort **Freizeit**.

## Rollen ansehen

1. Oben steht, wer das Handy gerade ansehen darf, zum Beispiel **Lea ist dran**. Die Rolle ist durch ein Panel verdeckt.
2. Die Person drückt das Panel, hält es fest und schiebt es nach oben. Darunter sehen die regulären Spieler den gemeinsamen Begriff. Beim Imposter steht **Imposter** und, falls aktiviert, das Hilfswort.
3. Sobald die Person loslässt, fährt das Panel wieder nach unten und verdeckt den Inhalt. Auch bei einem abgebrochenen Wisch oder beim Wechsel in den Hintergrund wird der Inhalt sofort verdeckt.
4. Mit **Weiter** wechselt die App zur nächsten Person. Der Button ist nach dem Ansehen und erneuten Verdecken verfügbar. Die nächste Rolle bleibt verdeckt, bis die nächste Person das Panel selbst hochschiebt.

## Hinweisrunden und Abstimmung

- Rollen und geheimer Begriff bleiben über alle Hinweisrunden derselben Partie gleich.
- Eine zufällig bestimmte Person beginnt. In jeder Hinweisrunde nennt jede Person reihum genau einen Begriff, der zum geheimen Wort passen soll. Der Imposter versucht, einen glaubwürdigen Begriff zu nennen.
- **Nach der ersten Hinweisrunde** entscheidet die Gruppe, ob sie schon abstimmt oder direkt die zweite Hinweisrunde startet. Ein eindeutiges Ergebnis der frühen Abstimmung führt zur Auflösung. Bei Gleichstand geht es mit der zweiten Hinweisrunde weiter.
- **Nach der zweiten Hinweisrunde** entscheidet die Gruppe zwischen der finalen Abstimmung und einer zusätzlichen dritten Hinweisrunde. Nach der dritten Hinweisrunde folgt die finale Abstimmung verpflichtend.
- Beim Zeigen stimmen alle gleichzeitig auf ein Signal ab. Bei geheimer Abstimmung wird das Handy für die Stimmabgabe herumgereicht. Die App zeigt die Stimmen erst nach Abschluss gesammelt an.
- Wird eine andere Person beschuldigt, gewinnt der Imposter. Wird der Imposter gefunden, darf er den Begriff einmal mündlich raten. Bei einem Treffer gewinnt er, sonst gewinnt die Gruppe.
- Bei Gleichstand in der finalen Abstimmung folgt direkt eine Stichwahl. Zur Wahl stehen alle Personen, die gemeinsam die höchste Stimmenzahl erreicht haben. Führt die Stichwahl erneut zu einem Gleichstand, gewinnt der Imposter. Bei einem eindeutigen Ergebnis gelten die normalen Regeln für die Auflösung.

## Spiellogik und Übergabe an Claude Code

Der Einstieg ist `createImposter` mit Spielern, Begriffspaar, Abstimmungsart, Hilfswort-Einstellung und Zufallsquelle. `roleForCurrentPlayer` liefert nur den Inhalt der gerade betrachteten Rolle. Geheime Stimmen werden reihum abgegeben. Selbstwahl ist gesperrt. Bei offener Abstimmung erfasst die Gruppe die gemeinsam ermittelten Erstplatzierten. Die Partie liegt im Arbeitsspeicher. Begriffspaare pro Sprache werden separat gepflegt.

## Prüfstand des ursprünglichen Prototyps

Gezielte Prüfungen: 3 Tests, 98,63 % Zweigabdeckung. Lint, TypeScript und Architekturprüfung bestanden.


### Fehlerbehebung Im-02 vom 23.11.2026

Imposter: Ungültige Abstimmungsmodi, Hinweiseinstellungen und Zufallswerte erzeugen keine Partie mehr. Dauerhafte Tests decken erfolgreichen letzten Rateversuch, geheimen Frühgleichstand und erfolgreiche Stichwahl ab. Die öffentlichen Schnittstellen bleiben erhalten; ungültige Konfiguration liefert null.

Prüfung: 11 Tests bestanden; TypeScript und ESLint erfolgreich; Coverage der Zustandsmaschine: 100 % Zeilen und Zweige.

## Fertige Imposter-Logik für die Oberfläche (08.12.2026)

Arbeitsstand: game/imposter. Unter src/data/imposter liegen je 120 deutsche und englische Begriffspaare. Jedes Paar besteht aus Geheimwort und separatem Hilfswort. Die Kartensprache ist unabhängig von der UI-Sprache. Das Spiel nutzt die gemeinsame Namensaufbereitung, den Sprachtyp GameHubLanguage und denselben geprüften Zufallshelfer wie Wortbombe. Die Spiellogik bleibt unter src/business/games/imposter getrennt von Browser und Karte.

### Einrichtung und Lebenszyklus

- Aus der gemeinsamen Spielerliste die Namen in Sitzreihenfolge als playersText übergeben, je Name eine Zeile. Ab drei eindeutigen Personen ist die Partie startbar.
- defaultImposterSettings(cardLanguage) setzt als Startwert „offene Abstimmung am Tisch“ (table) und „Hilfswort aus“ (hint: false). Geheime Abstimmung heißt secret. Alle drei Einstellungen lassen sich vor dem Spiel ändern.
- Nach Bestätigung einmal createImposterGame(playersText, settings) aus src/app/imposterGame.ts aufrufen. Bei ungültiger Einrichtung kommt null zurück. Die Logik wählt ein Begriffspaar, einen Imposter und die zufällige erste Person zum Sprechen. getSnapshot() und subscribe(listener) eignen sich für useSyncExternalStore. dispose() beim Verlassen aufrufen. Die Partie bleibt im Arbeitsspeicher.

### Ansichten und Aktionen

| Status | Anzeige aus dem Zustand | Aktion über dispatch |
| --- | --- | --- |
| roles | player, position, reveal, canContinue | revealRole mit player erst nach gedrücktem Hochziehen. hideRole mit player bei Loslassen oder Abbruch. roleSeen mit player für Weiter nach dem erneuten Verdecken. |
| hints | round, speakingOrder, canContinue | continue oder vote mit round. Nach Runde 3 bleibt nur vote. Die Gruppe spricht entlang speakingOrder. |
| vote, offen | kind und candidates | tableResult mit kind und leaders, also allen gemeinsam führenden Personen. |
| vote, geheim | kind, voter und für diese Person zulässige candidates | ballot mit kind, voter und candidate. Der Name und die Auswahl wechseln nach jeder gültigen Stimme. |
| guess | imposter | guess mit correct als Bewertung des einzigen mündlichen Tipps durch die Gruppe. |
| finished | winner, imposter, word | Bei einer neuen Partie einen neuen Controller anlegen. |

Das Panel startet für jede Person verdeckt. Die Logik verdeckt es zusätzlich bei App-Hintergrund, Seitenwechsel oder Fokusverlust. Die UI steuert die Geste, einschließlich pointercancel und Aufheben einer Eingabe bei Abbruch. Für die Inhalte immer direkt reveal aus dem aktuellen Zustand verwenden. Geheimwort und Rolle erscheinen im öffentlichen Ergebnis erst nach der Auflösung.

lastVote enthält kind, leaders und bei geheimer Abstimmung die Stimmsummen je Kandidat, sobald die Runde vollständig abgestimmt ist. Während einer laufenden Stichwahl kann dort das bereits abgeschlossene Ergebnis der finalen Abstimmung stehen. Einzelstimmen gehen nie an die Oberfläche. Bei offener Abstimmung ist totals null, weil die App nur die führenden Personen erfährt. Stichwahl und die Runde nach einem frühen Gleichstand ergeben sich aus dem Zustandswechsel. Die Oberfläche soll keine eigene Ergebnisrechnung einführen.

17 gezielte und 677 Tests im Gesamtlauf sind grün. Getestet sind beide Sprachstapel, Hilfswort an und aus, App-Hintergrund, sichtbare und verdeckte Rollen, komplette offene und geheime Partien mit Frühgleichstand, dritter Runde, Stichwahl und Rateversuch. Typ-, ESLint-, Format-, Schicht- und Abdeckungsprüfung sowie Produktionsbuild bestanden. Offen sind Ansichten, Gesten, UI-Texte, Spielmenü und mobile Geräteabnahme.

## Eigene Imposter-Karten (08.12.2026, Im-01-33)

Arbeitsstand: game/imposter. Für eine eigene Karte werden Kartensprache und Geheimwort eingetragen. Das Hilfswort ist optional. Ist es leer, sieht der Imposter für diese Karte nur seine Rolle, auch wenn Hilfswörter für die Partie aktiviert sind.

- IndexedDbImposterCardRepository aus src/data/indexedDbImposterCardRepository.ts stellt list, add, update und remove bereit. add(draft) liefert die numerische ID, update(id, draft) liefert false, wenn die Karte inzwischen entfernt wurde. Das Repository bleibt neben dem Tabu-Speicher in der separaten lokalen Datenbank gamehub-imposter.
- ImposterCardDraft aus src/business/games/imposter/customCards.ts enthält language, word und clue. Für ein weggelassenes Hilfswort die leere Zeichenkette übergeben. validateImposterCard kann für die Formularprüfung genutzt werden. Das Geheimwort muss befüllt sein. Ein eingetragenes Hilfswort muss sich vom Geheimwort unterscheiden. Schreibweise und Leerzeichen werden beim Duplikatvergleich normalisiert. Derselbe Begriff in derselben Sprache ist bei eigenen Karten nur einmal erlaubt. IndexedDB weist den Konflikt mit ConstraintError ab.
- Die UI übergibt die gespeicherten Karten als viertes Argument an createImposterGame(playersText, settings, undefined, cards). cardSource hat die Werte standard (mitgeliefert), combined (beide, Standardwert) und custom (nur eigene Karten). Die gewählte Sprache filtert beide Stapel. Bei combined ersetzt das eigene Hilfswort für einen identischen Begriff den mitgelieferten Eintrag. Bei custom ohne passende Karten liefert der Start null. Der laufende Spielstand hält das bei Start gezogene Begriffspaar fest.
- Für Claude bleiben Kartenübersicht, Eingabe- und Bearbeitungsformular, Auswahl der Kartenquelle sowie deutsche und englische UI-Texte. Wo es passt, sollen dieselben Formularbausteine wie in Tabu verwendet werden.

30 gezielte Tests für Imposter und die Tabu-Speicherregression sowie 680 Tests mit Abdeckung im Gesamtlauf bestanden. Getestet sind Wiederöffnen, Bearbeiten, Löschen, parallele Duplikate, nicht mehr vorhandene Karten, Sprachtrennung und eigene Karten im Spiel. Typ-, ESLint-, Format-, Schichtprüfung und Produktionsbuild bestanden.

## Oberfläche (Claude, 08.12.2026, Branch game/imposter-ui)

Die Logik aus game/imposter ist unverändert übernommen. Neu ist die Oberfläche unter src/presentation/imposter (Hauptmenü mit Spielern 3 bis 20 und Sitzordnung, Einstellungen, Rollenkarten, Hinweisrunden, offene und geheime Abstimmung, Rateversuch, Ergebnis, Regeln) in Deutsch und Englisch. Imposter steht im Spielkatalog auf „In Entwicklung“.

- Neue gemeinsame Bausteine: game-kit/CircleLineup (auch Wortbombe), RevealCard (auch Werwolf-Austeilen), TurnBox (auch Wortbombe). Reiner Umbau, deren Verhalten bleibt gleich.
- Die Kartenquelle steht fest auf standard, bis Auswahl und Editor für eigene Karten gebaut sind.
- Prüfungen: 1928 Tests, Typ-, ESLint-, Format- und Schichtprüfung sowie Produktionsbuild bestanden.
- Offen: Ansicht und Abnahme am Gerät, eigene Karten (Im-01-33 Oberfläche).

## Weiter ohne Verdecken (Claude, 08.12.2026, Branch game/imposter-ui)

Wunsch des Auftraggebers: In src/app/imposterGame.ts ist „Weiter“ möglich, sobald die Rolle einmal aufgedeckt wurde (canContinue = gesehen). roleSeen wird auch bei offener Karte angenommen und verdeckt sie für die nächste Person. Verdecken bleibt möglich.

## Karten wie bei Werwolf, mit Zurück (Claude, 08.12.2026, Branch game/imposter-ui)

- Logik: neues Ereignis roleBack (stateMachine) geht während des Kartenansehens zur vorherigen Person. app/imposterGame.ts merkt sich, wer seine Karte gesehen hat (diese Personen können direkt weiter), und liefert canGoBack.
- Oberfläche: große Karte ohne TurnBox, darunter der neue Baustein game-kit/StepNav (auch Werwolf, Verhalten dort gleich).

## Zurück bei der geheimen Abstimmung (Claude, 08.12.2026, Branch game/imposter-ui)

Neues Ereignis ballotBack: nimmt die letzte Stimme zurück, die vorherige Person stimmt neu ab (ihre Wahl wird nicht angezeigt). Die Ansicht liefert canGoBack. Nach der letzten Stimme gibt es kein Zurück.

## Zurück zu den Hinweisen (Claude, 08.12.2026, Branch game/imposter-ui)

ballotBack heißt jetzt voteBack (voter ist beim Abstimmen am Tisch null). Vor der ersten Stimme führt es zurück in dieselbe Hinweisrunde, danach nimmt es die letzte Stimme zurück. In der Stichwahl gibt es vor der ersten Stimme kein Zurück. Der Abstimmungszustand merkt sich dafür die Runde.

## Abstimmung in Sprechreihenfolge (Claude, 08.12.2026, Branch game/imposter-ui)

Die geheimen Stimmen werden in speakingOrder abgegeben (Beginner ausgelost), nicht mehr in Listenreihenfolge. Das gilt auch für voteBack und die Stichwahl. Das Kartenansehen bleibt in Listenreihenfolge.

## Abstimmungsart im Spiel wählen (Claude, 08.12.2026, Branch game/imposter-ui)

Die Einstellung mode entfällt (ImposterSettings, createImposter). Jede Abstimmung, auch die Stichwahl, beginnt mit mode = null; das neue Ereignis voteMode wählt table oder secret. voteBack nimmt erst Stimmen zurück, führt dann zur Auswahl und von dort zu den Hinweisen.

## Neue Gewinnregeln (2026-12-08, Branch game/imposter-ui) – Notiz für Codex

Entscheidung des Auftraggebers. Diese Regeln ersetzen alle älteren Angaben in dieser Datei zu Abstimmung, Gleichstand, Gewinner, Schiebe-Panel und Abstimmungsart als Einstellung.

**Regeln**
- Nach Hinweisrunde 1 oder 2 freiwillig, nach Runde 3 verpflichtend abstimmen. Jede Abstimmung beendet das Spiel; Gleichstand und Stichwahl gibt es nicht mehr.
- Die Art wird bei der Abstimmung gewählt: am Tisch (die Gruppe einigt sich auf genau eine Person) oder geheim (Stimmen in Sprechreihenfolge, keine Selbstwahl).
- Danach rät der Imposter immer einmal das Wort.
- Richtig geraten: Nur der Imposter gewinnt.
- Falsch geraten: Wer den Imposter gewählt hat, gewinnt (am Tisch alle anderen oder niemand). Der Imposter gewinnt, wenn mindestens eine andere Person ihn nicht gewählt hat. Beide Seiten können also gleichzeitig Gewinner haben. Die Stimme des Imposters zählt nicht.

**Geänderte Schnittstellen**
- Ereignisse `voteMode`, `tableResult`, `ballot`, `voteBack` tragen `round` statt `kind`; `tableResult` hat `accused` (eine Person) statt `leaders`.
- Zustand `guess` hält `vote`; `finished` liefert `vote`, `guessed`, `imposterWon`, `groupWinners` statt `winner`.
- Entfallen: `kind`, `candidates` im Zustand, `lastVote`, `ImposterVoteResult`, `canGoBack` in der Abstimmungsansicht.

**Dateien:** `src/business/games/imposter/stateMachine.ts`, `src/app/imposterGame.ts`, `src/presentation/imposter/` (Round, End, Rules), `imposter.css`, Texte de/en und Tests.

**Oberfläche:** Die Auflösung nennt die Gewinner, den Imposter, das Wort und bei geheimer Wahl, wer wen gewählt hat (✓ für richtig).

## Eigene Karten, Kartenwahl, Hinweisregeln (2026-12-09, Branch game/imposter-ui) – Notiz für Codex

**Fachliche Änderung**
- Eigene Karten lassen sich in der App verwalten (Menüknopf „Karten verwalten“): hinzufügen, ändern, löschen, als Datei exportieren und importieren. Der Speicher `IndexedDbImposterCardRepository` und `validateImposterCard` wurden unverändert genutzt.
- Neue Einstellung „Karten“: Standard, Eigene oder Beide (Vorgabe Beide, gespeichert unter `imposter.cardSource`). `createImposterGame` bekommt die eigenen Karten als vierten Parameter; bei „Eigene“ ohne Karten der Sprache liefert es weiterhin `null`.
- Neu in der Business-Schicht: `src/business/games/imposter/cardExchange.ts` mit `serializeImposterCards`, `parseImposterCardFile` (Format `gamehub-imposter-cards`, Version 1; ein ungültiger Eintrag lehnt die ganze Datei ab) und `selectNewImposterCards` (gleiches Wort in gleicher Sprache gilt als vorhanden).
- Spielregeln ergänzt: Das geheime Wort selbst ist verboten, jedes Wort darf nur einmal vorkommen (reine Tischregeln, keine Prüfung in der Logik).

**Dateien:** `cardExchange.ts`(+Test), `src/presentation/imposter/` (`ImposterCards.tsx`, `useImposterCards.ts`, Game, Lineup, Configuration, Module), `CircleLineup.tsx` (neuer optionaler `extraAction`), `main.tsx`, Texte de/en.

**Prüfungen:** 1966 Tests, ESLint, TypeScript, Schichtprüfung grün.

**Offen:** In der App noch nicht abgenommen.

## Zusatzmodus Wortgeber (2026-12-09, Branch game/imposter-ui)

**Aufgabe:** Im-01, Zusatzmodus „Wortgeber“ (Auftraggeber). Für Codex: Das ist eine Logikänderung am Spielstart von Claude.

- Einstellung „Modus: Normal | Wortgeber“ (`imposter.mode`, wird gemerkt). Wortgeber ist erst ab 4 Spielern wählbar; bei weniger Spielern ist die Auswahl gesperrt, und gespeichert gilt dann „Normal“.
- Ablauf: „Spiel starten“ öffnet einen Schritt: die Gruppe wählt den Wortgeber (nicht ausgelost), er gibt Wort und, wenn Hinweise an sind, ein Hilfswort ein. Der Wortgeber spielt in dieser Runde nicht mit; der Imposter wird unter den übrigen ausgelost. Nichts davon wird gespeichert, auch nicht die Wahl des Wortgebers. Die Auflösung nennt den Wortgeber nicht.
- Logik: `createImposterGame(…, customCards, givenWords?)` bekommt ein optionales Wortpaar. Es ersetzt die Kartenwahl. Das Wort darf nicht leer sein; mit Hinweisen muss das Hilfswort gefüllt und vom Wort verschieden sein, sonst `null`. Mehrfache Leerzeichen werden zusammengezogen. `stateMachine.ts` blieb unverändert; der Wortgeber wird einfach aus der Spielerliste genommen.
- Oberfläche: neue `ImposterGiver.tsx`; `ChoiceGroup` kennt jetzt `disabled` je Option (Kit).

**Dateien:** `src/app/imposterGame.ts`, `src/presentation/imposter/` (`ImposterGiver.tsx`, Game, Configuration, `imposterSettings.ts`), `ChoiceGroup.tsx`, `kit-choice.css`, Texte de/en, Tests.

**Prüfungen:** 1975 Tests, ESLint, TypeScript, Schichtprüfung grün.

**Nachtrag:** Die Spielregeln haben einen Abschnitt „Zusatzmodus: Wortgeber“, und der Knopf „Wortgeber“ in den Einstellungen hat einen Info-Knopf mit Erklärung.

**Offen:** In der App noch nicht abgenommen.

## Erste Version fertig: Refactoring und Bausteine (2026-12-09, Branch game/imposter-ui)

**Aufgabe:** Im-01-38. Reiner Umbau, das Verhalten bleibt gleich.

- Neue gemeinsame Bausteine: `src/infrastructure/downloadTextFile.ts` (Datei speichern), `FileImportInput` (versteckte Dateiauswahl hinter dem Import-Knopf) und `PlayerTiles` (ein Spieler aus der Gruppe, gleich große Kacheln). Tabu nutzt Dateidownload und Dateiimport jetzt auch; Imposter nutzt alle drei.
- `ImposterCards.tsx` ist aufgeteilt in `ImposterCardList.tsx`, `ImposterCardForm.tsx` und `imposterCardDraft.ts`.
- Für Codex: Die Logik (`stateMachine.ts`, `createImposterGame`) wurde dabei nicht angefasst.

**Prüfungen:** 1984 Tests mit Abdeckung, ESLint, TypeScript, Schichtprüfung grün.

**Offen:** Katalogstatus „spielbar“ und Zusammenführen mit `main` warten auf die Freigabe des Auftraggebers.

## 2026-12-23, Al-12-19: gespielte Wörter (Branch `gamehub/pc-bausteine`)

**Fachliche Änderung:** Gespielte Wörter bleiben über Spiele hinweg gesperrt, bis der Pool der gewählten Quelle und Sprache durch ist; danach beginnt er von vorn, ohne das zuletzt gespielte Wort sofort zu wiederholen. Ein Wort zählt, sobald das Spiel gestartet ist. Wörter des Wortgebers zählen nicht. Gespeichert wird unter `imposter.used` als `sprache:wort`.

**Betroffene Dateien:** `business/games/imposter/playedWords.ts`, `app/imposterGame.ts`, `presentation/imposter/ImposterGame.tsx`, `ImposterConfiguration.tsx`, neuer gemeinsamer Baustein `game-kit/PlayedPool.tsx` (auch von der Wortbombe genutzt), Übersetzungen `imposterGame.pool` und `kitPool`.

**Schnittstellen:** `createImposterGame` hat als letztes Argument optional `memory` (`used`, `remember`); neu ist `imposterPool`.

**Prüfungen:** `tsc`, ESLint, Schichtprüfung, Build, Prettier, 207 Testdateien mit 2012 Tests, Playwright 68 bestanden und 40 planmäßig übersprungen.

**Offen:** Abnahme am Gerät.
