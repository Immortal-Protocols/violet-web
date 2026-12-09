// (round 214) Violet Agent on the Mac as a row of windows the page scrolls through, window to window (the owner: "a scroll section, window to window,
// each window showing a different demo of the Mac app … runs local models and frontier models, free to download, start and build missions from the
// Mac app without the phone"). Each window is the companion's own page (its Studio look: white, one grey, black keys, SF), with a title bar; the one in
// the middle plays on its own clock. Facts from the companion (companion/mac README): local models run with MLX on the Mac; ChatGPT, Claude, Codex;
// without a phone it builds on the VioletOS emulator, which opens by itself beside the chat.
import { ring } from './osagent.js';
import { still } from './kit.js';
import './macdemo.css';

const I = {
  flag: '<path d="M6.5 20.5v-16M6.5 4.5h11l-2.2 4 2.2 4h-11"/>', phone: '<rect x="7.5" y="3" width="9" height="18" rx="2.4"/>', plus: '<path d="M12 6v12M6 12h12"/>',
  mic: '<rect x="9.5" y="4" width="5" height="10" rx="2.5"/><path d="M6.5 11.5a5.5 5.5 0 0011 0M12 17v3"/>', check: '<path d="M6 12.5l4 4 8-9"/>', mac: '<rect x="3.5" y="5" width="17" height="11" rx="1.6"/><path d="M2 19h20"/>',
  cloud: '<path d="M7.5 18.5h9.2a3.8 3.8 0 00.5-7.6 5.2 5.2 0 00-10-1.1 4.4 4.4 0 00.3 8.7z"/>',
  power: '<path d="M12 4v7.5"/><path d="M7.4 7.2a6.5 6.5 0 109.2 0"/>', side: '<rect x="4" y="5" width="16" height="14" rx="2.6"/><path d="M14.5 5v14"/>',
};
const svg = (k, cls = '') => `<svg class="mw-i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const waves = '<span class="mw-wave" aria-hidden="true">' + [5, 9, 13, 8, 11, 6].map((h) => `<i style="--h:${h}"></i>`).join('') + '</span>';
const bar = (t) => `<div class="mw-bar" aria-hidden="true"><i></i><i></i><i></i><span>${t}</span><b class="mw-seg"><u>Agent</u><s>Violet phone</s></b></div>`;
const ASK = 'A camera app that keeps my pictures on the phone';
const MODELS = [['On this Mac', 'private, no account · MLX', 'mac'], ['ChatGPT', 'on your ChatGPT plan', 'cloud'], ['Claude', 'on your Claude plan', 'cloud']];   /* (round 267, the owner: "why should there be Codex and ChatGPT, that's the same": Codex is ChatGPT's builder, on the same plan; the lines as the app's own picker says them, AgentState.swift) */
const comp = (pill, cls = '') => `<div class="mw-comp ${cls}"${/mw-f/.test(cls) ? ' data-focus' : ''}><p class="mw-ask"><span class="mw-typed"></span><i class="mw-caret"></i><span class="mw-ph">Ask Violet</span></p><div class="mw-tools">${svg('plus', 'mw-plus')}<span class="mw-model">${pill}</span>${svg('mic')}<span class="mw-send">${waves}</span></div></div>`;

const HTML = `<figure class="st-macwin mw" aria-label="Violet Agent on the Mac"><div class="mw-track">
  <div class="mw-card"><div class="mw-cap"></div><section class="mw-v" data-v="0">${bar('Violet Agent')}<div class="mw-in mw-c">
    <canvas class="mw-ring" width="240" height="240" aria-hidden="true"></canvas><h3>What should we make?</h3>
    ${comp('<span>Violet with ChatGPT</span>', 'mw-f')}
    <div class="mw-chips"><span>${svg('flag')}A camera app <em>450 pt</em></span><span>${svg('flag')}A messages app <em>400 pt</em></span></div></div></section></div>
  <div class="mw-card"><div class="mw-cap"></div><section class="mw-v" data-v="1">${bar('Violet Agent')}<div class="mw-in">
    <div class="mw-menu" data-at="0.2" data-focus><h6>Local</h6>${MODELS.map(([n, d, ic], k) => `${k === 1 ? '<h6>Frontier</h6>' : ''}<p class="mw-mrow" data-m="${k}">${svg(ic)}<span>${n}<small>${d}</small></span><i>${svg('check')}</i></p>`).join('')}</div>
    ${comp(`<span class="mw-cyc">${MODELS.map(([n]) => `<span>${n === 'On this Mac' ? 'Violet on this Mac' : 'Violet with ' + n}</span>`).join('')}</span>`, 'mw-low')}</div></section></div>
  <div class="mw-card"><div class="mw-cap"></div><section class="mw-v" data-v="2">${bar('Missions')}<div class="mw-in">
    <div class="mw-mhead"><p>Missions<small>start one here, your agent builds it</small></p><b>4,380<small>pt</small></b></div>
    <p class="mw-tabs"><u>Apps</u><s>OS</s><s>Security</s></p>
    ${[['A camera app', 'Apps · Medium', 450], ['A messages app', 'Apps · Medium', 400], ['Battery monitor', 'OS · Small', 250], ['File safety', 'Security · Boss', 480]].map(([n, d, p], k) => `<div class="mw-mis${k === 0 ? ' mw-first' : ''}"${k === 0 ? ' data-focus' : ''} data-at="${(0.15 + k * 0.1).toFixed(2)}">${svg('flag')}<p>${n}<small>${d}</small></p><b>+${p} pt</b><kbd>${k === 0 ? '<span class="mw-go">Start</span><span class="mw-on"><i class="mw-spin"></i>Building</span>' : 'Start'}</kbd></div>`).join('')}</div></section></div>
  <div class="mw-card"><div class="mw-cap"></div><section class="mw-v" data-v="3">${bar('Violet Agent')}<div class="mw-in mw-split"><div class="mw-chat">
    <div class="mw-mission" data-at="0"><span>${svg('flag')}</span><p><small>Mission · Apps</small>A camera app</p><b>450<small>pt</small></b></div>
    <p class="mw-me" data-at="0.3">Build it for my phone. I don’t have it yet.</p>
    <div class="mw-reply" data-at="0.9"><canvas class="mw-ring2" width="64" height="64" aria-hidden="true"></canvas><p>No phone needed: I’m building Camera on the emulator, here on your Mac.</p></div>
    <div class="mw-build" data-at="1.5"><p class="mw-bh"><i class="mw-spin"></i><b>Building</b> Camera<span class="mw-secs">0s</span></p>
      <p class="mw-step" data-at="1.7" data-done="2.6">Wrote it<i>${svg('check')}</i></p><p class="mw-step" data-at="2.6" data-done="3.8">Built it<i>${svg('check')}</i></p><p class="mw-step" data-at="3.8" data-done="4.8">On the emulator<i>${svg('check')}</i></p></div></div>
    <div class="mw-emu" data-at="1.2" data-focus><div class="mw-eh"><p>Phone<small>VioletOS emulator · live</small></p><span class="mw-rk">${svg('power')}</span><span class="mw-rk">${svg('side')}</span></div><div class="mw-dev"><div class="mw-scr"><div class="mw-os"><img class="mw-home" src="/screens/os/home-build.png" alt="" decoding="async"><img class="mw-newapp" src="/screens/os/tile-camera.png" alt="" decoding="async"></div></div></div><div class="mw-pb"><p><span>Building Camera</span><small class="mw-stg">Writing it</small></p><i class="mw-prog"><b></b></i></div></div></div></section></div>
</div></figure>`;

// caps: the words of each stage ({ h, p, key }), set over its window when they stand on it (stack)
export function macDemo(host = document.body, caps = []) {
  host.insertAdjacentHTML('beforeend', HTML); const el = host.lastElementChild, track = el.querySelector('.mw-track'), cards = [...el.querySelectorAll('.mw-v')], wraps = [...el.querySelectorAll('.mw-card')], capEls = [...el.querySelectorAll('.mw-cap')], R = ring(90), R2 = ring(60);
  const cv = el.querySelector('.mw-ring'), g = cv.getContext('2d'), cv2 = el.querySelector('.mw-ring2'), g2 = cv2.getContext('2d'), typed = el.querySelector('.mw-typed'), secs = el.querySelector('.mw-secs'), prog = el.querySelector('.mw-prog b'), stg = el.querySelector('.mw-stg'), cyc = el.querySelector('.mw-cyc'), mrows = [...el.querySelectorAll('.mw-mrow')];
  const timed = [...el.querySelectorAll('[data-at]')];
  capEls.forEach((c, k) => { const w = caps[k]; if (!w) return; c.innerHTML = `<h2>${w.h}</h2>${w.p ? `<p>${w.p}</p>` : ''}${w.key ? `<a class="mw-key ${w.key[2] || ''}" href="${w.key[1]}"${/^https?:/.test(w.key[1]) ? ' target="_blank" rel="noopener"' : ''}>${w.key[0]}</a>` : ''}`; });
  let mode = '', capH = 0, measured = 0, railX = [], railW = [], qs = null, qv = 0;
  // slides: the words under the windows, on the page; the four steps named in a rail, a line under the one in front, the key at the right
  const LABS = ['The agent', 'Models', 'Missions', 'No phone needed'], under = document.createElement('div'); under.className = 'mw-under';
  under.innerHTML = `<div class="mw-utext">${caps.map((w) => `<div class="mw-ucap"><h2>${w.h}</h2>${w.p ? `<p>${w.p}</p>` : ''}</div>`).join('')}</div><a class="mw-ukey" href="https://tellviolet.com/download/" target="_blank" rel="noopener"><svg class="ap-mark" viewBox="0 0 17 20" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.8-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.5 4.8 1.9 5.8 1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-2.9-4.4zM11.5 3c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3-1.5z"/></svg>Download for Mac</a><div class="mw-rail">${caps.map((w, k) => `<span role="button" tabindex="0" data-to="${w.id || ''}" aria-label="${LABS[k] || ''}"><b>${LABS[k] || ''}</b></span>`).join('')}<i></i></div>`;
  // (round 226) kit, after truffle.net: a small title over the row, the caption under the card, the pill naming the step in front (the rest dots), a
  // round key that pauses the windows, and the key to download
  const ktitle = document.createElement('p'); ktitle.className = 'mw-ktitle'; ktitle.textContent = 'Violet Agent, on your Mac'; el.append(ktitle);
  const paused = false;   /* (round 229: no pause key) */
  // (round 229) the key to download stands under the title, over the row; the pill's names take you to their window (the page scrolls there, softly);
  // a sideways swipe on the windows goes to the next or the one before
  const ktop = under.querySelector('.mw-ukey'); ktitle.after(ktop); ktop.classList.add('mw-ktop');
  const go = (id) => { const sec = id && document.getElementById(`ch-${id}`); if (sec) scrollTo({ top: sec.getBoundingClientRect().top + scrollY + 2, behavior: 'smooth' }); };
  under.querySelectorAll('.mw-rail span').forEach((x) => { x.addEventListener('click', () => go(x.dataset.to)); x.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(x.dataset.to); } }); });
  { let sx = 0, sy = 0, on = false; track.addEventListener('pointerdown', (e) => { on = true; sx = e.clientX; sy = e.clientY; }, { passive: true });
    track.addEventListener('pointerup', (e) => { if (!on) return; on = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { const k = Math.max(0, Math.min(caps.length - 1, cur + (dx < 0 ? 1 : -1))); go(caps[k] && caps[k].id); } }, { passive: true }); }
  el.append(under); const ucaps = [...under.querySelectorAll('.mw-ucap')], rail = [...under.querySelectorAll('.mw-rail span')], bar2 = under.querySelector('.mw-rail i'); let railOn = -1, nameW = [];
  let cur = -1, t0 = 0, last = 0, W = 0, cw = 0, ch = 0, z = 1, phone = false, sized = '';
  // (round 224) the ways with the words under (or over) the windows, on the page: slides, below, above, bare (no line round the window), kit (the
  // section leaves the backdrop for the kit page's white and its slide-through: each window on a card of its own soft colour, the words under it, the pill)
  const UNDER = ['slides', 'below', 'above', 'bare', 'kit'];
  const size = (md) => { const w = innerWidth; if (w === W && md === sized) return; W = w; sized = md; phone = w <= 820; const kit = md === 'kit';
    cw = phone ? w * 0.94 : Math.min(w * (kit ? 0.59 : 0.56), kit ? 900 : 900, (innerHeight - (kit ? 400 : 330)) / (kit ? 0.69 : 0.68)); const pad = kit ? cw * (phone ? 0.03 : 0.06) : 0, wi = cw - 2 * pad;
    const unit = phone ? wi / 64 : wi / 86, wh = phone ? unit * (86 / 1.48) : kit ? cw * 0.69 - 2 * pad : wi / 1.48; ch = wh + 2 * pad;   /* (round 250, the owner: "make the demos the real Mac demos we also have on desktop, not so small, not cut off") on a phone the desktop's window, whole and as tall as there (58 units), laid out a little narrower (70 units of 86) so its words are larger */ z = unit / (w / 100);
    el.classList.toggle('mw-ph', phone); cards.forEach((c) => { c.style.zoom = String(z); c.style.width = `${wi / z}px`; c.style.height = `${wh / z}px`; }); wraps.forEach((x) => { x.style.width = `${cw}px`; x.style.height = kit ? `${ch}px` : ''; x.style.padding = kit ? `${pad.toFixed(1)}px` : ''; }); capH = 0; measured = 0; };
  const focus = () => { const c = cards[Math.max(0, cur)] || cards[0], f = mode === 'framed' ? c.querySelector('[data-focus]') : null; return (f || c).getBoundingClientRect(); };
  // q: where the page is among the windows (0 … 3, between them on the way); vis: how much of the section is in
  // q: where the page is among the windows (0 … 3, between them on the way); vis: how much of the section is in; m: 'stack' (the words on each window,
  // the row going from one to the next) or 'alternate' (one window at a time, at the left, then the right, the words beside it with the line)
  function update(q, vis, m = 'stack', now = performance.now() / 1000) {
    const dt = last ? Math.min(0.05, now - last) : 0; last = now; if (vis < 0.002) { cur = -1; qs = null; return; } const md = m === 'beside' ? 'beside' : 'kit'; size(md);   /* (round 227: the kit everywhere unless beside is chosen; the words-under slides are gone from phones) */   /* (round 226: the kit, after truffle, on a phone too) */   /* (round 225, the owner: on a phone the earlier one, the window and its words under it, looked better than the kit's cards) */   /* framed: as slides, the window where the handset stands, the page's own box, frame and line beside it */   /* (round 219: a phone always has the slides: the words on the window were hated there) */
    // (round 218, "not buttery smooth": the page's measures are read once, when the size or the way changes, never between writes in a frame)
    if (md !== mode || W !== measured) { mode = md; el.dataset.mode = mode; measured = W; capH = Math.max(...capEls.map((c) => c.offsetHeight)); const uh = under.offsetHeight; railX = rail.map((x) => x.offsetLeft); railW = rail.map((x) => x.offsetWidth);
      const ug = phone ? 20 : 30, th = mode === 'kit' ? ktitle.offsetHeight + 12 + ktop.offsetHeight + (phone ? 18 : 24) : 0; ktop.style.top = `${ktitle.offsetHeight + 12}px`; el.style.height = `${th + ch + (mode === 'stack' ? capH : UNDER.includes(mode) ? uh + (mode === 'kit' ? (phone ? 14 : 18) : ug) : 0)}px`; track.style.top = mode === 'above' ? `${uh + ug}px` : `${th}px`; }   /* (framed: the window alone) */
    // and the row follows the page on a soft spring of its own (critically damped: no overshoot), so a step of the scroll becomes a glide
    if (qs == null || still) { qs = q; qv = 0; } else { const w = 11, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let k = 0; k < n; k++) { qv += (w * w * (q - qs) - 2 * w * qv) * h; qs += qv * h; } if (Math.abs(q - qs) < 0.0005 && Math.abs(qv) < 0.001) { qs = q; qv = 0; } } q = qs;
    if (mode === 'stack' || UNDER.includes(mode) || mode === 'framed' || mode === 'beside') { const sl = mode !== 'stack', gap = phone ? (mode === 'kit' ? 10 : 14) : mode === 'kit' ? 14 : sl ? 36 : 48, mid = (mode === 'framed' || mode === 'beside') && !phone ? W * 0.34 : W / 2; track.style.transform = `translate3d(${(mid - cw / 2 - q * (cw + gap)).toFixed(1)}px, 0, 0)`; track.style.gap = `${gap}px`;
      wraps.forEach((c, k) => { const d = Math.min(1, Math.abs(q - k)); c.style.opacity = (1 - (mode === 'framed' || mode === 'beside' ? 0.86 : mode === 'kit' ? 0 : sl ? 0.66 : 0.7) * d).toFixed(3); c.style.transform = sl && mode !== 'kit' ? `scale(${(1 - 0.07 * d).toFixed(4)})` : ''; c.style.left = ''; });
      if (UNDER.includes(mode)) { ucaps.forEach((u, k) => { const a = Math.max(0, 1 - Math.abs(q - k) * 2.2), e = a * a * (3 - 2 * a); u.style.opacity = e.toFixed(3); u.style.transform = `translate3d(${((k - q) * 24).toFixed(1)}px, 0, 0)`; u.style.visibility = e > 0.01 ? 'visible' : 'hidden'; });
        const j = Math.max(0, Math.min(rail.length - 1, Math.floor(q))), f = q - j, j2 = Math.min(rail.length - 1, j + 1), x = railX[j] + (railX[j2] - railX[j]) * f, w = railW[j] + (railW[j2] - railW[j]) * f;
        if (mode === 'kit') { bar2.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`; bar2.style.width = `${w.toFixed(1)}px`; } else { bar2.style.width = ''; bar2.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${w.toFixed(1)})`; }   /* (the kit's pill: a mark under the name in front, its round ends kept) */ const ro = Math.round(Math.max(0, Math.min(rail.length - 1, q))); if (ro !== railOn) { railOn = ro; if (mode === 'kit') { if (!nameW.length) nameW = rail.map((x) => x.querySelector('b').scrollWidth); rail.forEach((x, k) => { x.classList.toggle('on', k === ro); x.style.width = `${k === ro ? nameW[k] + (phone ? 28 : 36) : 34}px`; }); } else rail.forEach((x, k) => { x.classList.toggle('on', k === ro); x.style.width = ''; }); } } }
    else { track.style.transform = 'none'; const H = innerHeight; wraps.forEach((c, k) => { const d = q - k, a = Math.max(0, 1 - Math.abs(d) * 1.25), e = a * a * (3 - 2 * a); c.style.left = `${k % 2 ? W - W * 0.05 - cw : W * 0.05}px`; c.style.opacity = e.toFixed(3); c.style.transform = `translate3d(0, ${(-d * H * 0.55).toFixed(1)}px, 0)`; }); }
    const a = Math.max(0, Math.min(cards.length - 1, Math.round(q))); if (a !== cur) { cur = a; t0 = now; cards.forEach((c, k) => c.classList.toggle('cur', k === a)); el.dataset.step = String(a); }
    if (paused) t0 += dt; const ts = now - t0;
    for (const x of timed) { const own = +(x.closest('.mw-v')?.dataset.v ?? -1); x.classList.toggle('in', own === cur && ts >= +x.dataset.at); if (x.dataset.done) x.classList.toggle('done', own === cur && ts >= +x.dataset.done); }
    if (cur === 0) { const n = Math.max(0, Math.min(ASK.length, Math.floor((ts - 0.6) * 24))); if (typed.textContent.length !== n) typed.textContent = ASK.slice(0, n); el.classList.toggle('mw-typing', n > 0); R.set(n > 0 && n < ASK.length ? 'listen' : 'idle'); R.push(n > 0 && n < ASK.length ? 0.3 + 0.4 * Math.abs(Math.sin(now * 8.1)) : 0); R.step(dt); g.clearRect(0, 0, 240, 240); R.draw(g, 120, 120, 230, '#0f0f0f', 1); R.draw(g, 120, 120, 230, '#0f0f0f', 0.6); }
    if (cur === 1) { const m = Math.floor(Math.max(0, ts - 0.6) / 1.4) % MODELS.length; if (cyc.dataset.m !== String(m)) { cyc.dataset.m = String(m); cyc.style.setProperty('--m', m); mrows.forEach((r, k) => r.classList.toggle('sel', k === m)); } }
    el.classList.toggle('mw-started', cur === 2 && ts >= 1.7);
    if (cur === 3) { R2.set(ts < 4.8 ? 'think' : 'idle'); R2.step(dt); g2.clearRect(0, 0, 64, 64); R2.draw(g2, 32, 32, 64, '#0f0f0f', 1); secs.textContent = `${Math.max(0, Math.floor(Math.min(ts, 4.8) - 1.5))}s`; prog.style.transform = `scaleX(${Math.max(0.06, Math.min(1, (ts - 1.5) / 3.3)).toFixed(3)})`; const sg = ts < 2.6 ? 'Writing it' : ts < 3.8 ? 'Building it' : 'Installing it'; if (stg.textContent !== sg) stg.textContent = sg; el.classList.toggle('mw-built', ts >= 4.8); }
  }
  return { el, update, focus };
}
