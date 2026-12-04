// A sky for the opening, after a frame of an old film: a slate blue-grey, lighter where thin cloud drifts across the top,
// darker toward the corners, and the film's own grain over all of it, changing 24 times a second. Drawn by one shader
// into a canvas that fills the opening; it only runs while the opening is on screen and the sky is the chosen setting.
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float; uniform vec2 uRes; uniform float uT, uF;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += vn(p) * w; p = p * 2.03 + 7.1; w *= .5; } return a; }
void main(){
  vec2 g = gl_FragCoord.xy, uv = g / uRes, c = uv - .5; c.x *= uRes.x / uRes.y;
  vec3 low = vec3(.357, .463, .498), high = vec3(.268, .345, .388), col = mix(low, high, smoothstep(.0, 1., uv.y));       // the sky, lighter toward the horizon
  float cl = fbm(vec2(c.x * 1.5 + uT * .012, uv.y * 3.2 - uT * .004)) * smoothstep(.45, 1.05, uv.y) + fbm(vec2(c.x * .8 - uT * .008, uv.y * 1.4 + 3.)) * .25;
  col = mix(col, vec3(.52, .56, .57), smoothstep(.32, .78, cl) * .55);                                                    // thin cloud, most of it across the top
  col *= 1. - dot(c, c) * .34;                                                                                            // the lens: darker toward the corners
  float n = (h21(g + uF * 17.13) + h21(g * 1.31 + uF * 5.71 + 3.3)) * .5 - .5 + (vn(g / 2.2 + uF * 31.7) - .5) * .9;      // film grain: specks and soft clumps
  gl_FragColor = vec4(col + n * .075, 1.); }`;

export function sky(host) {
  const cv = document.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true'); host.append(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return { set() {} };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(pr, 'uRes'), uT = gl.getUniformLocation(pr, 'uT'), uF = gl.getUniformLocation(pr, 'uF');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let on = false, seen = true, frame = 0;
  const draw = () => { const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uRes, w, h); gl.uniform1f(uT, still ? 0 : performance.now() / 1000); gl.uniform1f(uF, frame); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(host);
  setInterval(() => { if (on && seen && !document.hidden) { if (!still) frame = (frame + 1) % 997; draw(); } }, 1000 / 24);
  return { set(v) { on = v; cv.style.display = v ? 'block' : 'none'; if (v) draw(); } };
}
