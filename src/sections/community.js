// Community compute: one Mac runs the models, and the Violet phones of a group send their work to it.
// Four layouts. In every one the four groups (4, 8, 24, 60) are seen at once, and what travels is small and calm:
//   a  rings        a figure of discs: the Mac in the middle, a ring for each group round it
//   b  rows         a row for each group, its phones drawn small in line, every row ending in the Mac's plate
//   c  one drawing  the Mac and four arcs of phones lying round it, drawn in line in one wide plate
//   d  the sum      the four numbers in the phone system's own dots, then 1 and 0
import './community.css';
import { COMMONS } from '../content.js';
import DOTS from '../dots.json';
import { $, $$, clamp, smooth, lerp, still, css, frame, seen, fit } from '../kit.js';

const G = COMMONS.groups, N = G.map((g) => g.n), TAU = Math.PI * 2;
const SAY = `One Mac, and the phones that send their work to it: ${G.map((g) => `${g.name} ${g.n}`).join(', ')}.`;

// The groups send their work one after another. In a group's turn its phones start one after another (over S seconds),
// each piece of work travels GO seconds, the Mac holds it, and the answers go back the same way.
const S = [0.5, 0.9, 1.6, 2.3], GO = 1.8, HOLD = 0.7, REST = 0.9, LEN = S.map((s) => 2 * (s + GO) + HOLD + REST), ALL = LEN.reduce((a, b) => a + b, 0);
const turn = (t) => { let u = t % ALL, k = 0; while (u >= LEN[k]) u -= LEN[k++]; return [k, u]; };
// where the work of phone i of group k is at second u of the group's turn: [1 going | -1 coming back, how far] or nothing
const place = (k, i, u) => { const d = (i / N[k]) * S[k]; let x = (u - d) / GO; if (x > 0 && x < 1) return [1, smooth(x)]; x = (u - S[k] - GO - HOLD - d) / GO; return x > 0 && x < 1 ? [-1, smooth(x)] : null; };
const held = (k, u) => smooth((u - GO) / 0.5) * (1 - smooth((u - S[k] - GO - HOLD) / 0.5));   // how much the Mac has in hand

const inks = (el) => ({ ink: css('--ink', el), ink2: css('--ink-2', el), ink3: css('--ink-3', el), line: css('--line', el), hot: css('--accent', el), ground: css('--ground', el) });
const head = (body = true) => `<div class="sec-head keyed"><h2>${COMMONS.head}</h2><div class="layouts" data-layouts="community"></div>${body ? `<p class="body">${COMMONS.body}</p>` : ''}</div>`;
const sum = (cls = '') => `<dl class="community-sum ${cls}">${COMMONS.facts.map(([n, w]) => `<div><dt>${n}</dt><dd>${w}</dd></div>`).join('')}</dl>`;

// a 2D canvas drawn while it is seen; when nothing may move, only when its size or the colours change.
// draw(g, t, C, w, h, fresh): g in CSS pixels, C the colours, fresh when the size or colours are new
function paper(cv, ctx, off, draw) {
  const g = cv.getContext('2d'), on = seen(cv, '120px'); let C = inks(cv), dirty = true;
  off.push(ctx.onLook(() => { C = inks(cv); dirty = true; }));
  const ro = new ResizeObserver(() => { dirty = true; }); ro.observe(cv); off.push(() => ro.disconnect());
  document.fonts.ready.then(() => { dirty = true; });
  off.push(frame((t) => { if ((!on() || still) && !dirty) return; const f = fit(cv); if (!f.w || !f.h) return; const fresh = dirty || f.changed; dirty = false;
    g.setTransform(f.d, 0, 0, f.d, 0, 0); g.clearRect(0, 0, f.w, f.h); draw(g, t, C, f.w / f.d, f.h / f.d, fresh); }));
  return { again() { dirty = true; } };
}
// a view of the shared renderer with the Mac alone, drawn in line
function macView(ctx, cv, off, pos, at, narrowest) {
  let scene = null;
  ctx.views.add(cv, (view, T) => ({ scene: new T.THREE.Scene(), camera: T.cam(22, 0, 0, 10), drawing: true, fit: narrowest, tick() {}, lazy() {
    scene = new T.THREE.Scene(); const M = T.DESK.mac(T.pen); scene.add(M.group); return { scene, camera: T.cam(22, ...pos, ...at), tick(t) { M.tick(t); } }; } }));
  off.push(() => { ctx.views.remove(cv); scene?.traverse((o) => o.geometry?.dispose()); });
}

// ── a  rings ───────────────────────────────────────────────────────────────────────────────────────────────────
function rings(el, ctx, off) {
  el.innerHTML = `<div class="community-a">
    <canvas class="community-fig" role="img" aria-label="${SAY}"></canvas>
    <div class="community-tags" aria-hidden="true">${[{ name: 'mac', n: 1 }, ...G].map((g) => `<p class="print"><span>${g.name}</span><b>${g.n}</b></p>`).join('')}</div>
    ${head()}
    <ul class="community-list" aria-hidden="true">${G.map((g) => `<li><span>${g.name}</span><b>${g.n}</b></li>`).join('')}</ul>
    ${sum()}
  </div>`;
  const st = $('.community-a', el), cv = $('.community-fig', st), tags = $$('.community-tags p', st), list = $$('.community-list li', st), blocks = [$('h2', st), $('.body', st), $('.community-sum', st)];
  let geo = null, lit = -2;
  // how far the nearest disc of an outer ring is from the hairline of each inner one, for the angle a they all leave at
  const clear = (a, r0, rr, d) => { let c = 1e9; for (let k = 0; k < 4; k++) { const r = k ? rr[k - 1] : r0, h = r * Math.sin(a), x0 = r * Math.cos(a);
    for (let j = k; j < 4; j++) for (let n = 0; n < N[j]; n++) { const b = a + (n / N[j]) * TAU, x = rr[j] * Math.cos(b); if (x > x0 + d) c = Math.min(c, Math.abs(rr[j] * Math.sin(b) - h)); } } return c; };
  function measure(W, H) {
    const vw = document.documentElement.clientWidth, wide = vw > 900, box = cv.getBoundingClientRect(); let R, cx, cy;
    if (wide) {
      // its centre at the golden section of the page; as large as the screen lets it be, clear of the words at the left and of the names at the right
      cx = 0.618 * vw - box.left;
      const rects = blocks.map((b) => { let r = b.getBoundingClientRect(); if (b.tagName === 'H2') { const rg = document.createRange(); rg.selectNodeContents(b); r = rg.getBoundingClientRect(); } return [r.left - box.left, r.top - box.top, r.right - box.left, r.bottom - box.top]; });
      const far = (x, y) => Math.min(...rects.map(([l, t, r, b]) => Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b))));
      for (R = Math.min(0.4 * innerHeight, H / 2 - 1, W - cx - 124); R > 80; R -= 2) { cy = H - R - 1; if (far(cx, cy) >= R + 34) break; }
    } else { R = Math.min(W, H) / 2 - 1; cx = W / 2; cy = H / 2; }
    const d = Math.max(2.4, R * 0.028), r0 = R * 0.14, s = (R - d - r0) / 4, rr = [1, 2, 3, 4].map((k) => r0 + k * s);
    let th = 0.7; if (wide) { let best = -1; for (let a = 0.52; a <= 0.96; a += 0.004) { const c = clear(a, r0, rr, d); if (c > best) { best = c; th = a; } } }
    geo = { R, cx, cy, d, r0, rr, th, wide, q: Math.max(3, Math.round(R * 0.017)) };
    // the names: each on its hairline, at the page margin
    tags.forEach((p, k) => { const y = Math.round(cy - (k ? rr[k - 1] : r0) * Math.sin(th)); p.style.transform = `translate3d(0, ${y}px, 0) translateY(-100%)`; });
  }
  paper(cv, ctx, off, (g, t, C, W, H, fresh) => {
    if (fresh || !geo) measure(W, H); const { cx, cy, d, r0, rr, th, wide, q } = geo, [k, u] = still ? [-1, 0] : turn(t);
    // the hairlines the names stand on, from each ring out to the margin
    if (wide) { g.strokeStyle = C.ink3; g.lineWidth = 1; g.beginPath(); for (let j = 0; j < 5; j++) { const r = j ? rr[j - 1] : r0, y = Math.round(cy - r * Math.sin(th)) + 0.5; g.moveTo(cx + r * Math.cos(th) + (j ? d + 5 : 5), y); g.lineTo(W, y); } g.stroke(); }
    // the Mac, and a disc for every phone
    const discs = (more) => { g.beginPath(); g.arc(cx, cy, r0 + more, 0, TAU); rr.forEach((r, j) => { for (let n = 0; n < N[j]; n++) { const b = th + (n / N[j]) * TAU, x = cx + r * Math.cos(b), y = cy - r * Math.sin(b); g.moveTo(x + d + more, y); g.arc(x, y, d + more, 0, TAU); } }); g.fill(); };
    if (wide) { g.globalCompositeOperation = 'destination-out'; discs(4); g.globalCompositeOperation = 'source-over'; }   // a hairline stops short of a disc it would touch
    g.fillStyle = C.ink; discs(0);
    if (k >= 0) {
      // the work of the group whose turn it is: in to the Mac in the accent, back to the phones in the ink
      const r = rr[k]; for (let i = 0; i < N[k]; i++) { const p = place(k, i, u); if (!p) continue; const b = th - (i / N[k]) * TAU, at = p[0] > 0 ? lerp(r - d - q, r0 + q, p[1]) : lerp(r0 + q, r - d - q, p[1]), a = Math.min(1, p[1] / 0.1, (1 - p[1]) / 0.1);
        g.globalAlpha = a; g.fillStyle = p[0] > 0 ? C.hot : C.ink; g.fillRect(Math.round(cx + at * Math.cos(b) - q / 2), Math.round(cy - at * Math.sin(b) - q / 2), q, q); }
      g.globalAlpha = 1; const m = held(k, u); if (m > 0.01) { const w = r0 * 0.5 * m; g.fillStyle = C.hot; g.fillRect(cx - w / 2, cy - w / 2, w, w); }
    }
    if (k !== lit) { lit = k; tags.forEach((p, j) => p.classList.toggle('on', k >= 0 && j === k + 1)); list.forEach((p, j) => p.classList.toggle('on', j === k)); }
  });
}

// ── b  rows ────────────────────────────────────────────────────────────────────────────────────────────────────
const PER = 24;   // phones in a line; the sixty take three lines
function rows(el, ctx, off) {
  el.innerHTML = `${head()}<div class="community-b">
    <div class="community-rows" role="img" aria-label="${SAY}"><canvas class="community-lanes" aria-hidden="true"></canvas>
      ${G.map((g) => `<div class="community-row" style="--lines:${Math.ceil(g.n / PER)}"><p class="community-name"><b>${g.name}</b><span class="print">${g.n}</span></p><div class="community-slot"></div></div>`).join('')}
    </div>
    <div class="community-mac"><canvas aria-hidden="true"></canvas><p class="print">mac</p></div>
    <div class="community-foot"><canvas aria-hidden="true"></canvas><p class="print">mac</p></div>
  </div>${sum('wide')}`;
  const box = $('.community-rows', el), cv = $('.community-lanes', box), slots = $$('.community-slot', box);
  macView(ctx, $('.community-mac canvas', el), off, [60, 78, 112], [1.5, 6, 1], 1.02); macView(ctx, $('.community-foot canvas', el), off, [58, 50, 86], [0, 7.5, 1], 1.5);
  // every phone: where it is drawn, where its work runs (the lane under its line), and what it is doing
  let phones = [], geo = null; const jobs = [], next = G.map((_, k) => 0.5 + k * 0.4), EVERY = [6.4, 4.4, 2.6, 1.5]; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function measure(W) {
    const b = box.getBoundingClientRect(), s0 = slots[0].getBoundingClientRect(), x0 = s0.left - b.left, out = clamp(W * 0.06, 20, 76), p = (W - x0 - out) / PER, pw = Math.round(p * 0.54), ph = Math.round(pw * 164 / 75), lg = Math.round(Math.max(12, p * 0.5));
    box.style.setProperty('--ph', `${ph}px`); box.style.setProperty('--lg', `${lg}px`);
    const was = phones; phones = []; G.forEach((g, k) => { const top = slots[k].getBoundingClientRect().top - b.top; for (let i = 0; i < g.n; i++) { const l = Math.floor(i / PER), j = i % PER; phones.push({ k, x: Math.round(x0 + j * p) + 0.5, y: Math.round(top + l * (ph + lg)) + 0.5, lane: Math.round(top + l * (ph + lg) + ph + lg * 0.42), wait: was[phones.length]?.wait || 0, got: was[phones.length]?.got ?? -9 }); } });
    geo = { W, pw, ph, r: pw * 0.15, q: Math.max(3, Math.round(pw * 0.26)), speed: Math.max(90, (W - x0) / 4.6) };
  }
  paper(cv, ctx, off, (g, t, C, W, H, fresh) => {
    if (fresh || !geo) measure(W); const { pw, ph, r, q, speed } = geo, first = G.map((_, k) => N.slice(0, k).reduce((a, b) => a + b, 0));
    if (!still) G.forEach((_, k) => { if (t < next[k]) return; next[k] = t + EVERY[k] * (0.7 + 0.6 * rnd()); const i = first[k] + Math.floor(rnd() * N[k]); if (phones[i].wait) return; phones[i].wait = 1; jobs.push({ i, t0: t }); });
    // the phones: fine outlines; one that waits for its answer is drawn in full ink, one that has just got it is filled, and the fill goes slowly
    g.lineWidth = 1; for (const P of phones) { const a = 1 - smooth((t - P.got) / 1.8); if (a > 0.01) { g.globalAlpha = a; g.fillStyle = C.ink; g.beginPath(); g.roundRect(P.x, P.y, pw, ph, r); g.fill(); }
      g.globalAlpha = P.wait || a > 0.01 ? 1 : 0.8; g.strokeStyle = P.wait || a > 0.01 ? C.ink : C.ink2; g.beginPath(); g.roundRect(P.x, P.y, pw, ph, r); g.stroke(); }
    // the work: along the lane under the phone's line to the Mac, a short stay there, and back
    for (let n = jobs.length - 1; n >= 0; n--) { const J = jobs[n], P = phones[J.i], x1 = P.x + pw / 2, len = W - x1, go = len / speed, u = t - J.t0; let x, back = false;
      if (u < go) x = x1 + smooth(u / go) * len; else if (u < go + 0.8) continue; else if (u < 2 * go + 0.8) { x = W - smooth((u - go - 0.8) / go) * len; back = true; } else { P.wait = 0; P.got = t; jobs.splice(n, 1); continue; }
      g.globalAlpha = Math.min(1, (x - x1) / 12, (W - x) / 12 + 0.001); g.fillStyle = back ? C.ink : C.hot; g.fillRect(Math.round(x - q / 2), P.lane - Math.round(q / 2), q, q); }
    g.globalAlpha = 1;
  });
}

// ── c  one drawing ─────────────────────────────────────────────────────────────────────────────────────────────
function drawing(el, ctx, off) {
  el.innerHTML = `${head()}<div class="community-c"><canvas role="img" aria-label="${SAY}"></canvas>
    <div class="community-ends" aria-hidden="true">${G.map((g) => `<p class="print"><span>${g.name}</span><b>${g.n}</b></p>`).join('')}</div></div>${sum('wide golden')}`;
  const plate = $('.community-c', el), cv = $('canvas', plate), ends = $$('.community-ends p', plate); let scene = null, lit = -2;
  ctx.views.add(cv, (view, T) => ({ scene: new T.THREE.Scene(), camera: T.cam(22, 0, 0, 10), drawing: true, tick() {}, lazy() {
    const { THREE } = T, root = new THREE.Group(), M = T.DESK.mac(T.pen); scene = new THREE.Scene(); scene.add(root); root.add(M.group);
    // the phones lie on the table in four arcs round the Mac, their heads towards it; the arcs are open behind its lid
    const K = 0.72, RAD = [34, 58, 84, 112], A = 1.75, MID = 2.6, chip = new THREE.Vector3(0, 1.3, -2.9), curves = [], tips = [], ends2 = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
    const all = [V(-15.7, 0, -8), V(15.7, 0, -8), V(-15.7, 0, 13.2), V(15.7, 0, 13.2), V(-15.7, 21, -14), V(15.7, 21, -14)];   // what must be inside the plate: the Mac, every phone, the places of the names
    RAD.forEach((r, k) => { const n = N[k], list = []; for (let i = 0; i < n; i++) { const a = -A + (i / (n - 1)) * 2 * A, x = Math.sin(a) * r, z = MID + Math.cos(a) * r, ph = T.miniPhone();
        ph.scale.setScalar(K); ph.rotation.order = 'YXZ'; ph.rotation.set(-Math.PI / 2, a, 0); ph.position.set(x, 0.4, z); ph.traverse((o) => { if (o.material === T.pen.hotL || o.material === T.pen.hotF) o.visible = false; }); root.add(ph);
        list.push(T.arc(V(x, 1, z), chip, 5 + r * 0.15)); all.push(V(Math.sin(a) * (r + 6), 0, MID + Math.cos(a) * (r + 6))); }
      curves.push(list); const e = A + 10 / r; tips.push(V(Math.sin(e) * r, 0, MID + Math.cos(e) * r)); ends2.push(V(-Math.sin(A) * r, 0, MID + Math.cos(A) * r)); });
    const out = T.squares(root, 60, 1.05), back = T.squares(root, 60, 0.85, T.inkM), camera = T.cam(22, 0, 0, 10), v = V(0, 0, 0), dir = V(0, 0, 0), tgt = V(0, 0, 0), ax = V(0, 0, 0); let asp = 0, tall = false; camera.near = 4; camera.far = 4000;
    // the camera: high, from the front left, and as near as keeps everything inside the plate with air round it.
    // Where the plate is small it looks from further round the side, so that the arcs stand upright and the names have room beside them.
    const aim = () => { const cw = cv.clientWidth || 1; asp = camera.aspect; tall = asp < 1.4 || cw < 1010; const e = tall ? 0.95 : 0.7, az = tall ? -1.35 : -0.4, fill = tall ? [0.88, 0.84] : [0.8, 0.72]; let D = 300;
      dir.set(Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az)); tgt.set(0, 0, 30);
      for (let n = 0; n < 6; n++) { camera.position.copy(tgt).addScaledVector(dir, D); camera.lookAt(tgt); camera.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        for (const p of tall ? all : [...all, ...tips]) { v.copy(p).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
        if (tall) ends2.forEach((p, j) => { v.copy(p).project(camera); x0 = Math.min(x0, v.x - (ends[j].offsetWidth + 21) / (cw / 2)); });   // room for the names at the left
        const hh = D * Math.tan((camera.fov * Math.PI) / 360) / camera.zoom, hw = hh * asp;
        tgt.addScaledVector(ax.setFromMatrixColumn(camera.matrixWorld, 0), ((x0 + x1) / 2) * hw).addScaledVector(ax.setFromMatrixColumn(camera.matrixWorld, 1), ((y0 + y1) / 2 + (tall ? 0 : 0.03)) * hh); D *= Math.max((x1 - x0) / 2 / fill[0], (y1 - y0) / 2 / fill[1]); }
      camera.position.copy(tgt).addScaledVector(dir, D); camera.lookAt(tgt); camera.updateMatrixWorld(); };
    return { scene, camera, tick(t) { M.tick(t); const [k, u] = still ? [-1, 0] : turn(t);
      for (let i = 0; i < 60; i++) { const p = k >= 0 && i < N[k] ? place(k, i, u) : null, s = p ? Math.min(1, p[1] / 0.12, (1 - p[1]) / 0.12) : 0;
        if (p && p[0] > 0) out.put(i, curves[k][i], p[1], s); else out.hide(i); if (p && p[0] < 0) back.put(i, curves[k][i], 1 - p[1], s); else back.hide(i); } out.done(); back.done();
      // the names stand at the ends of the arcs: over the far ends in the wide plate, beside the near ends in the narrow one
      if (camera.aspect !== asp || view.w !== view.w0) { camera.updateProjectionMatrix(); aim(); view.w0 = view.w; const w = cv.clientWidth, h = cv.clientHeight;
        ends.forEach((el2, j) => { v.copy(tall ? ends2[j] : tips[j]).project(camera); const lw = el2.offsetWidth, x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
          el2.style.transform = tall ? `translate3d(${Math.round(clamp(x - 17, lw + 8, w - 8))}px, ${Math.round(clamp(y, 14, h - 14))}px, 0) translate(-100%, -50%)` : `translate3d(${Math.round(clamp(x, lw / 2 + 12, w - lw / 2 - 12))}px, ${Math.round(clamp(y, 30, h - 12))}px, 0) translate(-50%, -100%)`; }); }
      if (k !== lit) { lit = k; ends.forEach((p, j) => p.classList.toggle('on', j === k)); } } }; } }));
  off.push(() => { ctx.views.remove(cv); scene?.traverse((o) => o.geometry?.dispose()); });
}

// ── d  the sum ─────────────────────────────────────────────────────────────────────────────────────────────────
// a number in the system's dots: its lit dots as [column, row], column by column, without the empty columns at its sides
function dots(str) {
  const cols = []; [...str].forEach((ch, n) => { const gl = DOTS.numerals[ch]; if (n) cols.push([]); for (let x = 0; x < gl.width; x++) cols.push(gl.rows.map((r, y) => (r[x] === '#' ? y : -1)).filter((y) => y >= 0)); });
  while (cols.length && !cols[0].length) cols.shift(); while (cols.length && !cols[cols.length - 1].length) cols.pop();
  return { w: cols.length, list: cols.flatMap((ys, x) => ys.map((y) => [x, y])) };
}
function theSum(el, ctx, off) {
  const figs = [...G.map((g) => [String(g.n), g.name]), ...COMMONS.facts].map(([n, says]) => ({ n, says, ...dots(n) }));
  el.innerHTML = `${head(false)}<div class="community-d">${figs.map((f) => `<figure style="--cols:${f.w}"><canvas role="img" aria-label="${f.n}"></canvas><figcaption>${f.says}</figcaption></figure>`).join('')}<p class="body">${COMMONS.body}</p></div>`;
  const box = $('.community-d', el), cvs = $$('canvas', box), gs = cvs.map((c) => c.getContext('2d')), on = seen(box, '120px'); let C = inks(box), dirty = true;
  // the pitch of the dots: whole pixels, so that eleven columns (two numerals) fit a column of the page
  const size = () => { const n = getComputedStyle(box).gridTemplateColumns.split(' ').length, gap = parseFloat(getComputedStyle(box).columnGap) || 0, col = (box.clientWidth - (n - 1) * gap) / n; box.style.setProperty('--p', `${Math.max(6, Math.min(40, Math.floor(col / 11.8)))}px`); dirty = true; };
  const ro = new ResizeObserver(size); ro.observe(box); size(); off.push(() => ro.disconnect(), ctx.onLook(() => { C = inks(box); dirty = true; }));
  const TURN = 5.2, R0 = DOTS.dot.round.radius, R1 = DOTS.shapes.bold / 2;
  off.push(frame((t) => { if ((!on() || still) && !dirty) return; dirty = false; const k = still ? -1 : Math.floor(t / TURN) % 4, u = t % TURN;
    figs.forEach((f, j) => { const cv = cvs[j], g = gs[j], s = fit(cv); if (!s.w) return; const p = s.w / f.w, n = f.list.length; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s.w, s.h);
      f.list.forEach(([x, y], i) => {
        // a group's dots light one after another as its work is sent, the Mac's while it thinks; then they go back the same way. The nought stays as it is.
        const d = i / n, a = j === k ? smooth((u - 0.9 * d) / 0.5) * (1 - smooth((u - 3.0 - 0.9 * d) / 0.5)) : j === 4 && k >= 0 ? smooth((u - 1.5 - 0.5 * d) / 0.5) * (1 - smooth((u - 2.5 - 0.5 * d) / 0.5)) : 0;
        g.globalAlpha = 1; g.fillStyle = C.ink; g.beginPath(); g.arc((x + 0.5) * p, (y + 0.5) * p, p * lerp(R0, R1, a), 0, TAU); g.fill();
        if (a > 0.004) { g.globalAlpha = a; g.fillStyle = C.hot; g.beginPath(); g.arc((x + 0.5) * p, (y + 0.5) * p, p * lerp(R0, R1, a), 0, TAU); g.fill(); } }); }); }));
}

const LAYOUT = { a: rings, b: rows, c: drawing, d: theSum };
export default {
  id: 'community',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    let off = [];
    ctx.onLayout((v) => { off.forEach((f) => f()); off = []; LAYOUT[v](el, ctx, off); });
  },
};
