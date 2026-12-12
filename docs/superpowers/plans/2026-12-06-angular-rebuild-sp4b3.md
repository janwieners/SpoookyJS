# SP4b3 — Schachvariante 5×6 Implementierungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die 5×6-Schachvariante als spielbares Zug-Spiel ergänzen, indem das bereits geliftete `CHESS_BLUEPRINT` wiederverwendet wird, und das Board für nicht-quadratische Bretter fit machen.

**Architecture:** Eine neue Factory `createChessVariant()` übersetzt `src/games/chessvariant/game.js` nach TS (reuse `CHESS_BLUEPRINT` für alle Figuren außer den zwei brettspezifischen Bauern, die verbatim geliftet werden); Registry-Eintrag + gebündeltes Memory; ein minimaler Board-Fix macht die Zellen bei nicht-quadratischen Brettern (5×6) quadratisch. Engine, `chess.blueprint.ts` und die Schach-Assets bleiben unangetastet.

**Tech Stack:** Angular 22 (standalone, signals, zoneless), Vitest/jsdom, Zwei-Projekt-Workspace (`spoooky-core` lib + `spoooky-app`).

## Global Constraints

- Engine (`spoooky-core`) und `chess.blueprint.ts` werden **nicht** geändert.
- Keine neuen Figuren-Assets: die inline-Bauern nutzen die vorhandenen `assets/chess/white_pawn.png` / `assets/chess/black_pawn.png`.
- Verhaltenstreuer Lift: Regeln, Bauern-Blueprints und Spieler-Konfiguration **verbatim** aus `src/games/chessvariant/game.js` (keine Logik-„Korrekturen"; En passant bleibt wie codiert; Brett ist 5×6, nicht die im Fließtext genannten „5x8").
- Spieler-Konfiguration verbatim: `player1` „Jan" = `HUMAN` (Weiß), `player2` „Scully" = `ARTIFICIAL` (Schwarz), `setPlayer(player1)` (Weiß beginnt).
- Der abschließende `Spoooky.AngularWrapper(...)`-Aufruf der Quelle entfällt; die Factory gibt `new SpooookyGame(game)` zurück.
- Tests laufen im Sync-Worker-Modus deterministisch; der Board-Fix darf quadratische Bretter nicht verändern.
- Alle Dateipfade sind relativ zu `/Users/sportello/Develop/SpoookyJS/angular/`. Einzelner App-Test:
  `npx ng test spoooky-app --watch=false --include='**/<name>.spec.ts'`.

---

### Task 1: Schachvariante-Factory (`chessvariant.game.ts`)

**Files:**
- Create: `projects/spoooky-app/src/app/games/chessvariant.game.ts`
- Test: `projects/spoooky-app/src/app/games/chessvariant.game.spec.ts`
- Reference (read-only): `src/games/chessvariant/game.js` (Quelle), `projects/spoooky-app/src/app/games/chess.game.ts` (Muster)

**Interfaces:**
- Consumes: `CHESS_BLUEPRINT` aus `./blueprints/chess.blueprint` (`.entities.{black,white}_{bishop,king,knight,queen,rook}`, `.consequences.{blackPlayer,whitePlayer}`); `Spoooky`, `SpooookyGame` aus `spoooky-core`.
- Produces: `export function createChessVariant(): SpooookyGame` — von Task 2 (Registry) importiert.

- [ ] **Step 1: Testdatei schreiben (schlägt fehl)**

Create `projects/spoooky-app/src/app/games/chessvariant.game.spec.ts`:

```ts
import { setWorkerMode, installEngineRuntime } from '../engine-runtime';
import { setActiveMemory, setMemoryEnabled, resetMemory } from '../agent-memory';
import { createChessVariant } from './chessvariant.game';

describe('createChessVariant', () => {
  beforeEach(() => {
    setWorkerMode('sync');
    installEngineRuntime();
    resetMemory();
    setActiveMemory(null);
    setMemoryEnabled(false);
    try { localStorage.clear(); } catch { /* ignore */ }
  });
  afterEach(() => {
    resetMemory();
    setActiveMemory(null);
    setMemoryEnabled(false);
    try { localStorage.clear(); } catch { /* ignore */ }
  });

  it('baut ein 5×6-Brett, Mensch (Weiß) beginnt', () => {
    const g = createChessVariant();
    expect(g.getColumns()).toBe(5);
    expect(g.getRows()).toBe(6);
    g.start();
    expect(g.getCurrentPlayerType()).toBe('HUMAN');
  });

  it('stellt 20 Figuren auf (10 je Spieler)', () => {
    const g: any = createChessVariant();
    let n = 0;
    for (const row of g.getGrid()) { for (const c of row) { if (c.contains && c.contains.length) { n++; } } }
    expect(n).toBe(20);
  });

  it('platziert die Bauernreihen auf y=1 (Schwarz) und y=4 (Weiß)', () => {
    const g: any = createChessVariant();
    const grid = g.getGrid();
    // grid[y][x]; Reihe 1 = schwarze Bauern, Reihe 4 = weiße Bauern, Reihen 2+3 leer.
    for (let x = 0; x < 5; x++) {
      expect(grid[1][x].contains.length).toBe(1);
      expect(grid[4][x].contains.length).toBe(1);
      expect(grid[2][x].contains.length).toBe(0);
      expect(grid[3][x].contains.length).toBe(0);
    }
  });

  it('nutzt das karierte Brettmuster', () => {
    const g: any = createChessVariant();
    const grid = g.getGrid();
    expect(grid[0][0].view.baseClass).toBe('gridCellWhite');
    expect(grid[0][1].view.baseClass).toBe('gridCellBlack');
  });
});
```

- [ ] **Step 2: Test ausführen, Fehlschlag bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/chessvariant.game.spec.ts'`
Expected: FAIL (`createChessVariant` / Modul existiert nicht).

- [ ] **Step 3: Factory anlegen — Gerüst + zwei Bauern verbatim liften**

Create `projects/spoooky-app/src/app/games/chessvariant.game.ts`. Beginne mit Imports und dem Kopf; **lifte dann die beiden Bauern-Blueprints verbatim** aus `src/games/chessvariant/game.js` (`white_pawn`: Zeilen 52–171, `black_pawn`: Zeilen 173–295) als lokale `const white_pawn = {...}` / `const black_pawn = {...}`, mit **genau einer Änderung je Bauer**: Texturpfad `assets/white_pawn.png` → `assets/chess/white_pawn.png` bzw. `assets/black_pawn.png` → `assets/chess/black_pawn.png`. Keine weitere Änderung an den Bauern-Objekten.

```ts
import { Spoooky, SpooookyGame } from 'spoooky-core';
import { CHESS_BLUEPRINT } from './blueprints/chess.blueprint';

/** Schachvariante 5×6 (Tutorial). Mensch (Weiß, unten) beginnt gegen die KI (Schwarz, oben).
 *  Figuren (außer Bauern) aus dem gelifteten CHESS_BLUEPRINT; Regeln verbatim aus game.js.
 *  Verhaltenstreuer Lift: Brett 5×6 (nicht „5x8" aus dem Quelltext-Fließtext); En passant wie codiert. */
export function createChessVariant(): SpooookyGame {
  const game: any = new Spoooky.Game();
  game.initialize('Schachvariante 5×6');

  // Spieler verbatim aus game.js: Mensch = Weiß = player1 (beginnt), KI = Schwarz = player2.
  const player1 = game.createPlayer({ name: 'Jan', type: 'HUMAN' });
  const player2 = game.createPlayer({ name: 'Scully', type: 'ARTIFICIAL' });
  game.setPlayer(player1);

  // Kariertes 5×6-Brett (game.js:35–42).
  const b = 'gridCellBlack', w = 'gridCellWhite';
  game.setupGridWorld(5, 6, [
    w, b, w, b, w,
    b, w, b, w, b,
    w, b, w, b, w,
    b, w, b, w, b,
    w, b, w, b, w,
    b, w, b, w, b,
  ]);

  // --- Brettspezifische Bauern: verbatim aus game.js liften (siehe Anweisung oben). ---
  // const white_pawn = { ... };   // game.js:52–171, Textur -> assets/chess/white_pawn.png
  // const black_pawn = { ... };   // game.js:173–295, Textur -> assets/chess/black_pawn.png

  // Figuren-Blueprints hinzufügen: Nicht-Bauern aus CHESS_BLUEPRINT, Bauern inline.
  const black_bishop = game.addBlueprint(player2, CHESS_BLUEPRINT.entities.black_bishop),
    black_king = game.addBlueprint(player2, CHESS_BLUEPRINT.entities.black_king),
    black_knight = game.addBlueprint(player2, CHESS_BLUEPRINT.entities.black_knight),
    black_pawn_e = game.addBlueprint(player2, black_pawn),
    black_queen = game.addBlueprint(player2, CHESS_BLUEPRINT.entities.black_queen),
    black_rook = game.addBlueprint(player2, CHESS_BLUEPRINT.entities.black_rook),

    white_bishop = game.addBlueprint(player1, CHESS_BLUEPRINT.entities.white_bishop),
    white_king = game.addBlueprint(player1, CHESS_BLUEPRINT.entities.white_king),
    white_knight = game.addBlueprint(player1, CHESS_BLUEPRINT.entities.white_knight),
    white_pawn_e = game.addBlueprint(player1, white_pawn),
    white_queen = game.addBlueprint(player1, CHESS_BLUEPRINT.entities.white_queen),
    white_rook = game.addBlueprint(player1, CHESS_BLUEPRINT.entities.white_rook);

  // Entity-Aktionen mit Spielkonsequenzen verbinden (game.js:324–325).
  game.connectConsequences(CHESS_BLUEPRINT.consequences.blackPlayer);
  game.connectConsequences(CHESS_BLUEPRINT.consequences.whitePlayer);

  // Aufstellung (game.js:328–335), zeilenweise, oben = Schwarz.
  game.addEntitiesToGameBoard([
    black_rook, black_queen, black_king, black_knight, black_bishop,
    black_pawn_e, black_pawn_e, black_pawn_e, black_pawn_e, black_pawn_e,
    0, 0, 0, 0, 0,
    0, 0, 0, 0, 0,
    white_pawn_e, white_pawn_e, white_pawn_e, white_pawn_e, white_pawn_e,
    white_rook, white_queen, white_king, white_knight, white_bishop,
  ]);

  // Regeln folgen in Step 4.

  return new SpooookyGame(game);
}
```

Hinweis: `addBlueprint` liefert eine Blueprint-ID; dieselbe ID darf (wie bei den Schach-Bauern in `chess.game.ts`) mehrfach in `addEntitiesToGameBoard` verwendet werden — daher ein `black_pawn_e` / `white_pawn_e` für alle fünf Bauern je Seite. Die lokalen Objektnamen `white_pawn`/`black_pawn` (die gelifteten Blueprints) und die IDs `white_pawn_e`/`black_pawn_e` nicht verwechseln.

- [ ] **Step 4: Spielregeln verbatim ergänzen**

Füge **vor** `return new SpooookyGame(game);` alle Regel-Atome, Regeln und Konsequenzen aus `src/games/chessvariant/game.js:337–560` ein — verbatim, inkl. der deutschen Meldungstexte und der `Next Player`-Konsequenz in den beiden Schach-Regeln. Reihenfolge wie in der Quelle:
1. „Unentschieden: König gegen König" (`Player Has Number Of Entities` je Spieler == 1 → `Stop Game` + „Unentschieden.").
2. „Schach (Spieler 1)" (`Entity Is Under Attack` `white_king` → `Print` + `Next Player` + `Set Game State CHECK`).
3. „Check (Player 2)" (`Entity Is Under Attack` `black_king` → `Print` + `Next Player` + `Set Game State CHECK`).
4. „Schachmatt (Spieler 1)" (`white_king` unter Angriff + `Got No Protecting Entities` white_king + `Game State Is CHECK` → `Stop Game` + `Set Winner` player2).
5. „Checkmate (Player 2)" (analog für black_king → `Set Winner` player1).
6. „Patt (Spieler 1)" (`Player Has No Movable Entities` player1 + `Game State Is INGAME` → `Stop Game`).
7. „Stalemate (Player 2)" (`Player Has No Movable Entities` player2 + `Game State Is INGAME` → `Stop Game` + `Set Winner` player1).

Verwende als TS-Syntax-Muster die entsprechenden `game.addGameRuleAtom({...})` / `game.assembleGameRule({...})` / `game.connectGameRuleConsequences({...})`-Blöcke aus `chess.game.ts:72–305` (gleiche Methoden-Signaturen); übernimm aber die **Atom-/Regelnamen, Argumente und Meldungstexte der chessvariant-Quelle** (nicht die von Schach). Die `Entity Is Under Attack`- und `Got No Protecting Entities`-Atome referenzieren die Blueprint-IDs `white_king` / `black_king`.

- [ ] **Step 5: Test ausführen, grün bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/chessvariant.game.spec.ts'`
Expected: PASS (4 Tests).

- [ ] **Step 6: Commit**

```bash
git add projects/spoooky-app/src/app/games/chessvariant.game.ts projects/spoooky-app/src/app/games/chessvariant.game.spec.ts
git commit -m "feat(sp4b3): chessvariant factory (5×6, reuse CHESS_BLUEPRINT + lifted pawns)"
```

---

### Task 2: Registry-Eintrag + Memory-Asset

**Files:**
- Modify: `projects/spoooky-app/src/app/games/registry.ts`
- Create: `projects/spoooky-app/src/assets/chessvariant/agentmemory_1.json` (Kopie aus `src/games/chessvariant/agentmemory_1.json`)
- Test: `projects/spoooky-app/src/app/games/registry.spec.ts` (vorhanden; deckt neue Einträge automatisch ab — plus eine explizite Assertion)

**Interfaces:**
- Consumes: `createChessVariant` aus `./chessvariant.game` (Task 1).
- Produces: `GAMES`-Eintrag `{ id: 'chessvariant', ... }` — vom Picker/Service zur Laufzeit genutzt.

- [ ] **Step 1: Memory-Asset kopieren**

```bash
cp ../src/games/chessvariant/agentmemory_1.json projects/spoooky-app/src/assets/chessvariant/agentmemory_1.json
```

(Das Verzeichnis anlegen, falls nötig: `mkdir -p projects/spoooky-app/src/assets/chessvariant`.)

- [ ] **Step 2: Explizite Registry-Assertion ergänzen (schlägt fehl)**

In `projects/spoooky-app/src/app/games/registry.spec.ts` innerhalb `describe('game registry', ...)` einen Test hinzufügen:

```ts
  it('enthält die Schachvariante 5×6', () => {
    const cv = GAMES.find((g) => g.id === 'chessvariant');
    expect(cv).toBeTruthy();
    expect(cv!.columns).toBe(5);
    expect(cv!.rows).toBe(6);
    expect(cv!.name).toBe('Schachvariante 5×6');
  });
```

- [ ] **Step 3: Test ausführen, Fehlschlag bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/registry.spec.ts'`
Expected: FAIL (`chessvariant` nicht in `GAMES`).

- [ ] **Step 4: Import + GAMES-Eintrag ergänzen**

In `projects/spoooky-app/src/app/games/registry.ts`:

Import nach den anderen Factory-Imports:
```ts
import { createChessVariant } from './chessvariant.game';
```

Eintrag am Ende des `GAMES`-Arrays (nach `chess`):
```ts
  { id: 'chessvariant', name: 'Schachvariante 5×6', factory: createChessVariant, columns: 5, rows: 6, memory: mem('chessvariant') },
```

- [ ] **Step 5: Tests ausführen, grün bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/registry.spec.ts'`
Expected: PASS (inkl. der vorhandenen Iteration über alle `GAMES`: Factory baut 5×6, Memory-Namespacing `chessvariant.1`).

- [ ] **Step 6: Commit**

```bash
git add projects/spoooky-app/src/app/games/registry.ts projects/spoooky-app/src/app/games/registry.spec.ts projects/spoooky-app/src/assets/chessvariant/agentmemory_1.json
git commit -m "feat(sp4b3): registry entry + bundled memory for chessvariant"
```

---

### Task 3: Board — nicht-quadratische Bretter

**Files:**
- Modify: `projects/spoooky-app/src/app/board/board.ts`
- Modify: `projects/spoooky-app/src/app/board/board.html`
- Modify: `projects/spoooky-app/src/app/board/board.scss`
- Test: `projects/spoooky-app/src/app/board/board.spec.ts` (vorhanden)

**Interfaces:**
- Consumes: `GameEngineService.rows` (Signal, existiert seit SP4a, `game-engine.service.ts:34`) und `.columns`.
- Produces: `--rows`-CSS-Variable am `.board`-Element; `readonly rows` am `Board`-Component.

- [ ] **Step 1: Test für nicht-quadratisches Brett schreiben (schlägt fehl)**

In `projects/spoooky-app/src/app/board/board.spec.ts` einen neuen Block ans Dateiende anfügen:

```ts
describe('Board – nicht-quadratisches Brett (5×6)', () => {
  beforeEach(() => {
    setWorkerMode('sync');
    setSeed(42);
    try { localStorage.clear(); } catch { /* ignore */ }
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ bestAgentEnsemble: [], learnModule: { rewards: {}, gameStates: {} } }),
    })));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    try { localStorage.clear(); } catch { /* ignore */ }
  });

  it('setzt --cols und --rows und rechnet Klicks bei 5 Spalten korrekt um', async () => {
    await TestBed.configureTestingModule({ imports: [Board] }).compileComponents();
    const engine = TestBed.inject(GameEngineService);
    await engine.selectGame('chessvariant');
    const fixture = TestBed.createComponent(Board);
    await fixture.whenStable();
    const comp = fixture.componentInstance as any;
    expect(comp.columns()).toBe(5);
    expect(comp.rows()).toBe(6);
    expect(fixture.nativeElement.querySelectorAll('.cell').length).toBe(30);
    const boardEl = fixture.nativeElement.querySelector('.board') as HTMLElement;
    expect(boardEl.style.getPropertyValue('--cols').trim()).toBe('5');
    expect(boardEl.style.getPropertyValue('--rows').trim()).toBe('6');
    const spy = vi.spyOn(engine, 'cellClicked');
    comp.onCellClick(7); // Index 7 bei 5 Spalten => (2,1)
    expect(spy).toHaveBeenCalledWith(2, 1);
  });
});
```

- [ ] **Step 2: Test ausführen, Fehlschlag bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/board.spec.ts'`
Expected: FAIL (`comp.rows` undefined bzw. `--rows` leer). (Setzt Task 2 voraus, damit `'chessvariant'` registriert ist.)

- [ ] **Step 3: `rows`-Signal im Component bereitstellen**

In `projects/spoooky-app/src/app/board/board.ts` nach der `columns`-Zeile ergänzen:

```ts
  /** Zeilenzahl kommt von der Engine (für nicht-quadratische Bretter wie die Schachvariante 5×6). */
  readonly rows = this.engine.rows;
```

- [ ] **Step 4: `--rows` im Template binden**

In `projects/spoooky-app/src/app/board/board.html` das öffnende `.board`-Element um die `--rows`-Bindung erweitern:

```html
<div class="board" [class.thinking]="aiThinking()" [style.--cols]="columns()" [style.--rows]="rows()">
```

- [ ] **Step 5: `aspect-ratio` am Brett vom Seitenverhältnis abhängig machen**

In `projects/spoooky-app/src/app/board/board.scss` die Zeile `aspect-ratio: 1 / 1;` ersetzen durch:

```scss
  // Seitenverhältnis aus Spalten/Zeilen, damit Zellen auch bei nicht-quadratischen Brettern (5×6) quadratisch bleiben.
  // Quadratische Bretter: --cols == --rows => 1/1 (unverändert).
  aspect-ratio: var(--cols, 3) / var(--rows, 3);
```

- [ ] **Step 6: Tests ausführen, grün bestätigen (inkl. Regression)**

Run: `npx ng test spoooky-app --watch=false --include='**/board.spec.ts'`
Expected: PASS (neuer 5×6-Block **und** die bestehenden TicTacToe-/9×9-/Dame-Blöcke).

- [ ] **Step 7: Commit**

```bash
git add projects/spoooky-app/src/app/board/board.ts projects/spoooky-app/src/app/board/board.html projects/spoooky-app/src/app/board/board.scss projects/spoooky-app/src/app/board/board.spec.ts
git commit -m "feat(sp4b3): board supports non-square boards (square cells for 5×6)"
```

---

### Abschluss (nach allen Tasks)

- [ ] **Volle App-Testsuite grün:** `npx ng test spoooky-app --watch=false`
- [ ] **Prod-Build inkl. Worker-Chunk:** `npx ng build spoooky-app` (ai-worker-Chunk vorhanden).
- [ ] **Browser-Verifikation** (dev-Server :4200): „Schachvariante 5×6" wählen → unverzerrtes 5×6-Brett mit quadratischen Zellen, 20 Figuren; Figur wählen zeigt legale Ziele; Ziehen/Schlagen (geschlagene Figur verschwindet); Bauer wandelt bei Grundreihe automatisch zur Dame; Matt beendet das Spiel. Gegencheck: Schach/Dame/Gomoku/TicTacToe weiterhin unverzerrt. Hinweis zur schwachen MCTS-Spielstärke dokumentieren.
- [ ] **Ganz-Branch-Review** (superpowers:requesting-code-review), dann superpowers:finishing-a-development-branch.

## Self-Review (vom Plan-Autor)

- **Spec-Abdeckung:** Factory + reuse CHESS_BLUEPRINT + inline-Bauern (Task 1); Registry + Memory-Asset (Task 2); Board nicht-quadratisch (Task 3); Browser-Verifikation + andere Spiele unverändert (Abschluss). ✓
- **Keine Platzhalter:** Die zwei Bauern werden als verbatim-Lift mit exakten Quellzeilen (52–171 / 173–295) und genau einer Texturpfad-Änderung spezifiziert; die Regeln mit exakten Quellzeilen (337–560) und TS-Syntaxmuster aus `chess.game.ts`. Das ist bewusst ein Lift aus einer im Repo vorhandenen Datei (wie beim Blueprint-Lift), kein TBD.
- **Typ-/Namenskonsistenz:** `createChessVariant` einheitlich; `rows`/`columns`-Signale existieren; `mem('chessvariant')` erzeugt storageId `chessvariant.1` und asset `/assets/chessvariant/agentmemory_1.json` (vom vorhandenen registry.spec geprüft).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
