# Mulholland Drive · Dunes

Open `index.html` in a WebGL 2 browser. The game runs offline, with its models, typeface and audio embedded. Portrait framing applies on desktop too. The War Rig is the starting vehicle.

## How to play

- Use the white chevrons to choose a vehicle. A keyboard also supports the bracket keys.
- Tap **Day run** for **Night run** or tap again for daylight. A day start runs through a dust storm, deep blue night and dawn. A night start stays blue.
- Press either half of the screen to launch. Tap for a small drift, hold to tighten the turn, slide across the middle to change sides and release to accelerate. Keyboard controls are Left and Right or A and D.
- Hold a drift for about half a second at speed. When **Release to boost** appears, let go. A short surge carries you past a flanker or adds force to a ram. A sharp countersteer cuts the boost short. Give the engine a few seconds between boosts.
- Cover 1,800 metres to escape. Every reinforcement starts behind you. Watch which side the lead truck passes on. A horn signals that it has room to cut across. Turn away early or steer out of a pin. An impact costs momentum. The engine stalls only if the convoy blocks forward progress for about two seconds.
- The roof rider alternates rapid volleys and arcing firebrands automatically. The stars show pursuit intensity. Side contact scrapes wheels, knocks vehicles off line and damages pursuers.
- Use P to pause, resume or switch vehicles. Switching vehicles starts a fresh run. Leaving the tab pauses play. On the result screen tap either side to retry.

Launch a specific vehicle with `?vehicle=doof` or `?vehicle=peace&night=1`. The names and URL keys are listed in `fleet.js`.

## Garage

The 30 vehicles are stylized models for this game, based on the reference images, the [Warner Bros. gallery published by CBS](https://www.cbsnews.com/pictures/the-cars-of-mad-max-fury-road/) and a [production vehicle index](https://furyroadvehicles.blogspot.com/p/vehicle-list.html). The gallery covers the principal convoy and a selection of support vehicles. The color treatment takes cues from [Eric Whipp's account of the grade](https://lowepost.com/casestudies/mad-max-fury-road-r9/). All scenes are original.

- **Heavy vehicles** include the War Rig, Doof Wagon, People Eater, Mack, Car Carrier and Buzzard Excavator.
- **Racers and interceptors** include the Gigahorse, Peacemaker, Interceptor, Razor Cola, Buick, Prince Valiant, Cuda, Ploughboy and Firecar No 4.
- **Buggies, rods and pickups** include Plymouth Rock, Nux Car, Bigfoot, Polecat, Elvis, FDK, Cranky Frank, Dodge, Buggy 9, Tyre Medic, Bones, Rhino and Blitz Buggy.
- **Motorcycles** include The Scout and Jerry Can.

## Art and motion

The chassis and running gear are 3D geometry. `hardware.js` supplies the shared body panels, axles, spiked wheels, chrome and glass. `rigs.js`, `pursuers.js` and `outriders.js` assemble them. `fleet.js` animates the crew, running gear, flags, tracks, swinging poles and fire jets. The Doof Wagon percussionists in `pit.js` play to the score.

`sand.js` and `ink.js` shape the dunes, ramps, wind ripples, headlights and sky. `windtrail.js` places billows in world space so a drift leaves an arc. `game.js` handles a fixed 120 Hz driving simulation, pursuit paths and camera damping. The collision routine in `clash.js` tests oriented hulls, with separate bodies on each side of the trailer hitch.

The chase camera follows the direction of travel, with separate damping for the horizon and a longer view for trailers. Hard turns and boosts open gaps. The lead truck overtakes before committing to a physical turn, so a well-timed drift can leave it blocking the empty sand.

The collision solver locates the shared edge of two hulls, resolves normal and tangential impulses and applies torque about the contact. `scrap.js` buckles each vehicle's own metal, detaches indexed mesh sections and simulates bouncing wheels. A damaged wheel reduces grip. A rolling shell follows the ground under its changing support area. Wrecks can push the pack and start secondary crashes. An individual wreck can hit each vehicle only once.

## Sound and music

The main guitar performance is [The Wreck](https://opengameart.org/content/the-wreck) by [Zander Noriega](https://soundcloud.com/zander-noriega), used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The Dunes mix edits the track into seven eight-bar phrases at 160 BPM, adds percussion that follows pursuit intensity, and briefly makes room for impacts and horns. The album render uses a scripted progression. The game reacts to the live chase.

The release includes the encoded performance. `python3 cut-track.py --fetch` rebuilds `riff.js` with NumPy, curl and FFmpeg. The title screen starts decoding locally. If MP3 decoding is unavailable, the game can fall back to the previous live arrangement, Redline, with two electric rhythm guitars, picked bass and a bending solo in `band.js`.

- `score.js` runs the audio clock, the stereo backing and the percussion. The Doof Wagon flames and drum animation follow the same beat.
- `foley.js` maps the 30 vehicle profiles to horn chords, tuning and phrasing. Approach speed changes the pitch and proximity controls level and direction. A vehicle cutting across the escape route has priority.
- Impacts layer plate resonance, a second metallic transient and loose parts. Side contact adds a grinding loop with short hub clicks. The sounds follow the collision normal, mass, closing velocity and relative wheel motion.
- A loaded turn produces tire slip, a spray of grit and a shorter sound as grip returns. Sand rumble follows slope and speed. The tracked car has a separate running-gear loop.
- The speaker truck and fire cars use the same timing function for flames and sound. A continuous fire layer follows the closest burning vehicle. The two rapid attack phrases, heavy arcing effect and replies use separate layers.
- `audio.js` controls the Web Audio graph, including the soft peak ceiling and the music level. `bank.js` decodes the 59 additional buffers on demand. `reports.js` handles the existing 42 variations. No network access is needed during play.

The fallback guitar and bass notes come from [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The metal Foley includes Brian MacIntosh's [Metal Impact Sounds](https://opengameart.org/content/metal-impact-sounds) and [Mechanical Sounds](https://opengameart.org/content/mechanical-sounds). See `NOTICES.txt` for source credits and modifications.

The preprocessed bank is included. To recreate it, install Python 3 with NumPy 1.26.4 and SciPy 1.13.1, FFmpeg and curl. Run `python3 pressings.py --fetch` once and then `python3 pressings.py` for subsequent edits. Add `--listen` to write individual previews in `raw/`.

Run `npm run music` with Chrome and FFmpeg installed to render the standalone stereo performance, `./dist/Dunes - The Wreck.m4a`. It uses the same sequencer and a scripted rise through all five levels.

Run `npm run effects` to audition the sound effects without music in `./dist/Dunes - Sound Check.m4a`. The sequence plays four vehicle calls, two impacts, left and right sideswipes, dune drifts, flame pulses and the chase combat sounds. The script schedules the same game sounds in a stereo OfflineAudioContext.

## Build and check

Use Node.js 22. Run commands from the folder containing this file.

```sh
python3 -m pip install -r requirements.txt
npm ci
npm run build
```

The build writes `./dist/Mulholland Drive - Dunes.html`. The checks below use local Google Chrome and Playwright WebKit. Install the latter with `npx playwright install webkit`.

```sh
npm test
npm run touch
npm run transport
node sound-check.cjs
npm run chase
npm run runs
npm run stills
```

Run `npm run mix` to render only the synchronized game audio as `take.f32` and its event counts as `mix-events.json`. The input and playback clock are identical to the preview recording.

The touch test measures frame intervals for up to one minute in Chrome. The transport test checks stereo decoding, pause, resume and a fresh start in both Chrome and WebKit. The chase test compares three steering patterns across seven vehicles. `npm run runs` simulates the recorded War Rig route and an alternating drift route for every vehicle. It checks where reinforcements enter, continuity of their motion, overtakes and the escape goal. The stills test replays a fixed input sequence. Run `npm run garage` to render and drive each vehicle. Run `node review.cjs sample wk 0 3 12 28 48` after `npm run fixture` to inspect WebKit frames. The debug build has its own filename, `crossfire-test.html`. Only the release HTML belongs on a website.

To record the 56-second preview, install FFmpeg and run the following commands. The movie script replays the steering inputs from `controls.cjs`, saves a still and renders a separate stereo audio track.

```sh
npm run record
ffmpeg -loglevel error -i take.mp4 -f f32le -ar 48000 -ac 2 -i take.f32 -filter:a 'afade=t=out:st=55.5:d=0.5' -c:v copy -c:a aac -b:a 224k -metadata 'comment=The Wreck by Zander Noriega (https://soundcloud.com/zander-noriega), https://opengameart.org/content/the-wreck . Edited, rearranged, filtered and mixed with original percussion. CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ Edited excerpts from Gunshot Sounds by Tabasco (Vincent Sevedge) https://opengameart.org/content/gunshot-sounds CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ . Mechanical and metal sounds from Brian MacIntosh (CC0).' -movflags +faststart -y './dist/Mulholland Drive - Dunes.mp4'
```

## Credits

The models are original geometry. The surface detail comes from procedural material and lighting calculations. The supplied lettering sample provided the word and character contours. The Three.js license and audio credits appear in `NOTICES.txt` and in the applicable release HTML. The Crossfire mix includes edited excerpts of [Gunshot Sounds by Vincent Sevedge](https://opengameart.org/content/gunshot-sounds) and [Gun Reload Sound Effects by Brian MacIntosh](https://opengameart.org/content/gun-reload-sound-effects). The release includes every sound needed to play. To recut the source bank, install FFmpeg and run `python3 samples.py sounds.zip path/to/foley` with the original archive and the three individual Foley WAV files. Development references included the [Procedural 3D Cars](https://github.com/MengTo/Skills/blob/main/agent-skills/game-development/model-procedural-3d-cars/SKILL.md) and [Test Playable Web Games](https://github.com/MengTo/Skills/blob/main/agent-skills/game-development/test-playable-web-games/SKILL.md) skills.

## Contact sheet

Create the in-engine fleet photos with `npm run fixture` and `node lineup.cjs`. Use FFmpeg to assemble the rendered photographs.

```sh
ffmpeg -loglevel error -i plate-%d.png -vf 'tile=5x6:padding=6:margin=6:color=0x211b19' -q:v 2 -frames:v 1 -y './dist/Dunes - Fleet.jpg'
```
