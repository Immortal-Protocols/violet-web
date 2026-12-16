/* Ink Circuit — Procedural Hand-Drawn Colored Pencil ("Buntstift") Rendering Module.
 *
 * Authentic dry-media wax-pencil shading rendered strictly BENEATH stark #111111 ink
 * linework with 100% original character design preservation, deterministic static seeds
 * (boil = 0, ZERO Math.random(), ZERO shimmer), pre-baked 64x64 seamless tileable
 * directional pencil-tooth CanvasPatterns, RoughJS-inspired rotated active-edge scanline
 * hachure for offscreen-cached static stage layers, selective tasteful palettes for all
 * 11 fighters + 4 bosses + 15 stages, and playful non-occluding margin doodles.
 *
 * Dual equal visual modes:
 *   - 'bw'     : 100% original stark black-and-white ink aesthetic
 *   - 'pencil' : Hand-colored Buntstift edition + notebook margin doodles
 */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'ink_visual_mode';
  const TILE_SIZE = 64;
  const SWATCH_CACHE_MAX = 256;
  const DEFAULT_ANGLE = -36; // Natural right-handed diagonal colored-pencil stroke angle (deg)

  // ---- Deterministic Static Hash PRNG (Murmur3-style finalizer, boil = 0, ZERO Math.random!) ----
  function h1(n) {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h | 0;
  }

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  // ---- Color Parsing & Dry-Media Pigment Shading (Cached, Zero Per-Frame Regex/GC) ----
  const rgbCache = Object.create(null);

  function parseHex(hex) {
    if (typeof hex !== 'string' || !hex) return { r: 120, g: 120, b: 120 };
    const cached = rgbCache[hex];
    if (cached) return cached;
    let s = hex.trim();
    let r = 120, g = 120, b = 120;
    if (s[0] === '#') {
      s = s.slice(1);
      if (s.length === 3) {
        r = parseInt(s[0] + s[0], 16) || 0;
        g = parseInt(s[1] + s[1], 16) || 0;
        b = parseInt(s[2] + s[2], 16) || 0;
      } else if (s.length >= 6) {
        r = parseInt(s.slice(0, 2), 16) || 0;
        g = parseInt(s.slice(2, 4), 16) || 0;
        b = parseInt(s.slice(4, 6), 16) || 0;
      }
    } else if (s.startsWith('rgb')) {
      const m = s.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
      if (m) {
        r = clamp(parseInt(m[1], 10) || 0, 0, 255);
        g = clamp(parseInt(m[2], 10) || 0, 0, 255);
        b = clamp(parseInt(m[3], 10) || 0, 0, 255);
      }
    }
    const out = { r, g, b };
    rgbCache[hex] = out;
    return out;
  }

  function rgbaStr(rgb, a, shade) {
    const k = shade == null ? 1 : shade;
    let r, g, b;
    if (k <= 1) {
      r = Math.round(clamp(rgb.r * k, 0, 255));
      g = Math.round(clamp(rgb.g * k, 0, 255));
      b = Math.round(clamp(rgb.b * k, 0, 255));
    } else {
      const t = k - 1;
      // Lift toward warm cream paper (#FAF9F5) rather than cold white
      r = Math.round(clamp(rgb.r + (250 - rgb.r) * t, 0, 255));
      g = Math.round(clamp(rgb.g + (249 - rgb.g) * t, 0, 255));
      b = Math.round(clamp(rgb.b + (245 - rgb.b) * t, 0, 255));
    }
    const alpha = clamp(a, 0, 1);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
  }

  function blendHex(hexA, hexB, t) {
    const a = parseHex(hexA);
    const b = parseHex(hexB);
    const k = clamp(t, 0, 1);
    const r = Math.round(a.r + (b.r - a.r) * k);
    const g = Math.round(a.g + (b.g - a.g) * k);
    const bl = Math.round(a.b + (b.b - a.b) * k);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1).toUpperCase();
  }

  // ---- Mode State & WWInkConfig Synchronization ----
  let _mode = 'bw';
  let _configSubscribed = false;
  let _syncingConfig = false;
  const _listeners = [];

  function normalizeMode(m) {
    if (m === 'pencil' || m === 'buntstift' || m === 'color' || m === 'colored' || m === true) {
      return 'pencil';
    }
    return 'bw';
  }

  function notifyListeners(mode) {
    for (let i = 0; i < _listeners.length; i++) {
      try { _listeners[i](mode); } catch (_) { /* ignore listener errors */ }
    }
  }

  function invalidateExternalCaches() {
    try {
      if (root.WWInkStages && typeof root.WWInkStages.invalidateCache === 'function') {
        root.WWInkStages.invalidateCache();
      }
    } catch (_) { /* ignore */ }
  }

  function bindConfigSync() {
    if (_configSubscribed) return;
    const cfgApi = root.WWInkConfig;
    if (!cfgApi || typeof cfgApi.get !== 'function') return;
    _configSubscribed = true;
    try {
      const cfg = cfgApi.get();
      if (cfg && cfg.visuals && (cfg.visuals.artMode === 'bw' || cfg.visuals.artMode === 'pencil')) {
        _mode = cfg.visuals.artMode;
      }
      if (typeof cfgApi.subscribe === 'function') {
        cfgApi.subscribe(function (nextCfg) {
          if (_syncingConfig || !nextCfg || !nextCfg.visuals) return;
          const next = normalizeMode(nextCfg.visuals.artMode);
          if (next !== _mode) {
            _mode = next;
            try {
              if (typeof localStorage !== 'undefined' && localStorage) {
                localStorage.setItem(STORAGE_KEY, _mode);
              }
            } catch (_) { /* ignore */ }
            invalidateExternalCaches();
            notifyListeners(_mode);
          }
        });
      }
    } catch (_) { /* ignore */ }
  }

  // Initial mode hydration: WWInkConfig first, then localStorage fallback
  (function initMode() {
    bindConfigSync();
    if (!_configSubscribed) {
      try {
        if (typeof localStorage !== 'undefined' && localStorage) {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved === 'pencil' || saved === 'bw') _mode = saved;
        }
      } catch (_) { /* ignore */ }
    }
  })();

  function getMode() {
    bindConfigSync();
    try {
      const cfgApi = root.WWInkConfig;
      if (cfgApi && typeof cfgApi.get === 'function') {
        const cfg = cfgApi.get();
        if (cfg && cfg.visuals && (cfg.visuals.artMode === 'bw' || cfg.visuals.artMode === 'pencil')) {
          _mode = cfg.visuals.artMode;
        }
      }
    } catch (_) { /* ignore */ }
    return _mode;
  }

  function setMode(m) {
    bindConfigSync();
    const next = normalizeMode(m);
    const prev = _mode;
    _mode = next;
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        localStorage.setItem(STORAGE_KEY, _mode);
      }
    } catch (_) { /* ignore */ }
    try {
      const cfgApi = root.WWInkConfig;
      if (cfgApi && typeof cfgApi.set === 'function') {
        const cur = cfgApi.get && cfgApi.get();
        const curArt = cur && cur.visuals ? cur.visuals.artMode : null;
        if (curArt !== _mode) {
          _syncingConfig = true;
          cfgApi.set('visuals.artMode', _mode);
          _syncingConfig = false;
        }
      }
    } catch (_) {
      _syncingConfig = false;
    }
    if (prev !== _mode) {
      invalidateExternalCaches();
      notifyListeners(_mode);
    }
    return _mode;
  }

  function toggleMode() {
    return setMode(getMode() === 'pencil' ? 'bw' : 'pencil');
  }

  function isEnabled() {
    return getMode() === 'pencil';
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    _listeners.push(fn);
    return function () {
      const idx = _listeners.indexOf(fn);
      if (idx >= 0) _listeners.splice(idx, 1);
    };
  }

  // ---- Zero-Allocation Scratch Buffers & Precomputed Oval Tables ----
  let _px = new Float64Array(256);
  let _py = new Float64Array(256);
  let _sx = new Float64Array(256);
  let _sy = new Float64Array(256);

  function ensurePolyBuf(need) {
    if (need <= _px.length) return;
    let cap = _px.length;
    while (cap < need) cap <<= 1;
    _px = new Float64Array(cap);
    _py = new Float64Array(cap);
    _sx = new Float64Array(cap);
    _sy = new Float64Array(cap);
  }

  const OVAL_N = 16;
  const OVAL_C = new Float64Array(OVAL_N);
  const OVAL_S = new Float64Array(OVAL_N);
  const OVAL_CA = new Float64Array(OVAL_N);
  const OVAL_SA = new Float64Array(OVAL_N);
  for (let i = 0; i < OVAL_N; i++) {
    const a = (Math.PI * 2 * i) / OVAL_N;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const asym = 1 + 0.042 * Math.sin(a * 2 + 0.55) + 0.022 * Math.cos(a * 3 - 0.4);
    OVAL_C[i] = ca;
    OVAL_S[i] = sa;
    OVAL_CA[i] = ca * asym;
    OVAL_SA[i] = sa * asym;
  }

  // ---- Pre-Baked 64x64 Seamless Tileable Colored-Pencil Swatch Cache ----
  // Tile canvases cached globally by key; CanvasPatterns cached per-context in WeakMap.
  const swatchTileCache = new Map();
  const ctxPatternCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  const stats = { tileBakes: 0, patternHits: 0, patternMisses: 0 };

  function drawWrappedQuadStroke(c, x0, y0, cx, cy, x1, y1) {
    const minX = Math.min(x0, cx, x1) - 4;
    const maxX = Math.max(x0, cx, x1) + 4;
    const minY = Math.min(y0, cy, y1) - 4;
    const maxY = Math.max(y0, cy, y1) + 4;
    for (let ox = -TILE_SIZE; ox <= TILE_SIZE; ox += TILE_SIZE) {
      if (maxX + ox < 0 || minX + ox > TILE_SIZE) continue;
      for (let oy = -TILE_SIZE; oy <= TILE_SIZE; oy += TILE_SIZE) {
        if (maxY + oy < 0 || minY + oy > TILE_SIZE) continue;
        c.beginPath();
        c.moveTo(x0 + ox, y0 + oy);
        c.quadraticCurveTo(cx + ox, cy + oy, x1 + ox, y1 + oy);
        c.stroke();
      }
    }
  }

  function bakeSwatchTile(hex, density, angleDeg, seed) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const cv = document.createElement('canvas');
    if (!cv) return null;
    cv.width = TILE_SIZE;
    cv.height = TILE_SIZE;
    const c = cv.getContext && cv.getContext('2d');
    if (!c || typeof c.beginPath !== 'function' || typeof c.stroke !== 'function' || typeof c.fillRect !== 'function') {
      return null;
    }

    const rgb = parseHex(hex);
    const baseSeed = (hashStr(hex) ^ Math.imul((seed | 0) + 17, 2654435761) ^ Math.imul(angleDeg | 0, 1597334677)) | 0;
    const rad = (angleDeg * Math.PI) / 180;
    const driftRad = ((angleDeg + 8) * Math.PI) / 180; // Secondary -28 deg drift pass for uneven pigment density

    const isLight = density === 'light';
    const isHeavy = density === 'heavy';

    // Density tuning: never solid flat fill — visible directional wax strokes + cream paper slivers!
    const underCount = isLight ? 14 : isHeavy ? 28 : 20;
    const mainCount = isLight ? 34 : isHeavy ? 78 : 54;
    const driftCount = isLight ? 14 : isHeavy ? 28 : 20;
    const grainDots = isLight ? 185 : isHeavy ? 120 : 155;
    const fiberScuffs = isLight ? 42 : isHeavy ? 26 : 34;

    c.lineCap = 'round';
    c.lineJoin = 'round';

    // 1. Soft dry-wax side-shading veil (uneven broad strokes, NOT a solid fillRect!)
    for (let i = 0; i < underCount; i++) {
      const s = baseSeed + i * 43 + 11;
      const sx = h1(s + 1) * TILE_SIZE;
      const sy = h1(s + 2) * TILE_SIZE;
      const ang = rad + (h1(s + 3) - 0.5) * 0.14;
      const len = 20 + h1(s + 4) * 24;
      const half = len * 0.5;
      const dx = Math.cos(ang) * half;
      const dy = Math.sin(ang) * half;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const bow = (h1(s + 5) - 0.5) * 2.2;
      const alpha = (isLight ? 0.08 : isHeavy ? 0.19 : 0.13) + h1(s + 6) * 0.06;
      c.strokeStyle = rgbaStr(rgb, alpha, 1.12);
      c.lineWidth = (isLight ? 3.2 : isHeavy ? 4.8 : 4.0) + h1(s + 7) * 1.4;
      drawWrappedQuadStroke(c, sx - dx, sy - dy, sx + nx * bow, sy + ny * bow, sx + dx, sy + dy);
    }

    // 2. Primary directional -36 deg wax-pencil strokes (stratified across tile for even yet hand-shaded rhythm)
    const cols = isLight ? 6 : isHeavy ? 9 : 7;
    const rows = Math.ceil(mainCount / cols);
    const cellW = TILE_SIZE / cols;
    const cellH = TILE_SIZE / rows;
    for (let i = 0; i < mainCount; i++) {
      const s = baseSeed + i * 71 + 307;
      const col = i % cols;
      const row = (i / cols) | 0;
      const sx = (col + 0.12 + h1(s + 1) * 0.76) * cellW;
      const sy = (row + 0.12 + h1(s + 2) * 0.76) * cellH;
      const ang = rad + (h1(s + 3) - 0.5) * 0.11;
      const len = 18 + h1(s + 4) * 20;
      const half = len * 0.5;
      const dx = Math.cos(ang) * half;
      const dy = Math.sin(ang) * half;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const bow = (h1(s + 5) - 0.5) * 1.9;

      // Uneven hand pressure: varying width & alpha so micro-slivers of cream paper show between strokes
      const pressure = h1(s + 6);
      const baseAlpha = isLight
        ? (0.28 + pressure * 0.32)
        : isHeavy
          ? (0.50 + pressure * 0.36)
          : (0.38 + pressure * 0.40);
      const width = (isLight ? 0.95 : isHeavy ? 1.45 : 1.15) + pressure * 1.05;
      const tone = 0.88 + h1(s + 7) * 0.22; // Subtle warm-to-rich wax pigment variation

      c.strokeStyle = rgbaStr(rgb, baseAlpha, tone);
      c.lineWidth = width;
      drawWrappedQuadStroke(c, sx - dx, sy - dy, sx + nx * bow, sy + ny * bow, sx + dx, sy + dy);

      // Concentrated wax-lead core ridge on ~42% of firm strokes
      if (pressure > 0.56) {
        const coreOff = (h1(s + 8) - 0.5) * 0.8;
        c.strokeStyle = rgbaStr(rgb, baseAlpha * 0.55, 0.80);
        c.lineWidth = Math.max(0.55, width * 0.44);
        drawWrappedQuadStroke(
          c,
          sx - dx * 0.78 + nx * coreOff,
          sy - dy * 0.78 + ny * coreOff,
          sx + nx * (bow * 0.9 + coreOff),
          sy + ny * (bow * 0.9 + coreOff),
          sx + dx * 0.78 + nx * coreOff,
          sy + dy * 0.78 + ny * coreOff
        );
      }
    }

    // 3. Secondary subtle drift pass (-28 deg, lighter alpha) for organic uneven pigment density
    for (let i = 0; i < driftCount; i++) {
      const s = baseSeed + i * 97 + 1201;
      const sx = h1(s + 1) * TILE_SIZE;
      const sy = h1(s + 2) * TILE_SIZE;
      const ang = driftRad + (h1(s + 3) - 0.5) * 0.14;
      const len = 15 + h1(s + 4) * 18;
      const half = len * 0.5;
      const dx = Math.cos(ang) * half;
      const dy = Math.sin(ang) * half;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const bow = (h1(s + 5) - 0.5) * 1.6;
      const alpha = (isLight ? 0.13 : isHeavy ? 0.28 : 0.18) + h1(s + 6) * 0.10;
      c.strokeStyle = rgbaStr(rgb, alpha, 0.93);
      c.lineWidth = 0.85 + h1(s + 7) * 0.75;
      drawWrappedQuadStroke(c, sx - dx, sy - dy, sx + nx * bow, sy + ny * bow, sx + dx, sy + dy);
    }

    // 4. Cold-press Paper-Tooth Breakthrough Pass (destination-out deterministic valleys & fiber scuffs!)
    c.save();
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < grainDots; i++) {
      const s = baseSeed + i * 53 + 4099;
      const gx = h1(s + 1) * TILE_SIZE;
      const gy = h1(s + 2) * TILE_SIZE;
      const gw = 0.65 + h1(s + 3) * 1.35;
      const gh = 0.55 + h1(s + 4) * 1.05;
      const alpha = (isLight ? 0.24 : isHeavy ? 0.14 : 0.18) + h1(s + 5) * 0.26;
      c.fillStyle = 'rgba(0,0,0,' + alpha.toFixed(3) + ')';
      c.fillRect(gx, gy, gw, gh);
      // Wrap grain dot across all periodic boundaries if straddling tile edges
      if (gx + gw > TILE_SIZE) c.fillRect(gx - TILE_SIZE, gy, gw, gh);
      if (gy + gh > TILE_SIZE) c.fillRect(gx, gy - TILE_SIZE, gw, gh);
      if (gx + gw > TILE_SIZE && gy + gh > TILE_SIZE) c.fillRect(gx - TILE_SIZE, gy - TILE_SIZE, gw, gh);
    }

    // Tiny horizontal/cold-press paper-fiber scuffs carving bright tooth breaks across diagonal wax
    for (let i = 0; i < fiberScuffs; i++) {
      const s = baseSeed + i * 67 + 8191;
      const fx = h1(s + 1) * TILE_SIZE;
      const fy = h1(s + 2) * TILE_SIZE;
      const ang = (h1(s + 3) - 0.5) * 0.55; // Subtle paper-grain horizontal bias
      const len = 2.0 + h1(s + 4) * 3.6;
      const dx = Math.cos(ang) * len * 0.5;
      const dy = Math.sin(ang) * len * 0.5;
      const alpha = (isLight ? 0.22 : isHeavy ? 0.14 : 0.18) + h1(s + 5) * 0.18;
      c.strokeStyle = 'rgba(0,0,0,' + alpha.toFixed(3) + ')';
      c.lineWidth = 0.55 + h1(s + 6) * 0.45;
      drawWrappedQuadStroke(c, fx - dx, fy - dy, fx, fy + (h1(s + 7) - 0.5) * 0.5, fx + dx, fy + dy);
    }
    c.restore();

    stats.tileBakes++;
    return cv;
  }

  function getSwatchPattern(g, hexColor, opts) {
    if (!g || typeof g.createPattern !== 'function' || !hexColor) return null;
    const density = (opts && (opts.density === 'light' || opts.density === 'heavy')) ? opts.density : 'med';
    const angle = (opts && Number.isFinite(opts.angle)) ? Math.round(opts.angle) : DEFAULT_ANGLE;
    const seed = (opts && Number.isFinite(opts.seed)) ? (opts.seed | 0) : 0;
    const normHex = String(hexColor).trim().toUpperCase();
    const key = normHex + '|' + density + '|' + angle + '|' + seed;

    let perCtx = null;
    if (ctxPatternCache) {
      perCtx = ctxPatternCache.get(g);
      if (!perCtx) {
        perCtx = new Map();
        ctxPatternCache.set(g, perCtx);
      }
      const existing = perCtx.get(key);
      if (existing !== undefined) {
        stats.patternHits++;
        return existing;
      }
    }

    stats.patternMisses++;
    let tile = swatchTileCache.get(key);
    if (tile === undefined) {
      try {
        tile = bakeSwatchTile(normHex, density, angle, seed);
      } catch (_) {
        tile = null;
      }
      if (swatchTileCache.size >= SWATCH_CACHE_MAX) {
        const oldestKey = swatchTileCache.keys().next().value;
        if (oldestKey !== undefined) swatchTileCache.delete(oldestKey);
      }
      swatchTileCache.set(key, tile);
    }

    if (!tile) {
      if (perCtx) perCtx.set(key, null);
      return null;
    }

    try {
      const pat = g.createPattern(tile, 'repeat') || null;
      if (perCtx) perCtx.set(key, pat);
      return pat;
    } catch (_) {
      if (perCtx) perCtx.set(key, null);
      return null;
    }
  }

  // ---- Internal Helpers for Organic Bleed & Escape Strokes ----
  function traceClosedPolyBuf(g, n, smooth) {
    g.beginPath();
    if (smooth && n > 2) {
      const mx0 = (_px[n - 1] + _px[0]) * 0.5;
      const my0 = (_py[n - 1] + _py[0]) * 0.5;
      g.moveTo(mx0, my0);
      for (let i = 0; i < n; i++) {
        const ni = i + 1 === n ? 0 : i + 1;
        g.quadraticCurveTo(_px[i], _py[i], (_px[i] + _px[ni]) * 0.5, (_py[i] + _py[ni]) * 0.5);
      }
    } else {
      g.moveTo(_px[0], _py[0]);
      for (let i = 1; i < n; i++) g.lineTo(_px[i], _py[i]);
    }
    g.closePath();
  }

  function drawEscapeStrokesFromBuf(g, n, cx, cy, rgb, bleed, alpha, angRad, seed) {
    if (n < 3 || bleed <= 0.15 || typeof g.stroke !== 'function') return;
    // Measure rough perimeter so tiny <8px specks don't sprout oversized spikes
    let perim = 0;
    for (let i = 0; i < n; i++) {
      const ni = i + 1 === n ? 0 : i + 1;
      perim += Math.hypot(_sx[ni] - _sx[i], _sy[ni] - _sy[i]);
    }
    if (perim < 8) return;

    const count = 2 + Math.floor(h1(seed + 71) * 3); // 2..4 short dry-pencil escape strokes
    const ax = Math.cos(angRad);
    const ay = Math.sin(angRad);
    const step = Math.max(1, Math.floor(n / count));
    const startEdge = Math.floor(h1(seed + 79) * n);

    g.beginPath();
    let drawn = 0;
    for (let k = 0; k < count; k++) {
      const ei = (startEdge + k * step) % n;
      const ni = ei + 1 === n ? 0 : ei + 1;
      const s = seed + k * 59 + 131;
      const t = 0.25 + h1(s + 1) * 0.5;
      const ex = _sx[ei] + (_sx[ni] - _sx[ei]) * t;
      const ey = _sy[ei] + (_sy[ni] - _sy[ei]) * t;
      const odx = ex - cx;
      const ody = ey - cy;
      const od = Math.hypot(odx, ody);
      if (od < 0.5) continue;
      // Align outward direction along the coloring axis (with natural outward sign)
      const sign = (odx * ax + ody * ay) >= 0 ? 1 : -1;
      const jitterAng = angRad + (h1(s + 2) - 0.5) * 0.18;
      const dirX = Math.cos(jitterAng) * sign;
      const dirY = Math.sin(jitterAng) * sign;

      const inLen = 1.4 + h1(s + 3) * 1.8;
      const outLen = Math.min(3.4, bleed * (0.95 + h1(s + 4) * 0.75));
      const x0 = ex - dirX * inLen;
      const y0 = ey - dirY * inLen;
      const x1 = ex + dirX * outLen;
      const y1 = ey + dirY * outLen;
      const bow = (h1(s + 5) - 0.5) * 0.8;
      const mx = (x0 + x1) * 0.5 - dirY * bow;
      const my = (y0 + y1) * 0.5 + dirX * bow;

      g.moveTo(x0, y0);
      g.quadraticCurveTo(mx, my, x1, y1);
      drawn++;
    }

    if (drawn > 0) {
      g.strokeStyle = rgbaStr(rgb, alpha * 0.56, 0.90);
      g.lineWidth = 1.15 + h1(seed + 193) * 0.45;
      g.lineCap = 'round';
      g.stroke();
    }
  }

  function renderBufferedColoredPoly(g, n, hexColor, opts) {
    const seed = (opts && Number.isFinite(opts.seed)) ? (opts.seed | 0) : 1;
    const bleed = (opts && Number.isFinite(opts.bleed)) ? Math.max(0, opts.bleed) : 1.75;
    const alpha = (opts && Number.isFinite(opts.alpha)) ? clamp(opts.alpha, 0, 1) : 0.80;
    const angle = (opts && Number.isFinite(opts.angle)) ? opts.angle : DEFAULT_ANGLE;
    const density = (opts && (opts.density === 'light' || opts.density === 'heavy')) ? opts.density : 'med';
    const scribbleEdges = opts && opts.scribbleEdges !== undefined ? !!opts.scribbleEdges : true;
    const smooth = !!(opts && opts.smooth);
    const composite = (opts && typeof opts.composite === 'string') ? opts.composite : 'multiply';

    // Centroid of clean input vertices in _sx/_sy
    let cx = 0, cy = 0;
    for (let i = 0; i < n; i++) {
      cx += _sx[i];
      cy += _sy[i];
    }
    cx /= n;
    cy /= n;

    const angRad = (angle * Math.PI) / 180;
    const ax = Math.cos(angRad);
    const ay = Math.sin(angRad);
    // Slight static hand-registration drift along the diagonal coloring axis
    const shiftAlong = (h1(seed + 7) - 0.44) * bleed * 0.52;
    const shiftPerp = (h1(seed + 13) - 0.5) * bleed * 0.34;

    for (let i = 0; i < n; i++) {
      const vx = _sx[i];
      const vy = _sy[i];
      const dx = vx - cx;
      const dy = vy - cy;
      const dist = Math.hypot(dx, dy);
      const nx = dist > 1e-4 ? dx / dist : ax;
      const ny = dist > 1e-4 ? dy / dist : ay;
      // Vertices aligned with the -36 deg coloring stroke overshoot slightly more naturally
      const align = Math.abs(nx * ax + ny * ay);
      const out = bleed * (-0.12 + h1(seed + i * 19 + 3) * 1.18) * (0.72 + 0.52 * align);
      const skew = (h1(seed + i * 31 + 11) - 0.5) * bleed * 0.52;
      _px[i] = vx + nx * out + ax * (shiftAlong + skew) - ay * shiftPerp;
      _py[i] = vy + ny * out + ay * (shiftAlong + skew) + ax * shiftPerp;
    }

    const rgb = parseHex(hexColor);
    const pat = getSwatchPattern(g, hexColor, { angle, density, seed: seed & 3 });

    if (typeof g.save === 'function') g.save();
    try {
      if (composite) g.globalCompositeOperation = composite;
      const prevAlpha = Number.isFinite(g.globalAlpha) ? g.globalAlpha : 1;
      g.globalAlpha = prevAlpha * alpha;
      traceClosedPolyBuf(g, n, smooth);
      g.fillStyle = pat || rgbaStr(rgb, 0.72, 1.0);
      if (typeof g.fill === 'function') g.fill();
      if (scribbleEdges && bleed > 0.15) {
        g.globalAlpha = prevAlpha;
        drawEscapeStrokesFromBuf(g, n, cx, cy, rgb, bleed, alpha, angRad, seed);
      }
    } finally {
      if (typeof g.restore === 'function') g.restore();
    }
  }

  // ---- Live 60 FPS Character & Prop Helpers ----
  function fillPoly(g, pts, hexColor, opts) {
    if (!g || !pts || pts.length < 3 || !hexColor) return;
    if (!isEnabled() && !(opts && opts.force)) return;

    const len = pts.length;
    ensurePolyBuf(len);
    let n = 0;
    for (let i = 0; i < len; i++) {
      const p = pts[i];
      if (!p) continue;
      const x = Array.isArray(p) ? p[0] : p.x;
      const y = Array.isArray(p) ? p[1] : p.y;
      if (Number.isFinite(x) && Number.isFinite(y)) {
        _sx[n] = x;
        _sy[n] = y;
        n++;
      }
    }
    if (n < 3) return;
    renderBufferedColoredPoly(g, n, hexColor, opts);
  }

  function fillOval(g, cx, cy, rx, ry, hexColor, opts) {
    if (!g || !hexColor) return;
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(rx) || !Number.isFinite(ry)) return;
    if (rx <= 0.1 || ry <= 0.1) return;
    if (!isEnabled() && !(opts && opts.force)) return;

    const rot = (opts && Number.isFinite(opts.rot)) ? opts.rot : 0;
    const cr = rot ? Math.cos(rot) : 1;
    const sr = rot ? Math.sin(rot) : 0;
    const seed = (opts && Number.isFinite(opts.seed)) ? (opts.seed | 0) : 11;

    ensurePolyBuf(OVAL_N);
    for (let i = 0; i < OVAL_N; i++) {
      const wob = (h1(seed + i * 17) - 0.5) * 0.42;
      const lx = OVAL_CA[i] * rx + OVAL_C[i] * wob;
      const ly = OVAL_SA[i] * ry + OVAL_S[i] * wob * 0.85;
      _sx[i] = cx + lx * cr - ly * sr;
      _sy[i] = cy + lx * sr + ly * cr;
    }
    renderBufferedColoredPoly(g, OVAL_N, hexColor, {
      seed,
      bleed: opts && Number.isFinite(opts.bleed) ? opts.bleed : 1.55,
      alpha: opts && Number.isFinite(opts.alpha) ? opts.alpha : 0.80,
      angle: opts && Number.isFinite(opts.angle) ? opts.angle : DEFAULT_ANGLE,
      density: opts && opts.density ? opts.density : 'med',
      scribbleEdges: opts && opts.scribbleEdges !== undefined ? opts.scribbleEdges : true,
      smooth: true,
      composite: opts && opts.composite ? opts.composite : 'multiply'
    });
  }

  function strokeAccent(g, pts, hexColor, opts) {
    if (!g || !pts || pts.length < 2 || !hexColor) return;
    if (!isEnabled() && !(opts && opts.force)) return;

    const len = pts.length;
    ensurePolyBuf(len);
    let n = 0;
    for (let i = 0; i < len; i++) {
      const p = pts[i];
      if (!p) continue;
      const x = Array.isArray(p) ? p[0] : p.x;
      const y = Array.isArray(p) ? p[1] : p.y;
      if (Number.isFinite(x) && Number.isFinite(y)) {
        _sx[n] = x;
        _sy[n] = y;
        n++;
      }
    }
    if (n < 2) return;

    const seed = (opts && Number.isFinite(opts.seed)) ? (opts.seed | 0) : 1;
    const width = (opts && Number.isFinite(opts.width)) ? Math.max(0.4, opts.width) : 2.2;
    const alpha = (opts && Number.isFinite(opts.alpha)) ? clamp(opts.alpha, 0, 1) : 0.72;
    const passes = (opts && Number.isFinite(opts.passes)) ? clamp(opts.passes | 0, 1, 4) : 2;
    const jitter = (opts && Number.isFinite(opts.jitter)) ? opts.jitter : 0.68;
    const overshoot = (opts && Number.isFinite(opts.overshoot)) ? opts.overshoot : 1.45;
    const close = !!(opts && opts.close);
    const composite = (opts && typeof opts.composite === 'string') ? opts.composite : 'multiply';
    const rgb = parseHex(hexColor);

    if (typeof g.save === 'function') g.save();
    try {
      if (composite) g.globalCompositeOperation = composite;
      g.lineCap = 'round';
      g.lineJoin = 'round';

      for (let pass = 0; pass < passes; pass++) {
        const pSeed = seed + pass * 109 + 19;
        const pScale = pass === 0 ? 1.0 : (0.58 - (pass - 1) * 0.1);
        const pAlpha = pass === 0 ? alpha * 0.76 : alpha * 0.56;
        const pShade = pass === 0 ? 1.02 : 0.84;

        for (let i = 0; i < n; i++) {
          const jx = (h1(pSeed + i * 23 + 1) - 0.5) * 2 * jitter;
          const jy = (h1(pSeed + i * 29 + 3) - 0.5) * 2 * jitter;
          _px[i] = _sx[i] + jx;
          _py[i] = _sy[i] + jy;
        }

        // Playful colored-pencil endpoint overshoot on open strokes
        if (!close && overshoot > 0 && n >= 2) {
          const d0x = _px[1] - _px[0];
          const d0y = _py[1] - _py[0];
          const l0 = Math.hypot(d0x, d0y);
          if (l0 > 0.5) {
            const o0 = overshoot * (0.45 + h1(pSeed + 5) * 0.75) * (pass === 0 ? 1 : 0.65);
            _px[0] -= (d0x / l0) * o0;
            _py[0] -= (d0y / l0) * o0;
          }
          const d1x = _px[n - 1] - _px[n - 2];
          const d1y = _py[n - 1] - _py[n - 2];
          const l1 = Math.hypot(d1x, d1y);
          if (l1 > 0.5) {
            const o1 = overshoot * (0.45 + h1(pSeed + 9) * 0.75) * (pass === 0 ? 1 : 0.65);
            _px[n - 1] += (d1x / l1) * o1;
            _py[n - 1] += (d1y / l1) * o1;
          }
        }

        g.beginPath();
        g.moveTo(_px[0], _py[0]);
        for (let i = 0; i < n - 1; i++) {
          const ax = _px[i], ay = _py[i], bx = _px[i + 1], by = _py[i + 1];
          const dx = bx - ax, dy = by - ay;
          const segLen = Math.hypot(dx, dy);
          if (segLen > 3) {
            const bow = (h1(pSeed + i * 37 + 7) - 0.5) * Math.min(1.6, segLen * 0.08);
            const mx = (ax + bx) * 0.5 - (dy / segLen) * bow;
            const my = (ay + by) * 0.5 + (dx / segLen) * bow;
            g.quadraticCurveTo(mx, my, bx, by);
          } else {
            g.lineTo(bx, by);
          }
        }
        if (close) g.closePath();

        g.strokeStyle = rgbaStr(rgb, pAlpha, pShade);
        g.lineWidth = Math.max(0.55, width * pScale);
        if (typeof g.stroke === 'function') g.stroke();
      }
    } finally {
      if (typeof g.restore === 'function') g.restore();
    }
  }

  // ---- RoughJS-Inspired Rotated Active-Edge Scanline Hachure (Offscreen Static Stage Baking) ----
  // Supports arbitrary convex AND concave polygons with zero NaNs via strict half-open edge rule.
  function polygonHachureLines(pts, opts) {
    if (!pts || pts.length < 3) return [];
    const rawGap = opts && (Number.isFinite(opts.gap) ? opts.gap : (Number.isFinite(opts.hachureGap) ? opts.hachureGap : 4.5));
    const gap = Math.max(0.75, rawGap || 4.5);
    const angleDeg = opts && (Number.isFinite(opts.angle) ? opts.angle : (Number.isFinite(opts.hachureAngle) ? opts.hachureAngle : DEFAULT_ANGLE));
    const offset = opts && Number.isFinite(opts.offset) ? opts.offset : 0;

    // 1. Collect clean finite vertices, skipping consecutive duplicates
    const clean = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p) continue;
      const x = Array.isArray(p) ? p[0] : p.x;
      const y = Array.isArray(p) ? p[1] : p.y;
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (clean.length > 0) {
        const prev = clean[clean.length - 1];
        if (Math.abs(x - prev[0]) < 1e-6 && Math.abs(y - prev[1]) < 1e-6) continue;
      }
      clean.push([x, y]);
    }
    if (clean.length > 1) {
      const first = clean[0], last = clean[clean.length - 1];
      if (Math.abs(first[0] - last[0]) < 1e-6 && Math.abs(first[1] - last[1]) < 1e-6) {
        clean.pop();
      }
    }
    if (clean.length < 3) return [];

    // 2. Rotate polygon by -rad so scanlines run horizontally
    const rad = (angleDeg * Math.PI) / 180;
    const cosR = Math.cos(-rad);
    const sinR = Math.sin(-rad);
    const cosBack = cosR;
    const sinBack = -sinR;

    const n = clean.length;
    const rx = new Float64Array(n);
    const ry = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const x = clean[i][0], y = clean[i][1];
      rx[i] = x * cosR - y * sinR;
      ry[i] = x * sinR + y * cosR;
    }

    // 3. Build active edge table (ignore horizontal edges; orient ymin < ymax)
    const edges = [];
    let yMinAll = Infinity;
    let yMaxAll = -Infinity;
    for (let i = 0; i < n; i++) {
      const j = i + 1 === n ? 0 : i + 1;
      const y1 = ry[i], y2 = ry[j];
      const dy = y2 - y1;
      if (Math.abs(dy) < 1e-7) continue;
      const x1 = rx[i], x2 = rx[j];
      const islope = (x2 - x1) / dy;
      if (!Number.isFinite(islope)) continue;
      if (y1 < y2) {
        edges.push({ ymin: y1, ymax: y2, xAtYmin: x1, islope });
        if (y1 < yMinAll) yMinAll = y1;
        if (y2 > yMaxAll) yMaxAll = y2;
      } else {
        edges.push({ ymin: y2, ymax: y1, xAtYmin: x2, islope });
        if (y2 < yMinAll) yMinAll = y2;
        if (y1 > yMaxAll) yMaxAll = y1;
      }
    }
    if (edges.length < 2 || !(yMaxAll > yMinAll)) return [];

    edges.sort(function (a, b) {
      if (a.ymin !== b.ymin) return a.ymin - b.ymin;
      if (a.xAtYmin !== b.xAtYmin) return a.xAtYmin - b.xAtYmin;
      return a.ymax - b.ymax;
    });

    // 4. Scan across [yMinAll, yMaxAll) with strict half-open edge interval [ymin, ymax)
    const lines = [];
    const phase = ((offset % gap) + gap) % gap;
    let y = yMinAll + (phase > 1e-4 ? phase : gap * 0.35);
    if (y >= yMaxAll) y = (yMinAll + yMaxAll) * 0.5;

    const xs = [];
    const MAX_SCANLINES = 2048;
    let steps = 0;

    while (y < yMaxAll && steps < MAX_SCANLINES) {
      xs.length = 0;
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.ymin > y) break; // Sorted by ymin
        if (y < e.ymax) {
          const xi = e.xAtYmin + (y - e.ymin) * e.islope;
          if (Number.isFinite(xi)) xs.push(xi);
        }
      }

      if (xs.length >= 2) {
        xs.sort(function (a, b) { return a - b; });
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const x0 = xs[k];
          const x1 = xs[k + 1];
          if (x1 - x0 < 0.25) continue;
          const ax = x0 * cosBack - y * sinBack;
          const ay = x0 * sinBack + y * cosBack;
          const bx = x1 * cosBack - y * sinBack;
          const by = x1 * sinBack + y * cosBack;
          if (Number.isFinite(ax) && Number.isFinite(ay) && Number.isFinite(bx) && Number.isFinite(by)) {
            lines.push([[ax, ay], [bx, by]]);
          }
        }
      }
      y += gap;
      steps++;
    }

    return lines;
  }

  function renderHachureSegments(g, lines, rgb, weight, alpha, bleed, seed, zigzag) {
    if (!lines.length || typeof g.stroke !== 'function') return;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    // Batch strokes into two pressure buckets (light vs firm) for fast offscreen baking & authentic uneven pressure
    for (let bucket = 0; bucket < 2; bucket++) {
      g.beginPath();
      let hasAny = false;
      for (let i = 0; i < lines.length; i++) {
        const s = seed + i * 47 + 13;
        const firm = h1(s + 1) >= 0.45 ? 1 : 0;
        if (firm !== bucket) continue;
        const seg = lines[i];
        let x0 = seg[0][0], y0 = seg[0][1];
        let x1 = seg[1][0], y1 = seg[1][1];
        const dx = x1 - x0, dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        if (len < 0.4) continue;
        const ux = dx / len, uy = dy / len;

        // Playful organic colored-pencil overshoot past stage edges
        const over0 = bleed * (-0.15 + h1(s + 2) * 1.10);
        const over1 = bleed * (-0.15 + h1(s + 3) * 1.10);
        x0 -= ux * over0;
        y0 -= uy * over0;
        x1 += ux * over1;
        y1 += uy * over1;

        const bow = (h1(s + 4) - 0.5) * Math.min(2.0, 0.55 + len * 0.018);
        const mx = (x0 + x1) * 0.5 - uy * bow;
        const my = (y0 + y1) * 0.5 + ux * bow;
        g.moveTo(x0, y0);
        g.quadraticCurveTo(mx, my, x1, y1);
        hasAny = true;
      }
      if (hasAny) {
        g.strokeStyle = rgbaStr(rgb, bucket === 1 ? alpha * 0.88 : alpha * 0.54, bucket === 1 ? 0.90 : 1.06);
        g.lineWidth = Math.max(0.55, bucket === 1 ? weight * 1.08 : weight * 0.78);
        g.stroke();
      }
    }

    // Optional connected back-and-forth colored-pencil zigzag return strokes
    if (zigzag && lines.length >= 2) {
      g.beginPath();
      for (let i = 0; i < lines.length - 1; i++) {
        const a = lines[i];
        const b = lines[i + 1];
        const from = (i & 1) === 0 ? a[1] : a[0];
        const to = (i & 1) === 0 ? b[0] : b[1];
        if (Math.hypot(to[0] - from[0], to[1] - from[1]) > 64) continue;
        g.moveTo(from[0], from[1]);
        g.lineTo(to[0], to[1]);
      }
      g.strokeStyle = rgbaStr(rgb, alpha * 0.34, 1.04);
      g.lineWidth = Math.max(0.5, weight * 0.72);
      g.stroke();
    }
  }

  function hachurePoly(g, pts, hexColor, opts) {
    if (!g || !pts || pts.length < 3 || !hexColor) return;
    if (!isEnabled() && !(opts && opts.force)) return;

    const gap = (opts && Number.isFinite(opts.gap)) ? Math.max(1.2, opts.gap) : 4.5;
    const angle = (opts && Number.isFinite(opts.angle)) ? opts.angle : DEFAULT_ANGLE;
    const weight = (opts && Number.isFinite(opts.weight)) ? Math.max(0.5, opts.weight) : 1.4;
    const bleed = (opts && Number.isFinite(opts.bleed)) ? Math.max(0, opts.bleed) : 2.1;
    const alpha = (opts && Number.isFinite(opts.alpha)) ? clamp(opts.alpha, 0, 1) : 0.68;
    const crossHatch = !!(opts && opts.crossHatch);
    const zigzag = !!(opts && opts.zigzag);
    const underWash = opts && opts.underWash !== undefined ? !!opts.underWash : true;
    const seed = (opts && Number.isFinite(opts.seed)) ? (opts.seed | 0) : 1;
    const composite = (opts && typeof opts.composite === 'string') ? opts.composite : 'multiply';
    const rgb = parseHex(hexColor);

    // 1. Soft dry-media swatch under-wash so static cliffs/landmarks feel velvety & papery
    if (underWash) {
      fillPoly(g, pts, hexColor, {
        seed: seed + 3,
        bleed: bleed * 0.8,
        alpha: alpha * 0.42,
        angle,
        density: 'light',
        scribbleEdges: false,
        composite,
        force: !!(opts && opts.force)
      });
    }

    // 2. Primary RoughJS active-edge scanline hachure pass
    const lines = polygonHachureLines(pts, {
      gap,
      angle,
      offset: h1(seed + 5) * gap
    });

    if (typeof g.save === 'function') g.save();
    try {
      if (composite) g.globalCompositeOperation = composite;
      renderHachureSegments(g, lines, rgb, weight, alpha, bleed, seed, zigzag);

      // 3. Optional secondary lighter cross-hatch pass
      if (crossHatch) {
        const crossLines = polygonHachureLines(pts, {
          gap: gap * 1.45,
          angle: angle + 70,
          offset: h1(seed + 19) * gap
        });
        renderHachureSegments(g, crossLines, rgb, weight * 0.82, alpha * 0.45, bleed * 0.7, seed + 503, false);
      }
    } finally {
      if (typeof g.restore === 'function') g.restore();
    }
  }

  // ---- Broad-Side Colored-Pencil Atmospheric Sky Wash (Offscreen L1 Static Layer) ----
  function skyWash(g, wx0, wy0, ww, wh, topHex, midHex, botHex, seed, opts) {
    if (!g || !Number.isFinite(wx0) || !Number.isFinite(wy0) || !(ww > 0) || !(wh > 0)) return;
    let sNum = 1;
    let extra = opts || null;
    if (seed && typeof seed === 'object') {
      extra = seed;
      sNum = Number.isFinite(seed.seed) ? (seed.seed | 0) : 1;
    } else if (Number.isFinite(seed)) {
      sNum = seed | 0;
    }
    if (!isEnabled() && !(extra && extra.force)) return;

    const bands = [];
    if (topHex) bands.push({ hex: topHex, y0: wy0, y1: wy0 + wh * 0.48, alpha: 0.24 });
    if (midHex) bands.push({ hex: midHex, y0: wy0 + wh * 0.28, y1: wy0 + wh * 0.74, alpha: 0.19 });
    if (botHex) bands.push({ hex: botHex, y0: wy0 + wh * 0.56, y1: wy0 + wh * 0.96, alpha: 0.14 });
    if (!bands.length) return;

    const alphaScale = (extra && Number.isFinite(extra.alpha)) ? clamp(extra.alpha, 0, 2) : 1.0;

    if (typeof g.save === 'function') g.save();
    try {
      g.globalCompositeOperation = (extra && extra.composite) || 'multiply';
      g.lineCap = 'round';

      // Broad horizontal-tilted side-of-pencil sweeps overlapping gently across sky bands
      for (let bi = 0; bi < bands.length; bi++) {
        const band = bands[bi];
        const rgb = parseHex(band.hex);
        const bh = Math.max(8, band.y1 - band.y0);
        const bandSeed = sNum + bi * 317 + 29;

        // Subtle dry-tooth swatch undertone restricted to soft irregular cloud-like sky band
        const pat = getSwatchPattern(g, band.hex, { angle: -18, density: 'light', seed: bi });
        if (pat && typeof g.fill === 'function') {
          if (typeof g.save === 'function') g.save();
          const prevA = Number.isFinite(g.globalAlpha) ? g.globalAlpha : 1;
          g.globalAlpha = prevA * band.alpha * 0.55 * alphaScale;
          g.fillStyle = pat;
          g.beginPath();
          const segs = 8;
          g.moveTo(wx0, band.y0);
          for (let k = 1; k <= segs; k++) {
            const tx = wx0 + (ww * k) / segs;
            const ty = band.y0 + (h1(bandSeed + k * 13) - 0.5) * bh * 0.16;
            g.lineTo(tx, ty);
          }
          for (let k = segs; k >= 0; k--) {
            const tx = wx0 + (ww * k) / segs;
            const ty = band.y1 + (h1(bandSeed + k * 17 + 99) - 0.5) * bh * 0.22;
            g.lineTo(tx, ty);
          }
          g.closePath();
          g.fill();
          if (typeof g.restore === 'function') g.restore();
        }

        // Visible hand-shaded broad colored-pencil sky strokes (leaving cream paper peeking through!)
        const rows = Math.max(4, Math.min(18, Math.round(bh / 8.5)));
        const rowStep = bh / rows;
        for (let r = 0; r < rows; r++) {
          const ry = band.y0 + (r + 0.5) * rowStep;
          // Feather band top and bottom smoothly without hard stripes
          const vNorm = rows > 1 ? r / (rows - 1) : 0.5;
          const feather = Math.sin(vNorm * Math.PI);
          const strokeAlpha = band.alpha * (0.42 + 0.68 * feather) * alphaScale;

          let cursorX = wx0 - 12 + h1(bandSeed + r * 31) * 18;
          let segIdx = 0;
          g.beginPath();
          while (cursorX < wx0 + ww + 10 && segIdx < 24) {
            const s = bandSeed + r * 89 + segIdx * 23;
            const segW = 46 + h1(s + 1) * 64;
            const tilt = (h1(s + 2) - 0.58) * 6.5;
            const yStart = ry + (h1(s + 3) - 0.5) * rowStep * 0.65;
            const yEnd = yStart + tilt;
            const bow = (h1(s + 4) - 0.5) * 4.5;
            g.moveTo(cursorX, yStart);
            g.quadraticCurveTo(cursorX + segW * 0.5, (yStart + yEnd) * 0.5 + bow, cursorX + segW, yEnd);
            cursorX += segW * (0.72 + h1(s + 5) * 0.34);
            segIdx++;
          }
          g.strokeStyle = rgbaStr(rgb, strokeAlpha, 0.96 + (h1(bandSeed + r * 41) - 0.5) * 0.14);
          g.lineWidth = 4.6 + h1(bandSeed + r * 53) * 4.4;
          if (typeof g.stroke === 'function') g.stroke();
        }
      }
    } finally {
      if (typeof g.restore === 'function') g.restore();
    }
  }

  // ---- Selective Tasteful Per-Character Buntstift Palettes (All 11 Fighters + 4 Bosses, Sketches A/B/C) ----
  // 100% matching audited geometry in ink/vector-render.js (ZERO added clothes, Master Hashi hair 100% pure black!)
  const PALETTES = {
    ryu: {
      name: 'THE COP',
      primary: '#355070',    // Navy Blue (Sheriff hat / Patrol cap / SWAT helmet)
      secondary: '#E892A9',  // Frosting Pink (bitten donut frosting)
      tertiary: '#D8A84E',   // Warm Brass (sheriff star / badge / whistle)
      stopRed: '#C9443A',    // STOP sign octagon crimson
      dough: '#D8B384',      // Kraft donut dough & ceramic mug tan
      fx: '#5CA8D6',         // Taser electric cyan sparks
      sketches: [
        { head: '#355070', propA: '#E892A9', propB: '#D8B384', accent: '#D8A84E' }, // Sheriff + Frosted Donut
        { head: '#355070', propA: '#3D4C5E', propB: '#D8A84E', accent: '#C9443A' }, // Patrol + Nightstick + Whistle
        { head: '#2B3E56', propA: '#2E3E52', propB: '#5CA8D6', accent: '#C9443A' }  // SWAT Helmet + Baton + Taser
      ]
    },
    honda: {
      name: 'SGT. BRASS',
      primary: '#5C6F47',    // Olive Drab (steel/tactical helmet & grenade)
      secondary: '#CFA144',  // Brass Gold (ammo belt & ejecting shell casings)
      tertiary: '#8D6242',   // Rifle Walnut (AK-47 stock & handguard)
      gunmetal: '#5A626A',   // Cool slate receiver
      headband: '#B2463D',   // Muted crimson Rambo headband & grenade pin ring
      fx: '#CFA144',
      sketches: [
        { head: '#5C6F47', propA: '#8D6242', propB: '#5A626A', accent: '#CFA144' }, // AK-47 + Steel Helmet
        { head: '#5C6F47', propA: '#5A626A', propB: '#CFA144', accent: '#B2463D' }, // M4A1 + Tactical Goggles
        { head: '#B2463D', propA: '#5A626A', propB: '#CFA144', accent: '#5C6F47' }  // M60 + Rambo Headband
      ]
    },
    blanka: {
      name: 'XENO',
      primary: '#3B5958',    // Muted Teal-Charcoal (dome, ridges, Queen crest, tail blade)
      secondary: '#8DC448',  // Acid Lime (acid glob projectiles & splashes)
      tertiary: '#4A5568',   // Deep Chitin Slate (dorsal spines & tail shadow)
      fx: '#8DC448',
      sketches: [
        { head: '#3B5958', propA: '#4A5568', propB: '#8DC448', accent: '#8DC448' }, // Big Chap
        { head: '#344E52', propA: '#4A5568', propB: '#8DC448', accent: '#8DC448' }, // Warrior Ridges
        { head: '#2F4A4C', propA: '#3B5958', propB: '#8DC448', accent: '#8DC448' }  // Queen Fan-Crest
      ]
    },
    guile: {
      name: 'EL MARIACHI',
      primary: '#C65D3B',    // Terracotta Red (sombrero trim, bandolier)
      secondary: '#C98A4B',  // Warm Guitar Cedar (acoustic / Bajo Sexto body)
      tertiary: '#DFB24C',   // Fiesta Gold (tassels, embroidery, music notes)
      fx: '#DFB24C',
      sketches: [
        { head: '#C65D3B', propA: '#C98A4B', propB: '#DFB24C', accent: '#DFB24C' }, // Fiesta + Dreadnought
        { head: '#C65D3B', propA: '#464E58', propB: '#DFB24C', accent: '#DFB24C' }, // Charro + Star-Inlay Guitar
        { head: '#B34C2F', propA: '#C98A4B', propB: '#C65D3B', accent: '#DFB24C' }  // Outlaw + Bajo Sexto + Bandolier
      ]
    },
    ken: {
      name: 'BONES',
      primary: '#EFE6CF',    // Cream Ivory (skull brow, jaw, ribcage, bone clubs)
      secondary: '#A94442',  // Dusty Crimson (scar notch, gothic crest, socket shadow rim)
      tertiary: '#7D858C',   // Weathered Slate (bone shading)
      fx: '#C9A86A',         // Soft ochre dust clouds
      sketches: [
        { head: '#EFE6CF', propA: '#EFE6CF', propB: '#7D858C', accent: '#A94442' }, // Classic + Femur
        { head: '#EFE6CF', propA: '#E8DEC5', propB: '#A94442', accent: '#A94442' }, // Scarred + Spiked Tibia
        { head: '#E8DEC5', propA: '#EFE6CF', propB: '#A94442', accent: '#7D858C' }  // Gothic + Rib-Scythe
      ]
    },
    chunli: {
      name: 'GRANNY PEARL',
      primary: '#825174',    // Warm Plum (Sunday hat, kiss-lock handbag)
      secondary: '#C89E6C',  // Kraft Paper Tan (grocery bag, woven tote)
      tertiary: '#739E5C',   // Celery Green
      rose: '#D87A88',       // Rose flower & yarn ball
      baguette: '#D4A159',   // Golden baguette crust
      milk: '#8BB1C9',       // Pale-blue milk carton
      silver: '#8FA3B5',     // Beehive silver-blue tint
      fish: '#5B9196',       // Teal market fish tail
      fx: '#DFB24C',         // Spinning gold coins
      sketches: [
        { head: '#C892B0', propA: '#C89E6C', propB: '#739E5C', accent: '#D4A159' }, // Bakery Curlers + Kraft Bag
        { head: '#825174', propA: '#825174', propB: '#D87A88', accent: '#D87A88' }, // Sunday Flower Hat + Handbag
        { head: '#8FA3B5', propA: '#C89E6C', propB: '#5B9196', accent: '#DFB24C' }  // Beehive + Market Tote
      ]
    },
    zangief: {
      name: 'THE SLUMP',
      primary: '#4F7D82',    // Faded Thrift-Store Teal (beanie / trucker cap / hood)
      secondary: '#C94B47',  // Soda Cup Red
      tertiary: '#B88642',   // Bottle Amber
      canBlue: '#7C92A3',    // Muted blue-silver tallboy can
      bagTan: '#C4A573',     // Paper bag wrap
      fx: '#B88642',
      sketches: [
        { head: '#4F7D82', propA: '#C94B47', propB: '#8FA6A8', accent: '#C94B47' }, // Beanie + Crushed Soda Cup
        { head: '#4F7D82', propA: '#7C92A3', propB: '#C94B47', accent: '#7C92A3' }, // Trucker Cap + Tallboy Can
        { head: '#476E73', propA: '#C4A573', propB: '#B88642', accent: '#B88642' }  // Oversized Hood + Paper-Bag Bottle
      ]
    },
    dhalsim: {
      name: 'PROF. HAWK',
      primary: '#B6946A',    // Tweed Tan (wheelchair backrest & headrest)
      secondary: '#B94442',  // Crimson Hub (monster tires & tank rollers)
      tertiary: '#6D8296',   // Steel Blue (twin bolted robo-fists)
      chalk: '#68A89A',      // Chalk Mint (speech-synth waveform & E=mc2 arcs)
      gold: '#DFB24C',       // Dean mortarboard tassel
      fx: '#68A89A',
      sketches: [
        { head: '#B6946A', propA: '#B94442', propB: '#6D8296', accent: '#68A89A' }, // Lab + Monster Wheelchair
        { head: '#D8D4C8', propA: '#B94442', propB: '#6D8296', accent: '#68A89A' }, // Einstein + Spiked Hubs
        { head: '#3F4A59', propA: '#B94442', propB: '#6D8296', accent: '#DFB24C' }  // Dean Mortarboard + Tank Treads
      ]
    },
    nib: {
      name: 'MASTER HASHI',
      primary: '#3B527A',    // Deep Indigo (kasa chin tie, ronin headband)
      secondary: '#CFAF6E',  // Warm Bamboo (kasa hat, bamboo chopsticks)
      tertiary: '#C84A3C',   // Vermilion Seal (lacquer brush collar, Iaido slash edge)
      blush: '#E59EAD',      // Cherry blossom petals
      iron: '#606A75',       // Iron chopsticks
      fx: '#C84A3C',
      preservePureBlackHair: true, // HARD RULE: hair stays 100% pure black ink!
      sketches: [
        { head: null,      propA: '#CFAF6E', propB: '#C84A3C', accent: '#E59EAD' }, // Topknot (PURE BLACK HAIR!) + Bamboo Chopsticks
        { head: '#CFAF6E', propA: '#606A75', propB: '#3B527A', accent: '#E59EAD' }, // Woven Kasa Hat + Iron Chopsticks
        { head: '#3B527A', propA: '#C84A3C', propB: '#3B527A', accent: '#E59EAD' }  // Ronin Headband (PURE BLACK HAIR!) + Brush
      ]
    },
    bored: {
      name: 'BORED GUY',
      primary: '#C9BC9E',    // Office Beige (watch dial, washed-out mug)
      secondary: '#5B7A99',  // Dull Desk Blue (crooked necktie, mug trim)
      tertiary: '#D13B38',   // DMV Stamp Red (stamp pad, JUDGE 1-9, 9! bell flare)
      strap: '#8C7258',      // Office watch strap
      clipboard: '#C4A573',  // Kraft clipboard
      fx: '#D13B38',
      sketches: [
        { head: null, propA: '#8C7258', propB: '#C9BC9E', accent: '#D13B38' }, // Office Wristwatch
        { head: null, propA: '#C9BC9E', propB: '#5B7A99', accent: '#D13B38' }, // Bedhead + '...' Mug
        { head: null, propA: '#5B7A99', propB: '#C4A573', accent: '#D13B38' }  // Crooked Necktie + DMV Clipboard
      ]
    },
    robber: {
      name: 'THE BURGLAR',
      primary: '#4C545E',    // Charcoal Slate (beanie / newsboy cap / ski mask; bandit mask stays crisp black)
      secondary: '#C4A573',  // Burlap Tan ($ loot sack)
      tertiary: '#68A66D',   // Mint Dollar Green ($ emblem & cash bills)
      duffel: '#3B506B',     // Diamond heist duffel slate-navy
      diamond: '#8ED0E0',    // Pale cyan diamond
      fx: '#68A66D',
      sketches: [
        { head: '#4C545E', propA: '#C4A573', propB: '#68A66D', accent: '#68A66D' }, // Knit Beanie + $ Burlap Sack
        { head: '#4C545E', propA: '#C4A573', propB: '#68A66D', accent: '#DFB24C' }, // Newsboy Cap + Cash+Gold Sack
        { head: '#444C56', propA: '#3B506B', propB: '#8ED0E0', accent: '#68A66D' }  // Ski Mask + Diamond Duffel
      ]
    },
    neo: {
      name: 'NEO-01',
      primary: '#E6E2D6',    // Knit Cream Home-Robot Shell
      secondary: '#48A2D6',  // Clean Smart-LED Cyan
      tertiary: '#7C8A98',   // Brushed Alloy
      fx: '#48A2D6',
      sketches: [
        { head: '#E6E2D6', propA: '#7C8A98', propB: '#48A2D6', accent: '#48A2D6' },
        { head: '#D8CFC2', propA: '#6BA8D6', propB: '#C8A674', accent: '#48A2D6' },
        { head: '#C8D0D8', propA: '#7A8C9C', propB: '#E07B32', accent: '#E07B32' }
      ]
    },
    bolt: {
      name: 'THE BOLT-MAN',
      primary: '#6E7F8A',    // Pressurized Steel Tank Slate
      secondary: '#C8CFD4',  // Silver Lucky Quarter
      tertiary: '#4A535C',   // West Texas Shadow
      fx: '#6E7F8A',
      preservePureBlackHair: true,
      sketches: [
        { head: null, propA: '#6E7F8A', propB: '#C8CFD4', accent: '#C8CFD4' },
        { head: null, propA: '#5D6E7E', propB: '#DFB24C', accent: '#DFB24C' },
        { head: null, propA: '#7A848E', propB: '#B85042', accent: '#B85042' }
      ]
    },
    kuro: {
      name: 'KURO',
      primary: '#C64038',    // Crimson Hachimaki Headband
      secondary: '#2B2B2B',  // Black Belt Obi
      tertiary: '#DFB24C',   // Gold Dojo Stamp
      fx: '#C64038',
      preservePureBlackHair: true,
      sketches: [
        { head: '#C64038', propA: '#2B2B2B', propB: '#C64038', accent: '#C64038' },
        { head: '#3E5E82', propA: '#2B2B2B', propB: '#DFB24C', accent: '#3E5E82' },
        { head: '#4E545A', propA: '#2B2B2B', propB: '#C64038', accent: '#DFB24C' }
      ]
    },
    roller: {
      name: 'HIGH ROLLER',
      primary: '#C64038',    // Casino Felt Crimson
      secondary: '#DFB24C',  // Jackpot 777 Gold
      tertiary: '#4A8C64',   // Poker Table Emerald
      fx: '#DFB24C',
      sketches: [
        { head: '#4A8C64', propA: '#C64038', propB: '#DFB24C', accent: '#DFB24C' },
        { head: '#3B424C', propA: '#C64038', propB: '#DFB24C', accent: '#C64038' },
        { head: '#C64038', propA: '#DFB24C', propB: '#4A8C64', accent: '#DFB24C' }
      ]
    },
    bubba: {
      name: 'BUBBA',
      primary: '#C64038',    // Classic Red Trucker Cap
      secondary: '#E06B2E',  // Backyard Dirt & Rust Orange
      tertiary: '#A87042',   // Hardwood Shovel Handle
      fx: '#E06B2E',
      sketches: [
        { head: '#C64038', propA: '#8A96A2', propB: '#A87042', accent: '#C64038' },
        { head: '#486788', propA: '#8A96A2', propB: '#A87042', accent: '#486788' },
        { head: '#6C7D5A', propA: '#D46042', propB: '#A87042', accent: '#6C7D5A' }
      ]
    },
    janitor: {
      name: 'APOLLO',
      primary: '#7AA0B8',    // Retro Astro-Suit Blue
      secondary: '#56B8A2',  // Zero-G Soap Mint
      tertiary: '#E07B32',   // Jetpack Exhaust Orange
      fx: '#E07B32',
      sketches: [
        { head: '#9CC6DE', propA: '#56B8A2', propB: '#E07B32', accent: '#E07B32' },
        { head: '#DFB24C', propA: '#7AA0B8', propB: '#E07B32', accent: '#DFB24C' },
        { head: '#8ED0E0', propA: '#C64038', propB: '#E07B32', accent: '#8ED0E0' }
      ]
    },
    bride: {
      name: 'THE BRIDE',
      primary: '#E4B82E',    // Iconic Jumpsuit Mustard Gold
      secondary: '#C64038',  // Hanzo Crimson Accent
      tertiary: '#5D6E7E',   // Cold Katana Steel
      fx: '#E4B82E',
      sketches: [
        { head: '#E4B82E', propA: '#E4B82E', propB: '#5D6E7E', accent: '#E4B82E' },
        { head: '#C8A878', propA: '#C64038', propB: '#5D6E7E', accent: '#C64038' },
        { head: '#3E4650', propA: '#E4B82E', propB: '#C64038', accent: '#E4B82E' }
      ]
    },
    ash: {
      name: 'CHAINSAW ASH',
      primary: '#C64038',    // Iconic Red Chainsaw Casing
      secondary: '#E07030',  // Boomstick Spark Orange
      tertiary: '#A66F42',   // Walnut Boomstick Stock
      fx: '#C64038',
      preservePureBlackHair: true,
      sketches: [
        { head: null, propA: '#C64038', propB: '#A66F42', accent: '#C64038' },
        { head: '#5E6872', propA: '#C64038', propB: '#E07030', accent: '#E07030' },
        { head: null, propA: '#8E483C', propB: '#DFB24C', accent: '#DFB24C' }
      ]
    },
    rocky: {
      name: 'THE UNDERDOG',
      primary: '#C64038',    // Classic Crimson Boxing Gloves
      secondary: '#9AA0A6',  // Training Sweatshirt Gray Hood
      tertiary: '#DFB24C',   // Championship Belt Gold
      fx: '#C64038',
      sketches: [
        { head: null, propA: '#C64038', propB: '#DFB24C', accent: '#C64038' },
        { head: '#9AA0A6', propA: '#C64038', propB: '#DFB24C', accent: '#C64038' },
        { head: null, propA: '#B55242', propB: '#DFB24C', accent: '#DFB24C' }
      ]
    },
    knight: {
      name: 'BUCKET KNIGHT',
      primary: '#8A96A2',    // Galvanized Pail Steel
      secondary: '#B4BCC4',  // Rolled Tin Bucket Rim
      tertiary: '#8C5E3C',   // Morningstar Oak Haft
      fx: '#DFB24C',
      sketches: [
        { head: '#9AA6B2', propA: '#7E8A96', propB: '#8C5E3C', accent: '#8A96A2' },
        { head: '#748292', propA: '#687686', propB: '#C64038', accent: '#C64038' },
        { head: '#A6784C', propA: '#7E8A96', propB: '#8C5E3C', accent: '#A6784C' }
      ]
    },
    news: {
      name: 'NEWSPAPER MAN',
      primary: '#6A7B8E',    // 1930s Newsboy Wool Cap Slate
      secondary: '#E4D8B8',  // Warm Newsprint Broadsheet Cream
      tertiary: '#B88A56',   // Canvas Delivery Satchel Tan
      fx: '#DFB24C',
      sketches: [
        { head: '#6A7B8E', propA: '#E4D8B8', propB: '#B88A56', accent: '#6A7B8E' },
        { head: '#7D6A58', propA: '#E4D8B8', propB: '#C64038', accent: '#C64038' },
        { head: '#5E7C68', propA: '#E4D8B8', propB: '#B88A56', accent: '#5E7C68' }
      ]
    },
    caveman: {
      name: 'CAVEMAN',
      primary: '#8D8070',    // Chipped Prehistoric Flint Stone
      secondary: '#B8743E',  // Sabretooth Pelt Ochre
      tertiary: '#C99B63',   // Prehistoric Bone & Cave Clay
      fx: '#B8743E',
      preservePureBlackHair: true,
      sketches: [
        { head: null, propA: '#8D8070', propB: '#B8743E', accent: '#B8743E' },
        { head: null, propA: '#7A6E62', propB: '#C66A36', accent: '#C66A36' },
        { head: null, propA: '#948676', propB: '#B8743E', accent: '#C99B63' }
      ]
    },
    swatter: {
      name: 'SWATTER GRAN',
      primary: '#E06B58',    // Bright Plastic Fliegenklatsche Coral Red
      secondary: '#76A89C',  // Floral Sunroom Apron Sage
      tertiary: '#D9C284',   // Vintage Spectacles & Slippers Gold
      fx: '#E06B58',
      sketches: [
        { head: '#CFD2D6', propA: '#E06B58', propB: '#76A89C', accent: '#E06B58' },
        { head: '#D8B2C2', propA: '#E2B83B', propB: '#56A4CC', accent: '#E2B83B' },
        { head: '#C8A886', propA: '#6E9A76', propB: '#D47B6A', accent: '#6E9A76' }
      ]
    },
    ronin: {
      name: 'KENSEI',
      primary: '#3D5673',    // Classic Indigo Samurai Hakama Blue
      secondary: '#C64038',  // Vermilion Tsuka-Ito Hilt Wrap & Tassel
      tertiary: '#CFA144',   // Ornate Brass Tsuba Guard & Kabuto Crest
      fx: '#C64038',
      preservePureBlackHair: true,
      sketches: [
        { head: null, propA: '#C64038', propB: '#3D5673', accent: '#3D5673' },
        { head: '#3D5673', propA: '#CFA144', propB: '#C64038', accent: '#CFA144' },
        { head: '#B89A6A', propA: '#3D5673', propB: '#C64038', accent: '#B89A6A' }
      ]
    },
    axeman: {
      name: 'TINY AXE',
      primary: '#8694A2',    // Colossal Forged Iron Great-Axe Steel
      secondary: '#B8543C',  // Scrappy Flannel / Viking Crimson
      tertiary: '#9A6B44',   // Massive Oak Axe Handle Timber
      fx: '#B8543C',
      sketches: [
        { head: '#8E9AA6', propA: '#8694A2', propB: '#9A6B44', accent: '#B8543C' },
        { head: '#C64038', propA: '#94A2AE', propB: '#9A6B44', accent: '#C64038' },
        { head: '#484A50', propA: '#788490', propB: '#8C5C38', accent: '#B8543C' }
      ]
    },
    monkey: {
      name: 'BONGO',
      primary: '#C84238',    // Cheeky Jungle Bandana Red
      secondary: '#DFBE94',  // Warm Monkey Snout Tan
      tertiary: '#E4C244',   // Golden Ripe Banana Yellow
      fx: '#E4C244',
      sketches: [
        { head: '#8C5B34', propA: '#E4C244', propB: '#C84238', accent: '#E4C244' },
        { head: '#7E502E', propA: '#E4C244', propB: '#4E8E5A', accent: '#E4C244' },
        { head: '#8C5B34', propA: '#48A2D6', propB: '#3B78A8', accent: '#48A2D6' }
      ]
    },
    ninja: {
      name: 'KAGE',
      primary: '#C63A34',    // Shinobi Headband & Scarf Crimson
      secondary: '#A8B8C8',  // Razor Twin-Tanto Cold Steel
      tertiary: '#323846',   // Midnight Shinobi Ink Navy
      fx: '#C63A34',
      sketches: [
        { head: '#282C38', propA: '#C63A34', propB: '#A8B8C8', accent: '#C63A34' },
        { head: '#282C38', propA: '#D8584A', propB: '#E2D8C8', accent: '#D8584A' },
        { head: '#343A4A', propA: '#C63A34', propB: '#F2EEE6', accent: '#C63A34' }
      ]
    },
    paladin: {
      name: 'SIR VALIANT',
      primary: '#33588A',    // Royal Citadel Banner Blue
      secondary: '#D6B254',  // Forged Brass Crossguard & Heraldic Gold
      tertiary: '#B6C2CE',   // Polished European Greatsword Steel
      fx: '#D6B254',
      sketches: [
        { head: '#98A4B2', propA: '#33588A', propB: '#D6B254', accent: '#33588A' },
        { head: '#A6B0BA', propA: '#B83A32', propB: '#D6B254', accent: '#B83A32' },
        { head: '#3C404A', propA: '#7A3842', propB: '#C8A652', accent: '#7A3842' }
      ]
    },
    priest: {
      name: 'FATHER INK',
      primary: '#D8AE42',    // Radiant Cathedral Gold Cross & Halo
      secondary: '#8C6239',  // Warm Cloister Friar Oak & Tonsure Brown
      tertiary: '#E8D27A',   // Miracle Air-Walk Light
      fx: '#D8AE42',
      sketches: [
        { head: '#7D5836', propA: '#D8AE42', propB: '#8C6239', accent: '#D8AE42' },
        { head: '#EAE2CC', propA: '#D8AE42', propB: '#8E3844', accent: '#D8AE42' },
        { head: '#3A3A40', propA: '#C8A248', propB: '#524844', accent: '#D8AE42' }
      ]
    },
    shaolin: {
      name: 'MASTER BO',
      primary: '#D07A30',    // Temple Saffron Monk Orange
      secondary: '#B8B468',  // Natural Sun-Cured Bamboo Culm
      tertiary: '#D8AE42',   // Temple Gold Circlet & Prayer Beads
      fx: '#D07A30',
      sketches: [
        { head: '#D8B894', propA: '#B8B468', propB: '#D07A30', accent: '#D07A30' },
        { head: '#E6DFD2', propA: '#C6B472', propB: '#C46E2E', accent: '#D8AE42' },
        { head: '#D8AE42', propA: '#9BA862', propB: '#D8AE42', accent: '#D8AE42' }
      ]
    },
    kaze: {
      name: 'KAZE',
      primary: '#4A7C7E',    // Gale Jade-Teal Wind Slash
      secondary: '#D6B87A',  // Woven Straw Ronin Kasa Hat
      tertiary: '#B0C0CC',   // Surgical Kunai Steel
      fx: '#4A7C7E',
      sketches: [
        { head: '#D6B87A', propA: '#4A7C7E', propB: '#B0C0CC', accent: '#4A7C7E' },
        { head: '#3A424E', propA: '#C64A3E', propB: '#B0C0CC', accent: '#C64A3E' },
        { head: '#504C58', propA: '#785090', propB: '#D0D6DC', accent: '#785090' }
      ]
    },
    batter: {
      name: 'SLUGGER CASEY',
      primary: '#C64038',    // Sandlot Pennant Red
      secondary: '#C89254',  // Ashwood Slugger Bat
      tertiary: '#325A92',   // Home-Team Navy Cap
      fx: '#C64038',
      sketches: [
        { head: '#325A92', propA: '#C89254', propB: '#C64038', accent: '#C64038' },
        { head: '#C64038', propA: '#A8B6C4', propB: '#E2C04E', accent: '#325A92' },
        { head: '#3A6B4C', propA: '#D2A462', propB: '#E2C04E', accent: '#3A6B4C' }
      ]
    },
    buster: {
      name: 'CLOUDBLADE',
      primary: '#2A93D5',    // Mako Limit-Break Cyan
      secondary: '#788898',  // Riveted Buster Slab Steel
      tertiary: '#E6C24C',   // Spiky SOLDIER Gold Hair
      fx: '#2A93D5',
      sketches: [
        { head: '#E6C24C', propA: '#788898', propB: '#2A93D5', accent: '#2A93D5' },
        { head: '#3A3E48', propA: '#5A6878', propB: '#4AC678', accent: '#4AC678' },
        { head: '#E6C24C', propA: '#3A424E', propB: '#D85A48', accent: '#2A93D5' }
      ]
    },
    aegis: {
      name: 'SIR AEGIS',
      primary: '#33588A',    // Royal Bastion Cobalt
      secondary: '#BCC8D4',  // Polished Steel Heater Shield
      tertiary: '#D8AE42',   // Heraldic Gold Rim & Crest
      fx: '#33588A',
      sketches: [
        { head: '#BCC8D4', propA: '#33588A', propB: '#D8AE42', accent: '#33588A' },
        { head: '#D8AE42', propA: '#9E3430', propB: '#E8D8A8', accent: '#9E3430' },
        { head: '#505862', propA: '#386B52', propB: '#D8AE42', accent: '#386B52' }
      ]
    },
    lancer: {
      name: 'SIR LANCE',
      primary: '#C4322B',    // Tournament Pennant Crimson
      secondary: '#C6D2DC',  // Spiraled Jousting Lance Steel
      tertiary: '#D6B254',   // Gilded Barbute Trim
      fx: '#C4322B',
      sketches: [
        { head: '#C6D2DC', propA: '#C4322B', propB: '#D6B254', accent: '#C4322B' },
        { head: '#485260', propA: '#3668A2', propB: '#C6D2DC', accent: '#3668A2' },
        { head: '#D6B254', propA: '#6E3C8C', propB: '#E6DEC8', accent: '#6E3C8C' }
      ]
    },
    noir: {
      name: 'MARV NOIR',
      primary: '#C4322B',    // Sin City Selective Crimson Tie
      secondary: '#1C1C1E',  // Pitch Noir Trenchcoat & Fedora
      tertiary: '#E8E6E0',   // Stark White Rim-Lit Bandages
      fx: '#C4322B',
      sketches: [
        { head: '#1C1C1E', propA: '#C4322B', propB: '#E8E6E0', accent: '#C4322B' },
        { head: '#2B2B2E', propA: '#E8B838', propB: '#E8E6E0', accent: '#E8B838' },
        { head: '#141416', propA: '#C4322B', propB: '#B6B4AE', accent: '#C4322B' }
      ]
    },
    sniper: {
      name: 'DEADEYE',
      primary: '#C4322B',    // Live Targeting Laser Crimson
      secondary: '#5D6E52',  // Ghillie Hood Olive Drab
      tertiary: '#48525C',   // Anti-Materiel Rifle Gunmetal
      fx: '#C4322B',
      sketches: [
        { head: '#5D6E52', propA: '#48525C', propB: '#C4322B', accent: '#C4322B' },
        { head: '#C6BA9E', propA: '#54585E', propB: '#C4322B', accent: '#C4322B' },
        { head: '#343C46', propA: '#283038', propB: '#3AD46A', accent: '#3AD46A' }
      ]
    },
    kingpin: {
      name: 'THE KINGPIN',
      primary: '#6A3E8C',    // Underworld Royal Purple Ascot
      secondary: '#F4F2EC',  // Massive White Double-Breasted Suit
      tertiary: '#88DCF4',   // Diamond Cane Head
      fx: '#6A3E8C',
      sketches: [
        { head: '#E6D2BE', propA: '#F4F2EC', propB: '#6A3E8C', accent: '#88DCF4' },
        { head: '#E6D2BE', propA: '#2A2A2E', propB: '#C4322B', accent: '#D8AE42' },
        { head: '#E6D2BE', propA: '#D8D4C8', propB: '#385886', accent: '#88DCF4' }
      ]
    },
    whip: {
      name: 'VEX CHAIN',
      primary: '#8B3E3E',    // Vampire-Hunter Cloak Wine
      secondary: '#6C7884',  // Forged Iron Chain Links
      tertiary: '#D4B058',   // Sickle-Spike Brass
      fx: '#8B3E3E',
      sketches: [
        { head: '#8B3E3E', propA: '#6C7884', propB: '#D4B058', accent: '#8B3E3E' },
        { head: '#3A4658', propA: '#8C9AA8', propB: '#56B8D6', accent: '#56B8D6' },
        { head: '#383A40', propA: '#585C66', propB: '#C4322B', accent: '#C4322B' }
      ]
    },
    breacher: {
      name: 'SGT. BREACH',
      primary: '#4A5D6E',    // SWAT Ballistic Slate Blue
      secondary: '#3C4248',  // Riot Shield & Pump Shotgun Steel
      tertiary: '#E6B83E',   // Flashbang Warning Yellow
      fx: '#E6B83E',
      sketches: [
        { head: '#4A5D6E', propA: '#3C4248', propB: '#E6B83E', accent: '#4A5D6E' },
        { head: '#5E6850', propA: '#444842', propB: '#E07A32', accent: '#5E6850' },
        { head: '#2E3238', propA: '#5A626C', propB: '#C4322B', accent: '#C4322B' }
      ]
    },
    demoman: {
      name: 'SAPPER BOOM',
      primary: '#D86628',    // Blast-Cone Flame Orange
      secondary: '#62704E',  // Sapper Olive Helmet & RPG
      tertiary: '#C4322B',   // C4 Blinking Detonator LED
      fx: '#D86628',
      sketches: [
        { head: '#62704E', propA: '#D86628', propB: '#C4322B', accent: '#D86628' },
        { head: '#A68E68', propA: '#C64038', propB: '#E6C24C', accent: '#C64038' },
        { head: '#444A52', propA: '#E08A2E', propB: '#C4322B', accent: '#E08A2E' }
      ]
    },
    recon: {
      name: 'GHOST OPS',
      primary: '#3CD26A',    // Tri-Lens NVG Phosphor Green
      secondary: '#2E3640',  // Stealth Ops Matte Charcoal
      tertiary: '#8FA2B2',   // Titanium Karambit & Drone
      fx: '#3CD26A',
      sketches: [
        { head: '#2E3640', propA: '#3CD26A', propB: '#8FA2B2', accent: '#3CD26A' },
        { head: '#424E58', propA: '#42B6E6', propB: '#A6B6C4', accent: '#42B6E6' },
        { head: '#565246', propA: '#E6A832', propB: '#7E868E', accent: '#E6A832' }
      ]
    },
    elektra: {
      name: 'ELEKTRA',
      primary: '#C4322B',    // Signature Crimson Bandana & Ribbons
      secondary: '#C6D0DA',  // Gleaming Twin 3-Prong Sai Steel
      tertiary: '#262224',   // Flowing Jet-Black Assassin Hair
      fx: '#C4322B',
      sketches: [
        { head: '#C4322B', propA: '#C6D0DA', propB: '#C4322B', accent: '#C4322B' },
        { head: '#E6E4DE', propA: '#B8C4D0', propB: '#C4322B', accent: '#C4322B' },
        { head: '#242428', propA: '#C4322B', propB: '#D8AE42', accent: '#C4322B' }
      ]
    },
    samus: {
      name: 'SAMUS INK',
      primary: '#E07A28',    // Varia Suit Solar Orange Pauldrons
      secondary: '#C4382B',  // Iconic Bounty Helmet Crimson
      tertiary: '#38B872',   // Arm Cannon & T-Visor Emerald
      fx: '#2A93D5',
      sketches: [
        { head: '#C4382B', propA: '#E07A28', propB: '#38B872', accent: '#2A93D5' },
        { head: '#6E489E', propA: '#546496', propB: '#3AC8D8', accent: '#3AC8D8' },
        { head: '#343A44', propA: '#2A3038', propB: '#48D4F0', accent: '#48D4F0' }
      ]
    },
    yogamom: {
      name: 'YOGA MOM',
      primary: '#3B96C8',    // Wii Fit Studio Sky Blue
      secondary: '#D8AE42',  // Deep Breathing & Sun Salutation Gold
      tertiary: '#68B878',   // Yoga Mat Sage Mint
      fx: '#D8AE42',
      sketches: [
        { head: '#3A3430', propA: '#3B96C8', propB: '#D8AE42', accent: '#3B96C8' },
        { head: '#8A5634', propA: '#68B878', propB: '#E6B848', accent: '#68B878' },
        { head: '#C69648', propA: '#C4586E', propB: '#D8AE42', accent: '#C4586E' }
      ]
    },
    // 4 Circuit Bosses
    balrog: {
      name: 'BRICK',
      primary: '#B55242',    // Brick Red (boxing gloves & pit trim)
      secondary: '#8F6849',  // Worn Leather
      tertiary: '#CFA144',   // Championship Brass
      fx: '#B55242',
      sketches: [
        { head: '#B55242', propA: '#B55242', propB: '#8F6849', accent: '#CFA144' },
        { head: '#9E4538', propA: '#B55242', propB: '#CFA144', accent: '#8F6849' },
        { head: '#8F6849', propA: '#B55242', propB: '#CFA144', accent: '#B55242' }
      ]
    },
    vega: {
      name: 'SHEAR',
      primary: '#5D6E7E',    // Shear Steel Blue (bowie blade sheen & hat)
      secondary: '#8F6849',  // Canyon Leather
      tertiary: '#C9443A',   // Mesa Crimson scarf/sparks
      fx: '#5D6E7E',
      sketches: [
        { head: '#5D6E7E', propA: '#5D6E7E', propB: '#8F6849', accent: '#C9443A' },
        { head: '#4E5E6E', propA: '#5D6E7E', propB: '#C9443A', accent: '#8F6849' },
        { head: '#8F6849', propA: '#5D6E7E', propB: '#CFA144', accent: '#C9443A' }
      ]
    },
    sagat: {
      name: 'KEYSTONE',
      primary: '#B88A44',    // Keystone Ochre/Brass (hat band & lantern)
      secondary: '#8F6849',  // Timber Leather (eyepatch & trim)
      tertiary: '#C95A3A',   // Ember Red bandana/sparks
      fx: '#CFA144',
      sketches: [
        { head: '#B88A44', propA: '#8F6849', propB: '#B88A44', accent: '#C95A3A' },
        { head: '#C95A3A', propA: '#8F6849', propB: '#CFA144', accent: '#B88A44' },
        { head: '#8F6849', propA: '#B88A44', propB: '#C95A3A', accent: '#CFA144' }
      ]
    },
    bison: {
      name: 'VELLUM',
      primary: '#6F5A82',    // Vellum Plum (press hat band & coat trim)
      secondary: '#CFA144',  // Press Brass (monocle & clockwork)
      tertiary: '#B5443C',   // Headline Crimson
      fx: '#6F5A82',
      sketches: [
        { head: '#6F5A82', propA: '#CFA144', propB: '#6F5A82', accent: '#B5443C' },
        { head: '#5E4B70', propA: '#CFA144', propB: '#B5443C', accent: '#6F5A82' },
        { head: '#6F5A82', propA: '#B5443C', propB: '#CFA144', accent: '#CFA144' }
      ]
    },
    inkgoblin: {
      name: 'SCRIBBLE IMP',
      primary: '#6E8F4E',    // Scribble Acid-Moss Green
      secondary: '#D9A74A',  // Pencil Wood Yellow
      tertiary: '#D46878',   // Pencil Eraser Pink
      fx: '#6E8F4E',
      sketches: [
        { head: '#6E8F4E', propA: '#D9A74A', propB: '#D46878', accent: '#6E8F4E' },
        { head: '#82789A', propA: '#D9A74A', propB: '#D46878', accent: '#82789A' },
        { head: '#B86A4A', propA: '#D9A74A', propB: '#D46878', accent: '#B86A4A' }
      ]
    },
    bouncer: {
      name: 'IRON BOUNCER',
      primary: '#3C444D',    // Charcoal Suit & Shades
      secondary: '#C9A044',  // Brass Stanchion Pole
      tertiary: '#A83838',   // Velvet Rope Crimson
      fx: '#C9A044',
      sketches: [
        { head: '#3C444D', propA: '#C9A044', propB: '#A83838', accent: '#C9A044' },
        { head: '#4B4A46', propA: '#C9A044', propB: '#3E5E7C', accent: '#A83838' },
        { head: '#3C444D', propA: '#A83838', propB: '#C9A044', accent: '#3C444D' }
      ]
    },
    shadowink: {
      name: 'INK PHANTOM',
      primary: '#2A2838',    // Midnight Ink Shade
      secondary: '#7B4E8A',  // Violet Ink Drift
      tertiary: '#C94452',   // Crimson Razor Glint
      fx: '#7B4E8A',
      sketches: [
        { head: '#2A2838', propA: '#7B4E8A', propB: '#C94452', accent: '#7B4E8A' },
        { head: '#24303D', propA: '#4E7B8A', propB: '#C94452', accent: '#4E7B8A' },
        { head: '#36242E', propA: '#C94452', propB: '#7B4E8A', accent: '#C94452' }
      ]
    },
    boss_king: {
      name: 'KING BLOT',
      primary: '#B53838',    // Royal Monarch Crimson Cape
      secondary: '#DCA93C',  // Royal Crown & Scepter Gold
      tertiary: '#384664',   // Royal Fountain-Pen Ink Blue
      fx: '#DCA93C',
      sketches: [
        { head: '#DCA93C', propA: '#B53838', propB: '#384664', accent: '#DCA93C' },
        { head: '#DCA93C', propA: '#64386E', propB: '#B53838', accent: '#DCA93C' },
        { head: '#C8A658', propA: '#384664', propB: '#B53838', accent: '#B53838' }
      ]
    },
    boss_mecha: {
      name: 'TITAN MK-IV',
      primary: '#7D8996',    // Riveted Scrap-Iron Steel
      secondary: '#D97B34',  // Reactor Core Amber
      tertiary: '#C43B32',   // Caution Stripe Red
      fx: '#D97B34',
      sketches: [
        { head: '#7D8996', propA: '#D97B34', propB: '#C43B32', accent: '#D97B34' },
        { head: '#687A6A', propA: '#D97B34', propB: '#C9A044', accent: '#C43B32' },
        { head: '#8A7E72', propA: '#C43B32', propB: '#D97B34', accent: '#D97B34' }
      ]
    },
    boss_reaper: {
      name: 'LORD ERASER',
      primary: '#D9708C',    // Iconic Rubber Eraser Pink
      secondary: '#5278A8',  // Iconic Rubber Eraser Blue End
      tertiary: '#343642',   // Wraith Sketchbook Cloak
      fx: '#D9708C',
      sketches: [
        { head: '#D9708C', propA: '#5278A8', propB: '#343642', accent: '#D9708C' },
        { head: '#5278A8', propA: '#D9708C', propB: '#343642', accent: '#5278A8' },
        { head: '#D9708C', propA: '#343642', propB: '#5278A8', accent: '#D9708C' }
      ]
    }
  };

  // Precompute all 15 characters x 3 sketches so getCharPalette() is ZERO-allocation at 60 FPS!
  const RESOLVED_CHAR_PALETTES = Object.create(null);
  const DEFAULT_CHAR_PALETTE = Object.freeze({
    id: 'default',
    name: 'FIGHTER',
    sketchIdx: 0,
    primary: '#5B7A99',
    secondary: '#C89E6C',
    tertiary: '#CFA144',
    head: '#5B7A99',
    propA: '#C89E6C',
    propB: '#CFA144',
    accent: '#CFA144',
    fx: '#CFA144',
    preservePureBlackHair: false
  });

  (function prebuildCharPalettes() {
    const ids = Object.keys(PALETTES);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const base = PALETTES[id];
      const list = new Array(3);
      for (let sk = 0; sk < 3; sk++) {
        const ov = (base.sketches && base.sketches[sk]) || {};
        const merged = Object.assign({}, base, ov, {
          id,
          sketchIdx: sk,
          preservePureBlackHair: !!base.preservePureBlackHair
        });
        delete merged.sketches;
        list[sk] = Object.freeze(merged);
      }
      RESOLVED_CHAR_PALETTES[id] = list;
    }
  })();

  function getCharPalette(charId, sketchIdx) {
    const list = charId ? RESOLVED_CHAR_PALETTES[charId] : null;
    if (!list) return DEFAULT_CHAR_PALETTE;
    const v = (((Number(sketchIdx) || 0) | 0) % 3 + 3) % 3;
    return list[v];
  }

  // ---- Muted 3+ Color Buntstift Stage Palettes (All 15 Stages) ----
  const STAGE_PALETTES = {
    ryu: {
      name: 'DONUT PRECINCT',
      skyTop: '#B8D0E0', skyMid: '#DDE7EC', skyBot: '#F2ECE0',
      skyWash: '#B8D0E0', farWash: '#9BA7B2', midWash: '#C9B59E',
      deckWash: '#BEB8AC', cliffWash: '#969188', accentWash: '#D67A8E', accent2: '#C9443A'
    },
    honda: {
      name: 'BOOT CAMP',
      skyTop: '#C8D6C6', skyMid: '#E3E6D8', skyBot: '#F3EEE2',
      skyWash: '#C8D6C6', farWash: '#8B9A78', midWash: '#A89578',
      deckWash: '#8E9588', cliffWash: '#6E7469', accentWash: '#CFA144', accent2: '#5C6F47'
    },
    blanka: {
      name: 'CARGO BAY',
      skyTop: '#8EA6B8', skyMid: '#C2D0D8', skyBot: '#E2E7E8',
      skyWash: '#8EA6B8', farWash: '#708291', midWash: '#8797A4',
      deckWash: '#7E8A94', cliffWash: '#59646E', accentWash: '#D8A844', accent2: '#78B89A'
    },
    guile: {
      name: 'PLAZA FIESTA',
      skyTop: '#E8B88E', skyMid: '#F2D5B3', skyBot: '#F8ECDA',
      skyWash: '#E8B88E', farWash: '#C98C72', midWash: '#DFB791',
      deckWash: '#CFA07C', cliffWash: '#A67558', accentWash: '#C65D3B', accent2: '#DFB24C'
    },
    ken: {
      name: 'BONE YARD',
      skyTop: '#7B88A8', skyMid: '#B4BCCE', skyBot: '#DFDFE2',
      skyWash: '#7B88A8', farWash: '#8B92A6', midWash: '#8E9987',
      deckWash: '#9C9A92', cliffWash: '#72706B', accentWash: '#EFE6CF', accent2: '#6F8769'
    },
    chunli: {
      name: 'BAKERY SQUARE',
      skyTop: '#BFD4E2', skyMid: '#E5E9E4', skyBot: '#F5EFE2',
      skyWash: '#BFD4E2', farWash: '#A5AEBA', midWash: '#D9B6A8',
      deckWash: '#B8B0A2', cliffWash: '#8E867A', accentWash: '#D87A88', accent2: '#D4A159'
    },
    zangief: {
      name: 'GAS STATION LOT',
      skyTop: '#C8C2B2', skyMid: '#E2DAC8', skyBot: '#F2ECE0',
      skyWash: '#C8C2B2', farWash: '#9B998E', midWash: '#7BA1A5',
      deckWash: '#8C8B87', cliffWash: '#686764', accentWash: '#C94B47', accent2: '#B88642'
    },
    dhalsim: {
      name: 'STAR OBSERVATORY',
      skyTop: '#7C92B2', skyMid: '#B6C6D8', skyBot: '#E4E8EC',
      skyWash: '#7C92B2', farWash: '#8896A8', midWash: '#B8AE9C',
      deckWash: '#B6A68E', cliffWash: '#857C6E', accentWash: '#68A89A', accent2: '#CFA144'
    },
    nib: {
      name: 'NOODLE DOJO',
      skyTop: '#E6D5BA', skyMid: '#F2E6D2', skyBot: '#F9F3E7',
      skyWash: '#E6D5BA', farWash: '#9BA6B8', midWash: '#5B6F91',
      deckWash: '#C8A878', cliffWash: '#8F7552', accentWash: '#E59EAD', accent2: '#C84A3C'
    },
    bored: {
      name: 'DMV WAITING ROOM',
      skyTop: '#C9DDD5', skyMid: '#DFEAE3', skyBot: '#F0F2EC',
      skyWash: '#C9DDD5', farWash: '#B3C0B8', midWash: '#CFC4AA',
      deckWash: '#C4BEA8', cliffWash: '#969182', accentWash: '#D13B38', accent2: '#5B7A99'
    },
    robber: {
      name: 'BANK VAULT',
      skyTop: '#95A5B2', skyMid: '#C6D0D6', skyBot: '#E6E8E8',
      skyWash: '#95A5B2', farWash: '#82909C', midWash: '#7D8B96',
      deckWash: '#869199', cliffWash: '#5C656D', accentWash: '#68A66D', accent2: '#CFA144'
    },
    neo: {
      name: 'SMART LIVING ROOM',
      skyTop: '#C8DCE8', skyMid: '#E4ECEF', skyBot: '#F7F5EE',
      skyWash: '#C8DCE8', farWash: '#9EB2BE', midWash: '#CFCAC0',
      deckWash: '#D8CFC0', cliffWash: '#9E9689', accentWash: '#48A2D6', accent2: '#7C8A98'
    },
    bolt: {
      name: 'WEST TEXAS MOTEL',
      skyTop: '#E4C298', skyMid: '#F0DAB8', skyBot: '#F8EFE0',
      skyWash: '#E4C298', farWash: '#BA9472', midWash: '#B08A68',
      deckWash: '#C4A482', cliffWash: '#8E7256', accentWash: '#6E7F8A', accent2: '#C8CFD4'
    },
    kuro: {
      name: 'MOUNTAIN DOJO',
      skyTop: '#DDD2BC', skyMid: '#EFE7D6', skyBot: '#F9F4E8',
      skyWash: '#DDD2BC', farWash: '#8E99A8', midWash: '#6E7A8C',
      deckWash: '#C6A678', cliffWash: '#8D7250', accentWash: '#C64038', accent2: '#DFB24C'
    },
    roller: {
      name: 'NEON CASINO FLOOR',
      skyTop: '#988EA8', skyMid: '#C8C0D0', skyBot: '#ECE8EC',
      skyWash: '#988EA8', farWash: '#7C748C', midWash: '#688E7A',
      deckWash: '#8C8090', cliffWash: '#5C5462', accentWash: '#DFB24C', accent2: '#C64038'
    },
    bubba: {
      name: 'BACKYARD TAILGATE',
      skyTop: '#BFD6E0', skyMid: '#DFE8E2', skyBot: '#F5EFE2',
      skyWash: '#BFD6E0', farWash: '#8C9E7E', midWash: '#B49A78',
      deckWash: '#B29E84', cliffWash: '#7E6E5A', accentWash: '#C64038', accent2: '#E06B2E'
    },
    janitor: {
      name: 'ORBITAL CORRIDOR',
      skyTop: '#7D92AE', skyMid: '#B2C4D6', skyBot: '#E2E8EC',
      skyWash: '#7D92AE', farWash: '#6E8096', midWash: '#8496A6',
      deckWash: '#96A4AE', cliffWash: '#64707A', accentWash: '#56B8A2', accent2: '#E07B32'
    },
    bride: {
      name: 'HOUSE OF BLUE LEAVES',
      skyTop: '#B8C8DC', skyMid: '#DCE4EC', skyBot: '#F4F2EC',
      skyWash: '#B8C8DC', farWash: '#6E84A2', midWash: '#8A9BB2',
      deckWash: '#C4A87E', cliffWash: '#8A7456', accentWash: '#E4B82E', accent2: '#C64038'
    },
    ash: {
      name: 'WOODLAND CABIN',
      skyTop: '#8C96A4', skyMid: '#BCC4C8', skyBot: '#E6E4DC',
      skyWash: '#8C96A4', farWash: '#687466', midWash: '#88725E',
      deckWash: '#987E66', cliffWash: '#665444', accentWash: '#C64038', accent2: '#E07030'
    },
    rocky: {
      name: 'MEATPACKER GYM',
      skyTop: '#C4C2BC', skyMid: '#DEDCD4', skyBot: '#F2EFE8',
      skyWash: '#C4C2BC', farWash: '#8E8C88', midWash: '#A68E7A',
      deckWash: '#B8A896', cliffWash: '#7E7266', accentWash: '#C64038', accent2: '#DFB24C'
    },
    knight: {
      name: 'SCRAP CASTLE',
      skyTop: '#B4BCC6', skyMid: '#D4DAE0', skyBot: '#F0EEE8',
      skyWash: '#B4BCC6', farWash: '#7E8894', midWash: '#969DA6',
      deckWash: '#A8A69E', cliffWash: '#6E7074', accentWash: '#8A96A2', accent2: '#C64038'
    },
    news: {
      name: 'CORNER NEWSSTAND',
      skyTop: '#C8C6BE', skyMid: '#E2DFD6', skyBot: '#F5F2EA',
      skyWash: '#C8C6BE', farWash: '#8E8B82', midWash: '#A69E8E',
      deckWash: '#B6AE9E', cliffWash: '#7A7468', accentWash: '#6A7B8E', accent2: '#E4D8B8'
    },
    caveman: {
      name: 'FLINT CAVE',
      skyTop: '#DFC49C', skyMid: '#EEDBC0', skyBot: '#F7EFE0',
      skyWash: '#DFC49C', farWash: '#B48862', midWash: '#A47D5B',
      deckWash: '#B89A76', cliffWash: '#7D6348', accentWash: '#B8743E', accent2: '#8D8070'
    },
    swatter: {
      name: 'SUNROOM PORCH',
      skyTop: '#CEE0D8', skyMid: '#E6F0EA', skyBot: '#F8F7F2',
      skyWash: '#CEE0D8', farWash: '#8CA89C', midWash: '#A8BFA8',
      deckWash: '#D8C8AE', cliffWash: '#8E7D68', accentWash: '#E06B58', accent2: '#76A89C'
    },
    ronin: {
      name: 'BAMBOO COURTYARD',
      skyTop: '#C4D0DC', skyMid: '#DFE6EE', skyBot: '#F6F5F0',
      skyWash: '#C4D0DC', farWash: '#768B9E', midWash: '#889B84',
      deckWash: '#C8BFA8', cliffWash: '#766E5E', accentWash: '#3D5673', accent2: '#C64038'
    },
    axeman: {
      name: 'TIMBER CLEARING',
      skyTop: '#C6D4C2', skyMid: '#E2EAE0', skyBot: '#F5F3EC',
      skyWash: '#C6D4C2', farWash: '#788C74', midWash: '#967C62',
      deckWash: '#B49674', cliffWash: '#745B42', accentWash: '#B8543C', accent2: '#8694A2'
    },
    monkey: {
      name: 'CANOPY VINEYARD',
      skyTop: '#BCE0BE', skyMid: '#DEF0D4', skyBot: '#F6F4E6',
      skyWash: '#BCE0BE', farWash: '#6E9A68', midWash: '#88AA64',
      deckWash: '#C6AA74', cliffWash: '#7E6440', accentWash: '#E4C244', accent2: '#C84238'
    },
    ninja: {
      name: 'MOONLIT ROOFTOP',
      skyTop: '#8894AA', skyMid: '#BAC4D4', skyBot: '#EAECE8',
      skyWash: '#8894AA', farWash: '#566076', midWash: '#6E788E',
      deckWash: '#A4AAB4', cliffWash: '#545A66', accentWash: '#C63A34', accent2: '#A8B8C8'
    },
    paladin: {
      name: 'CITADEL BRIDGE',
      skyTop: '#B8CBE0', skyMid: '#D8E4F0', skyBot: '#F5F3EC',
      skyWash: '#B8CBE0', farWash: '#7E8E9E', midWash: '#98A4B0',
      deckWash: '#CFCAC0', cliffWash: '#7E7A72', accentWash: '#33588A', accent2: '#D6B254'
    },
    priest: {
      name: 'CLOISTER SPIRE',
      skyTop: '#C8D8EC', skyMid: '#E8E6DC', skyBot: '#FAF6E8',
      skyWash: '#C8D8EC', farWash: '#94A0B0', midWash: '#B4ACA0',
      deckWash: '#DDD6C6', cliffWash: '#8E887E', accentWash: '#D8AE42', accent2: '#8C6239'
    },
    shaolin: {
      name: 'CLOUD TEMPLE',
      skyTop: '#B4D0DC', skyMid: '#DDE8E4', skyBot: '#F5F1E4',
      skyWash: '#B4D0DC', farWash: '#7A969E', midWash: '#94A690',
      deckWash: '#D8CCB4', cliffWash: '#8B7B66', accentWash: '#D07A30', accent2: '#9C6B3C'
    },
    kaze: {
      name: 'BAMBOO COURTYARD',
      skyTop: '#AEC8C4', skyMid: '#D4E4DE', skyBot: '#F2F0E6',
      skyWash: '#AEC8C4', farWash: '#6E9088', midWash: '#82A294',
      deckWash: '#C8C6B8', cliffWash: '#6E746C', accentWash: '#4A7C7E', accent2: '#D6B87A'
    },
    batter: {
      name: 'SANDLOT DIAMOND',
      skyTop: '#B2D2E8', skyMid: '#DCEAF2', skyBot: '#F5F2E6',
      skyWash: '#B2D2E8', farWash: '#7E9E7A', midWash: '#96B284',
      deckWash: '#D8C49E', cliffWash: '#927B58', accentWash: '#C64038', accent2: '#325A92'
    },
    buster: {
      name: 'REACTOR BRIDGE',
      skyTop: '#9EB8C4', skyMid: '#C6D8DE', skyBot: '#EAECE8',
      skyWash: '#9EB8C4', farWash: '#566C76', midWash: '#6C848E',
      deckWash: '#B8C2C8', cliffWash: '#58646E', accentWash: '#2A93D5', accent2: '#E6C24C'
    },
    aegis: {
      name: 'BASTION GATE',
      skyTop: '#B4C8DC', skyMid: '#D6E0EC', skyBot: '#F2EFE6',
      skyWash: '#B4C8DC', farWash: '#788492', midWash: '#929CA6',
      deckWash: '#CFCAC0', cliffWash: '#7A7872', accentWash: '#33588A', accent2: '#D8AE42'
    },
    lancer: {
      name: 'TOURNAMENT LISTS',
      skyTop: '#C2D4E4', skyMid: '#E2E8EE', skyBot: '#F5F0E4',
      skyWash: '#C2D4E4', farWash: '#88949E', midWash: '#A49E8E',
      deckWash: '#D8CEB6', cliffWash: '#8C7E66', accentWash: '#C4322B', accent2: '#D6B254'
    },
    noir: {
      name: 'BASIN CITY ALLEY',
      skyTop: '#A8A8A8', skyMid: '#CECECC', skyBot: '#ECEAE4',
      skyWash: '#A8A8A8', farWash: '#58585A', midWash: '#767678',
      deckWash: '#C2C0BC', cliffWash: '#4A4A4E', accentWash: '#C4322B', accent2: '#1C1C1E'
    },
    sniper: {
      name: 'CLOCKTOWER PERCH',
      skyTop: '#B2BAC4', skyMid: '#D2D8DE', skyBot: '#EFECE4',
      skyWash: '#B2BAC4', farWash: '#6A7668', midWash: '#808A78',
      deckWash: '#C6C2B6', cliffWash: '#6E6C64', accentWash: '#C4322B', accent2: '#5D6E52'
    },
    kingpin: {
      name: 'PENTHOUSE VAULT',
      skyTop: '#B8B0C8', skyMid: '#D6D0E0', skyBot: '#F2EFEA',
      skyWash: '#B8B0C8', farWash: '#706880', midWash: '#8E849C',
      deckWash: '#DCD8D2', cliffWash: '#6A6274', accentWash: '#6A3E8C', accent2: '#88DCF4'
    },
    whip: {
      name: 'BELFRY CHAINS',
      skyTop: '#B6B0BC', skyMid: '#D6D0D8', skyBot: '#F0ECE4',
      skyWash: '#B6B0BC', farWash: '#6E626A', midWash: '#8A7C82',
      deckWash: '#C8C2BA', cliffWash: '#665E5A', accentWash: '#8B3E3E', accent2: '#D4B058'
    },
    breacher: {
      name: 'BREACH HOUSE',
      skyTop: '#B0BEC8', skyMid: '#D2DAE0', skyBot: '#EEECE6',
      skyWash: '#B0BEC8', farWash: '#62707A', midWash: '#7E8A92',
      deckWash: '#C4C6C2', cliffWash: '#62686C', accentWash: '#4A5D6E', accent2: '#E6B83E'
    },
    demoman: {
      name: 'MUNITIONS DEPOT',
      skyTop: '#D2C2AE', skyMid: '#E6DAC8', skyBot: '#F4EFE4',
      skyWash: '#D2C2AE', farWash: '#847864', midWash: '#9A8C74',
      deckWash: '#CFC4AE', cliffWash: '#786C58', accentWash: '#D86628', accent2: '#62704E'
    },
    recon: {
      name: 'BLACKSITE ROOF',
      skyTop: '#A4B6AE', skyMid: '#C8D6CE', skyBot: '#EAECE6',
      skyWash: '#A4B6AE', farWash: '#4E625A', midWash: '#667A70',
      deckWash: '#BDC4BE', cliffWash: '#505854', accentWash: '#3CD26A', accent2: '#2E3640'
    },
    elektra: {
      name: 'CRIMSON ROOFTOP',
      skyTop: '#C4B2B4', skyMid: '#E0D4D4', skyBot: '#F4EFEA',
      skyWash: '#C4B2B4', farWash: '#7A5E62', midWash: '#92767A',
      deckWash: '#D0C8C4', cliffWash: '#6C5E5C', accentWash: '#C4322B', accent2: '#262224'
    },
    samus: {
      name: 'CRATERIA DECK',
      skyTop: '#A8B8CA', skyMid: '#CAD8E4', skyBot: '#EAECE8',
      skyWash: '#A8B8CA', farWash: '#5E7286', midWash: '#7A8C9E',
      deckWash: '#C4C8CE', cliffWash: '#586472', accentWash: '#E07A28', accent2: '#2A93D5'
    },
    yogamom: {
      name: 'SUNLIT STUDIO',
      skyTop: '#C2E0EE', skyMid: '#E4F0F6', skyBot: '#FAF8F0',
      skyWash: '#C2E0EE', farWash: '#94B8C4', midWash: '#AAC4B0',
      deckWash: '#E4DEC8', cliffWash: '#9A927E', accentWash: '#3B96C8', accent2: '#D8AE42'
    },
    balrog: {
      name: 'THE BRAWL PIT',
      skyTop: '#D9B88E', skyMid: '#EBD6B8', skyBot: '#F5ECDE',
      skyWash: '#D9B88E', farWash: '#8A7C6E', midWash: '#A88D72',
      deckWash: '#D6C8AC', cliffWash: '#8F7B64', accentWash: '#B55242', accent2: '#CFA144'
    },
    vega: {
      name: 'RED MESA GORGE',
      skyTop: '#EAB78B', skyMid: '#F2D2AE', skyBot: '#F7EBDA',
      skyWash: '#EAB78B', farWash: '#C87D5C', midWash: '#B86E4E',
      deckWash: '#CF9A6E', cliffWash: '#9E6344', accentWash: '#78946B', accent2: '#C9443A'
    },
    sagat: {
      name: 'KEYSTONE MINE',
      skyTop: '#D9BE94', skyMid: '#EAD8B8', skyBot: '#F5EEE0',
      skyWash: '#D9BE94', farWash: '#A68F72', midWash: '#9C7A56',
      deckWash: '#A6845E', cliffWash: '#785E44', accentWash: '#B88A44', accent2: '#5F6870'
    },
    bison: {
      name: 'THE COUNTY PRESS',
      skyTop: '#9B94AE', skyMid: '#CBC5D4', skyBot: '#ECE9EB',
      skyWash: '#9B94AE', farWash: '#847E94', midWash: '#757882',
      deckWash: '#7E828A', cliffWash: '#595C63', accentWash: '#6F5A82', accent2: '#CFA144'
    }
  };

  function getStagePalette(stageId, mood) {
    const base = STAGE_PALETTES[stageId] || STAGE_PALETTES.ryu;
    if (!mood || mood === 'clear') return base;
    if (mood === 'high_noon') {
      return Object.assign({}, base, {
        skyTop: blendHex(base.skyTop, '#F0C68A', 0.42),
        skyMid: blendHex(base.skyMid, '#F6DFB8', 0.42),
        skyBot: blendHex(base.skyBot, '#FAF1DF', 0.35),
        farWash: blendHex(base.farWash, '#C8986E', 0.25)
      });
    }
    if (mood === 'twilight' || mood === 'dusk') {
      return Object.assign({}, base, {
        skyTop: blendHex(base.skyTop, '#6C6D96', 0.48),
        skyMid: blendHex(base.skyMid, '#C98A7A', 0.38),
        skyBot: blendHex(base.skyBot, '#E2C4AE', 0.32),
        farWash: blendHex(base.farWash, '#6B6E8A', 0.32)
      });
    }
    if (mood === 'storm' || mood === 'rain_ink') {
      return Object.assign({}, base, {
        skyTop: blendHex(base.skyTop, '#6C7D8E', 0.52),
        skyMid: blendHex(base.skyMid, '#98A6B2', 0.44),
        skyBot: blendHex(base.skyBot, '#CDD4D8', 0.38),
        farWash: blendHex(base.farWash, '#687480', 0.36)
      });
    }
    return base;
  }

  // ---- Playful Notebook Margin Doodles (Colored Pencil Mode Only, Non-Occluding Corners!) ----
  function doodleCircledStar(g, x, y, r, hex, seed) {
    // 5-point sketchy colored-pencil star
    const starPts = [];
    for (let i = 0; i < 6; i++) {
      const idx = (i * 2) % 5;
      const a = -Math.PI * 0.5 + (idx * Math.PI * 2) / 5 + (h1(seed + i * 11) - 0.5) * 0.12;
      const rr = r * (0.88 + h1(seed + i * 17) * 0.22);
      starPts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    strokeAccent(g, starPts, hex, { seed: seed + 1, width: 1.55, alpha: 0.72, passes: 2, jitter: 0.35, overshoot: 0.9, force: true });

    // Loose hand-drawn double-loop circle around the star
    const ring = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2.18 - 0.4;
      const rr = r * (1.36 + 0.14 * Math.sin(a * 2 + seed) + (h1(seed + i * 23) - 0.5) * 0.12);
      ring.push([x + Math.cos(a) * rr * 1.08, y + Math.sin(a) * rr * 0.92]);
    }
    strokeAccent(g, ring, hex, { seed: seed + 37, width: 1.15, alpha: 0.58, passes: 1, jitter: 0.3, overshoot: 0.6, force: true });
  }

  function doodleSpiral(g, x, y, r, hex, seed) {
    const pts = [];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 4.8 + h1(seed) * 1.4;
      const rr = r * (0.14 + t * 0.92);
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.88]);
    }
    strokeAccent(g, pts, hex, { seed: seed + 7, width: 1.35, alpha: 0.62, passes: 2, jitter: 0.28, overshoot: 0.7, force: true });
  }

  function doodleLightning(g, x, y, r, hex, seed) {
    const pts = [
      [x + r * 0.25, y - r * 0.95],
      [x - r * 0.45, y - r * 0.05],
      [x + r * 0.18, y + r * 0.02],
      [x - r * 0.32, y + r * 0.98]
    ];
    strokeAccent(g, pts, hex, { seed: seed + 13, width: 1.75, alpha: 0.78, passes: 2, jitter: 0.32, overshoot: 0.85, force: true });
    // Two tiny spark ticks
    strokeAccent(g, [[x + r * 0.55, y - r * 0.35], [x + r * 0.95, y - r * 0.52]], hex, { seed: seed + 29, width: 1.1, alpha: 0.62, passes: 1, jitter: 0.2, overshoot: 0.3, force: true });
    strokeAccent(g, [[x - r * 0.62, y + r * 0.38], [x - r * 0.98, y + r * 0.54]], hex, { seed: seed + 31, width: 1.1, alpha: 0.62, passes: 1, jitter: 0.2, overshoot: 0.3, force: true });
  }

  function doodleDollar(g, x, y, r, hex, seed) {
    // Sketchy S-curve + double vertical bar
    const sPts = [
      [x + r * 0.42, y - r * 0.58],
      [x - r * 0.15, y - r * 0.72],
      [x - r * 0.42, y - r * 0.26],
      [x + r * 0.05, y],
      [x + r * 0.44, y + r * 0.28],
      [x + r * 0.02, y + r * 0.72],
      [x - r * 0.46, y + r * 0.56]
    ];
    strokeAccent(g, sPts, hex, { seed: seed + 19, width: 1.5, alpha: 0.72, passes: 2, jitter: 0.28, overshoot: 0.6, force: true });
    strokeAccent(g, [[x - r * 0.10, y - r * 0.92], [x - r * 0.14, y + r * 0.92]], hex, { seed: seed + 41, width: 1.1, alpha: 0.64, passes: 1, jitter: 0.2, overshoot: 0.5, force: true });
    strokeAccent(g, [[x + r * 0.14, y - r * 0.88], [x + r * 0.10, y + r * 0.88]], hex, { seed: seed + 43, width: 1.0, alpha: 0.56, passes: 1, jitter: 0.2, overshoot: 0.4, force: true });
  }

  function doodleCoffeeRing(g, x, y, r, hex, seed) {
    // Authentic faint sketchbook coffee-cup ring stain (two slightly eccentric translucent rings + tiny drip dot)
    const rgb = parseHex(hex);
    if (typeof g.save === 'function') g.save();
    try {
      g.globalCompositeOperation = 'multiply';
      for (let ring = 0; ring < 2; ring++) {
        const steps = 20;
        const rrBase = r * (ring === 0 ? 1.0 : 0.92);
        const ox = ring === 0 ? 0 : (h1(seed + 5) - 0.5) * 1.4;
        const oy = ring === 0 ? 0 : (h1(seed + 9) - 0.5) * 1.4;
        g.beginPath();
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const wob = 1 + 0.055 * Math.sin(a * 3 + seed) + (h1(seed + ring * 41 + i * 7) - 0.5) * 0.06;
          const px = x + ox + Math.cos(a) * rrBase * wob;
          const py = y + oy + Math.sin(a) * rrBase * wob * 0.94;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.strokeStyle = rgbaStr(rgb, ring === 0 ? 0.24 : 0.15, 0.94);
        g.lineWidth = ring === 0 ? 1.85 : 1.05;
        if (typeof g.stroke === 'function') g.stroke();
      }
      // Tiny dried coffee-drop speck beside ring
      if (typeof g.arc === 'function' && typeof g.fill === 'function') {
        const da = h1(seed + 61) * Math.PI * 2;
        const dx = x + Math.cos(da) * (r * 1.28);
        const dy = y + Math.sin(da) * (r * 1.22);
        g.beginPath();
        g.arc(dx, dy, 1.35, 0, Math.PI * 2);
        g.fillStyle = rgbaStr(rgb, 0.22, 0.92);
        g.fill();
      }
    } finally {
      if (typeof g.restore === 'function') g.restore();
    }
  }

  function doodleNineStamp(g, x, y, r, hex, seed) {
    // Slightly tilted bureaucratic red '9!' rubber-stamp doodle
    const tilt = -0.16 + (h1(seed + 3) - 0.5) * 0.14;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const xf = function (lx, ly) { return [x + lx * ct - ly * st, y + lx * st + ly * ct]; };

    // Hand-inked stamp box frame
    const box = [
      xf(-r * 1.05, -r * 0.78),
      xf(r * 1.05, -r * 0.74),
      xf(r * 1.02, r * 0.78),
      xf(-r * 1.06, r * 0.75)
    ];
    strokeAccent(g, box, hex, { seed: seed + 11, width: 1.2, alpha: 0.62, passes: 1, jitter: 0.25, overshoot: 0.4, close: true, force: true });

    // Sketchy '9'
    const nineLoop = [
      xf(-r * 0.12, -r * 0.12),
      xf(-r * 0.38, -r * 0.44),
      xf(-r * 0.68, -r * 0.24),
      xf(-r * 0.56, r * 0.04),
      xf(-r * 0.14, -r * 0.08),
      xf(-r * 0.22, r * 0.46),
      xf(-r * 0.54, r * 0.52)
    ];
    strokeAccent(g, nineLoop, hex, { seed: seed + 23, width: 1.45, alpha: 0.78, passes: 2, jitter: 0.22, overshoot: 0.3, force: true });

    // Sketchy '!'
    strokeAccent(g, [xf(r * 0.42, -r * 0.48), xf(r * 0.38, r * 0.18)], hex, { seed: seed + 31, width: 1.5, alpha: 0.78, passes: 2, jitter: 0.18, overshoot: 0.3, force: true });
    strokeAccent(g, [xf(r * 0.37, r * 0.38), xf(r * 0.39, r * 0.46)], hex, { seed: seed + 37, width: 1.75, alpha: 0.80, passes: 1, jitter: 0.12, overshoot: 0.1, force: true });
  }

  function drawMarginDoodles(g, context, id, bounds, seed, opts) {
    if (!g) return;
    if (!isEnabled() && !(opts && opts.force)) return;

    const bx = (bounds && Number.isFinite(bounds.x)) ? bounds.x : 0;
    const by = (bounds && Number.isFinite(bounds.y)) ? bounds.y : 0;
    const bw = (bounds && Number.isFinite(bounds.w) && bounds.w > 0) ? bounds.w : 384;
    const bh = (bounds && Number.isFinite(bounds.h) && bounds.h > 0) ? bounds.h : 224;
    const baseSeed = ((Number.isFinite(seed) ? (seed | 0) : 17) ^ hashStr(context) ^ hashStr(id)) | 0;

    // Scale doodle radius gracefully to panel dimensions while strictly hugging non-occluding corners
    const scale = clamp(Math.min(bw / 384, bh / 224), 0.55, 1.35);
    const padX = Math.max(12, Math.min(22, bw * 0.055));
    const padY = Math.max(11, Math.min(20, bh * 0.085));
    const r = 7.2 * scale;

    // Optional character accent tint when an id matches a fighter palette
    const charPal = id && RESOLVED_CHAR_PALETTES[id] ? getCharPalette(id, 0) : null;
    const redHex = '#C9443A';
    const blueHex = '#486788';
    const goldHex = '#DFB24C';
    const mintHex = '#68A66D';
    const coffeeHex = '#A8835B';

    const ctxKind = String(context || 'select').toLowerCase();

    if (ctxKind === 'select') {
      // Placed strictly in open whitespace pockets (clear of < TITLE, top-right #menu, 4x3 grid & footer names!)
      doodleCoffeeRing(g, bx + bw * 0.088, by + bh * 0.186, r * 0.76, coffeeHex, baseSeed + 101);
      doodleCircledStar(g, bx + bw * 0.875, by + bh * 0.118, r * 0.78, charPal ? charPal.fx : redHex, baseSeed + 211);
      doodleSpiral(g, bx + bw * 0.302, by + bh * 0.808, r * 0.68, blueHex, baseSeed + 307);
    } else if (ctxKind === 'stage') {
      // Clean top-right whitespace between BUNTSTIFT pill & #menu (zero overlap with < BACK / RANDOM / FIGHT!)
      doodleSpiral(g, bx + bw * 0.930, by + bh * 0.085, r * 0.66, blueHex, baseSeed + 509);
    } else if (ctxKind === 'circuit') {
      // Clean open pockets on Circuit Map (clear of < BACK, top-right #menu & bottom footer text!)
      doodleCircledStar(g, bx + bw * 0.078, by + bh * 0.158, r * 0.62, redHex, baseSeed + 613);
      doodleSpiral(g, bx + bw * 0.924, by + bh * 0.085, r * 0.68, blueHex, baseSeed + 509);
      doodleLightning(g, bx + bw * 0.602, by + bh * 0.915, r * 0.78, goldHex, baseSeed + 401);
    } else if (ctxKind === 'ending' || ctxKind === 'postfight') {
      // Clean sub-masthead gap between winner headline & SCORE (clear of top-right #menu & SCORE text!)
      doodleNineStamp(g, bx + bw * 0.680, by + bh * 0.145, r * 0.48, '#D13B38', baseSeed + 701);
      doodleCoffeeRing(g, bx + bw * 0.150, by + bh * 0.895, r * 0.85, coffeeHex, baseSeed + 809);
      if (id === 'robber') {
        doodleDollar(g, bx + bw * 0.900, by + bh * 0.895, r * 0.72, mintHex, baseSeed + 907);
      } else {
        doodleCircledStar(g, bx + bw * 0.900, by + bh * 0.895, r * 0.72, charPal ? charPal.primary : redHex, baseSeed + 907);
      }
    } else if (ctxKind === 'settings') {
      doodleSpiral(g, bx + padX + 2 * scale, by + bh - padY - 2 * scale, r * 0.85, blueHex, baseSeed + 1009);
      doodleLightning(g, bx + bw - padX - 22 * scale, by + padY + 2 * scale, r * 0.85, goldHex, baseSeed + 1103);
      doodleDollar(g, bx + bw - padX - 3 * scale, by + bh - padY - 2 * scale, r * 0.82, mintHex, baseSeed + 1151);
    } else {
      // Generic sketchbook corner accents kept clear of top-right #menu & bottom-left footer
      doodleCircledStar(g, bx + bw - padX - 22 * scale, by + padY + 4 * scale, r * 0.80, redHex, baseSeed + 1201);
      doodleDollar(g, bx + padX + 2 * scale, by + bh - padY - 12 * scale, r * 0.78, mintHex, baseSeed + 1307);
    }
  }

  function clearCache() {
    swatchTileCache.clear();
    stats.tileBakes = 0;
    stats.patternHits = 0;
    stats.patternMisses = 0;
  }

  function getStats() {
    return {
      mode: getMode(),
      tileCount: swatchTileCache.size,
      tileBakes: stats.tileBakes,
      patternHits: stats.patternHits,
      patternMisses: stats.patternMisses
    };
  }

  // ---- Public API (window.WWBuntstift) ----
  const api = {
    // Mode management ('bw' | 'pencil')
    getMode,
    setMode,
    toggleMode,
    isEnabled,
    subscribe,

    // Pre-baked 64x64 seamless directional wax-pencil + paper-tooth CanvasPattern cache
    getSwatchPattern,
    clearCache,
    getStats,

    // Live 60 FPS character/prop helpers (deterministic static seeds, playful overshoot)
    fillPoly,
    fillOval,
    strokeAccent,

    // Offscreen-cached static stage helpers (RoughJS active-edge scanline hachure + broad sky wash)
    polygonHachureLines,
    hachurePoly,
    skyWash,

    // Playful colored-pencil notebook margin doodles
    drawMarginDoodles,

    // Selective tasteful palettes for all 11 fighters + 4 bosses + 15 stages
    PALETTES,
    STAGE_PALETTES,
    getCharPalette,
    getStagePalette,

    // Deterministic hash exposed for consistent downstream seeding
    h1
  };

  root.WWBuntstift = api;
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
