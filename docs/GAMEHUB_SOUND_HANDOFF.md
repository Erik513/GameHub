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
