// Questions. Three ways to set the same seven: rows that open; everything set out in two columns; a list at the left
// whose answer stands large at the right.
import './faq.css';
import { FAQ } from '../content.js';
import { $, $$ } from '../kit.js';

const LIST = FAQ.list, narrow = matchMedia('(max-width: 720px)');
const KEYS = '<div class="layouts" data-layouts="faq"></div>';
const HEAD = `<div class="sec-head keyed"><h2>${FAQ.head}</h2>${KEYS}</div>`;
// b: two columns balanced by hand: the three longest answers at the left, the four shorter ones at the right. Measured
// at 1100 to 1920 wide this is the closest seven blocks come (the right column is longer by about one question).
const COLS = [[0, 2, 6], [1, 3, 4, 5]];
const item = (i) => `<div class="faq-item"><h3>${LIST[i][0]}</h3><p>${LIST[i][1]}</p></div>`;

const BUILD = {
  a: () => `<div class="faq-split"><div class="faq-side"><h2>${FAQ.head}</h2>${KEYS}</div><div class="faq-list">${LIST.map(([q, a], i) => `<div class="faq-row">
      <h3><button type="button" class="faq-q" id="faq-q${i}" aria-expanded="false" aria-controls="faq-a${i}"><span>${q}</span><i class="faq-mark"></i></button></h3>
      <div class="faq-fold" id="faq-a${i}" role="region" aria-labelledby="faq-q${i}"><div><p>${a}</p></div></div></div>`).join('')}</div></div>`,
  b: () => `${HEAD}<div class="faq-cols">${(narrow.matches ? [LIST.map((_, i) => i)] : COLS).map((col) => `<div>${col.map(item).join('')}</div>`).join('')}</div>`,
  c: () => `${HEAD}<div class="faq-pick"><div class="faq-qs" role="tablist" aria-orientation="vertical" aria-label="${FAQ.head}">${LIST.map(([q], i) => `<button type="button" role="tab" id="faq-t${i}" aria-controls="faq-p${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${q}</button>`).join('')}</div>
    <div class="faq-answers">${LIST.map(([, a], i) => `<p role="tabpanel" id="faq-p${i}" aria-labelledby="faq-t${i}"${i ? '' : ' class="on"'}>${a}</p>`).join('')}</div></div>`,
};

export default {
  id: 'faq',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let keys = null, v = ctx.layout();
    function build() {
      const mode = narrow.matches && v === 'c' ? 'a' : v;      // on a phone the list with its answer beside it becomes the rows that open
      el.dataset.mode = mode; el.innerHTML = BUILD[mode]();
      const slot = $('.layouts', el); if (keys) slot.replaceWith(keys); else keys = slot;      // the loader fills these keys once; they are kept
      // a: a row opens and closes on its own
      $$('.faq-q', el).forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); b.closest('.faq-row').classList.toggle('open', on); }));
      // c: the question that is on, and its answer
      const tabs = $$('.faq-qs button', el), panels = $$('.faq-answers p', el);
      const pick = (i, focus) => { tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; }); panels.forEach((p, j) => p.classList.toggle('on', j === i)); if (focus) tabs[i].focus(); };
      tabs.forEach((t, i) => { t.addEventListener('click', () => pick(i));
        t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); }); });
    }
    ctx.onLayout((nv) => { v = nv; build(); });
    narrow.addEventListener('change', build);
  },
};
