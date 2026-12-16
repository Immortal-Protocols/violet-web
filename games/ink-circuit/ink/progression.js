(() => {
  'use strict';

  // Ink Circuit — Semi-Procedural 7-Node Branching Circuit Progression Mode (window.WWInkProgression)
  // Pairs all 15 handcrafted void-edge Ink Circuit stages with deterministic seeded branching routes,
  // 4 atmospheric stage moods, 8+1 curated modifiers, optional run-only Ink Stamps (toggleable OFF
  // via puristCircuit), 2-phase Boss Finale, Grade Stamps (S/A/B/C), and persistent localStorage records.

  const STORAGE_KEY = 'ink_circuit_records_v1';

  const PLAYABLE_ROSTER = Object.freeze([
    'ryu', 'honda', 'blanka', 'guile', 'ken', 'chunli', 'zangief', 'dhalsim', 'nib', 'bored', 'robber',
    'neo', 'bolt', 'kuro', 'roller', 'bubba', 'janitor', 'bride', 'ash', 'rocky',
    'knight', 'news', 'caveman', 'swatter', 'ronin', 'axeman', 'monkey', 'ninja', 'paladin',
    'priest', 'shaolin', 'kaze',
    'batter', 'buster', 'aegis', 'lancer', 'noir', 'sniper', 'kingpin',
    'whip', 'breacher', 'demoman', 'recon', 'elektra', 'samus', 'yogamom'
  ]);
  const BOSS_ROSTER = Object.freeze(['balrog', 'vega', 'sagat', 'bison']);

  // 3 Masterpiece Hand-Illustrated Void-Edge Stages (2x True Smash Scale, ZERO secondary platforms!)
  const FALLBACK_STAGES = Object.freeze([
    { id: 'kyoto',   name: 'MEADOW LEDGE',   widthTag: 'STANDARD', x1: -88,  x2: 472, y: 189 },
    { id: 'mesa',    name: 'OLD TOWN ROOF',  widthTag: 'WIDE',     x1: -123, x2: 507, y: 188 },
    { id: 'rooftop', name: 'ORCHARD BRIDGE', widthTag: 'COMPACT',  x1: -58,  x2: 442, y: 189 }
  ]);

  // Archetype counter pairings for Node 6 Rival Ambush
  const RIVAL_COUNTERS = Object.freeze({
    ryu:     ['nib', 'robber', 'ken'],
    honda:   ['dhalsim', 'chunli', 'blanka'],
    blanka:  ['nib', 'ryu', 'guile'],
    guile:   ['blanka', 'ken', 'robber'],
    ken:     ['zangief', 'nib', 'honda'],
    chunli:  ['blanka', 'robber', 'ken'],
    zangief: ['dhalsim', 'guile', 'chunli'],
    dhalsim: ['ken', 'blanka', 'robber'],
    nib:     ['ryu', 'bored', 'ken'],
    bored:   ['nib', 'robber', 'ryu'],
    robber:  ['ryu', 'honda', 'nib'],
    neo:     ['janitor', 'dhalsim', 'bolt'],
    bolt:    ['bubba', 'ryu', 'ash'],
    kuro:    ['bride', 'nib', 'rocky'],
    roller:  ['bored', 'robber', 'bolt'],
    bubba:   ['ash', 'honda', 'bolt'],
    janitor: ['neo', 'blanka', 'dhalsim'],
    bride:   ['kuro', 'nib', 'ash'],
    ash:     ['blanka', 'bubba', 'ken'],
    rocky:   ['kuro', 'zangief', 'balrog'],
    knight:  ['caveman', 'axeman', 'bubba'],
    news:    ['bored', 'roller', 'swatter'],
    caveman: ['axeman', 'knight', 'zangief'],
    swatter: ['chunli', 'blanka', 'news'],
    ronin:   ['bride', 'nib', 'kuro'],
    axeman:  ['caveman', 'knight', 'bubba'],
    monkey:  ['kuro', 'blanka', 'swatter'],
    ninja:   ['ronin', 'bride', 'kuro'],
    paladin: ['ronin', 'knight', 'axeman'],
    priest: ['blanka', 'ken', 'paladin'],
    shaolin: ['kuro', 'monkey', 'ronin'],
    kaze: ['ninja', 'ronin', 'bride'],
    batter: ['rocky', 'bubba', 'ryu'],
    buster: ['ronin', 'paladin', 'kaze'],
    aegis: ['paladin', 'lancer', 'knight'],
    lancer: ['paladin', 'aegis', 'ronin'],
    noir: ['kingpin', 'elektra', 'robber'],
    sniper: ['recon', 'samus', 'honda'],
    kingpin: ['noir', 'elektra', 'zangief'],
    whip: ['lancer', 'shaolin', 'kaze'],
    breacher: ['honda', 'demoman', 'recon'],
    demoman: ['breacher', 'honda', 'sniper'],
    recon: ['sniper', 'ninja', 'breacher'],
    elektra: ['noir', 'kingpin', 'ninja'],
    samus: ['sniper', 'janitor', 'neo'],
    yogamom: ['priest', 'shaolin', 'kuro']
  });

  // 4 Atmospheric Stage Moods consumed by WWInkStages (visual-only lighting & weather)
  const MOODS = Object.freeze({
    clear: Object.freeze({
      id: 'clear',
      label: 'DAYLIGHT INK',
      desc: 'Crisp sketchbook paper daylight',
      skyTint: null,
      rain: false,
      lightning: false,
      contrastBoost: 0
    }),
    high_noon: Object.freeze({
      id: 'high_noon',
      label: 'HIGH NOON',
      desc: 'Stark frontier glare & bold shadows',
      skyTint: '#F4ECD8',
      rain: false,
      lightning: false,
      contrastBoost: 0.14
    }),
    twilight: Object.freeze({
      id: 'twilight',
      label: 'TWILIGHT HATCH',
      desc: 'Warm dusk crosshatch horizon',
      skyTint: '#E9D6C3',
      rain: false,
      lightning: false,
      contrastBoost: 0.10
    }),
    storm: Object.freeze({
      id: 'storm',
      label: 'STORM WASH',
      desc: 'Diagonal ink rain & distant thunder flashes',
      skyTint: '#D8DDE3',
      rain: true,
      lightning: true,
      contrastBoost: 0.18
    })
  });

  // Curated Rule Modifiers (standard + 8 gameplay twists) with clean normalized physics hooks
  const BASE_MODIFIER_EFFECT = Object.freeze({
    gravityMul: 1.0,
    fallSpeedMul: 1.0,
    fastFallMul: 1.0,
    tractionMul: 1.0,
    meterGainMul: 1.0,
    guardBreakPips: 3,
    windEnabled: false,
    windPeriod: 240,
    windForce: 0,
    windDuration: 0,
    startDamagePct: 0,
    startHpRatio: 1.0,
    stocks: null,
    heavyKbMul: 1.0,
    chargeKbMul: 1.0,
    heavyHitstopAdd: 0,
    relayOpponents: 1,
    relayHealPct: 0,
    relayHealHpRatio: 0
  });

  const MODIFIERS = Object.freeze({
    standard: Object.freeze({
      id: 'standard',
      name: 'STANDARD CIRCUIT',
      short: 'STD',
      desc: 'Pure Ink Circuit rules.',
      effect: { ...BASE_MODIFIER_EFFECT }
    }),
    heavy_gravity: Object.freeze({
      id: 'heavy_gravity',
      name: 'HEAVY GRAVITY',
      short: 'HEAVY G',
      desc: 'Gravity +35% — fast-fall brawls & brutal meteor spikes!',
      effect: { ...BASE_MODIFIER_EFFECT, gravityMul: 1.35, fallSpeedMul: 1.22, fastFallMul: 1.25 }
    }),
    gust_wind: Object.freeze({
      id: 'gust_wind',
      name: 'GUSTING WIND',
      short: 'WIND',
      desc: 'Periodic crosswind gusts push fighters across the deck.',
      effect: { ...BASE_MODIFIER_EFFECT, windEnabled: true, windPeriod: 240, windForce: 0.14, windDuration: 96 }
    }),
    fragile_shield: Object.freeze({
      id: 'fragile_shield',
      name: 'FRAGILE SHIELD',
      short: '2-PIP GUARD',
      desc: 'Ink Guard shatters in 2 pips instead of 3!',
      effect: { ...BASE_MODIFIER_EFFECT, guardBreakPips: 2 }
    }),
    turbo_meter: Object.freeze({
      id: 'turbo_meter',
      name: 'TURBO METER',
      short: '2X METER',
      desc: '2.0x Super Meter build for both fighters!',
      effect: { ...BASE_MODIFIER_EFFECT, meterGainMul: 2.0 }
    }),
    slick_ink: Object.freeze({
      id: 'slick_ink',
      name: 'SLICK INK',
      short: 'SLICK',
      desc: 'Wet ink deck! Ground traction reduced to 45%.',
      effect: { ...BASE_MODIFIER_EFFECT, tractionMul: 0.45 }
    }),
    sudden_death: Object.freeze({
      id: 'sudden_death',
      name: 'SUDDEN DEATH',
      short: '150% 1-STK',
      desc: 'Both fighters start at 150% damage with 1 Stock!',
      effect: { ...BASE_MODIFIER_EFFECT, startDamagePct: 150, startHpRatio: 0.25, stocks: 1 }
    }),
    giant_swing: Object.freeze({
      id: 'giant_swing',
      name: 'GIANT SWING',
      short: '+25% HEAVY',
      desc: 'Directional Heavies & Charged Smashes gain +25% KB & +2f hitstop!',
      effect: { ...BASE_MODIFIER_EFFECT, heavyKbMul: 1.25, chargeKbMul: 1.25, heavyHitstopAdd: 2 }
    }),
    tag_relay: Object.freeze({
      id: 'tag_relay',
      name: 'TAG RELAY',
      short: '2-FOE RELAY',
      desc: '2 consecutive challengers vs your stock pool (-40% heal between foes).',
      effect: { ...BASE_MODIFIER_EFFECT, relayOpponents: 2, relayHealPct: 40, relayHealHpRatio: 0.40 }
    })
  });

  // Optional Run-Only Ink Stamps (disabled cleanly when puristCircuit is true)
  const STAMPS = Object.freeze({
    double_espresso: Object.freeze({
      id: 'double_espresso',
      name: 'Double Espresso',
      icon: 'CUP',
      desc: '+8% walk & run speed.',
      bonus: { walkSpeedMul: 1.08, runSpeedMul: 1.08 }
    }),
    steel_toe_boots: Object.freeze({
      id: 'steel_toe_boots',
      name: 'Steel-Toe Boots',
      icon: 'BOOT',
      desc: '+12% shield pressure & +6% kick knockback.',
      bonus: { shieldDmgMul: 1.12, kickKbMul: 1.06 }
    }),
    spring_shoes: Object.freeze({
      id: 'spring_shoes',
      name: 'Spring Shoes',
      icon: 'SPRG',
      desc: '+8% double-jump height & +4% jump velocity.',
      bonus: { djVelMul: 1.08, jumpVelMul: 1.04 }
    }),
    dmv_fast_pass: Object.freeze({
      id: 'dmv_fast_pass',
      name: 'DMV Fast-Pass',
      icon: 'PASS',
      desc: '+15% Super Meter gain.',
      bonus: { meterGainMul: 1.15 }
    }),
    thick_paper: Object.freeze({
      id: 'thick_paper',
      name: 'Thick Paper',
      icon: 'PAGE',
      desc: '-8% knockback taken.',
      bonus: { kbTakenMul: 0.92 }
    }),
    paper_cut: Object.freeze({
      id: 'paper_cut',
      name: 'Paper Cut',
      icon: 'CUT',
      desc: '+8% attack damage dealt.',
      bonus: { damageDealtMul: 1.08 }
    })
  });

  const STAMP_IDS = Object.freeze(Object.keys(STAMPS));
  const BONUS_TYPES = Object.freeze(['CAR', 'BARRELS', 'DRUMS']);
  const GRADE_ORDER = Object.freeze({ S: 4, A: 3, B: 2, C: 1 });

  let memoryRecords = null;

  // Mulberry32 deterministic PRNG
  function hashSeed(seed) {
    if (typeof seed === 'number' && Number.isFinite(seed)) {
      return (seed >>> 0) || 0x9E3779B9;
    }
    if (typeof seed === 'string' && seed.length > 0) {
      let h = 2166136261 >>> 0;
      for (let i = 0; i < seed.length; i++) {
        h ^= seed.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h || 0x9E3779B9;
    }
    return ((Date.now() & 0xFFFFFFFF) ^ 0x51A7BEEF) >>> 0;
  }

  function makeRng(seedNum) {
    let state = seedNum >>> 0;
    return function next() {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickOne(rng, list) {
    if (!list || !list.length) return null;
    return list[Math.floor(rng() * list.length)];
  }

  function shuffleCopy(rng, list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getStageCatalog() {
    if (typeof window !== 'undefined' && window.WWInkStages && typeof window.WWInkStages.listStages === 'function') {
      const live = window.WWInkStages.listStages();
      if (Array.isArray(live) && live.length >= 15) {
        return live.map(s => ({
          id: s.id,
          name: s.name || s.id.toUpperCase(),
          widthTag: s.widthTag || 'STANDARD',
          x1: s.x1,
          x2: s.x2,
          y: s.y
        }));
      }
    }
    return FALLBACK_STAGES.slice();
  }

  function isPuristDefault() {
    if (typeof window !== 'undefined' && window.WWInkConfig && typeof window.WWInkConfig.get === 'function') {
      return !!window.WWInkConfig.get()?.gameplay?.puristCircuit;
    }
    return false;
  }

  function normalizeDifficulty(diff) {
    const d = String(diff || 'normal').toLowerCase();
    return (d === 'easy' || d === 'normal' || d === 'hard' || d === 'master') ? d : 'normal';
  }

  function bumpDifficulty(diff) {
    if (diff === 'easy') return 'normal';
    if (diff === 'normal') return 'hard';
    return 'master';
  }

  function getModifierEffect(modId) {
    const def = MODIFIERS[modId] || MODIFIERS.standard;
    return { ...BASE_MODIFIER_EFFECT, ...def.effect, id: def.id };
  }

  function createRun(heroId, difficulty, seed, opts) {
    const hero = PLAYABLE_ROSTER.includes(heroId) ? heroId : 'ryu';
    const diff = normalizeDifficulty(difficulty);
    const seedNum = hashSeed(seed != null ? seed : (hero + ':' + diff + ':' + Date.now()));
    const rng = makeRng(seedNum);
    const puristCircuit = (opts && typeof opts.puristCircuit === 'boolean') ? opts.puristCircuit : isPuristDefault();

    const stages = getStageCatalog();
    const byTag = {
      COMPACT: stages.filter(s => s.widthTag === 'COMPACT' && !BOSS_ROSTER.includes(s.id)),
      STANDARD: stages.filter(s => s.widthTag === 'STANDARD' && !BOSS_ROSTER.includes(s.id)),
      WIDE: stages.filter(s => s.widthTag === 'WIDE' && !BOSS_ROSTER.includes(s.id))
    };

    const usedStages = new Set();
    const takeStage = (preferredTag) => {
      const pool = (byTag[preferredTag] || stages).filter(s => !usedStages.has(s.id));
      const fallback = (byTag[preferredTag] && byTag[preferredTag].length) ? byTag[preferredTag] : stages;
      const chosen = pickOne(rng, pool.length ? pool : fallback);
      usedStages.add(chosen.id);
      return chosen;
    };

    // Draw non-repeating rivals for the 7-node ladder
    const rivals = shuffleCopy(rng, PLAYABLE_ROSTER.filter(id => id !== hero));
    let rivalIdx = 0;
    const takeRival = () => {
      if (rivalIdx >= rivals.length) rivalIdx = 0;
      return rivals[rivalIdx++];
    };

    // Pre-shuffle stamp pairs for Node 2 & Node 4
    const stampDeck = shuffleCopy(rng, STAMP_IDS);

    // Node 1: Warmup Duel (Standard stage, clear mood, balanced rival)
    const st1 = takeStage('STANDARD');
    const node1 = {
      index: 0,
      nodeNumber: 1,
      id: 'node_1',
      kind: 'warmup',
      title: 'WARMUP DUEL',
      isBranch: false,
      rewardStamp: false,
      selectedBranch: 0,
      cleared: false,
      choices: [{
        branchId: '1',
        label: 'WARMUP DUEL',
        opponent: takeRival(),
        stageId: st1.id,
        stageName: st1.name,
        widthTag: st1.widthTag,
        mood: 'clear',
        modifier: 'standard',
        difficulty: diff
      }]
    };

    // Node 2 (2A vs 2B): Compact + Wind/Slick vs Wide + Turbo -> Stamp Choice #1!
    const st2a = takeStage('COMPACT');
    const st2b = takeStage('WIDE');
    const mod2a = rng() < 0.5 ? 'gust_wind' : 'slick_ink';
    const node2 = {
      index: 1,
      nodeNumber: 2,
      id: 'node_2',
      kind: 'branch',
      title: 'FORK I — ARENA CHOICE',
      isBranch: true,
      rewardStamp: !puristCircuit,
      stampOffer: [stampDeck[0], stampDeck[1]],
      selectedBranch: null,
      cleared: false,
      choices: [
        {
          branchId: '2A',
          label: 'COMPACT HAZARD',
          opponent: takeRival(),
          stageId: st2a.id,
          stageName: st2a.name,
          widthTag: st2a.widthTag,
          mood: rng() < 0.5 ? 'high_noon' : 'clear',
          modifier: mod2a,
          difficulty: diff
        },
        {
          branchId: '2B',
          label: 'WIDE TURBO',
          opponent: takeRival(),
          stageId: st2b.id,
          stageName: st2b.name,
          widthTag: st2b.widthTag,
          mood: 'clear',
          modifier: 'turbo_meter',
          difficulty: diff
        }
      ]
    };

    // Node 3: Classic Ink Bonus / Target Encounter (or Hazard Skirmish fallback)
    const st3 = takeStage('STANDARD');
    const bonusType = pickOne(rng, BONUS_TYPES);
    const node3 = {
      index: 2,
      nodeNumber: 3,
      id: 'node_3',
      kind: 'bonus',
      title: 'INK BONUS CHALLENGE',
      isBranch: false,
      rewardStamp: false,
      selectedBranch: 0,
      cleared: false,
      choices: [{
        branchId: '3',
        label: 'BONUS: ' + bonusType,
        bonusType,
        opponent: takeRival(), // Used if game runs as Hazard Skirmish
        stageId: st3.id,
        stageName: st3.name,
        widthTag: st3.widthTag,
        mood: 'high_noon',
        modifier: 'standard',
        difficulty: diff
      }]
    };

    // Node 4 (4A vs 4B): Elite Matchup + Curated Modifier -> Stamp Choice #2!
    const eliteMods = shuffleCopy(rng, ['fragile_shield', 'heavy_gravity', 'giant_swing', 'sudden_death']);
    const st4a = takeStage(rng() < 0.5 ? 'COMPACT' : 'STANDARD');
    const st4b = takeStage(rng() < 0.5 ? 'WIDE' : 'STANDARD');
    const node4 = {
      index: 3,
      nodeNumber: 4,
      id: 'node_4',
      kind: 'branch',
      title: 'FORK II — ELITE TRIAL',
      isBranch: true,
      rewardStamp: !puristCircuit,
      stampOffer: [stampDeck[2], stampDeck[3]],
      selectedBranch: null,
      cleared: false,
      choices: [
        {
          branchId: '4A',
          label: 'ELITE: ' + MODIFIERS[eliteMods[0]].short,
          opponent: takeRival(),
          stageId: st4a.id,
          stageName: st4a.name,
          widthTag: st4a.widthTag,
          mood: 'high_noon',
          modifier: eliteMods[0],
          difficulty: diff
        },
        {
          branchId: '4B',
          label: 'ELITE: ' + MODIFIERS[eliteMods[1]].short,
          opponent: takeRival(),
          stageId: st4b.id,
          stageName: st4b.name,
          widthTag: st4b.widthTag,
          mood: 'twilight',
          modifier: eliteMods[1],
          difficulty: diff
        }
      ]
    };

    // Node 5: Tag Relay (2 consecutive opponents, -40% damage / +40% HP heal between foes!)
    const st5 = takeStage('STANDARD');
    const relayFoe1 = takeRival();
    const relayFoe2 = takeRival();
    const node5 = {
      index: 4,
      nodeNumber: 5,
      id: 'node_5',
      kind: 'tag_relay',
      title: 'TAG RELAY GAUNTLET',
      isBranch: false,
      rewardStamp: false,
      selectedBranch: 0,
      relayIndex: 0,
      cleared: false,
      choices: [{
        branchId: '5',
        label: 'TAG RELAY (2 FOES)',
        opponent: relayFoe1,
        opponents: [relayFoe1, relayFoe2],
        relayHealPct: 40,
        stageId: st5.id,
        stageName: st5.name,
        widthTag: st5.widthTag,
        mood: rng() < 0.5 ? 'twilight' : 'high_noon',
        modifier: 'tag_relay',
        difficulty: diff
      }]
    };

    // Node 6: Rival Ambush (Counter archetype on Twilight/Storm stage)
    const counterPool = RIVAL_COUNTERS[hero] || PLAYABLE_ROSTER.filter(id => id !== hero);
    const rivalAmbush = pickOne(rng, counterPool.filter(id => id !== hero)) || takeRival();
    const st6 = takeStage(rng() < 0.5 ? 'COMPACT' : 'WIDE');
    const node6 = {
      index: 5,
      nodeNumber: 6,
      id: 'node_6',
      kind: 'rival_ambush',
      title: 'RIVAL AMBUSH!',
      isBranch: false,
      rewardStamp: false,
      selectedBranch: 0,
      cleared: false,
      choices: [{
        branchId: '6',
        label: 'RIVAL AMBUSH',
        opponent: rivalAmbush,
        stageId: st6.id,
        stageName: st6.name,
        widthTag: st6.widthTag,
        mood: rng() < 0.5 ? 'twilight' : 'storm',
        modifier: rng() < 0.5 ? 'giant_swing' : 'fragile_shield',
        difficulty: bumpDifficulty(diff)
      }]
    };

    // Node 7: Grand Circuit Boss Finale (2-phase Boss duel -> Comic Ending + Grade Stamp!)
    const bossId = pickOne(rng, BOSS_ROSTER);
    const bossStage = stages.find(s => s.id === bossId) || { id: bossId, name: bossId.toUpperCase(), widthTag: 'STANDARD' };
    const node7 = {
      index: 6,
      nodeNumber: 7,
      id: 'node_7',
      kind: 'boss_finale',
      title: 'GRAND CIRCUIT FINALE',
      isBranch: false,
      rewardStamp: false,
      selectedBranch: 0,
      bossPhase: 1,
      totalPhases: 2,
      cleared: false,
      choices: [{
        branchId: '7',
        label: 'CIRCUIT BOSS',
        opponent: bossId,
        stageId: bossStage.id,
        stageName: bossStage.name,
        widthTag: bossStage.widthTag,
        mood: rng() < 0.65 ? 'storm' : 'twilight',
        modifier: 'standard',
        difficulty: bumpDifficulty(diff),
        phases: 2,
        phase2MusicSwell: true,
        phase2Callout: 'FINAL PHASE — FULL INK!'
      }]
    };

    return {
      version: 1,
      seed: seedNum,
      heroId: hero,
      difficulty: diff,
      puristCircuit,
      nodeIndex: 0,
      nodes: [node1, node2, node3, node4, node5, node6, node7],
      stamps: [],
      pendingStamps: [],
      completed: false,
      continues: 0,
      startedAtMs: Date.now(),
      stats: {
        boutsCleared: 0,
        elapsedSec: 0,
        stocksLost: 0,
        damageTaken: 0,
        damageDealt: 0,
        ringOuts: 0,
        parries: 0,
        maxCombo: 0,
        bonusScore: 0,
        perfectRounds: 0
      },
      history: []
    };
  }

  function getNode(run) {
    if (!run || !Array.isArray(run.nodes)) return null;
    if (run.completed || run.nodeIndex >= run.nodes.length) return null;
    const node = run.nodes[run.nodeIndex];
    if (!node) return null;
    const activeIdx = (node.selectedBranch != null && node.choices[node.selectedBranch])
      ? node.selectedBranch
      : 0;
    const bout = node.choices[activeIdx];
    const currentOpponent = (node.kind === 'tag_relay' && Array.isArray(bout.opponents))
      ? (bout.opponents[node.relayIndex || 0] || bout.opponent)
      : bout.opponent;
    return {
      ...node,
      needsBranchChoice: !!(node.isBranch && node.selectedBranch == null),
      activeChoiceIndex: node.selectedBranch,
      bout: {
        ...bout,
        opponent: currentOpponent,
        moodMeta: MOODS[bout.mood] || MOODS.clear,
        modifierMeta: MODIFIERS[bout.modifier] || MODIFIERS.standard,
        modifierEffect: getModifierEffect(bout.modifier),
        bossPhase: node.kind === 'boss_finale' ? (node.bossPhase || 1) : 1,
        relayIndex: node.kind === 'tag_relay' ? (node.relayIndex || 0) : 0
      }
    };
  }

  function chooseBranch(run, branchIdx) {
    if (!run || !Array.isArray(run.nodes)) return null;
    const node = run.nodes[run.nodeIndex];
    if (!node || !node.choices || !node.choices.length) return null;

    let idx = 0;
    if (typeof branchIdx === 'number' && Number.isFinite(branchIdx)) {
      idx = Math.max(0, Math.min(node.choices.length - 1, Math.floor(branchIdx)));
    } else if (typeof branchIdx === 'string') {
      const upper = branchIdx.toUpperCase();
      const found = node.choices.findIndex(c => c.branchId.toUpperCase() === upper || c.branchId.toUpperCase().endsWith(upper));
      idx = found >= 0 ? found : (upper === 'B' ? 1 : 0);
    }

    node.selectedBranch = idx;
    return getNode(run);
  }

  function getPendingStampChoices(run) {
    if (!run || run.puristCircuit || !Array.isArray(run.pendingStamps)) return [];
    return run.pendingStamps.map(id => STAMPS[id]).filter(Boolean);
  }

  function applyStamp(run, stampId) {
    if (!run || run.puristCircuit) return false;
    if (!STAMPS[stampId]) return false;
    if (run.stamps.includes(stampId)) return false;
    run.stamps.push(stampId);
    run.pendingStamps = [];
    return true;
  }

  function getActiveModifiers(run) {
    const cur = getNode(run);
    const modId = (cur && cur.bout && cur.bout.modifier) ? cur.bout.modifier : 'standard';
    const meta = MODIFIERS[modId] || MODIFIERS.standard;
    const moodId = (cur && cur.bout && cur.bout.mood) ? cur.bout.mood : 'clear';
    return {
      id: meta.id,
      name: meta.name,
      short: meta.short,
      desc: meta.desc,
      mood: moodId,
      moodMeta: MOODS[moodId] || MOODS.clear,
      effect: getModifierEffect(meta.id)
    };
  }

  function getPlayerStampBonus(run) {
    const out = {
      walkSpeedMul: 1.0,
      runSpeedMul: 1.0,
      shieldDmgMul: 1.0,
      kickKbMul: 1.0,
      djVelMul: 1.0,
      jumpVelMul: 1.0,
      meterGainMul: 1.0,
      kbTakenMul: 1.0,
      damageDealtMul: 1.0,
      activeStamps: []
    };
    if (!run || run.puristCircuit || !Array.isArray(run.stamps)) return out;
    for (let i = 0; i < run.stamps.length; i++) {
      const s = STAMPS[run.stamps[i]];
      if (!s || !s.bonus) continue;
      out.activeStamps.push(s.id);
      for (const k in s.bonus) {
        if (typeof out[k] === 'number' && typeof s.bonus[k] === 'number') {
          out[k] = Number((out[k] * s.bonus[k]).toFixed(4));
        }
      }
    }
    return out;
  }

  function advanceRun(run, boutStats) {
    if (!run || !Array.isArray(run.nodes) || run.completed) {
      return { completed: !!(run && run.completed), node: null, grade: run ? computeGrade(run) : null };
    }
    const stats = boutStats || {};
    const node = run.nodes[run.nodeIndex];
    if (!node) {
      run.completed = true;
      return { completed: true, node: null, grade: computeGrade(run) };
    }

    // Auto-select branch 0 if caller didn't explicitly pick yet
    if (node.isBranch && node.selectedBranch == null) {
      node.selectedBranch = 0;
    }

    // Accumulate bout stats
    if (Number.isFinite(stats.elapsedSec)) run.stats.elapsedSec += Math.max(0, stats.elapsedSec);
    if (Number.isFinite(stats.stocksLost)) run.stats.stocksLost += Math.max(0, stats.stocksLost);
    if (Number.isFinite(stats.damageTaken)) run.stats.damageTaken += Math.max(0, stats.damageTaken);
    if (Number.isFinite(stats.damageDealt)) run.stats.damageDealt += Math.max(0, stats.damageDealt);
    if (Number.isFinite(stats.ringOuts)) run.stats.ringOuts += Math.max(0, stats.ringOuts);
    if (Number.isFinite(stats.parries)) run.stats.parries += Math.max(0, stats.parries);
    if (Number.isFinite(stats.maxCombo)) run.stats.maxCombo = Math.max(run.stats.maxCombo, stats.maxCombo);
    if (Number.isFinite(stats.bonusScore)) run.stats.bonusScore += Math.max(0, stats.bonusScore);
    if (stats.perfect) run.stats.perfectRounds++;

    if (stats.won === false) {
      run.continues++;
      run.history.push({ nodeId: node.id, won: false, branch: node.selectedBranch });
      return {
        completed: false,
        continued: true,
        continues: run.continues,
        node: getNode(run),
        pendingStamps: []
      };
    }

    // Handle Node 5 Tag Relay sub-bout (2 consecutive foes w/ -40% heal!)
    if (node.kind === 'tag_relay' && stats.subBout === true && (node.relayIndex || 0) === 0) {
      node.relayIndex = 1;
      const bout = node.choices[0];
      return {
        completed: false,
        relayNext: true,
        healPct: bout.relayHealPct || 40,
        nextOpponent: bout.opponents[1],
        node: getNode(run),
        pendingStamps: []
      };
    }

    // Handle Node 7 2-phase Boss transition if caller tracks phases explicitly
    if (node.kind === 'boss_finale' && stats.phaseComplete === 1 && (node.bossPhase || 1) === 1) {
      node.bossPhase = 2;
      return {
        completed: false,
        bossPhase2: true,
        callout: node.choices[0].phase2Callout,
        musicSwell: true,
        node: getNode(run),
        pendingStamps: []
      };
    }

    // Node cleared!
    node.cleared = true;
    run.stats.boutsCleared++;
    run.history.push({
      nodeId: node.id,
      won: true,
      branch: node.selectedBranch,
      opponent: node.choices[node.selectedBranch || 0].opponent,
      stageId: node.choices[node.selectedBranch || 0].stageId,
      modifier: node.choices[node.selectedBranch || 0].modifier,
      mood: node.choices[node.selectedBranch || 0].mood
    });

    // Offer Stamp Choice after Node 2 & Node 4 (unless Purist Circuit is enabled!)
    let offeredStamps = [];
    if (node.rewardStamp && !run.puristCircuit && Array.isArray(node.stampOffer)) {
      offeredStamps = node.stampOffer.filter(id => STAMPS[id] && !run.stamps.includes(id));
      run.pendingStamps = offeredStamps.slice();
    } else {
      run.pendingStamps = [];
    }

    run.nodeIndex++;
    if (run.nodeIndex >= run.nodes.length) {
      run.completed = true;
      const gradeResult = computeGrade(run);
      return {
        completed: true,
        node: null,
        pendingStamps: [],
        grade: gradeResult
      };
    }

    return {
      completed: false,
      node: getNode(run),
      pendingStamps: offeredStamps.slice(),
      stampChoices: getPendingStampChoices(run)
    };
  }

  function computeGrade(run) {
    if (!run) {
      return { grade: 'C', score: 0, noContinue: false, elapsedSec: 0, breakdown: {} };
    }
    const st = run.stats || {};
    const diffBonus = { easy: 0, normal: 8, hard: 16, master: 24 }[run.difficulty] || 0;
    const puristBonus = run.puristCircuit ? 6 : 0;
    const elapsedSec = Number.isFinite(st.elapsedSec) && st.elapsedSec > 0
      ? Math.round(st.elapsedSec)
      : Math.max(1, Math.round((Date.now() - (run.startedAtMs || Date.now())) / 1000));

    // Speed score (target ~240s for full 7-node circuit)
    const speedScore = Math.max(0, Math.min(20, Math.round(20 - Math.max(0, elapsedSec - 180) / 18)));
    const skillScore = Math.min(20,
      (st.parries || 0) * 2 +
      (st.ringOuts || 0) * 2 +
      Math.min(8, st.maxCombo || 0) +
      (st.perfectRounds || 0) * 4
    );
    const continuePenalty = (run.continues || 0) * 28;
    const stockPenalty = Math.min(30, (st.stocksLost || 0) * 4);
    const clearBase = (st.boutsCleared || 0) * 10; // 70 pts for full 7-node clear

    const rawScore = Math.max(0, clearBase + speedScore + skillScore + diffBonus + puristBonus - continuePenalty - stockPenalty);
    const noContinue = (run.continues || 0) === 0;

    let grade = 'C';
    if (rawScore >= 96 && noContinue) grade = 'S';
    else if (rawScore >= 78) grade = 'A';
    else if (rawScore >= 56) grade = 'B';

    return {
      grade,
      score: rawScore,
      noContinue,
      elapsedSec,
      continues: run.continues || 0,
      puristCircuit: !!run.puristCircuit,
      breakdown: {
        clearBase,
        speedScore,
        skillScore,
        diffBonus,
        puristBonus,
        continuePenalty,
        stockPenalty
      }
    };
  }

  function createDefaultRecords() {
    return {
      version: 1,
      bestGrade: null,
      fastestClearSec: null,
      noContinueCrowns: 0,
      totalClears: 0,
      byChar: {},
      recent: []
    };
  }

  function readStorage() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return { ...createDefaultRecords(), ...parsed, byChar: parsed.byChar || {}, recent: Array.isArray(parsed.recent) ? parsed.recent : [] };
          }
        }
      }
    } catch {}
    if (!memoryRecords) memoryRecords = createDefaultRecords();
    return JSON.parse(JSON.stringify(memoryRecords));
  }

  function writeStorage(rec) {
    memoryRecords = JSON.parse(JSON.stringify(rec));
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
      }
    } catch {}
    return rec;
  }

  function betterGrade(a, b) {
    const va = GRADE_ORDER[a] || 0;
    const vb = GRADE_ORDER[b] || 0;
    return va >= vb ? a : b;
  }

  function getRecords() {
    return readStorage();
  }

  function saveRecord(run) {
    if (!run) return getRecords();
    const rec = readStorage();
    const gradeInfo = computeGrade(run);
    const hero = run.heroId || 'ryu';
    const isClear = !!run.completed || (run.stats && run.stats.boutsCleared >= run.nodes.length);

    if (isClear) {
      rec.totalClears = (rec.totalClears || 0) + 1;
      rec.bestGrade = betterGrade(rec.bestGrade, gradeInfo.grade);
      if (rec.fastestClearSec == null || gradeInfo.elapsedSec < rec.fastestClearSec) {
        rec.fastestClearSec = gradeInfo.elapsedSec;
      }
      if (gradeInfo.noContinue) {
        rec.noContinueCrowns = (rec.noContinueCrowns || 0) + 1;
      }
    }

    const prevChar = rec.byChar[hero] || {
      clears: 0,
      bestGrade: null,
      fastestClearSec: null,
      noContinue: false,
      lastPlayedAt: 0
    };
    if (isClear) {
      prevChar.clears += 1;
      prevChar.bestGrade = betterGrade(prevChar.bestGrade, gradeInfo.grade);
      if (prevChar.fastestClearSec == null || gradeInfo.elapsedSec < prevChar.fastestClearSec) {
        prevChar.fastestClearSec = gradeInfo.elapsedSec;
      }
      if (gradeInfo.noContinue) prevChar.noContinue = true;
    }
    prevChar.lastPlayedAt = Date.now();
    rec.byChar[hero] = prevChar;

    rec.recent.unshift({
      heroId: hero,
      difficulty: run.difficulty,
      seed: run.seed,
      completed: isClear,
      grade: gradeInfo.grade,
      score: gradeInfo.score,
      noContinue: gradeInfo.noContinue,
      elapsedSec: gradeInfo.elapsedSec,
      puristCircuit: !!run.puristCircuit,
      stamps: (run.stamps || []).slice(),
      at: Date.now()
    });
    if (rec.recent.length > 12) rec.recent.length = 12;

    return writeStorage(rec);
  }

  function resetRecords() {
    return writeStorage(createDefaultRecords());
  }

  window.WWInkProgression = {
    STORAGE_KEY,
    MOODS,
    MODIFIERS,
    STAMPS,
    createRun,
    getNode,
    currentBout: getNode,
    chooseBranch,
    getPendingStampChoices,
    applyStamp,
    advanceRun,
    getActiveModifiers,
    getModifier: getActiveModifiers,
    getModifierEffect,
    getPlayerStampBonus,
    computeGrade,
    getRecords,
    saveRecord,
    resetRecords
  };
})();
