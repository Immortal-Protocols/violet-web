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
| `index.html`, `src/main.js`, `src/styles.css` | the landing page: the scrolled story and the sections |
| `src/look.js`, `src/ground.js` | colour modes (black, grey, cobalt), accents, scan colours; the grain under the page |
| `src/model.js`, `src/inside.js`, `src/phone.js`, `src/slices.js` | the handset: its outside, what is under the back, and the stage that shows it lit, as glass, taken apart, or as a scan; the slice of a head that moulds into it |
| `src/bench.js`, `laser/`, `src/laser.js`, `src/back2d.js` | the laser at work on the handset, and the page that designs the back |
| `src/scenes.js` | the 3D views of the sections: an app being made, the Mac and the phones round it, pairing, tether, the phone to order, the wall of phones |
| `src/drawings.js`, `src/machines.js`, `src/machine-*.js`, `lab.html` | the line drawings of the machines the kernel is used in, and a bench page to look at one |
| `tools/` | pictures of the page for checking it (`shot.mjs`), the films of the OS for the handset's screen (`buildfilm.mjs`, `osfilm.mjs`, `encode.swift`) |

How it should look and why is in `IDENTITY.md`.
