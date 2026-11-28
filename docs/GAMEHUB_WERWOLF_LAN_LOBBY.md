# Werwolf: LAN-Lobby auf dem Host-Gerät – Vorstellung des Auftraggebers

Stand: 2026-11-28. Noch **nicht begonnen**; vor dem Start braucht es eine Freigabe mit Aufgaben-ID im Status. Technische
Grundlage ist der Beschluss „LAN-Lobby auf dem Host-Gerät“ (Al-06-06, siehe `GAMEHUB_MULTIPLAYER.md`): kein Server, keine
Kosten, Verbindung direkt zwischen den Geräten im selben WLAN.

**Reihenfolge (Auftraggeber, 2026-11-28):** Die LAN-Lobby wird vorerst nur geplant. Der **Liveticker hat Vorrang**, weil
die Lobby ohne ihn kaum Sinn ergibt.

## 1. Lobby erstellen und beitreten

- In der Oberfläche kann der Host eine Lobby erstellen und Leute einladen.
- **Drei Wege zum Beitreten:**
  - **Link**, wenn man die App nicht hat, zum Beispiel `#/games/werwolf?lobby=K7MQ4P`;
  - **Code**, wenn man die App hat – derselbe Code wie im Link (`K7MQ4P`);
  - **QR-Code** später.
- Wer beitritt, legt am Anfang seinen **Anzeigenamen** fest. Der Name darf mit keinem Namen übereinstimmen, der schon in der
  Lobby ist.
- Alle Beigetretenen erscheinen wie sonst bei den **Spielern** des Hauptmenüs, und zwar **ganz oben** und **etwas anders
  dargestellt** als die Spieler, die der Host aus seiner Spielerliste oder von Hand hinzugefügt hat.

## 2. Was Beigetretene sehen und bedienen dürfen

- Vorerst sehen Beigetretene nur das **Hauptmenü**.
- Sie dürfen **nichts bedienen, was etwas bestimmt**: keine Spieler entfernen, keinen Erzähler festlegen usw.
- Der **Startseiten-Knopf** wird bei ihnen zu **„Lobby verlassen“**.
- **Einstellungen** und **Spielregeln** oben dürfen sie bedienen.
- **Spiel starten** darf nur der Host.

## 3. Rollenverteilung

- Beigetretene sehen **ihre Rolle auf dem eigenen Gerät**. Alle anderen bekommen ihre Rolle wie bisher, indem das Gerät des
  Hosts weitergegeben wird.
- Beigetretene drücken **„Bereit“** (statt „Weiter“), sobald sie ihre Rolle gesehen haben. So sieht der Host, dass jeder
  seine Rolle kennt.
- Sobald alle bereit sind, kann der Host das Spiel beginnen.

## 4. Während des Spiels

- Beigetretene sehen auf ihrem Gerät **nichts außer der Leiste oben** (ohne die Anzahl der lebenden Werwölfe).
- Drücken sie oben auf das **X**, **verlassen sie die Lobby**, und ihre Rolle gilt ab dann als **tot**.
- Scheidet ein Beigetretener aus, öffnet sich eine **einfache Ansicht**, die ihm das sagt (zum Beispiel „Du bist
  ausgeschieden“). Mit „Weiter“ kommt er zum **Liveticker** (noch nicht umgesetzt, siehe
  `GAMEHUB_WERWOLF_LIVETICKER_VISION.md`).

## 5. Spielende

- Am Spielende hat **jeder dieselbe Spielende-Ansicht**.
- Jeder Beigetretene muss auf **„Neues Spiel“** drücken, um für den Host wieder verfügbar zu sein; erst dann kann der Host
  ein neues Spiel mit ihm starten.

## 6. Offene Punkte und Vorschläge (Claude, 2026-11-28, noch nicht entschieden)

Die Entscheidungen des Auftraggebers werden hier nachgetragen, bevor eine Aufgabe beginnt.

### Muss geklärt oder zusätzlich gebaut werden

1. **Link und Code brauchen eine Vermittlung (wichtigster offener Punkt):** Ein Browser kann keine Verbindungen annehmen
   wie ein Server. Damit zwei Browser sich direkt verbinden, müssen sie vorher ihre Verbindungsdaten (Angebot und Antwort,
   je einige hundert Zeichen) austauschen. Ein kurzer Code wie `K7MQ4P` enthält diese Daten nicht; jemand muss ihn
   „übersetzen“. Möglichkeiten:
   - **a) Kostenloser Vermittlungsdienst nur für den Verbindungsaufbau:** Host und Gast melden sich unter dem Code bei
     einem öffentlichen, kostenlosen Dienst (zum Beispiel einem freien WebRTC-Vermittler); danach läuft das Spiel direkt
     im WLAN. Keine Kosten und kein eigener Server, aber beim Beitreten braucht es Internet, und der Dienst gehört
     Fremden (Verfügbarkeit, Datenschutz).
   - **b) Ohne jeden Dienst:** Austausch der langen Daten per QR-Code in beide Richtungen (der Host scannt auch die Antwort
     des Gasts). Funktioniert ohne Internet, aber nicht mit Link oder kurzem Code.
   - **c) Eigene App statt Browser** (zum Beispiel als installierte Android-App): könnte im WLAN selbst einen kleinen Dienst
     anbieten; großer Umbau, nicht mehr nur eine Webseite.
   - Vorschlag: **a)** für Link und Code, **b)** als Ausweg ohne Internet (der spätere QR-Weg). Entscheidung des
     Auftraggebers nötig.
2. **Erst auf echten Handys prüfen:** Der Prototyp von Codex ist nur am PC getestet. Ob sich zwei Handys im WLAN und über
   einen Handy-Hotspot ohne Server finden, muss vor allem anderen geprüft werden (manche Handy-Browser verbergen ihre lokale
   Adresse).
3. **Bildschirm aus = Verbindung weg:** Handys pausieren Seiten im Hintergrund oder bei gesperrtem Bildschirm; die
   Verbindung kann dann abbrechen. Nötig: Bildschirm wach halten (Wake Lock), eine **Wiederverbindung**, die nicht als
   „Verlassen“ zählt (nur das X macht tot), und ein Hinweis beim Host, wer gerade nicht verbunden ist.
4. **Host = Erzähler:** Beim Werwolf ist das Host-Gerät das des Erzählers; der Erzähler ist kein Spieler. Beigetretene sind
   immer Spieler. Ein Beigetretener kann nicht Erzähler werden.
5. **Namen:** Eindeutig gegenüber allen Spielern der Lobby, den lokal hinzugefügten und dem Erzähler; dieselben Regeln wie
   die Spielerliste (Länge, Leerzeichen, Groß-/Kleinschreibung).
6. **Host darf Beigetretene entfernen?** Vorschlag: ja, mit Nachfrage (zum Beispiel bei einem falschen Namen oder einem
   Gerät, das nicht mehr antwortet).
7. **Trunkenbold und Amulett bei Beigetretenen:** Der Trunkenbold sieht auf seinem Gerät „Trunkenbold“; seine wahre Rolle
   zeigt der Erzähler später – Vorschlag: direkt auf das Gerät des Gasts schicken statt das Host-Gerät zu zeigen. Das
   Amulett steht auf seiner Karte wie bisher.
8. **Leiste der Beigetretenen:** Nur Tag/Nacht, Spielregeln (Symbol) und X – ohne den Übersicht-Knopf (er zeigt alle Rollen).
9. **Verlassen mit X = tot (Spiellogik):** Es braucht eine eigene Todesursache „hat das Spiel verlassen“. Zu entscheiden:
   wirkt sie sofort oder bei der nächsten Verkündung, löst sie den Schuss des Jägers aus, stirbt der Verliebte mit, gilt
   der Sieg-Check? Der Erzähler braucht einen Hinweis im Skript. Das X fragt vorher nach (zweimal tippen wie „Spiel
   beenden“).
10. **Ausgeschieden → Liveticker:** Bis der Liveticker gebaut ist, könnte „Weiter“ die vorhandene Übersicht „Alle Spieler und
    Rollen“ zeigen.
11. **Abstimmung am Tag:** Bleibt vorerst mündlich am Tisch; die Abstimmung auf dem eigenen Gerät ist eine spätere Stufe.
12. **Spielende:** Wer nicht „Neues Spiel“ drückt, kann vom Host aus der Lobby genommen werden; die Lobby bleibt beim Host
    über ein neues Spiel hinweg bestehen.
13. **Host-Gerät fällt aus:** Ohne Server endet die Lobby, wenn die App des Hosts schließt. Vorschlag: Der Spielstand ist auf
    dem Host gespeichert (wie heute); nach Neuladen kann der Host weitermachen, die Gäste verbinden sich neu.
14. **Gleiche App-Version:** Beim Beitritt prüfen, dass Host und Gast dieselbe Version haben; sonst Hinweis „App
    aktualisieren“.
15. **Höchstzahl:** Beigetretene und lokale Spieler zusammen höchstens 20 (wie bisher).
16. **Gemeinsamer Baustein:** Lobby, Beitritt und „Bereit“ sind für alle Spiele gleich und gehören in den game-kit; nur die
    Werwolf-Teile (Rolle, Ausscheiden) sind spielspezifisch.
17. **Aufteilung:** Codex: Verbindung, Lobby-Zustand, Nachrichtenformat, „Verlassen = tot“ in der Spiellogik. Claude:
    Oberfläche (Lobby im Hauptmenü, Beitritt mit QR, Gast-Ansichten, Bereit, Ausgeschieden, Spielende).
