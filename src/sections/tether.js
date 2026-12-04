// Reverse tether: the Violet phone goes online through the phone you already have (the iPhone app "Violet Relay").
// The facts are the VioletOS repository's: no working mobile radio in the Violet phone yet; Violet Relay on the iPhone;
// pairing with the Mac by one code, then encrypted end to end, by relay or directly.
// Layouts (they differ in idea):
//   a  one large card: your phone (a plain soft object) and Violet (seen through, its screen live), a few dots
//      travelling along an arc between them, a pill on the arc; three short facts in soft boxes under it
//   b  three tall cards in a row, one small live picture each: your phone with its signal, the switch of Violet Relay
//      going on, Violet online
//   c  a centred statement and one wide strip: violet, your phone, the internet, three pills joined by moving dots
// Everything that moves is transform or opacity, runs only while the section is seen, and stands still for reduced motion.
import './tether.css';
import { $, $$, still, dotPicture } from '../kit.js';
import { xrayView } from '../xray.js';

const HEAD = 'Online through the phone you already have.';
const BODY = 'The Violet phone has no working mobile radio of its own yet. It rides on the phone in your pocket, so your number, your plan and that phone stay as they are.';
const FACTS = [
  ['Keep your phone.', 'Your number and your plan stay where they are. Nothing new to sign, no second SIM.'],
  ['Open Violet Relay.', 'An app for your iPhone. It shares the phone’s connection with Violet.'],
  ['Violet is online.', 'Pairing with your Mac is one code to scan. After that it is encrypted end to end, by relay or directly.'],
];
const SAY = 'Two phones side by side: the phone you already have, and Violet. The connection crosses from the first to the second.';

const EYE = 46, VIEW = 2 * EYE * Math.tan((28 * Math.PI) / 360), PH = 16.4;   // the scanner's own measures (see xray.js)
const keys = '<div class="layouts" data-layouts="tether"></div>';
const head = `<header class="sec-head keyed rise"><h2>${HEAD}</h2>${keys}<p class="body">${BODY}</p></header>`;
const facts = (cls) => FACTS.map(([a, b]) => `<article class="cbox ${cls}"><h3>${a}</h3><p>${b}</p></article>`).join('');
const bars = '<span class="tether-bars"><i></i><i></i><i></i><i></i></span>';
const sw = (cls = '') => `<span class="tether-sw ${cls}"><i></i></span>`;
// the phone you have: a plain soft object. Its screen shows the signal it has and the switch of Violet Relay.
const mine = (cls = '') => `<div class="tether-mine ${cls}" aria-hidden="true"><div class="tether-scr"><b></b>${bars}${sw('on')}</div></div>`;
const violet = '<canvas class="tether-violet" aria-hidden="true"></canvas>';
const track = (n) => Array.from({ length: n }, (_, i) => `<i style="--a:${(-35.5 + (71 * i) / (n - 1)).toFixed(2)}deg"></i>`).join('');
const row = (n) => Array.from({ length: n }, () => '<i></i>').join('');

const MARKUP = {
  a: () => `${head}
    <figure class="media tether-card rise" role="img" aria-label="${SAY}">
      <div class="tether-duo">
        ${mine()}
        <div class="tether-link" aria-hidden="true"><div class="tether-track">${track(17)}</div><div class="tether-go"><i></i></div><div class="tether-go"><i></i></div><div class="tether-go"><i></i></div><span class="chip tether-relay">violet relay</span></div>
        ${violet}
        <span class="chip tether-l0">your phone</span><span class="chip tether-l1">violet</span>
      </div>
    </figure>
    <div class="tether-facts rise">${facts('tether-fact')}</div>`,
  b: () => `<header class="sec-head keyed rise"><h2>${HEAD}</h2>${keys}</header>
    <div class="tether-steps rise">
      <article class="media tether-step"><div class="tether-pic" aria-hidden="true">${mine('live')}</div><h3>${FACTS[0][0]}</h3><p>${FACTS[0][1]} The Violet phone has no working mobile radio of its own yet.</p></article>
      <article class="media tether-step"><div class="tether-pic" aria-hidden="true">${sw('big live')}<span class="chip">violet relay</span></div><h3>${FACTS[1][0]}</h3><p>${FACTS[1][1]}</p></article>
      <article class="media tether-step"><div class="tether-pic" aria-hidden="true">${violet}<span class="chip tether-on"><i></i>online</span></div><h3>${FACTS[2][0]}</h3><p>${FACTS[2][1]}</p></article>
    </div>`,
  c: () => `<header class="tether-mid rise"><h2>${HEAD}</h2><p class="body">${BODY}</p></header>
    <figure class="media tether-strip rise" role="img" aria-label="Violet reaches the internet through your phone.">
      <span class="tether-pill"><i class="tether-mini hot"></i>violet</span>
      <span class="tether-line" aria-hidden="true">${row(14)}<b></b><b></b></span>
      <span class="tether-pill"><i class="tether-mini"></i>your phone</span>
      <span class="tether-line" aria-hidden="true">${row(14)}<b></b><b></b></span>
      <span class="tether-pill"><canvas class="tether-globe" aria-hidden="true"></canvas>the internet</span>
    </figure>
    <p class="tether-foot rise">Violet Relay, an app for your iPhone, shares its connection. Pairing with your Mac is one code to scan, then encrypted end to end.</p>
    <div class="tether-keys">${keys}</div>`,
};

export default {
  id: 'tether',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let views = [], dark = false;
    ctx.onLook((L) => { dark = !!L.dark; });
    // the animations run only while the section is seen
    new IntersectionObserver(([e]) => el.classList.toggle('tether-run', e.isIntersecting && !still), { rootMargin: '80px' }).observe(el);
    ctx.onLayout((v) => {
      for (const x of views) x.remove(); views = [];
      el.innerHTML = MARKUP[v]();
      // Violet, seen through, its home screen on: it turns a few degrees, slowly
      for (const cv of $$('.tether-violet', el)) views.push(xrayView(cv, {
        pose: (t) => ({ s: (0.9 * VIEW) / PH, x: 0, y: 0, ry: -0.26 + (still ? 0 : Math.sin(t * 0.5) * 0.12), rx: still ? 0 : Math.sin(t * 0.31 + 1) * 0.03, xr: dark ? 0.16 : 0.07, face: 1 }),
        screens: () => ['home-many'],
      }));
      const g = $('.tether-globe', el); if (g) dotPicture(g, 'globe', '--ink');
    });
  },
};
