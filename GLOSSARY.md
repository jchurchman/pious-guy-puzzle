# Pious Guy Puzzle

A real-time, tile-based puzzle game whose rules are a homage to the Chip's Challenge genre, wearing an original skin: a guy who has had a rough life, seeking answers and enlightenment. The theme is universal, echoing how hard life feels these days without pointing to any specific religion.

## Language

### The world

**Level**:
One hand-authored puzzle: a grid of Tiles with a starting position for the Guy, completed by reaching the Exit.
_Avoid_: Puzzle, stage, map, board

**Level Sequence**:
The fixed order in which Levels are played, each building on the rules introduced by the ones before it.
_Avoid_: Campaign, world, chapter

**Level Code**:
A four-letter code belonging to a Level. Completing a Level shows the next Level's code, and entering a code starts that Level from its beginning.
_Avoid_: Password, save code

**Viewport**:
The square of Tiles centered on the Guy that the Player sees clearly: 7×7 by default.
_Avoid_: Camera, screen, view

**Fog**:
The dimmed ring of Tiles drawn around the Viewport (out to 11×11). It shows the ground, such as Walls and Water, but hides everything else, which looks like Stone Floor.
_Avoid_: Darkness, shroud

**Tile**:
A single square of a Level's grid, holding exactly one kind of terrain or object. A Dirt Block may sit on top of a Tile holding an object, hiding the object until the block is pushed off.
_Avoid_: Cell, square

### Timing

**Tick**:
One fixed step of game time. Everything in a Level advances on Ticks, whether or not the Player is pressing a key.
_Avoid_: Frame, turn, step

**Timer Mode**:
A Player setting that chooses how time works in every Level: **Casual** (elapsed time counts up, no limit) or **Countdown** (each Level's Time Limit counts down).
_Avoid_: Difficulty, game mode

**Time Limit**:
The amount of time a Level allows in Countdown mode: 999 seconds unless the Level sets its own. Running out of it is a Death.
_Avoid_: Par, deadline

**Started**:
A Level becomes Started on the first Tick with a movement input, whether or not the Guy actually moves (a blocked move counts). Before then the Level is frozen and no time passes; once Started, the Timer Mode is locked until the Level ends or restarts.
_Avoid_: Begun, running, active

**Best Time**:
The best completion of a Level the Player has achieved in each Timer Mode: the fastest elapsed time in Casual, the most time remaining in Countdown. Best Times are kept in the browser; the Player can clear them all from the settings panel.
_Avoid_: High score, record

### People

**Guy**:
The character the Player controls: the "pious guy".
_Avoid_: Avatar, Priest, Seeker, hero, Chip

**Player**:
The person playing the game, as distinct from the Guy they control.
_Avoid_: User, gamer

### Terrain and objects

**Key**:
A colored object the Guy picks up and spends to open a Door of the same color. Each color has its own symbol, shown on its Keys and its Doors. This is a rule name; the skin may show it as something else.

**Door**:
A colored Tile that blocks the Guy until he opens it with a matching Key, leaving Stone Floor behind. This is a rule name; the skin may show it as something else.
_Avoid_: Lock, gate

**Stone Floor**:
Plain ground the Guy walks on freely. Picking up an object, opening a Door or the Gate, or stepping on Dirt Floor leaves Stone Floor behind.
_Avoid_: Floor, ground

**Dirt Block**:
A block the Guy pushes one Tile by walking into it, moving into the Tile it left. It may be pushed onto Stone Floor, or onto Stone Floor holding an object, which it hides until pushed off again. Walls, Fractured Walls, another Dirt Block, Doors, the Gate, the Exit, Dirt Floor, Gravel, Ice, Ice Corners, Conveyors and the Level's edge stop it; a stopped push is a blocked move. Pushed into Water, it sinks and fills the Water; pushed into Lava, it burns up; pushed into the Void, it is gone and the Void stays.
_Avoid_: Box, crate, boulder

**Dirt Floor**:
Soft ground the Guy walks on, which turns to Stone Floor the moment he enters it. It stops a pushed Dirt Block. Water filled by a Dirt Block becomes Dirt Floor.
_Avoid_: Mud, soil

**Gravel**:
Loose ground the Guy walks on normally and that never changes, but which stops a pushed Dirt Block. A Sledgehammer turns Fractured Walls into Gravel.
_Avoid_: Rubble, stones

**Fractured Wall**:
A cracked wall that blocks the Guy and Dirt Blocks like any wall, until a Sledgehammer turns it to Gravel.
_Avoid_: Cracked wall, breakable wall, rubble

**Ice**:
Ground that makes the Guy slide the way he entered it, one Tile every 2 Ticks, until he reaches the first Tile that is not Ice. The Player can't steer or stop him. Anything that would block a walking move sends him sliding back the way he came. Ice Gear lets him walk on it at his usual pace.

**Ice Corner**:
Ice with two sides braced with stone, one of four turns. It turns a slide 90 degrees, out of its other open side; if that way is blocked, the Guy goes back the way he came. The braced sides block like a wall, from outside and from inside.

**Conveyor**:
Ground that carries the Guy its own way, one Tile every 2 Ticks. He can step off it sideways but can't walk against it, and stays on it while the way ahead is blocked. Conveyor Gear lets him walk on it at his usual pace.

**Hazard**:
A kind of Tile that is deadly or impassable unless the Guy carries the matching Gear. Water, Lava and the Void are Hazards. No Gear makes the Void safe.
_Avoid_: Trap, obstacle

**Water**:
A Hazard that drowns the Guy if he enters it without Water Gear. A Dirt Block pushed into it sinks and fills it, leaving Dirt Floor.

**Lava**:
A Hazard that kills the Guy if he enters it without Lava Gear. A Dirt Block pushed into it burns up, and the Lava stays Lava.

**Void**:
A Hazard that no Gear makes safe: entering it is a Death. A Dirt Block pushed into it is gone, and the Void stays.
_Avoid_: Pit, hole, chasm

**Gear**:
An object the Guy picks up that lets him walk on one kind of ground for the rest of the Level: it makes a Hazard safe, stops him sliding on Ice, or stops a Conveyor carrying him. This is a rule name; the skin may show it as something else.
_Avoid_: Boots, shoes, equipment, power-up

**Water Gear**:
The Gear that lets the Guy cross Water.
_Avoid_: Flippers, boat

**Lava Gear**:
The Gear that lets the Guy cross Lava.
_Avoid_: Fire boots, hovercraft

**Ice Gear**:
The Gear that lets the Guy walk on Ice without sliding.
_Avoid_: Skates

**Conveyor Gear**:
The Gear that stops Conveyors carrying the Guy.

**Tool**:
An object the Guy picks up, selects with the Use key and then aims with a direction, using up one each time (unlike Gear, which works by itself for the rest of the Level). While a Tool is selected, a direction aims it that way instead of moving the Guy. Aiming at something it can't affect spends nothing and leaves it selected. After a use no Tool is selected, and the direction that used it does not move him, or aim another Tool, until it is released or a different one is pressed. Using a Tool costs no move.
_Avoid_: Item, power-up, weapon

**Sledgehammer**:
A Tool. Each one turns the one Fractured Wall it is aimed at, up, down, left or right of the Guy, into Gravel. Picking one up leaves Stone Floor behind.
_Avoid_: Dynamite, hammer, mallet

**Grappling Hook**:
A Tool. It flies the way it is aimed until something stops it, however far: a Wall, Fractured Wall, Door, the Gate, the Exit, a Dirt Block, a braced side of an Ice Corner or the Level's edge. It then pulls the Guy to the Tile beside what stopped it, one Tile every Tick, and the Player can't interrupt it. He collects nothing and no Hazard harms him on the way; the Tile he lands on acts as if he had stepped on it. If he is already beside what would stop it, nothing is spent. Picking one up leaves Stone Floor behind.
_Avoid_: Hookshot, rope

**Use key**:
The key (E) the Player presses to select a Tool; the side panel's Use button does the same. Each press moves to the next kind carried, then back to none; nothing else cancels a selection. Selecting costs no time, and with none carried it does nothing. It does not Start a Level.
_Avoid_: Action key, fire button

**Collectible**:
An object scattered through a Level; the Guy must collect every one before the Gate will open. This is a rule name; the skin may show it as something else.
_Avoid_: Chip, item, pickup

**Gate**:
A Tile that blocks the way to the Exit until every Collectible in the Level has been collected.
_Avoid_: Socket, Door, lock

**Exit**:
The Tile that completes the Level when the Guy steps onto it.
_Avoid_: Goal, finish, portal

**Hint Tile**:
A Tile that shows a short authored message while the Guy stands on it, used to teach a rule.
_Avoid_: Sign, tip, clue

**Inventory**:
The Keys (with counts), Gear and Tools (with counts) the Guy is carrying in the current Level.
_Avoid_: Items, bag

**Death**:
The Guy's failure in a Level (drowning in Water, burning in Lava, falling into the Void, or running out of Time Limit). The game holds on the Death, with a message saying why and no time passing, until the Player presses any key, taps the game area, or presses the Use or Restart button; that press restarts the Level and does nothing else.
_Avoid_: Game over, loss

## On-screen names

What the Player sees and reads uses the skin's names (ADR-0001). Code, issues and docs use the rule names above, even where an _Avoid_ list rules out the on-screen name. The README's "How to play" is written for Players, so it uses the on-screen names.

| Rule name        | On screen      |
| ---------------- | -------------- |
| Level            | Chapter        |
| Level Code       | Passphrase     |
| Collectible      | Insight        |
| Gate             | Threshold      |
| Exit             | Understanding  |
| Red Key          | Ruby           |
| Blue Key         | Diamond        |
| Yellow Key       | Gold           |
| Green Key        | Dollar         |
| Keys, as a group | payment        |
| Door             | Guard          |
| Fractured Wall   | Crumbling Wall |
| Water Gear       | Boat           |
| Lava Gear        | Hovercraft     |
| Conveyor         | the Rat Race   |
| Conveyor Gear    | Work Boots     |
| Ice Gear         | Ice Boots      |
| Hint Tile        | Signpost       |
| Fog              | the Unknown    |
