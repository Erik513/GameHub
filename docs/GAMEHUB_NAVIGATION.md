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
