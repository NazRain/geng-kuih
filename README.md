# Geng Kuih v2.0.0-beta.4

A Malaysian breakfast puzzle game for desktop and touch. Play opens Kopi’s journey across Malaysia. Players can start or skip the tutorial on the opening screen. The practice table enables just the next tool or tile. Pause and Skip tutorial remain available. Completing or skipping the first tutorial opens Lulu’s Kuih Bahulu story card before the first empty 4×4 board in Kajang. Continue restores the last unfinished board on this browser. There are four worlds of 100 levels each. The game uses local assets and has no tracking or remote game account.

## Menu and play

Open Options to control the instrumental, sound effects and tile patterns independently. The music starts with a player action and pauses in a hidden tab. Pause → How to play brings the six board screenshots, rules and keyboard shortcuts together.

Replay tutorial appears on the main menu once you finish or skip Kopi’s first tutorial. If you leave partway through, choose Continue to resume. Replays open a fresh practice table without either story. Finish, skip or use Pause → Exit tutorial to return to the menu without changing your saved level. Clearing save data hides Replay tutorial again.

Win Kajang Level 25 to unlock Worlds on the main menu. Worlds → Kajang → Lulu’s story reopens entry 001. Finish each world’s 100 levels to unlock the next destination.

Tap an empty tile to make or clear an exclusion. Flags are coloured notes. Select Place and a tile for a single placement. Use the arrow keys to move focus, Space to act, X to exclude, F to flag, P to place and Esc to pause.

Each fresh level, replay, retry and manual restart begins with no pre-filled seats or notes, three hearts, three hints and one Undo. Undo becomes available after a mistake. A player can use an unspent Undo to recover the final heart before choosing Try again. The Superhero button appears when you enter World 1 Level 50, with one charge. You gain another at Level 60, then each tenth new level across all worlds. Replaying these levels never awards a second charge. A charge fills a correct seat, once per attempt. Restarting does not refund a charge. Clear a full world to unlock the next.

## Saving

The game stores progress and preferences in the localStorage key `geng-kuih:progress:v1`. It validates an unfinished board and regenerates solutions and hint text on load. Older saves retain their puzzle, shuffle seed and preferences. Superhero balances are recalculated from Level 50. Previous spending is capped at the corrected total, so old saves cannot carry a negative balance. A saved first level from v1 keeps its original grid and seats through the current attempt. Fresh attempts use the new layout. Tutorial checkpoints are stored separately, and practice never spends or earns campaign rewards. Clear save data requires explicit confirmation. It removes only this game’s key, discards the active attempt and returns to the menu. If browser storage is disabled, progress lasts for the open tab.

## Files and verification

- `docs/index.html`, `docs/menu.css` and `docs/game.css` define the menus and table.
- `docs/story.js` holds the opening and the first collection entry. `docs/characters.js` sets each world’s playable character and artwork. Kopi stays the guide.
- `docs/game.js` handles input, tutorial, accessibility, sound, feedback and progress.
- `docs/engine.js` validates a board, counts solutions up to two, tracks attempts and computes hints.
- `docs/layouts.js` contains connected regions. The solution is calculated at runtime.
- `tools/layouts.cpp` creates the pool by growing regions around non-touching permutations. Row search discards non-unique boards. A matching search by region checks the finished levels independently. Difficulty increases in bands. The generator can be rebuilt with the C++17 command in its header.
- `tools/morning.py` renders the original music loop with Python 3, NumPy and FFmpeg.
- Fonts ship with their Open Font Licences under `docs/fonts`.

Run `node --test tests/*.mjs` from the repository root for engine, save and menu tests.
