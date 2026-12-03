// The handset on the stage. Three ways of showing it, each a number from 0 to 1 that the page sets:
//   glass: the back turns to glass and what is inside is seen, lit like the outside (after the reference: a shell
//          going clear over a lit, detailed interior);
//   lift and focus: the lid over the processor lifts away, the processor's die shows;
//   scan:  the scanner's picture (after the reference of slices travelling through an object): every part drawn as
//          density, summed where parts overlap, mapped through a palette, with a slab that travels through the depth
//          and lights what it passes.
import * as THREE from 'three';
import { H, D, FW, FH, R, B, IX, IY, flat, DESIGNS, drawDesign, wordmark, TW, TH, PLATE, studio, buildPhone } from './model.js';
import { buildInside, SOC, TAGS } from './inside.js';
export { DESIGNS, TW, TH, PLATE, wordmark, SOC, TAGS };
export { mark } from './model.js';

export const PALETTES = ['bone', 'thermal', 'spectrum', 'trace'];
const DV = `uniform mat4 uInv; varying vec3 vN; varying vec3 vV; varying vec3 vL;
void main(){ vec4 lp = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    lp = instanceMatrix * lp; n = mat3(instanceMatrix) * n;
  #endif
  vec4 wp = modelMatrix * lp; vL = (uInv * wp).xyz; vec4 mv = viewMatrix * wp;
  vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const DF = `uniform float uSlab, uThick; varying vec3 vN; varying vec3 vV; varying vec3 vL;
void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV)));
  float d = .007 + .13 * pow(f, 2.6);
  float z = clamp((vL.z + .46) / .9, 0., 1.);                 // 0 at the back, 1 at the glass
  float x = (z - uSlab) / uThick; float inSlab = exp(-x * x);
  gl_FragColor = vec4(d * mix(.55, 2.2, inSlab), d * inSlab, 0., 1.); }`;
const PF = `uniform sampler2D tD; uniform float uAmt, uPal, uDark, uGain; uniform vec2 uTexel; uniform vec3 uInk, uHot; varying vec2 vUv;
vec3 ramp(float t, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e){ t = clamp(t, 0., 1.) * 4.; return t < 1. ? mix(a, b, t) : t < 2. ? mix(b, c, t - 1.) : t < 3. ? mix(c, d, t - 2.) : mix(d, e, t - 3.); }
vec3 pal(float i, float d, float hot){
  float h = smoothstep(.3, .85, hot);
  if (i < .5) return mix(uInk * (uDark > .5 ? d : 1.), uHot, h);                                                                   // bone: the ink, with the slab in the accent
  if (i < 1.5) return ramp(d + h * .3, vec3(.02, .0, .08), vec3(.2, .05, .55), vec3(.78, .12, .4), vec3(1., .45, .02), vec3(1., .96, .72)); // thermal
  if (i < 2.5) return ramp(d + h * .3, vec3(.02, .08, .55), vec3(.05, .38, .95), vec3(.1, .8, .88), vec3(.36, .92, .5), vec3(.95, .97, .34)); // spectrum
  return mix(uInk * (uDark > .5 ? d * .85 : 1.), mix(uHot, vec3(1., .88, .45), smoothstep(.75, 1., hot)), h); }                      // trace: grey, with what the slab passes lit hot
float dens(vec2 uv){ return 1. - exp(-texture2D(tD, uv).r * uGain); }
void main(){ vec4 t = texture2D(tD, vUv); float d = 1. - exp(-t.r * uGain), hot = 1. - exp(-t.g * uGain * 1.6);
  float e = abs(dens(vUv + vec2(uTexel.x, 0.)) - dens(vUv - vec2(uTexel.x, 0.))) + abs(dens(vUv + vec2(0., uTexel.y)) - dens(vUv - vec2(0., uTexel.y)));
  d = clamp(d * .82 + e * 2.2, 0., 1.);
  float lo = floor(uPal), fr = uPal - lo; vec3 c = mix(pal(lo, d, hot), pal(lo + 1., d, hot), smoothstep(0., 1., fr));
  float a = uDark > .5 ? smoothstep(0., .08, d) : clamp(d * 1.2 + hot * .3, 0., 1.);
  gl_FragColor = vec4(c, a * uAmt); }`;

export function createPhone(canvas, { shadows = true, inside: withInside = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene(); scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 200); camera.position.set(0, 0, 46);
  const key = new THREE.DirectionalLight(0xfff6ec, 2.1), rimA = new THREE.DirectionalLight(0xfff0e4, 4.6), rimB = new THREE.DirectionalLight(0xdbe6ff, 3), fill = new THREE.HemisphereLight(0xffffff, 0x222222, 0.25);
  key.castShadow = shadows; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 80 });
  scene.add(key, key.target, rimA, rimA.target, rimB, rimB.target, fill);
  const lights = [[key, 2.1, [-9, 11, 20]], [rimA, 4.6, [13, 8, -12]], [rimB, 3, [-14, -5, -9]]];

  const root = new THREE.Group(), turn = new THREE.Group(); root.add(turn); scene.add(root); root.rotation.order = 'XYZ';
  const P = buildPhone({ anisotropy: aniso }); turn.add(P.group);
  const cvs = DESIGNS.map(drawDesign); P.back.ctx.drawImage(cvs[0], 0, 0); P.back.touch();
  // the glass that the back becomes: nothing of its own colour, only what it reflects
  const sheenM = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const sheen = new THREE.Mesh(flat(FW, FH, R - B), sheenM); sheen.rotation.y = Math.PI; sheen.position.z = -D / 2 - 0.004; turn.add(sheen);
  const I = withInside ? buildInside({ anisotropy: aniso }) : null;
  if (I) { I.group.visible = false; turn.add(I.group); I.group.traverse((o) => o.layers.enable(1)); I.die.layers.set(0); }
  const lidZ = I ? I.lid.position.z : 0;
  // a soft shadow on the floor under it, for the light grounds
  const shT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shT, transparent: true, opacity: 0, depthWrite: false })); floor.rotation.x = -Math.PI / 2; scene.add(floor);

  // ── the scanner's picture: density into a target, then through a palette onto the stage
  const DU = { uInv: { value: new THREE.Matrix4() }, uSlab: { value: 0.5 }, uThick: { value: 0.09 } };
  const densM = new THREE.ShaderMaterial({ uniforms: DU, vertexShader: DV, fragmentShader: DF, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const shellScan = new THREE.Group(); { const m = new THREE.Mesh(P.bodyG); const isl = new THREE.Mesh(P.islG); isl.rotation.y = Math.PI; isl.position.set(IX, IY, -D / 2); shellScan.add(m, isl); shellScan.traverse((o) => o.layers.set(1)); turn.add(shellScan); }
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const PU = { tD: { value: rt.texture }, uAmt: { value: 0 }, uPal: { value: 0 }, uDark: { value: 1 }, uGain: { value: 5 }, uTexel: { value: new THREE.Vector2(1, 1) }, uInk: { value: new THREE.Color(0xf2f1ec) }, uHot: { value: new THREE.Color(0xff4a00) } };
  const post = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ uniforms: PU, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PF, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  post.frustumCulled = false; const postScene = new THREE.Scene(); postScene.add(post); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ── the screen: what is showing and what fades in over it, stills or film
  const sources = new Map(); let sA = null, sB = null, sMix = 0, sDirty = true;
  function source(name) {
    if (!name) return null; if (sources.has(name)) return sources.get(name);
    const video = /\.(mp4|webm)$/.test(name), el = video ? Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: `/film/${name}` }) : Object.assign(new Image(), { src: `/screens/${name}.png` });
    const s = { el, video, ready: false }; el.addEventListener(video ? 'loadeddata' : 'load', () => { s.ready = true; sDirty = true; }); sources.set(name, s); return s;
  }
  function setScreens(a, b, mix = 0) {
    const A = source(a), Bs = source(b);
    if (A !== sA || Bs !== sB) { for (const s of [sA, sB]) if (s && s.video && s !== A && s !== Bs) s.el.pause(); for (const s of [A, Bs]) if (s && s.video) s.el.play().catch(() => {}); sA = A; sB = Bs; sDirty = true; }
    if (Math.abs(mix - sMix) > 0.002) { sMix = mix; sDirty = true; }
  }
  function replay(name, at = 0) { const s = source(name); if (s && s.video) { try { s.el.currentTime = at; } catch { /* not loaded yet */ } s.el.play().catch(() => {}); } }
  function drawScreen() {
    const moving = (sA && sA.video && sA.ready) || (sB && sB.video && sB.ready && sMix > 0);
    if (!sDirty && !moving) return; sDirty = false; const sc = P.screen.ctx;
    sc.globalAlpha = 1; sc.fillStyle = '#0b0b0b'; sc.fillRect(0, 0, 720, 1600);
    if (sA && sA.ready) sc.drawImage(sA.el, 0, 0, 720, 1600);
    if (sB && sB.ready && sMix > 0.003) { sc.globalAlpha = sMix; sc.drawImage(sB.el, 0, 0, 720, 1600); sc.globalAlpha = 1; }
    P.screen.tex.needsUpdate = true;
  }

  // ── state
  const s = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, scan: 0, slab: 0.5, pal: 0, a: 1 };
  const target = { ...s, spin: 0 };
  let spin = 0, design = 0, auto = true, wasFront = true, px = 0, py = 0, tx = 0, ty = 0, w = 1, h = 1, t = 0, intro = 0, darkMode = true, own = -1, pin = -1;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; if (still) intro = 1;
  const sm = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

  function paint(i) { P.back.ctx.drawImage(cvs[i], 0, 0); P.back.touch(); }
  function setDesign(i, { user = false } = {}) { design = ((i % cvs.length) + cvs.length) % cvs.length; if (user) auto = false; paint(design); api.onDesign?.(design); }
  function addDesign(art) { const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d'); c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH); c.drawImage(art, 0, 0, TW, TH); wordmark(c); if (own < 0) own = cvs.push(cv) - 1; else cvs[own] = cv; return own; }
  function resize(nw, nh) { w = nw; h = nh; renderer.setSize(nw, nh, false); camera.aspect = nw / nh; camera.updateProjectionMatrix(); const rw = Math.max(4, Math.round(nw * DPR)), rh = Math.max(4, Math.round(nh * DPR)); rt.setSize(rw, rh); PU.uTexel.value.set(1 / rw, 1 / rh); }
  function pointer(nx, ny) { tx = nx; ty = ny; }
  function setMode(L) { darkMode = L.dark; PU.uInk.value.set(L.dark ? '#f2f1ec' : L.v.ink); PU.uHot.value.set(L.accent); PU.uDark.value = L.dark ? 1 : 0; if (I) I.die.material.color.set(L.pure || L.accent); }

  const v = new THREE.Vector3(), inv = new THREE.Matrix4();
  function frame(dt) {
    t += dt; if (intro < 1) intro = Math.min(1, intro + dt / 2.2);
    const k = 1 - Math.exp(-dt / 0.13), kp = 1 - Math.exp(-dt / 0.4), rise = 1 - Math.pow(1 - intro, 3);
    for (const n in s) s[n] += (target[n] - s[n]) * k;
    px += (tx - px) * kp; py += (ty - py) * kp;
    // In the opening the handset turns by itself; when the story begins it comes round to its face and rests.
    const sw = target.spin; if (!still) spin += dt * 0.42 * sw;
    const rest = Math.round(spin / (Math.PI * 2)) * Math.PI * 2; spin += (rest - spin) * (1 - Math.min(1, sw * 3)) * (1 - Math.exp(-dt / 0.22));
    const calm = 1 - Math.max(s.glass, s.scan), ry = s.ry + spin + px * 0.1 * calm + (1 - rise) * -1.4, bob = still ? 0 : Math.sin(t * 0.8) * 0.16 * Math.min(1, sw);
    root.position.set(s.x, s.y + bob - (1 - rise) * 5, s.z); root.scale.setScalar(s.s); root.rotation.set(s.rx + py * 0.06 * calm, 0, s.rz + (still ? 0 : Math.sin(t * 0.5) * 0.012 * Math.min(1, sw))); turn.rotation.y = ry;
    const front = Math.cos(ry) > 0.25; if (front && !wasFront && auto && sw > 0.5) setDesign(design + 1); wasFront = front;
    root.updateMatrixWorld(true);

    // light follows the handset and comes up with it at the start
    for (const [l, i, o] of lights) { l.intensity = i * rise * (darkMode ? 1 : 0.8); l.position.set(s.x + o[0], s.y + o[1], o[2]); l.target.position.set(s.x, s.y, 0); }
    const gl = sm(s.glass); fill.intensity = ((darkMode ? 0.2 : 0.9) + gl * 0.5) * rise; scene.environmentIntensity = ((darkMode ? 1 : 1.25) + gl * 0.25) * rise; scene.environmentRotation.y = t * 0.11; renderer.toneMappingExposure = 1.05 + gl * 0.2;
    // the shell: solid, or glass, or gone while the scanner's picture stands in its place
    const lit = Math.max(0, 1 - s.scan * 1.6) * s.a, g = sm(s.glass);
    for (const m of P.solid) { m.opacity = lit; m.depthWrite = lit > 0.6; }
    for (const m of P.shell) { m.opacity = lit * (1 - g * 0.94); m.depthWrite = lit > 0.6 && g < 0.3; }
    P.parts.back.material.opacity = lit * (1 - g); P.screen.mat.opacity = lit * rise; P.parts.hole.material.opacity = P.parts.ear.material.opacity = lit;
    sheenM.opacity = g * 0.3 * lit; P.group.visible = lit > 0.004; sheen.visible = g > 0.01 && lit > 0.004;
    floor.material.opacity = (darkMode ? 0 : 0.2) * rise * lit; floor.position.set(s.x, s.y - (H / 2) * s.s - 0.9, 0); floor.scale.set(11 * s.s, 5 * s.s, 1);
    drawScreen();
    if (I) {
      I.group.visible = (g > 0.004 && lit > 0.004) || s.scan > 0.004;
      const fading = lit < 0.99, lf = sm(s.lift);
      for (const m of I.mats) { const tr = fading || (m === I.lid.material && lf > 0.01); if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = m === I.lid.material ? lit * (1 - sm(s.lift * 1.3)) : lit; }
      I.lid.position.z = lidZ - lf * 2.2; I.lid.rotation.x = lf * 0.5; I.lid.visible = lf < 0.98;
      I.die.material.opacity = sm(s.focus) * lit;
    }
    // the scanner's picture
    const scanning = s.scan > 0.004 && I;
    if (scanning) {
      DU.uInv.value.copy(inv.copy(turn.matrixWorld).invert()); DU.uSlab.value = s.slab; PU.uAmt.value = sm(s.scan) * s.a; PU.uPal.value = pin >= 0 ? pin : s.pal;
      scene.overrideMaterial = densM; camera.layers.set(1); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(null); scene.overrideMaterial = null; camera.layers.set(0);
    }
    canvas.style.opacity = s.a;
    renderer.autoClear = true; renderer.render(scene, camera);
    if (scanning) { renderer.autoClear = false; renderer.render(postScene, postCam); renderer.autoClear = true; }
  }
  function project(x, y, z) { v.set(x, y, z).applyMatrix4(turn.matrixWorld).project(camera); return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }; }
  const api = { target, state: s, frame, resize, pointer, setDesign, addDesign, setScreens, replay, setMode, project, designCanvas: (i) => cvs[i], back: P.back,
    get design() { return design; }, get designs() { return cvs.length; }, onDesign: null, skipIntro() { intro = 1; }, pinPalette(i) { pin = i; },
    repaint() { DESIGNS.forEach((d, i) => { cvs[i] = drawDesign(d); }); paint(design); } };
  return api;
}
