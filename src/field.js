// Grounds with a surface for /one/ (rounds 84 and 85). The owner: "we need to add texture to the background … a matte feeling, like
// products have … realistic film grain". One shader, four grounds, each in a tone (dark, graphite, navy, a light technical blue, or the
// look's own ground colour), with film grain that changes 24 times a second:
//   matte   a matte sheet (after his picture of one): soft mottling, a fine tooth that stands still, one broad light that falls off
//   flow    the same sheet with light drifting over it slowly, as through moving leaves or water
//   mosaic  the sheet in coarse squares whose values flow together, one field, slowly (round 85: the squares that changed one by one,
//           each on its own, "the movement is just not interesting"; so did the ruled room, both are gone)
//   beam    the sheet with a soft band of light passing across it now and then
// The light on the ground is where the page says (so it can go with the light on the handset).
import { still } from './kit.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uL; uniform float uT, uF, uMode, uGrain, uLight, uPx; uniform vec3 uBase, uInk;
out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
// the matte sheet: mottled like brushed cloth, lit by one broad lamp (and by more: extra, 0…1)
vec3 matte(vec2 p, vec2 g, float extra, vec2 drift){
  vec2 lp = (uL - .5) * vec2(uRes.x / uRes.y, 1.); float d = distance(p, lp), pool = clamp(exp(-d * d * 1.5) + extra, 0., 1.4), mott = fbm(p * 2.1 + 3. + drift) - .5, fine = fbm(p * 13. + 40.) - .5, tooth = hash(floor(g / uPx)) - .5;
  float lum = mix(mix(.7, 1.3, pool), mix(.86, 1.07, pool), uLight);
  vec3 c = uBase * lum + uInk * pool * .085 * (1. - uLight); c += uInk * ((mott * .11 + fine * .04) * (.3 + pool) + tooth * .024) * mix(1., .5, uLight); return c; }
void main(){
  vec2 g = gl_FragCoord.xy, p = (g - .5 * uRes) / uRes.y; vec3 c;
  if (uMode < .5) c = matte(p, g, 0., vec2(0.));
  else if (uMode < 1.5) { float a = fbm(p * 1.05 + vec2(-uT * .045, uT * .02) + 9.), b = fbm(p * 1.9 + vec2(uT * .03, -uT * .038) + 4.); c = matte(p, g, smoothstep(.42, .78, a) * .55 * (.5 + b), vec2(uT * .02, uT * .012)); }
  else if (uMode < 2.5) { float cell = uPx * 30.; vec2 q = (floor(g / cell) + .5) * cell, pp = (q - .5 * uRes) / uRes.y; float v = fbm(pp * 1.5 + vec2(uT * .05, -uT * .032)), w = fbm(pp * 3.1 - vec2(uT * .03, uT * .041) + 7.);
    v = floor((v * .7 + w * .3) * 9.) / 9.; c = matte(pp, g, (v - .45) * .9, vec2(0.)); }
  else { vec2 dir = normalize(vec2(1., .38)); float ph = fract(uT * .028), d = dot(p, dir) - mix(-1.7, 1.7, ph), beam = exp(-d * d * 5.5) * smoothstep(0., .12, ph) * smoothstep(1., .88, ph); c = matte(p, g, beam * .75, vec2(0.)); }
  // film grain: fine specks and soft clumps, new 24 times a second; stronger in the dark
  float fine = (hash(g + uF * 17.13) + hash(g * 1.31 + uF * 5.71 + 3.3)) * .5 - .5, mid = vn(g / (1.7 * uPx) + uF * 31.7) - .5, clump = vn(g / (4.6 * uPx) + uF * 11.3 + 40.) - .5;
  float lum = dot(c, vec3(.3, .59, .11)); c += (fine * 1.2 + mid * .6 + clump * .16) * uGrain * mix(1., .55, smoothstep(.2, .8, lum));
  o = vec4(max(c, 0.), 1.);
}`;

export const TONES = {
  dark: { base: '#0b0b0c', ink: '#eef0f1', light: 0 }, graphite: { base: '#1c1d1f', ink: '#eef0f1', light: 0 }, navy: { base: '#081421', ink: '#d9e8f6', light: 0 },
  blue: { base: '#c6dde5', ink: '#ffffff', light: 1 },   // the light "technical blue": the page's ink is dark on it
};
export const FIELDS = ['matte', 'flow', 'mosaic', 'beam'];
const GRAIN = { off: 0, fine: 0.045, soft: 0.064, film: 0.085, heavy: 0.15 };   // (soft, round 87: between fine and film)

export function field() {
  const cv = document.createElement('canvas'); cv.id = 'field'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true; document.body.prepend(cv);
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return { set() {}, frame() {}, ok: false };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['uRes', 'uL', 'uT', 'uF', 'uMode', 'uGrain', 'uLight', 'uPx', 'uBase', 'uInk'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  let on = false, mode = 0, tone = TONES.dark, grain = GRAIN.film, d = 1, last = -1, sized = '';
  const size = () => { d = Math.min(devicePixelRatio || 1, 1.5); const w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), k = `${w}x${h}`; if (k !== sized) { sized = k; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); last = -1; } };
  return { ok: true,
    // which ground, in which tone ({ base, ink, light }), how much grain
    set(o) { if (o.on !== undefined) { on = o.on; cv.hidden = !on; } if (o.mode) mode = Math.max(0, FIELDS.indexOf(o.mode)); if (o.tone) tone = o.tone; if (o.grain) grain = GRAIN[o.grain] ?? GRAIN.film; last = -1; },
    // every frame: time and where the light is (0…1 across and up the window); drawn anew 24 times a second
    frame(time, lx, ly) { if (!on) return; size(); const f = still ? 0 : Math.floor(time * 24); if (f === last) return; last = f;
      gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uL, lx, ly); gl.uniform1f(U.uT, still ? 0 : time); gl.uniform1f(U.uF, f % 997); gl.uniform1f(U.uMode, mode); gl.uniform1f(U.uGrain, grain); gl.uniform1f(U.uLight, tone.light); gl.uniform1f(U.uPx, d);
      gl.uniform3f(U.uBase, ...rgb(tone.base)); gl.uniform3f(U.uInk, ...rgb(tone.ink)); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
