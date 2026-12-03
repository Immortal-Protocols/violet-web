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
| `src/model.js`, `src/inside.js`, `src/phone.js` | the handset: its outside, what is under the back, and the stage that shows it lit, as glass, or as a scan |
| `src/bench.js`, `laser/`, `src/laser.js` | the laser bench and the page that designs the back |
| `src/specimens.js`, `src/reel.js` | the small 3D views and the picture reel |
| `tools/` | pictures of the page for checking it (`shot.mjs`), the film of the OS for the handset's screen (`osfilm.mjs`, `encode.swift`) |

How it should look and why is in `IDENTITY.md`.
