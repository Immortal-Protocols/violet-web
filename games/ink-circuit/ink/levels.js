(() => {
  'use strict';

  // Ink Circuit — Handcrafted Multi-Wave Campaign Levels, Challenges, New Enemies & Boss Fights (window.WWInkLevels)
  // Self-contained IIFE module (zero external dependencies, headless Node VM safe).
  // Pairs 8 themed multi-wave gauntlets (shared life pool like 5 Lives across consecutive enemies -> Boss!),
  // 4 selectable difficulties (Easy/Normal/Hard/Master), 6 brand-new enemies & bosses,
  // Boss Phase 2 Enrage triggers, Star ratings (1-3), Grades (S/A/B/C), and persistent localStorage records.

  const STORAGE_KEY = 'ink_circuit_levels_v1';

  const ENEMY_IDS = Object.freeze([
    'inkgoblin', 'bouncer', 'shadowink',
    'boss_king', 'boss_mecha', 'boss_reaper'
  ]);

  const NEW_BOSS_IDS = Object.freeze(['boss_king', 'boss_mecha', 'boss_reaper']);
  const ALL_BOSS_IDS = Object.freeze(['balrog', 'vega', 'sagat', 'bison', 'boss_king', 'boss_mecha', 'boss_reaper']);

  const DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard', 'master']);

  const DIFFICULTY_TUNING = Object.freeze({
    easy:   Object.freeze({ id: 'easy',   label: 'EASY',   livesDelta: +1, aiDiff: 'easy',   bossAiDiff: 'normal', healBonus: 10, scoreMul: 0.85 }),
    normal: Object.freeze({ id: 'normal', label: 'NORMAL', livesDelta:  0, aiDiff: 'normal', bossAiDiff: 'hard',   healBonus:  0, scoreMul: 1.00 }),
    hard:   Object.freeze({ id: 'hard',   label: 'HARD',   livesDelta:  0, aiDiff: 'hard',   bossAiDiff: 'master', healBonus: -5, scoreMul: 1.25 }),
    master: Object.freeze({ id: 'master', label: 'MASTER', livesDelta: -1, aiDiff: 'master', bossAiDiff: 'master', healBonus: -15, scoreMul: 1.50 })
  });

  // 8 Handcrafted Multi-Wave Gauntlet Levels — beat enemy after enemy on a shared life pool (e.g. 5 Lives!) -> Boss!
  const LEVELS = Object.freeze([
    Object.freeze({
      id: 'lvl_01',
      num: 1,
      title: 'SCRIBBLE ALLEY',
      subtitle: 'STARTER GAUNTLET · 5 LIVES',
      stageId: 'kyoto',
      mood: 'clear',
      modifier: 'standard',
      challengeTag: 'STARTER GAUNTLET',
      desc: 'Survive 3 street thugs in a row, then topple Brick on 5 shared lives.',
      lives: 5,
      healPctPerWave: 45,
      bossId: 'balrog',
      accent: '#C9443A',
      waves: Object.freeze([
        Object.freeze({ id: 'inkgoblin', label: 'SCRIBBLE IMP',    stocks: 1, isBoss: false }),
        Object.freeze({ id: 'inkgoblin', label: 'SCRIBBLE IMP II', stocks: 1, isBoss: false }),
        Object.freeze({ id: 'robber',    label: 'THE BURGLAR',     stocks: 1, isBoss: false }),
        Object.freeze({ id: 'balrog',    label: 'BOSS · BRICK',    stocks: 2, isBoss: true, enrageCallout: 'BRICK SEES RED!!' })
      ])
    }),
    Object.freeze({
      id: 'lvl_02',
      num: 2,
      title: 'CROWN OF INK',
      subtitle: 'HEAVY CLASH · KING BLOT',
      stageId: 'rooftop',
      mood: 'twilight',
      modifier: 'giant_swing',
      challengeTag: '+25% HEAVY KB',
      desc: 'Heavy-weapon gauntlet ending with the towering Ink Monarch, King Blot!',
      lives: 5,
      healPctPerWave: 45,
      bossId: 'boss_king',
      accent: '#CFA144',
      waves: Object.freeze([
        Object.freeze({ id: 'knight',    label: 'BUCKET KNIGHT',     stocks: 1, isBoss: false }),
        Object.freeze({ id: 'axeman',    label: 'TINY AXE',          stocks: 1, isBoss: false }),
        Object.freeze({ id: 'bouncer',   label: 'IRON BOUNCER',      stocks: 2, isBoss: false }),
        Object.freeze({ id: 'boss_king', label: 'BOSS · KING BLOT',  stocks: 2, isBoss: true, enrageCallout: 'ROYAL INK FLOOD!!' })
      ])
    }),
    Object.freeze({
      id: 'lvl_03',
      num: 3,
      title: 'DOJO OF BLADES',
      subtitle: 'WIND TRIAL · 4 LIVES',
      stageId: 'kyoto',
      mood: 'twilight',
      modifier: 'gust_wind',
      challengeTag: 'GUST WIND · 4♥',
      desc: 'Crosswind duels against martial masters before Shear ambushes the bridge.',
      lives: 4,
      healPctPerWave: 40,
      bossId: 'vega',
      accent: '#3E5E7C',
      waves: Object.freeze([
        Object.freeze({ id: 'kuro',   label: 'KURO',          stocks: 1, isBoss: false }),
        Object.freeze({ id: 'nib',    label: 'MASTER HASHI',  stocks: 1, isBoss: false }),
        Object.freeze({ id: 'ronin',  label: 'KENSEI',        stocks: 2, isBoss: false }),
        Object.freeze({ id: 'vega',   label: 'BOSS · SHEAR',  stocks: 2, isBoss: true, enrageCallout: 'RAZOR TEMPEST!!' })
      ])
    }),
    Object.freeze({
      id: 'lvl_04',
      num: 4,
      title: 'SCRAP FOUNDRY',
      subtitle: 'HEAVY G · TITAN MK-IV',
      stageId: 'mesa',
      mood: 'high_noon',
      modifier: 'heavy_gravity',
      challengeTag: 'HEAVY GRAVITY',
      desc: 'High-gravity machine showdown culminating in the colossal Titan Mk-IV!',
      lives: 5,
      healPctPerWave: 45,
      bossId: 'boss_mecha',
      accent: '#7D5B3E',
      waves: Object.freeze([
        Object.freeze({ id: 'neo',        label: 'NEO-01',             stocks: 1, isBoss: false }),
        Object.freeze({ id: 'janitor',    label: 'APOLLO',             stocks: 1, isBoss: false }),
        Object.freeze({ id: 'bouncer',    label: 'IRON BOUNCER',       stocks: 2, isBoss: false }),
        Object.freeze({ id: 'boss_mecha', label: 'BOSS · TITAN MK-IV', stocks: 3, isBoss: true, enrageCallout: 'OVERDRIVE REACTOR!!' })
      ])
    }),
    Object.freeze({
      id: 'lvl_05',
      num: 5,
      title: 'SWARM RUSH',
      subtitle: '5-WAVE TURBO GAUNTLET',
      stageId: 'rooftop',
      mood: 'high_noon',
      modifier: 'turbo_meter',
      challengeTag: '5 WAVES · 2X METER',
      desc: 'Five relentless enemies back-to-back with 2x Super Meter build!',
      lives: 5,
      healPctPerWave: 40,
      bossId: 'sagat',
      accent: '#5C6F47',
      waves: Object.freeze([
        Object.freeze({ id: 'inkgoblin', label: 'SCRIBBLE IMP',    stocks: 1, isBoss: false }),
        Object.freeze({ id: 'inkgoblin', label: 'SCRIBBLE IMP II', stocks: 1, isBoss: false }),
        Object.freeze({ id: 'swatter',   label: 'SWATTER GRAN',    stocks: 1, isBoss: false }),
        Object.freeze({ id: 'shadowink', label: 'INK PHANTOM',     stocks: 1, isBoss: false }),
        Object.freeze({ id: 'sagat',     label: 'BOSS · KEYSTONE', stocks: 2, isBoss: true, enrageCallout: 'FULL STEAM AHEAD!!' })
      ])
    }),
    Object.freeze({
      id: 'lvl_06',
      num: 6,
      title: 'SHATTERED GUARD',
      subtitle: 'FRAGILE SHIELD · 3 LIVES',
      stageId: 'mesa',
      mood: 'storm',
      modifier: 'fragile_shield',
      challengeTag: '2-PIP GUARD · 3♥',
      desc: 'Shields break in 2 hits! Survive Ink Phantom, Bolt-Man & Vellum on 3 lives.',
      lives: 3,
      healPctPerWave: 35,
      bossId: 'bison',
      accent: '#824056',
      waves: Object.freeze([
        Object.freeze({ id: 'shadowink', label: 'INK PHANTOM',   stocks: 1, isBoss: false }),
        Object.freeze({ id: 'bolt',      label: 'THE BOLT-MAN',  stocks: 2, isBoss: false }),
        Object.freeze({ id: 'bison',     label: 'BOSS · VELLUM', stocks: 2, isBoss: true, enrageCallout: 'EXTRA EDITION FURY!!' })
      ])
    }),
    Object.freeze({
      id: 'lvl_07',
      num: 7,
      title: 'TWIN TITANS',
      subtitle: 'BOSS RUSH · STORM ROOF',
      stageId: 'mesa',
      mood: 'storm',
      modifier: 'giant_swing',
      challengeTag: 'BOSS RUSH · 4♥',
      desc: 'Back-to-back colossus showdown: Bouncer, King Blot, then Titan Mk-IV!',
      lives: 4,
      healPctPerWave: 45,
      bossId: 'boss_mecha',
      accent: '#B8543C',
      waves: Object.freeze([
        Object.freeze({ id: 'bouncer',    label: 'IRON BOUNCER',       stocks: 2, isBoss: false }),
        Object.freeze({ id: 'boss_king',  label: 'MINI · KING BLOT',   stocks: 2, isBoss: true, enrageCallout: 'MONARCH WRATH!!' }),
        Object.freeze({ id: 'boss_mecha', label: 'BOSS · TITAN MK-IV', stocks: 3, isBoss: true, enrageCallout: 'MAXIMUM THRUST!!' })
      ])
    }),
    Object.freeze({
      id: 'lvl_08',
      num: 8,
      title: 'FINAL ERASURE',
      subtitle: '5-WAVE CLIMAX · LORD ERASER',
      stageId: 'rooftop',
      mood: 'storm',
      modifier: 'standard',
      challengeTag: 'FINAL BOSS · 5♥',
      desc: 'Face every new ink foe, King Blot, and the ultimate sketchbook boss: Lord Eraser!',
      lives: 5,
      healPctPerWave: 45,
      bossId: 'boss_reaper',
      accent: '#D86A86',
      waves: Object.freeze([
        Object.freeze({ id: 'inkgoblin',   label: 'SCRIBBLE IMP',       stocks: 1, isBoss: false }),
        Object.freeze({ id: 'shadowink',   label: 'INK PHANTOM',        stocks: 2, isBoss: false }),
        Object.freeze({ id: 'bouncer',     label: 'IRON BOUNCER',       stocks: 2, isBoss: false }),
        Object.freeze({ id: 'boss_king',   label: 'MINI · KING BLOT',   stocks: 2, isBoss: true, enrageCallout: 'INK SOVEREIGN!!' }),
        Object.freeze({ id: 'boss_reaper', label: 'FINAL · LORD ERASER',stocks: 3, isBoss: true, enrageCallout: 'TOTAL ERASURE!!' })
      ])
    })
  ]);

  const GRADE_ORDER = Object.freeze({ S: 4, A: 3, B: 2, C: 1 });
  let memoryRecords = null;

  function normalizeDifficulty(diff) {
    const d = String(diff || 'normal').toLowerCase();
    return DIFFICULTIES.includes(d) ? d : 'normal';
  }

  function listLevels() {
    return LEVELS.slice();
  }

  function getLevel(idOrIdx) {
    if (typeof idOrIdx === 'number' && Number.isFinite(idOrIdx)) {
      const idx = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(idOrIdx)));
      return LEVELS[idx];
    }
    const found = LEVELS.find(l => l.id === idOrIdx);
    return found || LEVELS[0];
  }

  function effectiveLivesFor(levelDef, difficulty) {
    const def = levelDef || LEVELS[0];
    const tune = DIFFICULTY_TUNING[normalizeDifficulty(difficulty)] || DIFFICULTY_TUNING.normal;
    return Math.max(2, Math.min(6, (def.lives || 5) + (tune.livesDelta || 0)));
  }

  function getModifierObject(modId) {
    if (typeof window !== 'undefined' && window.WWInkProgression && window.WWInkProgression.MODIFIERS) {
      const meta = window.WWInkProgression.MODIFIERS[modId] || window.WWInkProgression.MODIFIERS.standard;
      const effect = typeof window.WWInkProgression.getModifierEffect === 'function'
        ? window.WWInkProgression.getModifierEffect(meta.id)
        : meta.effect;
      return { id: meta.id, name: meta.name, short: meta.short, desc: meta.desc, effect };
    }
    return {
      id: modId || 'standard',
      name: 'STANDARD',
      short: 'STD',
      desc: 'Standard Ink Circuit rules.',
      effect: {
        id: modId || 'standard',
        gravityMul: modId === 'heavy_gravity' ? 1.35 : 1.0,
        fallSpeedMul: modId === 'heavy_gravity' ? 1.22 : 1.0,
        fastFallMul: modId === 'heavy_gravity' ? 1.25 : 1.0,
        tractionMul: modId === 'slick_ink' ? 0.45 : 1.0,
        meterGainMul: modId === 'turbo_meter' ? 2.0 : 1.0,
        guardBreakPips: modId === 'fragile_shield' ? 2 : 3,
        windEnabled: modId === 'gust_wind',
        windPeriod: 240,
        windForce: modId === 'gust_wind' ? 0.14 : 0,
        windDuration: modId === 'gust_wind' ? 96 : 0,
        heavyKbMul: modId === 'giant_swing' ? 1.25 : 1.0,
        chargeKbMul: modId === 'giant_swing' ? 1.25 : 1.0,
        heavyHitstopAdd: modId === 'giant_swing' ? 2 : 0
      }
    };
  }

  function createLevelRun(levelIdOrIdx, heroId, difficulty) {
    const def = getLevel(levelIdOrIdx);
    const diff = normalizeDifficulty(difficulty);
    const tune = DIFFICULTY_TUNING[diff] || DIFFICULTY_TUNING.normal;
    const maxLives = effectiveLivesFor(def, diff);
    const healPct = Math.max(15, Math.min(70, (def.healPctPerWave || 45) + (tune.healBonus || 0)));
    return {
      version: 1,
      levelId: def.id,
      levelNum: def.num,
      levelIndex: LEVELS.indexOf(def),
      title: def.title,
      subtitle: def.subtitle,
      challengeTag: def.challengeTag,
      stageId: def.stageId,
      mood: def.mood,
      modifier: def.modifier,
      heroId: heroId || 'ryu',
      difficulty: diff,
      maxLives,
      livesLeft: maxLives,
      healPctPerWave: healPct,
      waveIndex: 0,
      totalWaves: def.waves.length,
      waves: def.waves.map(w => ({ ...w, enraged: false, cleared: false })),
      completed: false,
      failed: false,
      startedAtMs: Date.now(),
      stats: {
        wavesCleared: 0,
        livesLost: 0,
        damageDealt: 0,
        ringOuts: 0,
        parries: 0,
        maxCombo: 0
      }
    };
  }

  function getCurrentWave(run) {
    if (!run || !Array.isArray(run.waves)) return null;
    const idx = Math.max(0, Math.min(run.waves.length - 1, run.waveIndex || 0));
    const w = run.waves[idx];
    if (!w) return null;
    const tune = DIFFICULTY_TUNING[normalizeDifficulty(run.difficulty)] || DIFFICULTY_TUNING.normal;
    const aiDiff = w.isBoss
      ? (w.enraged ? 'master' : tune.bossAiDiff)
      : tune.aiDiff;
    return {
      ...w,
      waveIndex: idx,
      waveNumber: idx + 1,
      totalWaves: run.totalWaves || run.waves.length,
      aiDifficulty: aiDiff,
      modifierObj: getModifierObject(run.modifier)
    };
  }

  function advanceWave(run, waveStats) {
    if (!run || !Array.isArray(run.waves) || run.completed || run.failed) {
      return { event: run?.completed ? 'level_complete' : 'level_failed', run };
    }
    const st = waveStats || {};
    if (Number.isFinite(st.damageDealt)) run.stats.damageDealt += Math.max(0, st.damageDealt);
    if (Number.isFinite(st.ringOuts)) run.stats.ringOuts += Math.max(0, st.ringOuts);
    if (Number.isFinite(st.parries)) run.stats.parries += Math.max(0, st.parries);
    if (Number.isFinite(st.maxCombo)) run.stats.maxCombo = Math.max(run.stats.maxCombo, st.maxCombo);
    if (Number.isFinite(st.livesLeft)) {
      run.livesLeft = Math.max(0, Math.min(run.maxLives, Math.floor(st.livesLeft)));
      run.stats.livesLost = Math.max(0, run.maxLives - run.livesLeft);
    }

    if (st.won === false || run.livesLeft <= 0) {
      run.failed = true;
      return { event: 'level_failed', run, wave: getCurrentWave(run) };
    }

    const cur = run.waves[run.waveIndex];
    if (cur) cur.cleared = true;
    run.stats.wavesCleared = Math.min(run.totalWaves, (run.stats.wavesCleared || 0) + 1);

    if (run.waveIndex + 1 < run.waves.length) {
      run.waveIndex++;
      const next = getCurrentWave(run);
      return {
        event: next.isBoss ? 'boss_wave' : 'next_wave',
        run,
        wave: next,
        healPct: run.healPctPerWave || 45
      };
    }

    run.completed = true;
    const summary = computeLevelResult(run);
    saveRecord(run, summary);
    return { event: 'level_complete', run, summary };
  }

  function computeLevelResult(run) {
    if (!run) return { stars: 1, grade: 'C', livesLeft: 0, maxLives: 5, score: 0, flawless: false };
    const livesLeft = Math.max(0, run.livesLeft || 0);
    const maxLives = Math.max(1, run.maxLives || 5);
    const livesRatio = livesLeft / maxLives;
    const diff = normalizeDifficulty(run.difficulty);
    const tune = DIFFICULTY_TUNING[diff] || DIFFICULTY_TUNING.normal;
    const flawless = run.completed && livesLeft >= maxLives;

    let stars = 0;
    if (run.completed) {
      if (livesRatio >= 0.75 || (maxLives <= 3 && livesLeft >= maxLives - 1 && livesLeft >= 2)) stars = 3;
      else if (livesRatio >= 0.40 || livesLeft >= 2) stars = 2;
      else stars = 1;
    }

    const raw = (run.stats.wavesCleared || 0) * 18 + livesLeft * 12 +
      Math.min(18, (run.stats.parries || 0) * 3 + (run.stats.maxCombo || 0) * 2) +
      (diff === 'master' ? 22 : diff === 'hard' ? 14 : diff === 'normal' ? 6 : 0);
    let grade = 'C';
    if (run.completed && stars === 3 && raw >= 96) grade = 'S';
    else if (run.completed && stars >= 2 && raw >= 76) grade = 'A';
    else if (run.completed && raw >= 54) grade = 'B';

    return {
      stars,
      grade,
      livesLeft,
      maxLives,
      flawless,
      difficulty: diff,
      score: Math.round(raw * 100 * tune.scoreMul)
    };
  }

  function createDefaultRecords() {
    return { version: 1, byLevel: {}, totalClears: 0, totalStars: 0 };
  }

  function readStorage() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return { ...createDefaultRecords(), ...parsed, byLevel: parsed.byLevel || {} };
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
    return (GRADE_ORDER[a] || 0) >= (GRADE_ORDER[b] || 0) ? a : b;
  }

  function getRecords() {
    return readStorage();
  }

  function saveRecord(run, summaryOpt) {
    if (!run || !run.completed) return getRecords();
    const rec = readStorage();
    const summary = summaryOpt || computeLevelResult(run);
    const id = run.levelId;
    const prev = rec.byLevel[id] || {
      clears: 0,
      stars: 0,
      bestGrade: null,
      bestLivesLeft: 0,
      clearedDiffs: []
    };
    prev.clears += 1;
    prev.stars = Math.max(prev.stars || 0, summary.stars || 1);
    prev.bestGrade = betterGrade(prev.bestGrade, summary.grade);
    prev.bestLivesLeft = Math.max(prev.bestLivesLeft || 0, summary.livesLeft || 0);
    if (!Array.isArray(prev.clearedDiffs)) prev.clearedDiffs = [];
    if (!prev.clearedDiffs.includes(run.difficulty)) prev.clearedDiffs.push(run.difficulty);
    rec.byLevel[id] = prev;
    rec.totalClears = (rec.totalClears || 0) + 1;
    rec.totalStars = Object.values(rec.byLevel).reduce((s, v) => s + (v.stars || 0), 0);
    return writeStorage(rec);
  }

  function resetRecords() {
    return writeStorage(createDefaultRecords());
  }

  const api = Object.freeze({
    STORAGE_KEY,
    ENEMY_IDS,
    NEW_BOSS_IDS,
    ALL_BOSS_IDS,
    DIFFICULTIES,
    DIFFICULTY_TUNING,
    LEVELS,
    listLevels,
    getLevel,
    effectiveLivesFor,
    getModifierObject,
    createLevelRun,
    getCurrentWave,
    advanceWave,
    computeLevelResult,
    getRecords,
    saveRecord,
    resetRecords
  });

  if (typeof window !== 'undefined') window.WWInkLevels = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
