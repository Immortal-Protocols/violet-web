// Inkfall — Native HTML5 Canvas 2D + Path2D + Storage Runtime for QuickJS on VioletOS.
globalThis.window = globalThis;
globalThis.self = globalThis;
globalThis.devicePixelRatio = 1;
globalThis.performance = { now() { return nativeNowMs(); } };
globalThis.requestAnimationFrame = () => 0;
globalThis.cancelAnimationFrame = () => {};
globalThis.Image = class Image { constructor() { this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; } };

// ---- Persistent localStorage backed by VioletOS /data/inkfall (<= 4 KiB) ----
(() => {
  let store = Object.create(null);
  try {
    const raw = typeof nativeStoreLoad === 'function' ? nativeStoreLoad() : '';
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const k of Object.keys(parsed)) store[k] = String(parsed[k]);
      }
    }
  } catch {}
  function flush() {
    if (typeof nativeStoreSave !== 'function') return;
    try {
      const json = JSON.stringify(store);
      if (json.length <= 3950) nativeStoreSave(json);
    } catch {}
  }
  globalThis.localStorage = {
    getItem(k) { const key = String(k); return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
    setItem(k, v) { store[String(k)] = String(v); flush(); },
    removeItem(k) { delete store[String(k)]; flush(); },
    clear() { store = Object.create(null); flush(); },
    key(i) { return Object.keys(store)[i] ?? null; },
    get length() { return Object.keys(store).length; }
  };
})();

// ---- Cached CSS Color Parser -> uint32 0xAARRGGBB ----
const _NAMED_COLORS = {
  black: 0xff000000, white: 0xffffffff, transparent: 0x00000000,
  red: 0xffff0000, green: 0xff008000, blue: 0xff0000ff,
  yellow: 0xffffff00, orange: 0xffffa500, purple: 0xff800080,
  gray: 0xff808080, grey: 0xff808080, silver: 0xffc0c0c0,
  gold: 0xffffd700, crimson: 0xffdc143c, navy: 0xff000080, cyan: 0xff00ffff
};
const _colorCache = new Map();
function parseInkColor(css) {
  if (typeof css !== 'string') return 0xff111111;
  const hit = _colorCache.get(css);
  if (hit !== undefined) return hit;
  let s = css.trim().toLowerCase();
  let n = 0xff111111;
  if (_NAMED_COLORS[s] !== undefined) {
    n = _NAMED_COLORS[s];
  } else if (s.charCodeAt(0) === 35 /* '#' */) {
    let hex = s.slice(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    } else if (hex.length === 4) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    }
    if (hex.length === 8) {
      const rgb = parseInt(hex.slice(0, 6), 16) >>> 0;
      const a = parseInt(hex.slice(6, 8), 16) & 255;
      n = ((a << 24) | rgb) >>> 0;
    } else if (hex.length === 6) {
      n = (0xff000000 | (parseInt(hex, 16) >>> 0)) >>> 0;
    }
  } else if (s.startsWith('rgb')) {
    const m = s.match(/[\d.]+/g);
    if (m && m.length >= 3) {
      const r = Math.max(0, Math.min(255, Math.round(Number(m[0]))));
      const g = Math.max(0, Math.min(255, Math.round(Number(m[1]))));
      const b = Math.max(0, Math.min(255, Math.round(Number(m[2]))));
      const a = m.length >= 4 ? Math.max(0, Math.min(255, Math.round(Number(m[3]) * 255))) : 255;
      n = ((a << 24) | (r << 16) | (g << 8) | b) >>> 0;
    }
  }
  if (_colorCache.size < 2048) _colorCache.set(css, n);
  return n;
}

const CMD_MOVE = 1, CMD_LINE = 2, CMD_QUAD = 3, CMD_CUBIC = 4, CMD_CLOSE = 5;

function _appendArc(sink, cx, cy, rx, ry, rot, a0, a1, ccw, scaleHint) {
  if (!(rx > 0) || !(ry > 0) || !Number.isFinite(cx) || !Number.isFinite(cy)) return;
  let delta = a1 - a0;
  const tau = Math.PI * 2;
  if (Math.abs(delta) >= tau - 1e-6) {
    delta = ccw ? -tau : tau;
  } else {
    delta = ((delta % tau) + tau) % tau;
    if (ccw) delta = delta === 0 ? 0 : delta - tau;
  }
  const rMax = (rx > ry ? rx : ry) * (scaleHint > 0.5 ? scaleHint : 0.5);
  const segs = Math.max(8, Math.min(36, Math.ceil(Math.abs(delta) * Math.sqrt(rMax) * 0.78)));
  const step = delta / segs;
  const csStep = Math.cos(step), snStep = Math.sin(step);
  let u = Math.cos(a0), v = Math.sin(a0);
  const cr = rot ? Math.cos(rot) : 1, sr = rot ? Math.sin(rot) : 0;
  for (let i = 0; i <= segs; i++) {
    const lx = u * rx, ly = v * ry;
    const px = rot ? (cx + lx * cr - ly * sr) : (cx + lx);
    const py = rot ? (cy + lx * sr + ly * cr) : (cy + ly);
    if (i === 0 && !sink._hasPoint) sink._pushMove(px, py);
    else sink._pushLine(px, py);
    const nu = u * csStep - v * snStep;
    v = u * snStep + v * csStep;
    u = nu;
  }
}

class Path2D {
  constructor(src) {
    this._buf = new Float32Array(256);
    this._len = 0;
    this._hasPoint = false;
    if (src instanceof Path2D && src._len > 0) {
      this._ensure(src._len);
      this._buf.set(src._buf.subarray(0, src._len), 0);
      this._len = src._len;
      this._hasPoint = src._hasPoint;
    }
  }
  _ensure(extra) {
    const need = this._len + extra;
    if (need <= this._buf.length) return;
    let cap = this._buf.length * 2;
    while (cap < need) cap *= 2;
    const next = new Float32Array(cap);
    next.set(this._buf.subarray(0, this._len), 0);
    this._buf = next;
  }
  _pushMove(x, y) { this._ensure(3); const b = this._buf; let i = this._len; b[i++] = CMD_MOVE; b[i++] = x; b[i++] = y; this._len = i; this._hasPoint = true; }
  _pushLine(x, y) { this._ensure(3); const b = this._buf; let i = this._len; b[i++] = CMD_LINE; b[i++] = x; b[i++] = y; this._len = i; this._hasPoint = true; }
  moveTo(x, y) { if (Number.isFinite(x) && Number.isFinite(y)) this._pushMove(x, y); }
  lineTo(x, y) { if (Number.isFinite(x) && Number.isFinite(y)) { if (!this._hasPoint) this._pushMove(x, y); else this._pushLine(x, y); } }
  quadraticCurveTo(cx, cy, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    this._ensure(5); const b = this._buf; let i = this._len;
    b[i++] = CMD_QUAD; b[i++] = cx; b[i++] = cy; b[i++] = x; b[i++] = y;
    this._len = i; this._hasPoint = true;
  }
  bezierCurveTo(c1x, c1y, c2x, c2y, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    this._ensure(7); const b = this._buf; let i = this._len;
    b[i++] = CMD_CUBIC; b[i++] = c1x; b[i++] = c1y; b[i++] = c2x; b[i++] = c2y; b[i++] = x; b[i++] = y;
    this._len = i; this._hasPoint = true;
  }
  closePath() { this._ensure(1); this._buf[this._len++] = CMD_CLOSE; this._hasPoint = false; }
  rect(x, y, w, h) {
    this._pushMove(x, y); this._pushLine(x + w, y); this._pushLine(x + w, y + h); this._pushLine(x, y + h); this.closePath();
  }
  arc(x, y, r, a0, a1, ccw) { _appendArc(this, x, y, r, r, 0, a0, a1, !!ccw, 2.0); }
  ellipse(x, y, rx, ry, rot, a0, a1, ccw) { _appendArc(this, x, y, rx, ry, rot || 0, a0, a1, !!ccw, 2.0); }
  addPath(other) {
    if (!(other instanceof Path2D) || !other._len) return;
    this._ensure(other._len);
    this._buf.set(other._buf.subarray(0, other._len), this._len);
    this._len += other._len;
  }
}
globalThis.Path2D = Path2D;

const _COMP_MAP = { 'source-over': 0, 'multiply': 1, 'destination-out': 2 };
const _CAP_MAP  = { 'butt': 0, 'round': 1, 'square': 2 };
const _JOIN_MAP = { 'miter': 0, 'round': 1, 'bevel': 2 };
const _ALIGN_MAP = { 'left': 0, 'start': 0, 'center': 1, 'right': 2, 'end': 2 };
const _BASE_MAP  = { 'top': 0, 'hanging': 0, 'middle': 1, 'alphabetic': 2, 'ideographic': 2, 'bottom': 3 };

class InkContext2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.id = canvas.id;
    this._buf = new Float32Array(4096);
    this._len = 0;
    this._hasPoint = false;
    this._matBuf = new Float32Array(6);
    this._resetState();
  }
  _resetState() {
    this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
    this._fillCss = '#000000'; this._fillColor = 0xff000000; this._fillPat = -1;
    this._strokeCss = '#000000'; this._strokeColor = 0xff000000;
    this.lineWidth = 1;
    this._lineCap = 'butt'; this._capId = 0;
    this._lineJoin = 'miter'; this._joinId = 0;
    this.miterLimit = 10;
    this.globalAlpha = 1;
    this._compStr = 'source-over'; this._compId = 0;
    this._dashOn = 0; this._dashOff = 0; this._dashArr = [];
    this.lineDashOffset = 0;
    this._font = '10px sans-serif'; this._fontSize = 10;
    this.textAlign = 'start';
    this.textBaseline = 'alphabetic';
    this.imageSmoothingEnabled = true;
    this.shadowBlur = 0; this.shadowColor = 'transparent'; this.shadowOffsetX = 0; this.shadowOffsetY = 0;
    if (!this._stackPool) this._stackPool = [];
    this._sp = 0;
    this._len = 0; this._hasPoint = false;
  }
  set lineCap(v) { this._lineCap = v; this._capId = _CAP_MAP[v] ?? 0; }
  get lineCap() { return this._lineCap; }
  set lineJoin(v) { this._lineJoin = v; this._joinId = _JOIN_MAP[v] ?? 0; }
  get lineJoin() { return this._lineJoin; }
  set globalCompositeOperation(v) { this._compStr = v; this._compId = _COMP_MAP[v] ?? 0; }
  get globalCompositeOperation() { return this._compStr; }
  set fillStyle(v) {
    this._fillCss = v;
    if (v && typeof v === 'object' && typeof v.__patternId === 'number') {
      this._fillPat = v.__patternId;
      this._fillColor = 0xffffffff;
    } else {
      this._fillPat = -1;
      this._fillColor = parseInkColor(v);
    }
  }
  get fillStyle() { return this._fillCss; }
  set strokeStyle(v) {
    this._strokeCss = v;
    this._strokeColor = parseInkColor(v);
  }
  get strokeStyle() { return this._strokeCss; }
  set font(v) {
    this._font = String(v || '10px sans-serif');
    const m = this._font.match(/([\d.]+)px/);
    this._fontSize = m ? Math.max(1, parseFloat(m[1])) : 10;
  }
  get font() { return this._font; }

  _ensure(extra) {
    const need = this._len + extra;
    if (need <= this._buf.length) return;
    let cap = this._buf.length * 2;
    while (cap < need) cap *= 2;
    const next = new Float32Array(cap);
    next.set(this._buf.subarray(0, this._len), 0);
    this._buf = next;
  }
  _tx(x, y) { return this.a * x + this.c * y + this.e; }
  _ty(x, y) { return this.b * x + this.d * y + this.f; }
  _scaleFactor() {
    const det = Math.abs(this.a * this.d - this.b * this.c);
    return det > 1e-6 ? Math.sqrt(det) : 1;
  }
  _packMat() {
    const m = this._matBuf;
    m[0] = this.a; m[1] = this.b; m[2] = this.c; m[3] = this.d; m[4] = this.e; m[5] = this.f;
    return m.buffer;
  }

  save() {
    const idx = this._sp++;
    let st = this._stackPool[idx];
    if (!st) { st = {}; this._stackPool[idx] = st; }
    st.a = this.a; st.b = this.b; st.c = this.c; st.d = this.d; st.e = this.e; st.f = this.f;
    st.fc = this._fillCss; st.fcol = this._fillColor; st.fpat = this._fillPat;
    st.sc = this._strokeCss; st.scol = this._strokeColor;
    st.lw = this.lineWidth; st.lc = this._lineCap; st.lcid = this._capId;
    st.lj = this._lineJoin; st.ljid = this._joinId; st.ml = this.miterLimit;
    st.ga = this.globalAlpha; st.cs = this._compStr; st.cid = this._compId;
    st.don = this._dashOn; st.doff = this._dashOff; st.da = this._dashArr;
    st.fn = this._font; st.fs = this._fontSize; st.ta = this.textAlign; st.tb = this.textBaseline;
    nativeClipPush(this.id);
  }
  restore() {
    if (this._sp <= 0) return;
    const st = this._stackPool[--this._sp];
    this.a = st.a; this.b = st.b; this.c = st.c; this.d = st.d; this.e = st.e; this.f = st.f;
    this._fillCss = st.fc; this._fillColor = st.fcol; this._fillPat = st.fpat;
    this._strokeCss = st.sc; this._strokeColor = st.scol;
    this.lineWidth = st.lw; this._lineCap = st.lc; this._capId = st.lcid;
    this._lineJoin = st.lj; this._joinId = st.ljid; this.miterLimit = st.ml;
    this.globalAlpha = st.ga; this._compStr = st.cs; this._compId = st.cid;
    this._dashOn = st.don; this._dashOff = st.doff; this._dashArr = st.da;
    this._font = st.fn; this._fontSize = st.fs; this.textAlign = st.ta; this.textBaseline = st.tb;
    nativeClipPop(this.id);
  }

  setTransform(a, b, c, d, e, f) {
    if (typeof a === 'object' && a !== null) {
      this.a = a.a ?? 1; this.b = a.b ?? 0; this.c = a.c ?? 0; this.d = a.d ?? 1; this.e = a.e ?? 0; this.f = a.f ?? 0;
    } else {
      this.a = a; this.b = b; this.c = c; this.d = d; this.e = e; this.f = f;
    }
  }
  resetTransform() { this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0; }
  transform(a, b, c, d, e, f) {
    const na = this.a * a + this.c * b;
    const nb = this.b * a + this.d * b;
    const nc = this.a * c + this.c * d;
    const nd = this.b * c + this.d * d;
    const ne = this.a * e + this.c * f + this.e;
    const nf = this.b * e + this.d * f + this.f;
    this.a = na; this.b = nb; this.c = nc; this.d = nd; this.e = ne; this.f = nf;
  }
  translate(x, y) {
    this.e += this.a * x + this.c * y;
    this.f += this.b * x + this.d * y;
  }
  scale(sx, sy) {
    this.a *= sx; this.b *= sx;
    this.c *= sy; this.d *= sy;
  }
  rotate(rad) {
    const cs = Math.cos(rad), sn = Math.sin(rad);
    const na = this.a * cs + this.c * sn;
    const nb = this.b * cs + this.d * sn;
    const nc = -this.a * sn + this.c * cs;
    const nd = -this.b * sn + this.d * cs;
    this.a = na; this.b = nb; this.c = nc; this.d = nd;
  }

  setLineDash(arr) {
    if (!Array.isArray(arr) || arr.length === 0) {
      this._dashOn = 0; this._dashOff = 0; this._dashArr = [];
    } else {
      this._dashArr = arr.slice();
      this._dashOn = Math.max(0, Number(arr[0]) || 0);
      this._dashOff = Math.max(0, Number(arr[1] ?? arr[0]) || 0);
    }
  }
  getLineDash() { return this._dashArr.slice(); }

  createPattern(img) {
    if (!img || typeof img.id !== 'number' || img.id < 0) return null;
    return { __patternId: img.id };
  }

  beginPath() { this._len = 0; this._hasPoint = false; }
  _pushMove(x, y) {
    const tx = this._tx(x, y), ty = this._ty(x, y);
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
    this._ensure(3); const b = this._buf; let i = this._len;
    b[i++] = CMD_MOVE; b[i++] = tx; b[i++] = ty;
    this._len = i; this._hasPoint = true;
  }
  _pushLine(x, y) {
    const tx = this._tx(x, y), ty = this._ty(x, y);
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
    this._ensure(3); const b = this._buf; let i = this._len;
    b[i++] = CMD_LINE; b[i++] = tx; b[i++] = ty;
    this._len = i; this._hasPoint = true;
  }
  moveTo(x, y) { this._pushMove(x, y); }
  lineTo(x, y) { if (!this._hasPoint) this._pushMove(x, y); else this._pushLine(x, y); }
  quadraticCurveTo(cx, cy, x, y) {
    const tcx = this._tx(cx, cy), tcy = this._ty(cx, cy);
    const tx = this._tx(x, y), ty = this._ty(x, y);
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
    this._ensure(5); const b = this._buf; let i = this._len;
    b[i++] = CMD_QUAD; b[i++] = tcx; b[i++] = tcy; b[i++] = tx; b[i++] = ty;
    this._len = i; this._hasPoint = true;
  }
  bezierCurveTo(c1x, c1y, c2x, c2y, x, y) {
    const tc1x = this._tx(c1x, c1y), tc1y = this._ty(c1x, c1y);
    const tc2x = this._tx(c2x, c2y), tc2y = this._ty(c2x, c2y);
    const tx = this._tx(x, y), ty = this._ty(x, y);
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
    this._ensure(7); const b = this._buf; let i = this._len;
    b[i++] = CMD_CUBIC; b[i++] = tc1x; b[i++] = tc1y; b[i++] = tc2x; b[i++] = tc2y; b[i++] = tx; b[i++] = ty;
    this._len = i; this._hasPoint = true;
  }
  closePath() { this._ensure(1); this._buf[this._len++] = CMD_CLOSE; this._hasPoint = false; }
  rect(x, y, w, h) {
    this._pushMove(x, y); this._pushLine(x + w, y); this._pushLine(x + w, y + h); this._pushLine(x, y + h); this.closePath();
  }
  roundRect(x, y, w, h, r) {
    const rad = Math.min(Math.abs(w) * 0.5, Math.abs(h) * 0.5, Array.isArray(r) ? (r[0] || 0) : (r || 0));
    if (rad <= 0.1) { this.rect(x, y, w, h); return; }
    this.moveTo(x + rad, y);
    this.lineTo(x + w - rad, y);
    this.quadraticCurveTo(x + w, y, x + w, y + rad);
    this.lineTo(x + w, y + h - rad);
    this.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    this.lineTo(x + rad, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - rad);
    this.lineTo(x, y + rad);
    this.quadraticCurveTo(x, y, x + rad, y);
    this.closePath();
  }
  arc(x, y, r, a0, a1, ccw) {
    _appendArc(this, x, y, r, r, 0, a0, a1, !!ccw, this._scaleFactor());
  }
  ellipse(x, y, rx, ry, rot, a0, a1, ccw) {
    _appendArc(this, x, y, rx, ry, rot || 0, a0, a1, !!ccw, this._scaleFactor());
  }

  clip(arg1, arg2) {
    let buf = this._buf.buffer, len = this._len, mat = null, ruleStr = 'nonzero';
    if (arg1 instanceof Path2D) {
      buf = arg1._buf.buffer; len = arg1._len; mat = this._packMat();
      if (typeof arg2 === 'string') ruleStr = arg2;
    } else if (typeof arg1 === 'string') {
      ruleStr = arg1;
    }
    if (len > 0) nativeClipPath(this.id, buf, len, mat, ruleStr === 'evenodd' ? 1 : 0);
  }

  fill(arg1, arg2) {
    const a = Math.max(0, Math.min(255, Math.round(this.globalAlpha * 255)));
    if (a <= 0) return;
    let buf = this._buf.buffer, len = this._len, mat = null, ruleStr = 'nonzero';
    if (arg1 instanceof Path2D) {
      buf = arg1._buf.buffer; len = arg1._len; mat = this._packMat();
      if (typeof arg2 === 'string') ruleStr = arg2;
    } else if (typeof arg1 === 'string') {
      ruleStr = arg1;
    }
    if (len <= 0) return;
    nativePathFill(this.id, buf, len, mat, this._fillColor, this._fillPat, ruleStr === 'evenodd' ? 1 : 0, a, this._compId);
  }

  stroke(arg1) {
    const a = Math.max(0, Math.min(255, Math.round(this.globalAlpha * 255)));
    if (a <= 0 || !(this.lineWidth > 0)) return;
    let buf = this._buf.buffer, len = this._len, mat = null;
    if (arg1 instanceof Path2D) {
      buf = arg1._buf.buffer; len = arg1._len; mat = this._packMat();
    }
    if (len <= 0) return;
    const sc = this._scaleFactor();
    const lw = this.lineWidth * sc;
    nativePathStroke(this.id, buf, len, mat, this._strokeColor, lw, this._capId, this._joinId, this._dashOn * sc, this._dashOff * sc, a, this._compId);
  }

  fillRect(x, y, w, h) {
    const a = Math.max(0, Math.min(255, Math.round(this.globalAlpha * 255)));
    if (a <= 0 || w === 0 || h === 0) return;
    if (Math.abs(this.b) < 1e-4 && Math.abs(this.c) < 1e-4) {
      const x0 = this.a * x + this.e, y0 = this.d * y + this.f;
      const x1 = this.a * (x + w) + this.e, y1 = this.d * (y + h) + this.f;
      nativeFillRect(this.id, Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), this._fillColor, this._fillPat, a, this._compId);
      return;
    }
    const prevLen = this._len, prevPt = this._hasPoint;
    this._len = 0; this._hasPoint = false;
    this.rect(x, y, w, h);
    nativePathFill(this.id, this._buf.buffer, this._len, null, this._fillColor, this._fillPat, 0, a, this._compId);
    this._len = prevLen; this._hasPoint = prevPt;
  }

  clearRect(x, y, w, h) {
    if (Math.abs(this.b) < 1e-4 && Math.abs(this.c) < 1e-4) {
      const x0 = this.a * x + this.e, y0 = this.d * y + this.f;
      const x1 = this.a * (x + w) + this.e, y1 = this.d * (y + h) + this.f;
      nativeClearRect(this.id, Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
    }
  }

  strokeRect(x, y, w, h) {
    const prevLen = this._len, prevPt = this._hasPoint;
    this._len = 0; this._hasPoint = false;
    this.rect(x, y, w, h);
    this.stroke();
    this._len = prevLen; this._hasPoint = prevPt;
  }

  drawImage(image, ...args) {
    if (!image || typeof image.id !== 'number' || image.id < 0) return;
    const a = Math.max(0, Math.min(255, Math.round(this.globalAlpha * 255)));
    if (a <= 0) return;
    let sx = 0, sy = 0, sw = image.width, sh = image.height, dx = 0, dy = 0, dw = sw, dh = sh;
    if (args.length === 2) [dx, dy] = args;
    else if (args.length === 4) [dx, dy, dw, dh] = args;
    else if (args.length >= 8) [sx, sy, sw, sh, dx, dy, dw, dh] = args;
    const comp = _COMP_MAP[this.globalCompositeOperation] ?? 0;
    nativeDrawImage(this.id, image.id, sx, sy, sw, sh, dx, dy, dw, dh, this._packMat(), a, comp);
  }

  fillText(text, x, y) {
    const a = Math.max(0, Math.min(255, Math.round(this.globalAlpha * 255)));
    if (a <= 0) return;
    const comp = _COMP_MAP[this.globalCompositeOperation] ?? 0;
    nativeDrawText(this.id, String(text ?? ''), x, y, this._fontSize, this._packMat(),
      this._fillColor, a, _ALIGN_MAP[this.textAlign] ?? 0, _BASE_MAP[this.textBaseline] ?? 2, /italic|oblique/.test(this._font) ? 2 : 0, 0, comp);
  }

  strokeText(text, x, y) {
    const a = Math.max(0, Math.min(255, Math.round(this.globalAlpha * 255)));
    if (a <= 0) return;
    const comp = _COMP_MAP[this.globalCompositeOperation] ?? 0;
    nativeDrawText(this.id, String(text ?? ''), x, y, this._fontSize, this._packMat(),
      this._strokeColor, a, _ALIGN_MAP[this.textAlign] ?? 0, _BASE_MAP[this.textBaseline] ?? 2, /italic|oblique/.test(this._font) ? 3 : 1, this.lineWidth, comp);
  }

  measureText(text) {
    return { width: nativeMeasureText(String(text ?? ''), this._fontSize) };
  }
}

class PixelCanvas {
  constructor(w = 300, h = 150) {
    this._w = w;
    this._h = h;
    this.clientWidth = w;
    this.clientHeight = h;
    this.id = -1;
    this._ctx = null;
    this.style = {};
  }
  get width() { return this._w; }
  set width(v) {
    const nw = Math.max(1, Math.round(Number(v) || 1));
    this._w = nw;
    if (this.id >= 0) {
      nativeResize(this.id, this._w, this._h);
      if (this._ctx) this._ctx._resetState();
    }
  }
  get height() { return this._h; }
  set height(v) {
    const nh = Math.max(1, Math.round(Number(v) || 1));
    this._h = nh;
    if (this.id >= 0) {
      nativeResize(this.id, this._w, this._h);
      if (this._ctx) this._ctx._resetState();
    }
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.clientWidth || this._w, height: this.clientHeight || this._h, right: this.clientWidth || this._w, bottom: this.clientHeight || this._h };
  }
  getContext() {
    if (!this._ctx) {
      this.id = nativeSurface(this._w, this._h);
      this._ctx = new InkContext2D(this);
    }
    return this._ctx;
  }
}
globalThis.PixelCanvas = PixelCanvas;
globalThis.document = {
  createElement(tag) {
    if (String(tag).toLowerCase() === 'canvas') return new PixelCanvas(300, 150);
    return { style: {} };
  }
};
