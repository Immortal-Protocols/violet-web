// The look of the site: a ground, an accent, how strong the film grain is, the scan's colours, and which layout each
// section that has more than one is shown in. Chosen in a small panel and kept in this browser.
// A link can set them too: ?mode=coal&accent=pink&grain=heavy&uses=b&make=c&tiles=b
const dark = (ground, box, box2, key, line) => ({ ground, box, box2, key, ink: '#f2f1ec', ink2: '#a3a29b', ink3: '#6c6b66', line, tile: box, onTile: '#f2f1ec' });
export const MODES = [
  { id: 'void', name: 'Void', dark: true, v: dark('#000000', '#0a0a0a', '#121212', '#1c1c1c', '#1f1f1f') },
  { id: 'black', name: 'Black', dark: true, v: dark('#050505', '#0f0f0f', '#161616', '#212121', '#242424') },
  { id: 'coal', name: 'Coal', dark: true, v: dark('#0c0c0d', '#161617', '#1d1d1f', '#28282a', '#2a2a2c') },
  { id: 'graphite', name: 'Graphite', dark: true, v: dark('#151516', '#1f1f21', '#27272a', '#323235', '#343437') },
  { id: 'grey', name: 'Grey', dark: false, v: { ground: '#e5e5e5', box: '#d9d9d9', box2: '#cfcfcf', key: '#c8c8c8', ink: '#0c0c0c', ink2: '#4d4d4d', ink3: '#7a7a7a', line: '#bebebe', tile: '#d9d9d9', onTile: '#0c0c0c' } },
  // blue alone: on this ground the accent is the blue itself
  { id: 'cobalt', name: 'Cobalt', dark: false, mono: true, v: { ground: '#c4c9cc', box: '#b7bdc1', box2: '#adb4b8', key: '#a5adb2', ink: '#1a27d6', ink2: '#3a45c8', ink3: '#636cc6', line: '#9aa3bd', tile: '#b7bdc1', onTile: '#1a27d6' } },
];
export const ACCENTS = [
  { id: 'signal', name: 'Orange', v: '#ff6200' },
  { id: 'pink', name: 'Pink', v: '#ff2e93' },
  { id: 'green', name: 'Green', v: '#3dff5c' },
  { id: 'acid', name: 'Acid', v: '#d8ff2a' },
  { id: 'blue', name: 'Blue', v: '#2f6bff' },
  { id: 'bone', name: 'Bone', v: '#f2f1ec' },
];
export const SCANS = ['auto', 'bone', 'thermal', 'spectrum', 'trace'];
export const GRAINS = ['off', 'fine', 'film', 'heavy'];
// sections that can be seen in more than one layout: their key, and the layouts' letters
export const LAYOUTS = { uses: ['a', 'b', 'c'], make: ['a', 'b', 'c'], tiles: ['a', 'b', 'c'] };
const KEY = 'violet-look', listeners = new Set();
const q = new URLSearchParams(location.search);
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* first visit */ }
const pick = (k, list, d) => { const v = q.get(k) || saved[k] || d; return list.includes(v) ? v : d; };
const state = { mode: pick('mode', MODES.map((m) => m.id), 'black'), accent: pick('accent', ACCENTS.map((a) => a.id), 'signal'), scan: pick('scan', SCANS, 'auto'), grain: pick('grain', GRAINS, 'film') };
for (const k in LAYOUTS) state[k] = pick(k, LAYOUTS[k], 'a');

export function look() {
  const m = MODES.find((x) => x.id === state.mode), a = ACCENTS.find((x) => x.id === state.accent), acc = m.mono ? m.v.ink : !m.dark && a.id === 'bone' ? m.v.ink : a.v;
  const lum = ((h) => { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16 & 255) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255)) / 255; })(acc);
  return { ...m, accentId: a.id, ground: m.v.ground, accent: acc, onAccent: m.mono ? m.v.ground : lum > 0.42 ? '#0c0c0c' : '#f2f1ec', pure: acc, scan: state.scan, grain: state.grain, layouts: Object.fromEntries(Object.keys(LAYOUTS).map((k) => [k, state[k]])) };
}
function apply() {
  const L = look(), s = document.documentElement.style, d = document.documentElement.dataset;
  for (const [k, val] of Object.entries({ ...L.v, ground: L.ground, accent: L.accent, onAccent: L.onAccent })) s.setProperty('--' + k.replace(/[A-Z0-9]/g, (c) => '-' + c.toLowerCase()), val);
  d.mode = L.id; d.dark = L.dark ? '1' : '0'; for (const k in LAYOUTS) document.querySelectorAll(`[data-layout="${k}"]`).forEach((el) => { el.dataset.v = state[k]; });
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', L.ground);
  for (const fn of listeners) fn(L);
}
export function onLook(fn) { listeners.add(fn); fn(look()); return () => listeners.delete(fn); }
export function setLook(patch) { Object.assign(state, patch); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window */ } apply(); }

// The panel: one quiet key in the bar; open, it shows the grounds and the accents as swatches, and the rest as words.
export function lookPanel() {
  const el = document.createElement('div'); el.className = 'look';
  const words = (k, list) => `<div class="look-words" data-k="${k}">${list.map((n) => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>`;
  el.innerHTML = `<button type="button" class="look-key" aria-expanded="false" aria-controls="look-sheet"><i></i>look</button>
    <div class="look-sheet" id="look-sheet" hidden>
      <p>ground</p><div class="look-row" data-k="mode">${MODES.map((m) => `<button type="button" data-v="${m.id}" title="${m.name}" aria-label="${m.name}" style="--sw:${m.v.ground};--sw2:${m.v.ink}"></button>`).join('')}</div>
      <p>accent</p><div class="look-row" data-k="accent">${ACCENTS.map((a) => `<button type="button" data-v="${a.id}" title="${a.name}" aria-label="${a.name}" style="--sw:${a.v};--sw2:${a.v}"></button>`).join('')}</div>
      <p>grain</p>${words('grain', GRAINS)}
      <p>scan colours</p>${words('scan', SCANS)}
    </div>`;
  (document.querySelector('.bar-links') || document.body).after(el); if (!el.parentElement.classList.contains('bar')) document.body.append(el);
  const key = el.querySelector('.look-key'), sheet = el.querySelector('.look-sheet');
  key.addEventListener('click', () => { const open = sheet.hidden; sheet.hidden = !open; key.setAttribute('aria-expanded', open); });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) setLook({ [b.parentElement.dataset.k]: b.dataset.v }); });
  // each section with more than one layout carries its own small keys: a b c
  document.querySelectorAll('[data-layouts]').forEach((box) => { const k = box.dataset.layouts; box.innerHTML = `<span>layout</span>${LAYOUTS[k].map((n) => `<button type="button" data-v="${n}">${n}</button>`).join('')}`; box.dataset.k = k; box.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) setLook({ [k]: b.dataset.v }); }); });
  onLook((L) => document.querySelectorAll('.look [data-v], [data-layouts] [data-v]').forEach((b) => { const k = b.parentElement.dataset.k, v = k === 'mode' ? L.id : k === 'accent' ? L.accentId : k in L.layouts ? L.layouts[k] : L[k]; b.setAttribute('aria-pressed', b.dataset.v === v); }));
}
apply();
