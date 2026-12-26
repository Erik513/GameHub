# Übergabe: Sounds und Animationen

## 2026-12-23, Al-12-16, Branch `gamehub/pc-bausteine`

**Fachliche Änderung:** Töne, Vibration und Animationen in allen Spielen und in der Spielauswahl. Spielregeln und Spiellogik bleiben unverändert. Entscheidung: ADR-027.

**Betroffene Dateien:**

- Port und Adapter: `src/business/shared/feedback.ts`, `src/infrastructure/webAudioFeedback.ts`
- Gemeinsame Bausteine: `game-kit/FeedbackProvider.tsx`, `FeedbackContext.ts`, `SoundButton.tsx`, `Blast.tsx`, `PhaseVeil.tsx`; angepasst: `GameBar`, `TimerHud`, `useCountdown`, `ScoreScreen`, `RevealCard`
- Spiele: `WordBombRound`, `TaskCard`, `TabooTurnActions`, die vier Tabu-Zugansichten, `TabooTiebreakOverview`, `ImposterRound`, `ImposterEnd`, `NarratorView`, `werewolf/useNarratorCues.ts`, `GameSelectionPage`
- App: `main.tsx`, `AppRoot.tsx`, `SettingsDialog.tsx`, Übersetzungen `kitSound` (de, en), `styles/kit-feedback.css`

**Schnittstellen:** `AppRoot` hat neu `feedbackPlayer` (ohne ihn bleibt die App stumm und zeigt keine Ton-Schalter). `ScoreScreen` hat neu `suspense`. Gemerkt wird unter `app.sound`.

**Regeln für neue Töne:** Nie rollen- oder restzeitabhängig. Werwolf nur bei Momenten, die alle kennen dürfen, und nie beim Zurückgehen.

**Prüfungen:** 205 Testdateien mit 1999 Tests grün (inkl. Coverage-Schwellen), `tsc`, ESLint, Prettier der geänderten Dateien, Schichtprüfung und Produktions-Build. Playwright (e2e) nicht ausgeführt.

**Offen:** Klang und Animationen am Gerät abnehmen (besonders iPhone mit Stummschalter, Breite der Spielleiste am Handy). Die Kopie unter `work/dashboard` existiert in diesem Arbeitsordner nicht.

## 2026-12-23, Al-12-16: Lautstärkeregler

Statt der vier Knöpfe (Aus, Leise, Normal, Laut) gibt es einen Regler von 0 bis 10 (`game-kit/VolumeSlider.tsx`, Wunsch des Auftraggebers). Start ist 7. `Feedback` hat `volume`, `setVolume` und `keepVolume` statt `level` und `setLevel`.

## 2026-12-23, Al-12-16: ohne Trommelwirbel

Der Ton `drums` und die verzögerte Anzeige des Gewinners sind entfernt (Wunsch des Auftraggebers: kein Warten auf einen Ton). `ScoreScreen` hat kein `suspense` mehr. Nach der Werwolf-Abstimmung erklingt nur noch bei einer Verbannung der Todeston, sofort.

**Prüfungen:** `tsc`, ESLint, Build, 207 Testdateien mit 2011 Tests.

## 2026-12-23, Al-12-16: überarbeitete Töne

Nur `infrastructure/webAudioFeedback.ts` (und sein Test): angeschlagene Klänge, weicher Tiefpass, nur ein Hauch berechneter Raumhall (der erste, längere Hall war dem Auftraggeber zu viel), feste Pegel je Ton (`levels`, per Messung kalibriert), Nacht als Gegenstück zum Tag mit Grillen (vom Auftraggeber gewählt) statt Wolfsruf. Schnittstellen und Verhalten sind gleich; die Töne werden weiterhin berechnet, es gibt keine Sounddateien. Neue Töne brauchen einen Eintrag in `levels`.

**Prüfungen:** `tsc`, ESLint, Schichtprüfung, Build, Prettier, 2011 Tests, Playwright 68 bestanden und 40 planmäßig übersprungen.

**Offen:** Klang am Handy abnehmen; die Explosion gefällt dem Auftraggeber noch nicht.

## 2026-12-23, Al-12-16: Wolfsgeheul und Jägerschuss

Zwei neue `SoundCue`: `howl` und `shot`. Der Adapter lädt dafür die Aufnahmen aus `src/assets/sounds` mit der ersten Berührung; alle anderen Töne bleiben berechnet. `useNarratorCues(state, { wolves, shot })` spielt das Geheul einmal pro Nacht beim Aufruf der Werwölfe (nach dem Nachtton) und den Schuss, wenn das Ziel des Jägers bestätigt ist. Entscheidung: Nachtrag zu ADR-027; Quellen in `THIRD_PARTY_NOTICES.md`.

**Prüfungen:** `tsc`, ESLint, Schichtprüfung, Build, 2021 Tests, Playwright, Prettier; beide Dateien sind in der gebauten App ohne Netz abspielbar.

**Offen:** Klang und Zeitpunkt in einer echten Runde abnehmen; Explosion der Wortbombe.

## 2026-12-23, Al-12-16: Nacht erst nach „Beginnen“

Nachtton und Nacht-Einblendung kamen schon auf dem Bildschirm „Alle Rollen sind verteilt“. `useNarratorCues` bekommt jetzt `waiting` (Schritt `ready`) und löst beides erst aus, wenn der Erzähler beginnt.

## 2026-12-23, Al-12-16: Szene für Nacht und Tag

`PhaseVeil` (game-kit) ist jetzt eine antippbare Szene mit Überschrift und Satz (Texte `kitVeil` in beiden Sprachen), die nach 5 Sekunden von selbst verschwindet, auch bei reduzierter Bewegung. `useNarratorCues` gibt `{ veil, closeVeil }` zurück: Das Geheul kommt nach der Nacht-Szene, der Todeston 1,5 Sekunden nach der Tag-Szene. Die Verzögerung ist fest, damit der Erzähler weiß, wann der Ton kommt.

**Prüfungen:** `tsc`, ESLint, 2023 Tests, Build, Playwright 68 bestanden und 40 planmäßig übersprungen (mit den zeitgleich offenen Änderungen einer anderen Sitzung im selben Ordner).

**Offen:** In einer echten Runde abnehmen; Explosion der Wortbombe.

## 2026-12-23, Al-12-16: Kartenwischen

Neuer `SoundCue` `swipe` (vom Auftraggeber aus drei Proben gewählt). `CardSlide` spielt ihn bei jeder Bewegung, wenn `audible` gesetzt ist: nur beim Weitergeben der Karten in Imposter und Werwolf. Tabu und Wortbombe bleiben ohne, dort klingt im selben Moment schon ein anderer Ton. Ohne Bewegung (reduzierte Bewegung) kein Wischen.

**Prüfungen:** `tsc`, ESLint, Schichtprüfung, 2026 Tests, Build, Playwright 68 bestanden und 40 planmäßig übersprungen.

**Offen:** Klang im Spiel abnehmen.

## 2026-12-23, Al-12-16: längere Überblendung

Die Szene dauert 6,5 Sekunden. Solange sie steht, ist alles darunter in `.ww-night` unsichtbar; der Schritt erscheint danach weich. Im Browser nachgemessen (Nacht nach „Beginnen“).

## 2026-12-23, Al-08-21: Stumm je Spiel

`app.sound` hält zusätzlich `mutedGames` (ältere Speicherstände: leer). `App` meldet das offene Spiel mit `useOpenGame`; der Kontext bietet `muted` und `openGame`. Ist das offene Spiel stumm, steht der Ausgabepegel auf 0, also verstummen auch laufende Töne. Vibration bleibt unberührt.

**Prüfungen:** `tsc`, ESLint, 2029 Tests, Build und Playwright.

## 2026-12-24, Al-12-16: Kulisse für Nacht und Tag

Vom Auftraggeber gewählt: T2 und T3 am Tag, K2 und K3 in der Nacht, volle Länge. Port `FeedbackPlayer.ambience("day" | "night" | null)`, Adapter `webAudioAmbience.ts`: Ausschnittweise abgespielt über Medienelemente am gemeinsamen Ausgang (folgt Lautstärke und Stummschaltung), 5 s Übergang am Schleifenende und bei Lautstärkewechseln (Tag und Nacht gleich: alle 10 bis 30 s ein neuer Zufallswert zwischen 30 und 80 %, nie still), 2 s Ausblenden beim Wechsel, Pause bei verdeckter App. `useNarratorCues` wählt die Szene; vor „Beginnen“, nach Spielende und beim Verlassen bleibt es still.

**Prüfungen:** `tsc`, ESLint, Schichtprüfung, 2034 Tests, Build, Playwright 68 bestanden und 40 planmäßig übersprungen; in Chrome Start, Stumm und wieder Ton geprüft.

**Offen:** Auf dem iPhone nicht geprüft. Lautstärke und Phasenlängen im Spiel abnehmen.

## 2026-12-24: Ton-Auswahl der Werwolf-Konfiguration

`useNarratorCues` wertet `WerewolfSoundsContext` (`werewolfSounds.ts`, Oberfläche und Speicherung aus dem GameHub-Chat) aus: `ambience` = Kulisse, `roles` = Heulen und Schuss, `signals` = Nacht, Tag und Todesglocke. Neue Rollengeräusche gehören unter `roles`.

## 2026-12-24, Al-12-16: Nachtaufnahme K2 entfernt

Dem Auftraggeber sind die Grillen von K2 zu nervig. `night-crickets.mp3` ist gelöscht, die Nacht nutzt nur K3. Offen: ob eine zweite Nachtaufnahme gesucht wird.

## 2026-12-24, Al-12-16: Wechsel zwischen den Aufnahmen

Auf Wunsch des Auftraggebers: nach 60 bis 150 s sinkt die Lautstärke auf 30 %, dort blendet eine andere Aufnahme der Szene ein (nur wenn es mehrere gibt; nachts derzeit nur K3). Am Ende einer Aufnahme folgt eine zufällige der Szene an zufälliger Stelle. Gemessene Lautstärkeunterschiede sind je Datei ausgeglichen. Neue Aufnahmen: Datei, Eintrag in `scenes` und `trims` in `webAudioAmbience.ts`, `THIRD_PARTY_NOTICES.md`.

**Prüfungen:** `tsc`, ESLint, 2040 Tests; in Chrome mit beschleunigter Uhr beide Tagaufnahmen nacheinander gehört worden (Player-Zustand geprüft, nicht der Klang).

## 2026-12-24, Al-12-16: sechs Aufnahmen in guter Qualität

Vom Auftraggeber gewählt: zusätzlich T4 (`day-garden`), K5 (`night-owls`), K8 (`night-tawny-owl`); alle sechs jetzt als HQ-Vorschau (rund 30 MB, App 32,8 MB). Lautstärke je Datei in `trims` ausgeglichen.

**Prüfungen:** `tsc`, ESLint, Schichtprüfung, 2040 Tests, Build, Playwright 68 bestanden und 40 planmäßig übersprungen; in Chrome alle sechs über den echten Player gestartet (Zustand geprüft, nicht der Klang).

**Offen:** Wunsch sind je vier Aufnahmen; es fehlt je eine. iPhone ungeprüft, auch ob die große Offline-Installation dort durchläuft.

## 2026-12-24: K8 zum Tag, Hinweis in der Szene unten

K8 (Rotkehlchen) klang nachts nach Tag und gehört jetzt zur Tageskulisse (`day-tawny-owl`). Damit vier Aufnahmen am Tag, zwei in der Nacht. Der Überspringen-Hinweis der Nacht-/Tagszene steht unten.

## 2026-12-24: einheitliche Namen und gleiche Lautstärke

Dateien: `ambience-day-1..4.mp3`, `ambience-night-1..2.mp3`, `effect-wolf-howl.mp3`, `effect-rifle-shot.mp3` (frühere Probenkürzel: Tag 1 = T2, Tag 2 = T3, Tag 3 = T4, Tag 4 = K8, Nacht 1 = K3, Nacht 2 = K5). Alle Cues nachgemessen und angeglichen (ohrgewichtet, lauteste 200 ms: rund -25 dB, kurze Klicks -26 bis -28, Explosion lauter, Kartenwischen absichtlich leise); Aufnahmen über `recordingLevels`, Kulissen über `trims`.

## 2026-12-24, Al-12-16: Rollengeräusche und weitere Kulissen (Branch `gamehub/word-lists`)

**Fachliche Änderung:** `useNarratorCues` bekommt statt `wolves` den aufgerufenen Ruf (`called`); Amor (`bow`), Leibwächter und Dorfmatratze (`door`), Trunkenbold (`bottles`) und Werwölfe (`howl`) klingen einmal pro Nacht, auch bei Scheinaufrufen. Der Todesfall (`death`) ist eine von zwei Aufnahmen. Spielregeln bleiben gleich.

**Betroffene Dateien:** `business/shared/feedback.ts` (neue Töne), `infrastructure/webAudioFeedback.ts` (Aufnahmen mit Ausschnitt, Ausblenden und Teilen), `webAudioAmbience.ts`, `werewolf/useNarratorCues.ts`, `NarratorView.tsx`, `assets/sounds/`, `THIRD_PARTY_NOTICES.md`.

**Prüfungen:** `tsc`, ESLint, 213 Testdateien mit 2045 Tests, Schichtprüfung, Build, Playwright (68 bestanden, 40 übersprungen).

**Offen:** Klang am Gerät abnehmen; die App ist mit Aufnahmen etwa 49 MB groß (alles wird für den Betrieb ohne Internet geladen).

## 2026-12-24, Al-12-16: Geräusch nach der Wahl

`useNarratorCues` trennt `callSounds` (beim Aufruf) und `choiceSounds` (nach der Wahl, derzeit Tür). `NarratorView` übergibt `cover` und `decided` (aus `overviewState`). Spielregeln bleiben gleich. **Prüfungen:** `tsc`, ESLint und 319 Werwolf-Oberflächentests erfolgreich. **Offen:** Pfeilschuss für Amor nach der Wahl (Proben R35 bis R39).

## 2026-12-24, Al-12-16: längere Nachtszene

`PhaseVeil` hat neu `announcement` (vorzulesender Satz) und je nach Fall 6,5 s (Tag), 9 s (Nacht) oder 12 s. `NarratorView` übergibt in der ersten Nacht `werewolfNarrator.guide.day.villageSleeps`. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Zeitpunkt der Totenglocke

`useNarratorCues` spielt `death` am Morgen 4,8 s nach Beginn der Tagesszene (beim Antippen sofort) statt 1,5 s nach deren Ende. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Amors Pfeile

Neuer Ton `arrows` (`effect-love-harp.mp3`, die ersten 2 s) nach der Wahl der Verliebten in der ersten Nacht, beim Scheinaufruf beim Weitergehen. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Ton beim Verlassen

Neuer berechneter Ton `close` (Startton umgekehrt). `App.tsx` spielt ihn bei jedem Wechsel von einem Spiel zur Auswahl, auch über die Zurück-Taste. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Angriff, Schluck, Zauberkessel

Neue Töne `attack` (Werwölfe, sobald der Schritt beendet ist; bewusst nicht vom Opfer abgeleitet, damit ein Schutz geheim bleibt) und `swallow` (Trunkenbold hat seine Rolle gesehen). Der Port hat neu `loop("brew" | null)`: eine nahtlose Schleife, solange die Hexe aufgerufen ist und nicht entschieden hat, auch beim Scheinaufruf. Sie gehört zu den Rollentönen und lässt sich mit ihnen abschalten.

## 2026-12-24, Al-12-16: fünf weitere Rollen

`vision` (Seherin/Lehrling) und `hush` (Alte Vettel) erklingen, sobald die Wahl bestätigt ist, `ponder` (Ermittler) und `creak` (Bürgermeister) beim Aufruf. Neue Schleife `magic` mit zwei Varianten, per Zufall je Aufruf; sie läuft wie der Kessel bis zur Entscheidung. Beim Scheinaufruf klingt alles wie beim echten. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Hammer bei der Abstimmung

Neuer Ton `verdict` beim Wechsel von der Abstimmung zur Verbannung; die Glocke `death` folgt 1,3 s später. Gehört zu den Signaltönen. Vorläufige Wahl des Auftraggebers, ein besserer Hammer ist noch möglich.

## 2026-12-24, Al-12-16: Hexenkichern

Neuer Ton `cackle` beim Aufruf der Hexe, zusätzlich zur Kessel-Schleife, auch beim Scheinaufruf. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Amulettträger

Neue Schleife `keys`: Stücke aus den ersten 5,7 s einer Aufnahme in zufälliger Folge mit Pausen und leicht anderer Tonhöhe, beim Schritt `amuletPass` bis zur Entscheidung. Gehört zu den Rollentönen.

## 2026-12-24, Al-12-16: Liebespaar

Neuer Ton `love` beim Aufwachen der Verliebten (Schritt `lovers`). Gehört zu den Rollentönen, Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Pause zwischen den Rollen

`PhaseVeil` kennt zusätzlich `rest` (4 s). `useNarratorCues` zeigt es, wenn in einer Nacht eine neue Rolle aufgerufen wird: nicht vor der ersten und nicht auf dem Weg zurück. Ruftöne und Schleifen warten, bis es weg ist. Spielregeln bleiben gleich. Geänderte Dateien: PhaseVeil.tsx, useNarratorCues.ts, NarratorView.tsx (nur der key), kit-feedback.css, i18n kit.ts.

## 2026-12-24, Al-12-16: Rückmeldung aus dem ersten Test

Pegel: `cackle` 0,11, `brew` 0,12, `magic` 0,11/0,18. `brew` und `magic` enden nicht mehr mit der Entscheidung, sondern beim Wechsel zur nächsten Rolle; alle Schleifen blenden 2,5 s aus. `keys`: Pausen 1,5 bis 7 s. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Schlichtere Pause

`PhaseVeil` zeichnet `rest` als eigene ruhige Fläche (`.kit-rest`) unter der Spielleiste; neue Eigenschaft `restSign` für das Symbol des Spiels. Übersetzung `kitVeil.rest` ist jetzt ein einzelner Text. Verhalten (4 s, antippbar, Ton erst danach) bleibt gleich.

## 2026-12-24, Al-12-16: Glocke beim Jäger

`useNarratorCues`: Bei Sonnenaufgang und Verbannung läutet es nicht, wenn nur der Jäger in der Ansage steht. Beim Verlassen des Schritts `hunter` (nach Schuss oder Verzicht) folgt `death` nach 1 s. Spielregeln bleiben gleich. Offen: ein Schlag je Toten (Wahl des Schlags steht aus).

## 2026-12-24, Al-12-16: Ein Schlag je Toten

`death` ist nur noch ein Schlag der Totenglocke, neu `lastDeath` (erster Schlag der Rabenglocke). Abstand 2,5 s. Sonnenaufgang: alle `death`, der letzte `lastDeath`; Verbannung und nach dem Jägerschuss nur `death`. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Totenglocke ohne Raben

`death` ist jetzt der dritte Schlag aus `effect-crow-bell.mp3` (ab 5,9 s), `effect-church-bell.mp3` ist gelöscht. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Rabenschlag

`lastDeath` spielt jetzt `effect-raven-bell.wav` (4,3 s, aus der Rabenglocke geschnitten). Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Ton nach der Abstimmung

Die Führung trägt `announceExile` im selben Schritt ein wie die Stimme, der Zustand `exile` ist in der Oberfläche nie sichtbar. `useNarratorCues` erkennt das Ergebnis jetzt an den neuen Todeseinträgen mit `phase: exile` in `state.history`. Spielregeln bleiben gleich.

## 2026-12-24, Al-12-16: Glocken ineinander

`death` spielt `effect-death-bell.wav` (dritter Schlag ab dem Anschlag, Nachklang aus dem Ausklang des zweiten), `lastDeath` mit Pegel 1,73 gleich laut. `effect-crow-bell.mp3` ist gelöscht, beide Dateien stammen aus dieser Aufnahme. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Magier-Aufwachton

Neuer Cue `hmm` (zwei Varianten), in `useNarratorCues` als `callSounds.magician`. Die Magie-Schleife bleibt. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Ton beim Scheinaufruf

`NarratorView` zählt `bodyguard` und `nightGuest` bei `card.cover` und Phase `outro` als entschieden (Seherin und Magierin des Schweigens galt das schon). Abgesichert in `NarratorShowCall.test.tsx`. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Zurückgehen

Der Ersatzauslöser „Scheinaufruf vorbei“ in `useNarratorCues` (samt `cover`) ist entfernt: Er feuerte auch beim Zurückgehen. Die Töne der Scheinaufrufe laufen jetzt alle über `decided`. `heardScene` verhindert eine zweite Nacht- oder Tagesfanfare. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Kulisse unter den Schleifen

`AmbiencePlayer.soften(quiet)` senkt in 1,2 s auf ein Viertel und hebt in 2,5 s wieder an; `createWebAudioFeedback.loop` ruft es für `brew` und `magic`. Test: `webAudioFeedbackSoften.test.ts`. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Beginn der Szenentöne

`useNarratorCues` spielt `night` und `day` mit 1,2 s Verzögerung (`sceneSoundSeconds`), passend zum Einblenden der Szene. Die Glocken am Morgen bleiben, wo sie waren. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Lautstärken

Gemessen im Player (K-gewichtet, lauteste 400 ms): Signale -22 bis -29 dB. Neu: `cackle` 0,065 (-33 dB), `brew` 0,055 (-40 dB), `magic` 0,06 und 0,095 (-37 dB), `hmm` 0,47 und 0,69 (-31 dB). Kulissen liegen bei etwa -55 dB und blieben. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Spätere Szenentöne

`sceneSoundSeconds` 2,5, auch für die Kulisse (die alte endet sofort). `veilMilliseconds.day` 8000, `dawnMilliseconds` 6000. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Flaschen des Trunkenbolds

`bottles` ist kein `callSounds`-Eintrag mehr, sondern folgt `showing` (Fenster mit der wahren Rolle). Das Schlucken beim Schließen bleibt. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Trunkenbold-Töne

`bottles` ist jetzt eine `LoopSound` (Ausklang 0,4 s), aktiv bei `drunkReveal` mit `progress < 1`; der Cue und `showing` sind entfernt. `swallow` endet nach 3,45 s. Ersetzt die beiden früheren Flaschen-Einträge. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Ende des Klimperns

Schleife und Schluck hängen an `view.phase === "outro"` statt an `progress`.

## 2026-12-25, Al-12-16: Flaschen ab zufälliger Stelle

`Loop.starts` lässt die Flaschenschleife an einer von sieben stillen Stellen beginnen; `webAudioFeedback.ts` neu mit Prettier formatiert.

## 2026-12-25, Al-12-16: Glocken nach dem Schuss

`useNarratorCues` läutet beim Schuss (`shotDead` aus der Vorschau `overviewState.shotDeaths`) und nicht noch einmal beim Verlassen von `hunter`; ohne Schuss (Verzicht) wie bisher. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Amor

Der Cue `bow` ist entfernt; seine zwei Teile stehen jetzt vorn in `arrows`. Amor hat keinen Aufwachton mehr. Spielregeln bleiben gleich.

## 2026-12-25, Al-12-16: Abschuss beim Amor

`Part.next` lässt den nächsten Teil vor dem Ende des vorigen beginnen; `effect-arrow-release.mp3` (CC0) spielt so doppelt.

## 2026-12-26, Al-12-16: Aufwachton vor der Kulisse

`Loop.after` und `Loop.fadeSeconds`: `brew` beginnt 2 s später und blendet 4 s lang ein, das Kichern klingt 3,5 s aus (vom Auftraggeber gewählt), `magic` 0,5 s später (2 s). Auch auf dem Rückweg zu der Rolle. Spielregeln bleiben gleich.

## 2026-12-26, Al-12-16: Zurück und wieder vor

`useNarratorCues` merkt sich zu jedem Ton die Seite (`position` aus `useNarratorGuide`) und vergisst beim Zurückgehen alles, was weiter vorn gehört wurde; bei zurückgenommener Wahl auch den Wahlton. Sonnenaufgang, Nacht-/Tagkulisse und Totenglocken am Morgen bleiben einmalig. Spielregeln bleiben gleich.

## 2026-12-26, Al-12-16: Rückweg nach Neuladen

Fehler behoben: Nach einem Neuladen spielte der Rückweg alle früheren Rollentöne gleichzeitig. Was beim Zurückgehen erreicht wird, gilt jetzt als gehört.

## 2026-12-26, Al-12-16: Rollentöne beim Verlassen ausblenden

Neu im Port: `FeedbackPlayer.fadeOut(cues)` (0,4 s). `useNarratorCues` ruft es beim Rollenwechsel für Aufwach- und Wahltöne und den Schuss auf; Signale (Glocken, Tag, Nacht, Hammer) laufen weiter.

## 2026-12-26, Al-12-16: Übergänge

Testpunkte 7 und 8: `leaveSeconds = 4` für Rollenschleifen und Rollentöne (Flaschen bleiben bei 0,4 s, damit der Schluck frei steht). Die alte Kulisse läuft bis zur Fanfare weiter und blendet dann 4 s unter ihr aus. Spielregeln bleiben gleich.

## 2026-12-26, Al-12-16: Amor und Leibwächter

Testpunkte 1 und 2: `arrows` spielt den Abschuss nur noch einmal, die Tür ist leiser (0,38 → 0,24). Für Alte Vettel, Seherin und Spielende stehen Proben auf der Sound-Seite. Spielregeln bleiben gleich.

## 2026-12-26, Al-12-16: Seherin und Alte Vettel

Testpunkte 5 und 6 (vom Auftraggeber gewählt): `Part.rate` und `Part.lowpass`. `vision` mit Tiefpass 2500 Hz und 0,26; `hush` mit Tempo 0,7, Tiefpass 5000 Hz und 0,3. Spielregeln bleiben gleich.

## 2026-12-26, Al-12-16: Spielende (alle Spiele)

Testpunkt 15 (vom Auftraggeber gewählt, Variante C): `win` hat jetzt eine absteigende Antwort und einen Schlussakkord, etwa 4,4 s. Gilt für alle Spiele. Spielregeln bleiben gleich.
