# GameHub: Navigation (Übergabe)

## Al-12-01: Feste Zurück-Kette (Branch `gamehub/navigation`)

Vorgabe des Auftraggebers: GameHub → Hauptmenü des Spiels → Einstellungen oder laufendes Spiel. „Zurück“ (Browser, Android) läuft diese Kette rückwärts; im laufenden Spiel kommt immer die Frage, ob das Spiel beendet werden soll.

- GameHub ist die unterste Stufe: Ein Spiel wird als ein Eintrag darüber geöffnet (`pushGameEntry`); der Startseiten-Knopf geht zurück, statt einen neuen Eintrag anzuhängen (`returnToHub`).
- Wird ein Spiel per Link geöffnet, legt die App GameHub darunter (`ensureHubBelow`); ein nach dem Neuladen übrig gebliebener Wächter-Eintrag wird entfernt.
- „Zurück“ schließt zuerst ein offenes Fenster (`useBackClosesWindow`, in `Dialog` und `TrueRoleWindow` eingebaut). Neue Fenster über `Dialog` haben das automatisch.
- Bei offener Abbruch-Frage bedeutet ein zweites „Zurück“ „weiterspielen“.
- Für Spiele ändert sich nichts: weiterhin `useGameScreen("menu" | "setup" | "game" | "end", …)`.
- Dateien: `src/presentation/useSystemBack.ts`, `App.tsx`, `AppShell.tsx`, `GameChrome.ts`, `components/Dialog.tsx`, `werewolf/TrueRoleWindow.tsx`, `App.test.tsx`.
- Offen: auf einem echten Handy noch nicht abgenommen. „Vorwärts“ im Browser lässt sich nicht abschalten; es kann höchstens das Hauptmenü eines Spiels wieder öffnen.

## Al-12-02: Einheitliche obere Leiste (Branch `gamehub/navigation`)

Vorgabe: GameHub zeigt Spielerliste und Einstellungen; Hauptmenü und Einstellungen eines Spiels zeigen Spielregeln und Startseite; das laufende Spiel darf abweichen, braucht aber immer Spielregeln und „Spiel beenden“. Ein geöffnetes Fenster ändert die Leiste nicht.

- Die Einstellungen der App (Oberflächensprache) gibt es nur noch in GameHub.
- Das Spielende gehört zum Spiel: `useGameScreen("end", …)` behält die Leiste des Spiels; „Zurück“ führt ohne Frage ins Hauptmenü. Werwolf nutzt auf der Ergebnisseite dieselbe Leiste wie die anderen Spiele.
- „Spiel beenden“ steht jetzt auch während eines Zuges mit Pause in der Leiste (die Pausenkarte behält ihren Knopf). Werwolf zeigt die Spielregeln auch beim Rollenverteilen.
- Der Zurück-Pfeil in der Kopfleiste entfällt. Die Kartenverwaltung (Tabu, Imposter) hat dafür unten „Fertig“ (`ManageScreen` Pflichtfeld `onDone`).
- Schnittstellen: `GameExit.headerUnchanged` entfällt (`back` ändert die Leiste nie), neu `GameExit.ended`; `useGameBack(active, onBack)` ohne Optionen.
- Offen: e2e-Tests laufen erst in der CI; am Handy noch nicht abgenommen.

## Al-12-03: Runterziehen nur in GameHub (Branch `gamehub/navigation`)

- Das Runterziehen zum Aktualisieren gibt es nur auf der Spielauswahl, nicht mehr in Hauptmenüs, Einstellungen und Spielen (`AppShell`: `PullToRefresh enabled={!gameTitle}`). In Dialogen bleibt es aus.

## Al-12-04: Feste Größe der Spielkarten (Branch `gamehub/navigation`)

- Jede Karte der Spielauswahl ist 224 px hoch, auf Deutsch und Englisch und bei jeder Breite: Die Beschreibung hat immer genau zwei Zeilen.
- Folge für neue Spiele: Die Beschreibung muss bei 320 px Breite in zwei Zeilen passen, sonst wird sie abgeschnitten.
- Geprüft im Browser bei 320 bis 1920 px in beiden Sprachen, nichts abgeschnitten.

## Al-12-05: Gleich große Bedienelemente in beiden Sprachen (Branch `gamehub/navigation`)

Vorgabe: Alle Bedienelemente sind auf Deutsch und Englisch gleich groß.

- Behoben: Einzelne Knöpfe in Fenstern sind so breit wie das Fenster („Alle Regeln“, „Kein Erzähler“); die Varianten der Werwolf-Rollen haben immer Platz für zwei Zeilen; die Imposter-Frage zur Abstimmung ist kürzer („Wie wählt ihr?“), damit die beiden Wahlkacheln gleich hoch sind.
- Gemessen mit rund 155 Ansichten je Breite (320, 375, 1280 px). Nicht erfasst: Spielenden, Tabu gegen die Zeit und Wettlauf im laufenden Spiel, die geplatzte Bombe.
- Ausnahme (Entscheidung des Auftraggebers): Die Rollenmarken bei variablen Werwolf-Rollen bleiben so breit wie der Rollenname.

## Al-12-06 und Al-12-07: Drückeffekt und gleiche Farben (Branch `gamehub/navigation`)

- Drückeffekt: Alles Drückbare (Knöpfe und Auswahlleisten) wird beim Gedrückthalten etwas kleiner und blasser, beim Loslassen wieder normal. Regel in `styles/global.css`; sie nutzt `scale` und `opacity`. `main.tsx` registriert einen leeren `touchstart`-Listener, damit Safari am iPhone `:active` zeigt.
- Hover-Farben gelten nur noch bei echtem Mauszeiger (`@media (hover: hover)`); am Touchscreen bleibt nach dem Loslassen keine Farbe stehen.
- Farben: Grün = hinzufügen, speichern, fertig, starten, weiter; Rot = abbrechen, entfernen, löschen, Spiel beenden; Hellblau = Einstellungen und gewählte Option; Standard = zurück und Werkzeuge. Angeglichen: „+“ beim Spieler-Hinzufügen ist grün, „✕“ zum Entfernen in der Aufstellung ruhig rot. Spielspezifische Farben bleiben.
- Verhalten und Schnittstellen bleiben sonst gleich.
- Nicht geprüft: Gefühl der Animation auf einem echten Gerät.

## Al-12-08: Kein blauer Rahmen um Spielerkacheln (Branch `gamehub/navigation`)

- Der blaue Rahmen gilt nur für Navigations- und Entscheidungsknöpfe, nie für Kacheln zur Spielerwahl.
- Entfernt: die Rahmen um alle Spielerkacheln bei der Imposter-Abstimmung. Mit Tastatur ist der Fokus auf Spielerkacheln weiß (`.kit-player-tiles`).
- Verhalten sonst gleich.

## Ta-Aufstellung (Al-12-09): „Letzte laden“ und „leeren“ entfernt (Branch `gamehub/navigation`)

- Entfernt: „Letzte Spieler laden“, „Spieler leeren“, „Letzte Teams laden“, „Teams leeren“ samt Logik. Kein Spiel hat diese Knöpfe mehr.
- Entfernt für Codex: `TeamSetupMemory` (Port, Provider, Hook, localStorage-Adapter, Schlüssel `gamehub.teamSetup`), `hasTeamSetupContent`, `sameTeamSetup`, `PlayersSetup.above`; `AppRoot` hat kein `teamSetupMemory` mehr. In `savedTeamSetup.ts` bleibt nur `parseSavedTeamSetup`.
- Tabu merkt sich seine Aufstellung jetzt wie die anderen Spiele über `usePersistentState("taboo.lineup")`.
- „Neues Setup“ nach einem Tabu-Spiel setzt nur die Einstellungen zurück; die Aufstellung bleibt.
- Folge: Was bisher unter „Letzte laden“ gespeichert war, wird nicht übernommen.
- Die gemeinsame Spielerliste und ihre Gruppen sind nicht betroffen.

## Wortbombe (Wb-03-01): Bombenregen und Sperre nach der Explosion (Branch `gamehub/navigation`)

- Bei der Explosion regnet es kleine Bomben: derselbe Effekt wie das Konfetti (`Confetti` hat jetzt die optionale Eigenschaft `symbol`). Bei „weniger Bewegung“ entfällt er.
- Die Knöpfe „… ist raus“ sind nach der Explosion 2,5 Sekunden gesperrt, damit ein verspätetes „Weiter“ nichts auslöst.
- Nur Oberfläche; die Spiellogik bleibt gleich.

## Spielerliste: Höhe des Felds für eine neue Gruppe (Branch `gamehub/navigation`)

- Die Fußzeile des Fensters hatte die Größenvariablen der Liste nicht; Feld und „+“ schrumpften. Sie gelten jetzt auch für `.kit-roster__footer`. Im Browser gemessen: 44 px.

## Fenster: Eingaben schicken nicht mehr die Seite darunter ab (Branch `gamehub/navigation`)

- Ursache: React reicht das Absenden eines Formulars auch aus einem Fenster (Portal) an das umgebende Formular weiter. Aus der Aufstellung geöffnet, startete „Gruppe anlegen“ das Spiel bzw. zeigte „mindestens 3 Spieler“.
- `Dialog` hält `submit` jetzt im Fenster fest (gilt für alle Fenster); Test in `components.test.tsx`. Knöpfe mit `form="…"` sind nicht betroffen.

## Werwolf-Spielanleitung (We-12-01): Kurze Einleitung bei den Symbolen (Branch `gamehub/navigation`)

- Einleitung in `werewolfSymbols.intro` (de/en) gekürzt. Bei „Fähigkeiten“ zeigen vier Beispiele die Zustände ready, used, blocked und dim mit denselben Klassen wie in der Erzähleransicht (`.ww-ability`); neue Texte `werewolfSymbols.abilities.states`.
- Die Erklärungen zum Erzählerbildschirm (blauer Rahmen, gelbe und blaue Kästen, Auge, Reihenfolge der Zustände) entfallen. Keine Logikänderung.

## Schwimmen und Liar’s Bar entfernt (Al-12-10, Branch `gamehub/navigation`)

- `gameCatalog` und `GameTranslationKey` kennen nur noch Tabu, Wortbombe, Imposter und Werwolf; die Texte `games.liarsBar` und `games.schwimmen` sind weg. `availability: "planned"` bleibt möglich.
- Gelöscht: `GAMEHUB_SCHWIMMEN.md`, `GAMEHUB_LIARS_BAR.md`; im Status die Phasen `Sw-*`, `Lb-*` und die Aufgabe `Al-06-05`.
- Für Codex: Die Branches `game/schwimmen` und `game/liars-bar` und der Online-Adapter auf `feature/multiplayer` sind unverändert.

## Rückmeldungen beim Speichern und Entfernen (Al-12-11, Branch `gamehub/navigation`)

- Meldungen über `Toast`/`useNotice` in `PlayerRosterDialog`, `TabooSetupForm` und `WordBombPool`. `useNotice` liefert zusätzlich `dismiss`.
- Neuer Port `business/shared/storageProblems.ts`, Adapter `infrastructure/storageProblems.ts`, Anzeige `presentation/SaveFailedNotice.tsx`. Die Speicher für Spieler, Gruppen und Einstellungen nehmen optional `onWriteError`.
- Spiellogik unverändert. Geprüft: tsc, ESLint, Prettier, Schichtprüfung, 1978 Tests.
- Offen: Der Auftraggeber hat die Meldungen noch nicht angesehen.

## Wortbombe: Explosion von der Mitte (Wb-03-02, Branch `gamehub/navigation`)

- Neuer Baustein `Burst` in `game-kit/Confetti.tsx`; `Confetti` hat die Eigenschaft `symbol` nicht mehr.
- Spiellogik und Sperrzeit unverändert. Geprüft: tsc, ESLint, Prettier, 1979 Tests.
- Offen: vom Auftraggeber noch anzusehen.

## Logik vereinheitlicht (Al-12-13, Branch `gamehub/navigation`)

Reiner Umbau, das Verhalten bleibt gleich; Ausnahme: Die Logik weist jetzt auch zu große Runden ab (die Oberfläche ließ sie schon nicht zu).

- `business/shared/random.ts` ersetzt `shuffle.ts` und `randomIndex.ts` (`randomIndex`, `shuffle`, `guardRandom`). `shuffle` wirft bei einem Zufallswert außerhalb [0, 1).
- `business/games/taboo/cardPicking.ts`: `pickCardOfDifficulty` (vorher `pickCountdownCard` und die gleiche Funktion im Rennen), `pickPreferringUnplayed`, `validCardFor`.
- `imposterPlayerLimits` in `imposter/stateMachine.ts`, `wordBombPlayerLimits` in `word-bomb/settings.ts`.
- `app/matchStore.ts`: Beobachten, Benachrichtigen und Schließen einer Partie; Schnittstellen der Controller unverändert.
- Geprüft: tsc, ESLint, Prettier, Schichtprüfung, Build, 1989 Tests mit Coverage.

## KI-Kartenerzeugung entfernt (Al-12-14, Branch `gamehub/navigation`)

Reiner Umbau, das Verhalten bleibt gleich (die Auswahl „Kartenquelle“ war seit ADR-024 ausgeblendet).

- Gelöscht: `taboo/cardGenerator`, `taboo/validateGeneratedCards`, `infrastructure/localTabooCardGenerator`, `infrastructure/ollamaTabooCardGenerator`, `data/tabooLocalCandidates`, `presentation/taboo/TabooGeneration`, `useTabooRefill` und deren Tests.
- `cardPlan.ts` enthält nur noch `requiredCards`. `TabooSettings` hat kein `cardSource` mehr; gemerkte Einstellungen mit dem Feld werden weiter gelesen. `useTabooStart.startGame` ist nicht mehr asynchron.
- Das Ereignis `addCards` der Tabu-Zustandsmaschine hatte keinen Aufrufer mehr und ist mit Al-12-15 entfernt.
- Geprüft: tsc, ESLint, Prettier, Schichtprüfung, 1954 Tests.

## Ungenutztes entfernt (Al-12-15, Branch `gamehub/navigation`)

Reiner Umbau, das Verhalten bleibt gleich.

- Tabu: Ereignis `addCards` (Zustandsmaschine, Tests) entfernt.
- Werwolf: `createBalancedWerewolf` und `createRandomWerewolf` standen nur in Tests; sie liegen jetzt in `src/test/werewolfSetup.ts`. `balancedSetup.ts` enthält nur noch `createCheckedWerewolf`, das Festlegen und Variablen Start nutzen.
- Geprüft: tsc, ESLint, Prettier, Schichtprüfung, 1953 Tests mit Coverage.

## Erfahrener Erzähler ohne Stimmenzahl (We-01-255, Branch `main`)

Fachliche Änderung: Im Niveau „Erfahren“ wird bei der Abstimmung nur das Ergebnis getippt. Anfänger-Niveau und alle anderen Regeln bleiben gleich.

- Spiellogik: Ereignis `voteOutcome { leaders, rejected?, tie? }` in `stateTypes.ts`; `outcomeVote` in `stateVoting.ts` prüft es (nominierte Personen, keine Doppelten, bei einer Person ausscheiden/bleiben/Gleichstand, Gleichstand nur wo `voteTieAt` es zulässt); `stateMachine.ts` nutzt dasselbe Ergebnis wie bei `vote` und `voteCount`. `eventLog.ts` und `votedToday` kennen das Ereignis.
- Erzählerführung: `GuideSelection.outcome`, `setVoteResult`, `toggleVoteLeader` (`guideVote.ts`), `GuideView.voteOutcome`.
- Oberfläche: `VoteInput` zeigt bei `votes.result` Ergebnis-Knöpfe statt Zeilen mit Zahlen; `NarratorView` baut sie nur für `experienced`. Neue Texte `werewolfNarrator.guide.vote.result*` (de, en).
- Geprüft: tsc, ESLint, Werwolf- und i18n-Tests (inkl. voteOutcome.test.ts, NarratorVoteResult.test.tsx).
- Offen: Bürgermeister-Gleichstand ohne Zählung (Vorschlag im Plan: der Erzähler wählt den Sieger); Simulation/Choices (`eventChoices.ts`) nutzen weiter `voteCount`.

## Pantomime in Tabu (Ta-11-05, Branch `main`)

Fachliche Änderung: Tabu hat die Einstellung „Erklärart“ (`taboo.explain`, Sprechen oder Pantomime). Bei Pantomime werden nur die eigenen Pantomime-Karten genutzt; die Tabu-Karten werden dann nicht angeboten (und umgekehrt).

- Modell: `TabooCard.mime?: true`; `validateCard` verlangt bei Pantomime-Karten leere verbotene Wörter, sonst unverändert vier.
- Daten: `src/data/tabooPantomimeCards.ts` (`pantomimeCards`, `pantomimeCategories`, Ids `mime-<kategorie>-<stufe>-<nr>-<sprache>`).
- Oberfläche: `TabooSetup` wählt Karten und Kategorien nach der Erklärart; `TabooSetupForm` hat die Auswahl über dem Spielmodus; `TabooCardWords` zeigt in Klassisch, Auf Zeit, Gegen die Zeit und Stechen die verbotenen Wörter oder den Pantomime-Hinweis. Texte `tabooExplain.*`, `tabooRound.mimeLabel` (de, en).
- Geprüft: tsc, ESLint, Tabu-, Daten- und i18n-Tests.
- Offen: eigene Pantomime-Karten anlegen (Kartenliste), Regeltext, mehr Begriffe; als Baustein für das Spiel VS gedacht.

## Eigene Pantomime-Karten (Ta-11-06, Branch `main`)

- `TabooCardEntry`: Auswahl Kartenart; eigene Kategorien je Kartenart getrennt. `TabooCardList`: Pantomime-Karten ohne Wörterfeld. `cardExchange`: `mime` wird gelesen und geschrieben, `termKey` trennt Duplikate nach Kartenart. `TabooSetup` nimmt bei „Pantomime“ die Karten der App plus eigene Pantomime-Karten.
- Geprüft: tsc, ESLint, Prettier, 1971 Tests.

## Gemeinsame PC-Bausteine und Tabu (Al-08-06, Branch `gamehub/pc-bausteine`)

Umbau der Darstellung, Spielverhalten gleich. Neu: `game-kit/TurnSidebar.tsx` (+ Test), `.kit-turn-layout`, `.kit-turn-sidebar`, `.kit-menu-split` in `kit-desktop.css`. Tabu: `TabooRound`, `TabooCountdownRun`, `TabooRaceRun` nutzen `TurnSidebar`, `TabooSetup` trägt `kit-menu-split`; `TabooTurnSidebar.tsx` und das Tabu-eigene Split-/Seitenleisten-CSS sind gelöscht; die Zeile „P: Pause“ kommt aus `useTabooKeyLines.ts` in die Seitenleiste. Aus der Arbeit an Gleiches Wort übernommen (gleicher Inhalt wie dort, damit ein späteres Zusammenführen sauber geht): `TabPane`/`.kit-pane__body` (Scrollbalken-Abstand), `.kit-count` (Quadrat), Pokal in `AppShell`/`Icon`, Spieltitel in `global.css`.

- Geprüft: Tests, tsc, ESLint, Prettier, Schichtenprüfung; Browser bei 1024 px (Tabu Menü und laufende Runde).
- Offen: Stechen-Runde von Tabu ohne Seitenleiste (kein Hinweis auf P); Rundenübersicht und Ergebnis von Tabu am PC nicht angesehen; Imposter, Wortbombe, Werwolf noch ohne die Bausteine. Gleiches Wort nutzt TurnSidebar und .kit-menu-split auf `game/same-word`.

## Imposter, Wortbombe, Werwolf auf die PC-Bausteine (Al-08-07, Branch `gamehub/pc-bausteine`)

Umbau der Darstellung, Spielverhalten gleich. Neu im game-kit: `GameMenu` (Hauptmenü: entscheidet selbst PC/Handy über `useIsDesktop`, hält den Ansichtswechsel und die Zurück-Taste; PC = `MenuSplit`; optionales `view` nur für Imposter, dessen Kartenverwaltung das Menü überdeckt), `MenuSplit`, `TurnScreen` (Seite eines laufenden Spiels mit `kit-onepage kit-turn-layout`, Fokus und Seitenleiste) und `PlayersSidebar` (Schlüssel `kitPlayers.sidebar`). `ImposterGame`, `WordBombGame`, `WerewolfGame` übergeben nur `lineup`/`settings` an `GameMenu`; ihre eigenen Menu-/SettingsScreen-/configuring-Zustände entfallen (Werwolf: `useGameScreen` kennt „setup“ nicht mehr, das macht `GameMenu`). `WordBombRound` und Imposter-`Screen` nutzen `TurnScreen`. `TurnSidebarRow.value` ist optional.

- Geprüft: Tests, tsc, ESLint, Prettier, Schichtenprüfung; Browser bei 1024 px.
- Offen: Werwolf-Erzähleransicht am PC (braucht Entwurf); Gleiches Wort (SplitMenu in SameWordGame, Runde; Branch game/same-word) ist noch nicht auf GameMenu/TurnScreen umgestellt. Tabu: `TabooRound`/`TabooCountdownRun`/`TabooRaceRun` nutzen `TurnScreen` mit `onePage={false}` (eigenes Gitter in taboo.css bleibt), `TabooSetup` nutzt `useMenuLayout` (neu in game-kit; `GameMenu` nutzt denselben Hook), weil sein Einstellungsformular eingehängt bleiben muss; kein `GameMenu`. `TurnScreen`: `sidebar` optional, `onePage` neu; Imposter-Ergebnis und Wortbombe-Explosion/Ende am PC nicht angesehen.

## Werwolf-Erzähleransicht am PC (Al-08-08, Branch `gamehub/pc-bausteine`)

Umbau der Darstellung, Spielverhalten gleich. `NarratorView` nutzt `TurnScreen` (game-kit); bei `useIsDesktop` und nach der Rollenverteilung (nicht bei `phase === "ready"` oder Status `roles`) steht in `sidebar` eine `TurnSidebar` mit `PlayerRows` (gleicher Inhalt wie das Fenster der Übersicht, inkl. Legende). `NarratorBar` blendet am PC den Übersichtsknopf und das Fenster aus. `TurnSidebar`: `rows` optional, `children` neu. CSS: Block am Ende von `werewolf-narrator.css` (Seitenleiste 24 rem, Leiste und Ablauf links, Leiste über zwei Zeilen, zwei Spalten der Spielerkarten).

- Geprüft: Tests (neu: NarratorPcPanel.test.tsx), tsc, ESLint, Prettier, Schichtenprüfung; Browser bei 1024 px.
- Offen: Tag, Morgen, Abstimmung, Hexe/Seherin-Schritte und Ende am PC nicht einzeln angesehen; Tastenkürzel gibt es im Erzähler nicht.

## PC-Ansichten geprüft (Al-08-09, Branch `gamehub/pc-bausteine`)

Nur Darstellung, Spielverhalten gleich. `kit-desktop.css`: `.app-shell > .kit-game-bar` ab 64 rem `width: min(100%, 64rem)`; `.kit-turn-layout.kit-onepage` hat `grid-template-rows: auto minmax(0, 1fr) auto auto`, die `.kit-start-bar` sitzt in `grid-row: var(--turn-bar-row, 4)` (Werwolf setzt `--turn-bar-row: 3` in `werewolf-narrator.css`). `NarratorView`: während der Rollenverteilung (`status === "roles"` oder `phase === "ready"`) am PC `PlayersSidebar` (nur Namen, Person am Gerät markiert), danach wie bisher die Übersicht; `NarratorPcPanel.test.tsx` angepasst.

Ein Bildschirm mit nur einem Inhaltsblock (`.kit-turn-layout.kit-onepage:not(:has(> :nth-child(4)))`, erstes Kind) belegt `grid-row: 1 / span 2` und nutzt so die ganze Höhe.

Seitenleiste: `.kit-turn-layout.kit-onepage > .kit-turn-sidebar` belegt `1 / span 2`, bei fünf oder mehr Kindern `1 / span 3` (endet so mit der letzten Inhaltszeile). `.app-shell > .kit-game-bar` am PC `padding-inline: 0` und `margin-bottom: var(--space-3)`. `.im-deal__face:focus-visible` hat `outline-offset: -5px` (Ring innen).

`ScoreScreen` zeigt `eyebrow` als `label` der Kopfbox (`TurnBox`) zusammen mit `progress`/`round`; Tabu-Endbildschirme (`TabooResultView`, `TabooRaceGame`, `TabooCountdownGame`) nutzen `ActionRow` (Neues Spiel links, Gleiche Einstellungen rechts) statt `stackedActions`; Wortbombe-Bereit nutzt `TurnBox` mit Name; Werwolf-Gitter am PC: Leiste `1 / -1`, Panel ab Zeile 2, Breite 64 rem (Panel 24 rem). Breite am PC: Kopfleiste und Hauptbereich der Menüs, Editoren, Zwischen- und Zugbildschirme sind `64rem + 2 * --space-4` (Inhalt 64 rem), Menü-Split und Editor sind selbst auf 64 rem begrenzt. Reihenfolge der Knöpfe: Rot links, Grün rechts (`ActionRow`-Doku, `TabooTurnActions`: Verbotenes Wort, Überspringen, Richtig; Beenden-Dialog in `AppShell`, `RosterPicker`). `TabooTurnActions` = `StartBar` + `ActionRow` (Reihenfolge Richtig, Überspringen, Verbotenes Wort; Zweitzeile über `.kit-action-row .button small` im Baustein); `TabooRound`/`TabooRaceRun`/`TabooCountdownRun` nutzen `TurnScreen` mit `onePage`; `.taboo-round__actions` und das PC-Gitter in taboo.css entfallen; `TabooCountdownRun` zeigt die Konten-Reihe nur am Handy (`useIsDesktop`). Abstand der Zeilen im PC-Gitter überall `--space-3`. `TimerHud` zeichnet jetzt `.kit-turn` (Balken oben, `meta` = Runde links, Team Mitte, Zeit rechts als `role=timer`); Tabu übergibt die Runde (`TabooRound`, `TabooRaceRun` über `roundText`). `TurnBox` (game-kit): feste Plätze — `progress` oben, darunter `.kit-turn__row` mit `round` links, `label`/`name`/`note` in der Mitte und `aside` rechts. `ScoreScreen` zeichnet bei `progress` oder `round` diese Kopfbox statt freiem Balken/Überschrift (`eyebrow` bleibt für Endbildschirme). `progress` von Tabu zählt Runden (`max` = Runden, `value` = aktuelle Runde). Spielleiste: Tabu (klassisch, Auf Zeit) und Wortbombe übergeben keinen `status` mehr (zeigt den Spielnamen), die Runde steht in der Kopfbox. Tests prüfen den Balken (`aria-valuenow`) und `.kit-turn__round`.

- Geprüft: betroffene Tests, tsc, ESLint, Prettier; Screenshots bei 1024 und 1920 px (alle Spiele, Dialoge, Werwolf-Ende).
- Offen: Spielauswahl ohne PC-Layout (braucht Entwurf); kleiner Inhalt oben in Bereit-/Abstimmungs-/Ende-Bildschirmen; abgeschnittene Zeilen in Tabu-Kategorienliste; Dialoge schmal; Tabu-Stechen, Werwolf-Ende, 1280 px nicht aufgenommen.

## Al-08-10 Installation am Computer (gamehub/pc-bausteine)

`InstallGuide`: Der Knopf „Automatisch installieren“ steht jetzt im Android- und im Computer-Reiter (ein gemeinsames Element). Manifest, Service Worker und `installPrompt` unverändert. Geprüft: alle Tests, tsc, ESLint, Prettier; Chrome `Page.getInstallabilityErrors` auf der Live-Seite ohne Fehler.

## Al-08-11 Editor am PC (gamehub/pc-bausteine)

`TabPane` mit `wholeRows` rechnet die Höhe jetzt aus den Unterkanten der Zeilen (auch zwei Spalten, ungleiche Zeilen); `ImposterCards` und `TabooCardList` nutzen es. `.kit-manage .kit-tabpanel` ist am PC rundum abgerundet. Geprüft: alle Tests, tsc, ESLint, Prettier, Screenshot Imposter-Editor (Tabu-Editor nicht angesehen).
Die Regel `.kit-manage.kit-onepage { padding-bottom }` ist entfernt: „Fertig“ und „Spiel starten“ liegen auf derselben Position (auch am Handy).

## Al-08-12 Grundgerüst am PC (gamehub/pc-bausteine)

Letzter Block in `kit-desktop.css`: `.site-header` der Spiele 64 rem ohne Seitenabstand; `.kit-turn-layout > .kit-game-bar` (Werwolf) wie die Leiste der anderen Spiele (61 hoch, Linie, Knöpfe 2.75 rem). Neue Ansichten sollen diese Maße nicht überschreiben.
Die Kästen enden 12 px über den Knöpfen: negative `margin-top` der Startleiste im Turn-Gitter und im `ScoreScreen` nehmen die Gitter-/Spaltenabstände zurück.

## Al-08-13 Kopfbox schmal (gamehub/pc-bausteine)

`.kit-turn` ist ein Container: unter 34 rem ohne Wert rechts steht die Runde in eigener Zeile; die Runde bricht nie um. `imposterGame.hints.round` = „Runde {{round}}/{{total}}“ / „Round {{round}}/{{total}}“.
Regel: Zähler werden in beiden Sprachen als „x/y“ geschrieben, nie „x von y“; nur ganze Sätze (z. B. „Nur 2 von 3 Namen hinzugefügt“) bleiben ausgeschrieben.

## Al-08-14 und Al-08-15 (gamehub/pc-bausteine)

- Endbildschirme nutzen `game-kit/EndActions` (`onMainMenu`, `onPlayAgain`; Texte `kitEnd`). `useTabooStart.begin()` startet ohne Aufstellung; jede Partie bekommt einen eigenen Schlüssel, ebenso die Werwolf-Erzählersicht. Werwolf: „Zurück“ steht unter den Ergebnissen.
- `RevealCard` dreht per Web Animations und ruft `onToggle` erst auf der Kante auf.
- CSS: blauer Rahmen für grüne/rote Knöpfe in `.kit-start-bar`; `.kit-onepage > .kit-start-bar` ohne Verlauf; `.taboo-round__card` wächst.
- `RevealCard` dreht und drückt die ganze Karte (das `section`), nicht nur die Fläche.

## Al-08-16 (gamehub/card-slide)

- Neuer Baustein `game-kit/CardSlide` (`cardKey`, Zahl = Richtung erkennbar) um die Karten bei Werwolf, Imposter und Tabu. Der E2E-Test von Tabu nutzt nach dem Spielende „Zurück zum Hauptmenü“ (Folge von Al-08-15).

## Al-08-17 (gamehub/card-slide)

- `werewolf/roleSeen.ts` (`RoleSeenContext`): `DealCard` meldet das Aufdecken, `NarratorView` sperrt „Weiter“, solange die aktuelle Person ihre Karte nicht gesehen hat.

## Al-08-18 (gamehub/card-slide)

- `game-kit/TabPane` (`wholeRows`): Der Rest unter den ganzen Zeilen wird als Mindesthöhe auf die Zeilen verteilt. Kurze Listen bleiben unverändert.

## Al-08-20 (gamehub/card-slide)

- `game-kit/EndGameButton`: beim Warten auf das zweite Tippen gleicher Inhalt und gleiche Größe (nur rot und pulsierend); Übersetzung `exitGameAsk` entfernt.

## Al-08-23, Al-08-24 (gamehub/word-lists)

- `ConfirmButton` zeigt im Wartezustand denselben Inhalt wie vorher; die Eigenschaft `armedContent` entfällt. `armedLabel` bleibt als Name für Screenreader.
- `PlayedPool`: Einträge als Raster (`kit-setup.css`).
- Prüfungen: tsc, ESLint, 802 Oberflächentests, Build, Browser-Tests (68 grün, 40 übersprungen).

## Al-08-25, Al-08-26 (gamehub/word-lists)

- Wortbombe, Explosion: Titel und Spielername stehen in `wb-stage__main`, die Frage darunter; am PC nimmt die Bühne die ganze Höhe ein.
- `PlayerAdder` und das Namensfeld der Spielerliste setzen `data-next` am Plus-Knopf; der Rahmen ist derselbe wie bei den anderen nächsten Schritten.
- Offen: Auf sehr niedrigen Fenstern (640 px) ist in der Spielerliste das Feld für eine neue Gruppe unten abgeschnitten.
- Prüfungen: tsc, ESLint, 805 Oberflächentests, Build, Browser-Tests (68 grün, 40 übersprungen).

## 2026-12-24 Gleiche Breite in Startseite und Spielen (Al-08-27, Branch `gamehub/word-lists`)

- Nur Stylesheets, keine Schnittstellen geändert: `global.css`, `kit-setup.css`, `kit-desktop.css`, `kit-choice.css`, `games/imposter.css`.
- Die Startseite zeigt keinen Scrollbalken mehr und ist unter 48 rem so breit wie die Spiele.
- Rahmen in den unteren Leisten liegen innerhalb der Knopffläche; `.kit-choice input` hat keine Mindesthöhe.
- Am PC liegt die Knopfzeile der Einstellungen über der Leiste der Aufstellung (`z-index: 3`).
- Offen war: `e2e/language-parity.spec.ts` meldet in der Spielerliste verschieden breite Gruppenzeilen (behoben mit Al-08-29).

## 2026-12-24 Kopfleiste der Startseite (Al-08-28, Branch `gamehub/word-lists`)

- `global.css`: Die Kopfleiste der Startseite ist `sticky` statt `relative`. Sonst bleibt alles gleich.

## 2026-12-24 Sprachtest der Spielerliste (Al-08-29, Branch `gamehub/word-lists`)

- Nur `e2e/language-parity.spec.ts`: `controlSizes` wartet zwei Bildaufbauten ab. Direkt nach dem Öffnen eines Fensters galten einzelne Werte noch nicht (Übergänge von 0,01 ms bei reduzierter Bewegung). Das Verhalten der App bleibt gleich.
- Prüfungen: language-parity 10/10 (fünffach wiederholt), alle Browser-Tests 68 grün, 40 übersprungen, tsc, Prettier.

## 2026-12-24 Zahnrad in der Spielleiste (Al-08-30, Branch `gamehub/word-lists`)

- Neuer Baustein `game-kit/GameSettingsButton.tsx` ersetzt `SoundButton` (entfernt) und den Regelknopf in `GameBar`. Reihenfolge: Status, eigene Knöpfe des Spiels, Zahnrad, Beenden. `GameBar` behält seine Eigenschaften.
- `Icon` kennt `gear` und eine optionale Größe; die Startseite nutzt dasselbe Zeichen.
- Ton stummschalten braucht jetzt zwei Tipper (Zahnrad, Aus).

## 2026-12-24 Lautsprecher am Regler (Al-08-31, Branch `gamehub/word-lists`)

- `VolumeSlider` enthält den Lautsprecherknopf; `GameSettingsButton` zeigt nur noch diesen Baustein statt An/Aus und Regler. Auch die App-Einstellungen nutzen ihn.
- `FeedbackProvider` merkt sich `off`: Stumm außerhalb eines Spiels ändert die Lautstärke nicht mehr. Alte gespeicherte Werte gelten weiter.
