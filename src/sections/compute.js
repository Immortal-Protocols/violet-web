// Community compute: people lend each other computing power, so the agent that builds your apps can run on the
// community's machines, not only on your own Mac.
// THIS IS A PLAN. It is not in the VioletOS repository yet. The page says so with one small chip ("planned") and a
// note that what is shown is an example. When it is built: set PLANNED to false (the chip and the notes go).
// No number is given anywhere, and no machine shown is a real one.
// One picture for each layout, drawn the way the machines of "uses" are (the page's shared line drawings, see
// scenes.js and drawings.js): a portable Mac (the page's own), and two drawn here in the same manner, a desktop
// tower and a small box. The machine a build is on is the one whose lines turn to the accent, softly, for a while.
//   a  one very large card: machines standing in a line that goes away, as on a long table (the first and the last
//      are cut by the card); "your build" goes from one to another
//   b  four tall plates as in "uses": a Mac asleep, a desktop, a small box, and the last one: yours, with the key
//   c  everything in one very large container: the statement at its left, the Violet handset at its right, and far
//      behind the handset an arc of small faint machines
// What moves is drawn by the shared renderer only while it is seen; without motion every picture stands still.
import './compute.css';
import { $, $$, still, smooth, REPO } from '../kit.js';
import { box, cyl, tube } from '../drawings.js';

const PLANNED = true;
const HEAD = 'A computer made of everyone’s.';
const BODY = `${PLANNED ? 'The plan: people' : 'People'} lend each other computing power, so the agent that builds your apps can run on the community’s machines as well as on your own Mac.`;
const FACTS = [
  ['What you give', 'Time on your Mac while you are not using it.'],
  ['What you get', 'Your apps are built even while your own Mac is asleep or busy.'],
  ['What stays private', PLANNED ? 'Your work is to travel encrypted, as it does between your phone and your Mac today.' : 'Your work travels encrypted, as it does between your phone and your Mac.'],
];
const PLATES = [['lap-shut', 'Someone’s Mac, asleep'], ['tower', 'A desktop under a desk'], ['mini', 'A small box on a shelf']];
const PI = Math.PI, TX = [PI / 2, 0, 0], TZ = [0, 0, PI / 2];

// ── the words, in three registers, apart from the layout (any words in any layout). Kept in the address
//    (?compute-copy=b) and on the device, as the style of the globe is in source.js.
//    a  what it is, said plainly   b  what you gain   c  the shortest. Each sentence says that it is a plan.
const COPY = {
  a: [HEAD, BODY],
  b: ['Your apps get built while your Mac sleeps.', `${PLANNED ? 'The plan: when' : 'When'} your own Mac is asleep or busy, the agent that builds your apps runs on a Mac someone else has lent. Yours does the same for them.`],
  c: ['Borrow compute. Contribute yours.', `One Mac runs one local model at a time. Joined with other people’s idle Macs it runs several, and when yours is idle it works for them.${PLANNED ? ' Planned, not built yet.' : ''}`],
};
const CK = 'violet-compute-copy', known = (v) => Object.hasOwn(COPY, v || '');
let copy = (() => { let v = null; try { v = new URLSearchParams(location.search).get('compute-copy'); if (!known(v)) v = localStorage.getItem(CK); } catch { /* no store */ } return known(v) ? v : 'c'; })();
function setCopy(v) { if (!known(v)) return; copy = v; try { localStorage.setItem(CK, v); } catch { /* private window */ }
  try { const u = new URL(location.href); u.searchParams.set('compute-copy', v); history.replaceState(history.state, '', u); } catch { /* no history */ } }
const h2 = () => `<h2 data-h>${COPY[copy][0]}</h2>`, body = () => `<p class="body" data-b>${COPY[copy][1]}</p>`;
// the two switches: the layout (the loader fills it) and, beside it, the words
const keys = () => `<div class="compute-keys"><div class="layouts" data-layouts="compute"></div><div class="layouts compute-copy" role="group" aria-label="Words of this section"><span>copy</span>${Object.keys(COPY).map((k) => `<button type="button" data-copy="${k}" aria-pressed="${k === copy}">${k}</button>`).join('')}</div></div>`;
const pill = (text, cls = '') => `<span class="chip compute-pill ${cls}" aria-hidden="true">${text}</span>`;
const chip = PLANNED ? '<span class="chip compute-plan">planned</span>' : '';
const note = (text = 'an example') => (PLANNED ? `<span class="compute-note">${text}</span>` : '');
const lend = `<a class="key" href="${REPO}" rel="noopener">lend your mac</a>`;
const cv = (cls = '') => `<canvas class="compute-cv ${cls}" aria-hidden="true"></canvas>`;
const build = '<span class="chip compute-build" aria-hidden="true">your build</span>';

const MARKUP = {
  a: () => `<header class="sec-head keyed rise">${h2()}${keys()}${body()}</header>
    <figure class="media compute-a rise" role="img" aria-label="Computers standing in a line on a long table: portable Macs, a desktop and a small box. One after another lights for a while.">
      <div class="compute-pic">${cv()}${build}</div>
      <div class="compute-tag">${chip}${note('an example of how a build would travel')}</div>
    </figure>
    <div class="compute-facts rise">${FACTS.map(([a, b]) => `<p><b>${a}.</b> ${b}</p>`).join('')}</div>`,
  b: () => `<header class="sec-head keyed rise">${h2()}${keys()}${body()}</header>
    <div class="compute-b rise">
      ${PLATES.map(([kind, name]) => `<article class="media compute-plate"><div class="compute-seat">${cv(kind)}</div>${build}<h3>${name}</h3><p>${PLANNED ? 'An example.' : ''}</p></article>`).join('')}
      <article class="media compute-plate compute-yours"><div class="compute-seat">${cv('lap')}</div><h3>Yours?</h3><div class="compute-act">${lend}${chip}</div></article>
    </div>`,
  c: () => `<div class="media compute-c rise">
      <div class="compute-pic" role="img" aria-label="The Violet phone. Far behind it, an arc of small computers; one after another lights for a while.">${cv('far')}${cv('near')}</div>
      <header class="compute-top">${h2()}${keys()}</header>
      <div class="compute-say">${body()}<div class="compute-act">${lend}${chip}${note()}</div></div>
    </div>`,
  // d: the table of machines with a pill on three of them, and at the front the Violet phone: "you ask here"
  d: () => `<header class="sec-head keyed rise">${h2()}${keys()}${body()}</header>
    <figure class="media compute-d rise" role="img" aria-label="The Violet phone at the front: you ask here. Behind it, computers on a long table: one is asleep, one is idle, one is lit: it is building your app.">
      <div class="compute-pic">${cv('tab')}${cv('you')}${pill('asleep')}${pill('idle')}${pill('building your app', 'compute-on')}${pill('you ask here')}</div>
      <div class="compute-tag">${chip}${note()}</div>
    </figure>`,
  // e: before and after as two plates: one Mac, one build and two that wait; many machines, three builds at once
  e: () => `<header class="sec-head keyed rise">${h2()}${keys()}${body()}</header>
    <div class="compute-e rise">
      <article class="media compute-half" role="img" aria-label="One Mac. One build runs on it; two more wait.">
        <div class="compute-pic">${cv('one')}<div class="compute-queue" aria-hidden="true"><span class="chip compute-on">building</span><span class="chip">waiting</span><span class="chip">waiting</span></div></div>
        <div class="compute-when"><span class="chip">today</span></div>
        <div class="compute-foot"><h3>Your Mac alone</h3><p>One local model at a time. While it sleeps, nothing runs.</p></div>
      </article>
      <article class="media compute-half" role="img" aria-label="Five computers on a table. Three of them are lit: each is building.">
        <div class="compute-pic">${cv('many')}${pill('building', 'compute-on').repeat(3)}</div>
        <div class="compute-when">${chip || '<span class="chip">with the community</span>'}${note()}</div>
        <div class="compute-foot"><h3>With everyone’s</h3><p>Many Macs at once, for local models and for builds.</p></div>
      </article>
    </div>`,
  // f: the statement very large; the table small, in a tall card beside it
  f: () => `<div class="compute-f">
      <header class="compute-fsay rise">${h2()}${body()}<div class="compute-act">${lend}${chip}${note()}</div>${keys()}</header>
      <figure class="media compute-fcard rise" role="img" aria-label="Computers standing in a line on a long table. One after another lights for a while."><div class="compute-pic">${cv()}${build}</div></figure>
    </div>`,
};

// ── shapes the two machines drawn here are cut from (after machine-desk.js)
function shapes(THREE) {
  const rr = (w, h, r, x = 0, y = 0) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(x - a + r, y - b); s.lineTo(x + a - r, y - b); s.absarc(x + a - r, y - b + r, r, -PI / 2, 0); s.lineTo(x + a, y + b - r); s.absarc(x + a - r, y + b - r, r, 0, PI / 2); s.lineTo(x - a + r, y + b); s.absarc(x - a + r, y + b - r, r, PI / 2, PI); s.lineTo(x - a, y - b + r); s.absarc(x - a + r, y - b + r, r, PI, PI * 1.5); return s; };
  const ext = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
  return { rr, stand: (s, d) => ext(s, d).translate(0, 0, -d / 2), lay: (s, d) => ext(s, d).rotateX(PI / 2).translate(0, d, 0), hoop: (r, h, n = 40) => new THREE.CylinderGeometry(r, r, h, n, 1, true) };
}
// a fan: its ring where it is fixed, and on a sheet of its own (it goes round) the hub and the blades. `rot` lays its axis.
function fan(S, G, at, rot, r, n, w, deep, vane = false) {
  const seat = S.child(at, rot), f = seat.child([0, 0, 0]); seat.add(G.hoop(r, deep)); f.add(cyl(r * 0.3, deep * 0.8, 18));
  for (let i = 0; i < n; i++) { const b = (i / n) * PI * 2, q = r * 0.63; f.add(vane ? box(r * 0.5, deep * 0.7, 0.03) : box(r * 0.64, 0.05, r * 0.46).rotateX(0.5), { at: [Math.cos(b) * q, 0, Math.sin(b) * q], rot: [0, -b + (vane ? 0.5 : 0), 0] }); }
  f.group.userData.spin = w;
}
// ── a desktop tower, seen through. Centimetres; its front looks along +z, the main board stands on the wall at -x.
//    In the main room: the board, the chip under its cold plate (the one part in the accent), four heat pipes out to a
//    stack of fins with a fan on its face, four sticks of memory, the long graphics card with its fins and three fans
//    under it; two fans behind the front, one at the back. Under the floor of that room: the power supply and two drives.
function tower(T) {
  const { THREE, pen, Sheet } = T, G = shapes(THREE), d = new Sheet(pen), I = (g, at, rot) => d.add(g, { at, rot }), H = (g, at, rot) => d.add(g, { at, rot, as: 'hull' }), K = (g, at, rot) => d.add(g, { at, rot, as: 'hot' });
  const W = 21, HT = 44, D = 44, Y = 1.4, bx = -W / 2 + 1.5, BY = Y + 27.4, BZ = -5.5, CY = BY + 5.6, CZ = BZ - 1.5, GY = Y + 17.4, GZ = -4;
  H(box(W, HT, D), [0, Y + HT / 2, 0]); for (const x of [-7.6, 7.6]) for (const z of [-17.5, 17.5]) H(cyl(1.5, Y, 18), [x, Y / 2, z]);
  H(cyl(0.9, 0.12, 24), [5.6, Y + HT + 0.06, 18.6]); for (const x of [2.2, 0.2]) H(box(1.3, 0.12, 0.5), [x, Y + HT + 0.06, 18.6]); H(cyl(0.3, 0.12, 12), [-1.6, Y + HT + 0.06, 18.6]);
  I(box(W - 0.8, 0.14, D - 0.8), [0, Y + 10.2, 0]);
  // the main board, the chip, the cooler
  I(box(0.16, 30.5, 24.4), [bx, BY, BZ]); for (const y of [-14.2, 0, 14.2]) for (const z of [-11.2, 11.2]) I(cyl(0.3, 0.5, 6), [bx - 0.3, BY + y, BZ + z], TZ);
  K(box(0.25, 4.2, 4.2), [bx + 0.22, CY, CZ]); K(box(0.2, 2.8, 2.8), [bx + 0.44, CY, CZ]); I(box(0.5, 7.6, 7.6), [bx + 0.3, CY, CZ]); I(box(1, 4.8, 4.8), [bx + 1.1, CY, CZ]);
  for (const [y, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) I(cyl(0.3, 13.2, 8), [bx + 8, CY + y, CZ + z], TZ);
  for (let i = 0; i < 24; i++) I(box(0.05, 12, 7), [bx + 2.6 + i * 0.5, CY, CZ]);
  fan(d, G, [bx + 8.35, CY, CZ + 4.9], TX, 6, 7, 2.6, 2.4);
  for (let i = 0; i < 4; i++) I(box(3.3, 13.3, 0.18), [bx + 1.8, CY, BZ + 7.6 + i * 0.95]);
  for (let i = 0; i < 9; i++) I(box(0.5, 1.1, 1.1), [bx + 0.35, BY + 11.5 - i * 1.5, BZ - 9.6]); for (let i = 0; i < 6; i++) I(box(0.4, 0.8, 1.4), [bx + 0.3, BY + 13.4, BZ - 6 + i * 2]);
  I(box(0.3, 2.2, 8), [bx + 0.25, BY - 12.6, BZ + 6]); I(box(0.6, 3.6, 3.6), [bx + 0.4, BY - 11.4, BZ - 5]); for (let i = 0; i < 3; i++) I(box(0.5, 0.7, 9.4), [bx + 0.35, BY - 6.4 - i * 2.03, BZ - 4]);
  // the graphics card: its shroud, the fins inside, three fans under it
  I(box(11.5, 4.4, 30), [bx + 6.4, GY, GZ]); for (let i = 0; i < 30; i++) I(box(10.4, 2.6, 0.04), [bx + 6.4, GY + 0.5, GZ - 13.6 + i * 0.94]); for (const z of [-9.6, 0, 9.6]) fan(d, G, [bx + 6.6, GY - 2.2, GZ + z], [0, 0, 0], 4.3, 9, 2.2, 0.8);
  // the fans in the walls
  fan(d, G, [0, Y + 18.4, D / 2 - 1.8], TX, 6.8, 9, 1.5, 2.5); fan(d, G, [0, Y + 33.6, D / 2 - 1.8], TX, 6.8, 9, 1.5, 2.5); fan(d, G, [bx + 8.35, CY, -D / 2 + 1.8], TX, 6, 7, -2, 2.5);
  // under the floor: the power supply (its coil, its capacitors, its fan), the cage with two drives; the leads up to the board and the card
  I(box(15, 8.4, 15), [-1.6, Y + 4.9, -13.6]); fan(d, G, [-1.6, Y + 1.2, -13.6], [0, 0, 0], 5.6, 9, -1.3, 1); I(cyl(1.7, 3.2, 18), [-5.4, Y + 6, -11]); for (const z of [-17, -14.4]) I(cyl(0.9, 4.2, 14), [3.2, Y + 5.4, z]); I(box(4.6, 4.6, 5), [2.6, Y + 5.4, -9.6]);
  I(box(11.4, 7.6, 16), [1, Y + 4.7, 11.8]); for (const y of [2.9, 6.3]) { I(box(10.2, 2.6, 14.6), [1, Y + y, 11.8]); I(cyl(4.5, 0.06, 32), [1, Y + y + 1.2, 13]); }
  I(tube([[-1, Y + 9.4, -6.4], [4.4, Y + 12.4, 3], [3, Y + 22, 8.4], [bx + 1.2, Y + 30, 7.4]], 0.5, 6)); I(tube([[2, Y + 9.4, -10], [7.4, Y + 12, -5], [7, Y + 15, 4], [bx + 9.4, GY + 2.3, 8.4]], 0.34, 6));
  // at the back: the plate of sockets, the seven slots, the power supply's own face with its socket
  H(G.stand(G.rr(4.4, 15.8, 0.3), 0.05), [bx + 2.7, CY - 1, -D / 2]); for (let i = 0; i < 7; i++) H(G.stand(G.rr(11.2, 1.2, 0.2), 0.05), [bx + 6.5, Y + 12.6 + i * 2.03, -D / 2]);
  H(G.stand(G.rr(14.4, 7.8, 0.4), 0.05), [-1.6, Y + 4.9, -D / 2]); H(G.stand(G.rr(2.6, 1.9, 0.3), 0.05), [3.2, Y + 4.9, -D / 2 - 0.04]);
  d.done(); return d.group;
}
// ── a small desktop box, seen through: the case on its round foot, the sockets at the back and the front. Inside, from
//    the bottom: the aerial plate, the board with the chip (the part in the accent) and its memory, the heat pipe to a
//    stack of fins at the back, the blower beside it, the power supply along one side.
function mini(T) {
  const { THREE, pen, Sheet } = T, G = shapes(THREE), d = new Sheet(pen), I = (g, at, rot) => d.add(g, { at, rot }), H = (g, at, rot) => d.add(g, { at, rot, as: 'hull' }), K = (g, at, rot) => d.add(g, { at, rot, as: 'hot' });
  const S = 12.7, HT = 5, Y = 0.4, R = 2.4, back = (s, x, y) => H(G.stand(s, 0.04), [x, Y + y, -S / 2]), front = (s, x, y) => H(G.stand(s, 0.04), [x, Y + y, S / 2]);
  H(G.lay(G.rr(S, S, R), HT), [0, Y, 0]); H(cyl(4.9, Y, 40), [0, Y / 2, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { I(box(0.01, HT, 0.01), [(sx * S) / 2, Y + HT / 2, sz * (S / 2 - R)]); I(box(0.01, HT, 0.01), [sx * (S / 2 - R), Y + HT / 2, (sz * S) / 2]); }
  back(G.rr(1.5, 1.1, 0.5), -4.3, 2.6); back(G.rr(1.6, 1.3, 0.15), -2.2, 2.6); back(G.rr(1.5, 0.55, 0.2), -0.1, 2.6); for (const x of [1.8, 3.1, 4.4]) back(G.rr(0.9, 0.34, 0.17), x, 2.6); back(G.rr(8.6, 0.5, 0.25), 0, 0.8);
  for (const x of [-3.6, -2.3]) front(G.rr(0.9, 0.34, 0.17), x, 2.2); H(cyl(0.18, 0.04, 14), [-1, Y + 2.2, S / 2], TX); H(cyl(0.07, 0.04, 8), [4.4, Y + 2.2, S / 2], TX);
  I(cyl(5.6, 0.1, 40), [0, Y + 0.55, 0]); I(G.lay(G.rr(11.4, 11.4, 1.9), 0.1), [0, Y + 1.4, 0]);
  K(box(2.5, 0.12, 2.5), [0.9, Y + 1.56, -0.6]); K(box(1.6, 0.1, 1.6), [0.9, Y + 1.67, -0.6]); for (const z of [1.6, 2.7]) I(box(1.3, 0.1, 0.8), [0.9, Y + 1.55, z]); I(box(2.2, 0.08, 3.2), [-3.6, Y + 1.54, -3.4]);
  for (let i = 0; i < 10; i++) { I(box(0.16, 0.07, 0.3), [-1.4 + i * 0.36, Y + 1.54, 4.4]); I(box(0.3, 0.07, 0.16), [-4.8, Y + 1.54, -0.6 + i * 0.4]); }
  for (let i = 0; i < 22; i++) I(box(0.04, 1.4, 3.4), [-2.9 + i * 0.36, Y + 2.9, -4.1]); I(tube([[0.9, Y + 1.9, -0.6], [1.3, Y + 2.3, -2], [0.6, Y + 2.8, -3.6], [-1.6, Y + 2.9, -4.1]], 0.2, 6)); I(box(2.9, 0.1, 2.9), [0.9, Y + 1.9, -0.6]);
  fan(d, G, [-1.5, Y + 3.5, 1.7], [0, 0, 0], 3.5, 26, 1.8, 1.1, true);
  I(box(2.7, 2.8, 9), [4.5, Y + 3, 0.2]); for (const z of [-2.4, 2.6]) I(cyl(0.7, 1.8, 14), [4.5, Y + 3, z]); I(box(1.6, 1.6, 1.8), [4.5, Y + 3, 0.1]); I(cyl(1, 0.5, 20), [-4, Y + 2, 4.2]);
  d.done(); return d.group;
}

// ── the machines: one of each kind is made, and every picture is given copies of it (they share its lines)
let bench = null;
function models(T) {
  if (bench) return bench;
  const { THREE, pen, DESK, hot } = T, made = {}, pool = {};
  const master = (kind) => (made[kind] ||= (() => { if (kind === 'tower') return tower(T); if (kind === 'mini') return mini(T);
    const m = DESK.mac(pen).group, d = m.children[0]; d.children[0].userData.lid = 1; d.children[1].userData.spin = 3; d.children[2].userData.spin = -3.6; for (const c of [...m.children]) if (!c.isGroup) m.remove(c); return m; })());   // the Mac's lid and its two fans are marked; its own veil is left out (a copy of it would do nothing)
  // the lines of a machine once more, in the accent: how much of them shows is how far a build is on it
  const light = (group) => { const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: hot }, uA: { value: 0 } },
      vertexShader: 'void main(){ gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.)); gl_Position.z -= .0003 * gl_Position.w; }', fragmentShader: 'uniform vec3 uC; uniform float uA;\nvoid main(){ gl_FragColor = vec4(uC, uA);\n#include <colorspace_fragment>\n}' }), found = [], lines = [];
    group.traverse((o) => { if (o.isLineSegments2) found.push([o, o.geometry.attributes.instanceStart.data.array]); else if (o.isLineSegments) found.push([o, o.geometry.attributes.position.array]); });
    for (const [o, a] of found) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const l = new THREE.LineSegments(g, mat); l.renderOrder = o.renderOrder + 0.2; l.visible = false; o.parent.add(l); lines.push(l); }
    return (k) => { mat.uniforms.uA.value = k; const on = k > 0.004; for (const l of lines) l.visible = on; }; };
  // a copy for one place in one picture (kept, so that a layout shown again has its own back). kinds: lap, lap-shut, tower, mini
  function get(label, kind) {
    if (pool[label]) return pool[label];
    const group = master(kind.startsWith('lap') ? 'lap' : kind).clone(true), spin = []; let lid = null; group.traverse((o) => { if (o.userData.spin) spin.push(o); if (o.userData.lid) lid = o; });
    if (lid) lid.rotation.x = kind === 'lap-shut' ? PI / 2 : -0.2618;
    group.position.set(0, 0, 0); group.rotation.set(0, 0, 0); group.scale.setScalar(1); group.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(group);
    let last = 0, run = 0; const glow = light(group);
    // a machine works while a build is on it: its lines turn to the accent and its fans go round (k: how far, 0 to 1)
    return (pool[label] = { group, box: bb, work(t, k) { glow(k * 0.72); if (t === null) return; const dt = Math.min(0.1, Math.max(0, t - last)); last = t; run += dt * k; if (k > 0) for (const o of spin) o.rotation.y = run * o.userData.spin; } });
  }
  const phone = () => (bench.violet ||= (() => { const v = T.wireHandset(); v.P.parts.scr.position.z += 0.04; v.show(Object.assign(new Image(), { src: '/screens/home-many.png' })); return v; })());
  return (bench = { get, phone });
}

// ── the camera: put where a set of points (pts), seen from one side (az round them, el above them), just fills a part of
//    the canvas (rect: left, top, right, bottom as parts of it; it may reach outside, then the picture is cut by the canvas)
function aim(THREE, camera, pts, az, el, rect, w, h, air = 0.03) {
  const V = THREE.Vector3, ce = Math.cos(el), f = new V(-ce * Math.sin(az), -Math.sin(el), -ce * Math.cos(az)), r = new V().crossVectors(f, new V(0, 1, 0)).normalize(), u = new V().crossVectors(r, f);
  const sw = Math.max(8, (rect[2] - rect[0]) * w), sh = Math.max(8, (rect[3] - rect[1]) * h), tv = Math.tan((camera.fov * PI) / 360) * (1 - 2 * air), th = (tv * sw) / sh, n = pts.length / 3, px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2]; px[i] = x * r.x + y * r.y + z * r.z; py[i] = x * u.x + y * u.y + z * u.z; pz[i] = x * f.x + y * f.y + z * f.z; lo = Math.min(lo, pz[i]); hi = Math.max(hi, pz[i]); }
  const z0 = (lo + hi) / 2; let cx = 0, cy = 0, D = 1;
  for (let k = 0; k < 7; k++) { D = 0; for (let i = 0; i < n; i++) D = Math.max(D, Math.max(Math.abs(px[i] - cx) / th, Math.abs(py[i] - cy) / tv) - (pz[i] - z0));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let i = 0; i < n; i++) { const q = D + pz[i] - z0, x = (px[i] - cx) / q, y = (py[i] - cy) / q; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } cx += ((x0 + x1) / 2) * D; cy += ((y0 + y1) / 2) * D; }
  const C = new V().addScaledVector(r, cx).addScaledVector(u, cy).addScaledVector(f, z0); camera.up.copy(u); camera.position.copy(C).addScaledVector(f, -D); camera.lookAt(C); camera.near = Math.max(1, D * 0.05); camera.far = D * 4 + 600;
  camera.setViewOffset(sw, sh, -rect[0] * w, -rect[1] * h, w, h); camera.updateMatrixWorld(true);
}
// the part of its canvas a picture is given: --x0 --y0 --x1 --y1 in the style sheet (they change with the width of the page)
const rectOf = (el) => { const s = getComputedStyle(el), n = (k, d) => { const v = parseFloat(s.getPropertyValue(k)); return Number.isFinite(v) ? v : d; }; return [n('--x0', 0), n('--y0', 0), n('--x1', 1), n('--y1', 1)]; };
// A picture: a canvas, and what is drawn into it. make(models, root, tools) puts what it wants on `root` and returns
// { az, el, reach(): the points the camera must hold, tick(t | null, camera, canvas), light: how heavy the pen is (1 = as everywhere) }.
function picture(views, canvas, make) {
  views.add(canvas, (view, T) => { const { THREE, pen } = T, camera = new THREE.PerspectiveCamera(20, 1, 1, 6000);
    return { scene: new THREE.Scene(), camera, drawing: true, tick() {}, lazy() {
      const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root, T.veil()); const S = make(models(T), root, T); let key = '', was = 0; if (S.fov) camera.fov = S.fov; scene.onAfterRender = () => { if (was) { pen.inner.opacity = was; was = 0; } };
      return { scene, camera, tick(t) { const w = canvas.clientWidth, h = canvas.clientHeight, r = rectOf(canvas), k = `${w}|${h}|${r}`;
        if (k !== key) { key = k; aim(THREE, camera, S.reach(), S.az, S.el, r, w, h); }
        S.tick(still ? null : t, camera, canvas);
        if (S.light && S.light < 1) { was = pen.inner.opacity; pen.inner.opacity = was * S.light; pen.hull.linewidth *= 0.6 + 0.4 * S.light; } } }; } }; });
  return canvas;
}
// A canvas that has the whole of a card. The shared renderer draws no larger than 2880 by 1900 pixels of the screen
// (1440 by 950 on a screen of double density): on a larger card the canvas is drawn at that size and enlarged to fit
// (canvas._s: by how much).
function fill(canvas, off) { const host = canvas.parentElement, lay = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, 2), s = Math.max(1, (w * d) / 2860, (h * d) / 1890); canvas._s = s; canvas.style.width = `${(w / s).toFixed(2)}px`; canvas.style.height = `${(h / s).toFixed(2)}px`; canvas.style.transform = s > 1 ? `scale(${s.toFixed(4)})` : ''; };
  const ro = new ResizeObserver(lay); ro.observe(host); lay(); off.push(() => ro.disconnect()); return canvas; }
// the corners of a machine's box as it stands now, pushed onto `out`
function corners(THREE, m, out) { const v = new THREE.Vector3(), b = m.box; m.group.updateWorldMatrix(true, false); for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { v.set(x, y, z).applyMatrix4(m.group.matrixWorld); out.push(v.x, v.y, v.z); } return out; }
// where the chip that names the build stands: over the middle of a machine's top, clear of its highest corner (the page's pixels)
function above(THREE, m, camera, canvas) { const b = m.box, v = new THREE.Vector3(), k = canvas._s || 1; let x = 0, y = Infinity;
  for (const cx of [b.min.x, b.max.x]) for (const cz of [b.min.z, b.max.z]) { v.set(cx, b.max.y, cz).applyMatrix4(m.group.matrixWorld).project(camera); x += v.x / 4; y = Math.min(y, 0.5 - v.y * 0.5); }
  return [(x * 0.5 + 0.5) * canvas.clientWidth * k, y * canvas.clientHeight * k - 10]; }
// a build goes from machine to machine: each has it for EACH seconds. At time t: which of n has it, and how far it is lit.
const EACH = 4.6, visit = (t, n, order) => { t = Math.max(0, t); const i = Math.floor(t / EACH) % n, u = (t % EACH) / EACH; return [order ? order[i % order.length] : i, smooth(u / 0.22) * (1 - smooth((u - 0.72) / 0.26))]; };

const PICTURE = {
  // ── a: a long table of machines, seen from a little above. They stand in a line that goes away to the right; the
  //       first and the last are cut by the card's edges, so the table goes on. The build visits the five in the middle.
  a(el, views, off) {
    const pill = $('.compute-build', el), SWAY = 0.04, KINDS = ['lap', 'mini', 'lap', 'lap-shut', 'lap', 'tower', 'lap'], TURN = [0.5, -0.2, 0.34, 0.1, 0.3, -0.5, -0.24], PUT = KINDS.map((k, i) => [k, -90 + i * 40, 50 - i * 22, TURN[i]]), HOLD = [1, 2, 3, 4, 5], ORDER = [2, 4, 1, 5, 3];
    return [picture(views, fill($('.compute-cv', el), off), (M, root, { THREE }) => {
      const ms = PUT.map(([kind, x, z, ry], i) => { const m = M.get(`a${i}`, kind); root.add(m.group); m.group.position.set(x, 0, z); m.group.rotation.set(0, ry, 0); m.group.scale.setScalar(1); return m; }); root.rotation.set(0, 0, 0);
      return { az: -0.1, el: 0.3, fov: 28,
        reach() { const out = []; for (const i of HOLD) corners(THREE, ms[i], out); return out; },
        tick(t, camera, canvas) { root.rotation.y = t === null ? 0 : Math.sin(t * 0.17) * SWAY; root.updateMatrixWorld(true); const [i, k] = t === null ? [2, 1] : visit(t, ORDER.length, ORDER);
          ms.forEach((m, j) => m.work(t, j === i ? k : 0));
          const [x, y] = above(THREE, ms[i], camera, canvas); pill.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; pill.style.opacity = k.toFixed(3); } };
    })];
  },
  // ── b: a plate each. Every machine turns a little to and fro in its seat; the build visits the three that are lent.
  b(el, views) {
    const SEE = { 'lap-shut': [0.55, 0.72, 0.3], tower: [0.6, 0.2, 0.3], mini: [0.5, 0.5, 0.36], lap: [0.42, 0.3, 0.24] }, plates = $$('.compute-plate', el); let on = -1;
    return $$('.compute-cv', el).map((canvas, n) => picture(views, canvas, (M, root, { THREE }) => {
      const kind = canvas.classList[1], m = M.get(`b${n}`, kind), [az, elv, sway] = SEE[kind]; root.add(m.group); m.group.position.set(0, 0, 0); m.group.rotation.set(0, 0, 0); m.group.scale.setScalar(1); root.rotation.set(0, 0, 0);
      return { az, el: elv,
        reach() { const out = []; for (const a of [-sway, 0, sway]) { m.group.rotation.y = a; corners(THREE, m, out); } return out; },
        tick(t) { m.group.rotation.y = t === null ? 0 : Math.sin(t * 0.2 + n * 1.3) * sway; const [i, k] = t === null ? [1, 1] : visit(t, 3); m.work(t, i === n ? k : 0);
          if (i !== on) { on = i; plates.forEach((p, j) => p.classList.toggle('has', j === i)); } } };
    }));
  },
  // ── c: the handset, and far behind it an arc of small machines that look toward it, drawn with a light pen on a
  //       canvas of their own (three to each side). The arc is seen from a little above, so its middle, which is furthest, stands highest.
  c(el, views, off) {
    const ARC = ['lap', 'tower', 'mini', 'lap-shut', 'lap', 'tower'], AT = [-172, -126, -80, 80, 126, 172], ORDER = [1, 4, 2, 5, 0, 3];   // where each stands across the picture; none stands behind the handset
    return [picture(views, fill($('.compute-cv.far', el), off), (M, root, { THREE }) => {
      const ms = ARC.map((kind, i) => { const m = M.get(`c${i}`, kind), x = AT[i], z = -150 * Math.sqrt(1 - (x / 210) ** 2); root.add(m.group); m.group.position.set(x, 0, z); m.group.rotation.set(0, Math.atan2(-x, -z) * 0.8 + (i % 2 ? 0.2 : -0.14), 0); m.group.scale.setScalar(1); return m; }); root.rotation.set(0, 0, 0);
      return { az: 0, el: 0.3, light: 0.72, reach() { const out = []; for (const m of ms) corners(THREE, m, out); return out; },
        tick(t) { const [i, k] = t === null ? [2, 1] : visit(t, ORDER.length, ORDER); ms.forEach((m, j) => m.work(t, j === i ? k : 0)); } };
    }), picture(views, fill($('.compute-cv.near', el), off), (M, root, { THREE }) => { const V = M.phone(); root.add(V.group); root.rotation.set(0, 0, 0); V.group.position.set(0, 0, 0); V.P.screen.mat.opacity = 1; const W = 7.5, H = 16.4, D = 0.83, v = new THREE.Vector3();
      return { az: 0, el: 0.05,
        reach() { const out = []; for (const a of [-0.42, -0.26, -0.1]) { V.group.rotation.set(0, a, 0); V.group.updateWorldMatrix(true, false); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { v.set((x * W) / 2, (y * H) / 2, (z * D) / 2).applyMatrix4(V.group.matrixWorld); out.push(v.x, v.y, v.z); } } return out; },
        tick(t) { V.group.rotation.set(0, -0.26 + (t === null ? 0 : 0.16 * Math.sin(t * 0.2)), 0); V.paint(); } }; })];
  },
  // ── d: the table as in a (without its first machine, where the phone now stands), nothing travelling: one machine
  //       is lit and stays lit. A pill stands over three of them. At the front, on a canvas of its own, the Violet phone.
  d(el, views, off) {
    const pills = $$('.compute-pill', el), KINDS = ['mini', 'lap', 'lap-shut', 'lap', 'tower', 'lap'], TURN = [-0.2, 0.34, 0.1, 0.3, -0.5, -0.24], NAMED = [2, 0, 3], LIT = 3;   // asleep, idle, building
    const put = (p, x, y) => { p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; };
    return [picture(views, fill($('.compute-cv.tab', el), off), (M, root, { THREE }) => {
      const ms = KINDS.map((kind, i) => { const m = M.get(`d${i}`, kind); root.add(m.group); m.group.position.set(-50 + i * 40, 0, 28 - i * 22); m.group.rotation.set(0, TURN[i], 0); m.group.scale.setScalar(1); return m; }); root.rotation.set(0, 0, 0);
      return { az: -0.1, el: 0.3, fov: 28,
        reach() { const out = []; for (let i = 0; i < 5; i++) corners(THREE, ms[i], out); return out; },
        tick(t, camera, canvas) { root.updateMatrixWorld(true); ms.forEach((m, j) => m.work(t, j === LIT ? (t === null ? 1 : 0.82 + 0.18 * Math.sin(t * 0.8)) : 0));
          NAMED.forEach((i, n) => { const [x, y] = above(THREE, ms[i], camera, canvas); put(pills[n], x, y); }); } };
    }), picture(views, fill($('.compute-cv.you', el), off), (M, root, { THREE }) => { const V = M.phone(); root.add(V.group); root.rotation.set(0, 0, 0); V.group.position.set(0, 0, 0); V.P.screen.mat.opacity = 1; const W = 7.5, H = 16.4, D = 0.83, v = new THREE.Vector3();
      return { az: 0, el: 0.05,
        reach() { const out = []; for (const a of [0.1, 0.26, 0.42]) { V.group.rotation.set(0, a, 0); V.group.updateWorldMatrix(true, false); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { v.set((x * W) / 2, (y * H) / 2, (z * D) / 2).applyMatrix4(V.group.matrixWorld); out.push(v.x, v.y, v.z); } } return out; },
        tick(t, camera, canvas) { V.group.rotation.set(0, 0.26 + (t === null ? 0 : 0.14 * Math.sin(t * 0.2)), 0); V.group.updateWorldMatrix(true, false); V.paint(); const k = canvas._s || 1;
          v.set(0, H / 2, 0).applyMatrix4(V.group.matrixWorld).project(camera); put(pills[3], (v.x * 0.5 + 0.5) * canvas.clientWidth * k, (0.5 - v.y * 0.5) * canvas.clientHeight * k - 12); } }; })];
  },
  // ── e: at the left one Mac, lit: it builds. At the right five machines on the table, three of them lit at once,
  //       a pill over each of the three.
  e(el, views, off) {
    const pills = $$('.compute-pill', el), KINDS = ['lap', 'lap-shut', 'tower', 'mini', 'lap'], TURN = [0.34, 0.1, -0.5, -0.2, 0.3], LIT = [0, 2, 4], beat = (t, n) => (t === null ? 1 : 0.8 + 0.2 * Math.sin(t * 0.8 + n * 2.1));
    return [picture(views, fill($('.compute-cv.one', el), off), (M, root, { THREE }) => { const m = M.get('e-one', 'lap'); root.add(m.group); m.group.position.set(0, 0, 0); m.group.scale.setScalar(1); root.rotation.set(0, 0, 0);
      return { az: 0.42, el: 0.3,
        reach() { const out = []; for (const a of [-0.2, 0, 0.2]) { m.group.rotation.set(0, a, 0); corners(THREE, m, out); } return out; },
        tick(t) { m.group.rotation.set(0, t === null ? 0 : Math.sin(t * 0.2) * 0.2, 0); m.work(t, beat(t, 0)); } }; }),
    picture(views, fill($('.compute-cv.many', el), off), (M, root, { THREE }) => {
      const ms = KINDS.map((kind, i) => { const m = M.get(`e${i}`, kind); root.add(m.group); m.group.position.set(-80 + i * 40, 0, 44 - i * 22); m.group.rotation.set(0, TURN[i], 0); m.group.scale.setScalar(1); return m; }); root.rotation.set(0, 0, 0);
      return { az: -0.1, el: 0.3, fov: 28,
        reach() { const out = []; for (const m of ms) corners(THREE, m, out); return out; },
        tick(t, camera, canvas) { root.updateMatrixWorld(true); ms.forEach((m, j) => m.work(t, LIT.includes(j) ? beat(t, j) : 0));
          LIT.forEach((i, n) => { const [x, y] = above(THREE, ms[i], camera, canvas); pills[n].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; }); } };
    })];
  },
};
PICTURE.f = PICTURE.a;   // f: the table as in a, small in its card

// round fifteen: the owner chose the idea of the two plates (one Mac alone, and with everyone's); it is the first layout
// now, in two settings, and the table of machines stays as the third. What is at work and what waits is no longer said
// in words on pills: a: by small round marks (the accent, breathing: at work; hollow: waiting); b: by bars of time, one
// after another for one Mac, side by side for many.
{ const M0 = { ...MARKUP }, P0 = { ...PICTURE };
  const bars = (many) => `<div class="compute-bars${many ? ' many' : ''}" aria-hidden="true"><i></i><i></i><i></i></div>`;
  // round nineteen: one against many is a comparison, so it is shown as one, in three ways. Each line: what it is, with one Mac, with everyone's
  const CMP = [['compute for a local model', '1×', '5×'], ['while your Mac sleeps', 'stops', 'keeps running'], ['where it runs', 'your Mac', 'people’s own Macs, no cloud']];
  const WHO = ['friends', 'family', 'your church', 'your company'];
  const two = (cls) => { let n = 0; return M0.e().replace('class="compute-e ', `class="compute-e compute-tok ${cls} `).replace(/<div class="compute-when">[\s\S]*?<\/div>/g, () => (n++ ? `<div class="compute-when">${WHO.map((w) => `<span class="chip">${w}</span>`).join('')}</div>` : '<div class="compute-when"><span class="chip">your own Mac</span></div>')); };
  // a: the comparison stands in the plates themselves: three short lines at each plate's foot, the same three things in both
  const lines = (k) => `<ul class="compute-lines">${CMP.map((c) => `<li><span>${c[0]}</span><b>${c[k]}</b></li>`).join('')}</ul>`;
  MARKUP.a = () => { let n = 0; return two('compute-in').replace(/<div class="compute-foot">/g, (m) => `${m.replace('compute-foot', 'compute-foot compute-has')}`).replace(/<\/p><\/div>\s*<\/article>/g, () => `</p>${lines(++n)}</div></article>`); };
  // b: one table under the plates: three rows, two columns, the second column the stronger
  MARKUP.b = () => two('') + `<div class="compute-table cbox rise"><div class="compute-tr compute-th"><span></span><span>your Mac alone</span><span>with everyone’s</span></div>${CMP.map((c) => `<div class="compute-tr"><span>${c[0]}</span><span>${c[1]}</span><b>${c[2]}</b></div>`).join('')}</div>`;
  // c: one statement under the plates: from one to five, large, and the two other gains beside it
  MARKUP.c = () => two('') + `<div class="compute-step rise"><p class="compute-big"><span>1×</span><i aria-hidden="true"></i><b>5×</b></p><p class="compute-what">the compute for a local model, with five Macs instead of one. An example.</p><ul class="compute-also"><li class="chip">keeps running while your Mac sleeps</li><li class="chip">on people’s own Macs, no cloud</li></ul></div>`;
  PICTURE.a = P0.e; PICTURE.b = P0.e; PICTURE.c = P0.e;
  // d: as b, but at the right everyone's machines in a heap: small boxes in stacks, shut portables in a pile, towers behind
  MARKUP.d = () => MARKUP.b().replace('Five computers on a table. Three of them are lit: each is building.', 'Many computers in a heap: small boxes in stacks, portables in a pile, towers behind. Some of them are lit: each is building.');
  PICTURE.d = (el, views, off) => { const pills = $$('.compute-pill', el), beat = (t, n) => (t === null ? 1 : 0.6 + 0.4 * Math.sin(t * 0.7 + n * 1.9));
    const one = picture(views, fill($('.compute-cv.one', el), off), (M, root, { THREE }) => { const m = M.get('e-one', 'lap'); root.add(m.group); m.group.position.set(0, 0, 0); m.group.scale.setScalar(1); root.rotation.set(0, 0, 0);
      return { az: 0.42, el: 0.3, reach() { const out = []; for (const a of [-0.2, 0, 0.2]) { m.group.rotation.set(0, a, 0); corners(THREE, m, out); } return out; }, tick(t) { m.group.rotation.set(0, t === null ? 0 : Math.sin(t * 0.2) * 0.2, 0); m.work(t, beat(t, 0)); } }; });
    const STACKS = [['tower', -118, -46, 1, 0.34], ['tower', 26, -62, 1, -0.3], ['tower', 104, -40, 1, 0.12], ['mini', -70, 4, 6, 0.2], ['mini', -34, 30, 4, -0.34], ['lap-shut', 12, 10, 9, 0.16], ['mini', 60, 22, 5, 0.42], ['lap-shut', -100, 44, 5, -0.2], ['mini', 96, 52, 3, -0.1], ['lap-shut', 44, 62, 4, 0.5], ['lap', -24, 74, 1, 0.2]];
    const many = picture(views, fill($('.compute-cv.many', el), off), (M, root, { THREE }) => { const ms = [], tops = []; let n = 0;
      for (const [kind, x, z, count, ry] of STACKS) { let y = 0; for (let i = 0; i < count; i++) { const m = M.get(`h${n}`, kind), h = m.box.max.y - m.box.min.y, j = Math.sin(n * 12.9898) * 0.5; root.add(m.group); m.group.position.set(x + j * 3, y - m.box.min.y, z + Math.cos(n * 7.3) * 2); m.group.rotation.set(0, ry + j * 0.5, 0); m.group.scale.setScalar(1); m.n = n++; y += h + 0.3; ms.push(m); if (i === count - 1) tops.push(m); } }
      root.rotation.set(0, 0, 0); const LIT = ms.filter((m, i) => i % 3 === 1), NAMED = [tops[3], tops[5], tops[6]];
      return { az: -0.34, el: 0.26, fov: 28,
        reach() { const out = []; for (const m of ms) corners(THREE, m, out); return out; },
        tick(t, camera, canvas) { root.updateMatrixWorld(true); for (const m of ms) m.work(t, LIT.includes(m) || NAMED.includes(m) ? beat(t, m.n) : 0);
          NAMED.forEach((m, k) => { if (!pills[k]) return; const [x, y] = above(THREE, m, camera, canvas); pills[k].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; }); } }; });
    return [one, many]; }; }


export default {
  id: 'compute',
  layouts: ['a', 'b', 'd', 'c'],
  mount(el, ctx) {
    let drawn = [], off = [];
    // other words: put into the layout that stands (nothing is built again, so the pictures go on)
    el.addEventListener('click', (e) => { const b = e.target.closest('button[data-copy]'); if (!b || b.dataset.copy === copy) return; setCopy(b.dataset.copy);
      $$('[data-h]', el).forEach((n) => { n.textContent = COPY[copy][0]; }); $$('[data-b]', el).forEach((n) => { n.textContent = COPY[copy][1]; });
      $$('.compute-copy button', el).forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.copy === copy))); });
    ctx.onLayout((v) => {
      for (const c of drawn) ctx.views.remove(c); for (const f of off) f(); off = [];
      // on a phone the first layout is set as c (the owner's choice there): the plates, then the one statement
      const use = v === 'a' && innerWidth < 821 ? 'c' : v;
      el.innerHTML = MARKUP[use]();
      drawn = PICTURE[use](el, ctx.views, off);
    });
  },
};
