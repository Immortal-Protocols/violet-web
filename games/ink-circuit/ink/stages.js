/* Ink Circuit — Serene, Minimalist 100% Opaque Multi-Layer Parallax Stages & Smash Camera
 * Exports: window.WWInkStages
 *
 * Strictly 100% OPAQUE solid-ink linework & painter's-order paper fills (ZERO rgba line
 * overlaps, ZERO ghosting/see-through doubling, ZERO background wobble/boil!):
 *   - Calm, steady hand-drawn background layers (only clouds & birds glide smoothly).
 *   - Deep atmospheric separation between the bold #111111 hero stage deck (pk=1.00) and
 *     pale, sparse, whisper-soft distant parallax horizons (pk=0.04..0.22).
 *   - Wide open negative space behind the fighters so combat stays 100% the focal point.
 */
(function (root) {
  'use strict';

  const W = 384;
  const H = 224;
  const GROUND = 189;

  // 100% OPAQUE SOLID PALETTE — STRONG FIGURE/GROUND SEPARATION (ZERO rgba!)
  const PAPER        = '#FAF8F2';
  const CLOUD_FILL   = '#FFFFFF';
  const WASH_FAR     = '#EFECE3'; // Layer 2 distant horizon opaque paper wash
  const WASH_MIDFAR  = '#F3F0E7'; // Layer 3 mid-far opaque paper wash
  const WASH_MIDNEAR = '#F7F5EE'; // Layer 4 mid-near opaque paper wash
  const PANEL_TINT   = '#F0ECE1'; // Subtle opaque architectural recess tint on hero deck

  // Hero stage deck & foreground — bold pure black ink (2.0..2.4px)
  const INK          = '#111111';
  const INK_DECK_2   = '#4C4942';
  const INK_DECK_3   = '#827E75';

  // Calm distant background tiers — intentionally pale & thin so the stage floats far in front!
  const INK_NEAR     = '#C0BBB0'; // Layer 4 (closest BG plane — whisper-soft graphite)
  const INK_NEAR_2   = '#D4D0C6'; // Layer 4 subtle interior accent
  const INK_MID      = '#CFCAC0'; // Layer 3 (mid-far distant landscape)
  const INK_MID_2    = '#DDD9CF'; // Layer 3 subtle accent
  const INK_FAR      = '#DCD8CE'; // Layer 2 (far horizon silhouette)
  const INK_FAR_2    = '#E6E2D8'; // Layer 2 faintest ridge accent

  // Crisp opaque clouds & gliding birds (praised by user — kept crisp, steady & smooth!)
  const INK_CLOUD    = '#B5B1A7';
  const INK_CLOUD_F  = '#CBC7BD';
  const INK_BIRD     = '#A4A096';
  const INK_RAIN     = '#CBC7BD';
  const ACCENT_RED   = '#C4322B';

  const MOODS = Object.freeze(['clear', 'high_noon', 'twilight', 'storm']);
  const TRAUMA_PRESETS = Object.freeze({
    light: 0.0,
    medium: 0.08,
    heavy: 0.28,
    charged: 0.44,
    meteor: 0.46,
    super: 0.62,
    judge9: 0.68,
    blastKO: 0.72
  });

  // Deeper parallax separation so backgrounds genuinely feel FAR behind the floating stage!
  const LAYER_DEPTHS = Object.freeze([
    { id: 'L1_SKY',     pk: 0.04, zk: 0.08 },
    { id: 'L2_FAR',     pk: 0.08, zk: 0.14 },
    { id: 'L3_MIDFAR',  pk: 0.14, zk: 0.22 },
    { id: 'L4_MIDNEAR', pk: 0.22, zk: 0.30 },
    { id: 'L5_DECK',    pk: 1.00, zk: 1.00 }
  ]);

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  function h1(n) {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function smoothNoise1D(t, seed) {
    const i = Math.floor(t);
    const f = t - i;
    const u = f * f * (3 - 2 * f);
    const a = h1(i * 374761393 + seed * 668265263) * 2 - 1;
    const b = h1((i + 1) * 374761393 + seed * 668265263) * 2 - 1;
    return a + (b - a) * u;
  }

  // ---- 3 MINIMALIST MULTI-LAYER PARALLAX STAGES (EXACT SAME PLAYABLE GEOMETRY) ----
  function buildStage(cfg) {
    const width = cfg.x2 - cfg.x1;
    const blastZone = Object.freeze({
      left: cfg.x1 - 300,
      right: cfg.x2 + 300,
      top: cfg.topBlast != null ? cfg.topBlast : -270,
      bottom: cfg.botBlast != null ? cfg.botBlast : 540
    });
    return Object.freeze({
      id: cfg.id,
      index: cfg.index,
      name: cfg.name,
      subtitle: cfg.subtitle,
      widthTag: cfg.widthTag,
      width,
      x1: cfg.x1,
      x2: cfg.x2,
      y: cfg.y,
      thickness: cfg.thickness,
      cliffDepth: cfg.cliffDepth,
      deckStyle: cfg.deckStyle,
      darkUpperSky: false,
      platforms: Object.freeze([]),
      blastZone,
      palette: Object.freeze(cfg.palette)
    });
  }

  const RAW_STAGES = [
    {
      id: 'kyoto', index: 0,
      name: 'MEADOW LEDGE',
      subtitle: 'QUIET VALLEY · OPEN SKY',
      widthTag: 'STANDARD',
      x1: -88, x2: 472, y: 189, thickness: 46, cliffDepth: 196, deckStyle: 'meadow',
      topBlast: -270, botBlast: 540,
      palette: { sky: PAPER, far: INK_FAR, mid: INK_MID, deck: PAPER, accent: '#6B8A5B', glow: '#D6B672' }
    },
    {
      id: 'mesa', index: 1,
      name: 'HIGH TERRACE',
      subtitle: 'DISTANT HORIZON · OPEN SKY',
      widthTag: 'WIDE',
      x1: -123, x2: 507, y: 188, thickness: 48, cliffDepth: 215, deckStyle: 'rooftop_town',
      topBlast: -275, botBlast: 550,
      palette: { sky: PAPER, far: INK_FAR, mid: INK_MID, deck: PAPER, accent: '#B85A4A', glow: '#D8A76E' }
    },
    {
      id: 'rooftop', index: 2,
      name: 'ORCHARD BRIDGE',
      subtitle: 'HILLSIDE VIADUCT · TIMBER',
      widthTag: 'COMPACT',
      x1: -58, x2: 442, y: 189, thickness: 48, cliffDepth: 228, deckStyle: 'orchard',
      topBlast: -265, botBlast: 530,
      palette: { sky: PAPER, far: INK_FAR, mid: INK_MID, deck: PAPER, accent: '#9A744C', glow: '#D8B974' }
    }
  ];

  const STAGE_LIST = Object.freeze(RAW_STAGES.map(buildStage));
  const STAGE_BY_ID = Object.create(null);
  for (const s of STAGE_LIST) STAGE_BY_ID[s.id] = s;

  const LEGACY_MAP = Object.freeze({
    kyoto: 'kyoto', nib: 'kyoto', chunli: 'kyoto', ryu: 'kyoto', bored: 'kyoto', sagat: 'kyoto', neo: 'kyoto', kuro: 'kyoto', bride: 'kyoto', caveman: 'kyoto',
    mesa: 'mesa', vega: 'mesa', guile: 'mesa', honda: 'mesa', zangief: 'mesa', balrog: 'mesa', bolt: 'mesa', bubba: 'mesa', rocky: 'mesa', knight: 'mesa',
    rooftop: 'rooftop', ken: 'rooftop', blanka: 'rooftop', dhalsim: 'rooftop', robber: 'rooftop', bison: 'rooftop', roller: 'rooftop', janitor: 'rooftop', ash: 'rooftop', news: 'rooftop',
    bonuscar: 'mesa', bonusbarrels: 'kyoto', bonusdrums: 'rooftop'
  });

  function resolveStageId(idOrIndex) {
    if (typeof idOrIndex === 'number' && Number.isFinite(idOrIndex)) {
      const idx = ((Math.floor(idOrIndex) % STAGE_LIST.length) + STAGE_LIST.length) % STAGE_LIST.length;
      return STAGE_LIST[idx].id;
    }
    const key = String(idOrIndex || '').toLowerCase();
    return LEGACY_MAP[key] || 'kyoto';
  }

  function getStageDef(idOrIndex) {
    return STAGE_BY_ID[resolveStageId(idOrIndex)] || STAGE_LIST[0];
  }

  function listStages() {
    return STAGE_LIST.slice();
  }

  const perf = { hits: 0, builds: 0, layerCount: 5 };
  const procCache = Object.create(null);

  function invalidateCache() {
    for (const k of Object.keys(procCache)) delete procCache[k];
  }

  function isColorTintMode() {
    if (root && root.WWBuntstift && typeof root.WWBuntstift.isEnabled === 'function') {
      return !!root.WWBuntstift.isEnabled();
    }
    const mode = root && root.WWInkConfig && typeof root.WWInkConfig.get === 'function'
      ? root.WWInkConfig.get('visuals.artMode')
      : 'bw';
    return mode === 'pencil';
  }

  function isReducedMotion() {
    return !!(root && root.WWInkConfig && typeof root.WWInkConfig.get === 'function' && root.WWInkConfig.get('visuals.reducedMotion'));
  }

  // ---- STEADY, CLEANLY CONNECTED 100% OPAQUE HAND-DRAWN PRIMITIVES (ZERO WOBBLE!) ----
  function appendHandEdge(g, x0, y0, x1, y1, seed, amp, moveFirst) {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (moveFirst) g.moveTo(x0, y0);
    if (len < 1.5) { g.lineTo(x1, y1); return; }
    const a = amp == null ? 0.35 : amp;
    if (a <= 0.01 || len < 12) { g.lineTo(x1, y1); return; }
    const nx = -dy / len, ny = dx / len;
    const segs = clamp(Math.ceil(len / 28), 2, 10);
    let px = x0, py = y0;
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const env = Math.sin(t * Math.PI);
      const off = (smoothNoise1D(t * segs * 0.65 + 0.3, seed) * 0.7 + Math.sin(t * Math.PI) * (h1(seed + 13) - 0.5) * 0.45) * a * env;
      const nxP = x0 + dx * t + nx * off;
      const nyP = y0 + dy * t + ny * off;
      if (i === 1) {
        g.lineTo(nxP, nyP);
      } else {
        const mx = (px + nxP) * 0.5;
        const my = (py + nyP) * 0.5;
        g.quadraticCurveTo(px, py, mx, my);
      }
      px = nxP; py = nyP;
    }
    g.lineTo(x1, y1);
  }

  function wLine(g, x0, y0, x1, y1, seed, amp, lw, col) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 0.5) return;
    g.strokeStyle = col || INK;
    g.lineWidth = lw || 1.25;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    appendHandEdge(g, x0, y0, x1, y1, seed, amp == null ? 0.4 : amp, true);
    g.stroke();
  }

  function wPolySharp(g, pts, seed, amp, close) {
    if (!pts || pts.length < 2) return;
    const total = close ? pts.length : pts.length - 1;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < total; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % pts.length];
      appendHandEdge(g, p0[0], p0[1], p1[0], p1[1], seed + i * 31, amp == null ? 0.35 : amp, false);
    }
    if (close) g.closePath();
  }

  function inkSpline(g, pts, seed, amp, lw, col, opts) {
    if (!pts || pts.length < 2) return;
    const o = opts || {};
    const a = amp == null ? 0.35 : amp;
    const jPts = pts.map((p, idx) => {
      const edgePin = (o.pinEnds && (idx === 0 || idx === pts.length - 1)) ? 0 : 1;
      return [
        p[0] + smoothNoise1D(idx * 1.15 + 0.2, seed) * a * edgePin,
        p[1] + smoothNoise1D(idx * 1.15 + 4.7, seed + 19) * a * edgePin
      ];
    });
    g.strokeStyle = col || INK;
    g.lineWidth = lw || 1.1;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(jPts[0][0], jPts[0][1]);
    if (jPts.length === 2) {
      g.lineTo(jPts[1][0], jPts[1][1]);
    } else {
      for (let i = 1; i < jPts.length - 1; i++) {
        const mx = (jPts[i][0] + jPts[i + 1][0]) * 0.5;
        const my = (jPts[i][1] + jPts[i + 1][1]) * 0.5;
        g.quadraticCurveTo(jPts[i][0], jPts[i][1], mx, my);
      }
      const lp = jPts[jPts.length - 1];
      g.lineTo(lp[0], lp[1]);
    }
    if (o.close) g.closePath();
    if (o.fill) { g.fillStyle = o.fill; g.fill(); }
    if (o.stroke !== false) g.stroke();
  }

  // Steady, rock-solid opaque rolling hill ridge (ZERO boil jitter!)
  function drawOpaqueHill(g, ridgePts, floorY, seed, amp, fillCol, strokeCol, lw) {
    if (!ridgePts || ridgePts.length < 2) return;
    const jPts = ridgePts.map((p, idx) => [
      p[0],
      p[1] + smoothNoise1D(idx * 0.85 + 0.5, seed) * (amp || 0.45)
    ]);
    g.beginPath();
    g.moveTo(jPts[0][0], floorY);
    g.lineTo(jPts[0][0], jPts[0][1]);
    for (let i = 1; i < jPts.length - 1; i++) {
      const mx = (jPts[i][0] + jPts[i + 1][0]) * 0.5;
      const my = (jPts[i][1] + jPts[i + 1][1]) * 0.5;
      g.quadraticCurveTo(jPts[i][0], jPts[i][1], mx, my);
    }
    const last = jPts[jPts.length - 1];
    g.lineTo(last[0], last[1]);
    g.lineTo(last[0], floorY);
    g.closePath();
    g.fillStyle = fillCol;
    g.fill();

    g.strokeStyle = strokeCol;
    g.lineWidth = lw || 0.85;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(jPts[0][0], jPts[0][1]);
    for (let i = 1; i < jPts.length - 1; i++) {
      const mx = (jPts[i][0] + jPts[i + 1][0]) * 0.5;
      const my = (jPts[i][1] + jPts[i + 1][1]) * 0.5;
      g.quadraticCurveTo(jPts[i][0], jPts[i][1], mx, my);
    }
    g.lineTo(last[0], last[1]);
    g.stroke();
  }

  // Calm hand-drawn grass tuft for the hero meadow deck
  function wGrassTuft(g, x, y, sc, seed, col, lw) {
    const s = sc || 1;
    g.strokeStyle = col || INK_DECK_2;
    g.lineWidth = lw || 0.95;
    g.lineCap = 'round';
    g.beginPath();
    const blades = 2 + Math.floor(h1(seed + 9) * 3);
    const groupLean = (h1(seed + 5) - 0.5) * 1.6 * s;
    for (let b = 0; b < blades; b++) {
      const u = blades === 1 ? 0 : (b / (blades - 1)) - 0.5;
      const bx = x + u * (4.2 + h1(seed + b * 3) * 1.6) * s;
      const by = y + (h1(seed + b * 17) - 0.5) * 0.6 * s;
      const spread = u * (2.2 + h1(seed + b * 7) * 2.8) * s + groupLean * 0.6;
      const bh = (2.0 + h1(seed + b * 13) * 3.4 + (1 - Math.abs(u)) * 1.3) * s;
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + spread * 0.35, by - bh * 0.62, bx + spread, by - bh);
    }
    g.stroke();
  }

  // Subtle clustered pen-hatching strictly for hero stage decks
  function sketchHatchCluster(g, x1, x2, yTop, height, density, tilt, seed, col, lw) {
    g.strokeStyle = col || INK_DECK_2;
    g.lineWidth = lw || 0.85;
    g.lineCap = 'round';
    g.beginPath();
    let x = x1 + h1(seed + 1) * 3.5;
    let idx = 0;
    while (x <= x2) {
      idx++;
      const clusterWave = Math.sin(x * 0.044 + h1(seed + 3) * 6.28);
      if (clusterWave < -0.45 && h1(seed + idx * 17) < 0.74) {
        x += density * (1.2 + h1(seed + idx * 19) * 1.1);
        continue;
      }
      const lenMul = (0.48 + 0.52 * clamp(clusterWave * 0.5 + 0.65, 0.25, 1)) * (0.68 + h1(seed + idx * 29) * 0.48);
      const sx = x + (h1(seed + idx * 13) - 0.5) * density * 0.35;
      const sy = yTop + (h1(seed + idx * 41) - 0.25) * 1.0;
      const ex = sx + (tilt + (h1(seed + idx * 31) - 0.5) * 1.0) * lenMul;
      const ey = sy + height * lenMul;
      const cx = (sx + ex) * 0.5 + (h1(seed + idx * 37) - 0.5) * 1.1;
      const cy = (sy + ey) * 0.5;
      g.moveTo(sx, sy);
      g.quadraticCurveTo(cx, cy, ex, ey);
      x += density * (0.65 + h1(seed + idx * 23) * 0.75);
    }
    g.stroke();
  }

  function wStipple(g, cx, cy, rx, ry, count, seed, col) {
    g.fillStyle = col || INK_DECK_3;
    for (let i = 0; i < count; i++) {
      const a = h1(seed + i * 19) * Math.PI * 2;
      const r = Math.sqrt(h1(seed + i * 37));
      const px = cx + Math.cos(a) * rx * r;
      const py = cy + Math.sin(a) * ry * r;
      const d = 0.52 + h1(seed + i * 53) * 0.65;
      g.beginPath();
      g.ellipse(px, py, d, d * (0.72 + h1(seed + i * 61) * 0.38), h1(seed + i * 67) * 3.14, 0, Math.PI * 2);
      g.fill();
    }
  }

  // ---- BELOVED STEADY 100% OPAQUE HAND-DRAWN CLOUDS (ZERO WOBBLE, SILKY SLOW DRIFT!) ----
  function drawOpaqueCloud(g, x, y, sc, variant, seed, outlineCol, hatchCol, fillCol) {
    g.save();
    g.translate(x, y);
    g.scale(sc, sc);
    const outC = outlineCol || INK_CLOUD;
    const hatC = hatchCol || INK_CLOUD_F;
    const flC  = fillCol || CLOUD_FILL;
    const lw   = 1.05 / Math.max(0.55, sc);
    const j    = (k, a) => smoothNoise1D(k * 1.3, seed) * (a || 0.55);

    if (variant === 0) {
      g.beginPath();
      g.moveTo(-48 + j(1), 6 + j(2, 0.4));
      g.bezierCurveTo(-51, -2, -39, -9, -29 + j(3), -6 + j(4));
      g.bezierCurveTo(-30, -16, -18, -21, -11 + j(5), -15 + j(6));
      g.bezierCurveTo(-9, -28, 10, -30, 17 + j(7), -16 + j(8));
      g.bezierCurveTo(26, -21, 38, -14, 37 + j(9), -5 + j(10));
      g.bezierCurveTo(47, -5, 52, 2, 44 + j(11), 6.8 + j(12, 0.4));
      g.bezierCurveTo(30, 9.8, 16, 6.8, 2 + j(13), 8.6 + j(14, 0.35));
      g.bezierCurveTo(-14, 10.2, -32, 8.8, -48 + j(1), 6 + j(2, 0.4));
      g.closePath();

      g.fillStyle = flC;
      g.fill();
      g.strokeStyle = outC;
      g.lineWidth = lw;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.stroke();

      g.strokeStyle = hatC;
      g.lineWidth = lw * 0.70;
      g.beginPath();
      g.moveTo(-5, -19); g.quadraticCurveTo(3, -22.5, 10.5, -18.5);
      g.moveTo(-22, -2); g.quadraticCurveTo(-14, -5.5, -6, -2.5);
      g.moveTo(12, -3);  g.quadraticCurveTo(21, -6.5, 29, -2.5);
      for (const [hx, hy, hl] of [
        [-35, 1.4, 3.6], [-31, 0.9, 4.2], [-27, 1.6, 3.4],
        [-7, 2.0, 4.4], [-2.5, 1.4, 4.8], [2, 1.8, 4.4], [6.5, 2.4, 3.6],
        [24, 1.4, 4.0], [28.5, 1.0, 4.2], [33, 1.8, 3.3]
      ]) {
        g.moveTo(hx, hy);
        g.quadraticCurveTo(hx - 1.2, hy + hl * 0.55, hx - 2.6, hy + hl);
      }
      g.stroke();
    } else if (variant === 1) {
      g.beginPath();
      g.moveTo(-40 + j(1), 5 + j(2, 0.35));
      g.bezierCurveTo(-43, -3, -31, -10, -21 + j(3), -8 + j(4));
      g.bezierCurveTo(-18, -16, -5, -17, 1 + j(5), -11 + j(6));
      g.bezierCurveTo(7, -20, 23, -19, 28 + j(7), -8 + j(8));
      g.bezierCurveTo(37, -8, 44, -1, 38 + j(9), 5.4 + j(10, 0.35));
      g.bezierCurveTo(22, 8.2, 4, 6.2, -12 + j(11), 7.6 + j(12, 0.35));
      g.bezierCurveTo(-24, 8.4, -34, 7.2, -40 + j(1), 5 + j(2, 0.35));
      g.closePath();

      g.fillStyle = flC;
      g.fill();
      g.strokeStyle = outC;
      g.lineWidth = lw;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.stroke();

      g.strokeStyle = hatC;
      g.lineWidth = lw * 0.68;
      g.beginPath();
      g.moveTo(9, -12); g.quadraticCurveTo(15.5, -14.5, 21, -11.5);
      for (const [hx, hy, hl] of [
        [-26, 0.6, 3.4], [-22, 0.2, 3.9], [-18, 0.9, 3.1],
        [8, 0.5, 4.0], [12.5, 0.0, 4.4], [17, 0.7, 3.6], [21.5, 1.3, 3.0]
      ]) {
        g.moveTo(hx, hy);
        g.quadraticCurveTo(hx - 1.1, hy + hl * 0.55, hx - 2.3, hy + hl);
      }
      g.stroke();
    } else {
      g.beginPath();
      g.moveTo(-26 + j(1), 4 + j(2, 0.25));
      g.bezierCurveTo(-29, -3, -19, -8, -11 + j(3), -6 + j(4));
      g.bezierCurveTo(-7, -15, 9, -15, 13 + j(5), -5 + j(6));
      g.bezierCurveTo(22, -6, 28, 0, 23 + j(7), 4.5 + j(8, 0.25));
      g.bezierCurveTo(10, 6.8, -12, 6.5, -26 + j(1), 4 + j(2, 0.25));
      g.closePath();

      g.fillStyle = flC;
      g.fill();
      g.strokeStyle = outC;
      g.lineWidth = lw * 0.92;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.stroke();

      g.strokeStyle = hatC;
      g.lineWidth = lw * 0.62;
      g.beginPath();
      for (const [hx, hy, hl] of [[-12, 0.4, 2.8], [-8, 0.0, 3.2], [5, 0.2, 3.0], [9, 0.6, 2.6]]) {
        g.moveTo(hx, hy);
        g.quadraticCurveTo(hx - 0.9, hy + hl * 0.55, hx - 1.8, hy + hl);
      }
      g.stroke();
    }
    g.restore();
  }

  // Smooth gliding distant bird silhouette (ZERO boil jitter — pure graceful wing motion!)
  function drawBird(g, bx, by, sc, flap, col) {
    g.save();
    g.translate(bx, by);
    g.scale(sc, sc);
    g.strokeStyle = col || INK_BIRD;
    g.lineWidth = 0.95 / Math.max(0.6, sc);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-5.6, -flap);
    g.quadraticCurveTo(-2.4, -2.5 - flap * 0.25, 0, 0);
    g.quadraticCurveTo(2.4, -2.5 - flap * 0.25, 5.6, -flap);
    g.stroke();
    g.restore();
  }

  // ---- MINIMAL, CALM DISTANT LANDMARK SILHOUETTES (ZERO BUSY CLUTTER, ZERO WOBBLE!) ----
  // Clean distant tree silhouette (pale atmospheric fill + simple quiet contour — no noisy hatching!)
  function drawQuietTree(g, x, y, sc, seed, fillCol, strokeCol, tinted) {
    g.save();
    g.translate(x, y);
    g.scale(sc, sc);
    const lw = 0.88 / Math.max(0.55, sc);

    // Simple tapering trunk
    const trPts = [[-3.2, 0.5], [-1.8, -10], [-1.5, -21], [1.5, -21], [1.8, -10], [3.3, 0.5]];
    wPolySharp(g, trPts, seed + 1, 0.25, true);
    g.fillStyle = fillCol;
    g.fill();
    g.strokeStyle = strokeCol;
    g.lineWidth = lw;
    g.lineJoin = 'round';
    g.stroke();

    // Clean, calm 100% opaque leaf crown silhouette
    g.beginPath();
    g.moveTo(-9, -17.5);
    g.bezierCurveTo(-19, -18, -21, -27, -15, -30.5);
    g.bezierCurveTo(-19, -37, -11, -43, -5, -40);
    g.bezierCurveTo(-2, -47, 9, -47, 11.5, -39.5);
    g.bezierCurveTo(20, -39, 22, -29, 15.5, -25);
    g.bezierCurveTo(19, -20, 13, -17, 6.5, -17.5);
    g.quadraticCurveTo(0, -16, -9, -17.5);
    g.closePath();

    g.fillStyle = tinted ? '#EFF3EA' : fillCol;
    g.fill();
    g.strokeStyle = strokeCol;
    g.lineWidth = lw;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();
    g.restore();
  }

  // Ultra-minimal distant architectural silhouette (clean geometric massing — ZERO window spam or chimney smoke!)
  function drawDistantBlock(g, b, baseY, seed, fillCol, strokeCol, detailCol, lw) {
    const x = b.x, w = b.w, hh = b.h;
    const topY = baseY - hh;

    g.fillStyle = fillCol;
    g.strokeStyle = strokeCol;
    g.lineWidth = lw || 0.8;
    g.lineJoin = 'round';
    g.lineCap = 'round';

    if (b.style === 'spire') {
      const spH = b.spireH || Math.round(w * 1.15);
      const pts = [[x, baseY], [x, topY], [x + w * 0.5, topY - spH], [x + w, topY], [x + w, baseY]];
      wPolySharp(g, pts, seed, 0.22, true);
      g.fill();
      g.stroke();
      wLine(g, x, topY, x + w, topY, seed + 7, 0.18, lw * 0.85, detailCol);
    } else if (b.style === 'dome') {
      g.beginPath();
      g.moveTo(x, baseY);
      g.lineTo(x, topY);
      g.quadraticCurveTo(x, topY - w * 0.52, x + w * 0.5, topY - w * 0.56);
      g.quadraticCurveTo(x + w, topY - w * 0.52, x + w, topY);
      g.lineTo(x + w, baseY);
      g.closePath();
      g.fill();
      g.stroke();
      wLine(g, x + w * 0.5, topY - w * 0.56, x + w * 0.5, topY - w * 0.56 - 5, seed + 5, 0.15, lw * 0.8, strokeCol);
    } else if (b.style === 'gable') {
      const rh = b.roofH || Math.round(w * 0.28);
      const pts = [[x, baseY], [x, topY], [x + w * 0.5, topY - rh], [x + w, topY], [x + w, baseY]];
      wPolySharp(g, pts, seed, 0.22, true);
      g.fill();
      g.stroke();
      if (b.eave) wLine(g, x, topY, x + w, topY, seed + 9, 0.15, lw * 0.8, detailCol);
    } else if (b.style === 'stepped') {
      const s = Math.round(w * 0.22);
      const pts = [
        [x, baseY], [x, topY], [x + s, topY], [x + s, topY - 5],
        [x + w - s, topY - 5], [x + w - s, topY], [x + w, topY], [x + w, baseY]
      ];
      wPolySharp(g, pts, seed, 0.22, true);
      g.fill();
      g.stroke();
    } else {
      // Serene minimalist flat-roofed building mass
      const pts = [[x, baseY], [x, topY], [x + w, topY], [x + w, baseY]];
      wPolySharp(g, pts, seed, 0.22, true);
      g.fill();
      g.stroke();
    }

    // Optional single whisper-thin architectural setback line (ONLY on sparse near-flank silhouettes — never busy grids!)
    if (b.band && hh >= 24) {
      wLine(g, x + 5, topY + 8, x + w - 5, topY + 8, seed + 17, 0.15, lw * 0.72, detailCol);
    }
  }

  // Minimal distant stone boulder silhouette
  function drawQuietBoulder(g, x, y, sc, seed, fillCol, strokeCol) {
    g.save();
    g.translate(x, y);
    g.scale(sc, sc);
    const lw = 0.85 / Math.max(0.55, sc);
    const pts = [[-13, 0.5], [-11, -9.5], [-3, -15], [8, -13], [13.5, -4.5], [11.5, 0.5]];
    wPolySharp(g, pts, seed + 1, 0.3, true);
    g.fillStyle = fillCol;
    g.fill();
    g.strokeStyle = strokeCol;
    g.lineWidth = lw;
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
  }

  // ---- BALANCED SMASH CAMERA (UNCHANGED PROPORTIONS & CONTROLS) ----
  function addTrauma(view, amount) {
    if (!view || !Number.isFinite(amount) || amount <= 0) return;
    if (isReducedMotion()) { view.trauma = 0; return; }
    view.trauma = clamp((view.trauma || 0) + amount, 0, 1);
  }

  function applyLayerTransform(g, view, pk, zk) {
    const s = view.s || 1;
    const ox = view.ox || 0;
    const oy = view.oy || 0;
    const zoom = view.zoom || 1;
    const fx = Number.isFinite(view.focusX) ? view.focusX : 192;
    const fy = Number.isFinite(view.focusY) ? view.focusY : 138;
    const sx = view.shakeX || 0;
    const sy = view.shakeY || 0;

    const lz = 1 + (zoom - 1) * zk;
    const ls = s * lz;
    const camDx = fx - 192;
    const camDy = fy - 138;
    const lox = ox + (192 - (192 + camDx * pk) * lz) * s + sx * pk * s;
    const loy = oy + (138 - (138 + camDy * pk) * lz) * s + sy * pk * s;
    g.setTransform(ls, 0, 0, ls, lox, loy);
    return { ls, lox, loy, lz };
  }

  function applyWorldTransform(g, view) {
    const m = applyLayerTransform(g, view, 1.0, 1.0);
    const cw = view.cw || W;
    const ch = view.ch || H;
    view.left = (-m.lox - 40) / m.ls;
    view.right = (cw - m.lox + 40) / m.ls;
    view.top = (-m.loy - 40) / m.ls;
    view.bot = (ch - m.loy + 40) / m.ls;
    return m;
  }

  function updateCamera(view, game, cfg) {
    if (!view) return;
    const inCombat = !!(game && (game.phase === 'fight' || game.phase === 'intro' || game.phase === 'roundover'));
    if (!inCombat || !game.mainStage) {
      view.zoom = 1.0;
      view.focusX = 192;
      view.focusY = 138;
      view.camX = 0;
      view.shakeX = 0;
      view.shakeY = 0;
      return;
    }

    const f0 = game.f && game.f[0];
    const f1 = game.f && game.f[1];
    const st = game.mainStage;
    const superActive = !!(view.superFlash && view.superFlash.frames > 0);
    const koZoom = game.phase === 'roundover' && game.age < 38 && !view.blastBeam;

    const f0Wait = !!(f0 && f0.state === 'RESPAWN' && f0.respawnPhase === 'wait');
    const f1Wait = !!(f1 && f1.state === 'RESPAWN' && f1.respawnPhase === 'wait');
    const p0x = f0 && !f0Wait ? f0.x + clamp(f0.vx || 0, -5, 5) * 3.2 : (f1 && !f1Wait ? f1.x : 192);
    const p1x = f1 && !f1Wait ? f1.x + clamp(f1.vx || 0, -5, 5) * 3.2 : (f0 && !f0Wait ? f0.x : 192);
    const p0y = f0 && !f0Wait ? (f0.y || st.y) - 34 : st.y - 34;
    const p1y = f1 && !f1Wait ? (f1.y || st.y) - 34 : st.y - 34;

    let minX = Math.min(p0x, p1x);
    let maxX = Math.max(p0x, p1x);
    const f0On = !f0 || f0Wait || (f0.x >= st.x1 - 24 && f0.x <= st.x2 + 24 && f0.y <= st.y + 24);
    const f1On = !f1 || f1Wait || (f1.x >= st.x1 - 24 && f1.x <= st.x2 + 24 && f1.y <= st.y + 24);
    const bothOnStage = f0On && f1On;

    const zoomPreset = (cfg && cfg.cameraZoom)
      || (root && root.WWInkConfig && root.WWInkConfig.get && root.WWInkConfig.get('visuals.cameraZoom'))
      || 'close';
    const rawUserScale = (cfg && cfg.cameraZoomScale != null)
      ? cfg.cameraZoomScale
      : (root && root.WWInkConfig && root.WWInkConfig.get ? root.WWInkConfig.get('visuals.cameraZoomScale') : 1.0);
    const userScale = clamp(Number(rawUserScale) || 1.0, 0.75, 1.35);
    const zp = zoomPreset === 'wide'
      ? { padX: 104, padY: 48, minZ: 0.38, maxZ: 0.66, bias: 0.88, stagePull: 0.44, stageMargin: 104 }
      : zoomPreset === 'normal'
        ? { padX: 76, padY: 36, minZ: 0.44, maxZ: 0.80, bias: 1.00, stagePull: 0.34, stageMargin: 80 }
        : { padX: 54, padY: 26, minZ: 0.48, maxZ: 0.96, bias: 1.18, stagePull: 0.24, stageMargin: 58 };

    const f0Ledge = !!(f0 && f0.state === 'LEDGE_HANG');
    const f1Ledge = !!(f1 && f1.state === 'LEDGE_HANG');
    if (bothOnStage && !f0Ledge && !f1Ledge) {
      minX = lerp(minX, Math.max(st.x1 - 12, minX - zp.stageMargin), zp.stagePull);
      maxX = lerp(maxX, Math.min(st.x2 + 12, maxX + zp.stageMargin), zp.stagePull);
    } else {
      const offX = (!f0On || f0Ledge) && f0 ? f0.x : (f1 ? f1.x : 192);
      const nearLedgeX = offX < (st.x1 + st.x2) * 0.5 ? st.x1 : st.x2;
      const ledgePad = (f0Ledge || f1Ledge) ? 58 : 32;
      minX = Math.min(minX, nearLedgeX - ledgePad);
      maxX = Math.max(maxX, nearLedgeX + ledgePad);
    }

    let minY = Math.min(p0y, p1y) - 48;
    let maxY = Math.max(p0y, p1y) + 46;
    if (bothOnStage && !f0Ledge && !f1Ledge) {
      maxY = Math.max(maxY, st.y + 42);
    } else {
      minY = Math.min(minY, st.y - 74);
      maxY = Math.max(maxY, (f0Ledge || f1Ledge) ? st.y + 104 : st.y + 68);
    }

    const spanX = (maxX - minX) + zp.padX * 2;
    const spanY = (maxY - minY) + zp.padY * 2;

    const effBias = (bothOnStage && !f0Ledge && !f1Ledge) ? zp.bias : 1.0;
    const reqZoom = Math.min(W / Math.max(1, spanX), H / Math.max(1, spanY)) * effBias;
    const baseZoom = superActive ? Math.max(0.96, zp.maxZ + 0.06) : koZoom ? Math.max(0.88, zp.maxZ) : clamp(reqZoom, zp.minZ, zp.maxZ);
    const targetZoom = clamp(baseZoom * userScale, 0.36, 1.18);

    let rawFx = (minX + maxX) * 0.5;
    let rawFy = (minY + maxY) * 0.5;
    if (bothOnStage && Math.abs(rawFx - 192) <= 18) rawFx = 192;
    const targetFx = superActive
      ? clamp(lerp(rawFx, view.superFlash.x, 0.45), st.x1 + 30, st.x2 - 30)
      : clamp(rawFx, st.x1 - 140, st.x2 + 140);
    const targetFy = clamp(rawFy, -90, 265);

    const inSuperFreeze = !!(game.superFreeze > 0);
    if (game.phase !== 'paused' && (!view.inFreeze || inSuperFreeze)) {
      const zK = (superActive || koZoom) ? 0.12 : (targetZoom < view.zoom ? 0.11 : 0.065);
      view.zoom = lerp(Number.isFinite(view.zoom) ? view.zoom : 0.86, targetZoom, zK);
      view.focusX = lerp(Number.isFinite(view.focusX) ? view.focusX : 192, targetFx, 0.088);
      view.focusY = lerp(Number.isFinite(view.focusY) ? view.focusY : 138, targetFy, 0.078);
      view.camX = clamp((view.focusX - 192) * 0.25, -60, 60);
    }

    const shakeMode = (cfg && cfg.cameraShake) || (root && root.WWInkConfig && root.WWInkConfig.get('visuals.cameraShake')) || 'subtle';
    const reduced = !!(cfg && cfg.reducedMotion) || isReducedMotion();
    const mult = (reduced || shakeMode === 'off') ? 0 : shakeMode === 'full' ? 1.0 : 0.36;
    if (game.phase !== 'paused' && !view.inFreeze && view.trauma > 0) {
      view.trauma = Math.max(0, view.trauma - 0.072);
    }
    if (mult === 0 || view.inFreeze || !(view.trauma > 0.001)) {
      view.shakeX = 0;
      view.shakeY = 0;
    } else {
      const intensity = view.trauma * view.trauma * mult;
      const t = (view.animTick || 0) * 0.85;
      view.shakeX = smoothNoise1D(t, 11) * 5.2 * intensity;
      view.shakeY = smoothNoise1D(t, 47) * 3.6 * intensity;
    }
  }

  // ============================================================================
  // STAGE 1: MEADOW LEDGE — CALM, SPARSE, AIRY DISTANT VALLEY
  // ============================================================================
  function drawMeadowSky(g, tick) {
    const t = tick || 0;
    const spd = isReducedMotion() ? 0 : 1;
    const cFar  = ((152 + t * 0.055 * spd + 110) % 620) - 110;
    const cMid  = ((44  + t * 0.080 * spd + 110) % 620) - 110;
    const cHero = ((278 + t * 0.095 * spd + 110) % 620) - 110;
    drawOpaqueCloud(g, cFar,  54, 0.62, 2, 103, INK_CLOUD_F, INK_FAR_2, CLOUD_FILL);
    drawOpaqueCloud(g, cMid,  74, 0.72, 1, 107, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);
    drawOpaqueCloud(g, cHero, 66, 0.80, 0, 111, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);

    for (let b = 0; b < 3; b++) {
      const bx = ((t * (0.11 + b * 0.03) * spd + b * 165 + 94) % 520) - 70;
      const by = 44 + b * 9 + Math.sin(t * 0.024 + b * 2.1) * 1.6;
      const flap = isReducedMotion() ? 1.2 : Math.sin(t * 0.10 + b * 1.9) * 1.8;
      drawBird(g, bx, by, 0.78 - b * 0.07, flap, INK_BIRD);
    }
  }

  // L2_FAR (pk=0.08): Whisper-soft distant ridge + lone tiny hillside windmill
  function drawMeadowFarValley(g, tick) {
    const t = tick || 0;
    const peaks = [
      [-260, 162], [-160, 140], [-60, 152], [45, 138], [150, 150],
      [255, 136], [355, 148], [465, 138], [580, 156]
    ];
    drawOpaqueHill(g, peaks, 260, 140, 0.5, WASH_FAR, INK_FAR, 0.75);

    // Lone distant windmill perched far out on the right ridge
    const wx = 312, wy = 143;
    const wBody = [[wx - 3.6, wy + 2], [wx - 2.1, wy - 10.5], [wx + 2.1, wy - 10.5], [wx + 3.6, wy + 2]];
    wPolySharp(g, wBody, 145, 0.15, true);
    g.fillStyle = WASH_FAR; g.fill();
    g.strokeStyle = INK_FAR; g.lineWidth = 0.75; g.stroke();
    const ang = isReducedMotion() ? 0.4 : (t * 0.008);
    g.save();
    g.translate(wx, wy - 9.2);
    g.rotate(ang);
    g.strokeStyle = INK_FAR; g.lineWidth = 0.72;
    for (let s = 0; s < 4; s++) {
      g.rotate(Math.PI * 0.5);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -8.4); g.stroke();
      g.fillStyle = WASH_FAR;
      g.fillRect(0.5, -8.0, 1.9, 5.6);
      g.strokeRect(0.5, -8.0, 1.9, 5.6);
    }
    g.restore();
  }

  // L3_MIDFAR (pk=0.14): Low serene distant pasture slope — wide open center sky!
  function drawMeadowMidFar(g, tick, tinted) {
    const hillPts = [];
    for (let x = -240; x <= 640; x += 44) {
      hillPts.push([x, 164 + Math.cos(x * 0.0075 - 0.5) * 6.5]);
    }
    drawOpaqueHill(g, hillPts, 260, 165, 0.4, WASH_MIDFAR, INK_MID, 0.80);

    // Just 2 quiet distant tree silhouettes tucked well away from center combat!
    drawQuietTree(g, 38, 167, 0.48, 184, WASH_MIDFAR, INK_MID, tinted);
    drawQuietTree(g, 376, 163, 0.46, 196, WASH_MIDFAR, INK_MID, tinted);
  }

  // L4_MIDNEAR (pk=0.22): Whisper-pale low meadow horizon with 2 sparse edge landmarks
  function drawMeadowMidNear(g, tick, tinted) {
    const bankPts = [];
    for (let x = -220; x <= 620; x += 44) {
      bankPts.push([x, 177 + Math.sin(x * 0.0085 + 0.4) * 5.0]);
    }
    drawOpaqueHill(g, bankPts, 260, 205, 0.35, WASH_MIDNEAR, INK_NEAR, 0.85);

    // Minimal flanking silhouettes far out on edges — 100% clear open air behind fighters!
    drawQuietTree(g, -22, 178, 0.72, 211, WASH_MIDNEAR, INK_NEAR, tinted);
    drawQuietBoulder(g, 356, 179, 0.62, 223, WASH_MIDNEAR, INK_NEAR);
    drawQuietTree(g, 412, 176, 0.70, 229, WASH_MIDNEAR, INK_NEAR, tinted);
  }

  function drawMeadowDeck(g, st, tinted) {
    const { x1, x2, y } = st;
    const mid = (x1 + x2) * 0.5;
    const cliffPts = [
      [x1 + 2, y + 6], [x2 - 2, y + 6], [x2 - 12, y + 34], [x2 - 38, y + 58],
      [x2 - 68, y + 72], [mid + 76, y + 92], [mid + 16, y + 109],
      [mid - 42, y + 95], [x1 + 58, y + 68], [x1 + 17, y + 39]
    ];

    wPolySharp(g, cliffPts, 401, 1.15, true);
    g.fillStyle = PAPER;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2.05;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();

    // Clean crisp rock fissures inside cliff belly (steady, never jittering!)
    inkSpline(g, [[x1 + 56, y + 15], [x1 + 74, y + 38], [x1 + 96, y + 62]], 411, 0.9, 1.2, INK_DECK_2);
    inkSpline(g, [[mid - 26, y + 16], [mid - 38, y + 48], [mid - 30, y + 84]], 412, 1.0, 1.15, INK_DECK_2);
    inkSpline(g, [[mid + 68, y + 15], [mid + 58, y + 46], [mid + 44, y + 76]], 413, 0.9, 1.15, INK_DECK_2);
    inkSpline(g, [[x2 - 62, y + 18], [x2 - 80, y + 40], [x2 - 96, y + 58]], 414, 0.9, 1.15, INK_DECK_2);

    sketchHatchCluster(g, x1 + 14, x2 - 14, y + 11.5, 8.2, 8.2, -1.5, 420, INK_DECK_2, 0.85);
    wStipple(g, mid - 95, y + 48, 48, 14, 9, 430, INK_DECK_3);
    wStipple(g, mid + 95, y + 46, 48, 14, 9, 431, INK_DECK_3);

    // Overhanging turf slab (bold #111111 hero stage!)
    const turfPts = [
      [x1, y + 0.5], [x2, y + 0.5], [x2, y + 10.8],
      [x2 - 22, y + 13.6], [x2 - 74, y + 10.4], [mid + 64, y + 13.8],
      [mid + 6, y + 10.4], [mid - 58, y + 13.4], [x1 + 54, y + 10.2],
      [x1 + 18, y + 13.0], [x1, y + 10.8]
    ];
    wPolySharp(g, turfPts, 450, 0.65, true);
    g.fillStyle = tinted ? '#EFF4E9' : PAPER;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2.05;
    g.lineJoin = 'round';
    g.stroke();

    wLine(g, x1, y + 0.5, x2, y + 0.5, 455, 0.45, 2.4, INK);
    const tuftPositions = [22, 118, 224, 318, 466, 532];
    for (let i = 0; i < tuftPositions.length; i++) {
      const gx = x1 + tuftPositions[i];
      if (gx > x2 - 14) continue;
      wGrassTuft(g, gx, y + 0.5, 0.65 + h1(465 + i) * 0.25, 470 + i * 7, INK, 0.95);
    }
  }

  // ============================================================================
  // STAGE 2: HIGH TERRACE — SERENE, CONTINUOUS MINIMALIST DISTANT SKYLINE
  // ============================================================================
  // Helper: continuous grounded architectural skyline silhouette (extends cleanly to floorY=260 — ZERO floating bottoms!)
  function drawSkylineBand(g, pts, floorY, fillCol, strokeCol, lw) {
    if (!pts || pts.length < 2) return;
    g.beginPath();
    g.moveTo(pts[0][0], floorY);
    for (let i = 0; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.lineTo(pts[pts.length - 1][0], floorY);
    g.closePath();
    g.fillStyle = fillCol;
    g.fill();

    g.strokeStyle = strokeCol;
    g.lineWidth = lw || 0.78;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
  }

  function drawOldTownSky(g, tick) {
    const t = tick || 0;
    const spd = isReducedMotion() ? 0 : 1;
    const cFar  = ((154 + t * 0.055 * spd + 110) % 620) - 110;
    const cMid  = ((44  + t * 0.080 * spd + 110) % 620) - 110;
    const cHero = ((274 + t * 0.095 * spd + 110) % 620) - 110;
    drawOpaqueCloud(g, cFar,  52, 0.60, 2, 503, INK_CLOUD_F, INK_FAR_2, CLOUD_FILL);
    drawOpaqueCloud(g, cMid,  70, 0.72, 0, 505, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);
    drawOpaqueCloud(g, cHero, 62, 0.78, 1, 507, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);

    for (let b = 0; b < 3; b++) {
      const bx = ((t * (0.12 + b * 0.03) * spd + b * 175 + 110) % 520) - 70;
      const by = 42 + b * 10 + Math.sin(t * 0.026 + b * 2) * 1.7;
      const flap = isReducedMotion() ? 1.2 : Math.sin(t * 0.11 + b * 1.7) * 1.8;
      drawBird(g, bx, by, 0.78 - b * 0.08, flap, INK_BIRD);
    }
  }

  // L2_FAR (pk=0.08): Soft distant coastal hills + whisper-pale continuous far skyline ridge
  function drawOldTownFarSkyline(g) {
    drawOpaqueHill(g, [
      [-260, 164], [-140, 146], [-20, 156], [110, 152], [230, 158], [350, 146], [470, 154], [600, 164]
    ], 260, 515, 0.4, WASH_FAR, INK_FAR, 0.70);

    // Unified whisper-pale distant town silhouette along the valley floor (calm, minimal, grounded!)
    const farLine = [
      [-220, 168], [-150, 168], [-150, 156], [-108, 156], [-108, 164], [-62, 164],
      [-62, 152], [-44, 152], [-44, 160], [10, 160], [10, 154], [24, 154],
      [30, 138], [36, 154], [52, 154], [52, 166], [96, 166], [96, 169],
      [272, 169], [272, 162], [308, 162], [308, 153], [336, 153], [336, 162],
      [380, 162], [380, 154], [428, 154], [428, 164], [490, 164], [490, 158], [580, 158]
    ];
    drawSkylineBand(g, farLine, 260, WASH_FAR, INK_FAR, 0.72);
  }

  // L3_MIDFAR (pk=0.14): Calm low architectural terrace stepping gently open across the center!
  function drawOldTownMidFar(g) {
    const midLine = [
      [-240, 174], [-154, 174], [-154, 162], [-96, 162], [-96, 170], [-36, 170],
      [-36, 165], [14, 165], [14, 174], [66, 174], [66, 179],
      [308, 179], [308, 172], [358, 172], [358, 164], [412, 164], [412, 172],
      [476, 172], [476, 166], [580, 166]
    ];
    drawSkylineBand(g, midLine, 260, WASH_MIDFAR, INK_MID, 0.78);
  }

  // L4_MIDNEAR (pk=0.22): Minimal low distant terrace ledges tucked far out on left & right wings (continuous & grounded to y=260!)
  function drawOldTownMidNear(g) {
    const nearLine = [
      [-240, 176], [-120, 176], [-120, 170], [-54, 170], [-54, 180], [12, 180], [12, 188],
      [362, 188], [362, 178], [426, 178], [426, 171], [500, 171], [500, 178], [600, 178]
    ];
    drawSkylineBand(g, nearLine, 260, WASH_MIDNEAR, INK_NEAR, 0.84);
  }

  // Sleek, calm minimalist stone rooftop terrace deck (clean architectural lines, ZERO boxy clutter!)
  function drawOldTownDeck(g, st, tinted) {
    const { x1, x2, y } = st;
    const w = x2 - x1;
    const mid = (x1 + x2) * 0.5;
    const wallH = 44;

    // 1. Clean tapered stone supporting piers
    for (const side of [-1, 1]) {
      const px = mid + side * (w * 0.28);
      const pPts = [[px - 18, y + wallH - 2], [px + 18, y + wallH - 2], [px + 14, y + wallH + 78], [px - 14, y + wallH + 78]];
      wPolySharp(g, pPts, 680 + side, 0.5, true);
      g.fillStyle = PAPER; g.fill();
      g.strokeStyle = INK; g.lineWidth = 1.75; g.lineJoin = 'round'; g.stroke();
      sketchHatchCluster(g, px - 12, px + 11, y + wallH + 3, 12, 5.8, -0.6, 688 + side, INK_DECK_3, 0.76);
    }

    // 2. Main stone terrace beam
    const bodyPts = [[x1 + 6, y + 10.5], [x2 - 6, y + 10.5], [x2 - 14, y + wallH], [x1 + 14, y + wallH]];
    wPolySharp(g, bodyPts, 601, 0.6, true);
    g.fillStyle = PAPER; g.fill();
    g.strokeStyle = INK; g.lineWidth = 2.0; g.lineJoin = 'round'; g.stroke();

    // Clean horizontal cornice molding line & minimal shadow hatch
    wLine(g, x1 + 14, y + wallH - 9, x2 - 14, y + wallH - 9, 611, 0.35, 1.0, INK_DECK_3);
    sketchHatchCluster(g, x1 + 12, x2 - 12, y + 11.8, 7.6, 7.8, -0.5, 625, INK_DECK_2, 0.8);

    // 3. Playable coping slab ON TOP (exact y!)
    const capPts = [[x1, y + 0.5], [x2, y + 0.5], [x2, y + 11.0], [x1, y + 11.0]];
    wPolySharp(g, capPts, 605, 0.45, true);
    g.fillStyle = tinted ? '#F4EEE4' : PAPER; g.fill();
    g.strokeStyle = INK; g.lineWidth = 2.15; g.lineJoin = 'round'; g.stroke();
    wLine(g, x1, y + 0.5, x2, y + 0.5, 609, 0.35, 2.4, INK);

    // Subtle stone slab joints along coping
    let sx = x1 + 52;
    while (sx < x2 - 36) {
      wLine(g, sx, y + 1.0, sx, y + 10.5, 615 + sx, 0.2, 1.0, INK_DECK_2);
      sx += 58 + Math.round(h1(619 + sx) * 24);
    }
  }

  // ============================================================================
  // STAGE 3: ORCHARD BRIDGE — MINIMAL DISTANT VIADUCT & OPEN TIMBER DECK
  // ============================================================================
  function drawOrchardSky(g, tick) {
    const t = tick || 0;
    const spd = isReducedMotion() ? 0 : 1;
    const cFar  = ((410 + t * 0.055 * spd + 110) % 620) - 110;
    const cMid  = ((60  + t * 0.080 * spd + 110) % 620) - 110;
    const cHero = ((258 + t * 0.095 * spd + 110) % 620) - 110;
    drawOpaqueCloud(g, cFar,  54, 0.62, 2, 701, INK_CLOUD_F, INK_FAR_2, CLOUD_FILL);
    drawOpaqueCloud(g, cMid,  70, 0.72, 1, 705, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);
    drawOpaqueCloud(g, cHero, 64, 0.80, 0, 709, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);

    for (let b = 0; b < 2; b++) {
      const bx = ((t * (0.12 + b * 0.035) * spd + b * 210 + 84) % 520) - 70;
      const by = 44 + b * 10 + Math.sin(t * 0.025 + b * 2) * 1.6;
      const flap = isReducedMotion() ? 1.2 : Math.sin(t * 0.10 + b * 1.8) * 1.8;
      drawBird(g, bx, by, 0.78, flap, INK_BIRD);
    }
  }

  // L2_FAR (pk=0.08): Pale distant hills + serene faint stone aqueduct spanning low horizon
  function drawOrchardFarViaduct(g) {
    const peaks = [
      [-260, 158], [-150, 138], [-40, 150], [75, 136], [190, 148],
      [305, 138], [420, 148], [560, 156]
    ];
    drawOpaqueHill(g, peaks, 260, 715, 0.45, WASH_FAR, INK_FAR, 0.72);

    // Whisper-pale distant stone viaduct far across the valley
    const aqTop = 152, aqBot = 192, archSpan = 38;
    g.fillStyle = WASH_FAR;
    g.strokeStyle = INK_FAR;
    g.lineWidth = 0.72;
    g.beginPath();
    g.moveTo(-140, aqBot);
    g.lineTo(-140, aqTop);
    g.lineTo(540, aqTop);
    g.lineTo(540, aqBot);
    for (let x = 524; x >= -124; x -= archSpan) {
      g.lineTo(x + 12, aqBot);
      g.lineTo(x + 12, aqTop + 15);
      g.arc(x, aqTop + 15, 12, 0, Math.PI, true);
      g.lineTo(x - 12, aqBot);
    }
    g.closePath();
    g.fill();
    g.stroke();
  }

  // L3_MIDFAR (pk=0.14): Gentle low rolling hillside + 2 sparse quiet trees
  function drawOrchardMidFar(g, tick, tinted) {
    const hillPts = [];
    for (let x = -220; x <= 620; x += 44) {
      hillPts.push([x, 168 - Math.cos(x * 0.0075) * 6.0]);
    }
    drawOpaqueHill(g, hillPts, 260, 725, 0.4, WASH_MIDFAR, INK_MID, 0.80);

    drawQuietTree(g, 82, 168, 0.48, 730, WASH_MIDFAR, INK_MID, tinted);
    drawQuietTree(g, 326, 169, 0.46, 734, WASH_MIDFAR, INK_MID, tinted);
  }

  // L4_MIDNEAR (pk=0.22): Low calm distant bank with just 2 edge-flanking tree silhouettes
  function drawOrchardMidNear(g, tick, tinted) {
    const hillPts = [];
    for (let x = -220; x <= 620; x += 44) {
      hillPts.push([x, 180 - Math.cos(x * 0.0085) * 5.0]);
    }
    drawOpaqueHill(g, hillPts, 260, 742, 0.35, WASH_MIDNEAR, INK_NEAR, 0.85);

    drawQuietTree(g, -6, 180, 0.72, 745, WASH_MIDNEAR, INK_NEAR, tinted);
    drawQuietTree(g, 392, 179, 0.70, 759, WASH_MIDNEAR, INK_NEAR, tinted);
  }

  // Clean, bold timber bridge deck (ZERO leg-tangling background rope/posts!)
  function drawOrchardDeck(g, st, tinted) {
    const { x1, x2, y } = st;
    const mid = (x1 + x2) * 0.5;
    const beamH = 26;

    // 1. Timber trestle legs + diagonal braces
    for (const side of [-1, 1]) {
      const lx = mid + side * 122;
      const braceX = side < 0 ? (x1 + 38) : (x2 - 38);
      const brPts = [
        [braceX - side * 5, y + beamH - 2], [braceX + side * 4, y + beamH - 2],
        [lx - side * 6, y + beamH + 46], [lx - side * 12, y + beamH + 40]
      ];
      wPolySharp(g, brPts, 825 + side, 0.5, true);
      g.fillStyle = PAPER; g.fill();
      g.strokeStyle = INK; g.lineWidth = 1.75; g.lineJoin = 'round'; g.stroke();

      const legPts = [[lx - 13, y + beamH - 2], [lx + 13, y + beamH - 2], [lx + 8, y + beamH + 92], [lx - 8, y + beamH + 92]];
      wPolySharp(g, legPts, 820 + side, 0.65, true);
      g.fillStyle = PAPER; g.fill();
      g.strokeStyle = INK; g.lineWidth = 1.85; g.lineJoin = 'round'; g.stroke();
      sketchHatchCluster(g, lx - 9, lx + 8, y + beamH + 4, 14, 5.2, -0.6, 830 + side, INK_DECK_2, 0.8);
    }

    // 2. Main timber bridge beam
    const beamPts = [[x1 + 6, y + 9], [x2 - 6, y + 9], [x2 - 14, y + beamH + 4], [x1 + 14, y + beamH + 4]];
    wPolySharp(g, beamPts, 840, 0.7, true);
    g.fillStyle = tinted ? '#F3ECE0' : PAPER; g.fill();
    g.strokeStyle = INK; g.lineWidth = 2.0; g.lineJoin = 'round'; g.stroke();
    sketchHatchCluster(g, x1 + 14, x2 - 14, y + 10.5, 8.2, 7.6, -1.7, 845, INK_DECK_2, 0.82);

    // 3. Playable Top Timber Deck Plank Slab (exact y!)
    const plankPts = [[x1, y + 0.5], [x2, y + 0.5], [x2, y + 10.5], [x1, y + 10.5]];
    wPolySharp(g, plankPts, 855, 0.5, true);
    g.fillStyle = PAPER; g.fill();
    g.strokeStyle = INK; g.lineWidth = 2.15; g.lineJoin = 'round'; g.stroke();
    wLine(g, x1, y + 0.5, x2, y + 0.5, 859, 0.4, 2.4, INK);

    let px = x1 + 32;
    while (px < x2 - 24) {
      wLine(g, px, y + 0.9, px, y + 10.1, 865 + px, 0.2, 1.05, INK_DECK_2);
      g.fillStyle = INK;
      g.beginPath();
      g.arc(px + 4.5, y + 5.2, 0.85, 0, Math.PI * 2);
      g.fill();
      px += 32 + Math.round(h1(871 + px) * 18);
    }
  }

  // ---- OPTIONAL STORM RAIN ONLY (ZERO DISTRACTING WIND CURLS / FLOATING DEBRIS!) ----
  function drawStormWeather(g, tick, mood) {
    if (mood !== 'storm') return;
    const t = tick || 0;
    g.save();
    g.globalAlpha = 1.0;
    g.strokeStyle = INK_RAIN;
    g.lineWidth = 0.8;
    g.lineCap = 'round';
    g.beginPath();
    for (let r = 0; r < 20; r++) {
      const rx = ((r * 49 + t * 5.2) % 820) - 210;
      const ry = ((r * 71 + t * 11.4) % 420) - 110;
      g.moveTo(rx, ry);
      g.lineTo(rx - 5.5, ry + 15);
    }
    g.stroke();
    g.restore();
  }

  // ---- MAIN 5-PLANE SERENE OPAQUE PARALLAX STAGE RENDERER ----
  function drawParallaxBack(g, stageId, view, tick, mood) {
    const st = getStageDef(stageId);
    const tinted = isColorTintMode();
    const mKey = MOODS.includes(mood) ? mood : 'clear';
    const cw = (view && view.cw) || W;
    const ch = (view && view.ch) || H;

    const cKey = st.id + ':' + (tinted ? 'tint' : 'bw') + ':' + mKey;
    if (procCache[cKey]) perf.hits++;
    else { procCache[cKey] = 1; perf.builds++; }

    // 0. Solid 100% opaque warm sketchbook sky paper
    g.save();
    g.globalAlpha = 1.0;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = mKey === 'twilight' ? (tinted ? '#F3E9DC' : '#F4F1EA') : PAPER;
    g.fillRect(0, 0, cw, ch);
    g.restore();

    // 1. L1_SKY (pk=0.04, zk=0.08): Calm opaque drifting clouds & gliding birds
    g.save();
    g.globalAlpha = 1.0;
    applyLayerTransform(g, view, 0.04, 0.08);
    if (st.id === 'kyoto') drawMeadowSky(g, tick);
    else if (st.id === 'mesa') drawOldTownSky(g, tick);
    else drawOrchardSky(g, tick);
    g.restore();

    // 2. L2_FAR (pk=0.08, zk=0.14): Whisper-soft distant horizon
    g.save();
    g.globalAlpha = 1.0;
    applyLayerTransform(g, view, 0.08, 0.14);
    if (st.id === 'kyoto') drawMeadowFarValley(g, tick);
    else if (st.id === 'mesa') drawOldTownFarSkyline(g);
    else drawOrchardFarViaduct(g);
    g.restore();

    // 3. L3_MIDFAR (pk=0.14, zk=0.22): Sparse distant landscape
    g.save();
    g.globalAlpha = 1.0;
    applyLayerTransform(g, view, 0.14, 0.22);
    if (st.id === 'kyoto') drawMeadowMidFar(g, tick, tinted);
    else if (st.id === 'mesa') drawOldTownMidFar(g);
    else drawOrchardMidFar(g, tick, tinted);
    g.restore();

    // 4. L4_MIDNEAR (pk=0.22, zk=0.30): Pale low valley edge accents
    g.save();
    g.globalAlpha = 1.0;
    applyLayerTransform(g, view, 0.22, 0.30);
    if (st.id === 'kyoto') drawMeadowMidNear(g, tick, tinted);
    else if (st.id === 'mesa') drawOldTownMidNear(g);
    else drawOrchardMidNear(g, tick, tinted);
    g.restore();

    if (mKey === 'storm') {
      g.save();
      applyLayerTransform(g, view, 0.50, 0.58);
      drawStormWeather(g, tick, mKey);
      g.restore();
    }

    // 5. L5_DECK (World Plane, pk=1.00): Bold crisp #111111 floating stage deck!
    g.save();
    g.globalAlpha = 1.0;
    applyWorldTransform(g, view);
    if (st.id === 'kyoto') drawMeadowDeck(g, st, tinted);
    else if (st.id === 'mesa') drawOldTownDeck(g, st, tinted);
    else drawOrchardDeck(g, st, tinted);
    g.restore();

    applyWorldTransform(g, view);
  }

  function drawParallaxFore(g, stageId, view, tick) {
    applyWorldTransform(g, view);
  }

  // ---- CLEAN MINIMALIST STAGE SELECT PREVIEW CARDS ----
  function drawStagePreview(g, stageId, x, y, w, h) {
    const st = getStageDef(stageId);
    const tinted = isColorTintMode();

    g.save();
    g.globalAlpha = 1.0;
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();

    g.fillStyle = PAPER;
    g.fillRect(x, y, w, h);

    if (st.id === 'kyoto') {
      drawOpaqueCloud(g, x + w * 0.66, y + h * 0.24, 0.28, 0, 954, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);
      drawBird(g, x + w * 0.28, y + h * 0.22, 0.42, 1.1, INK_BIRD);
      drawOpaqueHill(g, [[x, y + h * 0.58], [x + w * 0.38, y + h * 0.50], [x + w * 0.74, y + h * 0.56], [x + w, y + h * 0.52]], y + h, 950, 0.3, WASH_FAR, INK_FAR, 0.65);
      drawOpaqueHill(g, [[x, y + h * 0.65], [x + w * 0.5, y + h * 0.62], [x + w, y + h * 0.65]], y + h, 951, 0.3, WASH_MIDNEAR, INK_NEAR, 0.72);
      drawQuietTree(g, x + w * 0.16, y + h * 0.65, 0.28, 952, WASH_MIDNEAR, INK_NEAR, tinted);
    } else if (st.id === 'mesa') {
      const by = y + h * 0.68;
      drawOpaqueCloud(g, x + w * 0.54, y + h * 0.22, 0.28, 1, 962, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);
      drawBird(g, x + w * 0.24, y + h * 0.24, 0.42, 1.0, INK_BIRD);
      drawDistantBlock(g, { x: x + w * 0.18, w: w * 0.08, h: h * 0.24, style: 'spire', spireH: h * 0.12 }, by, 963, WASH_FAR, INK_FAR, INK_FAR_2, 0.65);
      drawDistantBlock(g, { x: x + w * 0.72, w: w * 0.09, h: h * 0.20, style: 'dome' }, by, 964, WASH_FAR, INK_FAR, INK_FAR_2, 0.65);
      drawDistantBlock(g, { x: x + w * 0.04, w: w * 0.20, h: h * 0.15, style: 'flat' }, by, 965, WASH_MIDNEAR, INK_NEAR, INK_NEAR_2, 0.72);
      drawDistantBlock(g, { x: x + w * 0.78, w: w * 0.18, h: h * 0.14, style: 'flat' }, by, 966, WASH_MIDNEAR, INK_NEAR, INK_NEAR_2, 0.72);
    } else {
      drawOpaqueCloud(g, x + w * 0.56, y + h * 0.22, 0.28, 0, 973, INK_CLOUD, INK_CLOUD_F, CLOUD_FILL);
      drawBird(g, x + w * 0.26, y + h * 0.26, 0.42, 1.1, INK_BIRD);
      drawOpaqueHill(g, [[x, y + h * 0.58], [x + w * 0.5, y + h * 0.52], [x + w, y + h * 0.58]], y + h, 969, 0.3, WASH_FAR, INK_FAR, 0.65);
      drawOpaqueHill(g, [[x, y + h * 0.65], [x + w * 0.5, y + h * 0.63], [x + w, y + h * 0.65]], y + h, 970, 0.3, WASH_MIDNEAR, INK_NEAR, 0.72);
      drawQuietTree(g, x + w * 0.18, y + h * 0.65, 0.28, 971, WASH_MIDNEAR, INK_NEAR, tinted);
      drawQuietTree(g, x + w * 0.84, y + h * 0.65, 0.26, 972, WASH_MIDNEAR, INK_NEAR, tinted);
    }

    const widthRatio = st.widthTag === 'WIDE' ? 0.76 : st.widthTag === 'COMPACT' ? 0.62 : 0.68;
    const dw = w * widthRatio;
    const dx = x + (w - dw) * 0.5;
    const dy = y + h * 0.70;
    const dPts = st.id === 'kyoto'
      ? [[dx, dy], [dx + dw, dy], [dx + dw - 6, dy + 13], [dx + dw * 0.5, dy + 17], [dx + 6, dy + 13]]
      : [[dx, dy], [dx + dw, dy], [dx + dw - 3, dy + 12], [dx + 3, dy + 12]];
    wPolySharp(g, dPts, 980 + st.index, 0.45, true);
    g.fillStyle = PAPER; g.fill();
    g.strokeStyle = INK; g.lineWidth = 1.35; g.lineJoin = 'round'; g.stroke();
    wLine(g, dx, dy, dx + dw, dy, 985 + st.index, 0.3, 1.75, INK);
    sketchHatchCluster(g, dx + 5, dx + dw - 5, dy + 3.5, 4.5, 4.5, -0.6, 990 + st.index, INK_DECK_2, 0.65);

    g.restore();

    g.save();
    g.strokeStyle = INK;
    g.lineWidth = 1.25;
    g.strokeRect(x, y, w, h);
    g.restore();
  }

  // ---- OFF-SCREEN MAGNIFYING BUBBLE POINTERS ----
  function drawOffscreenBubbles(g, game, view, drawPortraitFn) {
    if (!game || !game.f || !view) return;
    const enabled = root && root.WWInkConfig && typeof root.WWInkConfig.get === 'function'
      ? root.WWInkConfig.get('visuals.offscreenBubbles') !== false
      : true;
    if (!enabled) return;

    const s = view.s || 1;
    const ox = view.ox || 0;
    const oy = view.oy || 0;
    const zoom = view.zoom || 1;
    const fx = Number.isFinite(view.focusX) ? view.focusX : 192;
    const fy = Number.isFinite(view.focusY) ? view.focusY : 138;

    g.save();
    g.setTransform(s, 0, 0, s, ox, oy);
    for (let i = 0; i < 2; i++) {
      const f = game.f[i];
      if (!f || f.hp <= 0 || f.state === 'RESPAWN') continue;
      const sx = 192 + (f.x - fx) * zoom;
      const sy = 138 + ((f.y - 34) - fy) * zoom;
      if (sx >= 6 && sx <= W - 6 && sy >= 6 && sy <= H - 6) continue;

      const bx = clamp(sx, 20, W - 20);
      const by = clamp(sy, 26, H - 18);
      const ang = Math.atan2(sy - by, sx - bx);
      const bz = game.blastZone;
      const danger = !!(bz && (f.x < bz.left + 68 || f.x > bz.right - 68 || f.y > bz.bottom - 68 || f.y < bz.top + 68));
      const r = 13.0;

      g.save();
      g.translate(bx, by);
      g.save();
      g.rotate(ang);
      g.fillStyle = danger ? ACCENT_RED : INK;
      g.beginPath();
      g.moveTo(r + 6.0, 0);
      g.lineTo(r - 1.5, -4.2);
      g.lineTo(r - 1.5, 4.2);
      g.closePath();
      g.fill();
      g.restore();

      g.fillStyle = PAPER;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = danger ? ACCENT_RED : INK;
      g.lineWidth = danger ? 2.1 : 1.7;
      g.stroke();

      if (typeof drawPortraitFn === 'function') {
        g.save();
        g.beginPath();
        g.arc(0, 0, r - 1.5, 0, Math.PI * 2);
        g.clip();
        try { drawPortraitFn(g, f.id, -r, -r, r * 2, r * 2, i === 0 ? 1 : -1); } catch {}
        g.restore();
      } else {
        g.fillStyle = INK;
        g.font = 'bold 9px monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(i === 0 ? 'P1' : 'P2', 0, 0.5);
      }

      if (typeof f.damagePct === 'number') {
        g.fillStyle = PAPER;
        g.fillRect(-11, r + 1, 22, 8);
        g.strokeStyle = INK;
        g.lineWidth = 1;
        g.strokeRect(-11, r + 1, 22, 8);
        g.fillStyle = danger ? ACCENT_RED : INK;
        g.font = 'bold 6.5px monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(Math.round(f.damagePct) + '%', 0, r + 5.2);
      }
      g.restore();
    }
    g.restore();
  }

  function getPerf() {
    return {
      hits: perf.hits,
      builds: perf.builds,
      layerCount: perf.layerCount
    };
  }

  function resetPerf() {
    perf.hits = 0;
    perf.builds = 0;
  }

  root.WWInkStages = Object.freeze({
    MOODS,
    TRAUMA_PRESETS,
    LAYER_DEPTHS,
    listStages,
    getStageDef,
    resolveStageId,
    updateCamera,
    addTrauma,
    applyLayerTransform,
    applyWorldTransform,
    drawParallaxBack,
    drawParallaxFore,
    drawStagePreview,
    drawOffscreenBubbles,
    invalidateCache,
    getPerf,
    resetPerf
  });
})(typeof window !== 'undefined' ? window : globalThis);
