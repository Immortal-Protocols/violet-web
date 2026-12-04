// A sky for the opening, after a frame of an old film: a slate blue-grey, lighter where thin cloud drifts across the top,
// darker toward the corners, and the film's own grain over all of it, changing 24 times a second. Drawn by one shader
// into a canvas that fills the opening; it only runs while the opening is on screen and the sky is the chosen setting.
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float; uniform vec2 uRes; uniform float uT, uF, uMode;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += vn(p) * w; p = p * 2.03 + 7.1; w *= .5; } return a; }
// soft cloud only: low, wide shapes with no hard edge anywhere, as a long lens sees thin cloud far off
float haze(vec2 p){ float a = 0., w = .55; for (int i = 0; i < 4; i++) { a += vn(p) * w; p = mat2(1.5, 1.1, -1.1, 1.5) * p + 4.3; w *= .46; } return a; }
// cloud with a shape to it: the field bent by itself, cut to patches; soft still, but with edges the eye can follow as they pass
float puff(vec2 p, float cover, float soft){ vec2 w = vec2(haze(p * .7 + 1.7), haze(p * .7 + 9.2)); float d = haze(p + (w - .5) * 1.3) + .35 * vn(p * 3.1 + 2.); return smoothstep(cover, cover + soft, d * .78); }
vec3 layer(vec3 col, vec2 p, float cover, float soft, float amt, vec3 lit, vec3 shade){ float d = puff(p, cover, soft), up = puff(p + vec2(-.05, .09), cover, soft); return mix(col, mix(shade, lit, clamp(.55 + (d - up) * 1.5, 0., 1.)), d * amt); }
void main(){
  vec2 g = gl_FragCoord.xy, uv = g / uRes, c = uv - .5; c.x *= uRes.x / uRes.y;
  // how the camera goes up after the thing thrown: a and b fast at first, then a drift; c a long sweep that carries the picture (the handset is held in frame); d a steady climb that does not end
  float pan = uMode < 1.5 ? uT * .03 + 1.4 * (1. - exp(-uT * .8)) : uMode < 2.5 ? uT * .05 + 3.4 * (1. - exp(-uT * .5)) : uT * .13 + 1.2 * (1. - exp(-uT * .8));
  // the colours of the frame it is made after: a slate blue, a little lighter in the upper middle, darker to the corners
  vec3 col = mix(vec3(.300, .392, .440), vec3(.268, .345, .392), smoothstep(0., 1., uv.y));
  col += vec3(.085, .088, .086) * exp(-dot(c - vec2(0., .12), c - vec2(0., .12)) * 2.4);
  if (uMode < .5) {
    vec2 p = vec2(c.x * .9 + uT * .005, (uv.y + pan) * 1.15);
    float far = smoothstep(.34, .80, haze(p)), near = smoothstep(.46, .88, haze(p * .55 + vec2(7.3 - uT * .004, pan * .35 + 2.1)));
    col = mix(col, vec3(.500, .550, .574), far * .78);                                                                     // thin cloud, hardly lighter than the sky
    col = mix(col, vec3(.610, .645, .655), near * .66);                                                                    // a thicker patch now and then
  } else {
    // three depths of cloud: the far one hardly moves, the near one goes by fast and soft; it is their passing that says the camera climbs
    col = layer(col, vec2(c.x * 1.7 + uT * .003, (uv.y + pan * .35) * 2.3) + 3., .53, .20, .42, vec3(.58, .63, .655), vec3(.43, .51, .555));
    col = layer(col, vec2(c.x * 1.05 - uT * .006, (uv.y + pan * .7) * 1.4) + 11., .55, .20, .70, vec3(.74, .77, .775), vec3(.45, .525, .57));
    if (uMode > 1.5) col = layer(col, vec2(c.x * .55 + uT * .01, (uv.y + pan * 1.5) * .7) + 23., .60, .30, .50, vec3(.78, .80, .80), vec3(.50, .565, .60));
  }
  col *= 1. - dot(c, c) * .42;                                                                                            // the lens: darker toward the corners
  col *= 1. + (h21(vec2(uF, 3.7)) - .5) * .012;                                                                            // the lamp is never quite steady
  gl_FragColor = vec4(col + (h21(g + uF * 17.13) - .5) * .01, 1.); }`;

export function sky(host) {
  const cv = document.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true'); host.append(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return { el: cv, mode() {}, set() {} };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(pr, 'uRes'), uT = gl.getUniformLocation(pr, 'uT'), uF = gl.getUniformLocation(pr, 'uF'), uMode = gl.getUniformLocation(pr, 'uMode'); let mode = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let on = false, seen = true, frame = 0, t0 = performance.now();
  const draw = () => { const w = Math.round(cv.clientWidth), h = Math.round(cv.clientHeight); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uRes, w, h); gl.uniform1f(uT, still ? 30 : (performance.now() - t0) / 1000); gl.uniform1f(uF, frame); gl.uniform1f(uMode, mode); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(host);
  const loop = () => { requestAnimationFrame(loop); if (on && seen && !document.hidden && !still) { frame = (frame + 1) % 997; draw(); } }; requestAnimationFrame(loop);
  return { el: cv, mode(m) { mode = m; }, set(v) { on = v; cv.style.display = v ? 'block' : 'none'; if (v) { t0 = performance.now(); draw(); } } };
}
