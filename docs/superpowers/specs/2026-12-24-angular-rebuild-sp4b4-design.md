# SpoookyJS — Angular-Neubau: SP4b4 (Amazonen / Amazons 10×10)

**Datum:** 2026-12-24
**Autor:** Jan Wieners (mit Claude)
**Status:** Entwurf zur Freigabe
**Baut auf:** SP1–SP4a (gemergt) + SP4b (Zug-UI) + SP4b2 (Schach) + SP4b3 (Schachvariante 5×6 + nicht-quadratische Bretter, PR #52, gemergt). SP4b4 zweigt von `master` ab.

---

## 1. Kontext

Die bisherigen Zug-Spiele (Dame, Schach, Schachvariante) haben einen **einteiligen** Zug: Figur wählen →
Ziel klicken. Amazons führt den ersten **zweiteiligen** Zug ein: eine Amazone ziehen (wie eine Schachdame),
dann vom Zielfeld aus einen „giftigen" Pfeil (Blockadestein) schießen (wieder wie eine Dame). Es herrscht
Zugpflicht; wer nicht mehr ziehen kann, verliert. Gespielt auf 10×10 mit 4 Amazonen je Seite.

### Kernbefund: die Mechanik läuft bereits (Engine + SP4b-UI)
Der zweiteilige Zug ist vollständig durch die (unangetastete) Engine und das vorhandene Zug-UI abgedeckt —
**kein** Blueprint-Umbau, **keine** neue Klicklogik, **keine** Board-Änderung:
- Jeder Damen-Zug im `AMAZONS`-Blueprint trägt `postMove`-Jobs: `"Prevent Player Change"` (derselbe Spieler
  bleibt am Zug) + `"Change Game Mode" → { mode: "PLACING" }`.
- `Spoooky.Game.loop` (unverändert) ruft am Ende jedes Klicks `executePostMoveJobs`; bei Modus `PLACING` ruft
  das `showFieldsToPlaceEntity` → `highlightStandardMoves(getCurrentPlayer().getAllEntityMoves())`. Die vom
  gezogenen Feld erreichbaren Pfeilfelder werden also **sofort nach dem Damenzug** als `cellClass =
  "move_standard"` markiert — das Board rendert diese bereits als `.target` (SP4b).
- Pfeile sind Platzier-Entities (`mode: "PLACE"`, `placeTo: "REACHABLE BY RECENTLY MOVED ENTITY"`); derselbe
  `clickCell` → `loop` platziert im `PLACING`-Zweig den Pfeil des aktuellen Spielers und ruft danach `proceed`
  (Moduswechsel zurück zu `MOVING` + Spielerwechsel).

### Quelle (unangetastet als Referenz)
`src/games/amazons/game.js` (139 Z.): 10×10 kariert, `setGameMode("MOVING")`, player1 „Jan" `HUMAN` (Weiß,
`setPlayer(player1)` → **beginnt**), player2 „Scully" `ARTIFICIAL` (Schwarz) — **schon Mensch-gegen-KI, keine
Abweichung nötig**. 2 Damen- + 2 Pfeil-Blueprints aus `Spoooky.Blueprints.AMAZONS.entities.*`. Aufstellung je
4 Amazonen (schwarz: (3,0),(6,0),(0,3),(9,3); weiß: (0,6),(9,6),(3,9),(6,9)). Zwei Siegregeln
(`Player Has No Movable Entities` je Spieler → `Stop Game` + `Set Winner`). Endet mit `Spoooky.AngularWrapper(...)`
(wird verworfen). `src/js/blueprints/amazons.js` (286 Z.) definiert die Entities. Assets: `white_queen`,
`black_queen`, `white_block`, `black_block` (4 PNGs). Memory `src/games/amazons/agentmemory_1.json`.

### Gewählte UX-Ergänzung: Phasen-Hinweis
Der zweiteilige Zug ist ungewohnt. Zusätzlich zu den Highlights zeigt die Statuszeile in der Pfeil-Phase einen
Hinweis („Amazone gezogen — jetzt Pfeil schießen."). Umsetzung minimal-invasiv (Details §3.4). Ein Registry-Flag
`movesThenPlaces` grenzt Amazons von den reinen `PLACING`-Spielen (TicTacToe/Gomoku) ab, damit **nur** Amazons
den Hinweis zeigt.

### Ehrlicher Hinweis (KI-Stärke)
Die generische MCTS-KI ist bei Amazons wegen des **sehr** großen Verzweigungsgrades (jeder Zug = Damenzug ×
Pfeilschuss, noch größer als Schach) besonders schwach und zieht oberflächlich — bekannte Grenze des Ansatzes,
kein Fehler. Steuerbar nur über das Zeitbudget. Wird dokumentiert; keine Engine-Änderung.

---

## 2. Ziele von SP4b4

1. **Amazons spielbar** als Registry-Spiel „Amazonen 10×10": geliftetes `AMAZONS_BLUEPRINT` + Factory + Assets;
   Mensch (Weiß) gegen KI (Schwarz); zweiteilige Züge (Amazone ziehen → Pfeil schießen); Verlust bei Zugunfähigkeit.
2. **Phasen-Hinweis** in der Statuszeile während der Pfeil-Phase, nur für Amazons (via `movesThenPlaces`-Flag +
   neuem read-only Facade-Getter `getGameMode()`).
3. Registry-Eintrag mit per-Spiel-Memory (gebündeltes `agentmemory_1.json`).
4. Wiederverwendung des SP4b-Zug-UI (Highlights, Brettmuster, per-Spiel-Memory, Preload); 10×10 ist quadratisch
   → **keine** Board-Änderung.
5. Engine **und** geliftetes Blueprint unangetastet; die **einzige** Core-Änderung ist der read-only Getter
   `getGameMode()` in der Facade (liest `raw.models.gameMode`, wie `getGrid` schon `raw.models.GameGrid` liest).

### Nicht-Ziele (später)
- Mühle (place→move→mills) und Backgammon (Würfel + Areas) — SP4c.
- Schlagen/Entfernen (Amazons hat keine Schlagzüge — Amazonen blockieren nur).
- Eigene „Pfeil-Phase"-Hervorhebung der gezogenen Amazone o. Ä. — die Highlights + der Statushinweis genügen.

---

## 3. Architektur

### 3.1 Blueprint-Lift (`games/blueprints/amazons.blueprint.ts`)
`src/js/blueprints/amazons.js` verbatim als `@ts-nocheck`-ES-Modul, das `AMAZONS_BLUEPRINT` exportiert (das
`AMAZONS`-Objekt: `entities.{white_queen,black_queen,white_arrow,black_arrow}`). Minimal-Edits wie bei den
anderen Lifts: `Spoooky.Blueprints = {\n    …\n    AMAZONS : {` → `export const AMAZONS_BLUEPRINT = {`, die
äußere schließende Klammer entfernen; die 4 Textur-Strings `assets/<x>.png` → `assets/amazons/<x>.png`
(white_queen, black_queen, white_block, black_block). Keine Logik-/Zugdaten ändern. Assets (4 PNGs) →
`src/assets/amazons/`.

### 3.2 Amazons-Factory (`games/amazons.game.ts`)
Übersetzt `src/games/amazons/game.js` → TS-Factory `createAmazons(): SpooookyGame` (wie `chess.game.ts`), mit
`AMAZONS_BLUEPRINT`: `new Spoooky.Game`, `initialize('Amazonen 10×10')`, `setGameMode('MOVING')`, Spieler
verbatim (player1 „Jan" HUMAN, player2 „Scully" ARTIFICIAL), `setupGridWorld(10,10, <kariertes Muster>)`,
`addBlueprint` der 2 Damen + 2 Pfeile (Damen den jeweiligen Spielern, Pfeile ebenso: white_arrow→player1,
black_arrow→player2), `addEntitiesToGameBoard([...])` mit der 4+4-Aufstellung, `setPlayer(player1)`, die zwei
Siegregeln verbatim (`Player Has No Movable Entities` → `Stop Game` + `Print` + `Set Winner`). Kein
`AngularWrapper`; Rückgabe `new SpooookyGame(game)`.

### 3.3 Registry (`games/registry.ts`)
`GameDescriptor` bekommt ein optionales Flag `movesThenPlaces?: boolean`. Neuer Eintrag
`{ id: 'amazons', name: 'Amazonen 10×10', factory: createAmazons, columns: 10, rows: 10, memory: mem('amazons'),
movesThenPlaces: true }`. Gebündeltes `src/assets/amazons/agentmemory_1.json` (aus `src/games/amazons/`).

### 3.4 Phasen-Hinweis (`facade.ts` + `game-engine.service.ts`)
- **Facade** (`spoooky-core`): ein read-only Getter `getGameMode(): string { return this.raw.models.gameMode; }`.
  Das ist die **einzige** Core-Änderung; danach `npx ng build spoooky-core` vor App-Tests.
- **Service** (`game-engine.service.ts`): `refreshStatus()` erweitern — für den menschlichen Zug:
  wenn `this.active.movesThenPlaces && this.game?.getGameMode() === 'PLACING'` → Status
  „Amazone gezogen — jetzt Pfeil schießen.", sonst „Du bist am Zug." (END/ARTIFICIAL-Zweige unverändert).
  `this.active` ist der aktive Descriptor (schon vorhanden); `refreshStatus` wird nach jedem `clickCell`-`sync`
  aufgerufen, sodass der Hinweis direkt nach dem Damenzug erscheint und nach dem Pfeil wieder verschwindet.

### 3.5 Wiederverwendung (keine Änderung)
Highlight-Rendering (`sq-dark/sq-light`, `target`/Marker), per-Spiel-Memory, `whenMemoryReady`/Preload, Board
(10×10 quadratisch). Das `move_standard`-Highlight dient in der MOVING-Phase den Damenzügen und in der
PLACING-Phase den Pfeilzielen — dieselbe `.target`-Darstellung.

---

## 4. Datenfluss
1. „Amazonen 10×10" wählen → `selectGame('amazons')` → Factory baut das Spiel → 10×10 kariert, 8 Amazonen,
   `MOVING`, „Du bist am Zug.".
2. Eigene Amazone klicken → Damenzug-Ziele (`.target`). Zielfeld klicken → Amazone zieht; Engine schaltet auf
   `PLACING` (Prevent Player Change) und markiert sofort die erreichbaren Pfeilfelder; Status → „… jetzt Pfeil
   schießen.".
3. Pfeilfeld klicken → Pfeil gesetzt (Blockade); `proceed` → zurück zu `MOVING` + Spielerwechsel.
4. KI (Schwarz) spielt ihre zweiteilige Runde (Damenzug + Pfeil) engine-seitig → „Du bist am Zug.".
5. Kann ein Spieler keine Amazone mehr ziehen → Siegregel greift → `Stop Game` + Sieger-Meldung.

## 5. Fehlerbehandlung
- In der Pfeil-Phase ist ein Klick auf ein nicht erreichbares Feld wirkungslos (Engine: `isMove` false;
  Highlights bleiben) — der Spieler muss (Zugpflicht) ein markiertes Feld wählen. Kein App-Code nötig.
- Fehlendes/kaputtes Memory-Asset → Standard-Agenten (bestehender Fallback).
- Per-Spiel-Memory/Preload/Namespacing wie SP4a.

## 6. Teststrategie (Vitest/jsdom, Sync-Worker)
- **Blueprint-Lift:** `AMAZONS_BLUEPRINT` importierbar; `.entities.{white_queen,black_queen,white_arrow,
  black_arrow}` vorhanden; Damen haben `postMove`-Jobs, Pfeile `mode:"PLACE"`/`placeTo`.
- **Amazons-Factory:** 10×10, `MOVING`, 8 Amazonen (4 je Spieler) an den erwarteten Feldern, Weiß/Mensch
  beginnt (`getCurrentPlayerType()==='HUMAN'`), kariertes `baseClass`-Muster, zwei Siegregeln gebaut.
- **Registry:** „Amazonen 10×10"-Eintrag baut; Brettgröße/Memory-Ziel stimmen; `movesThenPlaces === true`;
  IDs eindeutig; die anderen Einträge haben `movesThenPlaces` nicht gesetzt (kein Hinweis-Leak).
- **Facade:** `getGameMode()` liefert den aktuellen Modus (z. B. `'MOVING'` frisch nach `createAmazons`).
- **Service-Status (deterministisch, ohne KI):** Amazons laden, weiße Amazone (0,6) wählen und nach (0,5) ziehen
  (`cellClicked`) → `statusText()` == „Amazone gezogen — jetzt Pfeil schießen." und `getCurrentPlayerType()`
  weiterhin `HUMAN`; Gegenprobe: bei einem reinen PLACING-Spiel (TicTacToe) zeigt der Status nach einem Zug
  **nicht** den Pfeil-Hinweis (dort kein `movesThenPlaces`).
- **Browser:** Amazons spielbar — 10×10 rendert, Amazone ziehen zeigt Ziele, nach dem Zug leuchten die Pfeilfelder
  + Statushinweis, Pfeil setzen blockiert das Feld und übergibt an die KI; KI spielt ihre zweiteilige Runde; ein
  Spielende (Zugunfähigkeit) wird erkannt; andere Spiele unverändert (kein Pfeil-Hinweis, keine Verzerrung);
  Prod-Build mit Worker-Chunk.

## 7. Definition of Done (SP4b4)
- [ ] `amazons.blueprint.ts` (verbatim Lift) + 4 Assets + Memory-Asset.
- [ ] `createAmazons`-Factory (Mensch=Weiß vs KI=Schwarz, zweiteiliger Zug engine-seitig, Siegregeln) + Registry-Eintrag „Amazonen 10×10" mit `movesThenPlaces: true`.
- [ ] Phasen-Hinweis: Facade-Getter `getGameMode()` (einzige Core-Änderung) + Service-Status-Logik; nur Amazons zeigt ihn.
- [ ] Zug-UI/Board (Highlights/Brettmuster/Memory) wiederverwendet; Engine + Blueprint unangetastet; keine Board-Änderung.
- [ ] core + app Tests grün (Sync, deterministisch); Prod-Build + Worker-Chunk ok; andere Spiele unverändert.
- [ ] Browser-Verifikation: zweiteiliger Zug (ziehen → Pfeilziele + Hinweis → schießen) spielbar, KI zieht zweiteilig,
      Spielende erkannt; dokumentierter Hinweis zur schwachen MCTS-Spielstärke.

## 8. Branch/Integration
Branch `angular-rebuild/sp4b4-amazons`, abgezweigt von `master`. PR gegen `master`.

## 9. Risiken
| Risiko | Gegenmaßnahme |
| --- | --- |
| Zweiteiliger Zug/Arrow-Phase funktioniert in der Angular-Laufzeit doch nicht wie erwartet | Mechanik ist engine-seitig (verbatim) + nutzt das verifizierte `clickCell`/Highlight; **Browser-Verifikation treibt gezielt** einen vollständigen Menschen-Zug UND einen KI-Zug. Fällt etwas aus, ist es im Engine-Code lokalisierbar (kein App-Umbau). |
| `getGameMode()` greift auf ein internes Feld zu (`raw.models.gameMode`) | Read-only, identisches Muster wie `getGrid` (`raw.models.GameGrid`); Facade-Test deckt es ab; Engine bleibt unangetastet. |
| Phasen-Hinweis leakt in reine PLACING-Spiele (TicTacToe/Gomoku) | `movesThenPlaces`-Flag nur auf Amazons; Registry- + Service-Test prüfen beides (Amazons zeigt, TicTacToe nicht). |
| Verbatim-Lift von `amazons.js` bricht beim Export/`@ts-nocheck` | Exakt wie die früheren Lifts (nur Wrapper + 4 Texturen); Import- + Factory-Test fangen Strukturfehler. |
| MCTS-KI bei Amazons extrem schwach / langsam (riesiger Zustandsbaum) | Bekannte Grenze; dokumentieren; Zeitbudget am Regler; im Browser bei „schwer" gegenprüfen. |

🤖 Generated with [Claude Code](https://claude.com/claude-code)
