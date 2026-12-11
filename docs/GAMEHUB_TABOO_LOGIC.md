# Tabu: Spiellogik und Randfälle

## Aktueller Stand nach Fehlerbehebung am 23.11.2026

Tabu: RaceEvent verlangt bei answerCard und restartRun eine actionId von raceActionId(active). CountdownEvent verlangt bei answerCard und timeUp die active.actionId; sie wechselt bei jeder neuen Karte. Die vorhandenen UI-Aufrufer sind angepasst. Alte oder doppelte Ereignisse werden unverändert zurückgewiesen, auch nach automatischem Teamwechsel. stepTiebreak beendet bei elapsedMs >= 90000 den Versuch ohne zusätzliche Wertung und begrenzt die Zeit auf 90000. Die bestätigte Korrekturregel gilt unverändert nur für ursprünglich richtige Karten. Umsetzung ausschließlich auf game/taboo.

435 Business- und betroffene UI-Tests bestanden; TypeScript und ESLint erfolgreich. Coverage der drei betroffenen Logikmodule: 100 % Zeilen, 95,12 % Zweige.

Nachtrag 11.12.2026 (Ta-11-03, Branch `gamehub/navigation`): Die Umsetzung lag bis dahin nur auf `game/taboo`. Sie ist jetzt übernommen (tsc, ESLint, Prettier, Schichtprüfung und 1988 Tests grün). Ta-11-04 am selben Tag: Auch `answerTiebreak` und `endTiebreakAttempt` verlangen eine `actionId` von `tiebreakActionId(active)` (alle drei Modi); `TabooTiebreakRound` liefert sie mit. Die Tests nutzen dafür `src/test/tabooEvents.ts`.

Die darunter aufgeführten Prüfberichte beschreiben den damaligen Fundstand; maßgeblich für die behobenen Punkte ist dieser aktuelle Abschnitt. Umsetzung: `C:/Users/Kosta/Documents/Codex/2026-11-09/p/work/gamehub-branches/taboo` auf `game/taboo`.


Dieses Dokument beschreibt die Regeln der Zustandsmaschine (`src/business/games/taboo/stateMachine.ts`) und die geprüften Randfälle. Es entstand in `Ta-05-01`.

## Zustände

`setup` → `roundRunning` → `roundEnded` → (`roundRunning` | `gameEnded` | `tiebreak`) → `gameEnded`

- Ergebnisse korrigieren: Im Stechen speichert jeder Versuch alle Karten mit ihrem Ergebnis (`results`). Das Ereignis `reviseTiebreakResult` ändert eine Karte zwischen richtig und falsch (verbotenes Wort), solange kein Versuch läuft, auch nach dem Spielende. Gewertet werden neu berechnet: Anzahl richtiger Karten (höchstens 3), danach die Zeit; die Sieger werden neu bestimmt. Übersprungene Karten bleiben unverändert. Im Modus „Auf Zeit“ gilt dasselbe mit `reviseRunResult`: Eine auf falsch korrigierte Karte zählt nicht; das Team hat dann weniger Karten geschafft und steht hinter allen Teams mit mehr Karten, bei gleich vielen entscheidet die Zeit. Es gibt keine Zeitstrafe.
- `tiebreak` entsteht nur aus `roundEnded`, wenn `tiebreak` aktiv ist und **zwei oder mehr** Teams gleichauf führen (seit 2026-11-18 ohne Obergrenze, Entscheidung `Al-10-06`).
- Nach Spielende bleiben ausschließlich die ausdrücklich erlaubten Ergebniskorrekturen des Stechens möglich; normale Spielaktionen ändern nichts.
- Jedes unzulässige oder ungültige Ereignis liefert exakt dasselbe Zustandsobjekt zurück (keine Teiländerung).

## Regeln

| Bereich | Regel |
|---|---|
| Teamreihenfolge | Wird in der Aufstellung festgelegt (Standard Team 1, 2, 3 …; Teams am Griff ziehen, „Zufällig“ mischt) und bleibt die ganze Partie gleich. Es gibt keine versteckte Auslosung beim Start mehr. |
| Karten im Zug | Eine Karte erscheint nie zweimal im selben Zug. Ein Zug endet nur durch die Zeit oder wenn alle Karten aufgebraucht sind. |
| Karten über Züge | Ungespielte Karten kommen zuerst, danach früher gespielte in neuer Reihenfolge. |
| Wertung | Nur „richtig“ gibt einen Punkt. „Überspringen“ und „Verbotenes Wort“ geben keinen. |
| Überspringen | Pro Zug begrenzt (`skipsPerRound`, Standard 1). Die Zählung kommt aus den Ergebnissen des Zuges. |
| Rundenübersicht | Nur ursprünglich richtige Karten lassen sich auf falsch und zurück ändern; ursprünglich falsche und übersprungene nicht. Punkte passen sich an. |
| Neustart eines Zuges | Verwirft Punkte und Ergebnisse. Neue Karten, nichts aus diesem Zug darf zurückkehren. |
| Unbegrenzte Runden | Nach dem letzten Team einer Runde darf das Spiel beendet werden, mitten in einer Runde nicht. |
| Gleichstand | Zwei oder mehr führende Teams spielen bei aktiviertem Stechen mit. Bei deaktiviertem Stechen bleibt es beim gemeinsamen Sieg. |
| Stechen | Pro Team drei Karten (leicht, mittel, schwer), 90 Sekunden. Verbotenes Wort: falsch, neue Karte gleicher Schwierigkeit. Überspringen einmal. Mehr richtige Karten vor kürzerer Zeit. Gleiches Ergebnis: gemeinsamer Sieg. |

## Modus „Auf Zeit“ (`race.ts`)

Eigene Zustandsmaschine neben der klassischen (Regeln: `docs/GAMEHUB_TABOO_MODES.md`). Zustände: `overview` (vor jedem Lauf) → `running` → `overview` … → `finished`.

| Bereich | Regel |
|---|---|
| Start | `beginRun` nimmt genau `target` gültige, ungenutzte Karten der Kartensprache; sonst keine Änderung. Das nächste Team ist immer das mit der kleinsten Nummer ohne Lauf. |
| Richtig | Zählt; mit der Zielzahl endet der Lauf, die Zeit des letzten Treffers wird festgehalten. |
| Überspringen | Einmal pro Team (Lauf), die Karte wird durch eine gültige, ungenutzte ersetzt und zählt nicht. Ohne Ersatzkarte oder beim zweiten Mal keine Änderung. |
| Verbotenes Wort | Die Karte wird ersetzt und zählt nicht (`wrong` steigt); es gibt keine zusätzliche Zeitstrafe, die Uhr läuft weiter. |
| Zeit | `elapsedMs` kommt von außen; `NaN` und unendliche Werte werden ignoriert, Negatives wird auf 0 begrenzt. |
| Neustart | `restartRun` wirft den Lauf weg; seine Karten bleiben „benutzt“, das Team spielt mit neuen Karten erneut. |
| Sieg | Kürzeste Zeit, verglichen in Zehntelsekunden; gleiche Zeit ist gemeinsamer Sieg. `finished` ist endgültig. |
| Karten | `raceCards.ts`: genau dieselbe Schwierigkeitsmischung für jedes Team, nur aus den gewählten Schwierigkeiten, ohne Auffüllen aus anderen; Ersatz derselben Schwierigkeit oder nichts; nie eine Karte doppelt. `raceCardShortage` prüft vor dem Start, ob jede Schwierigkeit genug Karten hat (alle Läufe plus zwei Ersatzkarten je Team). |

## Modus „Gegen die Zeit“ (`countdown.ts`)

Eigene Zustandsmaschine (Regeln: `docs/GAMEHUB_TABOO_MODES.md`). Zustände: `overview` (vor jedem Zug) → `running` → `overview` … → `finished`.

| Bereich | Regel |
|---|---|
| Start | `createCountdownGame` prüft Teams, Kartensprache und das Konto (`budgetMs`, ganze Zahl von 1 bis `maxCountdownBudgetMs`); angeboten werden 2, 3 und 4 Minuten, Standard 2. Jedes Team beginnt mit demselben Konto. |
| Zug | `beginTurn` startet den Zug des nächsten Teams mit einer gültigen Karte der Kartensprache. Nur das Konto des spielenden Teams sinkt, und erst am Ende des Zuges um die Zeit des ganzen Zuges. |
| Richtig | Beendet den Zug; das nächste Team, das noch im Spiel ist, folgt in der Reihenfolge der Teams. Die gelösten Karten zählen nur als Information. |
| Überspringen | Einmal pro Team im ganzen Spiel; die Karte wird durch eine gültige Karte **derselben Schwierigkeit** ersetzt, die Uhr läuft weiter. Ohne Ersatz oder beim zweiten Mal keine Änderung. |
| Verbotenes Wort | Die Karte wird ersetzt, die Uhr läuft weiter; es gibt keine zusätzliche Strafe (Annahme, Abschnitt 6 der Moduswahl). |
| Ausscheiden | `timeUp` (die Uhr erreicht null) oder jedes Ereignis mit `elapsedMs` ab dem Konto beendet den Zug und scheidet das Team aus; es kommt nie wieder dran. `NaN`, unendliche und negative Zeiten werden ignoriert. |
| Sieg | Sobald höchstens ein Team übrig ist, endet das Spiel (`finished`, endgültig). Platzierung: Teams im Spiel nach der meisten Restzeit, danach die ausgeschiedenen Teams, das zuletzt ausgeschiedene zuerst (`rankCountdownTeams`). |
| Automatischer Wechsel | Mit `autoSwitch: true` nehmen `answerCard` (richtig) und `timeUp` die Karte des nächsten Teams als `nextCard` mit; endet der Zug und bleiben mindestens zwei Teams im Spiel, beginnt der nächste Zug sofort (`continueAutomatically`). Ohne gültige Karte (oder ohne `autoSwitch`) wartet das Spiel in der Übersicht; bei nur noch einem Team endet es. `countdownTeamAfter` nennt das Team nach dem Team am Zug. |
| Karten | `countdownCards.ts`: Im n-ten Zug haben alle Teams dieselbe Schwierigkeit (leicht, mittel, schwer, … nur aus den gewählten); neue Karten werden bevorzugt, **Karten dürfen wiederkehren** (ein Spiel kann länger dauern als der Kartensatz), nur nicht direkt nach sich selbst. `countdownCardShortage` prüft vor dem Start vier Karten je Team und Schwierigkeit. |
| Korrektur | Es gibt **keine** nachträgliche Korrektur: Die Uhr lässt sich nicht zurückdrehen, und die gelösten Karten ändern weder Rang noch Sieger (Ausnahme zu `docs/GAMEHUB_UI_RULES.md` 3, vom Auftraggeber am 2026-11-18 bestätigt). |

Absicherung: `countdown.test.ts` (Regeln und Randfälle), `countdown.invariants.test.ts` (60 Zufallsspiele: Konten nie negativ und nie größer, nur das spielende Team wird belastet, Ausgeschiedene nie wieder dran, ein Sieger), `TabooCountdown.test.tsx` (Oberfläche in beiden Sprachen) und eine Layoutprüfung bei 360 × 640.

## Geprüfte Randfälle

- Ereignisse für den falschen Zug, die falsche Karte oder den falschen Zustand ändern nichts.
- Ein verbotenes Wort (ab 3 Buchstaben) darf nicht Teil des Begriffs sein (Fehlercode `part_of_term`); bei „Fußball“ ist „Ball“ als verbotenes Wort unzulässig, weil Teile des Begriffs ohnehin verboten sind. Gilt für eigene Karten, Import, Erzeugung und beim Spielstart; eine Karte, die dagegen verstößt, kommt nicht ins Spiel.
- Karten mit falscher Sprache, ungültigem Inhalt oder doppelter Kennung werden abgelehnt (Start, Nachladen, Neustart, Stechen).
- Zeitwerte im Stechen müssen endlich sein; `NaN` und unendliche Werte werden ignoriert (Fehler, der durch die Zufallsprüfung gefunden wurde). Negative Werte werden auf 0 begrenzt.
- Wertung bleibt nach Korrekturen und Neustarts nie negativ und passt zu den Ergebnissen.
- Zu wenige Karten für das Stechen: Die Oberfläche meldet es und bietet eine neue Partie an.
- Nur Karten der Kartensprache werden im Stechen verwendet.
- Unbegrenzte Spiele brauchen zum Start nur eine Karte pro Team.
- Der Kartensatz kann kleiner sein als die Zahl der Züge, weil Karten in späteren Zügen wiederkehren dürfen.

## Absicherung

- Gezielte Tests je Regel in `stateMachine.test.ts`.
- `stateMachine.invariants.test.ts` spielt 400 zufällige Partien mit gültigen und ungültigen Ereignissen und prüft nach jedem Schritt Invarianten (Punkte, eindeutige Karten, gültige Zustandsübergänge, Stechen-Daten, endgültiges Spielende).

## Bewusst nicht abgedeckt

- Die gerade offene Karte bei Zeitablauf zählt weder richtig noch übersprungen und erscheint nicht in der Übersicht.
- Eine Partie wird nicht gespeichert. Ein Neuladen der Seite beendet sie.
- Die Zeitmessung nutzt die Geräteuhr; Änderungen der Systemzeit während einer Runde sind nicht abgesichert.

## Beobachtungen für Ta-05-05

- In `TabooSetup.tsx` ist der Zustand `deckEmpty` mit Meldung praktisch nicht mehr erreichbar, weil der Kartensatz vor dem Start auf mindestens die nötige Kartenzahl geprüft wird und früher gespielte Karten wiederverwendet werden. Er kann bei der Strukturprüfung entfernt oder bewusst als Schutz behalten werden.
- Die Datei `TabooSetup.tsx` bündelt Formular, Kartenaufbereitung, Nachladen, Rundenablauf, Pause, Neustart und Stechen. Eine Aufteilung in Hooks und Bausteine würde Tests und die Wiederverwendung für neue Spiele erleichtern.



## Spielweise Logikprüfung vom 23.11.2026

Geprüfter Code: C:/Users/Kosta/source/repos/GameHub (Branch game/werewolf-ui). 391 vorhandene Tests bestanden; 3 zusätzliche isolierte Prüfungen durchgeführt. Diese Zusatzproben sind Review-Artefakte und teils bewusst Fehler-Reproduktionen, noch keine dauerhaften Tests im normalen Prüfbestand.

Auftraggeber bestätigt am 23.11.2026: Nur ursprünglich richtig erfasste Karten dürfen nachträglich auf falsch und wieder zurück gestellt werden. Ursprünglich falsche oder übersprungene Karten bleiben unveränderlich. Das vorhandene Verhalten von reviseOutcome ist richtig; ältere allgemein formulierte Umschalttexte sind entsprechend eingeschränkt. Stechen gilt bei zwei oder mehr führenden Teams, ohne die ältere Obergrenze drei.

- TA-R1 (medium): RaceEvent und CountdownEvent besitzen keine Karten-/Zugkennung. Wiederholung desselben Richtig-Ereignisses zählt im Rennen die nächste Karte und kann bei autoSwitch im Countdown dem nächsten Team Zeit abziehen. Grenze des Befunds: Business-Grenze geprüft; tatsächliche UI-Doppelklickauslösung nicht nachgewiesen.
- TA-R2 (medium): stepTiebreak akzeptiert eine Antwort mit elapsedMs=91000 trotz dokumentiertem 90-Sekunden-Limit. Zeitablauf hängt vollständig vom äußeren Controller ab.
- TA-R3 (medium): Der allgemeine Korrekturvertrag beschreibt richtig/falsch umschalten. reviseOutcome verbietet ursprünglich forbiddenWord markierte Karten auf correct zu setzen, erlaubt aber ursprünglich correct markierte zurückzusetzen. Auftraggeber bestätigt: Nur ursprünglich richtige Karten dürfen korrigiert und zurückgesetzt werden. Code ist damit richtig, Dokumentation muss die Einschränkung nennen.
- TA-R4 (low): GAMEHUB_TABOO_LOGIC.md beschreibt teils noch höchstens drei Stechenteams und endgültiges gameEnded; neuerer Beschluss und Code erlauben mehr Stechenteams bzw. Ergebnisrevisionen.

[Gesamter Prüfbericht mit Reproduktionen und Dateiprüfsummen](GAMEHUB_GAME_LOGIC_REVIEW.json). Korrekturen sind als Folgeaufgaben erfasst, in dieser Prüfung wurde keine Produktionslogik geändert.


### Fehlerbehebung Ta-11 vom 23.11.2026

Tabu: RaceEvent verlangt bei answerCard und restartRun eine actionId von raceActionId(active). CountdownEvent verlangt bei answerCard und timeUp die active.actionId; sie wechselt bei jeder neuen Karte. Die vorhandenen UI-Aufrufer sind angepasst. Alte oder doppelte Ereignisse werden unverändert zurückgewiesen, auch nach automatischem Teamwechsel. stepTiebreak beendet bei elapsedMs >= 90000 den Versuch ohne zusätzliche Wertung und begrenzt die Zeit auf 90000. Die bestätigte Korrekturregel gilt unverändert nur für ursprünglich richtige Karten. Umsetzung ausschließlich auf game/taboo.

Prüfung: 435 Business- und betroffene UI-Tests bestanden; TypeScript und ESLint erfolgreich. Coverage der drei betroffenen Logikmodule: 100 % Zeilen, 95,12 % Zweige.
