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
    { spec: 'phone', name: 'The Violet phone', text: 'Ours. The kernel runs on the one chip that everything else on the phone answers to.' },
    { spec: 'heli', name: 'Autonomous helicopters and drones', text: 'DARPA’s HACMS programme flew them on it. Hackers were given the aircraft and could not take it.' },
    { spec: 'guard', name: 'Military cross-domain guards', text: 'The box between a secret network and an open one: two computers that share nothing, and one guard between them.' },
    { spec: 'sat', name: 'Satellites', text: 'Where nobody can come and fix it.' },
    { spec: 'arm', name: 'Automotive and industrial platforms', text: 'Machines that work beside people, like those on Kry10.' },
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
export const CMP = { head: '$99. Compare that.', cols: [['Violet', '$99', 'with Violet OS installed and your drawing on its back'], ['iPhone', 'from $799', ''], ['Android phone', '$100 to $1,300', '']], rows: [
  ['kernel', ['seL4', 'mathematically proven'], ['XNU', 'tested, not proven'], ['Linux', 'tested, not proven']],
  ['code you must trust', ['10,000 lines', 'every one checked'], ['millions of lines', 'nobody has read them all'], ['30,000,000 lines', 'nobody has read them all']],
  ['source', ['open', 'all of it'], ['closed', ''], ['open in part', '']],
  ['a new app', ['ask for it', 'built in seconds'], ['the App Store', 'what is in it'], ['the Play Store', 'what is in it']],
  ['defense', ['an LLM, live', 'watching while you use it'], ['review', 'before release'], ['scans', 'now and then']],
  ['the back', ['yours', 'your design, lasered'], ['a colour', ''], ['a colour', '']],
] };

// ── the project
export const SOURCE = {
  head: 'Violet is built in the open.',
  body: 'The kernel, the OS, every app and this page are public under the MIT licence. Two people have written it so far. It needs more.',
  ways: [['Read it', 'All of it is on GitHub. Nothing is held back.'], ['Run it', 'It compiles in seconds, not hours. On the phone, or in the emulator on your Mac.'], ['Change it', 'Open a pull request. What is good goes to every Violet phone, with your name on it.']],
  counts: { people: [2, 'people have written it'], open: [16, 'things are open to build'] },
};

// ── what is open to build (name, what it belongs to, the system's dot picture for it)
export const BUILD = {
  head: 'We need you.',
  body: 'These are open today. Take one, or bring your own.',
  list: [['Phone Internet on the Moto G Play', 'radio', 'browser'], ['Bluetooth on the Moto G Play', 'radio', 'recorder'], ['All eight cores', 'kernel', 'pixels'], ['A camera app', 'apps', 'camera'],
    ['Verified boot on the handset', 'security', 'settings'], ['Community compute', 'agent', 'globe'], ['Violet on more phones', 'hardware', 'compass'], ['Whatever you want on it', 'yours', 'build']],
};

// ── the phone to buy
export const ORDER = {
  head: 'Violet phone', price: 99,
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
