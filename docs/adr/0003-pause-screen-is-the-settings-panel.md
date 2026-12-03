# The pause screen is the settings panel

Pausing covers the Level and opens the settings panel: Timer Mode, Level Code entry and Clear Best Times all live there, and nothing in it moves the Guy. One screen keeps the game simple, and because no Ticks pass while paused, nothing the Player does in the panel can affect a run in progress by accident.

## Consequences

- Taps, R and Use key presses made while paused are dropped on resume, so resuming never moves the Guy or restarts the Level on its own. A direction still held on resume does move him.
- Each control the Player uses in the panel gives the keyboard back to the game, so P, Enter and the arrow keys afterwards act on the game, not the control.
- A known Level Code abandons the current Level at once, without confirmation, and the panel stays open saying which Level loaded. The new Level is shown, not Started, when the Player resumes.
- Choosing a Timer Mode on a Level not yet Started starts it again in the new mode, so its time shows the new way at once. On a complete Level the Level-complete screen stays, and the next Level starts in the new mode.
- Clear Best Times forgets every Best Time, for every Level in both Timer Modes. A Level-complete screen on show then says they were cleared instead of showing its Best Time.

## Considered Options

- **A separate settings screen opened from the side panel or a key**: one more screen and one more way in and out, for no gain while the panel holds three controls.
- **A code-entry field always on the page**: game keys would need to be ignored while it has focus, and entering a code mid-run would abandon the Level without pausing it first.
