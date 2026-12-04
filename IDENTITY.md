# Violet site: the visual identity, and where each part comes from

Run: `npm run dev` in this folder, then http://localhost:4420 (launch entry `violet-site`). Pages: `/` (the landing page), `/laser/` (design your phone's back), and three benches for work on the design: `/lab.html?d=drone` (one line drawing: drone, guard, sat, arm), `/desk-lab.html?d=mac` (mac, tower, otherPhone), `/studio.html?shot=back` (one still of the handset).

Every section below the story is a module of its own (`src/sections/<id>.js` and `.css`, loaded by `src/sections/index.js`, words in `src/content.js`) and comes in several layouts: the small "layout a b c" keys in each switch them, and so does a link (`?hero=b&apps=c&sel4=b&uses=c&store=b&community=d&connect=c&compare=c&source=b&build=d&order=b&faq=c&end=b`). Whole looks: `?theme=signal|paper|dots|xray|terminal|macro|mist|te`. `?stage=1` leaves the sections out. The brief the sections were built to: `research/round6/BRIEF.md`.

Pictures of any place: `node tools/shot.mjs <name> --at "0|3|#sel4|#order"` (a number is a chapter of the story: 0 the head, 1 the cut travelling, 2 the head become the chip, 3 kernel, 4 the whole handset, 5 glass, 6 taken apart, 7 to 10 any app, 11 active defense, 12 to 14 the layers, 15 the end; `#id` is a section; `!script` runs script first; add `--size 390x844 --scale 2` for a phone, `--look "mode=coal&accent=pink&uses=b&make=c&tiles=b&grain=heavy"` for a look, `--url …` for another page). In the page, `window.violet.phone` is the stage.

## Sources

| Source | What the site takes from it |
| --- | --- |
| The system on the phone (`../faceplate`, localhost:4410) | Type (Space Grotesk, Geist Mono), boxes without borders, the strong ease-out, the dot pictures, its own screens, and a film of it in use on the handset |
| teenage.engineering | One grotesk in light weights, lowercase keys and small print, a word in the accent as the second action, the grey ground with the intense accent, the product on plain grey with its pictures to choose from |
| apple.com (iPhone Air, iPhone 17 Pro, iPhone Duo) | A centred headline over the product; the product cut by the frame, near, turned, coming up from below into little light; a value with a word under it; a row of keys of which the lit one opens; a card for each phone in compare |
| The owner's two films | A phone turning to glass to show its insides; a scanner's picture travelling down through a head, cut by cut, with what is active in orange, and the head becoming another object (here: the handset's processor) |
| The owner's reference pictures of round six (`research/refs/round6/`) | The looks (paper and black dots, indigo on lilac, the green-black of the pixel picture, the warm black of the close-up, the pale grain); circles and dots; plain rows with a mark at the right; large full-width keys; the globe drawn in one line; the cart; the maps and contour drawings that are now the backs |
| The Stanford volume data archive | The head: a real MRI study of 99 slices ("MRbrain", public domain, source: University of North Carolina; credited in the footer). `tools/brainatlas.py` reads it; `tools/headatlas.py` re-cuts it across (seen from above, nose up) into 64 cuts on one sheet, `public/scan/head.jpg`: enlarged, the two halves of the study brought to one brightness, the side where the study ends short completed with the other side's outermost slices mirrored, what is left of the scalp above the eyes removed |
| The technical-drawing skills for three.js (craft3d, linejig; read, not installed) | Everything drawn in line: edges by crease angle, hidden lines removed per class of line, a fine line throughout |
| Natural Earth (public domain) | The land of the globe, as dots (`tools/landdots.py` → `src/land.json`) |
| The VioletOS repository | What the explainers say: the agent is asked in words and builds with a coding agent on the Mac; apps are shared as public repositories tagged for the store; pairing by a code; the phone goes online through another phone. The counts beside the globe are read from GitHub as the page loads |

Nothing of the reference pages' code, pictures or words is in the site.

## The rules

1. **Ground.** One shader under everything (`src/ground.js`): the ground's flat colour and a fine film grain (almost all of it the finest specks; strength in the look panel, "fine" by default). The grain lies under the content. The phone to buy and the questions stand on the grey ground (`.tone`).
2. **Colour.** `src/look.js`: ten grounds, seven accents, and eight whole looks, each taken from one of the owner's reference pictures. On cobalt and lilac there is one ink only (the accent is the ink). The "look" key in the bar is for choosing while the design is open; a link can set everything.
3. **Type.** Space Grotesk in weight 300 for anything large; Geist Mono for small exact print. A headline is one colour, stands alone (nothing above it), runs the width it needs and is never broken short. Keys and small print are lowercase; nothing is in capitals; nothing is numbered. The bar has the name and the order key, no menu.
4. **Boxes.** Components stand in boxes made by their fill (never a border), with one radius (14 px; 12 px for rows inside) and one padding. No shadows anywhere. The words of the story do not stand in a box.
5. **Composition.** Things stand on the thirds of the view and on the golden section (38.2 % / 61.8 %), text on the page margin; one focal point per view; much is near, cut by the frame, turned. Every section exists in three to five layouts that differ in idea.
6. **Words.** The headlines are the founder's own lines. One statement and one short paragraph per section. The page asks the reader in: it is not finished, help build it.
7. **The handset on the stage** (`src/model.js`, `src/inside.js`, `src/phone.js`, directed by `src/main.js`). One handset, fixed behind the page; pinned parts of the page (acts) tell it what to show.
   - **the opening** (`src/slices.js`): a real head cut across, large, the name of the system behind it (three settings). By the scroll the cut travels down through the head; then the head becomes the handset's processor, place by place (those places first where the two pictures are alike), with no fade of one picture into the other and no change of size; then the cut goes on through the chip to its solder balls. The picture lies on the processor of the handset itself, so when the eye pulls back the chip is on the board ("A kernel of proof."), and further back all of the handset is seen through, and then the thing itself stands there in little light.
   - **glass**: the back goes clear over the lit inside, near; light travels through the copper.
   - **apart**: it turns away and its thirteen layers come off one behind another, lit, their edges drawn fine, their names under them.
   - **film**: the real system on its screen; the scroll is the film's clock (three settings of the words and the handset).
   - **scan**: from the film to the scan in one turn (edge-on, the scan takes the handset's place); every part as density through a palette; the layers of the system light their own parts at one size while the eye goes across from one to the next, each with its colours coming in from the top behind a fine line; at the end the eye steps back.
   - **the back** (`src/back.js`): the tool in the page: choose a drawing, draw (mirrored), say it, or give a picture; a line of light writes it down the back; the handset turns under the hand.
   - **the close**: the handset once more, in three settings.
8. **Everything else that explains is drawn in fine line** in one pen (`src/drawings.js`) or set in type and dots; the phone system's own dot pictures are used as they are. The backs are drawn by code after the owner's sheet of maps (`src/patterns.js`).
9. **Movement.** One strong ease-out, `cubic-bezier(0.2, 0, 0, 1)`; the handset follows the scroll on an exponential approach. Nothing bounces, nothing flashes, nothing rattles.

## The order of the page (round nine; the soft component system of `DESIGN-SYSTEM.md`)

Violet phone (`#hero`, `?hero=a|b|c|d`) → security, three layers: seL4, Sentinel, Violet Shield (`#security`; the handset near, turning a little by the scroll; the left side as open containers a, collapsing containers b, one container with chips c; d is cards with stills) → where the kernel is used (`uses`) → what you can do (`can`: a one large card with a pill of arrows, b a row with paddles, c two and two) → An operating system built by a crowd (`source`: live counts from GitHub, a globe of dots; three layouts) → We need you (`build`: a list, b tiles, c a cloud of pills; every item with a sentence) → Design your phone's back (`laser`: the editor in the page; three ways the writing is shown: a raster, b trace, c cure) → Violet phone (`order`: a the cart after teenage engineering's, b, c) → Questions (`faq`).

Looks: `?theme=rams|stone|braun` (after Dieter Rams's Braun: ivory, warm grey, a warm brown-black, with the orange) beside the earlier ones; `?corners=square|soft|round|full` sets how round containers and keys are. The system's screens on every handset take the look's colours.

Not on the page any more, but kept in the project: the head that becomes the chip (`src/slices.js`), the kernel's size (`sel4`), the orb (`store`), community, Mac companion and tether (`connect`), compare, the back tool on the stage (`src/back.js`), the old editor page (`/laser/`). Rounds four and five can be looked at beside the current one: launch entries `violet-site-r4` (4422) and `violet-site-r5` (4421), checked out in `research/`.

## Tools

- `tools/shots.mjs`: the eight stills of the handset (`public/shots/*.webp`), rendered by the studio page from the same stage, with no ground of their own.
- `tools/buildfilm.mjs` then `swift tools/encode.swift research/buildfilm public/film/build.mp4 60`: films the reference system as the agent is asked for an app and the app arrives on Home. In "Create and share", your own words are set over the film's where they differ.
- `tools/brainatlas.py`, `tools/landdots.py`: the head's sheet of slices; the globe's land.
- `tools/osfilm.mjs`, `tools/frames.swift`, `tools/tile.py`, `tools/refs.mjs`, `tools/sheet.py`: a film of the system in use; stills from a recording; study of a reference page.

## What stands in for something not yet there

- The handset's insides are a plausible layout for a phone of this class, not a teardown of the real one. The handset is shown in graphite; the real Moto G Play 2024 is sold in blue.
- The steps and seconds beside the app being made follow the film and the repository's description; the lines in layout c of "Create and share" are written to match, not logged from a real build. The name given to a typed request is made from its words.
- "With the coding agent you already use" is the owner's statement; the repository today builds with Codex.
- Community compute is not in the repository yet; the scene shows the idea as the owner described it.
- The globe shows where the visitor is (from the clock's zone) and, at a key, places as it could look when many build it: those places are examples. The two counts are the repository's own.
- "Ask" on the laser page is not connected to an agent. Checkout shows the form and sends nothing. In Compare, the other phones' rows are general statements, not measured.
- The founder's proof claims are on the page as his copy; the repository's own notes say its seL4 configuration is not a verified one.
- The chip the head becomes is drawn (a plausible floor plan, wiring and ball grid), not the real processor's.
- "Say it" in the back tool is not connected to an agent: it chooses the nearest of the drawings and says so. The place for the Mac companion's film is empty until the owner's film is there (`CONNECT.mac.film` in `src/content.js`). The pictures of the phone to buy are stand-ins the owner will replace.
- The head scan is the only one in the project (256 by 256 by 99, from the 1990s). A newer study would be sharper; none is used because any download needs the owner's yes.
