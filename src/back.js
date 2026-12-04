// Design your phone's back, in the page: choose one of the drawings, draw your own (mirrored), say what you want, or
// give a picture. Whatever it is, the laser writes it onto the handset on the stage, line by line from the top, and
// the handset can be turned by hand. What you make is kept for the order (and for the full designer at /laser/).
import { BACKS } from './patterns.js';
import { drawDesign, TW, TH, PLATE, mark, RINGS, wordmark } from './model.js';
import { $, $$, clamp, still } from './kit.js';

const KEEP = 'violet-back';
// which drawing a wish is nearest to (the agent is not connected to this page: it chooses among the drawings)
const WISH = [[/mountain|ridge|peak|alp|hill|range/, ['relief', 'ridges', 'survey']], [/sea|coast|island|shore|ocean|bay|lake|water/, ['coast', 'isobath']], [/river|delta|stream|flow/, ['delta', 'tangle']], [/city|street|town|plan|field|farm|land/, ['parcels', 'plan']],
  [/circuit|chip|board|kernel|code/, ['circuit']], [/moon|planet|orbit|star|space/, ['orbit']], [/dot|halftone|ball|sphere/, ['halftone']], [/map|contour|line|topo/, ['survey', 'contour', 'isobath']], [/rock|stone|fault|crystal|sharp/, ['strata']]];

export function backAct(phone, act, pose) {
  const root = act.el, panel = $('#back-panel', root), pad = $('#back-pad', root), line = $('#back-line', root), note = $('#back-note', root), modes = $$('#back-modes button', root);
  const art = document.createElement('canvas'); art.width = TW; art.height = TH; const ac = art.getContext('2d');
  let thumbs = null, lz = 1, running = false, turn = 0, vel = 0, down = false, lx = 0, mode = 'pick', picked = 0, seenOnce = false;
  const show = (cv, { write = true, keep = true } = {}) => { const i = phone.addDesign(cv); phone.setDesign(i, { user: true }); if (write && !still) { lz = 0.003; running = true; } else lz = 1; turn *= 0.2; if (keep) { try { localStorage.setItem(KEEP, cv.toDataURL('image/png')); } catch { /* no room */ } } };
  const pick = (i, opts) => { picked = i; const cv = thumbs[i].full; show(cv, opts); $$('.back-thumbs button', panel).forEach((b, j) => b.setAttribute('aria-pressed', j === i)); note.textContent = BACKS[i].name.toLowerCase(); };

  const PANELS = {
    pick() { panel.innerHTML = '<div class="back-thumbs" role="group" aria-label="Drawings"></div>'; const box = panel.firstChild;
      thumbs = thumbs || BACKS.map((d) => ({ full: drawDesign(d) }));
      thumbs.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', BACKS[i].name); b.setAttribute('aria-pressed', i === picked); const c = document.createElement('canvas'); c.width = 160; c.height = 364; c.getContext('2d').drawImage(t.full, 0, 0, 160, 364); b.append(c); b.addEventListener('click', () => pick(i)); box.append(b); }); },
    draw() { panel.innerHTML = '<div class="back-draw"><canvas aria-label="Draw here: what you draw is mirrored"></canvas><p class="print">draw here. it is mirrored left to right, and written onto the phone as you go.</p><button type="button" class="link" id="back-clear">start again</button></div>';
      const cv = $('canvas', panel), c = cv.getContext('2d'); ac.fillStyle = PLATE; ac.fillRect(0, 0, TW, TH);
      const paint = () => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w) { cv.width = w; cv.height = h; } c.clearRect(0, 0, w, h); c.drawImage(art, 0, 0, w, h); c.strokeStyle = 'rgba(236,234,226,0.25)'; c.lineWidth = d; for (const r of RINGS) { c.beginPath(); c.arc((r.x / TW) * w, (r.y / TH) * h, (r.r / TW) * w, 0, 7); c.stroke(); } };
      const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * TW, ((e.clientY - r.top) / r.height) * TH]; }; let last = null;
      const seg = (a, b) => { ac.strokeStyle = mark(0.6); ac.lineWidth = 5; ac.lineCap = 'round'; for (const m of [(p) => p, ([x, y]) => [TW - x, y]]) { const p = m(a), q = m(b); ac.beginPath(); ac.moveTo(p[0], p[1]); ac.lineTo(q[0], q[1]); ac.stroke(); } };
      const push = (keep) => { const out = document.createElement('canvas'); out.width = TW; out.height = TH; const oc = out.getContext('2d'); oc.drawImage(art, 0, 0); wordmark(oc); show(out, { write: false, keep }); paint(); };
      cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); last = at(e); seg(last, last); push(false); });
      cv.addEventListener('pointermove', (e) => { if (!last) return; const p = at(e); seg(last, p); last = p; push(false); });
      const up = () => { if (last) { last = null; push(true); note.textContent = 'your own drawing'; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      $('#back-clear', panel).addEventListener('click', () => { ac.fillStyle = PLATE; ac.fillRect(0, 0, TW, TH); push(false); }); requestAnimationFrame(paint); push(false); },
    say() { panel.innerHTML = '<label class="back-say"><span>Make it</span><input type="text" maxlength="40" value="a coast with islands" spellcheck="false" autocomplete="off" aria-label="What should be on the back"></label><p class="print" id="back-said">press return. the agent is not connected to this page yet: it chooses the nearest of the drawings.</p>';
      const inp = $('input', panel), go = () => { const t = inp.value.toLowerCase(), hit = WISH.find(([re]) => re.test(t)); let ids = hit ? hit[1] : BACKS.map((b) => b.id); ids = ids.filter((id) => BACKS.some((b) => b.id === id)); if (!ids.length) ids = BACKS.map((b) => b.id);
        let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const i = BACKS.findIndex((b) => b.id === ids[h % ids.length]); thumbs = thumbs || BACKS.map((d) => ({ full: drawDesign(d) })); picked = i; show(thumbs[i].full); note.textContent = BACKS[i].name.toLowerCase(); $('#back-said', panel).textContent = `it chose “${BACKS[i].name.toLowerCase()}”. the agent is not connected to this page yet: it chooses the nearest of the drawings.`; };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); inp.focus({ preventScroll: true }); },
    file() { panel.innerHTML = '<label class="back-file"><input type="file" accept="image/*"><span class="key">choose a picture</span></label><p class="print">it is turned into dots of light marks. nothing is sent anywhere: the picture stays in this browser.</p>';
      $('input', panel).addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { const t = document.createElement('canvas'); t.width = TW / 8; t.height = TH / 8; const tc = t.getContext('2d'), k = Math.max(t.width / im.width, t.height / im.height); tc.drawImage(im, (t.width - im.width * k) / 2, (t.height - im.height * k) / 2, im.width * k, im.height * k);
          const d = tc.getImageData(0, 0, t.width, t.height).data, out = document.createElement('canvas'); out.width = TW; out.height = TH; const oc = out.getContext('2d'); oc.fillStyle = PLATE; oc.fillRect(0, 0, TW, TH); oc.fillStyle = mark(0.6);
          for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) { const j = (y * t.width + x) * 4, l = (0.3 * d[j] + 0.59 * d[j + 1] + 0.11 * d[j + 2]) / 255, r = 4.4 * Math.pow(l, 0.9); if (r > 0.5) { oc.beginPath(); oc.arc(x * 8 + 4 + (y % 2 ? 4 : 0), y * 8 + 4, r, 0, 7); oc.fill(); } }
          wordmark(oc); show(out); note.textContent = 'your picture'; URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(f); }); },
  };
  const setMode = (m) => { mode = m; modes.forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m)); PANELS[m](); };
  modes.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.m)));
  $('#back-again', root).addEventListener('click', () => { if (!still) { lz = 0.003; running = true; } });
  // the handset turns under the hand
  pad.addEventListener('pointerdown', (e) => { down = true; lx = e.clientX; pad.setPointerCapture(e.pointerId); });
  pad.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - lx; lx = e.clientX; turn += dx * 0.008; vel = dx * 0.008 * 60; });
  const up = () => { down = false; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  setMode('pick');

  act.onTick = (q, T, dt) => {
    if (q < 0) return;
    if (!seenOnce) { seenOnce = true; const kept = (() => { try { return localStorage.getItem(KEEP); } catch { return null; } })(); if (!kept) pick(0, { keep: false }); else { lz = 0.003; running = !still; } }
    if (running) { lz = Math.min(1, lz + dt / 3.2); if (lz >= 1) running = false; }
    if (!down) { turn += vel * dt; vel *= Math.exp(-dt * 3); }
    T.laser = lz; T.ry += turn; if (line) line.textContent = String(Math.round(clamp(lz) * TH)).padStart(4, '0');
  };
}
