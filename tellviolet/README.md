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

## Game audio

The builder replaces the silent adapter in eight base games and four alternate editions. Keep their original HTML available under the input site's arcade directory. The game clock can run during automatic demonstrations. Web Audio reaches the browser output only during user-controlled play in a visible frame. The browser and the game's own sound controls still apply.

Run `node --test tellviolet/game-audio.test.mjs` for the output gate. In a browser, play Arrakis, Mulholland Drive and Mad Max, then switch games, try Mod and scroll away. Check that only the active game is audible.
