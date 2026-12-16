# Sunslip

Race four pilots along a 9.18 km course. Your ship follows the ground automatically. Aim between the red flags to refill boost. A pass through the centre gives you a bigger burst. Follow a rival closely to build charge in their slipstream, then pull out before you hit their tail. Your finishing position depends on who crosses the chequered line first.

## How to play

Open `dist/Sunslip.html` in a current browser. It contains the whole game and runs offline. Best time and sound preferences are saved on the device when storage is available.

- Press Space or Enter to start, or click the scene.
- Steer with A and D or the left and right arrows. Hold Space or W to boost. Hold S to brake.
- On touchscreens, tap to race. Drag sideways anywhere on the course to bank. Keep your finger down and slide up to boost or down to brake. Lift to coast.
- Press P or Escape to pause and resume. Use M to toggle sound. Touch controls for pause and sound are available from the top right.
- After finishing, tap Race Again or press Space. Choose Title to return to the starting screen.

## Build

Run commands in this folder. Files are written to `dist/`. Python 3.9 or newer is recommended.

- `python3 build.py web` builds the standalone HTML with an embedded WebAssembly module. It uses Violet Agent's toolchain if present. Otherwise it expects Clang with the wasm32 target and wasm-ld on PATH.
- `python3 build.py phone` builds and validates `Sunslip.vbdl` for the 720 × 1600 Violet display. This uses Violet Agent on macOS. Set VIOLET_AGENT_APP if the app is outside /Applications.
- `python3 build.py web phone` builds both editions.

## Checks and capture

- After the web build, run `bash checks.sh` with Clang, sanitizers and Node 20 or newer. It runs seven simulated pilots, checks the portrait framebuffer and native controls, and drives the browser entry point with simulated touch and keyboard events. It also checks race completion, restart and best-time persistence.
- `bash film.sh` renders a complete scripted race through the game engine with stereo sound at 960 × 540 and 60 fps. It requires Clang and FFmpeg with libx264. It writes Flight.mp4 and a contact sheet to this directory. The scripted pilot is confined to film.c.

## Source guide

The game uses a fixed 120 Hz simulation, a software depth buffer and original procedural geometry. No external assets or services are required for gameplay.

- engine.c and maths.h define the terrain, racer state and geometry.
- race.h handles rivals, boost, suspension, banking, contact, drafting and scoring.
- raster.h, planet.h, hangar.h and vapor.h draw the course, sky, aircraft, pilots, shadows and wakes.
- type.h draws bitmap lettering and positions controls for each screen size.
- pilot.h handles input and state transitions. sound.h synthesizes the engines and event sounds.
- shell.html hosts the browser game and communicates with Violet when embedded. phone.c handles native touch, display, sound and storage. The archive contains the game independently of the Violet launcher.
