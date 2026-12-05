// The phone to buy: the cart, after teenage engineering's. The parts are the system's (.cbox, .media, .chip, .key),
// every space is 8, 16, 24 or 32 px, one padding (24 px) is used in every container, and every fact is one of ORDER's.
//   a  pictures of the phone in a column of cards at the left; the cart holds beside them as one tall container in
//      three zones with a fine line between them, each under a small quiet title: the thing on a plate with how many
//      and the price; everything you get, a row each; the sums, the total and the key
//   b  the same cart as four containers 8 px apart (the thing; what you get, in short; the sums; the key)
// A card is exactly as tall as the cart, so the picture's upper and lower edge are the cart's; inside the cart the plate,
// the names and the sums stand on one left edge, and the price, the marks and the figures on one right edge.
// The picture is the back with the drawing kept in "Design your phone's back" (localStorage `violet-back`) when there
// is one, and the stand-in picture otherwise. Nothing is sent anywhere: the form shows the way to order.
import './order.css';
import { ORDER } from '../content.js';
import { TW, TH, PLATE, RINGS, mark, wordmark } from '../model.js';
import { $, $$, clamp, still, css, rise, liquid } from '../kit.js';
import { registerLayouts } from '../look.js';
// the order on a phone (round 61): quick is round 58's short cart; price, side and dock are new beside it
registerLayouts('porder', ['card', 'quick', 'price', 'side', 'dock']);   // (card: round 65, the owner's own order of things)

const HAS = ORDER.has, PICS = ORDER.pictures;
const narrow = matchMedia('(max-width: 720px)');
const KEYS = '<div class="layouts" data-layouts="order"></div><div class="layouts named" data-layouts="porder" data-label="phone"></div>', PIC = '<div class="order-pic"></div>';
const HEAD = `<div class="sec-head keyed rise"><h2>${ORDER.head}</h2>${KEYS}</div>`;
const QTY = `<div class="order-qty" role="group" aria-label="how many"><button type="button" data-q="-1" aria-label="one fewer"><i></i></button><output>1</output><button type="button" data-q="1" aria-label="one more"><i class="plus"></i></button></div>`;
// a picture of the phone on a card of the system, its caption a chip lying on it at the lower left
const img = (i) => `<img src="/shots/${PICS[i][0]}.webp" alt="" width="1400" height="1750" decoding="async" draggable="false">`;
const card = (i, cls = '') => `<figure class="media order-card${cls ? ' ' + cls : ''}" data-pic="${PICS[i][0]}">${i ? img(i) : PIC}<figcaption class="chip">${PICS[i][1]}</figcaption></figure>`;
// everything that comes with the purchase, a row each: a short name and one plain clause (ORDER's facts and the owner's list)
// what the price buys, as the owner names it: a list and nothing more (one short line says it is all included)
const GET = ['Violet phone', 'Your laser engraving', 'Violet Agent', 'Violet OS to mold'];
const PAY = '<form class="order-pay"><div class="order-foldslot"></div><button type="button" class="key big hot order-go"><span>checkout</span></button><button type="submit" class="key big hot order-place" hidden><span>place order · <span data-sum></span></span></button><p class="print order-note" role="status"></p></form>';
// a: the cart as one container in three zones
const ONE = `<div class="order-cart order-one">
    <div class="order-zone rise soft"><div class="order-item"><div class="order-tile">${PIC}</div>
      <div class="order-what"><p class="order-name">${ORDER.head}</p><p class="order-state">lasered to order</p><div class="order-buy">${QTY}<p class="order-price" data-sum></p></div></div></div></div>
    <div class="order-zone rise soft" style="--d:90ms"><p class="order-zt">what you get</p><ul class="order-get">${GET.map((n, i) => `<li class="rise soft" style="--d:${160 + i * 70}ms"><b>${n}</b><i></i></li>`).join('')}</ul><p class="order-all">All of it is in the price.</p></div>
    <div class="order-zone rise soft" style="--d:180ms"><p class="order-zt">to pay</p><dl class="order-sum"><div><dt>subtotal</dt><dd data-sub></dd></div><div><dt>shipping</dt><dd>at checkout</dd></div></dl><p class="order-total"><span>total</span><b data-sum></b></p>${PAY}</div>
  </div>`;
// b: the cart as four containers; the key opens the form, and the key that takes its place places the order
const CART = (one) => one ? ONE : `<div class="order-cart">
    <div class="cbox order-item"><div class="order-tile">${PIC}</div>
      <div class="order-what"><p class="order-name">${ORDER.head}</p><p class="order-state">lasered to order</p><div class="order-buy">${QTY}<p class="order-price" data-sum></p></div></div>
    </div>
    <ul class="cbox order-has">${HAS.map(([n, t]) => `<li><b>${n}</b><span>${t}</span><i></i></li>`).join('')}</ul>
    <div class="cbox order-sums"><dl class="order-sum"><div><dt>subtotal</dt><dd data-sub></dd></div><div><dt>shipping</dt><dd>at checkout</dd></div></dl><p class="order-total"><span>total</span><b data-sum></b></p>
    <form class="order-pay"><div class="order-foldslot"></div><button type="button" class="key big hot order-go"><span>checkout</span></button><button type="submit" class="key big hot order-place" hidden><span>place order · <span data-sum></span></span></button><p class="print order-note" role="status"></p></form></div>
  </div>`;
// The pictures: one card, slid through with the finger, the two keys or the pill of dots that lie on it (the owner: "I want the images to not
// scroll up but I want a slider I can have on the cards to slide through them and click through them").
const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the picture before' : 'the next picture'}" data-d="${d}"></button>`;
const SLIDE = () => `<div class="order-pics order-slide"><div class="order-track" tabindex="0" role="group" aria-label="pictures of the phone">${PICS.map((_, i) => card(i)).join('')}</div>
    <div class="order-nav">${pad(-1)}<div class="order-liq" role="group" aria-label="choose a picture">${PICS.map((p) => `<button type="button" aria-label="${p[1]}"></button>`).join('')}</div>${pad(1)}</div></div>`;
const STACK = () => `<div class="order-pics">${card(0)}${card(1)}${card(2, 'order-swap')}<div class="order-more" role="group" aria-label="more pictures of the phone">${[3, 4, 5, 6, 7].map((i) => `<button type="button" class="order-thumb" data-pic="${PICS[i][0]}" aria-label="show ${PICS[i][1]}">${img(i)}</button>`).join('')}</div></div>`;
// c  "open": no cart at all. At the left, on the bare ground: the price very large, one sentence, what you get as four plates (two by two),
//    then how many and the key in one line; at the right the pictures. It holds while the pictures pass.
const OPEN = () => `${HEAD}<div class="order-c"><div class="order-cart order-open">
    <p class="order-big rise soft" data-sum></p><p class="order-lead rise soft" style="--d:70ms">One phone, lasered to order. Everything here is in the price.</p>
    <ul class="order-plates">${HAS.map(([n, t], i) => `<li class="rise soft" style="--d:${140 + i * 60}ms"><b>${n}</b><span>${t}</span></li>`).join('')}</ul>
    <form class="order-pay rise soft" style="--d:380ms"><div class="order-foldslot"></div><div class="order-line">${QTY}<button type="button" class="key big hot order-go"><span>checkout</span></button><button type="submit" class="key big hot order-place" hidden><span>place order · <span data-sum></span></span></button></div><p class="print order-note" role="status"></p></form>
    <p class="order-fine rise soft" style="--d:440ms">Shipping is worked out at checkout.</p>
  </div>${SLIDE()}</div>`;
// d  "dock": three pictures across the page, and one bar that stays at the foot of the window while they are in view: the thing, what you
//    get as chips, how many, the price, the key. The form opens in the bar.
const DOCK = () => `${HEAD}<div class="order-d"><div class="order-strip">${card(0)}${card(1)}${card(2)}</div>
    <div class="order-cart order-dock rise soft"><form class="order-pay order-bar"><div class="order-bar-what"><div class="order-tile">${PIC}</div><div><p class="order-name">${ORDER.head}</p><p class="order-state">lasered to order</p></div></div>
      <ul class="order-chips">${HAS.map(([n]) => `<li class="chip">${n}</li>`).join('')}</ul>${QTY}<p class="order-price" data-sum></p>
      <button type="button" class="key big hot order-go"><span>checkout</span></button><button type="submit" class="key big hot order-place" hidden><span>place order</span></button>
      <div class="order-foldslot"></div><p class="print order-note" role="status"></p></form></div></div>`;
// a phone (round 58; the owner: "I want to see the checkout button earlier", "I don't want the images up top and then the checkout button", "shorter"):
// one short cart: the thing on its plate, the price, how many, and the key right under them; what you get as four short names; the pictures come after it
const QUICK = () => `${HEAD}<div class="order-a order-a-m order-q"><div class="order-cart order-one">
    <div class="order-zone rise soft"><div class="order-item"><div class="order-tile">${PIC}</div><div class="order-what"><p class="order-price" data-sum></p><p class="order-state">lasered to order</p></div>${QTY}</div>${PAY}<p class="order-fine">Shipping is worked out at checkout.</p></div>
    <div class="order-zone rise soft" style="--d:90ms"><p class="order-zt">what you get</p><ul class="order-get order-get-q">${GET.map((n) => `<li><i></i><b>${n}</b></li>`).join('')}</ul></div>
  </div><div class="order-row rise soft" style="--d:160ms" tabindex="0" role="group" aria-label="pictures of the phone">${PICS.map((_, i) => card(i)).join('')}</div></div>`;
const quick = () => document.documentElement.dataset.narrow !== 'before';
// round 61: three more for a phone. The parts are the same ones (the plate of the pictures, the pill of how many, the key, the fold of the form).
const GO = '<button type="button" class="key big hot order-go"><span>checkout</span></button>', PLACE = '<button type="submit" class="key big hot order-place" hidden><span>place order · <span data-sum></span></span></button>', NOTE = '<p class="print order-note" role="status"></p>';
const GETQ = `<ul class="order-get order-get-q">${GET.map((n) => `<li><i></i><b>${n}</b></li>`).join('')}</ul>`;
const ROW = (from = 0) => `<div class="order-row rise soft" style="--d:160ms" tabindex="0" role="group" aria-label="pictures of the phone">${PICS.map((_, i) => (i >= from ? card(i) : '')).join('')}</div>`;
// price: nothing round it. The price very large in the middle, one sentence, how many and the key in one line; then what you get as four plates, then the pictures
const P_PRICE = () => `${HEAD}<div class="order-a-m order-p order-pp"><div class="order-cart order-open">
    <p class="order-big rise soft" data-sum></p><p class="order-lead rise soft" style="--d:70ms">One phone, lasered to order.</p>
    <form class="order-pay rise soft" style="--d:140ms"><div class="order-foldslot"></div><div class="order-line">${QTY}${GO}${PLACE}</div>${NOTE}</form>
    <p class="order-fine rise soft" style="--d:200ms">Shipping is worked out at checkout.</p>
    <ul class="order-plates order-plates-q rise soft" style="--d:260ms">${GET.map((n) => `<li><i></i><b>${n}</b></li>`).join('')}</ul>
  </div>${ROW()}</div>`;
// side: the thing and the purchase side by side: the back on its card at the left; at the right the price, how many and the key; what you get under both
const P_SIDE = () => `${HEAD}<div class="order-a-m order-p order-ps"><div class="order-cart">
    <form class="order-pay order-duo rise soft">${card(0)}<div class="order-buybox"><p class="order-price" data-sum></p><p class="order-state">lasered to order</p>${QTY}${GO}</div><div class="order-foldslot"></div>${PLACE}${NOTE}</form>
    <div class="order-box rise soft" style="--d:90ms"><p class="order-zt">what you get</p>${GETQ}</div>
  </div>${ROW(1)}</div>`;
// dock: the pictures and what you get; the purchase is one bar that holds at the foot of the window for as long as the section is in view
const P_DOCK = () => `${HEAD}<div class="order-a-m order-p order-pd">${ROW()}<div class="order-box rise soft" style="--d:90ms"><p class="order-zt">what you get</p>${GETQ}</div>
    <div class="order-cart order-dock"><form class="order-pay order-pbar"><div class="order-foldslot"></div><div class="order-pbar-what"><p class="order-price" data-sum></p><p class="order-state">lasered to order</p></div>${QTY}${GO}${PLACE}${NOTE}</form></div></div>`;
// card (round 65; the owner: "over this a card where you can swipe through the images", "what you get should be between", "the checkout button is the
// last thing"): one card of pictures to swipe; under it one container: the price and how many, what you get, the key
const P_CARD = () => `${HEAD}<div class="order-a-m order-p order-pc">${SLIDE()}<div class="order-cart order-one">
    <div class="order-zone rise soft"><div class="order-item order-item-c"><div class="order-what"><p class="order-price" data-sum></p><p class="order-state">lasered to order</p></div>${QTY}</div></div>
    <div class="order-zone rise soft" style="--d:90ms"><p class="order-zt">what you get</p>${GETQ}</div>
    <div class="order-zone rise soft" style="--d:160ms">${PAY}<p class="order-fine">Shipping is worked out at checkout.</p></div>
  </div></div>`;
const PH = { card: P_CARD, quick: QUICK, price: P_PRICE, side: P_SIDE, dock: P_DOCK }; let ph = 'card';
// on a wide screen one column of large cards, the last five waiting as small squares that change places with the third; on a phone every picture in one row to swipe
const PAGE = (v) => { const one = v !== 'b'; return narrow.matches   /* (s: layout a with its pictures in a column, as they were before the slider) */
  ? quick() ? (PH[ph] || QUICK)() : `${HEAD}<div class="order-a order-a-m"><div class="order-row" tabindex="0" role="group" aria-label="pictures of the phone">${PICS.map((_, i) => card(i)).join('')}</div>${CART(one)}</div>`
  : v === 'c' ? OPEN() : v === 'd' ? DOCK() : `${HEAD}<div class="order-a">${v === 's' ? STACK() : SLIDE()}${CART(one)}</div>`; };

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
  layouts: ['a', 'b', 'c', 's'],
  mount(el, ctx) {
    const state = { n: 1, open: false }, fold = makeFold(); let keys = null, kept = '', v = 'a', cart = null, note = null;
    const read = () => { try { return localStorage.getItem('violet-back') || ''; } catch { return ''; } };
    // the picture: the kept drawing on a flat back, or the stand-in
    function picture() {
      const now = read(); kept = now;
      $$('.order-pic', el).forEach((box) => {
        if (!now) { box.innerHTML = '<img src="/shots/back.webp" alt="The back of the Violet phone." width="1400" height="1750" decoding="async" draggable="false">'; return; }
        const c = document.createElement('canvas'); c.width = TW; c.height = TH; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'The back of the Violet phone, with your drawing.'); box.replaceChildren(c);
        const x = c.getContext('2d'), end = () => { wordmark(x); for (const k of RINGS) { x.beginPath(); x.arc(k.x, k.y, k.r, 0, 7); x.fillStyle = 'rgba(6, 6, 7, 0.55)'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = mark(0.14); x.stroke(); } };
        x.fillStyle = PLATE; x.fillRect(0, 0, TW, TH);
        const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, TW, TH); end(); }; im.src = now;
      });
    }
    // a drawing kept higher up in the page is shown when the section comes into view again
    new IntersectionObserver(([e]) => { if (e.isIntersecting && read() !== kept) picture(); }).observe(el);
    // the cards take the cart's height as it is with the form shut (--order-h). A cart taller than the screen (the form
    // open on a low screen) holds with its foot in view instead of its head.
    const hold = () => { if (!cart) return; const h = cart.offsetHeight, more = fold.offsetHeight + (note && note.offsetHeight ? note.offsetHeight + 16 : 0), room = innerHeight - (parseFloat(css('--bar')) || 56) - 16;
      cart.parentNode.style.setProperty('--order-h', `${h - more}px`);
      if (h > room) cart.style.setProperty('--order-top', `${Math.round(innerHeight - h - 8)}px`); else cart.style.removeProperty('--order-top'); };
    const watch = new ResizeObserver(hold); addEventListener('resize', hold);
    // a small square and the third card change places
    function swap() {
      const big = $('.order-swap', el); if (!big) return; let cur = 2; const small = [3, 4, 5, 6, 7], busy = new WeakSet();
      const set = (node, i, label) => { const put = () => { node.dataset.pic = PICS[i][0]; $('img', node).src = `/shots/${PICS[i][0]}.webp`; label(PICS[i][1]); node.classList.remove('out'); busy.delete(node); };
        if (still) return put(); busy.add(node); node.classList.add('out'); setTimeout(put, 170); };
      $$('.order-thumb', el).forEach((b, k) => b.addEventListener('click', () => { if (busy.has(big)) return; const next = small[k]; small[k] = cur; cur = next;
        set(big, cur, (t) => { $('figcaption', big).textContent = t; }); set(b, small[k], (t) => b.setAttribute('aria-label', `show ${t}`)); }));
    }

    // the slider: the card that is in view, the mark on the pill, the two keys
    function slide() { const track = $('.order-track', el); if (!track) return; const cards = [...track.children], pill = $('.order-liq', el), pads = $$('.order-nav .paddle', el); let on = -1;
      const to = (i, fast) => { const c = cards[clamp(i, 0, cards.length - 1)]; track.scrollTo({ left: c.offsetLeft, behavior: fast || still ? 'auto' : 'smooth' }); };
      const setLiq = liquid(pill, (i, drag) => to(i, drag)); [...pill.querySelectorAll('button')].forEach((b, i) => b.addEventListener('click', () => to(i)));
      const mark = () => { let best = 0, d = 1e9; cards.forEach((c, i) => { const x = Math.abs(c.offsetLeft - track.scrollLeft); if (x < d) { d = x; best = i; } }); if (best !== on) { on = best; setLiq(best); } pads[0].disabled = on <= 0; pads[1].disabled = on >= cards.length - 1; };
      track.addEventListener('scroll', mark, { passive: true }); pads.forEach((b) => b.addEventListener('click', () => to(on + +b.dataset.d))); new ResizeObserver(() => { if (on > 0) track.scrollLeft = cards[on].offsetLeft; }).observe(track); requestAnimationFrame(mark); }

    function build() {
      el.innerHTML = PAGE(v);
      const slots = $$('.layouts', el); if (keys) slots.forEach((s, i) => s.replaceWith(keys[i])); else keys = slots;      // the loader fills these keys once; they are kept
      $('.order-foldslot', el).replaceWith(fold); picture(); swap(); slide();
      watch.disconnect(); cart = $('.order-cart', el); note = $('.order-note', el); watch.observe(cart); hold();
      const out = $('output', el), qs = $$('.order-qty button', el), pay = $('.order-pay', el);
      const show = () => { $$('[data-sum]', el).forEach((s) => { s.textContent = `$${ORDER.price * state.n}`; }); $$('[data-sub]', el).forEach((s) => { s.textContent = `$${ORDER.price * state.n}.00`; });
        out.textContent = state.n; qs[0].disabled = state.n <= 1; qs[1].disabled = state.n >= 9; };
      qs.forEach((b) => b.addEventListener('click', () => { state.n = clamp(state.n + +b.dataset.q, 1, 9); show(); }));
      const open = (focus) => { state.open = true; pay.classList.add('open'); fold.inert = false; $('.order-go', el).hidden = true; $('.order-place', el).hidden = false; if (focus) $('input', fold).focus({ preventScroll: true }); };
      $('.order-go', el).addEventListener('click', () => open(true)); if (state.open) open(false);
      pay.addEventListener('submit', (e) => { e.preventDefault(); note.textContent = ORDER.note; });
      show();
    }
    ctx.onLayout((nv) => { v = nv; build(); });
    ctx.onLook((L) => { const now = L.layouts.porder || 'card'; if (now === ph) return; ph = now; if (narrow.matches && cart) { build(); rise(el); } });   // another layout for a phone
    { let was = document.documentElement.dataset.narrow; ctx.onLook(() => { const now = document.documentElement.dataset.narrow; if (now !== was) { was = now; if (narrow.matches) { build(); rise(el); } } }); }   // the phone layout was changed: the cart is built again
    narrow.addEventListener('change', () => { build(); rise(el); });      // the keys were filled by the loader once and are carried over
  },
};
