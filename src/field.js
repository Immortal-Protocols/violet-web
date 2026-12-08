// Grounds with a surface for /one/ (rounds 84 to 91). The owner: "we need to add texture to the background … a matte feeling, like
// products have … realistic film grain". One canvas, one WebGL context, and on it:
//   matte   a matte sheet (after his picture of one): soft mottling, a fine tooth that stands still, one broad light that falls off
//   flow    the same sheet with light drifting over it slowly, as through moving leaves or water
//   mosaic  the sheet in coarse squares whose values flow together, one field, slowly
//   beam    the sheet with a soft band of light passing across it now and then
// each in a tone (a colour), with film grain that changes 24 times a second.
// Round 91:
//   a picture or a film in place of the tone's colour (set({ tex })): it covers the window, out of focus by as much as is asked (blur),
//   darkened by as much as is asked (dim), and takes the same four surfaces: so a picture in flowing light, or in a mosaic of its own colours
//   react   a pattern that grows by itself (reaction and diffusion after Gray and Scott: two substances, one feeding on the other), shown as
//           on an e-ink screen: two greys, grain, and a ghost of what stood there a moment ago. After the owner's recording of 6 Dec (an
//           e-ink panel on which such a pattern is steered with the knobs of a mixer). Here the knobs are numbers: feed, kill, size; and
//           four places in that space that give mazes, spots, worms and waves. Now and then a few new spots are set, so it never dies out.
// The light on the ground is where the page says (so it can go with the light on the handset).
import { still } from './kit.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const NOISE = `float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
// film grain: fine specks and soft clumps, new 24 times a second; stronger in the dark
vec3 grain(vec3 c, vec2 g, float f, float amt, float px){ float fine = (hash(g + f * 17.13) + hash(g * 1.31 + f * 5.71 + 3.3)) * .5 - .5, mid = vn(g / (1.7 * px) + f * 31.7) - .5, clump = vn(g / (4.6 * px) + f * 11.3 + 40.) - .5;
  float lum = dot(c, vec3(.3, .59, .11)); return c + (fine * 1.2 + mid * .6 + clump * .16) * amt * mix(1., .55, smoothstep(.2, .8, lum)); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uL, uTexSize; uniform float uT, uF, uMode, uGrain, uLight, uPx, uHasTex, uBlur, uDim, uPlain, uMs, uMa, uMv, uMott, uGa, uGd; uniform vec3 uBase, uInk; uniform sampler2D uTex;
out vec4 o;
${NOISE}
// the ground's own colour at a place of the window: the tone, or the picture there (covering the window, out of focus, darkened)
vec3 baseAt(vec2 g){ if (uHasTex < .5) return uBase; float s = max(uRes.x / uTexSize.x, uRes.y / uTexSize.y); vec2 uv = (g - .5 * uRes) / (uTexSize * s) + .5; return textureLod(uTex, uv, uBlur).rgb * (1. - uDim); }
// the matte sheet: mottled like brushed cloth, lit by one broad lamp (and by more: extra, 0…1). On a picture the lamp only lifts and lowers it a little
vec3 matte(vec3 base, vec2 p, vec2 g, float extra, vec2 drift){
  vec2 lp = (uL - .5) * vec2(uRes.x / uRes.y, 1.); float d = distance(p, lp), pool = clamp(exp(-d * d * 1.5) + extra, 0., 1.4), mott = fbm(p * 2.1 + 3. + drift) - .5, fine = fbm(p * 13. + 40.) - .5, tooth = hash(floor(g / uPx)) - .5, tex = uHasTex;
  float lum = mix(mix(mix(.7, 1.3, pool), mix(.86, 1.07, pool), uLight), mix(.82, 1.16, pool), tex); lum = mix(lum, 1. + extra * .5, uPlain * tex);
  vec3 c = base * lum + uInk * pool * .085 * (1. - uLight) * (1. - tex); c += uInk * ((mott * .11 * uMott + fine * .04) * (.3 + pool) + tooth * .024) * mix(1., .5, uLight) * mix(1., .35, tex); return c; }
void main(){
  vec2 g = gl_FragCoord.xy, p = (g - .5 * uRes) / uRes.y; vec3 c;
  if (uMode < .5) c = matte(baseAt(g), p, g, 0., vec2(0.));
  else if (uMode < 1.5) { float a = fbm(p * 1.05 + vec2(-uT * .045, uT * .02) + 9.), b = fbm(p * 1.9 + vec2(uT * .03, -uT * .038) + 4.); c = matte(baseAt(g), p, g, smoothstep(.42, .78, a) * .55 * (.5 + b), vec2(uT * .02, uT * .012)); }
  else if (uMode < 2.5) { float cell = uPx * uMs, tm = uT * uMv; vec2 q = (floor(g / cell) + .5) * cell, pp = (q - .5 * uRes) / uRes.y; float v = fbm(pp * 1.5 + vec2(tm * .05, -tm * .032)), w = fbm(pp * 3.1 - vec2(tm * .03, tm * .041) + 7.);   // (round 142: size, speed and strength from the page)
    v = floor((v * .7 + w * .3) * 9.) / 9.; c = matte(baseAt(q), pp, g, (v - .45) * .9 * uMa, vec2(0.)); }
  else { vec2 dir = normalize(vec2(1., .38)); float ph = fract(uT * .028), d = dot(p, dir) - mix(-1.7, 1.7, ph), beam = exp(-d * d * 5.5) * smoothstep(0., .12, ph) * smoothstep(1., .88, ph); c = matte(baseAt(g), p, g, beam * .75, vec2(0.)); }
  { vec2 dir = vec2(cos(uGa), sin(uGa)); c *= 1. - uGd * (0.5 + 0.5 * clamp(dot(p, dir) * 1.25, -1., 1.)); }   // (round 159) a gradient across the ground: it falls off toward uGa
  o = vec4(max(grain(c, g, uF, uGrain, uPx), 0.), 1.);
}`;
// reaction and diffusion: one step. r: the substance that is fed · g: the one that feeds on it · b: the ghost (what the screen still shows)
const STEP = `#version 300 es
precision highp float;
uniform sampler2D uS; uniform vec2 uSz; uniform float uFeed, uKill, uInit, uSeed, uT; out vec4 o;
${NOISE}
void main(){ vec2 uv = gl_FragCoord.xy / uSz, e = 1. / uSz;
  if (uInit > .5) { float s = step(.986, hash(floor(gl_FragCoord.xy / 5.) + 3.7)); o = vec4(1., s, 0., 1.); return; }
  vec4 c = texture(uS, uv), n = texture(uS, uv + vec2(0., e.y)) + texture(uS, uv - vec2(0., e.y)) + texture(uS, uv + vec2(e.x, 0.)) + texture(uS, uv - vec2(e.x, 0.)), d = texture(uS, uv + e) + texture(uS, uv - e) + texture(uS, uv + vec2(e.x, -e.y)) + texture(uS, uv + vec2(-e.x, e.y));
  vec2 lap = (n.rg * .2 + d.rg * .05) - c.rg; float a = c.r, b = c.g, abb = a * b * b, k = uKill + (uv.y - .5) * .003, f = uFeed + (uv.x - .5) * .004;
  a += lap.x - abb + f * (1. - a); b += lap.y * .5 + abb - (k + f) * b;
  if (uSeed > .5) { vec2 q = floor(gl_FragCoord.xy / 7.); b = max(b, step(.9984, hash(q + floor(uT * 3.) * 7.31))); }
  o = vec4(clamp(a, 0., 1.), clamp(b, 0., 1.), mix(c.b, b, .035), 1.); }`;
const SHOW = `#version 300 es
precision highp float;
uniform sampler2D uS; uniform vec2 uRes, uL; uniform float uF, uGrain, uPx, uLight; uniform vec3 uBase, uInk; out vec4 o;
${NOISE}
void main(){ vec2 g = gl_FragCoord.xy, uv = g / uRes, p = (g - .5 * uRes) / uRes.y, lp = (uL - .5) * vec2(uRes.x / uRes.y, 1.); vec4 s = texture(uS, uv);
  float m = smoothstep(.1, .3, s.g), gh = smoothstep(.06, .3, s.b) * .34, v = max(m, gh), pool = exp(-dot(p - lp, p - lp) * 1.3), tooth = hash(floor(g / uPx)) - .5;
  // two greys of one panel: the ground, and the same ground lifted (or lowered, on a light ground) toward the ink
  vec3 c = mix(uBase, mix(uBase, uInk, mix(.62, .5, uLight)), v) * mix(.82, 1.1, pool) + tooth * .03;
  o = vec4(max(grain(c, g, uF, uGrain * 1.25, uPx), 0.), 1.); }`;

export const TONES = {
  dark: { base: '#0b0b0c', ink: '#eef0f1', light: 0 }, graphite: { base: '#1c1d1f', ink: '#eef0f1', light: 0 }, navy: { base: '#081421', ink: '#d9e8f6', light: 0 },
  slate: { base: '#353d40', ink: '#e4e9e9', light: 0 },   // (round 91) the dark grey-green of the owner's picture of the white cups, and of the e-ink panel
  blue: { base: '#c6dde5', ink: '#ffffff', light: 1 },   // the light "technical blue": the page's ink is dark on it
  ash: { base: '#a9b0ae', ink: '#ffffff', light: 1 },   // (round 91) the light grey of an e-ink page
  bone: { base: '#e7e3d9', ink: '#ffffff', light: 1 },   // (round 91) bright and matte: near paper in tone, without being paper
  // (round 157) from the owner's pictures: the colour measured, the grain (gk) and the blotches (mk) as each picture has them
  night: { base: '#161110', ink: '#eef0f1', light: 0, gk: 1.7, mk: 1.2 }, cobalt: { base: '#354a7a', ink: '#e6ecf7', light: 0, gk: 0.55, mk: 0.7 },
  crimson: { base: '#78150f', ink: '#f6e8e4', light: 0, gk: 0.45, mk: 1.5 }, glacier: { base: '#b3def0', ink: '#ffffff', light: 1, gk: 0.7, mk: 1.6 },
  studio: { base: '#83806c', ink: '#ffffff', light: 1, gk: 0.4, mk: 0.45 }, fog: { base: '#99a3a2', ink: '#ffffff', light: 1, gk: 0.5, mk: 0.9 },
  concrete: { base: '#6d756b', ink: '#eef0ec', light: 0, gk: 1.4, mk: 3 }, print: { base: '#17416d', ink: '#e8eef6', light: 0, gk: 1.6, mk: 0.6 },
};
export const FIELDS = ['matte', 'flow', 'mosaic', 'beam'];
export const RD = { maze: [0.029, 0.057], spots: [0.03, 0.0625], worms: [0.046, 0.0632], waves: [0.018, 0.051] };   // feed and kill for four kinds of pattern
const GRAIN = { off: 0, fine: 0.045, soft: 0.064, film: 0.085, heavy: 0.15 };   // (soft, round 87: between fine and film)

export function field() {
  const cv = document.createElement('canvas'); cv.id = 'field'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true; document.body.prepend(cv);
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return { set() {}, frame() {}, ok: false };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const prog = (frag, names) => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); return { pr, U: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(pr, n)])) }; };
  const main = prog(FRAG, ['uRes', 'uL', 'uT', 'uF', 'uMode', 'uGrain', 'uLight', 'uPx', 'uBase', 'uInk', 'uTex', 'uTexSize', 'uHasTex', 'uBlur', 'uDim', 'uPlain', 'uMs', 'uMa', 'uMv', 'uMott', 'uGa', 'uGd']);
  // (round 159) the ground's colour as the page's sliders set it: turned round the colour wheel (deg), saturation (×), lightness (±)
  const adj = (hex) => { let [r, g2, b] = rgb(hex); const mx = Math.max(r, g2, b), mn = Math.min(r, g2, b); let h = 0, s2 = 0; const l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s2 = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g2 - b) / d + (g2 < b ? 6 : 0) : mx === g2 ? (b - r) / d + 2 : (r - g2) / d + 4; h /= 6; }
    h = (((h + hu / 360) % 1) + 1) % 1; s2 = Math.min(1, s2 * sa); const L = Math.min(1, Math.max(0, l + li)), q = L < 0.5 ? L * (1 + s2) : L + s2 - L * s2, p = 2 * L - q, f = (t) => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return s2 === 0 ? [L, L, L] : [f(h + 1 / 3), f(h), f(h - 1 / 3)]; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  let on = false, mode = 0, tone = TONES.dark, grain = GRAIN.film, gm = 1, d = 1, last = -1, sized = '';
  // a picture or a film as the ground's colour
  const tex = gl.createTexture(); let src = '', media = null, ready = false, isVideo = false, tw = 1, th = 1, blur = 4, dim = 0, plain = 0, ms = 30, ma = 1, mv = 1, hu = 0, sa = 1, li = 0, ga = 90, gd = 0;
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 20, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const upload = () => { try { gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, media); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); ready = true; } catch { ready = false; } };
  const take = (t) => { const want = t ? t.src : ''; if (want === src) return; src = want; ready = false; if (media && isVideo) { media.pause(); media.removeAttribute('src'); media.load(); } media = null; if (!want) return; isVideo = !!t.video;
    if (isVideo) { const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = want; v.addEventListener('loadedmetadata', () => { if (media === v && t.start) v.currentTime = t.start; }); v.addEventListener('loadeddata', () => { if (media === v) { tw = v.videoWidth; th = v.videoHeight; } }); v.play().catch(() => {}); media = v; }
    else { const im = new Image(); im.decoding = 'async'; im.onload = () => { if (media === im) { tw = im.naturalWidth; th = im.naturalHeight; upload(); last = -1; } }; im.src = want; media = im; } };
  // reaction and diffusion: two float pictures, drawn into in turn
  let rd = null, rdOn = false, feed = RD.maze[0], kill = RD.maze[1], zoom = 1, rdSize = '', seedAt = 0;
  const rdUp = (w, h) => { if (!gl.getExtension('EXT_color_buffer_float')) return null; const step = prog(STEP, ['uS', 'uSz', 'uFeed', 'uKill', 'uInit', 'uSeed', 'uT']), show = prog(SHOW, ['uS', 'uRes', 'uL', 'uF', 'uGrain', 'uPx', 'uLight', 'uBase', 'uInk']);
    const make = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
    const o = { step, show, a: make(), b: make(), w, h, fresh: true }; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return o; };
  const rdStep = (time, n) => { const { step } = rd; gl.useProgram(step.pr); gl.viewport(0, 0, rd.w, rd.h); gl.uniform2f(step.U.uSz, rd.w, rd.h); gl.uniform1f(step.U.uFeed, feed); gl.uniform1f(step.U.uKill, kill); gl.uniform1i(step.U.uS, 0); gl.uniform1f(step.U.uT, time); gl.activeTexture(gl.TEXTURE0);
    for (let q = 0; q < n; q++) { const init = rd.fresh && q === 0, seed = !init && q === 0 && time > seedAt; if (seed) seedAt = time + 4 + Math.random() * 5; gl.uniform1f(step.U.uInit, init ? 1 : 0); gl.uniform1f(step.U.uSeed, seed ? 1 : 0); gl.bindFramebuffer(gl.FRAMEBUFFER, rd.b.f); gl.bindTexture(gl.TEXTURE_2D, rd.a.t); gl.drawArrays(gl.TRIANGLES, 0, 3); [rd.a, rd.b] = [rd.b, rd.a]; rd.fresh = false; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  const size = () => { d = Math.min(devicePixelRatio || 1, 1.5); const w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), k = `${w}x${h}`; if (k !== sized) { sized = k; cv.width = w; cv.height = h; last = -1; } };
  return { ok: true,
    // which ground, in which tone ({ base, ink, light }), how much grain; a picture or a film ({ src, video }) with its blur (0…8) and dim
    // (0…1), "plain" (the picture as it is, without the sheet's own light); and the growing pattern's numbers (rd: { feed, kill, zoom })
    set(o) { if (o.on !== undefined) { on = o.on; cv.hidden = !on; } if (o.mode) { rdOn = o.mode === 'react'; mode = Math.max(0, FIELDS.indexOf(o.mode)); } if (o.tone) tone = o.tone; if (o.grain) grain = GRAIN[o.grain] ?? GRAIN.film; if (o.gmul !== undefined) gm = o.gmul;   /* (round 167: the grain on a phone, by its own slider) */
      if ('tex' in o) take(on ? o.tex : null); if (o.blur !== undefined) blur = o.blur; if (o.dim !== undefined) dim = o.dim; if (o.plain !== undefined) plain = o.plain ? 1 : 0; if (o.mosaic) { ms = o.mosaic.size; ma = o.mosaic.amt; mv = o.mosaic.speed; } if (o.colour) { hu = o.colour.hue; sa = o.colour.sat; li = o.colour.light; ga = o.colour.angle; gd = o.colour.grad; } if (o.rd) { feed = o.rd.feed; kill = o.rd.kill; if (o.rd.zoom !== zoom) { zoom = o.rd.zoom; rdSize = ''; } } last = -1; },
    // every frame: time and where the light is (0…1 across and up the window). The sheets are drawn anew 24 times a second; a film and the
    // growing pattern go on every frame
    frame(time, lx, ly) { if (!on) return; size(); const f = still ? 0 : Math.floor(time * 24), live = (isVideo && media) || rdOn; if (f === last && !live) return; last = f;
      if (rdOn) { const h0 = Math.round(220 / zoom), w0 = Math.round(h0 * cv.width / cv.height), k = `${w0}x${h0}`; if (k !== rdSize || !rd) { rdSize = k; rd = rdUp(w0, h0); } if (rd) { rdStep(time, still ? (rd.fresh ? 900 : 0) : 10); const { show } = rd; gl.useProgram(show.pr); gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rd.a.t); gl.uniform1i(show.U.uS, 0);
          gl.uniform2f(show.U.uRes, cv.width, cv.height); gl.uniform2f(show.U.uL, lx, ly); gl.uniform1f(show.U.uF, f % 997); gl.uniform1f(show.U.uGrain, grain * gm); gl.uniform1f(show.U.uPx, d); gl.uniform1f(show.U.uLight, tone.light); gl.uniform3f(show.U.uBase, ...rgb(tone.base)); gl.uniform3f(show.U.uInk, ...rgb(tone.light ? '#20262a' : tone.ink)); gl.drawArrays(gl.TRIANGLES, 0, 3); return; } }
      if (isVideo && media && media.readyState >= 2) { tw = media.videoWidth || tw; th = media.videoHeight || th; upload(); }
      const U = main.U; gl.useProgram(main.pr); gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.uTex, 0);
      gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uL, lx, ly); gl.uniform1f(U.uT, still ? 0 : time); gl.uniform1f(U.uF, f % 997); gl.uniform1f(U.uMode, mode); gl.uniform1f(U.uGrain, grain * gm * (tone.gk ?? 1)); gl.uniform1f(U.uMott, tone.mk ?? 1); gl.uniform1f(U.uLight, tone.light); gl.uniform1f(U.uPx, d);
      gl.uniform1f(U.uHasTex, src && ready ? 1 : 0); gl.uniform2f(U.uTexSize, tw, th); gl.uniform1f(U.uBlur, blur); gl.uniform1f(U.uDim, dim); gl.uniform1f(U.uPlain, plain); gl.uniform1f(U.uMs, ms); gl.uniform1f(U.uMa, ma); gl.uniform1f(U.uMv, mv);
      gl.uniform3f(U.uBase, ...adj(tone.base)); gl.uniform3f(U.uInk, ...rgb(tone.ink)); gl.uniform1f(U.uGa, (ga * Math.PI) / 180); gl.uniform1f(U.uGd, gd); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
