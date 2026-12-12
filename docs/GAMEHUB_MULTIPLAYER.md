# GameHub – Online-Lobby und Mehrspieler

## Beschluss zur LAN-Lobby auf dem Host-Gerät (Al-06-06)

Die Person, die eine Lobby erstellt, hostet die Partie auf ihrem eigenen Gerät. Der erste Einsatz ist im selben WLAN vorgesehen. Der Beitritt soll ohne Konto, Abo, Zahlungskarte oder kostenpflichtigen Dienst funktionieren.

- Das Host-Gerät prüft Spielzüge und hält den maßgeblichen Spielstand. Es übermittelt jedem Gast seine eigene Sicht. Bei Spielen mit verdeckten Karten bleibt zu klären, wie viel Vertrauen das Host-Gerät voraussetzt.
- Der Beitritt soll im Browser auf Smartphones funktionieren. Für den ersten technischen Versuch wird WebRTC mit lokal ausgetauschten Verbindungsdaten geprüft. Ein bloßer Raumcode stellt ohne Vermittlung keine Verbindung zwischen zwei Browsern her.
- Der Versuch muss auf zwei echten Smartphones im selben WLAN ohne externen Vermittlungsdienst oder Relay funktionieren. Die Geräte sollen sich finden, einen Zug austauschen und sich nach einer kurzen Unterbrechung erneut verbinden. Danach folgt die Entscheidung über das konkrete Einladungsformat.
- Eine Übergabe beim Ausfall des Host-Geräts erfordert einen übertragbaren Spielstand. Die 30-Sekunden-Regel aus dem bisherigen Serverbetrieb ist dafür ein Ziel. Die Funktion muss im neuen Modell separat umgesetzt und geprüft werden.
- Die bisherige Serverimplementierung und ihre lokalen Prüfergebnisse bleiben als Grundlage erhalten. Die öffentliche Abnahme eines zentral betriebenen Servers wird zurückgestellt. Verbindungen über verschiedene Netze sind separat zu prüfen.

[WebRTC-Verbindungsaufbau](https://webrtc.org/getting-started/peer-connections)

Die gemeinsame Online-Architektur ist als ADR-011 dokumentiert. Der Spielmodulvertrag wurde in Al-06-02 geprüft. Für Al-06-06 gilt jetzt der Beschluss zur LAN-Lobby auf dem Host-Gerät.

## Aktueller Stand: Online-Korrekturen Al-06-08/09 (23.11.2026)

Online-Korrekturen Al-06-08/09 abgeschlossen: Wiederholbarer Beitritt nach Antwortverlust; Hostübergabe nach 30 Sekunden ohne neue Anfrage oder sofort beim ausdrücklichen Verlassen. Verbundene Nachfolger werden in Sitzreihenfolge gewählt. Der bisherige Host behält während der Partie seinen Spielerplatz und erhält bei Rückkehr keinen automatischen Vorrang. Spielstand bleibt erhalten. Umsetzung auf feature/multiplayer, öffentliche Abnahme und Online-Oberfläche bleiben ausstehend.

19 dauerhafte Server-/SQLite-Tests und 10 Business-/Sitzungstests bestanden; zusätzlich 7 Übersetzungstests und echter Schwimmen-Kern über lokale HTTP-Verbindungen einschließlich Hostwechsel und vollständiger Runde geprüft. Server-/Frontend-TypeScript, gezieltes ESLint, Architektur- und Formatprüfung erfolgreich. Business/Sitzung: 100 % Zeilen/Zweige. Server 97,18 % Zeilen/80,77 % Zweige; SQLite 100 %/94,12 %; Client 100 %/91,94 %.

### Beitritt und Wiederherstellung

- `prepareRoomJoin(code, name)` erzeugt vor dem ersten Versand einen Beitrittsversuch mit geheimem Token. Die spätere UI muss den vollständigen Versuch vor der Anfrage lokal sichern, wenn auch Neuladen oder ein Geräteprozess-Neustart abgefangen werden soll. Nach Erfolg werden Raumcode, Token und eigener Sitz weiterverwendet. Token nie in öffentlichen Ansichten, Einladungslinks oder Protokollen anzeigen.
- `client.join(code, name, attempt)` verwendet bei Wiederholungen denselben Versuch. Ohne dritten Parameter merkt sich dieselbe Clientinstanz einen unklar zugestellten Versuch im Arbeitsspeicher. Eine neue Clientinstanz erhält zur Wiederherstellung den vorher gesicherten Versuch.
- `POST /rooms/:code/join` verlangt `{name, token}`. Derselbe Token-Hash und passende Name liefern denselben Sitz ohne zusätzliche Revision zurück, auch nach Serverneustart oder Spielstart. Ein fremder Token kann keinen bestehenden Namen übernehmen. SQLite speichert weiterhin ausschließlich den Hash. Alte direkte API-Aufrufer müssen das Tokenfeld ergänzen.

### Anwesenheit und Hostübergabe

- Neue authentifizierte Anfragen gelten als Anwesenheitsnachweis. `watch` muss während des Aufenthalts im Raum weiterlaufen; seine langen Abrufe dauern höchstens 20 Sekunden. Eine alte offene Verbindung erneuert den Nachweis nicht selbst.
- Nach **30 Sekunden** ohne Nachweis gilt ein Teilnehmer als nicht verbunden. Unter den noch verbundenen und nicht ausdrücklich abwesenden Teilnehmern übernimmt der erste in Sitzreihenfolge den Host. Die Prüfung erfolgt bei Anfragen und innerhalb laufender langer Abrufe. Gibt es keinen verbundenen Nachfolger, bleibt die Referenz zunächst bestehen; sobald wieder ein geeigneter Teilnehmer aktiv ist, kann die Übergabe erfolgen.
- `snapshot.seats` enthält `connected` und `away`. Reine Anwesenheitsnachweise erhöhen die Raumrevision nicht. Änderungen des Verbindungszustands oder Hosts werden mit Revision synchronisiert. Eine verlorene Verbindung setzt Bereitschaft zurück.
- SQLite hält letzte Nachweise in `room_presence`. Bedingte Aktualisierungen prüfen bei der Anwesenheitsentscheidung sowohl Raumrevision als auch den beobachteten Nachweisstand atomar. Eine gleichzeitig eintreffende Rückkehr verhindert damit eine veraltete Übernahme. Die Tabelle wird automatisch angelegt und mit abgelaufenen Räumen bereinigt; vorhandene Räume erhalten bei erstmaliger Beobachtung 30 Sekunden Übergangsfrist.
- Bei einer Netzunterbrechung bleiben Sitz, Spielerkennung, Zugang und Spielstand erhalten. Neue Anfragen melden den Teilnehmer wieder als verbunden. Der neue Host bleibt zuständig; es gibt keinen Rücktausch zugunsten des bisherigen Hosts. Bei einem späteren erneuten Ausfall gelten für alle dieselben Nachfolgeregeln.

### Ausdrückliches Verlassen und Rückkehr

- Vor einer Partie entfernt `leave` den Sitz wie bisher und widerruft seinen Zugang. Während einer laufenden Partie bleibt der Sitz reserviert: `away=true`, `connected=false`; der Host wird sofort an einen geeigneten Teilnehmer übergeben. Die Partie wird dadurch nicht beendet und die Besetzung nicht umgeordnet.
- Bereits laufende Statusabfragen dürfen einen ausdrücklich abwesenden Teilnehmer nicht wieder anmelden. `watch` beendet sich, wenn der eigene Sitz als `away` gemeldet wird.
- Zur bewussten Rückkehr nach `leave` während des Spiels dient `client.reconnect(credentials)` beziehungsweise die neue Aktion `reconnect`. Reine Lesezugriffe reichen in diesem Fall nicht aus. Der zurückkehrende Teilnehmer erhält seinen bisherigen Sitz und normale Spielrechte, Bereitschaft bleibt aus.
- Abwesenheit verändert keine Spielzüge und erzeugt keine Ersatzaktionen. Ein Spiel mit festen Zügen wartet bei Bedarf auf die Rückkehr der zuständigen Person. Eine spätere Aufgabe kann abweichende spielabhängige Regeln für endgültiges Ausscheiden festlegen.

### Übergabe an Claude Code

Betroffen sind `src/infrastructure/onlineClient.ts`, `src/business/shared/onlineRoom.ts`, `server/multiplayerServer.ts` und `server/roomStore.ts`. Dauerhafte Regressionen liegen in `server/admissionRecovery.test.ts`, `server/hostMigration.test.ts`, `server/presenceStore.test.ts` und `src/business/shared/onlineRoomPresence.test.ts`; gemeinsame Server-Testhelfer in `server/test/fixtures.ts`. Einbindende UI nach Revision aktualisieren, Beitrittsversuch vor Versand sichern, Statusbeobachtung beim Verlassen abbrechen und Rückkehr ausdrücklich anbieten. Der Schwimmen-Adapter bleibt kompatibel; kein anderer Online-Spieladapter wurde dadurch hinzugefügt.

Die folgende ursprüngliche Prüfung dokumentiert den früheren Fundstand. Beide Befunde sind inzwischen behoben. Öffentlicher HTTPS-/Proxy-Betrieb bleibt eine separate Abnahme.


## Historische Online-Prüfung Al-06-07 vom 23.11.2026

Online-Prüfung auf feature/multiplayer abgeschlossen: 8 vorhandene Logik-/Servertests und 11 gezielte Zusatzproben bestanden, einschließlich echter Schwimmen-Partie über lokale HTTP-Verbindungen. Zwei offene Befunde: verlorene Beitrittsantwort kann einen unerreichbaren Sitz erzeugen; automatische Hostübergabe bei Verbindungsabbruch und während einer laufenden Partie fehlt. Kein Produktionscode geändert; öffentliche Online-Abnahme bleibt offen.

| Befund | Ergebnis | Folgeaufgabe |
| --- | --- | --- |
| ON-R2: Beitritt erfolgreich, Antwort verloren | Platz belegt, Zugang beim Gast fehlt; erneuter Beitritt gesperrt, Bereitschaft kann Spielstart blockieren. | Al-06-08 |
| ON-R1: Host fällt aus oder verlässt laufende Partie | Keine Anwesenheitserkennung oder automatische Übergabe; Verlassen während des Spiels wird abgewiesen. | Al-06-09 |

Geprüft: private Hände und Tokenrechte, Bereitschaft/Einstellungen, konkurrierende Änderungen, Wiederholen eines angenommenen Befehls nach Antwortverlust und SQLite-Neustart, volle Lobby, lange Abrufe mit Abbruch, abgelaufene Räume und fehlerhafte HTTP-Eingaben. Zusätzlich 7 Übersetzungstests sowie Server-/Frontend-TypeScript, gezieltes ESLint und Architekturprüfung bestanden. Geschäfts- und Sitzungsschicht: 100 % Zeilen/Zweige. Server, Adapter und Client zusammen: 99,65 % Zeilen und 89,64 % Zweige. Grüne Zusatzproben reproduzieren auch die beiden offenen Lücken.

Geprüfter Arbeitsordner: `C:/Users/Kosta/Documents/Codex/2026-11-09/p/work/gamehub-branches/multiplayer`, Branch `feature/multiplayer`, Stand `cb09504`. Echter Schwimmen-Kern: `game/schwimmen`, Stand `c207615`. Die Zusatzproben sind isolierte Review-Artefakte; bei der Behebung in dauerhafte Regressionstests übernehmen. Keine Online-UI, kein öffentlicher HTTPS-/Proxy-Test und kein Onlineadapter für andere Spiele abgenommen. Vor der Hostübergabe müssen Frist, Nachfolgerwahl und Verhalten bei Rückkehr des bisherigen Hosts festgelegt werden.

[Prüfbericht mit Quellen, Grenzen und Reproduktionen](GAMEHUB_ONLINE_LOGIC_REVIEW.json).


## Aufbau

- `src/business/shared/onlineRoom.ts` enthält Lobby-Regeln, Rechte und die öffentliche Sicht auf die Partie. Ein Spieladapter validiert Einstellungen und Befehle, wendet die Spiellogik an und liefert die für den jeweiligen Spieler sichtbaren Daten.
- `server/multiplayerServer.ts` stellt die HTTP-API bereit. Raumcodes sind zufällig. Beim Erstellen oder Beitreten bekommt jedes Gerät ein eigenes Bearer-Token und eine stabile Spielerkennung. SQLite speichert nur den Hash des Tokens. Die Namensnormalisierung verwendet denselben Helfer wie die lokale Spielerliste.
- `server/roomStore.ts` speichert die Partie in einer lokalen SQLite-Datei. Eine bedingte Aktualisierung der Revision verhindert, dass konkurrierende Serverinstanzen einander überschreiben. Alle Lobby- und Spieländerungen verwenden denselben Revisionsstand.
- `src/infrastructure/onlineClient.ts` stellt `create`, `join`, `read`, `send` und `watch` für die spätere Oberfläche bereit. Der Host legt die Spieloptionen fest. Eine Änderung setzt die Bereitschaft zurück. Der Start setzt die Mindestbesetzung und die Zustimmung aller Gäste voraus.

## API und Synchronisierung

| Aufruf | Verhalten |
| --- | --- |
| `POST /rooms` | `{game, name}` erstellt einen Raum. Die Antwort enthält `code`, `token` und `snapshot`. |
| `POST /rooms/:code/join` | `{name, token}` belegt einen Platz in der Lobby. Der Raumcode allein reicht nicht für den Zugriff auf Spielstände. |
| `GET /rooms/:code` | Das Bearer-Token liefert die für den Spieler zulässige Ansicht. `?after=<revision>` wartet bis zu 20 Sekunden auf einen neueren Stand und antwortet sonst mit 204. |
| `POST /rooms/:code/actions` | Bearer-Token und `{id, revision, action}`. Aktionen sind `settings`, `ready`, `start`, `move`, `leave`, `reconnect` und `close`. Nur der Host kann Einstellungen ändern, starten oder schließen. |

- Die Oberfläche hält Raumcode und Token pro Gerät für den Wiederbeitritt vor. Nach einer Unterbrechung oder einem Serverneustart liefert `read` denselben Sitz und den aktuellen Stand. `watch` versucht vorübergehende Netzwerk- und Serverfehler automatisch erneut. Beim Wechsel der Ansicht beendet ein `AbortSignal` den laufenden Abruf.
- Dieselbe Befehls-ID kann nach einer unklaren Zustellung erneut gesendet werden. Der Raum speichert die letzten 64 akzeptierten IDs. Eine veraltete Revision führt zu 409. Danach liest der Client den aktuellen Stand und beurteilt den Zug anhand der neuen Situation.
- Die Oberfläche übernimmt bei parallel eintreffenden Antworten nur den jeweils neueren Stand. Der Server speichert den vollständigen Zustand, liefert aber pro Gerät nur dessen Spielansicht. Bei Schwimmen enthält sie während der Partie ausschließlich die eigene Hand und öffentliche Tischdaten.
- Beim Verlassen der Lobby übernimmt der nächste verbleibende Teilnehmer den Host. Ab der ersten gestarteten Runde bleibt die Besetzung für neue Teilnehmer geschlossen. Bestehende Plätze bleiben bei Verbindungsverlust reserviert. Beendete Partien können mit erneuter Bereitschaft im selben Raum gestartet werden. Räume laufen nach 24 Stunden ohne zustandsändernden Eingriff ab. Die Datenbank entfernt abgelaufene Räume bei nachfolgenden Anfragen.

## Schwimmen lokal starten

Der Spielkern bleibt in `game/schwimmen`. Als Eingabe für den Server kann sein gebündelter Einstieg verwendet werden. In dessen Arbeitsordner:

```powershell
pnpm exec vite build --ssr src/business/games/schwimmen/stateMachine.ts --outDir ../multiplayer/.gamehub/engine
```

Im Multiplayer-Arbeitsordner den erzeugten Pfad übergeben:

```powershell
$env:GAMEHUB_SCHWIMMEN_ENGINE = (Resolve-Path '.gamehub/engine/stateMachine.js').Path
pnpm multiplayer:start server/schwimmenEntry.ts
```

Standardmäßig lauscht der Server unter `127.0.0.1:8787` und nutzt `.gamehub/rooms.sqlite`. `GAMEHUB_MULTIPLAYER_HOST`, `GAMEHUB_MULTIPLAYER_PORT` und `GAMEHUB_ROOMS_PATH` überschreiben diese Werte. Für den Internetbetrieb braucht der Prozess eine öffentliche HTTPS-Route mit dauerhaftem Dateispeicher. Bei einer getrennt gehosteten Oberfläche setzt `GAMEHUB_WEB_ORIGIN` ihre erlaubte Origin. Die API kann hinter einem Proxy mit URL-Präfix betrieben werden, wenn der Proxy das Präfix vor der Weiterleitung entfernt. GitHub Pages stellt die statische Oberfläche bereit.

## Bisheriger Prüfstand vor der erneuten Prüfung

- `pnpm multiplayer:typecheck` prüft den Server und seinen Adapter.
- `pnpm multiplayer:test` prüft die API mit echten lokalen HTTP-Verbindungen, zwei Serverinstanzen, SQLite-Neustart, Sitzrechten, privaten Spielständen, Konflikten und Wiederverbindung.
- Der echte Schwimmen-Spielkern wurde separat mit zwei lokalen Clients vollständig bis zum Rundenergebnis gespielt. Die GameHub-Suite lief mit 664 Tests durch.


### Beitrittskorrektur und bestätigte Hostübergabe (23.11.2026)

Al-06-08: Wiederholbarer Beitritt umgesetzt. prepareRoomJoin erzeugt vor dem Versand einen geheimen Zugang; join verwendet ihn bei Wiederholung weiter. Mit demselben Zugang und Namen liefert der Server denselben Sitz ohne zusätzliche Revision, auch nach Serverneustart oder Spielstart. Der Server speichert weiterhin nur den Token-Hash. Für Wiederherstellung nach Neuladen muss die spätere UI den vorbereiteten Beitrittsversuch vorher lokal sichern. POST join verlangt jetzt name und token. Vier neue und vier vorhandene HTTP-Tests sowie beide TypeScript-Prüfungen und gezieltes ESLint bestanden. Al-06-09: Auftraggeber bestätigt 30 Sekunden bis zur automatischen Hostübergabe; Spielerplatz bleibt reserviert, bisheriger Host erhält bei Rückkehr keine automatische Vorrangstellung.

## Spielmodulvertrag nach Prüfung Al-06-02

| Einstieg | Vertrag | Beispiel |
| --- | --- | --- |
| Spiel in der App anzeigen | GameModule verbindet die Spielkennung mit dem Hauptfenster. GameScreenProps übergibt die Inhaltssprache und deren Änderung. | Tabu und Beispielmodul in den App-Tests |
| Partie auf dem Server führen | OnlineGame legt Spielergrenzen, Konfiguration, Start, Zug, Sitzansicht und Spielende fest. | Schwimmen-Adapter und eigenständiges Testspiel |

Lokale Module kümmern sich selbst um ihren Spielstart und beziehen ihre Speicher über die Modulfabrik. Bei Online-Partien prüft der Dienst Sitz und Revision. Der Spieladapter erzeugt den Spielzustand und liefert die passende Ansicht je Sitz. Der Dienst speichert den Raumzustand über RoomStore. Spielstände und Spielerrechte bleiben beim jeweiligen Spiel oder Dienst. Für diese Anforderungen genügen die bestehenden Verträge. Weitere Felder kommen hinzu, wenn eine konkrete Anbindung sie braucht.


## Frühere Planung zur öffentlichen Abnahme des zentralen Dienstes

Al-06-06 in Arbeit. Der Abnahmelauf für den Mehrspieler-Dienst ist vorbereitet und lief lokal mit echtem Schwimmen-Kern und SQLite erfolgreich. Für die öffentliche Abnahme fehlt eine HTTPS-Adresse mit dauerhaftem Dateispeicher.

Der Dienst braucht einen Node-Prozess mit dem Schwimmen-Bundle, ein dauerhaftes Verzeichnis für SQLite und einen HTTPS-Endpunkt. Bei getrennt gehosteter Oberfläche muss GAMEHUB_WEB_ORIGIN exakt der Origin der Oberfläche entsprechen. Für GitHub Pages lautet sie https://erik513.github.io. Der Proxy muss lange Abrufe von bis zu 20 Sekunden zulassen. Ein URL-Präfix muss er vor der Weiterleitung entfernen.

Vom Multiplayer-Arbeitsordner aus lässt sich der bereitgestellte Dienst mit dem folgenden Befehl prüfen. Die erste Adresse ist ein Platzhalter für die tatsächliche Dienst-URL.

```powershell
node scripts/check-multiplayer-deployment.mjs https://multiplayer.example.org https://erik513.github.io
```

Das Skript prüft Healthcheck, CORS-Preflight und einen Schwimmen-Testlauf mit zwei Sitzen. Es prüft getrennte Handkarten und die Revisionsübernahme nach einem Zug, sofern die Partie beim Austeilen weiterläuft. Anschließend schließt es den Testraum. Der aktive Schwimmen-Pfad und das Schließen wurden lokal geprüft.

Für die Abnahme zusätzlich mit zwei Clients aus der vorgesehenen Web-Origin verbinden. Während einer laufenden Testpartie den veröffentlichten Prozess neu starten. Beide Clients müssen denselben Sitz und Spielstand wiedersehen. Erst nach diesem Nachweis und erfolgreichem HTTPS-Lauf wird Al-06-06 abgeschlossen.


### Al-06-06 – Lokaler Neustartnachweis (23.11.2026)

Al-06-06: Beim lokalen Neustart mit echtem Schwimmen-Kern und derselben SQLite-Datei kehrten beide Sitze mit unveränderten Handkarten und demselben Spielstand zurück. Der nächste Zug wurde angenommen. Eine öffentliche Dienstadresse ist im Projekt nicht hinterlegt.


### Kostenloser Zugang und Betrieb

GameHub bleibt für Spieler kostenlos und ohne Konto, Anmeldung oder Abo. Für Online-Partien genügen Anzeigename und Raumcode oder Einladungslink. Die öffentliche Abnahme bleibt offen, bis ein geeigneter Betreiber den Mehrspieler-Dienst bereitstellt. Das lokal geprüfte Serverpaket kann für Selbsthosting genutzt werden.

Der Dienst vergibt für den Spielerplatz automatisch einen Sitzungsschlüssel für die Wiederverbindung. Dieser Schlüssel ist kein Benutzerkonto. GitHub Pages liefert die Oberfläche. Der gemeinsame Node-Dienst für Online-Lobbys benötigt einen separaten HTTPS-Betrieb. Die Auswahl eines Hosting-Anbieters ist offen. Der Betrieb ist mit dem dokumentierten Startbefehl und einer dauerhaften SQLite-Datei auf eigener Infrastruktur möglich.


### Gleichzeitige Nutzung (Al-06-06)

GameHub unterstützt mehrere unabhängige Online-Partien gleichzeitig. Jede Lobby hat einen eigenen Raumcode und Spielstand. Für die öffentliche Abnahme werden parallele Partien, Raumtrennung und die Belastbarkeit des Dienstes geprüft. Die nachhaltig unterstützte Nutzerzahl hängt vom öffentlichen Betrieb ab und wird dort ermittelt.

## LAN-Verbindungsnachweis (28.11.2026, Al-06-06)

Der Prototyp verbindet genau ein Paar von Browsern. In `src/infrastructure/lanPeer.ts` erzeugt `createLanPeer` ein Angebot oder eine Antwort und wartet auf vollständig gesammelte lokale ICE-Kandidaten. Gast und Host tauschen beide Codes aus. Der Host übernimmt die Antwort. Danach kann ein geordneter WebRTC-Datenkanal in beide Richtungen Text senden. `iceServers` ist leer. Es läuft kein Vermittlungs- oder Relay-Dienst.

### Abnahme auf zwei Handys

1. Im Arbeitsordner von `feature/multiplayer` `pnpm exec vite --host 0.0.0.0 --port 4182 --strictPort` starten. Auf beiden Geräten im selben WLAN `http://<IPv4-des-Testrechners>:4182/prototypes/lan-connection.html` öffnen. Der Rechner liefert für diese Prüfung die Testseite aus.
2. Auf einem Handy ein Angebot erstellen und den vollständigen Code an das andere Handy übertragen. Dort einfügen und „Als Gast antworten“ wählen. Den Antwortcode zurückgeben, am ersten Handy einfügen und übernehmen. Die beiden langen Codes enthalten Verbindungsdaten und sind unabhängig vom geplanten Lobby-Code.
3. Auf beiden Geräten „Verbunden“ prüfen und jeweils eine Nachricht an das andere Gerät schicken. Anschließend die Verbindung trennen und erneut koppeln. Fehler beim Kopieren, fehlende lokale Kandidaten und Verbindungsabbrüche mit Gerät, Browser und Netzwerk festhalten.
4. Den Versuch zusätzlich im WLAN ohne Internetzugang und separat über den Hotspot eines Handys wiederholen. Für die Testseite muss der Rechner im jeweiligen Netz erreichbar sein. Empfang und Rücksendung nach dem Laden laufen direkt zwischen den Handys.

### Übergabe an Claude Code

Arbeitsstand im Branch `feature/multiplayer`. `prototypes/lan-connection.html` und die zugehörige JavaScript-Datei bieten die Kopplung und den Nachrichtentest auf Deutsch und Englisch. Das Browsermodul bietet `offer()`, `answer(code)`, `acceptAnswer(code)`, `send(message)`, `close()` sowie Zustands- und Nachrichtenrückrufe. Nach dem Schließen erzeugt der Prototyp für eine neue Kopplung einen neuen Peer. Das ersetzt weder den späteren Wiederbeitritt in eine Partie noch die vereinbarte Hostübergabe.

Verifiziert mit zwei getrennten Edge-Browserkontexten auf einem Rechner, einer davon mit mobiler Ansicht. HTTP-Anfragen waren ab dem Laden der Seite blockiert. Lokale Kandidaten in beiden Codes, Nachricht und Antwort, Verarbeitung eines falschen Codes sowie eine neue Kopplung nach dem Trennen waren erfolgreich. Die bestehende Suite mit 662 Tests, Abdeckungsschwellen, Typ-, Lint-, Format- und Architekturprüfung sowie Produktionsbuild waren grün. WLAN- und Hotspot-Abnahme auf zwei echten Handys stehen aus. Einladungslink, kurze Lobbykennung, Sitzrechte, Spielstand-Synchronisierung und Hostübergabe bleiben Folgearbeit.

## Vorgaben für die Umsetzung der Lobby

- Der Mehrspielerbetrieb bleibt im selben erreichbaren lokalen Netz. PC und Handy sollen in beiden Richtungen als Host und Gast funktionieren. Zwei Handys im WLAN und der Handy-Hotspot gehören ebenfalls zur Geräteabnahme. Der Testrechner dient nur zur Auslieferung des Prototyps. In der fertigen App führt das Gerät des Lobby-Erstellers die Partie.
- Der Betrieb soll ohne Konto, Abo, Zahlungskarte und externen Vermittlungs- oder Relay-Dienst auskommen. Für einen Start ohne Internet muss GameHub bereits verfügbar sein, etwa als installierte oder zwischengespeicherte Web-App.
- Der kurze Lobby-Code in App, Link und später QR-Code benennt dieselbe Lobby. Die zwei langen Codes des Prototyps sind technische Verbindungsdaten. Wie ein Gast den Host allein anhand des kurzen Codes im LAN findet, ist noch offen. Diesen Verbindungsaufbau vor der Anbindung der Spiele nachweisen.
- Der Host ist maßgeblich für Namen, Lobbyrechte und Spielstand. Gäste erhalten den für sie bestimmten Spielstand. Bei einer Wiederverbindung soll derselbe Spielerplatz wiederverwendet werden. Nach 30 Sekunden ohne Hostverbindung soll ein verbundener Mitspieler übernehmen. Der bisherige Host behält seinen Spielerplatz, erhält bei Rückkehr aber das Hostrecht nicht automatisch zurück. Dafür müssen Spielstand und Verbindungen übertragbar sein. Der Prototyp prüft bisher nur eine neue Kopplung.
- Gemeinsame Lobby und Synchronisierung zuerst. Werwolf bekommt später eine eigene Sicht je Spielrolle und Phase. Verdeckte Daten werden für Gäste bereits bei der Übertragung gefiltert.
