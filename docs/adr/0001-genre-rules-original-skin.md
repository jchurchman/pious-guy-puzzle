# Genre rules, original skin

The game's rules and mechanics are a deliberate homage to the Chip's Challenge genre and should feel instantly familiar to its players, but everything you see or hear is original: name, characters, story, art, sound, and every Level. Rules and Level files therefore use plain functional names (Guy, Collectible, Gate, Key, Door, Water Gear), and the themed skin is applied only to what the Player sees and reads: the art, the text in `src/strings/`, and each Level's name and Hints. The skin can change without touching the rules, or any Level's grid, Level Code or input script.

## Consequences

- Never copy the original game's names, characters, tile art, music, or Levels, even as placeholders. This keeps a future public release clear.
- A rule-level name in code or in the Level file format must never be a skin name (e.g. Key, not "dollar bill"; Door, not "guard"). A Level's name and Hints are text the Player reads, so they use the on-screen names listed in the [glossary](../../GLOSSARY.md#on-screen-names).
- A rule-level name must not be one of the original game's own names either (Water Gear, not "Flippers").
- Each Key color, Gear and Tool has one picture, shown both on the board and in the side panel, and Keys and Doors carry a symbol per color so they match without relying on color alone.
