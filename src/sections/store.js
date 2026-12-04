// "Create and share apps.": one pinned view that the scroll runs through. The scroll is the whole control.
//   beat 1  you say it                 the sentence (its end can be typed over) and the agent: an orb of small dots
//   beat 2  your agent writes, builds  the orb combs itself into lines, the lines are written out as code, the code folds
//   beat 3  it is on your phone        the dots have become the 16 × 16 dot places of the app's own tile
//   beat 4  you share it               the tile goes into the store's list, in the accent, its count running
// Three layouts:  a  one centred column   b  thirds, the orb whole at the golden section   c  the real handset instead
// of the orb, with the film of the system on it set from the scroll.
// Every dot has a home on the sphere, a place in a line of code and a home in the tile; where it is, how large and how
// clear are pure functions of the scroll (so it runs both ways), eased per dot with a small spread.
import './store.css';
import { MAKE } from '../content.js';
import { $, $$, clamp, smooth, lerp, still, css, frame, seen, fit, progress, dotPicture, dotFrames } from '../kit.js';
import { W as PW, H as PH, D as PD } from '../model.js';

const TAU = Math.PI * 2, STEPS = MAKE.steps, PIC = dotFrames('build'), CELLS = PIC.grid * PIC.grid;
// ── the scroll: where each thing happens, as parts of the whole way through the section
const RING = [0.12, 0.23], WRITE = [0.25, 0.39], FOLD = [0.41, 0.53], PICK = [0.54, 0.605], SETTLED = 0.62, LIST = [0.765, 0.875];
const STEP_AT = [0, RING[0], WRITE[0], FOLD[0], PICK[0], 0.79];          // where each step of MAKE.steps begins
const FILM_END = 19;                                                     // the second of the film at which the tile stands on Home
const CLOCK = [[0, 0], [0.06, 0], ...[1, 2, 3, 4].map((i) => [STEP_AT[i], STEPS[i].at]), [SETTLED, MAKE.seconds], [LIST[0], FILM_END], [1, FILM_END]];
const ph = (p, [a, b]) => clamp((p - a) / (b - a));
const along = (p) => { let k = 0; while (k < CLOCK.length - 2 && p > CLOCK[k + 1][0]) k++; const a = CLOCK[k], b = CLOCK[k + 1]; return lerp(a[1], b[1], clamp((p - a[0]) / (b[0] - a[0]))); };

// a name for the app out of what was asked for: "a simple habit tracker for my dog" → Habit Tracker
const nameOf = (t) => { let w = t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean); const cut = w.findIndex((x, i) => i > 0 && ['i', 'that', 'to', 'for', 'with', 'which', 'so', 'where', 'when', 'and'].includes(x)); if (cut > 0) w = w.slice(0, cut);
  w = w.filter((x) => !['a', 'an', 'the', 'some', 'my', 'me', 'simple', 'small', 'little', 'quick', 'nice', 'app', 'game', 'please'].includes(x)).slice(0, 3); return w.length ? w.map((x) => x[0].toUpperCase() + x.slice(1)).join(' ') : 'Your App'; };

// ── the code the agent writes, set in dots: a 3 × 5 letter (a sixth row for what hangs under the line), one figure
//    per row, the left dot worth 4, the middle 2, the right 1
const GLYPH = { a: '06357', b: '46556', c: '03443', d: '13553', e: '03563', f: '12722', g: '035712', h: '46555', i: '20222', j: '101152', k: '45665', l: '62227', m: '07755', n: '06555', o: '02552', p: '065564', q: '035531', r: '03444', s: '03416', t: '27223', u: '05553', v: '05552', w: '05575', x: '05225', y: '055312', z: '07367',
  0: '75557', 1: '26222', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71244', 8: '75757', 9: '75716',
  '#': '57575', '.': '00002', ',': '000024', ':': '02020', '(': '12221', ')': '42224', '=': '07070', '+': '02720', '-': '00700', _: '00007', "'": '22000', '"': '55000', '/': '11244', '*': '05250', '!': '22202', '?': '61202' };
const code = (say) => [say.toLowerCase().split(/\s+/).reduce((ln, w) => (ln.length + w.length < 30 ? `${ln} ${w}` : ln), '#'), 'state = start()', '', 'def tap(at):', '    state.change(at)', '    draw()', '', 'def draw():', '    screen.clear()', '    for part in state:', '        screen.dot(part)', '', 'def hold(at):', '    state.undo()', '', 'run(tap, draw, hold)'];
// the dot places of those lines, in the order they are written: { x, y } in dots, and the size of the whole
function written(lines) {
  const x = [], y = []; let cols = 1;
  lines.forEach((ln, l) => { for (let j = 0; j < ln.length; j++) { const g = GLYPH[ln[j]]; if (!g) continue; cols = Math.max(cols, j + 1); for (let r = 0; r < g.length; r++) for (let b = 0; b < 3; b++) if (+g[r] & (4 >> b)) { x.push(j * 4 + b); y.push(l * 8 + r); } } });
  return { x, y, n: x.length, w: cols * 4 - 1, h: lines.length * 8 - 2 };
}

// ── the dots. N of them; for each: its home on the sphere, the ring it combs into, its place in the code, its cell in the tile
function makeDots(N) {
  const f = () => new Float32Array(N), Y0 = f(), P0 = f(), YR = f(), P1 = f(), SH = f(), Q = f(), E = f(), E2 = f(), LX = f(), LY = f(), GX = f(), GY = f(), ROW = f();
  const CELL = new Uint16Array(N), RK = new Uint32Array(N), CE = new Float32Array(CELLS), sort = new Uint32Array(N), key = new Float64Array(N);
  const K = 32, GA = Math.PI * (3 - Math.sqrt(5)), rings = Array.from({ length: K }, () => []);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // an even sphere (the sunflower's order), and the parallel each dot belongs to
  for (let i = 0; i < N; i++) { Y0[i] = 1 - (2 * (i + 0.5)) / N; P0[i] = (i * GA) % TAU; E[i] = rnd(); E2[i] = rnd(); rings[Math.min(K - 1, Math.floor((Math.PI / 2 - Math.asin(Y0[i])) / (Math.PI / K)))].push(i); }
  for (let c = 0; c < CELLS; c++) { const h = (PIC.grid - 1) / 2; CE[c] = clamp(1 - Math.hypot((c % PIC.grid) - h, Math.floor(c / PIC.grid) - h) / (h * 1.42) + (rnd() - 0.5) * 0.12); }
  // on its parallel the dots stand evenly, in the order they had; the rings turn against each other as the scroll goes on
  let g = 0; rings.forEach((list, k) => { list.sort((a, b) => P0[a] - P0[b]); const th = Math.PI / 2 - ((k + 0.5) * Math.PI) / K, n = list.length, sh = (k % 2 ? 1 : -1) * (0.45 + 0.55 * rnd());
    list.forEach((i, r) => { YR[i] = Math.sin(th); P1[i] = (TAU * (r + 0.5)) / n; SH[i] = sh; RK[i] = g; Q[i] = g / N; g++; }); });
  const D = { N, Y0, P0, YR, P1, SH, Q, E, E2, LX, LY, GX, GY, ROW, CELL, CE, left: 0, h: 126, w: 96,
    // the code: the dots, top of the sphere first, take the dot places of the lines in the order they are written;
    // then the lines fold into the tile: sixteen rows of sixteen cells, each cell the same number of dots, nothing crossing
    write(lines) {
      const W = written(lines), per = N / PIC.grid, cell = per / PIC.grid; D.left = -W.w / 2 - 2.5; D.h = W.h; D.w = W.w;
      for (let i = 0; i < N; i++) { const j = Math.min(W.n - 1, Math.floor((RK[i] * W.n) / N)); LX[i] = W.x[j] - W.w / 2; LY[i] = W.y[j] - W.h / 2; sort[i] = i; key[i] = W.y[j] * 4096 + W.x[j] + i / N; }
      sort.sort((a, b) => key[a] - key[b]);
      for (let r = 0; r < PIC.grid; r++) { const row = sort.subarray(r * per, (r + 1) * per); for (let n = 0; n < per; n++) key[row[n]] = LX[row[n]] * 4096 + LY[row[n]] + row[n] / N; row.sort((a, b) => key[a] - key[b]);
        for (let n = 0; n < per; n++) { const i = row[n], c = Math.floor(n / cell); GX[i] = c - (PIC.grid - 1) / 2; GY[i] = r - (PIC.grid - 1) / 2; ROW[i] = r / (PIC.grid - 1); CELL[i] = r * PIC.grid + c; } }
    } };
  return D;
}

// ── the painter: every dot of a frame in one call (round points); a plain 2D canvas where there is no WebGL
const VS = 'attribute vec4 a; attribute float k; uniform vec2 res; uniform float dpr; varying float vA; varying float vS; varying float vK; void main() { gl_Position = vec4(a.x / res.x * 2.0 - 1.0, 1.0 - a.y / res.y * 2.0, 0.0, 1.0); float s = a.z * dpr; vS = max(s, 1.0); vA = a.w * min(1.0, s * s); vK = k; gl_PointSize = vS + 1.5; }';
const FS = 'precision mediump float; uniform vec3 ink; uniform vec3 hot; varying float vA; varying float vS; varying float vK; void main() { float d = length(gl_PointCoord - 0.5) * (vS + 1.5); float m = clamp(vS * 0.5 - d + 0.5, 0.0, 1.0); gl_FragColor = vec4(mix(ink, hot, vK), 1.0) * (m * vA); }';
function painter(cv) {
  const gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
  if (!gl) { const c = cv.getContext('2d');
    return { draw(buf, n, w, h, d, ink, hot) { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); let la = -1, lk = -1; const col = (v) => `rgb(${v.map((x) => Math.round(x * 255)).join(',')})`, cols = [col(ink), col(hot)];
      for (let i = 0, o = 0; i < n; i++, o += 5) { const s = buf[o + 2], a = Math.round(buf[o + 3] * 16) / 16, k = buf[o + 4] > 0.5 ? 1 : 0; if (a !== la) c.globalAlpha = la = a; if (k !== lk) c.fillStyle = cols[lk = k];
        if (s < 3.2) c.fillRect(buf[o] - s / 2, buf[o + 1] - s / 2, s, s); else { c.beginPath(); c.arc(buf[o], buf[o + 1], s / 2, 0, 7); c.fill(); } } } }; }
  let U = null;
  const setup = () => { const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const a = gl.getAttribLocation(pr, 'a'), k = gl.getAttribLocation(pr, 'k'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 1, gl.FLOAT, false, 20, 16);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); U = Object.fromEntries(['res', 'dpr', 'ink', 'hot'].map((n) => [n, gl.getUniformLocation(pr, n)])); };
  setup(); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); U = null; }); cv.addEventListener('webglcontextrestored', setup);
  return { draw(buf, n, w, h, d, ink, hot) { if (!U) return; gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT); if (!n) return; gl.uniform2f(U.res, w / d, h / d); gl.uniform1f(U.dpr, d); gl.uniform3fv(U.ink, ink); gl.uniform3fv(U.hot, hot);
    gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, n * 5), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, n); } };
}
// a colour of the page as three numbers
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const rgb = (v) => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = v; probe.fillRect(0, 0, 1, 1); const d = probe.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255]; };

export default {
  id: 'store', layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    el.classList.add('tall');
    let say = MAKE.say, name = nameOf(say), stop = null, undo = [];
    // kept from one layout to the next: the dots and their canvas, the handset and its canvas
    let dotsCv = null, paint = null, D = null, buf = null, phoneCv = null, phoneView = null, ink = null, hot = null;
    let looks = 0; ctx.onLook(() => { ink = null; looks++; });

    function build(v) {
      const orb = v !== 'c';
      el.innerHTML = `<header class="sec-head keyed store-head"><h2 class="store-h">${MAKE.head}</h2><div class="layouts" data-layouts="store"></div><p class="body">${MAKE.body}</p></header>
      <div class="store-run"><div class="view store-view">
        ${orb ? '<div class="store-tile" aria-hidden="true"></div>' : ''}
        <div class="store-col">
          <div class="store-say">
            <p class="store-line"><span class="store-q"><span class="store-oq">“</span>Make me </span><span class="store-tail"><span class="store-typed"><span class="store-mirror" aria-hidden="true"></span><input class="store-input" type="text" maxlength="34" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="done" aria-label="What your agent should make" placeholder="${MAKE.say}"></span>”</span></p>
            <div class="picks store-picks">${MAKE.picks.map((t) => `<button type="button" data-say="${t}">${t}</button>`).join('')}</div>
          </div>
          <div class="store-follow">${orb
            ? `<div class="store-read"><p class="print store-clock"><b>00.0</b> s</p><ol class="store-now">${STEPS.map((s) => `<li><b>${s.name}</b><span>${s.text}</span></li>`).join('')}</ol></div>`
            : `<ol class="steps store-steps">${STEPS.map((s) => `<li><b>${s.name}</b><span>${s.text}</span></li>`).join('')}</ol><p class="print store-clock"><b>00.0</b> s<span class="store-small"> · ${MAKE.small}</span></p>`}</div>
        </div>
        <div class="store-spot"></div>
        ${orb ? `<div class="store-app" aria-hidden="true"><b class="store-name"></b><span class="print">made in ${MAKE.seconds} s · ${MAKE.small}</span></div>` : ''}
        <div class="store-list"><p class="print"><span>in the Violet store</span><span>have it</span></p><ol>
          <li class="store-mine">${orb ? '<i class="store-slot"></i>' : '<canvas class="store-pic" aria-hidden="true"></canvas>'}<b></b><span>by you</span><em>1</em></li>
          ${MAKE.store.map(([icon, nm, by, n]) => `<li><canvas data-dots="${icon}" data-ink="--ink" aria-hidden="true"></canvas><b>${nm}</b><span>by ${by}</span><em>${n.toLocaleString('en-US')}</em></li>`).join('')}</ol></div>
        <div class="layouts store-keys" data-layouts="store"></div>
      </div></div>`;
      const run = $('.store-run', el), view = $('.store-view', el), col = $('.store-col', el), sayEl = $('.store-say', el), line = $('.store-line', el), q = $('.store-q', el), oq = $('.store-oq', el), mirror = $('.store-mirror', el), input = $('.store-input', el), picks = $('.store-picks', el),
        follow = $('.store-follow', el), spot = $('.store-spot', el), clock = $('.store-clock b', el), now = $$('.store-now li', el), rows = $$('.store-steps li', el), small = $('.store-small', el), tile = $('.store-tile', el), app = $('.store-app', el), appName = $('.store-name', el),
        list = $('.store-list', el), pic = $('.store-pic', el), mine = $('.store-mine', el), mineName = $('b', mine), count = $('em', mine), slot = $('.store-slot', el);
      $$('canvas[data-dots]', list).forEach((cv) => dotPicture(cv, cv.dataset.dots, cv.dataset.ink));
      if (orb) { if (!dotsCv) { dotsCv = document.createElement('canvas'); dotsCv.className = 'store-dots'; dotsCv.setAttribute('aria-hidden', 'true'); paint = painter(dotsCv); } tile.after(dotsCv); }
      else { if (!phoneCv) { phoneCv = document.createElement('canvas'); phoneCv.className = 'store-phone'; phoneCv.setAttribute('aria-hidden', 'true'); } spot.append(phoneCv);
        if (!phoneView) { phoneView = ctx.views.add(phoneCv, 'make'); const tick0 = phoneView.tick, tan = Math.tan(Math.PI / 15), wide = PW * 0.95 + PD * 0.5;
          // the camera stays where the whole handset is in the picture, whatever the film is doing
          phoneView.tick = (t, dt) => { tick0(t, dt); const c = phoneView.camera; c.position.set(0, 0, Math.max((PH * 0.535) / tan, (wide * 0.56) / (tan * c.aspect))); c.lookAt(0, 0, 0); }; } }

      // ── what is measured: where the orb is and how large, where the tile stands, where the list and its first row are
      const G = { narrow: false, cx: 0, cy: 0, R: 1, g: 1, unit: 1, S0: 1, tx: 0, ty: 0, sx: 0, sy: 0, slot: 36, dP: 0, dL: 0, rise: 56, ver: 0 };
      const cache = new Map(), put = (node, k, val) => { let m = cache.get(node); if (!m) cache.set(node, (m = {})); if (m[k] !== val) { m[k] = val; node.style[k] = val; } };
      function fitLine() {
        line.style.fontSize = ''; q.style.marginLeft = ''; const base = parseFloat(getComputedStyle(line).fontSize), stacked = getComputedStyle(q).display === 'block', left = getComputedStyle(sayEl).textAlign !== 'center';
        const need = line.getBoundingClientRect().width, room = sayEl.clientWidth; if (need > room && room > 0) line.style.fontSize = `${Math.max(16, Math.floor((base * room * 2) / need) / 2)}px`;
        q.style.marginLeft = stacked && left && innerWidth > 820 ? `${-oq.getBoundingClientRect().width.toFixed(1)}px` : '';   // the opening mark hangs in the margin, so that the words stand on it
      }
      function measure() {
        const wide = innerWidth > 820; G.narrow = !wide; cache.delete(col); cache.delete(follow); cache.delete(list); col.style.transform = follow.style.transform = list.style.transform = '';
        fitLine();
        const vr = view.getBoundingClientRect(), rel = (n) => { const r = n.getBoundingClientRect(); return { x: r.left - vr.left, y: r.top - vr.top, w: r.width, h: r.height }; }, s = rel(spot);
        G.dP = wide && v !== 'a' ? picks.offsetHeight + parseFloat(getComputedStyle(sayEl).rowGap) : 0; G.rise = wide ? 56 : 28; G.dL = 0;
        let lx, ly, lw;
        if (orb) {
          G.R = Math.max(40, Math.min(wide ? s.w / 2 : vr.width * 0.4, (s.h / 2) * (v === 'a' && wide ? 0.95 : 1))); G.cx = s.x + s.w / 2; G.cy = s.y + s.h / 2; G.unit = clamp(Math.sqrt(G.R / 240), 0.78, 1.2);
          G.S0 = Math.round(G.R * 1.22); const gap = Math.round(G.S0 * 0.075), ah = app.offsetHeight; G.tx = G.cx; G.ty = G.cy - (ah + gap) / 2; tile.style.width = tile.style.height = `${G.S0}px`;
          G.ax = G.cx; G.ay = G.ty + G.S0 / 2 + gap;
          lw = Math.min(s.w, v === 'a' && wide ? 620 : 9999); list.style.width = `${lw}px`; lx = s.x + (s.w - lw) / 2; ly = s.y + (s.h - list.offsetHeight) / 2;
        } else if (wide) {
          lw = Math.min(col.clientWidth, Math.max($('.store-steps', el).offsetWidth, 500)); list.style.width = `${lw}px`; const f = rel(follow), lh = list.offsetHeight, gap = Math.round(clamp(vr.height * 0.05, 30, 56)); G.dL = (lh + gap) / 2; G.rise = 24 + G.dL;
          lx = f.x; ly = f.y + f.h - G.dP / 2 - G.dL + gap;
        } else { lw = s.w; list.style.width = `${lw}px`; lx = s.x; ly = s.y + (s.h - list.offsetHeight) / 2; }
        list.style.left = `${lx.toFixed(1)}px`; list.style.top = `${ly.toFixed(1)}px`;
        if (slot) { G.slot = slot.offsetWidth; G.sx = lx + slot.offsetLeft + G.slot / 2; G.sy = ly + slot.offsetTop + G.slot / 2; }
        G.ver++;
      }

      // ── the words: what is typed is the sentence, the app's name, the first line of the code and the words on the film
      function words(fromKey) {
        say = input.value.trim() || MAKE.say; name = nameOf(say); mirror.textContent = input.value || MAKE.say; mineName.textContent = name; if (appName) appName.textContent = name;
        $$('button', picks).forEach((b) => b.setAttribute('aria-pressed', b.dataset.say === say));
        if (D) D.write(code(say)); if (phoneView && !orb) { phoneView.play({ say: `Make me ${say}`, name }); phoneView.film.pause(); }
        if (fromKey) { energy = Math.min(1.5, energy + 0.5); measure(); }
      }
      let energy = 0;
      input.value = say;
      input.addEventListener('input', () => words(true));
      // a click on the words takes them all, so that the first key typed writes over them
      let fresh = false; input.addEventListener('focus', () => { fresh = true; input.select(); }); input.addEventListener('mouseup', (e) => { if (fresh) { fresh = false; e.preventDefault(); } }); input.addEventListener('blur', () => { fresh = false; });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
      picks.addEventListener('click', (e) => { const b = e.target.closest('[data-say]'); if (!b) return; input.value = b.dataset.say; words(true); });

      if (orb) { const N = innerWidth > 820 ? 6144 : 4096; if (!D || D.N !== N) { D = makeDots(N); buf = new Float32Array((N + CELLS) * 5); } }
      words(false); measure();
      const ro = new ResizeObserver(() => measure()); ro.observe(view); document.fonts.ready.then(() => { if (view.isConnected) measure(); });

      // ── the app's picture: the dots land on its full round frame (the orb, as a dot picture) and it rests there; from
      //    time to time it plays through, as the pictures on Home do
      const LAND = 41, FR = PIC.frames, lit = new Uint8Array(CELLS); let fr = LAND, frT = 0, frShown = -1;
      const light = () => { if (frShown === fr) return; frShown = fr; for (let r = 0; r < PIC.grid; r++) for (let c = 0; c < PIC.grid; c++) lit[r * PIC.grid + c] = FR[fr][r][c] === '#' ? 1 : 0; };
      // where the tile is and how large: on its own in beat 3, in the first row of the list in beat 4
      const T = { x: 0, y: 0, span: 1, side: 1, u: 0 };
      function tileAt(p, listShift) { const u = smooth(ph(p, LIST)); T.u = u; T.x = lerp(G.tx, G.sx, u); T.y = lerp(G.ty, G.sy + listShift, u); T.span = lerp(G.S0 * 0.7, G.slot, u); T.side = lerp(G.S0, G.slot * 1.5, u); return T; }

      // ── one frame of the dots, written into buf as x, y, size, clearness, how far into the accent; returns how many
      const TILT = 0.36, CT = Math.cos(TILT), ST = Math.sin(TILT), W2 = 0.16; let spin = 0;
      function compute(p, t, listShift) {
        const { N, Y0, P0, YR, P1, SH, Q, E, E2, LX, LY, GX, GY, ROW, CELL, CE } = D, { cx, cy, R, unit } = G; let n = 0;
        if (p < SETTLED) {
          const f1p = ph(p, RING), f2p = ph(p, WRITE), f3p = ph(p, FOLD), f4p = ph(p, PICK), out = 1 - smooth((p - 0.612) / 0.006);
          const move = still ? 0 : 1, turn = spin + p * 3, shear = clamp((p - RING[0]) / (WRITE[1] - RING[0])) * 3.4, breath = 1 + move * 0.012 * Math.sin(t * 0.7), amp = move * (0.008 + 0.04 * energy), wt = t * 1.5, sway = move * 0.14;
          const g = (R * 1.84) / D.h, lsz = Math.max(1.3, g * 0.72), left = cx + D.left * g, pitch = (G.S0 * 0.7) / PIC.grid, big = pitch * PIC.radius * 2, kx = (pitch * (PIC.grid - 1)) / (D.w || 1), ky = (pitch * (PIC.grid - 1)) / D.h;
          for (let i = 0; i < N; i++) {
            let X, Y, sz, al; const f2 = f2p <= 0 ? 0 : smooth((f2p - Q[i] * (1 - W2)) / W2);
            if (f2 < 1) {
              const f1 = f1p <= 0 ? 0 : f1p >= 1 ? 1 : smooth((f1p - E[i] * 0.5) / 0.5), y = Y0[i] + (YR[i] - Y0[i]) * f1, rad = Math.sqrt(Math.max(0, 1 - y * y));
              const a = P0[i] + (P1[i] - P0[i]) * f1 + turn + f1 * (SH[i] * shear + sway * Math.sin(t * 0.5 + YR[i] * 9)), s = breath + amp * Math.sin(Y0[i] * 6 + wt) * (1 - f1 * 0.6);
              const x = rad * Math.cos(a) * s, z = rad * Math.sin(a) * s, y1 = y * s, yy = y1 * CT - z * ST, zz = y1 * ST + z * CT, pe = 1 + 0.13 * zz, d0 = clamp(zz * 0.5 + 0.5), d = d0 * d0 * (3 - 2 * d0);
              X = cx + R * x * pe; Y = cy - R * yy * pe; sz = (0.75 + 1.45 * d) * unit; al = 0.13 + 0.87 * d;
              if (f2 > 0) { const a2 = smooth(f2 / 0.6), b2 = smooth((f2 - 0.32) / 0.68); Y += (cy + LY[i] * g - Y) * a2; X += (left - X) * a2; X += (cx + LX[i] * g - X) * b2; sz += (lsz - sz) * f2; al += (1 - al) * f2; }
            } else { X = cx + LX[i] * g; Y = cy + LY[i] * g; sz = lsz; al = 1; }
            if (f3p > 0) {
              // the code grows small, line after line, until it is as large as the tile's field of dots; then every line spreads into its row of cells
              const fa = smooth((f3p - (LY[i] / D.h + 0.5) * 0.12) / 0.42), fb = smooth((f3p - 0.5 - ROW[i] * 0.12 - E[i] * 0.08) / 0.3);
              X += (G.tx + LX[i] * kx - X) * fa; Y += (G.ty + LY[i] * ky - Y) * fa; sz += (lsz * 0.62 - sz) * fa;
              if (fb > 0) { X += (G.tx + GX[i] * pitch - X) * fb; Y += (G.ty + GY[i] * pitch - Y) * fb; sz += (big - sz) * fb * fb; }
              if (f4p > 0 && !lit[CELL[i]]) al *= 1 - smooth((f4p - CE[CELL[i]] * 0.55) / 0.45);
            }
            al *= out; if (al < 0.004) continue;
            const o = n * 5; buf[o] = X; buf[o + 1] = Y; buf[o + 2] = sz; buf[o + 3] = al; buf[o + 4] = 0; n++;
          }
        }
        if (p > PICK[1]) {
          const aP = smooth((p - PICK[1]) / 0.006), tl = tileAt(p, listShift), pitch = tl.span / PIC.grid, big = pitch * PIC.radius * 2, h = (PIC.grid - 1) / 2, k = smooth((tl.u - 0.35) / 0.5);
          for (let c = 0; c < CELLS; c++) if (lit[c]) { const o = n * 5; buf[o] = tl.x + ((c % PIC.grid) - h) * pitch; buf[o + 1] = tl.y + (Math.floor(c / PIC.grid) - h) * pitch; buf[o + 2] = big; buf[o + 3] = aP; buf[o + 4] = k; n++; }
        }
        return n;
      }

      // ── every frame: the scroll sets the words, the places and the dots
      const vis = seen(view, '0px'); let sig = '', landed = 0, shownN = -1, shownClock = '', stepOn = -1, pinned = null;
      stop = frame((t, dt) => {
        if (!vis() || !view.isConnected) return; const p = progress(run), wide = !G.narrow;
        // the picks go as the work begins; what stands under them moves up into their place
        const k1 = smooth((p - 0.085) / 0.04); put(picks, 'opacity', (1 - k1).toFixed(3)); put(picks, 'visibility', k1 > 0.995 ? 'hidden' : 'visible');
        const kL = smooth((p - 0.79) / 0.08), listShift = (1 - kL) * G.rise;
        if (wide && v !== 'a') { const colY = (G.dP / 2) * k1 - (v === 'c' ? G.dL * kL : 0); put(col, 'transform', `translate3d(0, ${colY.toFixed(1)}px, 0)`); put(follow, 'transform', `translate3d(0, ${(-G.dP * k1).toFixed(1)}px, 0)`); }
        // the seconds, and the step that is on
        const sec = Math.min(MAKE.seconds, along(p)).toFixed(1).padStart(4, '0'); if (sec !== shownClock) clock.textContent = shownClock = sec;
        let n = 0; while (n < STEPS.length - 1 && p >= STEP_AT[n + 1]) n++;
        if (orb) { const h = 0.007; now.forEach((li, j) => put(li, 'opacity', ((j ? smooth((p - STEP_AT[j]) / h) : 1) * (j < STEPS.length - 1 ? 1 - smooth((p - STEP_AT[j + 1] + h) / h) : 1)).toFixed(3))); }
        else if (n !== stepOn) { stepOn = n; rows.forEach((li, j) => { li.classList.toggle('done', j <= n); li.classList.toggle('on', j === n); }); }
        if (small) put(small, 'opacity', smooth((p - 0.585) / 0.03).toFixed(3));
        const pin = p > 0.004 && p < 0.999; if (pin !== pinned) view.classList.toggle('store-pinned', (pinned = pin));
        // the store: the list arrives, the new row's words as the tile lands in it; its count runs from 1
        put(list, 'opacity', kL.toFixed(3)); put(list, 'transform', `translate3d(0, ${listShift.toFixed(1)}px, 0)`);
        const kM = orb ? smooth((p - 0.858) / 0.022) : 1; for (const c of mine.children) if (c !== slot) put(c, 'opacity', kM.toFixed(3));
        if (p >= LIST[1] - 0.005 && !still) landed += dt; else if (p < LIST[1] - 0.02) landed = 0;
        const have = 1 + Math.floor(240 * (1 - Math.exp(-landed / 9))); if (have !== shownN) { shownN = have; count.textContent = have.toLocaleString('en-US'); }

        // the picture plays once the dots have landed, and holds the frame it is on while they are away
        if (p >= SETTLED && !still) { frT += dt; const nth = (fr - LAND + FR.length) % FR.length, hold = nth === 0 ? 3.2 : (1 / PIC.fps) * (1 + 2.2 * (nth / FR.length) ** 3); if (frT >= hold) { frT = 0; fr = (fr + 1) % FR.length; } } else frT = 0;
        light();
        if (!orb) {
          // the film on the handset, set from the scroll; on a phone the handset gives its place to the list
          const film = phoneView.film, at = along(p); if (film.readyState >= 1 && !film.seeking && Math.abs(film.currentTime - at) > 0.04) film.currentTime = at; if (!film.paused) film.pause();
          put(phoneCv, 'opacity', wide ? '1' : (1 - smooth((p - 0.765) / 0.05)).toFixed(3));
          // the new row's picture, in the accent, from the same frames
          const k = `${fr} ${looks}`; if (k !== sig && pic.clientWidth) { sig = k; const sz = Math.round(pic.clientWidth * Math.min(devicePixelRatio || 1, 2)), c = pic.getContext('2d'), q = sz / PIC.grid; if (pic.width !== sz) pic.width = pic.height = sz; c.clearRect(0, 0, sz, sz); c.fillStyle = css('--accent', el); c.beginPath();
            for (let n = 0; n < CELLS; n++) if (lit[n]) { const x = ((n % PIC.grid) + 0.5) * q, y = (Math.floor(n / PIC.grid) + 0.5) * q; c.moveTo(x + q * PIC.radius, y); c.arc(x, y, q * PIC.radius, 0, TAU); } c.fill(); }
          return;
        }
        // the tile's ground and the name under it
        const bg = smooth(ph(p, [PICK[0], PICK[1] - 0.01])), tl = tileAt(p, listShift), side = tl.side * (0.94 + 0.06 * bg);
        put(tile, 'opacity', (bg * (1 - smooth(tl.u / 0.34))).toFixed(3)); put(tile, 'transform', `translate3d(${(tl.x - side / 2).toFixed(2)}px, ${(tl.y - side / 2).toFixed(2)}px, 0) scale(${(side / G.S0).toFixed(4)})`);
        const kA = smooth((p - 0.58) / 0.035), kA2 = 1 - smooth((p - LIST[0]) / 0.03); put(app, 'opacity', (kA * kA2).toFixed(3)); put(app, 'transform', `translate3d(calc(${G.ax.toFixed(1)}px - 50%), ${(G.ay + (1 - kA) * 10).toFixed(1)}px, 0)`);
        if (!still) { spin += dt * (0.11 + 0.16 * ph(p, RING)); energy *= Math.exp(-dt * 2.4); }
        if (!ink) { ink = rgb(css('--ink', el)); hot = rgb(css('--accent', el)); sig = ''; }
        const { w, h, d, changed } = fit(dotsCv); if (!w || !h) return;
        const s = p >= SETTLED ? `${p.toFixed(4)} ${fr} ${G.ver} ${kL.toFixed(3)}` : ''; if (s && s === sig && !changed) return; sig = s;
        paint.draw(buf, compute(p, t, listShift), w, h, d, ink, hot);
      });
      undo = [() => ro.disconnect()];
    }

    ctx.onLayout((v) => { if (stop) stop(); undo.forEach((f) => f()); undo = []; build(v); });
  },
};
