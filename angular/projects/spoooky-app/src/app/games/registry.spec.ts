import { setWorkerMode, installEngineRuntime } from '../engine-runtime';
import { setMemoryEnabled, setActiveMemory, resetMemory } from '../agent-memory';
import { GAMES, DEFAULT_GAME_ID, gameById } from './registry';

describe('game registry', () => {
  beforeEach(() => {
    setWorkerMode('sync');
    installEngineRuntime();
    // Kein geleaktes Memory aus anderen Specs (sonst liest die Engine fremde Erinnerungsdaten).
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

  it('hat eindeutige IDs und einen gültigen Default', () => {
    const ids = GAMES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(DEFAULT_GAME_ID);
  });

  it('jeder Descriptor baut ein Spiel mit passender Brettgröße', () => {
    for (const g of GAMES) {
      const game = g.factory();
      expect(game.getColumns()).toBe(g.columns);
      expect(game.getRows()).toBe(g.rows);
    }
  });

  it('enthält die Schachvariante 5×6', () => {
    const cv = GAMES.find((g) => g.id === 'chessvariant');
    expect(cv).toBeTruthy();
    expect(cv!.columns).toBe(5);
    expect(cv!.rows).toBe(6);
    expect(cv!.name).toBe('Schachvariante 5×6');
  });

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

  it('gameById liefert den Eintrag, sonst den Default', () => {
    expect(gameById('gomoku9x9').id).toBe('gomoku9x9');
    expect(gameById('does-not-exist').id).toBe(DEFAULT_GAME_ID);
  });

  it('jedes Memory-Ziel ist pro Spiel genamespaced', () => {
    for (const g of GAMES) {
      if (g.memory) {
        expect(g.memory.storageId).toBe(`${g.id}.${g.memory.id}`);
        expect(g.memory.key).toBe('agentmemory_1.json');
        expect(g.memory.asset).toBe(`/assets/${g.id}/agentmemory_1.json`);
      }
    }
  });
});
