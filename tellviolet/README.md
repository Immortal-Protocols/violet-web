# Phone rendering and browser games on tellviolet.com

The deployed homepage uses a separate static build from the Vite pages in this repository. The builder updates the opening phone, phone shell and browser games. It preserves the original homepage sections, controls, checkout and shared assets. It has no effect on the Vite routes.

## Build and review

Use Python 3.9+ and the original static site directory. The expected homepage references `home-1331d0188cd7.js`, `chapter-9f4a3d00565a.js` and `chapter-f684bc41fe02.css`. The phone shell is `direct-4ab07a8dfa84.txt`. The builder checks the integration points before writing files.

From the repository root, set SITE to the original static site directory and run

```sh
review=$(mktemp -d)
cp -R "$SITE/." "$review/"
python3 tellviolet/build.py "$SITE" "$review"
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$review"
```

- Check the [opening phone](http://127.0.0.1:8080/) and [app gallery](http://127.0.0.1:8080/?demo=arrakis#apps) at mobile and desktop widths. Each app should fill the display, including when swiping from Pluck into Dead Air.
- Open [Dead West](http://127.0.0.1:8080/?demo=highmoon#apps). The gallery starts in play. Open Change, equip a weapon from the eight-gun rack and pause. In the opening phone, launch Dead West and check that the cover appears first. Tap Ride Out and verify the same rack and pause controls.
- Start Arrakis and stay on the surface through the first escort and truck. Check the shorter capture motion and the full vehicle sequence. The same sequence applies to subsequent trucks in the same hunt and after restoring a save.
- To test Ink independently, open the newly generated `/arcade/arrakis-ink-<hash>.html` file on the review server.

## Release

Run the builder with a fresh empty output directory to generate only changed files. Publish the versioned assets to the matching static site first, followed by index.html. Retain the old assets for cached pages and rollback.

The builder leaves both chapter assets unchanged. It installs the viewport listener in the homepage module and the matching reporter in the phone and game frames.

## Updating browser games

The [Violet Games release](https://github.com/Leanderlorenzo/Violet-Games-Leander-Lorenzo/tree/7fd046398623c7f090586a19f7a64ec59065c679) supplies 15 browser editions. The gallery ID hop loads Roadkill. Six editions ship as standalone HTML files with their own controls. These are Arrakis Ink, Night Shift Ink, Dead Air Blue, Mulholland Drive Dunes, Chess and Midnight Chess. The phone retains its built-in Chess, Sketch and Synth. The static build uses the checked-in files without fetching games.

To reproduce the import, use a clean checkout of that revision in GAMES and the Violet Agent toolchain or clang and wasm-ld. Run these commands from the website repository.

```sh
git -C "$GAMES" apply "$PWD/tellviolet/games.patch"
python3 tellviolet/refresh_games.py "$GAMES"
SITE="$SITE" node --test tellviolet/*.test.mjs
for edition in arrakis arrakis-ink; do
  (cd "$GAMES/$edition" && clang -O2 -ffast-math tests.c -o build/tests && build/tests)
done
```

Dead West stays on the original homepage browser build. Both phones load the original dead-west-fbb8f921c76dea2a.wasm and its companion soundtrack from the static site. Keep those assets in place. The gallery starts a ride on initialization, and the opening phone keeps its original launch sequence.

The patch includes the repeated truck regression test with save and restore, both harvester thresholds, and read-only hints for the gallery hand. The importer retains the published HTML and sound controls around rebuilt engines. When changing the pinned revision, check the driving game variable bindings in build.py against Mulholland Drive and Mad Max. Verify automatic steering before tapping, then touch input and sound after tapping.

## Game audio

Each imported game includes its own sound toggle. The gallery adapter adds a visibility and interaction gate. The game clock can run during automatic demonstrations. Web Audio reaches the browser output only during user-controlled play in a visible frame. The browser and the game's own sound controls still apply.

Run `node --test tellviolet/game-audio.test.mjs` for the output gate. In a browser, play Arrakis, Mulholland Drive and Mad Max, then switch games and scroll away. Check that only the active game is audible.

## Mobile phone viewport

Keep the original `violet-site/three-ph/hero2/violet-hero-1ba342781bda.js` in the input directory. The builder updates the hero script and preload together. The phone and game frames report their inner viewport so the host can correct a scale mismatch without changing the phone's outer dimensions or sandbox permissions.

Run `SITE="$SITE" node --test tellviolet/*.test.mjs`. In Chrome, check a 393px viewport with an emulated pixel ratio of 3 on a 2x display. Check the opening phone, Arrakis, Mad Max and Dead Air. Verify that the games fill the display and receive taps.
