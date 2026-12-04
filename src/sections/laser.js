// Design your phone's back, in the page. One idea in four compositions: the phone's back large in one soft container,
// one pill with the four ways (choose · draw · say it · a picture) and, over it, ONE thing for the way that is on, in
// a slot of fixed height. Changing the way crossfades that slot only; the pill and the phone stay where they are.
//   a  the phone in the middle of a very large container; the slot and the pill at its foot, the action at the right
//   b  the phone at the left third, large, cut by the container's foot; the same controls in a soft column at the right
//   c  a stage as wide as the screen, the phone turned a little; the controls float over its foot
//   d  two steps: the four ways as four tall cards; then the phone with that way's slot only, and a paddle back
// The handset's view is a box of its own (never wider than 600 px or taller than 940 px): the shared renderer holds
// at most 2880 × 1900 pixels, and a view larger than that was drawn at one size and shown at another, stretched.
import './laser.css';
import { TW, TH, H as PH, FW, FH, R as PR, B as PB, PLATE, mark, RINGS, wordmark, rand, DESIGNS } from '../model.js';
import { BACKS } from '../patterns.js';
import { $, $$, clamp, still, frame } from '../kit.js';

const INK = '#eceae2', BURN = 0.62, CX = TW / 2, BRUSH = 7;
const FADE = 0.5;                                   // seconds: a whole drawing coming as the one before goes
const SWAY = { a: 0.1, T: 1.1 };                    // the turn as it comes (6 degrees, there and back) and its seconds
const FOV = 22;
const WAYS = [['choose', 'choose', 'Pick one of the drawings.'], ['draw', 'draw', 'Draw on the phone yourself.'], ['say', 'say it', 'Describe it in a few words.'], ['picture', 'a picture', 'Give a picture. It becomes dots.']];
const IDEAS = ['mountains under a full moon', 'waves', 'a circuit', 'orbits', 'a sun', 'a flower', 'my name: Ada'];
const HEAD = 'Design your phone’s back.', BODY = 'Pick a drawing, draw one, describe one or give a picture. It is engraved on the back of the phone you order.';
const KEEP = 'keep this back', KEPT = 'kept for your order', LARGE = 'too large to keep here';
const mk = (w = TW, h = TH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// the site's one ease, cubic-bezier(0.2, 0, 0, 1), for what is drawn on a canvas
const ease = (x) => { x = clamp(x); let s = x; for (let i = 0; i < 6; i++) { const d = 0.6 * (1 - s) * (1 - 3 * s) + 3 * s * s; if (Math.abs(d) < 1e-5) break; s = clamp(s - (0.6 * s * (1 - s) * (1 - s) + s * s * s - x) / d); } return 3 * s * s - 2 * s * s * s; };
const seg = (c, a, b, w, style) => { c.strokeStyle = style; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
const plain = (c) => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
const lenses = (c, px) => { for (const k of RINGS) { c.beginPath(); c.arc(k.x, k.y, k.r, 0, 7); c.fillStyle = 'rgba(6, 6, 7, 0.55)'; c.fill(); c.lineWidth = px; c.strokeStyle = mark(0.14); c.stroke(); } };
// ── Say it: a stand-in for the agent. It reads the words and draws from what it knows how to draw. ──────────────
const pen = (c, a = 1, w = 2) => { c.strokeStyle = c.fillStyle = INK; c.globalAlpha = a; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; };
const DRAW = {
  mountains(c, r, words) {
    pen(c, 1, 2.2); if (/moon|night|star/.test(words)) { c.beginPath(); c.arc(400, 500, 62, 0, 7); c.stroke(); for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(70 + r() * 460, 380 + r() * 300, 0.8 + r() * 1.6, 0, 7); c.fill(); } }
    for (let l = 0; l < 4; l++) { const base = 780 + l * 95, amp = 250 - l * 42, ph = [r() * 9, r() * 9, r() * 9]; const yAt = (x) => base - amp * Math.pow(Math.abs(Math.sin(x * 0.006 + ph[0]) * 0.6 + Math.sin(x * 0.017 + ph[1]) * 0.3 + Math.sin(x * 0.045 + ph[2]) * 0.1), 1.3);
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(50, yAt(50)); for (let x = 50; x <= 550; x += 5) c.lineTo(x, yAt(x)); c.lineTo(550, 1160); c.lineTo(50, 1160); c.fill(); c.globalCompositeOperation = 'source-over';
      c.beginPath(); for (let x = 50; x <= 550; x += 5) x === 50 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x)); c.stroke();
      c.globalAlpha = 0.5; c.lineWidth = 1; for (let x = 60; x <= 540; x += 12) { const y = yAt(x); c.beginPath(); c.moveTo(x, y + 8); c.lineTo(x - 14, y + 40 + r() * 50); c.stroke(); } pen(c, 1, 2.2); }
  },
  waves(c, r) { pen(c, 1, 2); for (let l = 0; l < 34; l++) { const y0 = 430 + l * 21, ph = r() * 9, am = 6 + 20 * Math.sin((l / 34) * Math.PI); c.beginPath(); for (let x = 60; x <= 540; x += 4) { const y = y0 + Math.sin(x * 0.03 + ph + l * 0.35) * am + Math.sin(x * 0.011 + l) * am * 0.6; x === 60 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } },
  orbits(c, r) { pen(c, 1, 1.8); for (let i = 0; i < 9; i++) { c.save(); c.translate(CX, 760); c.rotate(-0.5 + i * 0.13 + r() * 0.05); c.globalAlpha = 0.45 + i * 0.06; const rx = 50 + i * 24, ry = 130 + i * 30; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.stroke(); const a = r() * 7; c.globalAlpha = 1; c.beginPath(); c.arc(Math.cos(a) * rx, Math.sin(a) * ry, 5, 0, 7); c.fill(); c.restore(); } c.beginPath(); c.arc(CX, 760, 16, 0, 7); c.fill(); },
  circuit(c, r) { pen(c, 1, 2); const g = 24, cx = 300, cy = 770; c.strokeRect(cx - 72, cy - 72, 144, 144); c.globalAlpha = 0.5; c.strokeRect(cx - 52, cy - 52, 104, 104); c.globalAlpha = 1;
    for (let i = 0; i < 44; i++) { const side = i % 4, o = -60 + Math.floor(r() * 6) * g; let x = side === 0 ? cx - 72 : side === 1 ? cx + 72 : cx + o, y = side < 2 ? cy + o : side === 2 ? cy - 72 : cy + 72, dx = side === 0 ? -1 : side === 1 ? 1 : 0, dy = side === 2 ? -1 : side === 3 ? 1 : 0; c.beginPath(); c.moveTo(x, y);
      for (let s = 0; s < 3 + r() * 5; s++) { const n = (1 + Math.floor(r() * 4)) * g; x += dx * n; y += dy * n; x = clamp(x, 70, 530); y = clamp(y, 440, 1130); c.lineTo(x, y); if (r() > 0.45) { const t = dx; dx = dy !== 0 ? (r() > 0.5 ? 1 : -1) : 0; dy = t !== 0 ? (r() > 0.5 ? 1 : -1) : 0; if (!dx && !dy) dx = 1; } } c.stroke(); c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); } },
  sun(c, r) { pen(c, 1, 2.2); c.beginPath(); c.arc(CX, 760, 92, 0, 7); c.stroke(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, l = 130 + (i % 2) * 60 + r() * 30; c.beginPath(); c.moveTo(CX + Math.cos(a) * 112, 760 + Math.sin(a) * 112); c.lineTo(CX + Math.cos(a) * l * 1.5, 760 + Math.sin(a) * l * 1.5); c.stroke(); } },
  flower(c, r) { pen(c, 1, 1.8); const k = 3 + Math.floor(r() * 5); for (let ring = 0; ring < 5; ring++) { c.globalAlpha = 1 - ring * 0.14; c.beginPath(); for (let t = 0; t <= Math.PI * 2 + 0.02; t += 0.012) { const rad = (210 - ring * 34) * Math.abs(Math.cos(k * t * 0.5 + ring * 0.2)) + 14; const x = CX + Math.cos(t) * rad, y = 770 + Math.sin(t) * rad; t === 0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } },
  words(c, r, words, raw) { pen(c, 1, 2); const text = (raw.match(/["“']([^"”']+)["”']/) || raw.match(/(?:name|word|text|says?)\s*:?\s*(.+)$/i) || [0, raw])[1].trim().slice(0, 22); c.save(); c.translate(CX, 780); c.rotate(-Math.PI / 2); let size = 150; c.font = `300 ${size}px "Space Grotesk Variable", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; while (c.measureText(text).width > 660 && size > 40) { size -= 6; c.font = `300 ${size}px "Space Grotesk Variable", sans-serif`; } c.letterSpacing = '-4px'; c.fillText(text, 0, 0); c.restore(); },
  field(c, r) { pen(c, 1, 1.6); const f = [r() * 9, r() * 9, r() * 9, 0.004 + r() * 0.006]; for (let i = 0; i < 150; i++) { let x = 60 + r() * 480, y = 430 + r() * 700; c.globalAlpha = 0.4 + r() * 0.6; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 46; s++) { const a = Math.sin(x * f[3] + f[0]) * 2.2 + Math.cos(y * f[3] * 1.4 + f[1]) * 2.2 + Math.sin((x + y) * 0.003 + f[2]); x += Math.cos(a) * 6; y += Math.sin(a) * 6; if (x < 56 || x > 544 || y < 420 || y > 1140) break; c.lineTo(x, y); } c.stroke(); } },
};
const READS = [[/mountain|hill|peak|ridge|alps|moon/, 'mountains'], [/wave|sea|ocean|water|surf/, 'waves'], [/orbit|planet|space|galaxy|ring/, 'orbits'], [/circuit|chip|tech|board|grid|kernel/, 'circuit'], [/sun|ray|shine/, 'sun'], [/flower|plant|petal|bloom|rose/, 'flower'], [/["“']|name|word|text|says?\b/, 'words']];

const MARKUP = `
  <header class="sec-head keyed"><h2>${HEAD}</h2><div class="layouts" data-layouts="laser"></div><p class="body">${BODY}</p></header>
  <div class="laser-lay" data-step="tool">
    <div class="laser-gate" role="group" aria-label="how to make it">
      ${WAYS.map(([m, n, t]) => `<button type="button" class="media laser-door" data-m="${m}"><span class="laser-mini"><canvas width="160" height="364" aria-hidden="true"></canvas></span><b>${n}</b><span>${t}</span></button>`).join('')}
    </div>
    <div class="media laser-stage"><div class="laser-ph"><canvas class="laser-cv" role="img" aria-label="The back of the Violet phone, with your drawing on it."></canvas></div></div>
    <button type="button" class="paddle back laser-return" aria-label="back to the four ways"></button>
    <div class="laser-panel">
      <div class="laser-ctl">
        <div class="laser-slot">
          <div class="laser-pane" data-pane="choose"><div class="laser-tiles" role="group" aria-label="drawings">${BACKS.map((b, i) => `<button type="button" class="laser-tile" data-i="${i}" aria-pressed="false" aria-label="${b.name}" title="${b.name}"><canvas width="80" height="182" aria-hidden="true"></canvas></button>`).join('')}</div></div>
          <div class="laser-pane" data-pane="draw"><p class="laser-line">draw on the phone</p><button type="button" class="key small quiet" data-clear>start again</button></div>
          <div class="laser-pane" data-pane="say"><div class="laser-ask"><input class="laser-field" type="text" placeholder="${IDEAS[0]}" aria-label="say what you want on it" spellcheck="false" autocomplete="off" enterkeyhint="go"><button type="button" class="key small" data-make>make it</button></div></div>
          <div class="laser-pane" data-pane="picture"><label class="key small quiet laser-file"><input type="file" accept="image/*">choose a picture</label><p class="laser-line">it stays in your browser</p></div>
        </div>
        <div class="laser-ways" role="tablist" aria-label="how to make it"><i aria-hidden="true"></i>${WAYS.map(([m, n], i) => `<button type="button" role="tab" data-m="${m}" aria-selected="${i === 0}">${n}</button>`).join('')}</div>
      </div>
      <div class="laser-act"><p class="laser-note" role="status"></p><button type="button" class="key big" data-use>${KEEP}</button></div>
    </div>
  </div>`;

export default {
  id: 'laser',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    el.innerHTML = MARKUP;
    const lay = $('.laser-lay', el), stage = $('.laser-stage', el), ph = $('.laser-ph', el), cv = $('.laser-cv', el), ways = $('.laser-ways', el), tabs = $$('button', ways), panes = $$('.laser-pane', el);
    const note = $('.laser-note', el), useKey = $('[data-use]', el), field = $('.laser-field', el), strip = $('.laser-tiles', el), tiles = $$('.laser-tile', el), mq = matchMedia('(max-width: 900px)');

    // ── The drawing. `base` is a drawing as it will look (a ready one, or one kept earlier); `ink` is what is drawn
    //    over it by hand, from words or from a picture. `shown` is the back as it is; `was` the back before a whole
    //    drawing came; `out` what the handset shows (the one going into the other).
    const [base, bx] = mk(), [ink, ix] = mk(), [shown, sx] = mk(), [was, wx] = mk(), [out, ox] = mk();
    let variant = 'a', mode = 'choose', dirty = true, backDirty = true, fade = null, sway = null, snap = true, chosen = -1, stroke = null;
    const now = () => performance.now() / 1000;
    const marks = (c) => { c.globalAlpha = 1; c.drawImage(base, 0, 0); c.globalAlpha = BURN; c.drawImage(ink, 0, 0); c.globalAlpha = 1; };
    function compose(t) {
      dirty = false; plain(sx); sx.fillStyle = PLATE; sx.fillRect(0, 0, TW, TH); marks(sx); wordmark(sx);
      plain(ox);
      if (fade) { const u = (t - fade.t0) / FADE; ox.drawImage(was, 0, 0); ox.globalAlpha = ease(u); ox.drawImage(shown, 0, 0); ox.globalAlpha = 1; if (u >= 1) fade = null; else dirty = true; }
      else ox.drawImage(shown, 0, 0);
      backDirty = true;
    }
    // what the back shows now is kept, and what comes is let in softly
    const soft = (turn) => { dirty = true; if (still) return; plain(wx); wx.drawImage(out, 0, 0); fade = { t0: now() }; if (turn) sway = { t0: now() }; };
    const say = (text) => { note.textContent = text; useKey.textContent = text || KEEP; useKey.classList.toggle('laser-kept', text === KEPT); };
    const pressed = () => tiles.forEach((b, i) => b.setAttribute('aria-pressed', i === chosen));
    const wipe = () => { ix.clearRect(0, 0, TW, TH); bx.clearRect(0, 0, TW, TH); chosen = -1; };
    // a whole drawing set at once
    function whole(make, turn = true) { if (dirty) compose(now()); make(); for (const c of [bx, ix]) plain(c); soft(turn); pressed(); say(''); }
    const choose = (i) => whole(() => { wipe(); bx.save(); BACKS[i].draw(bx); bx.restore(); chosen = i; });

    // ── the action: the drawing is kept for the order
    useKey.addEventListener('click', () => {
      const [c, x] = mk(); marks(x);
      try { localStorage.setItem('violet-back', c.toDataURL('image/png')); say(KEPT); } catch { say(LARGE); return; }
      try { const i = ctx.phone.addDesign(c); ctx.phone.setDesign(i, { user: true }); } catch { /* the handset of the story is not there */ }
    });
    $('[data-clear]', el).addEventListener('click', () => whole(wipe, false));

    // ── Draw, on the handset itself: a ray from the pointer through the view's camera onto the plane of the back,
    //    read as a place on the drawing. A finger beside the phone still moves the page.
    let G = null;   // the view's camera and the back's mesh, once the view is made
    function onBack(e) {
      if (!G) return null; const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return null;
      G.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); G.rc.setFromCamera(G.ndc, G.camera);
      const ray = G.ray.copy(G.rc.ray).applyMatrix4(G.inv.copy(G.back.matrixWorld).invert()); if (ray.direction.z < 1e-6) return null;
      const k = -ray.origin.z / ray.direction.z; if (k <= 0) return null;
      const x = ray.origin.x + k * ray.direction.x, y = ray.origin.y + k * ray.direction.y, ax = Math.abs(x), ay = Math.abs(y), hw = FW / 2, hh = FH / 2, rr = PR - PB;
      if (ax > hw || ay > hh || (ax > hw - rr && ay > hh - rr && Math.hypot(ax - hw + rr, ay - hh + rr) > rr)) return null;
      return [((hw - x) / FW) * TW, ((hh - y) / FH) * TH];
    }
    const dab = (p) => { ix.fillStyle = INK; ix.beginPath(); ix.arc(p[0], p[1], BRUSH / 2, 0, 7); ix.fill(); };
    cv.addEventListener('pointerdown', (e) => {
      if (mode !== 'draw' || e.button > 0) return; const p = onBack(e); if (!p) return; e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ }
      if (chosen >= 0) whole(wipe, false); else { if (fade) { fade = null; compose(now()); } say(''); }   // a ready drawing makes way for your own
      stroke = { last: p }; dab(p); dirty = true;
    });
    cv.addEventListener('pointermove', (e) => {
      if (!stroke) return; const many = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of many.length ? many : [e]) { const p = onBack(ev); if (!p) { stroke.last = null; continue; } if (!stroke.last) { stroke.last = p; dab(p); continue; }
        if (Math.hypot(p[0] - stroke.last[0], p[1] - stroke.last[1]) < 1.6) continue; seg(ix, stroke.last, p, BRUSH, INK); stroke.last = p; }
      dirty = true;
    });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { stroke = null; });

    // ── Say it: one field. Its ideas pass as its placeholder while it is empty.
    let tries = 0, idea = 0;
    function ask(raw) { const words = raw.toLowerCase().trim(); if (!words) return; const kind = (READS.find(([re]) => re.test(words)) || [0, 'field'])[1], r = rand(hash(words) + tries++);
      whole(() => { wipe(); ix.save(); DRAW[kind](ix, r, words, raw.trim()); ix.restore(); }); }
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ask(field.value || field.placeholder); } });
    $('[data-make]', el).addEventListener('click', () => ask(field.value || field.placeholder));
    if (!still) setInterval(() => { if (mode !== 'say' || field.value || document.hidden) return; idea = (idea + 1) % IDEAS.length; field.placeholder = IDEAS[idea]; }, 3200);

    // ── A picture, turned into dots that grow with the light. It is read here and goes nowhere.
    function take(file) { if (!file || !file.type.startsWith('image/')) return; const pic = new Image(); pic.onload = () => {
      whole(() => {
        const bw = 480, bh = bw * (pic.height / pic.width), [, tc] = mk(); tc.fillStyle = '#000'; tc.fillRect(0, 0, TW, TH); tc.drawImage(pic, CX - bw / 2, 770 - bh / 2, bw, bh);
        const d = tc.getImageData(0, 0, TW, TH).data, lum = (x, y) => { const i = ((y | 0) * TW + (x | 0)) * 4; return (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; };
        const x0 = Math.max(40, CX - bw / 2), x1 = Math.min(TW - 40, CX + bw / 2), y0 = Math.max(150, 770 - bh / 2), y1 = Math.min(1160, 770 + bh / 2), p = 7;
        wipe(); ix.fillStyle = INK; ix.globalAlpha = 1;
        for (let y = y0; y < y1; y += p) for (let x = x0 + ((Math.round((y - y0) / p) % 2) * p) / 2; x < x1; x += p) { const rr = p * 0.62 * Math.pow(lum(x, y), 0.9); if (rr > 0.45) { ix.beginPath(); ix.arc(x, y, rr, 0, 7); ix.fill(); } }
      }); URL.revokeObjectURL(pic.src); }; pic.src = URL.createObjectURL(file); }
    $('.laser-file input', el).addEventListener('change', (e) => { take(e.target.files[0]); e.target.value = ''; });
    for (const ev of ['dragenter', 'dragover', 'drop']) stage.addEventListener(ev, (e) => { if (mode !== 'picture') return; e.preventDefault(); if (ev === 'drop') take(e.dataTransfer.files[0]); });

    // ── The ready drawings as one row of small tiles, moved sideways. Each is drawn once, one a frame.
    const small = (to, draw) => { const [t, tc] = mk(), c = to.getContext('2d'); tc.fillStyle = PLATE; tc.fillRect(0, 0, TW, TH); tc.save(); draw(tc); tc.restore(); plain(tc); wordmark(tc); lenses(tc, 1.5); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, to.width, to.height); to.parentNode.classList.add('laser-drawn'); };
    document.fonts.ready.then(() => { let i = 0; const stop = frame(() => { small($('canvas', tiles[i]), (c) => BACKS[i].draw(c)); if (++i >= BACKS.length) stop(); }); });
    { let d = null;   // the row is moved by the wheel or the finger as it is, by dragging with the mouse, by the arrow keys
      strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button > 0) return; d = { x: e.clientX, s: strip.scrollLeft, moved: false }; });
      addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) < 6) return; d.moved = true; strip.scrollLeft = d.s - dx; });
      addEventListener('pointerup', () => { if (!d) return; if (d.moved) { strip.dataset.moved = '1'; setTimeout(() => { delete strip.dataset.moved; }, 0); } d = null; });
      strip.addEventListener('click', (e) => { const b = e.target.closest('.laser-tile'); if (b && !strip.dataset.moved) choose(+b.dataset.i); }); }

    // ── d: the four ways as four tall cards, each with a small back that shows what the way gives
    const halftone = DESIGNS.find((x) => x.id === 'halftone') || DESIGNS[0];
    const MINI = { choose: (c) => BACKS[0].draw(c), say: (c) => DRAW.mountains(c, rand(11), 'mountains moon'), picture: (c) => halftone.draw(c),
      draw: (c) => { pen(c, 1, 9); c.beginPath(); c.moveTo(150, 980); c.bezierCurveTo(60, 620, 330, 560, 300, 760); c.bezierCurveTo(270, 960, 560, 900, 470, 520); c.stroke(); } };
    document.fonts.ready.then(() => $$('.laser-door', el).forEach((b) => small($('canvas', b), MINI[b.dataset.m])));

    // ── The ways. Only the slot changes: the pane that is on is shown, the others are let go.
    function setMode(m, focus) {
      mode = m; const i = WAYS.findIndex(([k]) => k === m); ways.style.setProperty('--i', i); tabs.forEach((x, k) => x.setAttribute('aria-selected', k === i));
      panes.forEach((p) => { const on = p.dataset.pane === m; p.toggleAttribute('data-on', on); p.inert = !on; });
      ph.toggleAttribute('data-draw', m === 'draw'); stroke = null;
      if (focus && m === 'say' && !mq.matches) field.focus({ preventScroll: true });
    }
    ways.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.m !== mode) setMode(b.dataset.m, true); });
    const step = (s) => { lay.dataset.step = s; snap = true; };
    $('.laser-gate', el).addEventListener('click', (e) => { const b = e.target.closest('.laser-door'); if (!b) return; setMode(b.dataset.m, false); step('tool'); if (mq.matches) stage.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); });
    $('.laser-return', el).addEventListener('click', () => step('gate'));

    // ── The handset in calm light, its back to the viewer. Its view is a box in the phone's own proportions: the
    //    camera always shows the same height of the scene, so the phone is as tall as its box says, at every width.
    let yaw = 0, roll = 0;
    ctx.views.add(cv, (view, T) => ({ scene: new T.THREE.Scene(), camera: T.cam(FOV, 0, 0, 60), tick() {}, lazy() {
      const THREE = T.THREE, scene = T.lit(), [key, rim, sky] = scene.children, hs = T.handset(0), tan = Math.tan((FOV * Math.PI) / 360), camera = T.cam(FOV, 0, 0, 60);
      scene.environmentIntensity = 0.3; key.color.set(0xffffff); key.intensity = 1.7; key.position.set(-10, 9, 26); rim.intensity = 0.5; sky.intensity = 0.9;
      const m = hs.P.parts.back.material; m.roughness = 0.66; m.clearcoat = 0.16; m.clearcoatRoughness = 0.6; m.envMapIntensity = 0.7; m.needsUpdate = true;
      hs.show(Object.assign(new Image(), { src: '/screens/home-dark.png' })); scene.add(hs.group); hs.setBack(out);
      G = { camera, back: hs.P.parts.back, rc: new THREE.Raycaster(), ndc: new THREE.Vector2(), inv: new THREE.Matrix4(), ray: new THREE.Ray() };
      return { scene, camera, tick(t, dt) {
        const lying = variant === 'c', z = (PH * (lying ? 1.2 : 1.07)) / (2 * tan), e = snap || still ? 1 : 1 - Math.exp(-dt / 0.3); snap = false;
        camera.position.set(0, 0, z); camera.lookAt(0, 0, 0);
        yaw += ((lying ? -0.3 : 0) - yaw) * e; roll += ((lying ? -0.1 : 0) - roll) * e;
        // as a whole drawing comes, the handset turns a little, once, and back: the light goes over the marks
        let sw = 0; if (sway) { const u = (now() - sway.t0) / SWAY.T; if (u >= 1) sway = null; else sw = SWAY.a * Math.sin(Math.PI * u) ** 2; }
        hs.group.rotation.set(0, Math.PI + yaw + sw, roll); hs.group.updateMatrixWorld(); camera.updateMatrixWorld();
        if (backDirty) { backDirty = false; hs.setBack(out); } hs.paint();
      } };
    } }));

    frame(() => { if (dirty) compose(now()); });
    ctx.onLayout((v) => { variant = v; step(v === 'd' ? 'gate' : 'tool'); });
    setMode('choose', false);
    // begin with what was kept last time, or with the first of the drawings. It is simply there.
    document.fonts.ready.then(() => {
      const first = () => { bx.save(); BACKS[0].draw(bx); bx.restore(); plain(bx); chosen = 0; pressed(); dirty = true; };
      let kept = null; try { kept = localStorage.getItem('violet-back'); } catch { /* nothing kept */ }
      if (kept) { const im = new Image(); im.onload = () => { bx.drawImage(im, 0, 0, TW, TH); dirty = true; }; im.onerror = first; im.src = kept; } else first();
    });
  },
};
