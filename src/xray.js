// The handset seen through (the scanner's soft picture: every part as density, drawn fine) with its screen live on its
// face, drawn into any 2D canvas of the page. One second handset is kept for all of them, off screen; each view gives it
// a pose and what its screen shows, and gets the picture.
//   const v = xrayView(canvas, { pose: (t) => ({ s: 0.95, ry: 0.3 }), screens: (t) => ['home-many'] });   v.remove()
// pose: the stage's own measures (the view is 22.9 high; the handset 16.4; x, y its middle; ry 0 is its face, Math.PI its back).
// screens: [name] or [from, to, mix 0..1]; a name is a still in public/screens (no ending) or a film ('build.mp4', 'os.mp4').
// v.phone is the handset itself (v.phone.film(name) is a film's element, v.phone.replay(name) starts it again).
import { createPhone } from './phone.js';
import { onLook } from './look.js';
import { frame } from './kit.js';

const BASE = { x: 0, y: 0, z: 0, s: 0.95, rx: 0, ry: 0.3, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, edge: 0, pulse: 0, scan: 1, xr: 0.5, band: 0, hl: 0, pal: 0, sl: 0, alert: 0, light: 1, rim: 1, env: 0, laser: 0, spin: 0, face: 1, a: 1 };
let phone = null, look = null, size = ''; const views = [];
const io = new IntersectionObserver((es) => es.forEach((e) => { const v = views.find((x) => x.el === e.target); if (v) v.seen = e.isIntersecting; }), { rootMargin: '100px' });
function start() {
  const cv = document.createElement('canvas'); phone = createPhone(cv, { shadows: false }); phone.skipIntro(); phone.toneEach = true; onLook((L) => { look = L; phone.setMode(L); });
  frame((t, dt) => { for (const v of views) { if (!v.seen || v.el.offsetParent === null) continue;
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(v.el.clientWidth), h = Math.round(v.el.clientHeight); if (!w || !h) continue;
    if (v.el.width !== Math.round(w * d) || v.el.height !== Math.round(h * d)) { v.el.width = Math.round(w * d); v.el.height = Math.round(h * d); }
    const key = `${w}x${h}x${d}`; if (key !== size) { size = key; phone.resize(w, h, d); }
    Object.assign(phone.target, BASE, v.pose ? v.pose(t, dt) : null); const sc = v.screens ? v.screens(t, dt) : null; if (sc) phone.setScreens(sc[0], sc[1], sc[2] || 0);
    phone.snap(); phone.redrawScreen(); phone.frame(dt, { snap: true });
    v.ctx.clearRect(0, 0, v.el.width, v.el.height); v.ctx.drawImage(phone.canvas, 0, 0, v.el.width, v.el.height); } });
}
export function xrayView(el, { pose, screens } = {}) {
  if (!phone) start(); const v = { el, ctx: el.getContext('2d'), pose, screens, seen: false, phone }; views.push(v); io.observe(el);
  return Object.assign(v, { remove() { const i = views.indexOf(v); if (i >= 0) views.splice(i, 1); io.unobserve(el); } });
}
