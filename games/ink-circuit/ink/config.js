/* Ink Circuit — Central Configuration, Persistent Settings Store,
 * Keyboard/Gamepad Remapper, Smash Physics/Archetype/Recovery/Combo Tables,
 * Bored Guy ("Mr. Gamestime") Kit, and 4-Tier AI Difficulty Profiles.
 *
 * Self-contained IIFE module (zero external dependencies, headless Node VM safe).
 * Exposes `window.WWInkConfig` (Classic SF2 mode never loads this file).
 */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'ink_circuit_config_v2';
  const LEGACY_KEYS = Object.freeze({
    sfxMuted: 'ink_sfx_muted',
    musicMuted: 'ink_music_muted',
    impactStyle: 'ink_impact_style',
    artMode: 'ink_visual_mode',
    sketches: 'ink_char_sketches'
  });

  const PLAYABLE_ROSTER = Object.freeze([
    'ryu', 'honda', 'blanka', 'guile', 'ken', 'chunli',
    'zangief', 'dhalsim', 'nib', 'bored', 'robber',
    'neo', 'bolt', 'kuro', 'roller', 'bubba', 'janitor', 'bride', 'ash', 'rocky',
    'knight', 'news', 'caveman', 'swatter', 'ronin', 'axeman', 'monkey', 'ninja', 'paladin',
    'priest', 'shaolin', 'kaze',
    'batter', 'buster', 'aegis', 'lancer', 'noir', 'sniper', 'kingpin',
    'whip', 'breacher', 'demoman', 'recon', 'elektra', 'samus', 'yogamom'
  ]);
  const BOSS_ROSTER = Object.freeze(['balrog', 'vega', 'sagat', 'bison']);
  const ALL_FIGHTERS = Object.freeze([...PLAYABLE_ROSTER, ...BOSS_ROSTER]);

  const ARCHETYPES = Object.freeze([
    'Balanced All-Rounder',
    'Lightweight Agile',
    'Heavyweight Bruiser',
    'Technical Zoner',
    'Bait-and-Punish',
    'Unconventional Wildcard'
  ]);

  const ACTION_LIST = Object.freeze([
    'left', 'right', 'up', 'down',
    'mp', 'mk', 'lp', 'hp', 'lk', 'hk',
    'dodge', 'special', 'pause', 'start', 'coin'
  ]);

  const VALID_ART_MODES = Object.freeze(['bw', 'pencil']);
  const VALID_IMPACT_STYLES = Object.freeze(['comic', 'cross', 'minimal']);
  const VALID_CAMERA_SHAKES = Object.freeze(['off', 'subtle', 'full']);
  const VALID_CAMERA_ZOOMS = Object.freeze(['close', 'normal', 'wide']);
  const VALID_DPR_CAPS = Object.freeze([1, 1.5, 2]);
  const VALID_DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard', 'master']);
  const VALID_ROUNDS = Object.freeze([2, 3, 5]);
  const VALID_RULESETS = Object.freeze(['hybrid', 'stock', 'stamina']);
  const VALID_STOCKS = Object.freeze([2, 3, 5]);
  const VALID_GAMEPAD_PRESETS = Object.freeze(['standard', 'smash', 'arcade']);

  const GAMEPAD_PRESETS = Object.freeze({
    // Indices match W3C Standard Gamepad layout (0:A, 1:B, 2:X, 3:Y, 4:LB, 5:RB, 6:LT, 7:RT, 8:Select, 9:Start, 12-15:DPad)
    standard: Object.freeze([
      'mp', 'mk', 'mp', 'special', 'dodge', 'dodge', 'dodge', 'special',
      'coin', 'start', null, null, 'up', 'down', 'left', 'right'
    ]),
    smash: Object.freeze([
      'mp', 'special', 'up', 'mk', 'dodge', 'dodge', 'dodge', 'dodge',
      'coin', 'start', null, null, 'up', 'down', 'left', 'right'
    ]),
    arcade: Object.freeze([
      'lk', 'mk', 'lp', 'mp', 'hp', 'hk', 'dodge', 'special',
      'coin', 'start', null, null, 'up', 'down', 'left', 'right'
    ])
  });

  // ---------------------------------------------------------------------------
  // 1. Default Persistent Settings
  // ---------------------------------------------------------------------------
  const DEFAULTS = Object.freeze({
    audio: Object.freeze({
      master: 0.88,
      sfx: 1.0,
      music: 0.85,
      sfxMuted: false,
      musicMuted: false
    }),
    visuals: Object.freeze({
      artMode: 'bw',
      impactStyle: 'comic',
      cameraZoom: 'close',
      cameraZoomScale: 1.0,
      cameraShake: 'subtle',
      offscreenBubbles: true,
      highContrast: false,
      reducedMotion: false,
      dprCap: 2,
      showPerf: false
    }),
    gameplay: Object.freeze({
      difficulty: 'normal',
      roundsToWin: 2,
      ruleset: 'stock',
      ringOutEnabled: true,
      stockCount: 3,
      puristCircuit: false
    }),
    controls: Object.freeze({
      p1: Object.freeze({
        left: Object.freeze(['ArrowLeft', 'KeyA']),
        right: Object.freeze(['ArrowRight', 'KeyD']),
        up: Object.freeze(['ArrowUp', 'KeyW']),
        down: Object.freeze(['ArrowDown', 'KeyS']),
        mp: Object.freeze(['KeyJ', 'KeyK', 'Space']), // J & K BOTH Punch!
        mk: Object.freeze(['KeyI', 'KeyL']),          // I & L BOTH Kick!
        lp: Object.freeze(['KeyU', 'KeyZ']),
        hp: Object.freeze(['KeyO', 'KeyC']),
        lk: Object.freeze(['KeyV']),
        hk: Object.freeze(['KeyN']),
        dodge: Object.freeze(['ShiftLeft', 'ShiftRight', 'Semicolon']),
        special: Object.freeze(['KeyH', 'KeyE']),
        pause: Object.freeze(['KeyP', 'Escape']),
        start: Object.freeze(['Enter']),
        coin: Object.freeze(['Digit5'])
      }),
      p2: Object.freeze({
        left: Object.freeze(['Numpad4']),
        right: Object.freeze(['Numpad6']),
        up: Object.freeze(['Numpad8']),
        down: Object.freeze(['Numpad5']),
        mp: Object.freeze(['Numpad1']),
        mk: Object.freeze(['Numpad2']),
        lp: Object.freeze(['Numpad7']),
        hp: Object.freeze(['Numpad9']),
        lk: Object.freeze(['NumpadSubtract']),
        hk: Object.freeze(['NumpadMultiply']),
        dodge: Object.freeze(['Numpad0', 'Numpad3']),
        special: Object.freeze(['NumpadAdd', 'NumpadDecimal']),
        pause: Object.freeze(['NumpadDivide']),
        start: Object.freeze(['NumpadEnter']),
        coin: Object.freeze(['Digit6'])
      }),
      gamepadDeadzone: 0.32,
      gamepadPreset: 'standard'
    }),
    sketches: Object.freeze({})
  });

  // ---------------------------------------------------------------------------
  // 2. Shared Physics, Knockback, Hitstop & Ledge Constants (RESEARCH_MECHANICS §B)
  // ---------------------------------------------------------------------------
  const PHYSICS_CONSTANTS = Object.freeze({
    W: 384,
    H: 224,
    GROUND: 189,
    STAGE_CENTER_X: 192,
    FPS: 60,
    JUMP_SQUAT_FRAMES: 3,
    DASH_START_FRAMES: 11,
    DASH_INIT_MUL: 1.08,
    TURNAROUND_FRAMES: 6,
    SHORT_HOP_MUL: 0.72,
    HELPLESS_DRIFT_SCALE: 0.65,
    INPUT_BUFFER_FRAMES: 9,
    HOLD_BUFFER_FRAMES: 9,
    DOUBLE_TAP_DASH_FRAMES: 12,
    WALK_TO_RUN_HOLD_FRAMES: 4,
    INK_VEL_PER_KB: 0.058,
    INK_KB_DECAY: 0.098,
    TUMBLE_KB: 78,
    BALLOON_MIN_HITSTUN: 28,
    MAX_DI_DEG: 18,
    MAX_DI_RAD: 18 * Math.PI / 180,
    SAKURAI_ANGLE: 361,
    WHIFF_HEAVY_PENALTY: 2,
    GUARD_PIPS: 3,
    GUARD_PIP_DECAY_FRAMES: 130,
    GUARD_BREAK_FRAMES: 90,
    GUARD_DROP_FRAMES: 7,
    PARRY_WINDOW_FRAMES: 5,
    PARRY_ADVANTAGE_FRAMES: 6,
    PARRY_METER_GAIN: 10,
    PARRY_FREEZE_FRAMES: 6,
    LEDGE_CATCH_LOCK_FRAMES: 52,
    LEDGE_REGRAB_COOLDOWN: 30,
    LEDGE_TRUMP_REGRAB_CD: 35,
    LEDGE_TRUMP_STUN: 24,
    LEDGE_MAX_REGRABS: 6,
    LEDGE_TIMEOUT_WARN: 240,
    LEDGE_TIMEOUT_DROP: 360,
    RESPAWN_INVUL_FRAMES: 120,
    BLAST_MARGIN_X: 300,
    BLAST_TOP: -270,
    BLAST_BOTTOM: 540
  });

  const DEFENSE_DATA = Object.freeze({
    guard: Object.freeze({ startup: 1, pips: 3, dropLag: 7, pipDecayFrames: 130, breakFrames: 90 }),
    parry: Object.freeze({ startup: 1, windowStart: 1, windowEnd: 5, recovery: 0, advantage: 6, meterGain: 10, freeze: 6 }),
    spotDodge: Object.freeze({
      startup: 2, invulStart: 3, invulEnd: 14, recovery: 10, total: 24,
      staleWindow: 60, staleInvulPenalty: 2, staleRecPenalty: 3, staleMaxStacks: 3
    }),
    // Crisp Anime Flash-Dash replacing clumsy roll!
    roll: Object.freeze({
      startup: 2, invulStart: 3, invulEnd: 13, recovery: 9, total: 22,
      travelPx: 96, edgeClampMargin: 10
    }),
    airDodgeNeutral: Object.freeze({
      startup: 3, invulStart: 4, invulEnd: 21, recovery: 22, total: 43,
      landLag: 10, maxPerAirtime: 1
    }),
    airDodgeDirectional: Object.freeze({
      startup: 3, invulStart: 4, invulEnd: 17, recovery: 30, total: 47,
      burstPx: 52, landLag: 16, maxPerAirtime: 1
    }),
    ledgeOptions: Object.freeze({
      climb:  Object.freeze({ total: 26, invulStart: 1, invulEnd: 22, landOffsetPx: 16 }),
      jump:   Object.freeze({ total: 14, invulStart: 1, invulEnd: 13, vyMul: 0.96, vx: 1.9 }),
      attack: Object.freeze({ total: 36, invulStart: 1, invulEnd: 20, activeStart: 19, activeEnd: 24, damage: 9, bkb: 55, kbg: 50, angle: 40, landOffsetPx: 28, reachPx: 36 }),
      roll:   Object.freeze({ total: 40, invulStart: 1, invulEnd: 26, landOffsetPx: 74 }),
      drop:   Object.freeze({ total: 1,  invulStart: 0, invulEnd: 0,  regrabCd: 30 })
    })
  });

  // ---------------------------------------------------------------------------
  // 3. Complete 11-Fighter + 4-Boss Smash Physics Matrix (INK_PHYSICS)
  // Gently tuned ~10-12% calmer on walk/run speeds vs RESEARCH_MECHANICS §C.1
  // so movement feels weighty, fluent, and never twitchy while preserving stark
  // archetype separation across all 6 Smash classes.
  // ---------------------------------------------------------------------------
  function makePhys(spec) {
    const walkBackSpeed = Math.round(spec.walkSpeed * 0.78 * 100) / 100;
    return Object.freeze({
      walkBackSpeed,
      shortHopMul: 0.72,
      maxAirJumps: 1,
      jumpSquat: 3,
      airLagDelta: 0,
      armorPct: 0,
      tipperBonus: 0,
      reachSweetspotBonus: 0,
      ...spec
    });
  }

  const INK_PHYSICS = Object.freeze({
    // Balanced All-Rounders — crisp grounded jump (~77-81px apex), brisk Smash running & clean recovery double-jump!
    ryu: makePhys({
      archetype: 'Balanced All-Rounder',
      weight: 100, walkSpeed: 2.30, runSpeed: 4.15, groundAccel: 0.44, traction: 0.48,
      jumpVel: 7.45, doubleJumpVel: 7.1, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 7.8,
      airAccel: 0.27, airMaxSpeed: 3.10, kbResist: 1.00
    }),
    guile: makePhys({
      archetype: 'Balanced All-Rounder',
      weight: 94, walkSpeed: 2.40, runSpeed: 4.30, groundAccel: 0.46, traction: 0.46,
      jumpVel: 7.55, doubleJumpVel: 7.2, gravity: 0.35, fallSpeed: 4.8, fastFallSpeed: 7.7,
      airAccel: 0.28, airMaxSpeed: 3.20, kbResist: 0.97
    }),

    // Lightweight Agile — crisp athletic jumps (~80-86px apex) & blistering anime sprinters!
    ken: makePhys({
      archetype: 'Lightweight Agile',
      weight: 76, walkSpeed: 2.60, runSpeed: 4.85, groundAccel: 0.54, traction: 0.50,
      jumpVel: 7.75, doubleJumpVel: 7.4, gravity: 0.35, fallSpeed: 4.6, fastFallSpeed: 7.7,
      airAccel: 0.31, airMaxSpeed: 3.55, kbResist: 0.88, airLagDelta: -2
    }),
    blanka: makePhys({
      archetype: 'Lightweight Agile',
      weight: 86, walkSpeed: 2.68, runSpeed: 4.95, groundAccel: 0.56, traction: 0.44,
      jumpVel: 7.90, doubleJumpVel: 7.5, gravity: 0.39, fallSpeed: 5.3, fastFallSpeed: 8.4,
      airAccel: 0.30, airMaxSpeed: 3.55, kbResist: 0.93
    }),

    // Heavyweight Bruisers — weighty, armored, purposeful run
    zangief: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 132, walkSpeed: 1.78, runSpeed: 3.25, groundAccel: 0.32, traction: 0.42,
      jumpVel: 7.10, doubleJumpVel: 6.7, gravity: 0.41, fallSpeed: 5.5, fastFallSpeed: 8.3,
      airAccel: 0.21, airMaxSpeed: 2.55, kbResist: 1.18, armorPct: 10
    }),
    honda: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 118, walkSpeed: 2.04, runSpeed: 3.72, groundAccel: 0.38, traction: 0.48,
      jumpVel: 7.35, doubleJumpVel: 6.9, gravity: 0.38, fallSpeed: 5.2, fastFallSpeed: 8.1,
      airAccel: 0.24, airMaxSpeed: 2.85, kbResist: 1.11
    }),

    // Technical Zoners — crisp mobility & controlled aerial precision
    dhalsim: makePhys({
      archetype: 'Technical Zoner',
      weight: 92, walkSpeed: 1.92, runSpeed: 3.56, groundAccel: 0.36, traction: 0.36,
      jumpVel: 6.80, doubleJumpVel: 6.8, gravity: 0.29, fallSpeed: 4.1, fastFallSpeed: 6.6,
      airAccel: 0.27, airMaxSpeed: 2.95, kbResist: 0.95, reachSweetspotBonus: 0.18
    }),
    chunli: makePhys({
      archetype: 'Technical Zoner',
      weight: 88, walkSpeed: 2.44, runSpeed: 4.40, groundAccel: 0.48, traction: 0.48,
      jumpVel: 7.55, doubleJumpVel: 7.3, gravity: 0.34, fallSpeed: 4.5, fastFallSpeed: 7.3,
      airAccel: 0.28, airMaxSpeed: 3.25, kbResist: 0.94
    }),

    // Bait-and-Punish — sharp samurai & burglar footwork
    nib: makePhys({
      archetype: 'Bait-and-Punish',
      weight: 90, walkSpeed: 2.52, runSpeed: 4.62, groundAccel: 0.50, traction: 0.52,
      jumpVel: 7.65, doubleJumpVel: 7.3, gravity: 0.37, fallSpeed: 5.0, fastFallSpeed: 7.9,
      airAccel: 0.29, airMaxSpeed: 3.35, kbResist: 0.96, tipperBonus: 0.20
    }),
    robber: makePhys({
      archetype: 'Bait-and-Punish',
      weight: 96, walkSpeed: 2.50, runSpeed: 4.70, groundAccel: 0.52, traction: 0.42,
      jumpVel: 7.65, doubleJumpVel: 7.2, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 7.8,
      airAccel: 0.29, airMaxSpeed: 3.38, kbResist: 0.98
    }),

    // Unconventional Wildcard
    bored: makePhys({
      archetype: 'Unconventional Wildcard',
      weight: 78, walkSpeed: 2.22, runSpeed: 4.02, groundAccel: 0.44, traction: 0.50,
      jumpVel: 7.40, doubleJumpVel: 7.2, gravity: 0.35, fallSpeed: 4.7, fastFallSpeed: 7.5,
      airAccel: 0.29, airMaxSpeed: 3.15, kbResist: 0.89
    }),

    // 9 Expansion Roster Fighters (NEO-01, Bolt-Man, Kuro, High Roller, Bubba, Space Janitor, The Bride, Chainsaw Ash, The Underdog)
    neo: makePhys({
      archetype: 'Technical Zoner',
      weight: 96, walkSpeed: 2.38, runSpeed: 4.35, groundAccel: 0.48, traction: 0.56,
      jumpVel: 7.50, doubleJumpVel: 7.2, gravity: 0.34, fallSpeed: 4.6, fastFallSpeed: 7.5,
      airAccel: 0.28, airMaxSpeed: 3.22, kbResist: 0.98
    }),
    bolt: makePhys({
      archetype: 'Bait-and-Punish',
      weight: 108, walkSpeed: 2.12, runSpeed: 3.92, groundAccel: 0.40, traction: 0.48,
      jumpVel: 7.35, doubleJumpVel: 7.0, gravity: 0.38, fallSpeed: 5.1, fastFallSpeed: 8.0,
      airAccel: 0.25, airMaxSpeed: 2.95, kbResist: 1.05
    }),
    kuro: makePhys({
      archetype: 'Lightweight Agile',
      weight: 88, walkSpeed: 2.62, runSpeed: 4.88, groundAccel: 0.54, traction: 0.54,
      jumpVel: 7.75, doubleJumpVel: 7.4, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 7.9,
      airAccel: 0.31, airMaxSpeed: 3.48, kbResist: 0.95
    }),
    roller: makePhys({
      archetype: 'Unconventional Wildcard',
      weight: 80, walkSpeed: 2.46, runSpeed: 4.55, groundAccel: 0.50, traction: 0.44,
      jumpVel: 7.55, doubleJumpVel: 7.3, gravity: 0.34, fallSpeed: 4.6, fastFallSpeed: 7.5,
      airAccel: 0.30, airMaxSpeed: 3.30, kbResist: 0.90
    }),
    bubba: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 124, walkSpeed: 1.92, runSpeed: 3.55, groundAccel: 0.35, traction: 0.46,
      jumpVel: 7.20, doubleJumpVel: 6.8, gravity: 0.40, fallSpeed: 5.4, fastFallSpeed: 8.2,
      airAccel: 0.23, airMaxSpeed: 2.72, kbResist: 1.14, armorPct: 6
    }),
    janitor: makePhys({
      archetype: 'Technical Zoner',
      weight: 90, walkSpeed: 2.24, runSpeed: 4.10, groundAccel: 0.42, traction: 0.38,
      jumpVel: 7.60, doubleJumpVel: 7.4, gravity: 0.28, fallSpeed: 4.0, fastFallSpeed: 6.8,
      airAccel: 0.29, airMaxSpeed: 3.18, kbResist: 0.94
    }),
    bride: makePhys({
      archetype: 'Lightweight Agile',
      weight: 84, walkSpeed: 2.70, runSpeed: 5.02, groundAccel: 0.56, traction: 0.52,
      jumpVel: 7.80, doubleJumpVel: 7.4, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 8.0,
      airAccel: 0.32, airMaxSpeed: 3.56, kbResist: 0.92, tipperBonus: 0.16
    }),
    ash: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 112, walkSpeed: 2.16, runSpeed: 3.98, groundAccel: 0.42, traction: 0.48,
      jumpVel: 7.40, doubleJumpVel: 7.0, gravity: 0.38, fallSpeed: 5.2, fastFallSpeed: 8.0,
      airAccel: 0.25, airMaxSpeed: 2.98, kbResist: 1.08, armorPct: 6
    }),
    rocky: makePhys({
      archetype: 'Balanced All-Rounder',
      weight: 106, walkSpeed: 2.34, runSpeed: 4.28, groundAccel: 0.48, traction: 0.52,
      jumpVel: 7.45, doubleJumpVel: 7.1, gravity: 0.37, fallSpeed: 5.0, fastFallSpeed: 7.9,
      airAccel: 0.27, airMaxSpeed: 3.12, kbResist: 1.07, armorPct: 6
    }),
    knight: makePhys({
      archetype: 'Heavy Flail Bruiser',
      weight: 124, walkSpeed: 1.98, runSpeed: 3.72, groundAccel: 0.38, traction: 0.48,
      jumpVel: 7.25, doubleJumpVel: 6.85, gravity: 0.39, fallSpeed: 5.3, fastFallSpeed: 8.2,
      airAccel: 0.24, airMaxSpeed: 2.82, kbResist: 1.14, armorPct: 8
    }),
    news: makePhys({
      archetype: 'Lightweight Agile',
      weight: 80, walkSpeed: 2.68, runSpeed: 4.96, groundAccel: 0.56, traction: 0.48,
      jumpVel: 7.80, doubleJumpVel: 7.45, gravity: 0.34, fallSpeed: 4.5, fastFallSpeed: 7.5,
      airAccel: 0.32, airMaxSpeed: 3.55, kbResist: 0.90, airLagDelta: -1
    }),
    caveman: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 136, walkSpeed: 1.82, runSpeed: 3.35, groundAccel: 0.34, traction: 0.44,
      jumpVel: 7.25, doubleJumpVel: 6.85, gravity: 0.42, fallSpeed: 5.6, fastFallSpeed: 8.5,
      airAccel: 0.22, airMaxSpeed: 2.62, kbResist: 1.20, armorPct: 10
    }),
    swatter: makePhys({
      archetype: 'Lightweight Agile',
      weight: 82, walkSpeed: 2.52, runSpeed: 4.65, groundAccel: 0.52, traction: 0.50,
      jumpVel: 7.65, doubleJumpVel: 7.35, gravity: 0.34, fallSpeed: 4.5, fastFallSpeed: 7.4,
      airAccel: 0.30, airMaxSpeed: 3.38, kbResist: 0.91
    }),
    ronin: makePhys({
      archetype: 'Bait-and-Punish',
      weight: 96, walkSpeed: 2.34, runSpeed: 4.38, groundAccel: 0.48, traction: 0.56,
      jumpVel: 7.60, doubleJumpVel: 7.25, gravity: 0.37, fallSpeed: 5.0, fastFallSpeed: 7.9,
      airAccel: 0.28, airMaxSpeed: 3.24, kbResist: 0.99, tipperBonus: 0.22
    }),
    axeman: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 128, walkSpeed: 1.76, runSpeed: 3.28, groundAccel: 0.34, traction: 0.42,
      jumpVel: 7.15, doubleJumpVel: 6.80, gravity: 0.41, fallSpeed: 5.5, fastFallSpeed: 8.4,
      airAccel: 0.22, airMaxSpeed: 2.60, kbResist: 1.18, armorPct: 10
    }),
    monkey: makePhys({
      archetype: 'Lightweight Agile',
      weight: 84, walkSpeed: 2.65, runSpeed: 5.05, groundAccel: 0.56, traction: 0.54,
      jumpVel: 7.95, doubleJumpVel: 7.65, gravity: 0.35, fallSpeed: 4.8, fastFallSpeed: 7.8,
      airAccel: 0.32, airMaxSpeed: 3.55, kbResist: 0.92
    }),
    ninja: makePhys({
      archetype: 'Lightweight Agile',
      weight: 86, walkSpeed: 2.70, runSpeed: 5.15, groundAccel: 0.58, traction: 0.56,
      jumpVel: 7.90, doubleJumpVel: 7.55, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 8.1,
      airAccel: 0.33, airMaxSpeed: 3.60, kbResist: 0.93, tipperBonus: 0.16
    }),
    paladin: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 122, walkSpeed: 1.96, runSpeed: 3.62, groundAccel: 0.38, traction: 0.48,
      jumpVel: 7.25, doubleJumpVel: 6.90, gravity: 0.40, fallSpeed: 5.4, fastFallSpeed: 8.3,
      airAccel: 0.23, airMaxSpeed: 2.76, kbResist: 1.14, armorPct: 12, tipperBonus: 0.24
    }),
    priest: makePhys({
      archetype: 'Unconventional Wildcard',
      weight: 94, walkSpeed: 2.18, runSpeed: 3.92, groundAccel: 0.42, traction: 0.44,
      jumpVel: 7.65, doubleJumpVel: 7.45, gravity: 0.32, fallSpeed: 4.4, fastFallSpeed: 7.4,
      airAccel: 0.30, airMaxSpeed: 3.30, kbResist: 0.96, maxAirJumps: 2
    }),
    shaolin: makePhys({
      archetype: 'Balanced All-Rounder',
      weight: 98, walkSpeed: 2.38, runSpeed: 4.46, groundAccel: 0.48, traction: 0.46,
      jumpVel: 7.80, doubleJumpVel: 7.45, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 8.0,
      airAccel: 0.31, airMaxSpeed: 3.45, kbResist: 1.00, tipperBonus: 0.20
    }),
    kaze: makePhys({
      archetype: 'Lightweight Agile',
      weight: 86, walkSpeed: 2.66, runSpeed: 5.05, groundAccel: 0.56, traction: 0.50,
      jumpVel: 8.00, doubleJumpVel: 7.65, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 8.2,
      airAccel: 0.35, airMaxSpeed: 3.70, kbResist: 0.92, tipperBonus: 0.18
    }),
    // Wave 36: 14 New Smash-Inspired & Sin City / Tactical Fighters!
    batter: makePhys({
      archetype: 'Balanced All-Rounder',
      weight: 98, walkSpeed: 2.42, runSpeed: 4.60, groundAccel: 0.50, traction: 0.52,
      jumpVel: 7.65, doubleJumpVel: 7.35, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 8.0,
      airAccel: 0.30, airMaxSpeed: 3.35, kbResist: 0.99, tipperBonus: 0.28
    }),
    buster: makePhys({
      archetype: 'Balanced All-Rounder',
      weight: 102, walkSpeed: 2.44, runSpeed: 4.72, groundAccel: 0.50, traction: 0.54,
      jumpVel: 7.75, doubleJumpVel: 7.40, gravity: 0.38, fallSpeed: 5.2, fastFallSpeed: 8.2,
      airAccel: 0.30, airMaxSpeed: 3.40, kbResist: 1.02, tipperBonus: 0.22
    }),
    aegis: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 118, walkSpeed: 2.08, runSpeed: 3.85, groundAccel: 0.40, traction: 0.50,
      jumpVel: 7.35, doubleJumpVel: 7.00, gravity: 0.39, fallSpeed: 5.2, fastFallSpeed: 8.1,
      airAccel: 0.25, airMaxSpeed: 2.90, kbResist: 1.12, armorPct: 10
    }),
    lancer: makePhys({
      archetype: 'Bait-and-Punish',
      weight: 112, walkSpeed: 2.26, runSpeed: 4.48, groundAccel: 0.44, traction: 0.48,
      jumpVel: 7.55, doubleJumpVel: 7.15, gravity: 0.38, fallSpeed: 5.1, fastFallSpeed: 8.1,
      airAccel: 0.27, airMaxSpeed: 3.12, kbResist: 1.08, armorPct: 8, tipperBonus: 0.26
    }),
    noir: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 116, walkSpeed: 2.18, runSpeed: 4.18, groundAccel: 0.44, traction: 0.52,
      jumpVel: 7.45, doubleJumpVel: 7.05, gravity: 0.39, fallSpeed: 5.3, fastFallSpeed: 8.2,
      airAccel: 0.26, airMaxSpeed: 3.00, kbResist: 1.10, armorPct: 8
    }),
    sniper: makePhys({
      archetype: 'Technical Zoner',
      weight: 88, walkSpeed: 2.40, runSpeed: 4.52, groundAccel: 0.48, traction: 0.54,
      jumpVel: 7.60, doubleJumpVel: 7.30, gravity: 0.35, fallSpeed: 4.7, fastFallSpeed: 7.7,
      airAccel: 0.30, airMaxSpeed: 3.32, kbResist: 0.94, reachSweetspotBonus: 0.22
    }),
    kingpin: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 146, walkSpeed: 1.74, runSpeed: 3.38, groundAccel: 0.34, traction: 0.48,
      jumpVel: 7.05, doubleJumpVel: 6.70, gravity: 0.43, fallSpeed: 5.7, fastFallSpeed: 8.6,
      airAccel: 0.21, airMaxSpeed: 2.55, kbResist: 1.24, armorPct: 16
    }),
    whip: makePhys({
      archetype: 'Technical Zoner',
      weight: 94, walkSpeed: 2.34, runSpeed: 4.38, groundAccel: 0.46, traction: 0.50,
      jumpVel: 7.60, doubleJumpVel: 7.25, gravity: 0.36, fallSpeed: 4.8, fastFallSpeed: 7.9,
      airAccel: 0.29, airMaxSpeed: 3.24, kbResist: 0.97, tipperBonus: 0.28, reachSweetspotBonus: 0.20
    }),
    breacher: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 120, walkSpeed: 2.06, runSpeed: 3.88, groundAccel: 0.40, traction: 0.50,
      jumpVel: 7.35, doubleJumpVel: 6.95, gravity: 0.39, fallSpeed: 5.3, fastFallSpeed: 8.2,
      airAccel: 0.25, airMaxSpeed: 2.88, kbResist: 1.12, armorPct: 10
    }),
    demoman: makePhys({
      archetype: 'Technical Zoner',
      weight: 108, walkSpeed: 2.18, runSpeed: 4.08, groundAccel: 0.42, traction: 0.50,
      jumpVel: 7.45, doubleJumpVel: 7.10, gravity: 0.38, fallSpeed: 5.1, fastFallSpeed: 8.0,
      airAccel: 0.27, airMaxSpeed: 3.04, kbResist: 1.06
    }),
    recon: makePhys({
      archetype: 'Lightweight Agile',
      weight: 88, walkSpeed: 2.66, runSpeed: 5.02, groundAccel: 0.54, traction: 0.54,
      jumpVel: 7.90, doubleJumpVel: 7.55, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 8.1,
      airAccel: 0.33, airMaxSpeed: 3.60, kbResist: 0.93
    }),
    elektra: makePhys({
      archetype: 'Lightweight Agile',
      weight: 82, walkSpeed: 2.74, runSpeed: 5.20, groundAccel: 0.58, traction: 0.54,
      jumpVel: 8.05, doubleJumpVel: 7.70, gravity: 0.35, fallSpeed: 4.8, fastFallSpeed: 8.1,
      airAccel: 0.35, airMaxSpeed: 3.74, kbResist: 0.90, tipperBonus: 0.18
    }),
    samus: makePhys({
      archetype: 'Technical Zoner',
      weight: 108, walkSpeed: 2.24, runSpeed: 4.24, groundAccel: 0.44, traction: 0.48,
      jumpVel: 7.65, doubleJumpVel: 7.35, gravity: 0.31, fallSpeed: 4.3, fastFallSpeed: 7.4,
      airAccel: 0.29, airMaxSpeed: 3.20, kbResist: 1.06
    }),
    yogamom: makePhys({
      archetype: 'Unconventional Wildcard',
      weight: 94, walkSpeed: 2.48, runSpeed: 4.62, groundAccel: 0.50, traction: 0.52,
      jumpVel: 7.75, doubleJumpVel: 7.45, gravity: 0.34, fallSpeed: 4.6, fastFallSpeed: 7.6,
      airAccel: 0.31, airMaxSpeed: 3.42, kbResist: 0.96
    }),

    // 4 Circuit Bosses
    balrog: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 122, walkSpeed: 2.18, runSpeed: 4.05, groundAccel: 0.42, traction: 0.48,
      jumpVel: 7.35, doubleJumpVel: 6.9, gravity: 0.39, fallSpeed: 5.3, fastFallSpeed: 8.2,
      airAccel: 0.24, airMaxSpeed: 2.95, kbResist: 1.12, armorPct: 8
    }),
    vega: makePhys({
      archetype: 'Lightweight Agile',
      weight: 82, walkSpeed: 2.70, runSpeed: 5.00, groundAccel: 0.56, traction: 0.44,
      jumpVel: 7.85, doubleJumpVel: 7.5, gravity: 0.35, fallSpeed: 4.8, fastFallSpeed: 7.8,
      airAccel: 0.32, airMaxSpeed: 3.60, kbResist: 0.91
    }),
    sagat: makePhys({
      archetype: 'Heavyweight Bruiser',
      weight: 126, walkSpeed: 2.08, runSpeed: 3.80, groundAccel: 0.38, traction: 0.48,
      jumpVel: 7.45, doubleJumpVel: 7.0, gravity: 0.38, fallSpeed: 5.2, fastFallSpeed: 8.1,
      airAccel: 0.24, airMaxSpeed: 2.90, kbResist: 1.15, armorPct: 6
    }),
    bison: makePhys({
      archetype: 'Bait-and-Punish',
      weight: 108, walkSpeed: 2.42, runSpeed: 4.46, groundAccel: 0.48, traction: 0.50,
      jumpVel: 7.60, doubleJumpVel: 7.3, gravity: 0.36, fallSpeed: 4.9, fastFallSpeed: 7.7,
      airAccel: 0.28, airMaxSpeed: 3.28, kbResist: 1.06
    }),
    inkgoblin: makePhys({
      archetype: 'Swarm Rushdown',
      weight: 62, walkSpeed: 2.86, runSpeed: 5.25, groundAccel: 0.62, traction: 0.52,
      jumpVel: 7.95, doubleJumpVel: 7.6, gravity: 0.35, fallSpeed: 4.6, fastFallSpeed: 7.6,
      airAccel: 0.34, airMaxSpeed: 3.72, kbResist: 0.78, airLagDelta: -2
    }),
    bouncer: makePhys({
      archetype: 'Super-Heavy Tank',
      weight: 142, walkSpeed: 1.76, runSpeed: 3.28, groundAccel: 0.32, traction: 0.48,
      jumpVel: 7.05, doubleJumpVel: 6.65, gravity: 0.42, fallSpeed: 5.6, fastFallSpeed: 8.5,
      airAccel: 0.21, airMaxSpeed: 2.52, kbResist: 1.24, armorPct: 12
    }),
    shadowink: makePhys({
      archetype: 'Shadow Assassin',
      weight: 82, walkSpeed: 2.74, runSpeed: 5.08, groundAccel: 0.58, traction: 0.52,
      jumpVel: 7.85, doubleJumpVel: 7.5, gravity: 0.35, fallSpeed: 4.8, fastFallSpeed: 7.9,
      airAccel: 0.33, airMaxSpeed: 3.62, kbResist: 0.90, tipperBonus: 0.16
    }),
    boss_king: makePhys({
      archetype: 'Boss · Ink Monarch',
      weight: 136, walkSpeed: 1.98, runSpeed: 3.68, groundAccel: 0.36, traction: 0.50,
      jumpVel: 7.35, doubleJumpVel: 6.95, gravity: 0.39, fallSpeed: 5.3, fastFallSpeed: 8.2,
      airAccel: 0.24, airMaxSpeed: 2.86, kbResist: 1.22, armorPct: 12
    }),
    boss_mecha: makePhys({
      archetype: 'Boss · Mecha Goliath',
      weight: 150, walkSpeed: 1.80, runSpeed: 3.38, groundAccel: 0.34, traction: 0.54,
      jumpVel: 7.15, doubleJumpVel: 6.80, gravity: 0.42, fallSpeed: 5.6, fastFallSpeed: 8.6,
      airAccel: 0.22, airMaxSpeed: 2.68, kbResist: 1.28, armorPct: 14
    }),
    boss_reaper: makePhys({
      archetype: 'Final Boss · Lord Eraser',
      weight: 118, walkSpeed: 2.48, runSpeed: 4.62, groundAccel: 0.50, traction: 0.52,
      jumpVel: 7.75, doubleJumpVel: 7.45, gravity: 0.34, fallSpeed: 4.7, fastFallSpeed: 7.8,
      airAccel: 0.30, airMaxSpeed: 3.42, kbResist: 1.16, armorPct: 10, tipperBonus: 0.22
    })
  });

  // ---------------------------------------------------------------------------
  // 4. Complete 11-Fighter + 4-Boss Roster Metadata (ROSTER_META)
  // ---------------------------------------------------------------------------
  const ROSTER_META = Object.freeze({
    ryu: Object.freeze({
      id: 'ryu', name: 'THE COP', playable: true,
      archetype: 'Balanced All-Rounder', classTag: 'ALL-ROUNDER', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 3, power: 3, recovery: 3 }),
      gimmick: 'STOP SIGN OVERHEAD · COFFEE FLICK · TASER',
      passiveName: 'Coffee Alert',
      passiveDesc: 'Perfect Parry restores +1 guard pip & adds +12% next-hit damage.',
      homeStage: 'DONUT PRECINCT', homeStageId: 'ryu',
      superName: 'HIGH-VOLTAGE TASER',
      recoveryGrade: 'B+ / B',
      sketchLabels: Object.freeze(['SHERIFF', 'PATROL', 'SWAT'])
    }),
    honda: Object.freeze({
      id: 'honda', name: 'SGT. BRASS', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'BRUISER', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 2, power: 4, recovery: 3 }),
      gimmick: 'ARCING GRENADE · RIFLE BLAST · RECOIL UP-B',
      passiveName: 'Suppressing Fire',
      passiveDesc: 'Guarded heavy rifle/grenade hits inflict 1.5x shield pushback & shell stagger.',
      homeStage: 'BOOT CAMP', homeStageId: 'honda',
      superName: 'ANTI-MATERIEL BLAST',
      recoveryGrade: 'B / B+',
      sketchLabels: Object.freeze(['AK-47', 'M4A1', 'M60'])
    }),
    blanka: Object.freeze({
      id: 'blanka', name: 'XENO', playable: true,
      archetype: 'Lightweight Agile', classTag: 'AGILE', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 3, recovery: 4 }),
      gimmick: 'SCORPION TAIL · ACID LOB · TAIL-VAULT',
      passiveName: 'Apex Pounce',
      passiveDesc: 'Fast-fall dive aerials & tail strikes deal +12% off-stage edge-guard knockback.',
      homeStage: 'CARGO BAY', homeStageId: 'blanka',
      superName: 'APEX TAIL-SPEAR',
      recoveryGrade: 'B+ / A',
      sketchLabels: Object.freeze(['BIG CHAP', 'WARRIOR', 'QUEEN'])
    }),
    guile: Object.freeze({
      id: 'guile', name: 'EL MARIACHI', playable: true,
      archetype: 'Balanced All-Rounder', classTag: 'ALL-ROUNDER', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 3, recovery: 4 }),
      gimmick: 'KABONG GUITAR · CHORD TOSS · CORKSCREW',
      passiveName: 'Encore Rhythm',
      passiveDesc: 'Alternating P & K on-beat adds musical chime & +10% sweetspot range.',
      homeStage: 'PLAZA FIESTA', homeStageId: 'guile',
      superName: 'EL KABONG!',
      recoveryGrade: 'B+ / B+',
      sketchLabels: Object.freeze(['FIESTA', 'CHARRO', 'OUTLAW'])
    }),
    ken: Object.freeze({
      id: 'ken', name: 'BONES', playable: true,
      archetype: 'Lightweight Agile', classTag: 'AGILE', weightClass: 'FEATHERWEIGHT',
      stats: Object.freeze({ weight: 1, speed: 5, power: 3, recovery: 4 }),
      gimmick: 'BOWLING SKULL ROLL · FEMUR CLUB · RIB-COPTER',
      passiveName: 'Loose Joints',
      passiveDesc: '-2f aerial landing lag; rattles out of stun 15% faster on mash.',
      homeStage: 'BONE YARD', homeStageId: 'ken',
      superName: 'FEMUR HOME-RUN',
      recoveryGrade: 'A / A-',
      sketchLabels: Object.freeze(['CLASSIC', 'SCARRED', 'GOTHIC'])
    }),
    chunli: Object.freeze({
      id: 'chunli', name: 'GRANNY PEARL', playable: true,
      archetype: 'Technical Zoner', classTag: 'ZONER', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 4, power: 4, recovery: 5 }),
      gimmick: 'BAGUETTE LOB · 2-HIT COIN BAG · UMBRELLA GLIDE',
      passiveName: 'Heavy Groceries',
      passiveDesc: 'Swinging coin-bag builds pendulum momentum; charged bag breaks 2 guard pips!',
      homeStage: 'BAKERY SQUARE', homeStageId: 'chunli',
      superName: 'ANVIL BAG SLAM',
      recoveryGrade: 'A / S',
      sketchLabels: Object.freeze(['BAKERY', 'SUNDAY', 'BEEHIVE'])
    }),
    zangief: Object.freeze({
      id: 'zangief', name: 'THE SLUMP', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'BRUISER', weightClass: 'SUPER HEAVY',
      stats: Object.freeze({ weight: 5, speed: 1, power: 5, recovery: 2 }),
      gimmick: 'TOUGH-BODY ARMOR · TIMBER FALL · SODA LOB',
      passiveName: 'Dead-Weight Armor',
      passiveDesc: 'Heavy directional swings gain 10%-threshold tough-body armor during windup.',
      homeStage: 'GAS STATION LOT', homeStageId: 'zangief',
      superName: 'TIMBER-FALL CRUSH',
      recoveryGrade: 'C / C+',
      sketchLabels: Object.freeze(['BEANIE', 'TRUCKER', 'HOOD'])
    }),
    dhalsim: Object.freeze({
      id: 'dhalsim', name: 'PROF. HAWK', playable: true,
      archetype: 'Technical Zoner', classTag: 'ZONER', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 2, power: 4, recovery: 5 }),
      gimmick: 'ROBO-FIST REACH · E=MC2 CHALK · ROCKET CHAIR',
      passiveName: 'Peer-Reviewed Reach',
      passiveDesc: 'Telescoping robo-fist tips have a disjointed sweetspot (+18% KB at max reach).',
      homeStage: 'STAR OBSERVATORY', homeStageId: 'dhalsim',
      superName: 'TWIN-PISTON CRUSH',
      recoveryGrade: 'A- / S-',
      sketchLabels: Object.freeze(['LAB', 'EINSTEIN', 'DEAN'])
    }),
    nib: Object.freeze({
      id: 'nib', name: 'MASTER HASHI', playable: true,
      archetype: 'Bait-and-Punish', classTag: 'BAIT & PUNISH', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 4, recovery: 4 }),
      gimmick: 'IAIDO TIPPER SWEETSPOT · CRANE SLASH · FLASH DRAW',
      passiveName: 'Iaido Tipper',
      passiveDesc: 'Outer 35% of chopstick hitbox is a lethal sweetspot (+20% KB, +2f hitstop).',
      homeStage: 'NOODLE DOJO', homeStageId: 'nib',
      superName: 'IAIDO FLASH DRAW',
      recoveryGrade: 'A- / B',
      sketchLabels: Object.freeze(['TOPKNOT', 'KASA HAT', 'RONIN'])
    }),
    bored: Object.freeze({
      id: 'bored', name: 'BORED GUY', playable: true,
      archetype: 'Unconventional Wildcard', classTag: 'WILDCARD', weightClass: 'FEATHERWEIGHT',
      stats: Object.freeze({ weight: 1, speed: 3, power: 4, recovery: 5 }),
      gimmick: 'DMV JUDGE 1-9 · TAKE A NUMBER · ELEVATOR UP-B',
      passiveName: '5:00 PM Deadpan',
      passiveDesc: 'Crisp snap-poses, anti-repeat DMV Judge 1-9 stamp & 3-ticket projectile absorb!',
      homeStage: 'DMV WAITING ROOM', homeStageId: 'bored',
      superName: 'DMV JUDGE STAMP',
      recoveryGrade: 'S / A',
      sketchLabels: Object.freeze(['OFFICE', 'BEDHEAD', 'NECKTIE'])
    }),
    robber: Object.freeze({
      id: 'robber', name: 'THE BURGLAR', playable: true,
      archetype: 'Bait-and-Punish', classTag: 'BAIT & PUNISH', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 4, recovery: 5 }),
      gimmick: 'CASH SACK WHIP · ROPE TETHER · POCKET PICK',
      passiveName: 'Heist Counter',
      passiveDesc: 'Landing a hit during opponent whiff recovery steals +8 Super Meter!',
      homeStage: 'BANK VAULT', homeStageId: 'robber',
      superName: 'WRECKING-BALL SACK',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['BEANIE', 'CAP', 'SKI MASK'])
    }),
    neo: Object.freeze({
      id: 'neo', name: 'NEO-01', playable: true,
      archetype: 'Technical Zoner', classTag: 'HOME BOT', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 3, recovery: 5 }),
      gimmick: 'ROBOT HANDS · ROLLING ROOMBA · HOVER DOCK',
      passiveName: 'Servo Precision',
      passiveDesc: 'Punches with articulated robot servo hands + deck-sweeping Roomba bot hazard!',
      homeStage: 'SMART LOFT', homeStageId: 'rooftop',
      superName: 'FACTORY RESET SLAM',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['NEO-01', 'BUTLER', 'PROTYPE'])
    }),
    bolt: Object.freeze({
      id: 'bolt', name: 'THE BOLT-MAN', playable: true,
      archetype: 'Bait-and-Punish', classTag: 'CATTLE BOLT', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 3, power: 5, recovery: 3 }),
      gimmick: 'CAPTIVE BOLT GUN · "CALL IT" COIN FLIP · AIR TANK',
      passiveName: 'Call It.',
      passiveDesc: 'Down+P flips a quarter: HEADS powers up next bolt +25% KB; TAILS grants +18 meter!',
      homeStage: 'WEST TEXAS MOTEL', homeStageId: 'mesa',
      superName: 'FRIENDSHIP COIN BREACH',
      recoveryGrade: 'B / B-',
      sketchLabels: Object.freeze(['BOB CUT', 'MOTEL', 'SILENCER'])
    }),
    kuro: Object.freeze({
      id: 'kuro', name: 'KURO', playable: true,
      archetype: 'Lightweight Agile', classTag: 'KARATE KID', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 4, recovery: 4 }),
      gimmick: 'FLYING KICK · DOUBLE ROUNDHOUSE · ONE-INCH PUNCH',
      passiveName: 'Black-Belt Acrobatics',
      passiveDesc: 'Pure unarmed karate with acrobatic flying kicks, spinning roundhouses & One-Inch Punch!',
      homeStage: 'CEDAR DOJO', homeStageId: 'kyoto',
      superName: 'THOUSAND-PALM BREAKER',
      recoveryGrade: 'A- / B+',
      sketchLabels: Object.freeze(['KARATEKA', 'GRANDMASTER', 'KUNG FU'])
    }),
    roller: Object.freeze({
      id: 'roller', name: 'HIGH ROLLER', playable: true,
      archetype: 'Unconventional Wildcard', classTag: 'CASINO RNG', weightClass: 'FEATHERWEIGHT',
      stats: Object.freeze({ weight: 1, speed: 4, power: 5, recovery: 4 }),
      gimmick: 'SLOTS 1-7 · BRASS KNUCKLES · POKER CARDS',
      passiveName: 'House Odds',
      passiveDesc: 'Strikes with brass knuckles, throws razor poker cards & rolls Casino Slots 1-7 (777 KO)!',
      homeStage: 'NEON PIT FLOOR', homeStageId: 'rooftop',
      superName: 'CASINO BANKRUPT 777',
      recoveryGrade: 'A- / B+',
      sketchLabels: Object.freeze(['VISOR', 'HIGH STAKES', 'PIT BOSS'])
    }),
    bubba: Object.freeze({
      id: 'bubba', name: 'BUBBA', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'SHOVEL BRAWL', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 5, speed: 2, power: 5, recovery: 3 }),
      gimmick: 'HEAVY SHOVEL · DIRT CLOD · SHOVEL POLE-VAULT',
      passiveName: 'Dig Deep',
      passiveDesc: 'Clangs heavy metal spade swings, scoops flying dirt clods & vaults skyward off his shovel!',
      homeStage: 'GRAVEL DRIVEWAY', homeStageId: 'kyoto',
      superName: 'BACKYARD GRAVEDIGGER',
      recoveryGrade: 'B / B-',
      sketchLabels: Object.freeze(['SPADE', 'POINTED', 'SNOW SHOVEL'])
    }),
    janitor: Object.freeze({
      id: 'janitor', name: 'APOLLO', playable: true,
      archetype: 'Technical Zoner', classTag: 'JETPACK TANK', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 3, power: 3, recovery: 5 }),
      gimmick: 'FUEL-TANK JETPACK FLIGHT · GRAV-VAC · ZERO-G',
      passiveName: 'Jetpack Fuel Tank',
      passiveDesc: 'Hold Jump mid-air to hover & fly freely while fuel lasts — refills cleanly on cooldown!',
      homeStage: 'ORBITAL DECK 9', homeStageId: 'rooftop',
      superName: 'AIRLOCK DECOMPRESSION',
      recoveryGrade: 'S / A',
      sketchLabels: Object.freeze(['APOLLO', 'VISOR', 'DEEP SPACE'])
    }),
    bride: Object.freeze({
      id: 'bride', name: 'THE BRIDE', playable: true,
      archetype: 'Lightweight Agile', classTag: 'RONIN KATANA', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 4, recovery: 4 }),
      gimmick: 'HANZO KATANA · MULTI-SLASH COMBOS · 5-POINT PALM',
      passiveName: 'Hanzo Steel',
      passiveDesc: 'Outer blade tipper sweetspot (+16% KB) & multi-directional double-hit katana combos!',
      homeStage: 'SNOW GARDEN', homeStageId: 'kyoto',
      superName: 'CRAZY 88 FLASH CUT',
      recoveryGrade: 'A / A-',
      sketchLabels: Object.freeze(['TRACKSUIT', 'SHOWDOWN', 'RONIN'])
    }),
    ash: Object.freeze({
      id: 'ash', name: 'CHAINSAW ASH', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'CHAINSAW', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 3, power: 5, recovery: 3 }),
      gimmick: 'BOLTED CHAINSAW · BOOMSTICK · SAW UPPERCUT',
      passiveName: 'Groovy Grit',
      passiveDesc: 'Armored chainsaw sweeps paired with a shield-cracking one-handed boomstick!',
      homeStage: 'CABIN WOODS', homeStageId: 'kyoto',
      superName: 'THIS IS MY BOOMSTICK!',
      recoveryGrade: 'B / B-',
      sketchLabels: Object.freeze(['CABIN', 'MEDIEVAL', 'BOSS'])
    }),
    rocky: Object.freeze({
      id: 'rocky', name: 'THE UNDERDOG', playable: true,
      archetype: 'Balanced All-Rounder', classTag: 'BOXER', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 4, power: 5, recovery: 3 }),
      gimmick: '3-HAIR GRIT · PUFFY GLOVES · SLIP BODY-HOOK',
      passiveName: 'Iron Chin',
      passiveDesc: 'Slipping bob-and-weave body hooks with armored grit & Southpaw Haymaker KO!',
      homeStage: 'GYM STEPS', homeStageId: 'mesa',
      superName: 'BELL-TO-BELL KNOCKOUT',
      recoveryGrade: 'B+ / B',
      sketchLabels: Object.freeze(['3 HAIRS', 'HOODIE', 'RING TAPE'])
    }),
    knight: Object.freeze({
      id: 'knight', name: 'BUCKET KNIGHT', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'MORGENSTERN', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 5, speed: 2, power: 5, recovery: 3 }),
      gimmick: 'BUCKET HELM · SPIKED MORGENSTERN · FLAIL LIFT',
      passiveName: 'Tin-Can Armor',
      passiveDesc: 'Bucket jammed clean over his head! Armored morningstar swings & bucket headbutt KOs!',
      homeStage: 'COBBLESTONE KEEP', homeStageId: 'rooftop',
      superName: 'MORGENSTERN WRECKING BALL',
      recoveryGrade: 'B / B-',
      sketchLabels: Object.freeze(['BUCKET', 'GREATHELM', 'BARREL'])
    }),
    news: Object.freeze({
      id: 'news', name: 'NEWSPAPER MAN', playable: true,
      archetype: 'Lightweight Agile', classTag: 'EXTRA! EXTRA!', weightClass: 'FEATHERWEIGHT',
      stats: Object.freeze({ weight: 1, speed: 5, power: 3, recovery: 5 }),
      gimmick: 'ROLLED PAPER · BROADSHEET SLAM · PAPER GLIDER',
      passiveName: 'Morning Edition',
      passiveDesc: 'Fast rolled-newspaper baps, spinning paper delivery throws & gliding broadsheet recovery!',
      homeStage: 'NEWSSTAND CORNER', homeStageId: 'mesa',
      superName: 'FRONT PAGE HEADLINE!',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['NEWSBOY', 'REPORTER', 'SUNDAY ED.'])
    }),
    caveman: Object.freeze({
      id: 'caveman', name: 'CAVEMAN', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'PREHISTORIC', weightClass: 'SUPER HEAVY',
      stats: Object.freeze({ weight: 5, speed: 2, power: 5, recovery: 3 }),
      gimmick: 'FLINT STONE FIST · BIG GROUND PUNCH · BOULDER',
      passiveName: 'Thick Skull',
      passiveDesc: 'Armored prehistoric brute delivering earth-shaking ground punches & bouncing boulders!',
      homeStage: 'FLINT CAVERN', homeStageId: 'mesa',
      superName: 'EXTINCTION BOULDER DROP!',
      recoveryGrade: 'B- / B',
      sketchLabels: Object.freeze(['STONE', 'UNIBROW', 'BONE KNOT'])
    }),
    swatter: Object.freeze({
      id: 'swatter', name: 'SWATTER GRAN', playable: true,
      archetype: 'Lightweight Agile', classTag: 'FLIEGENKLATSCHE', weightClass: 'FEATHERWEIGHT',
      stats: Object.freeze({ weight: 1, speed: 4, power: 3, recovery: 5 }),
      gimmick: 'SPRING FLYSWATTER · BUG SPLAT · FLY SWARM',
      passiveName: 'No Bugs In My Kitchen',
      passiveDesc: 'Springy Fliegenklatsche bends & snaps with rapid double-swats, ceiling slaps & buzzing fly clouds!',
      homeStage: 'SUNROOM PORCH', homeStageId: 'kyoto',
      superName: 'MEGA FLIEGENKLATSCHE!',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['PLASTIC', 'ZAPPER', 'WIRE MESH'])
    }),
    ronin: Object.freeze({
      id: 'ronin', name: 'KENSEI', playable: true,
      archetype: 'Bait-and-Punish', classTag: 'MASTER SAMURAI', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 4, recovery: 4 }),
      gimmick: 'LONG ODACHI · DELIBERATE STEP · SLASH-SLASH-STAB',
      passiveName: 'Chudan Footwork',
      passiveDesc: 'Authentic samurai stance & sliding suri-ashi footwork flowing cleanly from dual slashes into an elegant Tsuki stab!',
      homeStage: 'BAMBOO COURTYARD', homeStageId: 'kyoto',
      superName: 'SENBON-ZAKURA IAIDO!',
      recoveryGrade: 'A- / B+',
      sketchLabels: Object.freeze(['RONIN', 'SHOGUN', 'WANDERER'])
    }),
    axeman: Object.freeze({
      id: 'axeman', name: 'TINY AXE', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'GIANT GREAT-AXE', weightClass: 'SUPER HEAVY',
      stats: Object.freeze({ weight: 5, speed: 2, power: 5, recovery: 3 }),
      gimmick: 'COLOSSAL AXE · HEAVY MOMENTUM · TIMBER SLAM',
      passiveName: 'Too Big For Him',
      passiveDesc: 'Comically tiny scrapper swinging an absurdly colossal great-axe whose momentum drags his whole body along!',
      homeStage: 'TIMBER CLEARING', homeStageId: 'rooftop',
      superName: 'TIMBER PAULDRON-SPLITTER!',
      recoveryGrade: 'B / B-',
      sketchLabels: Object.freeze(['VIKING', 'LUMBER', 'EXECUTIONER'])
    }),
    monkey: Object.freeze({
      id: 'monkey', name: 'BONGO', playable: true,
      archetype: 'Lightweight Agile', classTag: 'JUNGLE ACROBAT', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 3, recovery: 5 }),
      gimmick: 'PREHENSIBLE TAIL · BANANA TOSS · HANDSPRING KICKS',
      passiveName: 'Canopy Bounce',
      passiveDesc: 'Hyper-agile jungle trickster whipping his coiled tail, flipping off his palms, and flinging curved bananas!',
      homeStage: 'CANOPY VINEYARD', homeStageId: 'kyoto',
      superName: 'MEGA BANANA STAMPEDE!',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['CHIMP', 'KING', 'ASTRO'])
    }),
    ninja: Object.freeze({
      id: 'ninja', name: 'KAGE', playable: true,
      archetype: 'Lightweight Agile', classTag: 'TWIN-BLADE SHINOBI', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 4, recovery: 5 }),
      gimmick: 'TWIN DAGGERS · X-SCISSOR BLINK · SHURIKEN FAN',
      passiveName: 'Shadow Fang Style',
      passiveDesc: 'Dual-wields twin reverse-grip ninja blades with lightning X-scissor cross-cuts, lotus cyclones, and blink slashes!',
      homeStage: 'MOONLIT ROOFTOP', homeStageId: 'rooftop',
      superName: 'PHANTOM HUNDRED-SHADOW X!',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['TANTO', 'SAI', 'KARAMBIT'])
    }),
    paladin: Object.freeze({
      id: 'paladin', name: 'SIR VALIANT', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'GREATSWORD KNIGHT', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 5, speed: 3, power: 5, recovery: 3 }),
      gimmick: 'COLOSSAL LONGSWORD · FLUID SMASH ARCS · HELM ONLY',
      passiveName: 'Sovereign Footwork',
      passiveDesc: 'Commanding visored knight swinging a colossal longsword in fluid Smash-style overhead, forward & rising arcs!',
      homeStage: 'CITADEL BRIDGE', homeStageId: 'mesa',
      superName: 'EXCALIBUR JUDGEMENT!',
      recoveryGrade: 'B+ / B',
      sketchLabels: Object.freeze(['PALADIN', 'TEMPLAR', 'BLACK KNIGHT'])
    }),
    priest: Object.freeze({
      id: 'priest', name: 'FATHER INK', playable: true,
      archetype: 'Unconventional Wildcard', classTag: 'MIRACLE PRIEST', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 3, power: 4, recovery: 5 }),
      gimmick: 'ARENA AIR-WALK · TRIPLE JUMP · HOLY CROSS',
      passiveName: 'Walk on Air',
      passiveDesc: 'Steps right out past the arena cliff on miraculous glowing air-steps with an extra midair jump and holy cross smites!',
      homeStage: 'CLOISTER SPIRE', homeStageId: 'clocktower',
      superName: 'EXORCISM HALLELUJAH!',
      recoveryGrade: 'S+ / S',
      sketchLabels: Object.freeze(['FRIAR', 'BISHOP', 'EXORCIST'])
    }),
    shaolin: Object.freeze({
      id: 'shaolin', name: 'MASTER BO', playable: true,
      archetype: 'Balanced All-Rounder', classTag: 'SHAOLIN MONK', weightClass: 'MIDDLEWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 4, recovery: 4 }),
      gimmick: '68PX BO-STAFF · POLE-VAULT KICKS · STAFF AIR-LAUNCH',
      passiveName: 'Shaolin Pole-Vault',
      passiveDesc: 'Fluid kung-fu master whirling a long Bo-staff — stamps it into the floor to launch swinging vault kicks & rising air-kicks!',
      homeStage: 'CLOUD TEMPLE', homeStageId: 'kyoto',
      superName: '1000-STRIKE CYCLONE!',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['SHAOLIN', 'GRANDMASTER', 'WUKONG'])
    }),
    kaze: Object.freeze({
      id: 'kaze', name: 'KAZE', playable: true,
      archetype: 'Lightweight Agile', classTag: 'TWIN-KUNAI RONIN', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 4, recovery: 4 }),
      gimmick: 'TWIN KUNAIS · SURGICAL SLASH PATTERNS · GALE COMBOS',
      passiveName: 'Wind-Step Precision',
      passiveDesc: 'Wandering twin-kunai ronin chaining surgical multi-angle blade patterns, gale cross-cuts, and lethal wind-step finishers!',
      homeStage: 'BAMBOO COURTYARD', homeStageId: 'bamboo',
      superName: 'TEMPEST THOUSAND KUNAIS!',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['RONIN', 'GALE', 'ECLIPSE'])
    }),
    batter: Object.freeze({
      id: 'batter', name: 'SLUGGER CASEY', playable: true,
      archetype: 'Balanced All-Rounder', classTag: 'HOME-RUN SLUGGER', weightClass: 'MIDWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 5, recovery: 3 }),
      gimmick: 'HOME-RUN BAT TIPPER · FASTBALL PITCH · GRAND SLAM',
      passiveName: 'Sweetspot Barrel',
      passiveDesc: 'Bat barrel sweetspot hits crack like a Smash Home-Run Bat with massive launch power, plus blazing fastball pitches!',
      homeStage: 'SANDLOT DIAMOND', homeStageId: 'kyoto',
      superName: 'WALK-OFF GRAND SLAM!',
      recoveryGrade: 'B+ / B',
      sketchLabels: Object.freeze(['SLUGGER', 'ALL-STAR', 'PINCH HIT'])
    }),
    buster: Object.freeze({
      id: 'buster', name: 'CLOUDBLADE', playable: true,
      archetype: 'Balanced All-Rounder', classTag: 'BUSTER SAMURAI', weightClass: 'MIDWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 5, recovery: 3 }),
      gimmick: 'COLOSSAL BUSTER SWORD · LIMIT BREAK GAUGE · CLIMHAZZARD',
      passiveName: 'Limit Break',
      passiveDesc: 'Deliberate samurai footwork wielding a colossal Buster Sword — fill Limit Gauge via combat or Special to unleash Limit Break!',
      homeStage: 'REACTOR BRIDGE', homeStageId: 'mesa',
      superName: 'OMNISLASH LIMIT BREAK!',
      recoveryGrade: 'B+ / A-',
      sketchLabels: Object.freeze(['SOLDIER', 'RONIN', 'ADVENT'])
    }),
    aegis: Object.freeze({
      id: 'aegis', name: 'SIR AEGIS', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'SHIELD KNIGHT', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 3, power: 4, recovery: 3 }),
      gimmick: 'PASSIVE PROJECTILE SHIELD · SHIELD BASH · SWORD WEAVE',
      passiveName: 'Hylian Bastion',
      passiveDesc: 'Heavy heater shield automatically blocks frontal projectiles while standing or walking, pairing shield punches with crisp blade cuts!',
      homeStage: 'BASTION GATE', homeStageId: 'kyoto',
      superName: 'AEGIS FORTRESS BREAKER!',
      recoveryGrade: 'B / B',
      sketchLabels: Object.freeze(['TEMPLAR', 'GUARDIAN', 'CRUSADER'])
    }),
    lancer: Object.freeze({
      id: 'lancer', name: 'SIR LANCE', playable: true,
      archetype: 'Bait-and-Punish', classTag: 'JOUST KNIGHT', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 4, power: 4, recovery: 4 }),
      gimmick: 'GREAT-LANCE TIPPER · TOURNAMENT CHARGE · DRAGOON LEAP',
      passiveName: 'Tournament Tipper',
      passiveDesc: 'Noble jousting knight skewering foes at extreme horizontal range with his Great-Lance tipper and soaring Dragoon strikes!',
      homeStage: 'TOURNAMENT LISTS', homeStageId: 'mesa',
      superName: 'ROYAL GRAND JOUST!',
      recoveryGrade: 'A- / A',
      sketchLabels: Object.freeze(['JOUSTER', 'DRAGOON', 'ROYAL'])
    }),
    noir: Object.freeze({
      id: 'noir', name: 'MARV NOIR', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'SIN CITY BRAWLER', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 3, power: 5, recovery: 3 }),
      gimmick: 'STARK INK RAIN · SELECTIVE CRIMSON · ALLEY REVOLVER',
      passiveName: 'Basin City Grit',
      passiveDesc: 'Frank Miller high-contrast monochrome brawler shrugging off punishment in stark white rain with crimson-pop brutal finishers!',
      homeStage: 'BASIN CITY ALLEY', homeStageId: 'rooftop',
      superName: 'THE HARD GOODBYE!',
      recoveryGrade: 'B / B-',
      sketchLabels: Object.freeze(['DETECTIVE', 'ENFORCER', 'RAINCOAT'])
    }),
    sniper: Object.freeze({
      id: 'sniper', name: 'DEADEYE', playable: true,
      archetype: 'Technical Zoner', classTag: 'LASER SNIPER', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 4, power: 5, recovery: 3 }),
      gimmick: 'LIVE TARGET-LOCK LASER · 4 SNIPE PATTERNS · ORBITAL MARK',
      passiveName: 'Live Optic Tracking',
      passiveDesc: 'Red targeting laser tracks the opponent live across ground snipes, anti-air sky-locks, prone tripod piercers, and ricochet shots!',
      homeStage: 'CLOCKTOWER PERCH', homeStageId: 'rooftop',
      superName: 'ORBITAL TRI-LASER KILLSHOT!',
      recoveryGrade: 'B+ / B+',
      sketchLabels: Object.freeze(['GHILLIE', 'RECON', 'OVERWATCH'])
    }),
    kingpin: Object.freeze({
      id: 'kingpin', name: 'THE KINGPIN', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'CRIME TITAN', weightClass: 'SUPER HEAVY',
      stats: Object.freeze({ weight: 5, speed: 2, power: 5, recovery: 2 }),
      gimmick: 'COLOSSAL 1.38x MASS · TOUGH-GUY ARMOR · DIAMOND CANE',
      passiveName: 'Tough Guy Armor',
      passiveDesc: 'Towering underworld monolith whose Tough-Guy super armor shrugs off weak pokes before crushing foes with bear-hug slams & thunderclaps!',
      homeStage: 'PENTHOUSE VAULT', homeStageId: 'mesa',
      superName: 'EMPIRE UNDERWORLD CRUSH!',
      recoveryGrade: 'C+ / B-',
      sketchLabels: Object.freeze(['WHITE SUIT', 'BLACK SUIT', 'CRIME LORD'])
    }),
    whip: Object.freeze({
      id: 'whip', name: 'VEX CHAIN', playable: true,
      archetype: 'Technical Zoner', classTag: 'CHAIN-SICKLE MASTER', weightClass: 'MIDWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 4, recovery: 4 }),
      gimmick: 'MULTI-ANGLE CHAIN WHIP · TIPPER SNAP · BOOMERANG SICKLE',
      passiveName: 'Disjointed Chain Mastery',
      passiveDesc: 'Belmont/Min-Min inspired long-range kusarigama specialist weaving horizontal, diagonal, overhead, and wave-whip patterns with lethal tippers!',
      homeStage: 'BELFRY CHAINS', homeStageId: 'rooftop',
      superName: 'GRAND CHAIN TEMPEST!',
      recoveryGrade: 'A / A',
      sketchLabels: Object.freeze(['HUNTER', 'SHINOBI', 'PHANTOM'])
    }),
    breacher: Object.freeze({
      id: 'breacher', name: 'SGT. BREACH', playable: true,
      archetype: 'Heavyweight Bruiser', classTag: 'RIOT SOLDIER', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 3, power: 5, recovery: 3 }),
      gimmick: 'BREACH SHOTGUN · STUN FLASHBANG · RIOT RAM CHARGE',
      passiveName: 'Ballistic Entry',
      passiveDesc: 'Heavy tactical breacher kicking down defenses with pump shotgun blasts, stunning flashbang lobs, and armored door-ram charges!',
      homeStage: 'BREACH HOUSE', homeStageId: 'mesa',
      superName: 'FLASH & CLEAR BREACH!',
      recoveryGrade: 'B / B',
      sketchLabels: Object.freeze(['SWAT', 'JUGGERNAUT', 'VANGUARD'])
    }),
    demoman: Object.freeze({
      id: 'demoman', name: 'SAPPER BOOM', playable: true,
      archetype: 'Technical Zoner', classTag: 'DEMO SOLDIER', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 3, power: 5, recovery: 4 }),
      gimmick: 'REMOTE C4 SATCHEL · RPG BAZOOKA · ROCKET-JUMP',
      passiveName: 'Snake-Style C4 Trapper',
      passiveDesc: 'Plant blinking C4 mines anywhere on stage with Special and detonate remotely at will, backed by RPG blasts and Rocket-Jump recovery!',
      homeStage: 'MUNITIONS DEPOT', homeStageId: 'mesa',
      superName: 'CARPET BOMBARDMENT!',
      recoveryGrade: 'A / A-',
      sketchLabels: Object.freeze(['SAPPER', 'GRENADIER', 'DEMOLITION'])
    }),
    recon: Object.freeze({
      id: 'recon', name: 'GHOST OPS', playable: true,
      archetype: 'Lightweight Agile', classTag: 'SPEC-OPS SOLDIER', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 4, recovery: 4 }),
      gimmick: 'NVG KARAMBIT · HOVERING STRIKE DRONE · AIRSTRIKE',
      passiveName: 'Tactical Drone Overwatch',
      passiveDesc: 'Night-vision covert operative deploying a smart hovering Strike Drone to suppress lanes while chaining razor-fast karambit CQC!',
      homeStage: 'BLACKSITE ROOF', homeStageId: 'rooftop',
      superName: 'DANGER CLOSE AIRSTRIKE!',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['NVG OPS', 'STEALTH', 'COVERT'])
    }),
    elektra: Object.freeze({
      id: 'elektra', name: 'ELEKTRA', playable: true,
      archetype: 'Lightweight Agile', classTag: 'CRIMSON ASSASSIN', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 4, recovery: 5 }),
      gimmick: 'TWIN 3-PRONG SAI · CRIMSON RIBBONS · SAI-SPIN DRILL',
      passiveName: 'Assassin Acrobatics',
      passiveDesc: 'Lethal crimson-bandana assassin weaving reverse-grip twin sai parries, spinning sai-drills, scissor-dives, and razor twin-sai throws!',
      homeStage: 'CRIMSON ROOFTOP', homeStageId: 'rooftop',
      superName: 'CRIMSON SAI EXECUTION!',
      recoveryGrade: 'S / A+',
      sketchLabels: Object.freeze(['CRIMSON', 'SHADOW', 'HAND'])
    }),
    samus: Object.freeze({
      id: 'samus', name: 'SAMUS INK', playable: true,
      archetype: 'Technical Zoner', classTag: 'BOUNTY HUNTER', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 3, power: 5, recovery: 5 }),
      gimmick: 'STORABLE CHARGE SHOT · MORPH BALL BOMBS · SCREW ATTACK · ZAIR',
      passiveName: 'Varia Suit Arsenal',
      passiveDesc: 'Faithful Smash Bounty Hunter: store Charge Shot across movement, bomb-jump with Morph Ball Bombs, Grapple Beam Zair & Screw Attack!',
      homeStage: 'CRATERIA DECK', homeStageId: 'mesa',
      superName: 'ZERO LASER OVERDRIVE!',
      recoveryGrade: 'S / S',
      sketchLabels: Object.freeze(['VARIA', 'GRAVITY', 'DARK SUIT'])
    }),
    yogamom: Object.freeze({
      id: 'yogamom', name: 'YOGA MOM', playable: true,
      archetype: 'Unconventional Wildcard', classTag: 'WII FIT TRAINER', weightClass: 'MIDWEIGHT',
      stats: Object.freeze({ weight: 3, speed: 4, power: 4, recovery: 4 }),
      gimmick: 'DEEP BREATHING HEAL+BUFF · HEADER BALL · SUN SALUTATION',
      passiveName: 'Deep Breathing Aura',
      passiveDesc: 'Serene Wii Fit yoga master: Deep Breathing heals -6% & ignites a speed/power aura, paired with Header volleyball spikes & yoga hitboxes!',
      homeStage: 'SUNLIT STUDIO', homeStageId: 'kyoto',
      superName: 'WII FIT SILHOUETTE WAVE!',
      recoveryGrade: 'A+ / A',
      sketchLabels: Object.freeze(['STUDIO', 'SUNRISE', 'ZEN MASTER'])
    }),
    balrog: Object.freeze({
      id: 'balrog', name: 'BRICK', playable: false,
      archetype: 'Heavyweight Bruiser', classTag: 'BRUISER', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 3, power: 5, recovery: 2 }),
      gimmick: 'BRAWL PIT RUSH · IRON KNUCKLES · HAYMAKER',
      passiveName: 'Iron Chin',
      passiveDesc: 'Forward rush punches shrug off light pokes with heavy ring-out power.',
      homeStage: 'THE BRAWL PIT', homeStageId: 'balrog',
      superName: 'BRAWL PIT HAYMAKER',
      recoveryGrade: 'C+ / B-',
      sketchLabels: Object.freeze(['BRAWLER', 'CHAMP', 'BARE-KNUCKLE'])
    }),
    vega: Object.freeze({
      id: 'vega', name: 'SHEAR', playable: false,
      archetype: 'Lightweight Agile', classTag: 'AGILE', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 3, recovery: 4 }),
      gimmick: 'BOWIE BLADE LUNGE · CANYON VAULT · TEMPEST',
      passiveName: 'Razor Footwork',
      passiveDesc: 'Blistering air agility paired with long disjointed bowie-blade pokes.',
      homeStage: 'RED MESA GORGE', homeStageId: 'vega',
      superName: 'BOWIE BLADE TEMPEST',
      recoveryGrade: 'A- / A',
      sketchLabels: Object.freeze(['BANDIT', 'DUELIST', 'OUTLAW'])
    }),
    sagat: Object.freeze({
      id: 'sagat', name: 'KEYSTONE', playable: false,
      archetype: 'Heavyweight Bruiser', classTag: 'BRUISER', weightClass: 'SUPER HEAVY',
      stats: Object.freeze({ weight: 5, speed: 2, power: 5, recovery: 3 }),
      gimmick: 'TIGER VOLLEY · STEAM UPPERCUT · CANYON BREAKER',
      passiveName: 'Locomotive Pressure',
      passiveDesc: 'High-low zoning paired with colossal rising anti-air uppercuts.',
      homeStage: 'KEYSTONE MINE', homeStageId: 'sagat',
      superName: 'TIGER CANYON BREAKER',
      recoveryGrade: 'B- / C+',
      sketchLabels: Object.freeze(['FOREMAN', 'IRONCLAD', 'TITAN'])
    }),
    bison: Object.freeze({
      id: 'bison', name: 'VELLUM', playable: false,
      archetype: 'Bait-and-Punish', classTag: 'BAIT & PUNISH', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 4, power: 5, recovery: 4 }),
      gimmick: 'PRESS CRUSHER · SCISSOR ADVANCE · HEADLINE',
      passiveName: 'Editorial Veto',
      passiveDesc: 'Punishes reckless neutral with sweeping horizontal crusher pressure.',
      homeStage: 'THE COUNTY PRESS', homeStageId: 'bison',
      superName: 'HEADLINE CRUSHER',
      recoveryGrade: 'B+ / A',
      sketchLabels: Object.freeze(['EDITOR', 'MAGNATE', 'PRESS LORD'])
    }),
    inkgoblin: Object.freeze({
      id: 'inkgoblin', name: 'SCRIBBLE IMP', playable: false,
      archetype: 'Swarm Rushdown', classTag: 'ENEMY · IMP', weightClass: 'FEATHERWEIGHT',
      stats: Object.freeze({ weight: 1, speed: 5, power: 2, recovery: 4 }),
      gimmick: 'PENCIL DAGGER · INK SPIT · SWARM LEAP',
      passiveName: 'Paper Gremlin',
      passiveDesc: 'Tiny relentless ink imp that swarms fast but flies far when launched.',
      homeStage: 'SCRIBBLE ALLEY', homeStageId: 'kyoto',
      superName: 'DOODLE FRENZY!',
      recoveryGrade: 'B+ / B',
      sketchLabels: Object.freeze(['IMP', 'SCRIBBLE', 'GREMLIN'])
    }),
    bouncer: Object.freeze({
      id: 'bouncer', name: 'IRON BOUNCER', playable: false,
      archetype: 'Super-Heavy Tank', classTag: 'ENEMY · TANK', weightClass: 'SUPER-HEAVY',
      stats: Object.freeze({ weight: 5, speed: 2, power: 5, recovery: 2 }),
      gimmick: 'STANCHION SLAM · ARMORED TACKLE · VIP CHECK',
      passiveName: 'No Entry',
      passiveDesc: 'Tough-body armor shrugs off light attacks during heavy swings.',
      homeStage: 'VIP DOOR', homeStageId: 'rooftop',
      superName: 'VIP EJECTION!',
      recoveryGrade: 'C+ / C',
      sketchLabels: Object.freeze(['BOUNCER', 'BODYGUARD', 'BRUTE'])
    }),
    shadowink: Object.freeze({
      id: 'shadowink', name: 'INK PHANTOM', playable: false,
      archetype: 'Shadow Assassin', classTag: 'ENEMY · ASSASSIN', weightClass: 'LIGHTWEIGHT',
      stats: Object.freeze({ weight: 2, speed: 5, power: 4, recovery: 4 }),
      gimmick: 'TWIN SCYTHES · SHADOW DART · BLINK SLASH',
      passiveName: 'Wet Ink',
      passiveDesc: 'Swift dark silhouette with razor twin-scythe cross slashes.',
      homeStage: 'SHADOW MARGIN', homeStageId: 'mesa',
      superName: 'ECLIPSE SEVER!',
      recoveryGrade: 'A- / B+',
      sketchLabels: Object.freeze(['PHANTOM', 'WRAITH', 'SHADE'])
    }),
    boss_king: Object.freeze({
      id: 'boss_king', name: 'KING BLOT', playable: false,
      archetype: 'Boss · Ink Monarch', classTag: 'BOSS · MONARCH', weightClass: 'SUPER-HEAVY',
      stats: Object.freeze({ weight: 5, speed: 3, power: 5, recovery: 3 }),
      gimmick: 'FOUNTAIN SCEPTER · ROYAL INK BOMB · CAPE SLAM',
      passiveName: 'Sovereign Ink',
      passiveDesc: 'Armored royal scepter slams & lobbed ink bombs. Enrages on final stock!',
      homeStage: 'CROWN OF INK', homeStageId: 'rooftop',
      superName: 'ROYAL INK FLOOD!',
      recoveryGrade: 'B / B',
      sketchLabels: Object.freeze(['MONARCH', 'TYRANT', 'EMPEROR'])
    }),
    boss_mecha: Object.freeze({
      id: 'boss_mecha', name: 'TITAN MK-IV', playable: false,
      archetype: 'Boss · Mecha Goliath', classTag: 'BOSS · MECHA', weightClass: 'SUPER-HEAVY',
      stats: Object.freeze({ weight: 5, speed: 2, power: 5, recovery: 3 }),
      gimmick: 'ROCKET CLAMP · PLASMA VOLLEY · QUAKESTOMP',
      passiveName: 'Iron Reactor',
      passiveDesc: 'Colossal scrap mecha with heavy armor & twin plasma bolts.',
      homeStage: 'SCRAP FOUNDRY', homeStageId: 'mesa',
      superName: 'OVERDRIVE CANNON!',
      recoveryGrade: 'B / B-',
      sketchLabels: Object.freeze(['MK-IV', 'IRONCLAD', 'COLOSSUS'])
    }),
    boss_reaper: Object.freeze({
      id: 'boss_reaper', name: 'LORD ERASER', playable: false,
      archetype: 'Final Boss · Lord Eraser', classTag: 'FINAL BOSS', weightClass: 'HEAVYWEIGHT',
      stats: Object.freeze({ weight: 4, speed: 4, power: 5, recovery: 5 }),
      gimmick: 'SCYTHE-RULER · ERASER WAVE · TOTAL WIPE',
      passiveName: 'Blank Page',
      passiveDesc: 'Master of the Sketchbook wielding a giant Scythe-Ruler blade.',
      homeStage: 'FINAL ERASURE', homeStageId: 'rooftop',
      superName: 'TOTAL ERASURE!!',
      recoveryGrade: 'A / A',
      sketchLabels: Object.freeze(['ERASER', 'REAPER', 'VOID'])
    })
  });

  // ---------------------------------------------------------------------------
  // 5. Complete 11-Fighter + 4-Boss Up-B Recovery & Ledge Personality Matrix
  //    (RESEARCH_MECHANICS.md §D.3)
  // ---------------------------------------------------------------------------
  function makeRecovery(id, spec) {
    return Object.freeze({
      id,
      moveAnim: 'uprec_' + id,
      invulStart: 0,
      invulEnd: 0,
      helpless: true,
      glide: false,
      glideFallMul: 1.0,
      tetherRange: 0,
      maxTethers: 0,
      hopHelpless: true,
      omniLedgeSnap: true,
      ledgeSnapFrame: 14,
      armorPct: 0,
      armorStart: 0,
      armorEnd: 0,
      steerableDeg: 18,
      hitstop: 6,
      hitboxRange: 42,
      ...spec
    });
  }

  const RECOVERY_PROFILES = Object.freeze({
    ryu: makeRecovery('ryu', {
      name: 'BATON-COPTER / BADGE UPPER',
      startup: 6, active: 11, recovery: 20,
      vyBoost: 10.2, vxBoost: 3.1, vertGainPx: 142, horizReachPx: 74,
      damage: 11, angle: 82, bkb: 48, kbg: 76,
      invulStart: 4, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 0,
      ledgeQuirk: 'Hangs by one hand while keeping his coffee mug steady by his side!'
    }),
    honda: makeRecovery('honda', {
      name: 'FRAG RECOIL BLAST',
      startup: 9, active: 8, recovery: 22,
      vyBoost: 10.2, vxBoost: 3.8, vertGainPx: 132, horizReachPx: 92,
      damage: 14, angle: 260, bkb: 52, kbg: 88, hitstop: 8,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 0,
      ledgeQuirk: 'Performs strict military pull-ups on the cliff edge!'
    }),
    blanka: makeRecovery('blanka', {
      name: 'PREDATOR TAIL-VAULT',
      startup: 8, active: 10, recovery: 20,
      vyBoost: 10.2, vxBoost: 4.8, vertGainPx: 134, horizReachPx: 118,
      damage: 12, angle: 50, bkb: 46, kbg: 78, steerableDeg: 35,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 0,
      ledgeQuirk: 'Digs claws cleanly into the stone lip with its scorpion tail coiled below!'
    }),
    guile: makeRecovery('guile', {
      name: 'FIESTA CORKSCREW FLIP',
      startup: 6, active: 11, recovery: 19,
      vyBoost: 10.0, vxBoost: 3.7, vertGainPx: 138, horizReachPx: 88,
      damage: 11, angle: 75, bkb: 46, kbg: 74,
      invulStart: 4, invulEnd: 6,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 0,
      ledgeQuirk: 'Clings calmly by one hand with his guitar slung low across his back!'
    }),
    ken: makeRecovery('ken', {
      name: 'RIB-COPTER SPIN',
      startup: 7, active: 13, recovery: 18,
      vyBoost: 10.1, vxBoost: 4.3, vertGainPx: 148, horizReachPx: 106,
      damage: 9, angle: 70, bkb: 40, kbg: 68,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 0,
      ledgeQuirk: 'Rattling skeletal fingers hook onto the stone edge while legs dangle!'
    }),
    chunli: makeRecovery('chunli', {
      name: 'BAKERY UMBRELLA UPDRAFT',
      startup: 8, active: 9, recovery: 16,
      vyBoost: 8.8, vxBoost: 4.0, vertGainPx: 136, horizReachPx: 130,
      damage: 8, angle: 85, bkb: 38, kbg: 60, hitstop: 5,
      invulStart: 0, invulEnd: 0,
      helpless: false, glide: true, glideFallMul: 0.68, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Grips the stone lip cleanly with her weighted coin-bag dangling neatly below!'
    }),
    zangief: makeRecovery('zangief', {
      name: 'SLUMP LARIAT HEAVE',
      startup: 10, active: 12, recovery: 24,
      vyBoost: 9.6, vxBoost: 2.9, vertGainPx: 112, horizReachPx: 72,
      damage: 15, angle: 45, bkb: 56, kbg: 86, hitstop: 7,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 13,
      armorPct: 10, armorStart: 6, armorEnd: 14,
      ledgeQuirk: 'Clings heavily with both hands as his beanie tilts over his brow!'
    }),
    dhalsim: makeRecovery('dhalsim', {
      name: 'WHEELCHAIR TURBO THRUSTER',
      startup: 10, active: 13, recovery: 21,
      vyBoost: 8.9, vxBoost: 4.8, vertGainPx: 146, horizReachPx: 128,
      damage: 12, angle: 210, bkb: 44, kbg: 72, steerableDeg: 45,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 0,
      ledgeQuirk: 'Clamps his telescoping robo-arm onto the cliff lip while the wheelchair hangs level below!'
    }),
    nib: makeRecovery('nib', {
      name: 'RISING IAIDO CRANE SLASH',
      startup: 7, active: 10, recovery: 22,
      vyBoost: 10.3, vxBoost: 3.4, vertGainPx: 140, horizReachPx: 82,
      damage: 13, angle: 80, bkb: 50, kbg: 84, tipperSweetspot: true,
      invulStart: 4, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 0,
      ledgeQuirk: 'Steadies himself cleanly on the cliff lip with samurai composure!'
    }),
    bored: makeRecovery('bored', {
      name: 'GOING UP! (ELEVATOR POP)',
      startup: 5, active: 9, recovery: 13,
      vyBoost: 9.8, vxBoost: 4.1, vertGainPx: 146, horizReachPx: 112,
      damage: 7, angle: 85, bkb: 38, kbg: 56, hitstop: 5,
      invulStart: 5, invulEnd: 11,
      helpless: false, glide: true, glideFallMul: 0.70, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Dangles deadpan by one hand while casually checking his wristwatch!'
    }),
    robber: makeRecovery('robber', {
      name: 'GRAPPLING-ROPE TETHER',
      startup: 7, active: 8, recovery: 18,
      vyBoost: 8.8, vxBoost: 4.1, vertGainPx: 165, horizReachPx: 148, fallbackHopPx: 94,
      damage: 0, angle: 70, bkb: 0, kbg: 0, hitstop: 0,
      invulStart: 0, invulEnd: 0,
      helpless: false, hopHelpless: true, glide: false,
      tetherRange: 118, maxTethers: 2,
      omniLedgeSnap: true, ledgeSnapFrame: 7, armorPct: 0,
      ledgeQuirk: 'Peeks stealthily over the cliff edge clutching his $ loot sack below!'
    }),
    neo: makeRecovery('neo', {
      name: 'DOCKING THRUSTER',
      startup: 6, active: 10, recovery: 15,
      vyBoost: 9.4, vxBoost: 4.2, vertGainPx: 155, horizReachPx: 145,
      damage: 8, angle: 82, bkb: 40, kbg: 62, hitstop: 5,
      invulStart: 4, invulEnd: 9,
      helpless: false, glide: true, glideFallMul: 0.66, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Locks politely onto the ledge with blinking OLED battery indicator!'
    }),
    bolt: makeRecovery('bolt', {
      name: 'TANK PRESSURE JET',
      startup: 8, active: 10, recovery: 21,
      vyBoost: 10.0, vxBoost: 3.6, vertGainPx: 148, horizReachPx: 105,
      damage: 12, angle: 265, bkb: 48, kbg: 82, hitstop: 7,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 0,
      ledgeQuirk: 'Hangs motionless by one hand while the pressurized tank swings below.'
    }),
    kuro: makeRecovery('kuro', {
      name: 'RISING DRAGON UPPER',
      startup: 6, active: 11, recovery: 20,
      vyBoost: 10.4, vxBoost: 3.4, vertGainPx: 162, horizReachPx: 98,
      damage: 12, angle: 82, bkb: 50, kbg: 82, hitstop: 6,
      invulStart: 4, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 11, armorPct: 0,
      ledgeQuirk: 'Grips the cliff lip with disciplined fingertip tension as headband trails flutter!'
    }),
    roller: makeRecovery('roller', {
      name: 'ROULETTE SPIN LIFT',
      startup: 7, active: 12, recovery: 19,
      vyBoost: 10.0, vxBoost: 4.1, vertGainPx: 158, horizReachPx: 124,
      damage: 10, angle: 74, bkb: 44, kbg: 72, hitstop: 6,
      invulStart: 4, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 0,
      ledgeQuirk: 'Dangles desperately with poker chips spilling out of his pocket!'
    }),
    bubba: makeRecovery('bubba', {
      name: 'SHOVEL POLE-VAULT',
      startup: 8, active: 10, recovery: 21,
      vyBoost: 10.3, vxBoost: 3.9, vertGainPx: 162, horizReachPx: 118,
      damage: 13, angle: 78, bkb: 50, kbg: 84, hitstop: 7,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 6, armorStart: 4, armorEnd: 10,
      ledgeQuirk: 'Hooks his steel shovel blade over the cliff lip while dangling cleanly!'
    }),
    janitor: makeRecovery('janitor', {
      name: 'O2 JETPACK THRUST',
      startup: 5, active: 10, recovery: 14,
      vyBoost: 9.2, vxBoost: 4.5, vertGainPx: 168, horizReachPx: 164,
      damage: 8, angle: 76, bkb: 38, kbg: 60, hitstop: 5,
      invulStart: 4, invulEnd: 8,
      helpless: false, glide: true, glideFallMul: 0.58, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Floats gently beside the cliff lip refilling his twin O2 jetpack tanks!'
    }),
    bride: makeRecovery('bride', {
      name: 'CRIMSON CRANE ASCENT',
      startup: 6, active: 11, recovery: 20,
      vyBoost: 10.4, vxBoost: 3.8, vertGainPx: 164, horizReachPx: 116,
      damage: 12, angle: 78, bkb: 48, kbg: 82, hitstop: 6,
      invulStart: 4, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 0, tipperSweetspot: true,
      ledgeQuirk: 'Balances razor-poised at the ledge with her Hanzo blade angled down!'
    }),
    ash: makeRecovery('ash', {
      name: 'CHAINSAW GRAPPLE RIP',
      startup: 8, active: 11, recovery: 22,
      vyBoost: 9.9, vxBoost: 3.6, vertGainPx: 150, horizReachPx: 104,
      damage: 13, angle: 76, bkb: 50, kbg: 82, hitstop: 7,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 6, armorStart: 5, armorEnd: 12,
      ledgeQuirk: 'Hooks his revving chainsaw teeth straight into the cliff edge!'
    }),
    rocky: makeRecovery('rocky', {
      name: 'STEPS SHORYU UPPER',
      startup: 7, active: 11, recovery: 21,
      vyBoost: 10.1, vxBoost: 3.3, vertGainPx: 152, horizReachPx: 96,
      damage: 13, angle: 82, bkb: 52, kbg: 84, hitstop: 7,
      invulStart: 4, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 6, armorStart: 5, armorEnd: 11,
      ledgeQuirk: 'Clings toughly with one oversized boxing glove while bouncing on his toes!'
    }),
    knight: makeRecovery('knight', {
      name: 'FLAIL HELI-LIFT',
      startup: 8, active: 12, recovery: 22,
      vyBoost: 9.9, vxBoost: 3.6, vertGainPx: 150, horizReachPx: 106,
      damage: 13, angle: 76, bkb: 50, kbg: 82, hitstop: 7,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 8, armorStart: 5, armorEnd: 12,
      ledgeQuirk: 'Clanks his bucket helmet against the stone ledge while clutching his chain!'
    }),
    news: makeRecovery('news', {
      name: 'GLIDER BROADSHEET',
      startup: 6, active: 10, recovery: 15,
      vyBoost: 9.4, vxBoost: 4.5, vertGainPx: 158, horizReachPx: 152,
      damage: 8, angle: 80, bkb: 38, kbg: 62, hitstop: 5,
      invulStart: 4, invulEnd: 8,
      helpless: false, glide: true, glideFallMul: 0.64, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Hangs neatly with a rolled newspaper tucked under his chin!'
    }),
    caveman: makeRecovery('caveman', {
      name: 'PREHISTORIC LEAP',
      startup: 9, active: 11, recovery: 23,
      vyBoost: 10.2, vxBoost: 3.5, vertGainPx: 154, horizReachPx: 102,
      damage: 14, angle: 78, bkb: 54, kbg: 86, hitstop: 8,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 10, armorStart: 5, armorEnd: 12,
      ledgeQuirk: 'Grips the rock ledge caveman-style sniffing the dirt!'
    }),
    swatter: makeRecovery('swatter', {
      name: 'SWATTER WING-FLAP',
      startup: 6, active: 11, recovery: 15,
      vyBoost: 9.6, vxBoost: 4.3, vertGainPx: 156, horizReachPx: 146,
      damage: 8, angle: 82, bkb: 38, kbg: 64, hitstop: 5,
      invulStart: 4, invulEnd: 8,
      helpless: false, glide: true, glideFallMul: 0.66, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Hangs by one hand while frantically swatting an annoying fly off the ledge!'
    }),
    ronin: makeRecovery('ronin', {
      name: 'TSUBAME RISING BLADE',
      startup: 7, active: 10, recovery: 18,
      vyBoost: 10.2, vxBoost: 4.1, vertGainPx: 162, horizReachPx: 122,
      damage: 12, angle: 76, bkb: 48, kbg: 80, hitstop: 7,
      invulStart: 4, invulEnd: 9,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 0,
      ledgeQuirk: 'Poised one-hand grip keeping his long katana level and dignified!'
    }),
    axeman: makeRecovery('axeman', {
      name: 'GREAT-AXE HELI-SPIN',
      startup: 9, active: 12, recovery: 22,
      vyBoost: 9.8, vxBoost: 3.7, vertGainPx: 150, horizReachPx: 110,
      damage: 14, angle: 74, bkb: 52, kbg: 84, hitstop: 8,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 8, armorStart: 5, armorEnd: 12,
      ledgeQuirk: 'Hooks his giant axe blade right over the cliff lip and dangles off the handle!'
    }),
    monkey: makeRecovery('monkey', {
      name: 'VINE-WHIP SPRING',
      startup: 6, active: 11, recovery: 17,
      vyBoost: 10.6, vxBoost: 4.6, vertGainPx: 176, horizReachPx: 136,
      damage: 11, angle: 78, bkb: 44, kbg: 76, hitstop: 6,
      invulStart: 3, invulEnd: 8,
      helpless: false, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Hangs cheekily off the cliff edge by his curled prehensile tail!'
    }),
    ninja: makeRecovery('ninja', {
      name: 'SMOKE-POOF WARP CUT',
      startup: 5, active: 10, recovery: 17,
      vyBoost: 10.7, vxBoost: 4.8, vertGainPx: 178, horizReachPx: 142,
      damage: 12, angle: 74, bkb: 46, kbg: 78, hitstop: 6,
      invulStart: 2, invulEnd: 9,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Drives both twin daggers straight into the cliff stone!'
    }),
    paladin: makeRecovery('paladin', {
      name: 'VALIANT ASCENSION',
      startup: 8, active: 12, recovery: 21,
      vyBoost: 10.0, vxBoost: 3.9, vertGainPx: 156, horizReachPx: 116,
      damage: 14, angle: 78, bkb: 52, kbg: 84, hitstop: 8,
      invulStart: 4, invulEnd: 9,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 11, armorPct: 10, armorStart: 4, armorEnd: 11,
      ledgeQuirk: 'Anchors his armored gauntlets steadily onto the rampart stone!'
    }),
    priest: makeRecovery('priest', {
      name: 'ASCENSION MIRACLE',
      startup: 6, active: 12, recovery: 18,
      vyBoost: 10.6, vxBoost: 4.3, vertGainPx: 172, horizReachPx: 132,
      damage: 11, angle: 82, bkb: 44, kbg: 76, hitstop: 6,
      invulStart: 3, invulEnd: 9,
      helpless: false, glide: true, glideFallMul: 0.56, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 9, armorPct: 0,
      ledgeQuirk: 'Levitates serenely above the precipice in a ring of halo light!'
    }),
    shaolin: makeRecovery('shaolin', {
      name: 'BO-STAFF HELICOPTER',
      startup: 6, active: 13, recovery: 19,
      vyBoost: 10.7, vxBoost: 4.4, vertGainPx: 174, horizReachPx: 134,
      damage: 12, angle: 80, bkb: 48, kbg: 82, hitstop: 6,
      invulStart: 3, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 9, armorPct: 0,
      ledgeQuirk: 'Hooks his long hardwood Bo-staff cleanly over the temple stone!'
    }),
    kaze: makeRecovery('kaze', {
      name: 'WHIRLWIND STEP',
      startup: 5, active: 12, recovery: 18,
      vyBoost: 10.9, vxBoost: 4.8, vertGainPx: 176, horizReachPx: 140,
      damage: 12, angle: 78, bkb: 46, kbg: 82, hitstop: 6,
      invulStart: 2, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Locks both twin kunais cleanly into the ledge mortar!'
    }),
    batter: makeRecovery('batter', {
      name: 'POP-FLY BAT VAULT',
      startup: 6, active: 11, recovery: 19,
      vyBoost: 10.3, vxBoost: 4.1, vertGainPx: 158, horizReachPx: 122,
      damage: 13, angle: 78, bkb: 48, kbg: 84, hitstop: 7,
      invulStart: 3, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 0,
      ledgeQuirk: 'Hooks his slugger bat over the home-plate lip!'
    }),
    buster: makeRecovery('buster', {
      name: 'CLIMHAZZARD',
      startup: 7, active: 12, recovery: 21,
      vyBoost: 10.4, vxBoost: 3.7, vertGainPx: 160, horizReachPx: 116,
      damage: 14, angle: 78, bkb: 52, kbg: 88, hitstop: 7,
      invulStart: 3, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 11, armorPct: 6,
      ledgeQuirk: 'Drives his colossal Buster Sword into the cliff edge to hoist up!'
    }),
    aegis: makeRecovery('aegis', {
      name: 'AEGIS SKY-BASH',
      startup: 7, active: 11, recovery: 21,
      vyBoost: 9.9, vxBoost: 3.6, vertGainPx: 146, horizReachPx: 108,
      damage: 13, angle: 76, bkb: 50, kbg: 84, hitstop: 7,
      invulStart: 4, invulEnd: 9,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 11, armorPct: 10, armorStart: 4, armorEnd: 12,
      ledgeQuirk: 'Plants his kite shield firmly onto the rampart stone!'
    }),
    lancer: makeRecovery('lancer', {
      name: 'DRAGOON SKY-LANCE',
      startup: 7, active: 12, recovery: 20,
      vyBoost: 10.6, vxBoost: 4.3, vertGainPx: 168, horizReachPx: 132,
      damage: 13, angle: 74, bkb: 50, kbg: 86, hitstop: 7,
      invulStart: 3, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 6,
      ledgeQuirk: 'Vaults cleanly onto the ledge using his steel Great-Lance!'
    }),
    noir: makeRecovery('noir', {
      name: 'ALLEYWAY UPPER',
      startup: 7, active: 11, recovery: 21,
      vyBoost: 9.8, vxBoost: 3.7, vertGainPx: 146, horizReachPx: 110,
      damage: 14, angle: 78, bkb: 52, kbg: 86, hitstop: 7,
      invulStart: 3, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 11, armorPct: 8,
      ledgeQuirk: 'Hauls himself back onto the wet Basin City pavement!'
    }),
    sniper: makeRecovery('sniper', {
      name: 'RECOIL GRAPPLE-LINE',
      startup: 6, active: 10, recovery: 18,
      vyBoost: 10.1, vxBoost: 4.3, vertGainPx: 156, horizReachPx: 132,
      damage: 11, angle: 74, bkb: 44, kbg: 76, hitstop: 6,
      invulStart: 3, invulEnd: 7,
      helpless: false, glide: true, glideFallMul: 0.68, tetherRange: 105, maxTethers: 1,
      omniLedgeSnap: true, ledgeSnapFrame: 9, armorPct: 0,
      ledgeQuirk: 'Fires a rappelling grapple hook cleanly onto the high perch!'
    }),
    kingpin: makeRecovery('kingpin', {
      name: 'SEISMIC CANE LEAP',
      startup: 9, active: 12, recovery: 24,
      vyBoost: 9.5, vxBoost: 3.1, vertGainPx: 132, horizReachPx: 94,
      damage: 16, angle: 76, bkb: 58, kbg: 90, hitstop: 8,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 13, armorPct: 14, armorStart: 4, armorEnd: 14,
      ledgeQuirk: 'Crushes the cliff corner under his colossal grip!'
    }),
    whip: makeRecovery('whip', {
      name: 'CHAIN-HOOK TETHER',
      startup: 6, active: 11, recovery: 18,
      vyBoost: 10.2, vxBoost: 4.2, vertGainPx: 160, horizReachPx: 142,
      damage: 12, angle: 78, bkb: 46, kbg: 80, hitstop: 6,
      invulStart: 3, invulEnd: 7,
      helpless: false, glide: false, tetherRange: 128, maxTethers: 2,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Lashes his iron chain-sickle around the cliff lip for a Belmont tether snap!'
    }),
    breacher: makeRecovery('breacher', {
      name: 'BREACH THRUST RAM',
      startup: 7, active: 11, recovery: 21,
      vyBoost: 9.9, vxBoost: 3.8, vertGainPx: 148, horizReachPx: 114,
      damage: 14, angle: 76, bkb: 50, kbg: 84, hitstop: 7,
      invulStart: 3, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 11, armorPct: 10, armorStart: 4, armorEnd: 12,
      ledgeQuirk: 'Hooks his ballistic breach-shield straight over the edge!'
    }),
    demoman: makeRecovery('demoman', {
      name: 'ROCKET-JUMP BLAST',
      startup: 7, active: 11, recovery: 20,
      vyBoost: 10.8, vxBoost: 4.5, vertGainPx: 176, horizReachPx: 136,
      damage: 14, angle: 82, bkb: 52, kbg: 84, hitstop: 7,
      invulStart: 3, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 0,
      ledgeQuirk: 'Blasts an RPG straight downward to rocket-jump onto the deck!'
    }),
    recon: makeRecovery('recon', {
      name: 'COVERT ZIP-ASCENT',
      startup: 5, active: 11, recovery: 18,
      vyBoost: 10.7, vxBoost: 4.7, vertGainPx: 174, horizReachPx: 142,
      damage: 11, angle: 78, bkb: 44, kbg: 78, hitstop: 6,
      invulStart: 3, invulEnd: 8,
      helpless: false, glide: true, glideFallMul: 0.65, tetherRange: 108, maxTethers: 1,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Drone-assisted tactical zip-line snaps cleanly to the cliff!'
    }),
    elektra: makeRecovery('elektra', {
      name: 'CRIMSON SAI SPIRAL',
      startup: 5, active: 12, recovery: 18,
      vyBoost: 11.0, vxBoost: 4.9, vertGainPx: 182, horizReachPx: 146,
      damage: 12, angle: 80, bkb: 46, kbg: 82, hitstop: 6,
      invulStart: 2, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 8, armorPct: 0,
      ledgeQuirk: 'Drives both crimson-taped sai cleanly into the ledge stone!'
    }),
    samus: makeRecovery('samus', {
      name: 'SCREW ATTACK',
      startup: 4, active: 13, recovery: 20,
      vyBoost: 10.7, vxBoost: 4.0, vertGainPx: 178, horizReachPx: 138,
      damage: 14, angle: 84, bkb: 52, kbg: 88, hitstop: 7,
      invulStart: 2, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 124, maxTethers: 2,
      omniLedgeSnap: true, ledgeSnapFrame: 9, armorPct: 0,
      ledgeQuirk: 'Electric plasma Screw Attack + long-range Grapple Beam ledge tether!'
    }),
    yogamom: makeRecovery('yogamom', {
      name: 'SUPER HOOP',
      startup: 6, active: 13, recovery: 18,
      vyBoost: 10.8, vxBoost: 4.4, vertGainPx: 180, horizReachPx: 138,
      damage: 10, angle: 84, bkb: 44, kbg: 74, hitstop: 5,
      invulStart: 3, invulEnd: 7,
      helpless: false, glide: true, glideFallMul: 0.66, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 9, armorPct: 0,
      ledgeQuirk: 'Spins twin glowing hula hoops skyward with effortless studio poise!'
    }),
    // 4 Circuit Bosses
    balrog: makeRecovery('balrog', {
      name: 'TURNBUCKLE UPPER',
      startup: 8, active: 11, recovery: 22,
      vyBoost: 9.7, vxBoost: 3.3, vertGainPx: 120, horizReachPx: 80,
      damage: 13, angle: 78, bkb: 52, kbg: 76,
      invulStart: 0, invulEnd: 0,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 13,
      armorPct: 8, armorStart: 6, armorEnd: 12,
      ledgeQuirk: 'Hooks both gloved wrists firmly over the cliff edge!'
    }),
    vega: makeRecovery('vega', {
      name: 'CANYON BLADE VAULT',
      startup: 7, active: 10, recovery: 20,
      vyBoost: 10.1, vxBoost: 4.5, vertGainPx: 142, horizReachPx: 112,
      damage: 11, angle: 65, bkb: 44, kbg: 68, steerableDeg: 30,
      invulStart: 4, invulEnd: 8,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 11, armorPct: 0,
      ledgeQuirk: 'Anchors cleanly onto the stone ledge with poised balance!'
    }),
    sagat: makeRecovery('sagat', {
      name: 'STEAM TIGER RISER',
      startup: 8, active: 12, recovery: 24,
      vyBoost: 10.2, vxBoost: 3.2, vertGainPx: 132, horizReachPx: 76,
      damage: 14, angle: 82, bkb: 56, kbg: 82,
      invulStart: 5, invulEnd: 9,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 13,
      armorPct: 6, armorStart: 5, armorEnd: 11,
      ledgeQuirk: 'Grips the cliff lip steadily with both broad hands!'
    }),
    bison: makeRecovery('bison', {
      name: 'INK-PRESS TORPEDO',
      startup: 8, active: 12, recovery: 21,
      vyBoost: 9.6, vxBoost: 4.6, vertGainPx: 130, horizReachPx: 116,
      damage: 12, angle: 55, bkb: 50, kbg: 74, steerableDeg: 28,
      invulStart: 5, invulEnd: 10,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 0,
      ledgeQuirk: 'Hangs calmly with austere posture along the cliff wall!'
    }),
    inkgoblin: makeRecovery('inkgoblin', {
      name: 'SCRIBBLE SPRING',
      startup: 6, active: 10, recovery: 17,
      vyBoost: 10.2, vxBoost: 4.2, vertGainPx: 134, horizReachPx: 104,
      damage: 8, angle: 76, bkb: 38, kbg: 66,
      invulStart: 4, invulEnd: 7,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 0,
      ledgeQuirk: 'Clings with manic tiny pencil claws!'
    }),
    bouncer: makeRecovery('bouncer', {
      name: 'VIP SHOULDER HEAVE',
      startup: 9, active: 12, recovery: 24,
      vyBoost: 9.6, vxBoost: 3.1, vertGainPx: 124, horizReachPx: 76,
      damage: 14, angle: 78, bkb: 54, kbg: 84,
      invulStart: 5, invulEnd: 9,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 13, armorPct: 10, armorStart: 5, armorEnd: 12,
      ledgeQuirk: 'Hoists his massive shoulders right back over the rope!'
    }),
    shadowink: makeRecovery('shadowink', {
      name: 'SHADOW BLINK',
      startup: 6, active: 10, recovery: 18,
      vyBoost: 10.4, vxBoost: 4.4, vertGainPx: 136, horizReachPx: 112,
      damage: 11, angle: 72, bkb: 44, kbg: 74,
      invulStart: 3, invulEnd: 9,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 0,
      ledgeQuirk: 'Dissolves into wet ink along the cliff edge!'
    }),
    boss_king: makeRecovery('boss_king', {
      name: 'ROYAL SCEPTER RISE',
      startup: 8, active: 12, recovery: 22,
      vyBoost: 10.1, vxBoost: 3.6, vertGainPx: 132, horizReachPx: 92,
      damage: 14, angle: 80, bkb: 54, kbg: 84,
      invulStart: 4, invulEnd: 9,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 10, armorStart: 5, armorEnd: 12,
      ledgeQuirk: 'Hooks his royal scepter over the stone lip!'
    }),
    boss_mecha: makeRecovery('boss_mecha', {
      name: 'TITAN THRUSTER JET',
      startup: 8, active: 13, recovery: 22,
      vyBoost: 10.2, vxBoost: 4.2, vertGainPx: 134, horizReachPx: 106,
      damage: 14, angle: 72, bkb: 52, kbg: 84,
      invulStart: 4, invulEnd: 10,
      helpless: true, glide: false, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 12, armorPct: 12, armorStart: 5, armorEnd: 13,
      ledgeQuirk: 'Clamps onto the cliff edge with twin steel pistons!'
    }),
    boss_reaper: makeRecovery('boss_reaper', {
      name: 'VOID ERASER TELEPORT',
      startup: 6, active: 11, recovery: 18,
      vyBoost: 10.5, vxBoost: 4.8, vertGainPx: 140, horizReachPx: 122,
      damage: 13, angle: 74, bkb: 50, kbg: 82,
      invulStart: 3, invulEnd: 10,
      helpless: false, glide: true, glideFallMul: 0.66, tetherRange: 0,
      omniLedgeSnap: true, ledgeSnapFrame: 10, armorPct: 6, armorStart: 4, armorEnd: 10,
      ledgeQuirk: 'Floats eerily over the margin line!'
    })
  });

  // ---------------------------------------------------------------------------
  // 6. Dedicated Combo Chains, Deliberate 2-Hit Signatures, Contextual Moves,
  //    5-Way Aerials & Anti-Infinite Juggle Decay (COMBO_DATA & COMBO_ROUTES)
  // ---------------------------------------------------------------------------
  const COMBO_DATA = Object.freeze({
    // Strict hit/block-only cancel matrix (ZERO whiff cancelling!)
    TRANSITIONS: Object.freeze({
      L1:       Object.freeze({ onHit: Object.freeze(['L2', 'TILT_FWD', 'TILT_UP', 'TILT_DOWN', 'SPECIAL', 'SUPER']), onBlock: Object.freeze(['L2', 'TILT_DOWN']), minCancel: 3 }),
      L2:       Object.freeze({ onHit: Object.freeze(['L3', 'LAUNCHER', 'HEAVY_FWD', 'SWEEP', 'SPECIAL', 'SUPER']),   onBlock: Object.freeze(['L3']),              minCancel: 3 }),
      L3:       Object.freeze({ onHit: Object.freeze(['SPECIAL', 'SUPER']),                                           onBlock: Object.freeze([]),                  minCancel: 4 }),
      LAUNCHER: Object.freeze({ onHit: Object.freeze(['JUMP_CANCEL', 'SPECIAL', 'SUPER']),                            onBlock: Object.freeze([]),                  minCancel: 4 }),
      AIR_1:    Object.freeze({ onHit: Object.freeze(['AIR_2', 'AIR_UP', 'METEOR_SPIKE', 'UP_B']),                    onBlock: Object.freeze([]),                  minCancel: 3 }),
      AIR_2:    Object.freeze({ onHit: Object.freeze(['AIR_FINISHER', 'METEOR_SPIKE']),                               onBlock: Object.freeze([]),                  minCancel: 4 })
    }),

    // Dedicated per-step combo moves (deliberate, rhythmic Smash cadence!)
    CHAINS: Object.freeze({
      L1: Object.freeze({
        id: 'L1', moveAnim: 'jab_1', start: 9, active: 4, recovery: 16,
        hitstop: 3, blockstop: 3, stepPx: 4, damage: 5, angle: 361, bkb: 16, kbg: 45,
        minCancel: 6, level: 'mid', blockLocked: false, range: 38
      }),
      L2: Object.freeze({
        id: 'L2', moveAnim: 'jab_2_cross', start: 11, active: 4, recovery: 19,
        hitstop: 4, blockstop: 3, stepPx: 6, damage: 6, angle: 361, bkb: 20, kbg: 50,
        minCancel: 6, level: 'mid', blockLocked: false, range: 42
      }),
      L3: Object.freeze({
        id: 'L3', moveAnim: 'jab_3_finish', start: 14, active: 5, recovery: 28,
        hitstop: 6, blockstop: 4, stepPx: 8, damage: 9, angle: 35, bkb: 44, kbg: 72,
        minCancel: 7, level: 'mid', blockLocked: true, finisher: true, range: 46
      }),
      HEAVY_FWD: Object.freeze({
        id: 'HEAVY_FWD', moveAnim: 'fwd_heavy', start: 15, active: 6, recovery: 30,
        hitstop: 7, blockstop: 5, stepPx: 7, damage: 14, angle: 38, bkb: 42, kbg: 98,
        minCancel: 8, level: 'mid', blockLocked: true, range: 48
      }),
      LAUNCHER: Object.freeze({
        id: 'LAUNCHER', moveAnim: 'launcher_upper', start: 13, active: 5, recovery: 27,
        hitstop: 6, blockstop: 5, stepPx: 3, damage: 9, angle: 82, bkb: 42, kbg: 75,
        minCancel: 6, level: 'mid', jumpCancelOnHit: true, blockLocked: true, range: 42
      }),
      LOW_TRIP: Object.freeze({
        id: 'LOW_TRIP', moveAnim: 'low_trip', start: 11, active: 5, recovery: 21,
        hitstop: 4, blockstop: 4, stepPx: 5, damage: 7, angle: 20, bkb: 32, kbg: 55,
        minCancel: 6, level: 'low', blockLocked: false, range: 44
      }),
      OVERHEAD_SLAM: Object.freeze({
        id: 'OVERHEAD_SLAM', moveAnim: 'overhead_slam', start: 15, active: 6, recovery: 31,
        hitstop: 7, blockstop: 5, stepPx: 4, damage: 12, angle: 42, bkb: 46, kbg: 88,
        minCancel: 8, level: 'high', blockLocked: true, mixupMeterBonus: 14, range: 46
      })
    }),

    // Named combo routes shared across Combat FSM, AI & Move List UI
    ROUTES: Object.freeze([
      Object.freeze({ id: 'jab_chain',       name: '3-HIT INK CHAIN',     input: 'L -> L -> L',                    steps: Object.freeze(['L1', 'L2', 'L3']) }),
      Object.freeze({ id: 'light_heavy',     name: 'HEAVY KILL CONFIRM',  input: 'L -> L -> FWD+H',                steps: Object.freeze(['L1', 'L2', 'HEAVY_FWD']) }),
      Object.freeze({ id: 'launcher_juggle', name: 'AIR SPIKE JUGGLE',    input: 'L -> UP+P -> JUMP -> U-AIR -> D-AIR', steps: Object.freeze(['L1', 'LAUNCHER', 'UAIR', 'DAIR']) }),
      Object.freeze({ id: 'low_high_mixup',  name: 'FRONTIER MIXUP',      input: 'DOWN+K -> BACK+P',               steps: Object.freeze(['LOW_TRIP', 'OVERHEAD_SLAM']) }),
      Object.freeze({ id: 'saloon_barrage',  name: 'SALOON BARRAGE',      input: 'P -> P -> K',                    steps: Object.freeze(['L1', 'L2', 'HEAVY_FWD']) }),
      Object.freeze({ id: 'high_noon',       name: 'HIGH-NOON HAYMAKER',  input: 'K -> K -> P',                    steps: Object.freeze(['L1', 'L2', 'HEAVY_FWD']) }),
      Object.freeze({ id: 'quick_draw',      name: 'QUICK-DRAW LAUNCH',   input: 'P -> K -> P',                    steps: Object.freeze(['L1', 'L2', 'LAUNCHER']) }),
      Object.freeze({ id: 'spur_cyclone',    name: 'SPUR CYCLONE',        input: 'K -> P -> K',                    steps: Object.freeze(['L1', 'L2', 'L3']) })
    ]),

    // ALL 11 PLAYABLE FIGHTERS — deliberate, readable, slightly slower 2-hit signature moves with balanced damage & dodgeable Beat 2!
    MULTI2_MOVES: Object.freeze({
      chunli: Object.freeze({
        fighter: 'chunli', slot: 'p:fwd', moveAnim: 'granny_bag_swing', name: 'DOUBLE-SWING GROCERY BAG',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 21, recovery: 26,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 68, hit1Bkb: 24, hit1Kbg: 22,
        hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 132
      }),
      guile: Object.freeze({
        fighter: 'guile', slot: 'p:fwd', moveAnim: 'mariachi_guitar_swing', name: 'DOBLE ENCORE STRUM',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 21, recovery: 26,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 65, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 38, hit2Bkb: 30, hit2Kbg: 128
      }),
      nib: Object.freeze({
        fighter: 'nib', slot: 'p:fwd', moveAnim: 'hashi_iaido_thrust', name: 'TWIN-CHOPSTICK CROSS CUT',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 20, recovery: 25,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 70, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 35, hit2Bkb: 30, hit2Kbg: 130
      }),
      robber: Object.freeze({
        fighter: 'robber', slot: 'p:fwd', moveAnim: 'robber_sack_whip', name: 'DOUBLE-HEFT LOOT SWING',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 16, active: 21, recovery: 27,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 36, hit2Bkb: 34, hit2Kbg: 134
      }),
      blanka: Object.freeze({
        fighter: 'blanka', slot: 'p:fwd', moveAnim: 'alien_claw_pounce', name: 'TWIN-CLAW REND',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 20, recovery: 24,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 62, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 38, hit2Bkb: 28, hit2Kbg: 126
      }),
      ken: Object.freeze({
        fighter: 'ken', slot: 'p:fwd', moveAnim: 'skel_femur_smash', name: 'CLACK-CLACK FEMUR SWING',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 20, recovery: 24,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 28, hit2Kbg: 128
      }),
      ryu: Object.freeze({
        fighter: 'ryu', slot: 'p:fwd', moveAnim: 'cop_haymaker', name: 'ONE-TWO PRECINCT CROSS',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 20, recovery: 25,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 134
      }),
      honda: Object.freeze({
        fighter: 'honda', slot: 'p:back', moveAnim: 'soldier_butt_smash', name: 'BARREL-SWEEP & STOCK SLAM',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 16, active: 21, recovery: 27,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 68, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 35, hit2Bkb: 36, hit2Kbg: 138
      }),
      zangief: Object.freeze({
        fighter: 'zangief', slot: 'p:fwd', moveAnim: 'slump_timber_fall', name: 'DOUBLE TIMBER HEAVE',
        multiHit: 2, multi: 16, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 17, active: 22, recovery: 28,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 72, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 144
      }),
      dhalsim: Object.freeze({
        fighter: 'dhalsim', slot: 'p:fwd', moveAnim: 'hawk_rocket_punch', name: 'TWIN-PISTON JACKHAMMER',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 21, recovery: 26,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 132
      }),
      bored: Object.freeze({
        fighter: 'bored', slot: 'p:fwd', moveAnim: 'bored_chair_smash', name: 'DOUBLE FOLDING-CHAIR WHACK',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 19, recovery: 24,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130
      }),
      neo: Object.freeze({
        fighter: 'neo', slot: 'p:fwd', moveAnim: 'neo_vac_double', name: 'ROBOT HAND ONE-TWO',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 20, recovery: 25,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 65, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 30, hit2Kbg: 128
      }),
      bolt: Object.freeze({
        fighter: 'bolt', slot: 'p:fwd', moveAnim: 'bolt_piston_double', name: 'PNEUMATIC ONE-TWO',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 16, active: 21, recovery: 27,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 34, hit2Bkb: 34, hit2Kbg: 136
      }),
      kuro: Object.freeze({
        fighter: 'kuro', slot: 'p:fwd', moveAnim: 'kuro_karate_double', name: 'SEIKEN DOUBLE THRUST',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 20, recovery: 24,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 132
      }),
      roller: Object.freeze({
        fighter: 'roller', slot: 'p:fwd', moveAnim: 'roller_chip_double', name: 'BRASS KNUCKLE DOUBLE',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 20, recovery: 25,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 38, hit2Bkb: 30, hit2Kbg: 128
      }),
      bubba: Object.freeze({
        fighter: 'bubba', slot: 'p:fwd', moveAnim: 'bubba_shovel_double', name: 'DOUBLE SHOVEL WHACK',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 16, active: 21, recovery: 27,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 35, hit2Bkb: 36, hit2Kbg: 140
      }),
      janitor: Object.freeze({
        fighter: 'janitor', slot: 'p:fwd', moveAnim: 'janitor_mop_double', name: 'MAGNETIC MOP DOUBLE',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 21, recovery: 26,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 68, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 38, hit2Bkb: 30, hit2Kbg: 128
      }),
      bride: Object.freeze({
        fighter: 'bride', slot: 'p:fwd', moveAnim: 'bride_katana_double', name: 'HANZO DOUBLE DRAW',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 20, recovery: 25,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 68, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 35, hit2Bkb: 32, hit2Kbg: 132
      }),
      ash: Object.freeze({
        fighter: 'ash', slot: 'p:fwd', moveAnim: 'ash_saw_double', name: 'GROOVY SAW GRIND',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 16, active: 21, recovery: 27,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 36, hit2Bkb: 34, hit2Kbg: 136
      }),
      rocky: Object.freeze({
        fighter: 'rocky', slot: 'p:fwd', moveAnim: 'rocky_combo_double', name: 'BODY-HEAD ONE-TWO',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 20, recovery: 25,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 34, hit2Kbg: 136
      }),
      knight: Object.freeze({
        fighter: 'knight', slot: 'p:fwd', moveAnim: 'knight_mace_double', name: 'LONG MORGENSTERN DOUBLE FLAIL',
        multiHit: 2, multi: 16, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 17, active: 22, recovery: 28,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 64, hit1Bkb: 24, hit1Kbg: 22,
        hit2Angle: 35, hit2Bkb: 38, hit2Kbg: 142
      }),
      news: Object.freeze({
        fighter: 'news', slot: 'p:fwd', moveAnim: 'news_paper_double', name: 'DOUBLE ROLLED PAPER BAP',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 19, recovery: 24,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 38, hit2Bkb: 30, hit2Kbg: 128
      }),
      caveman: Object.freeze({
        fighter: 'caveman', slot: 'p:fwd', moveAnim: 'cave_stone_double', name: 'DOUBLE FLINT-STONE BASH',
        multiHit: 2, multi: 16, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 17, active: 22, recovery: 28,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 66, hit1Bkb: 24, hit1Kbg: 22,
        hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 144
      }),
      swatter: Object.freeze({
        fighter: 'swatter', slot: 'p:fwd', moveAnim: 'swatter_rapid_flurry', name: 'BUG-HUNT DOUBLE SWAT',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 19, recovery: 23,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 66, hit1Bkb: 18, hit1Kbg: 18,
        hit2Angle: 38, hit2Bkb: 30, hit2Kbg: 128
      }),
      ronin: Object.freeze({
        fighter: 'ronin', slot: 'p:fwd', moveAnim: 'ronin_kesa_double', name: 'KESA-GIRI DOUBLE SLASH',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 20, recovery: 25,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 34, hit2Bkb: 34, hit2Kbg: 136
      }),
      axeman: Object.freeze({
        fighter: 'axeman', slot: 'p:fwd', moveAnim: 'axeman_timber_double', name: 'HEAVY MOMENTUM SPIN-CLEAVE',
        multiHit: 2, multi: 17, beatSplit: 0.48, firstHitstop: 5, hitstop: 8,
        start: 18, active: 23, recovery: 30,
        hit1DmgRatio: 0.32, hit2DmgRatio: 0.44,
        hit1Angle: 64, hit1Bkb: 26, hit1Kbg: 24,
        hit2Angle: 34, hit2Bkb: 40, hit2Kbg: 148
      }),
      monkey: Object.freeze({
        fighter: 'monkey', slot: 'p:fwd', moveAnim: 'monkey_knuckle_double', name: 'JUNGLE BARREL-SLAP DOUBLE',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 19, recovery: 24,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.48,
        hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130
      }),
      ninja: Object.freeze({
        fighter: 'ninja', slot: 'p:fwd', moveAnim: 'ninja_x_scissor', name: 'TWIN-FANG X-SCISSOR',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 19, recovery: 23,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 64, hit1Bkb: 18, hit1Kbg: 18,
        hit2Angle: 34, hit2Bkb: 32, hit2Kbg: 132
      }),
      paladin: Object.freeze({
        fighter: 'paladin', slot: 'p:fwd', moveAnim: 'paladin_broad_double', name: 'STEPMARCH GREATSWORD CLEAVE',
        multiHit: 2, multi: 16, beatSplit: 0.48, firstHitstop: 5, hitstop: 8,
        start: 17, active: 22, recovery: 28,
        hit1DmgRatio: 0.34, hit2DmgRatio: 0.48,
        hit1Angle: 62, hit1Bkb: 24, hit1Kbg: 22,
        hit2Angle: 32, hit2Bkb: 38, hit2Kbg: 146
      }),
      priest: Object.freeze({
        fighter: 'priest', slot: 'p:fwd', moveAnim: 'priest_cross_double', name: 'CONSECRATION DOUBLE CROSS',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 15, active: 20, recovery: 25,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 66, hit1Bkb: 22, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 34, hit2Kbg: 134
      }),
      shaolin: Object.freeze({
        fighter: 'shaolin', slot: 'p:fwd', moveAnim: 'shaolin_whirl_double', name: 'SHAOLIN FIGURE-8 STAFF WHIRL',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 20, recovery: 24,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 34, hit2Bkb: 34, hit2Kbg: 136
      }),
      kaze: Object.freeze({
        fighter: 'kaze', slot: 'p:fwd', moveAnim: 'kaze_crescent_twin', name: 'GALE TWIN-KUNAI CROSS',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 19, recovery: 23,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 64, hit1Bkb: 18, hit1Kbg: 18,
        hit2Angle: 34, hit2Bkb: 33, hit2Kbg: 134
      }),
      batter: Object.freeze({
        fighter: 'batter', slot: 'p:fwd', moveAnim: 'batter_double_swing', name: 'LINE-DRIVE DOUBLE',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 8,
        start: 14, active: 20, recovery: 24,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 142
      }),
      buster: Object.freeze({
        fighter: 'buster', slot: 'p:fwd', moveAnim: 'buster_cross_slash', name: 'BUSTER CROSS-SLASH',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 5, hitstop: 8,
        start: 15, active: 21, recovery: 25,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 144
      }),
      aegis: Object.freeze({
        fighter: 'aegis', slot: 'p:fwd', moveAnim: 'aegis_shield_sword', name: 'SHIELD BASH & CLEAVE',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 5, hitstop: 8,
        start: 15, active: 20, recovery: 25,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.49,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 36, hit2Bkb: 36, hit2Kbg: 138
      }),
      lancer: Object.freeze({
        fighter: 'lancer', slot: 'p:fwd', moveAnim: 'lancer_joust_double', name: 'TWIN TOURNAMENT THRUST',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 8,
        start: 15, active: 20, recovery: 25,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20,
        hit2Angle: 32, hit2Bkb: 38, hit2Kbg: 142
      }),
      noir: Object.freeze({
        fighter: 'noir', slot: 'p:fwd', moveAnim: 'noir_alley_brawl', name: 'BASIN CITY ONE-TWO',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 5, hitstop: 8,
        start: 15, active: 20, recovery: 25,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 142
      }),
      sniper: Object.freeze({
        fighter: 'sniper', slot: 'p:fwd', moveAnim: 'sniper_hip_double', name: 'STOCK-CHECK SNAPSHOT',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 20, recovery: 24,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 34, hit2Bkb: 36, hit2Kbg: 138
      }),
      kingpin: Object.freeze({
        fighter: 'kingpin', slot: 'p:fwd', moveAnim: 'kingpin_double_crush', name: 'UNDERWORLD DOUBLE CLUB',
        multiHit: 2, multi: 16, beatSplit: 0.48, firstHitstop: 5, hitstop: 9,
        start: 17, active: 22, recovery: 28,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 26, hit1Kbg: 24,
        hit2Angle: 34, hit2Bkb: 42, hit2Kbg: 148
      }),
      whip: Object.freeze({
        fighter: 'whip', slot: 'p:fwd', moveAnim: 'whip_twin_lash', name: 'TWIN-SNAP CHAIN WHIP',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 21, recovery: 25,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 32, hit2Bkb: 36, hit2Kbg: 140
      }),
      breacher: Object.freeze({
        fighter: 'breacher', slot: 'p:fwd', moveAnim: 'breacher_ram_blast', name: 'SHIELD RAM & BUCKSHOT',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 5, hitstop: 8,
        start: 15, active: 20, recovery: 26,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 142
      }),
      demoman: Object.freeze({
        fighter: 'demoman', slot: 'p:fwd', moveAnim: 'demoman_rpg_bash', name: 'LAUNCHER CLUB & BLAST',
        multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 5, hitstop: 8,
        start: 15, active: 20, recovery: 26,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22,
        hit2Angle: 36, hit2Bkb: 38, hit2Kbg: 142
      }),
      recon: Object.freeze({
        fighter: 'recon', slot: 'p:fwd', moveAnim: 'recon_karambit_twin', name: 'COVERT KARAMBIT REND',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 19, recovery: 23,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.49,
        hit1Angle: 64, hit1Bkb: 18, hit1Kbg: 18,
        hit2Angle: 34, hit2Bkb: 34, hit2Kbg: 136
      }),
      elektra: Object.freeze({
        fighter: 'elektra', slot: 'p:fwd', moveAnim: 'elektra_sai_flurry', name: 'CRIMSON TWIN-SAI X',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 19, recovery: 23,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 18, hit1Kbg: 18,
        hit2Angle: 34, hit2Bkb: 34, hit2Kbg: 138
      }),
      samus: Object.freeze({
        fighter: 'samus', slot: 'p:fwd', moveAnim: 'samus_grapple_cannon', name: 'GRAPPLE BEAM & CANNON',
        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 8,
        start: 14, active: 20, recovery: 24,
        hit1DmgRatio: 0.35, hit2DmgRatio: 0.50,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 140
      }),
      yogamom: Object.freeze({
        fighter: 'yogamom', slot: 'p:fwd', moveAnim: 'yoga_warrior_double', name: 'WARRIOR II SUN FLOW',
        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7,
        start: 14, active: 19, recovery: 23,
        hit1DmgRatio: 0.36, hit2DmgRatio: 0.49,
        hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20,
        hit2Angle: 36, hit2Bkb: 34, hit2Kbg: 136
      })
    }),

    // Double-Hit Forward Side Kicks (23 of 26 fighters; The Slump, Sgt. Brass & Bubba keep heavy single-boot exceptions!)
    MULTI2_KICKS: Object.freeze({
      ken:     Object.freeze({ fighter: 'ken',     slot: 'k:fwd', moveAnim: 'skel_femur_roundhouse',    multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 30, hit2Kbg: 126 }),
      guile:   Object.freeze({ fighter: 'guile',   slot: 'k:fwd', moveAnim: 'mariachi_spin_heel',       multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 30, hit2Kbg: 128 }),
      nib:     Object.freeze({ fighter: 'nib',     slot: 'k:fwd', moveAnim: 'hashi_roundhouse',         multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 26, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 35, hit2Bkb: 30, hit2Kbg: 130 }),
      ryu:     Object.freeze({ fighter: 'ryu',     slot: 'k:fwd', moveAnim: 'cop_dropkick',             multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130 }),
      chunli:  Object.freeze({ fighter: 'chunli',  slot: 'k:fwd', moveAnim: 'granny_vault_dropkick',    multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 21, recovery: 26, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 66, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130 }),
      blanka:  Object.freeze({ fighter: 'blanka',  slot: 'k:fwd', moveAnim: 'alien_predator_dropkick',  multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 62, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 38, hit2Bkb: 30, hit2Kbg: 128 }),
      robber:  Object.freeze({ fighter: 'robber',  slot: 'k:fwd', moveAnim: 'robber_sack_dropkick',     multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 16, active: 21, recovery: 26, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 132 }),
      bored:   Object.freeze({ fighter: 'bored',   slot: 'k:fwd', moveAnim: 'bored_lazy_roundhouse',    multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 30, hit2Kbg: 126 }),
      dhalsim: Object.freeze({ fighter: 'dhalsim', slot: 'k:fwd', moveAnim: 'hawk_wheelie_burnout',     multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130 }),
      neo:     Object.freeze({ fighter: 'neo',     slot: 'k:fwd', moveAnim: 'neo_servo_kick',           multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 30, hit2Kbg: 128 }),
      bolt:    Object.freeze({ fighter: 'bolt',    slot: 'k:fwd', moveAnim: 'bolt_breach_kick',         multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 16, active: 21, recovery: 26, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 35, hit2Bkb: 32, hit2Kbg: 132 }),
      kuro:    Object.freeze({ fighter: 'kuro',    slot: 'k:fwd', moveAnim: 'kuro_double_mawashi',      multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130 }),
      roller:  Object.freeze({ fighter: 'roller',  slot: 'k:fwd', moveAnim: 'roller_table_kick',        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 30, hit2Kbg: 128 }),
      janitor: Object.freeze({ fighter: 'janitor', slot: 'k:fwd', moveAnim: 'janitor_moon_kick',        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 38, hit2Bkb: 30, hit2Kbg: 128 }),
      bride:   Object.freeze({ fighter: 'bride',   slot: 'k:fwd', moveAnim: 'bride_flip_kick',          multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130 }),
      ash:     Object.freeze({ fighter: 'ash',     slot: 'k:fwd', moveAnim: 'ash_boot_double',          multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 16, active: 21, recovery: 26, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 132 }),
      rocky:   Object.freeze({ fighter: 'rocky',   slot: 'k:fwd', moveAnim: 'rocky_weave_double',       multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 132 }),
      knight:  Object.freeze({ fighter: 'knight',  slot: 'k:fwd', moveAnim: 'knight_sabatons_double',   multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 16, active: 21, recovery: 26, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 24, hit1Kbg: 22, hit2Angle: 36, hit2Bkb: 36, hit2Kbg: 138 }),
      news:    Object.freeze({ fighter: 'news',    slot: 'k:fwd', moveAnim: 'news_scooter_kick',        multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 30, hit2Kbg: 128 }),
      caveman: Object.freeze({ fighter: 'caveman', slot: 'k:fwd', moveAnim: 'cave_stomp_quake',         multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 16, active: 22, recovery: 28, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 66, hit1Bkb: 22, hit1Kbg: 22, hit2Angle: 36, hit2Bkb: 36, hit2Kbg: 138 }),
      swatter: Object.freeze({ fighter: 'swatter', slot: 'k:fwd', moveAnim: 'swatter_slipper_double',   multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 66, hit1Bkb: 18, hit1Kbg: 18, hit2Angle: 38, hit2Bkb: 30, hit2Kbg: 126 }),
      ronin:   Object.freeze({ fighter: 'ronin',   slot: 'k:fwd', moveAnim: 'ronin_foot_sweep_slash',   multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 35, hit2Bkb: 32, hit2Kbg: 132 }),
      axeman:  Object.freeze({ fighter: 'axeman',  slot: 'k:fwd', moveAnim: 'axeman_pole_kick',         multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 16, active: 22, recovery: 28, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 66, hit1Bkb: 24, hit1Kbg: 22, hit2Angle: 36, hit2Bkb: 36, hit2Kbg: 140 }),
      monkey:  Object.freeze({ fighter: 'monkey',  slot: 'k:fwd', moveAnim: 'monkey_acro_double',       multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130 }),
      ninja:   Object.freeze({ fighter: 'ninja',   slot: 'k:fwd', moveAnim: 'ninja_twin_heel',          multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 18, hit1Kbg: 18, hit2Angle: 34, hit2Bkb: 32, hit2Kbg: 132 }),
      paladin: Object.freeze({ fighter: 'paladin', slot: 'k:fwd', moveAnim: 'paladin_gauntlet_march',   multiHit: 2, multi: 16, beatSplit: 0.48, firstHitstop: 5, hitstop: 8, start: 16, active: 21, recovery: 27, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 24, hit1Kbg: 22, hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 142 }),
      priest:  Object.freeze({ fighter: 'priest',  slot: 'k:fwd', moveAnim: 'priest_sandal_double',     multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130 }),
      shaolin: Object.freeze({ fighter: 'shaolin', slot: 'k:fwd', moveAnim: 'shaolin_pole_kick',        multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 21, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 34, hit2Bkb: 36, hit2Kbg: 138 }),
      kaze:    Object.freeze({ fighter: 'kaze',    slot: 'k:fwd', moveAnim: 'kaze_wind_sweep_kick',     multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 18, hit1Kbg: 18, hit2Angle: 34, hit2Bkb: 32, hit2Kbg: 132 }),
      batter:  Object.freeze({ fighter: 'batter',  slot: 'k:fwd', moveAnim: 'batter_steal_slide',       multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 20, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 34, hit2Kbg: 134 }),
      buster:  Object.freeze({ fighter: 'buster',  slot: 'k:fwd', moveAnim: 'buster_spin_kick',         multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 34, hit2Bkb: 36, hit2Kbg: 136 }),
      aegis:   Object.freeze({ fighter: 'aegis',   slot: 'k:fwd', moveAnim: 'aegis_shield_charge',      multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 5, hitstop: 8, start: 15, active: 21, recovery: 26, hit1DmgRatio: 0.36, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 24, hit1Kbg: 22, hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 140 }),
      lancer:  Object.freeze({ fighter: 'lancer',  slot: 'k:fwd', moveAnim: 'lancer_spur_kick',         multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 34, hit2Bkb: 36, hit2Kbg: 138 }),
      noir:    Object.freeze({ fighter: 'noir',    slot: 'k:fwd', moveAnim: 'noir_boot_stomp',          multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 8, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 22, hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 140 }),
      sniper:  Object.freeze({ fighter: 'sniper',  slot: 'k:fwd', moveAnim: 'sniper_roll_kick',         multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 32, hit2Kbg: 130 }),
      kingpin: Object.freeze({ fighter: 'kingpin', slot: 'k:fwd', moveAnim: 'kingpin_shoulder_ram',     multiHit: 2, multi: 16, beatSplit: 0.48, firstHitstop: 5, hitstop: 9, start: 16, active: 22, recovery: 28, hit1DmgRatio: 0.36, hit2DmgRatio: 0.50, hit1Angle: 64, hit1Bkb: 26, hit1Kbg: 24, hit2Angle: 34, hit2Bkb: 42, hit2Kbg: 146 }),
      whip:    Object.freeze({ fighter: 'whip',    slot: 'k:fwd', moveAnim: 'whip_slide_lash',          multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 20, recovery: 24, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 34, hit2Bkb: 34, hit2Kbg: 136 }),
      breacher:Object.freeze({ fighter: 'breacher',slot: 'k:fwd', moveAnim: 'breacher_door_kick',       multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 5, hitstop: 8, start: 15, active: 20, recovery: 26, hit1DmgRatio: 0.36, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 24, hit1Kbg: 22, hit2Angle: 34, hit2Bkb: 38, hit2Kbg: 140 }),
      demoman: Object.freeze({ fighter: 'demoman', slot: 'k:fwd', moveAnim: 'demoman_combat_boot',      multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 15, active: 20, recovery: 25, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 34, hit2Kbg: 134 }),
      recon:   Object.freeze({ fighter: 'recon',   slot: 'k:fwd', moveAnim: 'recon_cqc_sweep',          multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 18, hit1Kbg: 18, hit2Angle: 34, hit2Bkb: 32, hit2Kbg: 132 }),
      elektra: Object.freeze({ fighter: 'elektra', slot: 'k:fwd', moveAnim: 'elektra_acro_scissor',     multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.50, hit1Angle: 64, hit1Bkb: 18, hit1Kbg: 18, hit2Angle: 34, hit2Bkb: 34, hit2Kbg: 136 }),
      samus:   Object.freeze({ fighter: 'samus',   slot: 'k:fwd', moveAnim: 'samus_jet_kick',           multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 20, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 36, hit2Kbg: 136 }),
      yogamom: Object.freeze({ fighter: 'yogamom', slot: 'k:fwd', moveAnim: 'yoga_crescent_pose',       multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 66, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 36, hit2Bkb: 34, hit2Kbg: 134 })
    }),

    // Extra bespoke Double-Hit Combos (Bride, Master Samurai Kensei, Kuro, Monkey, Twin-Blade Ninja, Greatsword Paladin, Priest, Shaolin & Kaze!)
    MULTI2_EXTRA: Object.freeze({
      'bride:p:back':  Object.freeze({ fighter: 'bride',   slot: 'p:back', moveAnim: 'bride_iaido_cleave',   multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 20, recovery: 25, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 68, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 38, hit2Bkb: 34, hit2Kbg: 134 }),
      'bride:p:up':    Object.freeze({ fighter: 'bride',   slot: 'p:up',   moveAnim: 'bride_rising_cut',     multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 82, hit1Bkb: 24, hit1Kbg: 22, hit2Angle: 78, hit2Bkb: 36, hit2Kbg: 118 }),
      'bride:k:up':    Object.freeze({ fighter: 'bride',   slot: 'k:up',   moveAnim: 'bride_crane_kick',     multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 78, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 74, hit2Bkb: 34, hit2Kbg: 116 }),
      'kuro:k:up':     Object.freeze({ fighter: 'kuro',    slot: 'k:up',   moveAnim: 'kuro_crescent_kick',   multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 76, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 70, hit2Bkb: 34, hit2Kbg: 118 }),
      'kuro:k:back':   Object.freeze({ fighter: 'kuro',    slot: 'k:back', moveAnim: 'kuro_back_mule',       multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 34, hit2Bkb: 36, hit2Kbg: 136 }),
      'ronin:p:up':    Object.freeze({ fighter: 'ronin',   slot: 'p:up',   moveAnim: 'ronin_moon_draw',      multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 24, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 80, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 76, hit2Bkb: 36, hit2Kbg: 120 }),
      'monkey:k:up':   Object.freeze({ fighter: 'monkey',  slot: 'k:up',   moveAnim: 'monkey_flip_kick',     multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.36, hit2DmgRatio: 0.48, hit1Angle: 78, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 72, hit2Bkb: 34, hit2Kbg: 120 }),
      'ninja:p:up':    Object.freeze({ fighter: 'ninja',   slot: 'p:up',   moveAnim: 'ninja_lotus_fang',     multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 82, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 76, hit2Bkb: 36, hit2Kbg: 122 }),
      'ninja:p:back':  Object.freeze({ fighter: 'ninja',   slot: 'p:back', moveAnim: 'ninja_shadow_lunge',   multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 32, hit2Bkb: 36, hit2Kbg: 136 }),
      'paladin:p:up':  Object.freeze({ fighter: 'paladin', slot: 'p:up',   moveAnim: 'paladin_sky_arc',      multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 5, hitstop: 8, start: 16, active: 21, recovery: 26, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 80, hit1Bkb: 24, hit1Kbg: 22, hit2Angle: 74, hit2Bkb: 40, hit2Kbg: 128 }),
      'shaolin:p:back':Object.freeze({ fighter: 'shaolin', slot: 'p:back', moveAnim: 'shaolin_dragon_sweep', multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 20, recovery: 24, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 34, hit2Bkb: 36, hit2Kbg: 138 }),
      'kaze:p:up':     Object.freeze({ fighter: 'kaze',    slot: 'p:up',   moveAnim: 'kaze_gale_rise',       multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 82, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 76, hit2Bkb: 36, hit2Kbg: 122 }),
      'kaze:p:back':   Object.freeze({ fighter: 'kaze',    slot: 'p:back', moveAnim: 'kaze_wind_cross',      multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 32, hit2Bkb: 36, hit2Kbg: 136 }),
      'buster:p:up':   Object.freeze({ fighter: 'buster',  slot: 'p:up',   moveAnim: 'buster_clim_arc',      multiHit: 2, multi: 15, beatSplit: 0.48, firstHitstop: 5, hitstop: 8, start: 15, active: 21, recovery: 25, hit1DmgRatio: 0.35, hit2DmgRatio: 0.50, hit1Angle: 82, hit1Bkb: 24, hit1Kbg: 22, hit2Angle: 76, hit2Bkb: 40, hit2Kbg: 130 }),
      'elektra:p:up':  Object.freeze({ fighter: 'elektra', slot: 'p:up',   moveAnim: 'elektra_sai_rise',     multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 13, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.50, hit1Angle: 82, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 76, hit2Bkb: 36, hit2Kbg: 124 }),
      'elektra:p:back':Object.freeze({ fighter: 'elektra', slot: 'p:back', moveAnim: 'elektra_sai_drill',    multiHit: 2, multi: 13, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 13, active: 19, recovery: 23, hit1DmgRatio: 0.35, hit2DmgRatio: 0.50, hit1Angle: 64, hit1Bkb: 20, hit1Kbg: 20, hit2Angle: 32, hit2Bkb: 36, hit2Kbg: 138 }),
      'whip:p:up':     Object.freeze({ fighter: 'whip',    slot: 'p:up',   moveAnim: 'whip_sky_arc',         multiHit: 2, multi: 14, beatSplit: 0.48, firstHitstop: 4, hitstop: 7, start: 14, active: 20, recovery: 24, hit1DmgRatio: 0.35, hit2DmgRatio: 0.49, hit1Angle: 80, hit1Bkb: 22, hit1Kbg: 20, hit2Angle: 74, hit2Bkb: 38, hit2Kbg: 126 })
    }),

    // Contextual Attacks (RESEARCH_MECHANICS.md §D.2)
    CONTEXTUAL: Object.freeze({
      DASH_ATTACK: Object.freeze({
        id: 'dash_attack', moveAnim: 'dash_attack',
        start: 10, active: 6, recovery: 26, hitstop: 7, blockstop: 5,
        momentumMul: 1.25, damage: 11, angle: 45, bkb: 48, kbg: 82,
        blockLocked: true, range: 46
      }),
      PIVOT_BACK_TILT: Object.freeze({
        id: 'pivot_back_tilt', moveAnim: 'pivot_back_tilt',
        windowFrames: 4, start: 8, active: 5, recovery: 18, hitstop: 5, blockstop: 4,
        extraReachPx: 8, damage: 10, angle: 42, bkb: 38, kbg: 76,
        blockLocked: false, range: 52
      }),
      PARRY_RIPOSTE: Object.freeze({
        id: 'parry_riposte', moveAnim: 'parry_riposte',
        windowFrames: 8, start: 7, active: 5, recovery: 16, hitstop: 7, hitstopBonus: 2, blockstop: 5,
        dmgMul: 1.20, damage: 12, angle: 40, bkb: 46, kbg: 84,
        blockLocked: false, range: 48
      }),
      LEDGE_GETUP_ATTACK: Object.freeze({
        id: 'ledge_getup_attack', moveAnim: 'ledge_getup_attack',
        total: 36, invulStart: 1, invulEnd: 20, start: 19, active: 6, recovery: 12,
        hitstop: 5, blockstop: 4, damage: 9, angle: 40, bkb: 55, kbg: 50,
        inlandReachPx: 36, landOffsetPx: 28, blockLocked: true
      })
    }),

    // 5-Way Directional Aerials (RESEARCH_MECHANICS.md §D.2)
    AERIALS: Object.freeze({
      NAIR: Object.freeze({
        id: 'nair', moveAnim: 'air_neutral',
        start: 6, active: 7, recovery: 14, landLag: 6, hitstop: 4, blockstop: 3,
        damage: 7, angle: 50, bkb: 30, kbg: 62, hitfall: true, range: 36
      }),
      FAIR: Object.freeze({
        id: 'fair', moveAnim: 'air_fwd',
        start: 8, active: 5, recovery: 17, landLag: 9, hitstop: 5, blockstop: 4,
        damage: 10, angle: 42, bkb: 38, kbg: 84, hitfall: true, range: 44
      }),
      BAIR: Object.freeze({
        id: 'bair', moveAnim: 'air_back',
        start: 9, active: 5, recovery: 19, landLag: 11, hitstop: 7, blockstop: 5,
        damage: 13, angle: 36, bkb: 46, kbg: 104, hitfall: true, killMove: true, range: 46
      }),
      UAIR: Object.freeze({
        id: 'uair', moveAnim: 'air_up',
        start: 7, active: 6, recovery: 16, landLag: 8, hitstop: 5, blockstop: 4,
        damage: 9, angle: 82, bkb: 38, kbg: 78, hitfall: true, juggle: true, range: 40
      }),
      DAIR: Object.freeze({
        id: 'dair', moveAnim: 'meteor_spike',
        start: 10, active: 5, recovery: 22, landLag: 13, hitstop: 8, blockstop: 5,
        damage: 12, angle: 270, bkb: 42, kbg: 92, hitfall: true, meteor: true, range: 40
      })
    }),

    // Skullgirls-inspired Anti-Infinite Juggle Decay (RESEARCH_MECHANICS.md §D.1)
    JUGGLE_DECAY: Object.freeze({
      dmgScaleByHit: Object.freeze([1.00, 0.92, 0.84, 0.74, 0.65]),
      hit4KbMul: 1.15,
      hit4HitstunMul: 0.88,
      blowoutGroundHit: 5,
      blowoutAirHit: 4,
      blowoutMinKb: 115,
      blowoutAngle: 40,
      superBypassBlowout: true
    })
  });

  // ---------------------------------------------------------------------------
  // 7. Bored Guy ("Mr. Gamestime") Complete Mechanical Kit (RESEARCH_MECHANICS §C.2)
  // ---------------------------------------------------------------------------
  const JUDGE_VERDICTS = Object.freeze({
    1: Object.freeze({
      num: 1, name: 'FORM INCOMPLETE', damage: 3, selfDamage: 6,
      angle: 65, bkb: 18, kbg: 25, hitstop: 3,
      effect: 'self_recoil', sfx: 'bored_sigh',
      desc: '3% dmg to foe + 6% self paper-cut recoil & audible sigh.'
    }),
    2: Object.freeze({
      num: 2, name: 'RE-SUBMIT', damage: 5, selfDamage: 0,
      angle: 15, bkb: 24, kbg: 35, hitstop: 4,
      effect: 'trip_lock', forcedTrip: true, sfx: 'bored_slam',
      desc: 'Low 15 deg trip angle forcing missed-tech jab-lock setup.'
    }),
    3: Object.freeze({
      num: 3, name: 'WRONG WINDOW', damage: 7, selfDamage: 0,
      angle: 40, bkb: 32, kbg: 50, hitstop: 4,
      effect: 'reverse_shred', reverseFacing: true, guardPipDamage: 2, sfx: 'bored_slam',
      desc: 'Reverses opponent facing direction + shreds 2 guard pips.'
    }),
    4: Object.freeze({
      num: 4, name: 'STANDARD PROCESSING', damage: 9, selfDamage: 0,
      angle: 45, bkb: 40, kbg: 68, hitstop: 5,
      effect: 'standard', sfx: 'bored_slam',
      desc: 'Crisp 45 deg diagonal knockback.'
    }),
    5: Object.freeze({
      num: 5, name: 'STAPLER JAM', damage: 12, selfDamage: 0,
      ticks: 3, tickDamage: 4, angle: 55, bkb: 38, kbg: 66, hitstop: 6,
      electric: true, effect: 'stapler_shock', sfx: 'bored_slam',
      desc: '3-tick rapid stapler-buzz shock (3 x 4% = 12% total).'
    }),
    6: Object.freeze({
      num: 6, name: 'DENIED!', damage: 13, selfDamage: 0,
      angle: 40, bkb: 52, kbg: 92, hitstop: 7,
      effect: 'coffee_burst', sfx: 'coffee_splash',
      desc: 'Hot-coffee ink-splatter burst & strong 40 deg launch.'
    }),
    7: Object.freeze({
      num: 7, name: 'APPROVED!', damage: 14, selfDamage: 0,
      healPct: 14, healHp: 14, angle: 45, bkb: 48, kbg: 82, hitstop: 7,
      effect: 'heal_donut', sfx: 'bored_slam',
      desc: 'Heals Bored Guy -14% (+14 HP) and pops a tiny glazed donut!'
    }),
    8: Object.freeze({
      num: 8, name: 'PLEASE HOLD...', damage: 13, selfDamage: 0,
      freezeFrames: 32, angle: 75, bkb: 30, kbg: 45, hitstop: 8,
      effect: 'clipboard_stasis', sfx: 'bored_slam',
      desc: 'Encases opponent in a 32f floating clipboard stasis freeze.'
    }),
    9: Object.freeze({
      num: 9, name: 'NEXT WINDOW!', damage: 28, selfDamage: 0,
      angle: 42, bkb: 65, kbg: 135, hitstop: 12,
      effect: 'homerun_ko', ringBell: true, sfx: 'judge_nine',
      desc: '28% Home-Run blast-zone KO while Bored Guy checks his wristwatch!'
    })
  });

  const BORED_KIT = Object.freeze({
    JUDGE_SPEC: Object.freeze({
      moveAnim: 'bored_judge_stamp',
      start: 14, active: 6, recovery: 26, total: 46,
      antiRepeat: true,
      normalPool: Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]),
      superPool: Object.freeze([6, 7, 8, 9, 9])
    }),
    JUDGE_VERDICTS,
    TAKE_A_NUMBER: Object.freeze({
      moveAnimAbsorb: 'bored_take_number',
      moveAnimRelease: 'bored_now_serving',
      absorbStart: 5,
      absorbActive: 18, // frames 5..22
      absorbMaxHold: 45,
      absorbEndlag: 12,
      maxTickets: 3,
      startTicketNo: 46,
      normalTicketGain: 1,
      heavyTicketGain: 2,
      persistsAcrossStocks: true,
      releaseStart: 6,
      releaseActive: 5,
      releaseRecovery: 24,
      releaseRangePx: 78,
      damageScale: 2.6,
      maxReleaseDamage: 46,
      releaseBkb: 62,
      releaseKbg: 115,
      releaseAngle: 36,
      releaseHitstop: 10,
      breaksFullGuard: true,
      releaseCallout: 'NOW SERVING #48!'
    }),
    OFFICE_DEBRIS: Object.freeze({
      moveAnim: 'bored_debris_flick',
      start: 15,
      intervalFrames: 24,
      maxSequential: 4,
      endlag: 18,
      excludeLastCount: 2,
      props: Object.freeze(['paperclip', 'staple', 'red_pen', 'paper_plane']),
      damage: 6,
      bkb: 24,
      kbg: 42,
      angle: 50,
      hitstop: 4,
      backAimMod: Object.freeze({ vxMul: 0.72, vyMul: 1.18 }),
      fwdAimMod: Object.freeze({ vxMul: 1.24, vyMul: 0.82 }),
      arcs: Object.freeze([
        Object.freeze({ id: 0, label: 'HIGH_LOB',    vx: 1.95, vy: -5.20, g: 0.24, prop: 'paperclip',   vrot: 0.34 }),
        Object.freeze({ id: 1, label: 'MID_ARC',     vx: 2.65, vy: -4.45, g: 0.23, prop: 'staple',      vrot: 0.30 }),
        Object.freeze({ id: 2, label: 'FLAT_FLICK',  vx: 3.45, vy: -3.25, g: 0.21, prop: 'red_pen',     vrot: 0.26 }),
        Object.freeze({ id: 3, label: 'FLOAT_GLIDE', vx: 3.10, vy: -2.10, g: 0.11, prop: 'paper_plane', vrot: 0.06 }),
        Object.freeze({ id: 4, label: 'DEEP_DROP',   vx: 2.25, vy: -4.85, g: 0.26, prop: 'staple',      vrot: 0.38 })
      ])
    }),
    rollJudge(lastNum, isSuper, rng) {
      const rand = typeof rng === 'function' ? rng : Math.random;
      const source = isSuper ? this.JUDGE_SPEC.superPool : this.JUDGE_SPEC.normalPool;
      const pool = source.filter(n => n !== lastNum);
      const list = pool.length ? pool : source;
      const pick = list[Math.floor(rand() * list.length) % list.length];
      return this.JUDGE_VERDICTS[pick] || this.JUDGE_VERDICTS[4];
    },
    pickOfficeDebrisArc(recentIds, rng) {
      const rand = typeof rng === 'function' ? rng : Math.random;
      const excluded = new Set(Array.isArray(recentIds) ? recentIds.slice(-this.OFFICE_DEBRIS.excludeLastCount) : []);
      const candidates = this.OFFICE_DEBRIS.arcs.filter(a => !excluded.has(a.id));
      const pool = candidates.length ? candidates : this.OFFICE_DEBRIS.arcs;
      return pool[Math.floor(rand() * pool.length) % pool.length];
    }
  });

  // ---------------------------------------------------------------------------
  // 8. 4-Tier Human-Like AI Difficulty Profiles (RESEARCH_MECHANICS.md §E.1)
  // ---------------------------------------------------------------------------
  const DIFFICULTY_PROFILES = Object.freeze({
    easy: Object.freeze({
      id: 'easy', label: 'EASY',
      reactionMin: 22, reactionMax: 28,
      thinkMin: 18, thinkMax: 26,
      softmaxTemp: 0.55,
      minComboLen: 1, maxComboLen: 2,
      comboDropRate: 0.45,
      whiffRate: 0.24,
      guardRate: 0.18, parryRate: 0.00,
      habitWeight: 0.00,
      diAccuracy: 0.15,
      recoverySkill: 0.65,
      edgeGuardAggro: 0.05,
      useAirDodgeRecovery: false,
      useLedgeMixup: false
    }),
    normal: Object.freeze({
      id: 'normal', label: 'NORMAL',
      reactionMin: 16, reactionMax: 22,
      thinkMin: 12, thinkMax: 18,
      softmaxTemp: 0.30,
      minComboLen: 2, maxComboLen: 3,
      comboDropRate: 0.22,
      whiffRate: 0.13,
      guardRate: 0.42, parryRate: 0.06,
      habitWeight: 0.15,
      diAccuracy: 0.45,
      recoverySkill: 0.85,
      edgeGuardAggro: 0.25,
      useAirDodgeRecovery: false,
      useLedgeMixup: false
    }),
    hard: Object.freeze({
      id: 'hard', label: 'HARD',
      reactionMin: 12, reactionMax: 17,
      thinkMin: 7, thinkMax: 12,
      softmaxTemp: 0.14,
      minComboLen: 3, maxComboLen: 4,
      comboDropRate: 0.10,
      whiffRate: 0.06,
      guardRate: 0.65, parryRate: 0.16,
      habitWeight: 0.45,
      diAccuracy: 0.75,
      recoverySkill: 0.96,
      edgeGuardAggro: 0.55,
      useAirDodgeRecovery: true,
      useLedgeMixup: true
    }),
    master: Object.freeze({
      id: 'master', label: 'MASTER',
      reactionMin: 10, reactionMax: 14,
      thinkMin: 4, thinkMax: 8,
      softmaxTemp: 0.06,
      minComboLen: 3, maxComboLen: 5,
      comboDropRate: 0.04,
      whiffRate: 0.02,
      guardRate: 0.80, parryRate: 0.28,
      habitWeight: 0.75,
      diAccuracy: 0.92,
      recoverySkill: 0.99,
      edgeGuardAggro: 0.82,
      useAirDodgeRecovery: true,
      useLedgeMixup: true
    })
  });

  // ---------------------------------------------------------------------------
  // 9. Pretty Key Labels & Storage Helpers
  // ---------------------------------------------------------------------------
  const KEY_LABELS = Object.freeze({
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'SPACE',
    Enter: 'ENTER',
    Escape: 'ESC',
    Tab: 'TAB',
    Backspace: 'BKSP',
    Delete: 'DEL',
    Insert: 'INS',
    Home: 'HOME',
    End: 'END',
    PageUp: 'PGUP',
    PageDown: 'PGDN',
    ShiftLeft: 'L-SHIFT',
    ShiftRight: 'R-SHIFT',
    ControlLeft: 'L-CTRL',
    ControlRight: 'R-CTRL',
    AltLeft: 'L-ALT',
    AltRight: 'R-ALT',
    MetaLeft: 'L-META',
    MetaRight: 'R-META',
    CapsLock: 'CAPS',
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backslash: '\\',
    BracketLeft: '[',
    BracketRight: ']',
    Minus: '-',
    Equal: '=',
    Backquote: '`',
    NumpadEnter: 'NUM ↵',
    NumpadAdd: 'NUM +',
    NumpadSubtract: 'NUM -',
    NumpadMultiply: 'NUM *',
    NumpadDivide: 'NUM /',
    NumpadDecimal: 'NUM .'
  });

  function getKeyLabel(code) {
    if (!code || typeof code !== 'string') return '—';
    if (KEY_LABELS[code]) return KEY_LABELS[code];
    if (code.startsWith('Key') && code.length === 4) return code.slice(3).toUpperCase();
    if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
    if (code.startsWith('Numpad') && code.length === 7 && code[6] >= '0' && code[6] <= '9') {
      return 'NUM ' + code[6];
    }
    if (/^F\d{1,2}$/.test(code)) return code;
    return code.toUpperCase();
  }

  function cloneVal(val) {
    if (Array.isArray(val)) return val.map(cloneVal);
    if (val && typeof val === 'object') {
      const out = {};
      for (const k of Object.keys(val)) out[k] = cloneVal(val[k]);
      return out;
    }
    return val;
  }

  function clampNum(v, lo, hi, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  function getStorage() {
    try {
      if (root && root.localStorage) return root.localStorage;
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (_) {}
    return null;
  }

  function storageGet(key) {
    const ls = getStorage();
    if (!ls) return null;
    try { return ls.getItem(key); } catch (_) { return null; }
  }

  function storageSet(key, val) {
    const ls = getStorage();
    if (!ls) return;
    try { ls.setItem(key, val); } catch (_) {}
  }

  function sanitizeKeyArray(arr) {
    if (!Array.isArray(arr)) return null;
    const seen = new Set();
    const clean = [];
    for (const code of arr) {
      if (typeof code === 'string' && code.length > 0 && !seen.has(code)) {
        seen.add(code);
        clean.push(code);
      }
    }
    return clean;
  }

  function sanitizePortControls(rawPort, defPort, usedCodes) {
    const out = {};
    for (const action of ACTION_LIST) {
      const hasSaved = rawPort && Array.isArray(rawPort[action]);
      const src = hasSaved ? rawPort[action] : defPort[action];
      const clean = [];
      for (const code of src) {
        if (typeof code === 'string' && code.length > 0 && !usedCodes.has(code)) {
          usedCodes.add(code);
          clean.push(code);
        }
      }
      out[action] = clean;
    }
    return out;
  }

  function sanitizeSketches(raw) {
    const out = {};
    if (raw && typeof raw === 'object') {
      for (const k of Object.keys(raw)) {
        const idx = Number(raw[k]);
        if (Number.isInteger(idx) && idx >= 0 && idx <= 2) out[k] = idx;
      }
    }
    return out;
  }

  function sanitizeConfig(raw) {
    const base = cloneVal(DEFAULTS);
    if (!raw || typeof raw !== 'object') return base;

    if (raw.audio && typeof raw.audio === 'object') {
      base.audio.master = clampNum(raw.audio.master, 0, 1, DEFAULTS.audio.master);
      base.audio.sfx = clampNum(raw.audio.sfx, 0, 1, DEFAULTS.audio.sfx);
      base.audio.music = clampNum(raw.audio.music, 0, 1, DEFAULTS.audio.music);
      if (typeof raw.audio.sfxMuted === 'boolean') base.audio.sfxMuted = raw.audio.sfxMuted;
      if (typeof raw.audio.musicMuted === 'boolean') base.audio.musicMuted = raw.audio.musicMuted;
    }

    if (raw.visuals && typeof raw.visuals === 'object') {
      if (VALID_ART_MODES.includes(raw.visuals.artMode)) base.visuals.artMode = raw.visuals.artMode;
      if (VALID_IMPACT_STYLES.includes(raw.visuals.impactStyle)) base.visuals.impactStyle = raw.visuals.impactStyle;
      if (VALID_CAMERA_SHAKES.includes(raw.visuals.cameraShake)) base.visuals.cameraShake = raw.visuals.cameraShake;
      if (VALID_CAMERA_ZOOMS.includes(raw.visuals.cameraZoom)) base.visuals.cameraZoom = raw.visuals.cameraZoom;
      base.visuals.cameraZoomScale = clampNum(raw.visuals.cameraZoomScale, 0.75, 1.35, DEFAULTS.visuals.cameraZoomScale);
      if (typeof raw.visuals.offscreenBubbles === 'boolean') base.visuals.offscreenBubbles = raw.visuals.offscreenBubbles;
      if (typeof raw.visuals.highContrast === 'boolean') base.visuals.highContrast = raw.visuals.highContrast;
      if (typeof raw.visuals.reducedMotion === 'boolean') base.visuals.reducedMotion = raw.visuals.reducedMotion;
      const dpr = Number(raw.visuals.dprCap);
      if (VALID_DPR_CAPS.includes(dpr)) base.visuals.dprCap = dpr;
      if (typeof raw.visuals.showPerf === 'boolean') base.visuals.showPerf = raw.visuals.showPerf;
    }

    if (raw.gameplay && typeof raw.gameplay === 'object') {
      if (VALID_DIFFICULTIES.includes(raw.gameplay.difficulty)) base.gameplay.difficulty = raw.gameplay.difficulty;
      const rtw = Number(raw.gameplay.roundsToWin);
      if (VALID_ROUNDS.includes(rtw)) base.gameplay.roundsToWin = rtw;
      if (VALID_RULESETS.includes(raw.gameplay.ruleset)) base.gameplay.ruleset = raw.gameplay.ruleset;
      if (typeof raw.gameplay.ringOutEnabled === 'boolean') base.gameplay.ringOutEnabled = raw.gameplay.ringOutEnabled;
      const sc = Number(raw.gameplay.stockCount);
      if (VALID_STOCKS.includes(sc)) base.gameplay.stockCount = sc;
      if (typeof raw.gameplay.puristCircuit === 'boolean') base.gameplay.puristCircuit = raw.gameplay.puristCircuit;
    }

    if (raw.controls && typeof raw.controls === 'object') {
      const usedCodes = new Set();
      base.controls.p1 = sanitizePortControls(raw.controls.p1, DEFAULTS.controls.p1, usedCodes);
      base.controls.p2 = sanitizePortControls(raw.controls.p2, DEFAULTS.controls.p2, usedCodes);
      base.controls.gamepadDeadzone = clampNum(raw.controls.gamepadDeadzone, 0.10, 0.65, DEFAULTS.controls.gamepadDeadzone);
      if (VALID_GAMEPAD_PRESETS.includes(raw.controls.gamepadPreset)) {
        base.controls.gamepadPreset = raw.controls.gamepadPreset;
      }
    }

    base.sketches = sanitizeSketches(raw.sketches);
    return base;
  }

  function applyLegacyMigration(cfg) {
    let migrated = false;
    const sfxM = storageGet(LEGACY_KEYS.sfxMuted);
    if (sfxM === '1' || sfxM === '0') {
      cfg.audio.sfxMuted = sfxM === '1';
      migrated = true;
    }
    const musM = storageGet(LEGACY_KEYS.musicMuted);
    if (musM === '1' || musM === '0') {
      cfg.audio.musicMuted = musM === '1';
      migrated = true;
    }
    const imp = storageGet(LEGACY_KEYS.impactStyle);
    if (imp && VALID_IMPACT_STYLES.includes(imp)) {
      cfg.visuals.impactStyle = imp;
      migrated = true;
    }
    const mode = storageGet(LEGACY_KEYS.artMode);
    if (mode && VALID_ART_MODES.includes(mode)) {
      cfg.visuals.artMode = mode;
      migrated = true;
    }
    const skRaw = storageGet(LEGACY_KEYS.sketches);
    if (skRaw) {
      try {
        const parsed = JSON.parse(skRaw);
        const clean = sanitizeSketches(parsed);
        if (Object.keys(clean).length) {
          cfg.sketches = clean;
          migrated = true;
        }
      } catch (_) {}
    }
    return migrated;
  }

  // ---------------------------------------------------------------------------
  // 10. Runtime State, Reverse Key Map, Subscribers & Public Store API
  // ---------------------------------------------------------------------------
  let state = cloneVal(DEFAULTS);
  let keyMap = Object.create(null);
  const listeners = new Set();

  function rebuildKeyMap() {
    const next = Object.create(null);
    const ports = ['p1', 'p2'];
    for (let port = 0; port < ports.length; port++) {
      const table = state.controls[ports[port]];
      for (const action of ACTION_LIST) {
        const codes = table[action];
        if (!Array.isArray(codes)) continue;
        for (let i = 0; i < codes.length; i++) {
          const code = codes[i];
          if (code && !next[code]) {
            next[code] = { port, action };
          }
        }
      }
    }
    keyMap = next;
  }

  function persist(mirrorLegacy) {
    try {
      storageSet(STORAGE_KEY, JSON.stringify(state));
      if (mirrorLegacy) {
        storageSet(LEGACY_KEYS.sfxMuted, state.audio.sfxMuted ? '1' : '0');
        storageSet(LEGACY_KEYS.musicMuted, state.audio.musicMuted ? '1' : '0');
        storageSet(LEGACY_KEYS.impactStyle, state.visuals.impactStyle);
        storageSet(LEGACY_KEYS.artMode, state.visuals.artMode);
        storageSet(LEGACY_KEYS.sketches, JSON.stringify(state.sketches));
      }
    } catch (_) {}
  }

  function notify(path, val) {
    for (const fn of listeners) {
      try { fn(state, path, val); } catch (_) {}
    }
  }

  function loadInitial() {
    const saved = storageGet(STORAGE_KEY);
    if (saved) {
      try {
        state = sanitizeConfig(JSON.parse(saved));
      } catch (_) {
        state = cloneVal(DEFAULTS);
        applyLegacyMigration(state);
      }
    } else {
      state = cloneVal(DEFAULTS);
      if (applyLegacyMigration(state)) {
        persist(false);
      }
    }
    rebuildKeyMap();
    return state;
  }

  function get(dotPath) {
    if (!dotPath) return state;
    const parts = String(dotPath).split('.');
    let cur = state;
    for (let i = 0; i < parts.length; i++) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function validateField(dotPath, val) {
    switch (dotPath) {
      case 'audio.master': return clampNum(val, 0, 1, state.audio.master);
      case 'audio.sfx': return clampNum(val, 0, 1, state.audio.sfx);
      case 'audio.music': return clampNum(val, 0, 1, state.audio.music);
      case 'audio.sfxMuted':
      case 'audio.musicMuted':
      case 'visuals.offscreenBubbles':
      case 'visuals.highContrast':
      case 'visuals.reducedMotion':
      case 'visuals.showPerf':
      case 'gameplay.ringOutEnabled':
      case 'gameplay.puristCircuit':
        return !!val;
      case 'visuals.artMode':
        return VALID_ART_MODES.includes(val) ? val : state.visuals.artMode;
      case 'visuals.impactStyle':
        return VALID_IMPACT_STYLES.includes(val) ? val : state.visuals.impactStyle;
      case 'visuals.cameraShake':
        return VALID_CAMERA_SHAKES.includes(val) ? val : state.visuals.cameraShake;
      case 'visuals.cameraZoom':
        return VALID_CAMERA_ZOOMS.includes(val) ? val : state.visuals.cameraZoom;
      case 'visuals.cameraZoomScale':
        return clampNum(val, 0.75, 1.35, state.visuals.cameraZoomScale);
      case 'visuals.dprCap': {
        const n = Number(val);
        return VALID_DPR_CAPS.includes(n) ? n : state.visuals.dprCap;
      }
      case 'gameplay.difficulty':
        return VALID_DIFFICULTIES.includes(val) ? val : state.gameplay.difficulty;
      case 'gameplay.roundsToWin': {
        const n = Number(val);
        return VALID_ROUNDS.includes(n) ? n : state.gameplay.roundsToWin;
      }
      case 'gameplay.ruleset':
        return VALID_RULESETS.includes(val) ? val : state.gameplay.ruleset;
      case 'gameplay.stockCount': {
        const n = Number(val);
        return VALID_STOCKS.includes(n) ? n : state.gameplay.stockCount;
      }
      case 'controls.gamepadDeadzone':
        return clampNum(val, 0.10, 0.65, state.controls.gamepadDeadzone);
      case 'controls.gamepadPreset':
        return VALID_GAMEPAD_PRESETS.includes(val) ? val : state.controls.gamepadPreset;
      default:
        if (dotPath.startsWith('sketches.')) {
          const idx = Math.floor(Number(val));
          return Number.isFinite(idx) ? ((idx % 3) + 3) % 3 : 0;
        }
        if (dotPath.startsWith('controls.p1.') || dotPath.startsWith('controls.p2.')) {
          const clean = sanitizeKeyArray(val);
          return clean !== null ? clean : get(dotPath);
        }
        return val;
    }
  }

  function set(dotPath, val) {
    if (!dotPath || typeof dotPath !== 'string') return undefined;
    const parts = dotPath.split('.');
    if (parts.length < 1) return undefined;

    // Whole-section replacement
    if (parts.length === 1) {
      const sec = parts[0];
      if (!Object.prototype.hasOwnProperty.call(DEFAULTS, sec)) return undefined;
      const merged = cloneVal(state);
      merged[sec] = val;
      state = sanitizeConfig(merged);
      if (sec === 'controls') rebuildKeyMap();
      persist(true);
      notify(sec, state[sec]);
      return state[sec];
    }

    const cleanVal = validateField(dotPath, val);
    let cur = state;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined;
      if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
      cur = cur[k];
    }
    const leaf = parts[parts.length - 1];
    if (leaf === '__proto__' || leaf === 'constructor' || leaf === 'prototype') return undefined;
    cur[leaf] = Array.isArray(cleanVal) ? cleanVal.slice() : cleanVal;

    if (parts[0] === 'controls') rebuildKeyMap();
    persist(true);
    notify(dotPath, cur[leaf]);
    return cur[leaf];
  }

  function resetSection(section) {
    if (!section || section === 'all') {
      state = cloneVal(DEFAULTS);
      rebuildKeyMap();
      persist(true);
      notify('all', state);
      return state;
    }
    if (section === 'controls.p1' || section === 'controls.p2') {
      const pk = section.slice(9);
      state.controls[pk] = cloneVal(DEFAULTS.controls[pk]);
      rebuildKeyMap();
      persist(true);
      notify(section, state.controls[pk]);
      return state.controls[pk];
    }
    if (!Object.prototype.hasOwnProperty.call(DEFAULTS, section)) return undefined;
    state[section] = cloneVal(DEFAULTS[section]);
    if (section === 'controls') rebuildKeyMap();
    persist(true);
    notify(section, state[section]);
    return state[section];
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }

  function resolveKey(code) {
    if (!code || typeof code !== 'string') return null;
    return keyMap[code] || null;
  }

  function normalizePort(port) {
    if (port === 0 || port === '0' || port === 'p1' || port === 'P1') return { key: 'p1', idx: 0 };
    if (port === 1 || port === '1' || port === 'p2' || port === 'P2') return { key: 'p2', idx: 1 };
    return null;
  }

  function bindKey(port, action, code, slotIdx = 0) {
    const p = normalizePort(port);
    if (!p || !ACTION_LIST.includes(action) || typeof code !== 'string' || !code) return null;
    const slot = Math.max(0, Math.floor(Number(slotIdx) || 0));
    const targetList = state.controls[p.key][action];
    const oldCode = slot < targetList.length ? targetList[slot] : null;
    let movedFrom = null;

    // Remove `code` from every action across both ports so conflicts resolve cleanly
    const ports = ['p1', 'p2'];
    for (let pi = 0; pi < ports.length; pi++) {
      const pk = ports[pi];
      const table = state.controls[pk];
      for (const act of ACTION_LIST) {
        const list = table[act];
        const pos = list.indexOf(code);
        if (pos === -1) continue;
        const isSameSlot = pk === p.key && act === action;
        if (!isSameSlot) {
          movedFrom = { port: pi, action: act };
        }
        list.splice(pos, 1);
        // If moving left another action completely unbound, swap in `oldCode` to prevent dead actions
        if (!isSameSlot && list.length === 0 && oldCode && oldCode !== code) {
          list.push(oldCode);
        }
      }
    }

    // Place `code` cleanly in the requested slot without creating sparse holes
    if (slot < targetList.length) {
      targetList[slot] = code;
    } else {
      targetList.push(code);
    }

    // Deduplicate targetList just in case
    const dedup = [];
    for (const c of targetList) {
      if (c && !dedup.includes(c)) dedup.push(c);
    }
    state.controls[p.key][action] = dedup;

    rebuildKeyMap();
    persist(false);
    const changedPath = 'controls.' + p.key + '.' + action;
    notify(changedPath, dedup.slice());
    return { port: p.idx, action, code, replaced: oldCode, movedFrom };
  }

  function unbindKey(port, action, codeOrSlot) {
    const p = normalizePort(port);
    if (!p || !ACTION_LIST.includes(action)) return false;
    const list = state.controls[p.key][action];
    if (list.length <= 1) return false; // Never leave an action with 0 keys
    const idx = typeof codeOrSlot === 'number' ? codeOrSlot : list.indexOf(codeOrSlot);
    if (idx < 0 || idx >= list.length) return false;
    list.splice(idx, 1);
    rebuildKeyMap();
    persist(false);
    notify('controls.' + p.key + '.' + action, list.slice());
    return true;
  }

  function getBindings(port, action) {
    const p = normalizePort(port);
    if (!p || !ACTION_LIST.includes(action)) return [];
    return state.controls[p.key][action].slice();
  }

  function getPhysics(id) {
    return INK_PHYSICS[id] || INK_PHYSICS.ryu;
  }

  function getRosterMeta(id) {
    return ROSTER_META[id] || ROSTER_META.ryu;
  }

  function getRecoveryProfile(id) {
    return RECOVERY_PROFILES[id] || RECOVERY_PROFILES.ryu;
  }

  function getDifficulty(id) {
    return DIFFICULTY_PROFILES[id || state.gameplay.difficulty] || DIFFICULTY_PROFILES.normal;
  }

  function getGamepadMap(preset) {
    return GAMEPAD_PRESETS[preset || state.controls.gamepadPreset] || GAMEPAD_PRESETS.standard;
  }

  function getSketch(id) {
    const v = state.sketches[id];
    return (v === 1 || v === 2) ? v : 0;
  }

  function setSketch(id, idx) {
    if (!id) return 0;
    return set('sketches.' + id, idx);
  }

  loadInitial();

  const api = Object.freeze({
    STORAGE_KEY,
    LEGACY_KEYS,
    DEFAULTS,
    ACTION_LIST,
    PLAYABLE_ROSTER,
    BOSS_ROSTER,
    ALL_FIGHTERS,
    ARCHETYPES,
    GAMEPAD_PRESETS,
    PHYSICS_CONSTANTS,
    DEFENSE_DATA,
    INK_PHYSICS,
    ROSTER_META,
    RECOVERY_PROFILES,
    COMBO_DATA,
    COMBO_ROUTES: COMBO_DATA.ROUTES,
    BORED_KIT,
    GAMBLER_JACKPOT: Object.freeze({
      1: Object.freeze({ num: 1, label: '1',   name: 'SNAKE EYES!',    damage: 3,  selfDamage: 5, angle: 65, bkb: 18, kbg: 24, hitstop: 3, effect: 'self_recoil', sfx: 'bored_sigh' }),
      2: Object.freeze({ num: 2, label: '2',   name: 'COLD DECK!',     damage: 6,  selfDamage: 0, angle: 16, bkb: 24, kbg: 36, hitstop: 4, effect: 'trip_lock', forcedTrip: true, sfx: 'coins' }),
      3: Object.freeze({ num: 3, label: '3',   name: 'DOUBLE DOWN!',   damage: 8,  selfDamage: 0, angle: 40, bkb: 34, kbg: 54, hitstop: 5, effect: 'shield_shred', guardPipDamage: 2, sfx: 'coins' }),
      4: Object.freeze({ num: 4, label: '4',   name: 'EVEN MONEY!',    damage: 10, selfDamage: 0, angle: 44, bkb: 40, kbg: 70, hitstop: 5, effect: 'standard', sfx: 'coins' }),
      5: Object.freeze({ num: 5, label: '5',   name: 'HOT STREAK!',    damage: 13, selfDamage: 0, angle: 42, bkb: 44, kbg: 82, hitstop: 6, effect: 'steal_meter', stealMeter: 14, sfx: 'coins_heavy' }),
      6: Object.freeze({ num: 6, label: '6',   name: 'FULL HOUSE!',    damage: 15, selfDamage: 0, healPct: 12, healHp: 12, angle: 45, bkb: 50, kbg: 92, hitstop: 7, effect: 'heal_chips', sfx: 'coins_heavy' }),
      7: Object.freeze({ num: 7, label: '777', name: '777 JACKPOT!!',  damage: 29, selfDamage: 0, angle: 42, bkb: 66, kbg: 138, hitstop: 12, effect: 'jackpot_ko', down: true, judgeNine: true, ringBell: true, knockVx: 6.4, knockVy: -6.8, sfx: 'judge_nine' })
    }),
    DIFFICULTY_PROFILES,

    // Persistent store & key remapper API
    get,
    set,
    resetSection,
    subscribe,
    reload: loadInitial,
    getDefaults: () => cloneVal(DEFAULTS),
    resolveKey,
    bindKey,
    unbindKey,
    getBindings,
    getKeyLabel,

    // Convenience table lookups
    getPhysics,
    getRosterMeta,
    getRecoveryProfile,
    getDifficulty,
    getGamepadMap,
    getSketch,
    setSketch
  });

  if (root) root.WWInkConfig = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
