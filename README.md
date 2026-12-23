# GameHub

[GameHub im Browser öffnen](https://erik513.github.io/GameHub/)

GameHub ist eine kostenlose, zweisprachige (Deutsch und Englisch) Spielesammlung für Partyspiele, die auf dem Smartphone und am PC läuft. Die Progressive Web App ist offline spielbar und wird über GitHub Pages veröffentlicht. Der Einstieg ist immer die Spielauswahl; jedes Spiel ist ein eigenes Modul in einem zentralen Spielkatalog.

## Spiele

Alle vier Spiele sind spielbar.

| Spiel         | Spieler                   | Worum es geht                                                                                                                                                                                                                    |
| ------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tabu**      | 2–6 Teams, Namen optional | Begriffe erklären, ohne die verbotenen Wörter zu verwenden. Drei Spielmodi (klassisch, „Auf Zeit“, „Gegen die Zeit“), Standardkarten auf Deutsch und Englisch, eigene Karten, Stechen bei Gleichstand, Merken gespielter Karten. |
| **Wortbombe** | 2–20                      | Schnell ein passendes Wort nennen und das Handy weitergeben, bevor die Bombe platzt. Die Aufgabentypen sind einzeln wählbar.                                                                                                     |
| **Imposter**  | 3–12                      | Alle kennen das Geheimwort, nur der Imposter nicht. Bis zu drei Hinweisrunden, Abstimmung am Tisch oder geheim am Gerät, auf Wunsch ein Hilfswort für den Imposter, eigene Wörter.                                               |
| **Werwolf**   | 6–20 plus Erzähler        | Die App verteilt die Rollen und führt den Erzähler durch Nächte, Tage und Abstimmungen, mit festen oder variablen Rollen.                                                                                                        |

Neue Spiele werden in einem eigenen Git-Branch (`game/<spiel>`) entwickelt und erst nach Freigabe in `main` übernommen.

## Funktionen

- Spielerliste mit Gruppen (zum Beispiel Freundeskreise), von allen Spielen gemeinsam genutzt
- Oberflächensprache und Kartensprache sind getrennte Einstellungen; Deutsch und Englisch gleichwertig
- Phone-first-Oberfläche, ab 1024 px ein eigenes PC-Layout der Spiele mit Tastenkürzeln, mit demselben Grundgerüst in jedem Spiel
- Offline spielbar nach dem ersten Online-Aufruf, installierbar als App (Knopf in der App oder Menü des Browsers)
- Keine Konten, keine Werbung, keine kostenpflichtigen Dienste; Karten und Einstellungen bleiben lokal im Browser

## Technik

- React, TypeScript und Vite
- Drei Schichten: Presentation, Business und Data, dazu Infrastructure für Browser-Schnittstellen; die Business-Schicht ist frei von React und Browser-APIs (wird geprüft)
- Lokale Speicherung in IndexedDB und Local Storage
- i18next und react-i18next
- Vitest, Testing Library und Playwright
- PWA mit Manifest und Service Worker
- GitHub Actions für Prüfungen und Veröffentlichung auf GitHub Pages

## Projektdokumentation

- [Projektplan](docs/GAMEHUB_PROJECT_PLAN.md)
- [Entwicklungs-Dashboard](docs/GAMEHUB_DEVELOPMENT.html) und [maschinenlesbarer Status](docs/GAMEHUB_STATUS.json)
- [Änderungsprotokoll](docs/GAMEHUB_CHANGELOG.md)
- [Architekturentscheidungen](docs/GAMEHUB_DECISIONS.md)
- [Oberflächenregeln](docs/GAMEHUB_UI_RULES.md) und [PC-Layout](docs/GAMEHUB_PC_LAYOUT.md)
- [Anleitung für neue Spiele](docs/GAMEHUB_NEW_GAME_GUIDE.md) und [Spielmodule](docs/GAMEHUB_GAME_MODULES.md)
- Weitere Spiele: [Wortbombe](docs/GAMEHUB_WORTBOMBE.md), [Imposter](docs/GAMEHUB_IMPOSTER.md), [Werwolf](docs/GAMEHUB_WERWOLF.md)
- [Fremde Bestandteile und ihre Lizenzen](THIRD_PARTY_NOTICES.md)
- Tabu: [Modi](docs/GAMEHUB_TABOO_MODES.md), [Logik](docs/GAMEHUB_TABOO_LOGIC.md), [Kartenpool](docs/GAMEHUB_CARD_POOL.md)
- [Arbeitsregeln](AGENTS.md)

Der Fortschritt wird ausschließlich aus den Aufgabenstatus in `docs/GAMEHUB_STATUS.json` berechnet. Nach Änderungen daran gleicht `pnpm docs:sync` das Dashboard ab; `pnpm docs:check` prüft das in der CI.

## Lokale Entwicklung

Voraussetzungen: Node.js 24 oder neuer und pnpm 11.

```powershell
pnpm install
pnpm dev
```

Prüfungen:

```powershell
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test:architecture
pnpm check:translations
pnpm docs:check
pnpm test
pnpm test:coverage
pnpm test:e2e
pnpm build
```

Der Workflow `.github/workflows/quality.yml` führt diese Prüfungen bei jedem Push auf `main` und bei Pull Requests aus (Prüfungen, Browserprüfungen mit Playwright und Chrome). Sind alle grün, wird `main` auf GitHub Pages veröffentlicht.

## Offlinebetrieb lokal prüfen

```powershell
pnpm build
pnpm preview
```

Öffne die angezeigte Adresse einmal online. Sobald der Service Worker aktiv ist, kannst du die Seite offline neu laden und spielen. Unterstützte Browser bieten die Installation an. Der Entwicklungsserver registriert keinen Service Worker.

## Lizenz

[MIT](LICENSE), Copyright (c) 2026 Erik Wink.
