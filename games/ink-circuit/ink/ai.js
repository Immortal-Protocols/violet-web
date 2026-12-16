(() => {
  'use strict';

  // Ink Circuit — Human-Like 4-Tier Difficulty & Opponent AI (window.WWInkAI)
  // Strict Anti-Cheat Invariants:
  //   1. ZERO stat cheating: never modifies damage, HP, knockback, speed, or frame data.
  //   2. ZERO frame-0 input reading: NEVER inspects opponent control inputs or command buffer;
  //      all opponent awareness flows strictly through a 64-entry delayed observation ring buffer.
  //   3. Standard virtual controller output: writes only f.keys.* and f.buffer.push(...).

  const RING_SIZE = 64;
  const RING_MASK = RING_SIZE - 1;
  const HABIT_DECAY = 0.85;
  const HABIT_STEP = 1 - HABIT_DECAY;
  const GROUND_DEFAULT = 189;

  const DEFAULT_PROFILES = Object.freeze({
    easy: Object.freeze({
      id: 'easy',
      label: 'EASY',
      delayMin: 22,
      delayMax: 28,
      cadenceMin: 18,
      cadenceMax: 26,
      tau: 0.55,
      minChain: 1,
      maxChain: 2,
      comboDrop: 0.45,
      whiffRate: 0.24,
      guardRate: 0.18,
      parryRate: 0.00,
      habitWeight: 0.00,
      recoveryComp: 0.65,
      diAccuracy: 0.15,
      edgeGuard: 0.05,
      airDodgeRecovery: false,
      killConfirm: false
    }),
    normal: Object.freeze({
      id: 'normal',
      label: 'NORMAL',
      delayMin: 16,
      delayMax: 22,
      cadenceMin: 12,
      cadenceMax: 18,
      tau: 0.30,
      minChain: 2,
      maxChain: 3,
      comboDrop: 0.22,
      whiffRate: 0.13,
      guardRate: 0.42,
      parryRate: 0.06,
      habitWeight: 0.15,
      recoveryComp: 0.85,
      diAccuracy: 0.45,
      edgeGuard: 0.25,
      airDodgeRecovery: false,
      killConfirm: false
    }),
    hard: Object.freeze({
      id: 'hard',
      label: 'HARD',
      delayMin: 12,
      delayMax: 17,
      cadenceMin: 7,
      cadenceMax: 12,
      tau: 0.14,
      minChain: 3,
      maxChain: 4,
      comboDrop: 0.10,
      whiffRate: 0.06,
      guardRate: 0.65,
      parryRate: 0.16,
      habitWeight: 0.45,
      recoveryComp: 0.96,
      diAccuracy: 0.75,
      edgeGuard: 0.55,
      airDodgeRecovery: true,
      killConfirm: true
    }),
    master: Object.freeze({
      id: 'master',
      label: 'MASTER',
      delayMin: 10,
      delayMax: 14,
      cadenceMin: 4,
      cadenceMax: 8,
      tau: 0.06,
      minChain: 3,
      maxChain: 5,
      comboDrop: 0.04,
      whiffRate: 0.02,
      guardRate: 0.80,
      parryRate: 0.28,
      habitWeight: 0.75,
      recoveryComp: 0.99,
      diAccuracy: 0.92,
      edgeGuard: 0.82,
      airDodgeRecovery: true,
      killConfirm: true
    })
  });

  // Fallback per-fighter physics hints (read-only! Matches RESEARCH_MECHANICS.md §C.1)
  const FALLBACK_PHYSICS = {
    ryu:     { djVel: 7.4, gravity: 0.44, archetype: 'balanced', hasArc: false, specialProj: 'hadoken',  specialAA: 'shoryuken' },
    guile:   { djVel: 7.5, gravity: 0.42, archetype: 'balanced', hasArc: true,  specialProj: 'sonicboom', specialAA: 'flashkick' },
    ken:     { djVel: 7.9, gravity: 0.40, archetype: 'rushdown', hasArc: true,  specialProj: 'hadoken',  specialAA: 'shoryuken' },
    blanka:  { djVel: 7.8, gravity: 0.50, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: null },
    zangief: { djVel: 6.7, gravity: 0.52, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: 'lariat' },
    honda:   { djVel: 7.1, gravity: 0.48, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: 'headbutt' },
    dhalsim: { djVel: 7.3, gravity: 0.30, archetype: 'zoner',    hasArc: true,  specialProj: 'yogafire', specialAA: 'yogaflame' },
    chunli:  { djVel: 7.7, gravity: 0.37, archetype: 'zoner',    hasArc: true,  specialProj: null,       specialAA: 'spinningbird' },
    nib:     { djVel: 7.6, gravity: 0.45, archetype: 'bait',     hasArc: false, specialProj: 'hadoken',  specialAA: 'shoryuken' },
    robber:  { djVel: 7.5, gravity: 0.43, archetype: 'bait',     hasArc: true,  specialProj: null,       specialAA: null },
    bored:   { djVel: 7.5, gravity: 0.39, archetype: 'wildcard', hasArc: false, specialProj: null,       specialAA: null },
    neo:     { djVel: 7.7, gravity: 0.38, archetype: 'zoner',    hasArc: true,  specialProj: null,       specialAA: null },
    bolt:    { djVel: 7.3, gravity: 0.47, archetype: 'bait',     hasArc: true,  specialProj: null,       specialAA: null },
    kuro:    { djVel: 7.9, gravity: 0.43, archetype: 'rushdown', hasArc: false, specialProj: null,       specialAA: 'shoryuken' },
    roller:  { djVel: 7.6, gravity: 0.40, archetype: 'wildcard', hasArc: true,  specialProj: null,       specialAA: null },
    bubba:   { djVel: 6.9, gravity: 0.50, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: null },
    janitor: { djVel: 7.9, gravity: 0.28, archetype: 'zoner',    hasArc: true,  specialProj: null,       specialAA: null },
    bride:   { djVel: 7.8, gravity: 0.42, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    ash:     { djVel: 7.2, gravity: 0.48, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: null },
    rocky:   { djVel: 7.3, gravity: 0.47, archetype: 'bruiser',  hasArc: false, specialProj: null,       specialAA: 'rushupper' },
    knight:  { djVel: 6.9, gravity: 0.50, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: null },
    news:    { djVel: 7.7, gravity: 0.38, archetype: 'zoner',    hasArc: true,  specialProj: null,       specialAA: null },
    caveman: { djVel: 6.7, gravity: 0.53, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: null },
    swatter: { djVel: 7.6, gravity: 0.37, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: null },
    ronin:   { djVel: 7.5, gravity: 0.44, archetype: 'bait',     hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    axeman:  { djVel: 6.8, gravity: 0.52, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: null },
    monkey:  { djVel: 7.9, gravity: 0.38, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: null },
    ninja:   { djVel: 7.9, gravity: 0.39, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    paladin: { djVel: 6.9, gravity: 0.49, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    priest:  { djVel: 7.4, gravity: 0.38, archetype: 'wildcard', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    shaolin: { djVel: 7.4, gravity: 0.44, archetype: 'allround', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    kaze:    { djVel: 7.6, gravity: 0.44, archetype: 'agile',    hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    batter:  { djVel: 7.4, gravity: 0.44, archetype: 'balanced', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    buster:  { djVel: 7.4, gravity: 0.46, archetype: 'bait',     hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    aegis:   { djVel: 7.0, gravity: 0.48, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    lancer:  { djVel: 7.2, gravity: 0.46, archetype: 'bait',     hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    noir:    { djVel: 7.1, gravity: 0.47, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: 'rushupper' },
    sniper:  { djVel: 7.3, gravity: 0.43, archetype: 'zoner',    hasArc: true,  specialProj: 'sonicboom',specialAA: null },
    kingpin: { djVel: 6.7, gravity: 0.53, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: null },
    whip:    { djVel: 7.3, gravity: 0.44, archetype: 'zoner',    hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    breacher:{ djVel: 7.0, gravity: 0.48, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: null },
    demoman: { djVel: 7.1, gravity: 0.46, archetype: 'zoner',    hasArc: true,  specialProj: null,       specialAA: null },
    recon:   { djVel: 7.6, gravity: 0.44, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    elektra: { djVel: 7.7, gravity: 0.42, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    samus:   { djVel: 7.4, gravity: 0.36, archetype: 'zoner',    hasArc: true,  specialProj: 'hadoken',  specialAA: 'shoryuken' },
    yogamom: { djVel: 7.5, gravity: 0.41, archetype: 'wildcard', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    balrog:  { djVel: 7.3, gravity: 0.46, archetype: 'bruiser',  hasArc: false, specialProj: null,       specialAA: 'rushupper' },
    vega:    { djVel: 7.9, gravity: 0.41, archetype: 'rushdown', hasArc: false, specialProj: null,       specialAA: 'clawroll' },
    sagat:   { djVel: 7.3, gravity: 0.45, archetype: 'zoner',    hasArc: false, specialProj: 'tiger',    specialAA: 'tigerupper' },
    bison:   { djVel: 7.5, gravity: 0.43, archetype: 'balanced', hasArc: false, specialProj: null,       specialAA: 'crusher' },
    inkgoblin:{ djVel: 7.8, gravity: 0.38, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: null },
    bouncer: { djVel: 6.7, gravity: 0.50, archetype: 'bruiser',  hasArc: true,  specialProj: null,       specialAA: 'rushupper' },
    shadowink:{ djVel: 7.9, gravity: 0.40, archetype: 'rushdown', hasArc: true,  specialProj: null,       specialAA: 'shoryuken' },
    boss_king:{ djVel: 7.1, gravity: 0.46, archetype: 'bruiser',  hasArc: true,  specialProj: 'hadoken',  specialAA: 'shoryuken' },
    boss_mecha:{ djVel: 6.9, gravity: 0.50, archetype: 'zoner',    hasArc: true,  specialProj: 'tiger',    specialAA: 'rushupper' },
    boss_reaper:{ djVel: 7.7, gravity: 0.39, archetype: 'bait',     hasArc: true,  specialProj: 'sonicboom',specialAA: 'shoryuken' }
  };

  let activeDifficulty = 'normal';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function normalizeDifficulty(diff) {
    const k = String(diff || activeDifficulty || 'normal').toLowerCase();
    return DEFAULT_PROFILES[k] ? k : 'normal';
  }

  function getProfile(diff) {
    const key = normalizeDifficulty(diff);
    const fallback = DEFAULT_PROFILES[key];
    const cfgProfiles = (typeof window !== 'undefined' && window.WWInkConfig && window.WWInkConfig.DIFFICULTY_PROFILES) || null;
    const ext = cfgProfiles && cfgProfiles[key];
    if (!ext) return fallback;
    const dMinRaw = Number.isFinite(ext.delayMin) ? ext.delayMin : ext.reactionMin;
    const dMaxRaw = Number.isFinite(ext.delayMax) ? ext.delayMax : ext.reactionMax;
    const cMinRaw = Number.isFinite(ext.cadenceMin) ? ext.cadenceMin : ext.thinkMin;
    const cMaxRaw = Number.isFinite(ext.cadenceMax) ? ext.cadenceMax : ext.thinkMax;
    const tauRaw = Number.isFinite(ext.tau) ? ext.tau : ext.softmaxTemp;
    const delayMin = Number.isFinite(dMinRaw) ? Math.max(8, dMinRaw) : fallback.delayMin;
    const delayMax = Number.isFinite(dMaxRaw) ? Math.max(delayMin, dMaxRaw) : fallback.delayMax;
    const cadenceMin = Number.isFinite(cMinRaw) ? Math.max(2, cMinRaw) : fallback.cadenceMin;
    const cadenceMax = Number.isFinite(cMaxRaw) ? Math.max(cadenceMin, cMaxRaw) : fallback.cadenceMax;
    return {
      ...fallback,
      ...ext,
      id: key,
      delayMin,
      delayMax,
      cadenceMin,
      cadenceMax,
      tau: Number.isFinite(tauRaw) ? Math.max(0.02, tauRaw) : fallback.tau,
      minChain: Number.isFinite(ext.minChain) ? ext.minChain : (Number.isFinite(ext.minComboLen) ? ext.minComboLen : fallback.minChain),
      maxChain: Number.isFinite(ext.maxChain) ? ext.maxChain : (Number.isFinite(ext.maxComboLen) ? ext.maxComboLen : fallback.maxChain),
      comboDrop: Number.isFinite(ext.comboDrop) ? ext.comboDrop : (Number.isFinite(ext.comboDropRate) ? ext.comboDropRate : fallback.comboDrop),
      recoveryComp: Number.isFinite(ext.recoveryComp) ? ext.recoveryComp : (Number.isFinite(ext.recoverySkill) ? ext.recoverySkill : fallback.recoveryComp),
      edgeGuard: Number.isFinite(ext.edgeGuard) ? ext.edgeGuard : (Number.isFinite(ext.edgeGuardAggro) ? ext.edgeGuardAggro : fallback.edgeGuard),
      airDodgeRecovery: typeof ext.airDodgeRecovery === 'boolean' ? ext.airDodgeRecovery : (typeof ext.useAirDodgeRecovery === 'boolean' ? ext.useAirDodgeRecovery : fallback.airDodgeRecovery)
    };
  }

  function setDifficulty(diff) {
    activeDifficulty = normalizeDifficulty(diff);
    if (typeof window !== 'undefined' && window.WWInkConfig && typeof window.WWInkConfig.set === 'function') {
      if (window.WWInkConfig.get?.('gameplay.difficulty') !== activeDifficulty) {
        window.WWInkConfig.set('gameplay.difficulty', activeDifficulty);
      }
    }
    return activeDifficulty;
  }

  function getDifficulty() {
    if (typeof window !== 'undefined' && window.WWInkConfig && typeof window.WWInkConfig.get === 'function') {
      const cfgDiff = window.WWInkConfig.get()?.gameplay?.difficulty;
      if (cfgDiff && DEFAULT_PROFILES[String(cfgDiff).toLowerCase()]) {
        return String(cfgDiff).toLowerCase();
      }
    }
    return activeDifficulty;
  }

  function nextRand(brain) {
    brain.rng = (Math.imul(brain.rng, 1664525) + 1013904223) >>> 0;
    return brain.rng / 4294967296;
  }

  function randRange(brain, lo, hi) {
    return lo + nextRand(brain) * (hi - lo);
  }

  function randInt(brain, lo, hi) {
    return lo + Math.floor(nextRand(brain) * (hi - lo + 1));
  }

  function createHabitTable() {
    return {
      approach:     { dash: 0.25, jump: 0.25, walk: 0.25, proj: 0.25 },
      onShield:     { grab: 0.25, roll: 0.25, jump: 0.25, mash: 0.25 },
      fromLedge:    { climb: 0.20, roll: 0.20, jump: 0.20, attack: 0.20, drop: 0.20 },
      disadvantage: { airDodge: 0.34, jump: 0.33, attack: 0.33 }
    };
  }

  function observeHabit(habits, ctx, action) {
    const row = habits && habits[ctx];
    if (!row || !(action in row)) return;
    for (const k in row) {
      row[k] *= HABIT_DECAY;
    }
    row[action] += HABIT_STEP;
  }

  function cloneHabits(habits) {
    return {
      approach:     { ...habits.approach },
      onShield:     { ...habits.onShield },
      fromLedge:    { ...habits.fromLedge },
      disadvantage: { ...habits.disadvantage }
    };
  }

  function createEmptyObs() {
    return {
      valid: false,
      tick: -9999,
      x: 192,
      y: GROUND_DEFAULT,
      vx: 0,
      vy: 0,
      dir: 1,
      ground: true,
      state: 'IDLE',
      actionId: '',
      actionLevel: '',
      actionRange: 0,
      actionStart: 0,
      actionActive: 0,
      actionRecovery: 0,
      actionFrame: 0,
      actionGrab: false,
      actionNormal: false,
      actionAffected: false,
      stun: 0,
      blockStun: false,
      juggle: 0,
      knock: 0,
      ledge: null,
      ledgeAction: null,
      ledgeTimer: 0,
      guard: false,
      guardHits: 0,
      guardBroken: 0,
      charging: false,
      chargeRatio: 0,
      crouch: false,
      invul: 0,
      tumble: false,
      helpless: false,
      damagePct: 0,
      nearestShot: null
    };
  }

  function createBrain(fighterId, difficulty, seed) {
    const diff = normalizeDifficulty(difficulty || getDifficulty());
    const profile = getProfile(diff);
    let numericSeed = 0x51A7BEEF;
    if (typeof seed === 'number' && Number.isFinite(seed)) {
      numericSeed = (seed >>> 0) || 0x1337C0DE;
    } else if (typeof seed === 'string') {
      for (let i = 0; i < seed.length; i++) {
        numericSeed = (Math.imul(numericSeed ^ seed.charCodeAt(i), 2654435761)) >>> 0;
      }
    } else if (typeof fighterId === 'string') {
      for (let i = 0; i < fighterId.length; i++) {
        numericSeed = (Math.imul(numericSeed ^ fighterId.charCodeAt(i), 2246822519)) >>> 0;
      }
    }

    const obsRing = new Array(RING_SIZE);
    for (let i = 0; i < RING_SIZE; i++) obsRing[i] = createEmptyObs();

    const brain = {
      fighterId: fighterId || 'ryu',
      difficulty: diff,
      rng: numericSeed || 0x12345678,
      obsRing,
      obsCount: 0,
      firstTick: -1,
      lastTick: -1,
      reactionDelay: profile.delayMin,
      delayResampleCd: 0,
      thinkCd: 0,
      specialCd: 0,
      ledgePlanCd: 0,
      lastLedgeChoice: '',
      parryCooldown: 0,
      guardHoldTicks: 0,
      heldMoveDir: 0, // -1 left, 0 neutral, +1 right
      heldCrouch: false,
      heldGuard: false,
      heldBack: false,
      whiffOffsetBias: 0,
      lastActionName: 'wait',
      lastState: 'NEUTRAL',
      lastAiGuarded: false,
      prevDelayedObs: null,
      habits: createHabitTable()
    };

    brain.reactionDelay = randInt(brain, profile.delayMin, profile.delayMax);
    brain.delayResampleCd = randInt(brain, 40, 85);
    return brain;
  }

  function resetBrain(brain, opts) {
    if (!brain) return null;
    const keepHabits = !!(opts && opts.keepHabits);
    if (opts && opts.difficulty) {
      brain.difficulty = normalizeDifficulty(opts.difficulty);
    }
    const profile = getProfile(brain.difficulty);
    for (let i = 0; i < RING_SIZE; i++) {
      brain.obsRing[i].valid = false;
      brain.obsRing[i].tick = -9999;
      brain.obsRing[i].nearestShot = null;
    }
    brain.obsCount = 0;
    brain.firstTick = -1;
    brain.lastTick = -1;
    brain.reactionDelay = randInt(brain, profile.delayMin, profile.delayMax);
    brain.delayResampleCd = randInt(brain, 40, 80);
    brain.thinkCd = 0;
    brain.specialCd = 0;
    brain.ledgePlanCd = 0;
    brain.lastLedgeChoice = '';
    brain.parryCooldown = 0;
    brain.guardHoldTicks = 0;
    brain.heldMoveDir = 0;
    brain.heldCrouch = false;
    brain.heldGuard = false;
    brain.heldBack = false;
    brain.lastActionName = 'wait';
    brain.lastState = 'NEUTRAL';
    brain.lastAiGuarded = false;
    brain.prevDelayedObs = null;
    if (!keepHabits) {
      brain.habits = createHabitTable();
    }
    return brain;
  }

  function getStageSurface(game) {
    if (game && game.mainStage && Number.isFinite(game.mainStage.x1) && Number.isFinite(game.mainStage.x2)) {
      return game.mainStage;
    }
    if (typeof window !== 'undefined' && window.WWInkStages && typeof window.WWInkStages.getStageDef === 'function' && game && game.opponent) {
      const def = window.WWInkStages.getStageDef(game.opponent);
      if (def && Number.isFinite(def.x1)) return def;
    }
    return { x1: 54, x2: 330, y: GROUND_DEFAULT, thickness: 30 };
  }

  function getFighterPhysics(id) {
    const ext = typeof window !== 'undefined' && window.WWInkConfig && window.WWInkConfig.INK_PHYSICS && window.WWInkConfig.INK_PHYSICS[id];
    const fb = FALLBACK_PHYSICS[id] || FALLBACK_PHYSICS.ryu;
    if (!ext) return fb;
    return {
      djVel: Number.isFinite(ext.doubleJumpVel) ? ext.doubleJumpVel : (Number.isFinite(ext.djVel) ? ext.djVel : fb.djVel),
      gravity: Number.isFinite(ext.gravity) ? ext.gravity : fb.gravity,
      archetype: fb.archetype,
      hasArc: fb.hasArc,
      specialProj: fb.specialProj,
      specialAA: fb.specialAA
    };
  }

  function inferOpponentState(other) {
    if (other.state && typeof other.state === 'string') return other.state;
    if (other.ledge) return other.ledgeAction ? 'LEDGE_ACTION' : 'LEDGE_HANG';
    if (other.knock > 0) return 'KNOCKDOWN';
    if (other.tumble) return 'TUMBLE';
    if (other.stun > 0) return other.blockStun ? 'BLOCKSTUN' : 'HITSTUN';
    if (other.helpless) return 'HELPLESS';
    if (other.action) return 'ATTACK';
    if (other.guard || other.proxGuard) return 'GUARD';
    if (!other.ground) return 'AIR';
    if (other.crouch) return 'CROUCH';
    if (Math.abs(other.vx || 0) > 2.6) return 'RUN';
    if (Math.abs(other.vx || 0) > 0.25) return 'WALK';
    return 'IDLE';
  }

  function findNearestHostileShot(game, f) {
    const shots = game && Array.isArray(game.shots) ? game.shots : null;
    if (!shots || !shots.length) return null;
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < shots.length; i++) {
      const p = shots[i];
      if (!p || p.dead || p.owner === f) continue;
      const dx = (p.x || 0) - f.x;
      const dy = (p.y || 0) - (f.y - 34);
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          x: p.x || 0,
          y: p.y || 0,
          vx: Number.isFinite(p.vx) ? p.vx : (p.dir || 1) * (p.speed || 3),
          vy: p.vy || 0,
          dir: p.dir || 1,
          radius: p.radius || 16,
          arc: !!p.arc,
          projKind: p.projKind || p.kind || '',
          dist
        };
      }
    }
    return best;
  }

  // Layer 1: Push read-only visible snapshot of opponent into 64-entry ring buffer.
  // Strictly avoids inspecting live opponent control inputs or command buffer!
  function pushObs(brain, game, f, other) {
    const tick = (game && typeof game.tick === 'number') ? game.tick : (brain.lastTick + 1);
    if (brain.lastTick >= 0 && tick < brain.lastTick) {
      resetBrain(brain, { keepHabits: true });
    }
    if (brain.firstTick < 0) brain.firstTick = tick;

    const slot = brain.obsRing[tick & RING_MASK];
    const act = other.action || null;
    const maxHp = other.maxHp || 220;
    const effPct = Number.isFinite(other.damagePct)
      ? other.damagePct
      : clamp(((maxHp - Math.max(0, other.hp || 0)) / maxHp) * 140, 0, 999);

    slot.valid = true;
    slot.tick = tick;
    slot.x = Number.isFinite(other.x) ? other.x : 192;
    slot.y = Number.isFinite(other.y) ? other.y : GROUND_DEFAULT;
    slot.vx = Number.isFinite(other.vx) ? other.vx : 0;
    slot.vy = Number.isFinite(other.vy) ? other.vy : 0;
    slot.dir = other.dir || 1;
    slot.ground = !!other.ground;
    slot.state = inferOpponentState(other);
    slot.actionId = act ? (act.id || '') : '';
    slot.actionLevel = act ? (act.level || 'mid') : '';
    slot.actionRange = act ? (act.range || 0) : 0;
    slot.actionStart = act ? (act.start || 0) : 0;
    slot.actionActive = act ? (act.active || 0) : 0;
    slot.actionRecovery = act ? (act.recovery || 0) : 0;
    slot.actionFrame = act ? (other.frame || 0) : 0;
    slot.actionGrab = !!(act && act.grab);
    slot.actionNormal = !!(act && act.normal);
    slot.actionAffected = !!other.affected;
    slot.stun = other.stun || 0;
    slot.blockStun = !!other.blockStun;
    slot.juggle = other.juggle || 0;
    slot.knock = other.knock || 0;
    slot.ledge = other.ledge || null;
    slot.ledgeAction = other.ledgeAction || null;
    slot.ledgeTimer = other.ledgeTimer || 0;
    slot.guard = !!(other.guard || other.proxGuard);
    slot.guardHits = other.guardHits || 0;
    slot.guardBroken = other.guardBroken || 0;
    slot.charging = !!other.charging;
    slot.chargeRatio = other.chargeRatio || 0;
    slot.crouch = !!other.crouch;
    slot.invul = other.invul || 0;
    slot.tumble = !!other.tumble;
    slot.helpless = !!other.helpless;
    slot.damagePct = effPct;
    slot.nearestShot = findNearestHostileShot(game, f);

    brain.lastTick = tick;
    brain.obsCount++;
    return slot;
  }

  // Strictly reads ONLY the delayed slot (tick - reactionDelay) & 63.
  // Returns null until at least `delay` ticks have been recorded, guaranteeing zero frame-0 reaction!
  function readDelayedObs(brain, tick, delay) {
    const d = Math.max(1, Math.min(RING_SIZE - 2, Math.round(delay || brain.reactionDelay || 16)));
    const targetTick = tick - d;
    if (targetTick < brain.firstTick) return null;
    const slot = brain.obsRing[targetTick & RING_MASK];
    if (!slot || !slot.valid) return null;
    if (slot.tick !== targetTick) {
      // If caller skipped ticks, accept only entries strictly older than (tick - d)
      if (slot.tick > targetTick || (tick - slot.tick) >= RING_SIZE) return null;
    }
    return slot;
  }

  // Online Opponent-Habit Markov Update (strictly from delayed obs transitions!)
  function updateHabitModel(brain, f, obs) {
    const prev = brain.prevDelayedObs;
    if (!prev || !obs || prev.tick === obs.tick) {
      brain.prevDelayedObs = obs ? { ...obs } : null;
      return;
    }

    const closing = (obs.x - prev.x) * (f.x >= prev.x ? 1 : -1);
    const gap = Math.abs(obs.x - f.x);

    // 1. Approach habits (mid/far neutral transitions)
    if (gap > 44 && gap < 220) {
      if (prev.ground && !obs.ground && obs.vy < -2.0 && closing >= -0.4) {
        observeHabit(brain.habits, 'approach', 'jump');
      } else if (obs.ground && closing > 2.8 && prev.state !== 'RUN' && (obs.state === 'RUN' || obs.state === 'DASH_START' || Math.abs(obs.vx) > 2.8)) {
        observeHabit(brain.habits, 'approach', 'dash');
      } else if (!prev.nearestShot && obs.nearestShot && obs.nearestShot.dist > 35) {
        observeHabit(brain.habits, 'approach', 'proj');
      } else if (obs.ground && closing > 0.9 && closing <= 2.4 && (obs.tick % 12 === 0)) {
        observeHabit(brain.habits, 'approach', 'walk');
      }
    }

    // 2. Pressure on AI's shield
    if (brain.lastAiGuarded && gap < 72) {
      if (!prev.actionId && obs.actionId) {
        if (obs.actionGrab) observeHabit(brain.habits, 'onShield', 'grab');
        else observeHabit(brain.habits, 'onShield', 'mash');
      } else if (obs.state === 'ROLL' && prev.state !== 'ROLL') {
        observeHabit(brain.habits, 'onShield', 'roll');
      } else if (prev.ground && !obs.ground && obs.vy < -2) {
        observeHabit(brain.habits, 'onShield', 'jump');
      }
    }

    // 3. Ledge getup habits
    if (prev.ledge && !obs.ledge) {
      if (obs.ledgeAction === 'roll' || obs.state === 'ROLL' || Math.abs(obs.x - prev.x) > 42) {
        observeHabit(brain.habits, 'fromLedge', 'roll');
      } else if (obs.ledgeAction === 'attack' || obs.actionId === 'ledge_attack' || obs.actionId) {
        observeHabit(brain.habits, 'fromLedge', 'attack');
      } else if (!obs.ground && obs.vy < -2.0) {
        observeHabit(brain.habits, 'fromLedge', 'jump');
      } else if (!obs.ground && obs.vy >= 0) {
        observeHabit(brain.habits, 'fromLedge', 'drop');
      } else {
        observeHabit(brain.habits, 'fromLedge', 'climb');
      }
    }

    // 4. Disadvantage / juggle escape habits
    if (!prev.ground && (prev.stun > 0 || prev.juggle > 0 || prev.tumble) && obs.stun === 0 && obs.juggle === 0) {
      if (obs.state === 'AIR_DODGE') {
        observeHabit(brain.habits, 'disadvantage', 'airDodge');
      } else if (obs.vy < -3.0 && !obs.actionId) {
        observeHabit(brain.habits, 'disadvantage', 'jump');
      } else if (obs.actionId) {
        observeHabit(brain.habits, 'disadvantage', 'attack');
      }
    }

    brain.prevDelayedObs = { ...obs };
  }

  function clearControlKeys(f) {
    if (!f || !f.keys) return;
    f.keys.left = false;
    f.keys.right = false;
    f.keys.up = false;
    f.keys.down = false;
    f.keys.lp = false;
    f.keys.mp = false;
    f.keys.hp = false;
    f.keys.lk = false;
    f.keys.mk = false;
    f.keys.hk = false;
    if ('dodge' in f.keys) f.keys.dodge = false;
    if ('guard' in f.keys) f.keys.guard = false;
    if ('special' in f.keys) f.keys.special = false;
  }

  function pushInput(f, entry, tick) {
    if (!Array.isArray(f.buffer)) f.buffer = [];
    const item = { pushedAt: tick, expire: tick + 8, ...entry };
    f.buffer.push(item);
    if (f.buffer.length > 7) f.buffer.shift();
  }

  function softmaxChoose(brain, candidates, tau) {
    if (!candidates.length) return null;
    if (candidates.length === 1) return candidates[0];
    const t = Math.max(0.02, tau);
    let maxScore = -Infinity;
    for (let i = 0; i < candidates.length; i++) {
      if (candidates[i].score > maxScore) maxScore = candidates[i].score;
    }
    let total = 0;
    const weights = new Array(candidates.length);
    for (let i = 0; i < candidates.length; i++) {
      const w = Math.exp(clamp((candidates[i].score - maxScore) / t, -30, 0));
      weights[i] = w;
      total += w;
    }
    let roll = nextRand(brain) * total;
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return candidates[i];
    }
    return candidates[candidates.length - 1];
  }

  // Layer 2a: Survival / Combo DI while in hitstun/tumble (reads ONLY f's own state!)
  function runSurvivalDI(brain, profile, f, st) {
    clearControlKeys(f);
    const stageMidX = (st.x1 + st.x2) * 0.5;
    const maxHp = f.maxHp || 220;
    const selfPct = Number.isFinite(f.damagePct)
      ? f.damagePct
      : clamp(((maxHp - Math.max(0, f.hp || 0)) / maxHp) * 140, 0, 999);

    if (nextRand(brain) > profile.diAccuracy) {
      // Human DI noise on lower tiers
      if (nextRand(brain) < 0.35) {
        f.keys[nextRand(brain) < 0.5 ? 'left' : 'right'] = true;
      }
      return 'di_noise';
    }

    const nearLeftEdge = f.x < st.x1 + 38;
    const nearRightEdge = f.x > st.x2 - 38;
    const inDanger = selfPct >= 65 || nearLeftEdge || nearRightEdge || !!f.tumble || Math.abs(f.kbVx || f.vx || 0) > 4.2;

    if (inDanger) {
      // Survival DI: steer inward toward stage center and slightly up to hit upper corner!
      if (f.x < stageMidX) f.keys.right = true;
      else f.keys.left = true;
      if ((f.kbVy || f.vy || 0) <= 1.2) f.keys.up = true;
      return 'survival_di';
    }
    // Combo DI (low % on-stage): DI away from knockback direction / toward open space
    const launchSign = (f.kbVx || f.vx || 0) >= 0 ? 1 : -1;
    if (launchSign > 0) f.keys.right = true;
    else f.keys.left = true;
    f.keys.down = nextRand(brain) < 0.4;
    return 'combo_di';
  }

  // Layer 2b: Ledge Hang Solver
  function runLedgeSolver(brain, profile, f, obs, st, tick) {
    clearControlKeys(f);
    const ledgeSide = f.ledge;
    const towardStage = ledgeSide === 'left' ? 'right' : 'left';
    const awayFromStage = ledgeSide === 'left' ? 'left' : 'right';

    // Respect deliberate ~0.87s cliff-hang lock before picking getup option
    const timer = f.ledgeTimer || 0;
    if (timer < 52) return 'ledge_wait';

    if (brain.ledgePlanCd > 0 && timer < 48) {
      brain.ledgePlanCd--;
      return 'ledge_hold';
    }

    const oppX = obs ? obs.x : (st.x1 + st.x2) * 0.5;
    const ledgeX = ledgeSide === 'left' ? st.x1 : st.x2;
    const oppDist = Math.abs(oppX - ledgeX);
    const oppAttacking = !!(obs && obs.actionId && obs.actionFrame < obs.actionStart + obs.actionActive);

    const opts = [
      { id: 'climb',  score: (oppDist > 58 ? 0.95 : 0.35) + (oppAttacking ? -0.35 : 0.05) },
      { id: 'jump',   score: (oppDist < 60 ? 0.82 : 0.65) + (obs && obs.crouch ? 0.2 : 0) },
      { id: 'attack', score: (oppDist < 42 && !oppAttacking ? 0.92 : 0.22) },
      { id: 'roll',   score: (oppDist < 54 ? 0.88 : 0.40) + (oppAttacking ? 0.20 : 0) },
      { id: 'drop',   score: (profile.id === 'master' || profile.id === 'hard') && oppDist < 65 ? 0.58 : 0.15 }
    ];

    // Variety penalty so AI doesn't repeat the exact same ledge getup blindly
    for (let i = 0; i < opts.length; i++) {
      if (opts[i].id === brain.lastLedgeChoice) opts[i].score -= 0.28;
    }
    if (timer > 120) opts[0].score += 0.5;

    const chosen = softmaxChoose(brain, opts, Math.max(0.12, profile.tau));
    const pick = chosen ? chosen.id : 'climb';
    brain.lastLedgeChoice = pick;
    brain.ledgePlanCd = randInt(brain, 6, 14);

    if (pick === 'climb') {
      f.keys[towardStage] = true;
      return 'ledge_climb';
    }
    if (pick === 'jump') {
      f.keys.up = true;
      f.keys[towardStage] = true;
      pushInput(f, { k: 'jump', expire: tick + 6 }, tick);
      return 'ledge_jump';
    }
    if (pick === 'attack') {
      pushInput(f, { k: 'mp', expire: tick + 8 }, tick);
      return 'ledge_attack';
    }
    if (pick === 'roll') {
      f.keys[towardStage] = true;
      f.keys.dodge = true;
      pushInput(f, { k: 'dodge', expire: tick + 8 }, tick);
      return 'ledge_roll';
    }
    // Ledge drop (preserves double jump)
    f.keys[awayFromStage] = true;
    f.keys.down = true;
    return 'ledge_drop';
  }

  // Layer 2c: Off-Stage Parabolic Recovery Solver
  function runOffStageRecovery(brain, profile, f, obs, st, tick) {
    clearControlKeys(f);
    const stageMidX = (st.x1 + st.x2) * 0.5;
    const leftSide = f.x < stageMidX;
    const targetX = leftSide ? st.x1 : st.x2;
    const targetY = st.y;
    const dx = targetX - f.x;
    const dy = targetY - f.y; // > 0 means fighter is ABOVE ledge; < 0 means BELOW ledge
    const distToLedge = Math.hypot(dx, dy);
    const towardLedge = dx >= 0 ? 'right' : 'left';
    const phys = getFighterPhysics(f.id);

    // Always steer horizontally toward the nearest ledge (never drift into the void!)
    const mixupLow = profile.id === 'master' && obs && Math.abs(obs.x - targetX) < 34 && f.y < targetY + 14 && f.airJumps > 0;
    if (!mixupLow || Math.abs(dx) > 22) {
      f.keys[towardLedge] = true;
    }

    // Parabolic double-jump apex prediction: how high can a double jump carry us?
    const airJumps = Number.isFinite(f.airJumps) ? f.airJumps : 0;
    const djHeight = (phys.djVel * phys.djVel) / (2 * Math.max(0.15, phys.gravity));
    const djPeakY = airJumps > 0 ? (f.y - djHeight) : f.y;
    const belowDeck = f.y > targetY + 6;
    const deepBelow = f.y > targetY + 26;
    const falling = (f.vy || 0) >= -0.6;

    // Easy AI occasionally hesitates or burns jump slightly early, but still attempts recovery
    const competent = nextRand(brain) <= profile.recoveryComp;

    // 0. Apollo (janitor) Jetpack Fuel Tank hover-flight recovery!
    if (f.id === 'janitor' && !f.helpless && !f.action && (f.jetFuel || 0) > 6 && !(f.jetLockout > 0)) {
      if (f.y > targetY - 14 || falling) {
        f.keys.up = true;
        f.keys[towardLedge] = true;
        return 'recover_jetpack';
      }
    }

    // 1. Directional Air-Dodge directly into ledge sweetspot (Hard & Master clutch tool!)
    if (profile.airDodgeRecovery && !f.airDodgeUsed && !f.action && !f.helpless &&
        distToLedge < 50 && f.y <= targetY + 24 && f.y >= targetY - 26 &&
        (airJumps <= 0 || f.recoveryUsed)) {
      f.keys[towardLedge] = true;
      if (f.y > targetY + 4) f.keys.up = true;
      f.keys.dodge = true;
      pushInput(f, { k: 'dodge', expire: tick + 6 }, tick);
      return 'recover_air_dodge';
    }

    // 2. Double Jump timing
    if (airJumps > 0 && !f.action && !f.helpless) {
      const wantEarlyEasy = !competent && f.y > targetY - 22 && falling;
      const wantSmartDJ = (deepBelow || (belowDeck && falling) || (Math.abs(dx) > 48 && falling && f.y > targetY - 12));
      if (wantSmartDJ || wantEarlyEasy) {
        f.keys.up = true;
        f.keys[towardLedge] = true;
        pushInput(f, { k: 'jump', expire: tick + 6 }, tick);
        return 'recover_double_jump';
      }
    }

    // 3. Up-Recovery Attack (Up + mp/mk) when below deck or out of air jumps!
    if (!f.recoveryUsed && !f.helpless && !f.action) {
      const needUpRec = (airJumps <= 0 && (f.y > targetY + 2 || Math.abs(dx) > 36 || (falling && f.y > targetY - 10)))
        || (f.y > targetY + 34 && djPeakY > targetY + 4);
      if (needUpRec && (competent || f.y > targetY + 46)) {
        f.keys.up = true;
        f.keys[towardLedge] = true;
        const btn = 'mk';
        pushInput(f, { k: btn, isRecovery: true, expire: tick + 8 }, tick);
        return 'recover_up_special';
      }
    }

    return 'recover_drift';
  }

  // Keep grounded AI from ever walking blindly off the cliff!
  function clampStageEdgeKeys(f, st) {
    if (!f.ground) return;
    if (f.x <= st.x1 + 16) f.keys.left = false;
    if (f.x >= st.x2 - 16) f.keys.right = false;
  }

  function applyHeldIntent(brain, f, st) {
    clearControlKeys(f);
    if (brain.heldGuard) {
      const backKey = (f.dir || 1) === 1 ? 'left' : 'right';
      f.keys[backKey] = true;
      if (brain.heldCrouch) f.keys.down = true;
      clampStageEdgeKeys(f, st);
      return;
    }
    if (brain.heldMoveDir < 0) f.keys.left = true;
    else if (brain.heldMoveDir > 0) f.keys.right = true;
    if (brain.heldCrouch) f.keys.down = true;
    clampStageEdgeKeys(f, st);
  }

  // Layer 3 & 4: Softmax Utility Scorer + Habit Adaptation + Human Imperfection Filter
  function think(game, f, other) {
    if (!f || !other) {
      return { state: 'IDLE', reactionDelay: 16, chosenAction: 'none', offStage: false, habits: createHabitTable() };
    }

    const cfgDiff = getDifficulty();
    if (!f._aiBrain) {
      f._aiBrain = createBrain(f.id, cfgDiff, ((game && game.rng) || 0x12345) ^ (f.id ? f.id.charCodeAt(0) * 997 : 17));
    }
    const brain = f._aiBrain;
    if (brain.fighterId !== f.id) brain.fighterId = f.id;
    if (brain.difficulty !== cfgDiff) {
      brain.difficulty = cfgDiff;
      const nextProf = getProfile(cfgDiff);
      brain.reactionDelay = randInt(brain, nextProf.delayMin, nextProf.delayMax);
    }
    const profile = getProfile(brain.difficulty);
    const st = getStageSurface(game);
    const tick = (game && typeof game.tick === 'number') ? game.tick : (brain.lastTick + 1);

    // Layer 1: Always record current frame into ring buffer & sample strictly delayed observation!
    pushObs(brain, game, f, other);

    if (--brain.delayResampleCd <= 0) {
      brain.reactionDelay = randInt(brain, profile.delayMin, profile.delayMax);
      brain.delayResampleCd = randInt(brain, 40, 85);
    }
    const readDelay = clamp(brain.reactionDelay, profile.delayMin, profile.delayMax);
    const obs = readDelayedObs(brain, tick, readDelay);

    if (brain.specialCd > 0) brain.specialCd--;
    if (brain.parryCooldown > 0) brain.parryCooldown--;
    if (brain.guardHoldTicks > 0) brain.guardHoldTicks--;

    if (obs) updateHabitModel(brain, f, obs);

    const offStage = f.x < st.x1 - 4 || f.x > st.x2 + 4;

    // Layer 2a: Hitstun / Tumble DI Override (highest priority when being hit)
    if ((f.stun > 0 && !f.blockStun) || f.tumble || f.juggle > 0) {
      const diAct = runSurvivalDI(brain, profile, f, st);
      brain.lastState = 'DISADVANTAGE';
      brain.lastActionName = diAct;
      brain.lastAiGuarded = false;
      return {
        state: 'DISADVANTAGE',
        reactionDelay: readDelay,
        chosenAction: diAct,
        offStage,
        habits: cloneHabits(brain.habits),
        difficulty: profile.id,
        obsTick: tick,
        delayedTick: obs ? obs.tick : null
      };
    }

    // Layer 2b: Ledge Hang Solver
    if (f.ledge === 'left' || f.ledge === 'right' || f.state === 'LEDGE_HANG') {
      const ledgeAct = runLedgeSolver(brain, profile, f, obs, st, tick);
      brain.lastState = 'LEDGE';
      brain.lastActionName = ledgeAct;
      brain.lastAiGuarded = false;
      return {
        state: 'LEDGE',
        reactionDelay: readDelay,
        chosenAction: ledgeAct,
        offStage: true,
        habits: cloneHabits(brain.habits),
        difficulty: profile.id,
        obsTick: tick,
        delayedTick: obs ? obs.tick : null
      };
    }

    // Layer 2c: Off-Stage Parabolic Recovery Override
    if (!f.ground && offStage) {
      const recAct = runOffStageRecovery(brain, profile, f, obs, st, tick);
      brain.lastState = 'RECOVERY';
      brain.lastActionName = recAct;
      brain.lastAiGuarded = false;
      return {
        state: 'RECOVERY',
        reactionDelay: readDelay,
        chosenAction: recAct,
        offStage: true,
        habits: cloneHabits(brain.habits),
        difficulty: profile.id,
        obsTick: tick,
        delayedTick: obs ? obs.tick : null
      };
    }

    // Before first delayed observation matures, stand neutral cleanly (zero frame-0 peeking!)
    if (!obs) {
      clearControlKeys(f);
      brain.lastState = 'WAITING_OBS';
      brain.lastActionName = 'wait_obs';
      brain.lastAiGuarded = false;
      return {
        state: 'WAITING_OBS',
        reactionDelay: readDelay,
        chosenAction: 'wait_obs',
        offStage,
        habits: cloneHabits(brain.habits),
        difficulty: profile.id,
        obsTick: tick,
        delayedTick: null
      };
    }

    // Continue active guard hold cleanly between decision ticks
    if (brain.guardHoldTicks > 0 && f.ground && !f.guardBroken) {
      applyHeldIntent(brain, f, st);
      brain.lastAiGuarded = true;
      return {
        state: brain.lastState,
        reactionDelay: readDelay,
        chosenAction: brain.lastActionName,
        offStage,
        habits: cloneHabits(brain.habits),
        difficulty: profile.id,
        obsTick: tick,
        delayedTick: obs.tick
      };
    }

    // Respect human decision cadence between decisions (still maintain smooth movement!)
    if (--brain.thinkCd > 0) {
      applyHeldIntent(brain, f, st);
      return {
        state: brain.lastState,
        reactionDelay: readDelay,
        chosenAction: brain.lastActionName,
        offStage,
        habits: cloneHabits(brain.habits),
        difficulty: profile.id,
        obsTick: tick,
        delayedTick: obs.tick
      };
    }

    brain.thinkCd = randInt(brain, profile.cadenceMin, profile.cadenceMax);
    clearControlKeys(f);
    brain.heldMoveDir = 0;
    brain.heldCrouch = false;
    brain.heldGuard = false;
    brain.lastAiGuarded = false;

    const phys = getFighterPhysics(f.id);
    const dirToOpp = obs.x >= f.x ? 1 : -1;
    const front = (f.dir || dirToOpp) === 1 ? 'right' : 'left';
    const back = front === 'right' ? 'left' : 'right';
    const gap = Math.abs(obs.x - f.x);
    const dy = obs.y - f.y; // > 0 opponent below; < 0 opponent above
    const oppOffStage = obs.x < st.x1 - 4 || obs.x > st.x2 + 4;
    const oppOnLedge = !!(obs.ledge || obs.state === 'LEDGE_HANG');
    const oppAttacking = !!(obs.actionId && obs.actionFrame < obs.actionStart + obs.actionActive);
    const oppInWhiff = !!(obs.actionId && !obs.actionAffected && obs.actionFrame >= obs.actionStart + obs.actionActive);
    const oppVulnerable = obs.stun > 3 && !obs.blockStun;
    const oppHighPct = obs.damagePct >= 82;
    const shot = obs.nearestShot;
    const incomingShot = !!(shot && shot.dist < 125 && ((shot.x < f.x && shot.vx > 0) || (shot.x > f.x && shot.vx < 0)));

    // Determine tactical macro state
    let macroState = 'NEUTRAL';
    if (oppOnLedge) macroState = 'LEDGE_TRAP';
    else if (oppOffStage) macroState = 'EDGE_GUARD';
    else if (oppVulnerable || obs.juggle > 0 || obs.guardBroken > 0) macroState = 'ADVANTAGE';
    else if (!f.ground && obs.ground && dy > 16) macroState = 'DISADVANTAGE';

    // Airborne on-stage behavior (steering, aerials, spikes, landing)
    if (!f.ground) {
      const toward = obs.x >= f.x ? 'right' : 'left';
      if (gap > 16) {
        f.keys[toward] = true;
        brain.heldMoveDir = toward === 'right' ? 1 : -1;
      }
      if (!f.action) {
        const airOpts = [
          { id: 'air_drift', score: 0.45 },
          { id: 'air_attack', score: (gap < 56 && Math.abs(dy) < 42) ? 0.92 : 0.12 },
          { id: 'air_meteor', score: (gap < 48 && dy > 8 && (f.vy || 0) >= 0) ? (0.85 + profile.edgeGuard * 0.4) : 0.08 },
          { id: 'air_up', score: (gap < 52 && dy < -10) ? 0.86 : 0.10 },
          { id: 'air_double_jump', score: (dy < -24 && (f.airJumps || 0) > 0 && (f.vy || 0) > -1) ? 0.78 : 0.06 }
        ];
        const chosen = softmaxChoose(brain, airOpts, profile.tau);
        const pick = chosen ? chosen.id : 'air_drift';
        if (pick === 'air_meteor') {
          f.keys.down = true;
          pushInput(f, { k: nextRand(brain) < 0.5 ? 'mp' : 'mk', expire: tick + 7 }, tick);
        } else if (pick === 'air_up') {
          f.keys.up = true;
          pushInput(f, { k: nextRand(brain) < 0.5 ? 'mp' : 'mk', expire: tick + 7 }, tick);
        } else if (pick === 'air_attack') {
          pushInput(f, { k: nextRand(brain) < 0.5 ? 'mp' : 'mk', expire: tick + 7 }, tick);
        } else if (pick === 'air_double_jump') {
          f.keys.up = true;
          pushInput(f, { k: 'jump', expire: tick + 6 }, tick);
        }
        brain.lastState = macroState;
        brain.lastActionName = pick;
        return {
          state: macroState,
          reactionDelay: readDelay,
          chosenAction: pick,
          offStage: false,
          habits: cloneHabits(brain.habits),
          difficulty: profile.id,
          obsTick: tick,
          delayedTick: obs.tick
        };
      }
      brain.lastState = macroState;
      brain.lastActionName = 'air_follow';
      return {
        state: macroState,
        reactionDelay: readDelay,
        chosenAction: 'air_follow',
        offStage: false,
        habits: cloneHabits(brain.habits),
        difficulty: profile.id,
        obsTick: tick,
        delayedTick: obs.tick
      };
    }

    // Grounded Utility Scoring (Layer 3 + Habit Weight + Archetype Flavor)
    const hw = profile.habitWeight;
    const hJump = brain.habits.approach.jump;
    const hDash = brain.habits.approach.dash;
    const hLedgeRoll = brain.habits.fromLedge.roll;
    const hLedgeJump = brain.habits.fromLedge.jump;
    const chainLen = Array.isArray(f.chainSeq) ? f.chainSeq.length : 0;
    const candidates = [];

    // 1. Combo continuation / kill confirm (ADVANTAGE)
    if ((oppVulnerable || obs.juggle > 0) && gap < 66 && Math.abs(dy) < 48) {
      const withinCap = chainLen < profile.maxChain;
      const dropRoll = nextRand(brain) < profile.comboDrop;
      if (withinCap && !dropRoll) {
        candidates.push({ id: 'combo_chain', score: 1.28 + (profile.killConfirm && oppHighPct ? 0.25 : 0) });
        if ((f.superMeter || 0) >= 100 && (oppHighPct || chainLen >= 2)) {
          candidates.push({ id: 'super_finisher', score: 1.42 });
        }
      }
    }

    // 2. Defensive responses to delayed attacks & projectiles
    if (oppAttacking && gap < (obs.actionRange || 58) + 22 && Math.abs(dy) < 46 && !f.guardBroken) {
      const canGuard = nextRand(brain) < profile.guardRate;
      if (canGuard) {
        const tryParry = brain.parryCooldown <= 0 && nextRand(brain) < profile.parryRate;
        candidates.push({ id: tryParry ? 'parry_guard' : 'guard_block', score: tryParry ? 1.32 : 1.15 });
      }
      if ((profile.id === 'hard' || profile.id === 'master') && gap < 52) {
        candidates.push({ id: 'spot_dodge', score: 0.72 + (obs.actionGrab ? 0.45 : 0) });
      }
    }
    if (incomingShot) {
      if (f.id === 'bored' && shot.dist < 82) {
        // Bored Guy Take-a-Number projectile absorb!
        candidates.push({ id: 'bored_absorb', score: 1.05 + hw * 0.4 });
      }
      if (nextRand(brain) < profile.guardRate + 0.15) {
        candidates.push({ id: 'guard_shot', score: 1.02 });
      }
      candidates.push({ id: 'jump_over_shot', score: shot.arc ? 0.42 : 0.94 });
    }

    // 3. Anti-air (reactive to delayed jump OR predictive from jump habit!)
    if ((!obs.ground && gap < 66 && dy < -8) || (hw > 0 && hJump > 0.44 && gap < 86)) {
      const jumpPredBoost = (!obs.ground ? 1.10 : 0.45) + hw * Math.max(0, hJump - 0.25) * 1.4;
      candidates.push({ id: 'anti_air', score: jumpPredBoost });
    }

    // 4. Whiff punish / Guard-Break punish / Heavy Kill Confirm
    if (oppInWhiff && gap < 76) {
      candidates.push({ id: 'heavy_punish', score: 1.18 + (profile.killConfirm && oppHighPct ? 0.22 : 0) });
    }
    if (obs.guardBroken > 0 && gap < 76) {
      candidates.push({ id: (f.superMeter || 0) >= 100 ? 'super_finisher' : 'heavy_punish', score: 1.45 });
    }

    // 5. Ledge-Trap & Edge-Guard (when opponent is off-stage or hanging!)
    if (oppOnLedge || oppOffStage) {
      const targetLedgeX = obs.x < (st.x1 + st.x2) * 0.5 ? st.x1 : st.x2;
      const inlandDir = targetLedgeX === st.x1 ? 1 : -1;
      const distFromLedge = Math.abs(f.x - targetLedgeX);

      if (oppOnLedge) {
        // Predict ledge roll if player rolls often
        if (hw > 0 && hLedgeRoll > 0.36) {
          candidates.push({ id: 'trap_roll', score: 1.08 + hw * hLedgeRoll * 0.9, targetX: targetLedgeX + inlandDir * 68 });
        }
        if (hw > 0 && hLedgeJump > 0.36) {
          candidates.push({ id: 'trap_jump', score: 1.02 + hw * hLedgeJump * 0.9, targetX: targetLedgeX + inlandDir * 24 });
        }
        candidates.push({ id: 'ledge_space', score: distFromLedge > 44 ? 0.95 : 0.55, targetX: targetLedgeX + inlandDir * 30 });
        if (distFromLedge < 46) {
          candidates.push({ id: 'low_sweep', score: 0.82 });
          candidates.push({ id: 'heavy_punish', score: 0.72 });
        }
      } else {
        // Opponent recovering off-stage
        candidates.push({ id: 'ledge_space', score: 0.92, targetX: targetLedgeX + inlandDir * 26 });
        if (profile.edgeGuard > 0.35 && distFromLedge < 36 && obs.y < st.y + 18 && (f.airJumps || 0) > 0 && nextRand(brain) < profile.edgeGuard) {
          candidates.push({ id: 'edge_guard_spike', score: 0.85 + profile.edgeGuard * 0.45 });
        }
        if (phys.hasArc && distFromLedge < 65) {
          candidates.push({ id: 'arc_projectile', score: 0.88 });
        }
      }
    }

    // 6. Mixups against blocking/crouching opponent
    if ((obs.guard || obs.crouch) && gap < 62) {
      candidates.push({ id: 'overhead_mixup', score: 0.98 + (obs.crouch ? 0.25 : 0) });
      candidates.push({ id: 'low_sweep', score: obs.crouch ? 0.25 : 0.86 });
      if (gap < 44) candidates.push({ id: 'grab_or_throw', score: 0.76 });
    }

    // 7. Standard Neutral Footsies, Movement & Pokes
    const rushBonus = phys.archetype === 'rushdown' ? 0.18 : 0;
    const zoneBonus = phys.archetype === 'zoner' ? 0.22 : 0;
    const baitBonus = phys.archetype === 'bait' ? 0.16 : 0;
    const bruiserBonus = phys.archetype === 'bruiser' ? 0.15 : 0;

    // Layer 4: Intentional spacing whiff on lower difficulties!
    const whiffExtra = nextRand(brain) < profile.whiffRate ? randRange(brain, 14, 28) : 0;
    const pokeReach = 58 + whiffExtra;

    if (gap > 64) {
      candidates.push({ id: 'approach_dash', score: 0.78 + rushBonus + (gap > 110 ? 0.18 : 0) });
      candidates.push({ id: 'approach_walk', score: 0.66 + baitBonus });
      if (gap > 72 && gap < 145) {
        candidates.push({ id: 'jump_in', score: 0.48 + rushBonus });
      }
      if (phys.hasArc && gap > 68 && gap < 165) {
        candidates.push({ id: 'arc_projectile', score: 0.70 + zoneBonus });
      }
      if (phys.specialProj && brain.specialCd <= 0 && gap > 86) {
        candidates.push({ id: 'special_proj', score: 0.72 + zoneBonus });
      }
    }
    if (gap <= pokeReach) {
      candidates.push({ id: 'jab_poke', score: 0.84 + (hw * hDash * 0.45) });
      candidates.push({ id: 'low_sweep', score: 0.68 });
      candidates.push({ id: 'fwd_heavy', score: 0.62 + bruiserBonus + (oppHighPct && profile.killConfirm ? 0.34 : 0) });
      candidates.push({ id: 'retreat_space', score: 0.42 + zoneBonus + baitBonus });
      if (f.id === 'bored' && gap < 56) {
        // Bored Guy DMV Judge Stamp!
        candidates.push({ id: 'overhead_mixup', score: 0.78 });
      }
    }
    if (gap > 56 && gap <= 84 && whiffExtra > 0) {
      // Controlled whiff poke outside ideal range
      candidates.push({ id: 'whiff_poke', score: 0.88 });
    }
    candidates.push({ id: 'wait_footsie', score: profile.id === 'easy' ? 0.56 : 0.28 + baitBonus });

    if ((f.superMeter || 0) >= 100 && gap < 86 && !obs.invul && brain.specialCd <= 0) {
      candidates.push({ id: 'super_finisher', score: oppHighPct ? 1.18 : 0.82 });
    }

    const picked = softmaxChoose(brain, candidates, profile.tau) || { id: 'wait_footsie' };
    const act = picked.id;

    // Execute chosen virtual controller outputs (ONLY f.keys & f.buffer!)
    switch (act) {
      case 'combo_chain': {
        const step = chainLen;
        if (step === 0) {
          pushInput(f, { k: 'mp', expire: tick + 9 }, tick);
        } else if (step === 1) {
          if (nextRand(brain) < 0.45) f.keys[front] = true;
          pushInput(f, { k: 'mk', expire: tick + 9 }, tick);
        } else if (step === 2 && oppHighPct && profile.killConfirm) {
          f.keys[front] = true;
          pushInput(f, { k: 'mp', expire: tick + 9 }, tick);
        } else if (step === 2) {
          f.keys.up = nextRand(brain) < 0.42;
          if (!f.keys.up) f.keys[front] = true;
          pushInput(f, { k: nextRand(brain) < 0.55 ? 'mp' : 'mk', expire: tick + 9 }, tick);
        } else {
          f.keys[front] = true;
          pushInput(f, { k: 'mk', expire: tick + 9 }, tick);
        }
        break;
      }
      case 'super_finisher':
        pushInput(f, { k: 'hp', isSuper: true, expire: tick + 12 }, tick);
        brain.specialCd = 95;
        break;
      case 'parry_guard':
        f.keys[back] = true;
        f.keys.down = obs.actionLevel === 'low';
        brain.heldGuard = true;
        brain.heldCrouch = f.keys.down;
        brain.guardHoldTicks = 5; // crisp parry window!
        brain.parryCooldown = 28;
        brain.lastAiGuarded = true;
        break;
      case 'guard_block':
      case 'guard_shot':
        f.keys[back] = true;
        f.keys.down = obs.actionLevel === 'low' || (act === 'guard_block' && obs.actionLevel !== 'high' && nextRand(brain) < 0.45);
        brain.heldGuard = true;
        brain.heldCrouch = f.keys.down;
        brain.guardHoldTicks = randInt(brain, 10, 18);
        brain.lastAiGuarded = true;
        break;
      case 'spot_dodge':
        f.keys.down = true;
        f.keys.dodge = true;
        pushInput(f, { k: 'dodge', expire: tick + 6 }, tick);
        break;
      case 'bored_absorb':
        f.keys.down = true;
        f.keys.special = true;
        pushInput(f, { k: 'special', expire: tick + 8 }, tick);
        break;
      case 'jump_over_shot':
        f.keys[front] = true;
        brain.heldMoveDir = front === 'right' ? 1 : -1;
        pushInput(f, { k: 'jump', expire: tick + 6 }, tick);
        break;
      case 'anti_air':
        if (phys.specialAA && brain.specialCd <= 0 && nextRand(brain) < 0.35) {
          pushInput(f, { k: 'mp', special: phys.specialAA, expire: tick + 8 }, tick);
          brain.specialCd = 75;
        } else {
          f.keys.up = true;
          pushInput(f, { k: nextRand(brain) < 0.5 ? 'mp' : 'mk', expire: tick + 7 }, tick);
        }
        break;
      case 'heavy_punish':
      case 'fwd_heavy':
        f.keys[front] = true;
        pushInput(f, { k: nextRand(brain) < 0.6 ? 'mp' : 'mk', expire: tick + 8 }, tick);
        break;
      case 'overhead_mixup':
        f.keys[back] = true;
        pushInput(f, { k: nextRand(brain) < 0.65 ? 'mp' : 'mk', expire: tick + 8 }, tick);
        break;
      case 'low_sweep':
        f.keys.down = true;
        if (gap > 36) f.keys[front] = true;
        pushInput(f, { k: 'mk', expire: tick + 8 }, tick);
        break;
      case 'grab_or_throw':
        f.keys[front] = true;
        pushInput(f, { k: 'hp', expire: tick + 7 }, tick);
        break;
      case 'arc_projectile':
        f.keys.down = true;
        pushInput(f, { k: 'mp', expire: tick + 8 }, tick);
        brain.specialCd = 42;
        break;
      case 'special_proj':
        pushInput(f, { k: 'mp', special: phys.specialProj, expire: tick + 8 }, tick);
        brain.specialCd = randInt(brain, 55, 95);
        break;
      case 'trap_roll':
      case 'trap_jump':
      case 'ledge_space': {
        const tx = Number.isFinite(picked.targetX) ? picked.targetX : (st.x1 + st.x2) * 0.5;
        if (Math.abs(f.x - tx) > 10) {
          const mv = tx > f.x ? 'right' : 'left';
          f.keys[mv] = true;
          brain.heldMoveDir = mv === 'right' ? 1 : -1;
        } else if (act === 'trap_jump') {
          f.keys.up = true;
          pushInput(f, { k: 'mp', expire: tick + 7 }, tick);
        } else if (act === 'trap_roll') {
          f.keys[front] = true;
          pushInput(f, { k: 'mk', expire: tick + 7 }, tick);
        }
        break;
      }
      case 'edge_guard_spike': {
        const towardOpp = obs.x >= f.x ? 'right' : 'left';
        f.keys[towardOpp] = true;
        brain.heldMoveDir = towardOpp === 'right' ? 1 : -1;
        pushInput(f, { k: 'jump', expire: tick + 6 }, tick);
        break;
      }
      case 'approach_dash':
      case 'approach_walk':
        f.keys[front] = true;
        brain.heldMoveDir = front === 'right' ? 1 : -1;
        break;
      case 'retreat_space':
        f.keys[back] = true;
        brain.heldMoveDir = back === 'right' ? 1 : -1;
        break;
      case 'jump_in':
        f.keys[front] = true;
        brain.heldMoveDir = front === 'right' ? 1 : -1;
        pushInput(f, { k: 'jump', expire: tick + 6 }, tick);
        break;
      case 'jab_poke':
      case 'whiff_poke':
        pushInput(f, { k: nextRand(brain) < 0.62 ? 'mp' : 'mk', expire: tick + 8 }, tick);
        break;
      case 'wait_footsie':
      default:
        break;
    }

    // Never walk off cliff while grounded (unless explicitly leaping off for an intentional edge-guard!)
    if (act !== 'edge_guard_spike') {
      clampStageEdgeKeys(f, st);
    }

    brain.lastState = macroState;
    brain.lastActionName = act;

    return {
      state: macroState,
      reactionDelay: readDelay,
      chosenAction: act,
      offStage: false,
      habits: cloneHabits(brain.habits),
      difficulty: profile.id,
      obsTick: tick,
      delayedTick: obs.tick
    };
  }

  window.WWInkAI = {
    DIFFICULTY_PROFILES: DEFAULT_PROFILES,
    createBrain,
    resetBrain,
    setDifficulty,
    getDifficulty,
    getProfile,
    pushObs,
    readDelayedObs,
    think
  };
})();
