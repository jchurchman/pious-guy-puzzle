# Levels

Each Level is a plain-text file: a header of `key: value` lines, one blank line, then the grid,
with one character per Tile.

```text
code: ABCD
name: An optional name

#####
#@.E#
#####
```

## Header

| Key            | Required                      | Meaning                                                                  |
| -------------- | ----------------------------- | ------------------------------------------------------------------------ |
| `code`         | yes                           | The Level Code: four letters, shown as written                           |
| `name`         | no                            | Shown beside the Level's number                                          |
| `time limit`   | no                            | Countdown mode's Time Limit in whole seconds above zero; 999 when absent |
| `hint <digit>` | for each Hint Tile digit used | The message Hint Tile `<digit>` shows                                    |

The Level's number comes from its file name: `14-some-name.txt` is Level 14, and its input script is
`14-some-name.moves.txt`. The Level Sequence (`src/progression/levelSequence.ts`) picks up every
Level file by itself. Numbers are two digits and run from 01 with no repeats or gaps; the tests fail
otherwise.

Once a Level has shipped, its Level Code never changes: Players' saved progress depends on it
([ADR-0004](../docs/adr/0004-saved-progress-is-tied-to-level-codes.md)).

## Legend

| Character | Tile                           |
| --------- | ------------------------------ |
| `#`       | Wall                           |
| `X`       | Fractured Wall                 |
| `.`       | Stone Floor                    |
| `:`       | Dirt Floor                     |
| `,`       | Gravel                         |
| `@`       | The Guy's start (Stone Floor)  |
| `E`       | Exit                           |
| `*`       | Collectible                    |
| `=`       | Gate                           |
| `r`       | Red Key                        |
| `b`       | Blue Key                       |
| `y`       | Yellow Key                     |
| `g`       | Green Key                      |
| `R`       | Red Door                       |
| `B`       | Blue Door                      |
| `Y`       | Yellow Door                    |
| `G`       | Green Door                     |
| `~`       | Water                          |
| `&`       | Lava                           |
| `_`       | Void                           |
| `^`       | Water Gear                     |
| `h`       | Lava Gear                      |
| `-`       | Ice                            |
| `$`       | Ice Gear                       |
| `[`       | Ice Corner, braced up, left    |
| `]`       | Ice Corner, braced up, right   |
| `{`       | Ice Corner, braced down, left  |
| `}`       | Ice Corner, braced down, right |
| `A`       | Conveyor, up                   |
| `v`       | Conveyor, down                 |
| `<`       | Conveyor, left                 |
| `>`       | Conveyor, right                |
| `w`       | Conveyor Gear                  |
| `!`       | Sledgehammer                   |
| `J`       | Grappling Hook                 |
| `0`–`9`   | Hint Tile (Stone Floor)        |
| `%`       | Dirt Block (on Stone Floor)    |

A Key is lower case and the Door it opens is the same letter in upper case.

A Dirt Block always starts on Stone Floor: the grid can't place one on top of an object. Only
pushing one onto an object hides it.

A Hint Tile shows its message in the side panel while the Guy stands on it. Its digit refers to
the header line with the same digit, e.g. `hint 1: Collect everything first.` for every `1` in the
grid. Several Hint Tiles may share a digit and its message.

## Input scripts

Each Level `NN-name.txt` has a stored input script `NN-name.moves.txt` that completes it. The
content test (`src/progression/__tests__/levelSequence.test.ts`) replays every script through the
Game, in both Timer Modes, and fails unless the Level ends complete. A script is one letter per
move, `U`, `D`, `L` or `R`, each held for one move's worth of Ticks, `E`, a press of the Use key
on one Tick with no direction held, or `.`, one Tick with nothing held. After `E` selects a Tool,
the next direction letter aims it. A pull by the
Grappling Hook runs out by itself before the next letter, like a slide. The Guy stays put while the direction that used a Tool is held,
so put a `.` before moving that same way. A slide on Ice or a Conveyor ride that a letter begins
runs out by itself before the next letter. A step onto a Conveyor is quicker than a walked one, so
a letter that steps the Guy onto one from the side is still held when he can move again, and steps
him off the far side too. Whitespace is ignored, so group moves however reads best. A Level change
that breaks its script must update the script in the same change.

## Errors

Starting a game from a malformed Level file throws an error naming the problem and its line, e.g.
`Line 4: unknown Tile character "?"`. A file is malformed if it has no blank line after the header,
an unknown header key, no Level Code or one that is not four letters, a Time Limit that is not a
whole number of seconds above zero, grid rows of unequal length, an unknown Tile character, no Guy
start or more than one, or a Hint Tile whose message the header leaves out or blank.
