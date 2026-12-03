# Violet site: the visual identity, and where each part comes from

Run: `npm run dev` in this folder, then http://localhost:4420 (launch entry `violet-site`). Pages: `/` (the landing page), `/laser/` (design your phone's back), and three benches for work on the design: `/lab.html?d=drone` (one line drawing: drone, guard, sat, arm), `/desk-lab.html?d=mac` (mac, tower, otherPhone), `/studio.html?shot=back` (one still of the handset).

Pictures of any place: `node tools/shot.mjs <name> --at "0|3|#proof|#order"` (a number is a chapter of the story: 0 the head, 1 the mould, 2 the handset come up, 3 kernel, 4 chip, 5 taken apart, 6 any app, 7 active defense, 8 to 10 the layers; `#id` is a section; `!script` runs script first; add `--size 390x844 --scale 2` for a phone, `--look "mode=coal&accent=pink&uses=b&make=c&tiles=b&grain=heavy"` for a look, `--url …` for another page). In the page, `window.violet.phone` is the stage.

## Sources

| Source | What the site takes from it |
| --- | --- |
| The system on the phone (`../faceplate`, localhost:4410) | Type (Space Grotesk, Geist Mono), boxes without borders, the strong ease-out, the dot pictures, its own screens, and a film of it in use on the handset |
| teenage.engineering | One grotesk in light weights, lowercase keys and small print, a word in the accent as the second action, the grey ground with the intense accent, the product on plain grey with its pictures to choose from |
| apple.com (iPhone Air, iPhone 17 Pro, iPhone Duo) | A centred headline over the product; the product cut by the frame, near, turned, coming up from below into little light; a value with a word under it; a row of keys of which the lit one opens; a card for each phone in compare |
| The owner's two films | A phone turning to glass to show its insides; one scanner's slice travelling through an object while it moulds into another (the head and the handset) |
| The Stanford volume data archive | The head: a real MRI study of 99 slices ("MRbrain", public domain, source: University of North Carolina; credited in the footer). `tools/brainatlas.py` reads it; `public/scan/head.jpg` is its slices on one sheet |
| The technical-drawing skills for three.js (craft3d, linejig; read, not installed) | Everything drawn in line: edges by crease angle, hidden lines removed per class of line, a fine line throughout |
| Natural Earth (public domain) | The land of the globe, as dots (`tools/landdots.py` → `src/land.json`) |
| The VioletOS repository | What the explainers say: the agent is asked in words and builds with a coding agent on the Mac; apps are shared as public repositories tagged for the store; pairing by a code; the phone goes online through another phone. The counts beside the globe are read from GitHub as the page loads |

Nothing of the reference pages' code, pictures or words is in the site.

## The rules

1. **Ground.** One shader under everything (`src/ground.js`): the ground's flat colour and film grain (specks, grains and soft clumps, changing 24 times a second; strength in the look panel). The grain lies under the content. The phone to buy and the questions stand on the grey ground (`.tone`).
2. **Colour.** `src/look.js`: six grounds (void, black, coal, graphite; grey; cobalt, where the blue is alone) and six accents (orange, pink, green, acid, blue, bone). The "look" key in the bar is for choosing while the design is open; a link can set everything.
3. **Type.** Space Grotesk in weight 300 for anything large; Geist Mono for small exact print. A headline is one colour, stands alone (nothing above it), runs the width it needs and is never broken short. Keys and small print are lowercase; nothing is in capitals; nothing is numbered.
4. **Boxes.** Components stand in boxes made by their fill (never a border), with one radius (14 px; 12 px for rows inside) and one padding. The words of the story do not stand in a box. A row of boxes of which one is lit and opens is the way steps and lists are shown (`.steps`).
5. **Words.** The headlines are the founder's own lines. One statement and one short paragraph per section. The page asks the reader in: it is not finished, help build it.
6. **The handset on the stage** (`src/model.js`, `src/inside.js`, `src/phone.js`). One handset, fixed behind the page; pinned parts of the page (acts) tell it what to show. It is seldom whole and still: it is near, cut by the frame, turned, lit only along its edges, and the camera goes where the matter is.
   - **slice** (`src/slices.js`): the opening. One cut across a real head, travelling through it, with what is active in the accent; it moulds into the handset's own cut (both go soft and flat, run into one another, come out sharp).
   - **come up**: out of the scan the handset rises from below into little light.
   - **glass**: the back goes clear over the lit inside; the lid over the processor lifts, light travels through the copper.
   - **apart**: it lies down and its thirteen layers rise off one another as a line drawing of itself.
   - **film**: the real system on its screen; the camera goes to the request, the agent at work, the tile arriving.
   - **scan**: every part as density through a palette, drawn fine; the scanner's light stays inside it; the layers of the system light their own parts while the camera goes to them.
   - **laser** (second act): the bare back; a line of light writes the drawing as far as the scroll has gone; then the surface seen close and low.
7. **Everything else that explains is drawn in line** in one pen (`src/drawings.js`): the machines the kernel is used in, our own handset among them, the Mac, the mast, the other phone (`src/machine-*.js`), with the part that matters in the accent. Small squares in the accent are what travels. The globe is of the same hand.
8. **Movement.** One strong ease-out, `cubic-bezier(0.2, 0, 0, 1)`; the handset follows the scroll on an exponential approach. Nothing bounces, nothing flashes, nothing rattles.

## The order of the page

A head becomes the handset → Be part of what a phone becomes → A kernel of proof → the chip → Open source (taken apart, drawn) → Any app you want (made as you watch, step by step) → Active defense → Violet OS, layer by layer → the kernel's size to one scale (3,000 squares against one) → where the kernel is used (three layouts) → Create and share apps (type your own; three layouts) → Community compute → Mac companion and reverse tether → Design your back (the laser, by the scroll; to `/laser/`) → Compare → Not finished, not ours alone (how to take part; the globe) → What gets built next (three layouts) → Violet phone (its pictures, what you get, $99; on grey) → Questions.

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
