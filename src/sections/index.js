// The parts of the page below the story. Each is a module of its own in this folder:
//   export default { id: 'uses', layouts: ['a', 'b', 'c'], mount(el, ctx) { … } }
// `id` is the id of its <section> in index.html; `layouts` are the ways it can be laid out (the first is the one shown
// unless a link or the small "layout" keys choose another: ?uses=b). mount() fills the section and wires it.
// ctx: { views, phone, onLook(fn), onLayout(fn), layout(), setLayout(v) }
import { registerLayouts, onLook, setLook, look, layoutKeys } from '../look.js';
import { rise } from '../kit.js';

const mods = import.meta.glob('./*.js');
// ?stage=1 leaves the sections out (for work on the story alone)
export async function mountSections(shared) {
  const done = []; if (new URLSearchParams(location.search).has('stage')) return done;
  for (const [path, load] of Object.entries(mods)) {
    if (path === './index.js' || !document.getElementById(path.slice(2, -3))) continue; let S = null; try { S = (await load()).default; } catch (e) { console.warn(`section ${path} did not load`, e); continue; }
    if (!S || !S.id) continue; const el = document.getElementById(S.id); if (!el || el.closest('.duo-grid')) continue;   // (the halves of the combined section carry two sections' ids; that section mounts them itself)
    if (S.layouts) { registerLayouts(S.id, S.layouts); el.dataset.layout = S.id; el.dataset.v = look().layouts[S.id]; }
    const ctx = { ...shared, onLook, layout: () => (S.layouts ? look().layouts[S.id] : null), setLayout: (v) => setLook({ [S.id]: v }),
      // fn(v) now, and again whenever this section's layout is changed
      onLayout(fn) { let cur = null; onLook((L) => { const v = L.layouts[S.id]; if (v !== cur) { cur = v; el.dataset.v = v; fn(v); layoutKeys(el); rise(el); } }); } };
    try { S.mount(el, ctx); done.push(S.id); } catch (e) { console.error(`section ${S.id}:`, e); }
    layoutKeys(el); rise(el);
  }
  return done;
}
