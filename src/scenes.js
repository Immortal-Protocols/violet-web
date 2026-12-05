// The views of the page below the story, all drawn by one renderer into ordinary canvases (canvas[data-spec]):
// the four machines the kernel is used in (line drawings, see drawings.js), and the scenes with the handset itself:
// an app being made on it, a Mac with the phones of a group round it, the Mac it is paired with, the phone it goes
// online through, the phone to order (it turns under the finger), and the wall of phones at the end.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BACKS as DESIGNS } from './patterns.js';
import { buildPhone, studio, drawDesign, W, H, D, FW, FH, R, B, SW, SH, SY, IX, IY, RY, RING, flat, rand, rr } from './model.js';
import { pens, Sheet, veil } from './drawings.js';
import { buildInside } from './inside.js';
import { DRAW } from './machines.js';
import * as DESK from './machine-desk.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;

export function scenes(onLook) {
  const gl = document.createElement('canvas'), MAXW = 2880, MAXH = 1900;
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true }); renderer.setPixelRatio(1); renderer.setSize(MAXW, MAXH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.setClearColor(0x000000, 0); renderer.setScissorTest(true);
  const env = studio(renderer), still = matchMedia('(prefers-reduced-motion: reduce)').matches, aniso = renderer.capabilities.getMaxAnisotropy();
  const pen = pens(), hot = new THREE.Color('#ff6200'), ink = new THREE.Color('#f2f1ec');
  const hotM = new THREE.MeshBasicMaterial({ color: hot, toneMapped: false }), lineM = new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.22 }), ringM = new THREE.MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  let backs = DESIGNS.map(drawDesign), lookNow = null; const onBacks = [], handsets = [];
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
    if (lookNow) P.screen.look(lookNow); const hs = { P, group: P.group, over: null, show(el) { src = el; }, setBack(cv) { own = cv; back(); }, design(i) { design = i; own = null; back(); },
      paint() { if (!src) return; const ok = src.videoWidth !== undefined ? src.readyState > 1 : src.complete && src.naturalWidth > 0; if (ok && (src.videoWidth !== undefined || !src._drawn)) { P.screen.ctx.drawImage(src, 0, 0, 720, 1600); hs.over?.(P.screen.ctx, src); P.screen.tex.needsUpdate = true; src._drawn = true; P.screen.tone?.();   /* (since round 44 the tone is worked out on the GPU by the stage's own handset; the screen object has no tone() of its own any more, and this call threw) */ } } }; handsets.push(hs); return hs;
  }
  const still_ = (name) => Object.assign(new Image(), { src: `/screens/${name}.png` });
  // light that travels: small bright grains along a curve, there and back
  function stream(scene, n = 5, size = 0.16) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), hotM, n), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), sc = new THREE.Vector3(); im.frustumCulled = false; scene.add(im);
    return { mesh: im, n, put(i, curve, u, k = 1) { curve.getPoint(clamp(u), p); im.setMatrixAt(i, m4.compose(p, q, sc.set(k, k, k))); }, hide(i) { im.setMatrixAt(i, m4.compose(p.set(0, -999, 0), q, one)); }, done() { im.instanceMatrix.needsUpdate = true; } };
  }
  const arc = (a, b, lift = 4) => new THREE.QuadraticBezierCurve3(a.clone(), a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, lift, 0)), b.clone());
  const thread = (scene, curve) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), lineM); scene.add(l); return l; };

  const make = {
    // ── an app being made: the handset, the film of it on its screen, your own words set over the film's where they differ,
    //    and a camera that goes where the film is (the request, the agent at work, the tile arriving on Home)
    make(view) { const scene = lit(); scene.environmentIntensity = 0.75; const hs = handset(2); hs.group.rotation.set(0.02, -0.34, 0); scene.add(hs.group);
      const film = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: '/film/build.mp4' }), home = still_('home-many'); hs.show(home);
      let words = null; const F = '"Space Grotesk Variable", sans-serif', sm2 = (t) => sm(t);
      hs.over = (c, src) => { if (src !== film || !words) return; const tm = film.currentTime;
        if (tm > 1.04 && tm < 13.9) { c.fillStyle = 'rgb(41,40,38)'; c.fillRect(150, 1060, 570, 190); const a = sm2((tm - 1.1) / 0.3); c.font = `400 28px ${F}`; let w = c.measureText(words.say).width, lines = [words.say];
          if (w > 440) { const ws = words.say.split(' '), h = Math.ceil(ws.length / 2); lines = [ws.slice(0, h).join(' '), ws.slice(h).join(' ')]; w = Math.max(...lines.map((l) => c.measureText(l).width)); }
          const bh = 52 + lines.length * 36, bw = w + 64, bx = 696 - bw, by = 1192 - bh + (1 - a) * 30; c.globalAlpha = a; c.fillStyle = 'rgb(74,73,71)'; c.beginPath(); c.roundRect(bx, by, bw, bh, 22); c.fill(); c.fillStyle = '#ecebe6'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, bx + 32, by + 26 + 18 + i * 36)); c.globalAlpha = 1; c.textBaseline = 'alphabetic'; }
        if (tm >= 14.8) { c.fillStyle = 'rgb(246,245,240)'; c.fillRect(384, 1466, 304, 70); c.globalAlpha = sm2((tm - 14.8) / 0.3); c.fillStyle = '#55544f'; let px = 32; c.font = `400 ${px}px ${F}`; while (c.measureText(words.name).width > 290 && px > 20) c.font = `400 ${--px}px ${F}`; c.fillText(words.name, 396, 1515); c.globalAlpha = 1; }
        if (tm >= 14.95 && tm < 17.5) { c.fillStyle = 'rgb(243,242,238)'; c.fillRect(186, 42, 348, 46); let px = 28; const tail = ' is on Home'; c.font = `400 ${px}px ${F}`; while (c.measureText(words.name + tail).width > 336 && px > 17) c.font = `400 ${--px}px ${F}`; const w = c.measureText(words.name + tail).width, x0 = 360 - w / 2; c.fillStyle = '#1a1a1a'; c.fillText(words.name, x0, 74); c.fillStyle = '#6b6a66'; c.fillText(tail, x0 + c.measureText(words.name).width, 74); } };
      view.film = film; view.play = (w) => { words = w; hs.show(film); try { film.currentTime = 0; } catch { /* not ready */ } film.play().catch(() => {}); return film; };
      view.rest = () => { film.pause(); hs.show(home); home._drawn = false; };
      // where the handset's face is looked at: [second, across, down, how near]
      const SHOTS = [[0, 0.5, 0.42, 1], [1.2, 0.6, 0.7, 1.7], [4.6, 0.5, 0.72, 1.45], [12.8, 0.5, 0.72, 1.45], [13.9, 0.62, 0.9, 1.8], [17.6, 0.62, 0.9, 1.8], [19.4, 0.5, 0.42, 1]];
      const camera = cam(24, 0, 0, 44, 0, 0, 0), at = new THREE.Vector3(), cur = { x: 0, y: 1.2, z: 30 };
      return { scene, camera, tick(t, dt) { const playing = !film.paused && hs.P && film.readyState > 1, tm = playing ? film.currentTime : 0; let k = 0; while (k < SHOTS.length - 2 && tm > SHOTS[k + 1][0]) k++; const a = SHOTS[k], b = SHOTS[k + 1], u = sm((tm - a[0]) / Math.max(0.01, Math.min(1.6, b[0] - a[0])));
        const sx = lerp(a[1], b[1], u), sy = lerp(a[2], b[2], u), near = lerp(a[3], b[3], u), wide = Math.min(1, camera.aspect / 0.62), base = (view.near || 30) / wide;
        const tx = (sx - 0.5) * 6.74 * 0.94, ty = (0.5 - sy) * 14.98 + 0.15, e = 1 - Math.exp(-dt / 0.35); cur.x += (tx - cur.x) * e; cur.y += (ty - cur.y) * e; cur.z += (base / near - cur.z) * e;
        camera.position.set(cur.x * 0.8, cur.y, cur.z); camera.lookAt(at.set(cur.x, cur.y, 0)); hs.group.rotation.y = -0.34 + Math.sin(t * 0.35) * 0.05; hs.paint(); } }; },
  };
  // ── the scenes that are drawn in line: a small handset to stand many of, and what travels between things
  let mini = null;
  const miniPhone = () => { if (!mini) { const d = new Sheet(pen), out = new THREE.ExtrudeGeometry(rr(W, H, R), { depth: D, bevelEnabled: false, curveSegments: 12 }); out.translate(0, 0, -D / 2); d.add(out, { as: 'hull', th: 30 });
      d.add(flat(SW, SH, 0.62), { at: [0, SY, D / 2 + 0.012], as: 'hull' }); for (const dy of [RY, -RY]) d.add(new THREE.CylinderGeometry(RING, RING, 0.1, 24), { at: [IX, IY + dy, -D / 2 - 0.1], rot: [Math.PI / 2, 0, 0], as: 'hull' });
      d.add(new THREE.BoxGeometry(6.4, 4.4, 0.1), { at: [0, 5.1, -0.1] }).add(new THREE.BoxGeometry(5.4, 8.4, 0.4), { at: [0.1, -1.6, -0.08] }).add(new THREE.BoxGeometry(6.2, 1.4, 0.1), { at: [0, -6.9, -0.1] }).add(new THREE.BoxGeometry(1.25, 1.25, 0.12), { at: [-0.8, 6.0, -0.2], as: 'hot' });
      for (const [x, y, w, h] of [[0.5, 6.1, 0.9, 1.1], [-2.4, 3.9, 0.8, 0.8], [-1.4, 4.1, 0.5, 0.9], [0.5, 4.0, 0.6, 0.6], [2.2, 4.3, 1.1, 1.6]]) d.add(new THREE.BoxGeometry(w, h, 0.09), { at: [x, y, -0.2] }); d.done(); mini = d.group; } return mini.clone(); };
  const inkM = new THREE.MeshBasicMaterial({ color: ink, toneMapped: false });
  const squares = (scene, n, size, mat = hotM) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), mat, n), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); im.frustumCulled = false; im.renderOrder = 6; scene.add(im);
    return { n, put(i, curve, u, k = 1) { curve.getPoint(clamp(u), p); im.setMatrixAt(i, m4.compose(p, q, sc.set(k, k, k))); }, hide(i) { im.setMatrixAt(i, m4.compose(p.set(0, -999, 0), q, sc.set(1, 1, 1))); }, done() { im.instanceMatrix.needsUpdate = true; } }; };
  const line = (scene, curve) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), lineM); l.renderOrder = 6; scene.add(l); return l; };
  Object.assign(make, {
    // ── one Mac, and the phones of the people it is shared with: each sends its work to the Mac's chip and gets it back
    commons(view) { return { scene: new THREE.Scene(), camera: cam(24, 0, 0, 10), drawing: true, fit: 1.45, tick() {}, lazy() { const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root, veil());
      const M = DESK.mac(pen); root.add(M.group); const chip = new THREE.Vector3(0, 1.4, 2), MAX = 60, phones = [], threads = [], out = squares(root, MAX, 0.55), back = squares(root, MAX, 0.42, inkM);
      for (let i = 0; i < MAX; i++) { const g = miniPhone(); g.visible = false; root.add(g); phones.push(g); }
      let n = 0, curves = [];
      const lay = (count) => { n = count; for (const t of threads) { root.remove(t); t.geometry.dispose(); } threads.length = 0; curves = [];
        const rows = n <= 8 ? 1 : n <= 24 ? 2 : 3, per = Math.ceil(n / rows), k = n <= 4 ? 0.9 : n <= 8 ? 0.72 : n <= 24 ? 0.5 : 0.36;
        phones.forEach((g, i) => { g.visible = i < n; if (i >= n) return; const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), j = i - r * per, a = (inRow === 1 ? 0 : j / (inRow - 1) - 0.5) * Math.min(2.5, 0.5 * inRow + 0.12 * r), rad = 30 + r * 15 * k * 1.6, x = Math.sin(a) * rad * 1.2, z = Math.cos(a) * rad - 4;
          g.position.set(x, H * k * 0.5, z); g.scale.setScalar(k); g.rotation.set(-0.16, Math.PI - a * 0.9, 0); const c = arc(new THREE.Vector3(x, H * k, z), chip, 9 + r * 4); curves.push(c); threads.push(line(root, c)); }); };
      view.group = lay; lay(view.count || 4);
      return { scene, camera: cam(22, 0, 86, 158, 0, 2, 12), tick(t) { root.rotation.y = Math.sin(t * 0.14) * 0.22; M.tick(t);
        for (let i = 0; i < MAX; i++) { if (i >= n) { out.hide(i); back.hide(i); continue; } const ph = (t * 0.2 + i * 0.381) % 1; if (ph < 0.44) { out.put(i, curves[i], ph / 0.44); back.hide(i); } else if (ph < 0.56) { out.hide(i); back.hide(i); } else { back.put(i, curves[i], 1 - (ph - 0.56) / 0.44); out.hide(i); } } out.done(); back.done(); } }; } }; },
    // ── the Mac it is paired with: what the phone does goes to the Mac; what the agent thinks and builds comes back
    mac() { return { scene: new THREE.Scene(), camera: cam(24, 0, 0, 10), drawing: true, fit: 1.5, tick() {}, lazy() { const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root, veil());
      const M = DESK.mac(pen); M.group.position.set(-11, 0, 0); M.group.rotation.y = 0.3; root.add(M.group); const hs = miniPhone(); hs.position.set(23, H / 2, 6); hs.rotation.set(-0.12, Math.PI - 0.5, 0); root.add(hs);
      const a = new THREE.Vector3(-10, 1.6, 2.4), b = new THREE.Vector3(22.4, 13, 6), lanes = [arc(a, b, 15), arc(a, b, 10), arc(a, b, 5)]; lanes.forEach((c) => line(root, c)); const to = squares(root, 8, 0.6, inkM), from = squares(root, 4, 0.6);
      return { scene, camera: cam(22, 12, 44, 124, 5, 7, 2), tick(t) { root.rotation.y = Math.sin(t * 0.16) * 0.12; M.tick(t);
        for (let i = 0; i < 8; i++) { const u = (t * 0.26 + i / 8) % 1; to.put(i, lanes[i % 2], u, 0.7 + 0.5 * Math.sin(u * Math.PI)); } for (let i = 0; i < 4; i++) { const u = (t * 0.22 + i / 4) % 1; from.put(i, lanes[2], 1 - u, 0.7 + 0.5 * Math.sin(u * Math.PI)); } to.done(); from.done(); } }; } }; },
    // ── online through the phone you already pay for: from the mast to it, from it to Violet
    tether() { return { scene: new THREE.Scene(), camera: cam(24, 0, 0, 10), drawing: true, fit: 1.4, tick() {}, lazy() { const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root, veil());
      const T = DESK.tower(pen); T.group.scale.setScalar(0.62); T.group.position.set(-27, 0, -10); root.add(T.group); const O = DESK.otherPhone(pen); O.group.position.set(-2, 7.4, 4); O.group.rotation.set(-0.1, 0.36, 0); root.add(O.group); const hs = miniPhone(); hs.position.set(16, H / 2, 6); hs.rotation.set(-0.1, Math.PI - 0.46, 0); root.add(hs);
      const top = new THREE.Vector3(-27, 34, -10), c1 = arc(top, new THREE.Vector3(-2.6, 15, 4), 5), c2 = arc(new THREE.Vector3(-1.4, 15, 4), new THREE.Vector3(15.6, 16.6, 6), 5); line(root, c1); line(root, c2); const sq = squares(root, 10, 0.6);
      return { scene, camera: cam(22, 6, 36, 138, -5, 17, 0), tick(t) { root.rotation.y = Math.sin(t * 0.15) * 0.1;
        for (let i = 0; i < 10; i++) { const u = (t * 0.2 + i / 10) % 1; if (u < 0.6) sq.put(i, c1, u / 0.6, 0.8); else sq.put(i, c2, (u - 0.6) / 0.4, 0.8); } sq.done(); } }; } }; },
  });

  // our own handset, drawn the way the machines are: its shell by its outlines, every part inside it by its edges, the processor in the accent
  function handsetSheet() {
    const P = buildPhone({ anisotropy: 1 }), I = buildInside({ anisotropy: 1 }), root = new THREE.Group(); root.add(P.group, I.group); root.updateMatrixWorld(true);
    const d = new Sheet(pen), m4 = new THREE.Matrix4(), out = new THREE.ExtrudeGeometry(rr(W, H, R), { depth: D, bevelEnabled: false, curveSegments: 16 }); out.translate(0, 0, -D / 2); d.add(out, { as: 'hull', th: 30 });
    d.add(flat(SW, SH, 0.62), { at: [0, SY, D / 2 + 0.012], as: 'hull' }); for (const dy of [RY, -RY]) d.add(new THREE.CylinderGeometry(RING, RING, 0.1, 36), { at: [IX, IY + dy, -D / 2 - 0.1], rot: [Math.PI / 2, 0, 0], as: 'hull' });
    I.group.traverse((o) => { if (!o.isMesh || o === I.die || o === I.lid) return; const as = o === I.soc ? 'hot' : 'inner'; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); d.addAt(o.geometry, m4, as, 30); } else d.addAt(o.geometry, o.matrixWorld, as, 30); });
    d.done(); d.group.add(veil()); root.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) { for (const k of ['map', 'bumpMap', 'normalMap']) m[k]?.dispose?.(); m.dispose(); } });
    return { group: d.group, size: 9.4, lift: 0, tick() {} };
  }
  // the handset seen through, with its screen live: its body and what is inside it as a line drawing, and on its face the
  // system's own screen (a still or a film, in the look's colours), a little clear so the inside shows behind it
  function wireHandset() {
    const hs = handset(); for (const m of [...hs.P.solid, ...hs.P.shell]) m.visible = false; for (const k of ['hole', 'eye', 'ear', 'shine', 'back']) { const o = hs.P.parts[k]; if (o) o.visible = false; }
    hs.P.screen.mat.opacity = 0.9; hs.P.screen.mat.depthWrite = false; hs.P.parts.scr.renderOrder = 8; const sheet = handsetSheet(); hs.group.add(sheet.group); hs.sheet = sheet; return hs;
  }
  // the machines: a drawing each, made when it is first seen. Some go round; the arm only works; the satellite drifts; ours shows its back
  const TURN = { phone: (t) => Math.PI + 0.62 * Math.sin(t * 0.24), heli: (t) => 0.5 + t * 0.2, guard: (t) => 0.5 + t * 0.15, sat: (t) => 0.6 + 0.5 * Math.sin(t * 0.17), arm: () => 0.75 };
  for (const name of ['phone', 'heli', 'guard', 'sat', 'arm']) make[name] = () => ({ scene: new THREE.Scene(), camera: cam(24, 0, 0, 10), drawing: true, fit: 1.25, tick() {}, lazy() { const m = name === 'phone' ? handsetSheet() : DRAW[name](pen), root = new THREE.Group(); root.add(m.group); const s = m.size * (name === 'phone' ? 4.5 : 3.5), scene = new THREE.Scene(); scene.add(root);
    return { scene, camera: cam(24, s * (name === 'phone' ? 0.25 : 0.62), s * (name === 'phone' ? 0.16 : 0.5), s * (name === 'phone' ? 0.95 : 0.82), 0, m.lift || 0, 0), tick(t) { root.rotation.y = TURN[name](t); m.tick(t); } }; } });

  // A view is a canvas of the page and what is drawn into it. add(canvas, 'heli') draws one of the named scenes;
  // add(canvas, (view, tools) => ({ scene, camera, tick(t, dt), drawing: true, fit })) draws a scene of the caller's own
  // (drawing: true means it is a line drawing in the shared pens; fit is the narrowest aspect at which nothing is cut).
  const views = [], tools = { THREE, pen, Sheet, veil, cam, squares, line, arc, miniPhone, handsetSheet, DESK, DRAW, ink, hot, inkM, hotM, lineM, handset, wireHandset, lit };
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = views.find((x) => x.el === e.target); if (v) v.seen = e.isIntersecting; }), { rootMargin: '120px' });
  function add(el, spec = el.dataset.spec) { const had = views.find((x) => x.el === el); if (had) return had; const view = { el, ctx: el.getContext('2d'), seen: false, w: 0, h: 0 }; Object.assign(view, typeof spec === 'function' ? spec(view, tools) : make[spec](view)); views.push(view); io.observe(el); return view; }
  function remove(el) { const i = views.findIndex((x) => x.el === el); if (i >= 0) { io.unobserve(el); views.splice(i, 1); } }
  document.querySelectorAll('canvas[data-spec]').forEach((el) => add(el));
  onLook((L) => { lookNow = L; for (const h of handsets) h.P.screen.look(L); ink.set(L.dark ? '#f2f1ec' : L.v.ink); hot.set(L.accent); hotM.color.copy(hot); inkM.color.copy(ink); lineM.color.copy(ink); pen.look(L); for (const v of views) { v.words = ''; v.scene.traverse((o) => { if (o.material && o.material.isMeshBasicMaterial && o.geometry?.type === 'RingGeometry') o.material.color.copy(ink); }); } });
  let last = performance.now(), t = 0;
  function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!still) t += dt;
    for (const v of views) { if (!v.seen) continue; const d = Math.min(devicePixelRatio || 1, 2), w = Math.min(MAXW, Math.round(v.el.clientWidth * d)), h = Math.min(MAXH, Math.round(v.el.clientHeight * d)); if (!w || !h) continue;
      if (v.lazy) { const made = v.lazy(); v.lazy = null; Object.assign(v, made); v.w = 0; }
      if (w !== v.w || h !== v.h) { v.el.width = v.w = w; v.el.height = v.h = h; v.camera.aspect = w / h; v.camera.zoom = v.fit ? Math.min(1, w / h / v.fit) : 1; v.camera.updateProjectionMatrix(); }
      if (v.drawing) pen.size(w, h, d);
      v.tick(t, dt); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.clear(); renderer.render(v.scene, v.camera);
      v.ctx.clearRect(0, 0, w, h); v.ctx.drawImage(gl, 0, MAXH - h, w, h, 0, 0, w, h); } }
  requestAnimationFrame(tick);
  return { add, remove, tools, specs: Object.keys(make), get: (n) => views.find((v) => v.el.dataset.spec === n) };
}
