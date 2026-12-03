// The look of the site: a ground (colour mode) and an accent, chosen in a small panel and kept in this browser.
// A link can set them too: ?mode=grey&accent=te
export const MODES = [
  { id: 'black', name: 'Black', dark: true, v: { ground: '#050505', box: '#0f0f0f', box2: '#161616', key: '#212121', ink: '#f2f1ec', ink2: '#a3a29b', ink3: '#6c6b66', line: '#242424', tile: '#0f0f0f', onTile: '#f2f1ec' } },
  { id: 'grey', name: 'Grey', dark: false, v: { ground: '#e5e5e5', box: '#d9d9d9', box2: '#cfcfcf', key: '#c8c8c8', ink: '#0c0c0c', ink2: '#4d4d4d', ink3: '#7a7a7a', line: '#bebebe', tile: '#d9d9d9', onTile: '#0c0c0c' } },
  // blue alone: on this ground the accent is the blue itself, there is no orange
  { id: 'cobalt', name: 'Cobalt', dark: false, mono: true, v: { ground: '#c4c9cc', box: '#b7bdc1', box2: '#adb4b8', key: '#a5adb2', ink: '#1a27d6', ink2: '#3a45c8', ink3: '#636cc6', line: '#9aa3bd', tile: '#b7bdc1', onTile: '#1a27d6' } },
];
export const ACCENTS = [
  { id: 'signal', name: 'Signal', v: '#ff6200' },
  { id: 'te', name: 'Field', v: '#f05a24' },
  { id: 'amber', name: 'Amber', v: '#ff7a00' },
];
export const SCANS = ['auto', 'bone', 'thermal', 'spectrum', 'trace'];
export const TEXTS = ['open', 'box'];   // the story's words: standing free, or in a box of the ground's own fill
const KEY = 'violet-look', listeners = new Set();
const q = new URLSearchParams(location.search);
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* first visit */ }
const state = { mode: q.get('mode') || saved.mode || 'black', accent: q.get('accent') || saved.accent || 'signal', scan: q.get('scan') || saved.scan || 'auto', text: q.get('text') || saved.text || 'open' };
if (!TEXTS.includes(state.text)) state.text = 'open';
if (!SCANS.includes(state.scan)) state.scan = 'auto';
if (!MODES.some((m) => m.id === state.mode)) state.mode = 'black';
if (!ACCENTS.some((a) => a.id === state.accent)) state.accent = 'signal';

export function look() {
  const m = MODES.find((x) => x.id === state.mode), a = ACCENTS.find((x) => x.id === state.accent);
  return { ...m, accentId: a.id, ground: m.v.ground, accent: m.mono ? m.v.ink : a.v, onAccent: m.mono ? m.v.ground : '#0c0c0c', pure: m.mono ? m.v.ink : a.v, scan: state.scan, text: state.text };
}
function apply() {
  const L = look(), s = document.documentElement.style;
  for (const [k, val] of Object.entries({ ...L.v, ground: L.ground, accent: L.accent, onAccent: L.onAccent })) s.setProperty('--' + k.replace(/[A-Z0-9]/g, (c) => '-' + c.toLowerCase()), val);
  document.documentElement.dataset.mode = L.id; document.documentElement.dataset.text = L.text; document.documentElement.dataset.dark = L.dark ? '1' : '0';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', L.ground);
  for (const fn of listeners) fn(L);
}
export function onLook(fn) { listeners.add(fn); fn(look()); return () => listeners.delete(fn); }
export function setLook(patch) { Object.assign(state, patch); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window */ } apply(); }

// The panel: one quiet key in the corner; open, it shows the grounds and the accents as swatches.
export function lookPanel() {
  const el = document.createElement('div'); el.className = 'look';
  el.innerHTML = `<button type="button" class="look-key" aria-expanded="false" aria-controls="look-sheet"><i></i>look</button>
    <div class="look-sheet" id="look-sheet" hidden>
      <p>ground</p><div class="look-row" data-k="mode">${MODES.map((m) => `<button type="button" data-v="${m.id}" title="${m.name}" aria-label="${m.name}" style="--sw:${m.v.ground};--sw2:${m.v.ink}"></button>`).join('')}</div>
      <p>accent</p><div class="look-row" data-k="accent">${ACCENTS.map((a) => `<button type="button" data-v="${a.id}" title="${a.name}" aria-label="${a.name}" style="--sw:${a.v};--sw2:${a.v}"></button>`).join('')}</div>
      <p>scan colours</p><div class="look-words" data-k="scan">${SCANS.map((n) => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>
      <p>the story’s words</p><div class="look-words" data-k="text">${TEXTS.map((n) => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>
    </div>`;
  (document.querySelector('.bar-links') || document.body).after(el); if (!el.parentElement.classList.contains('bar')) document.body.append(el);
  const key = el.querySelector('.look-key'), sheet = el.querySelector('.look-sheet');
  key.addEventListener('click', () => { const open = sheet.hidden; sheet.hidden = !open; key.setAttribute('aria-expanded', open); });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) setLook({ [b.parentElement.dataset.k]: b.dataset.v }); });
  onLook((L) => { el.querySelectorAll('[data-v]').forEach((b) => { const k = b.parentElement.dataset.k; b.setAttribute('aria-pressed', b.dataset.v === (k === 'mode' ? L.id : k === 'accent' ? L.accentId : k === 'text' ? L.text : L.scan)); }); });
}
apply();
