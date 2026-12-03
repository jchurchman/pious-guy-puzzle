# Genre rules, original skin

The game's rules and mechanics are a deliberate homage to the Chip's Challenge genre and should feel instantly familiar to its players, but everything you see or hear is original: name, characters, story, art, sound, and every Level. Rules and Level files therefore use plain functional names (Guy, Collectible, Gate, Key, Door, Water Gear), and the themed skin is applied only in the rendering layer, so the skin can change without touching rules or Levels.

## Consequences

- Never copy the original game's names, characters, tile art, music, or Levels, even as placeholders. This keeps a future public release clear.
- A rule-level name in code or Level files must never be a skin name (e.g. Key, not "dollar bill"; Door, not "guard").
- A rule-level name must not be one of the original game's own names either (Water Gear, not "Flippers").
- Until the skin is decided, everything on screen is placeholder art: flat colored Tiles with simple symbols on the Tiles that hold an object. Each Key color, Gear and Tool has one symbol and color, shown both on the board and in the side panel, and Keys and Doors carry a symbol per color so they match without relying on color alone.
