// The kernel and what stands on it: seL4, Sentinel, Violet Shield. In each card the handset seen through, near, with
// that layer's own parts lit; beside or under it the name, what it is on a chip, and its sentence.
// Layouts:
//   a  one large card in the middle of the page, the next ones looking in from the sides; arrows and dots under it
//   b  the three side by side, in a narrower page (nothing to push)
//   c  as a, and after the three the four other places the kernel is used, as cards of the same row (the section
//      "where our kernel is used" under it is then not shown)
//   d  one narrow card, and under it a pill of the three names: the card changes
//   e  one handset that stays in the window while three passages go by beside it (the page scrolls as it always does); the
//      passage in the middle of the window is the one read, and its layer is the one lit in the handset
//   f  the stack: Violet Shield stands on Sentinel, Sentinel on seL4. Three bands, each wider and taller than the one above,
//      the kernel at the base the largest: what the sentence "under the others is seL4" says, shown
//   g  one card: the handset at the left, the three layers as a list at the right, all of their words there at once; the row
//      pointed at (or pressed) lights its layer. Until a row is touched the list goes through the three by itself, slowly
// (e, f, g: round 55. In a and d two of the three layers wait behind a key; these show all three.)
//   h  the proof: seL4 in one card and, in the card beside it, the four other machines the same kernel runs (drawn as in the
//      section "where our kernel is used", which is then not shown under this one); Sentinel and Violet Shield as two halves below
//   i  three plates side by side: the one pointed at (or pressed) opens wide and gives its sentence; the other two stay as narrow
//      strips of the same handset with their names. Nothing is resized as they open: each picture is as large as an open plate
//   j  the sheet: no pictures at all. Three lines of type: the name, its job, how it does it
// (h, i, j: round 56. Wherever a layout has several pictures of the handset they are all one size, cut by their cards: the one
// shared handset is resized whenever the next picture has another size, and that costs a frame's worth of work each time.)
// The handset is the shared scanner's picture (xray.js): each card gives it a pose and says which parts are lit.
// The other machines are the line drawings of the uses section (ctx.views draws a named one into a canvas).
import './kernel.css';
import { SECURITY, USES, MATH } from '../content.js';
import { xrayView } from '../xray.js';
import { $, $$, still, liquid, rise } from '../kit.js';
import { registerLayouts, layoutKeys } from '../look.js';
import { TW, TH, PLATE, RINGS, mark, wordmark } from '../model.js';

const LS = SECURITY.layers, PI = Math.PI, OTHER = USES.list.filter((u) => u.spec !== 'phone');
const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the card before' : 'the next card'}" data-d="${d}"></button>`;
const head = `<header class="sec-head keyed rise"><h2>${SECURITY.head}</h2><div class="layouts" data-layouts="kernel"></div></header>`;
const layer = (l, i) => `<article class="media kernel-card" data-layer="${i}"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text"><div class="kernel-name"><h3>${l.name}</h3><span class="chip">${l.what}</span></div><p>${l.text}</p></div></article>`;
const use = (u) => `<article class="media kernel-card kernel-use" data-use="${u.spec}"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text"><div class="kernel-name"><h3>${u.name}</h3><span class="chip">runs on seL4</span></div><p>${u.text}</p></div></article>`;
const words = (l) => `<div class="kernel-name"><h3>${l.name}</h3><span class="chip">${l.what}</span></div><p>${l.text}</p>`;
const nav = (n) => `<div class="kernel-nav"><div class="kernel-dots" aria-hidden="true">${Array.from({ length: n }, () => '<i></i>').join('')}</div><div class="kernel-pads">${pad(-1)}${pad(1)}</div></div>`;
// m (round 64): the owner's three cards. The two rules of the second are set as type: the letters slanted, what is proved in the accent; each part
// comes a moment after the one before it when the card comes to the middle, as if written.
const say = (c) => `<div class="kernel-name"><h3>${c.name}</h3></div><p>${c.text}</p>`;
const EQS = `<div class="kernel-eqs" role="img" aria-label="Two of the rules that are proved: the size of O is at most 1; the complement of A and P have nothing in common."><p class="kernel-eq"><span style="--k:0">|<i>O</i>|</span><span style="--k:1">≤</span><b style="--k:2">1</b></p><p class="kernel-eq"><i class="over" style="--k:4">A</i><span style="--k:5">∩</span><i style="--k:6">P</i><span style="--k:7">=</span><b style="--k:8">∅</b></p></div>`;
const mhead = (cls) => `<header class="sec-head keyed rise ${cls}"><h2>${MATH.head}</h2><p class="body">${MATH.body}</p><div class="layouts" data-layouts="kernel"></div><div class="layouts named" data-layouts="proof" data-label="proof"></div></header>`, mathHead = mhead('kernel-headl');
// round 66: the pictures of n, o and p. None holds words of the text; each fills its card.
registerLayouts('proof', ['type', 'inside', 'etched']); let proofV = 'type';
const machs = () => `<div class="kernel-machs">${OTHER.map((u) => `<figure class="kernel-machine" data-use="${u.spec}"><canvas aria-hidden="true"></canvas><figcaption>${u.name}</figcaption></figure>`).join('')}</div>`;
const proofPic = () => (proofV === 'etched' ? `<div class="kernel-back"><canvas class="kernel-etch" width="${TH}" height="${TW}" role="img" aria-label="The back of the phone with the two rules lasered into it."></canvas></div>` : `<div class="kernel-pf kernel-pf-${proofV}"><div class="kernel-xr" data-xr="0"><canvas aria-hidden="true"></canvas></div>${EQS}</div>`);
const shieldPic = () => `<div class="kernel-pf kernel-sh"><div class="kernel-xr" data-xr="2"><canvas aria-hidden="true"></canvas><i class="kernel-scan" aria-hidden="true"></i><span class="chip kernel-alert" aria-hidden="true">unusual activity</span></div></div>`;
const PICS3 = [machs, proofPic, shieldPic];
const gcards = () => MATH.cards.map((c, i) => `<article class="kernel-gcard"><div class="media kernel-gpic">${PICS3[i]()}</div><p class="kernel-cap"><b>${c.name}.</b> ${c.text}</p></article>`).join('');
// the two rules lasered into the back: the back lies on its side, the cameras at the left, so the rules read along it
function etch(cv) { const x = cv.getContext('2d'), fam = getComputedStyle(document.body).fontFamily, W = TH, H = TW, size = H * 0.2;
  x.save(); x.translate(0, H); x.rotate(-PI / 2); x.fillStyle = PLATE; x.fillRect(0, 0, TW, TH); wordmark(x); for (const k of RINGS) { x.beginPath(); x.arc(k.x, k.y, k.r, 0, 7); x.fillStyle = 'rgba(6, 6, 7, 0.55)'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = mark(0.14); x.stroke(); } x.restore();
  const line = (parts, cy) => { const f = (it) => `${it ? 'italic ' : ''}300 ${size}px ${fam}`, ms = parts.map(([txt, it]) => { x.font = f(it); return x.measureText(txt).width; }); let px = W * 0.56 - ms.reduce((a, b) => a + b, 0) / 2; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = mark(0.72);
    parts.forEach(([txt, it, over], i) => { x.font = f(it); x.fillText(txt, px, cy); if (over) x.fillRect(px + size * 0.08, cy - size * 0.88, ms[i] - size * 0.04, size * 0.045); px += ms[i]; }); };
  line([['|', 0], ['O', 1], ['|', 0], [' ≤ ', 0], ['1', 0]], H * 0.44); line([['A', 1, 1], [' ∩ ', 0], ['P', 1], [' = ', 0], ['∅', 0]], H * 0.75); }
const MARKUP = {
  n: () => `${mhead('kernel-headc')}<div class="media kernel-stage rise">${PICS3.map((f, i) => `<div class="kernel-panel" data-i="${i}">${f()}</div>`).join('')}</div><div class="kernel-cols rise" style="--d:120ms">${MATH.cards.map((c, i) => `<button type="button" class="kernel-col" data-i="${i}" aria-pressed="false"><i aria-hidden="true"></i><b>${c.name}</b><span>${c.text}</span></button>`).join('')}</div>`,
  o: () => `${mhead('kernel-headl')}<div class="kernel-gal">${gcards()}</div><div class="kernel-gnav">${pad(-1)}${pad(1)}</div>`,
  p: () => `${mhead('kernel-headc')}<div class="kernel-gal kernel-galc">${gcards()}</div><div class="kernel-gnav kernel-gnavc">${pad(-1)}${pad(1)}</div>`,
  m: () => `${mathHead}<div class="kernel-row">
    <article class="media kernel-card kernel-mil"><div class="kernel-pic kernel-cycle">${OTHER.map((u) => `<figure class="kernel-mach" data-use="${u.spec}"><canvas aria-hidden="true"></canvas></figure>`).join('')}<span class="chip kernel-which"></span><span class="kernel-cdots" aria-hidden="true">${OTHER.map(() => '<i></i>').join('')}</span></div><div class="kernel-text">${say(MATH.cards[0])}</div></article>
    <article class="media kernel-card kernel-math" data-layer="0"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text">${EQS}${say(MATH.cards[1])}</div></article>
    <article class="media kernel-card" data-layer="2"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text">${say(MATH.cards[2])}</div></article>
  </div>${nav(3)}`,
  a: () => `${head}<div class="kernel-row">${LS.map(layer).join('')}</div>${nav(LS.length)}`,
  b: () => `${head}<div class="kernel-three">${LS.map(layer).join('')}</div>`,
  c: () => `${head}<div class="kernel-row">${LS.map(layer).join('')}${OTHER.map(use).join('')}</div>${nav(LS.length + OTHER.length)}`,
  d: () => `${head}<div class="kernel-one">${layer(LS[0], 0)}</div><div class="kernel-tabs"><div class="kernel-pill">${LS.map((l) => `<button type="button" class="chip">${l.name}</button>`).join('')}</div></div>`,
  e: () => `${head}<div class="media kernel-scroll"><div class="kernel-stick"><div class="kernel-view"><canvas aria-hidden="true"></canvas><div class="kernel-dots" aria-hidden="true">${LS.map(() => '<i></i>').join('')}</div></div></div><div class="kernel-passages">${LS.map((l, i) => `<article class="kernel-passage" data-i="${i}">${words(l)}</article>`).join('')}</div></div>`,
  f: () => `${head}<div class="kernel-stack">${[2, 1, 0].map((i) => `<article class="media kernel-card kernel-band" data-layer="${i}"><div class="kernel-text">${words(LS[i])}</div><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div></article>`).join('')}</div>`,
  h: () => `${head}<div class="kernel-proof"><article class="media kernel-card kernel-main" data-layer="0"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text">${words(LS[0])}</div></article><article class="media kernel-same"><h3>${USES.head}</h3><div class="kernel-machines">${OTHER.map((u) => `<figure class="kernel-machine" data-use="${u.spec}"><canvas aria-hidden="true"></canvas><figcaption>${u.name}</figcaption></figure>`).join('')}</div></article>${[1, 2].map((i) => `<article class="media kernel-card kernel-half" data-layer="${i}"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text">${words(LS[i])}</div></article>`).join('')}</div>`,
  i: () => `${head}<div class="kernel-plates">${LS.map((l, i) => `<article class="media kernel-card kernel-plate" data-layer="${i}" tabindex="0"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text">${words(l)}</div></article>`).join('')}</div>`,
  j: () => `${head}<div class="media kernel-sheet">${LS.map((l) => `<article class="kernel-line"><h3>${l.name}</h3><p class="kernel-job">${l.what}</p><p class="kernel-how">${l.text}</p></article>`).join('')}</div>`,
  g: () => `${head}<div class="media kernel-card kernel-listed"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-list">${LS.map((l, i) => `<button type="button" class="kernel-item" data-i="${i}" aria-pressed="false"><span class="kernel-name"><b>${l.name}</b><span class="chip">${l.what}</span></span><span class="kernel-say">${l.text}</span></button>`).join('')}</div></div>`,
};

export default {
  id: 'kernel',
  layouts: ['n', 'o', 'p', 'm', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'],
  mount(el, ctx) {
    let off = [];
    const run = (v) => {
      for (const f of off) f(); off = []; if (!MARKUP[v]) v = 'a';
      el.innerHTML = MARKUP[v]();
      // the handset's upper half, near, turning a very little; one layer's parts lit (in d the layer is the chosen one)
      let chosen = 0;
      $$('.kernel-card[data-layer] canvas', el).forEach((cv) => { const i = +cv.closest('[data-layer]').dataset.layer; let view = null;
        view = xrayView(cv, { pose: (t) => { const L = LS[v === 'd' ? chosen : i]; view.phone.sel = [L.id, L.id, 0, 1]; return { x: 0, y: v === 'f' ? -11.6 : v === 'b' ? -7.4 : -6.6, s: v === 'f' ? 2.5 : v === 'b' ? 1.9 : 1.74, rx: 0.02, ry: PI + (still ? 0.08 : 0.08 + 0.1 * Math.sin(t * 0.3 + i * 2)), scan: 1, xr: 1, pal: 0, face: 0 }; } });
        const real = view.ctx; view.ctx = { clearRect: (...a) => real.clearRect(...a), drawImage: (...a) => { real.drawImage(...a); view.phone.sel = null; } }; off.push(() => view.remove()); });
      $$('.kernel-use canvas, .kernel-machine canvas', el).forEach((cv) => { ctx.views.add(cv, cv.closest('[data-use]').dataset.use); off.push(() => ctx.views.remove(cv)); });
      const row = $('.kernel-row', el);
      if (row) {
        // the card in the middle of the view is the one that is read; the others are quieter. The arrows go one card on.
        const cards = $$('.kernel-card', row), dots = $$('.kernel-dots i', el), pads = $$('.paddle', el); let on = -1;
        const mid = () => { const m = row.scrollLeft + row.clientWidth / 2; let best = 0, d = 1e9; cards.forEach((c, i) => { const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - m); if (x < d) { d = x; best = i; } }); return best; };
        const mark = () => { const i = mid(); if (i !== on) { on = i; cards.forEach((c, j) => c.classList.toggle('on', j === i)); dots.forEach((d, j) => d.classList.toggle('on', j === i)); } pads[0].disabled = i === 0; pads[1].disabled = i === cards.length - 1; };
        const to = (i) => { const c = cards[Math.max(0, Math.min(cards.length - 1, i))]; row.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2, behavior: still ? 'auto' : 'smooth' }); };
        row.addEventListener('scroll', mark, { passive: true }); const ro = new ResizeObserver(mark); ro.observe(row); off.push(() => ro.disconnect()); mark();
        pads.forEach((b) => b.addEventListener('click', () => to(on + +b.dataset.d))); cards.forEach((c, i) => c.addEventListener('click', () => { if (i !== on) to(i); }));
      }
      if (v === 'e' || v === 'g') {
        // one picture of the handset for all three layers: the lit layer goes over to the next softly (0.45 s)
        const cv = $('canvas', el); let from = 0, to = 0, mix = 1, view = null;
        view = xrayView(cv, { pose: (t, dt) => { if (mix < 1) mix = Math.min(1, mix + (dt || 0.016) / 0.45); view.phone.sel = [LS[from].id, LS[to].id, mix, 1]; return { x: 0, y: v === 'e' ? -7.0 : -6.2, s: v === 'e' ? 1.85 : 1.7, rx: 0.02, ry: PI + (still ? 0.08 : 0.08 + 0.1 * Math.sin(t * 0.3)), scan: 1, xr: 1, pal: 0, face: 0 }; } });
        const real = view.ctx; view.ctx = { clearRect: (...a) => real.clearRect(...a), drawImage: (...a) => { real.drawImage(...a); view.phone.sel = null; } }; off.push(() => view.remove());
        const light = (i) => { if (i === to) return false; if (mix >= 0.5) { from = to; mix = 1 - mix; } to = i; return true; };
        if (v === 'e') {
          // the passage that is read: on a wide page the one nearest the middle of the window; on a narrow one (the handset stays at
          // the top there, and each passage stops right under it) the last one that has come up to the handset. The others are quieter (narrow: not there at all).
          const ps = $$('.kernel-passage', el), dots = $$('.kernel-dots i', el), card = $('.kernel-view', el); let on = -1, asked = false;
          const read = () => { asked = false; let best = 0; if (innerWidth <= 820) { const edge = card.getBoundingClientRect().bottom + 12; for (let k = 0; k < ps.length; k++) if (ps[k].getBoundingClientRect().top <= edge) best = k; }
            else { let d = 1e9; ps.forEach((p, k) => { const r = p.getBoundingClientRect(), x = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (x < d) { d = x; best = k; } }); }
            if (best !== on) { on = best; light(best); ps.forEach((p, k) => p.classList.toggle('on', k === best)); dots.forEach((d, k) => d.classList.toggle('on', k === best)); } };
          const ask = () => { if (!asked) { asked = true; requestAnimationFrame(read); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); off.push(() => { removeEventListener('scroll', ask); removeEventListener('resize', ask); }); read();
        } else {
          // the list: pointing at a row or pressing it lights its layer. Until then it goes through the three by itself (4 s each),
          // and only while the card is on screen; with reduced motion it stays on the first.
          const items = $$('.kernel-item', el), card = $('.kernel-listed', el); let on = -1, own = false, seenNow = false, timer = 0;
          const pick = (i) => { if (i === on) return; on = i; light(i); items.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); };
          items.forEach((b, i) => { const take = () => { own = true; pick(i); }; b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') take(); }); b.addEventListener('focus', take); b.addEventListener('click', take); });
          const io = new IntersectionObserver(([e]) => { seenNow = e.isIntersecting; }, { threshold: 0.4 }); io.observe(card); off.push(() => { io.disconnect(); clearInterval(timer); });
          if (!still) timer = setInterval(() => { if (!own && seenNow && !document.hidden) pick((on + 1) % items.length); }, 4000); pick(0);
        }
      }
      if ('nop'.includes(v)) {
        // the handsets seen through (one size for all of them in a layout), each with its layer lit; "inside" shows more of the handset, so the rules have its battery to stand on
        $$('[data-xr] canvas', el).forEach((cv) => { const i = +cv.closest('[data-xr]').dataset.xr, deep = !!cv.closest('.kernel-pf-inside'); let view = null;
          view = xrayView(cv, { pose: (t) => { const L = LS[i]; view.phone.sel = [L.id, L.id, 0, 1]; return { x: 0, y: deep ? -4.4 : -6.6, s: deep ? 1.5 : 1.74, rx: 0.02, ry: PI + (still ? 0.08 : 0.08 + 0.1 * Math.sin(t * 0.3 + i * 2)), scan: 1, xr: 1, pal: 0, face: 0 }; } });
          const real = view.ctx; view.ctx = { clearRect: (...a) => real.clearRect(...a), drawImage: (...a) => { real.drawImage(...a); view.phone.sel = null; } }; off.push(() => view.remove()); });
        const back = $('.kernel-etch', el); if (back) document.fonts.ready.then(() => { if (back.isConnected) etch(back); });
        // the machines: each is lit in turn
        { const figs = $$('.kernel-machs .kernel-machine', el); let mi = 0; if (figs.length) { figs[0].classList.add('on'); if (!still) { const tm = setInterval(() => { if (document.hidden) return; figs[mi].classList.remove('on'); mi = (mi + 1) % figs.length; figs[mi].classList.add('on'); }, 2400); off.push(() => clearInterval(tm)); } } }
        if (v === 'n') {
          // the column pointed at or pressed is the one shown; until one is, each has its turn (6 s), only while the picture is on screen
          const panels = $$('.kernel-panel', el), cols = $$('.kernel-col', el), stage = $('.kernel-stage', el); let on = -1, own = false, seenNow = false; delete el.dataset.own;
          const pick = (i) => { if (i === on) return; on = i; panels.forEach((p, k) => p.classList.toggle('on', k === i)); cols.forEach((c, k) => { c.classList.toggle('on', k === i); c.setAttribute('aria-pressed', k === i); }); };
          cols.forEach((c, i) => { const take = () => { own = true; el.dataset.own = '1'; pick(i); }; c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') take(); }); c.addEventListener('focus', take); c.addEventListener('click', take); });
          const io = new IntersectionObserver(([e]) => { seenNow = e.isIntersecting; }, { threshold: 0.35 }); io.observe(stage); pick(0);
          const tm = still ? 0 : setInterval(() => { if (!own && seenNow && !document.hidden) pick((on + 1) % panels.length); }, 6000); off.push(() => { io.disconnect(); clearInterval(tm); });
        } else {
          // the row of cards: o begins at its left end; p begins on the middle card and marks the one in the middle
          const gal = $('.kernel-gal', el), cards = $$('.kernel-gcard', gal), pads = $$('.kernel-gnav .paddle', el), mid = v === 'p'; let on = -1;
          const at = (c) => (mid ? c.offsetLeft + c.offsetWidth / 2 - gal.clientWidth / 2 : c.offsetLeft - parseFloat(getComputedStyle(gal).paddingLeft));
          const mark2 = () => { let best = 0, d = 1e9; cards.forEach((c, i) => { const x = Math.abs(at(c) - gal.scrollLeft); if (x < d) { d = x; best = i; } }); if (best !== on) { on = best; cards.forEach((c, j) => c.classList.toggle('on', j === best)); } pads[0].disabled = gal.scrollLeft < 4; pads[1].disabled = gal.scrollLeft > gal.scrollWidth - gal.clientWidth - 4; };
          const to = (i, fast) => gal.scrollTo({ left: at(cards[Math.max(0, Math.min(cards.length - 1, i))]), behavior: fast || still ? 'auto' : 'smooth' });
          gal.addEventListener('scroll', mark2, { passive: true }); const ro = new ResizeObserver(mark2); ro.observe(gal); off.push(() => ro.disconnect());
          if (mid) requestAnimationFrame(() => { gal.style.scrollSnapType = 'none'; to(1, true); gal.style.scrollSnapType = ''; mark2(); }); else mark2();
          pads.forEach((b) => b.addEventListener('click', () => to(on + +b.dataset.d))); if (mid) cards.forEach((c, i) => c.addEventListener('click', () => { if (i !== on) to(i); }));
        }
      }
      if (v === 'm') {
        // the machines of the first card: one is drawn at a time; every few seconds the next comes softly (only while the card is on screen). A drawing is
        // only kept running while it is seen: the one that went is given back a moment after it has faded.
        const figs = $$('.kernel-mach', el), which = $('.kernel-which', el), cd = $$('.kernel-cdots i', el), card = $('.kernel-mil', el), live = new Set(); let on = -1, seenNow = false, timer = 0;
        const show = (k) => { if (k === on) return; const was = on; on = k; if (!live.has(k)) { live.add(k); ctx.views.add($('canvas', figs[k]), OTHER[k].spec); } figs.forEach((f, j) => f.classList.toggle('on', j === k)); cd.forEach((d, j) => d.classList.toggle('on', j === k)); which.textContent = OTHER[k].name;
          if (was >= 0) setTimeout(() => { if (on !== was && live.has(was)) { live.delete(was); ctx.views.remove($('canvas', figs[was])); } }, 900); };
        const io = new IntersectionObserver(([e]) => { seenNow = e.isIntersecting; }, { threshold: 0.3 }); io.observe(card); show(0);
        if (!still) timer = setInterval(() => { if (seenNow && !document.hidden) show((on + 1) % figs.length); }, 3600);
        $('.kernel-cycle', el).addEventListener('click', () => { if (card.classList.contains('on')) show((on + 1) % figs.length); });
        off.push(() => { io.disconnect(); clearInterval(timer); for (const k of live) ctx.views.remove($('canvas', figs[k])); live.clear(); });
      }
      if (v === 'i') {
        // the plate that is open: the one the pointer is on, or the one pressed or reached with the keys
        const plates = $$('.kernel-plate', el); const open = (i) => plates.forEach((p, k) => p.classList.toggle('on', k === i));
        plates.forEach((p, i) => { p.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(i); }); p.addEventListener('focus', () => open(i)); p.addEventListener('click', () => open(i)); }); open(0);
      }
      if (v === 'd') {
        // the pill chooses the layer; the card's words go out and come back as the other layer's
        const card = $('.kernel-card', el), keys = $$('.kernel-pill button', el); let timer = 0;
        const pick = (i) => { if (i === chosen) return; chosen = i; card.classList.add('swap'); clearTimeout(timer); timer = setTimeout(() => { const L = LS[i]; $('h3', card).textContent = L.name; $('.chip', card).textContent = L.what; $('p', card).textContent = L.text; card.classList.remove('swap'); }, 180); };
        const set = liquid($('.kernel-pill', el), (i) => pick(i)); keys.forEach((b, i) => b.addEventListener('click', () => { pick(i); set(i); })); set(0);
      }
    };
    let lastV = 'a'; ctx.onLayout((v) => { lastV = v; run(v); });
    // another way to show the proof: the section is built again as it stands
    ctx.onLook((L) => { const p = L.layouts.proof || 'type'; if (p === proofV) return; proofV = p; if ('nop'.includes(lastV)) { run(lastV); layoutKeys(el); rise(el); } });
  },
};
