# Geng Kuih v2.0.1

A Malaysian breakfast puzzle game for desktop and touch. Play opens Kopi’s journey across Malaysia. Players can start or skip the tutorial on the opening screen. Kopi guides each move. You can use gestures or the highlighted tools. Pause and Skip tutorial remain available. Completing the first tutorial opens a congratulations card. Choose Meet Lulu to see her Kuih Bahulu story before the first empty 4×4 board in Kajang. Skipping goes straight to her story. Continue restores the last unfinished board on this browser. There are four worlds of 100 levels each. The game uses local assets and has no tracking or remote game account.

## Updating from v2.0.0

If you use the original v2.0.0 build, replace only `docs/game.js` on your publishing branch. If you edited that file, merge the victory handling changes into your copy to keep your edits. Keep the same site address and browser data. The update preserves existing progress. The full package also includes revised tests and release notes.

After deployment, check for v2.0.1 on the main menu. Using a fresh private tab, skip the tutorial and start Kajang Level 1. Double-tap C1, A2, D3 and B4 in order, counting columns from the left and rows from the top. Try an extra tap immediately on B4. The victory card should stay visible. Wait half a second and tap **Play Level 2** once to start a clean board. Use a private tab for this check so your normal save stays intact.

## About and credits

Select About beside the version on the main menu. This opens the game description, AI and creator credits, font licences, disclaimer and local save notice. Closing About leaves the current board and tutorial unchanged. See CHANGELOG.md for the release history.

## Menu and play

Open Options to control the instrumental, sound effects and tile patterns independently. The music starts with a player action and pauses in a hidden tab. Pause → How to play brings the six board screenshots, rules and keyboard shortcuts together.

Replay tutorial appears on the main menu once you finish or skip Kopi’s first tutorial. If you leave partway through, choose Continue to resume. Replays open a fresh practice table without either story. Finish, skip or use Pause → Exit tutorial to return to the menu without changing your saved level. Clearing save data hides Replay tutorial again.

Win Kajang Level 25 to unlock Worlds on the main menu. Worlds → Kajang → Lulu’s story reopens entry 001. Finish each world’s 100 levels to unlock the next destination.

In Exclude mode, tap a tile once to mark or clear an ×. Double-click or double-tap the same tile to place a character, even over a flag or an ×. A wrong placement costs one heart. Undo restores the previous note. You can also choose Place and tap once.

Hold and drag across empty tiles to mark a line. Start on an × to erase. Strokes skip flags and seated characters. Select Flag to leave a coloured note. Use the arrow keys to move focus, Space to act, X to exclude, F to flag, P to place and Esc to pause.

Each fresh level, replay, retry and manual restart begins with no pre-filled seats or notes, three hearts, three hints and one Undo. Undo becomes available after a mistake. A player can use an unspent Undo to recover the final heart before choosing Try again. The Superhero button appears when you enter World 1 Level 50, with one charge. You gain another at Level 60, then each tenth new level across all worlds. Replaying these levels never awards a second charge. A charge fills a correct seat, once per attempt. Restarting does not refund a charge. Clear a full world to unlock the next.

## Milestones

The first win on Kajang Level 25 introduces Worlds. Locked destinations remain grey until the previous world is complete. Choose Coming soon for a preview of future adventures. Completing each world opens the next destination. The final Penang table brings the whole group together and links back to the world map.

On first entry to Kajang Level 50, try a free rescue. The practice table is separate from the campaign. Use the highlighted Superhero button, confirm the free rescue, check the seat, then choose Finish practice. Each campaign rescue shows the current balance and the next available reward. Choosing Save for later keeps all charges and leaves the board untouched.

## Saving

The game stores progress and preferences in the localStorage key `geng-kuih:progress:v1`. It validates an unfinished board and regenerates solutions and hint text on load. Older saves retain their puzzle, shuffle seed and preferences. Superhero balances are recalculated from Level 50. Previous spending is capped at the corrected total, so old saves cannot carry a negative balance. A saved first level from v1 keeps its original grid and seats through the current attempt. Fresh attempts use the new layout. Tutorial checkpoints are stored separately, and practice never spends or earns campaign rewards. Clear save data requires explicit confirmation. It removes only this game’s key, discards the active attempt and returns to the menu. If browser storage is disabled, progress lasts for the open tab.

## Files and verification

- `docs/index.html`, `docs/menu.css` and `docs/game.css` define the menus and table.
- `docs/story.js` holds the opening and the first collection entry. `docs/characters.js` sets each world’s playable character and artwork. Kopi stays the guide.
- `docs/game.js` handles the tutorial, accessibility, sound, feedback and progress.
- `docs/gestures.js` recognises double taps, double clicks and drag paths for touch, mouse and stylus. The double-tap interval is 350 ms.
- `docs/engine.js` validates a board, counts solutions up to two, tracks attempts and computes hints.
- `docs/layouts.js` contains connected regions. The solution is calculated at runtime.
- `tools/layouts.cpp` creates the pool by growing regions around non-touching permutations. Row search discards non-unique boards. A matching search by region checks the finished levels independently. Difficulty increases in bands. The generator can be rebuilt with the C++17 command in its header.
- `tools/morning.py` renders the original music loop with Python 3, NumPy and FFmpeg.
- Fonts ship with their Open Font Licences under `docs/fonts`.

Run `node --test tests/*.mjs` from the repository root for engine, save and menu tests.
