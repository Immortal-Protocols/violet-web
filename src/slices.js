// One slice, after the reference of a scanner's picture travelling through an object while the object moulds into
// another: a single cross-section seen flat. At one end of `mind` it is a head (scalp, skull, the folded brain, its
// hollows, with what is active lit), and the slice travels up and down through it; at the other end it is the handset,
// cut by depth. The outline is a distance field, so the outline itself changes shape; what is inside dissolves across.
// The handset's cuts come from the stage (its own scan, rendered once per depth into a sheet of tiles). The slice is
// drawn into the scan's density picture, so it passes through the same palette as everything else.
import * as THREE from 'three';
import { W, H, R } from './model.js';

export const SLICES = 12, EXT = 9, GRID = [4, 3], TILE = 448;
const SV = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const SF = `precision highp float; uniform sampler2D tPhone; uniform vec2 uGrid; uniform float uMind, uAmt, uT, uU, uZ; varying vec2 vP;
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1., 0., 0.)), f.x), mix(h31(i + vec3(0., 1., 0.)), h31(i + vec3(1., 1., 0.)), f.x), f.y),
             mix(mix(h31(i + vec3(0., 0., 1.)), h31(i + vec3(1., 0., 1.)), f.x), mix(h31(i + vec3(0., 1., 1.)), h31(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
float fbm3(vec3 p){ return vn3(p) * .55 + vn3(p * 2.03 + 3.1) * .3 + vn3(p * 4.1 + 7.7) * .15; }
float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec2 tuv(vec2 p, float idx){ vec2 uv = clamp(p / ${(2 * EXT).toFixed(1)} + .5, .003, .997); return (vec2(mod(idx, uGrid.x), floor(idx / uGrid.x)) + uv) / uGrid; }
vec2 headSize(float u){ return vec2(4.9, 6.2) * (.36 + .64 * sqrt(max(1. - pow(2. * u - 1., 2.) * .92, 0.))); }
// a head cut across at height u: x = how dense, y = how active, z = distance to its outline
vec3 head(vec2 p, float u){
  vec2 hs = headSize(u); float s = (hs.y / 6.2 - .36) / .64;
  vec2 q = p; q.x *= 1. + .13 * (p.y / hs.y);                                  // an egg: narrower at the brow
  float d = (length(q / hs) - 1.) * min(hs.x, hs.y);
  float scalp = smoothstep(.02, -.06, d) * smoothstep(-.34, -.26, d);
  float din = -(d + .74);                                                      // how deep inside the brain
  vec3 P = vec3(p * .52, u * 5.);
  vec2 w = vec2(fbm3(P + 11.), fbm3(P + 23.)) - .5;
  float line = abs(fbm3(vec3(p * .78 + w * 2.8, u * 6.)) - .5);                // the folds: the lines of a warped field
  float zone = smoothstep(0., .08, din) * (1. - smoothstep(1.3, 2.5, din + (fbm3(P * 1.7) - .5) * 1.8));
  float sulcus = smoothstep(.04, .012, line) * zone, grey = smoothstep(.16, .06, line) * zone;
  float falx = smoothstep(.08, .02, abs(p.x)) * smoothstep(0., .3, din);
  vec2 v = vec2(abs(p.x) - .72 * s - .1 * sin(p.y * 1.2), p.y + .25);
  float vent = smoothstep(.12, -.1, length(v / vec2(.46, 1.65)) - 1.) * smoothstep(.5, .8, s);
  float brain = (.15 + .05 * fbm3(P * 3.1)) * smoothstep(0., .06, din);
  brain = mix(brain, .085, grey * .85) * (1. - sulcus * .9) * (1. - falx * .75) * (1. - vent * .92);
  float act = smoothstep(.5, .74, fbm3(vec3(p * .5, uT * .22 + u * 2.))) * exp(-dot(p - vec2(0., .4), p - vec2(0., .4)) / (10. * s + 1.)) * smoothstep(.4, 1.2, din);
  return vec3(scalp * .26 + brain, brain * act * 3.2, d); }
void main(){
  float m = uMind * uMind * (3. - 2. * uMind);
  vec2 hb = headSize(uU), hp = vec2(${(W / 2).toFixed(3)}, ${(H / 2).toFixed(3)}), hc = mix(hb, hp, m), pb = vP * hb / hc, pp = vP * hp / hc;
  vec3 b = head(pb, uU);
  float kf = clamp(uZ, 0., 1.) * ${(SLICES - 1).toFixed(1)}, k0 = floor(kf);
  float ph = mix(texture2D(tPhone, tuv(pp, k0)).r, texture2D(tPhone, tuv(pp, min(k0 + 1., ${(SLICES - 1).toFixed(1)}))).r, kf - k0) * 2.4;
  float melt = sin(m * 3.14159);
  float d = mix(b.z, sdRR(pp, hp, ${R.toFixed(2)}), m) + (fbm3(vec3(vP * .45, uT * .3)) - .5) * 1.5 * melt; if (d > .12) discard;
  float inside = smoothstep(.07, -.05, d);
  float w = smoothstep(.3, .7, m * 1.7 - .35 + (fbm3(vec3(vP * .7, 3. + uT * .2)) - .5) * .8);
  float dens = mix(b.x, ph, w) * inside + smoothstep(.22, .0, abs(d + .12)) * melt * .1;   // between the two the outline is drawn, so the shape is never lost
  gl_FragColor = vec4(dens * uAmt, b.y * (1. - w) * inside * uAmt, 0., 1.); }`;

export function createSlices({ phone }) {
  const U = { tPhone: { value: phone }, uGrid: { value: new THREE.Vector2(...GRID) }, uMind: { value: 0 }, uAmt: { value: 0 }, uT: { value: 0 }, uU: { value: 0.5 }, uZ: { value: 0.3 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SV, fragmentShader: SF, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const group = new THREE.Mesh(new THREE.PlaneGeometry(2 * EXT, 2 * EXT), m); group.layers.set(1); group.visible = false;
  // mind: 0 a head, 1 the handset; amt: how much of it shows. The slice travels by itself through whichever it is.
  return { group, set({ mind, amt, t, still }) {
    group.visible = amt > 0.004; if (!group.visible) return;
    U.uMind.value = mind; U.uAmt.value = amt; U.uT.value = t; U.uU.value = still ? 0.56 : 0.54 + 0.33 * Math.sin(t * 0.42); U.uZ.value = still ? 0.3 : 0.42 + 0.34 * Math.sin(t * 0.5 + 1);
  } };
}
