// The small views of the page, all drawn by one renderer into ordinary canvases: the things the kernel flies and
// guards (as the scanner would show them: glass faces, sharp edges), the phone beside a Mac and beside another phone,
// the phone to order (lit, and it turns under the finger), and the field of phones at the end.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildPhone, studio, DESIGNS, drawDesign, W, H, D, FW, FH, R, B, SW, SH, SY, flat, rand } from './model.js';

const FV = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
const FF = 'uniform vec3 uInk; uniform float uAmt; varying vec3 vN; varying vec3 vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uInk, (.035 + .34 * pow(f, 2.2)) * uAmt); }';

export function specimens(onLook) {
  const gl = document.createElement('canvas'), MAXW = 2600, MAXH = 1800;
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true }); renderer.setPixelRatio(1); renderer.setSize(MAXW, MAXH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0x000000, 0); renderer.setScissorTest(true);
  const env = studio(renderer), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ink = new THREE.Color('#f2f1ec'), hot = new THREE.Color('#ff6200'), groundC = new THREE.Color('#050505');
  const faceM = new THREE.ShaderMaterial({ uniforms: { uInk: { value: ink }, uAmt: { value: 1 } }, vertexShader: FV, fragmentShader: FF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const edgeM = new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.85 }), dimM = new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.3 });
  const hotM = new THREE.MeshBasicMaterial({ color: hot, toneMapped: false }), hotL = new THREE.LineBasicMaterial({ color: hot });
  let dark = true;
  // one part: its faces as glass, its edges as lines
  const part = (g, parent, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, th = 20, line = edgeM } = {}) => { const o = new THREE.Group(); o.add(new THREE.Mesh(g, faceM), new THREE.LineSegments(new THREE.EdgesGeometry(g, th), line)); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); parent.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 2, r);
  const cam = (fov, x, y, z, tx = 0, ty = 0, tz = 0) => { const c = new THREE.PerspectiveCamera(fov, 1, 0.1, 400); c.position.set(x, y, z); c.lookAt(tx, ty, tz); return c; };
  const handset = (parent, o) => part(rb(W * 0.2, H * 0.2, 0.22, 0.09), parent, { th: 30, ...o });

  const make = {
    // a small helicopter and a quadcopter beside it
    heli() { const scene = new THREE.Scene(), g = new THREE.Group(); scene.add(g);
      const f = new THREE.SphereGeometry(1, 12, 9); f.scale(1.55, 1.12, 1.05); part(f, g, { th: 1 });
      part(cyl(0.1, 0.24, 3.5, 8), g, { x: -2.85, y: 0.38, rz: Math.PI / 2 }); part(box(0.06, 1.1, 0.7), g, { x: -4.45, y: 0.85 }); part(box(0.5, 0.05, 1.5), g, { x: -4.2, y: 0.45 });
      part(box(1.1, 0.5, 0.9), g, { x: -0.4, y: 1.05 }); part(cyl(0.07, 0.07, 0.7, 8), g, { x: 0, y: 1.55 });
      const rotor = new THREE.Group(); rotor.position.y = 1.92; g.add(rotor); for (let i = 0; i < 5; i++) { const b = new THREE.Group(); b.rotation.y = (i / 5) * Math.PI * 2; rotor.add(b); part(box(3.5, 0.03, 0.2), b, { x: 1.9 }); } part(cyl(0.2, 0.2, 0.12, 12), rotor);
      const tail = new THREE.Group(); tail.position.set(-4.5, 0.85, 0.2); g.add(tail); for (let i = 0; i < 2; i++) part(box(0.1, 1.3, 0.03), tail, { rz: (i * Math.PI) / 2 });
      for (const z of [-0.78, 0.78]) { part(cyl(0.05, 0.05, 3.1, 8), g, { x: 0.1, y: -1.42, z, rz: Math.PI / 2 }); for (const x of [-0.7, 0.9]) part(cyl(0.035, 0.035, 0.6, 6), g, { x, y: -1.15, z: z * 0.92 }); }
      const q = new THREE.Group(); q.position.set(3.4, 1.5, 1.2); q.scale.setScalar(0.5); scene.add(q); part(box(0.9, 0.3, 0.9), q); const props = [];
      for (const [x, z] of [[1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]]) { part(box(1.7, 0.08, 0.12), q, { x: x / 2, z: z / 2, ry: Math.atan2(-z, x) }); part(cyl(0.16, 0.16, 0.2, 10), q, { x, y: 0.1, z }); props.push(part(box(1.5, 0.02, 0.1), q, { x, y: 0.24, z })); }
      part(new THREE.SphereGeometry(0.22, 8, 6), q, { y: -0.3 });
      return { scene, camera: cam(30, 4.5, 3.2, 12.5, -0.6, 0.3, 0), tick(t) { g.rotation.y = -0.5 + Math.sin(t * 0.3) * 0.35; g.position.y = Math.sin(t * 0.9) * 0.08; rotor.rotation.y = t * 9; tail.rotation.z = t * 14; q.position.y = 1.5 + Math.sin(t * 1.3) * 0.18; q.rotation.y = t * 0.4; props.forEach((p, i) => { p.rotation.y = t * (16 + i); }); } }; },
    // two networks and the box between them: what may pass goes through, the rest stops at it
    guard() { const scene = new THREE.Scene(), g = new THREE.Group(); scene.add(g);
      for (const x of [-3.6, 3.6]) { part(box(1.6, 3.6, 1.5), g, { x }); for (let i = 0; i < 7; i++) part(box(1.4, 0.34, 0.06), g, { x, y: -1.35 + i * 0.45, z: 0.76, line: dimM }); }
      part(rb(1.5, 1.5, 1.5, 0.12), g, { th: 30 }); const gate = part(new THREE.ConeGeometry(0.34, 0.6, 3), g, { rz: -Math.PI / 2, line: hotL });
      part(cyl(0.03, 0.03, 2.3, 6), g, { x: -1.9, rz: Math.PI / 2, line: dimM }); part(cyl(0.03, 0.03, 2.3, 6), g, { x: 1.9, rz: Math.PI / 2, line: dimM });
      const pulses = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), hotM); g.add(m); pulses.push({ m, o: i / 9, pass: i % 3 !== 1 }); }
      return { scene, camera: cam(30, 2.2, 3.2, 12.5), tick(t) { g.rotation.y = -0.25 + Math.sin(t * 0.25) * 0.18; gate.rotation.x = t; for (const p of pulses) { const u = (t * 0.22 + p.o) % 1, x = -2.9 + u * 5.8; p.m.position.set(p.pass ? x : Math.min(x, -0.95), p.pass ? 0 : 0.0, 0); p.m.visible = p.pass || x < -0.8; p.m.scale.setScalar(p.pass ? 1 : x > -1.2 ? 2.2 - (x + 1.2) * 3.5 : 1); } } }; },
    sat() { const scene = new THREE.Scene(), g = new THREE.Group(); scene.add(g);
      part(box(1.3, 1.6, 1.3), g); for (const s of [-1, 1]) { part(cyl(0.05, 0.05, 0.6, 6), g, { x: s * 0.95, rz: Math.PI / 2 }); part(new THREE.PlaneGeometry(3.2, 1.3, 8, 3), g, { x: s * 2.85, rx: -0.5, th: 0, line: dimM }); part(box(3.2, 1.3, 0.03), g, { x: s * 2.85, rx: -0.5 }); }
      const dish = new THREE.SphereGeometry(0.9, 14, 6, 0, Math.PI * 2, 0, 0.9); part(dish, g, { y: 1.75, rx: Math.PI, th: 1 }); part(cyl(0.03, 0.03, 0.9, 6), g, { y: 1.3 }); part(new THREE.ConeGeometry(0.3, 0.5, 10), g, { y: -1.05, rx: Math.PI });
      part(box(0.5, 0.35, 0.5), g, { y: 0.2, z: 0.85 }); part(cyl(0.02, 0.02, 1.6, 5), g, { x: 0.5, y: 0.2, z: 1.2, rx: Math.PI / 2 });
      const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, i) => new THREE.Vector3(Math.cos((i / 96) * 6.283) * 7.5, -2.6, Math.sin((i / 96) * 6.283) * 7.5 - 2))), dimM); scene.add(orbit);
      return { scene, camera: cam(30, 3.5, 2.6, 12.5), tick(t) { g.rotation.set(0.2 + Math.sin(t * 0.2) * 0.1, t * 0.16, 0.25); } }; },
    // an arm at work, for the machines of a factory
    arm() { const scene = new THREE.Scene(), g = new THREE.Group(); scene.add(g); g.position.y = -2.2;
      part(cyl(1.1, 1.3, 0.5, 20), g, { y: 0.25 }); const a = new THREE.Group(); a.position.y = 0.5; g.add(a); part(cyl(0.55, 0.55, 0.9, 16), a, { y: 0.45 });
      const b = new THREE.Group(); b.position.y = 0.9; a.add(b); part(cyl(0.42, 0.42, 1.0, 14), b, { rx: Math.PI / 2 }); part(box(0.5, 2.6, 0.5), b, { y: 1.3 });
      const c = new THREE.Group(); c.position.y = 2.6; b.add(c); part(cyl(0.36, 0.36, 0.9, 14), c, { rx: Math.PI / 2 }); part(box(0.38, 2.1, 0.38), c, { y: 1.05 });
      const d = new THREE.Group(); d.position.y = 2.1; c.add(d); part(cyl(0.26, 0.26, 0.6, 12), d, { rx: Math.PI / 2 }); part(box(0.5, 0.22, 0.3), d, { y: 0.35 }); const f1 = part(box(0.08, 0.5, 0.24), d, { x: -0.2, y: 0.7 }), f2 = part(box(0.08, 0.5, 0.24), d, { x: 0.2, y: 0.7 });
      part(box(5.5, 0.06, 3.4), g, { y: -0.03, line: dimM }); const work = part(box(0.6, 0.6, 0.6), g, { x: 2.6, y: 0.3, line: hotL });
      return { scene, camera: cam(30, 5, 3.6, 12.5, 0.4, 0.3, 0), tick(t) { const u = (Math.sin(t * 0.7) + 1) / 2; a.rotation.y = -0.5 + u * 0.9; b.rotation.z = -0.25 - u * 0.5; c.rotation.z = -0.9 - u * 0.5; d.rotation.z = -0.4 + u * 0.2; f1.position.x = -0.2 + u * 0.08; f2.position.x = 0.2 - u * 0.08; work.rotation.y = t * 0.3; } }; },
    // your Mac and the phone: asks go one way, apps come back
    mac() { const scene = new THREE.Scene(), g = new THREE.Group(); scene.add(g);
      part(rb(4.6, 0.14, 3.1, 0.06), g, { x: -2.4, y: -1.2, th: 30 }); const lid = new THREE.Group(); lid.position.set(-2.4, -1.13, -1.55); lid.rotation.x = -0.28; g.add(lid); part(rb(4.6, 3.0, 0.1, 0.05), lid, { y: 1.5, th: 30 }); part(box(4.2, 2.6, 0.01), lid, { y: 1.5, z: 0.06, line: dimM }); part(box(1.5, 0.02, 1.0), g, { x: -2.4, y: -1.12, z: 0.8, line: dimM });
      const ph = handset(g, { x: 3.3, y: -0.1, ry: -0.5, rx: -0.12 });
      const curve = (h) => new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.6, 0.4, 0), new THREE.Vector3(1.4, h, 0.6), new THREE.Vector3(3.1, 0.2, 0.3)), cs = [curve(2.6), curve(-1.4)];
      cs.forEach((c) => g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(40)), dimM))); const dots = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), hotM); g.add(m); dots.push(m); }
      return { scene, camera: cam(30, 1.2, 2.4, 12.5, 0.2, 0, 0), tick(t) { g.rotation.y = -0.2 + Math.sin(t * 0.25) * 0.14; ph.position.y = -0.1 + Math.sin(t * 0.8) * 0.06; dots.forEach((m, i) => { const up = i % 2 === 0, u = (t * 0.28 + i / 8) % 1; m.position.copy(cs[up ? 0 : 1].getPoint(up ? 1 - u : u)); }); } }; },
    // Violet, the phone you already have, the network: the way out goes through your own phone
    tether() { const scene = new THREE.Scene(), g = new THREE.Group(); scene.add(g);
      const a = handset(g, { x: -3.6, ry: 0.45 }), b = handset(g, { x: 0, ry: 0.1, s: 1.04 });
      const mast = new THREE.Group(); mast.position.set(3.9, -1.7, -0.5); g.add(mast); for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { const p = [new THREE.Vector3(x, 0, z), new THREE.Vector3(x * 0.12, 3.6, z * 0.12)]; mast.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), edgeM)); }
      for (let i = 1; i < 6; i++) { const s = 1 - i * 0.15, y = i * 0.6, sq = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, z]) => new THREE.Vector3(x * s, y, z * s)); mast.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(sq), dimM)); }
      const waves = []; for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 48, Math.PI * 0.8), hotM.clone()); w.material.transparent = true; w.position.set(3.9, 1.9, -0.5); w.rotation.z = Math.PI * 0.6; g.add(w); waves.push(w); }
      const c1 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-3.1, 0.3, 0.2), new THREE.Vector3(-1.8, 1.6, 0.4), new THREE.Vector3(-0.5, 0.3, 0.2)), c2 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.5, 0.5, 0.2), new THREE.Vector3(2.2, 2.6, 0), new THREE.Vector3(3.8, 1.9, -0.5));
      [c1, c2].forEach((c) => g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(40)), dimM))); const dots = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), hotM); g.add(m); dots.push(m); }
      return { scene, camera: cam(30, 0.6, 2, 12.5, 0.2, 0.2, 0), tick(t) { g.rotation.y = -0.12 + Math.sin(t * 0.25) * 0.12; a.position.y = Math.sin(t * 0.8) * 0.06; b.position.y = Math.sin(t * 0.8 + 1) * 0.06; waves.forEach((w, i) => { const u = (t * 0.4 + i / 3) % 1; w.scale.setScalar(0.4 + u * 1.5); w.material.opacity = 1 - u; }); dots.forEach((m, i) => { const u = (t * 0.3 + i / 6) % 1; m.position.copy((i % 2 ? c2 : c1).getPoint(u)); }); } }; },
    // the phone to order: lit, turning slowly, turned by the finger
    order(view) { const scene = new THREE.Scene(); scene.environment = env; const P = buildPhone({ anisotropy: 8 }), g = new THREE.Group(); g.add(P.group); scene.add(g);
      const cv = drawDesign(DESIGNS[0]); P.back.ctx.drawImage(cv, 0, 0); P.back.touch(); const sc = P.screen.ctx, im = new Image(); im.onload = () => { sc.drawImage(im, 0, 0, 720, 1600); P.screen.tex.needsUpdate = true; }; im.src = '/screens/home-many.png';
      const key = new THREE.DirectionalLight(0xfff6ec, 2.2); key.position.set(-8, 10, 18); const rim = new THREE.DirectionalLight(0xdbe6ff, 4); rim.position.set(12, 6, -12); scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x222222, 0.3));
      let yaw = 0, drag = null, vel = 0; const el = view.el; el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, yaw }; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
      el.addEventListener('pointermove', (e) => { if (drag) { const n = drag.yaw + (e.clientX - drag.x) * 0.01; vel = n - yaw; yaw = n; } }); const up = () => { drag = null; el.style.cursor = 'grab'; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      view.setBack = (canvas) => { P.back.ctx.drawImage(canvas, 0, 0); P.back.touch(); };
      return { scene, camera: cam(26, 0, 0, 39), lit: true, tick(t, dt) { if (!drag) { yaw += vel; vel *= Math.exp(-dt / 0.35); yaw += dt * 0.25; } g.rotation.set(-0.05, Math.PI + 0.5 + yaw, 0.04); g.position.y = Math.sin(t * 0.7) * 0.12; scene.environmentRotation.y = t * 0.1; } }; },
    // the end: a field of phones turning in a wave, every one with its own back
    finale() { const scene = new THREE.Scene(); scene.environment = env; scene.fog = new THREE.Fog(groundC.getHex(), 30, 100); const P = buildPhone({ anisotropy: 4 });
      const COLS = 15, ROWS = 7, N = COLS * ROWS, body = new THREE.InstancedMesh(P.bodyG, new THREE.MeshStandardMaterial({ color: 0x1b1b1e, metalness: 0.7, roughness: 0.34 }), N); scene.add(body);
      const backs = DESIGNS.map((d) => { const t = new THREE.CanvasTexture(drawDesign(d)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = flat(FW, FH, R - B); g.rotateY(Math.PI); g.translate(0, 0, -D / 2 - 0.003); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: t, metalness: 0.12, roughness: 0.7 }), Math.ceil(N / DESIGNS.length)); scene.add(m); return m; });
      const st = new THREE.TextureLoader().load('/screens/home-many.png'); st.colorSpace = THREE.SRGBColorSpace; const sg = flat(SW, SH, 0.62); sg.translate(0, SY, D / 2 + 0.004); const screens = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: st, color: 0x8f8f8f, toneMapped: false }), N); scene.add(screens);
      const key = new THREE.DirectionalLight(0xfff6ec, 2.4); key.position.set(-10, 30, 20); const rim = new THREE.DirectionalLight(0xdbe6ff, 3.4); rim.position.set(20, 12, -30); scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x111111, 0.25));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), rnd = rand(4), jit = Array.from({ length: N }, () => rnd());
      view.fog = scene.fog;
      return { scene, camera: cam(32, 0, 26, 58, 0, -2, -24), lit: true, tick(t) { const cnt = backs.map(() => 0);
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c, x = (c - (COLS - 1) / 2) * 10.2, z = -r * 13.5 + 6, wave = t * 0.55 - c * 0.3 - r * 0.42, turn = wave + Math.sin(wave) * 0.9;
          e.set(-0.1, turn + jit[i] * 0.2, 0); m4.compose(v.set(x, Math.sin(wave * 1.3) * 0.7, z), q.setFromEuler(e), one); body.setMatrixAt(i, m4); screens.setMatrixAt(i, m4); const k = i % backs.length; backs[k].setMatrixAt(cnt[k]++, m4); }
        body.instanceMatrix.needsUpdate = screens.instanceMatrix.needsUpdate = true; backs.forEach((b) => { b.instanceMatrix.needsUpdate = true; }); } }; },
  };
  let view = null;   // the view being built (a builder may hang things on it)
  const views = [...document.querySelectorAll('canvas[data-spec]')].map((el) => { view = { el, ctx: el.getContext('2d'), seen: false, w: 0, h: 0 }; Object.assign(view, make[el.dataset.spec](view)); return view; });
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = views.find((x) => x.el === e.target); if (v) v.seen = e.isIntersecting; }), { rootMargin: '120px' }); views.forEach((v) => io.observe(v.el));
  onLook((L) => { dark = L.dark; ink.set(L.dark ? '#f2f1ec' : L.v.ink); hot.set(L.accent); groundC.set(L.ground); hotM.color.copy(hot); hotL.color.copy(hot); faceM.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending; faceM.uniforms.uAmt.value = dark ? 1 : 1.5; faceM.needsUpdate = true; for (const v of views) { if (v.fog) v.fog.color.copy(groundC); v.scene.traverse((o) => { if (o.material && o.material !== hotM && o.material.isMeshBasicMaterial && o.material.transparent && !o.material.map) o.material.color.copy(hot); }); } });
  let last = performance.now(), t = 0;
  function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!still) t += dt;
    for (const v of views) { if (!v.seen) continue; const d = Math.min(devicePixelRatio || 1, 2), w = Math.min(MAXW, Math.round(v.el.clientWidth * d)), h = Math.min(MAXH, Math.round(v.el.clientHeight * d)); if (!w || !h) continue;
      if (w !== v.w || h !== v.h) { v.el.width = v.w = w; v.el.height = v.h = h; v.camera.aspect = w / h; v.camera.updateProjectionMatrix(); }
      v.tick(t, dt); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.clear(); renderer.render(v.scene, v.camera);
      v.ctx.clearRect(0, 0, w, h); v.ctx.drawImage(gl, 0, MAXH - h, w, h, 0, 0, w, h); } }
  requestAnimationFrame(tick);
  return { order: views.find((v) => v.el.dataset.spec === 'order') };
}
