// A sky for the opening, after a frame of an old film: a slate blue-grey, lighter where thin cloud drifts across the top,
// darker toward the corners, and the film's own grain over all of it, changing 24 times a second. Drawn by one shader
// into a canvas that fills the opening; it only runs while the opening is on screen and the sky is the chosen setting.
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float; uniform vec2 uRes; uniform float uT, uF;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += vn(p) * w; p = p * 2.03 + 7.1; w *= .5; } return a; }
float fb6(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 6; i++) { a += vn(p) * w; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; w *= .5; } return a; }
// how much cloud stands at a place: billows made by bending the field with itself, thinned to patches
float cloud(vec2 p, float cover){ vec2 w = vec2(fbm(p * .6 + 1.7), fbm(p * .6 + 9.2)); float d = fb6(p + (w - .5) * 1.6); return smoothstep(cover, cover + .34, d); }
void main(){
  vec2 g = gl_FragCoord.xy, uv = g / uRes, c = uv - .5; c.x *= uRes.x / uRes.y;
  // the camera tilts up after the thing thrown: fast at first, and it never quite stops; the near cloud passes faster than the far
  float pan = uT * .034 + 1.5 * (1. - exp(-uT * .8));
  vec3 col = mix(vec3(.47, .58, .64), vec3(.20, .30, .40), smoothstep(-.1, 1.05, uv.y));                                  // the sky: pale and hazy low down, deeper overhead
  vec2 sun = normalize(vec2(-.5, .86));                                                                                    // the light comes from the upper left
  vec2 pf = vec2(c.x * 1.5 + uT * .004, (uv.y + pan * .55) * 1.9); float far = cloud(pf, .52), farL = cloud(pf + sun * .09, .52);
  col = mix(col, mix(vec3(.50, .58, .63), vec3(.80, .83, .84), clamp(.55 + (far - farL) * 1.6, 0., 1.)), far * .62);       // high thin cloud, far off
  vec2 pn = vec2(c.x * .85 - uT * .009 + 4.7, (uv.y + pan) * 1.05 + 9.); float near = cloud(pn, .5), nearL = cloud(pn + sun * .12, .5);
  float lit = clamp(.5 + (near - nearL) * 1.9, 0., 1.);
  col = mix(col, mix(vec3(.36, .43, .49), vec3(.93, .93, .91), lit), near * .86);                                          // near cloud: white where the light strikes it, slate in its own shade
  col = mix(col, vec3(.60, .68, .72), (1. - uv.y) * .16);                                                                  // air between: paler toward the foot
  col *= 1. - dot(c, c) * .22;                                                                                            // the lens: darker toward the corners
  float lum = dot(col, vec3(.3, .59, .11)), n = (h21(g + uF * 17.13) + h21(g * .7 + uF * 5.71 + 3.3) - 1.) * .5 + (vn(g / 1.7 + uF * 31.7) - .5) * .6;   // film grain: fine specks and soft clumps, strongest in the middle tones
  gl_FragColor = vec4(col + n * .036 * (1. - abs(lum - .5) * .9), 1.); }`;

export function sky(host) {
  const cv = document.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true'); host.append(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return { set() {} };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(pr, 'uRes'), uT = gl.getUniformLocation(pr, 'uT'), uF = gl.getUniformLocation(pr, 'uF');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let on = false, seen = true, frame = 0, t0 = performance.now();
  const draw = () => { const w = Math.round(cv.clientWidth), h = Math.round(cv.clientHeight); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uRes, w, h); gl.uniform1f(uT, still ? 30 : (performance.now() - t0) / 1000); gl.uniform1f(uF, frame); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(host);
  const loop = () => { requestAnimationFrame(loop); if (on && seen && !document.hidden && !still) { frame = (frame + 1) % 997; draw(); } }; requestAnimationFrame(loop);
  return { set(v) { on = v; cv.style.display = v ? 'block' : 'none'; if (v) { t0 = performance.now(); draw(); } } };
}
