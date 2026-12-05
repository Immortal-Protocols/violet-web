// A sky for the opening, after a frame of an old film: a slate blue-grey, lighter where thin cloud drifts across the top,
// darker toward the corners, and the film's own grain over all of it, changing 24 times a second. Drawn by one shader
// into a canvas that fills the opening; it only runs while the opening is on screen and the sky is the chosen setting.
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float; uniform vec2 uRes; uniform float uT, uF, uMode, uPar, uCurve, uFlat, uFlip;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += vn(p) * w; p = p * 2.03 + 7.1; w *= .5; } return a; }
// soft cloud only: low, wide shapes with no hard edge anywhere, as a long lens sees thin cloud far off
float haze(vec2 p){ float a = 0., w = .55; for (int i = 0; i < 4; i++) { a += vn(p) * w; p = mat2(1.5, 1.1, -1.1, 1.5) * p + 4.3; w *= .46; } return a; }
// cloud with a shape to it: the field bent by itself, cut to patches; soft still, but with edges the eye can follow as they pass
float puff(vec2 p, float cover, float soft){ vec2 w = vec2(haze(p * .7 + 1.7), haze(p * .7 + 9.2)); float d = haze(p + (w - .5) * 1.3) + .35 * vn(p * 3.1 + 2.); return smoothstep(cover, cover + soft, d * .78); }
vec3 layer(vec3 col, vec2 p, float cover, float soft, float amt, vec3 lit, vec3 shade){ float d = puff(p, cover, soft), up = puff(p + vec2(-.05, .09), cover, soft); return mix(col, mix(shade, lit, clamp(.55 + (d - up) * 1.5, 0., 1.)), d * amt); }
void main(){
  vec2 g = gl_FragCoord.xy, uv = g / uRes; uv.y -= uPar;   // (the ground goes up a little with the page as it is scrolled, slower than what stands on it)
  vec2 c = uv - .5; c.x *= uRes.x / uRes.y;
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
  // Studio grounds, each made after a picture the owner gave (modes 4 to 11). y runs from 0 at the top to 1 at the foot;
  // w is a slow, wide unevenness that drifts, so the light on them is never quite still.
  if (uMode > 3.5) { float y = 1. - uv.y, x = uv.x, w = haze(vec2(c.x * .55 + uT * .034, uv.y * .55 - uT * .022)) - .5, w2 = haze(vec2(c.x * .9 - uT * .026 + 5., uv.y * .9 + uT * .018 + 3.)) - .5; float calm = step(11.5, uMode) * step(uMode, 15.5); y += w * mix(mix(.15, .05, calm), .03, uCurve) + mix(mix(.018, .012, calm), .006, uCurve) * sin(uT * .21); x += w2 * .15 + .02 * sin(uT * .17 + 1.3);   // the light on them drifts: slowly, but so that it is seen (less on m, o and p)
    y -= uCurve * (1. - uFlat) * (5. - sqrt(25. - min(c.x * c.x, 24.)));   // (a setting of the look) the curve of a globe seen from very near: what lies below is a little lower at the sides
    y = mix(y, .74 + y * .2, uFlat); y = mix(y, 1. - y, uFlip);   // (the whole-page ground) flat: only the foot's tones are left, the dark upper part has gone up and out; flip: the ground the other way up
    if (uMode < 4.5) {          // e: a sheet of blue paper: teal at the left, a grey violet through the middle, light at the upper right and the lower left
      col = mix(vec3(.165, .290, .345), vec3(.265, .370, .455), smoothstep(-.05, .32, x));
      col = mix(col, vec3(.430, .440, .520), smoothstep(.22, .62, x + w * .35));
      col = mix(col, vec3(.605, .635, .695), smoothstep(.62, 1.12, x * .78 + (1. - y) * .52 + w2 * .3));
      col = mix(col, vec3(.480, .640, .730), smoothstep(.70, 1.08, y * .95 + (1. - x) * .42 + w * .3));
      col = mix(col, vec3(.310, .400, .470), smoothstep(.55, 1.0, y * .7 + x * .55) * .7);
      col *= .955 + .09 * vn(g * .012 + 3.) ; col *= .985 + .03 * vn(g * .11);
    } else if (uMode < 5.5) {   // f: a studio in slate teal: dark at the lower left, light at the upper right, a little mist in the light
      float d = x * .62 + (1. - y) * .62 + w * .25; col = mix(vec3(.050, .100, .120), vec3(.330, .420, .455), smoothstep(.05, .62, d)); col = mix(col, vec3(.640, .700, .730), smoothstep(.55, 1.0, d)); col = mix(col, vec3(.950, .960, .970), smoothstep(.95, 1.24, d));
      col += vec3(.06, .065, .07) * smoothstep(.5, .9, haze(vec2(c.x * 1.4 - uT * .02, uv.y * 2.2 + uT * .008) + 9.)) * smoothstep(.45, 1., x) * smoothstep(.95, .35, abs(y - .62) * 2.);
    } else if (uMode < 6.5) {   // g: the same slate from above: dark at the top, light at the foot, lighter in the middle than at the sides
      col = mix(vec3(.100, .160, .190), vec3(.250, .340, .385), smoothstep(.0, .42, y)); col = mix(col, vec3(.520, .605, .640), smoothstep(.35, .80, y)); col = mix(col, vec3(.620, .690, .720), smoothstep(.75, 1.05, y));
      col *= 1. + .16 * smoothstep(.7, .0, abs(c.x)) * smoothstep(.0, .5, y) * smoothstep(1.1, .5, y);
    } else if (uMode < 7.5) {   // h: night over a pale floor: black for the upper third, then a blue slate, then almost white
      col = mix(vec3(.0, .0, .004), vec3(.085, .100, .135), smoothstep(.30, .50, y)); col = mix(col, vec3(.300, .330, .395), smoothstep(.45, .66, y)); col = mix(col, vec3(.565, .590, .650), smoothstep(.62, .80, y)); col = mix(col, vec3(.825, .840, .860), smoothstep(.78, 1.02, y));
    } else if (uMode < 8.5) {   // i: a clear sky: blue above, pale at the foot
      col = mix(vec3(.460, .630, .790), vec3(.720, .790, .870), pow(clamp(y, 0., 1.), .8));
    } else if (uMode < 9.5) {   // j: black above a pale green-grey floor that glows up from the middle
      float e = y - .30 - .10 * c.x * c.x + w * .03; col = mix(vec3(.0), vec3(.215, .300, .300), smoothstep(.02, .22, e)); col = mix(col, vec3(.600, .690, .680), smoothstep(.16, .42, e)); col = mix(col, vec3(.790, .840, .830), smoothstep(.38, .66, e));
    } else if (uMode < 10.5) {  // k: grey above, a pale water blue below
      col = mix(vec3(.465, .475, .475), vec3(.560, .600, .610), smoothstep(.0, .45, y)); col = mix(col, vec3(.640, .720, .745), smoothstep(.30, .58, y)); col = mix(col, vec3(.730, .820, .840), smoothstep(.50, .90, y));
    } else if (uMode < 11.5) {  // l: almost black, a little lighter and warmer toward the foot
      col = mix(vec3(.030, .030, .038), vec3(.060, .060, .068), smoothstep(.2, .6, y)); col = mix(col, vec3(.140, .138, .150), smoothstep(.55, 1.05, y));
    } else if (uMode < 12.5) {  // m: a deep blue night over a white floor, a band of light where they meet (measured from the owner's picture: the change is short, a little higher at the right)
      float e = y - .16 + w * .012; col = mix(vec3(.012, .030, .045), vec3(.130, .250, .325), pow(smoothstep(.0, .56, e), 1.2)); col = mix(col, vec3(.300, .455, .560), smoothstep(.48, .74, e));
      col = mix(col, vec3(.640, .770, .850), smoothstep(.70, .92, e));
    } else if (uMode < 13.5) {  // (n was the edge of a planet from orbit: taken out, the owner: "it looks like a toothbrush advertising")
      col = vec3(.02, .03, .04);
    } else if (uMode < 14.5) {  // o: a teal dusk without a pale floor: black, a deep teal, a little lighter at the foot
      col = mix(vec3(.0), vec3(.050, .110, .115), smoothstep(.05, .45, y)); col = mix(col, vec3(.130, .240, .240), smoothstep(.40, .80, y)); col = mix(col, vec3(.260, .400, .390), smoothstep(.75, 1.10, y));
    } else if (uMode < 15.5) {  // p: embers: black, a deep oxide, a warm light low at the foot
      col = mix(vec3(.012, .008, .008), vec3(.120, .030, .025), smoothstep(.15, .60, y)); col = mix(col, vec3(.420, .110, .070), smoothstep(.55, .90, y)); col = mix(col, vec3(.850, .420, .280), smoothstep(.86, 1.08, y));
    } else if (uMode < 16.5) {  // q: j with its foot a little darker (the version of round 50)
      float e = y - .30 - .10 * c.x * c.x + w * .03; col = mix(vec3(.0), vec3(.215, .300, .300), smoothstep(.02, .22, e)); col = mix(col, vec3(.520, .612, .604), smoothstep(.16, .42, e)); col = mix(col, vec3(.660, .726, .716), smoothstep(.38, .70, e));
    } else {                    // r: j less green and a little more grey
      float e = y - .30 - .10 * c.x * c.x + w * .03; col = mix(vec3(.0), vec3(.240, .268, .278), smoothstep(.02, .22, e)); col = mix(col, vec3(.610, .648, .656), smoothstep(.16, .42, e)); col = mix(col, vec3(.795, .818, .826), smoothstep(.38, .66, e));
    }
    col *= 1. + w2 * .09 + w * .05;
  } else
  col *= 1. - dot(c, c) * .42;                                                                                            // the lens: darker toward the corners
  col *= 1. + (h21(vec2(uF, 3.7)) - .5) * .012;                                                                            // the lamp is never quite steady
  gl_FragColor = vec4(col + (h21(g + uF * 17.13) - .5) * .01, 1.); }`;

export function sky(host) {
  const cv = document.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true'); host.append(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return { el: cv, mode() {}, set() {}, move() {}, scroll() {}, curve() {}, after() {} };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(pr, 'uRes'), uT = gl.getUniformLocation(pr, 'uT'), uF = gl.getUniformLocation(pr, 'uF'), uMode = gl.getUniformLocation(pr, 'uMode'), uPar = gl.getUniformLocation(pr, 'uPar'), uCurve = gl.getUniformLocation(pr, 'uCurve'), uFlat = gl.getUniformLocation(pr, 'uFlat'), uFlip = gl.getUniformLocation(pr, 'uFlip'); let mode = 0, par = 0, parTo = 0, curve = 0, flat = 0, flatTo = 0, flip = 0, flipTo = 0, last = performance.now();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let on = false, seen = true, frame = 0, t0 = performance.now(), moving = true;
  const draw = () => { const w = Math.round(cv.clientWidth), h = Math.round(cv.clientHeight); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uRes, w, h); gl.uniform1f(uT, still || !moving ? 30 : (performance.now() - t0) / 1000); gl.uniform1f(uF, frame); { const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; if (still || !moving) { par = parTo; flat = flatTo; flip = flipTo; } else { par += (parTo - par) * (1 - Math.exp(-dt * 9)); flat += (flatTo - flat) * (1 - Math.exp(-dt * 4.2)); flip += (flipTo - flip) * (1 - Math.exp(-dt * 3.4)); } } gl.uniform1f(uPar, still ? 0 : par); gl.uniform1f(uCurve, curve); gl.uniform1f(uFlat, flat); gl.uniform1f(uFlip, flip); gl.uniform1f(uMode, mode); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(host);
  const loop = () => { requestAnimationFrame(loop); if (on && seen && !document.hidden && !still && moving) { frame = (frame + 1) % 997; draw(); } }; requestAnimationFrame(loop);
  // move(v): whether the ground moves at all (off: one still picture)
  // scroll(v): how far the page has been scrolled, in screens: the ground follows by a small part of it (eased), up to a point
  return { el: cv, curve(v) { curve = v ? 1 : 0; if (on && !moving) draw(); }, after(f, p) { flatTo = Math.max(0, Math.min(1, f || 0)); flipTo = Math.max(0, Math.min(1, p || 0)); if (on && !moving && (Math.abs(flatTo - flat) > 0.002 || Math.abs(flipTo - flip) > 0.002)) draw(); }, scroll(v) { const to = Math.min(3.2, Math.max(0, v)) * 0.05; if (Math.abs(to - parTo) > 0.0004) { parTo = to; if (on && !moving) draw(); } }, move(v) { moving = !!v; if (on) draw(); }, mode(m) { mode = m; if (on && !moving) draw(); }, set(v) { on = v; cv.style.display = v ? 'block' : 'none'; if (v) { t0 = performance.now(); draw(); } } };
}
