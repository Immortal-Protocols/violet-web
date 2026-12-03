// The studio: the handset from the stage, set up for one still at a time, on no ground at all (the page that shows the
// still gives it one). /studio.html?shot=back  (back, front, agent, inside, apart, scan, camera, edge)  &w=1400&h=1750
// tools/shots.mjs opens each and keeps what it leaves in window.__shot as public/shots/<name>.webp.
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/geist-mono';
import { createPhone } from './phone.js';
import { IX, IY } from './model.js';

const q = new URLSearchParams(location.search), name = q.get('shot') || 'back', W = +(q.get('w') || 1400), H = +(q.get('h') || 1750), PI = Math.PI;
const BASE = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, mind: 1, alert: 0, light: 1, rim: 1, env: 0, laser: 0, spin: 0, a: 1 };
const SHOTS = {
  back: { pose: { s: 1.2, rx: 0.07, ry: PI - 0.52, rz: 0.03, env: 0.6 }, design: 2 },
  front: { pose: { s: 1.2, rx: 0.03, ry: -0.3, env: 2.2 }, screen: 'home-many' },
  agent: { pose: { s: 1.2, rx: 0.03, ry: 0.34, env: 4.4 }, screen: 'agent-app-talking' },
  inside: { pose: { s: 1.2, rx: 0.05, ry: PI + 0.36, glass: 1, pulse: 0.25 } },
  apart: { pose: { x: -0.4, y: -2.6, s: 0.84, rx: -1.02, ry: PI, rz: 0.5, glass: 1, ex: 1, wire: 1 } },
  scan: { pose: { s: 1.2, ry: PI + 0.22, scan: 1, pal: 0 } },
  camera: { pose: { x: IX * 3.1 - 0.6, y: -IY * 3.1 + 0.6, s: 3.1, rx: 0.16, ry: PI - 0.3, env: 1.1 }, design: 4 },
  edge: { pose: { s: 1.22, rx: 0.02, ry: PI / 2 + 0.2, env: 0.3 }, design: 0 },
};
const S = SHOTS[name] || SHOTS.back, cv = document.getElementById('c'); cv.style.width = `${W / 2}px`; cv.style.height = `${H / 2}px`;
const phone = createPhone(cv); phone.shadow = false; phone.resize(W, H, 1); phone.skipIntro();
phone.setMode({ dark: false, v: { ink: '#0c0c0c' }, accent: '#f05a24', pure: '#f05a24' });
Object.assign(phone.target, BASE, S.pose);
const settle = async () => {
  await document.fonts.ready; phone.repaint(); if (S.design != null) phone.setDesign(S.design, { user: true }); if (S.screen) phone.setScreens(S.screen);
  await new Promise((r) => setTimeout(r, S.screen ? 900 : 300));
  for (let i = 0; i < 30; i++) { phone.redrawScreen(); phone.frame(0.12, { snap: i < 3 }); }
  phone.frame(0.016); window.__shot = cv.toDataURL('image/webp', 0.93);
};
settle();
