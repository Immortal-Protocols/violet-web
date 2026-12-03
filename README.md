# violet-web

The site for Violet OS and the Violet phone: the landing page (`/`) and the page where you design your phone's back (`/laser/`).

```sh
npm install
npm run dev      # http://localhost:4420
npm run build    # static site in dist/
```

No framework: Vite, three.js, plain modules.

| File | What it is |
| --- | --- |
| `index.html`, `src/main.js`, `src/styles.css` | the landing page: the two pinned acts (the story, the laser) and the sections |
| `src/look.js`, `src/ground.js` | grounds, accents, grain, scan colours, and which layout each section with several is shown in; the film grain under the page |
| `src/model.js`, `src/inside.js`, `src/phone.js`, `src/slices.js` | the handset: its outside, what is under the back, the stage that shows it (lit, as glass, taken apart as a drawing, as a scan, under the laser), and the slice of a real head that moulds into it |
| `src/scenes.js` | the views of the sections, drawn by one renderer: an app being made on the handset, and the scenes in line (community, pairing, tether) |
| `src/drawings.js`, `src/machines.js`, `src/machine-*.js` | everything drawn in line: the pen, the machines the kernel is used in, the Mac, the mast, the other phone |
| `src/bench.js`, `laser/`, `src/laser.js`, `src/back2d.js` | the page that designs the back |
| `lab.html`, `desk-lab.html`, `studio.html` | benches: one line drawing, or one still of the handset, at a time |
| `public/scan/head.jpg` | 99 slices of an MRI of a head (the "MRbrain" study, public domain, source: University of North Carolina, from the Stanford volume data archive) |
| `tools/` | pictures of the page for checking it (`shot.mjs`), the stills of the handset (`shots.mjs`), the film of the OS (`buildfilm.mjs`, `encode.swift`), the head's sheet (`brainatlas.py`), the globe's land (`landdots.py`) |

How it should look and why is in `IDENTITY.md`.
