// The laser at work: the handset held in the air, back to you, moving a little; the head of the machine above it; the
// beam coming down to the spot it is writing, the spot lighting what is round it, sparks, and bloom so the light reads
// as light. Whoever uses it paints the back's picture (model's `back`) and tells it where on the back the spot is.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildPhone, studio, islandH, H, D, FW, FH } from './model.js';

export function createBench(canvas, { orbit = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(DPR); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050505); scene.environment = studio(renderer); scene.environmentIntensity = 0.5;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 300), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const key = new THREE.DirectionalLight(0xfff4e8, 0.9); key.position.set(-10, 12, 22); const rim = new THREE.DirectionalLight(0xdfe8ff, 2.4); rim.position.set(14, 6, -12); scene.add(key, rim);

  // the handset, back to the camera
  const P = buildPhone({ anisotropy: renderer.capabilities.getMaxAnisotropy() }), rig = new THREE.Group(), turn = new THREE.Group(); turn.rotation.y = Math.PI; turn.add(P.group); rig.add(turn); scene.add(rig);
  for (const m of [...P.solid, ...P.shell]) { if (m.depthWrite === false) continue; m.transparent = false; m.depthWrite = true; }
  // the head of the machine: a block with its fins, the lens under it, a ring in the accent
  const hot = new THREE.Color(0xff6200), head = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x1b1b1e, metalness: 0.85, roughness: 0.32 }), steel = new THREE.MeshStandardMaterial({ color: 0x8d9095, metalness: 1, roughness: 0.25 }), ringM = new THREE.MeshStandardMaterial({ color: hot, metalness: 0.3, roughness: 0.4 });
  { const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); head.add(o); return o; };
    add(new RoundedBoxGeometry(5.4, 3.6, 5.4, 3, 0.3), dark, 0, 2.6, 0); for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(5.7, 0.12, 5.7), dark, 0, 1.2 + i * 0.36, 0);
    add(new THREE.CylinderGeometry(1.5, 1.7, 1.2, 40), steel, 0, 0.2, 0); add(new THREE.CylinderGeometry(1.15, 1.35, 0.9, 40), dark, 0, -0.8, 0); add(new THREE.TorusGeometry(1.52, 0.09, 10, 48), ringM, 0, -0.3, 0).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 32), new THREE.MeshPhysicalMaterial({ color: 0x0a0a12, roughness: 0.04, clearcoat: 1, iridescence: 1 }), 0, -1.26, 0);
    add(new THREE.CylinderGeometry(0.22, 0.22, 9, 12), dark, 0, 8.6, 0); add(new RoundedBoxGeometry(2.2, 0.8, 0.9, 2, 0.1), ringM, 2.2, 2.6, 2.3); }
  head.position.set(4.6, 13.6, 13); scene.add(head);
  // beam, spot, light, sparks
  const glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, 0.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), haloM = new THREE.MeshBasicMaterial({ color: hot, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 1, 8, 1, true), beamM), halo = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1, 10, 1, true), haloM); scene.add(beam, halo);
  const spot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: new THREE.Color(4, 2.4, 1.2), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })); spot.scale.setScalar(1.5); scene.add(spot);
  const lamp = new THREE.PointLight(hot, 0, 16, 2); scene.add(lamp);
  const NS = 90, sp = new Float32Array(NS * 3), sv = new Float32Array(NS * 3), sl = new Float32Array(NS), spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(spG, new THREE.PointsMaterial({ color: new THREE.Color(3, 1.7, 0.7), size: 0.11, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sparks.frustumCulled = false; scene.add(sparks); for (let i = 0; i < NS; i++) sp[i * 3 + 1] = -999;
  const composer = new EffectComposer(renderer), bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.85, 0.55, 0.86); composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

  let t = 0, lu = 0.5, lv = 0.5, on = false, glow = 0, w = 1, h = 1, drag = 0, down = false, lx = 0, ns = 0;
  if (orbit) { canvas.addEventListener('pointerdown', (e) => { down = true; lx = e.clientX; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (down) { drag += (e.clientX - lx) * 0.008; lx = e.clientX; } }); const up = () => { down = false; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), n = new THREE.Vector3();
  function resize(nw, nh) { w = nw; h = nh; renderer.setSize(nw, nh, false); composer.setSize(nw, nh); camera.aspect = nw / nh; const narrow = nw / nh < 0.9, mid = orbit || narrow, z = orbit ? Math.max(46, 34 / Math.min(1.2, nw / nh)) : narrow ? 62 : 47;
    camera.position.set(mid ? 0 : -5.5, 1.2, z); camera.lookAt(mid ? 0 : -5.5, narrow && !orbit ? 2.5 : 1.2, 0); camera.updateProjectionMatrix(); rig.position.set(mid ? 0 : 1.5, narrow && !orbit ? 3 : 0, 0); rig.userData.b = 0; head.position.set(mid ? 3.4 : 6.2, orbit ? 14.5 : narrow ? 17 : 13.4, 13); }
  function frame(dt) {
    t += dt; const sway = still ? 0 : 1;
    rig.rotation.set(0.1 + Math.sin(t * 0.31) * 0.08 * sway, -0.42 + Math.sin(t * 0.23) * 0.3 * sway + drag, Math.sin(t * 0.19) * 0.04 * sway); rig.position.y += (Math.sin(t * 0.6) * 0.25 * sway - (rig.userData.b || 0)); rig.userData.b = Math.sin(t * 0.6) * 0.25 * sway; rig.updateMatrixWorld(true);
    // where on the back the spot is, in the room
    const x = FW / 2 - lu * FW, y = FH / 2 - lv * FH; b.set(x, y, -D / 2 - islandH(x, y) - 0.012).applyMatrix4(P.group.matrixWorld); n.set(0, 0, -1).transformDirection(P.group.matrixWorld);
    a.set(0, -1.3, 0).applyMatrix4(head.matrixWorld); head.lookAt(b.x, b.y - 40, b.z + 14); head.rotation.set(Math.atan2(b.z - head.position.z, head.position.y - b.y) * 0.5, 0, Math.atan2(b.x - head.position.x, head.position.y - b.y) * 0.5);
    glow += ((on ? 1 : 0) - glow) * (1 - Math.exp(-dt / 0.05)); const flick = 0.82 + 0.18 * Math.sin(t * 97) * Math.sin(t * 41);
    dir.subVectors(b, a); const len = dir.length(); mid.addVectors(a, b).multiplyScalar(0.5); q.setFromUnitVectors(up, dir.normalize());
    for (const o of [beam, halo]) { o.position.copy(mid); o.quaternion.copy(q); o.scale.set(1, len, 1); o.visible = glow > 0.02; } beamM.opacity = glow * flick; haloM.opacity = 0.14 * glow;
    spot.position.copy(b).addScaledVector(n, 0.05); spot.material.opacity = glow * flick; spot.scale.setScalar(1.1 + 0.5 * flick); lamp.position.copy(b).addScaledVector(n, 0.9); lamp.intensity = 46 * glow * flick;
    // sparks: thrown off the surface, falling, going out
    if (on && !still) for (let k = 0; k < 2; k++) { const i = ns++ % NS; sp.set([b.x, b.y, b.z], i * 3); sv.set([n.x * 3 + (Math.random() - 0.5) * 5, n.y * 3 + Math.random() * 4, n.z * 3 + (Math.random() - 0.5) * 5], i * 3); sl[i] = 0.35 + Math.random() * 0.4; }
    for (let i = 0; i < NS; i++) { if (sl[i] <= 0) { sp[i * 3 + 1] = -999; continue; } sl[i] -= dt; sv[i * 3 + 1] -= 16 * dt; for (let k = 0; k < 3; k++) sp[i * 3 + k] += sv[i * 3 + k] * dt; } spG.attributes.position.needsUpdate = true;
    composer.render();
  }
  return { back: P.back, setLaser(u, v, lit) { lu = u; lv = v; on = lit; }, resize, frame, setAccent(hex) { hot.set(hex); ringM.color.copy(hot); lamp.color.copy(hot); haloM.color.copy(hot); } };
}
