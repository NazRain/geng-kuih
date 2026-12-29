# Geng Kuih changelog

## [2.2.0] — Belanja Kopi

Released on 29 December 2026.

- Move an unfinished puzzle between devices with a JSON file or a copyable backup code in Options. If the clipboard is unavailable, select and copy the code manually.
- Compare the current save with the backup before restoring. Cancel keeps your current game. Invalid files and incomplete codes leave it untouched.
- Returning players see What’s New once. Reopen it alongside Privacy & saves under About & support.
- Share a link to the game, report a bug or suggest an idea. Browser icons and a new link preview feature the Geng Kuih cast.
- Support development through optional Ko-fi or DuitNow tips. All 400 puzzles and all gameplay rewards remain free.
- Kept existing progress, puzzle layouts, gesture controls and victory screens.

## [2.2.0-preview.4] — Belanja Kopi

Private preview · 29 December 2026

- Added Download save and Upload save under Options on the main menu and the pause screen.
- Added a comparison of current and incoming progress before replacing a save. Warn when the backup has fewer cleared levels.
- Check the backup format, puzzle state, unlocks and resources before restoring. Keep test files separate from player files.
- Restoring returns to the main menu. Other tabs on the same site return to the menu when their copy changes.
- Kept all 400 puzzles, the existing browser save key and the support and sharing options.

## [2.2.0-preview.3] — Belanja Kopi

Private preview · 29 December 2026

- Added the Geng Kuih logo for browser tabs and home screen bookmarks.
- Prepared a wide link preview featuring Kopi, Lulu, Pipi, Ondi and Kari.
- Added Feedback to About & support with separate GitHub drafts for bugs and suggestions.
- Kept existing Share game, Ko-fi and DuitNow destinations, all 400 puzzles and the player save format.

## [2.2.0-preview.2] — Belanja Kopi

Private preview · 28 December 2026

- Connected the optional Ko-fi link to NazRain’s public profile.
- Added an on-demand AEON Bank DuitNow QR with Save QR image and a return to About & support.
- Preserved game sharing, all 400 free puzzles and existing browser saves.

## [2.2.0-preview.1] — Belanja Kopi

Private preview · 27 December 2026

- Added an optional support section in About and credited NazRain alongside the existing ChatGPT credits.
- Added Share game with a copy or manual link fallback. Only the public game address is shared.
- Prepared the optional Belanja Kopi link. Tipping stays off until a verified destination is configured.
- Preserved all 400 boards, controls, saves and rewards.

## [2.1.0] — The Living Kuih Update

Released on 25 December 2026.

- Meet Lulu, Pipi, Ondi and Kari at the start of their worlds. Revisit their stories from Worlds.
- Kopi celebrates with the local kuih. All five friends celebrate together at Level 400. Reduced motion keeps the artwork still.
- The Level 25 victory and Worlds introduction appear in sequence.
- Hints help rule out seats. A confirmed Super Kopi rescue fills a correct seat immediately.
- Free practice ends with one cheering Super Kopi. The button, guidance and screen-reader labels use the same name.
- The existing 400 puzzles, save format and victory tap protection carry over.

## [2.0.1] - 2026-12-18

### Fixed

- A tap that placed the last kuih could also activate a button on the victory card. The card now ignores rapid repeat taps for 350 ms and requires a fresh press on the selected button in browsers with Pointer Events.
- Holding Enter no longer advances through a victory or world arrival. A fresh keyboard activation still works immediately.

### Tests

- Added simulated input checks for all 400 wins, including Worlds, each new destination and the finale. Added cases for touch, mouse, pen, keyboard, delayed clicks, cancelled presses, Super Kopi and browsers without Pointer Events.
- The only change in the published game is `docs/game.js`. The save key, puzzle layouts and progression rules are unchanged.

## [2.0.0] - 2026-12-18

### First stable release

- Join Kopi and four kuih friends for 400 puzzles in Kajang, Ipoh, Melaka and Penang. Each neighbourhood has 100 levels.
- Win Kajang Level 25 for an introduction to Worlds. Revisit cleared levels, see which destinations are still locked and open the Coming Soon postcard.
- Meet Super Kopi upon entering Kajang Level 50. Practise a guided rescue for free or skip ahead to the real board. Training leaves all charges, hearts and notes intact.
- Choose whether to use one charge or save it. The confirmation shows when the next one becomes available. Earn another charge every ten new levels and use at most one per attempt.
- Celebrate each completed world. Finish Penang Level 100 to see the whole breakfast crew and revisit all four worlds.
- Preserve existing progress on the same site and keep the test page separate from the release game.

## [2.0.0-rc.2] - 2026-12-17

Private build 9 · 10:58 MYT · `e7ac51d`

### Added

- Open **About** beside the version on the main menu for the game description, creation credits, font attribution, disclaimer and browser save notice.
- Added a test that opens and closes About before the first game and during a saved campaign, checking that the board and progress stay intact.
- Included this changelog in the source package.

### Changed

- Made room for the About control on small screens. Puzzle layouts, input rules, saved progress and rewards are unchanged.

## [2.0.0-rc.1] - 2026-12-17

Private build 8 · 10:08 MYT · `7d43361`

### Added

- Double-click or double-tap the same tile within 350 ms to place a character over an empty tile, flag or exclusion. The Place tool remains available for single-tap play.
- Press and drag to mark a continuous line of exclusions. Start on an × to erase. Strokes skip flags and seated characters and never spend a heart.
- Added a guided drag across three tiles and a congratulations card after the first completed tutorial. **Meet Lulu** leads to her story. Skipping goes directly to the story.

### Changed

- Updated the guide for mouse, touch and stylus input. A mistaken placement can be undone to recover the prior note.
- Preserved interrupted practice progress across the revised lesson sequence. Replays still return directly to the main menu.

## [2.0.0-beta.4] - 2026-12-17

Private build 7 · 09:20 MYT · `baae806`

### Changed

- Hid **Replay tutorial** until the first lesson is completed or skipped. Options fills the available menu space while replay is hidden.
- **Continue** resumes unfinished practice. Clearing the game save hides replay again.

## [2.0.0-beta.3] - 2026-12-17

Private build 6 · 07:01 MYT · `f22c4cb`

### Changed

- Locked Worlds until the player **wins Kajang Level 25**. Added the unlock requirement to the menu and feedback on the first qualifying win.
- Replaced the menu guide with **Replay tutorial**. It opens practice directly, bypassing the introduction. Finishing, skipping or exiting from Pause returns to the menu without changing the campaign.
- Kept the full reference guide in Pause. Completing 100 levels still unlocks the next destination.

## [2.0.0-beta.2] - 2026-12-17

Private build 5 · 00:17 MYT · `f508e19`

### Changed

- Put music and effects switches in Options. Combined screenshots, rules and keyboard shortcuts in **Pause → How to play**.
- Offered Start tutorial and Skip tutorial from the opening story. Disabled unrelated tools and tiles during guided steps, keeping Pause and Skip available.

### Fixed

- Stopped early Superhero rewards. Entering Kajang Level 50 grants the first charge and introduces the tool. Entering Level 60 and each subsequent new tenth campaign level grants another charge.
- Corrected old balances, capped past spending at valid earnings and prevented repeat rewards on replay. Charges stack, with one use per attempt. Restarts do not refund spent charges.

## [2.0.0-beta.1] - 2026-12-16

Private build 4 · 23:18 MYT · `5d75124`

### Added

- Introduced Kopi’s morning journey, a separate practice board and **Meet Lulu** before the first campaign puzzle.
- Gave Kajang its own playable kuih, Lulu the Kuih Bahulu. Kopi became the travelling guide and practice character.
- Added the first Kuih Collection story, entry 001, and a way to revisit it from Kajang. Separated character details and story text from the puzzle engine.

### Changed

- Moved world selection to the main menu. Kajang Level 1 now starts on a fresh 4×4 board after the story.
- Preserved older in-progress first boards for the current attempt. New attempts use the updated puzzle. Practice progress is separate from campaign progress.

## [1.2.0-beta.1] - 2026-12-16

Private build 3 · 21:34 MYT · `6a56870`

### Added

- Displayed the first explicit game version on the home screen and tested the version format. Kopi was still the playable Kajang character in this build.

## Main menu and music preview - 2026-12-16

Private build 2 · 18:51 MYT · `40c2c85` · Unversioned

### Added

- Illustrated home screen with Play or Continue, Options and a six-screen walkthrough.
- Added ambient music, independent sound controls, saved preferences and automatic music pause when the tab is hidden.
- Added a confirmation before clearing all Geng Kuih progress and settings in the current browser.

### Fixed

- Reset three hearts, three hints and one Undo for each new attempt, including retries and manual restarts. Preserved those counters when continuing an unfinished board.

## First playable Geng Kuih preview - 2026-12-16

Private build 1 · 17:10 MYT · `4daae15` · Unversioned

### Added

- Built four 100-level worlds in Kajang, Ipoh, Melaka and Penang with illustrated locations, local saves and desktop and touch controls.
- Started with a guided 4×4 puzzle. Boards grow to 10×10. Every puzzle has one solution, with one character per coloured region, row and column. Characters cannot touch, including diagonally.
- Added empty starting boards, exclusions, coloured flags, placement, three hearts, mistake recovery, hints, Superhero assistance and the victory line “Kopi’s on me, boss!”
- Added puzzle generation and checks for invalid, unsolved and completed positions, including solution uniqueness.
