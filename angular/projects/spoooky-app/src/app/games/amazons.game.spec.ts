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
