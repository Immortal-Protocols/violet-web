// The laser bench: the handset lying back up in a jig on the bed of the machine, the scanner's head over it, the beam
// coming down to the spot it is writing, the spot lighting what is round it, a few sparks, and bloom so the light reads
// as light. Whoever uses it paints the back's picture (model's `back`) and tells it where the spot is.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildPhone, studio, W, H, D, FW, FH } from './model.js';

export function createBench(canvas, { orbit = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(DPR); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050505); scene.environment = studio(renderer); scene.environmentIntensity = 0.55; scene.fog = new THREE.Fog(0x050505, 42, 90);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the bed: dark anodised plate with its grid of holes
  const bedT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#1a1a1c'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#060606'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(32 + i * 64, 32 + j * 64, 9, 0, 7); x.fill(); } x.strokeStyle = 'rgba(255,255,255,0.05)'; x.strokeRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: bedT, metalness: 0.75, roughness: 0.5 })); bed.rotation.x = -Math.PI / 2; bed.receiveShadow = true; scene.add(bed);
  // the handset, back up, held by four corner blocks
  const P = buildPhone({ anisotropy: renderer.capabilities.getMaxAnisotropy() }); P.group.rotation.set(Math.PI / 2, 0, Math.PI); P.group.position.y = D / 2 + 0.3; scene.add(P.group);
  P.parts.back.material.roughness = 0.62;
  const jigM = new THREE.MeshStandardMaterial({ color: 0x2a2a2d, metalness: 0.85, roughness: 0.35 }), hotM = new THREE.MeshStandardMaterial({ color: 0xff6200, metalness: 0.3, roughness: 0.45 });
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  add(new RoundedBoxGeometry(W + 2.4, 0.3, H + 2.4, 2, 0.08), jigM, 0, 0.15, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { add(new RoundedBoxGeometry(1.5, 0.9, 0.5, 2, 0.06), hotM, sx * (W / 2 - 0.3), 0.75, sz * (H / 2 + 0.27)); add(new RoundedBoxGeometry(0.5, 0.9, 1.5, 2, 0.06), hotM, sx * (W / 2 + 0.27), 0.75, sz * (H / 2 - 0.3)); }
  // the head of the machine: a block with the lens under it
  const headM = new THREE.MeshStandardMaterial({ color: 0x1c1c1f, metalness: 0.8, roughness: 0.32 }), HEAD = new THREE.Vector3(0, 12.2, 0);
  add(new RoundedBoxGeometry(7, 4.4, 7, 3, 0.3), headM, 0, 16.4, 0); add(new THREE.CylinderGeometry(1.9, 2.2, 1.6, 48), headM, 0, 13.6, 0); add(new THREE.CylinderGeometry(1.45, 1.45, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0x0b0b0d, metalness: 0.4, roughness: 0.08 }), 0, 12.72, 0);
  add(new THREE.TorusGeometry(2.05, 0.06, 8, 64), hotM, 0, 13.1, 0).rotation.x = Math.PI / 2;
  // light: a soft key from the side, the room nearly dark, and the spot itself
  const key = new THREE.DirectionalLight(0xfff3e6, 1.5); key.position.set(-14, 20, 12); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd2ff, 1.3); rim.position.set(16, 10, -18); scene.add(rim, new THREE.HemisphereLight(0xffffff, 0x101010, 0.12));
  const glow = new THREE.PointLight(0xff8a3a, 0, 9, 1.6); scene.add(glow);
  // the beam and the spot
  const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.9), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.035, 1, 10, 1, true), beamM); beam.geometry.translate(0, 0.5, 0); scene.add(beam);
  const haze = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.26, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.2, 0.08), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); haze.geometry.translate(0, 0.5, 0); scene.add(haze);
  const spotT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,214,170,0.95)'); g.addColorStop(0.5, 'rgba(255,110,30,0.3)'); g.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const spot = new THREE.Sprite(new THREE.SpriteMaterial({ map: spotT, color: new THREE.Color(4, 3, 2.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(spot);
  // sparks: few, fine, quick
  const NS = 70, sp = new Float32Array(NS * 3), sv = new Float32Array(NS * 3), sl = new Float32Array(NS).fill(0), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(3, 1.8, 0.8), size: 0.07, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; scene.add(sparks); let si = 0;

  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.7, 0.9); composer.addPass(bloom); composer.addPass(new OutputPass());
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;

  const at = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), look = new THREE.Vector3(0, 0.6, 0.6);
  let on = false, t = 0, heat = 0, yaw = 0, drag = null, w = 1, h = 1;
  function setLaser(u, vv, lit) { on = lit; if (lit) { at.set(FW / 2 - u * FW, FH / 2 - vv * FH, -D / 2 - 0.004); P.group.localToWorld(at); } }
  function resize(nw, nh) { w = nw; h = nh; renderer.setSize(nw, nh, false); composer.setSize(nw, nh); camera.aspect = nw / nh; camera.updateProjectionMatrix(); }
  if (orbit) { canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, yaw }; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (drag) yaw = Math.max(-1.1, Math.min(1.1, drag.yaw + (e.clientX - drag.x) * 0.006)); }); const end = () => { drag = null; }; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); }
  function frame(dt) {
    t += dt; if (!drag && orbit) yaw += (0 - yaw) * (1 - Math.exp(-dt / 0.9));
    // the camera stands a little above and to the side, and drifts
    const narrow = w / h < 0.9, a = (narrow ? 0.2 : 0.5) + yaw + (still ? 0 : Math.sin(t * 0.16) * 0.1), dist = narrow ? 41 : 40, hgt = narrow ? 20 : 15.5, off = narrow ? 0 : -9;
    camera.position.set(Math.sin(a) * dist + off, hgt, Math.cos(a) * dist); camera.lookAt(off, narrow ? 3.4 : 3.0, 0);
    heat += ((on ? 1 : 0) - heat) * (1 - Math.exp(-dt / 0.08));
    const fl = 0.8 + Math.random() * 0.2; beamM.opacity = heat * 0.75 * fl; haze.material.opacity = heat * 0.09; spot.material.opacity = heat; glow.intensity = heat * 26 * fl;
    if (heat > 0.01) { v.copy(HEAD); const dir = v.sub(at).normalize(), len = HEAD.distanceTo(at); for (const b of [beam, haze]) { b.position.copy(at); b.quaternion.setFromUnitVectors(up, dir); b.scale.set(1, len, 1); } spot.position.copy(at).y += 0.03; const s = 0.5 + Math.random() * 0.14; spot.scale.set(s, s, 1); glow.position.copy(at).y += 0.5;
      if (on && !still) for (let k = 0; k < 2; k++) { const i = si++ % NS, an = Math.random() * 6.283, sp0 = 2 + Math.random() * 5; sp.set([at.x, at.y + 0.02, at.z], i * 3); sv.set([Math.cos(an) * sp0, 2.5 + Math.random() * 4, Math.sin(an) * sp0], i * 3); sl[i] = 0.25 + Math.random() * 0.25; } }
    for (let i = 0; i < NS; i++) { if (sl[i] <= 0) { sp[i * 3 + 1] = -50; continue; } sl[i] -= dt; sv[i * 3 + 1] -= 22 * dt; sp[i * 3] += sv[i * 3] * dt; sp[i * 3 + 1] = Math.max(0.62, sp[i * 3 + 1] + sv[i * 3 + 1] * dt); sp[i * 3 + 2] += sv[i * 3 + 2] * dt; }
    sg.attributes.position.needsUpdate = true;
    composer.render(dt);
  }
  return { back: P.back, setLaser, resize, frame, setAccent(hex) { hotM.color.set(hex); } };
}
