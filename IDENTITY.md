# Violet site: the visual identity, and where each part comes from

Run: `npm run dev` in this folder, then http://localhost:4420 (launch entry `violet-site`). Pages: `/` (the landing page), `/laser/` (design your phone's back), `/lab.html?d=drone` (a bench for one line drawing: drone, guard, sat, arm).

Pictures of any place: `node tools/shot.mjs <name> --at "0|1|2|#proof|#order"` (a number is a chapter of the story: 0 opening, 1 kernel, 2 chip, 3 open source, 4 any app, 5 the brain, 6 active defense, 7 layers; `#id` is a section; `!script` runs script first; add `--size 390x844 --scale 2` for a phone, `--look "mode=grey&accent=te&text=box"` for a look, `--url http://localhost:4420/laser/` for another page). In the page, `window.violet.phone` is the stage (for example `violet.phone.turnTo(3.5)` to see the back in the opening).

## Sources

| Source | What the site takes from it |
| --- | --- |
| The system on the phone (`../faceplate`, localhost:4410) | Type (Space Grotesk, Geist Mono), boxes without borders, the strong ease-out, the dot pictures, its own screens, and films of it in use on the handset |
| teenage.engineering | One grotesk in light weights, lowercase keys and small print, a word in orange as the second action, the cart, the grey ground with the intense orange, words in a box of the ground's fill |
| apple.com/lae/iphone-duo | One clear statement per section with one picture; "take a closer look" (a row of keys, the lit one opens to say what it is: the layers); compare in columns with a value and a word under it |
| analogue.co/pocket | Black ground, see-through hardware |
| The owner's pictures and recordings | A phone turning to glass to show its insides; one scanner's slice travelling through an object while it moulds into another (the brain and the handset); exploded hardware; a chip held in fingers; the film look |
| The technical-drawing skills for three.js (craft3d, linejig; read, not installed) | The machines as line drawings: edges by crease angle, hidden lines removed per class of line, a heavier line for the outline |
| The VioletOS repository | What the explainers say: the agent is asked in words and builds with a coding agent; apps are shared as public repositories tagged for the store; pairing by a code; the phone goes online through another phone |

Nothing of the reference pages' code, pictures or words is in the site.

## The rules

1. **Ground.** One shader under everything (`src/ground.js`): the ground's flat colour and film grain, nothing else. The grain lies under the content. From Order to Questions the page stands on the grey ground (`.tone`), then returns to black for the end.
2. **Colour.** `src/look.js`: three grounds (black, the default; grey with the intense orange; cobalt, where the blue is alone) and three accents. The "look" key in the bar is for choosing while the design is open; `?mode=grey&accent=te&scan=thermal&text=box` sets them by link.
3. **Type.** Space Grotesk in weight 300 for anything large; Geist Mono for small exact print. A headline is one colour and stands alone: nothing above it, no second tone, never set behind the handset, and a short one is never broken. Keys and small print are lowercase; nothing is in capitals. Nothing is numbered.
4. **Boxes and keys.** Made by their fill, never by a border, in the tones of the ground they stand on. A key is a solid box with a lowercase word; the second thing to do is a word in the accent.
5. **Words.** The headlines are the founder's own lines. One statement and one short paragraph per section. The page asks the reader in: it is not finished, help build it, be part of it.
6. **The handset** (`src/model.js`, `src/inside.js`, `src/phone.js`). A rebuild of the Moto G Play 2024: the back is one moulded surface from which the camera's island rises at the corner, two rings, the small print beside them. The drawing on the back covers all of it, the island too; in the opening the handset stands alone in the middle and shows another drawing each time it comes round. Ways of seeing it:
   - **glass**: the back goes clear and what is under it is seen lit (boards with copper, pads and print; some 1,300 small parts; chips, shield cans with their holes and codes, sockets with gold pins, tape, the battery with its label). The lid over the processor lifts, its die shows, and light travels out from it through the copper.
   - **apart**: cover, cameras, boards, battery, frame and display drawn out in a row.
   - **scan**: every part drawn as density (boards by their copper, chips by their solder balls, the battery by its wound layers), summed, edges found, put through a palette; the scanner's sheet travels along it; the parts of one layer of the system are lit in turn; something goes wrong, is seen, held and stopped.
   - **slice** (`src/slices.js`): one cross-section of a head, the slice travelling through it, which moulds into the handset cut by depth.
7. **Everything that explains is the thing itself, in 3D**: the handset with the real system on its screen (films in `public/film/`), a Mac built to measure, the laser. The machines the kernel is used in are line drawings seen through, with the part that runs on the kernel in the accent (`src/drawings.js`, `src/machines.js`, `src/machine-*.js`). No flat diagrams.
8. **Movement.** One strong ease-out, `cubic-bezier(0.2, 0, 0, 1)`; the handset follows the scroll on an exponential approach, rests while a chapter is read and moves between two. Nothing bounces, nothing flashes.

## The order of the page

Opening → A kernel of proof (glass) → the chip (lid off, die, light through the copper) → Open source (taken apart) → Any app you want (the film of an app being made, its steps beside it as they happen) → Active defense (a brain's slice moulds into the handset's scan; something is caught) → Violet OS, layer by layer (Open RT, Sentinel, Violet Shield, seL4, each lighting its own parts) → the kernel line by line (two boxes of 10,000 lines at one scale) and where it is used → Create and share apps (try it: ask, watch it made, share it) → Community compute (one Mac, the phones of a group) → Mac companion and reverse tether → Design your back (the laser; to `/laser/`) → Compare → Missions → Order ($99, on grey) → Questions → Be part of the future (a wall of phones that lean to the pointer).

## Tools

- `tools/buildfilm.mjs [id] [words] [name] [folder]` then `swift tools/encode.swift research/<folder> public/film/<name>.mp4 60`: films the reference system as the agent is asked for an app and the app arrives on Home (the shell's own objects are reached by adding one line to its module as it loads; the reference is not changed). `tools/osfilm.mjs`: a film of the system in use.
- `tools/frames.swift`, `tools/tile.py`: stills and a sheet from a screen recording. `tools/refs.mjs`, `tools/sheet.py`: study a reference page.

## What stands in for something not yet there

- The handset's insides are a plausible layout for a phone of this class, not a teardown of the real one. The handset is shown in graphite; the real Moto G Play 2024 is sold in blue.
- The steps and seconds beside the app being made follow the film and the repository's description of what the agent does; they are not measured from a real build.
- The Mac's screen is a plain window with the companion's own words, not a picture of the real app. The other phone in "reverse tether" is a plain handset.
- "Works with the coding agent you already use" is the owner's statement; the repository today builds with Codex.
- Community compute is not in the repository yet; the scene shows the idea as the owner described it.
- "Ask" on the laser page is not connected to an agent. Checkout shows the form and sends nothing. In Compare, the other phones' rows are general statements, not measured.
- The founder's proof claims are on the page as his copy; the repository's own notes say its seL4 configuration is not a verified one.
