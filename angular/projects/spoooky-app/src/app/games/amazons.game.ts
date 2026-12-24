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
