// Questions. Three ways to set the same seven, every one in the design system's containers:
//   a  the headline at the left, at the right a container for each question, which opens in itself
//   b  everything set out: a grid of four by two, the headline in its first place, seven equal containers
//   c  the questions as containers at the left, the answer of the one that is on in one large container beside them
import './faq.css';
import { FAQ } from '../content.js';
import { $, $$, rise } from '../kit.js';

const LIST = FAQ.list, narrow = matchMedia('(max-width: 720px)');
const KEYS = '<div class="layouts" data-layouts="faq"></div>';
const HEAD = `<div class="sec-head keyed rise"><h2>${FAQ.head}</h2>${KEYS}</div>`;
const SIDE = `<div class="faq-side rise"><h2>${FAQ.head}</h2>${KEYS}</div>`;

const BUILD = {
  a: () => `<div class="faq-split">${SIDE}<div class="faq-list">${LIST.map(([q, a], i) => `<div class="cbox faq-row">
      <h3><button type="button" class="faq-q" id="faq-q${i}" aria-expanded="false" aria-controls="faq-a${i}"><span>${q}</span><i class="faq-mark"></i></button></h3>
      <div class="faq-fold" id="faq-a${i}" role="region" aria-labelledby="faq-q${i}"><div><p>${a}</p></div></div></div>`).join('')}</div></div>`,
  b: () => `<div class="faq-grid">${SIDE}${LIST.map(([q, a]) => `<div class="cbox faq-item"><h3>${q}</h3><p>${a}</p></div>`).join('')}</div>`,
  c: () => `${HEAD}<div class="faq-pick"><div class="faq-qs" role="tablist" aria-orientation="vertical" aria-label="${FAQ.head}">${LIST.map(([q], i) => `<button type="button" class="cbox${i ? '' : ' on'}" role="tab" id="faq-t${i}" aria-controls="faq-p${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}"><span>${q}</span><i></i></button>`).join('')}</div>
    <div class="cbox faq-answers">${LIST.map(([, a], i) => `<p role="tabpanel" id="faq-p${i}" aria-labelledby="faq-t${i}"${i ? '' : ' class="on"'}>${a}</p>`).join('')}</div></div>`,
};

export default {
  id: 'faq',
  layouts: ['a'],
  mount(el, ctx) {
    let keys = null, v = ctx.layout();
    function build() {
      const mode = narrow.matches && v === 'c' ? 'a' : v;      // on a phone the list with its answer beside it becomes the containers that open
      el.dataset.mode = mode; el.innerHTML = BUILD[mode]();
      const slot = $('.layouts', el); if (keys) slot.replaceWith(keys); else keys = slot;      // the loader fills these keys once; they are kept
      // a: a container opens and closes on its own
      $$('.faq-q', el).forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); b.closest('.faq-row').classList.toggle('on', on); }));
      // c: the question that is on, and its answer
      const tabs = $$('.faq-qs button', el), panels = $$('.faq-answers p', el);
      const pick = (i, focus) => { tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.classList.toggle('on', j === i); t.tabIndex = j === i ? 0 : -1; }); panels.forEach((p, j) => p.classList.toggle('on', j === i)); if (focus) tabs[i].focus(); };
      tabs.forEach((t, i) => { t.addEventListener('click', () => pick(i));
        t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); }); });
    }
    ctx.onLayout((nv) => { v = nv; build(); });
    narrow.addEventListener('change', () => { build(); rise(el); });
  },
};
