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
