# Building a 5 × 6 chess variant with SpoookyJS

This is the English version of the [German tutorial](index.htm) for the
original JavaScript framework in `src/`. It follows the [chess variant
example](../games/chessvariant/game.js). The newer Angular project in
`angular/` has a different layout.

You will set up a board for two players, place ten pieces on each side,
and use the black pawn to explore how SpoookyJS describes moves, captures
and promotion. The final sections cover check, checkmate and stalemate.

## Download the framework and find the template

[Download the repository](https://github.com/janwieners/SpoookyJS/archive/master.zip)
and unpack it. Look in [`src/games/`](../games/) for the examples and
[`_template/`](../games/_template/) for a starting point for your own game.

![The framework folders, including the games directory](img/spoookyjs-folders.jpg)

## Prepare the chess variant

White starts at the bottom of the board and Black at the top. Each player
has a row of five pawns in front of a rook, a queen, a king, a knight and
a bishop.

![The starting position with two empty rows between the pawns](img/chessvariant-startconfig.jpg)

The original tutorial calls its copy of `_template` the `chessvariant`
folder. The repository already contains this [completed example](../games/chessvariant/).
Use a different name for your own copy so you can compare the two.

![Files and assets in the chess variant folder](img/spoookyjs-files-chessvariant.jpg)

- `assets/` contains the piece images and graphics for dice.
- `agentmemory_0.json` and `agentmemory_1.json` store information for the
  meta agents and their groups of agents.
- [`index.htm`](../games/chessvariant/index.htm) lays out the page and
  loads the scripts. In the example, the chess blueprints load before
  `game.js`.

The browser loads several files from the same origin. To try the bundled
example, start a local web server from the repository root with
`python -m http.server 8000 --bind 127.0.0.1 --directory dist`. Open
`http://127.0.0.1:8000/games/chessvariant/index.htm` in your browser.

## The main script, game.js

[`game.js`](../games/chessvariant/game.js) brings the players, board,
pieces and rules together. The snippets below are excerpts. The blueprint
sections show parts of object definitions, so read them alongside the
source files. Some names are in German because the engine matches goals,
atoms and consequences by their exact names.

## Initialise the game

Create the game, call `initialize` to set up its controllers, then give
the players a short description of the variant.

```js
// Create a new game.
var game = new Spoooky.Game;

// Create the controllers used by this game.
game.initialize("Chess variant");

// Describe the variant to the players.
game.setDescription("Play on a 5 × 6 board with fewer pieces. " +
    "Use the usual chess moves, except for castling.");
```

## Create players with game.createPlayer

Jan plays White. Scully is the computer opponent and plays Black.
`setPlayer` gives Jan the first move.

```js
// A human player
var player1 = game.createPlayer({
    name: "Jan",
    type: "HUMAN"
});

// A computer opponent
var player2 = game.createPlayer({
    name: "Scully",
    type: "ARTIFICIAL"
});

// White moves first.
game.setPlayer(player1);
```

## Set up the board

`setupGridWorld` takes the number of columns, the number of rows and
one CSS class for each square. The classes in
[`spoookystyle.css`](../css/spoookystyle.css) alternate across each row.

```js
// Use short names for the two square colours
// defined in css/spoookystyle.css.
var b = "gridCellBlack",
    w = "gridCellWhite";

// Five columns and six rows
game.setupGridWorld(5, 6, [
    w, b, w, b, w,
    b, w, b, w, b,
    w, b, w, b, w,
    b, w, b, w, b,
    w, b, w, b, w,
    b, w, b, w, b
]);
```

Pass the game to `AngularWrapper` to display the board with 100 × 100 pixel
squares.

```js
var SpoookyGame = new Spoooky.AngularWrapper({
    game : game,
    cellWidth : 100,
    cellHeight : 100 });
```

## Add the pieces

A blueprint describes a type of piece. Register the blueprints for each
player with `addBlueprint`, then connect the goals to their effects with
`connectConsequences`. The example below uses the shared chess blueprints.
The [completed game](../games/chessvariant/game.js) also shows how to
substitute pawn blueprints defined in the game itself.

```js
// Register the piece blueprints for both players.
var black_bishop = game.addBlueprint(player2,
        Spoooky.Blueprints.CHESS.entities.black_bishop),
    black_king = game.addBlueprint(player2,
        Spoooky.Blueprints.CHESS.entities.black_king),
    black_knight = game.addBlueprint(player2,
        Spoooky.Blueprints.CHESS.entities.black_knight),
    black_pawn = game.addBlueprint(player2,
        Spoooky.Blueprints.CHESS.entities.black_pawn),
    black_queen = game.addBlueprint(player2,
        Spoooky.Blueprints.CHESS.entities.black_queen),
    black_rook = game.addBlueprint(player2,
        Spoooky.Blueprints.CHESS.entities.black_rook),

    white_bishop = game.addBlueprint(player1,
        Spoooky.Blueprints.CHESS.entities.white_bishop),
    white_king = game.addBlueprint(player1,
        Spoooky.Blueprints.CHESS.entities.white_king),
    white_knight = game.addBlueprint(player1,
        Spoooky.Blueprints.CHESS.entities.white_knight),
    white_pawn = game.addBlueprint(player1,
        Spoooky.Blueprints.CHESS.entities.white_pawn),
    white_queen = game.addBlueprint(player1,
        Spoooky.Blueprints.CHESS.entities.white_queen),
    white_rook = game.addBlueprint(player1,
        Spoooky.Blueprints.CHESS.entities.white_rook);

// Connect each goal to the jobs that carry it out.
game.connectConsequences(Spoooky.Blueprints.CHESS.consequences.blackPlayer);
game.connectConsequences(Spoooky.Blueprints.CHESS.consequences.whitePlayer);
```

`addEntitiesToGameBoard` places the pieces in the same order as the squares
in the grid. Each zero leaves a square empty.

```js
// Place the pieces on the board.
game.addEntitiesToGameBoard([
    black_rook, black_queen, black_king, black_knight, black_bishop,
    black_pawn, black_pawn, black_pawn, black_pawn, black_pawn,
    0, 0, 0, 0, 0,
    0, 0, 0, 0, 0,
    white_pawn, white_pawn, white_pawn, white_pawn, white_pawn,
    white_rook, white_queen, white_king, white_knight, white_bishop
]);
```

## Read a piece blueprint

Find `black_pawn` in [`js/blueprints/chess.js`](../js/blueprints/chess.js).
The first fields identify the piece and select the image used to draw it.

```js
black_pawn : {

    typeID : "AA",
    entityType : "Black Pawn",
    associatedWithMetaAgent : null,
    representation : { type : "image",
        texture : "assets/black_pawn.png" },
```

The `moves` array describes ordinary moves. The black pawn moves one
square south if that square is empty. The move onto the last row has its
own goal because it also promotes the pawn.

```js
// Moves available to this piece
    moves : [{
        name : "Zug in Richtung des unteren Spielfeldrandes",
        type : "Default",
        direction : "south",
        frequency : 1,
        // The destination must be empty.
        // The last row is handled separately
        // because reaching it promotes the pawn.
        conditions : [
            { condition : "Is Empty",
                state : true },
            { condition : "Is Not The Last Row",
                state : true }]
    },
```

From its starting row, the pawn may move two squares south. Both the
destination and the square in between must be empty. The top row has
index zero, so Black's pawns start at `yPosition` 1.

```js
{
        name : "Startzug: Zwei Felder nach unten",
        type : "Default",
        direction : [ 0, +2 ],
        frequency : 1,
        conditions : [
            { condition : "Is Empty",
                state : true },

            // The pawn cannot jump over another piece.
            // Check the square immediately to the south.
            { condition : "Is Empty At",
                relativeCoordinate : [ 0, +1 ],
                state : true },
            { condition : "yPosition",
                value : 1, state : true }
        ]
    }],
```

Before accepting the move, the engine tries it on a virtual board.
The pawn may move only if the black king is safe in the resulting position.

```js
// Reject a move that would leave the black king
    // under attack.
    postMoveCheck : [{
        condition : "Entity Is Attackable After Move",
        state : false, entity : "Black King" }],
```

## Define the pawn's goals

A goal atom is a single test. For example, is there an opponent on the
square to the southeast? Can the pawn reach the last row? The following
atoms also check the position and move history of neighbouring pawns.

```js
// Define the individual conditions
    // that the goals will combine.
    goalAtoms : [{
        atomName : "Gegner auf suedoestlich angrenzendem Feld",
        atomFunction : "Is Opponent",
        atomArguments : "southeast"
    },{
        atomName : "Gegner auf suedwestlich angrenzendem Feld",
        atomFunction : "Is Opponent",
        atomArguments : "southwest"
    }, {
        atomName : "Leeres Feld Suedlich",
        atomFunction : "Is Empty Cell",
        atomArguments : "south"
    }, {
        atomName : "Figur steht auf einem Spielfeld in Zeile vier",
        atomFunction : "Current Y Position Is",
        atomArguments : 4
    },{
        atomName : "Weißer Bauer westlich",
        atomFunction : "Entity At Cell Is Of Type",
        atomArguments : [ -1, 0, "White Pawn" ]
    },{
        atomName : "Weißer Bauer oestlich",
        atomFunction : "Entity At Cell Is Of Type",
        atomArguments : [ +1, 0, "White Pawn" ]
    },{
        atomName : "Weißer Bauer westlich wurde nur einmal bewegt",
        atomFunction : "Entity At Cell Has Been Moved n Times",
        atomArguments : [ -1, 0, 1 ]
    },{
        atomName : "Weißer Bauer oestlich wurde nur einmal bewegt",
        atomFunction : "Entity At Cell Has Been Moved n Times",
        atomArguments : [ +1, 0, 1 ]
    },{
        atomName : "Weißer Bauer westlich wurde zuletzt bewegt",
        atomFunction : "Entity At Cell Has Been Moved In Last Game Round",
        atomArguments : [ -1, 0 ]
    },{
        atomName : "Weißer Bauer oestlich wurde zuletzt bewegt",
        atomFunction : "Entity At Cell Has Been Moved In Last Game Round",
        atomArguments : [ +1, 0 ]
    }, {
        atomName : "Spielfigur kann die unterste Reihe erreichen",
        atomFunction : "Entity Is Able To Reach A Specific Row",
        atomArguments : [ "last", "south" ]
    }],
```

Combine the atoms by name in `goals`. A diagonal capture needs an opponent
on the target square. The en passant examples in the chess blueprint
combine several tests about the neighbouring pawn. The final goal moves
the pawn south onto an empty square in the last row.

```js
// Combine the atoms into goals.
    goals : [{
        type     : "CAPTURE",
        name     : "Schlage Spielfigur auf Feld suedost",
        atoms    : ["Gegner auf suedoestlich angrenzendem Feld"],
        move     : "southeast"
    },{
        type     : "CAPTURE",
        name     : "Schlage Spielfigur auf Feld suedwest",
        atoms    : ["Gegner auf suedwestlich angrenzendem Feld"],
        move     : [ -1, +1 ]
    },{
        type     : "CAPTURE",
        name     : "Schlage Gegner en passant suedwestlich",
        atoms    : ["Figur steht auf einem Spielfeld in Zeile vier",
            "Weißer Bauer westlich",
            "Weißer Bauer westlich wurde nur einmal bewegt",
            "Weißer Bauer westlich wurde zuletzt bewegt"],
        move     : "southwest"
    },{
        type     : "CAPTURE",
        name     : "Schlage Gegner en passant suedoestlich",
        atoms    : ["Figur steht auf einem Spielfeld in Zeile vier",
            "Weißer Bauer oestlich",
            "Weißer Bauer oestlich wurde nur einmal bewegt",
            "Weißer Bauer oestlich wurde zuletzt bewegt"],
        move     : "southeast"
    }, {
        type     : "GOALMOVE",
        name     : "Erreiche die letzte Reihe des Spielbrettes",
        atoms    : ["Leeres Feld Suedlich",
            "Spielfigur kann die unterste Reihe erreichen"],
        move     : "south"
    }]
}
```

Each entry in `consequences` names a goal and lists the jobs to perform
when the piece reaches it. `connectConsequences` registers these entries
with the game. For promotion the jobs highlight the destination, move
the pawn and replace it with a black queen.

```js
black_pawn_reach_last_row_south : {
    goalName     : "Erreiche die letzte Reihe des Spielbrettes",
    entityType : "Black Pawn",
    consequences : [
        {
            jobName: "Markiere das Zielfeld",
            jobFunction: "Highlight Cell",
            jobArguments: [ 0, +1, "move_goal",
                "RELATIVE", "Black Pawn" ],
            execute: "immediately"
        }, {
            jobName: "Entferne gegnerischen Spielstein",
            jobFunction: "Move Entity Relative To",
            jobArguments: [ 0, +1, "Black Pawn", "captureMove" ]
        }, {
            jobName: "Transformiere Bauer in Koenigin",
            jobFunction: "Transform Entity",
            jobArguments: "Black Queen"
        }]
},
```

For a normal capture the opponent occupies the destination square.
For en passant the captured pawn is on the adjacent square in the same
row. Compare the offsets passed to `Capture Opponent At` and
`Move Entity Relative To` in these examples.

```js
black_pawn_capture_opponent_southwest : {
    goalName     : "Schlage Spielfigur auf Feld suedwest",
    entityType : "Black Pawn",
    consequences : [
        {
            jobName: "Markiere das Zielfeld",
            jobFunction: "Highlight Cell",
            jobArguments: [ -1, +1, "move_goal",
                "RELATIVE", "Black Pawn" ],
            execute: "immediately"
        },
        {
            jobName: "Entferne gegnerischen Spielstein",
            jobFunction: "Capture Opponent At",
            jobArguments: [ -1, +1, "RELATIVE",
                "Black Pawn" ]
        },
        {
            jobName: "Bewege Spielfigur",
            jobFunction: "Move Entity Relative To",
            jobArguments: [ -1, +1, "Black Pawn",
                "captureMove" ]
        }, {
            jobName: "Transformiere Spielfigur, wenn letzte Reihe erreicht",
            jobFunction: "Transform Entity If Row Reached",
            jobArguments: { row : "last",
                entityType : "Black Queen" }
        }]
},

black_pawn_capture_opponent_southwest_enpassant : {
    goalName     : "Schlage Gegner en passant suedwestlich",
    entityType : "Black Pawn",
    consequences : [
        {
            jobName: "Markiere das Zielfeld",
            jobFunction: "Highlight Cell",
            jobArguments: [ -1, +1, "move_goal",
                "RELATIVE", "Black Pawn" ],
            execute: "immediately"
        },
        {
            jobName: "Entferne gegnerischen Spielstein",
            jobFunction: "Capture Opponent At",
            jobArguments: [ -1, 0, "RELATIVE",
                "Black Pawn" ]
        },
        {
            jobName: "Bewege Spielfigur",
            jobFunction: "Move Entity Relative To",
            jobArguments: [ -1, +1, "Black Pawn",
                "captureMove" ]
        }]
},

black_pawn_capture_opponent_southeast : {
    goalName     : "Schlage Spielfigur auf Feld suedost",
    entityType : "Black Pawn",
    consequences : [
        {
            jobName: "Highlight Target Cell",
            jobFunction: "Highlight Cell",
            jobArguments: [ +1, +1, "move_goal", "RELATIVE", "Black Pawn" ],
            execute: "immediately"
        },
        {
            jobName: "Delete Opponent Entity",
            jobFunction: "Capture Opponent At",
            jobArguments: [ +1, +1, "RELATIVE", "Black Pawn" ]
        },
        {
            jobName: "Move Game Entity",
            jobFunction: "Move Entity Relative To",
            jobArguments: [ +1, +1, "Black Pawn", "captureMove" ]
        }, {
            jobName: "Transform Entity If It Has Reached The First Row",
            jobFunction: "Transform Entity If Row Reached",
            jobArguments: { row : "last", entityType : "Black Queen" }
        }]
},

black_pawn_capture_opponent_southeast_enpassant : {
    goalName     : "Schlage Gegner en passant suedoestlich",
    entityType : "Black Pawn",
    consequences : [
        {
            jobName: "Highlight Target Cell",
            jobFunction: "Highlight Cell",
            jobArguments: [ +1, +1, "move_goal", "RELATIVE", "White Pawn" ],
            execute: "immediately"
        },
        {
            jobName: "Delete Opponent Entity",
            jobFunction: "Capture Opponent At",
            jobArguments: [ +1, 0, "RELATIVE", "White Pawn" ]
        },
        {
            jobName: "Move Game Entity",
            jobFunction: "Move Entity Relative To",
            jobArguments: [ +1, +1, "White Pawn", "captureMove" ]
        }]
},
```

## Define game rules

Game rules use the same pattern of tests and consequences. For a draw
with only the two kings left, first use `addGameRuleAtom` to check the
number of pieces belonging to each player.

```js
// Game rules
// Draw when only the two kings remain
game.addGameRuleAtom({
    atomName : "Spieler 1 hat nur noch eine Spielfigur",
    atomFunction : "Player Has Number Of Entities",
    atomArguments : [ player1.getID(), 1 ]
});

game.addGameRuleAtom({
    atomName : "Spielerin 2 hat nur noch eine Spielfigur",
    atomFunction : "Player Has Number Of Entities",
    atomArguments : [ player2.getID(), 1 ]
});
```

Next, combine both tests into a rule with `assembleGameRule`.

```js
game.assembleGameRule({
    name     : "Unentschieden: König gegen König",
    atoms    : ["Spieler 1 hat nur noch eine Spielfigur",
        "Spielerin 2 hat nur noch eine Spielfigur"]
});
```

Finally, use `connectGameRuleConsequences` to stop play and announce the
draw when the rule matches.

```js
game.connectGameRuleConsequences({
    ruleName     : "Unentschieden: König gegen König",
    consequences : [{
        jobName: "Spiel anhalten",
        jobFunction: "Stop Game"
    }, {
        jobName: "Unentschieden-Nachricht ausgeben",
        jobFunction: "Print Game Process",
        jobArguments: "Draw."
    }]});
```

### Player 1 is in check

When White's king is under attack, the game prints a message, changes
the active player and sets the game state to `CHECK`.

```js
game.addGameRuleAtom({
    atomName : "König von Spieler 1 steht im Schach",
    atomFunction : "Entity Is Under Attack",
    atomArguments : white_king
});

game.assembleGameRule({
    name     : "Schach (Spieler 1)",
    atoms    : ["König von Spieler 1 steht im Schach"]
});

game.connectGameRuleConsequences({
    ruleName     : "Schach (Spieler 1)",
    consequences : [{
        jobName: "Ausgabe, dass der König von Spieler 1 im Schach steht",
        jobFunction: "Print Game Process",
        jobArguments: "Player 1 is in check."
    },{
        jobName: "Spielerwechsel",
        jobFunction: "Next Player"
    },{
        jobName: "Spielzustand auf CHECK setzen",
        jobFunction: "Set Game State",
        jobArguments: "CHECK"
    }]});
```

### Player 1 is checkmated

The next rule reuses the test for check. If the game is in the `CHECK`
state and no piece can protect the white king, the game stops and records
Player 2 as the winner.

```js
game.addGameRuleAtom({
    atomName : "Keine Spielfigur von Spieler 1 kann dem eigenen König helfen.",
    atomFunction : "Got No Protecting Entities",
    atomArguments : white_king
});

game.addGameRuleAtom({
    atomName : "Das Spiel ist im Zustand CHECK",
    atomFunction : "Game State Is",
    atomArguments : "CHECK"
});
game.assembleGameRule({
    name     : "Schachmatt (Spieler 1)",
    atoms    : ["König von Spieler 1 steht im Schach",
        "Keine Spielfigur von Spieler 1 kann dem eigenen König helfen.",
        "Das Spiel ist im Zustand CHECK"]
});
game.connectGameRuleConsequences({
    ruleName     : "Schachmatt (Spieler 1)",
    consequences : [{
        jobName: "Spiel beenden",
        jobFunction: "Stop Game"
    }, {
        jobName: "Ausgabe im Spielverlaufsdialog, dass Spieler 1 das Spiel verloren hat.",
        jobFunction: "Print Game Process",
        jobArguments: "Player 1 is checkmated."
    },{
        jobName: "Ausgabe im Spielverlaufsdialog, dass Spielerin 2 das Spiel gewonnen hat.",
        jobFunction: "Print Game Process",
        jobArguments: "Player 2 wins."
    },{
        jobName: "ID der Spielerin speichern, die das Spiel gewonnen hat.",
        jobFunction: "Set Winner",
        jobArguments: player2.getID()
    }]});
```

### Stalemate

If Player 1 has no legal move while the game is still in the `INGAME`
state, the game ends in a draw. Checking the state distinguishes this
case from checkmate.

```js
game.addGameRuleAtom({
    atomName : "Keine Spielfigur von Spieler 1 kann sich bewegen.",
    atomFunction : "Player Has No Movable Entities",
    atomArguments : player1.getID()
});

game.addGameRuleAtom({
    atomName : "Das Spiel ist im Zustand INGAME",
    atomFunction : "Game State Is",
    atomArguments : "INGAME"
});

game.assembleGameRule({
    name     : "Patt (Spieler 1)",
    atoms    : ["Keine Spielfigur von Spieler 1 kann sich bewegen.",
        "Das Spiel ist im Zustand INGAME"]
});

game.connectGameRuleConsequences({
    ruleName     : "Patt (Spieler 1)",
    consequences : [{
        jobName: "Spiel beenden",
        jobFunction: "Stop Game"
    }, {
        jobName: "Ausgabe im Spielverlaufsdialog, dass Spieler 1 " +
            "ueber keine gueltige Zugmoeglichkeit verfuegt.",
        jobFunction: "Print Game Process",
        jobArguments: "Stalemate. Player 1 has no legal moves."
    }]});
```
