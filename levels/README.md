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
| `code` | yes      | The four-letter Level Code      |
| `name` | no       | Shown beside the Level's number |

## Legend

| Character | Tile                    |
| --------- | ----------------------- |
| `#`       | Wall                    |
| `.`       | Floor                   |
| `@`       | The Guy's start (floor) |
| `E`       | Exit                    |
