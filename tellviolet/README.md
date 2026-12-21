# Phone rendering and browser games on tellviolet.com

The deployed homepage uses a separate static build from the Vite pages in this repository. The builder updates the opening phone, phone shell and browser games. It adds the gallery Mod control and uses the existing Mod subtitle lettering for the Open source on GitHub link. The chapter layout and checkout stay unchanged. It has no effect on the Vite routes.

## Build and review

Use Python 3.9+, Node.js 20+ and the original static site directory. Run `npm ci` to install the locked esbuild binary used to bundle Dead West. The expected homepage references `home-1331d0188cd7.js`, `chapter-9f4a3d00565a.js` and `chapter-f684bc41fe02.css`. The phone shell is `direct-4ab07a8dfa84.txt`. The builder checks the integration points before writing files.

From the repository root, set SITE to the original static site directory and run

```sh
review=$(mktemp -d)
cp -R "$SITE/." "$review/"
python3 tellviolet/build.py "$SITE" "$review"
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$review"
```

- Check the [opening phone](http://127.0.0.1:8080/) and [app gallery](http://127.0.0.1:8080/?demo=arrakis#apps) at mobile and desktop widths. Each app should fill the display, including when swiping from Pluck into Dead Air.
- Check the [Mad Max preview next to Synth](http://127.0.0.1:8080/?demo=synth#apps) on desktop, then open [Mad Max](http://127.0.0.1:8080/?demo=madmax#apps) on a slow connection. The loading image and garage should both show the convoy, Speed, Armor and Play. Start a run and check the horizon star, skull gauge and spear jumpers. When updating the game, refresh `arcade/madmax.webp` from its 360×800 garage and `arcade/madmax-neighbor.webp` from the transparent 430×655 gallery phone in play.
- Open [Dead West](http://127.0.0.1:8080/?demo=highmoon#apps). The gallery starts in play. Open Change, equip a weapon from the nine-gun rack and pause. Switch to the flamethrower and check the visible flames, smoke and charred figures. In the opening phone, launch Dead West and check that the cover appears first. Switch between Night and Nightmare to compare the animated covers. Tap Ride Out and verify the same rack and pause controls.
- Start Arrakis and stay on the surface through the first escort and truck. Check the shorter capture motion and the full vehicle sequence. The same sequence applies to subsequent trucks in the same hunt and after restoring a save.
- Click Mod in Arrakis, Dead Air, Night Shift, Mulholland Drive, Chess, Synth and Sketch. Check the shared URL and return to the original edition. Chess has three boards. Only the active game should be audible.
- Check that Open source on GitHub uses the same handwriting as Build, share, mod in seconds. The GitHub icon and ring should remain visible.

## Release

Run the builder with a fresh empty output directory to generate only changed files. Publish the versioned assets to the matching static site first, followed by index.html. Retain the old assets for cached pages and rollback.

The builder leaves both chapter assets unchanged. It installs the viewport listener in the homepage module and the matching reporter in the phone and game frames.

## Updating browser games

The [Violet Games release](https://github.com/Leanderlorenzo/Violet-Games-Leander-Lorenzo/tree/7fd046398623c7f090586a19f7a64ec59065c679) supplies 15 browser editions. The gallery ID hop loads Roadkill. Mod switches to Arrakis Ink, Night Shift Ink, Dead Air Blue, Mulholland Drive Dunes, Chess and Midnight Chess. The original Synth and Sketch embeds come from the previous gallery implementation and are maintained separately from the 15 imported editions. The phone retains its built-in Chess, Sketch and Synth. The static build uses the checked-in files without fetching games.

To reproduce the import, use a clean checkout of that revision in GAMES and the Violet Agent toolchain or clang and wasm-ld. Run these commands from the website repository.

```sh
git -C "$GAMES" apply "$PWD/tellviolet/games.patch"
python3 tellviolet/refresh_games.py "$GAMES"
node --test tellviolet/*.test.mjs
for edition in arrakis arrakis-ink; do
  (cd "$GAMES/$edition" && clang -O2 -ffast-math tests.c -o build/tests && build/tests)
done
```

### Dead West

The `dead-west/` folder contains the [browser edition](https://github.com/Leanderlorenzo/Violet-Games-Leander-Lorenzo/tree/7fd046398623c7f090586a19f7a64ec59065c679/dead-west/web) with the original Night Prints artwork. The actor binary and soundtrack were decoded from actors-data.js and samples.js. They match the Veil build. The public source's placeholder plates and serif atlas are replaced with the title crop, button sheet, Ridge and Veil plates and stroke timings from that build.

The builder bundles the renderer into both phones and serves the artwork and actor engine through the existing west-file channel. The soundtrack uses its own audio channel. No extra frame permissions are needed. The gallery starts a ride on initialization and restores the session when revisited. The opening phone retains the title sequence. The engine, renderer, gallery hooks and artwork are checked in separately from the HTML importer.

### Other games

The patch includes the repeated truck regression test with save and restore, both harvester thresholds, and read-only hints for the gallery hand. The importer retains the published HTML and sound controls around rebuilt engines. When changing the pinned revision, check the driving game variable bindings in build.py against Mulholland Drive and Mad Max. Verify automatic steering before tapping, then touch input and sound after tapping.

## Game audio

The 15 imported game editions include their own sound controls. The gallery adapter adds a visibility and interaction gate. The game clock can run during automatic demonstrations. Web Audio reaches the browser output only during user-controlled play in a visible frame. The browser and the game's own sound controls still apply.

Run `node --test tellviolet/game-audio.test.mjs` for the output gate. In a browser, play Arrakis, Mulholland Drive and Mad Max, then switch games and scroll away. Check that only the active game is audible.

## Mobile phone viewport

Keep the original `violet-site/three-ph/hero2/violet-hero-1ba342781bda.js` in the input directory. The builder updates the hero script and preload together. The phone and game frames report their inner viewport so the host can correct a scale mismatch without changing the phone's outer dimensions or sandbox permissions.

Run `node --test tellviolet/*.test.mjs`. In Chrome, check a 393px viewport with an emulated pixel ratio of 3 on a 2x display. Check the opening phone, Arrakis, Mad Max and Dead Air. Verify that the games fill the display and receive taps.
