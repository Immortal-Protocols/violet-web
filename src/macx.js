// (round 207) The Mac, seen through, as the handset is (the owner: "for the Mac companion app let's build a three.js x-ray Mac like we did for the
// phone and use that to tell the story; this way we keep it consistent"). A laptop drawn the way the handset's scan is drawn on Studio's light page:
// every part's edges in black, its faces a breath of grey, the inside seen through the shell: the logic board and its chip (in the accent, as the
// kernel), the battery's cells, the fans, the speakers, the keys. It comes in apart and closes up while its lid opens; the companion's live window
// (src/macdemo.js) stands on its screen, mapped there by a matrix3d each frame, so what the app does is seen on the Mac itself. The camera goes, step
// by step, to what each stage is about.
import * as THREE from 'three';

const INK = 0x0f0f0f, HOT = 0xff6200, SCR = { w: 28.4, h: 18.78 };   // (the screen has the window's own proportions, 1600 × 1058)
const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;

export function macX(win) {
  const canvas = document.createElement('canvas'); canvas.className = 'st-macx'; canvas.setAttribute('aria-hidden', 'true'); win.before(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 1, 600);
  const face = (o = 0.05) => new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
  const lineM = (o, c = INK) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
  const L = { shell: lineM(0.78), part: lineM(0.42), key: lineM(0.26), hot: lineM(0.95, HOT) }, F = { shell: face(0.045), part: face(0.06), hot: new THREE.MeshBasicMaterial({ color: HOT, transparent: true, opacity: 0.28, depthWrite: false }) };
  // one part: its faces and its edges; `grp` the group it moves with when the Mac is apart
  const part = (geo, grp, lm = L.part, fm = F.part, at = [0, 0, 0], ang = 24) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, fm), new THREE.LineSegments(new THREE.EdgesGeometry(geo, ang), lm)); g.position.set(...at); grp.add(g); return g; };
  const slab = (w, d, t, r) => { const g = new THREE.ExtrudeGeometry(rr(w, d, r), { depth: t, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g; };   // lying flat, t high, from y 0
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const mac = new THREE.Group(); scene.add(mac);
  // the base: its bottom, the inside, the top with the keys and the pad (apart, each at its own height)
  const G = { bottom: new THREE.Group(), inside: new THREE.Group(), top: new THREE.Group(), keys: new THREE.Group() }; for (const g of Object.values(G)) mac.add(g);
  part(slab(30.4, 21.5, 0.25, 1.1), G.bottom, L.shell, F.shell); for (const [x, z] of [[-12.6, -8.6], [12.6, -8.6], [-12.6, 8.6], [12.6, 8.6]]) part(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 18), G.bottom, L.part, F.part, [x, -0.1, z]);
  part(slab(30.4, 21.5, 0.9, 1.1), G.top, L.shell, F.shell, [0, 0.25, 0]);
  { const pad = slab(12.4, 7.8, 0.04, 0.7); part(pad, G.top, L.part, F.part, [0, 1.16, 6.4]); const well = slab(27.2, 11.6, 0.04, 0.5); part(well, G.top, L.key, F.part, [0, 1.16, -3.2]); }
  { const kw = 1.62, gap = 0.3, rows = [[13, 0.6], [14, 1], [14, 1], [13, 1], [12, 1], [11, 1]], z0 = -8.0; rows.forEach(([n, h], j) => { const tot = n * kw + (n - 1) * gap, z = z0 + j * (kw + gap) - (h < 1 ? 0.3 : 0);
      for (let i = 0; i < n; i++) { const w = j === 5 && i === 5 ? kw * 3 + gap * 2 : kw; if (j === 5 && (i === 6 || i === 7)) continue; part(box(w, 0.14, kw * h), G.keys, L.key, F.part, [-tot / 2 + i * (kw + gap) + w / 2, 1.24, z]); } }); }
  // the inside: the board with its chip, two fans, six cells, the speakers either side of the keys
  { const board = new THREE.Shape(); board.moveTo(-9, -3.6); board.lineTo(7, -3.6); board.lineTo(7, 1.2); board.lineTo(2, 1.2); board.lineTo(2, 3.6); board.lineTo(-9, 3.6); board.lineTo(-9, -3.6);
    const bg = new THREE.ExtrudeGeometry(board, { depth: 0.12, bevelEnabled: false }); bg.rotateX(-Math.PI / 2); part(bg, G.inside, L.part, F.part, [0, 0.42, -6.2]);
    const chip = part(box(3.2, 0.2, 3.2), G.inside, L.hot, F.hot, [-2.6, 0.62, -6.8]); chip.userData.chip = true;
    for (const [x, z] of [[-6.8, -7.4], [-6.8, -5], [0.6, -8.4]]) part(box(1.4, 0.24, 1.0), G.inside, L.part, F.part, [x, 0.62, z]);
    for (const x of [-11.2, 9.4]) part(new THREE.CylinderGeometry(2.1, 2.1, 0.5, 40), G.inside, L.part, F.part, [x, 0.7, -6.6]);
    for (let i = 0; i < 6; i++) part(box(4.3, 0.55, 8.4), G.inside, L.part, F.part, [-11.6 + i * 4.64, 0.6, 4.6]);
    for (const x of [-14.0, 14.0]) part(box(1.0, 0.5, 9.4), G.inside, L.part, F.part, [x, 0.6, -2.8]);
    for (const [x, z] of [[-15.1, -3.6], [-15.1, -1.4], [15.1, -2.4]]) part(box(0.4, 0.3, 1.1), G.inside, L.part, F.part, [x, 0.6, z]); }
  // the lid: on its hinge at the back; its back plate, the panel, the camera; the app stands on the panel
  const hinge = new THREE.Group(); hinge.position.set(0, 1.15, -10.75); mac.add(hinge); const lid = new THREE.Group(); hinge.add(lid);
  part(slab(30.4, 21.2, 0.42, 1.1).translate(0, 0, 10.6), lid, L.shell, F.shell);
  part(slab(29.4, 20.1, 0.04, 0.6).translate(0, -0.02, 10.6), lid, L.part, F.part);
  part(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16), lid, L.part, F.part, [0, -0.02, 0.6]);
  const corner = (x, z) => new THREE.Vector3(x, -0.06, z), Q = [corner(-SCR.w / 2, 1.15 + SCR.h), corner(SCR.w / 2, 1.15 + SCR.h), corner(SCR.w / 2, 1.15), corner(-SCR.w / 2, 1.15)];   // (top left, top right, foot right, foot left of the screen, as the lid stands open: its hinge side is the foot)
  const tmp = new THREE.Vector3();
  // where the camera goes for each step (desktop): yaw, pitch, distance, the point looked at
  const SHOTS = [[0.42, 0.32, 96, [0, 7.5, -3]], [0.22, 0.17, 78, [0, 10, -6]], [-0.18, 0.15, 72, [1.5, 9, -5.5]], [-0.42, 0.28, 92, [0, 8, -3.5]]];
  let W = 0, H = 0, dpr = 1, on = false;
  const size = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); if (w === W && h === H && d === dpr) return; W = w; H = h; dpr = d; renderer.setPixelRatio(d); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const toScreen = (v) => { tmp.copy(v).applyMatrix4(lid.matrixWorld).project(camera); return [(tmp.x * 0.5 + 0.5) * W, (-tmp.y * 0.5 + 0.5) * H]; };
  // the homography that takes the window's own box (w × h) to the four points on the screen, as a CSS matrix3d
  function fit(el, P) { const w = el.offsetWidth, h = el.offsetHeight; const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P;
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1 || 1e-6, g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
    const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1]; el.style.transform = `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`; }
  // q: the step (0 to 3, between them on the way), mk: how far in the Mac's stages the page is (0 out, 1 in)
  function update(q, mk, narrow) {
    const vis = mk > 0.002; canvas.style.visibility = vis ? 'visible' : 'hidden'; win.classList.toggle('mx', true); if (!vis) { if (on) { on = false; renderer.clear(); } win.style.visibility = 'hidden'; return; } on = true; size();
    const come = sm(mk), apart = 1 - sm((mk - 0.15) / 0.6), open = sm((mk - 0.45) / 0.55);
    G.bottom.position.y = -2.6 * apart; G.inside.position.y = 3.4 * apart; G.top.position.y = 7.2 * apart; G.keys.position.y = 10.4 * apart; hinge.position.y = 1.15 + 14 * apart; hinge.position.z = -10.75 - 3 * apart;
    lid.rotation.x = -lerp(0.04, 1.92, open);
    const j = Math.max(0, Math.min(2, Math.floor(q))), t = sm((q - j - 0.1) / 0.8), A = SHOTS[j], B = SHOTS[j + 1], yaw = lerp(A[0], B[0], t), pitch = lerp(A[1], B[1], t), aspect = W / H, far = lerp(A[2], B[2], t) * (narrow ? 1.45 : Math.max(1, 1.55 / aspect)) * lerp(1.35, 1, come), tg = [0, 1, 2].map((k) => lerp(A[3][k], B[3][k], t));
    camera.position.set(tg[0] + Math.sin(yaw) * Math.cos(pitch) * far, tg[1] + Math.sin(pitch) * far, tg[2] + Math.cos(yaw) * Math.cos(pitch) * far); camera.lookAt(tg[0], tg[1], tg[2]);
    // on a desktop the Mac stands left of the words; on a phone higher, over the words at the foot
    if (narrow) camera.setViewOffset(W, H, 0, H * 0.16, W, H); else camera.setViewOffset(W, H, W * 0.2, 0, W, H); camera.updateMatrixWorld(); scene.updateMatrixWorld();
    canvas.style.opacity = come.toFixed(3); renderer.render(scene, camera);
    const P = Q.map(toScreen); fit(win, P); const see = sm((open - 0.55) / 0.45); win.style.opacity = see.toFixed(3); win.style.visibility = see > 0.002 ? 'visible' : 'hidden';
  }
  return { update, canvas };
}
