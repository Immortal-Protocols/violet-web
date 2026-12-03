// The views of the page below the story, all drawn by one renderer into ordinary canvases (canvas[data-spec]):
// the four machines the kernel is used in (line drawings, see drawings.js), and the scenes with the handset itself:
// an app being made on it, a Mac with the phones of a group round it, the Mac it is paired with, the phone it goes
// online through, the phone to order (it turns under the finger), and the wall of phones at the end.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildPhone, studio, DESIGNS, drawDesign, W, H, D, FW, FH, R, B, SW, SH, SY, IX, IY, RY, RING, flat, rand, rr } from './model.js';
import { pens } from './drawings.js';
import { DRAW } from './machines.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;

export function scenes(onLook) {
  const gl = document.createElement('canvas'), MAXW = 2880, MAXH = 1900;
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true }); renderer.setPixelRatio(1); renderer.setSize(MAXW, MAXH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.setClearColor(0x000000, 0); renderer.setScissorTest(true);
  const env = studio(renderer), still = matchMedia('(prefers-reduced-motion: reduce)').matches, aniso = renderer.capabilities.getMaxAnisotropy();
  const pen = pens(), hot = new THREE.Color('#ff6200'), ink = new THREE.Color('#f2f1ec');
  const hotM = new THREE.MeshBasicMaterial({ color: hot, toneMapped: false }), lineM = new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.22 }), ringM = new THREE.MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  let backs = DESIGNS.map(drawDesign); const onBacks = [];
  document.fonts.ready.then(() => { backs = DESIGNS.map(drawDesign); onBacks.forEach((f) => f()); });

  // ── things the scenes are made of
  const lit = () => { const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.9; const key = new THREE.DirectionalLight(0xfff4e8, 1.6); key.position.set(-8, 14, 18); const rim = new THREE.DirectionalLight(0xdfe8ff, 2.6); rim.position.set(12, 6, -14); scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x202020, 0.3)); return scene; };
  const cam = (fov, x, y, z, tx = 0, ty = 0, tz = 0) => { const c = new THREE.PerspectiveCamera(fov, 1, 0.5, 600); c.position.set(x, y, z); c.lookAt(tx, ty, tz); return c; };
  const shadowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.5, 'rgba(0,0,0,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const shadow = (w, d, o = 0.55) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowT, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; };
  // the handset, whole and lit; its screen shows a still or a film, its back one of the drawings
  function handset(design = 0) {
    const P = buildPhone({ anisotropy: aniso }); for (const m of [...P.solid, ...P.shell]) { if (m.depthWrite === false) continue; m.transparent = false; m.depthWrite = true; } let src = null, own = null;
    const back = () => { P.back.ctx.drawImage(own || backs[design % backs.length], 0, 0); P.back.touch(); }; back(); onBacks.push(back);
    return { P, group: P.group, show(el) { src = el; }, setBack(cv) { own = cv; back(); }, design(i) { design = i; own = null; back(); },
      paint() { if (!src) return; const ok = src.videoWidth !== undefined ? src.readyState > 1 : src.complete && src.naturalWidth > 0; if (ok && (src.videoWidth !== undefined || !src._drawn)) { P.screen.ctx.drawImage(src, 0, 0, 720, 1600); P.screen.tex.needsUpdate = true; src._drawn = true; } } };
  }
  const still_ = (name) => Object.assign(new Image(), { src: `/screens/${name}.png` });
  // a portable Mac, open: the body with its keys and pad, the lid with the screen (a picture the scene draws)
  function mac() {
    const g = new THREE.Group(), alu = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 1, roughness: 0.34 }), dark = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, metalness: 0.2, roughness: 0.6 }), keyM = new THREE.MeshStandardMaterial({ color: 0x151517, metalness: 0.1, roughness: 0.5 });
    const WM = 31.3, DM = 22.1, base = new THREE.Mesh(new RoundedBoxGeometry(WM, 0.95, DM, 4, 0.42), alu); base.position.y = 0.475; g.add(base);
    const well = new THREE.Mesh(new THREE.ShapeGeometry(rr(27.9, 10.9, 0.5), 8), dark); well.rotation.x = -Math.PI / 2; well.position.set(0, 0.956, -3.9); g.add(well);
    const rows = [[14, 1.0, 1.72], [14, 1.72, 1.72], [14, 1.72, 1.72], [13, 1.72, 1.72], [12, 1.72, 1.72], [10, 1.72, 1.72]], keys = []; let z = -8.6;
    rows.forEach(([n, dz, pitch], r) => { const wRow = 27.2, kw = r === 0 ? wRow / n - 0.2 : 1.52; for (let i = 0; i < n; i++) { const x = -wRow / 2 + (wRow / n) * (i + 0.5); keys.push([x, z, r === 5 && i === 4 ? 5.6 : kw, r === 0 ? 0.8 : 1.5]); } z += dz + (r === 0 ? 0.25 : 0.22); });
    const km = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 0.1, 1, 2, 0.04), keyM, keys.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(); keys.forEach(([x, zz, w, d], i) => km.setMatrixAt(i, m4.compose(v.set(x, 0.99, zz), q, s.set(w, 1, d)))); g.add(km);
    const pad = new THREE.Mesh(new THREE.ShapeGeometry(rr(13.2, 8.2, 0.5), 8), new THREE.MeshStandardMaterial({ color: 0x7e8186, metalness: 1, roughness: 0.42 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.957, 6.3); g.add(pad);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 25, 16), dark); hinge.rotation.z = Math.PI / 2; hinge.position.set(0, 0.8, -DM / 2 + 0.2); g.add(hinge);
    const lid = new THREE.Group(); lid.position.set(0, 0.95, -DM / 2 + 0.2); g.add(lid);
    const shell = new THREE.Mesh(new RoundedBoxGeometry(WM, DM, 0.42, 4, 0.2), alu); shell.position.set(0, DM / 2, -0.21); lid.add(shell);
    const bezel = new THREE.Mesh(new THREE.ShapeGeometry(rr(WM - 0.5, DM - 0.5, 0.5), 8), dark); bezel.position.set(0, DM / 2, 0.005); lid.add(bezel);
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 780; const ctx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
    const scr = new THREE.Mesh(flat(WM - 1.3, DM - 1.5, 0.4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xdddddd })); scr.position.set(0, DM / 2 + 0.1, 0.012); lid.add(scr);
    const notch = new THREE.Mesh(new THREE.ShapeGeometry(rr(4.4, 0.8, 0.3), 6), dark); notch.position.set(0, DM - 0.72, 0.016); lid.add(notch);
    lid.rotation.x = -0.24; g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = false; });
    return { group: g, lid, screen: { cv, ctx, tex, touch() { tex.needsUpdate = true; } }, WM, DM };
  }
  // what the Mac's screen says: the companion's window, plain
  function macScreen(M, lines, meter = 0) {
    const c = M.screen.ctx, w = 1200, h = 780; c.fillStyle = '#0a0a0b'; c.fillRect(0, 0, w, h); c.fillStyle = '#151516'; c.beginPath(); c.roundRect(150, 90, 900, 600, 22); c.fill();
    c.fillStyle = '#2a2a2c'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(186 + i * 30, 124, 9, 0, 7); c.fill(); }
    c.fillStyle = '#f2f1ec'; c.font = '300 54px "Space Grotesk Variable", sans-serif'; c.fillText(lines[0], 196, 250);
    c.font = '400 25px "Geist Mono Variable", monospace'; lines.slice(1).forEach((l, i) => { c.fillStyle = i === 0 ? `#${hot.getHexString()}` : '#8b8a84'; c.fillText(l, 198, 316 + i * 44); });
    c.fillStyle = '#242426'; c.fillRect(198, 600, 804, 8); c.fillStyle = `#${hot.getHexString()}`; c.fillRect(198, 600, 804 * clamp(meter), 8); M.screen.touch();
  }
  // light that travels: small bright grains along a curve, there and back
  function stream(scene, n = 5, size = 0.16) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), hotM, n), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), sc = new THREE.Vector3(); im.frustumCulled = false; scene.add(im);
    return { mesh: im, n, put(i, curve, u, k = 1) { curve.getPoint(clamp(u), p); im.setMatrixAt(i, m4.compose(p, q, sc.set(k, k, k))); }, hide(i) { im.setMatrixAt(i, m4.compose(p.set(0, -999, 0), q, one)); }, done() { im.instanceMatrix.needsUpdate = true; } };
  }
  const arc = (a, b, lift = 4) => new THREE.QuadraticBezierCurve3(a.clone(), a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, lift, 0)), b.clone());
  const thread = (scene, curve) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), lineM); scene.add(l); return l; };

  const make = {
    // ── an app being made: the handset alone, the film of it on its screen
    make(view) { const scene = lit(), hs = handset(4); hs.group.rotation.set(0.02, -0.3, 0); scene.add(hs.group); const sh = shadow(13, 4.5, 0.5); sh.position.y = -H / 2 - 0.5; scene.add(sh);
      const films = new Map(); let cur = null;
      view.play = (name) => { let v = films.get(name); if (!v) { v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: `/film/${name}` }); films.set(name, v); } if (cur && cur !== v) cur.pause(); cur = v; hs.show(v); try { v.currentTime = 0; } catch { /* not ready */ } v.play().catch(() => {}); return v; };
      view.rest = () => { hs.show(home); home._drawn = false; if (cur) cur.pause(); }; const home = still_('home-many'); hs.show(home);
      return { scene, camera: cam(24, 0, 0.4, 44, 0, 0.2, 0), tick(t) { hs.group.rotation.y = -0.3 + Math.sin(t * 0.35) * 0.07; hs.group.position.y = Math.sin(t * 0.7) * 0.12; hs.paint(); } }; },
    // ── one Mac, and the phones of the people it is shared with, each sending its work and getting it back
    commons(view) { const scene = lit(), M = mac(); M.group.position.set(0, 0, -16); scene.add(M.group); const sh = shadow(46, 34, 0.5); sh.position.set(0, 0.01, -16); scene.add(sh);
      const MAX = 60, body = new THREE.InstancedMesh(new RoundedBoxGeometry(W, H, D, 3, 0.36), new THREE.MeshStandardMaterial({ color: 0x1a1a1d, metalness: 0.55, roughness: 0.36 }), MAX), glow = new THREE.InstancedMesh(flat(SW, SH, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, map: (() => { const t = new THREE.TextureLoader().load('/screens/home-many.png'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; })() }), MAX); scene.add(body, glow); body.frustumCulled = glow.frustumCulled = false;
      const st = stream(scene, MAX, 0.2), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), top = new THREE.Vector3(0, 13, -27), at = new THREE.Vector3();
      let n = 4, shown = 4, spots = [], curves = []; const scale = { v: 1 };
      const lay = () => { spots = []; curves = []; const rowsN = n <= 8 ? 1 : n <= 24 ? 2 : 3, per = Math.ceil(n / rowsN), k = n <= 4 ? 1 : n <= 8 ? 0.82 : n <= 24 ? 0.6 : 0.44; scale.v = k;
        for (let i = 0; i < n; i++) { const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), j = i - r * per, a = (inRow === 1 ? 0 : (j / (inRow - 1) - 0.5)) * Math.min(2.1, 0.42 * inRow + 0.1 * r), rad = 27 + r * 16 * k, x = Math.sin(a) * rad * 1.35, z = -18 + Math.cos(a) * rad; spots.push({ x, z, a }); curves.push(arc(new THREE.Vector3(x, 3.4 * k + 1, z), top, 9 + r * 3)); } };
      view.group = (count) => { n = count; lay(); }; lay();
      return { scene, camera: cam(27, 0, 60, 92, 0, 3, -6), fit: 1.5, tick(t) { shown = n;
        for (let i = 0; i < MAX; i++) { if (i >= n) { body.setMatrixAt(i, m4.compose(v.set(0, -999, 0), q.identity(), one)); glow.setMatrixAt(i, m4); st.hide(i); continue; }
          const p = spots[i], k = scale.v, ph = (t * 0.22 + i * 0.381) % 1, out = ph < 0.42, u = out ? ph / 0.42 : ph < 0.56 ? 1 : 1 - (ph - 0.56) / 0.44;
          e.set(-1.12, -p.a * 0.85, 0, 'YXZ'); q.setFromEuler(e); at.set(p.x, 3.4 * k + 0.5, p.z); body.setMatrixAt(i, m4.compose(at, q, one.set(k, k, k)));
          m4.compose(v.set(0, SY * k, (D / 2 + 0.02) * k).applyQuaternion(q).add(at), q, one.set(k, k, k)); glow.setMatrixAt(i, m4);
          const w = out ? 0.3 : ph < 0.56 ? 0.3 : 0.3 + 0.62 * sm((ph - 0.9) / 0.06) * (1 - sm((ph - 0.97) / 0.03)) + 0.62 * (ph < 0.2 ? 0 : 0); const lit2 = ph > 0.93 || ph < 0.2 ? 0.92 - (ph < 0.2 ? ph * 3.1 : 0) : w; glow.setColorAt(i, col.setRGB(lit2, lit2, lit2));
          if (ph > 0.42 && ph < 0.56) st.hide(i); else st.put(i, curves[i], u, out ? 1 : 1.25); one.set(1, 1, 1); }
        body.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true; if (glow.instanceColor) glow.instanceColor.needsUpdate = true; st.done();
        if (view.words !== `${n}`) { view.words = `${n}`; macScreen(M, ['Violet Agent', `sharing with ${n} phones`, 'model   runs here, on this Mac', 'memory  128 GB', 'plans   none needed on their side'], 0.2 + 0.7 * Math.min(1, n / 60)); } } }; },
    // ── the Mac it is paired with: the code is read once, then everything passes between them shut
    mac(view) { const scene = lit(), M = mac(); M.group.position.set(-8, 0, -3); M.group.rotation.y = 0.3; scene.add(M.group); const hs = handset(2); hs.group.position.set(17.5, H / 2 + 0.2, 5); hs.group.rotation.set(-0.16, -0.5, 0); scene.add(hs.group);
      const s1 = shadow(48, 34, 0.5); s1.position.set(-8, 0.01, -3); const s2 = shadow(14, 6, 0.5); s2.position.set(17.5, 0.01, 5); scene.add(s1, s2);
      const code = still_('pair-code'), home = still_('home-many'), a = new THREE.Vector3(-4.6, 14, -11), b = new THREE.Vector3(16.2, 12.6, 5.6), cv = arc(a, b, 7), st = stream(scene, 9, 0.2); thread(scene, cv); let phase = -1;
      return { scene, camera: cam(25, 9, 30, 82, 2.5, 8.5, 0), fit: 1.5, tick(t) { const c = t % 12, ph = c < 3.2 ? 0 : 1;
        if (ph !== phase) { phase = ph; hs.show(ph ? home : code); (ph ? home : code)._drawn = false; macScreen(M, ph ? ['Violet Agent', 'paired · direct path to the phone', 'the agent thinks here', 'apps are built here', 'the defence runs here'] : ['Pair a phone…', 'scan the code on the phone', 'one time', '', ''], ph ? 1 : 0.1); }
        hs.paint(); for (let i = 0; i < st.n; i++) { if (!ph) { st.hide(i); continue; } const u = (t * 0.32 + i / st.n) % 1, back = i % 3 === 0; st.put(i, cv, back ? 1 - u : u, 0.7 + 0.5 * Math.sin(u * Math.PI)); } st.done(); hs.group.position.y = H / 2 + 0.2 + Math.sin(t * 0.7) * 0.1; } }; },
    // ── online through the phone you already pay for: its mobile data comes down, crosses, and Violet has it
    tether(view) { const scene = lit(), hs = handset(0); hs.group.position.set(7.5, H / 2 + 0.2, 0); hs.group.rotation.set(-0.12, -0.42, 0); scene.add(hs.group);
      const other = new THREE.Group(), ob = new THREE.Mesh(new RoundedBoxGeometry(7.1, 14.7, 0.78, 4, 0.36), new THREE.MeshStandardMaterial({ color: 0xc9cacc, metalness: 0.9, roughness: 0.3 })), og = new THREE.Mesh(flat(6.8, 14.4, 0.9), new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.05, clearcoat: 1 })); og.position.z = 0.395;
      const oc = document.createElement('canvas'); oc.width = 340; oc.height = 720; const ox = oc.getContext('2d'), ot = new THREE.CanvasTexture(oc); ot.colorSpace = THREE.SRGBColorSpace; const os = new THREE.Mesh(flat(6.5, 14.1, 0.8), new THREE.MeshBasicMaterial({ map: ot, toneMapped: false })); os.position.z = 0.4; other.add(ob, og, os); other.position.set(-8.5, 14.7 / 2 + 0.2, 1); other.rotation.set(-0.12, 0.42, 0); scene.add(other);
      const drawOther = (bars) => { ox.fillStyle = '#0b0b0c'; ox.fillRect(0, 0, 340, 720); ox.fillStyle = '#f2f1ec'; for (let i = 0; i < 4; i++) { ox.globalAlpha = i < bars ? 1 : 0.22; ox.fillRect(116 + i * 30, 380 - i * 26, 18, 40 + i * 26); } ox.globalAlpha = 1; ox.font = '300 40px "Space Grotesk Variable", sans-serif'; ox.textAlign = 'center'; ox.fillText('mobile data', 170, 480); ox.font = '400 20px "Geist Mono Variable", monospace'; ox.fillStyle = '#8b8a84'; ox.fillText('shared with Violet', 170, 520); ot.needsUpdate = true; };
      for (const [x, z] of [[7.5, 0], [-8.5, 1]]) { const s = shadow(14, 6, 0.5); s.position.set(x, 0.01, z); scene.add(s); }
      // the network: rings arriving from far off at the other phone's top
      const rings = []; for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 72, 1, -Math.PI * 0.52, Math.PI * 0.44), ringM.clone()); r.position.set(-27, 27, -4); scene.add(r); rings.push(r); }
      const cv = arc(new THREE.Vector3(-7, 14.6, 1.6), new THREE.Vector3(6.6, 15.4, 0.8), 4.5), st = stream(scene, 7, 0.2); thread(scene, cv); const web = still_('home-many'); hs.show(web); let b0 = -1;
      return { scene, camera: cam(25, 0, 17, 62, -1, 10, 0), fit: 1.25, tick(t) { rings.forEach((r, i) => { const u = (t * 0.26 + i / 4) % 1; r.scale.setScalar(5 + u * 19); r.material.opacity = 0.5 * Math.sin(u * Math.PI); });
        const bars = 2 + Math.round(1.5 + 1.5 * Math.sin(t * 0.5)); if (bars !== b0) { b0 = bars; drawOther(bars); } hs.paint();
        for (let i = 0; i < st.n; i++) { const u = (t * 0.36 + i / st.n) % 1; st.put(i, cv, u, 0.7 + 0.5 * Math.sin(u * Math.PI)); } st.done(); } }; },
    // ── the phone to order: lit, slowly turning, and it turns under the finger
    order(view) { const scene = lit(), hs = handset(0), g = new THREE.Group(); g.add(hs.group); scene.add(g); const sh = shadow(13, 4.6, 0.3); sh.position.y = -H / 2 - 0.7; scene.add(sh); hs.show(still_('home-many'));
      let drag = 0, vel = 0, down = false, lx = 0, idle = 0;
      view.el.addEventListener('pointerdown', (e) => { down = true; lx = e.clientX; view.el.setPointerCapture(e.pointerId); view.el.style.cursor = 'grabbing'; });
      view.el.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - lx; lx = e.clientX; drag += dx * 0.012; vel = dx * 0.012 * 60; idle = 0; });
      const up = () => { down = false; view.el.style.cursor = ''; }; view.el.addEventListener('pointerup', up); view.el.addEventListener('pointercancel', up);
      view.setBack = (cv) => hs.setBack(cv);
      return { scene, camera: cam(24, 0, 1, 47, 0, 0, 0), tick(t, dt) { if (!down) { drag += vel * dt; vel *= Math.exp(-dt * 3); idle += dt; if (idle > 1.2 && !still) drag += dt * 0.3; } g.rotation.y = Math.PI + 0.5 + drag; g.rotation.x = 0.06; g.position.y = Math.sin(t * 0.7) * 0.12; hs.paint(); } }; },
    // ── the end: a wall of phones, every back its own. They breathe slowly, and lean out to the pointer.
    finale(view) { const scene = lit(); scene.environmentIntensity = 0.7; const COLS = 13, ROWS = 4, N = COLS * ROWS, GX = W + 2.0, GY = H + 2.2, P0 = buildPhone({ anisotropy: aniso });
      const bodyM = new THREE.MeshStandardMaterial({ color: 0x1a1a1d, metalness: 0.55, roughness: 0.36 }), body = new THREE.InstancedMesh(P0.bodyG, bodyM, N), rim = new THREE.InstancedMesh(new THREE.TorusGeometry(RING - 0.08, 0.075, 8, 36), new THREE.MeshStandardMaterial({ color: 0x3a3a3f, metalness: 1, roughness: 0.24 }), N * 2), eye = new THREE.InstancedMesh(new THREE.CircleGeometry(RING - 0.15, 28), new THREE.MeshStandardMaterial({ color: 0x050507, metalness: 0.3, roughness: 0.08 }), N * 2);
      const per = Math.ceil(N / backs.length), coverG = P0.backG, covers = backs.map(() => new THREE.InstancedMesh(coverG, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.62, envMapIntensity: 0.6 }), per));
      const paint = () => covers.forEach((c, k) => { const tx = new THREE.CanvasTexture(backs[k]); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = aniso; c.material.map?.dispose(); c.material.map = tx; c.material.needsUpdate = true; }); paint(); onBacks.push(paint);
      scene.add(body, rim, eye, ...covers); for (const o of [body, rim, eye, ...covers]) o.frustumCulled = false;
      const lift = new Float32Array(N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), o = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), kind = Array.from({ length: N }, (_, i) => (i * 7 + Math.floor(i / COLS) * 3) % backs.length);
      const flip = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)), q2 = new THREE.Quaternion(), ray = new THREE.Raycaster(), ptr = new THREE.Vector2(9, 9), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(999, 999, 0); let inside = false;
      const sec = view.el.parentElement; sec.addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'mouse') return; const r = view.el.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); inside = true; }); sec.addEventListener('pointerleave', () => { inside = false; });
      const camera = cam(30, 0, -2, 86, 0, 3, 0);
      return { scene, camera, tick(t, dt) { if (inside) { ray.setFromCamera(ptr, camera); ray.ray.intersectPlane(plane, hit); } else hit.set(999, 999, 0);
        const cnt = covers.map(() => 0), k = 1 - Math.exp(-dt / 0.28);
        for (let i = 0; i < N; i++) { const cx = i % COLS, cy = Math.floor(i / COLS), x = (cx - (COLS - 1) / 2) * GX + (cy % 2 ? GX / 2 : 0), y = (cy - (ROWS - 1) / 2) * GY + 4, d = Math.hypot(x - hit.x, y - hit.y), want = Math.exp(-(d * d) / 190); lift[i] += (want - lift[i]) * k;
          const f = lift[i], breath = still ? 0 : Math.sin(t * 0.5 + cx * 0.5 + cy * 0.9) * 0.35, tiltY = clamp((hit.x - x) / 26, -1, 1) * 0.5 * f, tiltX = clamp((y - hit.y) / 26, -1, 1) * 0.4 * f;
          e.set(tiltX + 0.02 * breath, Math.PI + tiltY + 0.05 * breath, 0); q.setFromEuler(e); v.set(x, y, breath + f * 7.5); body.setMatrixAt(i, m4.compose(v, q, one));
          const c = covers[kind[i]]; if (cnt[kind[i]] < per) c.setMatrixAt(cnt[kind[i]]++, m4.compose(o.set(0, 0, -D / 2 - 0.002).applyQuaternion(q).add(v), q, one));
          for (const [j, dy] of [[0, RY], [1, -RY]]) { m4.compose(o.set(IX, IY + dy, -D / 2 - 0.16).applyQuaternion(q).add(v), q, one); rim.setMatrixAt(i * 2 + j, m4); m4.compose(o.set(IX, IY + dy, -D / 2 - 0.15).applyQuaternion(q).add(v), q2.copy(q).multiply(flip), one); eye.setMatrixAt(i * 2 + j, m4); } }
        covers.forEach((c, j) => { c.count = cnt[j]; c.instanceMatrix.needsUpdate = true; }); body.instanceMatrix.needsUpdate = rim.instanceMatrix.needsUpdate = eye.instanceMatrix.needsUpdate = true; } }; },
  };
  // the four machines: a drawing each, turning slowly
  for (const name of ['heli', 'guard', 'sat', 'arm']) make[name] = () => { const scene = new THREE.Scene(), m = DRAW[name](pen), root = new THREE.Group(); root.add(m.group); scene.add(root); const s = m.size * 2.9;
    return { scene, camera: cam(24, s * 0.62, s * 0.5, s * 0.82, 0, m.lift || 0, 0), drawing: true, fit: 1.3, tick(t) { root.rotation.y = 0.5 + t * 0.2; m.tick(t); } }; };

  let view = null;   // the view being built (a builder may hang things on it)
  const views = [...document.querySelectorAll('canvas[data-spec]')].map((el) => { view = { el, ctx: el.getContext('2d'), seen: false, w: 0, h: 0 }; Object.assign(view, make[el.dataset.spec](view)); return view; });
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = views.find((x) => x.el === e.target); if (v) v.seen = e.isIntersecting; }), { rootMargin: '120px' }); views.forEach((v) => io.observe(v.el));
  onLook((L) => { ink.set(L.dark ? '#f2f1ec' : L.v.ink); hot.set(L.accent); hotM.color.copy(hot); lineM.color.copy(ink); pen.look(L); for (const v of views) { v.words = ''; v.scene.traverse((o) => { if (o.material && o.material.isMeshBasicMaterial && o.geometry?.type === 'RingGeometry') o.material.color.copy(ink); }); } });
  let last = performance.now(), t = 0;
  function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!still) t += dt;
    for (const v of views) { if (!v.seen) continue; const d = Math.min(devicePixelRatio || 1, 2), w = Math.min(MAXW, Math.round(v.el.clientWidth * d)), h = Math.min(MAXH, Math.round(v.el.clientHeight * d)); if (!w || !h) continue;
      if (w !== v.w || h !== v.h) { v.el.width = v.w = w; v.el.height = v.h = h; v.camera.aspect = w / h; v.camera.zoom = v.fit ? Math.min(1, w / h / v.fit) : 1; v.camera.updateProjectionMatrix(); }
      if (v.drawing) pen.size(w, h, d);
      v.tick(t, dt); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.clear(); renderer.render(v.scene, v.camera);
      v.ctx.clearRect(0, 0, w, h); v.ctx.drawImage(gl, 0, MAXH - h, w, h, 0, 0, w, h); } }
  requestAnimationFrame(tick);
  const by = (n) => views.find((v) => v.el.dataset.spec === n);
  return { order: by('order'), make: by('make'), commons: by('commons') };
}
