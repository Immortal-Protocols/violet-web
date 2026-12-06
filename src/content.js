// The words and facts of the page, in one place, so that every layout of a section says the same thing.
// The headlines are the founder's own lines. Nothing here is numbered, nothing is in capitals.
export const REPO = 'https://github.com/Immortal-Protocols/VioletOS';

// ── the kernel's size
export const KERNEL = {
  head: 'A military-grade, mathematically verifiable kernel.',
  body: 'The kernel is the one program that controls everything on a phone. If it is wrong, nothing above it is safe.',
  theirs: { n: 30000000, label: '30,000,000', what: 'lines in the kernel under other phones', note: 'Too many for anyone to check. It is tested, and its mistakes are found later, one at a time.' },
  ours: { n: 10000, label: '10,000', what: 'lines in ours', note: 'Small enough to prove: a machine has checked, line by line, that the code does exactly what it says.' },
};

// ── where the kernel is used (the drawings are named by `spec`)
export const USES = {
  head: 'Where our kernel is used, besides us.',
  list: [
    { spec: 'phone', name: 'The Violet phone', text: 'The kernel runs on the main chip. Every other part of the phone answers to it.' },
    { spec: 'heli', name: 'Autonomous helicopters and drones', text: 'Flown in DARPA’s HACMS programme. The red team could not take the aircraft over.' },
    { spec: 'guard', name: 'Military cross-domain guards', text: 'Stands between a classified network and an open one and decides what may pass.' },
    { spec: 'sat', name: 'Satellites', text: 'For computers in orbit, where a fault cannot be reached and repaired by hand.' },
    { spec: 'arm', name: 'Automotive and industrial platforms', text: 'Under vehicles and factory machines that work beside people, as on Kry10.' },
  ],
};

// ── create and share
export const MAKE = {
  head: 'Create and share apps.',
  body: 'Say what you want. Your agent writes it, builds it and puts it on your phone. One more word and it is in the store for everyone.',
  say: 'a simple scorekeeper', picks: ['a simple scorekeeper', 'dice I can shake', 'a habit tracker', 'a moon lander game'],
  steps: [
    { at: 0.9, name: 'You say it', text: 'In your own words, to your agent.' },
    { at: 2.6, name: 'Your agent takes it', text: 'It looks in the store. Nothing fits, so it starts one.' },
    { at: 5.4, name: 'It writes it', text: 'With the coding agent you already use, on your Mac.' },
    { at: 9.6, name: 'It builds it', text: 'In seconds, not hours.' },
    { at: 13.2, name: 'It is on your phone', text: 'Checked, installed, with its own tile on Home.' },
    { at: 15.2, name: 'You share it', text: 'One word, and it is public, tagged for the Violet store. Anyone can have it.' },
  ],
  seconds: 15.2, small: 'no developer account · no review · no fee',
  store: [['weather', 'Weather', 'the agent', 18420], ['browser', 'Browser', 'LadybirdBrowser', 15210], ['camera', 'Camera', 'the agent', 12980], ['calendar', 'Calendar', 'the agent', 7310]],
};

// ── community compute
export const COMMONS = {
  head: 'Community compute.',
  body: 'One Mac with enough memory runs the models. Share it with family, friends, church, company: their Violet phones send their work to it, so nobody needs a plan of their own.',
  groups: [{ name: 'family', n: 4 }, { name: 'friends', n: 8 }, { name: 'church', n: 24 }, { name: 'company', n: 60 }],
  facts: [['1', 'Mac does the thinking'], ['0', 'plans they pay for']],
};

// ── what it connects to
export const CONNECT = {
  mac: { head: 'Mac companion app.', body: 'Pair once by scanning a code. From then on the heavy work happens on your Mac, and reaches the phone encrypted end to end, over any network.',
    facts: [['the agent', 'thinks on your Mac'], ['your apps', 'are built on your Mac'], ['the defense', 'runs on your Mac']], film: null /* the owner's film of the app goes here: '/film/companion.mp4' */ },
  tether: { head: 'Reverse tether.', body: 'Violet goes online through the phone you already pay for. Its mobile data crosses to Violet; nothing else changes on it.',
    facts: [['no SIM', 'in the Violet phone'], ['no second contract', 'to pay for'], ['any network', 'your other phone has']] },
};

// ── compare
export const CMP = { head: '$199. Compare that.', cols: [['Violet', '$199', 'with Violet OS installed and your drawing on its back'], ['iPhone', 'from $799', ''], ['Android phone', '$100 to $1,300', '']], rows: [
  ['kernel', ['seL4', 'mathematically proven'], ['XNU', 'tested, not proven'], ['Linux', 'tested, not proven']],
  ['code you must trust', ['10,000 lines', 'every one checked'], ['millions of lines', 'nobody has read them all'], ['30,000,000 lines', 'nobody has read them all']],
  ['source', ['open', 'all of it'], ['closed', ''], ['open in part', '']],
  ['a new app', ['ask for it', 'built in seconds'], ['the App Store', 'what is in it'], ['the Play Store', 'what is in it']],
  ['defense', ['an LLM, live', 'watching while you use it'], ['review', 'before release'], ['scans', 'now and then']],
  ['the back', ['yours', 'your design, lasered'], ['a colour', ''], ['a colour', '']],
] };

// ── the project
export const SOURCE = {
  head: 'An operating system built by a crowd.',
  body: 'Violet is open source: the apps, the OS, and the way it goes onto the hardware. Anyone can read it, change it and send it back. This is where it stands today.',
  ways: [['The apps', 'Every app is a public repository. What you build goes into the store for everyone.'], ['The OS', 'The kernel and everything above it are on GitHub. It compiles in seconds, not hours.'], ['The hardware', 'A phone anyone can buy, a Moto G Play 2024. How to put Violet on one yourself is in the repository.']],
  // what is counted, live from GitHub (the numbers here are the last ones seen, and stand until the answer comes)
  live: [['commits', 649, 'commits'], ['pulls', 165, 'pull requests'], ['issues', 20, 'things open to build'], ['contributors', 2, 'contributors']],   // as GitHub had them on 4 Dec 2026   // stars and forks are left out while they are small
  counts: { people: [2, 'people have written it'], open: [16, 'things are open to build'] },
};

// ── what is open to build (name, what it belongs to, the system's dot picture for it)
export const BUILD = {
  head: 'Complete a mission.',   // (round 63; it was "Next missions.")
  body: `Point your AI at our <a class="link" href="${REPO}" rel="noopener">open source</a> repo and contribute an app, an OS improvement, or better security.`,   // (the owner's sentence)
  // name, what it belongs to, the system's dot picture for it, and one sentence that says what it is
  list: [['Phone Internet on the Moto G Play', 'radio', 'browser', 'The modem, so the phone goes online by itself, without a second phone.'],
    ['Bluetooth on the Moto G Play', 'radio', 'recorder', 'For headphones, keyboards and watches.'],
    ['All eight cores', 'kernel', 'pixels', 'The processor has eight cores. Violet should use every one of them.'],
    ['A camera app', 'apps', 'camera', 'An app to take, keep and show pictures.'],
    ['Verified boot on the handset', 'security', 'settings', 'So the phone starts only software that is signed, from the first instruction on.'],
    ['Community compute', 'agent', 'globe', 'One Mac running the models for a whole group of phones.'],
    ['Violet on more phones', 'hardware', 'compass', 'Today it runs on one handset. Bring it to the one in your drawer.'],
    ['Whatever you want on it', 'yours', 'build', 'Your own idea. Open an issue, or just build it.']],
  // what is built already (the same four things for each), so the list reads as one checklist: done first, then what is open
  done: [['Violet OS starts on the Moto G Play', 'kernel', 'pixels', 'seL4 and the system above it, on the real handset.'],
    ['An agent that builds apps', 'agent', 'build', 'You say what you want; it writes it, builds it and installs it.'],
    ['The open app store', 'apps', 'store', 'Apps are public repositories; the store lists them within minutes.'],
    ['Pairing with your Mac', 'agent', 'settings', 'One code to scan; from then on encrypted end to end.'],
    ['Internet through the phone you have', 'radio', 'browser', 'Reverse tether: Violet goes online through your other phone.'],
    ['Violet Shield', 'security', 'compass', 'Rules on the phone, and a model on your Mac that watches what apps do.'],
    ['Twelve apps on Home', 'apps', 'notes', 'Music, maps, notes, a browser, a calculator and more.']],
};

// ── the missions, in three kinds (the owner: apps, OS, security): the name, the system's dot picture, the points, one sentence that says what it is.
// The points are a proposal (nothing in the project sets them yet). Five were added to fill the lists and are examples, not yet anything the
// project has opened: A messages app, Offline maps, A podcast app, Encrypted storage, Rules for what an app may do.
export const MISSIONS = [
  { kind: 'Apps', items: [
    { name: 'A camera app', dots: 'camera', pts: 450, text: 'An app to take, keep and show pictures.' },
    { name: 'A messages app', dots: 'messages', pts: 400, text: 'Write and read messages, with everyone you write to in one list.' },
    { name: 'Whatever you want on it', dots: 'build', pts: 300, text: 'Your own idea. Open an issue, or just build it.' },
    { name: 'Offline maps', dots: 'maps', pts: 280, text: 'Maps that are kept on the phone and work without a connection.' },
    { name: 'A podcast app', dots: 'music', pts: 250, text: 'Follow shows, download episodes and listen.' }] },
  { kind: 'OS', items: [
    { name: 'Phone Internet on the Moto G Play', dots: 'browser', pts: 800, text: 'The modem, so the phone goes online by itself, without a second phone.' },
    { name: 'All eight cores', dots: 'pixels', pts: 700, text: 'The processor has eight cores. Violet should use every one of them.' },
    { name: 'Bluetooth on the Moto G Play', dots: 'recorder', pts: 650, text: 'For headphones, keyboards and watches.' },
    { name: 'Violet on more phones', dots: 'compass', pts: 500, text: 'Today it runs on one handset. Bring it to the one in your drawer.' }] },
  { kind: 'Security', items: [
    { name: 'Verified boot on the handset', dots: 'settings', pts: 600, text: 'So the phone starts only software that is signed, from the first instruction on.' },
    { name: 'Encrypted storage', dots: 'files', pts: 550, text: 'Everything kept on the phone is encrypted, and opens only with your key.' },
    { name: 'Rules for what an app may do', dots: 'open', pts: 450, text: 'Clear rules for what each app may touch, checked by the system.' }] },
];

// ── the phone to buy
export const ORDER = {
  head: 'Violet phone', price: 199,
  has: [['The phone', 'Moto G Play 2024 · 6.5 in · 5000 mAh'], ['Violet OS', 'installed, open source, on a kernel of proof'], ['Your back', 'lasered in the drawing you choose'], ['Your agent', 'the Mac companion app, free']],
  pictures: [['back', 'the back, with your drawing'], ['front', 'Violet OS'], ['agent', 'your agent, asked for an app'], ['inside', 'under the back'], ['apart', 'every layer of it'], ['scan', 'seen through'], ['camera', 'the camera'], ['edge', '8.3 mm']],
  note: 'This is a preview of the order. Nothing was sent and nothing was charged.',
};

export const FAQ = { head: 'Questions.', list: [
  ['Which phone is it?', 'A Motorola Moto G Play 2024 with Violet OS installed and your drawing on its back: a 6.5 inch screen, a Snapdragon 680, a 5000 mAh battery and a fingerprint reader in the power key.'],
  ['Is there Android underneath?', 'No. No Android and no Linux. Violet OS runs directly on seL4, and its apps are ordinary programs in Rust, C, Go or Python.'],
  ['Do I need a Mac?', 'For the agent, today, yes. The agent thinks and builds on your Mac and installs what it made on the phone. What is on the phone keeps working without it.'],
  ['How does it get online?', 'Over Wi-Fi. Away from Wi-Fi it uses reverse tether: it goes online through the phone you already have.'],
  ['What does active defense see?', 'Nothing until you turn the link on. Then the phone reports what its apps do to your own Mac, and the model there warns you when something is off.'],
  ['Can I read the code?', 'All of it. Violet OS is open source under the MIT licence, on GitHub.'],
  ['What goes on the back?', 'Whatever you draw, describe or upload. A laser lightens the surface in that shape, over the whole back. You can see it but you can’t feel it.'],
] };

// ── what you can do with it (round seven): one card each
export const CAN = {
  head: 'Build your own apps, and have them on your phone in minutes.',
  body: 'Violet is your own OS. You change it by asking.',
  cards: [
    { id: 'agent', name: 'An agent, built in.', text: 'Talk to it. It changes the OS, reshapes an app, or makes a new one, whatever you ask for.' },
    { id: 'build', name: 'Any app you want.', text: 'Build it in minutes, on your phone with the companion app. It compiles in seconds. Then open-source it, so others have it too.' },
    { id: 'store', name: 'An open app store.', text: 'Everyone else builds the same way. Whatever they make, you can have.' },
    { id: 'os', name: 'An OS built together.', text: 'Change it, commit it, and it is in Violet OS. Every improvement the community makes comes to your phone.' },
  ],
};

// ── round 64: the security section in the owner's words (layout m of the kernel section): a heading, a line, three cards
export const MATH = {
  head: 'Built by you, secured by math.', body: 'The most mathematically verified consumer OS in the world.',
  cards: [
    { name: 'Military grade', text: 'Violet is built on seL4, an open-source kernel verified using Isabelle/HOL, and used by military and industry to harden critical systems against cyberattacks.' },
    { name: 'A kernel of proof', text: '24× smaller than iPhone’s kernel and 387× smaller than Android’s. You can mathematically verify Violet OS’s isolation rules.' },
    { name: 'Violet Shield', text: 'Violet Shield uses AI on your Mac to watch what apps send and receive, and alerts you when it spots unusual activity.' },
  ],
};

// ── security, in four layers (round seven). `id` is the layer's number on the handset's parts; `pal` its colours in the scan
export const SECURITY = {
  head: 'The most mathematically verified consumer OS in the world.',
  body: 'Three layers, each with one job. Under the others is seL4, a military-grade, mathematically verifiable kernel.',
  layers: [
    { key: 'kernel', id: 4, pal: 0, name: 'seL4', what: 'the kernel', text: 'Military-grade, and mathematically verified: a machine has checked that its code does exactly what it says. It runs on this one chip, and everything else answers to it.' },
    { key: 'sentinel', id: 2, pal: 1, name: 'Sentinel', what: 'what an app may touch', text: 'Decides what every app may touch: camera, microphone, files, the port. It says no without a clear yes.' },
    { key: 'shield', id: 3, pal: 3, name: 'Violet Shield', what: 'what leaves and enters', text: 'Watches what leaves and enters the phone, and tells you the moment something is off.' },
  ],
};
