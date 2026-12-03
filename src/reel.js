// Stills that follow one another through the scanner's picture: a band travels across, and under it the still is
// seen as the scanner would show it (tones turned over, edges drawn bright) while it changes into the next.
const VS = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const FS = `precision mediump float; varying vec2 vUv; uniform sampler2D tA, tB; uniform vec2 uSA, uSB, uPx; uniform float uP; uniform vec3 uHot;
vec3 at(vec2 uv, float k){ return mix(texture2D(tA, (uv - .5) * uSA + .5).rgb, texture2D(tB, (uv - .5) * uSB + .5).rgb, k); }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
void main(){ float edge = uP * 1.36 - .18, k = smoothstep(0., 1., clamp((edge - vUv.x) / .22, 0., 1.)), live = step(.001, uP) * step(uP, .999);
  vec3 img = at(vUv, k); float band = sin(k * 3.14159) * live;
  float l = lum(img), e = abs(lum(at(vUv + vec2(uPx.x, 0.), k)) - lum(at(vUv - vec2(uPx.x, 0.), k))) + abs(lum(at(vUv + vec2(0., uPx.y), k)) - lum(at(vUv - vec2(0., uPx.y), k)));
  vec3 xr = vec3(.86, .9, .94) * (1. - l) * .85 + vec3(e * 3.2); xr = mix(xr, uHot, clamp(e * 5. - .5, 0., 1.) * .8);
  vec3 c = mix(img, xr, band * .94) + uHot * smoothstep(.006, 0., abs(vUv.x - edge)) * live;
  gl_FragColor = vec4(c, 1.); }`;

export function reel(root, names, onLook) {
  const cv = root.querySelector('canvas'), gl = cv.getContext('webgl', { antialias: false }), list = root.querySelector('.reel-names'); if (!gl) return;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n); gl.uniform1i(U('tA'), 0); gl.uniform1i(U('tB'), 1);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let hot = [1, 0.38, 0];
  const items = names.map((name) => { const tex = gl.createTexture(), it = { name, tex, ar: 1, ok: false }, im = new Image(); im.onload = () => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); it.ar = im.width / im.height; it.ok = true; dirty = true; }; im.src = `/film/${name}.jpg`; return it; });
  let a = 0, b = 0, p = 0, t0 = 0, seen = false, dirty = true, last = performance.now(), hold = 0;
  names.forEach((n, i) => { const li = document.createElement('li'), bt = document.createElement('button'); bt.type = 'button'; bt.textContent = n; bt.setAttribute('aria-pressed', i === 0); bt.addEventListener('click', () => go(i)); li.append(bt); list.append(li); });
  function go(i) { if (i === b && p === 0) return; if (p > 0) a = b; b = i; p = 0.001; t0 = performance.now(); hold = 0; [...list.querySelectorAll('button')].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); }
  const cover = (it, ca) => (it.ar > ca ? [ca / it.ar, 1] : [1, it.ar / ca]);
  function draw() { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
    const A = items[a], B = items[b]; if (!A.ok || !B.ok) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.tex);
    gl.uniform2f(U('uSA'), ...cover(A, w / h)); gl.uniform2f(U('uSB'), ...cover(B, w / h)); gl.uniform2f(U('uPx'), 1.5 / w, 1.5 / h); gl.uniform1f(U('uP'), p); gl.uniform3f(U('uHot'), ...hot); gl.drawArrays(gl.TRIANGLES, 0, 3); dirty = false; }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(root); new ResizeObserver(() => { dirty = true; }).observe(cv);
  onLook((L) => { const n = parseInt(L.accent.slice(1), 16); hot = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; dirty = true; });
  (function tick(now) { requestAnimationFrame(tick); const dt = (now - last) / 1000; last = now; if (!seen) return;
    if (p > 0) { const u = Math.min(1, (now - t0) / (still ? 1 : 1700)); p = 1 - Math.pow(1 - u, 2.2); if (u >= 1) { a = b; p = 0; } dirty = true; } else { hold += dt; if (hold > 4.2 && !still) go((b + 1) % items.length); }
    if (dirty) draw(); })(performance.now());
}
