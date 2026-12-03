// The handset on the stage. Ways of showing it, each a number from 0 to 1 that the page sets:
//   glass:  the back turns to glass and what is inside is seen, lit like the outside;
//   lift, focus: the lid over the processor lifts away, the processor's die shows;
//   ex:     the handset comes apart into its layers (cover, cameras, boards, battery, frame, display);
//   pulse:  light travels out from the processor through the boards' copper;
//   scan:   the scanner's picture: every part drawn as density (boards by their copper, chips by their solder balls,
//           the battery by its wound layers), summed where parts overlap, edges found, put through a palette;
//           band is the scanner's sheet travelling along the handset, hl picks out the parts of one layer of the system,
//           alert lets something go wrong somewhere and be caught;
//   sl, mind: slices of a brain that mould into slices of the handset (see slices.js); xr is how much of the handset's
//           own scan shows beside them.
import * as THREE from 'three';
import { W, H, D, FW, FH, R, B, IX, IY, RY, flat, DESIGNS, drawDesign, wordmark, TW, TH, PLATE, studio, buildPhone } from './model.js';
import { buildInside, SOC, TAGS, L, BY } from './inside.js';
import { createSlices, SLICES, EXT, GRID, TILE } from './slices.js';
export { DESIGNS, TW, TH, PLATE, wordmark, SOC, TAGS, L };
export { mark, RINGS } from './model.js';

export const PALETTES = ['bone', 'thermal', 'spectrum', 'trace'];
const DV = `uniform mat4 uInv; varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vU;
void main(){ vec4 lp = vec4(position, 1.); vec3 n = normal; vU = uv;
  #ifdef USE_INSTANCING
    lp = instanceMatrix * lp; n = mat3(instanceMatrix) * n;
  #endif
  vec4 wp = modelMatrix * lp; vL = (uInv * wp).xyz; vec4 mv = viewMatrix * wp;
  vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const DF = `uniform float uBandY, uBandT, uBandAmt, uZ0, uZ1, uSelA, uSelB, uSelMix, uXr, uId, uK, uUseMap; uniform sampler2D tMap;
varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vU;
void main(){ float zz = (vL.z + .46) / .92; if (zz < uZ0 || zz > uZ1) discard;                 // 0 at the back, 1 at the glass
  float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.6);
  float d = uK * (.006 + .13 * f);
  if (uUseMap > .5) d = uK * (.003 + .06 * texture2D(tMap, vU).r + .1 * f);                    // what is inside a board, a chip, the battery
  d *= uXr;
  float x = (vL.y - uBandY) / uBandT, band = exp(-x * x) * uBandAmt;
  float sel = uId < .5 ? 0. : (abs(uId - uSelA) < .5 ? 1. - uSelMix : 0.) + (abs(uId - uSelB) < .5 ? uSelMix : 0.);
  gl_FragColor = vec4(d * (1. + band * 1.6), d * band * 1.3, d * sel * 3., 1.); }`;
const PF = `uniform sampler2D tD; uniform float uAmt, uPal, uDark, uGain, uSpotAmt, uRing, uRingAmt, uSelOn; uniform vec2 uTexel, uSpot; uniform vec3 uInk, uHot; varying vec2 vUv;
vec3 ramp(float t, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e){ t = clamp(t, 0., 1.) * 4.; return t < 1. ? mix(a, b, t) : t < 2. ? mix(b, c, t - 1.) : t < 3. ? mix(c, d, t - 2.) : mix(d, e, t - 3.); }
vec3 pal(float i, float d, float hot){
  float h = smoothstep(.3, .85, hot);
  if (i < .5) return mix(uInk * (uDark > .5 ? d : 1.), uHot, h);                                                                   // bone: the ink, with the sheet in the accent
  if (i < 1.5) return ramp(d + h * .3, vec3(.02, .0, .08), vec3(.2, .05, .55), vec3(.78, .12, .4), vec3(1., .45, .02), vec3(1., .96, .72)); // thermal
  if (i < 2.5) return ramp(d + h * .3, vec3(.02, .08, .55), vec3(.05, .38, .95), vec3(.1, .8, .88), vec3(.36, .92, .5), vec3(.95, .97, .34)); // spectrum
  return mix(uInk * (uDark > .5 ? d * .85 : 1.), mix(uHot, vec3(1., .88, .45), smoothstep(.75, 1., hot)), h); }                      // trace: grey, with what the sheet passes lit hot
float dens(vec2 uv){ return 1. - exp(-texture2D(tD, uv).r * uGain); }
void main(){ vec4 t = texture2D(tD, vUv); vec2 px = (vUv - uSpot) / uTexel; float rr = length(px);
  float heat = uSpotAmt * exp(-rr * rr / 5200.);
  float d = 1. - exp(-t.r * uGain * (1. + heat * 2.)), hot = 1. - exp(-(t.g + t.r * heat * 2.2) * uGain * 1.6), sel = 1. - exp(-t.b * uGain * 1.5);
  float e = abs(dens(vUv + vec2(uTexel.x, 0.)) - dens(vUv - vec2(uTexel.x, 0.))) + abs(dens(vUv + vec2(0., uTexel.y)) - dens(vUv - vec2(0., uTexel.y)));
  d = clamp(d * .8 + e * 2.4, 0., 1.);
  float gl = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; gl += texture2D(tD, vUv + vec2(cos(a), sin(a)) * uTexel * 9.).b; } gl = 1. - exp(-gl * .125 * uGain);
  float lo = floor(uPal), fr = uPal - lo; vec3 c = mix(pal(lo, d, hot), pal(lo + 1., d, hot), smoothstep(0., 1., fr));
  vec3 lit = mix(uHot, vec3(1., .93, .74), smoothstep(.55, 1., sel));                                                             // the parts picked out: the accent, to white where they are dense
  c = mix(c * (1. - .5 * uSelOn * (1. - sel)), lit, sel) + uHot * gl * .3;
  float ring = smoothstep(2.2, .6, abs(rr - uRing)) * uRingAmt + smoothstep(1.6, .4, abs(rr - uRing * .62)) * uRingAmt * .35;
  c = mix(c, uHot, clamp(ring, 0., 1.));
  float a = uDark > .5 ? smoothstep(0., .08, d) : clamp(d * 1.2 + hot * .3, 0., 1.);
  gl_FragColor = vec4(c, max(max(a, sel), max(gl * .5, ring)) * uAmt); }`;
const ADD = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
// what the defence catches, in turn: where on the handset, and what is said beside it
export const ALERTS = [
  { at: [-2.5, BY - 1.3, -0.1], app: 'arcade', did: 'sending to a host nobody knows', end: 'blocked' },
  { at: [0.42, BY + 1.0, -0.1], app: 'notes', did: 'writing into another app’s files', end: 'denied' },
  { at: [IX, IY + RY, -0.3], app: 'weather', did: 'opening the camera', end: 'frozen' },
];

export function createPhone(canvas, { shadows = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene(); scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 200); camera.position.set(0, 0, 46);
  const key = new THREE.DirectionalLight(0xfff6ec, 1.7), rimA = new THREE.DirectionalLight(0xfff0e4, 4.2), rimB = new THREE.DirectionalLight(0xdbe6ff, 4.4), fill = new THREE.HemisphereLight(0xffffff, 0x222222, 0.25);
  key.castShadow = shadows; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 80 });
  scene.add(key, key.target, rimA, rimA.target, rimB, rimB.target, fill);
  const lights = [[key, 1.7, [-9, 11, 20]], [rimA, 4.2, [13, 8, -12]], [rimB, 4.4, [-15, -3, -8]]];

  const root = new THREE.Group(), turn = new THREE.Group(); root.add(turn); scene.add(root); root.rotation.order = 'XYZ';
  const P = buildPhone({ anisotropy: aniso }); turn.add(P.group);
  const cvs = DESIGNS.map(drawDesign); P.back.ctx.drawImage(cvs[0], 0, 0); P.back.touch();
  const coverGlass = new Set(); P.parts.cover.traverse((o) => { if (o.material && P.shell.includes(o.material)) coverGlass.add(o.material); });
  // the glass that the back becomes: nothing of its own colour, only what it reflects
  const sheenM = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const sheen = new THREE.Mesh(flat(FW, FH, R - B), sheenM); sheen.rotation.y = Math.PI; sheen.position.z = -D / 2 - 0.004; turn.add(sheen);
  const I = buildInside({ anisotropy: aniso }); I.group.visible = false; turn.add(I.group); I.die.userData.x = { k: 0 };
  const lidZ = I.lid.position.z;
  // two lamps close to the open back, so that flat parts shade from one end to the other
  const lampA = new THREE.PointLight(0xffe6cc, 0, 0, 2), lampB = new THREE.PointLight(0xcfe0ff, 0, 0, 2); lampA.position.set(-5.2, 9.5, -5.4); lampB.position.set(5.6, -8, -4.6); turn.add(lampA, lampB);
  // the handset taken apart: how far each assembly travels, and when it leaves
  const EX = [[P.parts.cover, -5.2, 0], [I.A.cams, -3.5, 0.08], [I.A.board, -2.5, 0.16], [I.A.low, -2.5, 0.16], [I.A.battery, -1.25, 0.24], [P.parts.display, 2.7, 0.1]];
  // the back of the display, seen only when it is apart
  const panel = new THREE.Group(); { const pic = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 1164; const x = c.getContext('2d'); x.fillStyle = '#2c2e32'; x.fillRect(0, 0, 512, 1164);
      for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},0.035)`; x.fillRect(0, (i * 7919) % 1164, 512, 1); }
      x.fillStyle = '#3a3d42'; x.beginPath(); x.roundRect(26, 30, 460, 1010, 18); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.1)'; x.lineWidth = 2; x.stroke();
      x.strokeStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(60, 120 + i * 104); x.lineTo(452, 120 + i * 104); x.stroke(); }
      x.fillStyle = '#b4763a'; x.fillRect(300, 60, 150, 220); x.fillStyle = '#17181a'; x.fillRect(60, 420, 250, 330);
      x.fillStyle = '#d9d7cf'; x.fillRect(84, 444, 120, 62); x.fillStyle = '#111'; for (let i = 0; i < 30; i++) x.fillRect(90 + i * 3.6, 452, i % 3 ? 1.4 : 2.6, 30);
      x.fillStyle = 'rgba(255,255,255,0.4)'; x.font = '500 15px "Geist Mono Variable", monospace'; ['6.5 in  720 × 1600  LCD', 'TV065 A2  rev 3', 'do not bend'].forEach((tx, i) => x.fillText(tx, 84, 560 + i * 24));
      x.fillStyle = '#a8691a'; x.fillRect(120, 1040, 150, 124); x.fillStyle = '#c9a85c'; for (let i = 0; i < 20; i++) x.fillRect(128 + i * 7, 1140, 3.4, 24);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = aniso; return tx; })();
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: pic, metalness: 0.75, roughness: 0.4, transparent: true }), g = flat(FW - 0.06, FH - 0.06, R - B); const o = new THREE.Mesh(g, m); o.rotation.y = Math.PI; o.position.z = D / 2 - 0.06;
    panel.add(o); panel.visible = false; P.parts.display.add(panel); }
  // a soft shadow on the floor under it, for the light grounds
  const shT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shT, transparent: true, opacity: 0, depthWrite: false })); floor.rotation.x = -Math.PI / 2; scene.add(floor);

  // ── the scanner's picture: density into a target, then through a palette onto the stage
  const DG = { uInv: { value: new THREE.Matrix4() }, uBandY: { value: 0 }, uBandT: { value: 0.5 }, uBandAmt: { value: 0 }, uZ0: { value: -1 }, uZ1: { value: 2 }, uSelA: { value: 0 }, uSelB: { value: 0 }, uSelMix: { value: 0 }, uXr: { value: 1 } };
  const dens = (x = {}) => new THREE.ShaderMaterial({ uniforms: { ...DG, uId: { value: x.id || 0 }, uK: { value: x.k ?? 1 }, uUseMap: { value: x.map ? 1 : 0 }, tMap: { value: x.map || null } }, vertexShader: DV, fragmentShader: DF, ...ADD });
  const xray = []; I.group.traverse((o) => { if (!o.isMesh) return; const x = o.userData.x || {}; if (x.k === 0) return; o.userData.xm = dens(x); o.layers.enable(1); xray.push(o); });
  const shellScan = new THREE.Group(); { const m = new THREE.Mesh(P.bodyG, dens({ k: 1 })), b = new THREE.Mesh(P.backG, dens({ k: 0.5 })); b.position.z = -D / 2; shellScan.add(m, b); shellScan.traverse((o) => o.layers.set(1)); turn.add(shellScan); }
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(W + 2.8, 0.03, 2.6), new THREE.ShaderMaterial({ uniforms: { uA: DG.uBandAmt }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uA; varying vec3 vP; void main(){ float f = smoothstep(1., .25, length(vP.xz / vec2(${(W / 2 + 1.4).toFixed(2)}, 1.7))); gl_FragColor = vec4(.004 * f * uA, .11 * f * uA, 0., 1.); }`, ...ADD })); sheet.layers.set(1); turn.add(sheet);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, samples: 4 });
  const PU = { tD: { value: rt.texture }, uAmt: { value: 0 }, uPal: { value: 0 }, uDark: { value: 1 }, uGain: { value: 5 }, uTexel: { value: new THREE.Vector2(1, 1) }, uInk: { value: new THREE.Color(0xf2f1ec) }, uHot: { value: new THREE.Color(0xff6200) }, uSpot: { value: new THREE.Vector2(0.5, 0.5) }, uSpotAmt: { value: 0 }, uRing: { value: 60 }, uRingAmt: { value: 0 }, uSelOn: { value: 0 } };
  const post = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ uniforms: PU, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PF, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  post.frustumCulled = false; const postScene = new THREE.Scene(); postScene.add(post); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const swap = (on) => { for (const o of xray) { if (on) { o.userData.lm = o.material; o.material = o.userData.xm; } else o.material = o.userData.lm; } };

  // the handset's own slices, cut by depth, for the stack that moulds out of a brain
  const tiles = new THREE.WebGLRenderTarget(GRID[0] * TILE, GRID[1] * TILE, { type: THREE.HalfFloatType, depthBuffer: false }); tiles.scissorTest = true;
  { const oc = new THREE.OrthographicCamera(-EXT, EXT, EXT, -EXT, 1, 100); oc.position.z = 50; oc.layers.set(1); root.updateMatrixWorld(true); DG.uInv.value.copy(turn.matrixWorld).invert(); I.group.visible = true; sheet.visible = false; swap(true);
    for (let k = 0; k < SLICES; k++) { DG.uZ0.value = k / SLICES; DG.uZ1.value = (k + 1) / SLICES; tiles.viewport.set((k % GRID[0]) * TILE, Math.floor(k / GRID[0]) * TILE, TILE, TILE); tiles.scissor.copy(tiles.viewport); renderer.setRenderTarget(tiles); renderer.render(scene, oc); }
    swap(false); renderer.setRenderTarget(null); DG.uZ0.value = -1; DG.uZ1.value = 2; I.group.visible = false; sheet.visible = true; }
  const slices = createSlices({ phone: tiles.texture }); turn.add(slices.group);

  // ── the screen: what is showing and what fades in over it, stills or film
  const sources = new Map(); let sA = null, sB = null, sMix = 0, sDirty = true;
  function source(name) {
    if (!name) return null; if (sources.has(name)) return sources.get(name);
    const video = /\.(mp4|webm)$/.test(name), el = video ? Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: `/film/${name}` }) : Object.assign(new Image(), { src: `/screens/${name}.png` });
    const s = { el, video, ready: false, gone: false }; el.addEventListener(video ? 'loadeddata' : 'load', () => { s.ready = true; sDirty = true; }); el.addEventListener('error', () => { s.gone = true; }); sources.set(name, s); return s;
  }
  function setScreens(a, b, mix = 0) {
    const A = source(a), Bs = source(b);
    if (A !== sA || Bs !== sB) { for (const s of [sA, sB]) if (s && s.video && s !== A && s !== Bs) s.el.pause(); for (const s of [A, Bs]) if (s && s.video) s.el.play().catch(() => {}); sA = A; sB = Bs; sDirty = true; }
    if (Math.abs(mix - sMix) > 0.002) { sMix = mix; sDirty = true; }
  }
  function replay(name, at = 0) { const s = source(name); if (s && s.video) { try { s.el.currentTime = at; } catch { /* not loaded yet */ } s.el.play().catch(() => {}); } }
  function film(name) { const s = source(name); return s && !s.gone ? s.el : null; }
  function drawScreen() {
    const moving = (sA && sA.video && sA.ready) || (sB && sB.video && sB.ready && sMix > 0);
    if (!sDirty && !moving) return; sDirty = false; const sc = P.screen.ctx;
    sc.globalAlpha = 1; sc.fillStyle = '#0b0b0b'; sc.fillRect(0, 0, 720, 1600);
    if (sA && sA.ready) sc.drawImage(sA.el, 0, 0, 720, 1600);
    if (sB && sB.ready && sMix > 0.003) { sc.globalAlpha = sMix; sc.drawImage(sB.el, 0, 0, 720, 1600); sc.globalAlpha = 1; }
    P.screen.tex.needsUpdate = true;
  }

  // ── state
  const s = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, mind: 1, alert: 0, a: 1 };
  const target = { ...s, spin: 0 };
  let spin = 0, design = 0, auto = true, wasFront = true, px = 0, py = 0, tx = 0, ty = 0, w = 1, h = 1, t = 0, intro = 0, darkMode = true, own = -1, pin = -1, at = 0, ai = 0;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; if (still) intro = 1;
  const sm = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
  const alert = { on: false, phase: 'idle', i: 0, x: 0, y: 0 };

  function paint(i) { P.back.ctx.drawImage(cvs[i], 0, 0); P.back.touch(); }
  function setDesign(i, { user = false } = {}) { design = ((i % cvs.length) + cvs.length) % cvs.length; if (user) auto = false; paint(design); api.onDesign?.(design); }
  function addDesign(art) { const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d'); c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH); c.drawImage(art, 0, 0, TW, TH); if (own < 0) own = cvs.push(cv) - 1; else cvs[own] = cv; return own; }
  function resize(nw, nh) { w = nw; h = nh; renderer.setSize(nw, nh, false); camera.aspect = nw / nh; camera.updateProjectionMatrix(); const rw = Math.max(4, Math.round(nw * DPR)), rh = Math.max(4, Math.round(nh * DPR)); rt.setSize(rw, rh); PU.uTexel.value.set(1 / rw, 1 / rh); }
  function pointer(nx, ny) { tx = nx; ty = ny; }
  function setMode(Lk) { darkMode = Lk.dark; PU.uInk.value.set(Lk.dark ? '#f2f1ec' : Lk.v.ink); PU.uHot.value.set(Lk.accent); PU.uDark.value = Lk.dark ? 1 : 0; I.die.material.color.set(Lk.pure || Lk.accent); I.pulse.uHot.value.set(Lk.pure || Lk.accent); }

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
    for (const [g, dz, wait] of EX) g.position.z = dz * sm((s.ex - wait) / (1 - wait));
    root.updateMatrixWorld(true);

    // light follows the handset and comes up with it at the start
    for (const [l, i, o] of lights) { l.intensity = i * rise * (darkMode ? 1 : 0.8); l.position.set(s.x + o[0], s.y + o[1], o[2]); l.target.position.set(s.x, s.y, 0); }
    const gl = sm(s.glass), ex = sm(s.ex); fill.intensity = ((darkMode ? 0.2 : 0.9) + gl * 0.35) * rise; scene.environmentIntensity = ((darkMode ? 1 : 1.25) + gl * 0.2) * rise; scene.environmentRotation.y = t * 0.11; renderer.toneMappingExposure = 1.05 + gl * 0.12;
    lampA.intensity = 44 * gl * s.s * s.s * (1 - 0.45 * ex); lampB.intensity = 30 * gl * s.s * s.s * (1 - 0.45 * ex);
    // the shell: solid, or glass, or gone while the scanner's picture stands in its place
    const lit = Math.max(0, 1 - s.scan * 1.6) * s.a;
    for (const m of P.solid) { m.opacity = lit; m.depthWrite = lit > 0.6; }
    for (const m of P.shell) { const g = gl * (coverGlass.has(m) ? 1 - ex : 1); m.opacity = lit * (1 - g * 0.94); m.depthWrite = lit > 0.6 && g < 0.3; }
    P.parts.back.material.opacity = lit * (1 - gl * (1 - ex)); P.screen.mat.opacity = lit * rise; for (const o of [P.parts.hole, P.parts.ear]) o.material.opacity = lit; P.parts.shine.material.opacity = 0.55 * lit;
    sheenM.opacity = gl * 0.3 * lit * (1 - ex); P.group.visible = lit > 0.004; sheen.visible = gl > 0.01 && lit > 0.004 && ex < 0.98;
    panel.visible = ex > 0.01; panel.children.forEach((o) => { o.material.opacity = lit * sm(ex * 3); });
    floor.material.opacity = (darkMode ? 0 : 0.2) * rise * lit; floor.position.set(s.x, s.y - (H / 2) * s.s - 0.9, 0); floor.scale.set(11 * s.s, 5 * s.s, 1);
    drawScreen();
    const inside = gl > 0.004 && lit > 0.004, fading = lit < 0.99, lf = sm(s.lift);
    for (const m of I.mats) { const tr = fading || (m === I.lid.material && lf > 0.01); if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = m === I.lid.material ? lit * (1 - sm(s.lift * 1.3)) : lit; }
    I.lid.position.z = lidZ - lf * 2.2; I.lid.rotation.x = lf * 0.5; I.lid.visible = lf < 0.98;
    I.die.material.opacity = sm(s.focus) * lit; I.pulse.uT.value = t; I.pulse.uAmt.value = s.pulse * lit;

    // the scanner's picture
    const scanning = s.scan > 0.004;
    if (scanning) {
      // something goes wrong somewhere, is seen, is held, is put out
      if (s.alert > 0.5) { at += dt; if (at > 7.6) { at = 0; ai = (ai + 1) % ALERTS.length; } } else at = 5;
      const A = ALERTS[ai], p = project(...A.at), heat = sm(at / 1.0) * (1 - sm((at - 3.3) / 0.7)), held = at > 1.9 && at < 4.2;
      PU.uSpot.value.set(p.x / w, 1 - p.y / h); PU.uSpotAmt.value = heat * s.alert; PU.uRing.value = (26 + 150 * (1 - sm((at - 1.0) / 0.9))) * DPR; PU.uRingAmt.value = (at > 1.0 ? 1 - sm((at - 4.0) / 0.5) : 0) * s.alert * (0.75 + 0.25 * Math.sin(t * 9));
      Object.assign(alert, { on: s.alert > 0.5 && at < 4.6 && at > 0.25, phase: at < 1.9 ? 'seen' : held && at < 3.3 ? 'held' : 'done', i: ai, x: p.x, y: p.y });
      DG.uInv.value.copy(inv.copy(turn.matrixWorld).invert()); DG.uBandAmt.value = s.band; DG.uBandY.value = still ? 2 : Math.sin(t * 0.62) * (H / 2 + 0.7); sheet.position.y = DG.uBandY.value;
      const hl = Math.max(0, s.hl), ha = Math.floor(hl); DG.uSelA.value = ha; DG.uSelB.value = ha + 1; DG.uSelMix.value = sm(hl - ha); DG.uXr.value = s.xr; PU.uSelOn.value = Math.min(1, hl);
      PU.uAmt.value = sm(s.scan) * s.a; PU.uPal.value = pin >= 0 ? pin : s.pal;
      slices.set({ mind: s.mind, amt: s.sl, t, still });
      const xr = s.xr > 0.004; I.group.visible = xr; shellScan.visible = xr; sheet.visible = xr && s.band > 0.004; swap(true);
      camera.layers.set(1); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(null); swap(false); camera.layers.set(0);
    } else { alert.on = false; slices.group.visible = false; }
    I.group.visible = inside;
    canvas.style.opacity = s.a;
    renderer.autoClear = true; renderer.render(scene, camera);
    if (scanning) { renderer.autoClear = false; renderer.render(postScene, postCam); renderer.autoClear = true; }
  }
  // where each assembly's foot is on the page while the handset is apart, for the names under them
  const NAMES = [['back', -5.2, 0, -1], ['boards', -2.5, 0.16, 1], ['battery', -1.25, 0.24, -1], ['display', 2.7, 0.1, 1]];
  function apart() { return NAMES.map(([name, dz, wait, side]) => ({ name, side, ...project(0, side * (H / 2 + 0.7), dz * sm((s.ex - wait) / (1 - wait))) })); }
  function project(x, y, z) { v.set(x, y, z).applyMatrix4(turn.matrixWorld).project(camera); return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }; }
  const api = { target, state: s, frame, resize, pointer, setDesign, addDesign, setScreens, replay, film, setMode, project, designCanvas: (i) => cvs[i], back: P.back, alert, apart,
    get design() { return design; }, get designs() { return cvs.length; }, onDesign: null, skipIntro() { intro = 1; }, pinPalette(i) { pin = i; }, turnTo(a) { spin = a; },
    repaint() { DESIGNS.forEach((d, i) => { cvs[i] = drawDesign(d); }); paint(design); } };
  return api;
}
