// The apps that are on the phone today: the twelve on Home, and Lastbook (an offline survival library whose map set is
// what Maps shows) standing out among them. Three ways of laying them out:
//   a  one large card for Lastbook (its words at the left, the map's screen at the right, cut by the card's foot) on the
//      wider part of the golden section; beside it the twelve as small soft tiles, each with the system's own dot
//      picture and its name
//   b  a row of tall cards moved sideways, each a screen of the system as it is: Lastbook's first and wider (its words
//      beside the map), then others, each with its name in a chip at the card's foot; under the row the twelve names as
//      chips, and two paddles
//   c  a quiet list: Lastbook as the first, larger row with a strip of its map; under it the twelve as plain rows, the
//      name at the left and the dot picture at the right
// The pictures are stills of the system's own screens (public/screens) and its own dot pictures (kit.js).
// What is said of Lastbook is only what the phone system's notes say (faceplate/docs/research/maps-analysis.md,
// faceplate/HANDOFF.md, round 23): it is an offline survival library; its map answers where help, water, supplies and
// food are, with no network; it has a caution with each kind of place; Maps on the phone shows a Lastbook map set.
import './apps.css';
import { $, $$, still, dotPicture } from '../kit.js';

// "only on Violet OS" is the owner's wish and is NOT confirmed (Lastbook is a project of its own). It is written in
// this one place: make it '' and the chip is gone from every layout.
const ONLY = 'only on violet os';

const HEAD = 'The apps that are on it today.', BODY = 'Home has twelve apps today. What is not there yet, your agent builds.';
const LAST = { name: 'Lastbook', where: 'in maps', text: 'An offline survival library. Its map is the one in Maps: where help, water, supplies and food are, with no network, and a caution with each kind of place.',
  layers: ['help', 'water', 'supplies', 'food'], still: 'maps-dark', alt: 'The Maps screen of the phone, dark: streets, a river, and round markers that count the places near you; under the map a search field and the keys all, help, water, supplies, food.' };
// the twelve on Home, in its order, with the name of each one's dot picture (Arcade has none of its own here: the game in it stands for it)
const APPS = [['Music', 'music'], ['Recorder', 'recorder'], ['Calculator', 'calculator'], ['Compass', 'compass'], ['Notes', 'notes-nib'], ['Maps', 'maps'], ['Arcade', 'chess'], ['Health', 'health'], ['Icons', 'pixels'], ['Store', 'store'], ['Settings', 'settings'], ['Browser', 'browser']];
// the screens of layout b after Lastbook's: [the pill on it, the still, what it shows]
const SHOTS = [['music', 'music-player', 'The music player: a large round picture made of dots, a track, and the keys back, pause and next.'], ['store', 'store', 'The store: a search field, and a list of apps with a key to fetch each.'],
  ['home', 'home-many', 'Home: twelve tiles, each with a name and a picture made of dots.'], ['settings', 'updates-verifying', 'Settings, updates: the version of the system and a bar that shows a new one being verified.'], ['lock screen', 'lock-screen', 'The lock screen: the time, the date and a keypad.']];

const head = `<header class="sec-head keyed rise"><h2>${HEAD}</h2><div class="layouts" data-layouts="apps"></div><p class="body">${BODY}</p></header>`;
const only = ONLY ? `<span class="chip on">${ONLY}</span>` : '';
const words = `<div class="apps-words"><h3>${LAST.name}</h3><p>${LAST.text}</p><div class="apps-chips">${only}<span class="chip">${LAST.where}</span></div></div>`;
const layers = `<div class="apps-chips apps-layers" aria-label="what its map shows">${LAST.layers.map((l) => `<span class="chip">${l}</span>`).join('')}</div>`;
const shot = (name, alt, cls = '') => `<img class="apps-shot ${cls}" src="/screens/${name}.png" alt="${alt}" width="720" height="1600" loading="lazy" decoding="async" draggable="false">`;
const dot = (icon) => `<canvas data-dots="${icon}" aria-hidden="true"></canvas>`;
const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the screens before' : 'the next screens'}" data-d="${d}"></button>`;

const MARKUP = {
  a: () => `${head}<div class="apps-a rise"><article class="apps-last media">${words}${layers}${shot(LAST.still, LAST.alt)}</article>
    <ul class="apps-grid" aria-label="The twelve apps on Home">${APPS.map(([n, i]) => `<li class="cbox apps-tile">${dot(i)}<span>${n}</span></li>`).join('')}</ul></div>`,
  b: () => `${head}<div class="apps-b rise"><div class="apps-row" tabindex="0" role="group" aria-label="Screens of the phone's apps. The arrow keys move them.">
      <article class="apps-card apps-wide media">${words}${layers}${shot(LAST.still, LAST.alt)}</article>
      ${SHOTS.map(([tag, name, alt]) => `<article class="apps-card media"><div class="apps-view">${shot(name, alt)}</div><span class="chip apps-tag">${tag}</span></article>`).join('')}</div>
    <div class="apps-nav"><ul class="apps-names" aria-label="The twelve apps on Home">${APPS.map(([n]) => `<li class="chip">${n.toLowerCase()}</li>`).join('')}</ul><div class="apps-pads">${pad(-1)}${pad(1)}</div></div></div>`,
  c: () => `${head}<div class="apps-c rise"><article class="apps-lead cbox">${words}<div class="apps-strip">${shot(LAST.still, LAST.alt)}</div></article>
    <ul class="apps-list" aria-label="The twelve apps on Home">${APPS.map(([n, i]) => `<li class="cbox apps-line"><span>${n}</span>${dot(i)}</li>`).join('')}</ul></div>`,
};

export default {
  id: 'apps',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let off = [];
    ctx.onLayout((v) => {
      off.forEach((f) => f()); off = [];
      el.innerHTML = MARKUP[v]();
      $$('canvas[data-dots]', el).forEach((c) => dotPicture(c, c.dataset.dots, '--ink'));
      if (v === 'b') {
        // the row: moved by a finger, the wheel, the arrow keys (it is the browser's own scrolling, with its snapping) and
        // the two paddles, which go on by about one screen's worth of cards. The row is measured when its size changes;
        // a scroll reads one number.
        const row = $('.apps-row', el), pads = $$('.paddle', el); let max = 0, raf = 0;
        const mark = () => { raf = 0; const x = row.scrollLeft; pads[0].disabled = x <= 2; pads[1].disabled = x >= max - 2; };
        const measure = () => { max = row.scrollWidth - row.clientWidth; mark(); };
        const onScroll = () => { if (!raf) raf = requestAnimationFrame(mark); };
        row.addEventListener('scroll', onScroll, { passive: true });
        pads.forEach((b) => b.addEventListener('click', () => row.scrollBy({ left: +b.dataset.d * Math.max(240, row.clientWidth * 0.6), behavior: still ? 'auto' : 'smooth' })));
        const ro = new ResizeObserver(measure); ro.observe(row); measure();
        off.push(() => { ro.disconnect(); cancelAnimationFrame(raf); });
      }
    });
  },
};
