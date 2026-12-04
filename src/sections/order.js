// The phone to buy. Four compositions of one cart; the parts are the system's (.cbox, .media, .chip, .key), the spacing
// inside is 8 / 16 / 24 / 32 px, and every fact is one of ORDER's.
//   a  two columns: the back of the phone on a card of 4 : 5; beside it the name, the price very large, three facts as
//      chips, how many, one key of 64 px, a line of small print
//   b  the cart as rows in soft containers (the phone with a small tile, how many and the price; what comes with it),
//      and beside them the sums, the total and a wide checkout key
//   c  one statement in the middle: the name, the price huge, how many and one key; under it three soft boxes of facts
//   d  one wide container: the picture at the left, a compact summary at the right, its total and key on the
//      container's foot
// The picture is the back with the drawing kept in "Design your phone's back" (localStorage `violet-back`) when there
// is one, and the stand-in picture otherwise. Nothing is sent anywhere: the form shows the way to order.
import './order.css';
import { ORDER } from '../content.js';
import { TW, TH, PLATE, RINGS, mark, wordmark } from '../model.js';
import { $, $$, clamp } from '../kit.js';

const HAS = ORDER.has, FACTS = ['moto g play 2024', 'violet os installed', 'your drawing on its back'], PRINT = 'taxes and shipping at checkout';
const KEYS = '<div class="layouts" data-layouts="order"></div>', PIC = '<div class="order-pic"></div>', FOLD = '<div class="order-foldslot"></div>', NOTE = '<p class="print order-note" role="status"></p>';
const HEAD = `<div class="sec-head keyed"><h2>${ORDER.head}</h2>${KEYS}</div>`;
const QTY = `<div class="order-qty" role="group" aria-label="how many"><button type="button" data-q="-1" aria-label="one fewer"><i></i></button><output>1</output><button type="button" data-q="1" aria-label="one more"><i class="plus"></i></button></div>`;
// the key that opens the form, and the one that takes its place and places the order
const go = (words) => `<button type="button" class="key big order-go"><span>${words}</span></button><button type="submit" class="key big hot order-place" hidden><span>place order · <span data-sum></span></span></button>`;
const rows = (list) => list.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('');

const PAGE = {
  a: () => `<div class="order-a">
      <div class="order-top"><div class="sec-head keyed"><h2>${ORDER.head}</h2>${KEYS}</div><p class="order-fig">$${ORDER.price}</p></div>
      <figure class="media order-shot">${PIC}</figure>
      <form class="order-pay order-foot">
        <ul class="order-chips">${FACTS.map((c) => `<li class="chip">${c}</li>`).join('')}</ul>
        ${FOLD}<div class="order-act">${QTY}${go('order · <span data-sum></span>')}</div>
        <p class="print">${PRINT}</p>${NOTE}
      </form>
    </div>`,
  b: () => `${HEAD}<div class="order-b">
      <div class="order-rows">
        <div class="cbox order-item"><div class="order-tile">${PIC}</div><div class="order-what"><p class="order-name">${ORDER.head}</p><p class="order-grey">${HAS[0][1]}</p></div>${QTY}<p class="order-price" data-sum></p></div>
        <ul class="order-with">${HAS.slice(1).map(([n, t]) => `<li class="cbox"><b>${n}</b><span>${t}</span></li>`).join('')}</ul>
      </div>
      <form class="cbox order-pay order-sums">
        <dl><div><dt>subtotal</dt><dd data-sub></dd></div><div><dt>shipping</dt><dd>at checkout</dd></div><div><dt>taxes</dt><dd>at checkout</dd></div></dl>
        <p class="order-total"><span>total</span><b data-sum></b></p>
        ${FOLD}${go('checkout')}${NOTE}
      </form>
    </div>`,
  c: () => `<div class="order-c">${KEYS}
      <h2>${ORDER.head}</h2><p class="order-fig">$${ORDER.price}</p>
      <form class="order-pay">${FOLD}<div class="order-act">${QTY}${go('order · <span data-sum></span>')}</div>${NOTE}</form>
      <ul class="order-facts">${HAS.slice(0, 3).map(([n, t]) => `<li class="cbox"><b>${n}</b><span>${t}</span></li>`).join('')}</ul>
    </div>`,
  d: () => `${HEAD}<div class="cbox order-d">
      <figure class="order-shot">${PIC}</figure>
      <form class="order-pay order-side">
        <ul class="order-list">${rows(HAS)}</ul>
        <div class="order-end">${FOLD}
          <p class="order-total"><span>total</span><b data-sum></b></p>
          <div class="order-act">${QTY}${go('order')}</div>
          <p class="print">${PRINT}</p>${NOTE}
        </div>
      </form>
    </div>`,
};

// the form that opens on the key: made once and carried from layout to layout, so what was typed stays
function makeFold() {
  const el = document.createElement('div'); el.className = 'order-fold'; el.inert = true;
  const field = (label, name, type, auto, cls = '') => `<label class="order-field${cls ? ' ' + cls : ''}"><span>${label}</span><input type="${type}" name="${name}" autocomplete="${auto}" required></label>`;
  el.innerHTML = `<div><div class="order-fields">
    ${field('email', 'email', 'email', 'email', 'half')}${field('name', 'name', 'text', 'name', 'half')}${field('address', 'address', 'text', 'street-address')}
    ${field('city', 'city', 'text', 'address-level2', 'half')}${field('postcode', 'zip', 'text', 'postal-code', 'half')}
  </div></div>`;
  return el;
}

export default {
  id: 'order',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    const state = { n: 1, open: false }, fold = makeFold(); let keys = null, kept = '';
    // the picture: the kept drawing on a flat back, or the stand-in
    function picture() {
      let now = ''; try { now = localStorage.getItem('violet-back') || ''; } catch { /* nothing kept */ }
      kept = now;
      $$('.order-pic', el).forEach((box) => {
        if (!now) { box.innerHTML = '<img src="/shots/back.webp" alt="The back of the Violet phone." width="1400" height="1750" decoding="async" draggable="false">'; return; }
        const c = document.createElement('canvas'); c.width = TW; c.height = TH; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'The back of the Violet phone, with your drawing.'); box.replaceChildren(c);
        const x = c.getContext('2d'), im = new Image(); x.fillStyle = PLATE; x.fillRect(0, 0, TW, TH);
        im.onload = () => { x.drawImage(im, 0, 0, TW, TH); wordmark(x); for (const k of RINGS) { x.beginPath(); x.arc(k.x, k.y, k.r, 0, 7); x.fillStyle = 'rgba(6, 6, 7, 0.55)'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = mark(0.14); x.stroke(); } };
        im.src = now;
      });
    }
    // a drawing kept higher up in the page is shown when the section comes into view again
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; let now = ''; try { now = localStorage.getItem('violet-back') || ''; } catch { /* nothing kept */ } if (now !== kept) picture(); }).observe(el);

    ctx.onLayout((v) => {
      el.innerHTML = PAGE[v] ? PAGE[v]() : PAGE.a();
      const slot = $('.layouts', el); if (keys) slot.replaceWith(keys); else keys = slot;      // the loader fills these keys once; they are kept
      $('.order-foldslot', el).replaceWith(fold); picture();
      const out = $('output', el), qs = $$('.order-qty button', el), pay = $('.order-pay', el);
      const show = () => { $$('[data-sum]', el).forEach((s) => { s.textContent = `$${ORDER.price * state.n}`; }); $$('[data-sub]', el).forEach((s) => { s.textContent = `$${ORDER.price * state.n}.00`; });
        out.textContent = state.n; qs[0].disabled = state.n <= 1; qs[1].disabled = state.n >= 9; };
      qs.forEach((b) => b.addEventListener('click', () => { state.n = clamp(state.n + +b.dataset.q, 1, 9); show(); }));
      const open = (focus) => { state.open = true; pay.classList.add('open'); fold.inert = false; $('.order-go', el).hidden = true; $('.order-place', el).hidden = false; if (focus) $('input', fold).focus({ preventScroll: true }); };
      $('.order-go', el).addEventListener('click', () => open(true)); if (state.open) open(false);
      pay.addEventListener('submit', (e) => { e.preventDefault(); $('.order-note', el).textContent = ORDER.note; });
      show();
    });
  },
};
