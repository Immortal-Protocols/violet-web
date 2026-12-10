// A handset for a page of its own (round 77): the real one (phone.js) on a canvas, its screen drawn by the run (agent.js) at any moment.
// Includes lazy sky backdrop import, idle throttling ('slow' / 'rest' / 'pause'), document.hidden guard, and dirty-checked screen redraws.
import { createPhone } from './phone.js';
import { screenPlayer, setAccent, setThemed, setStudio, onAsset } from './agent.js';
import { onLook, osTheme } from './look.js';
import { frame, wake } from './kit.js';

export const POSE = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, edge: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, lv: 0.42, melt: 0, chipl: 0, alert: 0, light: 1, rim: 1, env: 0, laser: 0, spin: 0, face: 0, a: 1 };

export function handset(canvas, { fix = null, maxPixels = 0, antialias = true, maxRatio = 2, minRatio = 1.4, preloadMedia = true } = {}) {
  const phone = createPhone(canvas, { shadows: false, antialias, preloadMedia }), play = screenPlayer({ preloadMedia }); phone.skipIntro();
  const api = { phone, pose: { a: 0 }, t: 0, onFrame: null, onDraw: null, look: null, idle: false, isIdle: null };
  let restDrawn = false, wasScreenVis = true;
  onAsset(() => { restDrawn = false; wake(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { restDrawn = false; wake(); } });
  onLook((L) => { restDrawn = false; const Lk = fix ? fix(L) : L; api.look = Lk; phone.setMode(Lk); setAccent(Lk.accent, Lk.ground); const stu = !!osTheme()?.studio || L.layouts.design === 'studio'; phone.osTheme(stu ? null : osTheme()); setThemed(!!osTheme() && !stu); setStudio(stu); phone.light = L.layouts.light || 'studio'; phone.frost = L.layouts.xray === 'glass' ? 1 : 0; wake(); });
  let sized = '', less = 1, sharp = false, lastIdleDraw = 0; const top = Math.min(window.devicePixelRatio || 1, maxRatio), ratioFor = (w, h) => (maxPixels ? Math.max(Math.min(top, minRatio), Math.min(top, Math.sqrt((maxPixels * (sharp ? 1.3 : 1)) / (w * h)) * less)) : top);
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight, key = `${w}x${h}x${less}x${sharp}`; if (w && h && key !== sized) { sized = key; phone.resize(w, h, ratioFor(w, h)); api.ratio = ratioFor(w, h); } };
  api.sharp = (v) => { sharp = !!v; };
  api.ease = () => { if (maxPixels && api.ratio > minRatio) { less *= 0.9; return true; } return false; };
  phone.onScreen = (c) => play(c, api.t); api.play = play;
  frame((time, dt) => {
    if (api.idle || document.hidden || window.__violetWalletOpen) return 'sleep';
    const idleMode = api.placed && api.isIdle ? api.isIdle() : false;
    if (idleMode === 'pause') return 'sleep';
    if (idleMode === 'rest') {
      const screenDirty = phone.screenVisible !== false && play.needsRedraw && play.needsRedraw(api.t, true);
      if (restDrawn && !screenDirty) return 'sleep';
      restDrawn = true;
    } else {
      restDrawn = false;
      if (idleMode === 'slow') {
        const now = performance.now();
        if (now - lastIdleDraw < 100) return 'slow';
        lastIdleDraw = now;
      }
    }
    size();
    if (api.onFrame) api.onFrame(time, dt);
    if (api.skipRender) return idleMode === 'slow' ? 'slow' : idleMode === 'rest' ? 'sleep' : undefined;
    Object.assign(phone.target, POSE, api.pose);
    if (!api.placed && api.onFrame) { api.placed = true; phone.snap(); }
    phone.rawScreen(true); phone.glare = 0.1; api.fr = (api.fr || 0) + 1;
    const xfLive = play.S && play.S.xf != null && play.S.xf < 1;
    const cutDue = play.isCut && play.isCut(api.t);
    const becomingVis = !wasScreenVis && (phone.screenVisible !== false || (api.pose.face || 0) > 0.004 || (phone.solid || 0) > 0.004);
    if (becomingVis && play.S) play.S.skipXf = true;
    const canDrawScreen = phone.screenVisible !== false || becomingVis;
    const screenDue = api.fr === 1 || cutDue || becomingVis || idleMode === 'rest' || (window.innerWidth < 821 ? api.fr % 2 === 1 : (xfLive || dt > 0.012 || api.fr % 2));
    if (screenDue && canDrawScreen && (!play.needsRedraw || play.needsRedraw(api.t, idleMode === 'rest'))) phone.redrawScreen();
    phone.frame(dt);
    const nowVis = phone.screenVisible !== false;
    if (!wasScreenVis && nowVis) {
      if (play.S) play.S.skipXf = true;
      if (play.needsRedraw && play.needsRedraw(api.t, false)) { restDrawn = false; wake(); }
    }
    wasScreenVis = nowVis;
    api.onDraw?.();
    if (idleMode === 'slow') return 'slow';
    if (idleMode === 'rest') {
      const stillDirty = phone.screenVisible !== false && play.needsRedraw && play.needsRedraw(api.t, true);
      return stillDirty ? undefined : 'sleep';
    }
  });
  return api;
}

export function backdrop(flat = 0.7) {
  const host = document.createElement('div'), grain = document.createElement('div'); host.className = 'bd-sky'; grain.className = 'bd-grain'; host.setAttribute('aria-hidden', 'true'); grain.setAttribute('aria-hidden', 'true'); host.hidden = grain.hidden = true; document.body.prepend(host, grain);
  let air = null, grainReady = false, loading = false, lastL = null;
  const apply = (L) => {
    if (!air || !L) return;
    const on = L.layouts.wash === 'sky'; host.hidden = grain.hidden = !on;
    air.mode('abcdefghijklm_opqr'.indexOf(L.layouts.sky)); air.curve(L.layouts.curve === 'on'); air.move(false); air.after(flat, 0); air.set(on); air.move(L.layouts.skymove !== 'off');
  };
  const ensure = () => {
    if (air || loading) return;
    loading = true;
    if (!grainReady) {
      grainReady = true;
      const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), d = im.data, r = () => (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
      for (let i = 0; i < d.length; i += 4) { const l = r() * 150; d[i] = 128 + l + r() * 46; d[i + 1] = 128 + l + r() * 30; d[i + 2] = 128 + l + r() * 52; d[i + 3] = 255; } c.putImageData(im, 0, 0); grain.style.setProperty('--grain-img', `url(${cv.toDataURL('image/png')})`);
      let g = 26; try { g = +(localStorage.getItem('violet-grain') ?? 26); } catch { /* private window */ } grain.style.setProperty('--g', (g / 100 * 0.8).toFixed(3));
    }
    import('./sky.js').then(({ sky }) => { air = sky(host); apply(lastL); });
  };
  onLook((L) => { lastL = L; const on = L.layouts.wash === 'sky'; if (!on) { host.hidden = grain.hidden = true; if (air) air.set(false); return; } ensure(); apply(L); });
  return { get ready() { return !!air; } };
}
