# Violet Games

Each link in the browser collection points to a complete HTML game. Download a file and open it in a WebGL 2 browser to play offline. The adjacent project folders hold the source code.

## Apps

[Scanner](scanner/index.html) reads food barcodes using your camera and shows nutrition, additives and ingredients. The [standalone file](scanner/index.html) includes a cereal demo that works offline. See the [source and build instructions](scanner/README.md) and [website instructions for pointing the robot at Camera](scanner/README.md#robot-hand-on-the-violet-website).

[Typewriter](typewriter/index.html) pairs a mechanical Studio keyboard with moving paper, recorded key sounds and locally saved sheets. See the [source and build instructions](typewriter/README.md).

[Synth](synth/index.html) plays chords and records layered loops. See the [source and build instructions](synth/README.md).

[Sketch](sketch/index.html) supports freehand drawing, photo tracing and a local sketchbook. See the [source and build instructions](sketch/README.md).

## Sound

Tap the sketched speaker in an upper corner or press **M** to switch sound on or off. Sound starts enabled and browsers may wait for your first interaction. Each game remembers its setting in local storage when available. In-game music and effects share the same switch.

## Originals and Ink editions

| Game | Original | Ink | Other editions |
| --- | --- | --- | --- |
| Arrakis | [Arrakis Cinematic](arrakis/index.html) | [Arrakis Ink](arrakis-ink/index.html) | |
| Hurl | [Hurl](hurl/index.html) | [Dead Air · six rooms](hurl-ink/index.html) | [Creature](hurl/creature/index.html) |
| Mulholland Drive | [Classic](mulholland-drive/classic/index.html) · [Crossfire](mulholland-drive/index.html) | [Dunes · city chase](mulholland-drive-dunes/index.html) | [Dunes · convoy](mulholland-drive-dunes/convoy/index.html) · [MAD MAX](mad-max/index.html) |
| Night Shift | [Night Shift](night-shift/index.html) | [Night Shift Ink](night-shift-ink/index.html) | [Sunfall](sunfall/index.html) |
| Sandwake | [Sandwake](sandwake/index.html) | [Sandwake Ink](sandwake-ink/index.html) | [Ochre](sandwake/ochre/index.html) |

### Dead Air and the Hurl Ink archive

[Dead Air](hurl-ink/index.html), formerly Hurl Ink, begins in Passage. The earlier [Blue / Color edition](hurl-ink/editions/blue/index.html) starts in Corridor. Other saved versions include [Monochrome](hurl-ink/editions/monochrome/index.html), [Perspective](hurl-ink/editions/perspective/index.html), [Hazmat](hurl-ink/editions/hazmat/index.html), [Clinical](hurl-ink/editions/clinical/index.html) and [Labs](hurl-ink/editions/labs/index.html). Each edition has its own source and build tools.

## Browser collection

| Category | Games |
| --- | --- |
| Arcade | [Breakwater](breakwater/index.html) · [Out of Office](out-of-office/index.html) · [Roadkill](roadkill/standalone/index.html) · [Sunslip](sunslip/index.html) |
| Action | [Fog Fight](fog-fight/index.html) · [Ink Circuit](ink-circuit/index.html) · [Inkfall](inkfall/standalone/index.html) · [Knights of Buda](knights-of-buda/index.html) · [Undercroft](undercroft/index.html) |
| High Moon | [Bare Knuckle](bare-knuckle/index.html) · [Dead West](dead-west/standalone/index.html) · [Night Hunt](night-hunt/standalone/index.html) · [The Hunted](the-hunted/index.html) |
| Chess | [Chess](chess/standalone/index.html) · [Chesstable](chesstable/index.html) · [Midnight Chess](midnight-chess/standalone/index.html) · [Violet Chess](violet-chess/index.html) |
| Table games | [Meld](meld/standalone/index.html) · [Pairs](pairs/standalone/index.html) · [Tic-tac-toe](tic-tac-toe/standalone/index.html) |

## Native projects

[High Moon](high-moon/) includes [seven earlier editions](high-moon/editions/). [High Moon Dead Run](high-moon-dead-run/) and [Ironclad Chess](ironclad-chess/) also have native source and build tools. These three projects require a native build.

## Packaging

Run `node sound/pack.cjs` after exporting browser games into the paths in [the release list](sound/games.json). You can also pass a game ID such as `node sound/pack.cjs arrakis-ink`. This step embeds the speaker and routes the final audio mix without an extra network request. The MAD MAX and shared browser builds already run this step. Keep the [sound folder](sound/) beside the game directories when rebuilding.

With Playwright installed, run `node sound/test.cjs chrome` or `node sound/test.cjs wk` to test touch, M, saved settings and audio output. An optional second argument filters the game IDs using a regular expression.

The games that use the shared browser host keep their original entry points. Run `node bundle-browser.cjs` from this directory with esbuild 0.25 installed to rebuild their offline files in `standalone/`. Inkfall has its own builder, `node inkfall/build.mjs`. Other games have their own build scripts or instructions in their source folders.
