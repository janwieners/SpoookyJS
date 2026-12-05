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
