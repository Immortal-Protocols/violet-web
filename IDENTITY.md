# Violet site: the visual identity, and where each part comes from

Run: `npm run dev` in this folder, then http://localhost:4420 (launch entry `violet-site`). Two pages: `/` (the landing page) and `/laser/` (design your phone's back).

Pictures of any place: `node tools/shot.mjs <name> --at "0,1,2,3,4,5,#sel4,#order"` (a number is a chapter of the story; add `--size 390x844 --scale 2` for a phone, `--look "mode=grey&accent=te"` for a colour mode, `--url http://localhost:4420/laser/` for the laser page; separate steps with `|` when a step is script: `!…`).

## Sources

| Source | What the site takes from it |
| --- | --- |
| The system on the phone (`../faceplate`, localhost:4410) | Type (Space Grotesk, Geist Mono), boxes without borders, the strong ease-out, the dot pictures, its own screens and a film of it in use on the handset |
| teenage.engineering | One grotesk in light weights, lowercase keys and small print, a word in orange as the second action, the cart, the grey ground with the intense orange |
| apple.com/lae/iphone-duo | One clear statement per section with one picture; pairs of figures; the product in hands |
| analogue.co/pocket | Black ground, see-through hardware, four-up cards |
| The owner's pictures and recordings | The orange slab; the tiles with dot pictures (grey tiles on black); a sphere of fine dust (the defence); a phone turning to glass to show its insides, and scan slices travelling through an object (the x-ray); a chip held in fingers; the film look |

Nothing of the reference pages' code, pictures or words is in the site.

## The rules

1. **Ground.** One shader under everything (`src/ground.js`): the ground's flat colour and film grain, nothing else (no haze, no light behind the handset). The grain lies under the content: boxes, pictures and the handset stay clean.
2. **Colour.** `src/look.js`: three grounds (black, the default; grey with the intense orange; cobalt, where the blue is alone and there is no orange) and three accents. The "look" key in the bar is for choosing while the design is open; `?mode=grey&accent=te&scan=thermal` sets them by link.
3. **Type.** Space Grotesk in weight 300 for anything large; Geist Mono for small exact print. A headline is one colour and stands alone: nothing above it, no second tone, never set behind the handset. Keys and small print are lowercase; nothing is in capitals.
4. **Boxes and keys.** Made by their fill, never by a border, in the tones of the ground they stand on (no light tiles on the dark page). A key is a solid box with a lowercase word; the second thing to do is a word in the accent.
5. **Words.** The headlines are the founder's own lines. One statement and one short paragraph per section. The page asks the reader in: it is not finished, help build it, be part of it.
6. **The handset** (`src/model.js`, `src/inside.js`, `src/phone.js`). Lit like a product in a studio. Two ways of looking inside, after the two reference films:
   - **glass**: the back goes clear and what is under it is seen lit and in full detail (a board with tracks, pads and print, some 900 small parts in rows, chips with their marks, shield cans, sockets with gold pins, the cameras, the battery with its label). The lid over the processor lifts and its die shows in the accent.
   - **scan**: every part drawn as density, summed where parts overlap, edges found and drawn, the whole put through a palette (bone, thermal, spectrum, trace), with a slab that travels through the depth and lights what it passes.
7. **Everything that explains is 3D and in the same language**: the things the kernel flies and guards, the Mac and tether links, the phone to order, the laser bench (`src/specimens.js`, `src/bench.js`). No flat diagrams.
8. **Movement.** One strong ease-out, `cubic-bezier(0.2, 0, 0, 1)`; the handset follows the scroll on an exponential approach, rests while a chapter is read and moves between two. Nothing bounces.

## The order of the page

Opening → A kernel of proof (glass) → the chip (lid off, die) → Open source → Any app you want (the system playing on the screen, tiles arriving one after another) → Active defense (scan) → Violet OS, layer by layer (the scan stepping through Open RT, Sentinel, Violet Shield, seL4) → the kernel's size to scale and where it is used → Create and share apps → Community compute (stills changing through the scanner's picture) → Mac companion and reverse tether → Design your back (the laser bench; to `/laser/`) → Compare → Help build what comes next → Order ($99) → Questions → Be part of the future.

## Tools

- `tools/osfilm.mjs` then `swift tools/encode.swift research/osfilm public/film/os.mp4 60`: films the reference system in use (its clocks slowed three times while it is filmed, so the film has about 60 pictures a second).
- `tools/hands.py <green picture> <screen.png> <out.jpg> [mono]`: puts one of the system's screens onto a handset whose screen is plain green in a picture.
- `tools/frames.swift`, `tools/tile.py`: stills and a sheet from a screen recording. `tools/refs.mjs`, `tools/sheet.py`: study a reference page.

## What stands in for something not yet there

- The handset is modelled in code from published measures of the Moto G Play 2024. Its insides are a plausible layout for a phone of this class, not a teardown of the real one.
- The five pictures in `public/film/` (community) are generated; pictures of the phone in use are to come from the owner.
- "Ask" on the laser page is not connected to an agent: it reads the words and draws from seven things it knows how to draw.
- Checkout shows the form and sends nothing. "Help build what comes next" lists what the repository's own notes show as not yet working, plus what the founder named.
- In Compare, the other phones' rows are general statements, not measured.
