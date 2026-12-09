// (round 206) Violet Agent on the Mac, as a working window instead of four pictures (the owner: "swiping through the images is super weird … it
// should be a demo of the product itself"). It is the companion's own layout (companion/mac screenshots and its Studio canvas, "Application · the
// Mac chat window"): the sidebar, Agent | Violet phone, the ring, the composer with its model. Four views, one per stage, crossfaded by the scroll;
// the view in front plays on its own clock: the question being typed, the phone pairing, the build ticking through, the app landing in Your apps.
import { ring } from './osagent.js';
import './macdemo.css';

const I = {
  chat: '<path d="M5 5.5h14v10H10l-5 4z"/>', flag: '<path d="M6.5 20.5v-16M6.5 4.5h11l-2.2 4 2.2 4h-11"/>', phone: '<rect x="7.5" y="3" width="9" height="18" rx="2.4"/>',
  grid: '<rect x="4.5" y="4.5" width="6" height="6" rx="1.6"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.6"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.6"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.6"/>',
  plus: '<path d="M12 6v12M6 12h12"/>', mic: '<rect x="9.5" y="4" width="5" height="10" rx="2.5"/><path d="M6.5 11.5a5.5 5.5 0 0011 0M12 17v3"/>', side: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M9.5 5v14"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M6 18l1.6-1.6M16.4 7.6L18 6"/>', check: '<path d="M6 12.5l4 4 8-9"/>',
  you: '<circle cx="12" cy="9" r="3.4"/><path d="M5.5 19.5c1.4-3.2 3.8-4.6 6.5-4.6s5.1 1.4 6.5 4.6"/>', sun: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2"/>',
};
const svg = (k, cls = '') => `<svg class="mw-i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const waves = '<span class="mw-wave" aria-hidden="true">' + [5, 9, 13, 8, 11, 6].map((h) => `<i style="--h:${h}"></i>`).join('') + '</span>';

// a pairing code: 25 modules, the three corner squares, the rest from a fixed seed (it is a picture of a code, it opens nothing)
function qr() { let s = 7, out = ''; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), N = 25, fin = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!fin(x, y) && rnd() < 0.48) out += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`;
  for (const [x, y] of [[0, 0], [N - 7, 0], [0, N - 7]]) out += `<path fill-rule="evenodd" d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  return `<svg class="mw-qr" viewBox="-1 -1 ${N + 2} ${N + 2}" aria-hidden="true">${out}</svg>`; }

const MODELS = ['Violet with ChatGPT', 'Violet with Claude', 'Violet with Codex', 'Violet on this Mac'];
const ASK = 'A camera app that keeps my pictures on the phone';

const HTML = `<figure class="st-macwin mw" aria-label="Violet Agent on the Mac, at work" data-step="0">
  <div class="mw-top"><i></i><i></i><i></i><span class="mw-tog">${svg('side')}</span><div class="mw-seg"><b>Agent</b><span>Violet phone</span></div><span class="mw-tr">${svg('phone')}${svg('gear')}</span></div>
  <div class="mw-body">
    <aside class="mw-side">
      <p class="mw-row sel">${svg('chat')}New chat</p><p class="mw-row">${svg('flag')}Missions</p><p class="mw-row">${svg('grid')}Your apps<em>2</em></p>
      <p class="mw-sub mw-cam" data-at="2.6" data-v="2">Camera<u><b></b></u></p>
      <p class="mw-sub">Habit tracker<kbd>Needs you</kbd></p>
      <h6>Chats</h6>
      <p class="mw-chat mw-cam" data-at="0.3" data-v="2">A camera app<small>Mission · now</small></p>
      <p class="mw-chat">A moon lander with real gravity<small>yesterday</small></p><p class="mw-chat">Habit tracker colours<small>3 days ago</small></p><p class="mw-chat">What can my phone run<small>6 days ago</small></p>
      <footer><span class="mw-pair" data-at="3.1" data-v="1">${svg('phone')}<b>Moto G Play</b><small>paired</small></span><span class="mw-you">${svg('you')}<b>You</b><small>ChatGPT · signed in</small></span></footer>
    </aside>
    <div class="mw-main">
      <section class="mw-v" data-v="0">
        <canvas class="mw-ring" width="240" height="240" aria-hidden="true"></canvas>
        <h3>What should we make?</h3>
        <div class="mw-comp" data-focus><p class="mw-ask"><span class="mw-typed"></span><i class="mw-caret"></i><span class="mw-ph">Ask Violet</span></p>
          <div class="mw-tools">${svg('plus', 'mw-plus')}<span class="mw-model"><span>${MODELS[0]}</span></span>${svg('mic')}<span class="mw-send">${waves}</span></div></div>
        <div class="mw-chips"><span>${svg('flag')}A camera app <em>450 pt</em></span><span>${svg('flag')}A messages app <em>400 pt</em></span><span>${svg('flag')}Whatever you want on it <em>300 pt</em></span></div>
      </section>
      <section class="mw-v mw-pairv" data-v="1">
        <h3>Pair your Violet phone</h3><p class="mw-lede">Scan this code with your phone. You do it once.</p>
        <div class="mw-seg2"><b>Your phone</b><span>The emulator</span></div>
        <div class="mw-code" data-focus>${qr()}<i class="mw-scan"></i><span class="mw-ok" data-at="3.1">${svg('check')}Paired</span></div>
        <p class="mw-steps">On your phone <b>Ask the agent</b> then <b>Scan the Mac’s code</b></p>
      </section>
      <section class="mw-v" data-v="2">
        <div class="mw-mission" data-at="0"><span>${svg('flag')}</span><p><small>Mission taken on · Apps</small>A camera app</p><b>450<small>pt</small></b><kbd><i></i>Building</kbd></div>
        <p class="mw-me" data-at="0.25">Mission: A camera app. An app to take, keep and show pictures. Build it for my phone, then tell me how to share it to the store.</p>
        <div class="mw-reply" data-at="0.8"><canvas class="mw-ring2" width="64" height="64" aria-hidden="true"></canvas><p>Taking it on. Nothing in the store does this yet, so I’m making Camera: an app to take, keep and show pictures. Watch it come up on your phone.</p></div>
        <div class="mw-build" data-at="1.4" data-focus-m><p class="mw-bh"><i class="mw-spin"></i><b>Building</b> Camera<span class="mw-secs">0s</span></p>
          <p class="mw-step" data-at="1.7" data-done="2.4">Looked in the store: nothing like it<i>${svg('check')}</i></p>
          <p class="mw-step" data-at="2.4" data-done="3.8">Writing it<i>${svg('check')}</i></p>
          <p class="mw-step" data-at="3.8" data-done="5.0">On your phone<i>${svg('check')}</i></p>
          <p class="mw-keys" data-at="2.6"><kbd>${svg('phone')}Watch it on the phone</kbd><span>Stop</span></p></div>
        <div class="mw-comp mw-low" data-focus><p class="mw-ask"><span class="mw-ph">Ask Violet</span></p><div class="mw-tools">${svg('plus', 'mw-plus')}<span class="mw-model mw-cycle">${MODELS.map((m) => `<span>${m}</span>`).join('')}</span>${svg('mic')}<span class="mw-send">${waves}</span></div></div>
      </section>
      <section class="mw-v" data-v="3">
        <h2>Your apps</h2><p class="mw-lede">Every app on your phone: the ones your agent made, and the ones Violet comes with.</p>
        <h6>Made by your agent</h6>
        <div class="mw-made"><div class="mw-tile mw-new" data-focus data-at="0.2"><span class="mw-ic">C</span><i class="mw-st"><i class="mw-spin"></i>${svg('check')}</i><b>Camera</b><small class="mw-a">Building it for your phone</small><small class="mw-b">Done · on your phone</small><u><b></b></u></div>
          <div class="mw-tile" data-at="0.35"><span class="mw-ic">M</span><i class="mw-st on">${svg('check')}</i><b>Moon lander</b><small>Done · on your phone</small></div>
          <div class="mw-tile" data-at="0.5"><span class="mw-ic">H</span><kbd>Needs you</kbd><b>Habit tracker</b><small>Stopped on an error</small></div></div>
        <h6>On your phone</h6>
        <div class="mw-phone">${['Music', 'Recorder', 'Compass', 'Calculator', 'Notes', 'Maps', 'Health', 'Chess'].map((n, k) => `<span data-at="${(0.6 + k * 0.06).toFixed(2)}">${n}</span>`).join('')}</div>
      </section>
    </div>
  </div>
</figure>`;

export function macDemo(host = document.body) {
  host.insertAdjacentHTML('beforeend', HTML); const el = host.lastElementChild, views = [...el.querySelectorAll('.mw-v')], R = ring(90), R2 = ring(60);
  const cv = el.querySelector('.mw-ring'), g = cv.getContext('2d'), cv2 = el.querySelector('.mw-ring2'), g2 = cv2.getContext('2d'), typed = el.querySelector('.mw-typed'), secs = el.querySelector('.mw-secs');
  const timed = [...el.querySelectorAll('[data-at]')], cycle = el.querySelector('.mw-cycle');
  let cur = -1, t0 = 0, last = 0, tl = 0;
  // (round 210, the owner: "the app inside of the window and a video that plays the demo of how it works … start with talking to the agent") the views
  // play one after another on the window's own clock, as a film would: the question typed, the build, the app in Your apps; then again
  const SEQ = [[0, 5.4], [2, 7.8], [3, 4.8]], X = 0.55, LOOP = SEQ.reduce((a, b) => a + b[1], 0);
  const focus = () => { const v = views[cur] || views[0], f = v && v.querySelector('[data-focus]'); return f ? f.getBoundingClientRect() : null; };
  // q: where the page is among the four stages (0 to 3, between them on the way); vis: how much of the window is in
  function update(q, vis, now = performance.now() / 1000) {
    const dt = last ? Math.min(0.05, now - last) : 0; last = now; if (vis < 0.002) { if (cur !== -1) views.forEach((v) => { v.style.visibility = 'hidden'; }); cur = -1; tl = 0; return; } tl += dt;   /* (a view's own visibility would show through the hidden window)*/
    let u = tl % LOOP, i = 0; while (u >= SEQ[i][1]) { u -= SEQ[i][1]; i++; } const a = SEQ[i][0], nx = SEQ[(i + 1) % SEQ.length][0], fx = Math.max(0, Math.min(1, (u - (SEQ[i][1] - X)) / X)), f = fx * fx * (3 - 2 * fx);
    if (a !== cur) { cur = a; t0 = now - u; el.dataset.step = String(a); views.forEach((v, k) => v.classList.toggle('cur', k === a)); }
    const ts = now - t0;
    views.forEach((v, k) => { const e = k === a ? 1 - f : k === nx ? f : 0; v.style.opacity = e.toFixed(3); v.style.visibility = e > 0.002 ? 'visible' : 'hidden'; v.style.transform = `translate3d(0, ${((k === a ? -f : k === nx ? 1 - f : 0) * 14).toFixed(1)}px, 0)`; });
    for (const x of timed) { const own = x.dataset.v != null ? +x.dataset.v : +(x.closest('.mw-v')?.dataset.v ?? -1), on = own === cur ? ts >= +x.dataset.at : own < cur && x.dataset.v != null; x.classList.toggle('in', on); if (x.dataset.done) x.classList.toggle('done', own === cur && ts >= +x.dataset.done); }
    if (cur === 0) { const n = Math.max(0, Math.min(ASK.length, Math.floor((ts - 0.7) * 24))); if (typed.textContent.length !== n) typed.textContent = ASK.slice(0, n); el.classList.toggle('mw-typing', n > 0); R.set(n > 0 && n < ASK.length ? 'listen' : 'idle'); R.push(n > 0 && n < ASK.length ? 0.3 + 0.4 * Math.abs(Math.sin(now * 8.1)) : 0); R.step(dt); g.clearRect(0, 0, 240, 240); R.draw(g, 120, 120, 230, '#0f0f0f', 1); R.draw(g, 120, 120, 230, '#0f0f0f', 0.6); }
    if (cur === 2) { R2.set(ts < 5 ? 'think' : 'idle'); R2.step(dt); g2.clearRect(0, 0, 64, 64); R2.draw(g2, 32, 32, 64, '#0f0f0f', 1); const s = Math.max(0, Math.floor(ts - 1.4)); secs.textContent = ts < 5 ? `${s}s` : '4s'; el.classList.toggle('mw-built', ts >= 5);
      const m = Math.floor(Math.max(0, ts - 1) / 1.6) % MODELS.length; if (cycle.dataset.m !== String(m)) { cycle.dataset.m = String(m); cycle.style.setProperty('--m', m); } }
    el.classList.toggle('mw-landed', cur === 3 && ts >= 1.3);
    // on a phone the window keeps a desktop's width and goes sideways so the step's part stands in the middle of the screen
    if (innerWidth <= 820) { const v = views[cur], f = v && (v.querySelector('[data-focus-m]') || v.querySelector('[data-focus]')); if (f && (el.dataset.pan !== String(cur) || ts < 0.2)) { const wr = el.getBoundingClientRect(), fr = f.getBoundingClientRect(), sx = wr.width / el.offsetWidth || 1, mid = (fr.left - wr.left + fr.width / 2) / sx, tx = Math.max(innerWidth - el.offsetWidth - 10, Math.min(10, innerWidth / 2 - mid)); el.style.translate = `${tx.toFixed(0)}px 0`; el.dataset.pan = String(cur); } }
    else if (el.style.translate) el.style.translate = '';
  }
  return { el, update, focus };
}
