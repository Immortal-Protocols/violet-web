// The handset on the stage. Ways of showing it, each a number from 0 to 1 that the page sets:
//   light, rim, env: how much of the studio is on (0 leaves only the light along its edges), and where the lamps stand;
//   wire:   it becomes a line drawing of itself (every part by its edges, hidden lines removed);
//   laser:  how far down the back the laser has written the drawing;
//   glass:  the back turns to glass and what is inside is seen, lit like the outside;
//   lift, focus: the lid over the processor lifts away, the processor's die shows;
//   ex:     the handset comes apart into its layers (cover, cameras, boards, battery, frame, display);
//   pulse:  light travels out from the processor through the boards' copper;
//   scan:   the scanner's picture: every part drawn as density (boards by their copper, chips by their solder balls,
//           the battery by its wound layers), summed where parts overlap, edges found, put through a palette;
//           band is the scanner's sheet travelling along the handset, hl picks out the parts of one layer of the system,
//           alert lets something go wrong somewhere and be caught;
//   sl, lv, melt, chipl: the opening's picture on the processor (see slices.js): a head cut by cut, that becomes the chip;
//           xr is how much of the handset's own scan shows round it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BACKS as DESIGNS } from './patterns.js';
import { W, H, D, FW, FH, R, B, IX, IY, RY, flat, rr, drawDesign, wordmark, TW, TH, PLATE, studio, buildPhone, islandH } from './model.js';
import { buildInside, SOC, TAGS, L, BY } from './inside.js';
import { createSlices } from './slices.js';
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
const DF = `uniform float uBandY, uBandT, uBandAmt, uZ0, uZ1, uSelA, uSelB, uSelMix, uXr, uId, uK, uUseMap, uChip, uChipSel; uniform sampler2D tMap;
varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vU;
void main(){ float zz = (vL.z + .46) / .92; if (zz < uZ0 || zz > uZ1) discard;                 // 0 at the back, 1 at the glass
  vec3 N = normalize(vN), V = normalize(vV); float ndv = abs(dot(N, V)), aa = clamp(length(fwidth(N)) * .5, 0., .35);
  float f = pow(1. - clamp(ndv + aa * (1. - ndv), 0., 1.), 2.6);
  float d = uK * (.006 + .13 * f);
  if (uUseMap > .5) d = uK * (.003 + .06 * texture2D(tMap, vU).r + .1 * f);                    // what is inside a board, a chip, the battery
  d *= uXr;
  float x = (vL.y - uBandY) / uBandT, band = exp(-x * x) * uBandAmt;
  float sel = uId < .5 ? 0. : (abs(uId - uSelA) < .5 ? 1. - uSelMix : 0.) + (abs(uId - uSelB) < .5 ? uSelMix : 0.);
  float both = step(abs(uSelA - 4.), .4) * step(abs(uSelB - 1.), .4);
  if (both > .5) sel = abs(uId - 4.) < .5 ? .45 : abs(uId - 5.) < .5 ? .52 : 0.;
  sel = max(sel, uChip * uChipSel);
  gl_FragColor = vec4(d * (1. + band * 1.6), d * band * 1.3, d * sel * 3., 0.); }`;
const PF = `uniform sampler2D tD; uniform float uFace, uVeil, uAmt, uPalA, uPalB, uWipe, uDark, uGain, uSpotAmt, uRing, uRingAmt, uSelOn, uSelDark, uLift, uDimAll, uMelt, uFrost, uSlide, uPxScale; uniform vec2 uTexel, uSpot, uCtr; uniform vec3 uInk, uHot; varying vec2 vUv;
vec3 ramp(float t, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e){ t = clamp(t, 0., 1.) * 4.; return t < 1. ? mix(a, b, t) : t < 2. ? mix(b, c, t - 1.) : t < 3. ? mix(c, d, t - 2.) : mix(d, e, t - 3.); }
vec3 pal(float i, float d, float hot){
  float h = smoothstep(.3, .85, hot);
  if (i < .5) return mix(uInk * mix(1., d, uDark), uHot, h);                                                                   // bone: the ink, with the sheet in the accent
  if (i < 1.5) return ramp(d + h * .3, vec3(.02, .0, .08), vec3(.2, .05, .55), vec3(.78, .12, .4), vec3(1., .45, .02), vec3(1., .96, .72)); // thermal
  if (i < 2.5) return ramp(d + h * .3, vec3(.02, .08, .55), vec3(.05, .38, .95), vec3(.1, .8, .88), vec3(.36, .92, .5), vec3(.95, .97, .34)); // spectrum
  return mix(uInk * mix(1., d * .85, uDark), mix(uHot, vec3(1., .88, .45), smoothstep(.75, 1., hot)), h); }                      // trace: grey, with what the sheet passes lit hot
float dens(vec2 uv){ return 1. - exp(-texture2D(tD, uv).r * uGain); }
void main(){ float mh = 0., mh2 = 0.; vec2 uv = vUv;
  if (uMelt > .001) { mh = fract(sin(floor(vUv.x / (uTexel.x * 5. * uPxScale)) * 12.9898) * 43758.5453); mh2 = fract(sin(floor(vUv.x / (uTexel.x * 23. * uPxScale)) * 78.233) * 43758.5453);
    uv.y += uMelt * uMelt * (.03 + .34 * mh + .3 * mh2); }                                                                      // melting: the picture is taken from higher up, more in some columns than in others, so it runs down
  vec4 t = texture2D(tD, uv); float rr = 0., heat = 0.;
  if (uSpotAmt > .001 || uRingAmt > .001) { vec2 px = (vUv - uSpot) / uTexel; rr = length(px); heat = uSpotAmt * exp(-rr * rr / (5200. * uPxScale * uPxScale)); }
  float d = 1. - exp(-t.r * uGain * (1. + heat * 2.)), hot = 1. - exp(-(t.g + t.r * heat * 2.2) * uGain * 1.6), sel = 1. - exp(-t.b * uGain * 1.5);
  vec2 o = uTexel * .5; float dNE = dens(uv + vec2(o.x, o.y)), dNW = dens(uv + vec2(-o.x, o.y)), dSE = dens(uv + vec2(o.x, -o.y)), dSW = dens(uv + vec2(-o.x, -o.y));
  float gx = (dNE + dSE) - (dNW + dSW), gy = (dNE + dNW) - (dSE + dSW), gLen = length(vec2(gx, gy)), e = gLen * .68, dLine = d;
  if (e > .03) { vec2 dir = vec2(-gy, gx) * (uTexel * .75 / max(gLen, 1e-4)); float dT = .5 * (dens(uv + dir) + dens(uv - dir)); dLine = mix(d, dT, .48 * smoothstep(.02, .14, dT)); }
  d = max(clamp(dLine * .8 + e * 1.95, 0., 1.), clamp(t.a, 0., 1.));                                                             // dot-preserving directional tangent AA on native 1:1 grid
  float body = 0., wide = 0.;                                                                                                   // (round 76) glass: the inside out of focus, the body as a plate
  if (uFrost > .001) { float fb = 0., fw = 0.; for (int i = 0; i < 20; i++) { float fi = float(i) + .5, r = sqrt(fi / 20.), an = fi * 2.39996 + fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832; vec2 o2 = vec2(cos(an), sin(an)) * r; fb += texture2D(tD, uv + o2 * uTexel * (24. * uPxScale)).r; fw += texture2D(tD, uv + o2 * uTexel * (80. * uPxScale)).r; }
    wide = 1. - exp(-fw / 20. * uGain); body = smoothstep(.012, .1, wide); d = mix(d, max(1. - exp(-fb / 20. * uGain * .5), clamp(t.a, 0., 1.)), uFrost); }
  float gl = 0.; if (uSelOn > .001) { for (int i = 0; i < 8; i++) { float a = float(i) * .7854; gl += texture2D(tD, uv + vec2(cos(a), sin(a)) * uTexel * (9. * uPxScale)).b; } gl = 1. - exp(-gl * .125 * uGain); }
  vec3 c;
  if (uWipe > .999) { c = pal(uPalB, d, hot); }
  else { float front = -.06 + uWipe * 1.12, wv = 1. - smoothstep(front - .012, front + .012, 1. - vUv.y); c = mix(pal(uPalA, d, hot), pal(uPalB, d, hot), wv);
    c = mix(c, uHot, smoothstep(.0035, .0008, abs(1. - vUv.y - front)) * step(.03, d) * step(.001, uWipe) * step(uWipe, .999)); } // the line the new colours come in behind, seen only on the handset
  vec3 lit = mix(uHot, vec3(1., .93, .74), smoothstep(.55, 1., sel));                                                             // the parts picked out: the accent, to white where they are dense
  c = mix(c * (1. - .5 * max(uSelOn, uDimAll) * (1. - sel) * uSelDark), lit, sel) + uHot * gl * .3;   // (round 263: in the light x-ray what is not picked is faded, not darkened: uSelDark 0)
  float ring = 0.; if (uRingAmt > .001) { ring = smoothstep(2.2 * uPxScale, .6 * uPxScale, abs(rr - uRing)) * uRingAmt + smoothstep(1.6 * uPxScale, .4 * uPxScale, abs(rr - uRing * .62)) * uRingAmt * .35;
    c = mix(c, uHot, clamp(ring, 0., 1.)); }
  float a = mix(mix(clamp(d * 1.2 + hot * .3, 0., 1.), clamp(d * d * 1.7 + hot * .3, 0., 1.), uFace), mix(smoothstep(0., .08, d), clamp(d * d * 1.5, 0., 1.), uFace), uDark) * mix(1., uVeil, step(.002, t.a));   // with the screen on, the dark picture is clear where there is little in the way
  if (uFrost > .001) { vec2 q = (vUv - uCtr) / uTexel / (1000. * uPxScale); float s1 = q.x * .82 + q.y * .57 - uSlide * .42;     // a light across the glass, with one hard edge; it slides as the handset turns
    float band = smoothstep(-.006, 0., s1) * smoothstep(.16, 0., s1) * .42 + smoothstep(-.005, 0., s1 + .3) * smoothstep(.05, 0., s1 + .3) * .22, rim = body * (1. - smoothstep(.08, .4, wide)) * .32;
    float gloss = clamp((band + rim) * body, 0., 1.) * uFrost; c = mix(c, vec3(1.), gloss); a = max(a * (1. - .25 * uFrost), max(gloss * .9, body * .09 * uFrost)); }
  c = mix(c, vec3(1.), .45 * uSelOn * (1. - sel) * (1. - uSelDark));   // (round 263) light x-ray: the rest goes paler, the picked part keeps its colour
  a = mix(a, min(1., a * 2.6 + step(.02, d) * .06), uLift);   // (round 264, the owner: "the phone in the exploded view is not white, just faded": in the light x-ray the drawing is laid on full, so it reads white)
  float meltFade = uMelt > .001 ? (1. - smoothstep(.22, .92, uMelt * (.86 + .34 * mh + .3 * mh2))) : 1.;
  gl_FragColor = vec4(c, max(max(a, sel), max(gl * .5, ring)) * uAmt * meltFade); }`;
const ADD = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
// what the defence catches, in turn: where on the handset, and what is said beside it
export const ALERTS = [
  { at: [-2.5, BY - 1.3, -0.1], app: 'arcade', did: 'sending to a host nobody knows', end: 'blocked' },
  { at: [0.42, BY + 1.0, -0.1], app: 'notes', did: 'writing into another app’s files', end: 'denied' },
  { at: [IX, IY + RY, -0.3], app: 'weather', did: 'opening the camera', end: 'frozen' },
];

export function createPhone(canvas, { shadows = true, antialias = true, preloadMedia = true } = {}) {
  let darkBase = 1;   // (the scanner's picture: 1 a dark body with light lines, 0 light and clear; what the look asks, before api.xclear)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: true, powerPreference: 'default', preserveDrawingBuffer: false });
  const DPR = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene(); scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 200); camera.position.set(0, 0, 46);
  let lastShift = 0;   // (round 232) the view moved sideways as a whole (camera view offset): what is drawn and project() move together
  // a studio that can be turned down to the two lamps behind the handset: what is left is the light along its edges
  const key = new THREE.DirectionalLight(0xfff6ec, 1.7), rimA = new THREE.DirectionalLight(0xfff0e4, 4.2), rimB = new THREE.DirectionalLight(0xdbe6ff, 4.4), fill = new THREE.HemisphereLight(0xffffff, 0x222222, 0.25);
  key.castShadow = shadows; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 80 });
  scene.add(key, key.target, rimA, rimA.target, rimB, rimB.target, fill);
  // (round 75) a pool of light: one lamp with a soft edge, aimed at a part of the handset; with it on, the studio is turned far down, so what the pool
  // does not reach stands in shadow. Where it is aimed is api.lightAt (0 the head, 1 the foot): still, or passing as the page is scrolled.
  const pool = new THREE.SpotLight(0xfff3e2, 0, 0, 0.3, 1, 0); scene.add(pool, pool.target); let shade = 0, poolAt = 0.3;
  const lights = [[key, 1.7, [-9, 11, 20], 0], [rimA, 4.2, [13, 8, -12], 1], [rimB, 4.4, [-15, -3, -8], 1]];

  const root = new THREE.Group(), turn = new THREE.Group(); root.add(turn); scene.add(root); root.rotation.order = 'XYZ';
  const P = buildPhone({ anisotropy: aniso }); turn.add(P.group);
  const scrParts = []; P.group.traverse((o) => { if (o.isMesh && o.material === P.screen.mat) scrParts.push(o); }); for (const o of [P.parts.hole, P.parts.eye, P.parts.ear]) if (o && o.isMesh) scrParts.push(o); scrParts.forEach((o) => o.layers.enable(2));
  // (round 87) a glint on the handset's edge (api.flare 0…1): a soft core and a long thin streak, added to the picture where the edge that is
  // turned to the reader catches the light from behind; strongest when the handset is turned far, gone when it is seen through
  const glint = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d'); let g = c.createRadialGradient(256, 64, 0, 256, 64, 60); g.addColorStop(0, 'rgba(255,250,240,1)'); g.addColorStop(0.18, 'rgba(255,244,226,0.5)'); g.addColorStop(1, 'rgba(255,240,220,0)'); c.fillStyle = g; c.fillRect(0, 0, 512, 128);
    g = c.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, 'rgba(255,246,232,0)'); g.addColorStop(0.5, 'rgba(255,246,232,0.9)'); g.addColorStop(1, 'rgba(255,246,232,0)'); c.fillStyle = g; c.globalCompositeOperation = 'lighter'; c.fillRect(0, 62, 512, 4); c.globalAlpha = 0.35; c.fillRect(0, 59, 512, 10);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); sp.scale.set(8, 2, 1); sp.renderOrder = 60; sp.visible = false; turn.add(sp); return sp; })();
  const cvs = new Array(DESIGNS.length);
  const designArt = (i) => {
    if (!cvs[i] && DESIGNS[i]) cvs[i] = drawDesign(DESIGNS[i]);
    return cvs[i];
  };
  let backPainted = -1;
  P.back.ctx.fillStyle = PLATE; P.back.ctx.fillRect(0, 0, TW, TH); P.back.touch();
  const coverGlass = new Set(); for (const g of [P.parts.cover, P.parts.rings]) g.traverse((o) => { if (o.material && P.shell.includes(o.material)) coverGlass.add(o.material); });
  // the glass that the back becomes: nothing of its own colour, only what it reflects
  const sheenM = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const sheen = new THREE.Mesh(flat(FW, FH, R - B), sheenM); sheen.rotation.y = Math.PI; sheen.position.z = -D / 2 - 0.004; turn.add(sheen);
  const I = buildInside({ anisotropy: aniso, lazyLit: true }); I.group.visible = false; turn.add(I.group); I.die.userData.x = { k: 0 };
  const lidZ = I.lid.position.z;
  // (rounds 92, 93) the handset in parts. Its inside is some hundreds of pieces in seven groups (the inner frame, the lower board, the
  // battery, the board, the chips, the lids, the cameras); a part here is the pieces of one group that lie together. api.apart (0…1)
  // takes it apart: every part stands off along the handset's depth by its own place in the row of parts (the first ones to the back,
  // the last ones to the front) and a little outward. They leave one after the other, the last built first, and come back the same way
  const parts = []; let partsMoved = false;
  for (const n of ['frame', 'low', 'battery', 'pcb', 'board', 'lids', 'cams']) { const g = I.A[n]; if (!g) continue; const cells = new Map(); for (const o of g.children) { if (o === I.die) continue; const k = `${Math.round(o.position.x / 1.5)}_${Math.round(o.position.y / 1.45)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); }
    [...cells.values()].sort((a, b) => b[0].position.y - a[0].position.y).forEach((list) => { const r = list.map((o) => { if (o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return (o.geometry && o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 0.3) * Math.max(o.scale.x, o.scale.y); }), size = Math.max(...r);
      parts.push({ list, home: list.map((o) => [o.position.clone(), o.scale.clone(), o.rotation.z]), r, size, w: Math.max(2.5, Math.min(5.2, 6.0 - size * 1.15)), e: 0, v: 0, in: true, seen: false, ids: [...new Set(list.map((o) => o.userData.x && o.userData.x.id).filter((x) => x != null))] }); }); }
  // the kernel's die goes with its chip (it is lit there when the handset is taken apart)
  { const sp0 = parts.find((p) => p.list.some((o) => Math.abs(o.position.x - SOC.x) < 0.7 && Math.abs(o.position.y - SOC.y) < 0.7)); if (sp0 && I.die && !sp0.list.includes(I.die)) { sp0.list.push(I.die); sp0.home.push([I.die.position.clone(), I.die.scale.clone(), I.die.rotation.z]); sp0.r.push(0.8); sp0.kernel = true; sp0.list.forEach((o) => { if (o !== I.die) o.userData.x = { ...(o.userData.x || {}), chip: 1 }; }); } }   /* (chip: the processor, which a view can pick out by itself: api.chip) */
  // two lamps close to the open back, so that flat parts shade from one end to the other
  const lampA = new THREE.PointLight(0xffe6cc, 0, 0, 2), lampB = new THREE.PointLight(0xcfe0ff, 0, 0, 2); lampA.position.set(-5.2, 9.5, -5.4); lampB.position.set(5.6, -8, -4.6); turn.add(lampA, lampB);
  // what a display is made of behind its glass: seen only when the handset is apart (merged to 1 mesh per layer)
  const extras = [];
  const normG = (src, mat4) => {
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (mat4) g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    return g;
  };
  const extraM = (o) => new THREE.MeshStandardMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o });
  const sheetOf = (z, mat, boxes, inset = 0.06) => {
    const g = new THREE.Group(), geos = [];
    const sh = flat(FW - inset, FH - inset, R - B); sh.rotateY(Math.PI); sh.translate(0, 0, z); geos.push(normG(sh)); sh.dispose();
    for (const [bw, bh, bd, x, y, bz] of boxes) { const b = new THREE.BoxGeometry(bw, bh, bd); b.translate(x, y, bz); geos.push(normG(b)); b.dispose(); }
    const merged = mergeGeometries(geos, false); for (const gg of geos) gg.dispose();
    g.add(new THREE.Mesh(merged, mat)); g.visible = false; turn.add(g); extras.push(g); return g;
  };
  const panelBoxes = [[2.6, 3.8, 0.02, 1.6, 3.6, D / 2 - 0.08]]; for (let i = 0; i < 6; i++) panelBoxes.push([FW - 1.2, 0.04, 0.03, 0, -5.6 + i * 2.1, D / 2 - 0.08]);
  const lightBoxes = []; for (let i = 0; i < 14; i++) lightBoxes.push([0.22, 0.12, 0.05, -2.9 + i * 0.44, -FH / 2 + 0.3, D / 2 - 0.07]);   // the lamps along the foot of the backlight
  const lcdBoxes = [[2.4, 1.1, 0.03, -1.2, -FH / 2 + 0.75, D / 2 - 0.05], [1.0, 0.5, 0.06, -1.2, -FH / 2 + 0.75, D / 2 - 0.09]];         // the driver on its flex
  const panelG = sheetOf(D / 2 - 0.06, extraM({ color: 0x34363a, metalness: 0.8, roughness: 0.4 }), panelBoxes);
  const lightG = sheetOf(D / 2 - 0.045, extraM({ color: 0xd6d6cf, metalness: 0, roughness: 0.8 }), lightBoxes, 0.2);
  const lcdG = sheetOf(D / 2 - 0.03, extraM({ color: 0x0c0d12, metalness: 0.6, roughness: 0.15 }), lcdBoxes, 0.12);
  // the handset taken apart: every layer, how far it travels, and when it leaves
  const EX = [[P.parts.cover, -10.4, 0], [P.parts.rings, -9.0, 0.03], [I.A.cams, -7.6, 0.06], [I.A.lids, -6.3, 0.09], [I.A.board, -5.1, 0.12], [I.A.low, -5.1, 0.12], [I.A.pcb, -3.9, 0.15], [I.A.battery, -2.6, 0.18], [I.A.frame, -1.3, 0.21], [panelG, 1.5, 0.1], [lightG, 2.7, 0.07], [lcdG, 3.9, 0.04], [P.parts.display, 5.2, 0]];
  const NAMES = [['back', -10.4, 0], ['cameras', -7.6, 0.06], ['chips', -5.1, 0.12], ['battery', -2.6, 0.18], ['frame', 0, 0], ['backlight', 2.7, 0.07], ['display', 5.2, 0]];
  // ── the handset as a line drawing of itself: the edges of every part, made the first time they are asked for
  const wireM = new THREE.LineBasicMaterial({ color: 0xf2f1ec, transparent: true, opacity: 0, depthWrite: false }), wireHot = new THREE.LineBasicMaterial({ color: 0xff6200, transparent: true, opacity: 0, depthWrite: false });
  let wired = false; const wires = [];
  function wireUp() {
    wired = true; const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), skip = new Set([sheen, P.parts.shine, P.parts.hole, P.parts.eye, P.parts.ear, I.die]);
    const line = (geo, parent, mat = wireM) => { const l = new THREE.LineSegments(geo, mat); l.renderOrder = 10; l.visible = false; parent.add(l); wires.push(l); return l; };
    const todo = []; for (const g of [P.group, I.group, ...extras]) g.traverse((o) => { if (o.isMesh && !skip.has(o)) todo.push(o); });
    for (const o of todo) {
      const e = new THREE.EdgesGeometry(o.geometry, 26); if (!e.attributes.position || !e.attributes.position.count) continue;
      if (o.isInstancedMesh) { const a = e.attributes.position.array, out = new Float32Array(a.length * o.count); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); for (let j = 0; j < a.length; j += 3) v.fromArray(a, j).applyMatrix4(m4).toArray(out, i * a.length + j); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); line(g, o); }
      else line(e, o, o === I.soc ? wireHot : wireM);
    }
    // what smooth shapes do not give by their edges: the body's outline at three depths, the island's lip on the back
    const loop = (w, h, r, z) => { const l = line(new THREE.EdgesGeometry(new THREE.ShapeGeometry(rr(w, h, r), 20), 1), P.parts.body); l.position.z = z; };
    loop(FW, FH, R - B, D / 2 - 0.001); loop(W, H, R, 0); loop(FW, FH, R - B, -D / 2 + 0.001);
    { const x0 = FW / 2 - 3.12, y0 = FH / 2 - 4.44, r = 0.8, pts = [new THREE.Vector3(x0, FH / 2 - 0.2, 0)]; for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * (Math.PI / 2); pts.push(new THREE.Vector3(x0 + r + Math.cos(a) * r, y0 + r + Math.sin(a) * r, 0)); } pts.push(new THREE.Vector3(FW / 2 - 0.2, y0, 0));
      for (const p of pts) p.z = -islandH(p.x + 0.2, p.y + 0.2) - 0.004; const seg = []; for (let i = 0; i + 1 < pts.length; i++) seg.push(pts[i], pts[i + 1]); line(new THREE.BufferGeometry().setFromPoints(seg), P.parts.back); }
  }

  // ── the laser: a thin sheet of light from above down to the line it is writing on the back
  const curtainU = { uC: { value: new THREE.Color(0xff6200) }, uA: { value: 0 } };
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(FW, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: curtainU, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 vUv; void main(){ float e = smoothstep(0., .04, vUv.x) * smoothstep(1., .96, vUv.x); gl_FragColor = vec4(uC * 1.15, (pow(1. - vUv.y, 3.) * .26 + smoothstep(.01, 0., vUv.y) * .8) * e * uA); }', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  curtain.rotation.x = -Math.PI / 2; curtain.scale.set(1, 13, 1); curtain.visible = false; turn.add(curtain);

  // ── the scanner's picture: density into a target, then through a palette onto the stage
  const DG = { uInv: { value: new THREE.Matrix4() }, uBandY: { value: 0 }, uBandT: { value: 0.42 }, uBandAmt: { value: 0 }, uZ0: { value: -1 }, uZ1: { value: 2 }, uSelA: { value: 0 }, uSelB: { value: 0 }, uSelMix: { value: 0 }, uXr: { value: 1 }, uChipSel: { value: 0 } };
  const densCache = new Map();
  const dens = (x = {}) => {
    const id = x.id || 0, chip = x.chip ? 1 : 0, k = x.k ?? 1, map = x.map || null;
    const key = `${id}|${chip}|${k}|${map ? map.id : ''}`;
    let m = densCache.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({ uniforms: { ...DG, uId: { value: id }, uChip: { value: chip }, uK: { value: k }, uUseMap: { value: map ? 1 : 0 }, tMap: { value: map } }, vertexShader: DV, fragmentShader: DF, ...ADD });
      densCache.set(key, m);
    }
    return m;
  };
  const xray = [], xrayMerged = [], xrayDynamic = [];
  I.group.traverse((o) => { if (!o.isMesh) return; const x = o.userData.x || {}; if (x.k === 0) return; o.userData.xm = dens(x); o.layers.enable(1); xray.push(o); });
  // Rigid x-ray batch: merge all non-instanced I.group xray meshes (excluding lid, etch, die) grouped by dens() material
  const xrayStatic = new THREE.Group(); xrayStatic.visible = false; turn.add(xrayStatic);
  { turn.updateMatrixWorld(true); const invT = new THREE.Matrix4().copy(turn.matrixWorld).invert(), rel = new THREE.Matrix4(), buckets = new Map();
    for (const o of xray) {
      if (o.isInstancedMesh || o === I.lid || o === I.etch || o === I.die) { xrayDynamic.push(o); continue; }
      xrayMerged.push(o);
      let list = buckets.get(o.userData.xm); if (!list) { list = []; buckets.set(o.userData.xm, list); } list.push(o);
    }
    for (const [mat, list] of buckets) {
      const geos = [];
      for (const o of list) { rel.multiplyMatrices(invT, o.matrixWorld); geos.push(normG(o.geometry, rel)); }
      const merged = mergeGeometries(geos, false); for (const g of geos) g.dispose();
      if (!merged) continue;
      const m = new THREE.Mesh(merged, mat); m.layers.set(1); xrayStatic.add(m);
    }
  }
  let staticBatchOn = false;
  const shellScan = new THREE.Group(); { const m = new THREE.Mesh(P.bodyG, dens({ k: 1 })), b = new THREE.Mesh(P.backG, dens({ k: 0.5 })); b.position.z = -D / 2; shellScan.add(m, b); shellScan.traverse((o) => o.layers.set(1)); turn.add(shellScan); }
  // Hardware 4x MSAA outer bezel laser overlay (1 draw call on layer 3, rendered on the MSAA main canvas right after postScene)
  const bezelM = new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
  const xrayBezel = (() => {
    const geos = [[FW, FH, R - B, D / 2 - 0.001], [W, H, R, 0], [FW, FH, R - B, -D / 2 + 0.001]].map(([lw, lh, lr, lz]) => {
      const sh = new THREE.ShapeGeometry(rr(lw, lh, lr), 28), eg = new THREE.EdgesGeometry(sh, 1); sh.dispose(); eg.translate(0, 0, lz); return eg;
    });
    const merged = mergeGeometries(geos, false); for (const g of geos) g.dispose();
    const l = new THREE.LineSegments(merged, bezelM); l.layers.set(3); l.visible = false; turn.add(l); return l;
  })();
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, samples: 0 });
  let rw = 4, rh = 4, rtRatio = 2;
  const PU = { tD: { value: rt.texture }, uAmt: { value: 0 }, uSelDark: { value: 1 }, uLift: { value: 0 }, uDimAll: { value: 0 }, uFace: { value: 0 }, uVeil: { value: 1 }, uPalA: { value: 0 }, uPalB: { value: 0 }, uWipe: { value: 1 }, uDark: { value: 1 }, uGain: { value: 5 }, uMelt: { value: 0 }, uTexel: { value: new THREE.Vector2(1, 1) }, uPxScale: { value: 1 }, uInk: { value: new THREE.Color(0xf2f1ec) }, uHot: { value: new THREE.Color(0xff6200) }, uSpot: { value: new THREE.Vector2(0.5, 0.5) }, uSpotAmt: { value: 0 }, uRing: { value: 60 }, uRingAmt: { value: 0 }, uSelOn: { value: 0 }, uFrost: { value: 0 }, uSlide: { value: 0 }, uCtr: { value: new THREE.Vector2(0.5, 0.5) } };
  const post = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ uniforms: PU, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PF, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  post.frustumCulled = false; const postScene = new THREE.Scene(); postScene.add(post); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const swap = (on, list = xray) => { for (const o of list) { if (on) { o.userData.lm = o.material; o.material = o.userData.xm; } else o.material = o.userData.lm; } };

  // the opening's picture (a head, cut by cut, that becomes the processor) lies on the processor itself
  const slices = createSlices(preloadMedia); slices.group.position.set(SOC.x, SOC.y, SOC.z - 0.12); turn.add(slices.group);

  // ── the screen: what is showing and what fades in over it, stills or film
  const sources = new Map(); let sA = null, sB = null, sMix = 0, sDirty = true;
  function source(name) {
    if (!name) return null; if (sources.has(name)) return sources.get(name);
    const video = /\.(mp4|webm)$/.test(name), el = video ? Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: `/film/${name}` }) : Object.assign(new Image(), { src: `/screens/${name}.png` });
    const s = { el, video, ready: false, gone: false }; el.addEventListener(video ? 'loadeddata' : 'load', () => { s.ready = true; sDirty = true; }); el.addEventListener('error', () => { s.gone = true; });
    // a film has a new picture 30 times a second, the page draws up to 120 times: the screen is only drawn again (and sent to the card again) when the film has moved on
    if (video && el.requestVideoFrameCallback) { s.byFrame = true; s.fresh = true; const next = () => { s.fresh = true; el.requestVideoFrameCallback(next); }; el.requestVideoFrameCallback(next); }
    sources.set(name, s); return s;
  }
  function setScreens(a, b, mix = 0) {
    const A = source(a), Bs = source(b);
    if (A !== sA || Bs !== sB) { for (const s of [sA, sB]) if (s && s.video && s !== A && s !== Bs) s.el.pause(); for (const s of [A, Bs]) if (s && s.video) s.el.play().catch(() => {}); sA = A; sB = Bs; sDirty = true; }
    if (Math.abs(mix - sMix) > 0.002) { sMix = mix; sDirty = true; }
  }
  function replay(name, at = 0) { const s = source(name); if (s && s.video) { try { s.el.currentTime = at; } catch { /* not loaded yet */ } s.el.play().catch(() => {}); } }
  function film(name) { const s = source(name); return s && !s.gone ? s.el : null; }
  function scrub(name, at) { const s = source(name); if (!s || !s.video || !s.ready) return; const el = s.el; if (!el.paused) el.pause(); if (Math.abs(el.currentTime - at) > 0.03 && !el.seeking) { try { el.currentTime = Math.min(at, (el.duration || 99) - 0.05); } catch { /* not yet */ } } sDirty = true; }
  function drawScreen() {
    const news = (x) => x && x.video && x.ready && (!x.byFrame || x.fresh), moving = news(sA) || (sMix > 0 && news(sB));
    if (!sDirty && !moving) return;
    if (!api.screenVisible && !sA && !sB) return;
    sDirty = false; if (sA) sA.fresh = false; if (sB) sB.fresh = false; const sc = P.screen.ctx;
    sc.globalAlpha = 1;
    if (sA || sB || !api.onScreen) { sc.fillStyle = '#0b0b0b'; sc.fillRect(0, 0, 720, 1600); }
    if (sA && sA.ready) sc.drawImage(sA.el, 0, 0, 720, 1600);
    if (sB && sB.ready && sMix > 0.003) { sc.globalAlpha = sMix; sc.drawImage(sB.el, 0, 0, 720, 1600); sc.globalAlpha = 1; }
    api.onScreen?.(sc); P.screen.tex.needsUpdate = true; if (P.screen.toneDue(api.toneEach)) tone();
  }
  // Is the picture on the screen a light one or a dark one? (The system's screens are shown in the page's colours, and which is
  // ground and which is ink depends on it.) Decided on the graphics card and kept there: lazily allocated on first tone() call
  // so Studio mode (rawScreen(true)) never allocates tone FBOs or compiles the tone shader.
  let toneRTs = null, toneScene = null, toneCam = null, toneM = null, toneI = 0;
  function tone() {
    if (!toneRTs) {
      toneRTs = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
      toneScene = new THREE.Scene(); toneCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      toneM = new THREE.ShaderMaterial({ uniforms: { tS: { value: P.screen.tex }, tPrev: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: `uniform sampler2D tS, tPrev; void main(){ float a = 0.; for (int i = 0; i < 12; i++) for (int j = 0; j < 24; j++) { vec3 c = pow(max(texture2D(tS, (vec2(float(i), float(j)) + .5) / vec2(12., 24.)).rgb, 0.), vec3(.4545)); a += c.r + c.g + c.b; }
          a /= 864.; float was = step(.5, texture2D(tPrev, vec2(.5)).r); gl_FragColor = vec4(vec3(step(mix(.46, .34, was), a)), 1.); }` });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), toneM); q.frustumCulled = false; toneScene.add(q);
      const was0 = renderer.getRenderTarget(); for (const r of toneRTs) { renderer.setRenderTarget(r); renderer.setClearColor(0xffffff, 1); renderer.clear(); }
      renderer.setRenderTarget(was0); renderer.setClearColor(0x000000, 0);
    }
    const was = renderer.getRenderTarget(); toneM.uniforms.tPrev.value = toneRTs[toneI].texture; toneI = 1 - toneI; renderer.setRenderTarget(toneRTs[toneI]); renderer.render(toneScene, toneCam); renderer.setRenderTarget(was); P.screen.toneTex(toneRTs[toneI].texture);
  }

  // ── state
  const s = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, edge: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, lv: 0.4, melt: 0, chipl: 0, alert: 0, a: 1, light: 1, rim: 1, env: 0, laser: 0, face: 0 };
  const target = { ...s, spin: 0 };
  let spin = 0, design = 0, auto = true, wasFront = true, px = 0, py = 0, tx = 0, ty = 0, w = 1, h = 1, t = 0, intro = 0, darkMode = true, own = -1, pin = -1, at = 0, ai = 0, lasered = -1;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; if (still) intro = 1;
  const sm = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
  const alert = { on: false, phase: 'idle', i: 0, x: 0, y: 0 };

  function paint(i) { const art = designArt(i); if (!art) return; backPainted = i; P.back.ctx.drawImage(art, 0, 0); P.back.touch(); }
  // the back as far as the laser has written it: the drawing above the line, the bare plate below, the line itself lit
  let hotCv = null;
  function paintLaser(p) { const art = designArt(design); if (!art) return; const y = Math.round(p * TH); if (y === lasered) return; lasered = y; backPainted = design; const c = P.back.ctx; c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH); if (y > 0) c.drawImage(art, 0, 0, TW, y, 0, 0, TW, y);
    // (round 97, api.laserStyle 'burn') no sheet of light and no glowing line: what has just been written is hot, in the accent, and cools
    // upwards; the laser is a small spot that runs along the line it is writing
    if (api.laserStyle === 'burn') { if (p > 0.001 && p < 0.999) { const a = lookNow && /^#[0-9a-f]{6}$/i.test(lookNow.accent || '') ? lookNow.accent : '#ff7828', HB = 230, y0 = Math.max(0, y - HB), hh = y - y0;
        if (hh > 1) { if (!hotCv) { hotCv = document.createElement('canvas'); hotCv.width = TW; hotCv.height = HB; } const g = hotCv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, TW, HB); g.drawImage(art, 0, y0, TW, hh, 0, 0, TW, hh); g.globalCompositeOperation = 'multiply'; g.fillStyle = a; g.fillRect(0, 0, TW, hh);
          g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, TW, hh);
          c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(hotCv, 0, 0, TW, hh, 0, y0, TW, hh); c.drawImage(hotCv, 0, Math.max(0, hh - 40), TW, Math.min(40, hh), 0, y - Math.min(40, hh), TW, Math.min(40, hh)); c.restore(); }
        const fx = (p * 61) % 1, sx = (fx < 0.5 ? fx * 2 : 2 - fx * 2) * TW, sg = c.createRadialGradient(sx, y, 0, sx, y, 34); sg.addColorStop(0, 'rgba(255,255,255,0.95)'); sg.addColorStop(0.2, a); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = sg; c.fillRect(sx - 34, y - 34, 68, 68); c.globalAlpha = 0.35; c.fillStyle = a; c.fillRect(0, y - 1, TW, 1.5); c.restore(); }
      P.back.touch(); return; }
    // (the laser's line is in the look's accent, its core lighter)
    if (p > 0.001 && p < 0.999) { const a = lookNow && /^#[0-9a-f]{6}$/i.test(lookNow.accent || '') ? lookNow.accent : '#ff7828', n = parseInt(a.slice(1), 16), rgb = [n >> 16, (n >> 8) & 255, n & 255], g = c.createLinearGradient(0, y - 26, 0, y); g.addColorStop(0, `rgba(${rgb.join(',')},0)`); g.addColorStop(1, `rgba(${rgb.join(',')},0.3)`); c.fillStyle = g; c.fillRect(0, y - 26, TW, 26); c.fillStyle = `rgb(${rgb.map((v) => Math.round(v + (255 - v) * 0.45)).join(',')})`; c.fillRect(0, y - 1.5, TW, 2.5); } P.back.touch(); }
  function setDesign(i, { user = false } = {}) { design = ((i % cvs.length) + cvs.length) % cvs.length; if (user) auto = false; lasered = -1; paint(design); api.onDesign?.(design); }
  function addDesign(art) { const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d'); c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH); c.drawImage(art, 0, 0, TW, TH); if (own < 0) own = cvs.push(cv) - 1; else cvs[own] = cv; return own; }
  function resize(nw, nh, ratio = DPR) { w = nw; h = nh; renderer.setPixelRatio(ratio); renderer.setSize(nw, nh, false); camera.aspect = nw / nh; camera.updateProjectionMatrix(); lastShift = NaN; const isMob = nw < 821, rCap = isMob ? ratio : Math.min(ratio, 2), rawW = nw * rCap, rawH = nh * rCap, rtScale = Math.min(1, Math.sqrt((isMob ? 3.8e6 : 1.6e6) / Math.max(1, rawW * rawH))); rw = Math.max(4, Math.round(rawW * rtScale)); rh = Math.max(4, Math.round(rawH * rtScale)); rtRatio = rw / Math.max(1, nw); rt.setSize(rw, rh); PU.uTexel.value.set(1 / rw, 1 / rh); PU.uPxScale.value = rtRatio / 2.0; }
  function pointer(nx, ny) { tx = nx; ty = ny; }
  let lookNow = null; const BONE = new THREE.Color('#f2f1ec'), orient = new THREE.Quaternion(), QT = new THREE.Quaternion(), VT = new THREE.Vector3(), AY = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0);
  // turned by hand: about the view's upright and its level, so a drag turns it the way the hand goes, whichever way it lies
  function turnBy(ax, ay) { orient.premultiply(QT.setFromAxisAngle(AY, ax)).premultiply(QT.setFromAxisAngle(AX, ay)).normalize(); }
  // over the opening's sky the scanner's picture is the light one, whatever the look: v 1 over the sky, 0 on the page
  let skyOn = false;
  function sky(v, night) { if (!lookNow) return; const on = v > 0.5 && !!night && !lookNow.dark; if (on !== skyOn) { skyOn = on; P.screen.look(on ? night : lookNow); } PU.uInk.value.set(lookNow.dark ? '#f2f1ec' : lookNow.v.ink).lerp(BONE, v).convertLinearToSRGB(); darkBase = lookNow.dark ? 1 : sm(v) * (1 - Math.max(0, Math.min(1, api.pale || 0))); PU.uDark.value = darkBase * (1 - Math.max(0, Math.min(1, api.xclear || 0))); }   // (api.pale: over the sky the picture is light and clear instead of a dark body with light lines)   // (uDark is a measure now, not a switch: the picture passes from one look to the other)
  function setMode(Lk) { lookNow = Lk; skyOn = false; darkMode = Lk.dark; if (Lk.ground) P.screen.look(Lk); PU.uInk.value.set(Lk.dark ? '#f2f1ec' : Lk.v.ink).convertLinearToSRGB(); PU.uHot.value.set(Lk.accent).convertLinearToSRGB(); darkBase = Lk.dark ? 1 : 0; PU.uDark.value = darkBase * (1 - Math.max(0, Math.min(1, api.xclear || 0))); I.die.material.color.set(Lk.pure || Lk.accent); I.pulse.uHot.value.set(Lk.pure || Lk.accent); wireM.color.set(Lk.dark ? '#f2f1ec' : Lk.v.ink); wireHot.color.set(Lk.accent); curtainU.uC.value.set(Lk.accent).convertLinearToSRGB(); }

  const v = new THREE.Vector3(), inv = new THREE.Matrix4(), pOut = { x: 0, y: 0 }, scrWas = new Array(scrParts.length);
  let lastAlpha = -1;
  function projectTo(x, y, z, out = pOut) { v.set(x, y, z).applyMatrix4(turn.matrixWorld).project(camera); out.x = (v.x * 0.5 + 0.5) * w; out.y = (-v.y * 0.5 + 0.5) * h; return out; }
  function frame(dt, { snap = false } = {}) {
    { const sx = Math.round(api.shiftX || 0); if (sx !== lastShift) { lastShift = sx; if (sx) camera.setViewOffset(w, h, -sx, 0, w, h); else camera.clearViewOffset(); } }
    t += dt; if (intro < 1) intro = Math.min(1, intro + dt / 1.6);
    const k = snap ? 1 : 1 - Math.exp(-dt / 0.13), kp = 1 - Math.exp(-dt / 0.4), rise = 1 - Math.pow(1 - intro, 3);
    { const d = target.ry - s.ry; if (Math.abs(d) > 4.7) s.ry += Math.round(d / 6.2832) * 6.2832; }   // (a turn asked for that is a whole turn off is the same place: it is gone to the short way)
    for (const n in s) s[n] += (target[n] - s[n]) * k;
    px += (tx - px) * kp; py += (ty - py) * kp;
    // where it turns by itself it does; when it should rest it comes round to the nearest whole turn
    const sw = target.spin; if (!still) spin += dt * 0.42 * sw;
    const rest = Math.round(spin / (Math.PI * 2)) * Math.PI * 2; spin += (rest - spin) * (1 - Math.min(1, sw * 3)) * (1 - Math.exp(-dt / 0.22));
    const calm = 1 - Math.max(s.glass, s.scan, s.wire), ry = s.ry + spin + px * 0.1 * calm, bob = still ? 0 : Math.sin(t * 0.8) * 0.16 * Math.min(1, sw);
    root.position.set(s.x, s.y + bob, s.z); root.scale.setScalar(s.s); root.rotation.set(s.rx + py * 0.06 * calm, 0, s.rz); turn.rotation.y = ry;
    // a turn given by hand lies over the pose (all of it, or part of it while the handset is handed on); and which way the face looks now
    if (api.orientAmt > 0.001) { QT.identity().slerp(orient, Math.min(1, api.orientAmt)); root.quaternion.premultiply(QT); }
    api.front = VT.set(0, 0, 1).applyAxisAngle(AY, ry).applyQuaternion(root.quaternion).z;
    const front = Math.cos(ry) > 0.25; if (front && !wasFront && auto && sw > 0.5) setDesign(design + 1); wasFront = front;
    const osBoth = Math.abs(DG.uSelA.value - 4) < 0.4 && Math.abs(DG.uSelB.value - 1) < 0.4 && s.ex > 0.05;
    for (const [g, dz, wait] of EX) g.position.z = (osBoth && g === P.parts.display ? 2.1 : dz) * sm((s.ex - wait) / (1 - wait)); key.castShadow = shadows && s.ex < 0.02;
    root.updateMatrixWorld(true);

    // the studio: how much of it is on, and the lamps going round
    const Lk = s.light, gl = sm(s.glass), ex = sm(s.ex), wr = sm(s.wire);
    for (const [l, i, o, isRim] of lights) { l.intensity = i * (isRim ? Math.max(Lk, s.rim) : Lk) * (darkMode ? 1 : 0.8); l.position.set(s.x + o[0], s.y + o[1], o[2]); l.target.position.set(s.x, s.y, 0); }
    fill.intensity = ((darkMode ? 0.16 : 0.9) + gl * 0.35) * Lk; scene.environmentIntensity = Math.max(0.03, ((darkMode ? 1 : 1.25) + gl * 0.2) * Math.max(Lk, s.rim * 0.5)); scene.environmentRotation.y = t * 0.07 + s.env; renderer.toneMappingExposure = 1.05 + gl * 0.12;
    { const want = api.light === 'studio' ? 0 : 1; shade += (want - shade) * 0.06; if (shade > 0.003) { const at = api.light === 'sweep' ? api.lightAt : 0.3 + 0.06 * Math.sin(t * 0.3); poolAt += (at - poolAt) * 0.08; const py = s.y + (6.4 - 12.8 * poolAt) * s.s;
        key.intensity *= 1 - 0.9 * shade; rimA.intensity *= 1 - 0.5 * shade; rimB.intensity *= 1 - 0.62 * shade; fill.intensity *= 1 - 0.85 * shade; scene.environmentIntensity *= 1 - 0.74 * shade;
        pool.position.set(s.x - 8 * s.s, py + 7 * s.s, 17); pool.target.position.set(s.x + 0.6 * s.s, py, 0); pool.angle = 0.3 * Math.min(1.4, Math.max(0.6, s.s)); pool.intensity = 9 * shade * Lk; P.screen.shade(shade, 1 - poolAt); } else { pool.intensity = 0; P.screen.shade(0, 0.7); } }
    lampA.intensity = 44 * gl * s.s * s.s * (1 - 0.45 * ex) * Lk; lampB.intensity = 30 * gl * s.s * s.s * (1 - 0.45 * ex) * Lk;
    // the shell: solid, or glass, or gone while the scanner's picture stands in its place; as a drawing its surfaces only hide what is behind them
    const lit = Math.max(0, 1 - s.scan * 1.6) * s.a; if (wr > 0.002 && !wired) wireUp();
    { const fl = Math.max(0, Math.min(1, api.flare || 0)) * lit * (0.2 + 0.8 * Math.abs(Math.sin(ry))) * (still ? 1 : 0.9 + 0.1 * Math.sin(t * 1.3)); glint.visible = fl > 0.01; if (glint.visible) { glint.material.opacity = fl * 0.6; glint.position.set((Math.sin(ry) < 0 ? 1 : -1) * W / 2, H / 2 - 1.6, 0); } }
    const only = wr >= 0.5, fade = only ? 1 : 1 - wr * 2, vis = (m, o, dw) => { m.colorWrite = !only; m.opacity = only ? 1 : o * fade; m.depthWrite = only ? true : dw; };
    for (const m of P.solid) vis(m, lit, lit > 0.6);
    for (const m of P.shell) { const g = gl * (coverGlass.has(m) ? 1 - ex : 1); vis(m, lit * (1 - g * 0.94), lit > 0.6 && g < 0.3); }
    vis(P.parts.back.material, lit * (1 - gl * (1 - ex)), lit > 0.6); const faceOn = s.face * s.a * sm(s.scan), scr = Math.max(lit * fade * (only ? 0 : 1), faceOn, Math.max(0, Math.min(1, api.solid || 0)) * s.a); P.screen.mat.opacity = scr; for (const o of [P.parts.hole, P.parts.eye, P.parts.ear]) o.material.opacity = scr; P.parts.shine.material.opacity = 0.55 * scr * api.glare;
    const solidOpaque = gl < 0.01 && ex < 0.01 && wr < 0.01 && lit > 0.99;
    P.parts.cover.visible = !(solidOpaque && api.front > 0.75); P.parts.rings.visible = !(solidOpaque && api.front > 0.75); P.parts.display.visible = !(solidOpaque && api.front < -0.75);
    sheenM.opacity = gl * 0.3 * lit * (1 - ex); P.group.visible = lit > 0.004 || faceOn > 0.004 || api.keyTint > 0.004; { const kt = Math.max(0, Math.min(1, api.keyTint || 0)); keyTint.visible = kt > 0.004; if (keyTint.visible) { keyTintM.opacity = kt * s.a; if (api.keyInk && lookNow) keyTintM.color.set(lookNow.dark ? '#ffffff' : '#0a0a0a'); else if (lookNow && lookNow.accent) { keyTintM.color.set(lookNow.accent); const c = keyTintM.color, top = Math.max(c.r, c.g, c.b); if (top > 0 && top < 0.86) c.multiplyScalar(0.92 / top); } } } sheen.visible = gl > 0.01 && lit > 0.004 && ex < 0.98;
    for (const g of extras) { g.visible = ex > 0.01 && lit > 0.02; g.children.forEach((o) => vis(o.material, lit * sm(ex * 3), true)); }
    api.screenVisible = scr > 0.004 && !api.hide;
    drawScreen();
    const inside = (gl > 0.004 || ex > 0.004) && lit > 0.02, fading = lit < 0.99 || (wr > 0.002 && !only), lf = sm(s.lift);
    if (inside) I.ensureLit?.();
    if (backPainted !== design && lit > 0.05 && api.front < 0.25) paint(design);
    for (const m of I.mats) { const tr = fading || (m === I.lid.material && lf > 0.01); if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } vis(m, m === I.lid.material ? lit * (1 - sm(s.lift * 1.3)) : lit, true); }
    I.lid.position.z = lidZ - lf * 2.2; I.lid.rotation.x = lf * 0.5; I.lid.visible = lf < 0.98;
    root.visible = !api.hide;
    // (round 94) every part on a spring of its own: where it should be follows the scroll, how it gets there is its own. Out of the
    // handset fast and long to settle; back in with a soft landing; a large part slower than a small one. A part that lands or leaves
    // tells the page (api.onSeat: its size, +1 in or -1 out), so the handset can answer it
    { const ap = Math.min(1, api.apart || 0), n = parts.length, b = (1 - ap) * (n + 1.6), sp = api.apartDepth || 7.5, hh = Math.min(dt || 0.016, 0.05), steps = Math.max(1, Math.ceil(hh / 0.008)), hs = hh / steps; let live = ap > 0.0005;
      if (live || partsMoved) { for (let i = 0; i < n; i++) { const p = parts[i], to = ap > 0.0005 && !(p.kernel && api.apartKeep) ? 1 - sm((b - i) / 1.6) : 0, om = to > p.e ? p.w : p.w * 1.45;   /* (round 96: no bounce at all: softly off, and long in coming to rest; back in a little quicker. api.apartKeep: the kernel's part stays in the handset) */ for (let q = 0; q < steps; q++) { p.v += (om * om * (to - p.e) - 2 * om * p.v) * hs; p.e += p.v * hs; }
          if (Math.abs(p.e - to) < 0.0004 && Math.abs(p.v) < 0.004) { p.e = to; p.v = 0; } else live = true;
          const inNow = p.e < 0.07; if (inNow !== p.in) { p.in = inNow; if (api.onSeat && p.seen) api.onSeat(p.size, inNow ? 1 : -1); } p.seen = true;
          // straight out, in their order (round 96; the owner: nothing strewn, nothing turned): each part's place in the row is its depth
          const wide = api.apartStyle === 'wide' ? 1.35 : 1, z = ((i + 0.5) / n - 0.5) * 2 * sp * wide * p.e;
          for (let q = 0; q < p.list.length; q++) { const o = p.list[q], hm = p.home[q]; o.position.set(hm[0].x * (1 + p.e * 0.1), hm[0].y * (1 + p.e * 0.1), hm[0].z + z); } }
        partsMoved = live; } DG.uZ0.value = partsMoved || s.ex > 0.004 ? -80 : -1; DG.uZ1.value = partsMoved || s.ex > 0.004 ? 80 : 2; }
    if (s.focus > 0.004 && lit > 0.004) I.ensureDie?.();
    I.die.material.opacity = sm(s.focus) * lit * fade; I.pulse.uT.value = t; I.pulse.uAmt.value = s.pulse * lit;
    const wo = Math.max(sm((wr - 0.3) / 0.7), s.edge * 0.5) * lit; if (wo > 0.004 && !wired) wireUp(); wireM.opacity = wo * 0.8; wireHot.opacity = wo; if (wired) for (const l of wires) l.visible = wo > 0.004;
    // the laser
    const lz = api.laser != null ? api.laser : s.laser; if (lz > 0.002 && lit > 0.5) { paintLaser(Math.min(1, lz)); const on = lz < 0.998 && lz > 0.012 && api.laserStyle !== 'burn' ? 1 : 0; curtainU.uA.value += (on - curtainU.uA.value) * k; curtain.visible = curtainU.uA.value > 0.01; const yy = FH / 2 - Math.min(1, lz) * FH; curtain.position.set(0, yy, -D / 2 - islandH(IX, yy) - 0.01); }
    else { curtain.visible = false; if (lasered >= 0 && lz <= 0.002) { lasered = -1; paint(design); } }

    // the scanner's picture
    const scanning = s.scan > 0.004;
    let tight = false, sx0 = 0, sy0 = 0, sx1 = w, sy1 = h;
    if (scanning) {
      // something goes wrong somewhere, is seen, is held, is put out
      if (s.alert > 0.5) { at += dt; if (at > 7.6) { at = 0; ai = (ai + 1) % ALERTS.length; } } else at = 5;
      const A = ALERTS[ai], p = projectTo(...A.at), heat = sm(at / 1.0) * (1 - sm((at - 3.3) / 0.7)), held = at > 1.9 && at < 4.2;
      PU.uSpot.value.set(p.x / w, 1 - p.y / h); PU.uSpotAmt.value = heat * s.alert; PU.uRing.value = (26 + 150 * (1 - sm((at - 1.0) / 0.9))) * rtRatio; PU.uRingAmt.value = (at > 1.0 ? 1 - sm((at - 4.0) / 0.5) : 0) * s.alert * (0.75 + 0.25 * Math.sin(t * 9));
      // a place the page points at (the side key, before it is pressed): the drawing glows there in the accent and rings go out from it
      if (api.spot) { const q = projectTo(api.spot[0], api.spot[1], api.spot[2]), ph = (t * 0.75) % 1, am = Math.max(0, Math.min(1, api.spot[3])); PU.uSpot.value.set(q.x / w, 1 - q.y / h); PU.uSpotAmt.value = am * 1.25; PU.uRing.value = (18 + 70 * ph) * rtRatio; PU.uRingAmt.value = am * (1 - ph) * (1 - ph); }
      Object.assign(alert, { on: s.alert > 0.5 && at < 4.6 && at > 0.25, phase: at < 1.9 ? 'seen' : held && at < 3.3 ? 'held' : 'done', i: ai, x: p.x, y: p.y });
      DG.uInv.value.copy(inv.copy(turn.matrixWorld).invert()); DG.uBandAmt.value = s.band; DG.uBandT.value = api.bandT || 0.42; DG.uBandY.value = api.bandY != null ? api.bandY : still ? 2 : Math.sin(t * 0.62) * (H / 2 + 0.7);   /* (bandY: a view may say where the band stands) */
      const hl = Math.max(0, s.hl), ha = Math.floor(hl); DG.uSelA.value = ha; DG.uSelB.value = ha + 1; DG.uSelMix.value = sm(hl - ha); DG.uXr.value = s.xr; PU.uSelOn.value = Math.min(1, hl); PU.uSelDark.value = api.selDark ?? 1; PU.uLift.value = api.lift || 0; PU.uDimAll.value = api.dimAll || 0;   // (round 268: the drawing at the picked stages' darker level on every stage)
      if (api.sel) { DG.uSelA.value = api.sel[0]; DG.uSelB.value = api.sel[1]; DG.uSelMix.value = sm(api.sel[2]); PU.uSelOn.value = api.sel[3] ?? 1; } { const ch = Math.max(0, Math.min(1, api.chip || 0)); DG.uChipSel.value = ch; PU.uSelOn.value = Math.max(PU.uSelOn.value, ch); }
      PU.uGain.value = 5 * (1 - 0.28 * Math.max(0, Math.min(1, api.soft || 0)));   // (api.soft: the drawing fainter, so one thing in it can be pointed at)
      PU.uMelt.value = Math.max(0, Math.min(1, api.melt || 0));
      PU.uAmt.value = sm(s.scan) * s.a * rise; PU.uFace.value = s.face; { const want = pin >= 0 ? pin : Math.round(target.pal); if (want !== PU.uPalB.value) { if (PU.uWipe.value < 0.5 || PU.uAmt.value < 0.05) { PU.uPalB.value = want; if (PU.uAmt.value < 0.05) { PU.uPalA.value = want; PU.uWipe.value = 1; } } else { PU.uPalA.value = PU.uPalB.value; PU.uPalB.value = want; PU.uWipe.value = 0; } } PU.uWipe.value = Math.min(1, PU.uWipe.value + dt / 1.1); }
      PU.uVeil.value = 1 - api.veil * s.sl * (1 - s.melt); PU.uDark.value = darkBase * (1 - Math.max(0, Math.min(1, api.xclear || 0)));   /* (xclear, round 121: the scanner's picture light and clear on a dark ground too, instead of a black body with light lines) */ slices.set({ level: s.lv, melt: s.melt, chip: s.chipl, amt: s.sl, t, still });
      { PU.uFrost.value = Math.max(0, Math.min(1, api.frost || 0)); if (PU.uFrost.value > 0) { const pc = projectTo(0, 0, 0); PU.uCtr.value.set(pc.x / w, 1 - pc.y / h); PU.uSlide.value = Math.sin(ry); } }
      if (api.ink) { PU.uInk.value.set(api.ink).convertLinearToSRGB(); PU.uDark.value = 0; wireM.color.set(api.ink); } else if (wireM.userData.ink) wireM.color.set(0xf2f1ec); wireM.userData.ink = !!api.ink;   /* (round 206, Studio: the drawing in black on the light page, the exploded parts' lines too) */
      // Compute tight phone scissor box before the rt density pass so both rt and postScene only shade the phone's screen rect
      tight = s.sl < 0.004 && PU.uMelt.value < 0.001;
      if (tight) { const exZ = (partsMoved ? (api.apartDepth || 7.5) * (api.apartStyle === 'wide' ? 1.35 : 1) + 1.2 : 0) + (s.ex > 0.004 ? s.ex * 4.5 : 0) + (s.lift > 0.004 ? 2.5 : 0), exXY = partsMoved ? 1.12 : 1;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const q = projectTo((i & 1 ? 1 : -1) * ((W / 2 + 0.2) * exXY), (i & 2 ? 1 : -1) * ((H / 2 + 0.2) * exXY), (i & 4 ? 1 : -1) * (D / 2 + 0.6 + exZ)); if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; }
        const pad = 24 + (PU.uFrost.value > 0 ? 34 : 0) + (PU.uRingAmt.value > 0.001 || PU.uSpotAmt.value > 0.001 ? PU.uRing.value / rtRatio + 110 : 0);
        sx0 = Math.max(0, Math.floor(x0 - pad)); sy0 = Math.max(0, Math.floor(y0 - pad)); sx1 = Math.min(w, Math.ceil(x1 + pad)); sy1 = Math.min(h, Math.ceil(y1 + pad));
        if (!(sx1 > sx0 && sy1 > sy0 && Number.isFinite(sx0 + sy0 + sx1 + sy1))) tight = false; }
      const xr = s.xr > 0.004, useStatic = xr && !partsMoved && s.ex <= 0.004 && s.lift <= 0.004;
      if (useStatic !== staticBatchOn) { staticBatchOn = useStatic; for (const o of xrayMerged) { if (useStatic) o.layers.disable(1); else o.layers.enable(1); } }
      xrayStatic.visible = useStatic; I.group.visible = xr; shellScan.visible = xr && !(Math.abs(DG.uSelA.value - 4) < 0.4 && Math.abs(DG.uSelB.value - 1) < 0.4 && s.ex > 0.05);
      const swapList = useStatic ? xrayDynamic : xray;
      swap(true, swapList);
      if (tight) { const rtPad = 6 + (PU.uFrost.value > 0 ? 44 : 0) + (PU.uSelOn.value > 0.001 ? 8 : 0), rx0 = Math.max(0, Math.floor((sx0 - rtPad) * rw / w)), ry0 = Math.max(0, Math.floor((sy0 - rtPad) * rh / h)), rx1 = Math.min(rw, Math.ceil((sx1 + rtPad) * rw / w)), ry1 = Math.min(rh, Math.ceil((sy1 + rtPad) * rh / h));
        rt.scissor.set(rx0, rh - ry1, Math.max(1, rx1 - rx0), Math.max(1, ry1 - ry0)); rt.scissorTest = true; } else { rt.scissorTest = false; }
      camera.layers.set(1); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
      rt.scissorTest = false; renderer.setRenderTarget(null); swap(false, swapList); xrayStatic.visible = false; camera.layers.set(0);
    } else { alert.on = false; slices.group.visible = false; }
    I.group.visible = inside;
    if (s.a !== lastAlpha) { lastAlpha = s.a; canvas.style.opacity = s.a; }
    const mainEmpty = api.hide || (lit <= 0.004 && faceOn <= 0.004 && (api.keyTint || 0) <= 0.004 && !curtain.visible);
    renderer.autoClear = true;
    if (mainEmpty) { renderer.setClearColor(0x000000, 0); renderer.clear(); } else renderer.render(scene, camera);
    // The scanner's picture is laid over the whole view, but it only has something to show where the handset is (and a few points
    // around it for its glow; more when a ring goes out from a point on it). So it is only worked out there: the handset's own
    // box on the page, with a margin. The picture is the same; the card has a fifth of the work. (Not while the handset is taken
    // apart, its lid lifted, cut in slices or melting: its parts are then elsewhere.)
    if (scanning) { renderer.autoClear = false;
      if (tight) { renderer.setScissor(sx0, h - sy1, sx1 - sx0, sy1 - sy0); renderer.setScissorTest(true); renderer.render(postScene, postCam); renderer.setScissorTest(false); }
      else renderer.render(postScene, postCam);
      if (shellScan.visible && PU.uAmt.value > 0.05 && PU.uMelt.value < 0.01 && PU.uFrost.value < 0.01) {
        bezelM.color.copy(PU.uInk.value).multiplyScalar(1 - 0.5 * Math.max(PU.uSelOn.value, PU.uDimAll.value) * PU.uSelDark.value).convertSRGBToLinear();
        bezelM.opacity = 0.24 * PU.uAmt.value * (1 - PU.uFace.value * 0.65);
        xrayBezel.visible = true; camera.layers.set(3); renderer.render(scene, camera); xrayBezel.visible = false; camera.layers.set(0);
      }
      renderer.autoClear = true; }
    // (round 91) the screen whole over the scanner's picture (api.solid 0…1): drawn once more, by itself, after that picture
    if (scanning && scrParts.length && (api.solid || 0) > 0.004) { const o = Math.min(1, api.solid) * s.a; for (let q = 0; q < scrParts.length; q++) { scrWas[q] = scrParts[q].material.opacity; scrParts[q].material.opacity = o; } camera.layers.set(2); renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = true; camera.layers.set(0); for (let q = 0; q < scrParts.length; q++) scrParts[q].material.opacity = scrWas[q]; }
    if (api.after) api.after(renderer, camera);   // (round 88: what is drawn over the handset and the scanner's picture: the hand, src/hand.js)
  }
  // where each layer's edge is on the page while the handset is apart, for the names beside them
  function apart() { return NAMES.map(([name, dz, wait]) => ({ name, ...project(0, -H / 2 - 0.9, dz * sm((s.ex - wait) / (1 - wait))) })); }
  function project(x, y, z) { v.set(x, y, z).applyMatrix4(turn.matrixWorld).project(camera); return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }; }
  const KEYX = P.parts.power.position.x;
  // the side key by itself in the accent: one flat colour, no light on it and nothing glowing round it. For when the page
  // points at that key while the handset is seen through (api.keyTint 0…1)
  const keyTintM = new THREE.MeshBasicMaterial({ color: 0xff6200, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), keyTint = new THREE.Mesh(P.parts.power.geometry, keyTintM); keyTint.scale.set(1.5, 1.06, 3);   /* (round 93: larger, the owner: "not highlighted enough") */ keyTint.visible = false; P.parts.power.add(keyTint);   // (a little proud of the real key, so it is seen from the front too)
  // (round 206) the handset's finish: 'white' a light body and front (Studio's page is light), or the black it was made in
  const FIN0 = { body: P.parts.body.material.color.getHex(), bm: P.parts.body.material.metalness, br: P.parts.body.material.roughness, glass: P.parts.glass.material.color.getHex() }; let finNow = 'black';
  const finish = (f) => { if (f === finNow) return; finNow = f; const w = f === 'white', bm = P.parts.body.material, gm = P.parts.glass.material;
    bm.color.setHex(w ? 0xe6e6e2 : FIN0.body); bm.metalness = w ? 0.08 : FIN0.bm; bm.roughness = w ? 0.42 : FIN0.br; gm.color.setHex(w ? 0xeeeeeb : FIN0.glass);
    for (const k of [P.parts.power, P.parts.volume]) if (k && k.material) k.material.color.setHex(w ? 0xd2d2ce : 0x232327); };
  const api = { finish, ink: null, screenVisible: true, osTheme: (t) => P.screen.theme(t), screenSoft: (v) => P.screen.soft(v), xclear: 0, light: 'studio', lightAt: 0.3, target, state: s, frame, resize, pointer, sky, turnBy, orientAmt: 0, front: 1, glare: 1, rawScreen: (v) => P.screen.raw(!!v), press: (v) => { P.parts.power.position.x = KEYX - 0.07 * Math.max(0, Math.min(1, v)); }, setDesign, addDesign, setScreens, replay, film, scrub, setMode, project, designCanvas: (i) => designArt(i), back: P.back, rules: I.etch, alert, apart, canvas,
    get design() { return design; }, get screenNeg() { return P.screen.neg(); }, get designs() { return cvs.length; }, onDesign: null, onScreen: null, veil: 0, sel: null, spot: null, bandY: null, keyTint: 0, keyInk: false, flare: 0, turn, after: null, apart: 0, apartDepth: 7.5, onSeat: null, bandT: 0.42, apartStyle: '', apartKeep: false, chip: 0, laser: null, laserStyle: '', partIds: parts.map((p) => p.ids), partKernel: parts.findIndex((p) => p.kernel), hide: false, partCount: parts.length,
    // where every part is on the window now: out[i] = [left, top, right, bottom, how far it is out (0…1)]
    partRect(i, out) { const p = parts[i]; if (!p) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, z = 0; for (let q = 0; q < p.list.length; q++) { const o = p.list[q], r = p.r[q]; x0 = Math.min(x0, o.position.x - r); y0 = Math.min(y0, o.position.y - r); x1 = Math.max(x1, o.position.x + r); y1 = Math.max(y1, o.position.y + r); z += o.position.z / p.list.length; } out[0] = x0; out[1] = y0; out[2] = x1; out[3] = y1; out[4] = z; return out; },   // (a part's place now, in the handset's own measure: for the mark that goes with it)
    partBoxes(out) { for (let i = 0; i < parts.length; i++) { const p = parts[i]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let q = 0; q < p.list.length; q++) { const o = p.list[q], r = p.r[q], a = project(o.position.x - r, o.position.y + r, o.position.z), b = project(o.position.x + r, o.position.y - r, o.position.z); x0 = Math.min(x0, a.x, b.x); y0 = Math.min(y0, a.y, b.y); x1 = Math.max(x1, a.x, b.x); y1 = Math.max(y1, a.y, b.y); } out[i] = [x0, y0, x1, y1, Math.max(0, p.e)]; } return parts.length; },
    soft: 0, melt: 0, pale: 0, solid: 0, toneEach: false, shadow: true, skipIntro() { intro = 1; }, pinPalette(i) { pin = i; }, turnTo(a) { spin = a; },
    snap() { for (const n in s) s[n] = target[n]; }, redrawScreen() { sDirty = true; },
    warmBack() { if (backPainted !== design) paint(design); }, warmDie() { I.ensureDie?.(); },
    repaint() { cvs.fill(undefined, 0, DESIGNS.length); lasered = -1; backPainted = -1; paint(design); } };
  return api;
}
