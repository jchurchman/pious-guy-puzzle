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

| Key    | Required | Meaning                         |
| ------ | -------- | ------------------------------- |
| `code` | yes      | The Level Code: four letters    |
| `name` | no       | Shown beside the Level's number |

## Legend

| Character | Tile                    |
| --------- | ----------------------- |
| `#`       | Wall                    |
| `.`       | Floor                   |
| `@`       | The Guy's start (floor) |
| `E`       | Exit                    |
| `*`       | Collectible             |
| `=`       | Gate                    |
| `r`       | Red Key                 |
| `b`       | Blue Key                |
| `y`       | Yellow Key              |
| `g`       | Green Key               |
| `R`       | Red Door                |
| `B`       | Blue Door               |
| `Y`       | Yellow Door             |
| `G`       | Green Door              |
| `~`       | Water                   |
| `^`       | Water Gear              |

A Key is lower case and the Door it opens is the same letter in upper case.

## Errors

Starting a game from a malformed Level file throws an error naming the problem and its line, e.g.
`Line 4: unknown Tile character "?"`. A file is malformed if it has no blank line after the
header, an unknown header key, no Level Code or one that is not four letters, grid rows of
unequal length, an unknown Tile character, or no Guy start or more than one.
