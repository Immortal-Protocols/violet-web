// The phone to buy. The page is one layout: pictures of the phone in a column of cards at the left, longer than the
// cart; the cart at the right, staying in view. The three layouts are three carts:
//   a  the cart after teenage engineering's: the thing on a plate (a square picture, its name, how it is made, a key of
//      three parts for how many, the price large); a box to tick for a voucher code; small grey sums; one rule; the
//      total; one key as wide as the cart
//   b  soft summary: one tall container; the name and the price on one line, what you get as four small containers,
//      how many, the total, the key in the accent
//   c  one line: no container; the name, the price very large, one sentence, how many beside the key, three chips
// The pictures are stand-ins the owner replaces: ORDER.pictures = [file in /shots without .webp, caption].
// Nothing is sent anywhere: the form is here so the way to order can be seen and judged.
import './order.css';
import { ORDER } from '../content.js';
import { $, $$, clamp, still, css } from '../kit.js';

const PICS = ORDER.pictures, narrow = matchMedia('(max-width: 720px)');
const img = (i) => `<img src="/shots/${PICS[i][0]}.webp" alt="" width="1400" height="1750" decoding="async" draggable="false">`;
// a picture: a card of the system, its caption a chip lying on it at the lower left
const card = (i, cls = '') => `<figure class="media order-card${cls ? ' ' + cls : ''}" data-pic="${PICS[i][0]}">${img(i)}<figcaption class="chip">${PICS[i][1]}</figcaption></figure>`;
const KEYS = '<div class="layouts" data-layouts="order"></div>', SLOT = '<div class="order-slot"></div>';
const HEAD = `<div class="sec-head keyed"><h2>${ORDER.head}</h2>${KEYS}</div>`;

const PAGE = {
  // one column of large cards; the last five wait as small squares and change places with the third card
  w: () => `${HEAD}<div class="order-cols"><div class="order-pics">${card(0)}${card(1)}${card(2, 'order-swap')}
    <div class="order-more" role="group" aria-label="more pictures of the phone">${[3, 4, 5, 6, 7].map((i) => `<button type="button" class="order-thumb" data-pic="${PICS[i][0]}" aria-label="show ${PICS[i][1]}">${img(i)}</button>`).join('')}</div></div>${SLOT}</div>`,
  // a phone: every picture in one row to swipe, the cart under it
  m: () => `${HEAD}<div class="order-row" tabindex="0" role="group" aria-label="pictures of the phone">${PICS.map((_, i) => card(i)).join('')}</div>${SLOT}`,
};

// ── the parts every cart is made of
const qty = (cls = '') => `<div class="order-qty${cls ? ' ' + cls : ''}" role="group" aria-label="how many">
  <button type="button" data-q="-1" aria-label="one fewer"><i></i></button><output>1</output><button type="button" data-q="1" aria-label="one more"><i class="plus"></i></button></div>`;
const QTY = qty();
const FOLD = '<div class="order-foldslot"></div>', NOTE = '<p class="print order-note" role="status"></p>';
// the key that opens the form, and the one that takes its place and places the order
const go = (words, cls = '') => `<button type="button" class="key big${cls ? ' ' + cls : ''} order-go"><span>${words}</span></button><button type="submit" class="key big hot order-place" hidden><span>place order · <span data-sum></span></span></button>`;
const SAY = 'The phone, Violet OS installed, your drawing lasered on its back, and the agent for your Mac.';
const CHIPS = ['lasered to order', 'open source', 'ships with your design'];

const CART = {
  a: () => `
    <div class="cbox order-item">
      <div class="order-tile">${img(0)}</div>
      <div class="order-what">
        <p class="order-name">${ORDER.head}</p>
        <p class="order-state">lasered to order</p>
        <p class="order-ship">ships with your drawing on its back</p>
      </div>
      <div class="order-buy">${qty('order-qty3')}<p class="order-price" data-sum></p></div>
    </div>
    <div class="order-voucher">
      <label class="order-tick"><input type="checkbox"><i></i><span>i have a voucher code</span></label>
      <div class="order-code" inert><div><label class="order-field"><span>voucher code</span><input type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"></label></div></div>
    </div>
    <dl class="order-sum"><div><dt>subtotal</dt><dd data-sub></dd></div><div><dt>taxes</dt><dd>at checkout</dd></div><div><dt>shipping</dt><dd>at checkout</dd></div></dl>
    <div class="order-rule" role="presentation"></div>
    <p class="order-total"><span>cart total:</span><b data-sum></b></p>
    <form class="order-pay">${FOLD}${go('checkout')}${NOTE}</form>`,
  b: () => `
    <form class="cbox order-pay order-sheet">
      <p class="order-lead"><span>${ORDER.head}</span><b>$${ORDER.price}</b></p>
      <ul class="order-four">${ORDER.has.map(([n, t]) => `<li class="cbox"><b>${n}</b><span>${t}</span><i></i></li>`).join('')}</ul>
      <div class="order-end">
        <div class="order-line"><span>quantity</span>${QTY}</div>
        <p class="order-line order-sumline"><span>total</span><b data-sum></b></p>
        <div>${FOLD}${go('order · <span data-sum></span>', 'hot')}${NOTE}</div>
      </div>
    </form>`,
  c: () => `
    <p class="order-name">${ORDER.head}</p>
    <p class="order-fig">$${ORDER.price}</p>
    <p class="order-say">${SAY}</p>
    <form class="order-pay">${FOLD}
      <div class="order-act">${QTY}${go('order · <span data-sum></span>', 'hot')}</div>
      <ul class="order-chips">${CHIPS.map((c) => `<li class="chip">${c}</li>`).join('')}</ul>${NOTE}
    </form>`,
};

// the form that opens on checkout: made once and carried from cart to cart, so what was typed stays
function makeFold() {
  const el = document.createElement('div'); el.className = 'order-fold'; el.inert = true;
  const field = (label, name, type, auto, cls = '') => `<label class="order-field${cls ? ' ' + cls : ''}"><span>${label}</span><input type="${type}" name="${name}" autocomplete="${auto}" required></label>`;
  el.innerHTML = `<div><div class="order-fields">
    ${field('email', 'email', 'email', 'email', 'half')}${field('name', 'name', 'text', 'name', 'half')}${field('address', 'address', 'text', 'street-address')}
    ${field('city', 'city', 'text', 'address-level2', 'half')}${field('postcode', 'zip', 'text', 'postal-code', 'half')}
  </div></div>`;
  return el;
}

// a cart in layout v. `state` (how many, whether the form is open) is shared by the three, so a change of layout keeps it
function makeCart(v, state, fold) {
  const el = document.createElement('div'); el.className = 'order-cart'; el.dataset.cart = v; el.innerHTML = CART[v]();
  $('.order-foldslot', el).replaceWith(fold);
  const out = $('output', el), keys = $$('.order-qty button', el), pay = $('.order-pay', el);
  const show = () => { $$('[data-sum]', el).forEach((s) => { s.textContent = `$${ORDER.price * state.n}`; }); $$('[data-sub]', el).forEach((s) => { s.textContent = `$${ORDER.price * state.n}.00`; });
    out.textContent = state.n; keys[0].disabled = state.n <= 1; keys[1].disabled = state.n >= 9; };
  keys.forEach((b) => b.addEventListener('click', () => { state.n = clamp(state.n + +b.dataset.q, 1, 9); show(); }));
  const open = (focus) => { state.open = true; pay.classList.add('open'); fold.inert = false; $('.order-go', el).hidden = true; $('.order-place', el).hidden = false; if (focus) $('input', fold).focus({ preventScroll: true }); };
  $('.order-go', el).addEventListener('click', () => open(true)); if (state.open) open(false);
  pay.addEventListener('submit', (e) => { e.preventDefault(); $('.order-note', el).textContent = ORDER.note; });
  // the voucher code: ticked, one field opens under it. What is typed stays here; nothing is sent.
  const tick = $('.order-tick input', el); if (tick) { const code = $('.order-code', el), field = $('input', code), wrap = $('.order-voucher', el);
    const set = (focus) => { wrap.classList.toggle('open', tick.checked); code.inert = !tick.checked; if (focus && tick.checked) field.focus({ preventScroll: true }); };
    tick.checked = state.voucher; field.value = state.code; set(false);
    tick.addEventListener('change', () => { state.voucher = tick.checked; set(true); }); field.addEventListener('input', () => { state.code = field.value; }); }
  show();
  return el;
}

export default {
  id: 'order',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    const state = { n: 1, open: false, voucher: false, code: '' }, fold = makeFold(); let cart = null, keys = null, v = ctx.layout(), mode = '';
    // a cart taller than the screen (the form open on a low screen) holds with its foot in view instead of its head
    const hold = () => { if (!cart) return; const room = innerHeight - (parseFloat(css('--bar')) || 56) - 16, h = cart.offsetHeight; if (h > room) cart.style.setProperty('--order-top', `${Math.round(innerHeight - h - 8)}px`); else cart.style.removeProperty('--order-top'); };
    const watch = new ResizeObserver(hold); addEventListener('resize', hold);

    function build() {
      const m = narrow.matches ? 'm' : 'w';
      // the pictures are built once for a wide screen and once for a phone; a change of layout changes the cart alone
      if (m !== mode) {
        mode = m; el.dataset.mode = m; el.innerHTML = PAGE[m](); cart = null;
        const slot = $('.layouts', el); if (keys) slot.replaceWith(keys); else keys = slot;      // the loader fills these keys once; they are kept
        swap(el);
      }
      const next = makeCart(v, state, fold); (cart || $('.order-slot', el)).replaceWith(next); cart = next;
      watch.disconnect(); watch.observe(cart); hold();
    }
    // a small square and the third card change places
    function swap(root) {
      const big = $('.order-swap', root); if (!big) return; let cur = 2; const small = [3, 4, 5, 6, 7], busy = new WeakSet();
      const set = (node, i, label) => { const put = () => { node.dataset.pic = PICS[i][0]; $('img', node).src = `/shots/${PICS[i][0]}.webp`; label(PICS[i][1]); node.classList.remove('out'); busy.delete(node); };
        if (still) return put(); busy.add(node); node.classList.add('out'); setTimeout(put, 170); };
      $$('.order-thumb', root).forEach((b, k) => b.addEventListener('click', () => { if (busy.has(big)) return; const next = small[k]; small[k] = cur; cur = next;
        set(big, cur, (t) => { $('figcaption', big).textContent = t; }); set(b, small[k], (t) => b.setAttribute('aria-label', `show ${t}`)); }));
    }
    ctx.onLayout((nv) => { v = nv; build(); });
    narrow.addEventListener('change', build);
  },
};
