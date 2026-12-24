# SP4b4 — Amazonen (Amazons 10×10) Implementierungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Das Amazonenspiel (10×10, zweiteiliger Zug: Amazone ziehen → Pfeil schießen) als Registry-Spiel ergänzen, mit einem Statuszeilen-Hinweis für die Pfeil-Phase.

**Architecture:** Blueprint verbatim liften (`AMAZONS_BLUEPRINT`); Factory `createAmazons()` übersetzt `src/games/amazons/game.js` (minus AngularWrapper); Registry-Eintrag mit neuem Flag `movesThenPlaces`. Der zweiteilige Zug läuft bereits über die unangetastete Engine + das SP4b-`clickCell`/Highlight-UI. Einzige Core-Änderung: read-only Facade-Getter `getGameMode()`, den der Service für den Phasen-Hinweis nutzt.

**Tech Stack:** Angular 22 (standalone, signals, zoneless), Vitest/jsdom, Zwei-Projekt-Workspace (`spoooky-core` lib + `spoooky-app`).

## Global Constraints

- Engine (`spoooky-core/src/lib/engine/**`) wird **nicht** geändert. Die **einzige** Core-Änderung ist der read-only Getter `getGameMode()` in `facade.ts`.
- Keine Board-Änderung (10×10 ist quadratisch; SP4b3-`aspect-ratio` ⇒ 1/1).
- Verhaltenstreuer Lift: Blueprint, Spieler-Konfiguration und Siegregeln **verbatim** aus den Quellen. Quelle ist schon Mensch=Weiß=player1 „Jan" (beginnt) vs KI=Schwarz=player2 „Scully" — **keine Abweichung**.
- Der abschließende `Spoooky.AngularWrapper(...)`-Aufruf der Quelle entfällt; Factory gibt `new SpooookyGame(game)` zurück.
- Der Phasen-Hinweis darf **nur** für Amazons erscheinen (`movesThenPlaces`-Flag); reine PLACING-Spiele (TicTacToe/Gomoku) zeigen ihn nicht.
- Dateipfade relativ zu `/Users/sportello/Develop/SpoookyJS/angular/`. Nach jeder Core-Änderung `npx ng build spoooky-core` vor App-Tests. Einzelner App-Test: `npx ng test spoooky-app --watch=false --include='**/<name>.spec.ts'`.

---

### Task 1: Blueprint-Lift + Assets (`amazons.blueprint.ts`)

**Files:**
- Create: `projects/spoooky-app/src/app/games/blueprints/amazons.blueprint.ts`
- Create (copy): `projects/spoooky-app/src/assets/amazons/{white_queen,black_queen,white_block,black_block}.png`
- Create (copy): `projects/spoooky-app/src/assets/amazons/agentmemory_1.json`
- Test: `projects/spoooky-app/src/app/games/blueprints/amazons.blueprint.spec.ts`
- Reference (read-only): `src/js/blueprints/amazons.js`

**Interfaces:**
- Produces: `export const AMAZONS_BLUEPRINT` with `.entities.{white_queen,black_queen,white_arrow,black_arrow}` — consumed by Task 2.

- [ ] **Step 1: Assets kopieren**

```bash
mkdir -p projects/spoooky-app/src/assets/amazons
cp ../src/games/amazons/assets/white_queen.png ../src/games/amazons/assets/black_queen.png ../src/games/amazons/assets/white_block.png ../src/games/amazons/assets/black_block.png projects/spoooky-app/src/assets/amazons/
cp ../src/games/amazons/agentmemory_1.json projects/spoooky-app/src/assets/amazons/agentmemory_1.json
```

- [ ] **Step 2: Lift-Test schreiben (schlägt fehl)**

Create `projects/spoooky-app/src/app/games/blueprints/amazons.blueprint.spec.ts`:

```ts
import { AMAZONS_BLUEPRINT } from './amazons.blueprint';

describe('AMAZONS_BLUEPRINT', () => {
  it('exportiert die vier Entities', () => {
    const e = AMAZONS_BLUEPRINT.entities;
    expect(e.white_queen).toBeTruthy();
    expect(e.black_queen).toBeTruthy();
    expect(e.white_arrow).toBeTruthy();
    expect(e.black_arrow).toBeTruthy();
  });

  it('Damen schalten nach dem Zug in den PLACING-Modus (postMove)', () => {
    const move = AMAZONS_BLUEPRINT.entities.white_queen.moves[0];
    const jobs = move.postMove.map((j: any) => j.jobFunction);
    expect(jobs).toContain('Prevent Player Change');
    expect(jobs).toContain('Change Game Mode');
  });

  it('Pfeile sind Platzier-Entities (REACHABLE BY RECENTLY MOVED ENTITY)', () => {
    expect(AMAZONS_BLUEPRINT.entities.white_arrow.mode).toBe('PLACE');
    expect(AMAZONS_BLUEPRINT.entities.white_arrow.placeTo).toBe('REACHABLE BY RECENTLY MOVED ENTITY');
    expect(AMAZONS_BLUEPRINT.entities.black_arrow.mode).toBe('PLACE');
  });

  it('Texturen zeigen auf assets/amazons/', () => {
    expect(AMAZONS_BLUEPRINT.entities.white_queen.representation.texture).toBe('assets/amazons/white_queen.png');
    expect(AMAZONS_BLUEPRINT.entities.black_arrow.representation.texture).toBe('assets/amazons/black_block.png');
  });
});
```

- [ ] **Step 3: Test ausführen, Fehlschlag bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/amazons.blueprint.spec.ts'`
Expected: FAIL (Modul existiert nicht).

- [ ] **Step 4: Blueprint verbatim liften**

Kopiere `src/js/blueprints/amazons.js` → `projects/spoooky-app/src/app/games/blueprints/amazons.blueprint.ts` verbatim, mit genau diesen Edits (wie bei den früheren Lifts, z. B. `chess.blueprint.ts`):
1. Erste Zeile `// @ts-nocheck` einfügen.
2. Den Wrapper-Anfang `Spoooky.Blueprints = {\n\n    /**\n     * Blueprints for the game of amazons\n     */\n    AMAZONS : {` ersetzen durch `export const AMAZONS_BLUEPRINT = {`.
3. Die **eine** zusätzliche äußere schließende Klammer am Dateiende entfernen (die zu `Spoooky.Blueprints = {` gehörte), sodass `AMAZONS_BLUEPRINT` direkt das Objekt mit `entities: {...}` ist.
4. Die 4 Textur-Strings umschreiben: `assets/white_queen.png`→`assets/amazons/white_queen.png`, `assets/black_queen.png`→`assets/amazons/black_queen.png`, `assets/white_block.png`→`assets/amazons/white_block.png`, `assets/black_block.png`→`assets/amazons/black_block.png`.

Keine weitere Änderung am Inhalt (Züge, `postMove`-Jobs, `mode`/`placeTo` bleiben byte-identisch). Verifiziere danach mit `diff`, dass sich außer Wrapper + 4 Texturen nichts geändert hat.

- [ ] **Step 5: Test ausführen, grün bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/amazons.blueprint.spec.ts'`
Expected: PASS (4 Tests).

- [ ] **Step 6: Commit**

```bash
git add projects/spoooky-app/src/app/games/blueprints/amazons.blueprint.ts projects/spoooky-app/src/app/games/blueprints/amazons.blueprint.spec.ts projects/spoooky-app/src/assets/amazons/
git commit -m "feat(sp4b4): lift AMAZONS blueprint verbatim + assets"
```

---

### Task 2: Amazons-Factory (`amazons.game.ts`)

**Files:**
- Create: `projects/spoooky-app/src/app/games/amazons.game.ts`
- Test: `projects/spoooky-app/src/app/games/amazons.game.spec.ts`
- Reference (read-only): `src/games/amazons/game.js`, `projects/spoooky-app/src/app/games/chess.game.ts` (TS-Muster)

**Interfaces:**
- Consumes: `AMAZONS_BLUEPRINT` (Task 1); `Spoooky`, `SpooookyGame` aus `spoooky-core`.
- Produces: `export function createAmazons(): SpooookyGame` — consumed by Task 3.

- [ ] **Step 1: Factory-Test schreiben (schlägt fehl)**

Create `projects/spoooky-app/src/app/games/amazons.game.spec.ts`:

```ts
import { setWorkerMode, installEngineRuntime } from '../engine-runtime';
import { setActiveMemory, setMemoryEnabled, resetMemory } from '../agent-memory';
import { createAmazons } from './amazons.game';

describe('createAmazons', () => {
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

  it('baut ein 10×10-Brett, Mensch (Weiß) beginnt', () => {
    const g = createAmazons();
    expect(g.getColumns()).toBe(10);
    expect(g.getRows()).toBe(10);
    g.start();
    expect(g.getCurrentPlayerType()).toBe('HUMAN');
  });

  it('stellt 8 Amazonen auf (4 je Spieler) an den erwarteten Feldern', () => {
    const g: any = createAmazons();
    const grid = g.getGrid();
    const occupied = (x: number, y: number) => grid[y][x].contains?.length === 1;
    // Schwarz oben, Weiß unten
    for (const [x, y] of [[3, 0], [6, 0], [0, 3], [9, 3], [0, 6], [9, 6], [3, 9], [6, 9]] as const) {
      expect(occupied(x, y)).toBe(true);
    }
    let n = 0;
    for (const row of grid) { for (const c of row) { if (c.contains?.length) { n++; } } }
    expect(n).toBe(8);
  });
});
```

(Den MOVING-Modus prüft Task 4 über `getGameMode()`, sobald der Facade-Getter existiert — hier nicht, um keine Task-übergreifende Abhängigkeit einzubauen.)

- [ ] **Step 2: Test ausführen, Fehlschlag bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/amazons.game.spec.ts'`
Expected: FAIL (`createAmazons` / Modul existiert nicht).

- [ ] **Step 3: Factory anlegen**

Create `projects/spoooky-app/src/app/games/amazons.game.ts`:

```ts
import { Spoooky, SpooookyGame } from 'spoooky-core';
import { AMAZONS_BLUEPRINT } from './blueprints/amazons.blueprint';

/** Amazonen (Amazons) 10×10. Mensch (Weiß) beginnt gegen die KI (Schwarz). Zweiteiliger Zug:
 *  Amazone ziehen (wie Dame) → giftigen Pfeil schießen (engine-seitig: postMove→PLACING). */
export function createAmazons(): SpooookyGame {
  const game: any = new Spoooky.Game();
  game.initialize('Amazonen 10×10');
  game.setGameMode('MOVING');

  // Spieler verbatim aus game.js: Mensch = Weiß = player1 (beginnt), KI = Schwarz = player2.
  const player1 = game.createPlayer({ name: 'Jan', type: 'HUMAN' });
  const player2 = game.createPlayer({ name: 'Scully', type: 'ARTIFICIAL' });

  const black = 'gridCellBlack', white = 'gridCellWhite';
  game.setupGridWorld(10, 10, [
    white, black, white, black, white, black, white, black, white, black,
    black, white, black, white, black, white, black, white, black, white,
    white, black, white, black, white, black, white, black, white, black,
    black, white, black, white, black, white, black, white, black, white,
    white, black, white, black, white, black, white, black, white, black,
    black, white, black, white, black, white, black, white, black, white,
    white, black, white, black, white, black, white, black, white, black,
    black, white, black, white, black, white, black, white, black, white,
    white, black, white, black, white, black, white, black, white, black,
    black, white, black, white, black, white, black, white, black, white,
  ]);

  // Blueprints: Damen beweglich, Pfeile platzierbar (je dem eigenen Spieler).
  const black_queen = game.addBlueprint(player2, AMAZONS_BLUEPRINT.entities.black_queen),
    white_queen = game.addBlueprint(player1, AMAZONS_BLUEPRINT.entities.white_queen),
    white_arrow = game.addBlueprint(player1, AMAZONS_BLUEPRINT.entities.white_arrow),
    black_arrow = game.addBlueprint(player2, AMAZONS_BLUEPRINT.entities.black_arrow);

  // Aufstellung (game.js:61–72): je 4 Amazonen.
  game.addEntitiesToGameBoard([
    0, 0, 0, black_queen, 0, 0, black_queen, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    black_queen, 0, 0, 0, 0, 0, 0, 0, 0, black_queen,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    white_queen, 0, 0, 0, 0, 0, 0, 0, 0, white_queen,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, white_queen, 0, 0, white_queen, 0, 0, 0,
  ]);

  // Pfeil-Blueprints referenzieren, damit sie Teil des Spiels sind (werden beim Schießen platziert).
  void white_arrow; void black_arrow;

  game.setPlayer(player1);

  // Siegregel: Spieler 1 gewinnt, wenn Spieler 2 nicht mehr ziehen kann.
  game.addGameRuleAtom({
    atomName: 'No entity of player 2 can move',
    atomFunction: 'Player Has No Movable Entities',
    atomArguments: player2.getID(),
  });
  game.assembleGameRule({
    name: 'Player 1 wins the game',
    atoms: ['No entity of player 2 can move'],
  });
  game.connectGameRuleConsequences({
    ruleName: 'Player 1 wins the game',
    consequences: [{
      jobName: 'Stop the Game', jobFunction: 'Stop Game',
    }, {
      jobName: 'Output winning message', jobFunction: 'Print Game Process', jobArguments: 'Spieler 1 gewinnt das Spiel!',
    }, {
      jobName: 'Set the Winner of the Game', jobFunction: 'Set Winner', jobArguments: player1.getID(),
    }],
  });

  // Siegregel: Spieler 2 gewinnt, wenn Spieler 1 nicht mehr ziehen kann.
  game.addGameRuleAtom({
    atomName: 'No entity of player 1 can move',
    atomFunction: 'Player Has No Movable Entities',
    atomArguments: player1.getID(),
  });
  game.assembleGameRule({
    name: 'Player 2 wins the game',
    atoms: ['No entity of player 1 can move'],
  });
  game.connectGameRuleConsequences({
    ruleName: 'Player 2 wins the game',
    consequences: [{
      jobName: 'Stop the Game', jobFunction: 'Stop Game',
    }, {
      jobName: 'Output winning message', jobFunction: 'Print Game Process', jobArguments: 'Spieler 2 gewinnt das Spiel!',
    }, {
      jobName: 'Set the Winner of the Game', jobFunction: 'Set Winner', jobArguments: player2.getID(),
    }],
  });

  return new SpooookyGame(game);
}
```

- [ ] **Step 4: Test ausführen, grün bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/amazons.game.spec.ts'`
Expected: PASS (2 Tests: Brettgröße/Start + Aufstellung).

- [ ] **Step 5: Commit**

```bash
git add projects/spoooky-app/src/app/games/amazons.game.ts projects/spoooky-app/src/app/games/amazons.game.spec.ts
git commit -m "feat(sp4b4): amazons factory (10×10, human=White vs AI=Black)"
```

---

### Task 3: Registry-Eintrag + `movesThenPlaces`-Flag

**Files:**
- Modify: `projects/spoooky-app/src/app/games/registry.ts`
- Test: `projects/spoooky-app/src/app/games/registry.spec.ts`

**Interfaces:**
- Consumes: `createAmazons` (Task 2).
- Produces: `GameDescriptor.movesThenPlaces?: boolean`; `GAMES`-Eintrag `{ id: 'amazons', ... movesThenPlaces: true }` — genutzt vom Service (Task 4) + Picker.

- [ ] **Step 1: Registry-Test ergänzen (schlägt fehl)**

In `projects/spoooky-app/src/app/games/registry.spec.ts` innerhalb `describe('game registry', ...)`:

```ts
  it('enthält Amazonen 10×10 mit movesThenPlaces-Flag', () => {
    const a = GAMES.find((g) => g.id === 'amazons');
    expect(a).toBeTruthy();
    expect(a!.columns).toBe(10);
    expect(a!.rows).toBe(10);
    expect(a!.name).toBe('Amazonen 10×10');
    expect(a!.movesThenPlaces).toBe(true);
  });

  it('reine PLACING-/Zug-Spiele setzen movesThenPlaces nicht', () => {
    for (const id of ['tictactoe', 'gomoku9x9', 'checkers', 'chess']) {
      expect(GAMES.find((g) => g.id === id)!.movesThenPlaces).toBeFalsy();
    }
  });
```

- [ ] **Step 2: Test ausführen, Fehlschlag bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/registry.spec.ts'`
Expected: FAIL (`amazons` fehlt / `movesThenPlaces` unbekannt).

- [ ] **Step 3: Interface + Import + Eintrag ergänzen**

In `projects/spoooky-app/src/app/games/registry.ts`:

`GameDescriptor` um das Flag erweitern:
```ts
export interface GameDescriptor {
  id: string; name: string; factory: () => SpooookyGame; columns: number; rows: number; memory?: MemoryTarget;
  /** true, wenn ein Zug zweiteilig ist (ziehen, dann platzieren — z. B. Amazonen: Pfeil schießen). */
  movesThenPlaces?: boolean;
}
```

Import nach den anderen Factory-Imports:
```ts
import { createAmazons } from './amazons.game';
```

Eintrag am Ende des `GAMES`-Arrays (nach `chessvariant`):
```ts
  { id: 'amazons', name: 'Amazonen 10×10', factory: createAmazons, columns: 10, rows: 10, memory: mem('amazons'), movesThenPlaces: true },
```

- [ ] **Step 4: Tests ausführen, grün bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/registry.spec.ts'`
Expected: PASS (inkl. der vorhandenen All-GAMES-Iteration: Factory baut 10×10, Memory `amazons.1`).

- [ ] **Step 5: Commit**

```bash
git add projects/spoooky-app/src/app/games/registry.ts projects/spoooky-app/src/app/games/registry.spec.ts
git commit -m "feat(sp4b4): registry entry + movesThenPlaces flag for amazons"
```

---

### Task 4: Phasen-Hinweis (`facade.ts` + `game-engine.service.ts`)

**Files:**
- Modify: `projects/spoooky-core/src/lib/facade.ts` (einzige Core-Änderung)
- Modify: `projects/spoooky-app/src/app/game-engine.service.ts`
- Test: `projects/spoooky-app/src/app/game-engine.service.spec.ts` (vorhanden; sonst neue Datei — siehe Step 2)

**Interfaces:**
- Consumes: `movesThenPlaces` (Task 3), `createAmazons` (Task 2); `this.active` (Descriptor), `this.game` (SpooookyGame).
- Produces: `SpooookyGame.getGameMode(): string`; Status „Amazone gezogen — jetzt Pfeil schießen." in der Pfeil-Phase.

- [ ] **Step 1: Facade-Getter hinzufügen + core bauen**

In `projects/spoooky-core/src/lib/facade.ts` nach `getCurrentPlayerType()`:
```ts
  /** Aktueller Spielmodus der Engine ("MOVING" / "PLACING" …) — read-only, für den Pfeil-Phasen-Hinweis. */
  getGameMode(): string { return this.raw.models.gameMode; }
```

Dann core bauen (Pflicht vor App-Tests):
```bash
npx ng build spoooky-core
```

- [ ] **Step 2: Service-Status-Test schreiben (schlägt fehl)**

Prüfe, ob `projects/spoooky-app/src/app/game-engine.service.spec.ts` existiert. Falls ja, Block anfügen; falls nicht, Datei mit diesem Inhalt anlegen:

```ts
import { TestBed } from '@angular/core/testing';
import { setSeed } from 'spoooky-core';
import { setWorkerMode } from './engine-runtime';
import { setMemoryEnabled, setActiveMemory, resetMemory } from './agent-memory';
import { GameEngineService } from './game-engine.service';
import { createAmazons } from './games/amazons.game';

describe('Facade.getGameMode', () => {
  beforeEach(() => { setWorkerMode('sync'); });
  it('liefert den aktuellen Spielmodus (MOVING frisch nach createAmazons)', () => {
    expect(createAmazons().getGameMode()).toBe('MOVING');
  });
});

describe('GameEngineService – Amazonen Phasen-Hinweis', () => {
  beforeEach(() => {
    setWorkerMode('sync');
    setSeed(42);
    try { localStorage.clear(); } catch { /* ignore */ }
    resetMemory(); setActiveMemory(null); setMemoryEnabled(false);
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true, json: async () => ({ bestAgentEnsemble: [], learnModule: { rewards: {}, gameStates: {} } }),
    })));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    try { localStorage.clear(); } catch { /* ignore */ }
    resetMemory(); setActiveMemory(null); setMemoryEnabled(false);
  });

  it('zeigt nach einem Amazonen-Zug den Pfeil-Phasen-Hinweis', async () => {
    const svc = TestBed.inject(GameEngineService);
    await svc.selectGame('amazons');
    expect(svc.statusText()).toBe('Du bist am Zug.');
    svc.cellClicked(0, 6); // weiße Amazone wählen
    svc.cellClicked(0, 5); // nach Norden ziehen -> PLACING
    expect(svc.currentPlayerType()).toBe('HUMAN');
    expect(svc.statusText()).toBe('Amazone gezogen — jetzt Pfeil schießen.');
  });

  it('zeigt den Hinweis NICHT bei TicTacToe (reines PLACING-Spiel)', async () => {
    const svc = TestBed.inject(GameEngineService);
    await svc.selectGame('tictactoe');
    svc.cellClicked(0, 0);
    expect(svc.statusText()).not.toBe('Amazone gezogen — jetzt Pfeil schießen.');
  });
});
```

- [ ] **Step 3: Test ausführen, Fehlschlag bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/game-engine.service.spec.ts'`
Expected: FAIL (Status bleibt „Du bist am Zug." statt des Hinweises).

- [ ] **Step 4: Service-Status-Logik erweitern**

In `projects/spoooky-app/src/app/game-engine.service.ts` die Methode `refreshStatus()` ersetzen durch:

```ts
  private refreshStatus(): void {
    if (this.gameState() === 'END') { this.statusText.set('Spiel beendet.'); return; }
    if (this.currentPlayerType() === 'ARTIFICIAL') { this.statusText.set('KI denkt …'); return; }
    // Zweiteiliger Zug (Amazonen): nach dem Ziehen ist die Engine im PLACING-Modus → Pfeil schießen.
    if (this.active.movesThenPlaces && this.game?.getGameMode() === 'PLACING') {
      this.statusText.set('Amazone gezogen — jetzt Pfeil schießen.');
      return;
    }
    this.statusText.set('Du bist am Zug.');
  }
```

- [ ] **Step 5: Test ausführen, grün bestätigen**

Run: `npx ng test spoooky-app --watch=false --include='**/game-engine.service.spec.ts'`
Expected: PASS (beide Tests). Außerdem `amazons.game.spec.ts` erneut laufen lassen — der `getGameMode()`-MOVING-Test ist jetzt grün:
`npx ng test spoooky-app --watch=false --include='**/amazons.game.spec.ts'`

- [ ] **Step 6: Commit**

```bash
git add projects/spoooky-core/src/lib/facade.ts projects/spoooky-app/src/app/game-engine.service.ts projects/spoooky-app/src/app/game-engine.service.spec.ts
git commit -m "feat(sp4b4): arrow-phase status hint (facade getGameMode + service)"
```

---

### Abschluss (nach allen Tasks)

- [ ] **core bauen + volle App-Suite:** `npx ng build spoooky-core && npx ng test spoooky-app --watch=false`
- [ ] **Prod-Build inkl. Worker-Chunk:** `npx ng build spoooky-app`
- [ ] **Browser-Verifikation** (dev-Server): „Amazonen 10×10" wählen → 10×10 kariert, 8 Amazonen; Amazone klicken zeigt Damenzug-Ziele; Zielfeld klicken → Amazone zieht, Pfeilfelder leuchten auf, Status „… jetzt Pfeil schießen."; Pfeilfeld klicken → Pfeil blockiert das Feld, Übergabe an KI; **KI spielt ihre zweiteilige Runde** (Damenzug + Pfeil); ein erzwungenes Spielende (Zugunfähigkeit) wird erkannt. Gegencheck: andere Spiele unverändert (kein Pfeil-Hinweis, keine Verzerrung). Hinweis zur schwachen MCTS-Spielstärke dokumentieren.
- [ ] **Ganz-Branch-Review** (superpowers:requesting-code-review, opus), dann superpowers:finishing-a-development-branch.

## Self-Review (vom Plan-Autor)

- **Spec-Abdeckung:** Blueprint-Lift + Assets (Task 1); Factory (Task 2); Registry + Flag (Task 3); Facade-Getter + Phasen-Hinweis (Task 4); Browser-Verifikation des zweiteiligen Zugs + andere Spiele unverändert (Abschluss). ✓
- **Keine Platzhalter:** Blueprint-Lift mit exakten Wrapper-/Textur-Edits (wie frühere Lifts); Factory-Code vollständig inline; Registry-/Service-/Facade-Edits als exakter Code. ✓
- **Typ-/Namenskonsistenz:** `createAmazons`, `AMAZONS_BLUEPRINT`, `getGameMode()`, `movesThenPlaces` durchgängig; Statustext „Amazone gezogen — jetzt Pfeil schießen." identisch in Service-Code und Test. ✓
- **Keine Task-übergreifenden Test-Abhängigkeiten:** Task 2 testet nur das, was die Factory allein liefert (Brett/Start/Aufstellung); der `getGameMode()`-Check sitzt in Task 4, wo der Facade-Getter existiert und `spoooky-core` neu gebaut ist. Jede Task wird innerhalb ihres eigenen TDD-Zyklus grün.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
