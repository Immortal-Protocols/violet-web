// The numbers of the interactions, as data. Nothing is imported here.
//
// The owner, round 21: "all things you design have to be designed in a way so it's super easy to transfer that to the
// working OS on the phone ... exactly like you build it in this preview." So what an interaction is made of is not
// buried in the code that draws it here: every threshold, spring and time of an interaction stands in this one file,
// the reference reads it from here, and `node tools/export-handoff.mjs` writes it out as handoff/data/interactions.json
// for the port to read. A value changed here changes the reference and the port's data together.
//
// Springs are { response (seconds), dampingRatio }: x'' = -(2π/response)² (x - target) - 2·dampingRatio·(2π/response)·x'.
// Lengths are logical px on the 360 × 800 screen; speeds are px a second.

// (round 37 l) what every cut of the light round the edge shares; edgeAround.styles explains each number
const LIGHT = { form: 'light', rows: 1, gap: 0, first: 0, pitch: 2, core: [1.2, 2.6], body: [3, 10], bloom: [8, 28], bodyAlpha: 0.55, bloomAlpha: 0.26, hot: 0.3,
  hues: [-18, 0, 22], lights: [-0.06, 0, 0.1], cfreq: 0.0032, flow: 0.05, flowGain: 0.3, attack: 30, release: 7, gain: 1.2, global: 0.35, travelAmt: 0.45, travel: 900, fade: 0.15,
  restAll: 0.12, rest: 0.25, breath: 0.12, up: 28, down: 6, envUp: 30, envDown: 6, dark: [1.6, 0.1] };

// (round 37 q) what the liquid forms that pour out of the droplet share; edgeAround.styles explains each number
const POUR = { form: 'liquid', mode: 'pour', pour: true, rows: 1, gap: 0, first: 0, pitch: 2, spread: 1.9, curve: [0.42, 0, 0.18, 1], leave: 1.4, leaveCurve: [0.25, 0.05, 0.2, 1], film: 6, tip: 240, reachMax: 1,
  neck: [56, 130], floor: 0.2, blur: 30, travel: 320, speedGain: 1.8, up: 22, down: 9, envUp: 30, envDown: 10, stretch: 1.6, fillet: 24, filletGrow: 1.5, ease: 3, easeR: 4, amp: 6, wave: [400, 260], speed: 70, fall: 0, drop: { calm: true, out: 3.5, half: 4, dots: 1.25 } };

export const INTERACTIONS = {
  // A page that comes from the right (a note, a settings page) and goes back there.
  // Measured in UIKit (iOS 27.0 simulator runtime, -[_UINavigationParallaxTransition
  // _animateOrCreatePropertyAnimatorForTransition:]): a spring with damping ratio 1 and response = the transition's
  // duration, and +[_UINavigationParallaxTransition defaultSlidingTransitionDuration] is 0.35.
  push: {
    // (round 27: a page moves on the one movement, `glide` below. These two are what it moved on before, kept as a record)
    spring: { response: 0.35, dampingRatio: 1 },
    thrown: { response: 0.4, dampingRatio: 0.8 },
    flick: 300,                                          // the speed from which a release counts as thrown
    under: 0.3,                                          // what lies under moves the other way by this share of the page's travel
    dismiss: 0.5,                                        // dragged back and let go: it leaves if where it would come to rest is past this share of the width
  },
  // Power off (round 23). One key in the full red: its words at the left, the power icon at the right; beside it a
  // square key with a cross, which is Cancel. Two ways to say yes, to choose between (the setting `powerWay`):
  //   hold   (in use) the key is held for three seconds and a bar in a deeper red grows over it from the left, by the
  //          clock: time passes in a straight line, so the bar does too. Let go before the end and it is gone quickly.
  //   slide  a finger is drawn across the key to the right and the same bar follows it, one to one.
  power: {
    height: 81,                                          // a key's height; the cross beside it is a square of the same
    key: 'fault', bar: 'fault-level', print: 'on-fault',
    holdAtEnd: 0.35,                                     // how long the full bar stands before the phone acts
  },
  hold: {
    seconds: 3,                                          // held this long, the phone powers off
    back: 0.2,                                           // let go before: the bar leaves in this time (ease-out)
    ticks: [1, 2],                                       // a tick at each full second on the way
    words: ['Hold to power off', 'Keep holding', 'Powering off'],
  },
  slide: {
    complete: 0.5,                                       // let go with the bar over this share of the key: it powers off
    flick: { share: 0.3, speed: 150 },                   // or over this share while still moving right this fast
    home: { response: 0.3, dampingRatio: 1 },            // let go before: the bar goes back on this spring, from the finger's speed
    through: { response: 0.28, dampingRatio: 1 },        // let go after: it goes on to the end
    words: ['Slide to power off', 'Let go', 'Powering off'],
  },
  // The soft edge on Home: what scrolls under the top edge is blurred more and more toward the edge. Round 22: blur
  // alone ("it shouldn't be a white gradient thing, it just should be a gradient background blur"), and at the top
  // only: at the bottom Home simply ends where the glass ends.
  softEdge: {
    // Round 26, "glass": a real blur of what scrolls under the top edge of Home, strong under the status bar and thinning
    // out below it; nothing laid over it. (Round 23's blur of 10 was not seen; round 24's tint read as "a light gradient".)
    height: 64,                                          // the status bar's 36 and 28 of run-out: the build of rounds 18 to 21 again (round 30)
    rest: 36,                                            // at rest it is as high as the status bar alone: no tile reaches there
    appears: 24,                                         // over the first 24 of scrolling it grows from `rest` to `height` (the layers keep their shares of whatever height it has)
    // Round 27: it is never faded in. (A layer that is not fully opaque is a new backdrop: the blurs inside it then
    // blur nothing. That is why it was "not reliably working": a Home that scrolled less than 24 had no blur at all.)
    // For the port: the same, the radius of a row is radiusAt(row × 80 / the height it has now); no opacity anywhere.
    // in the reference: six layers over one another, each blurring what is behind it (so they add up) and masked: solid from the top edge to `solidTo` of the height, gone at `goneAt`
    // Round 30: the four layers of rounds 18 to 21, number for number ("like we had it once in one of the early blur
    // builds ... more up top and progressive"). Each stronger layer reaches much less far down: strong only in the top 18.
    layers: [{ blur: 1.5, solidTo: 0.62, goneAt: 1 }, { blur: 4, solidTo: 0.44, goneAt: 0.82 }, { blur: 10, solidTo: 0.28, goneAt: 0.64 }, { blur: 22, solidTo: 0.12, goneAt: 0.46, saturate: 1.1 }],
    // for a renderer that blurs once: the radius by distance from the top edge (px → Gaussian sigma-like radius), straight lines between. And how to afford it: the band is 360 × 80 logical; blur it at a quarter of the resolution (three passes of a box), and take each row from the sharp picture and the blurred one by its radius / 30.
    radiusAt: [[0, 24], [8, 24], [18, 16], [29, 6.5], [41, 2.4], [52, 0.7], [64, 0]],   // (the share of the blurred picture in a row is radius / 24)
    saturate: 1.1,
    tint: [[0, 0.46], [0.36, 0.3], [0.78, 0]],            // only for the other choice, topEdge: frost
  },

  // Meld, the game (round 25). Its rules and numbers are the phone's own, read from its source
  // (github.com/wonderdawg/violetos-meld, src/main.rs), here in logical px (half the phone's): the vessel is 314 wide
  // and everything is scaled with the width the vessel really has.
  meld: {
    vessel: { width: 314, height: 526, line: 41, hold: 25 },   // the line lies 41 under the vessel's top; the sphere in the hand hangs 25 over the top
    // the eleven kinds: name, radius, points for making one
    tiers: [['Seed', 12, 2], ['Berry', 16, 6], ['Apricot', 20.5, 12], ['Citron', 25.5, 20], ['Matcha', 31, 30], ['Lagoon', 37, 45], ['Cobalt', 43.5, 65], ['Iris', 51, 90], ['Rose', 59, 120], ['Moonstone', 68, 160], ['Solaris', 78, 250]],
    // what is handed out, in per cent for the kinds from Seed upward, by the largest kind this run has reached
    hands: [[0, [39, 36, 25]], [3, [33, 30, 23, 14]], [5, [28, 27, 22, 15, 8]]],
    gravity: 890, restitution: 0.2, damp: 0.9975, substeps: 4, iterations: 6, cooldown: 0.36,
    chain: { time: 1.15, most: 6 },                              // a meld within this time of the last counts once more, up to six times
    supernova: 1000,                                             // two of Solaris: this many points, times the chain (at most 4)
    line: { settle: 0.9, ends: 2.2, forgives: 2.5 },             // a sphere older than `settle` over the line counts up; at `ends` the run is over; under the line it counts down this many times as fast
    // Their colours are the phone's own (violetos-meld, TIERS), kind by kind: the light on it, its body, its shade, and
    // how strongly it glows. (Round 25 drew them without colour, as balls in halftone. The owner: "the dot design is
    // wrong ... should just be the circles, maybe with grainy gradients, in different shades and beautiful colours".)
    // Round 29 ("the grain and noise too much and colours not really dope, looks like candy"): the kinds keep their
    // hues (their names say them) but the colours are matt and a little dusty, and there is no shine: a sphere is
    // one soft gradient from its lighter tone at the upper left to its deeper tone at the lower right, through its
    // body in the middle. Only Solaris glows, and Moonstone faintly. (Round 27 used the phone's own glossy three.)
    colours: [['#F6F1E6', '#E6DDCB', '#D2C7B0', 0], ['#F6D3C8', '#EBAE9B', '#DC8B74', 0], ['#FFC59A', '#FF9A57', '#F47A2C', 0], ['#F6E59A', '#EBCB52', '#D9AE22', 0], ['#D5DDA6', '#AEBE72', '#879C4C', 0], ['#B9DCD5', '#7DB9B1', '#4C968E', 0], ['#9DB6F8', '#5C84EE', '#2F5BDD', 0], ['#C8BEEF', '#9684DA', '#6C57C2', 0], ['#E3A9BB', '#C46C89', '#9C3F60', 0], ['#F2F3F4', '#D5DAE0', '#B1B9C4', 0.12], ['#FFE08A', '#FFA838', '#FF5A14', 0.3]],
    // A sphere is a circle and nothing else: one gradient from where the light meets it (`light`, in radii from its
    // centre) through its body (at `body` of the way) to its shade (at `reach` radii), and over it a grain: every
    // `cell` of it a speck, lighter or darker by chance, at most this strong. The grain turns with the sphere as it
    // rolls; the light stays. A kind that glows has a soft ring of its light around it, out to `glow` radii.
    // `across`: the gradient runs along the diagonal from this many radii before the centre to as many past it. The grain
    // is barely there (it shows that a sphere turns, no more).
    look: { across: 0.85, grain: { cell: 0.6, light: 0.06, dark: 0.05 }, glow: 1.3 },
    // A meld, so that it is felt (round 27: "merging together should feel more satisfying and have even more felt
    // impact"). In this order:
    //   gather   the two are drawn sliding into the place where they met and shrinking, for this long
    //   hold     at the same moment everything in the vessel stands still: `hold[0]` s, more by `hold[1]` for every
    //            kind and `hold[2]` for every step of a chain, at most `hold[3]`. A flash of light stands there
    //   pop      then the new sphere springs up from `from` of its size (a spring: stiffness, damping; it goes past
    //            its size once and comes back), a ring in its light runs out from `ring.from` to `ring.to` of its
    //            radius and thins away, and drops of both colours are thrown
    //   nudge    every sphere within `reach` radii is pushed away from it and comes back on a spring. Only drawn: the
    //            game's own physics is not touched
    //   shake    the vessel: 2 and 1 more for every kind, 1.6 for every step of a chain, at most 10
    // Round 29 ("the merging animation feels delayed and worse than before"): nothing waits. There is no hold and no
    // flash; the new sphere is there at once and springs up as it did in round 25, a little quicker; the two that met
    // are only a trace for 0.07 s. What stays from round 27: the ring of light, drops in both colours, the neighbours
    // pushed aside (gentler), the note.
    impact: { gather: 0.07, hold: [0, 0, 0, 0], pop: { from: 0.5, speed: 7, stiffness: 320, damping: 19 }, flash: 0, ring: { from: 0.85, to: 1.95, time: 0.38, width: 0.2 }, nudge: { reach: 2.8, speed: [110, 22, 30], stiffness: 340, damping: 24 }, shake: [1.4, 0.9, 1.2, 8], drops: [8, 2, 3, 28] },
    // and heard: one soft note for a meld. The larger the kind the lower (from `high` Hz for Seed down an octave to
    // Solaris); every step of a chain is one step higher on the scale `steps` (in semitones), so a chain climbs.
    sound: { high: 392, steps: [0, 2, 4, 7, 9, 12], from: 1.7, falls: 0.05, time: 0.26, gain: 0.16 },
    feel: { drop: 'press', land: 'tick', meld: 'commit', chain: 'success', fresh: 'success', line: 'warning', end: 'error' },
  },
  // ONE MOVEMENT for everything that opens or closes (round 27, the owner: "some closing and opening animations still
  // look random and not smooth, easing not made perfectly snappy and smooth"). There were ten curves: springs of
  // 0.26 to 0.44 s, some with a bounce (a page thrown shut, search after a pull, a notice arriving, the agent's
  // strip), most starting from standstill. Now there is one, the curve the owner chose for a tile that changes its
  // size: x(t) = 1 − e^(−t / tau). Full speed at the first frame, a long soft end, never past its place.
  //   what      an application out of its tile and back · a page from the right and back · a sheet · a menu · the
  //             keyboard · search · a notice out of the island · the agent's strip and its screen
  //   open      tau 0.085 s      close   tau 0.07 s (what leaves is a little quicker than it came)
  //   a hand    let go while moving faster than the curve begins ((the way to go) / tau), tau is shortened until the
  //             curve begins at the hand's speed, but not under `least`. No jump in speed, and no bounce: nothing
  //             goes past its place and comes back
  //   as a spring: response 2π·tau, damping ratio 1, initial speed (the way to go) / tau. In the reference: glideTo()
  //             in src/motion/spring.js; the numbers are the tokens motion.glide
  // What keeps its own spring: a key going down (press), a thing carried and let go (a tile back to its place, the
  // island's dip: snap, throw), the power key's bar.
  glide: { open: 0.085, close: 0.07, least: 0.04 },
  // The agent's screen opened by a touch: x(t) = 1 − e^(−t / tau), the same curve as a tile that changes its size.
  // (As a spring: response 2π·tau, damping ratio 1, and a starting speed of 1 / tau of the way a second.)
  // The agent's screen opens on APPLE'S OWN SPRING for a surface that covers the screen (round 30b, the owner: "the
  // animation of opening the agent sucks, takes so long for the bottom edge to reach the full screen; use REA to reverse
  // engineer from Apple to get a smooth animation and easing here that feels better and more snappy and smooth at the
  // same time"). Measured in iOS 27.0 (the simulator on this Mac, 3 December) with a probe that presents a view over
  // the whole screen and reads UIKit's own animation and the place of the layer at every frame
  // (docs/research/ios-cover-probe.swift): UIKit runs a CASpringAnimation on `position` with mass 3, stiffness 1000,
  // damping 500 for 0.5 s, the same for presenting and dismissing, for a full screen and for a sheet. What the layer
  // then does (`measured`: ms after it began → share of the way) is, to a thousandth, a critically damped spring of
  // the natural frequency √(1000 / 3) = 18.26 /s, started from rest:
  //   spring   response 0.344 s, damping ratio 1, initial speed 0 (or the hand's, when it is thrown)
  //   so       half the way after 67 ms, 92 % after 200, 99 % after 333, at rest before 500. A soft first frame, then
  //            fast, then it is there: it does not creep. (Round 29's exponential with tau 0.12 had 8 % of the way
  //            still to go at 300 ms, and that is the bottom edge that "takes so long".)
  // One rectangle, every side on that one spring: from the droplet beside the power key (below) to the whole screen.
  // For most of the way it is a plain dark surface, as the droplet was: what is on it is seen only from `seenFrom` of
  // the way and whole at `wholeAt`, and grows from `scaleFrom` of its size, hung from where the droplet is.
  // Round 33 ("the closing animation should have a stronger easing ... both for tapping the button and for double
  // tapping the power key: this suction-in animation we have, but with a stronger easing curve, a more snappy and
  // smooth feel"): CLOSING is not Apple's spring from rest (a soft first frame) but the exponential curve at full
  // speed from the first frame, `closeTau`: 63 % of the way back after 75 ms, 95 % after 225. The liquid is sucked
  // back into the edge.
  // Round 34 ("I don't want it to close in two ways [steps]. I want this to be one fluent motion ... more like it was
  // on the double tap"): closing is ONE movement and nothing follows it. The key on the agent's screen: the liquid
  // runs back to the droplet's resting shape and is still. The power key pressed twice: the screen runs back into the
  // liquid WHILE the liquid runs back into the edge, both on this curve, so everything goes into the edge without a
  // stop on the way. (Round 33 stopped at the droplet, wobbled, and only then let it go.)
  agentOpen: { spring: { response: 0.344, dampingRatio: 1 }, closeTau: 0.075, seenFrom: 0.88, wholeAt: 0.995, scaleFrom: 0.96,
    measured: [[0, 0.08], [17, 0.19], [33, 0.3], [50, 0.42], [67, 0.52], [83, 0.6], [100, 0.68], [133, 0.79], [167, 0.87], [200, 0.92], [250, 0.962], [300, 0.983], [350, 0.992], [400, 0.996], [483, 1]] },
  // The droplet beside the power key: what opens the agent's screen (round 30b: "remove the dynamic island from the top;
  // we now should have the new edge gesture from which we open the agent view"). The gesture and its numbers are the
  // phone's own, built there for the owner (system/compositor/status_band.rs, `droplet`; after Apple's Camera
  // Control): a black shape that stands out of the right edge beside the key while the agent is there, black on every
  // theme, with a fillet where it meets the edge.
  //   keyY, keyLen   the power key on the Moto G Play: the middle of it and its length along the edge
  //   out            how far the droplet stands out of the edge at rest · corner: of its two free corners · fillet: the
  //                  hollow curve where it runs into the edge
  //   pulled         it follows the finger in, one to one, and is longer by `swell` of what it has been pulled
  //   commit, flick  pulled this far in, or let go moving in this fast (px/s), it becomes the agent's screen
  //   pushAway       pushed back toward the edge by this much, the agent goes
  //   shape          the spring it appears, returns and leaves on · hint: it swells once by `hintBy` when the agent
  //                  has answered and its screen is not open (this was the island's "pull down")
  // Round 32 ("the edge kind of looks meh, it just sits there like a button. I want it looking like in my reference,
  // this smooth and fluent liquid; also the thing should move to give an indication that you can drag it; also closing
  // it looks weird once the agent view is visible"). It is a LIQUID now, not a box with rounded corners:
  //   shape     a flat middle (`plateau` long) and two long S-shaped shoulders that run into the edge without any
  //             corner. A shoulder is `shoulder` long and longer by `shoulderGrows` for every px the liquid stands out;
  //             its curve is a cubic whose two handles lie on the edge and on the line of the plateau (`ease`: how
  //             far along the shoulder each handle sits), so both ends are tangent: no kink anywhere
  //   alive     it breathes (`breath` px in and out, `breathRate` rad/s) and every `beckonEvery` s it bulges in once
  //             as if pulled (a kick of `beckon` px/s on the spring `wobble`) and wobbles back: "you can pull this"
  //   pulled    it follows the finger in one to one; its middle follows the finger along the edge by `follows`; its
  //             plateau is longer by `swell` of what it has been pulled. Let go, it returns on `shape` with a wobble
  //   becomes   the agent's screen is cut by the SAME outline as it grows (interactions.agentOpen): the liquid runs out
  //             to `sweep` beyond the far side, its plateau to beyond the top and the foot, and on the way its
  //             shoulders are longer by up to `wave`. The black of the droplet gives way to the screen's own tone
  //             over the first `melts` of the way. Closing is the same liquid running back into the edge
  // Round 36 (the owner: "find a way to design the home screen so we have the agent always visible somewhere, so it's
  // super easy to access the agent on the home screen"). Where the agent waits on Home, one setting (`agentHome`):
  //   foot    the bar of search and the agent (the field "Search or ask" and the orange key beside it) stands at the foot
  //           of Home, always, in the thumb's reach: `above` over the safe room of the bottom edge. The tiles pass under
  //           it and the last one ends `clear` over it. Touch the field: search opens (what is found stands at the top,
  //           the bar rides on the keyboard). The orange key: the agent listens. Home pulled down also opens search. In
  //           edit mode the bar goes down out of view and the Done key comes up in its place, on the same spring (`swap`)
  //   liquid  the agent's own liquid stays at its edge whenever Home is in front, not only while the agent is there:
  //           beside the power key it stands `rest.out` out of the edge (inside the margin, so it never lies on a tile),
  //           over the camera it hangs as when the agent is there. Its three orange dots are still, at `rest.dots` of
  //           their size; it breathes but does not beckon. Touched it answers within `rest.hit` of the edge. A tap: the
  //           agent listens. Pulled in: its screen pours out, as when the agent is there. It runs back into the edge when
  //           an application opens, while Home is searched or edited, and when the screen sleeps
  //   pull    as before round 36: nothing of the agent on Home; the bar comes down when Home is pulled
  // Round 36 b (the owner: "can I see a few more, focus should be on the talking voice agent to start building"). Three
  // more places at the foot, where speaking comes first. All of them sit where `foot` sits and share its rules (the
  // tiles end clear of them, edit mode puts the Done key in their place, the keyboard carries them):
  //   talk    one wide orange key alone, `talk.high` high: "Talk to build", the bars of a voice in it. Pressed, the agent
  //           listens at once (on touch-down). Let go before `talk.hold` s: it keeps listening until you stop speaking
  //           (or the key is touched again, which sends). Held longer: it listens while held, and letting go sends. The
  //           word says what is happening (`talk.words`); the bars are your voice while it listens and its own while it
  //           answers. Search: Home pulled down; the field takes the key's place while search is open
  //   split   the field and the talk key side by side, half and half: search and speaking as equals
  //   voice   a black bar that writes what you say as you say it, and the orange key beside it. Touch either: the agent
  //           listens; your words come into the bar (a word every `voice.wordEvery` s while there is voice, when no
  //           recogniser is there to give the real ones). When you stop, the agent's screen opens with them as the
  //           request: speaking is the way into building
  agentHome: { foot: { above: 8, clear: 16, swap: 'snap' }, rest: { out: 10, dots: 0.8, hit: 30 },
    talk: { high: 64, hold: 0.35, words: { rest: 'Talk to build', listening: 'Listening', holding: 'Let go to send', thinking: 'Thinking', speaking: 'Answering' } },
    voice: { wordEvery: 0.16, heard: 0.2, rest: 'Say what to build', stand: ['Build a tea timer that rings twice', 'Build a weather application for Berlin', 'Make a habit tracker with a dot for each day'] } },
  droplet: { calm: { response: 0.6, dampingRatio: 1 }, voice: { response: 0.16, dampingRatio: 1 }, keyY: 297.5, keyLen: 72, out: 15, plateau: 46, shoulder: 30, shoulderGrows: 0.9, ease: [0.42, 0.62], swell: 0.25, follows: 0.5, commit: 96, flick: 550, pushAway: 14,
    shape: { response: 0.34, dampingRatio: 0.62 }, wobble: { response: 0.5, dampingRatio: 0.42 }, breath: 1.6, breathRate: 2.1, beckonEvery: 3.2, beckon: 150, hint: { response: 0.4, dampingRatio: 1 }, hintBy: 10, sweep: 60, wave: 150, melts: 0.25,
    // Round 33: three orange dots on it while it has not been pulled ("orange three dots as loading dots"): the
    // agent's own colour on the black. They lie along the liquid, `gap` apart, `r` in radius, and one after another
    // swells from `low` of that to all of it, a round every `period` s. They go as it is pulled (gone at `goneAt` px).
    dots: { r: 1.7, gap: 7, low: 0.5, period: 1.2, goneAt: 22 },
    // Round 33: the same liquid at the TOP edge, over the front camera ("a variation for the top edge of the screen,
    // right above the camera; that should then be slightly larger so it covers the camera, and you should also be
    // able to pull that out"). Chosen in Settings › Look (`agentDrop`: side · top). It hangs from the top edge at the
    // middle and is pulled DOWN; everything else is the same liquid with these numbers in place of the side's.
    //   camera   the front camera's hole on the Moto G Play 2024: its middle and radius in logical px. NOT MEASURED ON
    //            THE PHONE: taken from the room the phone's own top band leaves free for it (logical 152 to 208 across)
    //            and the hole's size in Motorola's drawings. The port must put the real numbers here.
    //   out      it hangs this far down: past the hole, with room under it for the three dots (`dotsAt`)
    top: { centre: 180, camera: { y: 18, r: 10 }, out: 39, plateau: 34, shoulder: 12, shoulderGrows: 0.55, dotsAt: 33.5 } },
  // Chess against the phone (round 25): how many moves ahead it looks (and further while pieces are being taken), how
  // long it waits before it thinks so the eye can follow your move, and the least time its answer takes.
  chess: { depth: 3, pause: 0.26, least: 0.52, grid: 9 },   // (grid: round 30, the figures of before round 25 again, nine dots across)
  // Home's edit mode, a tile that changes its size (round 24, the owner: "it should stay at its place and push the
  // other smoothly away ... a strong easing in and slow out ... an Apple verified smooth exponential ease-out").
  //   in place   the tile keeps its row, and its column unless it becomes the full width; the others are set anew
  //              around it (the order of the tiles is changed to the one that leaves it nearest to where it was)
  //   movement   every tile goes from where it was to where it is on one curve: x(t) = 1 − e^(−t / tau), cut off at
  //              `duration`. It starts at full speed (63 % of the way after one tau) and has a long soft end.
  //              A box that changes its size changes its real width and height; nothing in it is stretched.
  resize: { tau: 0.085, duration: 0.6, key: 'press', pulse: 1.3 },
  // The key at the foot of Home's edit mode. At rest "Done". While a tile is carried it is red and says "Delete";
  // when the tile is over it a bin appears beside the word, its lid open; let go and the lid shuts on the tile.
  editFoot: { rest: 'Done', carrying: 'Delete', over: 1.12, bin: { cols: 9, rows: 9, pitch: 2.5, dot: 2, appears: 0.18, lidOpen: -34, lidShuts: 0.3, shutAfter: 0.1, clack: 'press', stays: 0.75 }, swallow: 0.2 },
  // WITHDRAWN in round 27 ("I want just the round corners always on the top like we have in the Settings; the blurred
  // edge only at the very top of the screen"). Kept as a record; nothing reads it.
  // The soft edge of a scrolling window inside an application (round 23: "bring back the blur at the top"): the same
  // idea as Home's, smaller. The list is also masked: nothing at the very edge, whole from `thin` down.
  windowEdge: { height: 24, appears: 24, thin: 16, layers: [{ blur: 1, solidTo: 0.7, goneAt: 1 }, { blur: 2, solidTo: 0.45, goneAt: 0.8 }, { blur: 4, solidTo: 0.22, goneAt: 0.58 }, { blur: 8, solidTo: 0.06, goneAt: 0.36 }] },
  // Touch signals (round 23: "I also want haptic feedback. That's also a thing that's not working on the phone right
  // now"). The six patterns are tokens (haptic.tick 4 ms, press 8, commit 12, success 10·40·10, warning 20·60·20, error
  // 30·40·30·40·30; dist/tokens.rs). A signal is given on the frame of the change it belongs to. Rules for all of them:
  // never two within `gap` ms (the later one is dropped unless it is stronger: commit over press over tick); none for
  // a movement the owner did not cause or cannot feel the reason of; none at all while the phone lies still and locked.
  haptics: {
    gap: 40,
    // the compass: every thirty degrees that pass under the line, by a finger or by turning the phone
    compass: { every: 30, mark: 'tick', cardinal: 'press', past: 1.5, facing: 'commit', facingWithin: 8 },
    // winding a track on the tape scale
    scrub: { second: 'tick', long: 15, longMark: 'press', end: 'commit' },
    // everything else, by what happens. `where` names the part in the reference
    table: [
      ['tick', 'a step that is one of many', 'a key of the keyboard · a step of a slider, a dial, a stepper · a choice in a segmented control, a menu, a checkbox · a dot drawn in Icons · a second on the tape scale · a mark of the compass · a tile changing its size · a piece lifted in Chess · letting go of something that then goes back (the key that powers off, a row swiped aside) · the agent hearing that you stopped'],
      ['press', 'a key that does something at once', 'every strong, accent and square key · a digit on the passcode keypad · taking hold of the key that powers off · a long mark on the tape scale · a point of the compass · handing words to the agent'],
      ['commit', 'a state that is now different', 'a switch thrown · a sheet or the agent coming up · an application closing to Home · Home entering its edit mode · a tile dropped in its new place · a row swiped far enough to delete when let go · a slider at its end · a marker chosen on the map · facing the point you are guided to · a move made in Chess · the end of the tape while winding'],
      ['success', 'something finished as asked', 'the passcode accepted · a fingerprint learnt · a device paired · a picture given to an application · a recording kept · an application installed · the phone powering off'],
      ['warning', 'this cannot be left yet', 'a touch beside a sheet that must be answered'],
      ['error', 'refused', 'a wrong passcode · a password a network refused · a sum that cannot be worked out'],
    ],
    // where there is none, on purpose
    none: ['scrolling, and reaching the end of a list', 'a page arriving from the right or a sheet settling (its key already answered)', 'the agent speaking, its voices and its edge', 'a notice arriving while the phone is in the hand (the island moves; a notice that arrives while the screen is off is the one case with a pattern of its own, to come)', 'typing a letter into a field beyond the key itself', 'anything that repeats faster than twenty times a second'],
  },
  // The agent's side of the edge while it only listens.
  // Round 24 ("the orange is not really visible, this should be more visible, the orange dots even when not
  // responding"): nearly as bright as a lit dot, over most of each row, and the dots that are only marked are stronger.
  // Round 27 ("when not talking, the orange still shows but it shouldn't be fully shown: just the top row, the edge
  // of dots, should be lit; and the more inside the screen the dots should be slightly smaller; and the right side, so
  // us talking, should also be visible"): while it only listens the OUTER row alone is lit (`rows: 1`); the rows
  // further in are only marked (`marked`, by row) and each is `inner` times the size of the one outside it. Your side
  // is there in the same way, in ink: its outer row lit a little less brightly (`you`).
  // Round 29: that is for listening only. While the agent SPEAKS every row of its side is lit (and your rows light
  // with your voice as far as it reaches, the inner ones nearly as far as the outer).
  // Round 30b ("I said I wanted a three row dot agent listening and talking thing; I only see one, and another row super
  // subtly, not really visible"): three rows are the form in use, and ALL of them are lit while it listens, each a
  // little less than the one outside it (`rowBright`) and a little smaller (`inner`). Marked dots are clearly there.
  // Round 32 ("the agent dot design at the top edges looks kind of mushy, not like perfect dots"): a dot is never
  // half transparent any more. Every dot that is drawn is solid, and what was said by its strength is said by its SIZE:
  // from `min` (only marked) to `max` (fully lit), as in halftone. A row ends by its dots growing small, not faint.
  edgeListening: { bright: 0.94, reach: 0.8, soft: 0.3, breath: 0.045, period: 5.03, rows: 3, rowBright: [1, 0.84, 0.68], inner: 0.82, marked: [0.2, 0.14, 0.1], you: { bright: 0.8, reach: 0.8, marked: [0.2, 0.14, 0.1] } },
  // The edge coming into view when the agent is summoned: over `duration` s on the system's own ease-out (the token
  // easing.standard), fast at first and soft at the end. It was an even in-and-out (x²(3 − 2x)); the port reported the
  // owner's rule of 3 December, "never normal easing, always strong, intentional easing curves", and uses this curve.
  // A dot grows from 0.35 of its size as it comes (and is whole in opacity after two thirds of the way).
  // Round 37 (the owner: "liquid still the best; let's see if we can add a beautiful design that goes around the full
  // phone like the dots we have, but around the full phone like the Siri design at the edge of the iPhone"). The edge's
  // two rows of dots round the whole screen (setting `edgeSpan`: around · corners; os/edge.js › createAround), the
  // agent's alone and orange, coming out of the liquid as the iPhone's glow comes out of its side key:
  //   spread, curve   the front leaves the liquid both ways and meets itself on the far side after `spread` s, on this
  //                   strong ease-out · soft: how graded the front is (a share of the half loop)
  //   crest           at the front the dots are larger by up to `crest`, over `crestWidth` of the half loop; it settles
  //                   as the front comes round
  //   listen, marked  how lit the outer row is while it listens (it breathes by `breath`, `breathRate` rad/s, the
  //                   breath running round the screen), and how marked the inner row is
  //   speed, fades    a voice runs out of the liquid both ways at `speed` px/s; on the far side it is `fades` weaker
  //   beads           while it thinks: so many bright places run round, a whole round in 1 / `beadSpeed` s, as narrow as `beadWidth`
  //   leave, closeTau going: the dots run back into the liquid from the far side in `leave` s, on the exponential
  //                   closing curve of the agent's screen (interactions.agentOpen.closeTau): one movement
  edgeAround: { spread: 0.6, curve: [0.2, 0, 0, 1], soft: 0.06, crest: 0.6, crestWidth: 0.07, listen: 0.62, marked: 0.22, breath: 0.08, breathRate: 1.25, speed: 900, fades: 0.35, beads: 2, beadSpeed: 0.32, beadWidth: 14, leave: 0.3, closeTau: 0.075,
    // Round 37 b (the owner, of glowing studies made elsewhere: "all these look so cheap and overkill"). Two quieter cuts
    // of the same ring; what they share with `around` is above, what differs is here (edgeSpan: hairline · tide).
    //   hairline  ONE row of finer, closer dots on the very edge (3 in, 3 apart, 0.3 to 1 in radius): at a glance a line,
    //             close up dots. No crest when it comes. Thinking: one soft bright place runs round
    //   tide      the same single row, but lit only from the liquid outward, as far as the voice pushes it: at rest a
    //             short arc (`rest` of the half loop each way); a voice drives it round the screen (`gain`), quickly
    //             out (`up`), slowly back (`down`); it tapers from the liquid to its tip (`base`: how lit the tip is).
    //             Thinking: the arc lets go and one tapered stroke (`comet` of the loop) runs round, a round in 1 / `orbit` s
    styles: {
      // Round 37 i (the owner, of round 37 h: "all kind of meh, the first few are okay-ish but not really good; I also
      // said to come up with entirely new designs for the edge"). Nine FORMS that are not rows of dots at all (`form`).
      // What they share: `first` how far in from the screen's outline they stand; the voice leaves the liquid both ways
      // at `travel` px/s (`gain`; `fade`: how much weaker on the far side); `depth` and `freq` (per px) shape it along the
      // edge with slow noise; `up`, `down` the spring each place follows; `envUp`, `envDown` how the voice is followed.
      //   flow      a solid BAND poured out of the liquid along the outline: at rest `rest` thick at the liquid, tapering
      //             to `far` on the other side; a voice thickens it by up to `thick`, in slow swells. One shape, no dots
      //   ink       the same band in lumps: the voice travels round it as rounded swellings (`lumps`: [length px, speed])
      //   beads     large dots (one every `pitch`) on a wire round the screen; a voice runs through them as a pressure
      //             wave (`amp` px along the wire, `wave` px long, `cps` waves a second): they bunch and spread like a
      //             spring, and a dot is larger where they are bunched (`press`)
      //   comet     `count` tapered strokes leave the liquid both ways and lap the screen (`speed` px/s at rest, up to
      //             `speedGain` more with a voice; `len` long, up to `lenGain` more; `width` at the head)
      //   dashes    a dashed line whose dashes run out of the liquid (`flow` px/s); a voice lengthens them until the gaps
      //             close and the line is whole (`fill`: the share of the period a dash takes at rest; `lw` its width)
      //   drops     the liquid sheds drops both ways round the edge: `rate` a second at full voice (`idleRate` at rest),
      //             as large as the voice when they left (`r0` + `rGain`), quick at first and slowing (`v0`, `drag` s),
      //             shrinking over `life` s
      //   spray     drops, many and small and fast
      //   halftone  a halftone wash on a grid (`grid` px, hexagonal) inside the edge: a dot's size is how strong the
      //             wash is there, strongest on the outline and falling off inward over `d0` px, up to `dGain` more with a
      //             voice; at rest only near the liquid (`base`). The system's own halftone, never a glow
      //   pen       two pens leave the liquid and write the voice round the edge as a waveform (`amp` px each way, one
      //             cycle every `cycle` px) at `speed` px/s, then start again at the liquid; what was written grows quiet
      //             over `keep` s (amplitude and line width, `lw` to `lwNew`)
      // Round 37 j (the owner, of 37 i: "all ugly; none feel sophisticated, magical, visually satisfying"). Three forms
      // made as one idea each, with care, rather than nine tricks: the agent's presence welling out of the liquid.
      //   aura      light, drawn as a fine halftone (`grid` px, hexagonal; a dot's radius up to `rmax` is how bright it
      //             is there). The light clings to the outline and falls off inward over `d0` px, `dGain` more with a
      //             voice; it drifts outward from the liquid in wisps (noise `wf` per px along, `wd` per px in, flowing
      //             at `ws`; `wisp` how much the wisps bend the falloff). At rest a small light near the liquid (`rest`)
      //   mercury   liquid metal, drawn in the same fine halftone: beads bud off the liquid as you speak (a bud grows
      //             `grow` px a second at full voice and lets go at `split` px), roll away both ways (`v0` px/s, slowing
      //             over `drag` s, never slower than `creep`), shrink (`evap` px a second) and MERGE where they meet, as
      //             metaballs do (field r² / d², the bead's surface where it is 1; `soft`: the share over which dots shrink
      //             at the surface, so the outline is smooth and not stepped). At rest the liquid's own bead (`rest` px)
      //             and a thin skin along the edge near it (`skin`)
      //   contour   the same light as aura, drawn as hairline contour lines (`levels`), `lw` wide: each peels off the edge
      //             where the light is as strong as its level, and they nest like a map; a voice swells them inward
      // Round 37 k (the owner, of 37 j: "all so ugly, boring and unsatisfying"; asked, they chose REAL LIGHT: the edge
      // only may be soft light with depth and a little colour shift within the accent, with the restraint of the
      // iPhone's edge rather than the cheap glowing studies). Round 37 l (of 37 k: "this one direction; not really smooth
      // and also not audio reactive, but we are getting there; do a bunch of new designs, variations and novel ideas").
      // The light is now drawn on the GPU (os/edgelight.js: per pixel, from the distance to the edge and the place along
      // it; nothing blurred, nothing in pieces), and it follows the voice at once. Shared numbers are LIGHT (above);
      // each cut changes a few. What each number does:
      //   core, body, bloom   the three layers, each [at rest, full strength]: a crisp line on the edge (px wide), a
      //                       soft band (px deep, falloff exp(-(d/body)^1.5), at `bodyAlpha`), a wide light (px deep,
      //                       exp(-d/bloom), at `bloomAlpha`); `hot`: how much lighter the edge itself runs
      //   hues, lights        three tones of the accent (degrees round the wheel, lightness added) the colour flows
      //                       between, over about 1 / `cfreq` px, at `flow` (+ `flowGain` × the voice)
      //   attack, release     how fast the voice is followed (per second) for everything that answers at once
      //   global              the whole ring brightens with the voice, at once
      //   travelAmt, travel   the voice also leaves the liquid both ways at `travel` px/s (`fade`: weaker on the far side)
      //   lobes               [length px, speed (lengths a second), amount, sharpness]: waves of light that drift along
      //                       the edge and cross, swelling with the voice
      //   tide, tideAmt       [reach at rest, up, down]: the light pours round from the liquid as far as the voice pushes
      //   orbit               { count, speed px/s, width px, base, amp }: lights that chase round, faster and brighter
      //                       with the voice
      //   mod, mfreq, mspeed  the depth of the light varies along the edge (noise, `mfreq` per px, moving at `mspeed`):
      //                       fine and fast it is rays, broad and slow it is curtains
      //   caustic             light through water in the bloom: bright threads where two drifting noises cross
      //   restAll, rest       at rest: the whole ring, and more near the liquid; `breath`: how much it breathes
      //   up, down            the spring each place follows (per second)
      //   dark                on a dark ground (drawn with `screen`, adding light): [strength ×, lightness +]
      // Round 37 m (the owner, while 37 l was being made: "can I see something that is more in sync with the liquid design
      // we have on the double-tap button; these glowy things around the phone are not it for me yet"). Five forms made of
      // the liquid itself: black, with its S-shaped shoulders (`smoothstep` over `sh` px, as the droplet's own curve) and
      // its orange dots; they come out of it and run back into it. Drawn as one black shape: the edge, pushed in by a
      // height along the edge (bumps that ADD where they meet, so two drops near each other join by a neck, as liquid does).
      //   swell   the droplet itself answers the voice: it stands `drop.out` px further out and `drop.half` px longer
      //           at full voice, on its own wobbly spring, and its three dots beat with the words (`drop.dots` × larger)
      //   spill   the liquid runs along the edge both ways as a thin meniscus, as far as the voice pushes it (`reach`:
      //           half its length at rest and at full voice, px; `thick` its height; `sh` its shoulders), on a spring
      //           (`up`, `down`); its orange dots flow out inside it (`flowDots` a second, `dotSpeed` px/s)
      //   beads   drops bud off the liquid with the words (`rate`: a second at rest and at full voice), `size` px high,
      //           slide away (`v0` px/s, slowing over `drag` s), and are pulled back into it (`pull`), each with a dot
      //   ripple  a film of liquid along the edge (`film` px, over about `span` px either side of the liquid); the voice
      //           leaves the liquid as ripples on it (`amp` px, `wave` px long, running out at `speed` px/s)
      //   rim     the whole screen's edge is the liquid: a black rim `film` px deep, deeper near the liquid (`near`), that
      //           swells by up to `swell` px where the voice has reached (it leaves the liquid at `travel` px/s)
      swell: { form: 'liquid', mode: 'swell', rows: 1, gap: 0, first: 0, pitch: 2, drop: { out: 22, half: 18, dots: 1.6, spring: { response: 0.22, dampingRatio: 0.45 } } },
      spill: { form: 'liquid', mode: 'spill', rows: 1, gap: 0, first: 0, pitch: 2, reach: [34, 300], thick: [3.2, 6], sh: 80, up: 5, down: 1.6, flowDots: 3, dotSpeed: 70 },
      beads: { form: 'liquid', mode: 'beads', rows: 1, gap: 0, first: 0, pitch: 2, rate: [0.5, 4], size: [5, 10], v0: 240, drag: 0.5, pull: 5 },
      // Round 37 n (the owner, of 37 m: "the ripple is not bad; it's not smooth enough, not sexy, and the ripples are too
      // small; make the curve larger so it doesn't feel so tiny and wobbly; refine this design further"). The ripple is
      // no longer a fine wave written over the film but CRESTS: each one leaves the liquid with a word (a rise in the
      // voice of `onset`, at least `gaps[0]` s after the last; while the voice stays up, one every `gaps[1]` s; while
      // it thinks, one every `think` s), `height` px high by how loud the word was ([quiet, loud]), its shoulders
      // S-shaped like the droplet's. It runs out both ways at `speed` px/s (slowing by `slow` over 4 s), widens (half
      // width `width[0]` px at birth, + `width[1]` px a second) and settles (height × e^(−age/`decay`), × √ of how much
      // it widened, so it keeps its volume), and is `birth` s rising out of the liquid. Crests that meet ADD, as liquid
      // does. The film beneath is `film` px ([at rest, full voice]); the inside edge is drawn as one smooth curve.
      //   ripple  crests over a film about `span` px either side of the liquid, each carrying an orange dot (`dots`);
      //           the droplet itself swells a little with the voice (`drop`, as swell)
      //   round   crests run the whole way round (`loop`) on a thin film all round, meet on the far side, where they
      //           stand twice as high for a moment, pass through each other and run back into the liquid
      //   sea     no crests: one long swell of two waves (`wave` px long) rolling out of the liquid (`speed` px/s), as
      //           high as the voice where it has reached (`amp` px; the voice leaves the liquid at `travel` px/s)
      ripple: { form: 'liquid', mode: 'ripple', rows: 1, gap: 0, first: 0, pitch: 2, film: [2.4, 3.4], span: 360, onset: 0.07, gaps: [0.45, 0.9], think: 1.1, height: [6, 15], width: [30, 36], speed: 165, slow: 0.25, decay: 1.8, birth: 0.22, dots: true, drop: { out: 7, half: 6, dots: 1.3 } },
      round: { form: 'liquid', mode: 'ripple', loop: true, rows: 1, gap: 0, first: 0, pitch: 2, film: [1.8, 2.4], onset: 0.08, gaps: [0.55, 1.1], think: 1.4, height: [6, 13], width: [30, 10], speed: 330, slow: 0, decay: 5, birth: 0.2, dots: true, drop: { out: 6, half: 5, dots: 1.3 } },
      // Round 37 o (the owner, of 37 n: "sea is best but still not great; these ripples still look like an animal going
      // through the belly of a snake, so these have to be longer, so it seems more smooth and not one spike; and the
      // thing you tap should stay more or less how it is"). Sea's waves are now long (`wave` px, mixed by `weights`)
      // and pure sines (no sharpened crests); a word swells a long stretch of the edge (the voice averaged over ±2 ×
      // `blur` px), never one lump; and none of the swell is on the droplet itself (it fades in from `clear[0]` px from
      // its middle over `clear[1]` px), so the droplet keeps its own shape and the liquid flows out round it.
      //   sea    two long waves over about `span` px either side of the droplet
      //   bow    one swell as long as a side of the screen: the whole edge bows in and out, slowly
      // Round 37 p (the owner, of 37 o: "the edges of the button should adjust to the thickness of what comes out, so
      // you don't have this dip right after the button when the sea or the bow comes through; the curves are not
      // perfectly smooth yet, still too edgy; the button should be more liquid but keep the same shape: it should expand
      // in its length, not further into the screen, and slowly smooth out into the thickness of the other edges").
      // Every liquid form now takes the droplet's own outline (agent.js › drop.profile) as a height along the edge and
      // joins it to its own by a soft plus (b + k·ln(1 + e^((a − b)/k)), k = (`fillet` + `filletGrow` × the film's
      // thickness) / 4; past its foot the droplet's outline carries on smoothly under the edge): where its S meets the film, a fillet, so its shoulders run out longer along the edge into the swell, never
      // further in. The liquid's own outline is eased first (`ease` passes of a moving average over 2 × `easeR` + 1
      // samples, `pitch` px each) and the join is made last, so the outline is one smooth curve that always holds the
      // droplet, with no corner where the two cross. (Defaults 12, 1.2, 3, 4; for every liquid form.)
      // Round 37 q (the owner, of 37 p: "the dip after the droplet is not gone; expand its length to ease out the edges of
      // the button; the motion is not going very far; sea is too long a wave, it looks too straight; it bugs out when
      // you double-tap: it doesn't come smoothly out of the edge and doesn't retract smoothly; new drafts: once you
      // summon it an edge should come round the whole screen, scoop round it once, and then as you talk smooth curves
      // ripple through it; never a small ripple; spend more on this, way better easing"). Four drafts on one model
      // (`pour`): the liquid POURS out of the droplet along the edge, its tip an S `tip` px long, as far as `reachMax` of
      // the way round, over `spread` s on `curve`, and drains back into it on an ease in and out over `leave` s (the
      // edge is not stopped before it has drained; summoned again while it drains, it pours out from where it stands).
      // The droplet's own outline is drawn with its shoulders up to `stretch` × longer (never further in; they lengthen as
      // the liquid pours out and shorten as it drains, so nothing jumps when it has gone), and by the droplet
      // the liquid holds the height of a crest for `neck[0]` px from its middle and eases into the waves over `neck[1]`,
      // so there is no dip after it. Waves are `wave` px long (mixed by `weights`), `amp` px at full voice and never less
      // than `floor` of that while it listens (no small ripple), the voice spread ±2 × `blur` px along the edge.
      //   sea      v2: waves of 360 and 240 px roll out of the droplet (`speed` px/s, + `speedGain` × the voice) and
      //            fade over `fall` px; it pours two thirds of the way round
      //   scoop    the owner's idea: it pours round the whole screen once, a swell `lead` px high leading it, the two
      //            meeting on the far side; then long waves ripple through the whole ring, out of the droplet
      //   current  a ring all round in which the liquid flows: two long waves running round the opposite ways, faster
      //            and higher as the voice rises (all at once, eased: `up`, `down`)
      //   surge    a ring all round; each phrase sends one wide swell (`swell`) round the whole screen both ways, to
      //            meet on the far side
      // Round 37 r (the owner, of 37 q: "it still sometimes feels janky, the button responding; the curve from one ripple
      // to another is not perfectly smooth, you can still see an edge; on sea the button still feels edgy; it should be
      // buttery smooth; I like the scoop, but its easing should be smoother and softer; the waves don't need to be that
      // high: one amount of edge we always have, then a share above it up to a maximum; never zero edge, never too much").
      //   heights  the liquid is always `film` px (4) and the waves add at most `amp` px above it (5 or 6), so it is
      //            between 4 and about 10 px: never nothing, never a slab; a quiet voice still gives `floor` of `amp`
      //   one outline  the canvas draws the droplet and the liquid as ONE shape while it is out (the droplet's SVG keeps
      //            only its dots and its touch: `.os-sides[data-holds] ~ .os-drop path`); before, two black shapes were
      //            drawn over each other and their outlines crossed in corners. The join is a soft plus with a wider
      //            `fillet` (24 + 1.5 × the thickness, / 4), then the whole outline is eased; the easing fades in with the
      //            pour, so with nothing poured the outline is the droplet's own and the SVG takes it back without a seam
      //   curves   every S (the tip, the neck) is a smootherstep (6x⁵ − 15x⁴ + 10x³: its curvature never jumps, where a
      //            smoothstep's does at both ends), and by the droplet the crest height CROSSFADES into the waves (37 q
      //            took the larger of the two, which leaves a corner where they cross)
      //   the droplet  for these forms it moves on a critically damped spring (`droplet.calm`) and does not beckon while
      //            the liquid is out (`drop.calm`); it settles back on the same spring as the liquid drains into it
      //   scoop    pours over `spread` 1.9 s on a softer curve (0.42, 0, 0.18, 1), drains over 1.05 s; a lower lead (3 px)
      // Round 37 v (the owner, of 37 u: "liking this; it looks unsmooth because it's uneven, with shifts; the starting
      // animation is great; the closing animation still glitches: it scoops in and then glitches into the default
      // state; in the corners it looks weird with a big difference between the highest and lowest point; sometimes it
      // shifts instantly without real feedback; the line should be slightly thicker, more coherent: more minimum").
      // What jumped, now eased: the droplet's voice swell was cut off the moment the agent went (now it springs back
      // on `droplet.calm`), and its dots jumped to their size at rest (now eased, 9 a second); thinking raised the
      // waves' floor at once (now eased, 3 a second); the height by the droplet followed the voice raw (now eased as
      // every other place). Thicker and more even: `film` 6 px (was 4.6), waves `amp` 4.2 to 4.8 (was 5.5 to 6.5),
      // `floor` 0.2, so the liquid is between 6 and about 11 px; sea no longer thins far from the droplet (to 0.75).
      // The close (measured in the page every 60 ms): it eased in and out over the whole edge, so for 0.6 s nothing
      // moved and then the whole ring ran back into the droplet in about 0.12 s, a whip. It now drains on its own curve
      // (`leaveCurve` 0.25, 0.05, 0.2, 1 over `leave` 1.4 s): it starts at once and slows as it reaches the droplet,
      // and the liquid thins to half as it goes, so it settles into the droplet.
      // Round 37 u (the owner, of 37 t: "I don't feel it's audio reactive, and not smooth enough"). It was smoothed three
      // times over (the voice's memory, an average over ±180 px of it, and a slow easing at each place) and only
      // 1.75 to 5 px of it answered the voice at all. Now: the voice is averaged over ±2 × `blur` 30 px, each place
      // follows it at `up` 22 / `down` 9 a second, the memory itself at `envUp` 30 / `envDown` 10 (each word pulses out); the waves go from
      // `floor` 0.12 of `amp` when quiet to all of it when loud (about 0.7 to 6 px over the 4.6 px base); the waves run
      // faster with the voice (`speedGain` 1.8); and the droplet swells with it (`drop`: 3.5 px out, 4 px longer, its
      // dots 1.25 ×) on a quick critically damped spring (`droplet.voice`).
      // Round 37 t (the owner, of 37 s: "it looks weird with the change to the corners that was forced; I don't want that;
      // refine the animation further and remove the rule for the corners"). The corner rule is gone. Each place along
      // the edge now follows the voice on its own easing (`up`, `down` per second), so the waves swell and settle
      // smoothly instead of stepping with each moment of the voice.
      // Round 37 s (the owner, of 37 r: "they're all okay but can be better; increase the minimum edge very slightly; make
      // it more sleek and satisfying; at the corners of the phone it shouldn't be too little, so it doesn't look weird; I
      // want a minimum width"). The frame's corners curve more than the screen's, so they hid more of the liquid there:
      // `corner` px more (2.6) in the middle of each corner, easing out (smootherstep) over the corner and `cornerSpan`
      // px (60) along the straights. The edge is always `film` 4.6 px (was 4). Sleeker: a longer, finer pouring tip
      // (`tip` 240), scoop's lead 2.4 px, and slower, longer waves (scoop 460/300 px at 62 px/s, sea 380/250 at 58).
      sea: { ...POUR, reachMax: 0.62, amp: 4.8, wave: [380, 250], speed: 58, fall: 650 },
      scoop: { ...POUR, amp: 4.5, wave: [460, 300], speed: 62, lead: 2.4 },
      current: { ...POUR, current: true, amp: 4.2, wave: [520, 340], weights: [0.55, 0.45], speed: 45, speedGain: 2.2 },
      surge: { ...POUR, amp: 0, wave: [], neck: [40, 90], swell: { onset: 0.06, gaps: [0.45, 1.2], height: [2.5, 4.8], width: 130, speed: 260, decay: 3 } },
      sea1: { form: 'liquid', mode: 'sea', rows: 1, gap: 0, first: 0, pitch: 2, film: 2.6, span: 520, amp: 15, wave: [640, 410], weights: [0.62, 0.38], speed: 60, travel: 300, blur: 70, clear: [24, 60] },
      bow: { form: 'liquid', mode: 'sea', rows: 1, gap: 0, first: 0, pitch: 2, film: 2.6, span: 700, amp: 17, wave: [1150], weights: [1], speed: 45, travel: 300, blur: 110, clear: [24, 70] },
      rim: { form: 'liquid', mode: 'rim', rows: 1, gap: 0, first: 0, pitch: 2, film: 2.4, near: 5, swell: 7, travel: 700, freq: 0.006, rate: 0.4 },
      light: { ...LIGHT },
      ember: { ...LIGHT, hues: [-26, -4, 16], lights: [-0.12, 0, 0.06], flow: 0.03, bloom: [10, 34], bodyAlpha: 0.6, bloomAlpha: 0.3, release: 5 },
      veil: { ...LIGHT, hues: [0, 0, 0], lights: [0, 0, 0], core: [1, 2], body: [2.5, 8], bloom: [12, 34], bloomAlpha: 0.2, hot: 0.15 },
      throb: { ...LIGHT, travelAmt: 0, global: 0.8, attack: 40, release: 9, body: [3, 12], bloom: [8, 32] },
      waves: { ...LIGHT, travelAmt: 0.2, global: 0.25, lobes: [[260, 0.35, 0.9, 3], [410, -0.22, 0.7, 3], [170, 0.6, 0.5, 4]] },
      pour: { ...LIGHT, travelAmt: 0, global: 0.15, restAll: 0, rest: 0.35, tide: [0.12, 10, 2.2], tideAmt: 0.85 },
      orbit: { ...LIGHT, restAll: 0.08, rest: 0.15, travelAmt: 0.2, global: 0.15, orbit: { count: 2, speed: 260, width: 70, base: 0.45, amp: 0.8 } },
      rays: { ...LIGHT, mod: 0.85, mfreq: 0.11, mspeed: 0.6, bloom: [9, 36], bloomAlpha: 0.3 },
      caustic: { ...LIGHT, caustic: 0.6, bloom: [9, 32], bloomAlpha: 0.32 },
      aurora: { ...LIGHT, mod: 0.9, mfreq: 0.012, mspeed: 0.25, core: [0.8, 1.6], bloom: [8, 40], bloomAlpha: 0.28, flow: 0.03 },
      prism: { ...LIGHT, hues: [-32, 0, 32], lights: [-0.08, 0, 0.12], cfreq: 0.006, flow: 0.12, flowGain: 1.4 },
      halo: { ...LIGHT, core: [0, 0], body: [0, 0], bodyAlpha: 0, bloom: [12, 40], bloomAlpha: 0.34, global: 0.6 },
      aura: { form: 'aura', rows: 1, gap: 0, first: 0, pitch: 2, grid: 2.4, band: 34, rmax: 0.95, gamma: 0.8, rest: 0.55, d0: 2.5, dGain: 14, wf: 0.018, wd: 0.09, ws: 1.1, wisp: 0.9, travel: 700, gain: 1.5, fade: 0.25, depth: 0.45, freq: 0.006, rate: 0.35, up: 9, down: 2.6, envUp: 14, envDown: 3 },
      mercury: { form: 'mercury', rows: 1, gap: 0, first: 0, pitch: 2, grid: 2.4, band: 26, rmax: 1.0, soft: 0.4, rest: 6, skin: 1.8, grow: 34, split: 11, v0: 300, drag: 1.0, creep: 18, evap: 0.7, sink: 0.05, envUp: 16, envDown: 3 },
      contour: { form: 'contour', rows: 1, gap: 0, first: 0, pitch: 2, levels: [0.06, 0.13, 0.22, 0.34, 0.5, 0.7], lw: 0.7, rest: 0.55, d0: 2, dGain: 8, wf: 0.012, ws: 0.9, wisp: 0.3, travel: 700, gain: 1.5, fade: 0.25, depth: 0.45, freq: 0.006, rate: 0.35, up: 9, down: 2.6, envUp: 14, envDown: 3 },
      flow: { form: 'flow', rows: 1, gap: 0, first: 0, pitch: 2, rest: 1.8, far: 0.45, thick: 6, travel: 700, gain: 1.6, fade: 0.25, depth: 0.7, freq: 0.006, rate: 0.5, up: 14, down: 4, envUp: 14, envDown: 3.2 },
      ink: { form: 'flow', rows: 1, gap: 0, first: 0, pitch: 2, rest: 2.2, far: 0.5, thick: 8, travel: 700, gain: 1.7, fade: 0.2, depth: 0.35, freq: 0.004, rate: 0.4, lumps: [70, 150], up: 16, down: 4, envUp: 16, envDown: 3.2 },
      wire: { form: 'beads', rows: 1, gap: 0, first: 5, pitch: 13, r0: 1.05, rGain: 0.35, press: 1.1, amp: 6, wave: 96, cps: 1.5, travel: 700, gain: 1.6, fade: 0.2, depth: 0.3, freq: 0.01, rate: 0.6, up: 12, down: 3.5, envUp: 14, envDown: 3 },
      comet: { form: 'comet', rows: 1, gap: 0, first: 4, pitch: 2, count: 1, speed: 160, speedGain: 1100, len: 70, lenGain: 380, width: 3.4, up: 10, down: 2.5, envUp: 12, envDown: 2.5 },
      dashes: { form: 'dashes', rows: 1, gap: 0, first: 4, pitch: 14, fill: 0.28, lw: 1.7, lwGain: 0.9, flow: 22, flowGain: 90, travel: 700, gain: 1.6, fade: 0.2, depth: 0.5, freq: 0.008, rate: 0.6, up: 10, down: 3, envUp: 14, envDown: 3 },
      drops: { form: 'drops', rows: 1, gap: 0, first: 4.5, pitch: 4, rate: 34, idleRate: 4, r0: 0.9, rGain: 1.8, v0: 320, vGain: 520, drag: 1.1, life: 2.8, spread: 2.5, envUp: 18, envDown: 3 },
      spray: { form: 'drops', rows: 1, gap: 0, first: 4, pitch: 4, rate: 140, idleRate: 12, r0: 0.55, rGain: 0.8, v0: 420, vGain: 900, drag: 0.7, life: 1.5, spread: 6, envUp: 20, envDown: 4 },
      halftone: { form: 'halftone', rows: 1, gap: 0, first: 0, pitch: 3, grid: 4.2, band: 30, rmax: 1.55, d0: 3.5, dGain: 13, base: 0.75, travel: 700, gain: 1.5, fade: 0.25, depth: 0.75, freq: 0.007, rate: 0.5, up: 12, down: 3.5, envUp: 14, envDown: 3 },
      pen: { form: 'pen', rows: 1, gap: 0, first: 7, pitch: 1.4, speed: 520, amp: 5, cycle: 11, keep: 2.6, lw: 0.7, lwNew: 1.5, headR: 1.7, envUp: 30, envDown: 7 },
      // Round 37 c (the owner: "hairline looks okayish but it should have some audio response, like a buttery smooth
      // ripple; right now it's just still. And one variant with fewer dots"). A voice is now a RIPPLE along the row:
      //   travel   its loudness leaves the liquid both ways at this speed (px/s), so a word is a packet on its way round
      //   wave     the ripple's wavelength (px) · flow: how fast its crests run outward (px/s), slower than the packet,
      //            so the crests roll through it
      //   size     at a crest of a full voice a dot is lit this much more · lift: and it stands this far in from its
      //            place (px), so the row itself bends into a wave; dots that move are drawn where they are, not on
      //            whole half pixels, so the movement is smooth
      //   idle     with no voice a faint ripple still rolls outward (`idleFlow` px/s): the row is never quite still
      //   up, down how quickly the loudness the ripple follows rises and falls (per second): it swells fast and
      //            settles slowly, so it never flickers
      hairline: { rows: 1, pitch: 3, first: 3, gap: 0, min: 0.3, max: 1, listen: 0.45, marked: 0, breath: 0.05, crest: 0, fades: 0.2, beads: 1, beadWidth: 30, beadSpeed: 0.28,
        ripple: { travel: 700, wave: 240, flow: 90, carrier: 0.3, size: 0.55, lift: 2, idle: 0.05, idleFlow: 26, up: 8, down: 2.5 } },
      // fine (round 37 d, the owner: "I said more but smaller dots"; round 37 c had read it as fewer): the hairline with
      // more, smaller dots: one every 2, 2.5 in, radius 0.3 to 0.75; the same ripple, a little shorter and lower
      // Round 37 e (the owner: "but fine has just one line, I want multiple rows with ramp"): four rows, 1.8 apart, a
      // ramp into the screen: each row further in is less lit at rest (`rowRest`), answers a voice a little less
      // (`rowGain`) and has smaller dots (`rowScale` per row). The rows bend together, so the whole band ripples
      // Round 37 f (the owner: "the ripple is weird"): a wave of 40 to 44 px made the band zigzag, and dots that moved
      // were drawn smooth while still ones snapped to half pixels, so the band speckled. Now the voice is one long soft
      // swell: the packet of loudness is what moves the dots (followed more slowly: up 8, down 2.5 a second), and through
      // it only a gentle carrier 240 long rolls outward at 90 px/s, which changes the swell by no more than `carrier`
      // (0.3). Every dot of a rippling ring is drawn where it is, never snapped, so nothing jumps between the two
      // Round 37 g (the owner: "a few more designs: one with fewer dots, slightly bigger, also ramp, multiple rows; and
      // then one that has rows all around it but when talking has spikes in it all around, like a volume thing; multiple
      // variants of that too").
      //   bold    three rows of fewer, larger dots (one every 4, radius 0.45 to 1.15, rows 2.8 apart), the ramp and the
      //           long swell of fine
      bold: { rows: 3, pitch: 4, first: 3, gap: 2.8, min: 0.45, max: 1.15, listen: 0.5, marked: 0, breath: 0.05, crest: 0, fades: 0.2, beads: 1, beadWidth: 30, beadSpeed: 0.28,
        rowRest: [0.5, 0.26, 0.1], rowGain: [1, 0.8, 0.55], rowScale: 0.9,
        ripple: { travel: 700, wave: 240, flow: 90, carrier: 0.3, size: 0.6, lift: 1.4, idle: 0.05, idleFlow: 26, up: 8, down: 2.5 } },
      //   The meters: COLUMNS of dots standing straight in from the edge all round the screen, like a level meter wrapped
      //   round it. In silence only the outer row is lit (`rest` rows; `rowRest` marks the rows further in barely or not at
      //   all, so the spikes stand out of a single line).
      //   A voice raises the columns: each column's height is the voice that left the liquid dist / `travel` s ago, times
      //   a shape that differs from column to column and changes with time (smooth noise: `freq` along the edge, `rate`
      //   in time; raised to `sharp`, so a higher power gives fewer, taller spikes; `depth`: how much the shape decides,
      //   against the voice alone). A column jumps up at once (`up`) and falls slowly (`down`), as a meter's needle does.
      //   The lit part of a column has a soft top (`soft` rows). Everything stays inside the margin (the deepest dot
      //   about 10 in).
      //     meter   dense: a column every 3, four rows, an even, lively meter
      //     spikes  a column every 4.5, sharp (power 3): a few tall spikes at a time over a low floor
      //     pulse   the shape matters little (depth 0.3): the columns rise as one long swell travelling round, a bar
      //             graph of the voice's packet
      meter: { columns: true, rows: 4, pitch: 3, first: 2.5, gap: 2.1, min: 0.3, max: 0.85, rest: 1, rowRest: [0.5, 0.05, 0, 0], rowScale: 0.94, freq: 0.22, rate: 2.4, sharp: 1.4, depth: 0.85, gain: 1.05, up: 30, down: 6, soft: 0.6, idle: 0.08 },
      spikes: { columns: true, rows: 4, pitch: 4.5, first: 2.5, gap: 2.3, min: 0.35, max: 0.95, rest: 1, rowRest: [0.5, 0, 0, 0], rowScale: 0.94, freq: 0.35, rate: 3.2, sharp: 3, depth: 0.95, gain: 1.5, up: 40, down: 5, soft: 0.5, idle: 0.05 },
      pulse: { columns: true, rows: 4, pitch: 3, first: 2.5, gap: 2.1, min: 0.3, max: 0.85, rest: 1, rowRest: [0.5, 0.05, 0, 0], rowScale: 0.94, freq: 0.08, rate: 1.2, sharp: 1, depth: 0.3, gain: 1.1, up: 16, down: 4, soft: 0.8, idle: 0.06 },
      fine: { rows: 4, pitch: 2, first: 2.5, gap: 1.8, min: 0.3, max: 0.75, listen: 0.5, marked: 0, breath: 0.05, crest: 0, fades: 0.2, beads: 1, beadWidth: 30, beadSpeed: 0.28,
        rowRest: [0.5, 0.28, 0.14, 0.06], rowGain: [1, 0.85, 0.65, 0.45], rowScale: 0.88,
        ripple: { travel: 700, wave: 240, flow: 90, carrier: 0.3, size: 0.6, lift: 1.4, idle: 0.05, idleFlow: 26, up: 8, down: 2.5 } },
      // Round 37 h (the owner: "still doesn't really love it, none really smooth; spikes essentially good but looks
      // trash, like it's not complete; do a lot of new variants"). The meters above stand on a grid: a column is lit row
      // by row, so it grows in steps and the band reads as a pixel pattern. These grow CONTINUOUSLY. Each place along the
      // edge has a height (0…1) that follows a critically damped spring, quick up (`up`, its stiffness per second) and
      // slower down (`down`), so it never steps and never flickers. The height wanted is the voice that left the liquid
      // dist / `travel` s ago, times `gain`, times a shape that changes along the edge and in time (two layers of smooth
      // noise, `freq` per place, `rate` in time, raised to `sharp`: higher gives fewer, taller spikes; `depth`: how much
      // the shape decides against the voice alone), less by `fade` on the far side; `idle`: a faint stir in silence.
      // Kinds:
      //   stretch  a dot every `pitch` on the edge STRETCHES into a needle straight into the screen, `reach` px at full,
      //            its foot `base` in radius (`rest` in silence), its point `tip`: one round dot pulled into a spike.
      //            The dot never leaves its place; only its length (and a little its width) says how loud
      //     stretch  the standard: one every 4, 13 at full
      //     fur      fine and dense: one every 2.2, short (10), soft shape: the edge stirs like a pelt
      //     tall     one every 5, 26 at full: the spikes stand well over the tiles' edges while you speak
      //     bars     the needle keeps its width (`tip` = `base`): round-ended bars, an equaliser round the screen
      //     peaks    stretch, and over each needle a small dot that stays at the highest point (`hold` s) and then
      //              falls back (`fall`, in heights per second squared), as on a studio meter
      //   springs  a column of `n` dots, `gap` apart in silence (so at rest the edge is a ramp of rows: radii `radii`
      //            from the edge inward); a voice PULLS the column out like a spring (the gaps grow evenly, `reach` px
      //            more at full) and every dot of it grows towards `full`
      //     springs  spiky; dunes: the same with a slow, broad shape (`freq` 0.035): the columns rise as smooth hills
      //   trace    a line of fine dots `line` px in from the edge, which a voice bends into a waveform: the sum of
      //            `waves` ([length px, cycles per second, weight]) running along it, as tall as the voice there; inward
      //            up to `in` px, outward up to `out` (softly, it never touches the edge). Louder dots are larger
      //     trace    both ways round a line 7 in, like an oscilloscope
      //     wave     one way only, from the very edge inward (the waveform rectified smoothly): sharp crests standing in
      stretch: { kind: 'stretch', rows: 1, gap: 0, pitch: 4, first: 3, rest: 0.7, base: 0.95, tip: 0.32, reach: 13, travel: 700, gain: 1.5, freq: 0.16, rate: 1.4, sharp: 2.2, depth: 0.85, fade: 0.2, idle: 0.04, up: 28, down: 7, envUp: 20, envDown: 4 },
      fur: { kind: 'stretch', rows: 1, gap: 0, pitch: 2.2, first: 2.5, rest: 0.42, base: 0.58, tip: 0.2, reach: 10, travel: 700, gain: 1.4, freq: 0.08, rate: 1.1, sharp: 1.5, depth: 0.75, fade: 0.2, idle: 0.05, up: 22, down: 6, envUp: 16, envDown: 3.5 },
      tall: { kind: 'stretch', rows: 1, gap: 0, pitch: 5, first: 3, rest: 0.8, base: 1.1, tip: 0.35, reach: 26, travel: 700, gain: 1.5, freq: 0.2, rate: 1.5, sharp: 2.6, depth: 0.9, fade: 0.2, idle: 0.03, up: 26, down: 6, envUp: 20, envDown: 4 },
      bars: { kind: 'stretch', rows: 1, gap: 0, pitch: 5, first: 3, rest: 0.8, base: 0.8, tip: 0.8, reach: 12, travel: 700, gain: 1.4, freq: 0.18, rate: 1.6, sharp: 1.6, depth: 0.8, fade: 0.2, idle: 0.04, up: 30, down: 7, envUp: 20, envDown: 4 },
      peaks: { kind: 'stretch', rows: 1, gap: 0, pitch: 4, first: 3, rest: 0.7, base: 0.95, tip: 0.32, reach: 13, travel: 700, gain: 1.5, freq: 0.16, rate: 1.4, sharp: 2.2, depth: 0.85, fade: 0.2, idle: 0.04, up: 28, down: 7, envUp: 20, envDown: 4, peak: { r: 0.6, above: 2.5, hold: 0.35, fall: 3 } },
      springs: { kind: 'springs', rows: 4, gap: 2.1, pitch: 3.5, first: 2.5, n: 4, radii: [0.75, 0.55, 0.42, 0.32], full: 0.95, reach: 11, travel: 700, gain: 1.5, freq: 0.17, rate: 1.5, sharp: 2, depth: 0.85, fade: 0.2, idle: 0.04, up: 26, down: 6, envUp: 20, envDown: 4 },
      dunes: { kind: 'springs', rows: 4, gap: 2.1, pitch: 3, first: 2.5, n: 4, radii: [0.7, 0.5, 0.38, 0.28], full: 0.9, reach: 11, travel: 700, gain: 1.4, freq: 0.035, rate: 0.7, sharp: 1.2, depth: 0.7, fade: 0.2, idle: 0.05, up: 18, down: 5, envUp: 14, envDown: 3 },
      trace: { kind: 'trace', rows: 1, gap: 0, pitch: 1.6, first: 3, line: 7, in: 8, out: 5, r: 0.42, rFull: 0.8, waves: [[28, 1.3, 0.6], [67, -0.8, 0.4]], travel: 700, gain: 1.6, freq: 0.012, rate: 0.9, sharp: 1, depth: 0.5, fade: 0.2, idle: 0.06, up: 20, down: 5, envUp: 14, envDown: 3.5 },
      wave: { kind: 'trace', rows: 1, gap: 0, pitch: 1.6, first: 3, line: 3, in: 13, out: 0, one: true, r: 0.42, rFull: 0.85, waves: [[34, 1.1, 0.6], [79, -0.6, 0.4]], travel: 700, gain: 1.6, freq: 0.012, rate: 0.9, sharp: 1, depth: 0.5, fade: 0.2, idle: 0.04, up: 20, down: 5, envUp: 14, envDown: 3.5 },
      tide: { rows: 1, pitch: 3, first: 3, gap: 0, min: 0.3, max: 1.05, spread: 0.5, rest: 0.14, gain: 1.6, up: 10, down: 2.2, base: 0.3, soft: 0.08, comet: 0.12, orbit: 0.35 },
    } },
  edgeAppears: { duration: 0.45, curve: [0.2, 0, 0, 1], from: 0.35 },
  // The rows of the edge. Two is the form in use; three, with slightly smaller dots, is there to be tried
  // (Settings › Look › The agent's edge; `edgeRows`). pitch: from dot to dot along the edge · first: the outer row, in
  // from the edge · gap: from row to row · rest, lit: the radius of an outer dot at rest and fully lit. Nothing
  // reaches 12 in, where a screen's content begins.
  // Round 32 ("three rows might be too much; rather two rows of dots, or three rows but with a ramp"): two rows are in
  // use. The other choice is `ramp`: three rows of which each inner one ends sooner (`reach`: its share of the length)
  // and has smaller dots, so the dots thin out toward the screen like a wedge. min, max: the radius of a dot that is only
  // marked and of a fully lit one, in the outer row.
  edgeRows: { two: { rows: 2, pitch: 5, first: 4, gap: 4.6, min: 0.5, max: 1.3, reach: [1, 1] }, ramp: { rows: 3, pitch: 4.6, first: 3.8, gap: 3.9, min: 0.46, max: 1.2, reach: [1, 0.68, 0.4] } },
  // The island between the two sides: four versions to choose from (Settings › Look › The island). Sizes are
  // Round 38 f, Home as a menu (os/shell.js drawMenu): the words, and how long the cursor stands on a line before it opens
  menu: { title: 'violet', agent: 'talk', agentNote: 'say what you need', running: 'on', openAfter: 0.16, hints: [['tap', 'open'], ['power twice', 'talk'], ['pull down', 'search']] },
  // Round 38, the play icons (src/icons/play.js; the owner: "more fun, animated, more gamified"). Each application is a character
  // in blocks on a `grid` of 24. Its idle film (a fidget, at `idleFps`) plays when it appears and then again after a rest drawn at
  // random between `fidget` seconds, so no two tiles move together. A touch plays the hop at once, over whatever it was doing:
  // `hop.frames` are [rise in cells (up is negative), width ×, height ×] at `hop.fps`; the drawing is made again at each size, so
  // an outline stays one pixel. The same hop for every icon, so the set feels like one game; each adds a burst of its own.
  playIcons: { grid: 24, idleFps: 12, fidget: [3, 9], hop: { fps: 15, frames: [[0, 1, 1], [0, 1.12, 0.84], [-2, 0.9, 1.12], [-4, 0.95, 1.05], [-5, 1, 1], [-5, 1, 1], [-4, 1, 1], [-2, 1, 1.04], [0, 1.14, 0.82], [0, 0.95, 1.06], [0, 1.03, 0.98], [0, 1, 1], [0, 1, 1], [0, 1, 1]] } },
  // Round 38 i: the owner's pictures in three pixel sets (src/icons/bits.js): bold (a line two pixels wide on 24 × 24), tone (that line,
  // filled with a half tone) and chunk (solid on 16 × 16). Every picture is a film, [frames a second, frames]; frame 0 is the picture at
  // rest. It plays now and then (fidget, seconds) and hops when touched (playIcons.hop). heart: the beat, a scale per frame. needle: the
  // compass needle's swing, [degrees at the start, how much of each swing is left, where it settles, clockwise from north]. pixels: frames a picture is held,
  // and frames its pixels take to turn over.
  bitIcons: { fidget: [3, 9],
    films: { music: [12, 24], recorder: [12, 24], calculator: [6, 13], compass: [12, 22], notes: [10, 22], maps: [8, 16], arcade: [8, 12], health: [10, 14],
      pixels: [10, 56], community: [8, 24], settings: [10, 12], browser: [8, 16], store: [12, 14], chess: [8, 12], meld: [8, 20], weather: [6, 16],
      camera: [10, 12], clock: [8, 12], messages: [6, 12], calendar: [4, 8], dice: [10, 18], missions: [5, 30] },
    heart: [1, 1.08, 1.12, 1.04, 1, 1, 1.06, 1.08, 1.02, 1, 1, 1, 1, 1], needle: [70, 0.62, 45], pixels: { hold: 9, turn: 5 } },
  // Round 38 k: the five study sets the owner chose, as icon themes (src/icons/art.js). Each picture is a film of drawings that
  // plays now and then (fidget, seconds) and when touched (then it presses in first: press, a scale per key). lcd: pixels on a
  // toy's glass, the air between them (gap, of a pixel) and the unlit ones a ghost (ghost, an opacity). slit: upright bars (bar,
  // of the pitch), the dark bars a ghost. stencil: pieces of one width (width, of 24); lcdlit and lit: lcd and slit with only the lit pixels and bars (the owner, 7 Dec: "without the grey slits round it"); sketch, rough, scrawl: the marker
  // drawn more roughly ("more rough, more unsmooth, more roughly sketched"): sketch is a thin line traced over itself (passes: how
  // far each pass wanders, how much of it is drawn); rough a fat line with a torn edge (edge: how far the edge is torn, grain: how
  // fine the tear; again: a second, thinner pass); scrawl a quick line gone over a second time, part of the way; pressed (the owner, 7 Dec: the stencil's pressed look, on the icon's own pieces only): each piece sunk into its
  // tile, a shade on its upper edge and light on its lower (opacities, and how far each edge is moved, of 24). marker: a hand line (width, of 100); it
  // draws itself in draw frames and then boils (boil: frames, how far a point wanders). ascii: characters (advance and line,
  // of the type's size). fps per set.
  // Round 38 n, Stamp (a study, after the hand-cut camp icons; src/icons/studies/stamp.js): bow, how far a knife cut bows (of its
  // length); edge, how far the printed edge wavers and spread, how far the ink spreads (both of 100); grain, where the noise
  // makes a white fleck (0–1, higher = fewer) and zone, where the ink took badly enough to fleck at all (0–1, higher = fewer
  // places); rim, the white rim round a piece laid over another (of 100). fps: the films (iconTheme stamp, round 38 n), stop
  // motion: the same pieces moved a step at a time, frames a second. live: Stamp live (asked 7 Dec), the grain printed anew
  // this many times a second for as long as an icon is shown; Stamp clean has no grain at all.
  stampIcons: { bow: 0.024, edge: 1.15, spread: 0.42, grain: 0.64, zone: 0.5, rim: 3.2, fps: 8, live: 8 },
  artIcons: { fidget: [3, 9], press: [1, 0.88, 1.04, 1], lcd: { gap: 0.14, ghost: 0.08, fps: 8 }, slit: { bar: 0.5, ghost: 0.14, fps: 8 },
    lit: { bar: 0.5, fps: 8 }, sketch: { width: 2.2, passes: [[2.6, 1], [3.2, 0.94], [2.4, 0.82]] }, rough: { width: 6.6, edge: 3.4, grain: 0.07, again: [3.4, 2.2] },
    scrawl: { width: 4.4, passes: [[3.8, 1], [4.6, 0.66]] },
    stencil: { width: 2, fps: 8 }, pressed: { shade: 0.5, light: 0.9, hole: 0.07, shift: [0.34, 0.4] }, marker: { width: 5.2, draw: 7, boil: [4, 0.9], fps: 9 }, ascii: { advance: 0.6, line: 1.12, fps: 5 } },
  // [width, height, from the top]; the tab hangs from the top edge, 8 of it above the glass.
  island: { word: [96, 24, 6], line: [72, 24, 6], tab: [48, 22, -8], tabAnswered: 10, hidden: [48, 32, -8] },
  // The line in the island.
  islandLine: { short: 20, long: 46, thick: 2.5, thinking: 32, bead: 10, follow: 16, voiceGain: 1.6 },
  // (round 40) the agent's ring as the Mac companion draws it (os/ring.js, ported from companion/mac/VioletAgent/Ring.swift):
  // modes blend at rate 5 a second (about 0.4 s); the extra grains gather at 3 and leave at 2; it breathes on 0.82 and
  // 1.93 rad/s (2.8% and 1.1%); a voice eases up at 14 and down at 4.5 and decays at 2.6; thinking, three comets at 2.6 rad/s.
  // Sizes on the phone: 216 over "What should we make?" (the Mac's is 176: the owner wanted it larger), 40 beside the
  // newest answer, 28 in a key ("Hand to agent", "Add a setting"); grains drawn 2.1× a phone pixel at 48 and under, 1.45 above.
  ring: { blend: 5, join: [3, 2], breathe: [[0.82, 0.028], [1.93, 0.011]], voice: { up: 14, down: 4.5, decay: 2.6 }, comets: 2.6, size: { home: 216, beside: 40, key: 28 }, grain: { small: 2.1, large: 1.45, smallAt: 48 } },
  // (round 40) the flag of Missions is always in the wind: a wave runs along its cloth once every `period` seconds, held at
  // the pole, freest at the far edge (src/icons/flag.js). Vector sets morph 12 phases; the hand-drawn sets play 8 at 8 fps.
  flag: { period: 1.8, phases: 12, film: { frames: 8, fps: 8 }, amp: 1.3, wavelengths: 1.1 },
  // (round 40) the spacing sliders act while dragged; the gap everywhere sets Home's gap back to follow it
  spacing: { live: true, seamClearsHomeGap: true },
};
