# Entwurf: Gemeinsame Ansicht für Teams, Spieler und Spieleinstellungen

> **Stand 2026-11-17 (maßgeblich vor allen älteren Hinweisen unten):** Ein Spiel öffnet auf der **Aufstellung** (`LineupScreen`/`LineupSetup`); die Spieleinstellungen sind ein eigener Bildschirm (`SetupScreen` mit `formRef`), den ein Symbolknopf links neben dem Startknopf öffnet (`StartBar` mit `sideAction`), „Fertig“ führt zurück. Der Knopf „Starten“ im Hauptmenü gibt es nicht mehr. Dazu neue Bausteine: `TabPane`, `ManageScreen`, `ScoreScreen` (mit Reiter, Fortschritt, Konfetti), `Scoreboard`, `ResultList`, `Confetti`, `HeadingLegend` (Info-Knopf neben dem Text der Überschrift), `ActionRow`; in der Aufstellung gelten: „Letzte … laden“ und „… leeren“ nebeneinander, Teamreihenfolge mit Platznummer außerhalb der Box, Symbolknöpfe für Standard und Zufall, „Spieler entfernen“ in der Teamwahl. Der Leitfaden für neue Spiele (`docs/GAMEHUB_NEW_GAME_GUIDE.md`) beschreibt den aktuellen Aufbau, die Oberflächenregeln stehen in `docs/GAMEHUB_UI_RULES.md`. Der Spieler-Reiter bleibt im Kit, **Tabu verzichtet darauf** (`Ta-10-09`).
>
> **Stand 2026-11-14 (`ADR-026`):** Die Bereiche der Aufstellung und des Hauptmenüs sind Reiter (`SetupTabs`) statt `SetupSection`-Kapitel; `SetupSection` bleibt in der Datenansicht.
>
> **Stand 2026-11-14 (`ADR-025`):** Die Aufstellung ist konfigurierbar: `LineupSetup` zeigt je nach `LineupConfig` des Spiels die aufklappbaren Boxen „Spieler“ (`PlayersSetup`) und „Teams“ (`TeamsSetup` mit `withPlayers`). `TeamsSetup` hat die Prop `players` nicht mehr; das Hinzufügen von Spielern gehört zu `PlayersSetup`. Startregeln liefert `validateLineup`. Jede Box lädt ihren Teil der gemerkten Gruppe; die Box „Teams“ hat zusätzlich „Teams leeren“ (nebeneinander mit „Letzte Teams laden“, beide immer sichtbar, bei Bedarf gesperrt). `PlayersSetup` ist die einfache Spielerliste (Hinzufügen, Entfernen), `TeamsSetup` enthält Anzahl, Auslosen, Teamkarten mit Namensknöpfen (Spieler werden per Drag and Drop mit `usePlayerDrag` in ein Team gezogen, ein Tipp öffnet die Teamwahl) und die Reihenfolge (`TeamOrder`).
>
> **Stand 2026-11-13 (`ADR-023`):** Teams und Spieler stehen nicht mehr im Hauptmenü, sondern in der Ansicht **Aufstellung** nach „Starten“ (`LineupScreen`). Dieses Dokument beschreibt die ursprüngliche Aufteilung; die Bausteine `TeamsSetup` und `PlayersSetup` sind unverändert, nur ihr Ort ist ein anderer.

Dieses Dokument gehört zu Phase Al-09 (`Al-09-01`). Die Entscheidungen in Abschnitt 6 sind getroffen (siehe `ADR-020`); gebaut wird in `Al-09-02`. Es baut auf `ADR-017` (Spielbausteine und Spielmodul-Vertrag) und `docs/GAMEHUB_NEW_GAME_GUIDE.md` auf.

## 1. Ziel

Teams, Spieler und Spieleinstellungen kommen in jedem Spiel vor. Sie sollen einmal gebaut werden und für alle Spiele gleich aussehen und sich gleich verhalten. Ein neues Spiel soll nur noch angeben, **welche** Einstellungen es hat, nicht **wie** Teams, Namen, Reihenfolge und Spieler dargestellt und gelesen werden.

## 2. Ist-Zustand (Tabu)

| Teil | Ort | Bemerkung |
|---|---|---|
| Abschnitte „Teams und Spieler“ und „Spieleinstellungen“, Werkzeugleiste, Startleiste | `TabooSetupForm.tsx` | Aufbau gehört zu keinem Spiel, steckt aber im Tabu-Formular. |
| Teamanzahl (2 bis 6), Teamnamen, Reihenfolge (zufällig oder wie eingegeben) | `TabooSetupForm.tsx`, gelesen in `TabooSetup.tsx` (`submit`) per `FormData` | Die Regeln „Name leer gibt Team N“, „Reihenfolge zufällig mischen“ stehen im Container. |
| Spielerliste und Verteilung auf Teams | `TabooPlayers.tsx` | Eigener Zustand, **fließt nicht ins Spiel**: die Verteilung ist nur eine Übersicht. |
| Reine Logik | `business/shared/players.ts` (`parsePlayers`, `splitIntoTeams`), `teamOrder.ts` (`normalizeOrder`, `moveTeam`, `randomOrder`, `isDefaultOrder`) | Schon spielunabhängig und getestet. |
| Texte | `tabooSetup.teams*`, `tabooSetup.team*`, `tabooPlayers.*` in `taboo.ts` je Sprache | Gehören zum Tabu-Namensraum. |
| Stile | `taboo.css` (`taboo-section`, `taboo-team-names`, `taboo-players`, `taboo-toolbar`) | Ebenfalls Tabu. |
| Spieleinstellungen | `ChoiceGroup` (eine zusammenhängende Knopfleiste, auch als Umschalter von Ansichten), `InfoButton` im `game-kit` | Bausteine sind schon gemeinsam, die Zusammenstellung nicht. |

Das Spiel bekommt heute nur `teams: { id, name }[]` (`GameConfiguration` in `business/games/taboo/model.ts`).

## 3. Was Spiele brauchen (angenommen, noch nicht abgestimmt)

- **Mit Teams** (Tabu, Kartenspiel in Teams): Teamanzahl in Grenzen, Namen, Reihenfolge, optional Spieler je Team.
- **Nur Spieler** (Wortbombe): eine Liste von Namen ohne Teams.
- **Einstellungen:** je Spiel eigene Gruppen (Runden, Dauer, Kartenquelle, Schwierigkeit …) mit Info-Knöpfen.
- **Regeln und weitere Knöpfe** oben rechts (bei Tabu „Spielregeln“ und „Karten“).
- **Start** unten, mit Fehlermeldungen oben.

## 4. Entwurf

### 4.1 Reine Logik in `src/business/shared/` (ohne React)

- Typen `TeamSetup { id, name, players: readonly string[] }` und `TeamSetupInput { count, names, orderMode, players, assignment }`.
- `buildTeams(input, { defaultName })`: gibt die Teams **in Spielreihenfolge** zurück (leere Namen werden zu „Team N“, Reihenfolge aus `input.order`, einer Liste von Teamnummern, leer = Team 1, 2, 3 …; Spieler den Teams zugeordnet; seit 2026-11-14, früher Zufall beim Start). Ersetzt den Code in `TabooSetup.submit`.
- `TeamRules { minTeams, maxTeams, defaultTeams }` und `validateTeamSetup` (Grenzen, doppelte Namen, bei Bedarf Mindestzahl Spieler je Team).
- `parsePlayers` und `splitIntoTeams` bleiben, wo sie sind.
- Alles mit Tests, Zufall wird eingespeist, wie bei `shuffle`.

### 4.2 Oberfläche in `src/presentation/game-kit/`

- **`SetupScreen`** (Hülle): Fehlermeldungen oben, Werkzeugleiste oben rechts (`toolbar`), Abschnitte als Kinder, Startleiste unten (`StartBar`). Das Spiel gibt `formId`, `onSubmit`, Startknopf-Text und ob der Start gesperrt ist.
- **`SetupSection`**: Überschrift plus Inhalt mit einheitlichem Abstand (der heutige `taboo-section`).
- **`TeamsSetup`**: Teamanzahl, Namensfelder, Reihenfolge, Spielerliste mit Verteilung; Props `rules: TeamRules`, `players: "off" | "optional" | "required"`, `value` und `onChange` (Abschnitt 6, Frage 1).
- **`PlayersSetup`** (nur Spieler, ohne Teams): dieselbe Spielerliste, nur ohne Verteilung (Abschnitt 6, Frage 2).
- **Spieleinstellungen** brauchen keinen neuen Baustein: Das Spiel setzt `ChoiceGroup` und `InfoButton` in eine `SetupSection`. Eine „Einstellungs-Beschreibung“ als Daten (Schema) bauen wir nicht, solange es nur Tabu gibt (YAGNI, siehe ADR-017).

### 4.3 Texte und Stile

- Neue Textdatei je Sprache `src/i18n/resources/<sprache>/kit.ts` (wie `taboo.ts`, in `common.ts` eingebunden): Abschnittsüberschriften, Team- und Spielertexte, Hinweise. Die Tabu-Schlüssel dafür entfallen. Die Tests zu Übersetzungsqualität und -parität laufen weiter automatisch.
- Stile wandern aus `taboo.css` in eine Kit-Datei (`styles/game-kit.css`) mit Präfix `kit-`. Tabu behält nur Tabu-Stile.
- Zugängliche Namen bleiben gleich (Gruppe „Teams“, „Name von Team 1“ …), damit Tests und e2e stabil bleiben.

### 4.4 Handy- und PC-Layout (Phase Al-08)

Der Baustein erscheint in jedem Spiel, deshalb wird das PC-Layout hier **mitgedacht, aber nicht in `Al-09-02` gebaut**:

- Handy: eine Spalte wie heute (Teams und Spieler, darunter Einstellungen, Startleiste unten).
- PC: zwei Spalten (links Teams und Spieler, rechts Einstellungen), Startknopf rechts unten statt Leiste über die ganze Breite.
- `SetupScreen` ist der einzige Ort, der das Raster festlegt; Spiele ändern nichts.

### 4.5 Merken zwischen Spielen (`Al-09-03`, umgesetzt)

**Umgesetzt anders als zuerst entworfen:** Die Gruppe ist ein kleiner Datensatz (Teamnamen, Reihenfolge, Spielerliste, Verteilung) und liegt im lokalen Speicher des Browsers (`localStorage`, Schlüssel `gamehub.teamSetup`), nicht in IndexedDB. Das vermeidet eine Schemaänderung der Kartendatenbank und passt zu den Spracheinstellungen. Der Port `TeamSetupMemory` (`src/business/shared/savedTeamSetup.ts`) kapselt den Speicher; ein Wechsel auf IndexedDB ändert nur den Adapter `src/infrastructure/localStorageTeamSetupMemory.ts`.

Ursprünglicher Entwurf:

Ein Port `PlayerRosterRepository` in `business/shared` und eine IndexedDB-Ablage (Schemaversion 2 mit Migration) für die zuletzt benutzten Teams und Spieler. `TeamsSetup` bietet dann „Letzte Gruppe laden“ an, in jedem Spiel. Nicht Teil von `Al-09-02`.

## 5. Umbau von Tabu (verhaltensgleich)

1. Reine Logik `buildTeams` und `TeamRules` mit Tests; Tabu ruft sie in `submit` auf, statt die Teams selbst zu bauen.
2. `SetupSection`, `SetupScreen` einführen; `TabooSetupForm` benutzt sie. Stile und Texte ziehen um.
3. `TeamsSetup` einführen (mit den Spielerdaten), `TabooPlayers` und der Teamabschnitt im Formular entfallen.
4. Leitfaden für neue Spiele ergänzen (`docs/GAMEHUB_NEW_GAME_GUIDE.md`), Tests anpassen, e2e unverändert grün.

Nach jedem Schritt laufen alle Tests, Prettier, tsc und eslint.

## 6. Entscheidungen

**Entschieden (Auftraggeber, 2026-11-12):**

1. **Teams und Spieler gesteuert:** `TeamsSetup` ist gesteuert (`value` und `onChange`) und liefert dem Spiel Teams **mit ihren Spielern**. Die übrigen Einstellungen bleiben normale Formularfelder.
2. **Spiele ohne Teams jetzt vorsehen:** Der zweite Baustein `PlayersSetup` (nur Spielerliste, ohne Verteilung) wird gleich mit gebaut.
3. **Merken zwischen Spielen später:** `Al-09-03` bleibt eine eigene Aufgabe nach `Al-09-02`.

**Vorläufig angenommen (nicht ausdrücklich beantwortet, jederzeit änderbar):**

4. **Spielerzuordnung bei Tabu:** Sie geht ins Spiel (Teams mit Spielern), die Rundenübersicht zeigt sie zunächst **nicht**. Das Anzeigen ist eine kleine Folgeänderung, sobald der Auftraggeber es möchte.
5. **Grenzen:** Standard 2 bis 6 Teams, Teamname und Spielername bis 24 Zeichen; je Spiel über `TeamRules` einstellbar.

## 7. Risiken

- **Regressionen im Tabu-Setup:** gemildert durch die vorhandenen Tests (Komponenten, Sprachdurchläufe, e2e mit Layoutprüfung) und kleine Schritte.
- **Typisierte Übersetzungsschlüssel:** die Umstellung ändert viele Schlüsselnamen; die Typprüfung meldet jede vergessene Stelle.
- **Zu allgemein gebaut:** darum bewusst kein Einstellungs-Schema und keine Spiel-Engine (ADR-017).
- **Gesteuerter Zustand:** mehr Code als `FormData`, dafür klare Schnittstelle. Das Formular der Spieleinstellungen bleibt unverändert.

## Übergabe: Kartenrückseite `CardBack` (Al-12-20, 2026-12-26)

- **Branch:** `gamehub/word-lists` (noch nicht committet).
- **Fachlich:** Eine Rückseite für alle Kartenspiele, vom Auftraggeber ausgewählt. Keine Fremdgrafiken, kein Netzzugriff. Keine Spiellogik geändert.
- **Dateien:** `src/presentation/game-kit/CardBack.tsx`, `CardBack.test.tsx`, Export in `index.ts`.
- **Schnittstelle:** `<CardBack className?>` ist so groß, wie das Elternelement es zulässt, und steht darin immer hochkant (5:7) und mittig, nie gestreckt oder liegend (Vorgabe des Auftraggebers: die Karte muss überall richtig aussehen). Für Screenreader ausgeblendet (keine sichtbaren Texte, daher keine Übersetzungen).
- **Konsequenz für die Oberfläche:** Ist die Vorderseite breiter als hoch, ist die Rückseite schmaler als sie. Wer eine Drehung baut, gibt der Karte am besten auch vorn die Hochkantform.
- **Aufbau:** Ein Eckviertel wird dreimal gespiegelt, die Blüte in der Mitte nicht.
- **Prüfungen:** `CardBack.test.tsx` (5 Tests) bestanden, TypeScript, ESLint und Prettier ohne Befund; Darstellung in Edge in Flächen verschiedener Form angesehen.
- **Offen:** Einbau in die Umblätter-Animation der Tabu-Karte; Blick auf ein echtes Handy.

## Übergabe: Umblättern bei Tabu (Al-12-21, 2026-12-26)

- **Branch:** `gamehub/word-lists` (noch nicht committet).
- **Fachlich:** Nach Richtig, Überspringen oder Verbotenem Wort blättert die oberste Karte nach links um und zeigt `CardBack`; darunter liegt die nächste. Kein neuer Ton. Spiellogik unverändert.
- **Schnittstelle:** `<CardSlide turns>`: Kartenwechsel blättert um, Öffnen und Schließen der Ansicht schieben wie bisher. Bei reduzierter Bewegung wechselt die Karte sofort.
- **Dateien:** `game-kit/CardSlide.tsx` (+ Test), `styles/kit-feedback.css`, `styles/games/taboo.css`, die vier Tabu-Rundenansichten.
- **Oberfläche:** Die Tabu-Karte hat jetzt am Handy und am PC das Format 5:7 und liegt als Stapel da.
- **Offen:** Blick des Auftraggebers auf ein echtes Gerät.

## Übergabe: Eine Kartenform für alle Spiele (Al-12-22, 2026-12-26)

- **Branch:** `gamehub/word-lists` (noch nicht committet).
- **Fachlich:** Jede Spielkarte (Werwolf, Imposter, Tabu) ist am Handy und am PC gleich geformt (5:7, hochkant). Spiellogik unverändert.
- **Schnittstelle:** Klassen `kit-card-room` (Raum) und darin `kit-playing-card` (Karte) in `styles/kit-feedback.css`; `RevealCard` setzt beide selbst, Tabu an seinen Karten. Neue Kartenspiele verwenden sie ebenfalls, ohne eigene Höhen- oder Breitenregeln.
- **Nachgebessert:** Die Karte ragte bei mittlerer Fensterbreite über die Spalte hinaus. Sie richtet sich jetzt nach Höhe und Breite ihres Raums; bei 360, 375, 486, 660, 900, 1366 und 1600 px gemessen.
- **Prüfungen:** Karten in allen drei Spielen bei 375x812, 320x900, 360x640 und 1366x768 gemessen (Verhältnis 0,714, aufgedeckt kein Überlauf).
- **Offen:** Blick des Auftraggebers auf ein echtes Gerät.

## Übergabe: Kleine Fenster, Tabu wieder mit Wischen (Al-12-23, 2026-12-26)

- **Branch:** `gamehub/word-lists`.
- **Fachlich:** Schrift und Abstände auf den Karten sind Anteile der Kartenbreite (Klasse `kit-playing-card`); mit Maus schrumpft die Grundschrift der App in kleinen oder niedrigen Fenstern bis 13 px (auf Touch-Geräten nicht, wegen der Größe der Tippflächen). Umblättern und Stapel bei Tabu (Al-12-21) sind auf Wunsch des Auftraggebers zurückgenommen, `<CardSlide turns>` gibt es nicht mehr. `CardBack` bleibt als Baustein, wird derzeit aber nirgends angezeigt. Spiellogik unverändert.
- **Dateien:** `styles/kit-feedback.css`, `styles/global.css`, `styles/games/{taboo,imposter}.css`, `werewolf-narrator.css`, `game-kit/CardSlide.tsx`, die vier Tabu-Rundenansichten.
- **Offen:** Rollenkarte mit Variante und Amulett in sehr kleinem Fenster ansehen.

## Übergabe: Bewertete Tabu-Karte blendet aus (Al-12-24, 2026-12-26)

- **Branch:** `gamehub/word-lists`.
- **Fachlich:** Vom Auftraggeber an einer Vorschau gewählt: Richtig grüner Rand und Schein, verbotenes Wort roter Rand mit Rütteln, Überspringen nur kurz dunkel ohne Farbe. Danach blendet die Karte aus und die neue ein. Der Begriff rutscht nicht mehr einzeln herein. Spiellogik unverändert.
- **Schnittstelle:** `<CardSlide fades>` und `rateCard(rating)` aus `game-kit`; Öffnen und Schließen der Ansicht schieben wie bisher. Bei reduzierter Bewegung wechselt die Karte sofort.
- **Dateien:** `game-kit/{CardSlide,cardRating}`, `styles/kit-feedback.css`, `taboo/TabooTurnActions.tsx`, die vier Tabu-Rundenansichten.

## Übergabe: Spiel verlassen blendet über (Al-12-25, 2026-12-26)

- **Branch:** `gamehub/word-lists`.
- **Fachlich:** Beim Beenden eines Spiels (Knopf, Zurück-Taste) und bei „Hauptmenü“ nach Spielende blendet der Bildschirm aus und das Menü ein; keine Karte schiebt sich mehr weg. Spiellogik unverändert.
- **Schnittstelle:** `fadeToMenu(leave)` aus `game-kit` (View Transitions; ohne Unterstützung oder mit reduzierter Bewegung sofort). `EndGameButton` und `EndActions` nutzen es selbst.
- **Dateien:** `game-kit/{fadeToMenu,CardSlide,EndGameButton,EndActions}`, `AppShell.tsx`, `styles/kit-feedback.css`.

## Übergabe: Eine Karte und eine Kopfbox (Al-12-26, 2026-12-26)

- **Branch:** `gamehub/word-lists`.
- **Fachlich:** Ein Rahmen und ein Format für alle Spielkarten; der doppelte Rahmen der noch verdeckten Imposter-Karte entfällt. Kopfbox nur dort, wo es schon eine gab, dann gleich: Runde links, Name in der Mitte, Uhr rechts, immer gleich hoch. Spiellogik unverändert.
- **Schnittstelle:** neu `<PlayingCard>` aus `game-kit`; `TurnBox` hat zusätzlich `bar`, `className`, `nameClassName`, `nameElement`; `TimerHud` baut auf `TurnBox` auf, `meta` ist jetzt Text.
- **Dateien:** `game-kit/{PlayingCard,TurnBox,TimerHud}.tsx`, Kit-Styles, Styles von Imposter/Tabu/Wortbombe, die vier Tabu-Rundenansichten, `wordBomb/TaskCard.tsx`.
