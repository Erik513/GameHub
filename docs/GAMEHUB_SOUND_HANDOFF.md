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
