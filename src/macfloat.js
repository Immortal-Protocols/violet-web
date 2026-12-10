// (round 268) Violet Agent on the Mac as ONE window, floating in the page's own stone space where the handset floats (the owner: "one single,
// cohesive section … the Mac app window the same way the site treats the 3D Violet phone"). It is the app as it is now (companion/mac: Sidebar.swift,
// AgentView.swift, Emulator.swift): the sidebar, the new chat with the agent's ring and "What should we build?", and the VioletOS emulator docked at
// the right. It comes in at an angle and turns flatter as it settles; on a desktop it leans a little after the pointer. Only transforms and opacity
// move (one composited layer and its shadow); nothing here reads layout, and the page's scroll loop only hands over two numbers (update).
import '@fontsource-variable/space-grotesk';
import { ring } from './osagent.js';
import { still } from './kit.js';
import './macfloat.css';

const I = {
  flag: '<path d="M6.5 20.5v-16M6.5 4.5h11l-2.2 4 2.2 4h-11"/>', plus: '<path d="M12 6v12M6 12h12"/>', pen: '<path d="M12 5H7.6A2.6 2.6 0 005 7.6v8.8A2.6 2.6 0 007.6 19h8.8a2.6 2.6 0 002.6-2.6V12"/><path d="M10.5 13.5l.6-2.7 7-7a1.5 1.5 0 012.1 2.1l-7 7z"/>',
  grid: '<rect x="4.5" y="4.5" width="6" height="6" rx="1.4"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.4"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.4"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.4"/>',
  mic: '<rect x="9.5" y="4" width="5" height="10" rx="2.5"/><path d="M6.5 11.5a5.5 5.5 0 0011 0M12 17v3"/>', side: '<rect x="4" y="5" width="16" height="14" rx="2.6"/><path d="M9.5 5v14"/>',
  phone: '<rect x="7.5" y="3" width="9" height="18" rx="2.4"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4M6 6l1.7 1.7M16.3 16.3L18 18M18 6l-1.7 1.7M7.7 16.3L6 18"/>',
  power: '<path d="M12 4v7.5"/><path d="M7.4 7.2a6.5 6.5 0 109.2 0"/>', down: '<path d="M7 10l5 5 5-5"/>',
};
const svg = (k, cls = '') => `<svg class="mf-i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const waves = '<span class="mf-wave" aria-hidden="true">' + [5, 9, 13, 8, 11, 6].map((h) => `<i style="--h:${h}"></i>`).join('') + '</span>';
const ASK = 'Build a camera app';
const MODELS = ['On this Mac', 'ChatGPT', 'Claude'];   /* (the app's own picker, AgentState.swift: a model on the Mac, or your own plan) */
const CHATS = [['A camera app', 'Mission · now', 1], ['A moon lander with real gravity', 'yesterday', 0], ['Habit tracker colours', '3 days ago', 0], ['A messages app', 'Mission · 6 days ago', 1]];

const HTML = `<figure class="mf" aria-label="Violet Agent on the Mac: the sidebar, a new chat, and the VioletOS emulator"><div class="mf-fly"><div class="mf-shadow"></div><div class="mf-win">
  <aside class="mf-side"><div class="mf-lights"><i></i><i></i><i></i><span>${svg('side')}</span></div>
    <p class="mf-row on">${svg('pen')}<span>New chat</span></p><p class="mf-row">${svg('flag')}<span>Missions</span></p><p class="mf-row">${svg('grid')}<span>Your apps</span><em>2</em></p>
    <h6>Chats</h6>${CHATS.map(([n, d, m]) => `<p class="mf-chat"><span>${m ? svg('flag') : ''}${n}</span><small>${d}</small></p>`).join('')}</aside>
  <section class="mf-main"><div class="mf-top"><b class="mf-seg"><u>Agent</u><s>Violet phone</s></b><span class="mf-rk">${svg('phone')}</span><span class="mf-rk">${svg('gear')}</span></div>
    <div class="mf-c"><canvas class="mf-ring" width="240" height="240" aria-hidden="true"></canvas><h3>What should we build?</h3>
      <div class="mf-comp"><p class="mf-ask"><span class="mf-typed"></span><i class="mf-caret"></i><span class="mf-hint">Ask Violet</span></p>
        <div class="mf-tools"><span class="mf-plus">${svg('plus')}</span><span class="mf-model"><span class="mf-cyc">${MODELS.map((n) => `<span>${n}</span>`).join('')}</span>${svg('down')}</span>${svg('mic', 'mf-mic')}<span class="mf-send">${waves}</span></div></div>
      <div class="mf-chips"><span>${svg('flag')}A camera app <em>450 pt</em></span><span>${svg('flag')}A messages app <em>400 pt</em></span></div></div></section>
  <aside class="mf-emu"><div class="mf-eh"><p>Phone<small>VioletOS emulator · live</small></p><span class="mf-rk">${svg('power')}</span></div>
    <div class="mf-dev"><div class="mf-scr"><div class="mf-os"><img class="mf-home" data-src="/screens/os/home-build.png" alt="" decoding="async"><img class="mf-tile" data-src="/screens/os/tile-camera.png" alt="" decoding="async"></div></div></div>
    <div class="mf-pb"><p><span class="mf-pn">Home</span><small class="mf-stg">Ready</small></p><i class="mf-prog"><b></b></i></div></aside>
</div></div></figure>`;

const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

export function macFloat(host = document.body) {
  host.insertAdjacentHTML('beforeend', HTML);
  const el = host.lastElementChild, fly = el.querySelector('.mf-fly'), cv = el.querySelector('.mf-ring'), g = cv.getContext('2d'), R = ring(90);
  const typed = el.querySelector('.mf-typed'), cyc = el.querySelector('.mf-cyc'), prog = el.querySelector('.mf-prog b'), stg = el.querySelector('.mf-stg'), pn = el.querySelector('.mf-pn');
  let W = 0, H = 0, phone = false, ww = 0, wh = 0, cx = 0, cy = 0, warmed = false, shown = false, raf = 0, last = 0, t0 = 0;
  let tf = 0, odd = false, mk = 0, side = -1, px = 0, py = 0, tx = 0, ty = 0, typedN = -1, modelK = -1, stage = '', progK = -1, drawn = '';
  const cls = {}; const flag = (name, on) => { if (cls[name] === on) return; cls[name] = on; el.classList.toggle(name, on); };
  const warm = () => { if (warmed) return; warmed = true; el.querySelectorAll('img[data-src]').forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); if (im.decode) im.decode().catch(() => {}); }); size(); };
  // where the window stands: on a phone it is wider than the page and stands to the right, so the sidebar's edge is cut by the page's left edge
  // while the chat and the emulator are whole, over the words' box at the foot; on a desktop it stands at the left, the box beside it
  function size() { const w = innerWidth, h = innerHeight; if (w === W && h === H) return; W = w; H = h; phone = w <= 820;
    if (phone) { const top = 78, foot = 172, room = h - top - foot; ww = Math.min(w * 1.1, 560); wh = Math.max(300, Math.min(room * 0.86, ww * 0.87)); cx = w - 7 - ww / 2; cy = top + room / 2; }
    else { ww = Math.min(w * 0.53, 940, (h - 200) * 1.52); wh = ww / 1.52; cx = Math.max(w * 0.305, ww / 2 + 32); cy = h * 0.5 + 8; }
    flag('mf-ph', phone); fly.style.width = `${ww.toFixed(1)}px`; fly.style.height = `${wh.toFixed(1)}px`; el.style.perspective = `${phone ? 1150 : 1700}px`; el.style.perspectiveOrigin = `${cx.toFixed(0)}px ${cy.toFixed(0)}px`; drawn = ''; }
  const focus = () => ({ left: cx - ww / 2, top: cy - wh / 2, right: cx + ww / 2, bottom: cy + wh / 2, width: ww, height: wh });
  // the pose: e is how far it is from its place (0 there, 1 gone). Coming (from the leaderboard) it rises from below, far and turned; going (to the
  // order) it leaves upward, turned the other way. At rest a few degrees are left, so it still stands in the space
  function pose(now) { const e = 1 - mk, k = e * e * (3 - 2 * e), sgn = phone ? -1 : 1, restY = (phone ? 6 : 6.5) * sgn, restX = phone ? 2.2 : 2.4, come = side <= 0;
    let ry = restY + (come ? (phone ? 30 : 34) * sgn : -(phone ? 22 : 24) * sgn) * k, rx = restX + (come ? 15 : -12) * k, y = (come ? 0.36 : -0.3) * H * k, z = -(phone ? 300 : 420) * k, x = (come ? 0.05 : -0.04) * W * k * sgn;
    if (!still) { const f = mk * mk; if (!phone) { ry += tx * 4.5 * f; rx -= ty * 3.2 * f; x += tx * 5 * f; } const s = now / 1000; y += Math.sin(s * 0.9) * (phone ? 2.4 : 3.2) * f; ry += Math.sin(s * 0.55 + 1) * 0.7 * f; rx += Math.sin(s * 0.7) * 0.35 * f; }
    return `translate3d(${(cx - ww / 2 + x).toFixed(1)}px, ${(cy - wh / 2 + y).toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`; }
  // the window's own little film, on its own clock: you ask, the agent builds, the app lands on the emulator's Home
  function film(ts, dt, now) {
    const T = ((ts % 12.4) + 12.4) % 12.4, n = Math.max(0, Math.min(ASK.length, Math.floor((T - 0.9) * 13))), sent = T >= 3.5, built = T >= 7.6 && T < 11.6, building = sent && T < 7.6, shownN = sent ? 0 : n;
    if (shownN !== typedN) { typedN = shownN; typed.textContent = ASK.slice(0, shownN); flag('mf-typing', shownN > 0); }
    const m = Math.floor(ts / 2.2) % MODELS.length; if (m !== modelK) { modelK = m; cyc.style.transform = `translate3d(0, ${(-m * 100 / MODELS.length).toFixed(3)}%, 0)`; }
    const sg = building ? (T < 5 ? 'Writing it' : T < 6.5 ? 'Building it' : 'Installing it') : built ? 'On the emulator' : 'Ready';
    if (sg !== stage) { stage = sg; stg.textContent = sg; pn.textContent = building ? 'Building Camera' : built ? 'Camera' : 'Home'; flag('mf-building', building); flag('mf-built', built); }
    const pk = building ? Math.round(Math.max(0.05, Math.min(1, (T - 3.5) / 4.1)) * 200) : built ? 200 : 0; if (pk !== progK) { progK = pk; prog.style.transform = `scaleX(${(pk / 200).toFixed(3)})`; }
    const typing = shownN > 0 && shownN < ASK.length; R.set(building ? 'think' : typing ? 'listen' : 'idle'); R.push(typing ? 0.3 + 0.4 * Math.abs(Math.sin(now * 0.0081)) : 0); R.step(dt);
    g.clearRect(0, 0, 240, 240); R.draw(g, 120, 120, 230, '#0f0f0f', 1); R.draw(g, 120, 120, 230, '#0f0f0f', 0.6);
  }
  function frame(now) { raf = 0; if (!shown) return; const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    const k = 1 - Math.exp(-dt * 5); tx += (px - tx) * k; ty += (py - ty) * k;
    const tr = pose(now); if (tr !== drawn) { drawn = tr; fly.style.transform = tr; }
    // while the window is on its way nothing in it is drawn again: the way in is one layer moving. Its film plays once it stands (the ring at 30 a second)
    if (mk > 0.985) { if (!tf) tf = now; odd = !odd; if (odd) film((now - tf) / 1000, Math.min(0.05, dt * 2), now); } else if (mk < 0.5) tf = 0;
    raf = requestAnimationFrame(frame); }
  function stillDraw() { fly.style.transform = pose(0); typed.textContent = ''; flag('mf-built', true); stg.textContent = 'On the emulator'; pn.textContent = 'Camera'; prog.style.transform = 'scaleX(1)'; R.step(0.016); g.clearRect(0, 0, 240, 240); R.draw(g, 120, 120, 230, '#0f0f0f', 1); R.draw(g, 120, 120, 230, '#0f0f0f', 0.6); }
  if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', (e) => { if (!shown || !W) return; px = (e.clientX / W - 0.5) * 2; py = (e.clientY / H - 0.5) * 2; }, { passive: true });
  /** vis: how much of the section is in (0 … 1, the page's own spring); d: where the page is from the section (under 0 before it, over 0 past it) */
  function update(vis, d = 0) {
    if (vis < 0.002) { if (shown) { shown = false; el.style.visibility = 'hidden'; el.style.opacity = '0'; if (raf) { cancelAnimationFrame(raf); raf = 0; } last = 0; mk = 0; } return; }
    warm(); size(); if (d < -0.02) side = -1; else if (d > 0.02) side = 1; mk = Math.min(1, vis);
    const o = sm(mk * 2.4).toFixed(3); if (el.style.opacity !== o) el.style.opacity = o;
    if (!shown) { shown = true; el.style.visibility = 'visible'; t0 = performance.now(); tf = 0; R.step(0.016); g.clearRect(0, 0, 240, 240); R.draw(g, 120, 120, 230, '#0f0f0f', 1); R.draw(g, 120, 120, 230, '#0f0f0f', 0.6);   /* (the ring stands in the window as it comes) */ typedN = modelK = progK = -1; stage = ''; drawn = ''; }
    if (still) stillDraw(); else if (!raf) raf = requestAnimationFrame(frame);
  }
  return { el, update, focus, warm };
}
