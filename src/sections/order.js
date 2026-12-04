// The phone to buy: pictures of it in a frame of plates, and the cart beside them (after teenage engineering's cart:
// a plate with the thing, how many and the price; what you get as plain rows; small grey sums; the total; one key).
// The pictures are stand-ins the owner replaces: ORDER.pictures = [file in /shots without .webp, caption].
// Nothing is sent anywhere: the form is here so the way to order can be seen and judged.
import './order.css';
import { ORDER } from '../content.js';
import { $, $$, clamp, still, css } from '../kit.js';

const PICS = ORDER.pictures, narrow = matchMedia('(max-width: 720px)');
const img = (i) => `<img src="/shots/${PICS[i][0]}.webp" alt="" width="1400" height="1750" decoding="async" draggable="false">`;
const plate = (i, cls = '') => `<figure class="order-plate${cls ? ' ' + cls : ''}" data-pic="${PICS[i][0]}">${img(i)}<figcaption class="print">${PICS[i][1]}</figcaption></figure>`;
const KEYS = '<div class="layouts" data-layouts="order"></div>', SLOT = '<div class="order-slot"></div>';
const HEAD = `<div class="sec-head keyed"><h2>${ORDER.head}</h2>${KEYS}</div>`;

const BUILD = {
  // one column of large plates; the last five wait as small squares and change places with the third plate
  a: () => `${HEAD}<div class="order-cols"><div class="order-pics">${plate(0)}${plate(1)}${plate(2, 'order-swap')}
    <div class="order-more" role="group" aria-label="more pictures of the phone">${[3, 4, 5, 6, 7].map((i) => `<button type="button" class="order-thumb" data-pic="${PICS[i][0]}" aria-label="show ${PICS[i][1]}">${img(i)}</button>`).join('')}</div></div>${SLOT}</div>`,
  // two columns of plates of unequal heights, the right one starting half a plate lower; the last plate at the left ends level with the right column
  b: () => `${HEAD}<div class="order-cols"><div class="order-pair"><div>${plate(0)}${plate(3, 'sq')}${plate(4)}${plate(7, 'fill')}</div><div><i class="order-half"></i>${plate(1)}${plate(2, 'sq')}${plate(5)}${plate(6, 'sq')}</div></div>${SLOT}</div>`,
  // the first picture as one wide plate with the name and the price in it; under it the other seven as squares, and the cart
  c: () => `<div class="order-plate order-wide" data-pic="${PICS[0][0]}">${img(0)}<div class="order-title"><h2>${ORDER.head}</h2><p>$${ORDER.price}</p></div><p class="print order-cap">${PICS[0][1]}</p>${KEYS}</div>
    <div class="order-cols"><div class="order-grid">${[1, 2, 3, 4, 5, 6, 7].map((i) => plate(i, 'sq')).join('')}</div>${SLOT}</div>`,
  // a phone: every picture in one row to swipe, the cart under it
  m: () => `${HEAD}<div class="order-row" tabindex="0" role="group" aria-label="pictures of the phone">${PICS.map((_, i) => plate(i)).join('')}</div>${SLOT}`,
};

function makeCart() {
  const el = document.createElement('div'); el.className = 'order-cart';
  const field = (label, name, type, auto, cls = '') => `<label class="order-field${cls ? ' ' + cls : ''}"><span>${label}</span><input type="${type}" name="${name}" autocomplete="${auto}" required></label>`;
  el.innerHTML = `
    <div class="order-item">
      <div class="order-tile">${img(0)}</div>
      <div class="order-what">
        <p class="order-name">${ORDER.head}</p>
        <p class="order-state">lasered to order</p>
        <div class="order-buy">
          <div class="order-qty" role="group" aria-label="how many">
            <button type="button" data-q="-1" aria-label="one fewer"><i></i></button>
            <output>1</output>
            <button type="button" data-q="1" aria-label="one more"><i class="plus"></i></button>
          </div>
          <p class="order-price" data-sum></p>
        </div>
      </div>
    </div>
    <ul class="order-has">${ORDER.has.map(([n, t]) => `<li><b>${n}</b><span>${t}</span><i></i></li>`).join('')}</ul>
    <dl class="order-sum"><div><dt>subtotal</dt><dd data-sub></dd></div><div><dt>shipping</dt><dd>at checkout</dd></div></dl>
    <p class="order-total"><span>cart total:</span><b data-sum></b></p>
    <form class="order-pay">
      <div class="order-fold" inert><div><div class="order-fields">
        ${field('email', 'email', 'email', 'email', 'half')}${field('name', 'name', 'text', 'name', 'half')}${field('address', 'address', 'text', 'street-address')}
        ${field('city', 'city', 'text', 'address-level2', 'half')}${field('postcode', 'zip', 'text', 'postal-code', 'half')}
      </div></div></div>
      <button type="button" class="key wide order-go">checkout</button>
      <button type="submit" class="key wide hot order-place" hidden><span>place order · <span data-sum></span></span></button>
      <p class="print order-note" role="status"></p>
    </form>`;
  let n = 1;
  const out = $('output', el), keys = $$('.order-qty button', el);
  const show = () => { $$('[data-sum]', el).forEach((s) => { s.textContent = `$${ORDER.price * n}`; }); $('[data-sub]', el).textContent = `$${ORDER.price * n}.00`; out.textContent = n; keys[0].disabled = n <= 1; keys[1].disabled = n >= 9; };
  keys.forEach((b) => b.addEventListener('click', () => { n = clamp(n + +b.dataset.q, 1, 9); show(); }));
  const pay = $('.order-pay', el), fold = $('.order-fold', el);
  $('.order-go', el).addEventListener('click', () => { pay.classList.add('open'); fold.inert = false; $('.order-go', el).hidden = true; $('.order-place', el).hidden = false; $('input', pay).focus({ preventScroll: true }); });
  pay.addEventListener('submit', (e) => { e.preventDefault(); $('.order-note', el).textContent = ORDER.note; });
  show();
  return el;
}

export default {
  id: 'order',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    const cart = makeCart(); let keys = null, v = ctx.layout();
    // a cart taller than the screen (the form open on a low screen) holds with its foot in view instead of its head
    const hold = () => { const room = innerHeight - (parseFloat(css('--bar')) || 56) - 16, h = cart.offsetHeight; if (h > room) cart.style.setProperty('--order-top', `${Math.round(innerHeight - h - 8)}px`); else cart.style.removeProperty('--order-top'); };
    new ResizeObserver(hold).observe(cart); addEventListener('resize', hold);

    function build() {
      const mode = narrow.matches ? 'm' : v; cart.remove(); el.dataset.mode = mode; el.innerHTML = BUILD[mode]();
      $('.order-slot', el).replaceWith(cart);
      const slot = $('.layouts', el); if (keys) slot.replaceWith(keys); else keys = slot;      // the loader fills these keys once; they are kept
      swap(el); hold();
    }
    // layout a: a small square and the third plate change places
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
