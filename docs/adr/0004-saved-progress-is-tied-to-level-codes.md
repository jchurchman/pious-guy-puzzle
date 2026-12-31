# Saved progress is tied to Level Codes

The game is public, and a Player's progress exists only in their browser's local storage. The last Level reached and every Best Time are saved under a Level's Level Code, not its number, so Levels can be inserted or reordered without moving anyone. That makes a Level Code part of the saved data: once a Level has shipped to `main`, its Level Code never changes.

## Consequences

- A Level's name, Hints, number and place in the Level Sequence can change freely. Its Level Code can't, even when a new name fits another code better.
- Changing a shipped Level Code would lose that Level's Best Times, send any Player who had reached it back to Level 1, and break the code they wrote down. Removing a Level does the same.
- The storage keys and formats in `src/progression/progression.ts` (`lastLevelReached`, `timerMode`, `bestTimes`) are fixed in the same way: a change must still read what is already saved.
- Local storage belongs to the site's address, so moving the game to another domain leaves saved progress behind. A Level Code still gets a Player back to their Level.

## Considered Options

- **Save the Level's number**: simpler, but inserting a Level would move every Player who had passed that point.
