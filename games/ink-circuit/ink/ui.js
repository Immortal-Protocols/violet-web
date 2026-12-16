/* Ink Circuit — Cohesive Hand-Drawn Ink UI, Stage Select, Circuit Map &
 * Humorous Character-Specific Illustrated End-of-Match Screen (Section 09).
 *
 * Self-contained IIFE module (zero external dependencies, headless Node VM safe).
 * Reuses window.WWScreen.helpers + WWInkConfig + WWBuntstift + WWInkStages +
 * WWInkProgression with deterministic fallbacks so it renders cleanly both live
 * and in standalone headless smoke tests.
 *
 * Exposes window.WWInkUI.
 */
(function (root) {
  'use strict';

  const W = 384;
  const H = 224;
  const GROUND = 189;

  const DEFAULT_INK = '#111111';
  const DEFAULT_PAPER = '#FAF9F5';
  const DEFAULT_WHITE = '#FFFFFF';
  const GRAY_DARK = '#5E5C56';
  const GRAY_MID = '#B5B3AB';
  const GRAY_LIGHT = '#E6E4DD';

  const DEFAULT_ROSTER = Object.freeze([
    'ryu', 'honda', 'blanka', 'guile', 'ken', 'chunli',
    'zangief', 'dhalsim', 'nib', 'bored', 'robber',
    'neo', 'bolt', 'kuro', 'roller', 'bubba',
    'janitor', 'bride', 'ash', 'rocky',
    'knight', 'news', 'caveman', 'swatter', 'ronin', 'axeman', 'monkey', 'ninja', 'paladin',
    'priest', 'shaolin', 'kaze',
    'batter', 'buster', 'aegis', 'lancer', 'noir', 'sniper', 'kingpin',
    'whip', 'breacher', 'demoman', 'recon', 'elektra', 'samus', 'yogamom'
  ]);

  const DEFAULT_NAMES = Object.freeze({
    ryu: 'THE COP', honda: 'SGT. BRASS', blanka: 'XENO', guile: 'EL MARIACHI',
    ken: 'BONES', chunli: 'GRANNY PEARL', zangief: 'THE SLUMP', dhalsim: 'PROF. HAWK',
    nib: 'MASTER HASHI', bored: 'BORED GUY', robber: 'THE BURGLAR',
    neo: 'NEO-01', bolt: 'THE BOLT-MAN', kuro: 'KURO', roller: 'HIGH ROLLER',
    bubba: 'BUBBA', janitor: 'APOLLO', bride: 'THE BRIDE',
    ash: 'CHAINSAW ASH', rocky: 'THE UNDERDOG',
    knight: 'BUCKET KNIGHT', news: 'NEWSPAPER MAN', caveman: 'CAVEMAN',
    swatter: 'SWATTER GRAN', ronin: 'KENSEI', axeman: 'TINY AXE',
    monkey: 'BONGO', ninja: 'KAGE', paladin: 'SIR VALIANT',
    priest: 'FATHER INK', shaolin: 'MASTER BO', kaze: 'KAZE',
    batter: 'SLUGGER CASEY', buster: 'CLOUDBLADE', aegis: 'SIR AEGIS', lancer: 'SIR LANCE',
    noir: 'MARV NOIR', sniper: 'DEADEYE', kingpin: 'THE KINGPIN', whip: 'VEX CHAIN',
    breacher: 'SGT. BREACH', demoman: 'SAPPER BOOM', recon: 'GHOST OPS',
    elektra: 'ELEKTRA', samus: 'SAMUS INK', yogamom: 'YOGA MOM',
    balrog: 'BRICK', vega: 'SHEAR', sagat: 'KEYSTONE', bison: 'VELLUM',
    inkgoblin: 'SCRIBBLE IMP', bouncer: 'IRON BOUNCER', shadowink: 'INK PHANTOM',
    boss_king: 'KING BLOT', boss_mecha: 'TITAN MK-IV', boss_reaper: 'LORD ERASER'
  });

  const DEFAULT_DISTRICTS = Object.freeze({
    ryu: 'DONUT PRECINCT', honda: 'BOOT CAMP', blanka: 'CARGO BAY', guile: 'PLAZA FIESTA',
    ken: 'BONE YARD', chunli: 'BAKERY SQUARE', zangief: 'GAS STATION LOT', dhalsim: 'STAR OBSERVATORY',
    nib: 'NOODLE DOJO', bored: 'DMV WAITING ROOM', robber: 'BANK VAULT',
    neo: 'SMART LIVING ROOM', bolt: 'WEST TEXAS MOTEL', kuro: 'MOUNTAIN DOJO', roller: 'NEON CASINO FLOOR',
    bubba: 'BACKYARD TAILGATE', janitor: 'ORBITAL DECK 9', bride: 'HOUSE OF BLUE LEAVES',
    ash: 'WOODLAND CABIN', rocky: 'MEATPACKER GYM',
    knight: 'SCRAP CASTLE', news: 'CORNER NEWSSTAND', caveman: 'FLINT CAVE',
    swatter: 'SUNROOM PORCH', ronin: 'BAMBOO COURTYARD', axeman: 'TIMBER CLEARING',
    monkey: 'CANOPY VINEYARD', ninja: 'MOONLIT ROOFTOP', paladin: 'CITADEL BRIDGE',
    priest: 'CLOISTER SPIRE', shaolin: 'CLOUD TEMPLE', kaze: 'BAMBOO COURTYARD',
    batter: 'SANDLOT DIAMOND', buster: 'REACTOR BRIDGE', aegis: 'BASTION GATE', lancer: 'TOURNAMENT LISTS',
    noir: 'BASIN CITY ALLEY', sniper: 'CLOCKTOWER PERCH', kingpin: 'PENTHOUSE VAULT', whip: 'BELFRY CHAINS',
    breacher: 'BREACH HOUSE', demoman: 'MUNITIONS DEPOT', recon: 'BLACKSITE ROOF',
    elektra: 'CRIMSON ROOFTOP', samus: 'CRATERIA DECK', yogamom: 'SUNLIT STUDIO',
    balrog: 'THE BRAWL PIT', vega: 'RED MESA GORGE', sagat: 'KEYSTONE MINE', bison: 'THE COUNTY PRESS',
    inkgoblin: 'SCRIBBLE ALLEY', bouncer: 'VIP DOOR', shadowink: 'SHADOW MARGIN',
    boss_king: 'CROWN OF INK', boss_mecha: 'SCRAP FOUNDRY', boss_reaper: 'FINAL ERASURE'
  });

  const DEFAULT_QUOTES = Object.freeze({
    ryu: ['THE COP WROTE A TICKET WHILE NIBBLING HIS DONUT.', 'HE FORGOT TO READ THEM THEIR RIGHTS.'],
    honda: ['SGT. BRASS SWEPT UP FORTY BRASS SHELLS.', 'STILL SALUTING ON COMMAND.'],
    blanka: ['XENO STUFFED THEIR HAT INTO THE AIR VENT.', 'NOBODY ASKED FOR A REMATCH.'],
    guile: ['EL MARIACHI STRUMMED ONE LAST BROKEN CHORD.', 'THE GUITAR WAS NOW IN TWO PIECES.'],
    ken: ['BONES BOWLED HIS OWN SKULL FOR A STRIKE.', 'NOT A SINGLE RIB OUT OF PLACE.'],
    chunli: ['GRANNY PEARL LECTURED THE ENTIRE LINE.', 'NEVER CUT IN FRONT AT THE BAKERY.'],
    zangief: ['THE SLUMP SIPPED HIS CRUSHED SODA CUP.', 'THE TROPHY REMAINED COMPLETELY IGNORED.'],
    dhalsim: ['PROF. HAWK PROVED THETA = 42 DEG KO!', 'BOTH ROBO-FISTS PASSED PEER REVIEW.'],
    nib: ['MASTER HASHI CAUGHT A FLY WITH CHOPSTICKS.', 'THE FLY BOWED AND APOLOGIZED.'],
    bored: ['BORED GUY HELD TICKET #048 DEADPAN.', 'SIGN STILL STUCK ON NOW SERVING: 004.'],
    robber: ['THE BURGLAR TIPTOED OFF WITH THE $ SACK.', 'DOLLAR BILLS TRAILED DOWN MAIN STREET.'],
    neo: ['NEO-01 CALIBRATED BOTH ROBOT HANDS AT 99%.', 'THE LIVING ROOM HAS NEVER BEEN SAFER.'],
    bolt: ['THE BOLT-MAN POCKETED HIS LUCKY QUARTER.', 'YOU DID NOT HAVE TO CALL IT.'],
    kuro: ['KURO TIED HIS BLACK BELT WITHOUT A SWEAT.', 'FLYING KICKS & PURE KARATE FORM.'],
    roller: ['HIGH ROLLER HIT 777 WITH BRASS KNUCKLES & ACES.', 'THE PIT BOSS LOCKED THE VAULT DOOR.'],
    bubba: ['BUBBA LEANED ON HIS SHOVEL BY THE TAILGATE.', 'FRESH GRAVEL NEVER TELLS TALES.'],
    janitor: ['APOLLO TOPPED OFF HIS JETPACK FUEL TANK.', 'ORBITAL DECK 9 CLEAR FOR TAKEOFF.'],
    bride: ['THE BRIDE WIPED HER HANZO BLADE CLEAN.', 'ONE MORE NAME CROSSED OFF THE LIST.'],
    ash: ['CHAINSAW ASH REVVED HIS ARM & SMILED.', 'HAIL TO THE KING. GROOVY.'],
    rocky: ['THE UNDERDOG RAISED BOTH GLOVES HIGH.', 'IT AIN\'T OVER TILL THE FINAL BELL!'],
    knight: ['CLANG! HE NEVER EVEN LIFTED THE BUCKET.', 'STILL HAS NO IDEA WHO HE BONKED.'],
    news: ['EXTRA! EXTRA! READ ALL ABOUT THAT KNOCKOUT!', 'HOT OFF THE MORNING PRESS.'],
    caveman: ['UGG SMASH ROCK. BIG GROUND PUNCH GOOD.', 'HE IMMEDIATELY FORGOT WHY HE WON.'],
    swatter: ['THWACK!! NOT A SINGLE FLY LEFT BUZZING.', 'SWATTER GRAN WIPED HER GLASSES CLEAN.'],
    ronin: ['TWO DELIBERATE CUTS. ONE ELEGANT TSUKI.', 'KENSEI SHEATHED HIS ODACHI IN SILENCE.'],
    axeman: ['THE GIANT AXE WAS TWICE HIS HEIGHT.', 'HE SWUNG IT ANYWAY. TIMBERRRR!'],
    monkey: ['OOH-OOH-AAH-AAH!! BONGO PEELED THE GOLDEN BANANA.', 'THE WHOLE CANOPY CHEERED FROM THE VINES.'],
    ninja: ['TWO SHADOWS CROSSED. NEITHER MADE A SOUND.', 'KAGE VANISHED IN A PUFF OF WET INK.'],
    paladin: ['HEAVY STEEL. NOBLE FOOTWORK. UNBROKEN VOW.', 'SIR VALIANT PLANTED HIS GREATSWORD IN VICTORY.'],
    priest: ['FATHER INK WALKED SERENELY OFF THE CLIFF INTO THE SUNSET.', 'BLESSED BE THE RING-OUT.'],
    shaolin: ['THE BO-STAFF TOUCHED STONE AND THE DUST SETTLED.', 'MASTER BO BOWED IN PERFECT STILLNESS.'],
    kaze: ['TWO KUNAIS FLASHED ONCE IN THE BAMBOO WIND.', 'KAZE WAS ALREADY GONE.'],
    batter: ['CRACK!! OUT OF THE PARK IN THE BOTTOM OF THE NINTH.', 'CASEY FLIPPED THE BAT AND JOGGED HOME.'],
    buster: ['ONE HEAVY LIMIT-BREAK CLEAVE.', 'CLOUDBLADE RESTED THE BUSTER SWORD ON HIS SHOULDER.'],
    aegis: ['STEEL SHIELD HELD. NOT A SINGLE SCRATCH.', 'SIR AEGIS RAISED HIS CREST IN HONOR.'],
    lancer: ['UNHORSED AT FULL GALLOP.', 'SIR LANCE LOWERED HIS TOURNAMENT PENNANT.'],
    noir: ['RAIN WASHED THE ALLEY CLEAN. RED TIE STAYED DRY.', 'BASIN CITY NEVER SLEEPS.'],
    sniper: ['ONE LOCK. ONE BREATH. ONE SHOT.', 'DEADEYE PACKED THE TRIPOD BEFORE THE SHELL HIT FLOOR.'],
    kingpin: ['NOT A WRINKLE ON THE WHITE SUIT.', 'THIS CITY BELONGS TO THE KINGPIN.'],
    whip: ['IRON LINKS COILED BACK IN TOTAL SILENCE.', 'VEX CHAIN NEVER NEEDED TO STEP CLOSE.'],
    breacher: ['DOOR OFF THE HINGES. ROOM CLEAR.', 'SGT. BREACH RACKED ONE LAST SHELL.'],
    demoman: ['CLICK. BOOM. MISSION ACCOMPLISHED.', 'SAPPER BOOM NEVER EVEN LOOKED BACK.'],
    recon: ['TARGET MARKED. DRONE RETURNING TO BASE.', 'GHOST OPS VANISHED INTO NIGHT VISION.'],
    elektra: ['CRIMSON RIBBONS SETTLED ON THE ROOFTOP.', 'ELEKTRA SPUN BOTH SAI CLEAN.'],
    samus: ['BOUNTY COLLECTED. CHARGE SHOT STORED.', 'SAMUS INK RECALLED HER GUNSHIP.'],
    yogamom: ['DEEP BREATH IN... AND EXHALE.', 'SALUTE THE SUN! GREAT POSTURE TODAY!'],
    balrog: ['BRICK LOCKED UP THE BRAWL PIT.', 'THE ROPES NEEDED RE-TYING.'],
    vega: ['SHEAR SLICED THE BRIDGE ROPE CLEAN IN TWO.', 'SOMEHOW IT GREW LONGER.'],
    sagat: ['KEYSTONE PARKED THE STEAM LOCOMOTIVE.', 'THE QUARRY FELL SILENT.'],
    bison: ['VELLUM PRINTED THE EXTRA EDITION.', 'THE PRESSES NEVER STOP.'],
    inkgoblin: ['SCRIBBLE IMP DOODLED ALL OVER THE MARGIN!', 'HEHEHEHE!!'],
    bouncer: ['IRON BOUNCER CHECKED THE VIP LIST.', 'YOUR NAME WAS NOT ON IT.'],
    shadowink: ['INK PHANTOM MELTED INTO THE MARGINS.', 'ONLY WET INK REMAINED.'],
    boss_king: ['KING BLOT STAMPED THE ROYAL SEAL!', 'ALL SHALL BOW TO THE INK MONARCH.'],
    boss_mecha: ['TITAN MK-IV VENTED PRESSURIZED STEAM.', 'TARGET NEUTRALIZED.'],
    boss_reaper: ['LORD ERASER WIPED THE PAGE CLEAN.', 'NOTHING LEFT BUT WHITE PAPER.']
  });

  const FALLBACK_STAGES = Object.freeze([
    { id: 'kyoto',   name: 'MEADOW LEDGE',   subtitle: 'QUIET FIELD · SKETCHBOOK',   widthTag: 'STANDARD', width: 560, x1: -88,  x2: 472, y: 189 },
    { id: 'mesa',    name: 'OLD TOWN ROOF',  subtitle: 'GABLED PARAPET · INK',       widthTag: 'WIDE',     width: 630, x1: -123, x2: 507, y: 188 },
    { id: 'rooftop', name: 'ORCHARD BRIDGE', subtitle: 'TIMBER CROSSING · HILLSIDE', widthTag: 'COMPACT',  width: 500, x1: -58,  x2: 442, y: 189 }
  ]);

  const STAGE_CARD_LABELS = Object.freeze({
    kyoto: 'MEADOW LEDGE',
    mesa: 'OLD TOWN ROOF',
    rooftop: 'ORCHARD BRIDGE'
  });

  const MODES = Object.freeze(['levels', 'circuit', 'versus', 'training']);
  const DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard', 'master']);
  const MOODS = Object.freeze(['clear', 'twilight', 'storm']);
  const MOOD_LABELS = Object.freeze({
    clear: 'DAY',
    high_noon: 'NOON',
    twilight: 'DUSK',
    storm: 'STORM'
  });

  // UI focus & interactive cursor state
  const uiState = {
    attractFocus: 0,      // 0:LEVELS, 1:CIRCUIT, 2:VERSUS, 3:TRAINING, 4:SETTINGS
    stageFocusIdx: 0,     // 0..2
    levelFocusIdx: 0,     // 0..7
    stageMood: 'clear',
    circuitFocus: 0,      // 0 or 1 for branch/stamp selection
    endFocus: 0,          // 0:PRIMARY, 1:FIGHTERS/LEVELS, 2:STAGES/FIGHTERS, 3:TITLE
    hoverId: '',          // current hovered control id for subtle visual lift & pointer cursor
    openSettingsFn: null,
    closeSettingsFn: null
  };

  // ---- Deterministic Static Hash & Math ----
  function h1(n) {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function num(v, fb) {
    return (typeof v === 'number' && Number.isFinite(v)) ? v : fb;
  }

  function hitRect(x, y, r) {
    return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function isCanvasCtx(obj) {
    return !!obj && (typeof obj.beginPath === 'function' || typeof obj.fillRect === 'function' || typeof obj.stroke === 'function');
  }

  function resolveDrawArgs(game, a, b, c) {
    if (isCanvasCtx(a)) return { ctx: a, view: b || null, extra: c };
    return { ctx: (game && game.g) || null, view: a || null, extra: b };
  }

  // ---- Helper Bridges to WWScreen.helpers, WWInkConfig, WWBuntstift, WWInkStages, WWInkProgression ----
  function HLP() {
    return (root.WWScreen && root.WWScreen.helpers) || null;
  }

  function INK_COL() {
    const h = HLP();
    return (h && h.INK) || DEFAULT_INK;
  }

  function PAPER_COL() {
    const h = HLP();
    return (h && h.PAPER) || DEFAULT_PAPER;
  }

  function WHITE_COL() {
    const h = HLP();
    return (h && h.PURE_WHITE) || DEFAULT_WHITE;
  }

  function isPencil() {
    try {
      if (root.WWBuntstift && typeof root.WWBuntstift.isEnabled === 'function') {
        return !!root.WWBuntstift.isEnabled();
      }
      const cfg = root.WWInkConfig && root.WWInkConfig.get && root.WWInkConfig.get();
      return !!(cfg && cfg.visuals && cfg.visuals.artMode === 'pencil');
    } catch (_) {
      return false;
    }
  }

  function getCharAccent(id, fallback) {
    try {
      if (root.WWBuntstift && typeof root.WWBuntstift.getCharPalette === 'function') {
        const pal = root.WWBuntstift.getCharPalette(id, 0);
        if (pal && pal.primary) return pal.primary;
      }
    } catch (_) {}
    return fallback || '#4A6785';
  }

  function getCharPalette(id) {
    try {
      if (root.WWBuntstift && typeof root.WWBuntstift.getCharPalette === 'function') {
        return root.WWBuntstift.getCharPalette(id, 0);
      }
    } catch (_) {}
    return { primary: '#4A6785', secondary: '#CFA144', tertiary: '#C9443A', fx: '#CFA144' };
  }

  function getRosterList() {
    const h = HLP();
    if (h && Array.isArray(h.ROSTER) && h.ROSTER.length) return h.ROSTER;
    if (root.WWInkConfig && Array.isArray(root.WWInkConfig.PLAYABLE_ROSTER)) return root.WWInkConfig.PLAYABLE_ROSTER;
    return DEFAULT_ROSTER;
  }

  function getFighterName(id) {
    const h = HLP();
    if (h && h.NAMES && h.NAMES[id]) return h.NAMES[id];
    if (root.WWInkConfig && root.WWInkConfig.ROSTER_META && root.WWInkConfig.ROSTER_META[id]) {
      return root.WWInkConfig.ROSTER_META[id].name;
    }
    return DEFAULT_NAMES[id] || String(id || 'FIGHTER').toUpperCase();
  }

  function getDistrictName(id) {
    const h = HLP();
    if (h && h.DISTRICTS && h.DISTRICTS[id]) return h.DISTRICTS[id];
    return DEFAULT_DISTRICTS[id] || 'INK CIRCUIT';
  }

  function getQuoteLines(id) {
    const h = HLP();
    if (h && h.QUOTES && h.QUOTES[id]) return h.QUOTES[id];
    return DEFAULT_QUOTES[id] || DEFAULT_QUOTES.ryu;
  }

  function getRosterMeta(id) {
    if (root.WWInkConfig && typeof root.WWInkConfig.getRosterMeta === 'function') {
      return root.WWInkConfig.getRosterMeta(id);
    }
    if (root.WWInkConfig && root.WWInkConfig.ROSTER_META && root.WWInkConfig.ROSTER_META[id]) {
      return root.WWInkConfig.ROSTER_META[id];
    }
    return {
      id: id || 'ryu',
      name: getFighterName(id),
      classTag: 'ALL-ROUNDER',
      archetype: 'Balanced All-Rounder',
      stats: { weight: 3, speed: 3, power: 3, recovery: 3 },
      gimmick: 'HAND-INKED STICK BRAWLER'
    };
  }

  function getStages() {
    try {
      if (root.WWInkStages && typeof root.WWInkStages.listStages === 'function') {
        const list = root.WWInkStages.listStages();
        if (Array.isArray(list) && list.length >= 3) return list;
      }
    } catch (_) {}
    return FALLBACK_STAGES;
  }

  function getDifficulty(game) {
    if (root.WWInkConfig && typeof root.WWInkConfig.get === 'function') {
      const d = root.WWInkConfig.get('gameplay.difficulty');
      if (DIFFICULTIES.includes(d)) return d;
    }
    if (game && DIFFICULTIES.includes(game.difficulty)) return game.difficulty;
    return 'normal';
  }

  function getGameMode(game) {
    if (game && MODES.includes(game.mode)) return game.mode;
    if (game && game.trainingMode) return 'training';
    if (game && game.versusMode) return 'versus';
    return 'circuit';
  }

  function playUiSfx(game, cue) {
    try {
      if (game && typeof game.signal === 'function') {
        game.signal(cue, { x: 192 });
      }
    } catch (_) {}
  }

  // ---- Safe Drawing Primitives (Reusing WWScreen.helpers with Headless Fallbacks) ----
  function withScreen(g, view, fn) {
    if (!g) return;
    if (typeof g.save === 'function') g.save();
    try {
      if (view && Number.isFinite(view.s) && view.s > 0 && Number.isFinite(view.ox) && Number.isFinite(view.oy) && typeof g.setTransform === 'function') {
        g.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
      }
      fn();
    } finally {
      if (typeof g.restore === 'function') g.restore();
    }
  }

  function drawInkPath(g, pts, opts) {
    if (!g || !pts || !pts.length) return;
    const h = HLP();
    if (h && typeof h.inkPath === 'function') {
      h.inkPath(g, pts, opts);
      return;
    }
    const stroke = opts && opts.stroke !== undefined ? opts.stroke : INK_COL();
    const fill = opts && opts.fill !== undefined ? opts.fill : null;
    const width = opts && opts.width !== undefined ? opts.width : 1.4;
    const close = !!(opts && opts.close);
    if (typeof g.beginPath !== 'function') return;
    g.beginPath();
    g.moveTo(num(pts[0][0], 0), num(pts[0][1], 0));
    for (let i = 1; i < pts.length; i++) {
      g.lineTo(num(pts[i][0], 0), num(pts[i][1], 0));
    }
    if (close) g.closePath();
    if (fill && typeof g.fill === 'function') {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke && width > 0 && typeof g.stroke === 'function') {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.stroke();
    }
  }

  function drawInkOval(g, cx, cy, rx, ry, opts) {
    if (!g) return;
    const h = HLP();
    if (h && typeof h.inkOval === 'function') {
      h.inkOval(g, cx, cy, rx, ry, opts);
      return;
    }
    const stroke = opts && opts.stroke !== undefined ? opts.stroke : INK_COL();
    const fill = opts && opts.fill !== undefined ? opts.fill : null;
    const width = opts && opts.width !== undefined ? opts.width : 1.35;
    const rrx = Math.max(0.25, num(rx, 4));
    const rry = Math.max(0.25, num(ry, 4));
    if (typeof g.beginPath !== 'function') return;
    g.beginPath();
    if (typeof g.ellipse === 'function') {
      g.ellipse(num(cx, 0), num(cy, 0), rrx, rry, 0, 0, Math.PI * 2);
    } else if (typeof g.arc === 'function') {
      g.arc(num(cx, 0), num(cy, 0), (rrx + rry) * 0.5, 0, Math.PI * 2);
    } else {
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const px = cx + Math.cos(a) * rrx;
        const py = cy + Math.sin(a) * rry;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
    }
    if (fill && typeof g.fill === 'function') {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke && width > 0 && typeof g.stroke === 'function') {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }

  function drawInkSign(g, x, y, w, h, seed, shadow) {
    const hlp = HLP();
    if (hlp && typeof hlp.inkSign === 'function') {
      hlp.inkSign(g, x, y, w, h, 0, seed || 100, shadow !== false);
      return;
    }
    if (shadow !== false) {
      drawInkPath(g, [[x + 3, y + 3], [x + w + 3, y + 3], [x + w + 3, y + h + 3], [x + 3, y + h + 3]], {
        fill: INK_COL(), stroke: null, close: true, seed: (seed || 100) + 1
      });
    }
    drawInkPath(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], {
      fill: PAPER_COL(), stroke: INK_COL(), width: 1.75, close: true, seed: seed || 100, jitter: 0.16
    });
  }

  function drawText(g, str, x, y, size, opts) {
    if (!g || str == null) return;
    const text = String(str);
    const o = opts || {};
    const hlp = HLP();
    // Use crisp WWScreen westernText for display & medium labels; fallback fillText for ultra-tiny (<5.5px) UI labels if needed
    if (hlp && typeof hlp.westernText === 'function' && size >= 5.2 && !o.plainFont) {
      hlp.westernText(g, text, x, y, size, {
        font: o.font || 'condensed',
        align: o.align || 'center',
        baseline: o.baseline || 'middle',
        color: o.color || INK_COL(),
        outline: o.outline || null,
        outlineWidth: o.outlineWidth || 2.0,
        boil: 0
      });
      return;
    }
    if (typeof g.fillText !== 'function') return;
    if (typeof g.save === 'function') g.save();
    try {
      const fam = o.font === 'western' ? '"InkRye", Georgia, serif' : '"InkCondensed", "Arial Narrow", sans-serif';
      g.font = '700 ' + Math.max(4.5, num(size, 7)).toFixed(1) + 'px ' + fam;
      g.textAlign = o.align || 'center';
      g.textBaseline = o.baseline || 'middle';
      if (o.outline && typeof g.strokeText === 'function') {
        g.strokeStyle = o.outline;
        g.lineWidth = o.outlineWidth || 2.2;
        g.lineJoin = 'round';
        g.strokeText(text, num(x, 0), num(y, 0));
      }
      g.fillStyle = o.color || INK_COL();
      g.fillText(text, num(x, 0), num(y, 0));
    } finally {
      if (typeof g.restore === 'function') g.restore();
    }
  }

  function drawPortraitSafe(g, id, x, y, w, h, flip, emotion) {
    const hlp = HLP();
    if (hlp && typeof hlp.drawPortrait === 'function') {
      try {
        hlp.drawPortrait(g, id, x, y, w, h, !!flip, 0, emotion || 'idle');
        return;
      } catch (_) {}
    }
    // Crisp fallback stick-figure portrait
    drawInkPath(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], {
      fill: PAPER_COL(), stroke: INK_COL(), width: 1.2, close: true, seed: 400
    });
    const cx = x + w * 0.5;
    const cy = y + h * 0.44;
    const r = Math.min(w, h) * 0.24;
    drawInkOval(g, cx, cy, r, r * 0.94, { fill: WHITE_COL(), stroke: INK_COL(), width: 1.5, seed: 401 });
    drawInkPath(g, [[cx, cy + r], [cx, y + h - 3]], { stroke: INK_COL(), width: 1.7, seed: 402 });
  }

  function drawBuntTint(g, x, y, w, h, hex, seed, alpha) {
    if (!isPencil() || !hex) return;
    const B = root.WWBuntstift;
    const pts = [[x + 1, y + 1], [x + w - 1, y + 1], [x + w - 1, y + h - 1], [x + 1, y + h - 1]];
    if (B && typeof B.fillPoly === 'function') {
      B.fillPoly(g, pts, hex, { seed: seed || 17, bleed: 1.2, alpha: alpha != null ? alpha : 0.34, density: 'light', scribbleEdges: false });
      return;
    }
    if (typeof g.save === 'function') g.save();
    g.globalAlpha = alpha != null ? alpha * 0.6 : 0.22;
    g.fillStyle = hex;
    if (typeof g.fillRect === 'function') g.fillRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2));
    if (typeof g.restore === 'function') g.restore();
  }

  function drawMarginDoodlesSafe(g, kind, id, seed) {
    if (!isPencil()) return;
    try {
      if (root.WWBuntstift && typeof root.WWBuntstift.drawMarginDoodles === 'function') {
        root.WWBuntstift.drawMarginDoodles(g, kind, id || 'ryu', { x: 0, y: 0, w: W, h: H }, seed || 29);
      }
    } catch (_) {}
  }

  // Hand-inked clickable button card with crisp 2-3px hard ink shadow (ZERO backdrop-filter!)
  function drawButton(g, r, label, opts) {
    const o = opts || {};
    const active = !!o.active;
    const focused = !!o.focused;
    const disabled = !!o.disabled;
    const shadow = o.shadow != null ? o.shadow : (active ? 1.5 : 2.5);
    const ink = INK_COL();
    const paper = PAPER_COL();
    const white = WHITE_COL();
    const seed = o.seed || (Math.round(r.x * 7 + r.y * 13) | 0);

    // Hard ink drop shadow
    if (shadow > 0 && !disabled) {
      drawInkPath(g, [
        [r.x + shadow, r.y + shadow],
        [r.x + r.w + shadow, r.y + shadow],
        [r.x + r.w + shadow, r.y + r.h + shadow],
        [r.x + shadow, r.y + r.h + shadow]
      ], { fill: ink, stroke: null, close: true, seed: seed + 1, jitter: 0.05 });
    }

    const fillCol = disabled ? GRAY_LIGHT : (active ? ink : (o.fill || paper));
    drawInkPath(g, [
      [r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]
    ], {
      fill: fillCol,
      stroke: disabled ? GRAY_MID : ink,
      width: focused ? 2.1 : (active ? 1.8 : 1.45),
      close: true,
      seed,
      jitter: 0.12
    });

    // Subtle Buntstift wax highlight inside inactive/accent buttons when Colored Pencil mode is ON
    if (!disabled && !active && o.accentHex && isPencil()) {
      drawBuntTint(g, r.x + 1, r.y + 1, r.w - 2, r.h - 2, o.accentHex, seed + 5, 0.28);
    }

    // Focus corner ticks
    if (focused && !disabled) {
      const cCol = active ? white : ink;
      drawInkPath(g, [[r.x + 2.5, r.y + 5.5], [r.x + 2.5, r.y + 2.5], [r.x + 5.5, r.y + 2.5]], { stroke: cCol, width: 1.0, seed: seed + 9 });
      drawInkPath(g, [[r.x + r.w - 5.5, r.y + r.h - 2.5], [r.x + r.w - 2.5, r.y + r.h - 2.5], [r.x + r.w - 2.5, r.y + r.h - 5.5]], { stroke: cCol, width: 1.0, seed: seed + 10 });
    }

    const textCol = disabled ? GRAY_DARK : (active ? paper : ink);
    const fSize = o.fontSize || (r.h >= 20 ? 8.8 : r.h >= 15 ? 6.8 : 5.8);
    drawText(g, label, r.x + r.w * 0.5, r.y + r.h * 0.52, fSize, {
      font: o.font || (r.h >= 20 ? 'western' : 'condensed'),
      color: textCol
    });
  }

  function fillBackgroundPaper(g, view) {
    const left = (view && Number.isFinite(view.left)) ? view.left - 8 : -8;
    const top = (view && Number.isFinite(view.top)) ? view.top - 8 : -8;
    const bw = (view && Number.isFinite(view.right)) ? (view.right - left + 16) : (W + 16);
    const bh = (view && Number.isFinite(view.bot)) ? (view.bot - top + 16) : (H + 16);
    g.fillStyle = PAPER_COL();
    if (typeof g.fillRect === 'function') g.fillRect(left, top, bw, bh);
  }

  // ===========================================================================
  // 1. TITLE SCREEN MODE STRIP — drawAttractExtras(game, g, view)
  // ===========================================================================
  function getAttractButtons() {
    return [
      { id: 'levels',   label: 'LEVELS',   x: 10,  y: 194, w: 70, h: 22, accent: '#C9443A' },
      { id: 'circuit',  label: 'CIRCUIT',  x: 84,  y: 194, w: 70, h: 22, accent: '#B8743E' },
      { id: 'versus',   label: 'VERSUS',   x: 158, y: 194, w: 68, h: 22, accent: '#355070' },
      { id: 'training', label: 'TRAINING', x: 230, y: 194, w: 72, h: 22, accent: '#5C6F47' },
      { id: 'settings', label: 'SETTINGS', x: 306, y: 194, w: 68, h: 22, accent: '#CFA144' }
    ];
  }

  function drawAttractExtras(game, g, view) {
    const resolved = resolveDrawArgs(game, g, view);
    const ctx = resolved.ctx, vw = resolved.view;
    if (!ctx) return;
    const btns = getAttractButtons();
    withScreen(ctx, vw, () => {
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const hovered = uiState.hoverId === ('attract:' + b.id);
        const isPrimary = i === uiState.attractFocus || hovered;
        drawButton(ctx, hovered ? { ...b, y: b.y - 1 } : b, b.label, {
          active: i === uiState.attractFocus,
          focused: isPrimary,
          font: 'western',
          fontSize: 7.4,
          accentHex: b.accent,
          shadow: hovered ? 3.0 : 2.1,
          seed: 3010 + i * 7
        });
      }
    });
  }

  // ===========================================================================
  // 2. AIRY SKETCHBOOK CHARACTER SELECT EXTRAS — drawCharSelectExtras(game, g, view)
  //    Clean header + quiet footer + bold NEXT -> / FIGHT! button!
  //    Preserves 4x3 fighter grid (y=104..195, x=109..275) & Sketch [A][B][C] (x=314..374, y=179..197)!
  // ===========================================================================
  function getCharSelectLayout() {
    return {
      backBtn:      { id: 'back',     label: 'BACK', x: 12,  y: 7,   w: 48, h: 18 },
      artToggle:    { id: 'artMode',                   x: 278, y: 7,   w: 62, h: 18 },
      diffCycleBtn: { id: 'diffCycle',                 x: 12,  y: 203, w: 78, h: 16 },
      nextBtn:      { id: 'next',                      x: 282, y: 202, w: 90, h: 19 },
      modePills:    [],
      diffPills:    [],
      archetypeBar: { x: 12, y: 36, w: 360, h: 46 }
    };
  }

  function artModeToggleAt(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    return hitRect(x, y, getCharSelectLayout().artToggle);
  }

  function drawCharSelectExtras(game, g, view) {
    const resolved = resolveDrawArgs(game, g, view);
    const ctx = resolved.ctx, vw = resolved.view;
    if (!ctx) return;
    const layout = getCharSelectLayout();
    const roster = getRosterList();
    const idx = game ? (game.selectP2 ? (game.p2Selected || 0) : (game.selected || 0)) : 0;
    const charId = roster[idx] || roster[0] || 'ryu';
    const meta = getRosterMeta(charId);
    const curMode = getGameMode(game);
    const curDiff = getDifficulty(game);
    const pencil = isPencil();

    withScreen(ctx, vw, () => {
      // Clean single-row Top Header (clear of #menu at top-right!)
      const backHov = uiState.hoverId === 'select:back';
      drawButton(ctx, backHov ? { ...layout.backBtn, y: layout.backBtn.y - 0.8 } : layout.backBtn, layout.backBtn.label, {
        focused: backHov, font: 'condensed', fontSize: 6.4, shadow: backHov ? 2.4 : 1.5, seed: 4105
      });

      const modeLabel = curMode === 'levels' ? 'CAMPAIGN LEVELS' : curMode === 'training' ? 'TRAINING LAB' : curMode === 'versus' ? 'VERSUS MODE' : 'INK CIRCUIT';
      const titleText = game && game.selectP2 ? 'CHALLENGER SELECT' : 'CHOOSE FIGHTER';
      drawText(ctx, titleText, 168, 13.5, 10.6, { font: 'western', color: INK_COL() });
      drawText(ctx, modeLabel, 168, 24.5, 5.4, { font: 'condensed', color: GRAY_DARK });

      const artHov = uiState.hoverId === 'select:artMode';
      drawButton(ctx, artHov ? { ...layout.artToggle, y: layout.artToggle.y - 0.8 } : layout.artToggle, pencil ? 'COLOR' : 'B&W INK', {
        active: pencil, focused: artHov, font: 'condensed', fontSize: 6.0, shadow: artHov ? 2.4 : 1.5, accentHex: '#D8A846', seed: 4155
      });

      // Quiet Footer: Single cycling DIFF pill (left), Super tagline (center), Bold NEXT -> / FIGHT! CTA (right)!
      const diffHov = uiState.hoverId === 'select:diffCycle';
      drawButton(ctx, diffHov ? { ...layout.diffCycleBtn, y: layout.diffCycleBtn.y - 0.8 } : layout.diffCycleBtn, 'CPU: ' + curDiff.toUpperCase(), {
        focused: diffHov, font: 'condensed', fontSize: 5.8, shadow: diffHov ? 2.0 : 1.2, seed: 4170
      });

      const superStr = 'SUPER · ' + String(meta.superName || 'SIGNATURE ART').toUpperCase();
      drawText(ctx, superStr, 186, 211.5, 6.2, { font: 'condensed', color: GRAY_DARK });

      const nextHov = uiState.hoverId === 'select:next';
      const ctaLabel = curMode === 'levels' ? 'LEVELS' : (curMode === 'versus' || curMode === 'training') ? 'STAGES' : 'FIGHT!';
      drawButton(ctx, nextHov ? { ...layout.nextBtn, y: layout.nextBtn.y - 1.0 } : layout.nextBtn, ctaLabel, {
        active: true, focused: true, font: 'western', fontSize: 8.4, shadow: nextHov ? 3.2 : 2.2, accentHex: '#C9443A', seed: 4190
      });
    });
  }

  // ===========================================================================
  // 3. 3-CARD GALLERY ARTWORK STAGE SELECT — drawStageSelect(game, g, view)
  // ===========================================================================
  function getStageSelectLayout() {
    const stages = getStages().slice(0, 3);
    const cardW = 114, cardH = 132, gap = 9, startX = 12, startY = 38;
    const cards = stages.map((st, i) => ({
      index: i,
      stage: st,
      x: startX + i * (cardW + gap),
      y: startY,
      w: cardW,
      h: cardH
    }));
    const moodPills = MOODS.map((m, i) => ({
      id: m,
      label: MOOD_LABELS[m] || m.toUpperCase(),
      x: 12 + i * 42,
      y: 193,
      w: 38,
      h: 18
    }));
    return {
      backBtn:   { id: 'back',    label: 'BACK', x: 12,  y: 7,   w: 48, h: 18 },
      artToggle: { id: 'artMode',                  x: 278, y: 7,   w: 62, h: 18 },
      cards,
      previewBox: cards[0] || { x: 12, y: 38, w: 114, h: 132 },
      moodPills,
      randomBtn: null,
      fightBtn:  { id: 'fight',   label: 'FIGHT!', x: 274, y: 190, w: 98, h: 24 }
    };
  }

  function syncStageFocusFromGame(game) {
    const stages = getStages().slice(0, 3);
    if (game && game.stageId) {
      const idx = stages.findIndex(s => s.id === game.stageId);
      if (idx >= 0) uiState.stageFocusIdx = idx;
    }
    if (game && game.stageMood && MOODS.includes(game.stageMood)) {
      uiState.stageMood = game.stageMood;
    }
    uiState.stageFocusIdx = clamp(uiState.stageFocusIdx, 0, Math.max(0, stages.length - 1));
    return stages[uiState.stageFocusIdx] || stages[0];
  }

  function drawStageSelect(game, g, view) {
    const resolved = resolveDrawArgs(game, g, view);
    const ctx = resolved.ctx, vw = resolved.view;
    if (!ctx) return;
    const layout = getStageSelectLayout();
    const selected = syncStageFocusFromGame(game);
    const mode = getGameMode(game);
    const pencil = isPencil();
    const tick = (vw && vw.animTick) || (game && game.tick) || 0;

    withScreen(ctx, vw, () => {
      fillBackgroundPaper(ctx, vw);

      // Clean single-row Header (keep top-right clear for DOM #menu button!)
      const backHov = uiState.hoverId === 'stage:back';
      drawButton(ctx, backHov ? { ...layout.backBtn, y: layout.backBtn.y - 0.8 } : layout.backBtn, layout.backBtn.label, {
        focused: backHov, font: 'condensed', fontSize: 6.4, shadow: backHov ? 2.4 : 1.5, seed: 5004
      });

      drawText(ctx, mode === 'training' ? 'TRAINING ARENA' : 'CHOOSE STAGE', 168, 13.8, 11.4, { font: 'western', color: INK_COL() });
      drawText(ctx, 'CLICK A STAGE OR PRESS FIGHT!', 168, 25.0, 5.3, { font: 'condensed', color: GRAY_DARK });

      const artHov = uiState.hoverId === 'stage:artMode';
      drawButton(ctx, artHov ? { ...layout.artToggle, y: layout.artToggle.y - 0.8 } : layout.artToggle, pencil ? 'COLOR' : 'B&W INK', {
        active: pencil, focused: artHov, font: 'condensed', fontSize: 6.0, shadow: artHov ? 2.4 : 1.5, accentHex: '#D8A846', seed: 5009
      });

      drawInkPath(ctx, [[12, 31], [W - 12, 31]], { stroke: '#C8C4BA', width: 0.95, seed: 5011 });

      // 3 HUGE SIDE-BY-SIDE ILLUSTRATED GALLERY ARTWORK CARDS!
      for (let i = 0; i < layout.cards.length; i++) {
        const c = layout.cards[i];
        const st = c.stage;
        const on = i === uiState.stageFocusIdx;
        const hov = uiState.hoverId === ('stage:card:' + i);
        const liftY = (on ? -2 : hov ? -1.2 : 0);
        const cx = c.x, cy = c.y + liftY, cw = c.w, ch = c.h;

        // Crisp offset shadow under active / hovered gallery frame
        const shOff = on ? 3.5 : hov ? 2.4 : 1.4;
        ctx.fillStyle = on ? INK_COL() : 'rgba(17,17,17,0.22)';
        ctx.fillRect(cx + shOff, cy + shOff, cw, ch);

        // Card paper frame
        ctx.fillStyle = on ? INK_COL() : WHITE_COL();
        ctx.fillRect(cx, cy, cw, ch);

        // Live Hand-Illustrated Artwork Window (top 86px!)
        const artX = cx + 3, artY = cy + 3, artW = cw - 6, artH = 86;
        if (root.WWInkStages && typeof root.WWInkStages.drawStagePreview === 'function') {
          root.WWInkStages.drawStagePreview(ctx, st.id, artX, artY, artW, artH, tick);
        } else {
          ctx.fillStyle = PAPER_COL();
          ctx.fillRect(artX, artY, artW, artH);
        }

        // Gallery frame border
        drawInkPath(ctx, [[cx, cy], [cx + cw, cy], [cx + cw, cy + ch], [cx, cy + ch]], {
          stroke: on ? INK_COL() : (hov ? INK_COL() : '#9B978E'),
          width: on ? 2.2 : (hov ? 1.6 : 1.1),
          close: true, seed: 5050 + i, jitter: 0.08
        });

        // Selected corner checkmark badge
        if (on) {
          ctx.fillStyle = INK_COL();
          ctx.fillRect(cx + cw - 19, cy + 3, 16, 12);
          drawText(ctx, 'ON', cx + cw - 11, cy + 9.2, 5.6, { font: 'condensed', color: PAPER_COL() });
        }

        // Clean museum placard text beneath artwork
        drawText(ctx, st.name, cx + cw * 0.5, cy + 102, 8.2, {
          font: 'western', color: on ? PAPER_COL() : INK_COL()
        });
        const shortSub = String(st.subtitle || '').split('·')[0].trim() || 'VOID-EDGE ISLAND';
        drawText(ctx, shortSub, cx + cw * 0.5, cy + 114, 5.2, {
          font: 'condensed', color: on ? '#D4D0C6' : GRAY_DARK
        });
        const sizeBadge = (st.widthTag || 'STANDARD') + '  ·  ' + (st.width || (st.x2 - st.x1)) + 'PX';
        drawText(ctx, sizeBadge, cx + cw * 0.5, cy + 124.5, 4.9, {
          font: 'condensed', color: on ? '#B8B4AA' : '#7B776F', plainFont: true
        });
      }

      // Clean Bottom Action Bar (y=183..218)
      drawInkPath(ctx, [[12, 181], [W - 12, 181]], { stroke: '#C8C4BA', width: 0.95, seed: 5170 });

      // 3 Quiet Mood Pills (DAY | DUSK | STORM)
      for (let i = 0; i < layout.moodPills.length; i++) {
        const mp = layout.moodPills[i];
        const hov = uiState.hoverId === ('stage:mood:' + mp.id);
        drawButton(ctx, hov ? { ...mp, y: mp.y - 0.7 } : mp, mp.label, {
          active: uiState.stageMood === mp.id,
          focused: hov,
          font: 'condensed',
          fontSize: 5.8,
          shadow: hov ? 2.0 : 1.2,
          accentHex: '#B98A8E',
          seed: 5150 + i * 3
        });
      }

      const heroId = (game && game.hero) || getRosterList()[(game && game.selected) || 0] || 'ryu';
      const oppId = (game && game.opponent) || getRosterList()[(game && game.p2Selected) || 8] || 'nib';
      const matchup = mode === 'training'
        ? (getFighterName(heroId) + '  ·  LAB')
        : (getFighterName(heroId) + '  VS  ' + getFighterName(oppId));
      drawText(ctx, matchup, 204, 202, 6.4, { font: 'condensed', color: GRAY_DARK });

      // Unmistakable Bold FIGHT! / ENTER LAB! CTA Button
      const fightHov = uiState.hoverId === 'stage:fight';
      drawButton(ctx, fightHov ? { ...layout.fightBtn, y: layout.fightBtn.y - 1.2 } : layout.fightBtn, mode === 'training' ? 'ENTER LAB!' : 'FIGHT!', {
        active: true, focused: true, font: 'western', fontSize: 10.2, shadow: fightHov ? 3.8 : 2.6, accentHex: '#C9443A', seed: 5175
      });
    });
  }

  // ===========================================================================
  // 3B. CAMPAIGN LEVEL SELECT SCREEN (4x2 GAUNTLETS + DIFFICULTY + BOSSES) — drawLevelSelect(game, g, view)
  // ===========================================================================
  function getLevelSelectLayout() {
    const lvls = (root.WWInkLevels && typeof root.WWInkLevels.listLevels === 'function')
      ? root.WWInkLevels.listLevels()
      : [];
    const cards = lvls.slice(0, 8).map((lv, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      return {
        index: i,
        level: lv,
        x: 12 + col * 91.3,
        y: 34 + row * 64,
        w: 86,
        h: 58
      };
    });
    const diffPills = DIFFICULTIES.map((d, i) => ({
      id: d,
      label: d.toUpperCase(),
      x: 12 + i * 44,
      y: 194,
      w: 41,
      h: 18
    }));
    return {
      backBtn:   { id: 'back',    label: 'BACK', x: 12,  y: 7,   w: 48, h: 18 },
      artToggle: { id: 'artMode',                x: 278, y: 7,   w: 62, h: 18 },
      cards,
      diffPills,
      playBtn:   { id: 'play',    label: 'PLAY LVL!', x: 274, y: 190, w: 98, h: 24 }
    };
  }

  function drawLevelSelect(game, g, view) {
    const resolved = resolveDrawArgs(game, g, view);
    const ctx = resolved.ctx, vw = resolved.view;
    if (!ctx) return;
    const layout = getLevelSelectLayout();
    const lvls = layout.cards;
    if (game && typeof game.selectedLevel === 'number' && lvls.length) {
      uiState.levelFocusIdx = clamp(game.selectedLevel, 0, lvls.length - 1);
    }
    const selCard = lvls[uiState.levelFocusIdx] || lvls[0] || null;
    const selLvl = selCard ? selCard.level : null;
    const curDiff = getDifficulty(game);
    const pencil = isPencil();
    const recs = (root.WWInkLevels && typeof root.WWInkLevels.getRecords === 'function') ? root.WWInkLevels.getRecords() : { byLevel: {} };

    withScreen(ctx, vw, () => {
      fillBackgroundPaper(ctx, vw);

      // Header (clear of top-right #menu button!)
      const backHov = uiState.hoverId === 'level:back';
      drawButton(ctx, backHov ? { ...layout.backBtn, y: layout.backBtn.y - 0.8 } : layout.backBtn, layout.backBtn.label, {
        focused: backHov, font: 'condensed', fontSize: 6.4, shadow: backHov ? 2.4 : 1.5, seed: 5401
      });
      drawText(ctx, 'CAMPAIGN LEVELS', 168, 13.0, 10.8, { font: 'western', color: INK_COL() });
      drawText(ctx, 'BEAT EVERY WAVE & BOSS · SHARED LIVES', 168, 24.0, 5.1, { font: 'condensed', color: GRAY_DARK });

      const artHov = uiState.hoverId === 'level:artMode';
      drawButton(ctx, artHov ? { ...layout.artToggle, y: layout.artToggle.y - 0.8 } : layout.artToggle, pencil ? 'COLOR' : 'B&W INK', {
        active: pencil, focused: artHov, font: 'condensed', fontSize: 6.0, shadow: artHov ? 2.4 : 1.5, accentHex: '#D8A846', seed: 5405
      });
      drawInkPath(ctx, [[12, 30], [W - 12, 30]], { stroke: '#C8C4BA', width: 0.95, seed: 5408 });

      // 4x2 Hand-Inked Level Cards!
      for (let i = 0; i < lvls.length; i++) {
        const c = lvls[i];
        const lv = c.level;
        const on = i === uiState.levelFocusIdx;
        const hov = uiState.hoverId === ('level:card:' + i);
        const liftY = on ? -1.8 : hov ? -1.0 : 0;
        const cx = c.x, cy = c.y + liftY, cw = c.w, ch = c.h;
        const rec = recs.byLevel && recs.byLevel[lv.id];
        const effLives = (root.WWInkLevels && typeof root.WWInkLevels.effectiveLivesFor === 'function')
          ? root.WWInkLevels.effectiveLivesFor(lv, curDiff)
          : (lv.lives || 5);

        // Offset ink card shadow
        const sh = on ? 3.0 : hov ? 2.2 : 1.3;
        ctx.fillStyle = on ? INK_COL() : 'rgba(17,17,17,0.22)';
        ctx.fillRect(cx + sh, cy + sh, cw, ch);

        // Card fill & optional Buntstift tint
        ctx.fillStyle = on ? INK_COL() : WHITE_COL();
        ctx.fillRect(cx, cy, cw, ch);
        if (!on && pencil && lv.accent) {
          drawBuntTint(ctx, cx + 1, cy + 1, cw - 2, 16, lv.accent, 5420 + i, 0.24);
        }
        drawInkPath(ctx, [[cx, cy], [cx + cw, cy], [cx + cw, cy + ch], [cx, cy + ch]], {
          stroke: on ? INK_COL() : (hov ? INK_COL() : '#96928A'),
          width: on ? 2.0 : (hov ? 1.5 : 1.05),
          close: true, seed: 5430 + i, jitter: 0.08
        });

        // Level Number Badge (top-left)
        const numStr = 'LV.' + String(lv.num || (i + 1)).padStart(2, '0');
        drawText(ctx, numStr, cx + 5, cy + 8.0, 5.6, { font: 'western', align: 'left', color: on ? '#DFB24C' : (pencil ? (lv.accent || INK_COL()) : INK_COL()) });

        // Boss Mini-Portrait Stamp (top-right inside card!)
        const px = cx + cw - 24, py = cy + 3;
        ctx.fillStyle = PAPER_COL();
        ctx.fillRect(px, py, 21, 21);
        drawPortraitSafe(ctx, lv.bossId || 'balrog', px + 0.5, py + 0.5, 20, 20, true, 'idle');
        drawInkPath(ctx, [[px, py], [px + 21, py], [px + 21, py + 21], [px, py + 21]], {
          stroke: on ? PAPER_COL() : INK_COL(), width: 1.0, close: true, seed: 5450 + i
        });

        // Level Title
        drawText(ctx, lv.title, cx + 5, cy + 20.5, 5.4, { font: 'western', align: 'left', color: on ? PAPER_COL() : INK_COL() });

        // Lives + Waves + Challenge Tag
        drawText(ctx, effLives + ' LIVES · ' + lv.waves.length + ' WAVES', cx + 5, cy + 32.5, 4.9, {
          font: 'condensed', align: 'left', color: on ? '#DEDAD0' : GRAY_DARK, plainFont: true
        });
        drawText(ctx, lv.challengeTag || 'STANDARD', cx + 5, cy + 42.5, 4.8, {
          font: 'condensed', align: 'left', color: on ? '#F0C76B' : (pencil ? '#A83838' : INK_COL()), plainFont: true
        });

        // Stars / Cleared Strip (bottom)
        const stars = rec ? (rec.stars || 0) : 0;
        const starStr = stars > 0 ? ('★'.repeat(stars) + '☆'.repeat(3 - stars) + ' ' + (rec.bestGrade || '')) : 'BOSS: ' + getFighterName(lv.bossId || 'balrog');
        drawText(ctx, starStr, cx + 5, cy + 52.0, 4.7, {
          font: 'condensed', align: 'left', color: on ? (stars > 0 ? '#F0C76B' : '#C8C4BA') : (stars > 0 ? '#B57B1A' : GRAY_DARK), plainFont: true
        });
      }

      // Bottom Selected-Level Wave Lineup + Difficulty Selector + PLAY LVL! CTA
      drawInkPath(ctx, [[12, 163], [W - 12, 163]], { stroke: '#C8C4BA', width: 0.95, seed: 5490 });
      if (selLvl) {
        const waveNames = selLvl.waves.map(w => w.isBoss ? ('[' + getFighterName(w.id) + ']') : getFighterName(w.id)).join(' → ');
        const trimmedLineup = waveNames.length > 96 ? waveNames.slice(0, 95) + '…' : waveNames;
        const waveFontSize = waveNames.length > 68 ? 4.8 : 5.1;
        drawText(ctx, 'WAVES: ' + trimmedLineup, 12, 172.0, waveFontSize, { font: 'condensed', align: 'left', color: INK_COL(), plainFont: true });
        drawText(ctx, selLvl.desc || selLvl.subtitle || '', 12, 183.0, 5.0, { font: 'condensed', align: 'left', color: GRAY_DARK, plainFont: true });
      }

      // 4 Difficulty Selector Pills (EASY | NORMAL | HARD | MASTER)
      for (let i = 0; i < layout.diffPills.length; i++) {
        const dp = layout.diffPills[i];
        const hov = uiState.hoverId === ('level:diff:' + dp.id);
        const on = curDiff === dp.id;
        drawButton(ctx, hov ? { ...dp, y: dp.y - 0.7 } : dp, dp.label, {
          active: on, focused: hov || on, font: 'condensed', fontSize: 5.5, shadow: hov ? 2.0 : 1.1,
          accentHex: dp.id === 'master' ? '#C9443A' : dp.id === 'hard' ? '#B8743E' : '#4A6785',
          seed: 5510 + i * 3
        });
      }

      const heroId = (game && game.hero) || getRosterList()[(game && game.selected) || 0] || 'ryu';
      drawText(ctx, 'HERO · ' + getFighterName(heroId), 230, 203.0, 5.6, { font: 'condensed', color: GRAY_DARK });

      const playHov = uiState.hoverId === 'level:play';
      drawButton(ctx, playHov ? { ...layout.playBtn, y: layout.playBtn.y - 1.2 } : layout.playBtn, layout.playBtn.label, {
        active: true, focused: true, font: 'western', fontSize: 9.2, shadow: playHov ? 3.6 : 2.5, accentHex: '#C9443A', seed: 5530
      });
    });
  }

  // ===========================================================================
  // 4. CIRCUIT PROGRESSION MAP & INK STAMP PICKER — drawCircuitMap(game, g, view)
  // ===========================================================================
  function getCircuitMapLayout(run) {
    const prog = root.WWInkProgression;
    const curNode = (run && prog && typeof prog.getNode === 'function') ? prog.getNode(run) : null;
    const pendingStamps = (run && prog && typeof prog.getPendingStampChoices === 'function')
      ? prog.getPendingStampChoices(run)
      : [];

    const stampCards = pendingStamps.length > 0
      ? pendingStamps.slice(0, 2).map((st, i) => ({
          index: i,
          stamp: st,
          x: i === 0 ? 18 : 200,
          y: 98,
          w: 166,
          h: 84
        }))
      : [];

    const branchCards = (!pendingStamps.length && curNode && curNode.isBranch && Array.isArray(curNode.choices))
      ? curNode.choices.slice(0, 2).map((ch, i) => ({
          index: i,
          choice: ch,
          x: i === 0 ? 14 : 198,
          y: 94,
          w: 172,
          h: 92
        }))
      : [];

    return {
      curNode,
      pendingStamps,
      backBtn: { id: 'back', label: '< BACK', x: 8, y: 7, w: 46, h: 17 },
      stampCards,
      branchCards,
      startBtn: { id: 'startBout', label: 'START BOUT', x: 254, y: 194, w: 120, h: 22 }
    };
  }

  function drawCircuitTrack(g, run) {
    const nodes = (run && Array.isArray(run.nodes)) ? run.nodes : [];
    const curIdx = run ? num(run.nodeIndex, 0) : 0;
    const xs = [26, 82, 138, 194, 250, 304, 356];
    const yMid = 55;
    const yTop = 42;
    const yBot = 68;
    const ink = INK_COL();
    const paper = PAPER_COL();
    const pencil = isPencil();

    // Connecting ink paths between the 7 nodes (branching cleanly at Node 2 & Node 4!)
    for (let i = 0; i < 6; i++) {
      const xA = xs[i], xB = xs[i + 1];
      const nextIsFork = i === 0 || i === 2;
      const curIsFork = i === 1 || i === 3;
      const col = i < curIdx ? ink : GRAY_MID;
      const lw = i < curIdx ? 1.8 : 1.1;
      if (nextIsFork) {
        drawInkPath(g, [[xA, yMid], [xB, yTop]], { stroke: col, width: lw, seed: 6010 + i });
        drawInkPath(g, [[xA, yMid], [xB, yBot]], { stroke: col, width: lw, seed: 6020 + i });
      } else if (curIsFork) {
        drawInkPath(g, [[xA, yTop], [xB, yMid]], { stroke: col, width: lw, seed: 6030 + i });
        drawInkPath(g, [[xA, yBot], [xB, yMid]], { stroke: col, width: lw, seed: 6040 + i });
      } else {
        drawInkPath(g, [[xA, yMid], [xB, yMid]], { stroke: col, width: lw, seed: 6050 + i });
      }
    }

    const shortKinds = ['1', '2', 'BNS', '4', 'TAG', 'RVL', 'BOSS'];
    for (let i = 0; i < 7; i++) {
      const node = nodes[i];
      const cleared = !!(node && node.cleared) || i < curIdx;
      const active = i === curIdx && !(run && run.completed);
      const isFork = i === 1 || i === 3;
      const x = xs[i];

      if (isFork) {
        const picked = node ? node.selectedBranch : null;
        for (let b = 0; b < 2; b++) {
          const ny = b === 0 ? yTop : yBot;
          const bActive = active && (picked == null || picked === b);
          const bCleared = cleared && (picked == null || picked === b);
          const r = bActive ? 8.2 : 6.8;
          if (bActive && pencil) {
            drawBuntTint(g, x - r - 2, ny - r - 2, (r + 2) * 2, (r + 2) * 2, '#DFB24C', 6100 + i * 5 + b, 0.55);
          }
          drawInkOval(g, x, ny, r, r, {
            fill: bCleared ? ink : (bActive ? WHITE_COL() : paper),
            stroke: (bCleared || bActive) ? ink : GRAY_DARK,
            width: bActive ? 2.0 : 1.2,
            seed: 6110 + i * 5 + b
          });
          drawText(g, (i + 1) + (b === 0 ? 'A' : 'B'), x, ny + 0.4, 5.2, {
            font: 'condensed', color: bCleared ? paper : ink, plainFont: true
          });
        }
      } else {
        const r = i === 6 ? 10.5 : (active ? 9.5 : 8.0);
        if (active) {
          drawInkOval(g, x, yMid, r + 3.2, r + 3.2, {
            fill: null, stroke: pencil ? '#C9443A' : ink, width: 1.3, seed: 6150 + i
          });
        }
        drawInkOval(g, x, yMid, r, r, {
          fill: cleared ? ink : (active ? WHITE_COL() : paper),
          stroke: (cleared || active) ? ink : GRAY_DARK,
          width: active ? 2.1 : 1.3,
          seed: 6160 + i
        });
        drawText(g, cleared ? 'OK' : shortKinds[i], x, yMid + 0.4, i === 6 ? 5.2 : 5.6, {
          font: 'condensed', color: cleared ? paper : ink, plainFont: true
        });
      }
    }
  }

  function drawCircuitMap(game, g, view) {
    const resolved = resolveDrawArgs(game, g, view);
    const ctx = resolved.ctx, vw = resolved.view;
    if (!ctx) return;
    const run = game && game.circuitRun;
    const layout = getCircuitMapLayout(run);
    const curNode = layout.curNode;
    const pending = layout.pendingStamps;
    const tick = (vw && vw.animTick) || (game && game.tick) || 0;
    const pencil = isPencil();

    withScreen(ctx, vw, () => {
      fillBackgroundPaper(ctx, vw);
      drawMarginDoodlesSafe(ctx, 'circuit', (run && run.heroId) || 'ryu', 6000);

      // Outer border
      drawInkPath(ctx, [[4, 3], [W - 4, 3], [W - 4, H - 3], [4, H - 3]], {
        stroke: INK_COL(), width: 1.5, close: true, seed: 6001
      });

      // Header
      drawButton(ctx, layout.backBtn, layout.backBtn.label, { font: 'condensed', fontSize: 6.2, shadow: 1.6, seed: 6002 });
      const nodeNum = curNode ? curNode.nodeNumber : Math.min(7, ((run && run.nodeIndex) || 0) + 1);
      drawInkSign(ctx, 60, 5, 198, 22, 6004, true);
      drawText(ctx, 'INK CIRCUIT · NODE ' + nodeNum + ' / 7', 159, 16.5, 9.8, { font: 'western' });

      // Run status strip (kept left of x=350 so #menu top-right stays clear)
      const heroName = getFighterName((run && run.heroId) || (game && game.hero) || 'ryu');
      const diffLbl = String((run && run.difficulty) || getDifficulty(game)).toUpperCase();
      drawText(ctx, heroName + ' · ' + diffLbl, 304, 13, 5.6, { font: 'condensed', color: INK_COL(), plainFont: true });
      drawText(ctx, (run && run.puristCircuit) ? 'PURIST RUN' : ('STAMPS: ' + ((run && run.stamps && run.stamps.length) || 0)), 304, 22, 5.2, {
        font: 'condensed', color: GRAY_DARK, plainFont: true
      });

      // 7-Node Branching Journey Track
      drawCircuitTrack(ctx, run);
      drawInkPath(ctx, [[10, 80], [W - 10, 80]], { stroke: INK_COL(), width: 1.0, seed: 6190 });

      // Interactive Main Body: (A) Ink Stamp Choice, (B) Branch Fork A/B, or (C) Current Encounter Card
      if (pending.length > 0) {
        drawText(ctx, 'INK STAMP REWARD — PICK ONE PERMANENT RUN STAMP!', 192, 89, 7.2, { font: 'western', color: INK_COL() });
        for (let i = 0; i < layout.stampCards.length; i++) {
          const sc = layout.stampCards[i];
          const st = sc.stamp;
          const focused = uiState.circuitFocus === i;
          drawInkPath(ctx, [[sc.x + 3, sc.y + 3], [sc.x + sc.w + 3, sc.y + 3], [sc.x + sc.w + 3, sc.y + sc.h + 3], [sc.x + 3, sc.y + sc.h + 3]], {
            fill: INK_COL(), stroke: null, close: true, seed: 6200 + i
          });
          drawInkPath(ctx, [[sc.x, sc.y], [sc.x + sc.w, sc.y], [sc.x + sc.w, sc.y + sc.h], [sc.x, sc.y + sc.h]], {
            fill: PAPER_COL(), stroke: INK_COL(), width: focused ? 2.2 : 1.5, close: true, seed: 6205 + i
          });
          if (pencil) drawBuntTint(ctx, sc.x + 2, sc.y + 2, sc.w - 4, sc.h - 4, i === 0 ? '#DFB24C' : '#68A66D', 6210 + i, 0.22);

          // Rubber Stamp Icon Emblem
          drawInkOval(ctx, sc.x + 26, sc.y + 32, 16, 16, {
            fill: WHITE_COL(), stroke: pencil ? '#C9443A' : INK_COL(), width: 1.8, seed: 6215 + i
          });
          drawText(ctx, st.icon || 'INK', sc.x + 26, sc.y + 32.5, 6.2, {
            font: 'western', color: pencil ? '#C9443A' : INK_COL()
          });
          drawText(ctx, String(st.name || st.id).toUpperCase(), sc.x + 48, sc.y + 24, 7.6, {
            font: 'western', align: 'left', color: INK_COL()
          });
          drawText(ctx, String(st.desc || ''), sc.x + 48, sc.y + 42, 5.5, {
            font: 'condensed', align: 'left', color: GRAY_DARK, plainFont: true
          });
          drawButton(ctx, { x: sc.x + 24, y: sc.y + 58, w: sc.w - 48, h: 19 }, 'EQUIP STAMP', {
            active: focused, font: 'western', fontSize: 6.8, shadow: 1.8, seed: 6225 + i
          });
        }
      } else if (layout.branchCards.length > 0 && curNode) {
        drawText(ctx, curNode.title || 'CHOOSE YOUR CIRCUIT ROUTE', 192, 87, 6.8, { font: 'western', color: INK_COL() });
        const picked = curNode.selectedBranch != null ? curNode.selectedBranch : uiState.circuitFocus;
        for (let i = 0; i < layout.branchCards.length; i++) {
          const bc = layout.branchCards[i];
          const ch = bc.choice;
          const on = picked === i;
          const modMeta = (root.WWInkProgression && root.WWInkProgression.MODIFIERS && root.WWInkProgression.MODIFIERS[ch.modifier]) || { short: ch.modifier, name: ch.modifier };
          const moodMeta = (root.WWInkProgression && root.WWInkProgression.MOODS && root.WWInkProgression.MOODS[ch.mood]) || { label: ch.mood };

          drawInkPath(ctx, [[bc.x + 2.5, bc.y + 2.5], [bc.x + bc.w + 2.5, bc.y + 2.5], [bc.x + bc.w + 2.5, bc.y + bc.h + 2.5], [bc.x + 2.5, bc.y + bc.h + 2.5]], {
            fill: INK_COL(), stroke: null, close: true, seed: 6300 + i
          });
          drawInkPath(ctx, [[bc.x, bc.y], [bc.x + bc.w, bc.y], [bc.x + bc.w, bc.y + bc.h], [bc.x, bc.y + bc.h]], {
            fill: PAPER_COL(), stroke: INK_COL(), width: on ? 2.2 : 1.3, close: true, seed: 6305 + i
          });
          // Top Branch Header Bar
          drawInkPath(ctx, [[bc.x, bc.y], [bc.x + bc.w, bc.y], [bc.x + bc.w, bc.y + 15], [bc.x, bc.y + 15]], {
            fill: on ? INK_COL() : GRAY_LIGHT, stroke: INK_COL(), width: 1.1, close: true, seed: 6310 + i
          });
          drawText(ctx, 'PATH ' + (ch.branchId || (i === 0 ? 'A' : 'B')) + ' · ' + (ch.label || ''), bc.x + bc.w * 0.5, bc.y + 8, 5.8, {
            font: 'condensed', color: on ? PAPER_COL() : INK_COL(), plainFont: true
          });

          // Mini Stage Preview + Opponent Portrait
          if (root.WWInkStages && typeof root.WWInkStages.drawStagePreview === 'function') {
            root.WWInkStages.drawStagePreview(ctx, ch.stageId, bc.x + 6, bc.y + 19, 86, 48, tick);
          }
          drawPortraitSafe(ctx, ch.opponent, bc.x + 124, bc.y + 19, 42, 42, true, 'idle');
          drawInkPath(ctx, [[bc.x + 124, bc.y + 19], [bc.x + 166, bc.y + 19], [bc.x + 166, bc.y + 61], [bc.x + 124, bc.y + 61]], {
            stroke: INK_COL(), width: 1.1, close: true, seed: 6320 + i
          });
          drawText(ctx, getFighterName(ch.opponent), bc.x + 145, bc.y + 67, 5.0, {
            font: 'condensed', color: INK_COL(), plainFont: true
          });

          // Stage, Mood & Modifier badges
          drawText(ctx, (ch.stageName || getDistrictName(ch.stageId)) + ' (' + (ch.widthTag || 'STD') + ')', bc.x + 6, bc.y + 74, 5.2, {
            font: 'condensed', align: 'left', color: INK_COL(), plainFont: true
          });
          drawText(ctx, (moodMeta.label || 'DAY') + ' · MOD: ' + (modMeta.short || 'STD'), bc.x + 6, bc.y + 84, 5.1, {
            font: 'condensed', align: 'left', color: pencil ? '#C9443A' : GRAY_DARK, plainFont: true
          });
        }
      } else if (curNode && curNode.bout) {
        const b = curNode.bout;
        const card = { x: 16, y: 86, w: 352, h: 100 };
        drawInkPath(ctx, [[card.x + 3, card.y + 3], [card.x + card.w + 3, card.y + 3], [card.x + card.w + 3, card.y + card.h + 3], [card.x + 3, card.y + card.h + 3]], {
          fill: INK_COL(), stroke: null, close: true, seed: 6400
        });
        drawInkPath(ctx, [[card.x, card.y], [card.x + card.w, card.y], [card.x + card.w, card.y + card.h], [card.x, card.y + card.h]], {
          fill: PAPER_COL(), stroke: INK_COL(), width: 1.7, close: true, seed: 6401
        });
        if (root.WWInkStages && typeof root.WWInkStages.drawStagePreview === 'function') {
          root.WWInkStages.drawStagePreview(ctx, b.stageId, card.x + 8, card.y + 10, 128, 80, tick);
        }
        drawText(ctx, curNode.title || 'CIRCUIT BOUT', card.x + 144, card.y + 18, 9.2, { font: 'western', align: 'left', color: INK_COL() });
        drawText(ctx, 'STAGE: ' + (b.stageName || getDistrictName(b.stageId)) + ' (' + (b.widthTag || 'STANDARD') + ')', card.x + 144, card.y + 34, 5.8, {
          font: 'condensed', align: 'left', color: INK_COL(), plainFont: true
        });
        drawText(ctx, 'MOOD: ' + ((b.moodMeta && b.moodMeta.label) || String(b.mood || 'CLEAR').toUpperCase()), card.x + 144, card.y + 46, 5.6, {
          font: 'condensed', align: 'left', color: GRAY_DARK, plainFont: true
        });
        const modName = (b.modifierMeta && b.modifierMeta.name) || 'STANDARD CIRCUIT';
        const modDesc = (b.modifierMeta && b.modifierMeta.desc) || 'Pure Ink Circuit rules.';
        drawText(ctx, 'MODIFIER: ' + modName, card.x + 144, card.y + 60, 5.8, {
          font: 'condensed', align: 'left', color: pencil ? '#C9443A' : INK_COL(), plainFont: true
        });
        drawText(ctx, modDesc.length > 42 ? modDesc.slice(0, 41).trimEnd() + '.' : modDesc, card.x + 144, card.y + 72, 5.1, {
          font: 'condensed', align: 'left', color: GRAY_DARK, plainFont: true
        });
        if (curNode.kind === 'tag_relay' && Array.isArray(b.opponents)) {
          drawText(ctx, 'RELAY: ' + b.opponents.map(getFighterName).join(' -> '), card.x + 144, card.y + 86, 5.2, {
            font: 'condensed', align: 'left', color: INK_COL(), plainFont: true
          });
        } else if (curNode.kind === 'boss_finale') {
          drawText(ctx, '2-PHASE GRAND BOSS FINALE!', card.x + 144, card.y + 86, 5.6, {
            font: 'condensed', align: 'left', color: pencil ? '#C9443A' : INK_COL(), plainFont: true
          });
        }
        // Opponent Portrait on right
        drawPortraitSafe(ctx, b.opponent, card.x + 280, card.y + 10, 64, 64, true, 'idle');
        drawInkPath(ctx, [[card.x + 280, card.y + 10], [card.x + 344, card.y + 10], [card.x + 344, card.y + 74], [card.x + 280, card.y + 74]], {
          stroke: INK_COL(), width: 1.4, close: true, seed: 6410
        });
        drawText(ctx, getFighterName(b.opponent), card.x + 312, card.y + 85, 6.2, { font: 'western', color: INK_COL() });
      } else {
        drawText(ctx, 'CIRCUIT COMPLETE! READY FOR NEW RUN.', 192, 134, 9.5, { font: 'western', color: INK_COL() });
      }

      // Bottom Strip: Equipped Stamps + START BOUT button
      const equipped = (run && Array.isArray(run.stamps)) ? run.stamps : [];
      if (run && run.puristCircuit) {
        drawText(ctx, 'PURIST CIRCUIT (STAMPS DISABLED)', 14, 205, 5.8, { font: 'condensed', align: 'left', color: GRAY_DARK });
      } else if (equipped.length > 0) {
        const names = equipped.map(id => (root.WWInkProgression && root.WWInkProgression.STAMPS[id] && root.WWInkProgression.STAMPS[id].name) || id).join(' · ');
        drawText(ctx, 'STAMPS: ' + names.toUpperCase(), 14, 205, 5.6, { font: 'condensed', align: 'left', color: INK_COL(), plainFont: true });
      } else {
        drawText(ctx, 'CLEAR FORK NODES 2 & 4 TO EARN INK STAMPS', 14, 205, 5.6, { font: 'condensed', align: 'left', color: GRAY_DARK, plainFont: true });
      }

      drawButton(ctx, layout.startBtn, pending.length > 0 ? 'PICK STAMP' : 'START BOUT', {
        active: pending.length === 0,
        disabled: pending.length > 0,
        focused: pending.length === 0,
        font: 'western',
        fontSize: 8.6,
        shadow: 2.4,
        seed: 6450
      });
    });
  }

  // ===========================================================================
  // 5. HUMOROUS CHARACTER-SPECIFIC ILLUSTRATED END-OF-MATCH SCREEN
  //    drawEndScreen(game, g, view, matchStats) — ALL 11 FIGHTER VICTORY GAGS!
  // ===========================================================================
  function drawMiniStickLoser(g, x, y, tick, seed) {
    const ink = INK_COL();
    const white = WHITE_COL();
    // Slumped defeated stick figure on ground with spinning dizzy stars
    drawInkPath(g, [[x - 20, y], [x - 4, y - 3], [x + 12, y - 1]], { stroke: ink, width: 2.0, seed: seed + 1 });
    drawInkPath(g, [[x - 8, y - 2], [x - 16, y - 10]], { stroke: ink, width: 1.8, seed: seed + 2 });
    drawInkPath(g, [[x + 4, y - 2], [x + 16, y - 7]], { stroke: ink, width: 1.8, seed: seed + 3 });
    drawInkOval(g, x - 24, y - 6, 6.2, 5.8, { fill: white, stroke: ink, width: 1.7, seed: seed + 4 });
    // X-eyes
    for (const ex of [-26.2, -21.8]) {
      drawInkPath(g, [[ex - 1.3, y - 7.5], [ex + 1.3, y - 4.9]], { stroke: ink, width: 0.9, seed: seed + 5 });
      drawInkPath(g, [[ex + 1.3, y - 7.5], [ex - 1.3, y - 4.9]], { stroke: ink, width: 0.9, seed: seed + 6 });
    }
    // Orbiting dizzy stars
    for (let s = 0; s < 3; s++) {
      const a = tick * 0.12 + s * ((Math.PI * 2) / 3);
      const sx = x - 24 + Math.cos(a) * 11;
      const sy = y - 16 + Math.sin(a) * 3.5;
      drawInkPath(g, [[sx, sy - 2.2], [sx + 0.7, sy - 0.7], [sx + 2.2, sy], [sx + 0.7, sy + 0.7], [sx, sy + 2.2], [sx - 0.7, sy + 0.7], [sx - 2.2, sy], [sx - 0.7, sy - 0.7]], {
        fill: ink, stroke: ink, width: 0.5, close: true, seed: seed + 10 + s
      });
    }
  }

  function drawVictoryStickBase(g, x, y, opts) {
    const o = opts || {};
    const ink = INK_COL();
    const white = WHITE_COL();
    const lean = o.lean || 0;
    const seed = o.seed || 7000;
    const headX = x + lean;
    const headY = y - (o.height || 52);
    const hipY = y - 22;
    const shX = x + lean * 0.72;
    const shY = headY + 12;

    // Bare stick legs
    drawInkPath(g, [[x, hipY], [x - (o.strideL || 9), y]], { stroke: ink, width: 2.2, seed: seed + 1 });
    drawInkPath(g, [[x, hipY], [x + (o.strideR || 9), y]], { stroke: ink, width: 2.2, seed: seed + 2 });
    // Bare stick spine
    drawInkPath(g, [[x, hipY], [shX, shY], [headX, headY + 8]], { stroke: ink, width: 2.25, seed: seed + 3 });
    // Arms (customizable endpoints)
    const armL = o.armL || [shX - 14, shY + 8];
    const armR = o.armR || [shX + 16, shY + 2];
    drawInkPath(g, [[shX, shY], [(shX + armL[0]) * 0.5, (shY + armL[1]) * 0.5 + 3], armL], { stroke: ink, width: 2.1, seed: seed + 4 });
    drawInkPath(g, [[shX, shY], [(shX + armR[0]) * 0.5, (shY + armR[1]) * 0.5 + 2], armR], { stroke: ink, width: 2.1, seed: seed + 5 });
    // Head oval
    if (!o.skipHead) {
      drawInkOval(g, headX, headY, o.rx || 8.5, o.ry || 8.0, { fill: white, stroke: ink, width: 2.0, seed: seed + 6 });
    }
    return { headX, headY, shX, shY, hipY, armL, armR };
  }

  function drawVictoryGag(g, winnerId, px, py, pw, ph, tick) {
    const ink = INK_COL();
    const white = WHITE_COL();
    const paper = PAPER_COL();
    const pencil = isPencil();
    const pal = getCharPalette(winnerId);
    const gy = py + ph - 26; // Ground line inside comic panel
    const cx = px + pw * 0.48;

    g.save();
    if (typeof g.beginPath === 'function' && typeof g.rect === 'function' && typeof g.clip === 'function') {
      g.beginPath();
      g.rect(px + 2, py + 2, pw - 4, ph - 18);
      g.clip();
    }

    // Soft ground line inside gag panel
    drawInkPath(g, [[px + 10, gy], [px + pw - 10, gy]], { stroke: ink, width: 1.5, seed: 7001 });

    if (winnerId === 'ryu') {
      // THE COP: Writing a giant parking ticket while nibbling his frosted donut over slumped foe!
      const bob = Math.sin(tick * 0.14) * 1.4;
      const scribble = Math.sin(tick * 0.45) * 2.5;
      drawMiniStickLoser(g, px + 178, gy, tick, 7100);
      const fig = drawVictoryStickBase(g, px + 76, gy, {
        armL: [px + 96, gy - 44 + bob],
        armR: [px + 104 + scribble, gy - 32],
        seed: 7110
      });
      // Sheriff hat + brass star (Buntstift fill matched strictly to tapered crown trapezoid!)
      const hatCrown = [
        [fig.headX - 9, fig.headY - 5],
        [fig.headX - 6, fig.headY - 14],
        [fig.headX + 6, fig.headY - 14],
        [fig.headX + 9, fig.headY - 5]
      ];
      if (pencil) {
        drawInkPath(g, hatCrown, { fill: white, stroke: null, close: true, seed: 7111 });
        const B = root.WWBuntstift;
        if (B && typeof B.fillPoly === 'function') {
          B.fillPoly(g, hatCrown, pal.primary, { seed: 7111, bleed: 0.45, alpha: 0.76, density: 'med', scribbleEdges: false });
        } else {
          drawInkPath(g, hatCrown, { fill: pal.primary, stroke: null, close: true, seed: 7111 });
        }
      }
      drawInkPath(g, [[fig.headX - 14, fig.headY - 5], [fig.headX + 14, fig.headY - 5]], { stroke: ink, width: 2.2, seed: 7112 });
      drawInkPath(g, hatCrown, {
        fill: pencil ? null : white, stroke: ink, width: 1.7, close: true, seed: 7113
      });
      drawInkOval(g, fig.headX, fig.headY - 9.5, 2.2, 2.2, { fill: pencil ? '#D8A84E' : ink, stroke: ink, width: 0.7, seed: 7114 });
      // Calm confident eyes & grin
      drawInkOval(g, fig.headX + 2.5, fig.headY - 1, 1.2, 1.2, { fill: ink, stroke: null, seed: 7115 });
      drawInkPath(g, [[fig.headX + 0.5, fig.headY + 3.2], [fig.headX + 5.0, fig.headY + 2.4]], { stroke: ink, width: 1.1, seed: 7116 });
      // Frosted bitten donut in left hand!
      if (pencil) {
        const B = root.WWBuntstift;
        if (B && typeof B.fillOval === 'function') {
          B.fillOval(g, fig.armL[0], fig.armL[1], 5.3, 4.9, '#E892A9', { seed: 7117, bleed: 0.4, alpha: 0.75, density: 'med', scribbleEdges: false });
        } else {
          drawBuntTint(g, fig.armL[0] - 5, fig.armL[1] - 5, 10, 10, '#E892A9', 7117, 0.75);
        }
      }
      drawInkOval(g, fig.armL[0], fig.armL[1], 5.6, 5.2, { fill: pencil ? null : white, stroke: ink, width: 1.5, seed: 7118 });
      drawInkOval(g, fig.armL[0], fig.armL[1], 2.0, 1.8, { fill: paper, stroke: ink, width: 1.0, seed: 7119 });
      // Giant Parking Ticket pad + flapping carbon slip!
      const tx = px + 104, ty = gy - 44;
      drawInkPath(g, [[tx, ty], [tx + 26, ty - 2], [tx + 28, ty + 24], [tx + 2, ty + 26]], {
        fill: white, stroke: ink, width: 1.5, close: true, seed: 7120
      });
      if (pencil) drawBuntTint(g, tx + 1, ty, 25, 8, '#E8D174', 7121, 0.55);
      drawText(g, 'TICKET', tx + 14, ty + 5, 5.0, { font: 'condensed', color: ink, plainFont: true });
      drawInkPath(g, [[tx + 5, ty + 12], [tx + 22, ty + 11]], { stroke: ink, width: 0.9, seed: 7122 });
      drawInkPath(g, [[tx + 5, ty + 17], [tx + 18 + scribble * 0.4, ty + 16]], { stroke: ink, width: 0.9, seed: 7123 });
      // Ticket slapped onto loser's forehead!
      drawInkPath(g, [[px + 148, gy - 14], [px + 158, gy - 16], [px + 159, gy - 8], [px + 149, gy - 6]], {
        fill: pencil ? '#F2DC84' : white, stroke: ink, width: 1.0, close: true, seed: 7125
      });
      drawText(g, '$500 FINE!', px + 142, py + 24, 7.6, { font: 'western', color: pencil ? '#C9443A' : ink });

    } else if (winnerId === 'honda') {
      // SGT. BRASS: Sweeping a massive pile of brass shell casings with a broom while saluting!
      const sw = Math.sin(tick * 0.16) * 10;
      const fig = drawVictoryStickBase(g, px + 74, gy, {
        armL: [px + 86, gy - 58], // Crisp military salute!
        armR: [px + 104 + sw * 0.6, gy - 26],
        seed: 7200
      });
      // Steel helmet + Ace of Spades
      if (pencil) drawBuntTint(g, fig.headX - 11, fig.headY - 12, 22, 10, pal.primary, 7201, 0.72);
      drawInkPath(g, [[fig.headX - 11, fig.headY - 2], [fig.headX - 9, fig.headY - 11], [fig.headX + 9, fig.headY - 11], [fig.headX + 11, fig.headY - 2]], {
        fill: pencil ? null : white, stroke: ink, width: 1.8, close: true, seed: 7202
      });
      drawInkPath(g, [[fig.headX + 3, fig.headY - 10], [fig.headX + 7, fig.headY - 10], [fig.headX + 7, fig.headY - 4], [fig.headX + 3, fig.headY - 4]], {
        fill: white, stroke: ink, width: 0.9, close: true, seed: 7203
      });
      drawInkOval(g, fig.headX + 2.5, fig.headY + 1, 1.2, 1.2, { fill: ink, stroke: null, seed: 7204 });
      // Broom sweeping huge pile of shiny brass shell casings!
      const bx = px + 118 + sw;
      drawInkPath(g, [[px + 94 + sw * 0.4, gy - 44], [bx, gy - 4]], { stroke: ink, width: 2.0, seed: 7205 });
      drawInkPath(g, [[bx - 12, gy - 6], [bx + 12, gy - 6], [bx + 15, gy], [bx - 15, gy]], {
        fill: pencil ? '#C89E6C' : white, stroke: ink, width: 1.5, close: true, seed: 7206
      });
      // Mountain of 16 shell casings!
      for (let k = 0; k < 16; k++) {
        const sx = px + 144 + (k % 5) * 9 + (h1(k * 19) - 0.5) * 4;
        const sy = gy - 2 - Math.floor(k / 5) * 4.5 - (k === 15 ? Math.abs(Math.sin(tick * 0.2)) * 8 : 0);
        drawInkPath(g, [[sx - 2.6, sy - 1.4], [sx + 2.6, sy - 1.4], [sx + 2.6, sy + 1.4], [sx - 2.6, sy + 1.4]], {
          fill: pencil ? '#CFA144' : white, stroke: ink, width: 1.0, close: true, seed: 7210 + k
        });
      }
      drawText(g, 'SIR, YES SIR!', px + 148, py + 24, 7.6, { font: 'western', color: ink });

    } else if (winnerId === 'blanka') {
      // XENO: Casually stuffing opponent's hat into a ceiling air-vent grille!
      const stuff = Math.sin(tick * 0.22) * 3.5;
      // Ceiling Air Vent Grille
      drawInkPath(g, [[px + 128, py + 8], [px + 194, py + 8], [px + 194, py + 32], [px + 128, py + 32]], {
        fill: '#2E3236', stroke: ink, width: 1.8, close: true, seed: 7300
      });
      for (let vy = py + 13; vy <= py + 28; vy += 5) {
        drawInkPath(g, [[px + 132, vy], [px + 190, vy]], { stroke: paper, width: 1.1, seed: 7301 + vy });
      }
      // Hat being stuffed into the vent!
      drawInkPath(g, [[px + 146, py + 26 + stuff], [px + 174, py + 26 + stuff], [px + 168, py + 15 + stuff], [px + 152, py + 15 + stuff]], {
        fill: pencil ? '#355070' : white, stroke: ink, width: 1.5, close: true, seed: 7308
      });
      drawInkPath(g, [[px + 140, py + 28 + stuff], [px + 180, py + 28 + stuff]], { stroke: ink, width: 2.0, seed: 7309 });
      // Bare-stick Xeno reaching up on tiptoes + elongated dome + bladed scorpion tail!
      const fig = drawVictoryStickBase(g, px + 114, gy, {
        lean: 8, height: 58, skipHead: true,
        armL: [px + 146, py + 30 + stuff],
        armR: [px + 162, py + 34 + stuff],
        seed: 7310
      });
      // Elongated Xeno dome
      const hx = fig.headX, hy = fig.headY;
      const dome = [[hx - 20, hy - 7], [hx - 8, hy - 11], [hx + 10, hy - 5], [hx + 11, hy + 5], [hx - 6, hy + 6], [hx - 20, hy - 1]];
      if (pencil) {
        const B = root.WWBuntstift;
        if (B && B.fillPoly) B.fillPoly(g, dome, pal.primary, { seed: 7311, bleed: 1.2, alpha: 0.72 });
      }
      drawInkPath(g, dome, { fill: pencil ? null : ink, stroke: ink, width: 1.8, close: true, seed: 7312 });
      drawInkPath(g, [[hx - 14, hy - 5], [hx + 4, hy - 3]], { stroke: white, width: 1.3, seed: 7313 });
      // Wagging 5-segment scorpion tail
      const wag = Math.sin(tick * 0.14) * 8;
      drawInkPath(g, [[px + 114, gy - 22], [px + 90, gy - 26], [px + 74, gy - 42 + wag], [px + 84, gy - 54 + wag]], {
        stroke: ink, width: 2.1, seed: 7314
      });
      drawText(g, '*STUFF*', px + 68, py + 28, 7.8, { font: 'western', color: pencil ? '#8DC448' : ink });

    } else if (winnerId === 'guile') {
      // EL MARIACHI: Strumming snapped-in-half guitar while music notes pop off dizzy foe!
      const strum = Math.sin(tick * 0.34) * 5;
      drawMiniStickLoser(g, px + 178, gy, tick, 7400);
      const fig = drawVictoryStickBase(g, px + 74, gy, {
        armL: [px + 96, gy - 36],
        armR: [px + 88, gy - 32 + strum],
        seed: 7410
      });
      // Wide Fiesta Sombrero
      if (pencil) drawBuntTint(g, fig.headX - 18, fig.headY - 14, 36, 11, pal.primary, 7411, 0.65);
      drawInkPath(g, [[fig.headX - 20, fig.headY - 5], [fig.headX + 20, fig.headY - 5], [fig.headX + 13, fig.headY - 2], [fig.headX - 13, fig.headY - 2]], {
        fill: white, stroke: ink, width: 1.7, close: true, seed: 7412
      });
      drawInkPath(g, [[fig.headX - 8, fig.headY - 5], [fig.headX, fig.headY - 16], [fig.headX + 8, fig.headY - 5]], {
        fill: pencil ? null : white, stroke: ink, width: 1.7, close: true, seed: 7413
      });
      drawInkOval(g, fig.headX + 2.5, fig.headY, 1.2, 1.2, { fill: ink, stroke: null, seed: 7414 });
      // Snapped-in-half guitar!
      if (pencil) drawBuntTint(g, px + 78, gy - 41, 22, 15, '#C98A4B', 7415, 0.72);
      drawInkOval(g, px + 88, gy - 33, 10, 7.5, { fill: pencil ? null : white, stroke: ink, width: 1.6, seed: 7416 });
      drawInkOval(g, px + 88, gy - 33, 3.0, 3.0, { fill: ink, stroke: null, seed: 7417 });
      // Jagged crack + dangling broken guitar neck on loose strings!
      drawInkPath(g, [[px + 98, gy - 34], [px + 106, gy - 30 + strum * 0.4], [px + 114, gy - 20 + strum * 0.6]], { stroke: ink, width: 1.0, seed: 7418 });
      drawInkPath(g, [[px + 104, gy - 29 + strum * 0.4], [px + 122, gy - 17 + strum * 0.5]], { stroke: ink, width: 2.6, seed: 7419 });
      // Animated music notes popping off dizzy foe!
      for (let n = 0; n < 3; n++) {
        const phase = ((tick * 0.04 + n * 0.33) % 1);
        const nx = px + 146 + n * 16 + Math.sin(tick * 0.1 + n) * 4;
        const ny = gy - 22 - phase * 42;
        drawInkOval(g, nx, ny, 2.8, 2.1, { fill: pencil ? '#DFB24C' : ink, stroke: ink, width: 0.8, seed: 7420 + n });
        drawInkPath(g, [[nx + 2.4, ny], [nx + 2.4, ny - 9], [nx + 7, ny - 7]], { stroke: ink, width: 1.2, seed: 7425 + n });
      }
      drawText(g, 'ENCORE!!', px + 150, py + 22, 8.0, { font: 'western', color: pencil ? '#C65D3B' : ink });

    } else if (winnerId === 'ken') {
      // BONES: Casually bowling/tossing his own skull up & catching it back on his neck!
      const arc = Math.abs(Math.sin(tick * 0.095));
      const fig = drawVictoryStickBase(g, cx - 18, gy, {
        skipHead: true,
        armL: [cx - 38, gy - 38],
        armR: [cx + 4, gy - 44 - arc * 10],
        seed: 7500
      });
      // Ribcage rungs on spine
      for (let r = 0; r < 3; r++) {
        drawInkPath(g, [[cx - 23, gy - 37 + r * 4.5], [cx - 13, gy - 37 + r * 4.5]], { stroke: ink, width: 1.5, seed: 7501 + r });
      }
      // Flying spinning skull arcing up & landing neatly back on neck!
      const sx = fig.headX + Math.sin(tick * 0.095) * 14;
      const sy = fig.headY - arc * 38;
      g.save();
      g.translate(sx, sy);
      g.rotate(arc * Math.PI * 1.4);
      if (pencil) drawBuntTint(g, -9, -9, 18, 18, '#EFE6CF', 7510, 0.78);
      drawInkOval(g, 0, -1, 8.6, 8.0, { fill: pencil ? null : white, stroke: ink, width: 1.9, seed: 7511 });
      drawInkPath(g, [[-4.5, 5], [4.5, 5], [3.8, 9], [-3.8, 9]], { fill: white, stroke: ink, width: 1.4, close: true, seed: 7512 });
      drawInkOval(g, -3, -1, 2.2, 2.3, { fill: ink, stroke: null, seed: 7513 });
      drawInkOval(g, 3, -1, 2.2, 2.3, { fill: ink, stroke: null, seed: 7514 });
      g.restore();
      // Dashed arc trail
      drawInkPath(g, [[fig.headX - 4, fig.headY - 12], [fig.headX + 6, fig.headY - 34], [fig.headX + 14, fig.headY - 14]], {
        stroke: GRAY_MID, width: 1.0, seed: 7520
      });
      drawText(g, '*CLACK!*', px + 168, py + 32, 8.0, { font: 'western', color: pencil ? '#A94442' : ink });

    } else if (winnerId === 'chunli') {
      // GRANNY PEARL: Wagging stern lecturing finger over dizzy foe with jingling coin bag!
      const wag = Math.sin(tick * 0.35) * 3.5;
      drawMiniStickLoser(g, px + 178, gy, tick, 7600);
      const fig = drawVictoryStickBase(g, px + 76, gy, {
        height: 46,
        armL: [px + 54, gy - 26],
        armR: [px + 106, gy - 34 + wag],
        seed: 7610
      });
      // Hair curlers + round spectacles
      for (const [cxo, cyo] of [[-7, -8], [0, -10], [7, -8]]) {
        drawInkOval(g, fig.headX + cxo, fig.headY + cyo, 3.2, 2.6, {
          fill: pencil ? '#C892B0' : white, stroke: ink, width: 1.2, seed: 7611 + cxo
        });
      }
      drawInkOval(g, fig.headX + 3.2, fig.headY - 0.5, 2.8, 2.6, { fill: null, stroke: ink, width: 1.1, seed: 7615 });
      // Heavy grocery bag w/ baguette & jingling coins
      const bx = px + 44, by = gy - 24;
      drawInkPath(g, [[bx, by], [bx + 18, by], [bx + 16, by + 22], [bx + 2, by + 22]], {
        fill: pencil ? '#C89E6C' : white, stroke: ink, width: 1.6, close: true, seed: 7616
      });
      drawInkOval(g, bx + 5, by - 4, 3.2, 8, { fill: pencil ? '#D4A159' : white, stroke: ink, width: 1.2, seed: 7617 });
      // Animated jingling coins
      for (let c = 0; c < 3; c++) {
        const cy0 = by - 8 - ((tick * 0.5 + c * 9) % 16);
        drawInkOval(g, bx + 14 + c * 5, cy0, 2.4, 2.4, { fill: pencil ? '#DFB24C' : white, stroke: ink, width: 1.0, seed: 7620 + c });
      }
      drawText(g, 'TSK! TSK!', px + 132, py + 24, 8.2, { font: 'western', color: pencil ? '#825174' : ink });

    } else if (winnerId === 'zangief') {
      // THE SLUMP: Already slumped sipping crushed soda cup, completely ignoring #1 Trophy!
      const sip = Math.sin(tick * 0.14) * 2;
      // Giant #1 Trophy on pedestal behind him (completely ignored!)
      const tx = px + 166;
      drawInkPath(g, [[tx - 16, gy], [tx - 14, gy - 20], [tx + 14, gy - 20], [tx + 16, gy]], {
        fill: white, stroke: ink, width: 1.5, close: true, seed: 7700
      });
      if (pencil) drawBuntTint(g, tx - 14, gy - 46, 28, 22, '#DFB24C', 7701, 0.72);
      drawInkPath(g, [[tx - 12, gy - 46], [tx + 12, gy - 46], [tx + 8, gy - 28], [tx - 8, gy - 28]], {
        fill: pencil ? null : white, stroke: ink, width: 1.7, close: true, seed: 7702
      });
      drawInkPath(g, [[tx, gy - 28], [tx, gy - 20], [tx - 8, gy - 20], [tx + 8, gy - 20]], { stroke: ink, width: 1.8, seed: 7703 });
      drawText(g, '#1', tx, gy - 37, 7.2, { font: 'western', color: ink });
      // Deeply folded-over Slump facing AWAY from trophy, sipping crushed soda cup
      const fig = drawVictoryStickBase(g, px + 78, gy, {
        lean: -16, height: 38,
        armL: [px + 48, gy - 26 + sip],
        armR: [px + 54, gy - 22 + sip],
        seed: 7710
      });
      // Slouchy beanie
      if (pencil) drawBuntTint(g, fig.headX - 10, fig.headY - 12, 20, 9, pal.primary, 7711, 0.72);
      drawInkPath(g, [[fig.headX - 9, fig.headY - 3], [fig.headX - 6, fig.headY - 12], [fig.headX + 8, fig.headY - 10], [fig.headX + 9, fig.headY - 3]], {
        fill: pencil ? null : white, stroke: ink, width: 1.6, close: true, seed: 7712
      });
      // Crushed soda cup + bent straw
      const cupX = px + 44, cupY = gy - 24 + sip;
      drawInkPath(g, [[cupX - 5, cupY - 6], [cupX + 5, cupY - 6], [cupX + 3, cupY + 6], [cupX - 4, cupY + 6]], {
        fill: pencil ? '#C94B47' : white, stroke: ink, width: 1.4, close: true, seed: 7713
      });
      drawInkPath(g, [[cupX + 1, cupY - 6], [cupX + 6, cupY - 14], [fig.headX - 4, fig.headY + 3]], { stroke: ink, width: 1.2, seed: 7714 });
      drawText(g, '*SLURP...*', px + 78, py + 24, 7.6, { font: 'western', color: ink });

    } else if (winnerId === 'dhalsim') {
      // PROF. HAWK: Chalking θ=42° KO! on chalkboard w/ twin robo-fists giving thumbs-up!
      const bob = Math.sin(tick * 0.14) * 2.5;
      // Chalkboard on right
      const bx = px + 114, by = py + 12, bw = 102, bh = 68;
      drawInkPath(g, [[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]], {
        fill: '#222426', stroke: ink, width: 2.0, close: true, seed: 7800
      });
      drawInkPath(g, [[bx + 4, by + 4], [bx + bw - 4, by + 4], [bx + bw - 4, by + bh - 4], [bx + 4, by + bh - 4]], {
        stroke: paper, width: 0.7, close: true, seed: 7801
      });
      // Parabolic trajectory diagram on chalkboard
      drawInkPath(g, [[bx + 12, by + 56], [bx + 46, by + 18], [bx + 88, by + 26]], {
        stroke: pencil ? '#68A89A' : white, width: 1.4, seed: 7802
      });
      drawText(g, '0=42 DEG KO!', bx + bw * 0.5, by + 16, 6.4, { font: 'condensed', color: white });
      drawText(g, 'E=MC2', bx + bw * 0.5, by + 52, 7.2, { font: 'western', color: pencil ? '#68A89A' : white });

      // Slumped Prof. Hawk in monster-wheelchair + crooked round glasses + twin robo-thumbs-up!
      const wx = px + 62;
      drawInkOval(g, wx - 6, gy - 12, 12, 12, { fill: white, stroke: ink, width: 2.0, seed: 7805 });
      drawInkOval(g, wx - 6, gy - 12, 4.5, 4.5, { fill: pencil ? '#B94442' : ink, stroke: ink, width: 1.0, seed: 7806 });
      drawInkPath(g, [[wx - 16, gy - 18], [wx + 12, gy - 18], [wx + 14, gy - 2]], { stroke: ink, width: 2.0, seed: 7807 });
      drawInkPath(g, [[wx - 14, gy - 18], [wx - 16, gy - 46]], { stroke: ink, width: 2.1, seed: 7808 });
      // Slumped head w/ persistent crooked round glasses!
      const hx = wx - 2, hy = gy - 46;
      drawInkOval(g, hx, hy, 8.2, 7.8, { fill: white, stroke: ink, width: 1.9, seed: 7809 });
      drawInkOval(g, hx - 2.6, hy - 0.5, 2.8, 2.5, { fill: white, stroke: ink, width: 1.2, seed: 7810 });
      drawInkOval(g, hx + 3.4, hy + 0.7, 2.8, 2.5, { fill: white, stroke: ink, width: 1.2, seed: 7811 });
      // Twin telescoping robo-arms giving THUMBS-UP!
      for (const [rx, ry] of [[wx + 24, gy - 44 + bob], [wx + 38, gy - 32 - bob]]) {
        drawInkPath(g, [[wx + 6, gy - 30], [rx - 5, ry + 2]], { stroke: ink, width: 1.8, seed: 7815 + rx });
        drawInkPath(g, [[rx - 5, ry - 4], [rx + 5, ry - 4], [rx + 5, ry + 5], [rx - 5, ry + 5]], {
          fill: pencil ? '#6D8296' : white, stroke: ink, width: 1.5, close: true, seed: 7816 + rx
        });
        // Thumb sticking straight up!
        drawInkPath(g, [[rx, ry - 4], [rx, ry - 11]], { stroke: ink, width: 2.2, seed: 7817 + rx });
      }

    } else if (winnerId === 'nib') {
      // MASTER HASHI: Serene lotus stance catching buzzing fly mid-air with chopsticks!
      // PURE SOLID-BLACK TOPKNOT (ZERO white line!) & brow-only slit eyes!
      const hover = Math.sin(tick * 0.08) * 2.5;
      const mx = cx - 10, my = gy - 8 + hover;
      // Tatami mat on floor
      drawInkPath(g, [[mx - 36, gy], [mx + 36, gy], [mx + 30, gy - 6], [mx - 30, gy - 6]], {
        fill: pencil ? '#CFAF6E' : white, stroke: ink, width: 1.4, close: true, seed: 7900
      });
      // Crossed lotus bare-stick legs & upright spine
      drawInkPath(g, [[mx - 18, my], [mx, my - 6], [mx + 18, my]], { stroke: ink, width: 2.2, seed: 7901 });
      drawInkPath(g, [[mx, my - 6], [mx, my - 34]], { stroke: ink, width: 2.25, seed: 7902 });
      drawInkPath(g, [[mx, my - 26], [mx - 14, my - 12]], { stroke: ink, width: 2.0, seed: 7903 });
      drawInkPath(g, [[mx, my - 26], [mx + 22, my - 28]], { stroke: ink, width: 2.0, seed: 7904 });
      // Head + PURE SOLID-BLACK TOPKNOT (ZERO white line inside hair!) + brow-only slit eyes
      const hx = mx, hy = my - 42;
      drawInkOval(g, hx, hy, 8.6, 8.2, { fill: white, stroke: ink, width: 1.9, seed: 7905 });
      drawInkPath(g, [[hx - 8.5, hy - 3], [hx - 7, hy - 9], [hx + 7, hy - 9], [hx + 8.5, hy - 3]], {
        fill: ink, stroke: ink, width: 1.0, close: true, seed: 7906
      });
      drawInkOval(g, hx, hy - 12.5, 4.2, 3.6, { fill: ink, stroke: ink, width: 0.8, seed: 7907 });
      drawInkPath(g, [[hx - 4.5, hy - 1], [hx - 1.2, hy - 1]], { stroke: ink, width: 1.3, seed: 7908 });
      drawInkPath(g, [[hx + 1.5, hy - 1], [hx + 4.8, hy - 1]], { stroke: ink, width: 1.3, seed: 7909 });
      // Twin bamboo chopsticks snapping a buzzing fly cleanly in mid-air!
      const pinch = Math.abs(Math.sin(tick * 0.08)) < 0.35 ? 0.5 : 3.2;
      const fx = mx + 52, fy = my - 32;
      drawInkPath(g, [[mx + 20, my - 28], [fx, fy - pinch]], { stroke: pencil ? '#8F6A34' : ink, width: 1.5, seed: 7910 });
      drawInkPath(g, [[mx + 20, my - 26], [fx, fy + pinch]], { stroke: pencil ? '#8F6A34' : ink, width: 1.5, seed: 7911 });
      // Tiny buzzing fly between chopstick tips
      const flyOff = pinch > 1 ? Math.sin(tick * 0.45) * 3 : 0;
      drawInkOval(g, fx + 1, fy + flyOff, 2.2, 1.8, { fill: ink, stroke: null, seed: 7912 });
      drawInkOval(g, fx - 1, fy - 2.6 + flyOff, 2.0, 1.2, { fill: white, stroke: ink, width: 0.7, seed: 7913 });
      drawInkOval(g, fx + 3, fy - 2.6 + flyOff, 2.0, 1.2, { fill: white, stroke: ink, width: 0.7, seed: 7914 });
      drawText(g, '*SNIP!*', fx + 8, fy - 18, 7.6, { font: 'western', color: pencil ? '#C84A3C' : ink });

    } else if (winnerId === 'bored') {
      // BORED GUY: Standing 100% DEADPAN (ZERO SMILE!) holding ticket #048 under stuck NOW SERVING: 004!
      const blink = (tick % 70) < 6;
      // DMV Wall Display Sign stuck stubbornly on 004
      const sx = px + 108, sy = py + 12, sw = 104, sh = 42;
      drawInkPath(g, [[sx, sy], [sx + sw, sy], [sx + sw, sy + sh], [sx, sy + sh]], {
        fill: white, stroke: ink, width: 1.8, close: true, seed: 8000
      });
      drawInkPath(g, [[sx + 2, sy + 2], [sx + sw - 2, sy + 2], [sx + sw - 2, sy + 14], [sx + 2, sy + 14]], {
        fill: ink, stroke: null, close: true, seed: 8001
      });
      drawText(g, 'NOW SERVING', sx + sw * 0.5, sy + 8.5, 5.6, { font: 'condensed', color: paper });
      drawText(g, blink ? '004' : '004', sx + sw * 0.5, sy + 28, 15.5, {
        font: 'western', color: pencil ? '#D13B38' : ink
      });
      drawMiniStickLoser(g, px + 186, gy, tick, 8005);

      // Completely limp deadpan Bored Guy — ZERO SMILE!
      const fig = drawVictoryStickBase(g, px + 60, gy, {
        armL: [px + 50, gy - 22],
        armR: [px + 84, gy - 34],
        seed: 8010
      });
      // Half-lidded deadpan eyes + flat straight line mouth (NEVER curves up!)
      drawInkPath(g, [[fig.headX - 4.5, fig.headY - 1.5], [fig.headX - 1.0, fig.headY - 1.5]], { stroke: ink, width: 1.3, seed: 8011 });
      drawInkPath(g, [[fig.headX + 1.5, fig.headY - 1.5], [fig.headX + 5.0, fig.headY - 1.5]], { stroke: ink, width: 1.3, seed: 8012 });
      drawInkPath(g, [[fig.headX - 3.2, fig.headY + 3.4], [fig.headX + 3.2, fig.headY + 3.4]], { stroke: ink, width: 1.2, seed: 8013 });
      // Holding DMV Ticket #048
      drawInkPath(g, [[px + 82, gy - 44], [px + 104, gy - 44], [px + 104, gy - 26], [px + 82, gy - 26]], {
        fill: pencil ? '#F0DFC2' : white, stroke: ink, width: 1.4, close: true, seed: 8015
      });
      drawText(g, '#048', px + 93, gy - 35, 6.2, { font: 'condensed', color: pencil ? '#D13B38' : ink });

    } else if (winnerId === 'robber') {
      // THE BURGLAR: Tiptoeing off-panel hauling a gigantic overflowing $ sack leaving a dollar-bill trail!
      const step = Math.sin(tick * 0.22);
      const bx = px + 126 + Math.sin(tick * 0.04) * 14;
      const fig = drawVictoryStickBase(g, bx, gy, {
        lean: 12, height: 46,
        strideL: 10 + step * 5,
        strideR: 10 - step * 5,
        armL: [bx - 4, gy - 44],
        armR: [bx + 24, gy - 36],
        seed: 8100
      });
      // Knit beanie + black bandit eye mask!
      if (pencil) drawBuntTint(g, fig.headX - 9, fig.headY - 12, 18, 9, pal.primary, 8101, 0.72);
      drawInkPath(g, [[fig.headX - 8, fig.headY - 4], [fig.headX - 5, fig.headY - 12], [fig.headX + 5, fig.headY - 12], [fig.headX + 8, fig.headY - 4]], {
        fill: pencil ? null : ink, stroke: ink, width: 1.5, close: true, seed: 8102
      });
      drawInkPath(g, [[fig.headX - 7, fig.headY - 2], [fig.headX + 8, fig.headY - 2], [fig.headX + 8, fig.headY + 2], [fig.headX - 7, fig.headY + 2]], {
        fill: ink, stroke: null, close: true, seed: 8103
      });
      drawInkOval(g, fig.headX + 3, fig.headY, 1.3, 1.1, { fill: white, stroke: null, seed: 8104 });
      // Absurdly gigantic overflowing $ burlap sack slung over his back!
      const sackX = bx - 22, sackY = gy - 48 + Math.abs(step) * 3;
      if (pencil) drawBuntTint(g, sackX - 24, sackY - 22, 48, 44, '#C4A573', 8105, 0.78);
      drawInkOval(g, sackX, sackY, 24, 21, { fill: pencil ? null : white, stroke: ink, width: 2.0, seed: 8106 });
      drawText(g, '$', sackX, sackY + 1, 18, { font: 'western', color: pencil ? '#68A66D' : ink });
      // Floating trail of dollar bills fluttering behind him!
      for (let d = 0; d < 5; d++) {
        const dx = px + 24 + d * 20;
        const dy = gy - 8 - Math.abs(Math.sin(tick * 0.1 + d * 1.1)) * 16;
        drawInkPath(g, [[dx - 6, dy - 3.5], [dx + 6, dy - 3.5], [dx + 6, dy + 3.5], [dx - 6, dy + 3.5]], {
          fill: pencil ? '#A6D6AA' : white, stroke: ink, width: 1.1, close: true, seed: 8110 + d
        });
        drawText(g, '$', dx, dy + 0.3, 4.8, { font: 'condensed', color: ink, plainFont: true });
      }
      drawText(g, 'HEIST COMPLETE!', px + 148, py + 20, 7.2, { font: 'western', color: pencil ? '#68A66D' : ink });

    } else if (winnerId === 'neo' || winnerId === 'bolt' || winnerId === 'kuro' || winnerId === 'roller' || winnerId === 'bubba' || winnerId === 'janitor' || winnerId === 'bride' || winnerId === 'ash' || winnerId === 'rocky' || winnerId === 'knight' || winnerId === 'news' || winnerId === 'caveman' || winnerId === 'swatter' || winnerId === 'ronin' || winnerId === 'axeman' || winnerId === 'monkey' || winnerId === 'ninja' || winnerId === 'paladin' || winnerId === 'priest' || winnerId === 'shaolin' || winnerId === 'kaze' || winnerId === 'batter' || winnerId === 'buster' || winnerId === 'aegis' || winnerId === 'lancer' || winnerId === 'noir' || winnerId === 'sniper' || winnerId === 'kingpin' || winnerId === 'whip' || winnerId === 'breacher' || winnerId === 'demoman' || winnerId === 'recon' || winnerId === 'elektra' || winnerId === 'samus' || winnerId === 'yogamom') {
      // Custom illustrated Victory Gag Panels for all 15 extended fighters!
      const fig = drawVictoryStickBase(g, cx - 20, gy, {
        armL: [cx - 38, gy - 50],
        armR: [cx + 4, gy - 58],
        seed: 8140
      });
      if (winnerId === 'neo') {
        drawInkOval(g, fig.headX, fig.headY, 10, 10, { fill: white, stroke: ink, width: 1.7, seed: 8141 });
        drawInkOval(g, fig.headX + 2, fig.headY, 6.2, 5.2, { fill: ink, stroke: ink, width: 1.0, seed: 8142 });
        drawText(g, '^ ^', fig.headX + 2, fig.headY + 0.5, 4.8, { font: 'condensed', color: white, plainFont: true });
        // Rolling Roomba vacuum buddy at feet!
        const rx = cx + 32 + Math.sin(tick * 0.08) * 14;
        drawInkOval(g, rx, gy - 5, 13, 5, { fill: pencil ? '#48A2D6' : white, stroke: ink, width: 1.5, seed: 8143 });
        drawText(g, 'SERVO CLEAN!', px + 148, py + 22, 6.8, { font: 'western', color: pencil ? '#48A2D6' : ink });
      } else if (winnerId === 'bolt') {
        drawInkPath(g, [[fig.headX - 10, fig.headY - 8], [fig.headX + 10, fig.headY - 8], [fig.headX + 11, fig.headY + 6], [fig.headX - 11, fig.headY + 6]], { fill: ink, stroke: ink, width: 1.4, close: true, seed: 8144 });
        // Flipping quarter coin overhead!
        const cy = gy - 76 - Math.abs(Math.sin(tick * 0.14)) * 14;
        drawInkOval(g, cx + 10, cy, 5.5, 5.5, { fill: pencil ? '#C8D0D8' : white, stroke: ink, width: 1.5, seed: 8145 });
        drawText(g, 'CALL IT.', px + 150, py + 24, 8.2, { font: 'western', color: ink });
      } else if (winnerId === 'kuro') {
        drawInkPath(g, [[fig.headX - 9, fig.headY - 4], [fig.headX + 9, fig.headY - 4]], { stroke: pencil ? '#C64038' : ink, width: 2.6, seed: 8146 });
        drawInkPath(g, [[cx - 26, gy - 32], [cx - 14, gy - 32]], { stroke: ink, width: 2.8, seed: 8147 });
        drawText(g, 'OSU! PURE FORM', px + 146, py + 24, 6.8, { font: 'western', color: pencil ? '#C64038' : ink });
      } else if (winnerId === 'roller') {
        drawInkPath(g, [[cx + 18, gy - 68], [cx + 70, gy - 68], [cx + 70, gy - 26], [cx + 18, gy - 26]], { fill: pencil ? '#DFB24C' : white, stroke: ink, width: 1.8, close: true, seed: 8148 });
        drawText(g, '777', cx + 44, gy - 47, 15.0, { font: 'western', color: pencil ? '#C64038' : ink });
        drawText(g, 'JACKPOT!!', px + 150, py + 20, 7.6, { font: 'western', color: pencil ? '#C64038' : ink });
      } else if (winnerId === 'bubba') {
        drawInkPath(g, [[fig.headX - 9, fig.headY - 4], [fig.headX + 13, fig.headY - 4], [fig.headX + 9, fig.headY - 12], [fig.headX - 8, fig.headY - 12]], { fill: pencil ? '#C64038' : white, stroke: ink, width: 1.5, close: true, seed: 8149 });
        drawInkPath(g, [[cx + 6, gy - 58], [cx + 26, gy - 20]], { stroke: ink, width: 2.2, seed: 8150 });
        drawInkPath(g, [[cx + 20, gy - 22], [cx + 36, gy - 22], [cx + 34, gy - 4], [cx + 22, gy - 4]], { fill: pencil ? '#8A96A2' : white, stroke: ink, width: 1.6, close: true, seed: 8151 });
        drawText(g, 'SHOVEL WIN!', px + 146, py + 22, 6.8, { font: 'western', color: pencil ? '#C64038' : ink });
      } else if (winnerId === 'janitor') {
        drawInkOval(g, fig.headX, fig.headY, 13, 13, { fill: null, stroke: ink, width: 1.7, seed: 8151 });
        const fl = 12 + Math.sin(tick * 0.4) * 3;
        drawInkPath(g, [[cx - 32, gy - 32], [cx - 24, gy - 32], [cx - 28, gy - 32 + fl]], { fill: pencil ? '#E07B32' : white, stroke: ink, width: 1.4, close: true, seed: 8152 });
        drawText(g, 'APOLLO FLIGHT!', px + 146, py + 22, 6.6, { font: 'western', color: pencil ? '#56B8A2' : ink });
      } else if (winnerId === 'bride') {
        drawInkPath(g, [[cx + 2, gy - 58], [cx + 56, gy - 84]], { stroke: ink, width: 2.2, seed: 8156 });
        drawText(g, 'CROSSED OFF.', px + 148, py + 24, 7.2, { font: 'western', color: pencil ? '#D6A428' : ink });
      } else if (winnerId === 'ash') {
        drawInkPath(g, [[cx + 2, gy - 62], [cx + 36, gy - 62], [cx + 36, gy - 50], [cx + 2, gy - 50]], { fill: pencil ? '#C64038' : white, stroke: ink, width: 1.7, close: true, seed: 8157 });
        drawText(g, 'GROOVY!', px + 150, py + 24, 8.6, { font: 'western', color: pencil ? '#C64038' : ink });
      } else if (winnerId === 'knight') {
        drawInkPath(g, [[fig.headX - 10, fig.headY - 12], [fig.headX + 10, fig.headY - 12], [fig.headX + 12, fig.headY + 10], [fig.headX - 12, fig.headY + 10]], { fill: pencil ? '#9AA6B2' : white, stroke: ink, width: 1.8, close: true, seed: 8160 });
        drawInkPath(g, [[fig.headX - 4, fig.headY - 2], [fig.headX + 9, fig.headY - 2], [fig.headX + 9, fig.headY + 2], [fig.headX - 4, fig.headY + 2]], { fill: ink, stroke: ink, width: 1.0, close: true, seed: 8161 });
        drawInkOval(g, cx + 24, gy - 44, 7, 7, { fill: ink, stroke: ink, width: 1.5, seed: 8162 });
        drawText(g, 'CLANG!!', px + 150, py + 24, 8.4, { font: 'western', color: pencil ? '#6A7A8C' : ink });
      } else if (winnerId === 'news') {
        drawInkPath(g, [[cx + 12, gy - 72], [cx + 68, gy - 72], [cx + 68, gy - 32], [cx + 12, gy - 32]], { fill: pencil ? '#EFE4C8' : white, stroke: ink, width: 1.7, close: true, seed: 8163 });
        drawText(g, 'EXTRA!', cx + 40, gy - 58, 9.2, { font: 'western', color: ink });
        drawText(g, 'FRONT PAGE KO!', px + 146, py + 22, 6.6, { font: 'western', color: ink });
      } else if (winnerId === 'caveman') {
        drawInkPath(g, [[cx + 18, gy - 52], [cx + 52, gy - 58], [cx + 66, gy - 32], [cx + 54, gy - 4], [cx + 14, gy - 6]], { fill: pencil ? '#9C8E7A' : white, stroke: ink, width: 1.9, close: true, seed: 8164 });
        drawText(g, 'UGG SMASH!', px + 148, py + 24, 7.6, { font: 'western', color: pencil ? '#B8743E' : ink });
      } else if (winnerId === 'swatter') {
        // SWATTER GRAN: Round granny bun + oversized spectacles + huge perforated Fliegenklatsche with splat star!
        drawInkOval(g, fig.headX - 4, fig.headY - 12, 5.5, 4.5, { fill: pencil ? '#CFD2D6' : white, stroke: ink, width: 1.5, seed: 8165 });
        drawInkOval(g, fig.headX + 1, fig.headY, 3.6, 3.6, { fill: white, stroke: ink, width: 1.3, seed: 8166 });
        drawInkOval(g, fig.headX + 7, fig.headY, 3.6, 3.6, { fill: white, stroke: ink, width: 1.3, seed: 8167 });
        drawInkPath(g, [[cx + 4, gy - 58], [cx + 34, gy - 70]], { stroke: ink, width: 2.0, seed: 8168 });
        drawInkPath(g, [[cx + 30, gy - 84], [cx + 56, gy - 84], [cx + 56, gy - 56], [cx + 30, gy - 56]], { fill: pencil ? '#E06B58' : white, stroke: ink, width: 1.7, close: true, seed: 8169 });
        drawText(g, 'THWACK!!', px + 148, py + 24, 8.2, { font: 'western', color: pencil ? '#E06B58' : ink });
      } else if (winnerId === 'ronin') {
        // KENSEI: Dignified samurai topknot + long shimmering katana poised diagonally + drifting sakura!
        drawInkOval(g, fig.headX - 3, fig.headY - 13, 4.5, 3.5, { fill: ink, stroke: ink, width: 1.2, seed: 8170 });
        drawInkPath(g, [[cx - 2, gy - 52], [cx + 68, gy - 84]], { stroke: ink, width: 2.2, seed: 8171 });
        drawInkPath(g, [[cx + 4, gy - 58], [cx + 10, gy - 46]], { stroke: pencil ? '#CFA144' : ink, width: 2.4, seed: 8172 });
        drawText(g, 'PERFECT TSUKI.', px + 146, py + 24, 6.8, { font: 'western', color: pencil ? '#3D5673' : ink });
      } else if (winnerId === 'axeman') {
        // TINY AXE: Comically colossal twin-bitted iron great-axe planted towering over tiny proud fighter!
        drawInkPath(g, [[cx + 24, gy - 90], [cx + 24, gy - 2]], { stroke: pencil ? '#9A6B44' : ink, width: 3.0, seed: 8173 });
        drawInkPath(g, [[cx + 2, gy - 86], [cx + 24, gy - 72], [cx + 46, gy - 86], [cx + 50, gy - 52], [cx + 24, gy - 62], [cx - 2, gy - 52]], { fill: pencil ? '#8694A2' : white, stroke: ink, width: 1.9, close: true, seed: 8174 });
        drawText(g, 'TIMBERRRR!!', px + 148, py + 24, 7.8, { font: 'western', color: pencil ? '#B8543C' : ink });
      } else if (winnerId === 'monkey') {
        // BONGO: Big cupped monkey ears + curling tail + trophy golden banana held skyward!
        drawInkOval(g, fig.headX - 11, fig.headY, 3.8, 4.4, { fill: pencil ? '#8C5B34' : white, stroke: ink, width: 1.4, seed: 8175 });
        drawInkOval(g, fig.headX + 11, fig.headY, 3.8, 4.4, { fill: pencil ? '#8C5B34' : white, stroke: ink, width: 1.4, seed: 8176 });
        drawInkPath(g, [[cx + 4, gy - 60], [cx + 18, gy - 82], [cx + 32, gy - 76], [cx + 18, gy - 66]], { fill: pencil ? '#E4C244' : white, stroke: ink, width: 1.8, close: true, seed: 8177 });
        drawText(g, 'BANANA KING!', px + 146, py + 24, 7.2, { font: 'western', color: pencil ? '#D6A428' : ink });
      } else if (winnerId === 'ninja') {
        // KAGE: Masked ninja cowl + twin gleaming crossed ninja blades forming an 'X'!
        drawInkOval(g, fig.headX, fig.headY, 9.5, 9.5, { fill: ink, stroke: ink, width: 1.4, seed: 8178 });
        drawInkPath(g, [[fig.headX - 4, fig.headY - 2], [fig.headX + 8, fig.headY - 2], [fig.headX + 8, fig.headY + 2], [fig.headX - 4, fig.headY + 2]], { fill: white, stroke: ink, width: 0.9, close: true, seed: 8179 });
        drawInkPath(g, [[cx + 6, gy - 74], [cx + 42, gy - 38]], { stroke: ink, width: 2.4, seed: 8180 });
        drawInkPath(g, [[cx + 42, gy - 74], [cx + 6, gy - 38]], { stroke: ink, width: 2.4, seed: 8181 });
        drawText(g, 'SILENT X-CUT.', px + 146, py + 24, 7.0, { font: 'western', color: pencil ? '#C63A34' : ink });
      } else if (winnerId === 'paladin') {
        // SIR VALIANT: Tall gleaming 68px European Greatsword planted monumentally into the citadel stone!
        drawInkPath(g, [[cx + 26, gy - 96], [cx + 26, gy - 2]], { stroke: ink, width: 3.2, seed: 8182 });
        drawInkPath(g, [[cx + 12, gy - 76], [cx + 40, gy - 76]], { stroke: pencil ? '#D6B254' : ink, width: 3.4, seed: 8183 });
        drawText(g, 'UNBROKEN VOW!', px + 144, py + 24, 6.8, { font: 'western', color: pencil ? '#33588A' : ink });
      } else if (winnerId === 'priest') {
        // FATHER INK: Glowing Golden Cross held high + radiant halo floating over his tonsure!
        drawInkOval(g, fig.headX, fig.headY - 14, 11, 3.2, { fill: null, stroke: pencil ? '#D8AE42' : ink, width: 1.8, seed: 8184 });
        drawInkPath(g, [[cx + 28, gy - 84], [cx + 28, gy - 32]], { stroke: pencil ? '#D8AE42' : ink, width: 3.2, seed: 8185 });
        drawInkPath(g, [[cx + 16, gy - 68], [cx + 40, gy - 68]], { stroke: pencil ? '#D8AE42' : ink, width: 3.2, seed: 8186 });
        drawText(g, 'WALK ON AIR!', px + 146, py + 24, 7.0, { font: 'western', color: pencil ? '#D8AE42' : ink });
      } else if (winnerId === 'shaolin') {
        // MASTER BO: Tall hardwood Bo-staff stamped upright into temple stone!
        drawInkPath(g, [[cx + 26, gy - 98], [cx + 26, gy - 2]], { stroke: pencil ? '#9C6B3C' : ink, width: 3.0, seed: 8187 });
        drawInkPath(g, [[cx + 14, gy - 88], [cx + 38, gy - 76]], { stroke: ink, width: 1.3, seed: 8188 });
        drawText(g, 'PERFECT FORM.', px + 144, py + 24, 6.8, { font: 'western', color: pencil ? '#D07A30' : ink });
      } else if (winnerId === 'kaze') {
        // KAZE: Straw ronin kasa hat + twin razor kunais intersecting in a wind-gale X!
        drawInkPath(g, [[fig.headX - 18, fig.headY - 4], [fig.headX, fig.headY - 15], [fig.headX + 18, fig.headY - 4]], { fill: pencil ? '#D6B87A' : white, stroke: ink, width: 1.6, close: true, seed: 8189 });
        drawInkPath(g, [[cx + 8, gy - 70], [cx + 42, gy - 40]], { stroke: ink, width: 2.2, seed: 8190 });
        drawInkPath(g, [[cx + 42, gy - 70], [cx + 8, gy - 40]], { stroke: ink, width: 2.2, seed: 8191 });
        drawText(g, 'GALE PRECISION.', px + 144, py + 24, 6.8, { font: 'western', color: pencil ? '#4A7C7E' : ink });
      } else if (winnerId === 'batter') {
        drawInkPath(g, [[cx + 4, gy - 58], [cx + 46, gy - 90]], { stroke: pencil ? '#C28A48' : ink, width: 3.4, seed: 8192 });
        drawInkOval(g, cx + 52, gy - 84, 5.5, 5.5, { fill: white, stroke: ink, width: 1.5, seed: 8193 });
        drawText(g, 'HOME RUN!!', px + 146, py + 24, 8.2, { font: 'western', color: pencil ? '#C64038' : ink });
      } else if (winnerId === 'buster') {
        drawInkPath(g, [[cx + 12, gy - 96], [cx + 34, gy - 96], [cx + 34, gy - 26], [cx + 12, gy - 26]], { fill: pencil ? '#788898' : white, stroke: ink, width: 2.0, close: true, seed: 8194 });
        drawInkOval(g, cx + 23, gy - 42, 3.2, 3.2, { fill: pencil ? '#2A93D5' : ink, stroke: ink, width: 1.1, seed: 8195 });
        drawText(g, 'LIMIT BREAK!', px + 144, py + 24, 7.2, { font: 'western', color: pencil ? '#2A93D5' : ink });
      } else if (winnerId === 'aegis') {
        drawInkPath(g, [[cx + 12, gy - 66], [cx + 38, gy - 66], [cx + 38, gy - 36], [cx + 25, gy - 22], [cx + 12, gy - 36]], { fill: pencil ? '#33588A' : white, stroke: ink, width: 1.9, close: true, seed: 8196 });
        drawText(g, 'UNBROKEN SHIELD!', px + 142, py + 24, 6.6, { font: 'western', color: pencil ? '#33588A' : ink });
      } else if (winnerId === 'lancer') {
        drawInkPath(g, [[cx + 2, gy - 56], [cx + 68, gy - 82]], { stroke: ink, width: 2.8, seed: 8197 });
        drawInkPath(g, [[cx + 44, gy - 73], [cx + 58, gy - 62], [cx + 36, gy - 66]], { fill: pencil ? '#C4322B' : white, stroke: ink, width: 1.3, close: true, seed: 8198 });
        drawText(g, 'GRAND JOUST!', px + 144, py + 24, 7.2, { font: 'western', color: pencil ? '#C4322B' : ink });
      } else if (winnerId === 'noir') {
        drawInkPath(g, [[fig.headX - 15, fig.headY - 7], [fig.headX + 15, fig.headY - 7]], { stroke: ink, width: 2.8, seed: 8199 });
        drawInkPath(g, [[cx - 22, gy - 52], [cx - 18, gy - 34]], { stroke: '#C4322B', width: 3.0, seed: 8200 });
        drawText(g, 'SIN CITY KO.', px + 146, py + 24, 7.4, { font: 'western', color: '#C4322B' });
      } else if (winnerId === 'sniper') {
        drawInkPath(g, [[cx + 2, gy - 54], [cx + 64, gy - 54]], { stroke: ink, width: 2.2, seed: 8201 });
        drawInkOval(g, cx + 58, gy - 72, 10, 10, { fill: null, stroke: '#C4322B', width: 1.4, seed: 8202 });
        drawText(g, 'TARGET DOWN.', px + 144, py + 24, 7.0, { font: 'western', color: '#C4322B' });
      } else if (winnerId === 'kingpin') {
        drawInkPath(g, [[cx + 16, gy - 62], [cx + 16, gy - 4]], { stroke: ink, width: 3.0, seed: 8203 });
        drawInkOval(g, cx + 16, gy - 66, 5.2, 5.2, { fill: pencil ? '#9EE4F8' : white, stroke: ink, width: 1.5, seed: 8204 });
        drawText(g, 'MY CITY.', px + 148, py + 24, 8.2, { font: 'western', color: pencil ? '#6A3E8C' : ink });
      } else if (winnerId === 'whip') {
        drawInkPath(g, [[cx + 4, gy - 56], [cx + 26, gy - 70], [cx + 48, gy - 48], [cx + 64, gy - 64]], { stroke: ink, width: 2.0, seed: 8205 });
        drawText(g, 'CHAIN MASTER!', px + 144, py + 24, 7.0, { font: 'western', color: pencil ? '#5A6878' : ink });
      } else if (winnerId === 'breacher') {
        drawInkPath(g, [[cx + 6, gy - 60], [cx + 46, gy - 60], [cx + 46, gy - 52], [cx + 6, gy - 52]], { fill: ink, stroke: ink, width: 1.6, close: true, seed: 8206 });
        drawText(g, 'ROOM CLEAR!', px + 146, py + 24, 7.4, { font: 'western', color: pencil ? '#4E6254' : ink });
      } else if (winnerId === 'demoman') {
        drawInkPath(g, [[cx + 14, gy - 46], [cx + 36, gy - 46], [cx + 36, gy - 32], [cx + 14, gy - 32]], { fill: pencil ? '#687650' : white, stroke: ink, width: 1.7, close: true, seed: 8207 });
        drawInkOval(g, cx + 25, gy - 39, 3.0, 3.0, { fill: '#C4322B', stroke: ink, width: 1.0, seed: 8208 });
        drawText(g, 'BOOM!!', px + 150, py + 24, 8.6, { font: 'western', color: pencil ? '#D6642A' : ink });
      } else if (winnerId === 'recon') {
        drawInkOval(g, fig.headX + 4, fig.headY - 2, 4.2, 3.2, { fill: pencil ? '#4AD66D' : ink, stroke: ink, width: 1.2, seed: 8209 });
        drawInkPath(g, [[cx + 22, gy - 72], [cx + 50, gy - 72]], { stroke: ink, width: 2.0, seed: 8210 });
        drawText(g, 'OP COMPLETE.', px + 144, py + 24, 7.0, { font: 'western', color: pencil ? '#3B9E56' : ink });
      } else if (winnerId === 'elektra') {
        drawInkPath(g, [[fig.headX - 10, fig.headY - 5], [fig.headX + 10, fig.headY - 5]], { stroke: '#C4322B', width: 2.8, seed: 8211 });
        drawInkPath(g, [[cx + 10, gy - 72], [cx + 36, gy - 42]], { stroke: '#C4322B', width: 2.2, seed: 8212 });
        drawInkPath(g, [[cx + 36, gy - 72], [cx + 10, gy - 42]], { stroke: '#C4322B', width: 2.2, seed: 8213 });
        drawText(g, 'CRIMSON SAI.', px + 144, py + 24, 7.2, { font: 'western', color: '#C4322B' });
      } else if (winnerId === 'samus') {
        drawInkOval(g, cx + 22, gy - 56, 12, 12, { fill: pencil ? '#2A93D5' : white, stroke: ink, width: 1.8, seed: 8214 });
        drawInkOval(g, cx + 22, gy - 56, 5.5, 5.5, { fill: white, stroke: ink, width: 1.1, seed: 8215 });
        drawText(g, 'MISSION CLEAR!', px + 142, py + 24, 6.8, { font: 'western', color: pencil ? '#E07A28' : ink });
      } else if (winnerId === 'yogamom') {
        drawInkOval(g, cx + 26, gy - 58, 15, 15, { fill: null, stroke: pencil ? '#D8AE42' : ink, width: 1.8, seed: 8216 });
        drawInkOval(g, cx + 26, gy - 58, 7.5, 7.5, { fill: null, stroke: pencil ? '#4AA8D6' : ink, width: 1.4, seed: 8217 });
        drawText(g, 'SALUTE THE SUN!', px + 140, py + 24, 6.4, { font: 'western', color: pencil ? '#3B96C8' : ink });
      } else {
        // THE UNDERDOG (rocky): Raising BOTH oversized puffy boxing gloves skyward!
        drawInkOval(g, cx - 38, gy - 52, 8, 7, { fill: pencil ? '#C64038' : white, stroke: ink, width: 1.7, seed: 8158 });
        drawInkOval(g, cx + 6, gy - 60, 8, 7, { fill: pencil ? '#C64038' : white, stroke: ink, width: 1.7, seed: 8159 });
        drawText(g, 'STILL STANDING!', px + 146, py + 22, 6.8, { font: 'western', color: pencil ? '#C64038' : ink });
      }

    } else {
      // Boss fallback (balrog / vega / sagat / bison): Champion stick pose holding championship belt!
      const fig = drawVictoryStickBase(g, cx, gy, {
        armL: [cx - 20, gy - 60],
        armR: [cx + 20, gy - 60],
        seed: 8200
      });
      drawInkPath(g, [[cx - 22, gy - 64], [cx + 22, gy - 64], [cx + 22, gy - 54], [cx - 22, gy - 54]], {
        fill: pencil ? '#CFA144' : white, stroke: ink, width: 1.6, close: true, seed: 8201
      });
      drawText(g, 'CHAMP', cx, gy - 59, 5.8, { font: 'western', color: ink });
      drawInkOval(g, fig.headX + 2, fig.headY, 1.3, 1.3, { fill: ink, stroke: null, seed: 8202 });
    }

    g.restore();

    // Comic caption banner at bottom of gag panel
    const lines = getQuoteLines(winnerId);
    const cap = lines[0] || (getFighterName(winnerId) + ' TAKES THE CIRCUIT!');
    drawInkPath(g, [[px + 2, py + ph - 17], [px + pw - 2, py + ph - 17], [px + pw - 2, py + ph - 2], [px + 2, py + ph - 2]], {
      fill: paper, stroke: ink, width: 1.1, close: true, seed: 8300
    });
    drawText(g, cap.length > 44 ? cap.slice(0, 43).trimEnd() + '.' : cap, px + pw * 0.5, py + ph - 9.2, 5.1, {
      font: 'condensed', color: ink, plainFont: true
    });
  }

  function getEndScreenButtons(game, phase) {
    const ph = phase || (game && game.phase) || 'victory';
    const isContinue = ph === 'continue';
    const mode = getGameMode(game);
    if (mode === 'levels') {
      const lr = game && game.levelRun;
      const isWin = !isContinue && lr && lr.completed;
      const hasNext = isWin && lr.levelIndex + 1 < ((root.WWInkLevels && root.WWInkLevels.LEVELS && root.WWInkLevels.LEVELS.length) || 8);
      return [
        { id: isWin ? (hasNext ? 'nextLevel' : 'retryLevel') : 'retryLevel', label: isWin ? (hasNext ? 'NEXT LVL' : 'REPLAY') : 'RETRY', x: 10,  y: 190, w: 96, h: 24 },
        { id: 'levels',   label: 'LEVELS',   x: 112, y: 190, w: 82, h: 24 },
        { id: 'fighters', label: 'FIGHTERS', x: 200, y: 190, w: 82, h: 24 },
        { id: 'title',    label: 'TITLE',    x: 288, y: 190, w: 86, h: 24 }
      ];
    }
    const run = game && game.circuitRun;
    const isNextCircuit = !isContinue && mode === 'circuit' && run && !run.completed && game && game.winner === 0;
    const primaryLabel = isContinue ? 'CONTINUE' : (isNextCircuit ? 'NEXT BOUT' : 'REMATCH');
    const primaryAction = isContinue ? 'continue' : (isNextCircuit ? 'nextBout' : 'rematch');
    return [
      { id: primaryAction, label: primaryLabel, x: 10,  y: 190, w: 96, h: 24 },
      { id: 'fighters',    label: 'FIGHTERS',   x: 112, y: 190, w: 82, h: 24 },
      { id: 'stages',      label: 'STAGES',     x: 200, y: 190, w: 82, h: 24 },
      { id: 'title',       label: 'TITLE',      x: 288, y: 190, w: 86, h: 24 }
    ];
  }

  function drawEndScreen(game, g, view, matchStats) {
    const resolved = resolveDrawArgs(game, g, view, matchStats);
    const ctx = resolved.ctx, vw = resolved.view;
    const extraStats = resolved.extra;
    if (!ctx) return;
    const phase = (game && (game.phase === 'paused' ? game.oldPhase : game.phase)) || 'victory';
    const winIdx = game && game.winner >= 0 ? game.winner : 0;
    const winnerId = (game && game.f && game.f[winIdx] && game.f[winIdx].id) || (game && game.hero) || 'ryu';
    const tick = (vw && vw.animTick) || (game && game.tick) || 0;
    const pencil = isPencil();
    const pal = getCharPalette(winnerId);
    const ms = extraStats || (game && game.matchStats) || {};

    const ringOuts = Array.isArray(ms.ringOuts) ? (ms.ringOuts[winIdx] || 0) : num(ms.ringOuts, 0);
    const maxCombo = Array.isArray(ms.maxCombo) ? (ms.maxCombo[winIdx] || 0) : num(ms.maxCombo, 0);
    const parries = Array.isArray(ms.parries) ? (ms.parries[winIdx] || 0) : num(ms.parries, 0);
    const dmg = Array.isArray(ms.damageDealt) ? Math.round(ms.damageDealt[winIdx] || 0) : Math.round(num(ms.damageDealt, 0));

    const run = game && game.circuitRun;
    const circuitCleared = !!(run && run.completed) || phase === 'ending';
    let gradeInfo = null;
    if (circuitCleared && run && root.WWInkProgression && typeof root.WWInkProgression.computeGrade === 'function') {
      gradeInfo = root.WWInkProgression.computeGrade(run);
    } else if (circuitCleared) {
      gradeInfo = { grade: 'A', noContinue: true };
    }

    const buttons = getEndScreenButtons(game, phase);

    withScreen(ctx, vw, () => {
      fillBackgroundPaper(ctx, vw);
      drawMarginDoodlesSafe(ctx, 'ending', winnerId, 9000);

      // Double-ruled Newspaper Broadsheet Border
      drawInkPath(ctx, [[5, 4], [W - 5, 4], [W - 5, H - 4], [5, H - 4]], { stroke: INK_COL(), width: 1.8, close: true, seed: 9001 });
      drawInkPath(ctx, [[8, 7], [W - 8, 7], [W - 8, H - 7], [8, H - 7]], { stroke: INK_COL(), width: 0.75, close: true, seed: 9002 });

      // Top Masthead ("INK CIRCUIT GAZETTE — BOUT RESULT" or "LEVEL CLEARED / FAILED")
      const isLevelMode = getGameMode(game) === 'levels' && !!(game && game.levelRun);
      const lvlRun = isLevelMode ? game.levelRun : null;
      const lvlRes = isLevelMode ? (game.lastLevelResult || (root.WWInkLevels && root.WWInkLevels.computeLevelResult(lvlRun))) : null;
      drawInkPath(ctx, [[10, 9], [W - 10, 9], [W - 10, 25], [10, 25]], {
        fill: INK_COL(), stroke: INK_COL(), width: 1.0, close: true, seed: 9004
      });
      const mastheadText = isLevelMode
        ? (lvlRun.completed ? ('LEVEL ' + lvlRun.levelNum + ' CLEARED! — ' + lvlRun.title) : ('LEVEL ' + lvlRun.levelNum + ' FAILED — ' + lvlRun.title))
        : 'INK CIRCUIT GAZETTE — BOUT RESULT';
      drawText(ctx, mastheadText, 192, 17.5, 9.2, { font: 'western', color: PAPER_COL() });
      if (pencil) {
        drawInkPath(ctx, [[20, 27], [W - 20, 27]], { stroke: pal.primary || '#DFB24C', width: 2.2, seed: 9005 });
      }
      // Sub-masthead winner headline
      const winHeadline = isLevelMode
        ? (lvlRun.completed ? (getFighterName(game.hero) + ' CONQUERED ALL ' + lvlRun.totalWaves + ' WAVES!') : ('DEFEATED ON WAVE ' + ((lvlRun.waveIndex || 0) + 1) + ' / ' + lvlRun.totalWaves))
        : (phase === 'continue' ? (getFighterName(winnerId) + ' WINS · CONTINUE?') : (getFighterName(winnerId) + ' WINS!'));
      drawText(ctx, winHeadline, 12, 32.5, 7.6, { font: 'western', align: 'left', color: INK_COL() });
      drawText(ctx, 'SCORE ' + String((game && game.score) || 0).padStart(6, '0'), W - 12, 32.5, 6.4, {
        font: 'condensed', align: 'right', color: GRAY_DARK
      });

      // Left/Center Illustrated Comedy Gag Panel (x=10..236, y=38..184)
      const gx = 10, gy = 38, gw = 226, gh = 146;
      drawInkPath(ctx, [[gx + 3, gy + 3], [gx + gw + 3, gy + 3], [gx + gw + 3, gy + gh + 3], [gx + 3, gy + gh + 3]], {
        fill: INK_COL(), stroke: null, close: true, seed: 9010
      });
      drawInkPath(ctx, [[gx, gy], [gx + gw, gy], [gx + gw, gy + gh], [gx, gy + gh]], {
        fill: WHITE_COL(), stroke: INK_COL(), width: 1.9, close: true, seed: 9011
      });
      drawVictoryGag(ctx, winnerId, gx, gy, gw, gh, tick);

      // Right Column: Match Stats Ledger Box (x=242..374, y=38..126)
      const sx = 242, sy = 38, sw = 132, sh = 88;
      drawInkPath(ctx, [[sx + 2.5, sy + 2.5], [sx + sw + 2.5, sy + 2.5], [sx + sw + 2.5, sy + sh + 2.5], [sx + 2.5, sy + sh + 2.5]], {
        fill: INK_COL(), stroke: null, close: true, seed: 9020
      });
      drawInkPath(ctx, [[sx, sy], [sx + sw, sy], [sx + sw, sy + sh], [sx, sy + sh]], {
        fill: PAPER_COL(), stroke: INK_COL(), width: 1.5, close: true, seed: 9021
      });
      drawInkPath(ctx, [[sx, sy], [sx + sw, sy], [sx + sw, sy + 14], [sx, sy + 14]], {
        fill: INK_COL(), stroke: null, close: true, seed: 9022
      });
      drawText(ctx, 'MATCH STATS', sx + sw * 0.5, sy + 7.5, 6.4, { font: 'western', color: PAPER_COL() });

      const statRows = [
        ['RING-OUTS', String(ringOuts)],
        ['MAX COMBO', maxCombo + ' HIT'],
        ['PARRIES',   String(parries)],
        ['DAMAGE',    String(dmg)]
      ];
      for (let i = 0; i < statRows.length; i++) {
        const ry = sy + 24 + i * 16;
        if (i > 0) drawInkPath(ctx, [[sx + 6, ry - 8], [sx + sw - 6, ry - 8]], { stroke: GRAY_LIGHT, width: 0.8, seed: 9030 + i });
        drawText(ctx, statRows[i][0], sx + 8, ry, 5.8, { font: 'condensed', align: 'left', color: GRAY_DARK });
        drawText(ctx, statRows[i][1], sx + sw - 8, ry, 7.2, { font: 'western', align: 'right', color: INK_COL() });
      }

      // Lower-Right Panel (y=131..184): Circuit Grade Stamp OR Continue Countdown OR Series Info
      const bx = 242, by = 131, bw = 132, bh = 53;
      drawInkPath(ctx, [[bx + 2.5, by + 2.5], [bx + bw + 2.5, by + 2.5], [bx + bw + 2.5, by + bh + 2.5], [bx + 2.5, by + bh + 2.5]], {
        fill: INK_COL(), stroke: null, close: true, seed: 9040
      });
      drawInkPath(ctx, [[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]], {
        fill: WHITE_COL(), stroke: INK_COL(), width: 1.5, close: true, seed: 9041
      });

      if (isLevelMode && lvlRun) {
        const stampCol = pencil ? '#C9443A' : INK_COL();
        const stars = (lvlRes && lvlRes.stars) || 0;
        drawText(ctx, lvlRun.completed ? 'LEVEL RESULT' : 'OUT OF LIVES', bx + 8, by + 12, 5.6, { font: 'condensed', align: 'left', color: GRAY_DARK });
        drawText(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), bx + 8, by + 26, 9.0, { font: 'western', align: 'left', color: stars > 0 ? (pencil ? '#C88D22' : INK_COL()) : GRAY_MID });
        drawText(ctx, (lvlRun.livesLeft || 0) + '/' + (lvlRun.maxLives || 5) + ' LIVES · ' + String(lvlRun.difficulty || 'normal').toUpperCase(), bx + 8, by + 42, 5.2, {
          font: 'condensed', align: 'left', color: INK_COL(), plainFont: true
        });
        if (lvlRun.completed && lvlRes) {
          ctx.save();
          ctx.translate(bx + bw - 25, by + bh * 0.52);
          ctx.rotate(-0.14);
          drawInkPath(ctx, [[-16, -16], [16, -16], [16, 16], [-16, 16]], {
            fill: PAPER_COL(), stroke: stampCol, width: 2.1, close: true, seed: 9045
          });
          drawText(ctx, lvlRes.grade || 'A', 0, 1, 19, { font: 'western', color: stampCol });
          ctx.restore();
        }
      } else if (gradeInfo) {
        // Bold Tilted Rubber Circuit Grade Stamp (S / A / B / C)!
        const stampCol = pencil ? '#C9443A' : INK_COL();
        drawText(ctx, 'CIRCUIT GRADE', bx + 8, by + 13, 5.6, { font: 'condensed', align: 'left', color: GRAY_DARK });
        drawText(ctx, gradeInfo.noContinue ? 'NO CONTINUE!' : 'CIRCUIT CLEAR!', bx + 8, by + 26, 5.6, {
          font: 'condensed', align: 'left', color: stampCol
        });
        drawText(ctx, String((run && run.difficulty) || getDifficulty(game)).toUpperCase(), bx + 8, by + 40, 5.6, {
          font: 'condensed', align: 'left', color: INK_COL()
        });
        ctx.save();
        ctx.translate(bx + bw - 26, by + bh * 0.52);
        ctx.rotate(-0.14);
        drawInkPath(ctx, [[-17, -17], [17, -17], [17, 17], [-17, 17]], {
          fill: PAPER_COL(), stroke: stampCol, width: 2.2, close: true, seed: 9045
        });
        drawText(ctx, gradeInfo.grade || 'A', 0, 1, 20, { font: 'western', color: stampCol });
        ctx.restore();
      } else if (phase === 'continue') {
        const age = game ? (game.phase === 'paused' ? game.oldAge : game.age) : 0;
        const secs = Math.max(0, 9 - Math.floor(num(age, 0) / 60));
        drawText(ctx, 'CONTINUE?', bx + bw * 0.5, by + 15, 8.2, { font: 'western', color: INK_COL() });
        drawText(ctx, String(secs), bx + bw * 0.5, by + 37, 18, { font: 'western', color: pencil ? '#C9443A' : INK_COL() });
      } else {
        const wins = (game && Array.isArray(game.wins)) ? game.wins : [0, 0];
        drawText(ctx, getGameMode(game).toUpperCase() + ' MODE', bx + bw * 0.5, by + 15, 6.8, { font: 'western', color: INK_COL() });
        drawText(ctx, 'ROUNDS  ' + wins[0] + ' - ' + wins[1], bx + bw * 0.5, by + 31, 6.4, { font: 'condensed', color: GRAY_DARK });
        drawText(ctx, getDistrictName((game && game.stageId) || (game && game.opponent) || 'ryu'), bx + bw * 0.5, by + 43, 5.4, {
          font: 'condensed', color: INK_COL(), plainFont: true
        });
      }

      // Bottom 4 Clickable Action Buttons (REMATCH/NEXT BOUT | FIGHTERS | STAGES | TITLE)
      for (let i = 0; i < buttons.length; i++) {
        const b = buttons[i];
        const isFocus = i === uiState.endFocus;
        drawButton(ctx, b, b.label, {
          active: i === 0 || isFocus,
          focused: isFocus,
          font: 'western',
          fontSize: 7.6,
          shadow: 2.2,
          accentHex: i === 0 ? pal.primary : '#CFCBC0',
          seed: 9060 + i * 5
        });
      }
    });
  }

  // ===========================================================================
  // 6. UNIFIED TAP & KEY ROUTERS + SETTINGS MODAL BRIDGE
  // ===========================================================================
  function setSettingsHandler(openFn, closeFn) {
    uiState.openSettingsFn = typeof openFn === 'function' ? openFn : null;
    uiState.closeSettingsFn = typeof closeFn === 'function' ? closeFn : null;
  }

  function openSettings() {
    if (uiState.openSettingsFn) {
      uiState.openSettingsFn();
      return true;
    }
    try {
      const dlg = typeof document !== 'undefined' && document.getElementById('settingsModal');
      if (dlg && typeof dlg.showModal === 'function' && !dlg.open) {
        dlg.showModal();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function closeSettings() {
    if (uiState.closeSettingsFn) {
      uiState.closeSettingsFn();
      return true;
    }
    try {
      const dlg = typeof document !== 'undefined' && document.getElementById('settingsModal');
      if (dlg && typeof dlg.close === 'function' && dlg.open) {
        dlg.close();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function toggleArtMode(game) {
    let next = 'bw';
    if (root.WWBuntstift && typeof root.WWBuntstift.toggleMode === 'function') {
      next = root.WWBuntstift.toggleMode();
    } else if (root.WWInkConfig && typeof root.WWInkConfig.get === 'function' && typeof root.WWInkConfig.set === 'function') {
      const cur = root.WWInkConfig.get('visuals.artMode') || 'bw';
      next = root.WWInkConfig.set('visuals.artMode', cur === 'pencil' ? 'bw' : 'pencil');
    }
    if (root.WWInkStages && typeof root.WWInkStages.invalidateCache === 'function') {
      root.WWInkStages.invalidateCache();
    }
    playUiSfx(game, 'sketch_flip');
    return next;
  }

  function enterModeFromTitle(game, modeId) {
    if (modeId === 'settings') {
      playUiSfx(game, 'select');
      return openSettings();
    }
    if (!game) return true;
    if (typeof game.setMode === 'function') {
      game.setMode(modeId);
    } else {
      game.mode = modeId;
      game.trainingMode = modeId === 'training';
      game.versusMode = modeId === 'versus';
    }
    if (typeof game.credits === 'number' && game.credits <= 0) {
      if (typeof game.key === 'function') {
        game.key('coin', true, 0);
        game.key('coin', false, 0);
      } else {
        game.credits = 1;
      }
    }
    if (typeof game.change === 'function') {
      game.demo = false;
      game.change('select');
    } else if (typeof game.key === 'function') {
      game.key('start', true, 0);
      game.key('start', false, 0);
    }
    playUiSfx(game, 'start');
    return true;
  }

  function confirmCharSelect(game) {
    if (!game) return true;
    const roster = getRosterList();
    const heroId = roster[game.selected || 0] || 'ryu';
    game.hero = heroId;
    const mode = getGameMode(game);
    if (game.selectP2 && typeof game.vsStart === 'function') {
      game.vsStart();
      playUiSfx(game, 'start');
      return true;
    }
    if (mode === 'levels') {
      if (typeof game.change === 'function') game.change('levelSelect');
      playUiSfx(game, 'select');
      return true;
    }
    if (mode === 'training' || mode === 'versus') {
      if (!game.opponent || game.opponent === heroId || !roster.includes(game.opponent)) {
        game.opponent = mode === 'training' ? (heroId === 'bored' ? 'ryu' : 'bored') : (heroId === 'nib' ? 'ryu' : 'nib');
      }
      const stages = getStages().slice(0, 3);
      if (!stages.some(s => s.id === game.stageId)) {
        game.stageId = (stages[0] && stages[0].id) || 'kyoto';
        uiState.stageFocusIdx = 0;
      }
      if (typeof game.change === 'function') game.change('stageSelect');
      playUiSfx(game, 'select');
      return true;
    }
    if (typeof game.startCircuitRun === 'function') game.startCircuitRun(heroId);
    else if (typeof game.launchCampaign === 'function') game.launchCampaign();
    playUiSfx(game, 'start');
    return true;
  }

  function confirmStageSelect(game) {
    const selected = syncStageFocusFromGame(game);
    if (!game || !selected) return true;
    const roster = getRosterList();
    const hero = game.hero || roster[game.selected || 0] || 'ryu';
    const opp = (game.opponent && game.opponent !== hero) ? game.opponent : (hero === 'nib' ? 'ryu' : 'nib');
    const mode = getGameMode(game);
    game.stageId = selected.id;
    game.stageMood = uiState.stageMood;
    // CRITICAL FIX: ALWAYS launch the match after recording stage selection (never stall on chooseStage alone!)
    if (typeof game.chooseStage === 'function') {
      game.chooseStage(selected.id);
    }
    if (mode === 'training' && typeof game.launchTraining === 'function') {
      game.launchTraining(hero, opp, selected.id, uiState.stageMood);
    } else if (mode === 'versus' && typeof game.launchVersus === 'function') {
      game.launchVersus(hero, opp, selected.id, !!game.versusMode, uiState.stageMood);
    } else if (typeof game.startCircuitRun === 'function') {
      game.startCircuitRun(hero);
    } else if (typeof game.launchCampaign === 'function') {
      game.launchCampaign();
    }
    playUiSfx(game, 'start');
    return true;
  }

  function startCircuitNode(game) {
    if (!game) return true;
    const run = game.circuitRun;
    const prog = root.WWInkProgression;
    if (run && prog && typeof prog.getPendingStampChoices === 'function' && prog.getPendingStampChoices(run).length > 0) {
      return true;
    }
    if (run && prog && typeof prog.getNode === 'function') {
      const cur = prog.getNode(run);
      if (cur && cur.isBranch && cur.selectedBranch == null) {
        if (typeof game.selectCircuitBranch === 'function') game.selectCircuitBranch(uiState.circuitFocus);
        else prog.chooseBranch(run, uiState.circuitFocus);
      }
    }
    if (typeof game.startCircuitBout === 'function') game.startCircuitBout();
    else if (typeof game.launchCircuitBout === 'function') game.launchCircuitBout();
    else if (typeof game.nextMatch === 'function') game.nextMatch();
    else if (typeof game.key === 'function') { game.key('start', true, 0); game.key('start', false, 0); }
    playUiSfx(game, 'start');
    return true;
  }

  function triggerEndAction(game, actionId) {
    if (!game) return true;
    playUiSfx(game, actionId === 'title' ? 'select' : 'start');
    if (actionId === 'retryLevel') {
      if (typeof game.retryLevel === 'function') game.retryLevel();
      return true;
    }
    if (actionId === 'nextLevel') {
      if (typeof game.nextLevel === 'function') game.nextLevel();
      return true;
    }
    if (actionId === 'levels') {
      if (typeof game.returnToLevelSelect === 'function') game.returnToLevelSelect();
      else if (typeof game.change === 'function') game.change('levelSelect');
      return true;
    }
    if (actionId === 'continue') {
      if (typeof game.credits === 'number' && game.credits <= 0 && typeof game.key === 'function') {
        game.key('coin', true, 0);
        game.key('coin', false, 0);
      }
      if (typeof game.key === 'function') {
        game.key('start', true, 0);
        game.key('start', false, 0);
      } else if (typeof game.nextMatch === 'function') {
        game.nextMatch();
      }
      return true;
    }
    if (actionId === 'nextBout') {
      if (typeof game.afterMatch === 'function') game.afterMatch();
      else if (typeof game.nextMatch === 'function') game.nextMatch();
      return true;
    }
    if (actionId === 'rematch') {
      if (typeof game.rematch === 'function') game.rematch();
      else if (typeof game.setupRound === 'function' && typeof game.change === 'function') {
        game.wins = [0, 0];
        game.round = 1;
        game.setupRound();
        game.change('intro');
      }
      return true;
    }
    if (actionId === 'fighters') {
      if (typeof game.returnToSelect === 'function') game.returnToSelect();
      else if (typeof game.change === 'function') game.change('select');
      return true;
    }
    if (actionId === 'stages') {
      if (typeof game.returnToStageSelect === 'function') game.returnToStageSelect();
      else if (typeof game.change === 'function') game.change('stageSelect');
      return true;
    }
    if (actionId === 'title') {
      if (typeof game.returnToTitle === 'function') game.returnToTitle();
      else if (typeof game.change === 'function') game.change('attract');
      return true;
    }
    return false;
  }

  function handleTap(game, x, y) {
    if (!game || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const phase = game.phase;

    if (phase === 'attract') {
      const btns = getAttractButtons();
      for (let i = 0; i < btns.length; i++) {
        if (hitRect(x, y, btns[i])) {
          uiState.attractFocus = i;
          return enterModeFromTitle(game, btns[i].id);
        }
      }
      return false;
    }

    if (phase === 'select') {
      const layout = getCharSelectLayout();
      if (hitRect(x, y, layout.backBtn)) {
        playUiSfx(game, 'select');
        if (typeof game.returnToTitle === 'function') game.returnToTitle();
        else if (typeof game.change === 'function') game.change('attract');
        return true;
      }
      if (hitRect(x, y, layout.artToggle)) {
        toggleArtMode(game);
        return true;
      }
      if (hitRect(x, y, layout.diffCycleBtn)) {
        const curDiff = getDifficulty(game);
        const nextDiff = DIFFICULTIES[(DIFFICULTIES.indexOf(curDiff) + 1) % DIFFICULTIES.length];
        if (root.WWInkConfig && typeof root.WWInkConfig.set === 'function') {
          root.WWInkConfig.set('gameplay.difficulty', nextDiff);
        }
        game.difficulty = nextDiff;
        playUiSfx(game, 'select');
        return true;
      }
      if (hitRect(x, y, layout.nextBtn)) {
        return confirmCharSelect(game);
      }
      // Preserve 4x3 fighter grid & Sketch [A][B][C] hitboxes 100%!
      return false;
    }

    if (phase === 'stageSelect') {
      const layout = getStageSelectLayout();
      if (hitRect(x, y, layout.backBtn)) {
        playUiSfx(game, 'select');
        if (typeof game.returnToSelect === 'function') game.returnToSelect();
        else if (typeof game.change === 'function') game.change('select');
        return true;
      }
      if (hitRect(x, y, layout.artToggle)) {
        toggleArtMode(game);
        return true;
      }
      for (let i = 0; i < layout.cards.length; i++) {
        const c = layout.cards[i];
        if (hitRect(x, y, c)) {
          const already = uiState.stageFocusIdx === i;
          uiState.stageFocusIdx = i;
          game.stageId = c.stage.id;
          if (already) return confirmStageSelect(game);
          playUiSfx(game, 'select');
          return true;
        }
      }
      for (let i = 0; i < layout.moodPills.length; i++) {
        const mp = layout.moodPills[i];
        if (hitRect(x, y, mp)) {
          uiState.stageMood = mp.id;
          game.stageMood = mp.id;
          playUiSfx(game, 'select');
          return true;
        }
      }
      if (layout.randomBtn && hitRect(x, y, layout.randomBtn)) {
        const stages = getStages().slice(0, 3);
        const nextIdx = (uiState.stageFocusIdx + 1) % stages.length;
        uiState.stageFocusIdx = nextIdx;
        game.stageId = stages[nextIdx].id;
        playUiSfx(game, 'select');
        return true;
      }
      if (hitRect(x, y, layout.fightBtn)) {
        return confirmStageSelect(game);
      }
      return false;
    }

    if (phase === 'levelSelect') {
      const layout = getLevelSelectLayout();
      if (hitRect(x, y, layout.backBtn)) {
        playUiSfx(game, 'select');
        if (typeof game.returnToSelect === 'function') game.returnToSelect();
        else if (typeof game.change === 'function') game.change('select');
        return true;
      }
      if (hitRect(x, y, layout.artToggle)) {
        toggleArtMode(game);
        return true;
      }
      for (let i = 0; i < layout.cards.length; i++) {
        const c = layout.cards[i];
        if (hitRect(x, y, c)) {
          const already = uiState.levelFocusIdx === i;
          uiState.levelFocusIdx = i;
          game.selectedLevel = i;
          if (already && typeof game.launchLevel === 'function') {
            game.launchLevel(i, game.hero, getDifficulty(game));
            playUiSfx(game, 'start');
            return true;
          }
          playUiSfx(game, 'select');
          return true;
        }
      }
      for (let i = 0; i < layout.diffPills.length; i++) {
        const dp = layout.diffPills[i];
        if (hitRect(x, y, dp)) {
          if (root.WWInkConfig && typeof root.WWInkConfig.set === 'function') {
            root.WWInkConfig.set('gameplay.difficulty', dp.id);
          }
          game.difficulty = dp.id;
          playUiSfx(game, 'select');
          return true;
        }
      }
      if (hitRect(x, y, layout.playBtn)) {
        if (typeof game.launchLevel === 'function') {
          game.launchLevel(uiState.levelFocusIdx, game.hero, getDifficulty(game));
        }
        playUiSfx(game, 'start');
        return true;
      }
      return false;
    }

    if (phase === 'circuitMap') {
      const run = game.circuitRun;
      const layout = getCircuitMapLayout(run);
      if (hitRect(x, y, layout.backBtn)) {
        playUiSfx(game, 'select');
        if (typeof game.returnToSelect === 'function') game.returnToSelect();
        else if (typeof game.change === 'function') game.change('select');
        return true;
      }
      if (layout.stampCards.length > 0) {
        for (let i = 0; i < layout.stampCards.length; i++) {
          const sc = layout.stampCards[i];
          if (hitRect(x, y, sc)) {
            uiState.circuitFocus = i;
            if (typeof game.selectCircuitStamp === 'function') game.selectCircuitStamp(sc.stamp.id);
            else if (root.WWInkProgression && run) root.WWInkProgression.applyStamp(run, sc.stamp.id);
            playUiSfx(game, 'start');
            return true;
          }
        }
        return false;
      }
      if (layout.branchCards.length > 0) {
        for (let i = 0; i < layout.branchCards.length; i++) {
          const bc = layout.branchCards[i];
          if (hitRect(x, y, bc)) {
            const already = layout.curNode && layout.curNode.selectedBranch === i;
            uiState.circuitFocus = i;
            if (typeof game.selectCircuitBranch === 'function') game.selectCircuitBranch(i);
            else if (root.WWInkProgression && run) root.WWInkProgression.chooseBranch(run, i);
            playUiSfx(game, 'select');
            if (already) return startCircuitNode(game);
            return true;
          }
        }
      }
      if (hitRect(x, y, layout.startBtn)) {
        return startCircuitNode(game);
      }
      return false;
    }

    if (phase === 'victory' || phase === 'continue' || phase === 'ending') {
      const buttons = getEndScreenButtons(game, phase);
      for (let i = 0; i < buttons.length; i++) {
        if (hitRect(x, y, buttons[i])) {
          uiState.endFocus = i;
          return triggerEndAction(game, buttons[i].id);
        }
      }
      return false;
    }

    return false;
  }

  function handleKey(game, code) {
    if (!game || !code) return false;
    const phase = game.phase;

    if (phase === 'attract') {
      const btns = getAttractButtons();
      const total = Math.max(1, btns.length);
      if (code === 'ArrowLeft' || code === 'KeyA') {
        uiState.attractFocus = (uiState.attractFocus + total - 1) % total;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'ArrowRight' || code === 'KeyD') {
        uiState.attractFocus = (uiState.attractFocus + 1) % total;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'Enter' || code === 'Space') {
        return enterModeFromTitle(game, btns[uiState.attractFocus % total].id);
      }
      return false;
    }

    if (phase === 'select') {
      if (code === 'KeyC') {
        toggleArtMode(game);
        return true;
      }
      return false;
    }

    if (phase === 'stageSelect') {
      const stages = getStages().slice(0, 3);
      const total = Math.max(1, stages.length);
      if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowUp' || code === 'KeyW') {
        uiState.stageFocusIdx = (uiState.stageFocusIdx + total - 1) % total;
        game.stageId = stages[uiState.stageFocusIdx].id;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'ArrowRight' || code === 'KeyD' || code === 'ArrowDown' || code === 'KeyS') {
        uiState.stageFocusIdx = (uiState.stageFocusIdx + 1) % total;
        game.stageId = stages[uiState.stageFocusIdx].id;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'KeyR') {
        uiState.stageFocusIdx = (uiState.stageFocusIdx + 1 + Math.floor(Math.random() * Math.max(1, total - 1))) % total;
        game.stageId = stages[uiState.stageFocusIdx].id;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'KeyC') {
        toggleArtMode(game);
        return true;
      }
      if (code === 'Enter' || code === 'Space' || code === 'KeyJ' || code === 'KeyK') {
        return confirmStageSelect(game);
      }
      if (code === 'Escape' || code === 'Backspace') {
        playUiSfx(game, 'select');
        if (typeof game.returnToSelect === 'function') game.returnToSelect();
        else if (typeof game.change === 'function') game.change('select');
        return true;
      }
      return false;
    }

    if (phase === 'levelSelect') {
      const layout = getLevelSelectLayout();
      const total = Math.max(1, layout.cards.length);
      if (code === 'ArrowLeft' || code === 'KeyA') {
        uiState.levelFocusIdx = (uiState.levelFocusIdx + total - 1) % total;
        game.selectedLevel = uiState.levelFocusIdx;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'ArrowRight' || code === 'KeyD') {
        uiState.levelFocusIdx = (uiState.levelFocusIdx + 1) % total;
        game.selectedLevel = uiState.levelFocusIdx;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'ArrowUp' || code === 'KeyW') {
        uiState.levelFocusIdx = (uiState.levelFocusIdx + total - 4) % total;
        game.selectedLevel = uiState.levelFocusIdx;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'ArrowDown' || code === 'KeyS') {
        uiState.levelFocusIdx = (uiState.levelFocusIdx + 4) % total;
        game.selectedLevel = uiState.levelFocusIdx;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'Tab') {
        const curDiff = getDifficulty(game);
        const nextDiff = DIFFICULTIES[(DIFFICULTIES.indexOf(curDiff) + 1) % DIFFICULTIES.length];
        if (root.WWInkConfig && typeof root.WWInkConfig.set === 'function') {
          root.WWInkConfig.set('gameplay.difficulty', nextDiff);
        }
        game.difficulty = nextDiff;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'KeyC') {
        toggleArtMode(game);
        return true;
      }
      if (code === 'Enter' || code === 'Space' || code === 'KeyJ' || code === 'KeyK') {
        if (typeof game.launchLevel === 'function') {
          game.launchLevel(uiState.levelFocusIdx, game.hero, getDifficulty(game));
        }
        playUiSfx(game, 'start');
        return true;
      }
      if (code === 'Escape' || code === 'Backspace') {
        playUiSfx(game, 'select');
        if (typeof game.returnToSelect === 'function') game.returnToSelect();
        else if (typeof game.change === 'function') game.change('select');
        return true;
      }
      return false;
    }

    if (phase === 'circuitMap') {
      const run = game.circuitRun;
      const layout = getCircuitMapLayout(run);
      if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowRight' || code === 'KeyD') {
        uiState.circuitFocus = uiState.circuitFocus ? 0 : 1;
        if (layout.branchCards.length > 0) {
          if (typeof game.selectCircuitBranch === 'function') game.selectCircuitBranch(uiState.circuitFocus);
          else if (root.WWInkProgression && run) root.WWInkProgression.chooseBranch(run, uiState.circuitFocus);
        }
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'Enter' || code === 'Space' || code === 'KeyJ' || code === 'KeyK') {
        if (layout.stampCards.length > 0) {
          const picked = layout.stampCards[uiState.circuitFocus] || layout.stampCards[0];
          if (typeof game.selectCircuitStamp === 'function') game.selectCircuitStamp(picked.stamp.id);
          else if (root.WWInkProgression && run) root.WWInkProgression.applyStamp(run, picked.stamp.id);
          playUiSfx(game, 'start');
          return true;
        }
        return startCircuitNode(game);
      }
      if (code === 'Escape' || code === 'Backspace') {
        playUiSfx(game, 'select');
        if (typeof game.returnToSelect === 'function') game.returnToSelect();
        else if (typeof game.change === 'function') game.change('select');
        return true;
      }
      return false;
    }

    if (phase === 'victory' || phase === 'continue' || phase === 'ending') {
      const buttons = getEndScreenButtons(game, phase);
      if (code === 'ArrowLeft' || code === 'KeyA') {
        uiState.endFocus = (uiState.endFocus + buttons.length - 1) % buttons.length;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'ArrowRight' || code === 'KeyD') {
        uiState.endFocus = (uiState.endFocus + 1) % buttons.length;
        playUiSfx(game, 'select');
        return true;
      }
      if (code === 'Enter' || code === 'Space' || code === 'KeyJ' || code === 'KeyK') {
        return triggerEndAction(game, buttons[uiState.endFocus].id);
      }
      if (code === 'Escape') {
        return triggerEndAction(game, 'title');
      }
      return false;
    }

    return false;
  }

  function handleHover(game, x, y) {
    if (!game || !Number.isFinite(x) || !Number.isFinite(y)) {
      uiState.hoverId = '';
      return false;
    }
    const phase = game.phase;
    let nextHover = '';
    if (phase === 'attract') {
      const btns = getAttractButtons();
      for (let i = 0; i < btns.length; i++) {
        if (hitRect(x, y, btns[i])) { nextHover = 'attract:' + btns[i].id; break; }
      }
    } else if (phase === 'select') {
      const layout = getCharSelectLayout();
      if (hitRect(x, y, layout.backBtn)) nextHover = 'select:back';
      else if (hitRect(x, y, layout.artToggle)) nextHover = 'select:artMode';
      else if (hitRect(x, y, layout.diffCycleBtn)) nextHover = 'select:diffCycle';
      else if (hitRect(x, y, layout.nextBtn)) nextHover = 'select:next';
      else if (root.WWScreen && typeof root.WWScreen.selectIndexAt === 'function' && root.WWScreen.selectIndexAt(x, y) >= 0) nextHover = 'select:grid';
      else if (root.WWScreen && typeof root.WWScreen.sketchVariantAt === 'function' && root.WWScreen.sketchVariantAt(x, y) >= 0) nextHover = 'select:sketch';
    } else if (phase === 'stageSelect') {
      const layout = getStageSelectLayout();
      if (hitRect(x, y, layout.backBtn)) nextHover = 'stage:back';
      else if (hitRect(x, y, layout.artToggle)) nextHover = 'stage:artMode';
      else if (hitRect(x, y, layout.fightBtn)) nextHover = 'stage:fight';
      else {
        for (let i = 0; i < layout.cards.length; i++) {
          if (hitRect(x, y, layout.cards[i])) { nextHover = 'stage:card:' + i; break; }
        }
        if (!nextHover) {
          for (let i = 0; i < layout.moodPills.length; i++) {
            if (hitRect(x, y, layout.moodPills[i])) { nextHover = 'stage:mood:' + layout.moodPills[i].id; break; }
          }
        }
      }
    } else if (phase === 'levelSelect') {
      const layout = getLevelSelectLayout();
      if (hitRect(x, y, layout.backBtn)) nextHover = 'level:back';
      else if (hitRect(x, y, layout.artToggle)) nextHover = 'level:artMode';
      else if (hitRect(x, y, layout.playBtn)) nextHover = 'level:play';
      else {
        for (let i = 0; i < layout.cards.length; i++) {
          if (hitRect(x, y, layout.cards[i])) { nextHover = 'level:card:' + i; break; }
        }
        if (!nextHover) {
          for (let i = 0; i < layout.diffPills.length; i++) {
            if (hitRect(x, y, layout.diffPills[i])) { nextHover = 'level:diff:' + layout.diffPills[i].id; break; }
          }
        }
      }
    } else if (phase === 'circuitMap') {
      const layout = getCircuitMapLayout(game.circuitRun);
      if (hitRect(x, y, layout.backBtn) || hitRect(x, y, layout.startBtn) ||
          layout.stampCards.some(c => hitRect(x, y, c)) || layout.branchCards.some(c => hitRect(x, y, c))) {
        nextHover = 'circuit:btn';
      }
    } else if (phase === 'victory' || phase === 'continue' || phase === 'ending') {
      const btns = getEndScreenButtons(game, phase);
      for (let i = 0; i < btns.length; i++) {
        if (hitRect(x, y, btns[i])) { nextHover = 'end:' + btns[i].id; break; }
      }
    }
    uiState.hoverId = nextHover;
    return !!nextHover;
  }

  const api = Object.freeze({
    drawAttractExtras,
    drawModeSelect: drawAttractExtras,
    drawCharSelectExtras,
    drawStageSelect,
    drawLevelSelect,
    drawCircuitMap,
    drawEndScreen,
    artModeToggleAt,
    handleTap,
    handleHover,
    handleKey,
    openSettings,
    closeSettings,
    setSettingsHandler,
    getLayout: Object.freeze({
      attract: getAttractButtons,
      select: getCharSelectLayout,
      stageSelect: getStageSelectLayout,
      levelSelect: getLevelSelectLayout,
      circuitMap: getCircuitMapLayout,
      endScreen: getEndScreenButtons
    }),
    getState: () => ({ ...uiState })
  });

  if (root) root.WWInkUI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
