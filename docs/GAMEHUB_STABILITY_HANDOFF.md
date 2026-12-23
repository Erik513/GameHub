# Übergabe: Stabilität der App

## 2026-12-23, Al-12-17, Branch `gamehub/pc-bausteine`

**Fachliche Änderung:** Spielregeln und Spiellogik bleiben unverändert.

- Jedes laufende Spiel hält den Bildschirm an (Screen Wake Lock); ohne Unterstützung des Browsers bleibt alles wie bisher.
- Ein gemeinsamer Fehlerfang ersetzt den bisherigen der Werwolf-Erzähleransicht und gilt für alle Spiele und die Spielauswahl.
- Tabu am schmalen Bildschirm: „Überspringen“ in eigener Zeile über Rot (links) und Grün (rechts).
- Animationen: Die Tabu-Karte schneidet den einschiebenden Begriff ab; die Browser-Tests messen mit reduzierter Bewegung.

**Betroffene Dateien:** `business/shared/screenWakeLock.ts`, `infrastructure/screenWakeLock.ts`, `game-kit/GameErrorBoundary.tsx`, `App.tsx`, `AppShell.tsx`, `AppRoot.tsx`, `main.tsx`, `werewolf/WerewolfGame.tsx`, `styles/games/taboo.css`, `styles/kit-screen.css`, `styles/kit-feedback.css`, Übersetzungen `kitCrash` (de, en; ersetzt `werewolfNarrator.crash`), `playwright.config.ts`, `e2e/mobile-layout.spec.ts`. Entfernt: `werewolf/NarratorErrorBoundary.tsx`.

**Schnittstellen:** `AppRoot`, `App` und `AppShell` haben neu `screenWakeLock` (optional).

**Prüfungen:** `tsc`, ESLint, Schichtprüfung, Produktions-Build, 206 Testdateien mit 2007 Tests (Coverage-Schwellen erfüllt), Playwright gegen den Build: 68 bestanden, 40 planmäßig übersprungen, darunter die Offline-Tests.

**Offen:** Wachhalten am echten Handy prüfen (braucht HTTPS oder localhost, im lokalen Netz über HTTP greift es nicht).

## 2026-12-23, Al-12-18, Branch `gamehub/pc-bausteine`

**Fachliche Änderung:** nur Oberfläche, Verhalten gleich. `GameBar` setzt neu `data-icon` am Stand. Stile in `kit-desktop.css`, `kit-setup.css`, `games/werewolf/werewolf-config.css`, `games/word-bomb.css`.

**Prüfungen:** `tsc`, ESLint, Build, Prettier, 2007 Tests, Playwright 68 bestanden und 40 planmäßig übersprungen.

**Offen:** Abnahme am Gerät.
