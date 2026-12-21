# VioletOS and app mods on tellviolet.com

The deployed homepage uses a separate static build from the Vite pages in this repository. This directory updates that build while retaining its other sections, checkout, and shared assets. It has no effect on the Vite routes.

## Build and review

Use Python 3.9+ and the original static site directory. The expected homepage references `home-1331d0188cd7.js`, `chapter-9f4a3d00565a.js` and `chapter-f684bc41fe02.css`. The phone shell is `direct-4ab07a8dfa84.txt`. The builder checks the integration points before writing files.

From the repository root, set SITE to the original static site directory and run

```sh
review=$(mktemp -d)
cp -R "$SITE/." "$review/"
python3 tellviolet/build.py "$SITE" "$review"
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$review"
```

- At [VioletOS](http://127.0.0.1:8080/#violet-os), check the stacked badges, compile caption and timer. The timer finishes as a phone. Check the seL4 illustration and verification button below.
- At [Open source](http://127.0.0.1:8080/#source), check the code mark, three animated lines and GitHub link at phone and desktop widths.
- At [Apps](http://127.0.0.1:8080/?demo=arrakis#apps), switch editions with Mod, share the alternate edition and open the link. Chess cycles through three editions. Single-edition apps should have no Mod control.

## Release

Run the builder with a fresh empty output directory to generate only changed files. Publish the versioned assets to the matching static site first, followed by index.html. Retain the old assets for cached pages and rollback.

The chapter files own the layout and animations. The builder inserts button.js into the homepage and gallery.js and frames.js into the existing phone shell. The HTML files in arcade are self-contained app editions with their own graphics and controls.

## Updating browser games

The [Violet Games release](https://github.com/Leanderlorenzo/Violet-Games-Leander-Lorenzo/tree/7fd046398623c7f090586a19f7a64ec59065c679) supplies 16 browser editions. The gallery IDs hop and highmoon load Roadkill and Dead West. The phone retains its built-in apps, and the existing Synth and Sketch alternates retain their gallery adapters. The static build uses the checked-in files without fetching games.

To reproduce the import, use a clean checkout of that revision in GAMES and the Violet Agent toolchain or clang and wasm-ld. Run these commands from the website repository.

```sh
git -C "$GAMES" apply "$PWD/tellviolet/games.patch"
python3 tellviolet/refresh_games.py "$GAMES"
node --test tellviolet/*.test.mjs
for edition in arrakis arrakis-ink; do
  (cd "$GAMES/$edition" && clang -O2 -ffast-math tests.c -o build/tests && build/tests)
done
```

The patch includes the repeated truck regression test with save and restore, both harvester thresholds, and read-only hints for the gallery hand. The importer retains the published HTML and sound controls around rebuilt engines. When changing the pinned revision, check the driving game variable bindings in build.py against both Mulholland editions and Mad Max. Verify automatic steering before tapping, then touch input and sound after tapping.

## Game audio

Each imported game includes its own sound toggle. The gallery adapter adds a visibility and interaction gate. The game clock can run during automatic demonstrations. Web Audio reaches the browser output only during user-controlled play in a visible frame. The browser and the game's own sound controls still apply.

Run `node --test tellviolet/game-audio.test.mjs` for the output gate. In a browser, play Arrakis, Mulholland Drive and Mad Max, then switch games, try Mod and scroll away. Check that only the active game is audible.

## Mobile phone viewport

Keep the original `violet-site/three-ph/hero2/violet-hero-1ba342781bda.js` in the input directory. The builder updates the hero script and preload together. The phone and game frames report their inner viewport so the host can correct a scale mismatch without changing the phone's outer dimensions or sandbox permissions.

Run `node --test tellviolet/*.test.mjs`. In Chrome, check a 393px viewport with an emulated pixel ratio of 3 on a 2x display. Check the opening phone, Arrakis, Mad Max and an alternate edition. Verify the games fill the display and receive taps. Open `/#verification` at the same width and check that the fixed controls clear the seL4 heading.
