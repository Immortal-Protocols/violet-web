// Grounds with a surface (round 84; the way "box" of /one/). The owner: "we need to add texture to the background … a matte feeling, like
// products have … realistic film grain … a 3D background where we have some real depth to it … a textured dark background with these
// different squares over it at some parts, a blocky background that also animates". One shader, three grounds:
//   matte   a matte sheet (after his picture of one): soft mottling, a fine tooth that stands still, one broad light that falls off
//   room    a room of ruled walls seen from inside (after his picture of the screen with the floating pages): depth, fog, the rules
//           going by as the page is read
//   blocks  the matte sheet with squares on it at its edges, each changing now and then, a few in the accent
// each in a tone (dark, graphite, navy, or the light "technical blue" of his picture), with film grain that changes 24 times a second.
// The light on the ground is where the page says (so it can go with the light on the handset).
import { still } from './kit.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uL; uniform float uT, uF, uMode, uGrain, uPos, uLight, uPx; uniform vec3 uBase, uInk, uAcc;
out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
// the matte sheet: mottled like brushed cloth, lit by one broad lamp
vec3 matte(vec2 p, vec2 g){
  vec2 lp = (uL - .5) * vec2(uRes.x / uRes.y, 1.); float d = distance(p, lp), pool = exp(-d * d * 1.5), mott = fbm(p * 2.1 + 3.) - .5, fine = fbm(p * 13. + 40.) - .5, tooth = hash(floor(g / uPx)) - .5;
  float lum = mix(mix(.7, 1.3, pool), mix(.86, 1.07, pool), uLight);
  vec3 c = uBase * lum + uInk * pool * .085 * (1. - uLight); c += uInk * ((mott * .11 + fine * .04) * (.3 + pool) + tooth * .024) * mix(1., .5, uLight); return c; }
void main(){
  vec2 g = gl_FragCoord.xy, p = (g - .5 * uRes) / uRes.y; vec3 c;
  if (uMode < .5) c = matte(p, g);
  else if (uMode < 1.5) {
    // the room: a box seen from inside; the eye turns a little with the page, the rules of floor, walls and ceiling go by
    float yaw = .11 * sin(uPos * .9), pit = .05 * cos(uPos * .7 + 1.); vec3 rd = normalize(vec3(p.x, p.y, -1.25));
    rd.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * rd.xz; rd.yz = mat2(cos(pit), -sin(pit), sin(pit), cos(pit)) * rd.yz;
    vec3 h = vec3(2.6, 1.45, 10.), ro = vec3(0., -.1, 0.); float tx = (sign(rd.x) * h.x - ro.x) / rd.x, ty = (sign(rd.y) * h.y - ro.y) / rd.y, tz = (-h.z - ro.z) / rd.z, t = min(tx, min(ty, tz));
    vec3 q = ro + rd * t; vec2 uv; float shade;
    if (t == tz) { uv = q.xy; shade = .8; } else if (t == tx) { uv = vec2(q.z - uPos * .9, q.y); shade = .9; } else { uv = vec2(q.x, q.z - uPos * .9); shade = q.y < 0. ? 1.06 : .86; }
    uv *= 1.6; vec2 w = fwidth(uv), a = abs(fract(uv - .5) - .5) / max(w, vec2(1e-4)); float line = 1. - min(min(a.x, a.y), 1.), fog = exp(-t * .17);
    vec2 lp = (uL - .5) * vec2(uRes.x / uRes.y, 1.); float pool = exp(-dot(p - lp, p - lp) * 1.1);
    c = (uBase * shade * mix(mix(.6, 1.3, pool), mix(.9, 1.05, pool), uLight) + uInk * pool * .06 * (1. - uLight)) * mix(mix(.45, 1., fog), mix(.86, 1., fog), uLight);
    c = mix(c, uInk, line * fog * mix(.5, .7, uLight)); c += uInk * (fbm(p * 9.) - .5) * .02;
  } else {
    // blocks: squares in two sizes at the window's edges; each takes a new value now and then, a few are in the accent
    c = matte(p, g); float edge = smoothstep(.22, .78, length(p * vec2(.62, 1.05)));
    for (int k = 0; k < 2; k++) { float cell = uPx * (k == 0 ? 88. : 44.); vec2 id = floor(g / cell) + float(k) * 91.; float here = step(.5 - edge * .32, vn(id * .21 + 5.)) * step(hash(id + 2.) , .55);
      float turn = floor(uT * .42 + hash(id + 7.) * 9.), v = hash(id + turn * 13.1), nxt = hash(id + (turn + 1.) * 13.1), ph = fract(uT * .42 + hash(id + 7.) * 9.); v = mix(v, nxt, smoothstep(.82, 1., ph)); v = v * v * edge * here;
      vec3 tint = hash(id + 4.) > .9 ? uAcc : mix(uInk, hash(id + 9.) > .45 ? uBase * .62 : vec3(1.), uLight); c = mix(c, tint, v * (k == 0 ? .16 : .22) * mix(1., 1.7, uLight)); }   // (on the light tone: darker and white squares)
  }
  // film grain: fine specks and soft clumps, new 24 times a second; stronger in the dark
  float fine = (hash(g + uF * 17.13) + hash(g * 1.31 + uF * 5.71 + 3.3)) * .5 - .5, mid = vn(g / (1.7 * uPx) + uF * 31.7) - .5, clump = vn(g / (4.6 * uPx) + uF * 11.3 + 40.) - .5;
  float lum = dot(c, vec3(.3, .59, .11)); c += (fine * 1.2 + mid * .6 + clump * .16) * uGrain * mix(1., .55, smoothstep(.2, .8, lum));
  o = vec4(max(c, 0.), 1.);
}`;

export const TONES = {
  dark: { base: '#0b0b0c', ink: '#eef0f1', light: 0 }, graphite: { base: '#1c1d1f', ink: '#eef0f1', light: 0 }, navy: { base: '#081421', ink: '#d9e8f6', light: 0 },
  blue: { base: '#c6dde5', ink: '#ffffff', light: 1 },   // the light "technical blue": the page's ink is dark on it
};
const GRAIN = { off: 0, fine: 0.045, film: 0.085, heavy: 0.15 };

export function field() {
  const cv = document.createElement('canvas'); cv.id = 'field'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true; document.body.prepend(cv);
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return { set() {}, frame() {}, ok: false };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['uRes', 'uL', 'uT', 'uF', 'uMode', 'uGrain', 'uPos', 'uLight', 'uPx', 'uBase', 'uInk', 'uAcc'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  let on = false, mode = 0, tone = TONES.dark, grain = GRAIN.film, acc = [0.72, 0.16, 0.12], L = [0.3, 0.7], pos = 0, d = 1, frame = 0, last = -1, sized = '';
  const size = () => { d = Math.min(devicePixelRatio || 1, 1.5); const w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), k = `${w}x${h}`; if (k !== sized) { sized = k; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } };
  return { ok: true,
    // which ground, in which tone, how much grain; the accent for the blocks
    set(o) { if (o.on !== undefined) { on = o.on; cv.hidden = !on; } if (o.mode) mode = { matte: 0, room: 1, blocks: 2 }[o.mode] ?? 0; if (o.tone) tone = TONES[o.tone] || TONES.dark; if (o.grain) grain = GRAIN[o.grain] ?? GRAIN.film; if (o.accent) acc = rgb(o.accent); },
    // every frame: time, the page's place, where the light is (0…1 across and up the window)
    frame(time, p, lx, ly) { if (!on) return; size(); pos = p; L = [lx, ly]; const f = still ? 0 : Math.floor(time * 24); if (f === last && mode === 0) { /* a still sheet is drawn anew only with the grain */ return; } last = f; frame = f % 997;
      gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uL, L[0], L[1]); gl.uniform1f(U.uT, still ? 0 : time); gl.uniform1f(U.uF, frame); gl.uniform1f(U.uMode, mode); gl.uniform1f(U.uGrain, grain); gl.uniform1f(U.uPos, pos); gl.uniform1f(U.uLight, tone.light); gl.uniform1f(U.uPx, d);
      gl.uniform3f(U.uBase, ...rgb(tone.base)); gl.uniform3f(U.uInk, ...rgb(tone.ink)); gl.uniform3f(U.uAcc, ...acc); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
