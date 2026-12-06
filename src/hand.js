// A hand for the handset (round 88). The owner: "a complete visualization of different screens with a hand comes in, taps the button, a
// finger comes in, does that, a person swipes through it". One right hand, seen from its back, its first finger out: it comes into the
// picture from the lower right, presses the side key twice, plays the game with short strokes, holds the new app's tile, picks from its
// menu, types, presses "Add to the Store", pushes the Store's list, presses Missions and a mission: every touch the run itself shows
// (src/agent.js: its moments are RUNTIMES), at the place on the screen where the run draws it.
// The hand is made here, in the renderer, of plain forms (a rounded palm, a capsule a finger bone); no model is fetched. It is drawn after
// the handset and the scanner's picture, so it lies over both. Its look (the setting "handlook"): printed in dots like a picture in an old
// magazine (halftone), smooth as clay, or a white form with a drawn edge (lines).
// Every frame the page says the run's moment; where the fingertip is, how far it is lifted and whether the hand is there at all follow
// from that moment alone, so the hand goes with the page back and forth as the handset's screen does.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { W, D, SW, SH, SY } from './model.js';
import { clamp, smooth, lerp } from './kit.js';

// the touches: t0, t1 the finger is down from … to (the run's clock) · a, b where on the screen (parts of its width and height; b: it is
// drawn there while down) · key: the side key
const tap = (t, u, v, hold = 0.2) => ({ t0: t - 0.1, t1: t - 0.1 + hold, a: [u, v] }), drag = (t, a, b, d = 0.42) => ({ t0: t, t1: t + d, a, b });
const TOUCH = [{ t0: 1.27, t1: 1.62, key: true }, { t0: 1.77, t1: 2.12, key: true },
  drag(17.2, [0.5, 0.86], [0.74, 0.86]), drag(18.6, [0.62, 0.86], [0.62, 0.72]), drag(20.0, [0.62, 0.84], [0.38, 0.84]),
  { t0: 26.1, t1: 27.6, a: [0.33, 0.103] }, tap(28.9, 0.6, 0.19), tap(31.7, 0.35, 0.84, 0.14), tap(32.2, 0.62, 0.78, 0.14), tap(32.7, 0.26, 0.78, 0.14), tap(33.2, 0.7, 0.84, 0.14), tap(33.7, 0.45, 0.9, 0.14),
  tap(35.0, 0.5, 0.645, 0.24), drag(41.0, [0.5, 0.44], [0.5, 0.6], 0.5), drag(44.0, [0.5, 0.44], [0.5, 0.6], 0.5), tap(47.3, 0.725, 0.222), tap(49.3, 0.5, 0.31)];
const LEAD = 0.8, TRAIL = 0.6, LIFT = 1.5;

const VERT = `uniform float uOut; varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uOut, 1.); }`;
const FRAG = `uniform vec3 uInk, uPaper; uniform float uCell, uMode, uLine; varying vec3 vN;
void main(){ if (uLine > .5) { gl_FragColor = vec4(uInk, 1.); return; }
  vec3 n = normalize(vN); float l = clamp(dot(n, normalize(vec3(-.5, .66, .56))) * .8 + .34, 0., 1.), rim = pow(1. - clamp(n.z, 0., 1.), 2.4);
  if (uMode < .5) { vec2 p = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / uCell, f = fract(p) - .5; float r = sqrt(clamp(1. - l + rim * .35, 0., 1.)) * .66, aa = .7 / uCell; gl_FragColor = vec4(mix(uPaper, uInk, smoothstep(r + aa, r - aa, length(f))), 1.); }
  else if (uMode < 1.5) gl_FragColor = vec4(uPaper * (.34 + .74 * l) - rim * .12, 1.);
  else gl_FragColor = vec4(uPaper, 1.); }`;

export function createHand(phone) {
  const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root); root.visible = false;
  const U = { uInk: { value: new THREE.Color('#131211') }, uPaper: { value: new THREE.Color('#ebe6dc') }, uCell: { value: 5 }, uMode: { value: 0 } };
  const fill = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uOut: { value: 0 }, uLine: { value: 0 } } });
  const edge = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uOut: { value: 0.085 }, uLine: { value: 1 } }, side: THREE.BackSide });
  const add = (parent, geo, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { for (const m of [edge, fill]) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.renderOrder = m === edge ? 0 : 1; parent.add(o); } };
  // a finger: three bones, each a capsule from its joint to the next; returns its joints (to bend) and its tip
  const finger = (parent, at, lens, r, rot) => { const joints = []; let p = parent, y = 0; lens.forEach((L, i) => { const j = new THREE.Group(); j.position.set(i ? 0 : at[0], i ? y : at[1], i ? 0 : at[2]); if (!i && rot) j.rotation.set(...rot); p.add(j); const rr = r * (1 - i * 0.07); add(j, new THREE.CapsuleGeometry(rr, L, 6, 18), 0, L / 2, 0); joints.push(j); p = j; y = L; });
    const tip = new THREE.Object3D(); tip.position.set(0, y + r * 0.55, -r * 0.5); p.add(tip); return { joints, tip }; };
  // the palm (its back to the reader), the heel of the thumb, the wrist and the forearm; the measures are a hand's in the handset's own (1 is 1 cm)
  add(root, new RoundedBoxGeometry(8.5, 9.8, 2.5, 6, 1.2), 0, 4.7, -0.15); add(root, new THREE.SphereGeometry(2.3, 24, 16), -2.6, 2.9, -0.9, 1, 1.25, 0.8); add(root, new THREE.SphereGeometry(3.5, 24, 16), 0, 0.2, -0.1, 1, 0.9, 0.62);
  add(root, new THREE.CylinderGeometry(3.15, 4.3, 26, 28, 1), 0, -13, -0.1, 1, 1, 0.66);
  const index = finger(root, [-2.95, 9.2, 0], [4.2, 2.6, 2.2], 0.86, [0, 0, 0.05]), others = [finger(root, [-0.95, 9.6, 0], [4.6, 3.0, 2.3], 0.88, [0, 0, 0.01]), finger(root, [0.98, 9.3, 0], [4.2, 2.8, 2.2], 0.82, [0, 0, -0.04]), finger(root, [2.8, 8.5, -0.1], [3.3, 2.1, 1.9], 0.72, [0, 0, -0.1])];
  const thumb = finger(root, [-3.5, 2.4, -0.7], [4.4, 3.3, 2.7], 1.08, [-0.5, -0.7, 0.7]);
  // the pose "pointing": the first finger nearly straight, the others closed into the palm, the thumb laid over them
  others.forEach((f, k) => { f.joints[0].rotation.x = -1.42 + k * 0.03; f.joints[1].rotation.x = -1.7; f.joints[2].rotation.x = -1.0; });
  thumb.joints[1].rotation.set(-0.5, 0, -0.25); thumb.joints[2].rotation.x = -0.7;
  const bend = (k) => { index.joints[0].rotation.x = -0.1 - 0.12 * k; index.joints[1].rotation.x = -0.14 - 0.1 * k; index.joints[2].rotation.x = -0.08 + 0.1 * k; }; bend(0);

  const BASE = new THREE.Vector3(-0.38, 0.6, -0.52).normalize(), UP = new THREE.Vector3(0.12, 0.3, 1), pt = new THREE.Vector3(), nw = new THREE.Vector3(), dy = new THREE.Vector3(), dz = new THREE.Vector3(), dx = new THREE.Vector3(), tp = new THREE.Vector3(), m4 = new THREE.Matrix4(), acc = new THREE.Vector3(), an = new THREE.Vector3();
  let shown = false;
  phone.after = (renderer, camera) => { if (!shown) return; U.uCell.value = 5.2 * renderer.getPixelRatio(); renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = true; };
  return {
    // every frame: the run's moment, whether the hand is wanted, its look and its size
    frame(t, on, look = 'halftone', size = 1) {
      // every touch that is near in time has a say: where its place is, how far the finger is off it, whether it is down
      let wSum = 0, lift = 0, there = 0, down = 0; acc.set(0, 0, 0); an.set(0, 0, 0); const turn = phone.turn; turn.updateWorldMatrix(true, false);
      if (on) for (const g of TOUCH) { if (t < g.t0 - LEAD || t > g.t1 + TRAIL) continue; const w = smooth((t - (g.t0 - LEAD)) / (LEAD * 0.8)) * (1 - smooth((t - g.t1 - 0.12) / (TRAIL - 0.14))), ww = w * w + 1e-5, k = g.b ? smooth((t - g.t0) / (g.t1 - g.t0)) : 0, u = g.key ? 0 : lerp(g.a[0], g.b ? g.b[0] : g.a[0], k), v = g.key ? 0 : lerp(g.a[1], g.b ? g.b[1] : g.a[1], k);
        if (g.key) { pt.set(W / 2 + 0.16, 1.25, 0); nw.set(1, 0, 0); } else { pt.set(-SW / 2 + SW * u, SY + SH / 2 - SH * v, D / 2 + 0.03); nw.set(0, 0, 1); }
        const dn = smooth((t - (g.t0 - 0.22)) / 0.22) * (1 - smooth((t - g.t1) / 0.2)); acc.addScaledVector(pt, ww); an.addScaledVector(nw, ww); lift += (1 - dn) * ww; down = Math.max(down, dn * w); wSum += ww; there = Math.max(there, w); }
      shown = there > 0.004; root.visible = shown; if (!shown) return;
      const sW = turn.matrixWorld.getMaxScaleOnAxis(), s = sW * size; acc.multiplyScalar(1 / wSum); an.multiplyScalar(1 / wSum).normalize(); lift /= wSum; turn.localToWorld(acc); an.transformDirection(turn.matrixWorld);
      // the finger points into what it touches, from the lower right of the picture; the back of the hand faces the reader
      dy.copy(BASE).multiplyScalar(0.64).addScaledVector(an, -0.5).normalize(); dz.copy(UP).addScaledVector(dy, -UP.dot(dy)).normalize(); dx.crossVectors(dy, dz); m4.makeBasis(dx, dy, dz); root.quaternion.setFromRotationMatrix(m4); root.scale.setScalar(s);
      bend(down); U.uMode.value = look === 'clay' ? 1 : look === 'lines' ? 2 : 0;
      // put so that the fingertip is at its place (off it by the lift, and far out along its own arm while it comes or goes)
      root.position.set(0, 0, 0); root.updateMatrixWorld(true); index.tip.getWorldPosition(tp); const away = (1 - there) * (1 - there);
      root.position.copy(acc).sub(tp).addScaledVector(an, lift * LIFT * sW).addScaledVector(dy, -30 * s * away).addScaledVector(dz, 3 * s * away);
    },
  };
}
