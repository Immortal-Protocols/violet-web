// The settings of a section (which layout, which wording, which globe …) are the designer's tools, not part of the
// design: they are taken out of the section's own lines and kept behind one small key at its upper right (in the
// opening: at its lower right). Pressing the key opens them in a sheet laid over the section; so nothing of the
// section's own arrangement depends on them.
// A section may build itself again at any time (another layout): whatever key rows it then holds are taken in again.
const ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6.5h7M15 6.5h2M3 13.5h2M10 13.5h7"/><circle cx="12.5" cy="6.5" r="2.2"/><circle cx="7.500" cy="13.5" r="2.2"/></svg>';
const sign = (row) => row.dataset.layouts || row.dataset.k || row.className;
let open = null;
const shut = () => { if (!open) return; open.querySelector('.set-pop').hidden = true; open.querySelector('.set-key').setAttribute('aria-expanded', 'false'); open = null; };

function tidy(root) {
  let hold = root.querySelector(':scope > .set');
  const rows = [...root.querySelectorAll('.layouts')].filter((r) => !r.closest('.set'));
  if (!rows.length && hold) return;
  if (!hold) {
    if (!rows.length) return;
    hold = document.createElement('div'); hold.className = 'set';
    hold.innerHTML = `<button type="button" class="set-key" aria-expanded="false" aria-label="Settings of this part of the page">${ICON}</button><div class="set-pop" hidden></div>`;
    hold.querySelector('.set-key').addEventListener('click', (e) => { e.stopPropagation(); const was = open === hold; shut(); if (!was) { open = hold; hold.querySelector('.set-pop').hidden = false; hold.querySelector('.set-key').setAttribute('aria-expanded', 'true'); } });
    root.append(hold);
  }
  const pop = hold.querySelector('.set-pop');
  for (const r of rows) { const s = sign(r); for (const old of [...pop.children]) if (sign(old) === s) old.remove(); pop.append(r); }
}

export function sectionSettings() {
  const roots = [...document.querySelectorAll('#hero .pin, #security, main .sec')];
  for (const root of roots) { tidy(root); new MutationObserver(() => tidy(root)).observe(root, { childList: true, subtree: true }); }
  addEventListener('pointerdown', (e) => { if (open && !open.contains(e.target)) shut(); }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
}
