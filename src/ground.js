// The base layer, drawn in one shader under everything: the ground's flat colour and film grain, nothing else.
// (Strength: enough to be seen on the black ground at a glance, well under what the second round had.)
// The grain is made per device pixel in two sizes (fine specks and soft clumps, as silver grain has) and changes
// 24 times a second. It lies under the content: boxes, pictures and the handset stay clean.
import { onLook } from './look.js';

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uT, uF, uDark, uAmt; uniform vec3 uGround;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y); }
void main(){
  vec2 g = gl_FragCoord.xy;
  // film grain is not even: specks a pixel across, grains of two or three, soft clumps; all changing with the frame
  float fine = (hash(g + uF * 17.13) + hash(g * 1.31 + uF * 5.71 + 3.3)) * .5 - .5;
  float mid = vn(g / 1.7 + uF * 31.7) - .5, clump = vn(g / 4.6 + uF * 11.3 + 40.) - .5;
  float n = fine * 1.1 + mid * 1.5 + clump * .9;
  n = sign(n) * pow(abs(n), .82);                                   // a few grains stand well out of the rest, as developed silver does
  vec3 c = uGround + n * uAmt * mix(.72, 1., uDark);
  gl_FragColor = vec4(max(c, 0.), 1.);
}`;

export function ground() {
  const cv = document.createElement('canvas'); cv.id = 'ground'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { cv.remove(); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n), uRes = U('uRes'), uT = U('uT'), uF = U('uF'), uDark = U('uDark'), uGround = U('uGround'), uAmt = U('uAmt');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let col = [0.04, 0.04, 0.04], dark = 1, frame = 0, amt = 0.07;
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  function size() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); gl.viewport(0, 0, cv.width, cv.height); draw(); }
  function draw() { gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uT, performance.now() / 1000); gl.uniform1f(uF, frame); gl.uniform1f(uDark, dark); gl.uniform1f(uAmt, amt); gl.uniform3f(uGround, ...col); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  onLook((L) => { col = hex(L.ground); dark = L.dark ? 1 : 0; amt = { off: 0, fine: 0.045, film: 0.07, heavy: 0.12 }[L.grain] ?? 0.07; draw(); });
  addEventListener('resize', size); size();
  if (!still) setInterval(() => { if (!document.hidden) { frame = (frame + 1) % 997; draw(); } }, 1000 / 24);
}
