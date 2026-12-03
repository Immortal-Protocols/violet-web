// One slice of a real head, after the reference of a scanner's picture travelling through an object while the object
// moulds into another. The head is a real MRI scan (99 slices of 256 × 256: the "MRbrain" study from the Stanford
// volume data archive, public domain, source: University of North Carolina), loaded as one sheet of its slices and cut
// across here: the cut is seen from above and travels up and down through the brain. `mind` moulds it into the handset
// cut by depth: both pictures go soft and flat, run into one another like wax, and come out sharp as the other.
// The handset's cuts come from the stage. The slice is written into the scan's picture as a plain image (its fourth
// channel), so it keeps its own greys and takes the palette and the accent like everything else.
import * as THREE from 'three';
import { W, H } from './model.js';

export const SLICES = 12, EXT = 9, GRID = [4, 4], TILE = 448;   // twelve cuts by depth, and a thirteenth tile with the whole handset
const SV = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const SF = `precision highp float; uniform sampler2D tHead, tPhone; uniform vec2 uGrid; uniform float uMind, uAmt, uT, uRow, uZ, uReady; varying vec2 vP;
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1., 0., 0.)), f.x), mix(h31(i + vec3(0., 1., 0.)), h31(i + vec3(1., 1., 0.)), f.x), f.y),
             mix(mix(h31(i + vec3(0., 0., 1.)), h31(i + vec3(1., 0., 1.)), f.x), mix(h31(i + vec3(0., 1., 1.)), h31(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
// the scan: slice k of 99 (left to right), a place in it (column front to back, row top to bottom)
float tile(vec2 q, float k){ vec2 uv = (vec2(mod(k, 10.), floor(k / 10.)) + clamp(q, .004, .996)) / 10.; return texture2D(tHead, vec2(uv.x, 1. - uv.y)).r; }
// the head cut across at height uRow, seen from above: p.x left to right, p.y back to front, both from -1 to 1
float head(vec2 p){ if (abs(p.x) > 1. || abs(p.y) > 1.) return 0.; float zc = (p.x * .5 + .5) * 98., k = floor(zc); vec2 q = vec2(.5 - p.y * .5, uRow);
  return mix(tile(q, k), tile(q, min(k + 1., 98.)), zc - k); }
float headSoft(vec2 p, float r){ float a = head(p); if (r < .004) return a; a *= .2; for (int i = 0; i < 8; i++) { float t = float(i) * .7854 + .4; a += head(p + vec2(cos(t), sin(t)) * r * (mod(float(i), 2.) < .5 ? 1. : .55)) * .1; } return a; }
// the handset cut by depth (the stage's sheet of tiles), as brightness
float cut(vec2 p){ if (abs(p.x) > ${EXT.toFixed(1)} || abs(p.y) > ${EXT.toFixed(1)}) return 0.; float kf = clamp(uZ, 0., 1.) * ${(SLICES - 1).toFixed(1)}, k = floor(kf); vec2 uv = clamp(p / ${(2 * EXT).toFixed(1)} + .5, .003, .997);
  vec2 a = (vec2(mod(k, uGrid.x), floor(k / uGrid.x)) + uv) / uGrid, b = (vec2(mod(k + 1., uGrid.x), floor((k + 1.) / uGrid.x)) + uv) / uGrid;
  vec2 f = (vec2(0., 3.) + uv) / uGrid;
  return max(1. - exp(-mix(texture2D(tPhone, a).r, texture2D(tPhone, b).r, kf - k) * 14.), (1. - exp(-texture2D(tPhone, f).r * 5.)) * .8); }
float cutSoft(vec2 p, float r){ float a = cut(p); if (r < .02) return a; a *= .2; for (int i = 0; i < 8; i++) { float t = float(i) * .7854 + .4; a += cut(p + vec2(cos(t), sin(t)) * r * (mod(float(i), 2.) < .5 ? 1. : .55)) * .1; } return a; }
void main(){
  float m = uMind * uMind * (3. - 2. * uMind), melt = sin(m * 3.14159);
  vec2 hb = vec2(6.57, 8.5), hp = vec2(${(W / 2).toFixed(3)}, ${(H / 2).toFixed(3)}), hc = mix(hb, hp, m), n = vP / hc;
  float B = headSoft(n, melt * .11) * 1.3, P = cutSoft(n * hp, melt * .8) * 1.25;
  float w = smoothstep(.2, .8, m + (vn3(vec3(vP * .35, uT * .25)) - .5) * .6 * melt);
  B = max(0., B - .07) * 1.08;                                                       // the scan's own noise round the head is left out
  float I = mix(B, P, w);
  I = mix(I, smoothstep(.015, .2, I) * .5, melt * .8);                          // while it moulds, the picture is soft and flat, like wax
  vec2 c = n * vec2(1., 1.1) - vec2(0., -.06);
  float act = smoothstep(.58, .8, vn3(vec3(n * 4.2, uT * .3 + uRow * 9.))) * smoothstep(.42, .05, length(c)) * smoothstep(.2, .4, B) * (1. - w);   // what is active in it
  gl_FragColor = vec4(0., I * act * .34 * uAmt * uReady, 0., I * uAmt * uReady); }`;

export function createSlices({ phone }) {
  const head = new THREE.TextureLoader().load('/scan/head.jpg', () => { U.uReady.value = 1; }); head.generateMipmaps = false; head.minFilter = head.magFilter = THREE.LinearFilter; head.colorSpace = THREE.NoColorSpace;
  const U = { tHead: { value: head }, tPhone: { value: phone }, uGrid: { value: new THREE.Vector2(...GRID) }, uMind: { value: 0 }, uAmt: { value: 0 }, uT: { value: 0 }, uRow: { value: 0.36 }, uZ: { value: 0.3 }, uReady: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SV, fragmentShader: SF, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  const group = new THREE.Mesh(new THREE.PlaneGeometry(2 * EXT, 2 * EXT), m); group.layers.set(1); group.visible = false;
  // mind: 0 the head, 1 the handset; amt: how much of it shows. The cut travels by itself through whichever it is.
  return { group, set({ mind, amt, t, still }) {
    group.visible = amt > 0.004; if (!group.visible) return;
    U.uMind.value = mind; U.uAmt.value = amt; U.uT.value = t; U.uRow.value = still ? 0.36 : 0.365 + 0.105 * Math.sin(t * 0.36); U.uZ.value = still ? 0.3 : 0.42 + 0.34 * Math.sin(t * 0.5 + 1);
  } };
}
