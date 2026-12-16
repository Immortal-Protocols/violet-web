(() => {
  'use strict';

  // Ink Circuit — First-Class Training Mode & Hand-Inked Debug Visualizers (window.WWInkTraining)
  // Zero-friction passive dummy default ('stand' — NEVER attacks unless changed!),
  // 14 dummy presets including 300f record/playback, save-state & instant reset,
  // exact 1x/0.5x/0.25x/pause+step pacing, SF6-style 60f Frame Meter, 16-entry Input History,
  // Hitbox/Hurtbox/Ledge/DI ±18° Launch Trajectory Cone, and clickable Quick-Bar.

  const W = 384;
  const H = 224;
  const GROUND_DEFAULT = 189;
  const FRAME_METER_LEN = 60;
  const INPUT_HISTORY_LEN = 16;
  const MAX_RECORD_FRAMES = 300;
  const DI_CONE_RAD = 18 * Math.PI / 180;
  const INK_KB_DECAY = 0.106;

  const DUMMY_MODES = Object.freeze([
    'stand',
    'crouch',
    'jump',
    'guard',
    'guard_after_first',
    'mash_jab',
    'roll_escape',
    'di_in',
    'di_out',
    'recover_ledge',
    'cpu_normal',
    'cpu_hard',
    'record',
    'playback'
  ]);

  const RESET_PRESETS = Object.freeze(['center', 'ledge_left', 'ledge_right', 'offstage']);
  const SPEED_STEPS = Object.freeze([1, 0.5, 0.25, 0]);
  const PCT_STEPS = Object.freeze([0, 40, 80, 120, 160, 200]);

  const DIR_GLYPHS = Object.freeze({
    7: '↖', 8: '↑', 9: '↗',
    4: '←', 5: '●', 6: '→',
    1: '↙', 2: '↓', 3: '↘'
  });

  const METER_COLORS = Object.freeze({
    idle:       '#E2DDD2',
    startup:    '#22C55E',
    active:     '#EF4444',
    recovery:   '#3B82F6',
    hitstun:    '#EAB308',
    blockstun:  '#F59E0B',
    intangible: '#06B6D4'
  });

  const PAPER = '#FAF9F5';
  const INK = '#111111';

  const options = {
    dummyMode: 'stand',
    autoResetPct: true,
    resetPctValue: 0,
    unlimitedHp: true,
    resetPreset: 'center',
    showBoxes: false,
    showFrameMeter: true,
    showInputHistory: true,
    speed: 1
  };

  const state = {
    initialized: false,
    pendingSingleSteps: 0,
    savedSnapshot: null,
    inputHistory: [[], []],
    frameMeter: [
      new Array(FRAME_METER_LEN).fill('idle'),
      new Array(FRAME_METER_LEN).fill('idle')
    ],
    frameData: {
      start: 0,
      active: 0,
      recovery: 0,
      total: 0,
      adv: 0,
      dmg: 0,
      kb: 0,
      moveId: ''
    },
    stats: {
      comboHits: 0,
      comboDamage: 0,
      maxCombo: 0,
      scalingPct: 100,
      lastKb: 0,
      lastHitstun: 0,
      lastAdvantage: 0
    },
    dummy: {
      wasHitInExchange: false,
      guardAfterArmed: false,
      guardAfterHold: 0,
      jumpCd: 0,
      mashPending: false,
      rollPending: false,
      prevP2Hp: 220,
      prevP2Pct: 0,
      prevP2Stun: 0,
      prevP1Combo: 0,
      idleAfterHitTicks: 0,
      aiNormalBrain: null,
      aiHardBrain: null,
      recordedFrames: [],
      playIndex: 0,
      prevPlayKeys: null
    },
    quickBarRects: []
  };

  function num(v, fb) {
    return (typeof v === 'number' && Number.isFinite(v)) ? v : fb;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function getStageSurface(game) {
    if (game && game.mainStage && Number.isFinite(game.mainStage.x1) && Number.isFinite(game.mainStage.x2)) {
      return game.mainStage;
    }
    if (typeof window !== 'undefined' && window.WWInkStages && typeof window.WWInkStages.getStageDef === 'function' && game && game.opponent) {
      const def = window.WWInkStages.getStageDef(game.opponent);
      if (def && Number.isFinite(def.x1)) return def;
    }
    return { x1: 56, x2: 328, y: GROUND_DEFAULT, thickness: 30 };
  }

  function clearKeys(f) {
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

  function cloneKeys(keys) {
    const k = keys || {};
    return {
      left: !!k.left,
      right: !!k.right,
      up: !!k.up,
      down: !!k.down,
      lp: !!k.lp,
      mp: !!k.mp,
      hp: !!k.hp,
      lk: !!k.lk,
      mk: !!k.mk,
      hk: !!k.hk,
      dodge: !!k.dodge,
      guard: !!k.guard,
      special: !!k.special
    };
  }

  function pushBuf(f, entry, tick) {
    if (!Array.isArray(f.buffer)) f.buffer = [];
    f.buffer.push({ pushedAt: tick, expire: tick + 8, ...entry });
    if (f.buffer.length > 7) f.buffer.shift();
  }

  function resetMetersAndTrackers(game) {
    state.frameMeter[0].fill('idle');
    state.frameMeter[1].fill('idle');
    state.stats.comboHits = 0;
    state.stats.comboDamage = 0;
    state.stats.scalingPct = 100;
    state.dummy.wasHitInExchange = false;
    state.dummy.guardAfterArmed = false;
    state.dummy.guardAfterHold = 0;
    state.dummy.jumpCd = 0;
    state.dummy.mashPending = false;
    state.dummy.rollPending = false;
    state.dummy.idleAfterHitTicks = 0;
    state.dummy.prevP1Combo = 0;
    const p2 = game && game.f && game.f[1];
    state.dummy.prevP2Hp = p2 ? num(p2.hp, 220) : 220;
    state.dummy.prevP2Pct = p2 ? num(p2.damagePct, options.resetPctValue) : options.resetPctValue;
    state.dummy.prevP2Stun = 0;
  }

  function init(game) {
    state.initialized = true;
    state.pendingSingleSteps = 0;
    state.inputHistory[0] = [];
    state.inputHistory[1] = [];
    state.stats.maxCombo = 0;
    state.stats.lastKb = 0;
    state.stats.lastHitstun = 0;
    state.stats.lastAdvantage = 0;
    state.dummy.aiNormalBrain = null;
    state.dummy.aiHardBrain = null;
    state.dummy.recordedFrames = [];
    state.dummy.playIndex = 0;
    state.dummy.prevPlayKeys = null;
    resetMetersAndTrackers(game);
    if (game) {
      game.trainingMode = true;
      if (game.f && game.f[1]) {
        clearKeys(game.f[1]);
        if (options.resetPctValue > 0) game.f[1].damagePct = options.resetPctValue;
      }
    }
    buildQuickBarRects();
    return getState();
  }

  // Exact pacing for 1x / 0.5x / 0.25x / paused + single-frame step
  function shouldStepFrame(renderTick) {
    const t = Math.max(0, Math.floor(num(renderTick, 0)));
    if (options.speed === 0) {
      if (state.pendingSingleSteps > 0) {
        state.pendingSingleSteps--;
        return true;
      }
      return false;
    }
    if (options.speed === 0.5) return (t % 2) === 0;
    if (options.speed === 0.25) return (t % 4) === 0;
    return true;
  }

  function requestSingleStep() {
    options.speed = 0;
    state.pendingSingleSteps++;
    return state.pendingSingleSteps;
  }

  function setOption(key, val) {
    if (!(key in options)) return options;
    switch (key) {
      case 'dummyMode': {
        const mode = String(val || 'stand').toLowerCase();
        if (DUMMY_MODES.includes(mode)) {
          options.dummyMode = mode;
          state.dummy.guardAfterArmed = false;
          state.dummy.guardAfterHold = 0;
          state.dummy.mashPending = false;
          state.dummy.rollPending = false;
          if (mode === 'record') {
            state.dummy.recordedFrames = [];
          } else if (mode === 'playback') {
            state.dummy.playIndex = 0;
            state.dummy.prevPlayKeys = null;
          }
        }
        break;
      }
      case 'resetPreset': {
        const p = String(val || 'center').toLowerCase();
        if (RESET_PRESETS.includes(p)) options.resetPreset = p;
        break;
      }
      case 'resetPctValue':
        options.resetPctValue = clamp(Math.round(num(val, 0)), 0, 200);
        break;
      case 'speed':
        options.speed = SPEED_STEPS.includes(val) ? val : 1;
        if (options.speed !== 0) state.pendingSingleSteps = 0;
        break;
      case 'autoResetPct':
      case 'unlimitedHp':
      case 'showBoxes':
      case 'showFrameMeter':
      case 'showInputHistory':
        options[key] = !!val;
        break;
    }
    buildQuickBarRects();
    return { ...options };
  }

  function getState() {
    return {
      options: { ...options },
      stats: { ...state.stats },
      frameData: { ...state.frameData },
      frameMeter: [state.frameMeter[0].slice(), state.frameMeter[1].slice()],
      inputHistory: [
        state.inputHistory[0].map(e => ({ ...e, badges: e.badges.slice() })),
        state.inputHistory[1].map(e => ({ ...e, badges: e.badges.slice() }))
      ],
      hasSavedState: !!state.savedSnapshot,
      recordedCount: state.dummy.recordedFrames.length,
      pendingSingleSteps: state.pendingSingleSteps
    };
  }

  function recordInput(port, keys, tick) {
    const idx = port === 1 ? 1 : 0;
    const k = keys || {};
    const dx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const dy = (k.up ? 1 : 0) - (k.down ? 1 : 0);
    const numpad = 5 + dx + 3 * dy;
    const glyph = DIR_GLYPHS[numpad] || '●';

    const badges = [];
    if (k.lp || k.mp || k.hp) badges.push('P');
    if (k.lk || k.mk || k.hk) badges.push('K');
    if (k.special) badges.push('SP');
    if (k.dodge || k.guard) badges.push('DG');

    const sig = numpad + ':' + badges.join(',');
    const list = state.inputHistory[idx];
    const head = list[0];
    if (head && head.sig === sig) {
      head.frames = Math.min(999, head.frames + 1);
      head.lastTick = num(tick, head.lastTick + 1);
      return head;
    }

    const entry = {
      sig,
      numpad,
      glyph,
      badges,
      frames: 1,
      tick: num(tick, 0),
      lastTick: num(tick, 0)
    };
    list.unshift(entry);
    if (list.length > INPUT_HISTORY_LEN) list.length = INPUT_HISTORY_LEN;
    return entry;
  }

  function cloneFighterState(f) {
    if (!f) return null;
    const copy = {
      id: f.id,
      x: num(f.x, 192),
      y: num(f.y, GROUND_DEFAULT),
      dir: f.dir || 1,
      vx: num(f.vx, 0),
      vy: num(f.vy, 0),
      kbVx: num(f.kbVx, 0),
      kbVy: num(f.kbVy, 0),
      carry: num(f.carry, 0),
      ground: !!f.ground,
      crouch: !!f.crouch,
      state: f.state || 'IDLE',
      stateFrame: num(f.stateFrame, 0),
      hp: num(f.hp, 220),
      maxHp: num(f.maxHp, 220),
      trail: num(f.trail, 220),
      pendingDamage: num(f.pendingDamage, 0),
      damagePct: num(f.damagePct, 0),
      stun: num(f.stun, 0),
      blockStun: !!f.blockStun,
      hitstun: num(f.hitstun, 0),
      knock: num(f.knock, 0),
      knockAir: !!f.knockAir,
      juggle: num(f.juggle, 0),
      juggleHits: num(f.juggleHits, 0),
      tumble: !!f.tumble,
      helpless: !!f.helpless,
      recoveryUsed: !!f.recoveryUsed,
      airJumps: num(f.airJumps, 1),
      airDodgeUsed: !!f.airDodgeUsed,
      invul: num(f.invul, 0),
      superMeter: num(f.superMeter, 0),
      guardHits: num(f.guardHits, 0),
      guardBroken: num(f.guardBroken, 0),
      guardDecay: num(f.guardDecay, 0),
      guard: !!f.guard,
      ledge: f.ledge || null,
      ledgeTimer: num(f.ledgeTimer, 0),
      ledgeAction: f.ledgeAction || null,
      ledgeActionFrame: num(f.ledgeActionFrame, 0),
      ledgeRegrabCd: num(f.ledgeRegrabCd, 0),
      ledgeGrabCount: num(f.ledgeGrabCount, 0),
      combo: num(f.combo, 0),
      comboTime: num(f.comboTime, 0),
      action: f.action ? { ...f.action } : null,
      frame: num(f.frame, 0),
      affected: !!f.affected,
      affectedBlocked: !!f.affectedBlocked,
      charging: !!f.charging,
      chargeFrames: num(f.chargeFrames, 0),
      chargeRatio: num(f.chargeRatio, 0),
      judgeNum: num(f.judgeNum, 0),
      lastJudgeNum: num(f.lastJudgeNum, 0),
      lastLaunchDiag: f.lastLaunchDiag ? { ...f.lastLaunchDiag } : null
    };
    return copy;
  }

  function applyFighterSnapshot(f, snap) {
    if (!f || !snap) return;
    Object.assign(f, {
      ...snap,
      action: snap.action ? { ...snap.action } : null,
      lastLaunchDiag: snap.lastLaunchDiag ? { ...snap.lastLaunchDiag } : null
    });
    clearKeys(f);
    if (Array.isArray(f.buffer)) f.buffer.length = 0;
  }

  function saveState(game) {
    if (!game) return null;
    if (typeof game.saveSnapshot === 'function') {
      state.savedSnapshot = game.saveSnapshot();
      return state.savedSnapshot;
    }
    state.savedSnapshot = {
      tick: num(game.tick, 0),
      clock: num(game.clock, 99 * 40),
      freeze: num(game.freeze, 0),
      superFreeze: num(game.superFreeze, 0),
      f: Array.isArray(game.f) ? game.f.map(cloneFighterState) : [],
      shots: Array.isArray(game.shots) ? game.shots.map(p => ({ ...p })) : []
    };
    return state.savedSnapshot;
  }

  function loadState(game) {
    if (!game || !state.savedSnapshot) return false;
    if (typeof game.loadSnapshot === 'function') {
      game.loadSnapshot(state.savedSnapshot);
      resetMetersAndTrackers(game);
      return true;
    }
    const snap = state.savedSnapshot;
    if (Number.isFinite(snap.tick)) game.tick = snap.tick;
    if (Number.isFinite(snap.clock)) game.clock = snap.clock;
    if (Number.isFinite(snap.freeze)) game.freeze = snap.freeze;
    if (Number.isFinite(snap.superFreeze)) game.superFreeze = snap.superFreeze;
    if (Array.isArray(game.f) && Array.isArray(snap.f)) {
      for (let i = 0; i < Math.min(game.f.length, snap.f.length); i++) {
        applyFighterSnapshot(game.f[i], snap.f[i]);
      }
    }
    if (Array.isArray(game.shots)) {
      game.shots = Array.isArray(snap.shots) ? snap.shots.map(p => ({ ...p })) : [];
    }
    if (Array.isArray(game.fx)) game.fx.length = 0;
    resetMetersAndTrackers(game);
    return true;
  }

  function reset(game, preset) {
    const usePreset = RESET_PRESETS.includes(preset) ? preset : options.resetPreset;
    options.resetPreset = usePreset;
    if (!game) return false;

    if (typeof game.resetTraining === 'function') {
      game.resetTraining(usePreset);
      resetMetersAndTrackers(game);
      return true;
    }

    const st = getStageSurface(game);
    const midX = (st.x1 + st.x2) * 0.5;
    const deckY = st.y;
    const [p1, p2] = game.f || [];

    const scrub = (f) => {
      if (!f) return;
      clearKeys(f);
      if (Array.isArray(f.buffer)) f.buffer.length = 0;
      if (Array.isArray(f.chainSeq)) f.chainSeq.length = 0;
      f.vx = 0;
      f.vy = 0;
      f.kbVx = 0;
      f.kbVy = 0;
      f.carry = 0;
      f.crouch = false;
      f.action = null;
      f.frame = 0;
      f.affected = false;
      f.affectedBlocked = false;
      f.stun = 0;
      f.hitstun = 0;
      f.blockStun = false;
      f.knock = 0;
      f.knockAir = false;
      f.juggle = 0;
      f.juggleHits = 0;
      f.dizzy = 0;
      f.daze = 0;
      f.coma = false;
      f.tumble = false;
      f.helpless = false;
      f.recoveryUsed = false;
      f.airJumps = f.maxAirJumps || 1;
      f.airDodgeUsed = false;
      f.ledge = null;
      f.ledgeTimer = 0;
      f.ledgeAction = null;
      f.ledgeRegrabCd = 0;
      f.ledgeGrabCount = 0;
      f.guardHits = 0;
      f.guardBroken = 0;
      f.guard = false;
      f.proxGuard = false;
      f.invul = 0;
      f.combo = 0;
      f.comboTime = 0;
      f.charging = false;
      f.chargeFrames = 0;
      f.chargeRatio = 0;
      f.hp = f.maxHp || 220;
      f.trail = f.hp;
      f.pendingDamage = 0;
      f.lastLaunchDiag = null;
    };

    scrub(p1);
    scrub(p2);

    if (p1 && p2) {
      if (usePreset === 'ledge_left') {
        p1.x = st.x1 + 52; p1.y = deckY; p1.dir = -1; p1.ground = true; p1.state = 'IDLE';
        p2.x = st.x1 + 16; p2.y = deckY; p2.dir = 1;  p2.ground = true; p2.state = 'IDLE';
      } else if (usePreset === 'ledge_right') {
        p1.x = st.x2 - 52; p1.y = deckY; p1.dir = 1;  p1.ground = true; p1.state = 'IDLE';
        p2.x = st.x2 - 16; p2.y = deckY; p2.dir = -1; p2.ground = true; p2.state = 'IDLE';
      } else if (usePreset === 'offstage') {
        p1.x = st.x2 - 22; p1.y = deckY; p1.dir = 1;  p1.ground = true; p1.state = 'IDLE';
        p2.x = st.x2 + 46; p2.y = deckY - 10; p2.dir = -1; p2.ground = false; p2.state = 'AIR';
      } else {
        // center
        p1.x = midX - 48; p1.y = deckY; p1.dir = 1;  p1.ground = true; p1.state = 'IDLE';
        p2.x = midX + 48; p2.y = deckY; p2.dir = -1; p2.ground = true; p2.state = 'IDLE';
      }
      p1.damagePct = 0;
      p2.damagePct = options.resetPctValue;
    }

    if (Array.isArray(game.shots)) game.shots.length = 0;
    if (Array.isArray(game.fx)) game.fx.length = 0;
    game.freeze = 0;
    game.superFreeze = 0;
    resetMetersAndTrackers(game);
    return true;
  }

  function classifyFrameState(f) {
    if (!f) return 'idle';
    if (f.invul > 0 && !f.action) return 'intangible';
    if (f.stun > 0 || f.hitstun > 0 || f.juggle > 0 || f.tumble) {
      return f.blockStun ? 'blockstun' : 'hitstun';
    }
    if (f.action) {
      const m = f.action;
      const start = num(m.start, 0);
      const active = num(m.active, 0);
      const fr = num(f.frame, 0);
      if (f.charging || fr < start) return 'startup';
      if (fr < start + active) return 'active';
      return 'recovery';
    }
    if (f.state === 'SPOT_DODGE' || f.state === 'ROLL' || f.state === 'AIR_DODGE' || f.state === 'PARRY') {
      return 'intangible';
    }
    return 'idle';
  }

  function updateFrameMeterAndStats(game, p1, p2) {
    const c0 = classifyFrameState(p1);
    const c1 = classifyFrameState(p2);
    state.frameMeter[0].shift();
    state.frameMeter[0].push(c0);
    state.frameMeter[1].shift();
    state.frameMeter[1].push(c1);

    // Capture P1 active move numeric frame data & advantage
    if (p1 && p1.action) {
      const m = p1.action;
      const start = num(m.start, 0);
      const active = num(m.active, 0);
      const recovery = num(m.recovery, 0);
      const total = start + active + recovery;
      state.frameData.start = start;
      state.frameData.active = active;
      state.frameData.recovery = recovery;
      state.frameData.total = total;
      state.frameData.dmg = num(m.damage, 0);
      state.frameData.moveId = m.moveAnim || m.id || '';

      if (p1.affected && p2) {
        const remRec = Math.max(0, total - num(p1.frame, 0));
        const oppStun = Math.max(num(p2.stun, 0), num(p2.hitstun, 0));
        const adv = oppStun - remRec;
        state.frameData.adv = adv;
        state.stats.lastAdvantage = adv;
      }
    }

    // Track combo damage, hits, scaling, knockback, hitstun
    if (p1 && p2) {
      const curHp = num(p2.hp, 220);
      const curPct = num(p2.damagePct, 0);
      const hpDelta = Math.max(0, state.dummy.prevP2Hp - curHp);
      const pctDelta = Math.max(0, curPct - state.dummy.prevP2Pct);
      const dmgDelta = pctDelta > 0 ? pctDelta : hpDelta;
      const oppInHitstun = (p2.stun > 0 && !p2.blockStun) || p2.hitstun > 0 || p2.juggle > 0 || !!p2.tumble;

      if (oppInHitstun || dmgDelta > 0) {
        const hits = Math.max(num(p1.combo, 0), dmgDelta > 0 ? state.stats.comboHits + 1 : state.stats.comboHits);
        if (hits > state.stats.comboHits || dmgDelta > 0) {
          state.stats.comboHits = hits;
          state.stats.comboDamage = Math.round((state.stats.comboDamage + dmgDelta) * 10) / 10;
          if (hits > state.stats.maxCombo) state.stats.maxCombo = hits;
          state.stats.scalingPct = Math.max(55, Math.round((1 - Math.max(0, hits - 1) * 0.08) * 100));
        }
        if (p2.lastLaunchDiag) {
          state.stats.lastKb = Math.round(num(p2.lastLaunchDiag.kb, 0) * 10) / 10;
          state.stats.lastHitstun = Math.round(num(p2.lastLaunchDiag.hitstun, 0));
          state.frameData.kb = state.stats.lastKb;
        } else if (p2.stun > 0 && !p2.blockStun) {
          state.stats.lastHitstun = Math.max(state.stats.lastHitstun, Math.round(p2.stun));
          const kbEst = Math.round(Math.hypot(num(p2.kbVx || p2.vx || p2.carry, 0), num(p2.kbVy || p2.vy, 0)) * 10) / 10;
          if (kbEst > 0) {
            state.stats.lastKb = kbEst;
            state.frameData.kb = kbEst;
          }
        }
      } else if (!oppInHitstun && state.stats.comboHits > 0) {
        // Combo finished; keep last readout visible until next hit starts!
        if (p1.combo === 0 && state.dummy.prevP1Combo > 0) {
          state.stats.comboHits = 0;
          state.stats.comboDamage = 0;
          state.stats.scalingPct = 100;
        }
      }
      state.dummy.prevP1Combo = num(p1.combo, 0);
    }
  }

  function applyDummyBehavior(game, p1, p2, st) {
    const mode = options.dummyMode;
    const tick = num(game.tick, 0);
    const awayKey = p1.x >= p2.x ? 'left' : 'right';
    const towardKey = awayKey === 'left' ? 'right' : 'left';
    const d = state.dummy;

    const p2Hp = num(p2.hp, 220);
    const p2Pct = num(p2.damagePct, 0);
    const p2HitNow = (p2.stun > 0 && !p2.blockStun) || p2.hitstun > 0 || p2.juggle > 0 || p2Hp < d.prevP2Hp || p2Pct > d.prevP2Pct;
    const p2BlockedNow = p2.stun > 0 && !!p2.blockStun;
    const p1Attacking = !!(p1.action && !p1.charging);
    const p1Level = p1Attacking ? (p1.action.level || 'mid') : '';

    // 1. Stationary passive dummy (DEFAULT — ZERO attacks ever!)
    if (mode === 'stand') {
      clearKeys(p2);
      return;
    }

    // 2. Crouch passive
    if (mode === 'crouch') {
      clearKeys(p2);
      p2.keys.down = true;
      return;
    }

    // 3. Repeated jump dummy
    if (mode === 'jump') {
      clearKeys(p2);
      if (d.jumpCd > 0) d.jumpCd--;
      if (p2.ground && !p2.stun && !p2.knock && d.jumpCd <= 0) {
        p2.keys.up = true;
        pushBuf(p2, { k: 'jump', expire: tick + 6 }, tick);
        d.jumpCd = 24;
      }
      return;
    }

    // 4. Guard All
    if (mode === 'guard') {
      clearKeys(p2);
      p2.keys[awayKey] = true;
      p2.keys.down = p1Level === 'low';
      if (p2.ground && !p2.action && !p2.stun && !p2.knock && !p2.juggle && !p2.guardBroken) {
        p2.guard = true;
      }
      return;
    }

    // 5. Guard After First Hit (true-combo verifier!)
    if (mode === 'guard_after_first') {
      clearKeys(p2);
      if (p2HitNow) {
        d.guardAfterArmed = true;
        d.guardAfterHold = 52;
      }
      if (d.guardAfterArmed) {
        p2.keys[awayKey] = true;
        p2.keys.down = p1Level === 'low';
        if (p2.ground && !p2.action && !p2.stun && !p2.knock && !p2.juggle && !p2.guardBroken) {
          p2.guard = true;
        }
        if (!p2HitNow && !p2BlockedNow && !p1Attacking) {
          if (--d.guardAfterHold <= 0) {
            d.guardAfterArmed = false;
          }
        }
      }
      return;
    }

    // 6. Mash Jab on recovery (frame-trap tester!)
    if (mode === 'mash_jab') {
      clearKeys(p2);
      if (p2HitNow || p2BlockedNow) {
        d.mashPending = true;
      }
      if (d.mashPending && p2.ground && !p2.stun && !p2.knock && !p2.juggle && !p2.action) {
        pushBuf(p2, { k: 'mp', expire: tick + 6 }, tick);
        d.mashPending = false;
      }
      return;
    }

    // 7. Roll Escape after hit/block
    if (mode === 'roll_escape') {
      clearKeys(p2);
      if (p2HitNow || p2BlockedNow) {
        d.rollPending = true;
      }
      if (d.rollPending && p2.ground && !p2.stun && !p2.knock && !p2.juggle && !p2.action) {
        const escapeKey = p2.x < (st.x1 + st.x2) * 0.5 ? 'right' : 'left';
        p2.keys[escapeKey] = true;
        p2.keys.dodge = true;
        pushBuf(p2, { k: 'dodge', expire: tick + 6 }, tick);
        d.rollPending = false;
      }
      return;
    }

    // 8. DI Inward (Survival DI toward center/attacker during hitstun/tumble)
    if (mode === 'di_in') {
      clearKeys(p2);
      if (p2HitNow || p2.tumble) {
        p2.keys[towardKey] = true;
        p2.keys.up = true;
      }
      return;
    }

    // 9. DI Outward (Combo-escape DI away from attacker during hitstun/tumble)
    if (mode === 'di_out') {
      clearKeys(p2);
      if (p2HitNow || p2.tumble) {
        p2.keys[awayKey] = true;
        p2.keys.down = true;
      }
      return;
    }

    // 10. Recover Ledge (passive on-stage; recovers cleanly when knocked off-stage!)
    if (mode === 'recover_ledge') {
      clearKeys(p2);
      const offStage = p2.x < st.x1 - 4 || p2.x > st.x2 + 4;
      if (p2.ledge === 'left' || p2.ledge === 'right') {
        if ((p2.ledgeTimer || 0) >= 10) {
          p2.keys[p2.ledge === 'left' ? 'right' : 'left'] = true;
        }
        return;
      }
      if (!p2.ground && offStage && !p2.stun && !p2.tumble) {
        const targetX = p2.x < (st.x1 + st.x2) * 0.5 ? st.x1 : st.x2;
        const towardLedge = targetX >= p2.x ? 'right' : 'left';
        p2.keys[towardLedge] = true;
        if (p2.y > st.y + 16 && (p2.airJumps || 0) > 0 && !p2.action && !p2.helpless) {
          p2.keys.up = true;
          pushBuf(p2, { k: 'jump', expire: tick + 6 }, tick);
        } else if ((p2.airJumps || 0) <= 0 && !p2.recoveryUsed && !p2.helpless && !p2.action && p2.y > st.y + 4) {
          p2.keys.up = true;
          pushBuf(p2, { k: 'mp', isRecovery: true, expire: tick + 8 }, tick);
        }
      }
      return;
    }

    // 11 & 12. CPU Normal / CPU Hard (delegates cleanly to WWInkAI!)
    if (mode === 'cpu_normal' || mode === 'cpu_hard') {
      const ai = typeof window !== 'undefined' && window.WWInkAI;
      if (ai && typeof ai.think === 'function') {
        const diff = mode === 'cpu_hard' ? 'hard' : 'normal';
        const slot = mode === 'cpu_hard' ? 'aiHardBrain' : 'aiNormalBrain';
        if (!d[slot] || d[slot].fighterId !== p2.id) {
          d[slot] = ai.createBrain(p2.id, diff, 0x7A1234);
        }
        p2._aiBrain = d[slot];
        ai.think(game, p2, p1);
      } else {
        clearKeys(p2);
      }
      return;
    }

    // 13. Record P2 inputs (up to 300 frames)
    if (mode === 'record') {
      if (d.recordedFrames.length < MAX_RECORD_FRAMES) {
        d.recordedFrames.push(cloneKeys(p2.keys));
      }
      return;
    }

    // 14. Playback recorded P2 inputs (loops cleanly!)
    if (mode === 'playback') {
      if (!d.recordedFrames.length) {
        clearKeys(p2);
        return;
      }
      const frameKeys = d.recordedFrames[d.playIndex % d.recordedFrames.length];
      const prevKeys = d.prevPlayKeys || {};
      clearKeys(p2);
      for (const k in frameKeys) {
        if (k in p2.keys || k === 'dodge' || k === 'guard' || k === 'special') {
          p2.keys[k] = !!frameKeys[k];
        }
      }
      const edgeBtns = ['lp', 'mp', 'hp', 'lk', 'mk', 'hk', 'dodge', 'special'];
      for (let i = 0; i < edgeBtns.length; i++) {
        const b = edgeBtns[i];
        if (frameKeys[b] && !prevKeys[b]) {
          pushBuf(p2, { k: b, expire: tick + 8 }, tick);
        }
      }
      if (frameKeys.up && !prevKeys.up) {
        pushBuf(p2, { k: 'jump', expire: tick + 6 }, tick);
      }
      d.prevPlayKeys = frameKeys;
      d.playIndex = (d.playIndex + 1) % d.recordedFrames.length;
    }
  }

  function step(game) {
    if (!game || !Array.isArray(game.f) || game.f.length < 2) return null;
    if (!state.initialized) init(game);

    const [p1, p2] = game.f;
    const st = getStageSurface(game);
    const d = state.dummy;

    // Infinite match clock in Training Mode
    if (typeof game.clock === 'number' && game.clock < 99 * 40) {
      game.clock = 99 * 40;
    }

    // Record P1 live input history automatically
    if (p1 && p1.keys) {
      recordInput(0, p1.keys, game.tick);
    }

    // Run dummy controller
    applyDummyBehavior(game, p1, p2, st);

    // Update Frame Meter & Combo/KB stats
    updateFrameMeterAndStats(game, p1, p2);

    // Unlimited HP & Auto-Reset % after combo ends (60f idle)
    const p2Actionable = p2.ground && !p2.stun && !p2.hitstun && !p2.juggle && !p2.knock && !p2.tumble;
    const tookDamage = (p2.hp < (p2.maxHp || 220)) || (num(p2.damagePct, 0) !== options.resetPctValue);

    if (options.unlimitedHp && p2.hp <= 24) {
      p2.hp = p2.maxHp || 220;
      p2.trail = p2.hp;
      p2.pendingDamage = 0;
    }
    if (options.unlimitedHp && p1.hp <= 24) {
      p1.hp = p1.maxHp || 220;
      p1.trail = p1.hp;
      p1.pendingDamage = 0;
    }

    if (options.autoResetPct && p2Actionable && tookDamage) {
      d.idleAfterHitTicks++;
      if (d.idleAfterHitTicks >= 60) {
        p2.damagePct = options.resetPctValue;
        p2.hp = p2.maxHp || 220;
        p2.trail = p2.hp;
        p2.pendingDamage = 0;
        p2.guardHits = 0;
        p2.guardBroken = 0;
        d.idleAfterHitTicks = 0;
      }
    } else if (!p2Actionable) {
      d.idleAfterHitTicks = 0;
    }

    // Auto-respawn cleanly at center if fighter falls past void blast zone in Training
    const blast = game.blastZone || { left: st.x1 - 148, right: st.x2 + 148, top: -84, bottom: 308 };
    for (let i = 0; i < 2; i++) {
      const f = game.f[i];
      if (!f) continue;
      if (f.x < blast.left || f.x > blast.right || f.y > blast.bottom || (f.y < blast.top && (f.stun > 0 || f.tumble))) {
        const midX = (st.x1 + st.x2) * 0.5;
        f.x = i === 0 ? midX - 40 : midX + 40;
        f.y = st.y - 26;
        f.vx = 0;
        f.vy = 0;
        f.kbVx = 0;
        f.kbVy = 0;
        f.ground = false;
        f.stun = 0;
        f.hitstun = 0;
        f.knock = 0;
        f.tumble = false;
        f.helpless = false;
        f.recoveryUsed = false;
        f.airJumps = f.maxAirJumps || 1;
        f.ledge = null;
        f.damagePct = i === 1 ? options.resetPctValue : 0;
        f.hp = f.maxHp || 220;
        f.trail = f.hp;
      }
    }

    d.prevP2Hp = num(p2.hp, 220);
    d.prevP2Pct = num(p2.damagePct, 0);
    d.prevP2Stun = num(p2.stun, 0);

    return getState();
  }

  // ---- SAFE CANVAS HELPERS (Works on real Canvas2D & headless Node mock contexts!) ----
  function setDash(g, arr) {
    if (g && typeof g.setLineDash === 'function') g.setLineDash(arr);
  }

  function strokeRectSafe(g, x, y, w, h) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) return;
    if (typeof g.strokeRect === 'function') {
      g.strokeRect(x, y, w, h);
    } else if (typeof g.beginPath === 'function') {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + w, y);
      g.lineTo(x + w, y + h);
      g.lineTo(x, y + h);
      g.closePath();
      g.stroke();
    }
  }

  function fillRectSafe(g, x, y, w, h) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) return;
    if (typeof g.fillRect === 'function') g.fillRect(x, y, w, h);
  }

  function drawTextSafe(g, str, x, y, opts) {
    if (!g || typeof g.fillText !== 'function') return;
    const sx = num(x, 0);
    const sy = num(y, 0);
    const o = opts || {};
    g.font = o.font || 'bold 6px monospace';
    g.textAlign = o.align || 'left';
    g.textBaseline = o.baseline || 'middle';
    g.fillStyle = o.color || INK;
    g.fillText(String(str), sx, sy);
  }

  function deriveHurtbox(f) {
    if (f.hurtbox && Number.isFinite(f.hurtbox.x) && Number.isFinite(f.hurtbox.w)) {
      return f.hurtbox;
    }
    const x = num(f.x, 192);
    const y = num(f.y, GROUND_DEFAULT);
    const h = f.crouch ? 44 : f.ground ? 66 : 60;
    const w = 24;
    return { x: x - w * 0.5, y: y - h, w, h };
  }

  function deriveHitboxes(f) {
    if (Array.isArray(f.hitboxes) && f.hitboxes.length) {
      return f.hitboxes;
    }
    const m = f.action;
    if (!m || f.charging) return [];
    const fr = num(f.frame, 0);
    const start = num(m.start, 0);
    const active = num(m.active, 0);
    if (fr < start || fr >= start + active) return [];

    const x = num(f.x, 192);
    const y = num(f.y, GROUND_DEFAULT);
    const dir = f.dir || 1;
    const range = num(m.range, 44);
    let top = y - 56;
    let bot = y - 26;
    if (m.level === 'low') { top = y - 20; bot = y - 2; }
    else if (m.groundPound || m.meteorSpike) { top = y - 62; bot = y + 12; }
    else if (m.launch || m.rise) { top = y - 70; bot = y - 14; }
    else if (m.stance === 'air') { top = y - 34; bot = y + 2; }

    const bx = m.around ? (x - range) : (dir === 1 ? x - 4 : x - range);
    const bw = m.around ? (range * 2) : (range + 4);
    const kind = m.grab ? 'grab' : (m.meteorSpike || m.charged ? 'sweetspot' : 'hit');
    return [{ x: bx, y: top, w: bw, h: Math.max(8, bot - top), kind }];
  }

  // ---- WORLD-SPACE OVERLAY: Hitboxes, Hurtboxes, Ledge Sweetspots, Stage Solid Body & DI ±18° Cone ----
  function drawWorldOverlay(g, game, view) {
    if (!g || !game || !options.showBoxes) return;
    const st = getStageSurface(game);
    const x1 = num(st.x1, 56);
    const x2 = num(st.x2, 328);
    const sy = num(st.y, GROUND_DEFAULT);
    const thick = num(st.thickness, 30);

    g.save();
    g.lineWidth = 1.25;

    // 1. Stage Solid Body & Underside Anti-Clipping Bounds
    setDash(g, [4, 3]);
    g.strokeStyle = 'rgba(17, 17, 17, 0.78)';
    strokeRectSafe(g, x1, sy, x2 - x1, thick);
    setDash(g, []);

    // 2. Left & Right Ledge-Grab Sweetspot Brackets (Amber!)
    const ledges = [
      { x: x1, dir: 1 },
      { x: x2, dir: -1 }
    ];
    for (let i = 0; i < ledges.length; i++) {
      const L = ledges[i];
      const lx = L.dir === 1 ? L.x - 24 : L.x - 6;
      const ly = sy - 16;
      g.fillStyle = 'rgba(245, 158, 11, 0.24)';
      g.strokeStyle = 'rgba(217, 119, 6, 0.92)';
      fillRectSafe(g, lx, ly, 30, 34);
      strokeRectSafe(g, lx, ly, 30, 34);
    }

    // 3. Fighters: Hurtbox, Active Hitboxes, Airborne Ledge Grab Box, and DI ±18° Launch Trajectory Cone
    const fighters = Array.isArray(game.f) ? game.f : [];
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (!f) continue;

      // Hurtbox
      const hb = deriveHurtbox(f);
      const isInvul = (f.invul || 0) > 0;
      const isArmored = !!(f.action && f.action.armor);
      g.fillStyle = isInvul ? 'rgba(56, 189, 248, 0.34)' : isArmored ? 'rgba(250, 204, 21, 0.34)' : 'rgba(34, 197, 94, 0.28)';
      g.strokeStyle = isInvul ? '#0284C7' : isArmored ? '#CA8A04' : '#16A34A';
      setDash(g, [3, 2]);
      fillRectSafe(g, hb.x, hb.y, hb.w, hb.h);
      strokeRectSafe(g, hb.x, hb.y, hb.w, hb.h);
      setDash(g, []);

      // Airborne Ledge-Grab Box around upper torso
      if (!f.ground && !f.ledge) {
        const dir = f.dir || 1;
        const bx = dir === 1 ? f.x - 6 : f.x - 24;
        const by = f.y - 64;
        g.strokeStyle = 'rgba(245, 158, 11, 0.72)';
        setDash(g, [2, 2]);
        strokeRectSafe(g, bx, by, 30, 46);
        setDash(g, []);
      }

      // Active Hitboxes
      const hits = deriveHitboxes(f);
      for (let j = 0; j < hits.length; j++) {
        const box = hits[j];
        if (!box) continue;
        const k = box.kind || 'hit';
        g.fillStyle = k === 'grab' ? 'rgba(168, 85, 247, 0.42)' : k === 'sweetspot' ? 'rgba(249, 115, 22, 0.50)' : 'rgba(239, 68, 68, 0.42)';
        g.strokeStyle = k === 'grab' ? '#7E22CE' : k === 'sweetspot' ? '#EA580C' : '#DC2626';
        fillRectSafe(g, box.x, box.y, box.w, box.h);
        strokeRectSafe(g, box.x, box.y, box.w, box.h);
      }

      // Launch Trajectory Dotted Arc + Shaded ±18° DI Cone
      const diag = f.lastLaunchDiag || ((f.tumble || f.hitstun > 0 || (f.stun > 0 && !f.blockStun)) && (Math.abs(f.kbVx || f.vx || 0) > 0.6 || Math.abs(f.kbVy || f.vy || 0) > 0.6)
        ? (() => {
            const vx0 = num(f.kbVx, num(f.vx, 0));
            const vy0 = num(f.kbVy, num(f.vy, 0));
            const v0 = Math.hypot(vx0, vy0) || 1;
            return { ux: vx0 / v0, uy: vy0 / v0, fx: vx0 / v0, fy: vy0 / v0, v0, kb: v0 / 0.062, hitstun: num(f.hitstun, num(f.stun, 12)), diDeg: 0 };
          })()
        : null);

      if (diag && Number.isFinite(diag.ux) && Number.isFinite(diag.uy) && diag.v0 > 0.2) {
        const ox = num(f.x, 192);
        const oy = num(f.y, GROUND_DEFAULT) - 34;
        const coneLen = clamp(diag.v0 * 11, 28, 96);
        const baseAng = Math.atan2(diag.uy, diag.ux);

        // Shaded ±18° DI Cone wedge
        if (typeof g.beginPath === 'function') {
          g.beginPath();
          g.moveTo(ox, oy);
          if (typeof g.arc === 'function') {
            g.arc(ox, oy, coneLen, baseAng - DI_CONE_RAD, baseAng + DI_CONE_RAD);
          } else {
            g.lineTo(ox + Math.cos(baseAng - DI_CONE_RAD) * coneLen, oy + Math.sin(baseAng - DI_CONE_RAD) * coneLen);
            g.lineTo(ox + Math.cos(baseAng + DI_CONE_RAD) * coneLen, oy + Math.sin(baseAng + DI_CONE_RAD) * coneLen);
          }
          g.closePath();
          g.fillStyle = 'rgba(59, 130, 246, 0.18)';
          g.fill();
          g.strokeStyle = 'rgba(37, 99, 235, 0.65)';
          setDash(g, [2, 2]);
          g.stroke();
          setDash(g, []);

          // Dotted predicted parabolic trajectory curve (base launch)
          g.beginPath();
          let px = ox;
          let py = oy;
          let kvx = diag.fx * diag.v0;
          let kvy = diag.fy * diag.v0;
          let gravVy = 0;
          const decX = Math.abs(diag.fx) * INK_KB_DECAY;
          const decY = Math.abs(diag.fy) * INK_KB_DECAY;
          g.moveTo(px, py);
          for (let stepIdx = 0; stepIdx < 22; stepIdx++) {
            kvx = kvx > 0 ? Math.max(0, kvx - decX) : Math.min(0, kvx + decX);
            kvy = kvy > 0 ? Math.max(0, kvy - decY) : Math.min(0, kvy + decY);
            gravVy = Math.min(6.6, gravVy + 0.42);
            px += kvx;
            py += kvy + gravVy * 0.55;
            if (Number.isFinite(px) && Number.isFinite(py)) g.lineTo(px, py);
          }
          g.strokeStyle = '#DC2626';
          g.lineWidth = 1.4;
          setDash(g, [3, 3]);
          g.stroke();
          setDash(g, []);

          // Actual post-DI launch vector ray
          const ex = ox + diag.fx * coneLen;
          const ey = oy + diag.fy * coneLen;
          g.beginPath();
          g.moveTo(ox, oy);
          g.lineTo(ex, ey);
          g.strokeStyle = '#111111';
          g.lineWidth = 1.6;
          g.stroke();
        }
      }
    }

    // 4. Projectile Hitboxes
    const shots = Array.isArray(game.shots) ? game.shots : [];
    for (let i = 0; i < shots.length; i++) {
      const p = shots[i];
      if (!p || p.dead) continue;
      const r = num(p.radius, 14);
      const px = num(p.x, 0);
      const py = num(p.y, 0);
      g.fillStyle = 'rgba(239, 68, 68, 0.35)';
      g.strokeStyle = '#B91C1C';
      fillRectSafe(g, px - r, py - r, r * 2, r * 2);
      strokeRectSafe(g, px - r, py - r, r * 2, r * 2);
    }

    g.restore();
  }

  // ---- CLICKABLE QUICK-BAR LAYOUT (384x224 Logical HUD Space) ----
  function shortDummyLabel(mode) {
    const map = {
      stand: 'STAND',
      crouch: 'CROUCH',
      jump: 'JUMP',
      guard: 'GUARD',
      guard_after_first: 'BLK 2ND',
      mash_jab: 'MASH P',
      roll_escape: 'ROLL',
      di_in: 'DI IN',
      di_out: 'DI OUT',
      recover_ledge: 'RECOV',
      cpu_normal: 'CPU N',
      cpu_hard: 'CPU H',
      record: 'REC',
      playback: 'PLAY'
    };
    return map[mode] || 'STAND';
  }

  function buildQuickBarRects() {
    const spdLabel = options.speed === 0 ? 'PAUSE' : (options.speed + 'x');
    const items = [
      { id: 'dummy', label: 'DMY:' + shortDummyLabel(options.dummyMode), w: 58 },
      { id: 'speed', label: 'SPD:' + spdLabel, w: 46 },
      { id: 'step',  label: '+1F', w: 22 },
      { id: 'boxes', label: 'BOX:' + (options.showBoxes ? 'ON' : 'OFF'), w: 42 },
      { id: 'pct',   label: 'PCT:' + options.resetPctValue + '%', w: 46 },
      { id: 'reset', label: 'RESET', w: 34 }
    ];
    const gap = 3;
    let totalW = 0;
    for (let i = 0; i < items.length; i++) totalW += items[i].w + (i > 0 ? gap : 0);
    let x = Math.round((W - totalW) * 0.5);
    const y = 33;
    const h = 12;
    const rects = [];
    for (let i = 0; i < items.length; i++) {
      rects.push({ id: items[i].id, label: items[i].label, x, y, w: items[i].w, h });
      x += items[i].w + gap;
    }
    state.quickBarRects = rects;
    return rects;
  }

  function drawHandInkedCard(g, x, y, w, h, fill) {
    g.fillStyle = INK;
    fillRectSafe(g, x + 1.5, y + 1.5, w, h);
    g.fillStyle = fill || PAPER;
    fillRectSafe(g, x, y, w, h);
    g.strokeStyle = INK;
    g.lineWidth = 1.1;
    strokeRectSafe(g, x, y, w, h);
  }

  // ---- HUD OVERLAY: Input History, SF6 60f Frame Meter, Combo Stats & Clickable Quick-Bar ----
  function drawHudOverlay(g, game, view) {
    if (!g) return;
    g.save();
    if (view && Number.isFinite(view.s) && Number.isFinite(view.ox) && Number.isFinite(view.oy) && typeof g.setTransform === 'function') {
      g.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
    }

    // 1. Compact Clickable Training Quick-Bar (top-center)
    const buttons = buildQuickBarRects();
    for (let i = 0; i < buttons.length; i++) {
      const b = buttons[i];
      const active = (b.id === 'boxes' && options.showBoxes) || (b.id === 'step' && options.speed === 0);
      drawHandInkedCard(g, b.x, b.y, b.w, b.h, active ? '#111111' : PAPER);
      drawTextSafe(g, b.label, b.x + b.w * 0.5, b.y + b.h * 0.5 + 0.5, {
        font: 'bold 5.5px monospace',
        align: 'center',
        color: active ? PAPER : INK
      });
    }

    // 2. Left-Edge Scrolling 16-Entry Input History
    if (options.showInputHistory) {
      const hx = 4;
      const hy = 54;
      const hw = 46;
      const hh = 152;
      drawHandInkedCard(g, hx, hy, hw, hh, PAPER);
      drawTextSafe(g, 'INPUTS', hx + hw * 0.5, hy + 5.5, { font: 'bold 5px monospace', align: 'center', color: INK });

      const hist = state.inputHistory[0];
      const rowH = 8.6;
      for (let i = 0; i < Math.min(INPUT_HISTORY_LEN, hist.length); i++) {
        const e = hist[i];
        const ry = hy + 12 + i * rowH;
        drawTextSafe(g, e.glyph, hx + 5, ry + 3, { font: 'bold 6.5px monospace', align: 'center', color: INK });

        let bx = hx + 11;
        for (let j = 0; j < Math.min(2, e.badges.length); j++) {
          const badge = e.badges[j];
          const bw = badge.length > 1 ? 10 : 7;
          g.fillStyle = INK;
          fillRectSafe(g, bx, ry - 0.5, bw, 6.8);
          drawTextSafe(g, badge, bx + bw * 0.5, ry + 3, { font: 'bold 4.8px monospace', align: 'center', color: PAPER });
          bx += bw + 1.5;
        }
        drawTextSafe(g, e.frames + 'f', hx + hw - 2, ry + 3, { font: 'bold 4.8px monospace', align: 'right', color: '#444444' });
      }
    }

    // 3. Top-Right Combo & KB Telemetry Card (shifted clear of top-right #menu button)
    const cx = 278;
    const cy = 58;
    const cw = 78;
    const ch = 48;
    drawHandInkedCard(g, cx, cy, cw, ch, PAPER);
    drawTextSafe(g, 'COMBO  ' + state.stats.comboHits + ' (MAX ' + state.stats.maxCombo + ')', cx + 4, cy + 8, { font: 'bold 5.2px monospace' });
    drawTextSafe(g, 'DMG    ' + state.stats.comboDamage + ' (' + state.stats.scalingPct + '%)', cx + 4, cy + 17, { font: 'bold 5.2px monospace' });
    drawTextSafe(g, 'LAST KB ' + state.stats.lastKb.toFixed(1), cx + 4, cy + 26, { font: 'bold 5.2px monospace' });
    drawTextSafe(g, 'HITSTUN ' + state.stats.lastHitstun + 'f', cx + 4, cy + 35, { font: 'bold 5.2px monospace' });
    const advStr = (state.stats.lastAdvantage >= 0 ? '+' : '') + state.stats.lastAdvantage + 'f';
    drawTextSafe(g, 'ADV     ' + advStr, cx + 4, cy + 43, { font: 'bold 5.2px monospace', color: state.stats.lastAdvantage >= 0 ? '#15803D' : '#B91C1C' });

    // 4. Bottom SF6-Style 60-Frame Scrolling Timeline Bar
    if (options.showFrameMeter) {
      const mx = 56;
      const my = 186;
      const mw = 272;
      const mh = 34;
      drawHandInkedCard(g, mx, my, mw, mh, PAPER);

      const fd = state.frameData;
      const advSign = fd.adv >= 0 ? '+' : '';
      const readout = 'START ' + fd.start + 'f  ACT ' + fd.active + 'f  REC ' + fd.recovery + 'f  ADV ' + advSign + fd.adv + 'f  DMG ' + fd.dmg + '  KB ' + num(fd.kb, 0).toFixed(1);
      drawTextSafe(g, readout, mx + mw * 0.5, my + 6.5, { font: 'bold 5.4px monospace', align: 'center', color: INK });

      const barX = mx + 18;
      const cellW = (mw - 24) / FRAME_METER_LEN;
      const cellGap = 0.5;
      const rowLabels = ['P1', 'P2'];
      for (let p = 0; p < 2; p++) {
        const ry = my + 12 + p * 10;
        drawTextSafe(g, rowLabels[p], mx + 4, ry + 4, { font: 'bold 5.5px monospace', color: INK });
        const row = state.frameMeter[p];
        for (let i = 0; i < FRAME_METER_LEN; i++) {
          const cat = row[i] || 'idle';
          g.fillStyle = METER_COLORS[cat] || METER_COLORS.idle;
          fillRectSafe(g, barX + i * cellW, ry, Math.max(1, cellW - cellGap), 7.5);
        }
        g.strokeStyle = 'rgba(17,17,17,0.5)';
        g.lineWidth = 0.7;
        strokeRectSafe(g, barX, ry, mw - 24, 7.5);
      }
    }

    g.restore();
  }

  function hitTestQuickBar(x, y, game) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (!state.quickBarRects.length) buildQuickBarRects();
    for (let i = 0; i < state.quickBarRects.length; i++) {
      const b = state.quickBarRects[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        let value = null;
        if (b.id === 'dummy') {
          const nextIdx = (DUMMY_MODES.indexOf(options.dummyMode) + 1) % DUMMY_MODES.length;
          setOption('dummyMode', DUMMY_MODES[nextIdx]);
          value = options.dummyMode;
        } else if (b.id === 'speed') {
          const nextIdx = (SPEED_STEPS.indexOf(options.speed) + 1) % SPEED_STEPS.length;
          setOption('speed', SPEED_STEPS[nextIdx]);
          value = options.speed;
        } else if (b.id === 'step') {
          value = requestSingleStep();
        } else if (b.id === 'boxes') {
          setOption('showBoxes', !options.showBoxes);
          value = options.showBoxes;
        } else if (b.id === 'pct') {
          const curIdx = PCT_STEPS.indexOf(options.resetPctValue);
          const nextIdx = (curIdx + 1) % PCT_STEPS.length;
          setOption('resetPctValue', PCT_STEPS[nextIdx]);
          if (game && game.f && game.f[1]) game.f[1].damagePct = options.resetPctValue;
          value = options.resetPctValue;
        } else if (b.id === 'reset') {
          value = reset(game, options.resetPreset);
        }
        buildQuickBarRects();
        return { id: b.id, label: b.label, value };
      }
    }
    return null;
  }

  window.WWInkTraining = {
    DUMMY_MODES,
    RESET_PRESETS,
    SPEED_STEPS,
    init,
    step,
    shouldStepFrame,
    requestSingleStep,
    recordInput,
    setOption,
    getState,
    saveState,
    loadState,
    reset,
    drawWorldOverlay,
    drawHudOverlay,
    drawOverlay: drawHudOverlay,
    hitTestQuickBar
  };
})();
