# SpoookyJS — Angular-Neubau: SP4b3 (Schachvariante 5×6)

**Datum:** 2026-12-06
**Autor:** Jan Wieners (mit Claude)
**Status:** Entwurf zur Freigabe
**Baut auf:** SP1–SP4a (gemergt) + SP4b (Zug-UI-Fundament + Dame, PR #49) + #50 (Highlight-Feinschliff) + SP4b2 (Schach, PR #51, gemergt). SP4b3 zweigt von `master` ab.

---

## 1. Kontext

SP4b2 hat **Schach** als Zug-Spiel umgesetzt: verbatim geliftetes `CHESS_BLUEPRINT`, Factory `createChess`,
12 Figuren-Assets, per-Spiel-Memory — alles auf dem SP4b-Zug-UI (Highlighting, Statuszeile, Brettmuster).
SP4b3 ergänzt die **Schachvariante 5×6** als nächstes Zug-Spiel. Sie ist die schlankste verbleibende
Scheibe, weil sie das bereits geliftete Schach-Blueprint **wiederverwendet**.

### Quelle (unangetastet als Referenz)
`src/games/chessvariant/game.js` (560 Z.) definiert „Schachvariante 5x6 (Tutorial)":
- **Brett:** `setupGridWorld(5, 6, [...])` — 5 Spalten × 6 Zeilen, kariert (`gridCellBlack`/`gridCellWhite`).
  (Der Fließtext in `setDescription` nennt irrtümlich „5x8"; der Code ist eindeutig 5×6. Maßgeblich: der Code.)
- **Spieler — schon Mensch-gegen-KI:** `player1` = „Jan" = `HUMAN` (Weiß), `setPlayer(player1)` → **Weiß
  beginnt**; `player2` = „Scully" = `ARTIFICIAL` (Schwarz). **Keine Abweichung nötig** (anders als bei Schach,
  wo die Quelle beide Spieler `HUMAN` hatte und ich sie zu Mensch/KI umstellen musste).
- **Figuren:** Läufer/König/Springer/Dame/Turm (je schwarz/weiß) werden aus `Spoooky.Blueprints.CHESS.entities.*`
  wiederverwendet. **Nur die beiden Bauern** (`white_pawn`, `black_pawn`) sind **inline eigens definiert**,
  weil ihre Zug-/Startreihen brett­spezifisch sind (Doppelschritt aus yPosition 4 bzw. 1, En-passant-Bedingungen
  auf yPosition 3 bzw. 4) — diese Bauern stammen **nicht** aus `CHESS_BLUEPRINT`.
- **Aufstellung** (`addEntitiesToGameBoard`, zeilenweise, oben = Schwarz):
  - Reihe 0: `black_rook, black_queen, black_king, black_knight, black_bishop`
  - Reihe 1: 5× `black_pawn`
  - Reihen 2–3: leer
  - Reihe 4: 5× `white_pawn`
  - Reihe 5: `white_rook, white_queen, white_king, white_knight, white_bishop`
  - → **10 Figuren je Spieler** (5 Grundreihe + 5 Bauern), 20 insgesamt.
- **Keine Rochade** (kein `extendBlueprint`; laut Beschreibung bewusst ausgeschlossen).
- **Regeln (verbatim):** „Unentschieden: König gegen König"; „Schach (Spieler 1)" + „Check (Player 2)"
  (jeweils mit `Next Player` + `Set Game State CHECK`); „Schachmatt (Spieler 1)" + „Checkmate (Player 2)"
  (`Stop Game` + `Set Winner`); „Patt (Spieler 1)" + „Stalemate (Player 2)" (`Player Has No Movable Entities`
  im Zustand INGAME → `Stop Game` + `Set Winner`).
- Endet mit `Spoooky.AngularWrapper({...})` (Z. 47) — wird **verworfen** (→ `new SpooookyGame(game)`).
- Eigenes Memory: `src/games/chessvariant/agentmemory_1.json`.

### Engine-Fakten (Engine bleibt unangetastet)
- MOVING-Modus (Engine-Default), derselbe `clickCell`-Fluss wie Dame/Schach — kein neuer Klick-Code.
- Schach/Matt/Patt werden engine-seitig über die Regel-Atome erzwungen; keine eigene „Schach!"-Anzeige.
- En passant: Die gelifteten Bauern enthalten En-passant-`CAPTURE`-Ziele. Der Fließtext der Quelle sagt zwar
  „ausgenommen … en passant", der **Code** aktiviert es aber. Wir **liften verhaltenstreu** (En passant bleibt
  wie codiert); kein „Fix" der Logik — konsistent mit dem Blueprint-Lift-Prinzip (SP1/SP4b/SP4b2).

### Ehrlicher Hinweis (KI-Stärke)
Die generische MCTS-KI ist bei schachartigen Spielen schwach und zieht oberflächlich — bekannte Grenze des
Ansatzes, **kein Fehler**. Auf dem kleinen 5×6-Brett mit wenigen Figuren ist der Verzweigungsgrad jedoch
deutlich kleiner als bei Schach, die KI also spürbar spielbarer. Steuerbar nur über das Zeitbudget. Keine
Engine-Änderung.

---

## 2. Ziele von SP4b3

1. **Schachvariante 5×6 spielbar** als Registry-Spiel: Factory, die `CHESS_BLUEPRINT` wiederverwendet + die
   zwei brettspezifischen Bauern inline liftet; Mensch (Weiß, beginnt) gegen KI (Schwarz); Ziehen, Schlagen,
   Auto-Umwandlung zur Dame; Matt/Patt/Remis beenden das Spiel.
2. **Board unterstützt nicht-quadratische Bretter.** Die Schachvariante ist das **erste** nicht-quadratische
   Brett (5×6); bisher waren alle Bretter quadratisch. Das Board muss die Zeilenzahl kennen und die Zellen
   quadratisch halten (sonst verzerrt bei 5×6). Quadratische Bretter bleiben unverändert.
3. Registry-Eintrag mit per-Spiel-Memory (gebündeltes `agentmemory_1.json`).
4. Wiederverwendung des SP4b-Zug-UI (Highlights, Statuszeile, Brettmuster, per-Spiel-Memory, Preload).
5. **Kein Blueprint-Lift, keine neuen Figuren-Assets** — `CHESS_BLUEPRINT` und die Schach-Assets (`assets/chess/`,
   inkl. der Bauern) sind schon da. Engine und `chess.blueprint.ts` bleiben unangetastet.

### Nicht-Ziele (später)
- Amazons (SP4b4); Mühle, Backgammon (SP4c).
- „Schach!"-Anzeige / König-im-Schach-Hervorhebung (bewusst ausgelassen).
- Unterverwandlung (Auto-Dame genügt); Zug-Notation/Historie; Remis-Regeln jenseits König-gegen-König.
- Korrektur der Prosa-/Code-Diskrepanz der Quelle (5x8 vs. 5×6, En passant) — verhaltenstreuer Lift.

---

## 3. Architektur

### 3.1 Schachvariante-Factory (`games/chessvariant.game.ts`)
Übersetzt `src/games/chessvariant/game.js` → TS-Factory `createChessVariant(): SpooookyGame`, analog zu
`chess.game.ts`, mit Import von `CHESS_BLUEPRINT` aus `./blueprints/chess.blueprint`:
- `new Spoooky.Game`, `initialize('Schachvariante 5×6')`, optional `setDescription(...)`.
- Spieler **verbatim**: player1 „Jan" `HUMAN`, player2 „Scully" `ARTIFICIAL`, `setPlayer(player1)`.
- `setupGridWorld(5, 6, [<kariertes 5×6-Muster aus game.js:35–42>])`.
- **Zwei Bauern inline** (verbatim aus game.js:52–295), Texturen auf `assets/chess/white_pawn.png` /
  `assets/chess/black_pawn.png` umgeschrieben (dieselben Schach-Bauern-Bilder; keine neuen Assets).
- `addBlueprint` je Figur: Läufer/König/Springer/Dame/Turm aus `CHESS_BLUEPRINT.entities.*`
  (beide Farben); die beiden Bauern aus den inline-Objekten. Zuordnung Spieler↔Farbe wie in game.js:299–321.
- `connectConsequences(CHESS_BLUEPRINT.consequences.blackPlayer)` **und** `...whitePlayer`.
- `addEntitiesToGameBoard([...])` mit der 5×6-Aufstellung (game.js:328–335).
- Alle Regel-Atome/Regeln/Konsequenzen **verbatim** (Remis, Schach×2, Matt×2, Patt×2) inkl. deutscher
  Meldungstexte und der `Next Player`-Konsequenz in den Schach-Regeln.
- **Kein** `AngularWrapper`; Rückgabe `new SpooookyGame(game)`.

### 3.2 Board: nicht-quadratische Bretter (`board.ts` / `board.html` / `board.scss`)
Minimal-invasiv, verhält sich für quadratische Bretter identisch:
- `board.ts`: neues `readonly rows = this.engine.rows;` (Signal existiert seit SP4a, `game-engine.service.ts:34`).
- `board.html`: zusätzlich `[style.--rows]="rows()"` am `.board`-Element (neben dem vorhandenen `--cols`).
- `board.scss`: `aspect-ratio: 1 / 1` → `aspect-ratio: var(--cols, 3) / var(--rows, 3)`. Die `width`
  (`clamp` über `--cols`) bleibt; die Höhe ergibt sich aus dem Seitenverhältnis, sodass die Zellen quadratisch
  bleiben. Für quadratische Bretter ist `--cols == --rows` → `1/1` wie bisher (keine Verhaltensänderung).

### 3.3 Registry (`games/registry.ts`)
Import `createChessVariant`; Eintrag
`{ id: 'chessvariant', name: 'Schachvariante 5×6', factory: createChessVariant, columns: 5, rows: 6, memory: mem('chessvariant') }`.
Gebündeltes Memory `src/assets/chessvariant/agentmemory_1.json` (Kopie aus `src/games/chessvariant/`).

### 3.4 Wiederverwendung (keine Änderung)
Highlight-Rendering (`sq-dark/sq-light`, `sel/target/capture`, Marker), Statuszeile, per-Spiel-Memory
(`setActiveMemory`, Namespacing), `whenMemoryReady`/Preload, Facade/Service — alles aus SP4b/SP4a/SP4b2.
Das kariert 5×6-Brett nutzt dasselbe `baseClass`-Muster.

---

## 4. Datenfluss
1. „Schachvariante 5×6" wählen → `selectGame('chessvariant')` → Factory baut das Spiel (CHESS_BLUEPRINT +
   inline-Bauern) → 5×6 kariert, 20 Figuren, Zellen quadratisch (Board-Fix).
2. Eigene Figur klicken → Engine markiert legale Ziele → Board zeigt Auswahl/Ziele/Schlag-Ziele.
3. Zielfeld klicken → Zug/Schlag/Umwandlung (Auto-Dame) über die Engine → KI (Schwarz) zieht → …
4. Matt/Patt/Remis → Engine beendet das Spiel (deutsche Meldung) + setzt Sieger.

## 5. Fehlerbehandlung
- Illegale Züge (die den eigenen König im Schach ließen) → Engine verhindert sie (`postMoveCheck`); keine
  App-Logik nötig.
- Fehlendes/kaputtes Memory-Asset → Standard-Agenten (bestehender Fallback).
- Per-Spiel-Memory/Preload/Namespacing wie SP4a.

## 6. Teststrategie (Vitest/jsdom, Sync-Worker)
- **Schachvariante-Factory:** 5 Spalten × 6 Zeilen, MOVING, Weiß/Mensch am Zug (`getCurrentPlayerType()==='HUMAN'`),
  20 Figuren in korrekter Aufstellung (10 je Spieler; Grundreihen + je 5 Bauern auf den richtigen Reihen),
  kariertes `baseClass`-Muster. Reuse von `CHESS_BLUEPRINT` (Nicht-Bauern) + inline-Bauern.
- **Board nicht-quadratisch:** Bei `cols≠rows` (5×6) setzt das Board `--cols=5` **und** `--rows=6` und erzielt
  `aspect-ratio: 5 / 6`; Klick-Index→(x,y)-Mapping stimmt bei 5×6 (z. B. Index 7 → x=2, y=1). Quadratische
  Bretter unverändert (`--rows == --cols`).
- **Registry:** „Schachvariante 5×6"-Eintrag baut; Brettgröße 5×6/Memory-Ziel stimmen; IDs eindeutig.
- **Browser:** spielbar — Figuren rendern, kariertes 5×6 **ohne Verzerrung** (quadratische Zellen), Auswahl
  zeigt legale Züge, Ziehen/Schlagen funktionieren (geschlagene Figur verschwindet), ein Bauer wandelt bei
  Erreichen der Grundreihe automatisch zur Dame um, Matt beendet das Spiel; **Schach/Dame/Gomoku/TicTacToe
  weiterhin korrekt** (quadratisch, keine Verzerrung); per-Spiel-Memory getrennt; Prod-Build mit Worker-Chunk.

## 7. Definition of Done (SP4b3)
- [ ] `createChessVariant`-Factory (CHESS_BLUEPRINT wiederverwendet + zwei inline-Bauern; Mensch=Weiß beginnt
      vs KI=Schwarz; Matt/Patt/Remis engine-seitig) + Registry-Eintrag „Schachvariante 5×6".
- [ ] Board unterstützt nicht-quadratische Bretter (quadratische Zellen bei 5×6); quadratische Bretter unverändert.
- [ ] Gebündeltes `agentmemory_1.json` unter `src/assets/chessvariant/`.
- [ ] Zug-UI (Highlights/Status/Memory) wiederverwendet; keine Engine-/Blueprint-/Facade-/Service-Änderung;
      keine neuen Figuren-Assets.
- [ ] core + app Tests grün (Sync, deterministisch); Prod-Build + Worker-Chunk ok; andere Spiele unverändert.
- [ ] Browser-Verifikation: Schachvariante mit Highlighting spielbar (Zug/Schlag/Umwandlung/Matt) auf einem
      unverzerrten 5×6-Brett; dokumentierter Hinweis zur MCTS-Spielstärke.

## 8. Branch/Integration
Branch `angular-rebuild/sp4b3-chessvariant`, abgezweigt von `master`. PR gegen `master`.

## 9. Risiken
| Risiko | Gegenmaßnahme |
| --- | --- |
| Board-Fix verzerrt bestehende quadratische Bretter | `aspect-ratio: var(--cols)/var(--rows)` ⇒ bei `cols==rows` exakt `1/1`; Board-Test + Browser-Check für Schach/Dame/Gomoku/TicTacToe. |
| Inline-Bauern falsch übernommen (Start-/En-passant-Reihen) | Verbatim aus game.js:52–295; Factory-Test prüft Bauern-Startreihen (1 bzw. 4) und 20 Figuren. |
| Falsche Spieler-/Farbkonfiguration | Quelle ist schon Mensch=Weiß(beginnt)/KI; verbatim übernehmen; Factory-Test prüft `HUMAN` am Zug. |
| Prosa-/Code-Diskrepanz der Quelle (5x8, „kein En passant") verleitet zu „Korrekturen" | Bewusst verhaltenstreuer Lift (5×6, En passant wie codiert); dokumentiert als Nicht-Ziel. |
| Texturpfade der inline-Bauern zeigen ins Leere | Auf `assets/chess/<bauer>.png` umschreiben (vorhandene Schach-Assets); Browser-Check, dass Bauern rendern. |

🤖 Generated with [Claude Code](https://claude.com/claude-code)
