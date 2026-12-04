// The phone to buy. Five designs; the parts are the system's (.cbox, .media, .chip, .key), the spacing inside is
// 8 / 16 / 24 / 32 px, and every fact is one of ORDER's.
//   a  the cart of round eight, after teenage engineering's: pictures of the phone in a column of cards at the left,
//      longer than the cart; the cart holds beside them (the thing on a plate with how many and the price; what you
//      get as rows; small sums and the total; one key)
//   b  the picture on a card of 4 : 5; beside it, standing on the card's foot, one column no wider than a hand: the
//      name, the price large, three chips, how many, one key of 64 px, a line of small print
//   c  a receipt: a narrow tall soft container in mono figures beside the picture; lines as rows without rules, the
//      total large, the key at its foot
//   d  the head of a product page: the picture large at the left; at the right soft boxes to choose from (the back:
//      your drawing or plain; how many); a bar with the price and the key that holds at the foot of the screen
//   e  one bar: a small picture, the name, how many, the price and the key in one very round container; three quiet
//      facts under it
// The picture is the back with the drawing kept in "Design your phone's back" (localStorage `violet-back`) when there
// is one, and the stand-in picture otherwise. Nothing is sent anywhere: the form shows the way to order.
import './order.css';
import { ORDER } from '../content.js';
import { TW, TH, PLATE, RINGS, mark, wordmark } from '../model.js';
import { $, $$, clamp, still, css } from '../kit.js';

const HAS = ORDER.has, PICS = ORDER.pictures, FACTS = ['moto g play 2024', 'violet os installed', 'your drawing on its back'], PRINT = 'taxes and shipping at checkout';
const narrow = matchMedia('(max-width: 720px)');
const KEYS = '<div class="layouts" data-layouts="order"></div>', PIC = '<div class="order-pic"></div>', FOLD = '<div class="order-foldslot"></div>', NOTE = '<p class="print order-note" role="status"></p>';
const HEAD = `<div class="sec-head keyed"><h2>${ORDER.head}</h2>${KEYS}</div>`;
const QTY = `<div class="order-qty" role="group" aria-label="how many"><button type="button" data-q="-1" aria-label="one fewer"><i></i></button><output>1</output><button type="button" data-q="1" aria-label="one more"><i class="plus"></i></button></div>`;
// the key that opens the form, and the one that takes its place and places the order
const go = (words) => `<button type="button" class="key big order-go"><span>${words}</span></button><button type="submit" class="key big hot order-place" hidden><span>place order · <span data-sum></span></span></button>`;
const sums = `<div><dt>shipping</dt><dd>at checkout</dd></div><div><dt>taxes</dt><dd>at checkout</dd></div>`;
// a: a picture of the phone on a card of the system, its caption a chip lying on it at the lower left
const img = (i) => `<img src="/shots/${PICS[i][0]}.webp" alt="" width="1400" height="1750" decoding="async" draggable="false">`;
const card = (i, cls = '') => `<figure class="media order-card${cls ? ' ' + cls : ''}" data-pic="${PICS[i][0]}">${i ? img(i) : PIC}<figcaption class="chip">${PICS[i][1]}</figcaption></figure>`;
const CART = () => `<div class="order-cart">
    <div class="cbox order-item"><div class="order-tile">${PIC}</div>
      <div class="order-what"><p class="order-name">${ORDER.head}</p><p class="order-state">lasered to order</p><div class="order-buy">${QTY}<p class="order-price" data-sum></p></div></div>
    </div>
    <ul class="cbox order-has">${HAS.map(([n, t]) => `<li><b>${n}</b><span>${t}</span><i></i></li>`).join('')}</ul>
    <div class="cbox order-sums"><dl class="order-sum"><div><dt>subtotal</dt><dd data-sub></dd></div><div><dt>shipping</dt><dd>at checkout</dd></div></dl><p class="order-total"><span>cart total:</span><b data-sum></b></p></div>
    <form class="order-pay">${FOLD}${go('checkout')}${NOTE}</form>
  </div>`;

const PAGE = {
  // on a wide screen one column of large cards, the last five waiting as small squares that change places with the third; on a phone every picture in one row to swipe
  a: () => narrow.matches
    ? `${HEAD}<div class="order-a order-a-m"><div class="order-row" tabindex="0" role="group" aria-label="pictures of the phone">${PICS.map((_, i) => card(i)).join('')}</div>${CART()}</div>`
    : `${HEAD}<div class="order-a"><div class="order-pics">${card(0)}${card(1)}${card(2, 'order-swap')}
        <div class="order-more" role="group" aria-label="more pictures of the phone">${[3, 4, 5, 6, 7].map((i) => `<button type="button" class="order-thumb" data-pic="${PICS[i][0]}" aria-label="show ${PICS[i][1]}">${img(i)}</button>`).join('')}</div></div>${CART()}</div>`,
  b: () => `<div class="order-b">
      <figure class="media order-shot">${PIC}</figure>
      <div class="order-side">${KEYS}
        <form class="order-pay order-buybox">
          <h2>${ORDER.head}</h2><p class="order-fig">$${ORDER.price}</p>
          <ul class="order-chips">${FACTS.map((c) => `<li class="chip">${c}</li>`).join('')}</ul>
          ${FOLD}<div class="order-act">${QTY}${go('order · <span data-sum></span>')}</div>
          <p class="print">${PRINT}</p>${NOTE}
        </form>
      </div>
    </div>`,
  c: () => `${HEAD}<div class="order-c">
      <figure class="media order-shot">${PIC}</figure>
      <form class="cbox order-pay order-slip">
        <p class="order-name">${ORDER.head}</p>
        <dl class="order-lines">${HAS.map(([n, t]) => `<div><dt>${n}</dt><dd>${t}</dd></div>`).join('')}</dl>
        <dl class="order-lines order-figs"><div><dt><span data-n></span> × ${ORDER.head}</dt><dd data-sub></dd></div>${sums}</dl>
        <p class="order-total"><span>total</span><b data-sub></b></p>
        ${FOLD}<div class="order-act">${QTY}${go('checkout')}</div>${NOTE}
      </form>
    </div>`,
  d: () => `${HEAD}<form class="order-pay order-d">
      <figure class="media order-shot">${PIC}</figure>
      <div class="order-opts">
        <p class="order-cap">the back</p>
        <div class="order-pick" role="radiogroup" aria-label="the back">
          <button type="button" class="cbox order-opt" role="radio" data-back="own"><b>your drawing</b><span>${HAS[2][1]}</span><i></i></button>
          <button type="button" class="cbox order-opt" role="radio" data-back="plain"><b>plain</b><span>no drawing</span><i></i></button>
        </div>
        <p class="order-cap">how many</p>
        <div class="cbox order-opt order-many"><b><span data-n></span> × ${ORDER.head}</b>${QTY}</div>
        ${FOLD}${NOTE}
      </div>
      <div class="order-bar"><p class="order-barname"><b>${ORDER.head}</b><span data-backsay></span></p><p class="print">${PRINT}</p><p class="order-price" data-sum></p>${go('order')}</div>
    </form>`,
  e: () => `${HEAD}<form class="order-pay order-e">
      <div class="order-strip"><div class="order-tile">${PIC}</div><div class="order-what"><p class="order-name">${ORDER.head}</p><p class="order-grey">${HAS[0][1]}</p></div>${QTY}<p class="order-price" data-sum></p>${go('checkout')}</div>
      ${FOLD}
      <ul class="order-three">${HAS.slice(1).map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('')}</ul>
      <p class="print">${PRINT}</p>${NOTE}
    </form>`,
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
  layouts: ['a', 'b', 'c', 'd', 'e'],
  mount(el, ctx) {
    const state = { n: 1, open: false, back: 'own' }, fold = makeFold(); let keys = null, kept = '', v = 'a', cart = null;
    const read = () => { try { return localStorage.getItem('violet-back') || ''; } catch { return ''; } };
    // the picture: the kept drawing on a flat back (or, in d, the back left plain), or the stand-in
    function picture() {
      const now = read(); kept = now;
      $$('.order-pic', el).forEach((box) => {
        const bare = v === 'd' && state.back === 'plain';
        if (!now && !bare) { box.innerHTML = '<img src="/shots/back.webp" alt="The back of the Violet phone." width="1400" height="1750" decoding="async" draggable="false">'; return; }
        const c = document.createElement('canvas'); c.width = TW; c.height = TH; c.setAttribute('role', 'img'); c.setAttribute('aria-label', bare ? 'The back of the Violet phone, plain.' : 'The back of the Violet phone, with your drawing.'); box.replaceChildren(c);
        const x = c.getContext('2d'), end = () => { wordmark(x); for (const k of RINGS) { x.beginPath(); x.arc(k.x, k.y, k.r, 0, 7); x.fillStyle = 'rgba(6, 6, 7, 0.55)'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = mark(0.14); x.stroke(); } };
        x.fillStyle = PLATE; x.fillRect(0, 0, TW, TH); if (bare) return document.fonts.ready.then(end);
        const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, TW, TH); end(); }; im.src = now;
      });
    }
    // a drawing kept higher up in the page is shown when the section comes into view again
    new IntersectionObserver(([e]) => { if (e.isIntersecting && read() !== kept) picture(); }).observe(el);
    // a: a cart taller than the screen (the form open on a low screen) holds with its foot in view instead of its head
    const hold = () => { if (!cart) return; const room = innerHeight - (parseFloat(css('--bar')) || 56) - 16, h = cart.offsetHeight; if (h > room) cart.style.setProperty('--order-top', `${Math.round(innerHeight - h - 8)}px`); else cart.style.removeProperty('--order-top'); };
    const watch = new ResizeObserver(hold); addEventListener('resize', hold);
    // a: a small square and the third card change places
    function swap() {
      const big = $('.order-swap', el); if (!big) return; let cur = 2; const small = [3, 4, 5, 6, 7], busy = new WeakSet();
      const set = (node, i, label) => { const put = () => { node.dataset.pic = PICS[i][0]; $('img', node).src = `/shots/${PICS[i][0]}.webp`; label(PICS[i][1]); node.classList.remove('out'); busy.delete(node); };
        if (still) return put(); busy.add(node); node.classList.add('out'); setTimeout(put, 170); };
      $$('.order-thumb', el).forEach((b, k) => b.addEventListener('click', () => { if (busy.has(big)) return; const next = small[k]; small[k] = cur; cur = next;
        set(big, cur, (t) => { $('figcaption', big).textContent = t; }); set(b, small[k], (t) => b.setAttribute('aria-label', `show ${t}`)); }));
    }

    function build() {
      el.innerHTML = (PAGE[v] || PAGE.a)();
      const slot = $('.layouts', el); if (keys) slot.replaceWith(keys); else keys = slot;      // the loader fills these keys once; they are kept
      $('.order-foldslot', el).replaceWith(fold); picture(); swap();
      watch.disconnect(); cart = $('.order-cart', el); if (cart) { watch.observe(cart); hold(); }
      const out = $('output', el), qs = $$('.order-qty button', el), pay = $('.order-pay', el), opts = $$('[data-back]', el);
      const show = () => { $$('[data-sum]', el).forEach((s) => { s.textContent = `$${ORDER.price * state.n}`; }); $$('[data-sub]', el).forEach((s) => { s.textContent = `$${ORDER.price * state.n}.00`; }); $$('[data-n]', el).forEach((s) => { s.textContent = state.n; });
        out.textContent = state.n; qs[0].disabled = state.n <= 1; qs[1].disabled = state.n >= 9; };
      qs.forEach((b) => b.addEventListener('click', () => { state.n = clamp(state.n + +b.dataset.q, 1, 9); show(); }));
      // d: the back, your drawing or plain
      const backs = () => { opts.forEach((b) => { const on = b.dataset.back === state.back; b.setAttribute('aria-checked', on); b.classList.toggle('on', on); }); const s = $('[data-backsay]', el); if (s) s.textContent = state.back === 'plain' ? 'plain back' : 'your drawing on its back'; };
      opts.forEach((b) => b.addEventListener('click', () => { if (state.back === b.dataset.back) return; state.back = b.dataset.back; backs(); picture(); })); backs();
      const open = (focus) => { state.open = true; pay.classList.add('open'); fold.inert = false; $('.order-go', el).hidden = true; $('.order-place', el).hidden = false; if (focus) $('input', fold).focus({ preventScroll: true }); };
      $('.order-go', el).addEventListener('click', () => open(true)); if (state.open) open(false);
      pay.addEventListener('submit', (e) => { e.preventDefault(); $('.order-note', el).textContent = ORDER.note; });
      show();
    }
    ctx.onLayout((nv) => { v = nv; build(); });
    narrow.addEventListener('change', () => { if (v === 'a') { build(); /* the keys were filled by the loader once and are carried over */ } });
  },
};
