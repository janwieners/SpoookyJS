import { SpooookyGame } from 'spoooky-core';
import { createTicTacToe } from './tictactoe.game';
import { createGomoku9x9, createGomoku15x15 } from './gomoku.game';
import { createCheckers } from './checkers.game';
import { createChess } from './chess.game';
import { createChessVariant } from './chessvariant.game';
import { createAmazons } from './amazons.game';

/** Ziel der Agentenerinnerung eines Spiels. key = Engine-Cache-Key (immer agentmemory_1.json);
 *  storageId = pro Spiel genamespaceter localStorage-Teil; asset = Fetch-URL des mitgelieferten Assets. */
export interface MemoryTarget { id: string; storageId: string; key: string; asset: string }

export interface GameDescriptor {
  id: string; name: string; factory: () => SpooookyGame; columns: number; rows: number; memory?: MemoryTarget;
  /** true, wenn ein Zug zweiteilig ist (ziehen, dann platzieren — z. B. Amazonen: Pfeil schießen). */
  movesThenPlaces?: boolean;
}

const mem = (gameId: string): MemoryTarget => ({
  id: '1', storageId: `${gameId}.1`, key: 'agentmemory_1.json', asset: `/assets/${gameId}/agentmemory_1.json`,
});

export const GAMES: GameDescriptor[] = [
  { id: 'tictactoe', name: 'Tic Tac Toe', factory: createTicTacToe, columns: 3, rows: 3, memory: mem('tictactoe') },
  { id: 'gomoku9x9', name: 'Gomoku 9×9', factory: createGomoku9x9, columns: 9, rows: 9, memory: mem('gomoku9x9') },
  { id: 'gomoku15x15', name: 'Gomoku 15×15', factory: createGomoku15x15, columns: 15, rows: 15, memory: mem('gomoku15x15') },
  { id: 'checkers', name: 'Dame', factory: createCheckers, columns: 8, rows: 8, memory: mem('checkers') },
  { id: 'chess', name: 'Schach', factory: createChess, columns: 8, rows: 8, memory: mem('chess') },
  { id: 'chessvariant', name: 'Schachvariante 5×6', factory: createChessVariant, columns: 5, rows: 6, memory: mem('chessvariant') },
  { id: 'amazons', name: 'Amazonen 10×10', factory: createAmazons, columns: 10, rows: 10, memory: mem('amazons'), movesThenPlaces: true },
];

export const DEFAULT_GAME_ID = 'tictactoe';

export function gameById(id: string): GameDescriptor {
  return GAMES.find((g) => g.id === id) ?? GAMES.find((g) => g.id === DEFAULT_GAME_ID)!;
}
