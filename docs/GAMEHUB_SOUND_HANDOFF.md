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
